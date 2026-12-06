(function(){
'use strict';
const D=globalThis.MindseaMemberData,A=globalThis.MindseaAuth,META='mindsea-member-device-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let session=null,preferences=null,remote=null,meta={},message='',busy=false,connected=false,blocked=false,timer=0,saving=false,epoch=0,email='',codeSent=false,authError='';
try{meta=JSON.parse(localStorage.getItem(META)||'{}')||{};}catch{}
const onPage=()=>location.hash.split('/')[0]==='#member';
const date=v=>v?new Intl.DateTimeFormat('zh-TW',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Taipei'}).format(new Date(v)):'尚未同步';
async function fingerprint(value){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
function saveMeta(){localStorage.setItem(META,JSON.stringify(meta));}
async function call(path,options={}){
 const response=await fetch('/api/'+path,{credentials:'same-origin',cache:'no-store',...options,headers:{'Content-Type':'application/json','X-Mindsea-Account':session?.userId||'',...await A.headers(),...options.headers}});
 let data;try{data=await response.json();}catch{throw Error('服務暫時無法連線，裝置資料仍保留。');}
 if(!response.ok)throw Object.assign(Error(data.error||'操作未完成，請稍後重試。'),{status:response.status});return data;
}
function repaint(){if(onPage())render();}
async function run(action){if(busy)return;busy=true;repaint();try{await action();}catch(e){message=e.message;}finally{busy=false;repaint();}}
function confirm(title,copy,action){modal(`<div class="dialog-message"><h2>${esc(title)}</h2><p>${esc(copy)}</p><div class="member-actions"><button class="button" id="member-confirm">確認</button><button class="button secondary" id="member-cancel">先不要</button></div></div>`);$('#member-cancel').onclick=closeModal;$('#member-confirm').onclick=()=>{closeModal();void run(action);};}
function download(state,label){if(!state)throw Error('目前沒有可下載的內容。');const blob=new Blob([JSON.stringify({format:'mindsea-member-backup',schemaVersion:1,exportedAt:new Date().toISOString(),state},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='MindSea-Member-'+label+'-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function refresh(){
 const stamp=++epoch;connected=false;clearTimeout(timer);timer=0;
 try{
  const next=await call('session');if(stamp!==epoch)return;
  session=next;preferences=null;remote=null;blocked=false;
  if(next.signedIn&&next.available){
   const [p,r]=await Promise.all([call('member/preferences'),call('member/state')]);if(stamp!==epoch)return;preferences=p;remote=r;connected=true;
   if(meta.userId===next.userId&&meta.enabled&&p.enabled){
    if(meta.revision!==r.revision){blocked=true;message='雲端有另一個版本。請先下載備份，再選擇載入雲端或保留本機。';}
    else if(await fingerprint(D.capture(localStorage))!==meta.fingerprint)changed();
   }
  }
 }catch(e){if(stamp===epoch){connected=false;message=e.message;}}
 if(session?.signedIn&&meta.userId&&meta.userId!==session.userId&&!onPage())location.hash='#member';
 repaint();
}
function eligible(){return connected&&session?.signedIn&&preferences?.enabled&&meta.enabled&&meta.userId===session.userId&&!blocked;}
async function push(expected=meta.revision){
 if(!session?.signedIn||!connected||!preferences?.enabled)throw Error('請先登入並啟用完整同步。');
 if(meta.userId&&meta.userId!==session.userId)throw Error('這台裝置仍屬於另一個帳號，請先下載備份，再載入目前帳號的雲端資料或建立空白資料。');
 const stamp=epoch,userId=session.userId,state=D.capture(localStorage),hash=await fingerprint(state);
 try{
  const result=await call('member/state',{method:'POST',body:JSON.stringify({revision:expected,state})});
  if(stamp!==epoch||userId!==session?.userId)return;
  remote={...result,state};meta={userId,revision:result.revision,fingerprint:hash,enabled:true};saveMeta();blocked=false;message='全部內容已成功同步。';
 }catch(e){if(e.status===409&&stamp===epoch){blocked=true;message=e.message;try{remote=await call('member/state');}catch{}}throw e;}
}
async function autosave(){
 if(!eligible()||saving||busy)return;saving=true;const stamp=epoch;let succeeded=false;
 try{if(await fingerprint(D.capture(localStorage))===meta.fingerprint){message='全部內容已同步。';return;}await push();succeeded=true;}catch(e){if(stamp===epoch)message=e.message+' 本機內容仍保留，可回會員中心重試。';}finally{saving=false;repaint();}
 // Capture edits made while the request was in flight without replaying a route render.
 if(succeeded&&stamp===epoch&&eligible())try{if(await fingerprint(D.capture(localStorage))!==meta.fingerprint)changed();}catch(e){blocked=true;message=e.message;repaint();}
}
function changed(){if(!eligible())return;clearTimeout(timer);timer=0;message='已保存在裝置，等待同步…';timer=setTimeout(()=>{timer=0;void autosave();},1800);}
globalThis.MindseaMember={changed,refresh,get enabled(){return eligible();},get localAccountMatches(){return !meta.userId||connected&&session?.signedIn&&meta.userId===session.userId;},get message(){return message;}};
function loginPanel(){
 if(authError)return `<p class="member-warning" role="alert">${esc(authError)}</p>`;
 if(A.config?.provider==='supabase'&&!A.config.enabled)return '<p class="member-warning" role="alert">會員登入設定尚未完整，請網站擁有者確認服務設定後重試。</p>';
 if(!A.config?.enabled)return `<div class="member-notice"><h2>Google／Email 登入準備中</h2><p>會員介面已建置，驗證服務尚待網站擁有者設定。目前仍是私人測試站。</p>${!session?.signedIn?'<a class="button secondary" target="_top" href="/signin-with-chatgpt?return_to=%2F%23member">使用現有網站帳號測試</a>':'<p>目前使用網站帳號測試；這與未來的 Google／Email 會員是不同身分，不會依相同 Email 自動合併資料。</p>'}</div>`;
 if(session?.signedIn)return '';
 const otp=A.config.emailMode==='otp',google=A.config.googleEnabled===true;
 return `<section class="member-card"><h2>讓這段旅程，跟著你一起走</h2><p>${otp?'以 Email 驗證碼登入／建立帳號。':'輸入 Email，從信件中的連結登入，不需要密碼。'}</p>${google?`<button class="button secondary member-google" id="member-google" ${busy?'disabled':''}>使用 Google 繼續</button><div class="member-divider">或使用 Email</div>`:''}${A.config.emailTestOnly?'<p class="member-notice">目前是私人登入測試，請使用註冊 Supabase 的專案團隊信箱。</p>':''}<form id="member-email-form"><label class="member-field">Email<input id="member-email" type="email" autocomplete="email" required maxlength="254" value="${esc(email)}"></label><button class="button" ${busy?'disabled':''}>${otp?(codeSent?'重新寄送驗證碼':'寄送登入驗證碼'):(codeSent?'重新寄送登入連結':'寄送登入連結')}</button></form>${otp&&codeSent?'<form id="member-code-form"><label class="member-field">Email 驗證碼<input id="member-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,8}" minlength="6" maxlength="8" required></label><button class="button secondary">驗證並登入</button></form>':''}${!otp?`<p class="member-meta">${codeSent?'請查看收件匣與垃圾郵件，點信中的 Sign in 或 Confirm email address。':'收到信後，點選信中的登入連結即可返回這裡。'}請在申請登入的同一個瀏覽器開啟連結；手機信箱若另開瀏覽器，請將連結貼回原瀏覽器。</p>`:''}</section>`;
}
function syncPanel(){
 if(!session?.signedIn)return '';
 if(!session.available)return '<section class="member-card"><h2>雲端暫時無法連線</h2><p>你仍可繼續使用本機內容。請先下載備份，稍後再重新連線。</p></section>';
 if(!connected)return '<section class="member-card"><p>同步資料尚未讀取完成，請重新連線。</p></section>';
 const foreign=meta.userId&&meta.userId!==session.userId,auto=eligible();
 let state=null;try{state=D.capture(localStorage);}catch{}
 return `<section class="member-card"><div class="member-card-heading"><h2>我的完整資料同步</h2><span class="member-badge">${auto?'此裝置已啟用':preferences.enabled?'等待選擇版本':'尚未啟用'}</span></div><p>包含測驗答案與紀錄（新增十二心源）、未完成草稿、八家族成長與日記、心情片段、自我整理，以及新增的練習進度和情緒觀察點。</p><p>啟用後，已保存的變更會在本頁開啟且連線時自動上傳。雲端與本機不同時，會先停止同步，讓你保留兩邊備份。</p><p class="member-meta">最近雲端保存：${esc(date(remote?.updatedAt))} · 版本 ${remote?.revision||0}</p>${state?`<div class="member-metrics"><div><strong>${state.history.records.length}</strong><span>本機測驗紀錄</span></div><div><strong>${state.reflection.entries.length}</strong><span>心情片段</span></div><div><strong>${Object.keys(state.reflection.topics).length}</strong><span>探索主題</span></div></div>`:''}${foreign?'<p class="member-warning" role="alert">這台裝置還留有另一個帳號的資料，已停止自動上傳。請先下載本機備份，再載入目前帳號的雲端版本，或以空白資料開始。</p>':''}${blocked?'<p class="member-warning" role="alert">兩個版本不同，已停止自動覆寫。請先下載本機與雲端備份，再決定使用哪一份。</p>':''}<div class="member-actions">${!preferences.enabled?'<button class="button" id="member-enable">啟用完整同步</button>':`<button class="button" id="member-push" ${foreign?'disabled':''}>${blocked?'以本機版本更新雲端':'同步本機完整內容'}</button><button class="text-button" id="member-pause">暫停完整備份同步</button>`}${remote?.state?'<button class="button secondary" id="member-pull">載入雲端版本到此裝置</button>':''}${foreign?'<button class="button secondary" id="member-fresh">以空白資料開始此帳號</button><button class="text-button" id="member-adopt">這些本機內容是我的，改由此帳號保存</button>':''}</div><p class="member-meta">完整備份和新測驗保存可分別暫停。統計另行選擇；心情、自我整理及日記不進入統計，不做 AI 分析。<a href="#cloud-tests">管理新測驗保存與統計選擇</a></p></section><section class="member-card"><h2>回看我留下的線索</h2><div class="member-links"><a href="#self-map/tests">測驗歷史與結果</a><a href="#cloud-tests">經後端計分的雲端測驗</a><a href="#garden">花園與夥伴成長</a><a href="#self-map">心情與自我地圖</a></div><p class="member-meta">換裝置後，先載入完整雲端版本，再從上方入口回看；經後端計分的測驗紀錄也可獨立瀏覽。</p></section>`;
}
function page(){return `<div class="container member-shell"><p class="eyebrow">YOUR JOURNEY, TOGETHER</p><h1>我的心海帳號</h1><p class="member-lead">換一個裝置，讓自己的故事接著走。</p><p class="member-status" role="status">${esc(message)}</p>${loginPanel()}${session?.signedIn?`<section class="member-account"><div><strong>${esc(session.email||'已登入的心海帳號')}</strong><p>${session.authProvider==='supabase'?'Google／Email 會員':'目前以網站帳號測試'}</p></div><button class="text-button" id="member-signout">登出並清除此裝置會員內容</button></section>`:''}${session?.signedIn?'<section class="member-card ds-membership-start"><h2>第一站：探索我的十二心源</h2><p>先看見自己重視的方向，再選擇一個情緒、界線或生活小練習。可以稍後再答，安定方法隨時可用。</p><div class="member-actions"><a class="button" href="#heartsource">探索十二心源</a><a class="text-button" href="#journey">直接選一個練習</a></div></section>':''}${syncPanel()}<section class="member-card"><h2>備份與連線</h2><div class="member-actions"><button class="button secondary" id="member-local-export">下載本機完整備份</button>${remote?.state?'<button class="button secondary" id="member-cloud-export">下載雲端完整備份</button>':''}<button class="text-button" id="member-refresh">重新連線</button></div><p class="member-meta">備份包含私人文字及答案，請自行保管。雲端保存不代表端對端加密，資料庫維護者在技術上仍可能存取內容。</p></section>${session?.signedIn&&connected?`<section class="member-card"><h2>管理自己的雲端資料</h2><p>刪除會移除這個帳號的完整同步備份、雲端測驗與保存選擇，並停止後續上傳。本機內容與已下載檔案仍保留；Google／Email 登入帳號不會因此刪除。</p><button class="text-button member-danger" id="member-delete">刪除我的全部雲端資料</button></section>${session.isAdmin?'<a class="button secondary" href="#admin-stats">查看管理者整體統計</a>':''}`:''}</div>`;}
function bind(){
 $('#member-google')?.addEventListener('click',()=>void run(()=>A.google()));
 $('#member-email-form')?.addEventListener('submit',e=>{e.preventDefault();email=$('#member-email').value.trim();void run(async()=>{await A.email(email);codeSent=true;message=A.config.emailMode==='otp'?'若此信箱可用，將收到登入驗證碼。請查看信箱與垃圾郵件。':'若此信箱符合寄信條件，將收到登入連結。請查看信箱與垃圾郵件，並在同一個瀏覽器開啟。';});});
 $('#member-code-form')?.addEventListener('submit',e=>{e.preventDefault();const code=$('#member-code').value.trim();void run(async()=>{await A.verify(email,code);codeSent=false;message='已完成登入驗證。';await refresh();});});
 $('#member-refresh')?.addEventListener('click',()=>void run(refresh));
 $('#member-local-export')?.addEventListener('click',()=>void run(()=>download(D.capture(localStorage),'local')));
 $('#member-cloud-export')?.addEventListener('click',()=>void run(()=>download(remote?.state,'cloud')));
 $('#member-enable')?.addEventListener('click',()=>confirm('啟用完整資料同步？','這會允許保存包含十二心源在內的測驗與草稿、花園、私人日記、心情、自我整理，以及練習進度與最多 60 個情緒觀察點。並啟用新測驗的後端保存。完整備份仍需選擇本機或雲端版本；不會自動合併帳號或開啟統計。',async()=>{preferences=await call('member/preferences',{method:'POST',body:JSON.stringify({enabled:true,noticeVersion:preferences.noticeVersion})});session.cloud=true;window.dispatchEvent(new Event('mindsea-cloud-preferences-change'));message='已啟用。請選擇同步本機內容，或載入雲端版本。';}));
 $('#member-pause')?.addEventListener('click',()=>void run(async()=>{clearTimeout(timer);timer=0;meta.enabled=false;saveMeta();preferences=await call('member/preferences',{method:'POST',body:JSON.stringify({enabled:false,noticeVersion:preferences.noticeVersion})});message='已暫停完整同步，既有雲端內容仍保留。';}));
 $('#member-push')?.addEventListener('click',()=>confirm('將本機版本存到這個帳號？','包含此裝置的測驗、花園、日記、心情與自我整理。會取代目前顯示的雲端版本，建議先下載兩邊備份；其他裝置若剛更新，系統會拒絕覆寫。',async()=>{if(saving)throw Error('上一份同步尚在傳送，請稍後再試。');await push(remote.revision);}));
 $('#member-pull')?.addEventListener('click',()=>confirm('載入此帳號的雲端版本？','這會取代此裝置的測驗、花園、日記、心情及草稿。請先下載本機備份；不會重新領取成長獎勵。',async()=>{if(saving)throw Error('上一份同步尚在傳送，請稍後再試。');const r=await call('member/state');if(!r.state)throw Error('雲端版本已被刪除，沒有變更本機內容。');D.apply(localStorage,r.state);meta={userId:session.userId,revision:r.revision,fingerprint:await fingerprint(r.state),enabled:preferences.enabled};saveMeta();location.reload();}));
 $('#member-adopt')?.addEventListener('click',()=>confirm('將本機資料改由目前帳號保存？','只有這些內容確實屬於你時才繼續。這不會合併兩個登入帳號，也不會更動前一帳號的雲端資料。之後仍須手動選擇同步本機版本；建議先下載備份。',async()=>{meta={userId:session.userId,enabled:false};saveMeta();blocked=false;message='已確認本機資料歸屬。請選擇同步本機內容，或保留雲端版本。';}));
 $('#member-fresh')?.addEventListener('click',()=>confirm('以空白資料開始目前帳號？','會清除此裝置的測驗、草稿、花園、日記、心情及自我整理；另一個帳號的雲端內容不受影響。請先下載本機備份。',async()=>{const state={schemaVersion:1,garden:MindseaGrowth.fresh(),reflection:MindseaReflection.fresh(),history:MindseaTestHistory.fresh(),answers:{}};D.apply(localStorage,state);meta={userId:session.userId,enabled:false};saveMeta();location.reload();}));
 $('#member-delete')?.addEventListener('click',()=>confirm('刪除全部雲端資料？','此操作會刪除目前帳號的完整同步內容與所有雲端測驗；不會刪除本機內容與下載備份。',async()=>{if(saving)throw Error('上一份同步尚在傳送，請稍後再試。');meta.enabled=false;saveMeta();clearTimeout(timer);timer=0;await call('account-data',{method:'DELETE',body:'{}'});globalThis.MindseaCloud?.resetAccount?.(session.userId);message='全部雲端資料已刪除，後續上傳已停止。';await refresh();}));
 $('#member-signout')?.addEventListener('click',()=>confirm('登出並清除此裝置的會員內容？','會清除此瀏覽器的測驗、草稿、花園、日記、心情與自我整理。雲端內容仍保留。若還有未同步的變更，請先下載本機備份。',async()=>{if(saving)throw Error('上一份同步尚在傳送，請稍後再試。');clearTimeout(timer);timer=0;++epoch;meta.enabled=false;saveMeta();const userId=session.userId;await A.signout();for(const key of Object.values(D.KEYS))localStorage.removeItem(key);localStorage.removeItem('heartsea-answers');globalThis.MindseaCloud?.resetAccount?.(userId);location.reload();}));
 if(busy)app.querySelectorAll('button,input').forEach(n=>{n.disabled=true;});
}
const previous=render;
render=function(){if(session?.signedIn&&meta.userId&&meta.userId!==session.userId&&!onPage()){location.hash='#member';return;}if(!onPage()){previous();return;}canvasVersion++;activeCanvas=null;$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');app.innerHTML=page();document.title='我的心海帳號｜心海獸';bind();};
const link=document.createElement('a');link.href='#member';link.dataset.nav='member';link.textContent='我的帳號';$('#navigation').appendChild(link);
window.addEventListener('mindsea-auth-change',()=>{++epoch;connected=false;blocked=true;clearTimeout(timer);timer=0;void refresh();});
window.addEventListener('online',()=>void refresh());
window.addEventListener('storage',e=>{if(Object.values(D.KEYS).includes(e.key)||e.key===META){connected=false;blocked=true;clearTimeout(timer);timer=0;message='另一個分頁已變更資料，請重新整理此頁後再同步。';repaint();}});
window.addEventListener('beforeunload',e=>{if(eligible()&&(saving||timer)){e.preventDefault();e.returnValue='';}});
void A.ready.then(()=>{authError=A.error;if(A.notice)message=A.notice;return refresh();});
render();
})();

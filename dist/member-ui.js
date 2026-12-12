(function(){
'use strict';
const D=globalThis.MindseaMemberData,A=globalThis.MindseaAuth,META='mindsea-member-device-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let session=null,preferences=null,remote=null,meta={},message='',busy=false,connected=false,blocked=false,timer=0,saving=false,epoch=0,email='',codeSent=false,authError='',refreshPending=false,pendingInput=false;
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
function bindDevice(revision,hash,enabled=true){meta={userId:session.userId,revision,fingerprint:hash,enabled};saveMeta();}
function conflict(copy='這台裝置與雲端都有不同進度。兩份都已保留，請到會員中心選擇要接著使用的版本。'){blocked=true;message=copy;if(!onPage())globalThis.toast?.(copy);}
function loadCloud(row,hash,expected,stamp){
 if(stamp!==epoch||!session?.signedIn)return false;
 if(expected!==undefined&&(pendingInput||JSON.stringify(D.capture(localStorage))!==expected)){conflict('讀取雲端時，這台裝置也有新修改。兩份進度都已保留，請選擇版本。');return false;}
 D.apply(localStorage,row.state);bindDevice(row.revision,hash,preferences.enabled);remote=row;
 message='已自動載入這個帳號的最新進度。';location.reload();return true;
}
async function reconcile(stamp){
 const local=D.capture(localStorage),serialized=JSON.stringify(local),empty=D.isEmpty(local),hash=await fingerprint(local);
 const remoteHash=remote.state?await fingerprint(D.normalize(remote.state)):null;
 if(stamp!==epoch)return;
 if(JSON.stringify(D.capture(localStorage))!==serialized){conflict('連線時有新的本機修改，請重新連線後繼續。');return;}
 const foreign=meta.userId&&meta.userId!==session.userId;
 if(foreign&&!empty){conflict('這台裝置還留有另一個帳號的資料，已停止自動上傳。');return;}
 if(meta.userId===session.userId&&meta.localPaused&&preferences.enabled){preferences=await call('member/preferences',{method:'POST',body:JSON.stringify({enabled:false,noticeVersion:preferences.noticeVersion})});if(stamp!==epoch)return;window.dispatchEvent(new Event('mindsea-cloud-preferences-change'));}
 if(!preferences.enabled){if(!foreign){meta.enabled=false;delete meta.localPaused;}saveMeta();message='自動備份已暫停，既有雲端內容仍保留。';return;}
 // Defaults are service settings; they never enable statistical consent.
 if(preferences.configured===false||preferences.current===false){
  preferences=await call('member/preferences',{method:'POST',body:JSON.stringify({enabled:true,noticeVersion:preferences.noticeVersion})});
  if(stamp!==epoch)return;session.cloud=true;window.dispatchEvent(new Event('mindsea-cloud-preferences-change'));
 }
 if(remoteHash===hash){bindDevice(remote.revision,hash);message='全部內容已自動備份。';return;}
 if(!remote.state&&(!remote.revision||meta.userId===session.userId&&meta.revision===remote.revision)){
  bindDevice(remote.revision,empty?hash:null);
  if(empty)message='自動備份已就緒，開始探索就會保存進度。';else await autosave(true);
  return;
 }
 const sameOwner=meta.userId===session.userId,clean=sameOwner&&meta.fingerprint===hash;
 if(remote.state&&(clean||empty&&(!sameOwner||!meta.fingerprint))){loadCloud(remote,remoteHash,serialized,stamp);return;}
 if(sameOwner&&meta.revision===remote.revision&&meta.fingerprint===remoteHash){meta.enabled=true;saveMeta();await autosave(true);return;}
 conflict();
}
async function refresh(){
 if(saving){refreshPending=true;return;}
 const stamp=++epoch;connected=false;clearTimeout(timer);timer=0;
 try{
  const next=await call('session');if(stamp!==epoch)return;
  session=next;preferences=null;remote=null;blocked=false;
  if(next.signedIn&&next.available){
   const [p,r]=await Promise.all([call('member/preferences'),call('member/state')]);if(stamp!==epoch)return;
   preferences=p;remote=r;connected=true;await reconcile(stamp);
  }
 }catch(e){if(stamp===epoch){connected=false;message=e.message+' 本機內容仍保留。';}}
 if(blocked&&session?.signedIn&&meta.userId&&meta.userId!==session.userId&&!onPage())location.hash='#member';
 repaint();
}
function eligible(){return !!(connected&&session?.signedIn&&preferences?.enabled&&meta.enabled&&meta.userId===session.userId&&!blocked);}
async function push(expected=meta.revision){
 if(!session?.signedIn||!connected||!preferences?.enabled)throw Error('請先登入，並確認自動備份沒有暫停。');
 if(meta.userId&&meta.userId!==session.userId)throw Error('這台裝置仍屬於另一個帳號，請先下載備份，再載入目前帳號的雲端資料或建立空白資料。');
 const stamp=epoch,userId=session.userId,state=D.capture(localStorage),hash=await fingerprint(state);
 try{
  const result=await call('member/state',{method:'POST',body:JSON.stringify({revision:expected,state})});
  if(stamp!==epoch||userId!==session?.userId)return;
  remote={...result,state};meta={userId,revision:result.revision,fingerprint:hash,enabled:true};saveMeta();blocked=false;message='全部內容已成功自動備份。';
 }catch(e){if(e.status===409&&stamp===epoch){blocked=true;message=e.message;try{remote=await call('member/state');}catch{}}throw e;}
}
async function autosave(force=false){
 if(!eligible()||saving||busy&&!force)return;saving=true;const stamp=epoch;let succeeded=false;
 try{if(await fingerprint(D.capture(localStorage))===meta.fingerprint){message='全部內容已自動備份。';return;}await push();succeeded=true;}catch(e){if(stamp===epoch)message=e.message+' 本機內容仍保留，可回會員中心重試。';}finally{saving=false;repaint();if(refreshPending){refreshPending=false;void refresh();}}
 // Capture edits made while the request was in flight without replaying a route render.
 if(succeeded&&stamp===epoch&&eligible())try{if(await fingerprint(D.capture(localStorage))!==meta.fingerprint)changed();}catch(e){blocked=true;message=e.message;repaint();}
}
function changed(){pendingInput=false;if(!eligible())return;clearTimeout(timer);timer=0;message='已保存在裝置，等待同步…';timer=setTimeout(()=>{timer=0;void autosave();},1800);}
globalThis.MindseaMember={changed,refresh,get enabled(){return eligible();},get localAccountMatches(){return connected&&session?.signedIn&&meta.userId===session.userId&&!blocked;},get message(){return message;}};
function loginPanel(){
 if(authError)return `<p class="member-warning" role="alert">${esc(authError)}</p>`;
 if(A.config?.provider==='supabase'&&!A.config.enabled)return '<p class="member-warning" role="alert">會員登入設定尚未完整，請網站擁有者確認服務設定後重試。</p>';
 if(!A.config?.enabled)return `<div class="member-notice"><h2>Google／Email 登入準備中</h2><p>會員介面已建置，驗證服務尚待網站擁有者設定。目前仍是私人測試站。</p>${!session?.signedIn?'<a class="button secondary" target="_top" href="/signin-with-chatgpt?return_to=%2F%23member">使用現有網站帳號測試</a>':'<p>目前使用網站帳號測試；這與未來的 Google／Email 會員是不同身分，不會依相同 Email 自動合併資料。</p>'}</div>`;
 if(session?.signedIn)return '';
 const otp=A.config.emailMode==='otp',google=A.config.googleEnabled===true;
 return `<section class="member-card"><h2>讓這段旅程，跟著你一起走</h2><p class="member-notice">登入後預設自動備份這台裝置的測驗、草稿、花園、日記、心情與練習進度；可隨時暫停或刪除。匿名統計另行選擇，預設不參加。</p><p>${otp?'以 Email 驗證碼登入／建立帳號。':'輸入 Email，從信件中的連結登入，不需要密碼。'}</p>${google?`<button class="button secondary member-google" id="member-google" ${busy?'disabled':''}>使用 Google 繼續</button><div class="member-divider">或使用 Email</div>`:''}${A.config.emailTestOnly?'<p class="member-notice">目前是私人登入測試，請使用註冊 Supabase 的專案團隊信箱。</p>':''}<form id="member-email-form"><label class="member-field">Email<input id="member-email" type="email" autocomplete="email" required maxlength="254" value="${esc(email)}"></label><button class="button" ${busy?'disabled':''}>${otp?(codeSent?'重新寄送驗證碼':'寄送登入驗證碼'):(codeSent?'重新寄送登入連結':'寄送登入連結')}</button></form>${otp&&codeSent?'<form id="member-code-form"><label class="member-field">Email 驗證碼<input id="member-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,8}" minlength="6" maxlength="8" required></label><button class="button secondary">驗證並登入</button></form>':''}${!otp?`<p class="member-meta">${codeSent?'請查看收件匣與垃圾郵件，點信中的 Sign in 或 Confirm email address。':'收到信後，點選信中的登入連結即可返回這裡。'}請在申請登入的同一個瀏覽器開啟連結；手機信箱若另開瀏覽器，請將連結貼回原瀏覽器。</p>`:''}</section>`;
}
function syncPanel(){
 if(!session?.signedIn)return '';
 if(!session.available)return '<section class="member-card"><h2>雲端暫時無法連線</h2><p>進度仍保存在這台裝置，重新連線後會接續備份。</p></section>';
 if(!connected)return '<section class="member-card"><p>正在連接自動備份，請稍後或按重新連線。</p></section>';
 const foreign=meta.userId&&meta.userId!==session.userId,auto=eligible();
 let state=null;try{state=D.capture(localStorage);}catch{}
 return `<section class="member-card"><div class="member-card-heading"><h2>自動雲端備份</h2><span class="member-badge">${saving?'正在備份':auto?'自動備份中':preferences.enabled?'等待選擇版本':'已暫停'}</span></div><p>登入後預設自動保存測驗答案與結果、未完成草稿、八家族成長與日記、心情、自我整理、練習進度與情緒觀察點，不需再按啟用或手動上傳。</p><p>新裝置沒有本機進度時，會自動載入這個帳號的雲端進度。若兩邊都有不同修改，會先保留兩份，避免互相覆寫。</p><p class="member-meta">最近雲端備份：${esc(date(remote?.updatedAt))} · 版本 ${remote?.revision||0}</p>${state?`<div class="member-metrics"><div><strong>${state.history.records.length}</strong><span>本機測驗紀錄</span></div><div><strong>${state.reflection.entries.length}</strong><span>心情片段</span></div><div><strong>${Object.keys(state.reflection.topics).length}</strong><span>探索主題</span></div></div>`:''}${foreign?'<p class="member-warning" role="alert">這台裝置留有另一個帳號的資料，尚未上傳。請先下載本機備份，再載入此帳號進度，或確認資料歸屬。</p>':''}${blocked?'<p class="member-warning" role="alert">兩份進度都已保留。選好要接著使用的版本後，會恢復自動備份。</p>':''}<div class="member-actions">${!preferences.enabled?'<button class="button" id="member-resume">恢復自動備份</button>':'<button class="text-button" id="member-pause">暫停自動備份</button>'}${blocked&&!foreign?'<button class="button" id="member-push">使用這台裝置的進度</button>':''}${blocked&&remote?.state?'<button class="button secondary" id="member-pull">使用此帳號的雲端進度</button>':''}${foreign?'<button class="button secondary" id="member-fresh">清除這台裝置舊資料，載入此帳號</button><button class="text-button" id="member-adopt">這些本機內容是我的，改由此帳號保存</button>':''}</div><p class="member-meta">頁面開啟且有網路時自動備份；離開前請確認備份成功。統計預設不開啟；心情、自我整理與日記不進入統計，也不送給 AI。<a href="#cloud-tests">查看測驗紀錄與統計選擇</a></p></section><section class="member-card"><h2>回看我留下的線索</h2><div class="member-links"><a href="#self-map/tests">測驗歷史與結果</a><a href="#cloud-tests">經後端計分的雲端測驗</a><a href="#garden">花園與夥伴成長</a><a href="#self-map">心情與自我地圖</a></div><p class="member-meta">同一帳號登入後，自動接續自己的進度；有版本差異時才需要選擇。</p></section>`;
}
function page(){return `<div class="container member-shell"><p class="eyebrow">YOUR JOURNEY, TOGETHER</p><h1>我的心海帳號</h1><p class="member-lead">換一個裝置，讓自己的故事接著走。</p><p class="member-status" role="status">${esc(message)}</p>${loginPanel()}${session?.signedIn?`<section class="member-account"><div><strong>${esc(session.email||'已登入的心海帳號')}</strong><p>${session.authProvider==='supabase'?'Google／Email 會員':'目前以網站帳號測試'}</p></div><button class="text-button" id="member-signout">登出並清除此裝置會員內容</button></section>`:''}${session?.signedIn?'<section class="member-card ds-membership-start"><h2>從一份心理測驗開始收藏</h2><p>從個性、情緒、人際、戀愛、價值或工作條件選一個主題。完成後自動留下紀錄，也能分享給朋友或自行匯出給 AI。</p><div class="member-actions"><a class="button" href="#tests">選一份心理測驗</a><a class="text-button" href="#awareness/practices">直接選一個練習</a></div></section>':''}${syncPanel()}<section class="member-card"><h2>備份與連線</h2><div class="member-actions"><button class="button secondary" id="member-local-export">下載本機完整備份</button>${remote?.state?'<button class="button secondary" id="member-cloud-export">下載雲端完整備份</button>':''}<button class="text-button" id="member-refresh">重新連線</button></div><p class="member-meta">備份包含私人文字及答案，請自行保管。雲端保存不代表端對端加密，資料庫維護者在技術上仍可能存取內容。</p></section>${session?.signedIn&&connected?`<section class="member-card"><h2>管理自己的雲端資料</h2><p>刪除會移除完整備份、雲端測驗與統計選擇，並保留停止備份設定，避免自動重建。本機內容與已下載檔案仍保留；Google／Email 登入帳號不會因此刪除。</p><button class="text-button member-danger" id="member-delete">刪除我的全部雲端資料</button></section>${session.isAdmin?'<a class="button secondary" href="#admin-stats">查看管理者整體統計</a>':''}`:''}</div>`;}
function bind(){
 $('#member-google')?.addEventListener('click',()=>void run(()=>A.google()));
 $('#member-email-form')?.addEventListener('submit',e=>{e.preventDefault();email=$('#member-email').value.trim();void run(async()=>{await A.email(email);codeSent=true;message=A.config.emailMode==='otp'?'若此信箱可用，將收到登入驗證碼。請查看信箱與垃圾郵件。':'若此信箱符合寄信條件，將收到登入連結。請查看信箱與垃圾郵件，並在同一個瀏覽器開啟。';});});
 $('#member-code-form')?.addEventListener('submit',e=>{e.preventDefault();const code=$('#member-code').value.trim();void run(async()=>{await A.verify(email,code);codeSent=false;message='已完成登入驗證。';await refresh();});});
 $('#member-refresh')?.addEventListener('click',()=>void run(refresh));
 $('#member-local-export')?.addEventListener('click',()=>void run(()=>download(D.capture(localStorage),'local')));
 $('#member-cloud-export')?.addEventListener('click',()=>void run(()=>download(remote?.state,'cloud')));
 $('#member-resume')?.addEventListener('click',()=>void run(async()=>{
  if(saving)throw Error('上一份備份還在傳送，請稍後再試。');
  if(meta.userId&&meta.userId!==session.userId)throw Error('請先確認這台裝置的資料歸屬。');
  preferences=await call('member/preferences',{method:'POST',body:JSON.stringify({enabled:true,noticeVersion:preferences.noticeVersion})});
  delete meta.localPaused;meta.enabled=true;saveMeta();
  if(!remote?.state)bindDevice(remote?.revision||0,null);
  session.cloud=true;window.dispatchEvent(new Event('mindsea-cloud-preferences-change'));await refresh();
 }));
 $('#member-pause')?.addEventListener('click',()=>void run(async()=>{
  ++epoch;clearTimeout(timer);timer=0;meta.enabled=false;meta.localPaused=true;saveMeta();
  preferences=await call('member/preferences',{method:'POST',body:JSON.stringify({enabled:false,noticeVersion:preferences.noticeVersion})});
  delete meta.localPaused;saveMeta();session.cloud=false;session.statistics=false;window.dispatchEvent(new Event('mindsea-cloud-preferences-change'));message='已暫停自動備份與新測驗上傳，既有雲端內容仍保留。';
 }));
 $('#member-push')?.addEventListener('click',()=>confirm('使用這台裝置的進度？','會以這台裝置的完整進度更新雲端。請先下載兩份備份；若其他裝置剛更新，系統仍會拒絕覆寫。',async()=>{if(saving)throw Error('上一份備份仍在傳送，請稍後再試。');await push(remote.revision);}));
 $('#member-pull')?.addEventListener('click',()=>confirm('使用此帳號的雲端進度？','會取代這台裝置的測驗、草稿、花園與私人紀錄。請先下載本機備份；不會重新領取成長獎勵。',async()=>{if(saving)throw Error('上一份備份仍在傳送，請稍後再試。');const stamp=epoch,r=await call('member/state');if(!r.state)throw Error('雲端進度已刪除，本機內容未變更。');const hash=await fingerprint(D.normalize(r.state));loadCloud(r,hash,undefined,stamp);}));
 $('#member-adopt')?.addEventListener('click',()=>confirm('這些本機內容屬於目前帳號？','確認後會由目前帳號保存，不會合併登入身分。若雲端也有進度，仍會先保留兩份讓你選擇。',async()=>{bindDevice(undefined,null,false);blocked=false;await refresh();}));
 $('#member-fresh')?.addEventListener('click',()=>confirm('清除這台裝置的舊帳號資料？','先下載本機備份。清除後會接續目前登入帳號的進度，舊帳號的雲端資料不受影響。',async()=>{const state={schemaVersion:1,garden:MindseaGrowth.fresh(),reflection:MindseaReflection.fresh(),history:MindseaTestHistory.fresh(),answers:{}};D.apply(localStorage,state);bindDevice(undefined,null,false);await refresh();}));
 $('#member-delete')?.addEventListener('click',()=>confirm('刪除全部雲端進度？','會刪除完整備份、雲端測驗與統計選擇，並保留停止備份設定，避免下次登入自動重建。本機內容與下載檔案不會刪除。',async()=>{if(saving)throw Error('上一份備份仍在傳送，請稍後再試。');meta.enabled=false;meta.localPaused=true;saveMeta();clearTimeout(timer);timer=0;await call('account-data',{method:'DELETE',body:'{}'});globalThis.MindseaCloud?.resetAccount?.(session.userId);message='雲端進度已刪除，自動備份已暫停。';await refresh();}));
 $('#member-signout')?.addEventListener('click',()=>confirm('登出並清除此裝置的會員內容？','會清除此瀏覽器的測驗、草稿、花園、日記、心情與自我整理。雲端內容仍保留。若還有未同步的變更，請先下載本機備份。',async()=>{if(saving)throw Error('上一份同步尚在傳送，請稍後再試。');clearTimeout(timer);timer=0;++epoch;meta.enabled=false;saveMeta();const userId=session.userId;await A.signout();for(const key of Object.values(D.KEYS))localStorage.removeItem(key);localStorage.removeItem('heartsea-answers');globalThis.MindseaCloud?.resetAccount?.(userId);location.reload();}));
 if(busy)app.querySelectorAll('button,input').forEach(n=>{n.disabled=true;});
}
const previous=render;
render=function(){if(session?.signedIn&&blocked&&meta.userId&&meta.userId!==session.userId&&!onPage()){location.hash='#member';return;}if(!onPage()){previous();return;}canvasVersion++;activeCanvas=null;$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');app.innerHTML=page();document.title='我的心海帳號｜心海獸';bind();};
const link=document.createElement('a');link.href='#member';link.dataset.nav='member';link.textContent='我的帳號';$('#navigation').appendChild(link);
window.addEventListener('mindsea-auth-change',()=>{++epoch;connected=false;blocked=true;clearTimeout(timer);timer=0;void refresh();});
window.addEventListener('input',e=>{if(!['member-email','member-code'].includes(e.target?.id)&&!e.target?.closest?.('.filters,.th-filter,.ds-filters'))pendingInput=true;},true);
window.addEventListener('online',()=>void refresh());
window.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&timer&&eligible()){clearTimeout(timer);timer=0;void autosave(true);}});
window.addEventListener('storage',e=>{if(Object.values(D.KEYS).includes(e.key)||e.key===META){connected=false;blocked=true;clearTimeout(timer);timer=0;message='另一個分頁已變更資料，請重新整理此頁後再同步。';repaint();}});
window.addEventListener('beforeunload',e=>{if(eligible()&&(saving||timer)){e.preventDefault();e.returnValue='';}});
void A.ready.then(()=>{authError=A.error;if(A.notice)message=A.notice;return refresh();});
render();
})();

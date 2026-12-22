(function(){
'use strict';
const D=globalThis.MindseaMemberData,A=globalThis.MindseaAuth,META='mindsea-member-device-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let session=null,preferences=null,remote=null,meta={},message='',busy=false,connected=false,blocked=false,timer=0,saving=false,epoch=0,email='',codeSent=false,authError='',operationError='',refreshPending=false,pendingInput=false;
try{meta=JSON.parse(localStorage.getItem(META)||'{}')||{};}catch{}
const ownRecordsPage=()=>location.hash==='#self-map/tests'||location.hash.startsWith('#test-record/');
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
async function run(action){if(busy)return;busy=true;operationError='';repaint();try{await action();}catch(e){message=e.message;operationError=e.message;if(!onPage())globalThis.toast?.(e.message);}finally{busy=false;repaint();}}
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
 if(blocked&&session?.signedIn&&meta.userId&&meta.userId!==session.userId&&!onPage()&&!ownRecordsPage())location.hash='#member';
 if(stamp===epoch&&connected)window.dispatchEvent(new Event('mindsea-member-ready'));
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
function signout(){if(busy)return;if(!session?.signedIn){globalThis.toast?.('正在確認帳號，請稍後再試。');return;}confirm('登出並清除此裝置的會員內容？','會清除此瀏覽器的測驗、草稿、花園、日記、心情與自我整理。雲端內容仍保留。若還有未同步的變更，請先下載本機備份。',async()=>{if(saving)throw Error('上一份同步尚在傳送，請稍後再試。');clearTimeout(timer);timer=0;++epoch;meta.enabled=false;saveMeta();const userId=session.userId;await A.signout();for(const key of Object.values(D.KEYS))localStorage.removeItem(key);localStorage.removeItem('heartsea-answers');globalThis.MindseaCloud?.resetAccount?.(userId);location.reload();});}
globalThis.MindseaMember={changed,refresh,signout,get enabled(){return eligible();},get foreignData(){return !!(session?.signedIn&&meta.userId&&meta.userId!==session.userId);},get localAccountMatches(){return connected&&session?.signedIn&&meta.userId===session.userId&&!blocked;},get message(){return message;}};
function loginPanel(){
 if(authError)return `<p class="member-warning" role="alert">${esc(authError)}</p>`;
 if(A.config?.provider==='supabase'&&!A.config.enabled)return '<p class="member-warning" role="alert">會員登入設定尚未完整，請網站擁有者確認服務設定後重試。</p>';
 if(!A.config?.enabled)return `<div class="member-notice"><h2>Google／Email 登入準備中</h2><p>會員介面已建置，驗證服務尚待網站擁有者設定。目前仍是私人測試站。</p>${!session?.signedIn?'<a class="button secondary" target="_top" href="/signin-with-chatgpt?return_to=%2F%23member">使用現有網站帳號測試</a>':'<p>目前使用網站帳號測試；這與未來的 Google／Email 會員是不同身分，不會依相同 Email 自動合併資料。</p>'}</div>`;
 if(session?.signedIn)return '';
 const otp=A.config.emailMode==='otp',google=A.config.googleEnabled===true;
 return `<section class="member-card"><h2>讓這段旅程，跟著你一起走</h2><p class="member-notice">登入後自動載入你的測驗紀錄，完成測驗就會保存至帳號。草稿與其他探索進度也會自動保存；可在帳號設定停止記錄或刪除。匿名統計預設不參加。</p><p>${otp?'以 Email 驗證碼登入／建立帳號。':'輸入 Email，從信件中的連結登入，不需要密碼。'}</p>${google?`<button class="button secondary member-google" id="member-google" ${busy?'disabled':''}>使用 Google 繼續</button><div class="member-divider">或使用 Email</div>`:''}${A.config.emailTestOnly?'<p class="member-notice">目前是私人登入測試，請使用註冊 Supabase 的專案團隊信箱。</p>':''}<form id="member-email-form"><label class="member-field">Email<input id="member-email" type="email" autocomplete="email" required maxlength="254" value="${esc(email)}"></label><button class="button" ${busy?'disabled':''}>${otp?(codeSent?'重新寄送驗證碼':'寄送登入驗證碼'):(codeSent?'重新寄送登入連結':'寄送登入連結')}</button></form>${otp&&codeSent?'<form id="member-code-form"><label class="member-field">Email 驗證碼<input id="member-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,8}" minlength="6" maxlength="8" required></label><button class="button secondary">驗證並登入</button></form>':''}${!otp?`<p class="member-meta">${codeSent?'請查看收件匣與垃圾郵件，點信中的 Sign in 或 Confirm email address。':'收到信後，點選信中的登入連結即可返回這裡。'}請在申請登入的同一個瀏覽器開啟連結；手機信箱若另開瀏覽器，請將連結貼回原瀏覽器。</p>`:''}</section>`;
}
function accountPanel(){
 if(!session?.signedIn)return '';
 const foreign=meta.userId&&meta.userId!==session.userId;
 const recovery=blocked?`<section class="member-card"><h2>其他探索進度需要確認</h2><p class="member-warning">${foreign?'這台裝置還有另一個帳號的探索內容，沒有放進目前帳號。':'兩台裝置的草稿或其他探索進度不同，已保留兩份。測驗結果仍可在我的測驗紀錄查看。'}</p><div class="member-actions"><a class="button" href="#self-map/tests">查看我的測驗結果</a><button class="text-button" id="member-local-export">下載待確認內容</button>${remote?.state?'<button class="text-button" id="member-cloud-export">下載帳號進度備份</button>':''}${!foreign?'<button class="button secondary" id="member-push">保留這台裝置的其他進度</button>':''}${remote?.state?'<button class="button secondary" id="member-pull">接續帳號的其他進度</button>':''}${foreign?'<button class="text-button" id="member-fresh">清除舊帳號內容，接續目前帳號</button>':''}</div></section>`:'';
 return `${recovery}${connected&&(!preferences.enabled||session.cloud===false)?'<section class="member-card"><h2>帳號記錄已停止</h2><p>先前的停止記錄或刪除設定已保留。既有結果仍可查看，重新開始後才會保存新內容。</p><button class="button secondary" id="member-resume">重新開始記錄</button></section>':''}`;
}
function settingsPage(){
 const status=globalThis.MindseaCloud?.state?.();
 return `<div class="container member-shell"><a class="account-settings-back" href="#member">回我的帳號</a><p class="eyebrow">ACCOUNT SETTINGS</p><h1>帳號設定</h1><p id="record-save-status" class="member-status" role="status">${esc(session?.signedIn?(status?.message||'正在讀取帳號紀錄…'):message)}</p>${operationError?`<p class="member-warning" role="alert">${esc(operationError)}</p>`:''}${loginPanel()}${session?.signedIn?`<section class="member-account"><div><strong>${esc(session.email||'已登入的心海帳號')}</strong><p>${session.authProvider==='supabase'?'Google／Email 會員':'目前以網站帳號測試'}</p></div></section>`:''}${accountPanel()}${session?.signedIn&&connected?`<section class="member-card"><h2>整體統計（選填）</h2><label class="cloud-check"><input type="checkbox" id="member-statistics" ${session.statistics?'checked':''} ${!preferences.enabled||session.cloud===false?'disabled':''}>讓經後端計分的測驗參與匿名整體統計</label><p class="member-meta">預設不參加，取消不影響個人紀錄。舊紀錄、私人日記與心情不納入。管理者只看符合最小樣本數的彙整結果。</p><button class="button secondary" id="member-statistics-save" ${!preferences.enabled||session.cloud===false?'disabled':''}>儲存統計選擇</button><p id="member-statistics-status" role="status"></p></section><details class="member-card"><summary>隱私與帳號資料</summary><p>除了測驗結果，草稿、花園、日記、心情與練習進度也會保存至帳號。未登入的作答暫存在目前裝置；換帳號不會自動合併。資料庫維護者技術上仍可能存取內容，並非端對端加密。</p>${preferences.enabled?'<button class="text-button" id="member-pause">停止記錄新資料</button>':''}<p>刪除會移除帳號保存的結果與其他探索內容，並停止繼續記錄。Google／Email 登入身分與已下載的檔案仍保留。</p><button class="text-button member-danger" id="member-delete">刪除我的帳號資料</button></details>${session.isAdmin?'<a class="button secondary" href="#admin-stats">查看管理者整體統計</a>':''}`:''}</div>`;
}
function page(){
 if(session?.signedIn&&location.hash.split('/')[1]==='settings')return settingsPage();
 const error=operationError?`<p class="member-warning" role="alert">${esc(operationError)}</p>`:'';
 if(!session?.signedIn)return `<div class="container member-shell"><p class="eyebrow">YOUR OWN COLLECTION</p><h1>登入帳號</h1>${error}${message?`<p class="member-status" role="status">${esc(message)}</p>`:''}${loginPanel()}</div>`;
 return `<div class="container member-shell account-library"><header class="account-library-heading"><p class="eyebrow">MY EXPLORATION COLLECTION</p><h1>我的帳號</h1><p class="account-library-email">${esc(session.email||'我的測驗收藏')}</p></header>${error}${blocked?`<p class="member-warning">${meta.userId&&meta.userId!==session.userId?'這台裝置有另一個帳號的內容，已停止自動上傳。':'其他探索進度需要確認。'}目前帳號的測驗收藏仍可查看。<a href="#member/settings">前往帳號設定</a></p>`:''}${globalThis.MindseaAccountRecords?.view(session.userId)||'<p role="status">正在載入你的測驗收藏…</p>'}<footer class="account-library-footer"><a href="#member/settings">帳號設定</a></footer></div>`;
}
function bind(){
 globalThis.MindseaAccountRecords?.bind();
 $('#member-statistics-save')?.addEventListener('click',async()=>{const button=$('#member-statistics-save'),note=$('#member-statistics-status'),statistics=$('#member-statistics').checked;button.disabled=true;try{await call('preferences',{method:'POST',body:JSON.stringify({cloud:!!preferences.enabled,statistics,noticeVersion:session.noticeVersion})});session.statistics=statistics;note.textContent='統計選擇已儲存。';window.dispatchEvent(new Event('mindsea-cloud-preferences-change'));}catch(e){note.textContent=e.message;}finally{button.disabled=false;}});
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
 $('#member-delete')?.addEventListener('click',()=>confirm('刪除帳號保存的全部內容？','會刪除測驗結果、草稿、花園與其他探索內容，也會清除此裝置的內容並停止記錄，避免自動建立回來。Google／Email 登入身分與下載檔案仍保留。',async()=>{if(saving)throw Error('上一份備份仍在傳送，請稍後再試。');meta.enabled=false;meta.localPaused=true;saveMeta();clearTimeout(timer);timer=0;await call('account-data',{method:'DELETE',body:'{}'});globalThis.MindseaCloud?.resetAccount?.(session.userId);for(const key of Object.values(D.KEYS))localStorage.removeItem(key);localStorage.removeItem('heartsea-answers');message='帳號資料已刪除，已停止記錄。';location.reload();}));

 if(busy)app.querySelectorAll('button,input').forEach(n=>{n.disabled=true;});
}
const previous=render;
render=function(){if(session?.signedIn&&blocked&&meta.userId&&meta.userId!==session.userId&&!onPage()&&!ownRecordsPage()){location.hash='#member';return;}if(!onPage()){previous();return;}canvasVersion++;activeCanvas=null;$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');app.innerHTML=page();document.title=location.hash==='#member/settings'?'帳號設定｜心海獸':'我的帳號｜心海獸';bind();};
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

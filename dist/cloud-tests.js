(function(){
'use strict';
const H=globalThis.MindseaTestHistory,UI=globalThis.MindseaHistoryUI;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='mindsea-cloud-queue-v1',titles={values:'核心價值觀探索',emotions:'情緒與壓力覺察',self:'個性與行為探索',soul:'舊版八型心海靈譜',heartsource:'十二心源（歷史紀錄）',relationships:'人際互動偏好',romance:'戀愛相處偏好',work:'工作環境偏好'};
let session=null,message='',queueWarning='',busy=false,records=[],cursor=null,loaded=false,currentDetail=null,statistics=null,detailKey='',flushing=false;
let queues={};try{const raw=JSON.parse(localStorage.getItem(key)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))queues=raw;}catch{queueWarning='待上傳資料暫時無法讀取；請保留本機測驗備份。';}
const own=()=>{if(!session?.userId)return null;const id=session.userId;if(!Object.hasOwn(queues,id)||!queues[id]||typeof queues[id]!=='object')Object.defineProperty(queues,id,{value:{pending:{},uploaded:{}},enumerable:true,writable:true,configurable:true});const q=queues[id];q.pending??={};q.uploaded??={};return q;};
function saveQueue(){try{localStorage.setItem(key,JSON.stringify(queues));return true;}catch{queueWarning='待上傳內容目前僅留在本頁；離開前請先匯出本機測驗備份。';return false;}}
const date=value=>value?new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'完成時間未知';
async function call(path,options={}){const response=await fetch('/api/'+path,{credentials:'same-origin',cache:'no-store',...options,headers:{'Content-Type':'application/json','X-Mindsea-Account':session?.userId||'',...await globalThis.MindseaAuth?.headers?.(),...options.headers}});let data;try{data=await response.json();}catch{throw Error('雲端連線沒有回傳可讀資料，本機紀錄仍保留。');}if(!response.ok)throw Error(data.error||'雲端操作未完成。');return data;}
function report(error){message=error.message||'連線未完成，請稍後再試。';render();}
function status(){return `<p class="th-status" role="status">${esc(message)}</p>${queueWarning?`<p class="th-warning" role="alert">${esc(queueWarning)}</p>`:''}`;}
const tabs=()=>'<nav class="th-tabs" aria-label="紀錄來源"><a href="#self-map/tests">本機測驗紀錄</a><a href="#cloud-tests" aria-current="page" class="active">雲端測驗紀錄</a></nav>';
function preferences(){
 if(!session)return '<p role="status">正在確認登入與雲端連線…</p><button class="button secondary" id="cloud-reconnect">重新連線</button>';
 if(!session.signedIn)return '<p>登入後才能把測驗紀錄保存在自己的帳號。本機作答仍可使用。</p><a class="button" href="#member">前往會員登入</a>';
 if(!session.available)return '<p class="th-warning" role="alert">雲端保存暫時無法使用，請先保留本機紀錄或匯出備份。</p><button class="button secondary" id="cloud-reconnect">重新確認連線</button>';
 return `<section class="th-section"><h2>帳號自動保存</h2><p>登入後預設自動備份進度，新完成的測驗會保存題目、答案、分數與結果。${session.cloud?'新測驗自動保存已開啟。':'新測驗保存目前已暫停。'}可到<a href="#member">會員中心</a>管理完整備份、暫停或刪除。</p>${!session.cloud?'<button class="button secondary" id="cloud-resume">恢復新測驗自動保存</button>':''}<h3>整體統計另外選擇</h3><label class="cloud-check"><input type="checkbox" id="cloud-statistics" ${session.statistics?'checked':''}>願意讓現有及未來經後端驗證的測驗作答參與整體統計（可隨時取消）</label><p class="th-meta">不參與統計也能保存自己的紀錄。管理者頁面只提供彙整統計；資料庫維護者在技術上仍可能存取原始資料。匯入的本機舊紀錄不參與統計。</p><button class="button secondary" id="cloud-preferences" ${busy?'disabled':''}>更新統計選擇</button><p class="th-meta">統計預設關閉，私人日記與心情不納入。說明版本：${esc(session.noticeVersion)}</p></section>`;
}
function historyPage(){
 const q=own(),pending=Object.keys(q?.pending||{}).length;
 return `<div class="container r-shell th-page"><h1>我的雲端測驗紀錄</h1><p class="r-sub">登入同一帳號，即可在不同裝置回看已成功上傳的測驗。</p>${tabs()}${status()}${preferences()}${session?.signedIn&&session.available?`<section class="th-section"><h2>上傳與備份</h2><p>目前有 ${pending} 份待上傳。重送同一次提交不會新增重複紀錄。</p><div class="th-detail-actions"><button class="button secondary" id="cloud-retry" ${busy||!session.cloud?'disabled':''}>重試待上傳紀錄</button><button class="button secondary" id="cloud-import-local" ${busy||!session.cloud?'disabled':''}>上傳最多 10 份尚未上傳的本機紀錄</button><button class="button secondary" id="cloud-export" ${busy?'disabled':''}>匯出全部雲端測驗紀錄</button></div><p class="th-meta">舊本機紀錄會隨完整備份保存於帳號；若要另列在此列表，可主動匯入，只作為個人歷史保存，保留原本的已知或未知日期，不當作新作答。這些功能不會增加角色成長值。</p></section><section class="th-section"><div class="th-heading"><h2>已上傳紀錄</h2><button class="text-button" id="cloud-refresh" ${busy?'disabled':''}>重新整理列表</button></div>${loaded?(records.length?`<div class="th-record-list">${records.map(r=>`<article class="th-record"><div><p class="th-date">上傳於 ${esc(date(r.receivedAt))} · ${r.source==='local-import'?'本機匯入':'後端計分'}</p><span class="tag">${esc(r.testTitle)}</span><h3>${esc(r.title)}</h3></div><a class="button secondary" href="#cloud-record/${r.id}">查看這次雲端紀錄</a></article>`).join('')}</div>`:'<p>還沒有成功上傳的測驗紀錄。完成新測驗後會自動保存；暫停者可先恢復保存。</p>'):'<p role="status">正在讀取雲端紀錄…</p>'}${cursor?'<button class="button secondary" id="cloud-more">載入更多紀錄</button>':''}</section><section class="th-section"><h2>移除自己的雲端資料</h2><p>可在單份詳情刪除，或一次刪除此帳號的雲端測驗、保存選擇與待上傳佇列。本機紀錄、會員完整同步備份與匯出的檔案仍保留；要刪除全部雲端內容，請到會員中心。</p><button class="text-button" id="cloud-delete-all" ${busy?'disabled':''}>刪除我的全部雲端測驗資料</button></section>${session.isAdmin?'<p><a class="button secondary" href="#admin-stats">查看整體統計</a></p>':''}`:''}</div>`;
}
function download(items){const url=URL.createObjectURL(new Blob([JSON.stringify({format:'mindsea-test-history',schemaVersion:1,exportedAt:new Date().toISOString(),records:items},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='MindSea-Test-History-Cloud-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function confirmAction(title,copy,action){modal(`<div class="dialog-message"><h2>${esc(title)}</h2><p>${esc(copy)}</p><div class="th-detail-actions"><button class="button" id="cloud-confirm">確認</button><button class="button secondary" id="cloud-cancel">先不要</button></div></div>`);$('#cloud-cancel').onclick=closeModal;$('#cloud-confirm').onclick=()=>{closeModal();run(action);};}
async function run(action){if(busy)return;busy=true;render();try{await action();}catch(error){message=error.message;}finally{busy=false;render();}}
async function list(more=false){const data=await call('attempts'+(more&&cursor?'?cursor='+encodeURIComponent(cursor):''));records=more?[...records,...data.records]:data.records;cursor=data.cursor;loaded=true;const q=own();if(q){data.records.forEach(r=>q.uploaded[r.clientId]=r.id);saveQueue();}}
async function flush(){
 if(flushing||!session?.cloud)return;flushing=true;
 try{const q=own(),account=session.userId;for(const [id,record]of Object.entries(q.pending)){
  if(!session.cloud||session.userId!==account)break;
  const data=await call('attempts',{method:'POST',body:JSON.stringify({clientId:id,source:'completed',testId:record.testId,questionnaireVersion:record.questionnaireVersion,answers:record.answers,startedAt:record.startedAt})});
  q.uploaded[id]=data.record.id;delete q.pending[id];saveQueue();message='測驗已成功上傳至此帳號，可在其他裝置查看。';loaded=false;
 }}catch(error){message=error.message+' 待上傳與本機紀錄仍保留，可稍後重試。';}finally{flushing=false;render();}
}
globalThis.MindseaCloud={resetAccount(id){delete queues[id];saveQueue();if(session?.userId===id){session={...session,cloud:false,statistics:false};records=[];currentDetail=null;loaded=false;}},onCompleted(record){if(!session?.cloud||!session.signedIn||globalThis.MindseaMember?.localAccountMatches===false)return;const q=own();q.pending[record.id]=JSON.parse(JSON.stringify(record));saveQueue();message='結果已在本機保存，正在上傳雲端…';void flush();}};
function bind(){
 $('#cloud-reconnect')?.addEventListener('click',()=>void connect());
 $('#cloud-preferences')?.addEventListener('click',()=>{const cloud=session.cloud,statistics=$('#cloud-statistics').checked;if(statistics&&!cloud){message='請先恢復新測驗保存，再選擇參與統計。';render();return;}run(async()=>{await call('preferences',{method:'POST',body:JSON.stringify({cloud,statistics,noticeVersion:session.noticeVersion})});session={...session,cloud,statistics};message='統計選擇已更新。';if(cloud)await flush();});});
 $('#cloud-resume')?.addEventListener('click',()=>void run(async()=>{await call('preferences',{method:'POST',body:JSON.stringify({cloud:true,statistics:false,noticeVersion:session.noticeVersion})});session={...session,cloud:true,statistics:false};message='已恢復新測驗自動保存；完整進度備份可到會員中心管理。';await flush();}));
 $('#cloud-retry')?.addEventListener('click',()=>void run(flush));
 $('#cloud-refresh')?.addEventListener('click',()=>void run(()=>list()));
 $('#cloud-more')?.addEventListener('click',()=>void run(()=>list(true)));
 $('#cloud-import-local')?.addEventListener('click',()=>{const q=own(),items=UI.records().filter(r=>!q.uploaded[r.id]&&!q.pending[r.id]).slice(-10);if(!items.length){message='目前沒有尚待上傳的本機紀錄。';render();return;}confirmAction('上傳本機測驗紀錄？',`會將 ${items.length} 份題目、答案與結果儲存在目前登入帳號；它們不參與整體統計。`,async()=>{for(const record of items){const data=await call('attempts',{method:'POST',body:JSON.stringify({clientId:record.id,source:'local-import',snapshot:record})});q.uploaded[record.id]=data.record.id;saveQueue();}message=`已上傳 ${items.length} 份本機紀錄。`;await list();});});
 $('#cloud-export')?.addEventListener('click',()=>void run(async()=>{const items=[];let next=null;do{const data=await call('attempts'+(next?'?cursor='+encodeURIComponent(next):''));for(const row of data.records){const detail=await call('attempts/'+row.id);items.push(detail.record);}next=data.cursor;}while(next);download(items);message=`已匯出 ${items.length} 份雲端紀錄，備份含每題答案，請自行保管。`;}));
 $('#cloud-delete-all')?.addEventListener('click',()=>confirmAction('刪除全部雲端測驗資料？','會移除目前帳號的雲端測驗與保存選擇，並停止自動上傳。本機紀錄與會員完整同步備份不會刪除；全部雲端內容請到會員中心刪除。',async()=>{await call('test-data',{method:'DELETE',body:'{}'});delete queues[session.userId];saveQueue();session={...session,cloud:false,statistics:false};records=[];cursor=null;loaded=true;currentDetail=null;message='此帳號的雲端測驗資料已刪除。';}));
}
function bar(label,count,total){return `<div class="th-score"><div><strong>${esc(label)}</strong><span>${count} 次</span></div><div class="th-track" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${Math.min(100,count/total*100)}%"></i></div></div>`;}
function statsPage(){
 if(!session?.isAdmin)return `<div class="container r-shell th-page"><h1>整體統計</h1><p>${session?'這個帳號沒有統計瀏覽權限。':'正在確認權限…'}</p><a href="#cloud-tests" class="button secondary">回雲端測驗紀錄</a></div>`;
 return `<div class="container r-shell th-page"><h1>測驗整體統計</h1><a href="#cloud-tests" class="text-button">回雲端測驗紀錄</a>${status()}${statistics?'<button class="button secondary" id="cloud-export-statistics">下載彙整統計 JSON</button>':''}<p>只納入同意統計的帳號，每個題庫版本採最近一次經後端計分的完成結果。本機匯入不納入。</p><p class="th-meta">至少 ${statistics?.minSample||10} 個不同帳號才顯示；分布含少量樣本時整組隱藏，避免由總數推算。只開放固定的全期間分組，沒有逐人答案與任意交叉篩選。這些措施降低辨識風險，不代表絕對匿名。</p>${statistics?`<p>統計產生時間：${esc(date(statistics.generatedAt))}（每小時更新）</p>${statistics.groups.map(g=>`<section class="th-section"><h2>${titles[g.testId]}</h2><p class="th-meta">題庫版本：${esc(g.versionId)}</p>${g.suppressed?'<p>目前可顯示的樣本不足，暫不提供人數與分布。</p>':`<p>${g.participants} 個作答帳號</p><h3>並列情況</h3>${g.ties?bar('並列結果',g.ties.tied,g.participants)+bar('單一結果',g.ties.single,g.participants):'<p>包含少量樣本，整組分布暫不顯示。</p>'}<h3>結果組合分布</h3>${g.resultGroups?Object.entries(g.resultGroups).map(([label,count])=>bar(g.resultLabels[label],count,g.participants)).join(''):'<p>包含少量樣本，整組分布暫不顯示。</p>'}<details class="th-answers"><summary>查看各題選項分布</summary>${g.questions.map(q=>`<section class="th-section"><h3>${esc(q.text)}</h3>${q.counts?q.options.map(o=>bar(o.label,q.counts[o.value],g.participants)).join(''):'<p>包含少量樣本，此題整組分布暫不顯示。</p>'}</section>`).join('')}</details>`}</section>`).join('')}`:'<p role="status">正在讀取統計…</p>'}</div>`;
}
async function connect(){failedRoutes.clear();try{session=await call('session');message='';if(session.signedIn&&session.available){loaded=false;await flush();}}catch(error){message='目前無法連線雲端，請先保留本機紀錄。';}render();}
const previousRender=render;let requestKey='';const failedRoutes=new Set();
render=function(){
 const [page,id]=location.hash.slice(1).split('/');
 if(['cloud-tests','cloud-record','admin-stats'].includes(page)){
  canvasVersion++;activeCanvas=null;$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');if($('#modal').open)closeModal();app.focus({preventScroll:true});
  if(page==='cloud-tests'){app.innerHTML=historyPage();bind();if(session?.signedIn&&session.available&&!loaded&&!failedRoutes.has('list')&&requestKey!=='list'){requestKey='list';void list().catch(error=>{failedRoutes.add('list');report(error);}).finally(()=>{requestKey='';render();});}}
  if(page==='cloud-record'){
   if(currentDetail&&detailKey===id){const valid=H.normalizeRecord(currentDetail.record);app.innerHTML=valid?UI.snapshot(valid).replaceAll('href="#self-map/tests"','href="#cloud-tests"'):'<p>這份雲端紀錄格式不正確。</p>';
    if(valid){app.querySelector('.th-result')?.insertAdjacentHTML('afterbegin',`<p class="th-meta">${currentDetail.source==='local-import'?'本機匯入：日期與內容為原本裝置提供，不屬於後端驗證的新作答，不參與統計。':'已由後端驗證、計分並保存。'}</p>`);$('#export-one-record').onclick=()=>download([valid]);$('#delete-test-record').textContent='刪除這份雲端紀錄';$('#delete-test-record').onclick=()=>confirmAction('刪除這份雲端紀錄？','其他裝置之後也無法再從雲端讀取。本機紀錄與備份仍保留。',async()=>{await call('attempts/'+id,{method:'DELETE',body:'{}'});currentDetail=null;loaded=false;message='這份雲端紀錄已刪除。';go('cloud-tests');});}
   }else{app.innerHTML=`<div class="container r-shell th-page"><h1>雲端測驗紀錄</h1>${status()}<p>正在讀取這次結果…</p><a href="#cloud-tests">回雲端紀錄</a></div>`;if(session?.signedIn&&requestKey!=='detail:'+id&&detailKey!==id){requestKey='detail:'+id;detailKey=id;currentDetail=null;void call('attempts/'+encodeURIComponent(id)).then(data=>{if(detailKey===id)currentDetail=data;}).catch(error=>{if(detailKey===id)report(error);}).finally(()=>{requestKey='';render();});}}
  }
  if(page==='admin-stats'){app.innerHTML=statsPage();if(session?.isAdmin&&!statistics&&!failedRoutes.has('stats')&&requestKey!=='stats'){requestKey='stats';void call('admin/statistics').then(data=>{statistics=data;}).catch(error=>{failedRoutes.add('stats');report(error);}).finally(()=>{requestKey='';render();});}}
  if(page==='admin-stats')$('#cloud-export-statistics')?.addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(statistics,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='MindSea-Aggregate-Statistics.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  document.title=(page==='admin-stats'?'整體統計':'雲端測驗紀錄')+'｜心海獸';return;
 }
 previousRender();
 app.querySelector('.th-tabs')?.insertAdjacentHTML('beforeend','<a href="#cloud-tests">雲端測驗紀錄</a>');
 if(['self-map','result','soul-result'].includes(page)){const container=app.querySelector('.th-result-link')||app.querySelector('.th-tabs');container?.insertAdjacentHTML('afterend',`<section class="th-result-link"><h2>把測驗留在自己的帳號</h2><p>${esc(message||'登入後預設自動備份進度與新測驗，可到會員中心查看備份狀態。舊紀錄也會隨完整備份保留。')}</p><a class="button secondary" href="#cloud-tests">查看雲端保存與紀錄</a></section>`);}
};
window.addEventListener('online',()=>void connect());
window.addEventListener('mindsea-cloud-preferences-change',()=>void connect());
window.addEventListener('mindsea-auth-change',()=>{session=null;records=[];cursor=null;loaded=false;currentDetail=null;statistics=null;detailKey='';requestKey='';void connect();});
void connect();render();
})();

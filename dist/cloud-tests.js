(function(){
'use strict';
const H=globalThis.MindseaTestHistory,UI=globalThis.MindseaHistoryUI;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='mindsea-cloud-queue-v1',titles={values:'核心價值觀探索',emotions:'情緒與壓力覺察',self:'個性與行為探索',soul:'舊版八型心海靈譜',heartsource:'十二心源（歷史紀錄）',relationships:'人際互動偏好',romance:'戀愛相處偏好',work:'工作環境偏好',harbor:'心海靠岸方式',friendship:'心海默契'};
let session=null,checking=true,loaded=false,message='',queueWarning='',generation=0,working=false,requested=false,retryTimer=0,retries=0,statistics=null,statsLoading=false,acceptedVersion=0;
let queues={};try{const raw=JSON.parse(localStorage.getItem(key)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))queues=raw;}catch{queueWarning='部分待儲存內容暫時無法讀取，請先匯出目前紀錄。';}
const clone=v=>JSON.parse(JSON.stringify(v));
function own(){
 if(!session?.signedIn||!session.userId)return null;const id=session.userId;
 if(!Object.hasOwn(queues,id)||!queues[id]||typeof queues[id]!=='object')Object.defineProperty(queues,id,{value:{},enumerable:true,writable:true,configurable:true});
 const q=queues[id];for(const k of ['pending','uploaded','sources','records','deleting','deleted'])if(!q[k]||typeof q[k]!=='object'||Array.isArray(q[k]))q[k]={};return q;
}
function saveQueue(){try{localStorage.setItem(key,JSON.stringify(queues));queueWarning='';}catch{queueWarning='裝置無法保留待儲存內容；離開前請先匯出紀錄。';}}
const date=value=>value?new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'完成時間未知';
async function call(path,options={}){
 const stamp=generation,account=session?.userId||'',headers=await globalThis.MindseaAuth?.headers?.();
 if(stamp!==generation)throw Object.assign(Error('帳號已改變。'),{stale:true});
 const response=await fetch('/api/'+path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(30000),...options,headers:{'Content-Type':'application/json','X-Mindsea-Account':account,...headers,...options.headers}});
 let data;try{data=await response.json();}catch{throw Error('連線暫時中斷，尚未儲存的結果會保留並重試。');}
 if(stamp!==generation)throw Object.assign(Error('帳號已改變。'),{stale:true});
 if(!response.ok)throw Object.assign(Error(data.error||'紀錄暫時無法讀取，請稍後再試。'),{status:response.status});return data;
}
function records(){
 if(checking&&!session)return [];
 if(!session?.signedIn){let owner;try{owner=JSON.parse(localStorage.getItem('mindsea-member-device-v1')||'{}').userId;}catch{}return owner?[]:UI.localRecords();}
 const q=own(),all={...q.records,...q.pending};return Object.values(all).filter(r=>!q.deleted[r.id]&&!q.deleting[r.id]).map(H.normalizeRecord).filter(Boolean).map(clone);
}
function state(){
 const q=own(),pending=Object.keys(q?.pending||{}).length+Object.keys(q?.deleting||{}).length;
 let text=message;
 if(!text)text=checking?'正在載入我的測驗紀錄…':!session?.signedIn?'登入後會自動保存測驗結果，換裝置也能回看。':!session.available?'暫時無法連線，尚未儲存的結果會保留。':!session.cloud?'帳號記錄目前已暫停，可至帳號設定重新開始。':pending?'正在儲存測驗紀錄…':loaded?'測驗結果已儲存至帳號。':'正在載入我的測驗紀錄…';
 return {signedIn:!!session?.signedIn,userId:session?.userId||null,recording:!!session?.cloud,checking,loaded,pending,message:text,warning:queueWarning};
}
function notify(){
 const page=location.hash;
 if(page==='#self-map/tests'||page.startsWith('#test-record/')){const y=globalThis.scrollY||0;render();window.scrollTo?.({top:y,behavior:'instant'});}
 else{const node=document.querySelector?.('#record-save-status');if(node)node.textContent=state().message;}
 window.dispatchEvent(new Event('mindsea-records-change'));
}
function status(){return `<p class="th-status" role="status">${esc(message)}</p>`;}
function schedule(delay){clearTimeout(retryTimer);retryTimer=setTimeout(()=>{retryTimer=0;void sync();},delay);}
async function load(){
 const version=acceptedVersion,q=own(),all={},stored=new Set();let cursor=null;const seen=new Set();
 do{
  const page=await call('attempts'+(cursor?'?cursor='+encodeURIComponent(cursor):''));
  for(const row of page.records){const r=H.normalizeRecord(row.record);if(!r)throw Error('部分紀錄暫時無法讀取，已保留先前內容。');all[row.clientId]={...r,id:row.clientId};stored.add(row.clientId);q.uploaded[row.clientId]=row.id;}
  cursor=page.cursor;if(cursor&&seen.has(cursor))throw Error('紀錄分頁回應異常，請稍後重試。');seen.add(cursor);
 }while(cursor);
 const [deleted,backup]=await Promise.all([call('record-deletions'),call('member/state')]);
 const legacy=backup.state?.history?.records||[];if(!Array.isArray(legacy))throw Error('舊紀錄暫時無法讀取，原內容已保留。');
 for(const value of legacy){const r=H.normalizeRecord(value);if(!r)throw Error('舊紀錄暫時無法讀取，原內容已保留。');if(!stored.has(r.id)){all[r.id]=r;if(session.cloud&&!q.pending[r.id]&&!q.deleted[r.id]&&!q.deleting[r.id]){q.pending[r.id]=clone(r);q.sources[r.id]='local-import';}}}
 if(version!==acceptedVersion){requested=true;return;}
 q.records=all;
 for(const id of deleted.clientIds){q.deleted[id]=true;delete q.pending[id];delete q.sources[id];delete q.records[id];delete q.deleting[id];}
 for(const id of stored){delete q.pending[id];delete q.sources[id];}
 loaded=true;saveQueue();
}
function collect(){
 const q=own();if(!loaded||!session.cloud||!globalThis.MindseaMember?.localAccountMatches)return;
 // Old snapshots are preserved as unverified history; never rescore them or count them in statistics.
 for(const record of [...UI.localRecords(),...(UI.legacyCandidates?.()||[]).filter(candidate=>!Object.values(q.records).some(r=>r.testId===candidate.testId&&r.questionnaireVersion===candidate.questionnaireVersion&&JSON.stringify(r.answers)===JSON.stringify(candidate.answers)))])if(!q.uploaded[record.id]&&!q.pending[record.id]&&!q.deleted[record.id]&&!q.deleting[record.id]){q.pending[record.id]=clone(record);q.sources[record.id]='local-import';}
 saveQueue();
}
async function flush(){
 const q=own();let count=0;
 for(const id of Object.keys(q.deleting)){
  await call('records/'+encodeURIComponent(id),{method:'DELETE',body:'{}'});
  delete q.deleting[id];delete q.pending[id];delete q.sources[id];delete q.records[id];q.deleted[id]=true;saveQueue();
 }
 if(!session.cloud)return;
 for(const [id,record]of Object.entries(q.pending)){
  if(q.deleted[id]){delete q.pending[id];delete q.sources[id];continue;}
  if(++count>8){schedule(30000);break;}
  const source=q.sources[id]||'completed';
  try{
   const data=await call('attempts',{method:'POST',body:JSON.stringify(source==='local-import'?{clientId:id,source,snapshot:record}:{clientId:id,source,testId:record.testId,questionnaireVersion:record.questionnaireVersion,answers:record.answers,startedAt:record.startedAt})});
   const saved=H.normalizeRecord({...data.record,id});if(!saved)throw Error('儲存回應格式異常，會保留結果並再次確認。');
   q.uploaded[id]=data.record.id;q.records[id]=saved;delete q.pending[id];delete q.sources[id];saveQueue();
  }catch(e){if(e.status===410){q.deleted[id]=true;delete q.pending[id];delete q.sources[id];delete q.records[id];saveQueue();continue;}throw e;}
 }
}
async function sync(){
 if(working){requested=true;return;}if(!session?.signedIn||!session.available)return;
 working=true;requested=false;const stamp=generation;message='';notify();
 try{await load();collect();await flush();if(stamp===generation){message='';retries=0;}}
 catch(e){if(!e.stale&&stamp===generation){message=e.message+' 尚未儲存的內容會保留。';if(![401,403,409].includes(e.status)&&retries<4){const delay=e.status===429?65000:[5000,15000,30000,60000][retries];retries++;schedule(delay);}}}
 finally{if(stamp===generation){working=false;notify();if(requested){requested=false;void sync();}}}
}
async function connect(){
 const stamp=++generation;working=false;requested=false;checking=true;loaded=false;statistics=null;statsLoading=false;clearTimeout(retryTimer);retryTimer=0;
 try{
  const next=await call('session');if(stamp!==generation)return;
  session=next;checking=false;message='';own();notify();await sync();
 }catch(e){if(!e.stale&&stamp===generation){checking=false;message='目前無法讀取帳號紀錄，恢復連線後會再次確認。';notify();}}
}
globalThis.MindseaCloud={records,state,refresh:connect,
 accept(record,serverId,account){
  if(account!==session?.userId||!session?.signedIn)throw Error('登入帳號已改變，請重新載入紀錄。');
  const r=H.normalizeRecord(record);if(!r||!serverId)throw Error('保存回應無法確認，請重新載入紀錄。');
  const q=own();if(q.deleted[r.id]||q.deleting[r.id])return;
  acceptedVersion++;q.records[r.id]=r;q.uploaded[r.id]=serverId;delete q.pending[r.id];delete q.sources[r.id];saveQueue();notify();
 },
 async remove(id){
  if(!session?.signedIn)throw Error('請先登入後再刪除帳號紀錄。');
  const q=own();q.deleting[id]=true;delete q.pending[id];delete q.sources[id];saveQueue();
  if(globalThis.MindseaMember?.localAccountMatches)UI.removeLocal(id);
  message='正在刪除這份紀錄…';notify();await sync();if(!q.deleting[id])void globalThis.MindseaMember?.refresh?.();
 },
 resetAccount(id){
  ++generation;working=false;requested=false;clearTimeout(retryTimer);delete queues[id];saveQueue();
  if(session?.userId===id){session={...session,cloud:false,statistics:false};loaded=true;message='帳號資料已刪除，已停止自動記錄。';}notify();
 },
 onCompleted(record){
  if(!session?.signedIn||globalThis.MindseaMember?.foreignData)return;const q=own();if(q.uploaded[record.id]||q.deleted[record.id]||q.deleting[record.id])return;
  q.pending[record.id]=clone(record);q.sources[record.id]='completed';saveQueue();message='正在儲存測驗結果…';notify();void sync();
 }
};
function bar(label,count,total){return `<div class="th-score"><div><strong>${esc(label)}</strong><span>${count} 次</span></div><div class="th-track" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${Math.min(100,count/total*100)}%"></i></div></div>`;}
function statsPage(){
 if(!session?.isAdmin)return `<div class="container r-shell th-page"><h1>整體統計</h1><p>${session?'這個帳號沒有統計瀏覽權限。':'正在確認權限…'}</p><a href="#self-map/tests" class="button secondary">回測驗紀錄</a></div>`;
 return `<div class="container r-shell th-page"><h1>測驗整體統計</h1><a href="#self-map/tests" class="text-button">回測驗紀錄</a>${status()}${statistics?'<button class="button secondary" id="cloud-export-statistics">下載彙整統計 JSON</button>':''}<p>只納入同意統計的帳號，每個題庫版本採最近一次經後端計分的完成結果。本機匯入不納入。</p><p class="th-meta">至少 ${statistics?.minSample||10} 個不同帳號才顯示；分布含少量樣本時整組隱藏，避免由總數推算。只開放固定的全期間分組，沒有逐人答案與任意交叉篩選。這些措施降低辨識風險，不代表絕對匿名。</p>${statistics?`<p>統計產生時間：${esc(date(statistics.generatedAt))}（每小時更新）</p>${statistics.groups.map(g=>`<section class="th-section"><h2>${titles[g.testId]}</h2><p class="th-meta">題庫版本：${esc(g.versionId)}</p>${g.suppressed?'<p>目前可顯示的樣本不足，暫不提供人數與分布。</p>':`<p>${g.participants} 個作答帳號</p><h3>並列情況</h3>${g.ties?bar('並列結果',g.ties.tied,g.participants)+bar('單一結果',g.ties.single,g.participants):'<p>包含少量樣本，整組分布暫不顯示。</p>'}<h3>結果組合分布</h3>${g.resultGroups?Object.entries(g.resultGroups).map(([label,count])=>bar(g.resultLabels[label],count,g.participants)).join(''):'<p>包含少量樣本，整組分布暫不顯示。</p>'}<details class="th-answers"><summary>查看各題選項分布</summary>${g.questions.map(q=>`<section class="th-section"><h3>${esc(q.text)}</h3>${q.counts?q.options.map(o=>bar(o.label,q.counts[o.value],g.participants)).join(''):'<p>包含少量樣本，此題整組分布暫不顯示。</p>'}</section>`).join('')}</details>`}</section>`).join('')}`:'<p role="status">正在讀取統計…</p>'}</div>`;
}
const previousRender=render;
render=function(){
 const [page,id]=location.hash.slice(1).split('/');
 if(page==='cloud-tests'){history.replaceState(null,'','#self-map/tests');render();return;}
 if(page==='cloud-record'){
  const clientId=Object.entries(own()?.uploaded||{}).find(([,serverId])=>serverId===id)?.[0];
  history.replaceState(null,'',clientId?'#test-record/'+clientId:'#self-map/tests');render();return;
 }
 if(page==='admin-stats'){
  canvasVersion++;activeCanvas=null;$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');app.innerHTML=statsPage();document.title='整體統計｜心海獸';
  if(session?.isAdmin&&!statistics&&!statsLoading){statsLoading=true;void call('admin/statistics').then(data=>{statistics=data;}).catch(e=>{if(!e.stale)message=e.message;}).finally(()=>{render();});}
  $('#cloud-export-statistics')?.addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(statistics,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='MindSea-Aggregate-Statistics.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});return;
 }
 previousRender();

};
window.addEventListener('online',()=>{retries=0;void connect();});
window.addEventListener('mindsea-member-ready',()=>{if(session?.signedIn)void connect();});
window.addEventListener('mindsea-cloud-preferences-change',()=>void connect());
window.addEventListener('mindsea-auth-change',()=>{++generation;session=null;checking=true;loaded=false;message='';working=false;clearTimeout(retryTimer);notify();void connect();});
window.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){retries=0;void connect();}});
window.addEventListener('storage',e=>{if(e.key===key){++generation;session=null;checking=true;working=false;notify();location.reload();}});
void Promise.resolve(globalThis.MindseaAuth?.ready).then(connect);render();
})();

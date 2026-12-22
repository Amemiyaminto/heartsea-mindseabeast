(function(){
'use strict';
const C=globalThis.MindseaCollection;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?new Intl.DateTimeFormat('zh-TW',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Taipei'}).format(new Date(v)):'完成時間未知';
const service=()=>globalThis.MindseaCloud;
function owned(owner){const state=service()?.state?.();return state?.signedIn&&state.userId===owner;}
function records(owner){return owned(owner)?(service()?.records?.()||[]).slice().sort((a,b)=>(b.completedAt||b.savedAt).localeCompare(a.completedAt||a.savedAt)):[];}
function testRoute(r){return r.mode==='friend'?null:r.testId==='harbor'?'#story/intro':r.testId==='soul'?'#soul':r.testId==='heartsource'?'#tests':Object.hasOwn(TESTS,r.testId)?'#intro/'+r.testId:'#tests';}
function content(owner){
 const state=service()?.state?.()||{},list=records(owner),ready=owned(owner);
 const notice=ready&&state.message!=='測驗結果已儲存至帳號。'?state.message:'';
 return `<div class="account-results-heading"><h2>我的測驗收藏</h2><span>${list.length} 份結果</span></div><p class="account-export-note">匯出為結果文字檔；分享連結邀請朋友測同一份測驗。目前為私人預覽，朋友需有網站存取權。</p>${notice?`<p class="member-status" role="status">${esc(notice)}</p>`:''}${state.warning&&ready?`<p class="member-warning" role="alert">${esc(state.warning)}</p>`:''}${list.length?`<div class="account-result-grid">${list.map(r=>{
 const art=globalThis.MindseaQuizArt?.image(r.testId,{thumbnail:true});
 return `<article class="account-result-card">${art?`<div class="account-result-art">${art}</div>`:''}<div class="account-result-copy"><p class="account-result-test">${esc(r.testTitle)}</p><h3>${esc(r.result.title)}</h3><p class="account-result-date">${esc(date(r.completedAt))}</p><div class="account-result-actions"><a class="button" href="#test-record/${encodeURIComponent(r.id)}">查看結果</a><button class="button secondary" type="button" data-account-action="export" data-record-id="${esc(r.id)}">匯出結果</button>${testRoute(r)?`<button class="button secondary" type="button" data-account-action="share" data-record-id="${esc(r.id)}">分享連結</button>`:''}</div></div></article>`;
 }).join('')}</div>`:`<div class="account-results-empty"><p>${!ready||state.checking||!state.loaded?'正在載入你的帳號測驗紀錄…':'還沒有完成的測驗，從一份感興趣的主題開始吧。'}</p>${ready&&state.loaded?'<a class="button secondary" href="#tests">探索心理測驗</a>':''}</div>`}`;
}
function view(owner){return `<section id="member-results" class="account-results" data-account-owner="${esc(owner)}" aria-label="已完成的心理測驗">${content(owner)}</section>`;}
function exportResult(record){
 const bundle=C.aiBundle([record],{ids:[record.id],includeAnswers:false}),value=C.markdown(bundle);
 const url=URL.createObjectURL(new Blob([value],{type:'text/markdown;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download='Heartsea-Result-'+record.testId+'-'+(record.completedAt||record.savedAt).slice(0,10)+'.md';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 toast('已匯出這次的測驗結果，可交給 AI 閱讀。');
}
async function share(record){
 const route=testRoute(record);if(!route)return;
 const url=location.origin+location.pathname+route;
 if(navigator.share)try{await navigator.share({title:record.testTitle,text:'一起來心海獸探索：'+record.testTitle,url});return;}catch(error){if(error.name==='AbortError')return;}
 await copyText(url);
}
function bind(){
 const host=document.querySelector('#member-results');if(!host||host.dataset.bound)return;host.dataset.bound='true';
 host.addEventListener('click',async e=>{
  const action=e.target.closest?.('[data-account-action]');if(!action||!host.contains(action))return;
  const record=records(host.dataset.accountOwner).find(r=>r.id===action.dataset.recordId);
  if(!record){toast('帳號或紀錄已變更，請重新查看測驗收藏。');return;}
  try{if(action.dataset.accountAction==='export')exportResult(record);else if(action.dataset.accountAction==='share')await share(record);}catch(error){toast(error.message||'操作暫時無法完成，請稍後再試。');}
 });
}
function refresh(){
 if(location.hash!=='#member')return;
 const host=document.querySelector('#member-results');if(!host)return;
 const markup=content(host.dataset.accountOwner);if(host.innerHTML===markup)return;
 const active=document.activeElement,focused=host.contains(active)?{action:active?.dataset.accountAction,id:active?.dataset.recordId,href:active?.getAttribute?.('href')}:null;
 host.innerHTML=markup;
 if(focused)for(const el of host.querySelectorAll('a,button'))if(focused.action?el.dataset.accountAction===focused.action&&el.dataset.recordId===focused.id:focused.href&&el.getAttribute('href')===focused.href){el.focus({preventScroll:true});break;}
}
globalThis.MindseaAccountRecords={view,bind,refresh};
window.addEventListener('mindsea-records-change',refresh);
})();

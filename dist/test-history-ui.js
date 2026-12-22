(function(){
'use strict';
const H=globalThis.MindseaTestHistory,G=globalThis.MindseaGrowth;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let storage;try{storage=localStorage;}catch{storage={getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}};}
const repo=H.createRepository(storage),titles={values:'核心價值觀探索',emotions:'情緒與壓力覺察',self:'個性與行為探索',soul:'舊版八型心海靈譜',heartsource:'十二心源（歷史紀錄）',relationships:'人際互動偏好',romance:'戀愛相處偏好',work:'工作環境偏好',harbor:'心海靠岸方式',friendship:'心海默契'};
let selected='all',saveMessage='',lastRecordId=null;
const visible=()=>globalThis.MindseaCloud?.records?.()||JSON.parse(JSON.stringify(repo.data.records));
const recordState=()=>globalThis.MindseaCloud?.state?.()||{checking:true,message:'正在載入我的測驗紀錄…'};
const time=value=>value?new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(value)):'完成時間未知';
const tabs=active=>`<nav class="th-tabs" aria-label="自我地圖內容"><a class="${active==='map'?'active':''}" href="#self-map" ${active==='map'?'aria-current="page"':''}>生活線索與心情</a><a class="${active==='tests'?'active':''}" href="#self-map/tests" ${active==='tests'?'aria-current="page"':''}>測驗紀錄</a></nav>`;
function warning(){return repo.dirty?'<p class="th-warning" role="alert">'+(repo.readFailed?'先前的測驗紀錄暫時無法讀取，系統沒有覆寫原資料。':'部分測驗紀錄目前只留在這個頁面，尚未成功寫入瀏覽器。')+'請先匯出目前紀錄備份，重新整理或離開可能失去尚未保存的內容。</p>':'';}
function soulState(){try{const raw=JSON.parse(storage.getItem('mindsea-garden-v3'));return G.normalize(raw)?.soul||G.fresh().soul;}catch{return G.fresh().soul;}}
function capture(testId,answers,meta){if(testId==='heartsource')return H.captureHeartsource(globalThis.MindseaHeartsource,answers,meta);return testId==='soul'?H.captureSoul(G,answers,meta):H.captureLegacy(TESTS[testId],answers,meta);}
function version(testId){if(testId==='heartsource')return 'q1-'+H.hash(H.heartsourceQuestions(globalThis.MindseaHeartsource));return testId==='soul'?'q1-'+H.hash(G.QUESTIONS.map((q,i)=>({id:'soul-q'+(i+1)+'-'+H.hash(q.text),text:q.text,options:[{id:'left',label:q.left,value:0,dimension:q.axis},{id:'right',label:q.right,value:1,dimension:q.axis}]}))):'q1-'+H.hash(H.questions(TESTS[testId]));}
function begin(testId){
 const now=new Date().toISOString(),current=repo.data.drafts[testId];
 if(!current||current.status==='completed')repo.data.drafts[testId]={id:H.newId(),startedAt:now,updatedAt:now,status:'draft',version:version(testId)};
 else current.updatedAt=now;
 repo.save();
}
function restart(testId){delete repo.data.drafts[testId];repo.save();}
function complete(testId,answers,selectedCode,allowCloud=true){
 try{
  const now=new Date().toISOString();let draft=repo.data.drafts[testId];
  if(draft?.version&&draft.version!==version(testId))throw Error('題庫已更新，請先重新開始這份測驗，再保存新版紀錄。');
  if(draft?.status==='completed'){
   const previous=repo.data.records.find(r=>r.id===draft.id);
   if(previous&&JSON.stringify(previous.answers)===JSON.stringify(answers)){lastRecordId=previous.id;if(allowCloud)globalThis.MindseaCloud?.onCompleted(previous);return repo.save();}
   draft=null;
  }
  if(!draft)draft={id:H.newId(),startedAt:null,updatedAt:now,status:'draft',version:version(testId)};
  const record=capture(testId,answers,{id:draft.id,startedAt:draft.startedAt,savedAt:now,selectedCode});
  repo.data.drafts[testId]={...draft,status:'completed',updatedAt:now};
  const result=repo.add(record);lastRecordId=result.record.id;
  if(allowCloud)globalThis.MindseaCloud?.onCompleted(result.record);
  saveMessage=result.saved?'這次測驗已保存在測驗紀錄。':'這次結果目前只留在本頁，請先匯出測驗紀錄備份。';
  return result.saved;
 }catch(error){saveMessage=error.message;return false;}
}
globalThis.MindseaHistoryUI={beginLegacyDraft:begin,beginSoulDraft:()=>begin('soul'),restart,completeStory:answers=>complete('harbor',answers),activeRecord:testId=>repo.data.records.find(r=>r.id===repo.data.drafts[testId]?.id)||null,completeLegacy:testId=>complete(testId,state(testId).answers),completeSoul:(answers,code)=>complete('soul',answers,code),beginHeartsource:()=>begin('heartsource'),completeHeartsource:(answers,allowCloud=false)=>complete('heartsource',answers,null,allowCloud),get lastMessage(){return saveMessage;},records:visible,localRecords:()=>JSON.parse(JSON.stringify(repo.data.records)),removeLocal:id=>repo.remove(id),legacyCandidates:candidates,snapshot:record=>detail(record.id,record)};
function candidates(){
 const items=[];
 for(const testId of H.IDS.filter(id=>id!=='heartsource'&&id!=='harbor'&&(id==='soul'||TESTS[id]))){
  const answers=testId==='soul'?soulState().answers:state(testId).answers;
  if(!answers.every(a=>a!==null))continue;
  try{const candidate=capture(testId,answers,{origin:'legacy-import',savedAt:new Date().toISOString(),selectedCode:testId==='soul'?soulState().code:undefined});
   if(repo.data.records.some(r=>r.testId===testId&&JSON.stringify(r.answers)===JSON.stringify(answers)&&r.questionnaireVersion===candidate.questionnaireVersion))continue;
   candidate.id='legacy-'+testId+'-'+H.hash([candidate.questionnaireVersion,answers]);items.push(candidate);
  }catch{}
 }
 return items;
}
function draftCards(){
 return H.IDS.filter(id=>id!=='heartsource'&&id!=='harbor'&&(id==='soul'||TESTS[id])).map(testId=>{const draft=repo.data.drafts[testId],answers=testId==='soul'?soulState().answers:state(testId).answers,count=answers.filter(a=>a!==null).length;if(!count||draft?.status==='completed'||!draft&&count===12)return '';
  return `<article class="th-draft"><div><h3>${titles[testId]}</h3><p>${count}／12 題${count===12?' · 尚待確認結果':''}</p></div><a class="button secondary" href="#${testId==='soul'?'soul-play':'play/'+testId}">繼續作答</a></article>`;
 }).join('');
}
function dateLabel(record){return record.completedAt?time(record.completedAt):'舊版匯入 · 完成時間未知';}
function list(){
 if(selected==='friendship'&&!globalThis.MindseaCollection?.friendshipVisible&&!visible().some(r=>r.testId==='friendship'))selected='all';
 const records=visible().filter(r=>selected==='all'||r.testId===selected).slice().sort((a,b)=>a.completedAt&&b.completedAt?b.completedAt.localeCompare(a.completedAt):a.completedAt?-1:b.completedAt?1:b.savedAt.localeCompare(a.savedAt));
 const saving=recordState(),notice=saving.message==='測驗結果已儲存至帳號。'?'':saving.message;
 return `<div class="container r-shell th-page"><p class="eyebrow">MY TEST RESULTS</p><h1>我的測驗紀錄</h1>${warning()}<div class="th-record-status">${notice?`<p id="record-save-status" class="th-status" role="status">${esc(notice)}</p>`:''}${saving.warning?`<p class="th-warning" role="alert">${esc(saving.warning)}</p>`:''}${!saving.signedIn&&!saving.checking?'<a class="text-button" href="#member">登入帳號</a>':''}</div><section class="th-section"><div class="th-heading"><h2>我的測驗結果 <span>${records.length} 份</span></h2><label class="th-filter">測驗類別<select id="history-filter"><option value="all">全部測驗</option>${H.IDS.filter(id=>id!=='friendship'||globalThis.MindseaCollection?.friendshipVisible||visible().some(r=>r.testId===id)).map(id=>`<option value="${id}" ${selected===id?'selected':''}>${titles[id]}</option>`).join('')}</select></label></div>${records.length?`<div class="th-record-list">${records.map(r=>`<article class="th-record"><div><p class="th-date">${esc(dateLabel(r))}</p><span class="tag">${esc(r.testTitle)}</span><h3>${esc(r.result.title)}</h3><p>${esc(r.result.summary)}</p></div><a class="button secondary" href="#test-record/${r.id}">查看結果</a></article>`).join('')}</div>`:`<div class="r-empty"><p>${saving.checking||saving.signedIn&&!saving.loaded?'正在讀取你的測驗結果，請稍候。':selected==='all'?'這裡還沒有測驗結果。完成一份測驗後，就會自動出現在這裡。':'這個類別還沒有紀錄。可以換個類別，或開始一次探索。'}</p><a class="button secondary" href="#tests">選一份心理測驗</a></div>`}</section><div class="th-detail-actions"><button class="button secondary" id="export-test-history" ${!records.length?'disabled':''}>匯出測驗紀錄</button></div><p class="th-meta">匯出檔包含所選紀錄的題目與答案，請自行保管。要交給 AI 時，可選擇只匯出結果。</p></div>`;
}
function score(d){return d.unit==='mean'?`${(d.raw/d.divisor).toFixed(1)}／${d.max/d.divisor}`:d.unit==='count'?`${d.raw}／${d.max} 次`:`${d.raw}／${d.max}`;}
function detail(id,snapshot=null){
 const r=snapshot||visible().find(item=>item.id===id);if(r?.mode==='friend'&&globalThis.MindseaFriendUI?.historyDetail)return globalThis.MindseaFriendUI.historyDetail(r);if(!r)return `<div class="container r-shell th-page"><h1>${recordState().checking||recordState().signedIn&&!recordState().loaded?'正在載入這份測驗結果…':'目前找不到這份測驗紀錄。'}</h1><p>${esc(recordState().message)} 可以回到我的測驗紀錄查看。</p><a class="button secondary" href="#self-map/tests">回測驗紀錄</a></div>`;
 return `<div class="container r-shell th-page"><a class="text-button" href="#self-map/tests">回測驗紀錄</a>${warning()}<p id="record-save-status" class="th-status" role="status">${esc(recordState().message)}</p><p class="th-date">${esc(dateLabel(r))}</p><span class="tag">${esc(r.testTitle)}</span><section class="th-result"><p class="eyebrow">THIS MOMENT OF YOU</p><h1>${esc(r.result.title)}</h1><p>${esc(r.result.summary)}</p><p class="th-meta">這裡保留的是完成或匯入時的內容，之後更新題庫不會改寫這份紀錄。</p></section><section class="th-section"><h2>當時的探索面向</h2><div class="th-scores">${r.result.dimensions.map(d=>`<div class="th-score"><div><strong>${esc(d.label)}</strong><span>${score(d)}</span></div>${d.unit==='axis'?`<p>${esc(d.left)}　／　${esc(d.right)}</p>`:''}<div class="th-track" role="progressbar" aria-label="${esc(d.label)}" aria-valuenow="${d.raw}" aria-valuemin="0" aria-valuemax="${d.max}"><i style="width:${d.raw/d.max*100}%"></i></div></div>`).join('')}</div><p class="th-meta">${r.mode==='story'?'數字表示每面向三題的偏好平均，範圍 0–3；故事名稱是閱讀入口，不是固定人格。':r.mode==='choice'?'數字表示這次各面向被選擇的次數。':r.mode==='heartsource'?'數字表示每面向三題的重要程度平均，範圍 0–4；不是能力或固定人格。':r.mode==='preference'?'數字表示每面向三題的重要程度平均，範圍 0–4，不強制分型。':r.mode==='scale'?'數字表示每面向三題自述符合程度的平均值。':'每軸四題，數字是這次選擇偏向右側的次數；2 表示兩側並存。'}這不是能力或健康程度，分數沒有必須達到的目標。</p></section>${r.result.matches.length>1?`<section class="th-section"><h2>當時同樣接近的可能</h2><div class="th-matches">${r.result.matches.map(m=>`<article><h3>${esc(m.name)}</h3><p>${esc(m.description)}</p></article>`).join('')}</div></section>`:''}<section class="th-section th-practice"><h2>當時留給自己的一個小練習</h2><p>${esc(r.result.tip)}</p><a class="button secondary" href="#reflect-topic/${['values','heartsource'].includes(r.testId)?'interests':r.testId==='emotions'?'energy':r.testId==='self'?'strengths':'identity'}">整理相關的生活線索</a></section><details class="th-answers"><summary>查看當次題目與我的選擇</summary><ol>${r.questions.map((q,i)=>`<li><h3>${esc(q.text)}</h3><p><strong>我的選擇</strong>　${esc(q.options.find(o=>o.value===r.answers[i]).label)}</p></li>`).join('')}</ol></details><details class="th-versions"><summary>保存與版本資訊</summary><p>題庫版本：${esc(r.questionnaireVersion)}<br>計分版本：${esc(r.scoringVersion)}<br>保存時間：${time(r.savedAt)}${r.origin==='legacy-import'?'<br>這是從舊版目前結果匯入的快照，無法還原原始作答日期或證明當時的題庫版本。':''}</p></details><div class="th-detail-actions"><button class="button secondary" id="export-one-record" data-id="${r.id}">匯出這份紀錄</button><a class="text-button" href="#${r.testId==='harbor'?'story/intro':r.testId==='heartsource'?'tests':r.testId==='soul'?'soul':'intro/'+r.testId}">查看相關測驗</a><button class="text-button" id="delete-test-record" data-id="${r.id}">刪除這份歷史紀錄</button></div><p class="th-meta">這份探索是當時的自述與故事線索，會隨生活情境改變。</p></div>`;
}
function confirm(title,body,button,action){modal(`<div class="dialog-message"><h2>${title}</h2><p>${body}</p><div class="th-detail-actions"><button class="button" id="history-confirm">${button}</button><button class="button secondary" id="history-cancel">先不要</button></div></div>`);$('#history-confirm').onclick=()=>{closeModal();action();};$('#history-cancel').onclick=closeModal;}
function download(records=visible()){const value={...repo.exportBackup(),records},url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='MindSea-Test-History-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function bindHistory(){
 $('#history-filter')?.addEventListener('change',e=>{selected=e.target.value;render();});
 $('#export-test-history')?.addEventListener('click',()=>download());
 $('#export-one-record')?.addEventListener('click',e=>download(visible().filter(r=>r.id===e.currentTarget.dataset.id)));
 $('#delete-test-record')?.addEventListener('click',e=>{const id=e.currentTarget.dataset.id,record=visible().find(r=>r.id===id),host=record?.mode==='friend'&&record.friend.role==='host',friend=record?.mode==='friend';confirm(host?'撤銷邀請並刪除紀錄？':'刪除這份測驗紀錄？',host?'連結會立即失效，無法再開啟或作答；朋友已保存的結果仍由對方管理，已下載檔案不會被回收。':friend?'會移除這份結果，其他裝置也會更新。同一封邀請不能重新提交；想再玩可以請朋友建立新邀請。已下載檔案仍保留。':'會從你的紀錄移除這份結果，其他裝置也會跟著更新；已下載的檔案仍保留。','刪除這份紀錄',async()=>{try{if(recordState().signedIn)await globalThis.MindseaCloud.remove(id);else repo.remove(id);saveMessage='已移除這份測驗紀錄。';go('self-map/tests');}catch(error){toast(error.message||'刪除尚未完成，請稍後再試。');}});});
 $('#import-old-results')?.addEventListener('click',()=>{const items=candidates();confirm('將舊版結果留成測驗紀錄？',`會匯入 ${items.length} 份目前結果，並標示完成時間未知。花園、成長值與日記不會改變。`,'匯入舊版結果',()=>{for(const item of items)repo.add(item);saveMessage=repo.dirty?'舊版結果目前只留在本頁，請先匯出測驗紀錄。':`已匯入 ${items.length} 份舊版結果。`;render();});});
 $('#import-test-history')?.addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>10*1024*1024)throw Error('請選擇小於 10 MB 的測驗紀錄備份。');const value=JSON.parse(await file.text());if(value?.format!=='mindsea-test-history'||!Array.isArray(value.records))throw Error('請選擇 MindSea-Test-History 測驗紀錄備份。');H.merge(H.fresh(),value.records);confirm('合併這份測驗紀錄備份？','會保留現有紀錄並加入備份內容；不取代未完成的作答、花園或自我整理。','合併紀錄',()=>{try{const count=repo.importBackup(value);saveMessage=`已加入 ${count} 份紀錄，相同紀錄不重複加入。`;render();}catch(error){toast(error.message||'無法匯入，現有資料已保留。');}});}catch(error){toast(error.message||'備份格式不正確，沒有變更現有資料。');}e.target.value='';});
}
const previousRender=render;
render=function(){
 const [page,param]=location.hash.slice(1).split('/');
 if(page==='test-record'||page==='self-map'&&param==='tests'){
  canvasVersion++;activeCanvas=null;$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');if($('#modal').open)closeModal();
  app.innerHTML=page==='test-record'?detail(param):list();document.title='我的測驗紀錄｜心海獸';document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav==='awareness'));window.scrollTo({top:0,behavior:'instant'});app.focus({preventScroll:true});bindHistory();return;
 }
 previousRender();
 if(page==='self-map')app.querySelector('.r-sub')?.insertAdjacentHTML('afterend',tabs('map'));
 if(page==='result'||page==='soul-result'){
  const testId=page==='soul-result'?'soul':param,answers=testId==='soul'?soulState().answers:TESTS[testId]?state(testId).answers:null;
  if(answers?.every(a=>a!==null)){
   const matches=r=>r.testId===testId&&JSON.stringify(r.answers)===JSON.stringify(answers)&&r.questionnaireVersion===version(testId);
   const record=visible().find(r=>r.id===lastRecordId&&matches(r))||visible().filter(matches).at(-1)||repo.data.records.find(r=>r.id===lastRecordId&&matches(r));
   const container=page==='soul-result'?app.querySelector('.g-soul-result'):app.querySelector('.result-wrap');
   container?.insertAdjacentHTML('beforeend',`<section class="th-result-link">${warning()}<h2>這次的探索紀錄</h2><p id="record-save-status" role="status">${esc(recordState().message)}</p><p>${record?(repo.dirty?'這次紀錄尚未成功寫入瀏覽器，請先匯出備份。':'這次結果已留在測驗紀錄，可以之後再回來看。'):'登入後會自動整理這份結果，可到我的測驗紀錄回看。'}</p>${saveMessage&&!record?`<p role="status">${esc(saveMessage)}</p>`:''}<a class="button secondary" href="#${record?'test-record/'+record.id:'self-map/tests'}">${record?'查看這次紀錄':'前往測驗紀錄'}</a></section>`);
  }
 }
 if(page==='privacy'){
  app.querySelector('.prose')?.insertAdjacentHTML('beforeend','<h2>歷次測驗紀錄</h2><p>登入後自動載入目前帳號的測驗結果；完成測驗時自動儲存當次題目、答案、分數與結果文字。所有結果統一在「我的測驗紀錄」瀏覽、匯出與刪除。連線中斷時會保留待儲存內容，重新連線後再試；只有收到伺服器確認才顯示已儲存。未登入的作答會暫存在目前裝置。刪除結果後會保留不含答案的最小刪除標記，避免舊裝置重新加入。匿名整體統計預設關閉，舊紀錄不納入。</p>');
  $('#clear-data')?.addEventListener('click',()=>{try{repo.clear();saveMessage='';lastRecordId=null;toast('本機測驗、歷史紀錄、花園與自我整理已清除。');}catch{toast('部分本機資料未能清除，請檢查瀏覽器儲存設定。');}});
  if($('#clear-data'))$('#clear-data').textContent='清除這台裝置的測驗、歷史紀錄、花園與自我整理';
 }
};
render();
})();

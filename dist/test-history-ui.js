(function(){
'use strict';
const H=globalThis.MindseaTestHistory,G=globalThis.MindseaGrowth;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let storage;try{storage=localStorage;}catch{storage={getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}};}
const repo=H.createRepository(storage),titles={values:'核心價值觀探索',emotions:'情緒與壓力覺察',self:'個性與行為探索',soul:'舊版八型心海靈譜',heartsource:'十二心源價值探索'};
let selected='all',saveMessage='',lastRecordId=null;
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
   if(previous&&JSON.stringify(previous.answers)===JSON.stringify(answers)){lastRecordId=previous.id;if(testId==='heartsource'&&allowCloud)globalThis.MindseaCloud?.onCompleted(previous);return repo.save();}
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
globalThis.MindseaHistoryUI={beginLegacyDraft:begin,beginSoulDraft:()=>begin('soul'),restart,completeLegacy:testId=>complete(testId,state(testId).answers),completeSoul:(answers,code)=>complete('soul',answers,code),beginHeartsource:()=>begin('heartsource'),completeHeartsource:(answers,allowCloud=false)=>complete('heartsource',answers,null,allowCloud),get lastMessage(){return saveMessage;},records:()=>JSON.parse(JSON.stringify(repo.data.records)),snapshot:record=>detail(record.id,record)};
function candidates(){
 const items=[];
 for(const testId of H.IDS.filter(id=>id!=='heartsource')){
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
 return H.IDS.filter(id=>id!=='heartsource').map(testId=>{const draft=repo.data.drafts[testId],answers=testId==='soul'?soulState().answers:state(testId).answers,count=answers.filter(a=>a!==null).length;if(!count||draft?.status==='completed'||!draft&&count===12)return '';
  return `<article class="th-draft"><div><h3>${titles[testId]}</h3><p>${count}／12 題${count===12?' · 尚待確認結果':''}</p></div><a class="button secondary" href="#${testId==='soul'?'soul-play':'play/'+testId}">繼續作答</a></article>`;
 }).join('')+(()=>{try{const d=globalThis.MindseaLearning?.read(storage)?.heartsource,count=d?.answers.filter(a=>a!==null).length;if(!count||repo.data.drafts.heartsource?.status==='completed')return '';return `<article class="th-draft"><div><h3>十二心源價值探索</h3><p>${count}／36 題</p></div><a class="button secondary" href="#heartsource-play/${d.index}">繼續作答</a></article>`;}catch{return '<p class="th-warning">探索旅程草稿暫時無法讀取，原內容未覆寫。</p>';}})();
}
function dateLabel(record){return record.completedAt?time(record.completedAt):'舊版匯入 · 完成時間未知';}
function list(){
 const records=repo.data.records.filter(r=>selected==='all'||r.testId===selected).slice().sort((a,b)=>a.completedAt&&b.completedAt?b.completedAt.localeCompare(a.completedAt):a.completedAt?-1:b.completedAt?1:b.savedAt.localeCompare(a.savedAt));
 const old=candidates(),drafts=draftCards();
 return `<div class="container r-shell th-page"><p class="eyebrow">MY EXPLORATION HISTORY</p><h1>每一次探索，都可以留下來。</h1><p class="r-sub">回看當時的回答與理解，慢慢認識不同時刻的自己。重新測驗會新增一份紀錄。</p>${tabs('tests')}${warning()}<p id="history-status" class="th-status" role="status">${esc(saveMessage)}</p>${drafts?`<section class="th-section"><h2>還沒完成的探索</h2><div class="th-drafts">${drafts}</div></section>`:''}${old.length?`<section class="th-import-old"><h2>這台裝置還有 ${old.length} 份舊版結果</h2><p>可以把目前已完成的結果留成紀錄。原本沒有完成日期，會標成「完成時間未知」；結果依匯入時可用的題庫保存。</p><button class="button secondary" id="import-old-results">查看並匯入舊版結果</button></section>`:''}<section class="th-section"><div class="th-heading"><h2>已完成的測驗 <span>${records.length} 份</span></h2><label class="th-filter">測驗類別<select id="history-filter"><option value="all">全部測驗</option>${H.IDS.map(id=>`<option value="${id}" ${selected===id?'selected':''}>${titles[id]}</option>`).join('')}</select></label></div>${records.length?`<div class="th-record-list">${records.map(r=>`<article class="th-record"><div><p class="th-date">${esc(dateLabel(r))}</p><span class="tag">${esc(r.testTitle)}</span><h3>${esc(r.result.title)}</h3><p>${esc(r.result.summary)}</p>${r.result.matches.length>1?`<p class="th-meta">保留 ${r.result.matches.length} 個並列可能</p>`:''}</div><a class="button secondary" href="#test-record/${r.id}">查看這次紀錄</a></article>`).join('')}</div>`:`<div class="r-empty"><p>${selected==='all'?'還沒有留下測驗紀錄。完成一份新測驗後，會自動保存在這裡。':'這個類別還沒有紀錄。可以換個類別，或開始一次探索。'}</p><a class="button secondary" href="#tests">選一份生活測驗</a><a class="text-button" href="#soul">探索心海靈譜</a></div>`}</section><section class="th-section"><h2>好好保存自己的紀錄</h2><div class="th-backup"><button class="button secondary" id="export-test-history">${icon('download')}匯出測驗紀錄</button><label>匯入測驗紀錄備份<input type="file" id="import-test-history" accept="application/json,.json"></label></div><p class="th-meta">資料先保存在目前的瀏覽器；登入後預設自動備份，可至會員中心查看狀態、暫停或刪除。這份 JSON 備份含當次答案，請自行保管。匯入會合併紀錄，不會取代現有的花園、日記與自我整理，也不會還原未完成作答。</p></section></div>`;
}
function score(d){return d.unit==='mean'?`${(d.raw/d.divisor).toFixed(1)}／4`:d.unit==='count'?`${d.raw}／${d.max} 次`:`${d.raw}／${d.max}`;}
function detail(id,snapshot=null){
 const r=snapshot||repo.data.records.find(item=>item.id===id);if(!r)return `<div class="container r-shell th-page"><h1>這份紀錄目前不在這個瀏覽器。</h1><p>可以回到列表，或從自己的測驗紀錄備份匯入。</p><a class="button secondary" href="#self-map/tests">回測驗紀錄</a></div>`;
 return `<div class="container r-shell th-page"><a class="text-button" href="#self-map/tests">回測驗紀錄</a>${tabs('tests')}${warning()}<p class="th-date">${esc(dateLabel(r))}</p><span class="tag">${esc(r.testTitle)}</span><section class="th-result"><p class="eyebrow">THIS MOMENT OF YOU</p><h1>${esc(r.result.title)}</h1><p>${esc(r.result.summary)}</p><p class="th-meta">這裡保留的是完成或匯入時的內容，之後更新題庫不會改寫這份紀錄。</p></section><section class="th-section"><h2>當時的探索面向</h2><div class="th-scores">${r.result.dimensions.map(d=>`<div class="th-score"><div><strong>${esc(d.label)}</strong><span>${score(d)}</span></div>${d.unit==='axis'?`<p>${esc(d.left)}　／　${esc(d.right)}</p>`:''}<div class="th-track" role="progressbar" aria-label="${esc(d.label)}" aria-valuenow="${d.raw}" aria-valuemin="0" aria-valuemax="${d.max}"><i style="width:${d.raw/d.max*100}%"></i></div></div>`).join('')}</div><p class="th-meta">${r.mode==='choice'?'數字表示這次各面向被選擇的次數。':r.mode==='heartsource'?'數字表示每面向三題的重要程度平均，範圍 0–4；不是能力或固定人格。':r.mode==='scale'?'數字表示每面向三題自述符合程度的平均值。':'每軸四題，數字是這次選擇偏向右側的次數；2 表示兩側並存。'}這不是能力或健康程度，分數沒有必須達到的目標。</p></section>${r.result.matches.length>1?`<section class="th-section"><h2>當時同樣接近的可能</h2><div class="th-matches">${r.result.matches.map(m=>`<article><h3>${esc(m.name)}</h3><p>${esc(m.description)}</p></article>`).join('')}</div></section>`:''}<section class="th-section th-practice"><h2>當時留給自己的一個小練習</h2><p>${esc(r.result.tip)}</p><a class="button secondary" href="#reflect-topic/${['values','heartsource'].includes(r.testId)?'interests':r.testId==='emotions'?'energy':r.testId==='self'?'strengths':'identity'}">整理相關的生活線索</a></section><details class="th-answers"><summary>查看當次題目與我的選擇</summary><ol>${r.questions.map((q,i)=>`<li><h3>${esc(q.text)}</h3><p><strong>我的選擇</strong>　${esc(q.options.find(o=>o.value===r.answers[i]).label)}</p></li>`).join('')}</ol></details><details class="th-versions"><summary>保存與版本資訊</summary><p>題庫版本：${esc(r.questionnaireVersion)}<br>計分版本：${esc(r.scoringVersion)}<br>保存時間：${time(r.savedAt)}${r.origin==='legacy-import'?'<br>這是從舊版目前結果匯入的快照，無法還原原始作答日期或證明當時的題庫版本。':''}</p></details><div class="th-detail-actions"><button class="button secondary" id="export-one-record" data-id="${r.id}">匯出這份紀錄</button><a class="text-button" href="#${r.testId==='heartsource'?'heartsource':r.testId==='soul'?'soul':'intro/'+r.testId}">再次探索這個主題</a><button class="text-button" id="delete-test-record" data-id="${r.id}">刪除這份歷史紀錄</button></div><p class="th-meta">這份探索是當時的自述與故事線索，會隨生活情境改變。</p></div>`;
}
function confirm(title,body,button,action){modal(`<div class="dialog-message"><h2>${title}</h2><p>${body}</p><div class="th-detail-actions"><button class="button" id="history-confirm">${button}</button><button class="button secondary" id="history-cancel">先不要</button></div></div>`);$('#history-confirm').onclick=()=>{closeModal();action();};$('#history-cancel').onclick=closeModal;}
function download(records=repo.data.records){const value={...repo.exportBackup(),records},url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='MindSea-Test-History-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function bindHistory(){
 $('#history-filter')?.addEventListener('change',e=>{selected=e.target.value;render();});
 $('#export-test-history')?.addEventListener('click',()=>download());
 $('#export-one-record')?.addEventListener('click',e=>download(repo.data.records.filter(r=>r.id===e.currentTarget.dataset.id)));
 $('#delete-test-record')?.addEventListener('click',e=>{const id=e.currentTarget.dataset.id;confirm('刪除這份歷史紀錄？','只會移除此瀏覽器的這筆歷史紀錄，不會重設目前作答、花園或日記。已匯出的備份也不受影響。','刪除這份紀錄',()=>{try{repo.remove(id);saveMessage='這份歷史紀錄已刪除。';go('self-map/tests');}catch{toast('目前無法寫入瀏覽器，紀錄沒有刪除。請先匯出備份。');}});});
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
   const record=repo.data.records.find(r=>r.id===lastRecordId&&matches(r))||repo.data.records.filter(matches).at(-1);
   const container=page==='soul-result'?app.querySelector('.g-soul-result'):app.querySelector('.result-wrap');
   container?.insertAdjacentHTML('beforeend',`<section class="th-result-link">${warning()}<h2>留住每一次的探索</h2><p>${record?(repo.dirty?'這次紀錄尚未成功寫入瀏覽器，請先匯出備份。':'這次結果已留在測驗紀錄，可以之後再回來看。'):'這份目前結果還沒有歷史紀錄，可以到測驗紀錄選擇匯入舊版結果。'}</p>${saveMessage&&!record?`<p role="status">${esc(saveMessage)}</p>`:''}<a class="button secondary" href="#${record?'test-record/'+record.id:'self-map/tests'}">${record?'查看這次紀錄':'前往測驗紀錄'}</a></section>`);
  }
 }
 if(page==='privacy'){
  app.querySelector('.prose')?.insertAdjacentHTML('beforeend','<h2>歷次測驗紀錄</h2><p>每次完成的測驗（包含十二心源）會另存當次題目、答案、分數與結果文字作為本機紀錄。啟用雲端保存後，新完成的測驗也會上傳至此帳號。自我地圖的測驗紀錄分頁可回看、匯出、合併備份或刪除歷史紀錄。匯入舊版結果時無法還原原本完成日期。雲端測驗紀錄分頁提供保存選擇與刪除功能；本機清除不會刪除雲端，請至雲端分頁另外操作。管理者只能透過統計頁取得允許的彙整結果。</p>');
  $('#clear-data')?.addEventListener('click',()=>{try{repo.clear();saveMessage='';lastRecordId=null;toast('本機測驗、歷史紀錄、花園與自我整理已清除。');}catch{toast('部分本機資料未能清除，請檢查瀏覽器儲存設定。');}});
  if($('#clear-data'))$('#clear-data').textContent='清除這台裝置的測驗、歷史紀錄、花園與自我整理';
 }
};
render();
})();

(function(){
'use strict';
const D=globalThis.MindseaQuizDepth;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels=['初步靠岸','留意線索','展開視角','拼起全貌'];
function sourceList(p){return `<ul class="qd-sources">${p.sources.map(id=>{const s=D.sources[id];return `<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a><p>${esc(s.note)}</p></li>`;}).join('')}</ul>`;}
function introGuide(id){
 const p=D.profiles[id];if(!p)return '';
 return `<section class="qd-intro"><div class="qd-heading"><p class="eyebrow">BEFORE WE SET SAIL</p><h2>先知道，這份探索在問什麼</h2><span class="qd-evidence">原創探索・尚待驗證</span></div><p class="qd-frame">${esc(p.frame)}</p><div class="qd-scope"><div><h3>可以帶走的線索</h3><p>${esc(p.can)}</p></div><div><h3>解讀時保留的空間</h3><p>${esc(p.limit)}</p></div></div><details class="qd-method"><summary>概念來源與計分說明</summary><p>${id==='values'?'每題選項各對應一個方向，計算十二次選擇的次數。':id==='harbor'?'六個方向各三題，選項有 0–3 的偏好分值，逐方向計算平均。':'四個面向各三題，以 0–4 的回答計算平均。'}所有面向都保留；同分不強制分出高低。題目與故事名稱由本站原創，以下研究不是本站信效度的證明。</p>${sourceList(p)}<a href="#test-methods">查看所有測驗的方法與參考來源</a></details></section>`;
}
function guide(record){
 const p=D.pack(record);if(!p)return '';
 const practice=record.testId==='emotions'?'name-feelings':['relationships','romance','harbor'].includes(record.testId)?'boundary-reply':'if-then-small-step';
 return `<section class="qd-guide" aria-label="結果延伸解讀"><div class="qd-heading"><p class="eyebrow">FROM A RESULT TO REAL LIFE</p><h2>多看一面，才更接近自己</h2><p>${esc(p.can)}</p></div><p class="qd-reading-note">${esc(p.limit)}</p><div class="qd-factors">${p.dimensions.map((d,i)=>`<details class="qd-factor" ${i===0?'open':''}><summary><span>${esc(d.label)}</span><span class="qd-score">${esc(d.value)}</span></summary><div class="qd-factor-body"><p>${esc(d.meaning)}</p><dl><dt>放進生活裡</dt><dd>${esc(d.example)}</dd><dt>也要考慮</dt><dd>${esc(d.context)}</dd><dt>問問自己</dt><dd>${esc(d.check)}</dd><dt>可試的一小步</dt><dd>${esc(d.practice)}</dd></dl></div></details>`).join('')}</div><section class="qd-experiment"><h3>用一次生活小實驗，確認是否貼近</h3><ol>${p.experiment.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p>可以心裡想、用紙筆寫，或先略過。不必為了符合結果而改變自己。</p><a class="button secondary" href="#practice/${practice}">選做一個小練習</a></section><details class="qd-method"><summary>這段延伸解讀參考了什麼？</summary><p>這是目前版本的學習內容，與完成當時保存的題目、分數和原始結果分開。不是經驗證的個人預測，也沒有重新計分。</p>${sourceList(D.profiles[record.testId])}<p class="qd-version">閱讀版本：${esc(p.contentVersion)}</p><a href="#test-methods">測驗方法與參考來源</a></details></section>`;
}
function currentRecord(t,r){return {testId:t.id,mode:t.mode,result:{dimensions:t.dimensions.map((label,i)=>({label,raw:r.raw[i],max:12,unit:t.mode==='choice'?'count':'mean',divisor:3}))}};}
const previousIntro=intro;
intro=function(t){return previousIntro(t).replace('<section class="sample">',introGuide(t.id)+'<section class="sample">');};
const previousResult=result;
result=function(t,r,shared=false){const html=previousResult(t,r,shared).replace('此刻的你，像一位','這次回答的閱讀入口');if(shared)return html;const reading=guide(currentRecord(t,r)),anchor=t.mode==='preference'?'<div class="collection-actions">':'<div class="result-bottom">';return html.replace(anchor,reading+anchor);};
const previousDetail=detailPanel;
detailPanel=function(t,r){const p=D.pack(currentRecord(t,r)),d=p?.dimensions[detailIndex];if(!d)return previousDetail(t,r);return `<section class="panel qd-detail" role="tabpanel"><h2>${esc(d.label)}</h2><p>本次回答：${esc(d.value)}。${esc(p.limit)}</p><h3>這個面向在問什麼</h3><p>${esc(d.meaning)}</p><h3>放進生活裡</h3><p>${esc(d.example)}</p><p>${esc(d.context)}</p><h3>用一個片段確認</h3><p>${esc(d.check)}</p><div class="tip-box">${esc(d.practice)}</div></section>`;};
function flow(id,index,answers){
 const p=D.profiles[id];if(!p)return '';const total=answers.length,phases=id==='harbor'?3:4,size=total/phases,part=Math.floor(index/size),done=answers.filter(a=>a!==null).length;
 const words=phases===3?['慢慢靠近','看見差異','留下線索']:labels;
 return `<div class="qd-flow" data-quiz-flow="${id}"><ol class="qd-phases" aria-label="作答章節">${words.map((word,i)=>`<li class="${i===part?'is-current':''}" ${i===part?'aria-current="step"':''}><span aria-hidden="true">${i+1}</span><span>${word}</span></li>`).join('')}</ol><p class="qd-answer-frame">${esc(p.frame)}</p><details class="qd-overview"><summary>檢視作答進度：<span id="qd-answered">${done}</span> / ${total} 題</summary><p>可點選題號返回。沒有回答的題目會保留空白，答完才產生結果。</p><div class="qd-question-map">${answers.map((a,i)=>`<button type="button" class="text-button ${a!==null?'is-answered':''}" data-qd-jump="${i}" ${i===index?'aria-current="step"':''} aria-label="第 ${i+1} 題，${a!==null?'已回答':'尚未回答'}">${i+1}</button>`).join('')}</div></details><p class="qd-feedback" id="qd-feedback" role="status">${answers[index]===null?'選好後，按下一題繼續。':'已選擇，可以返回修改。'}</p></div>`;
}
const previousQuiz=quiz;
quiz=function(t){return previousQuiz(t).replace('<fieldset>',flow(t.id,questionIndex,state(t.id).answers)+'<fieldset>');};
function syncFlow(id){
 const answers=state(id).answers,count=answers.filter(a=>a!==null).length;
 const counter=$('#qd-answered');if(counter)counter.textContent=String(count);
 document.querySelectorAll('[data-qd-jump]').forEach(n=>{const i=Number(n.dataset.qdJump),done=answers[i]!==null;n.classList.toggle('is-answered',done);n.setAttribute('aria-label','第 '+(i+1)+' 題，'+(done?'已回答':'尚未回答'));});
 const feedback=$('#qd-feedback');if(feedback)feedback.textContent='已選擇，可以再修改；沒有標準答案。';
 const track=app.querySelector(id==='harbor'?'.story-progress':'.progress-track');track?.setAttribute('aria-valuenow',String(count));const fill=track?.querySelector(id==='harbor'?'span':'.progress-fill');if(fill)fill.style.width=count/answers.length*100+'%';
}
function jump(id,index){
 if(globalThis.MindseaMember?.foreignData){go('member');return;}
 const s=state(id);if(!Number.isInteger(index)||index<0||index>=s.answers.length)return;
 s.index=index;if(id!=='harbor')questionIndex=index;if(!persist())toast('進度目前只留在此頁，請先不要關閉。');
 if(id==='harbor')render();else updateQuiz(TESTS[id]);
}
function bindFlow(id){
 document.querySelectorAll('[data-qd-jump]').forEach(n=>n.addEventListener('click',()=>jump(id,Number(n.dataset.qdJump))));
 document.querySelectorAll(id==='harbor'?'input[name="story-answer"]':'input[name="answer"]').forEach(n=>n.addEventListener('change',()=>syncFlow(id)));
}
const previousBind=bind;
bind=function(rt,t){previousBind(rt,t);if(rt.page!=='play'||!D.profiles[t?.id])return;bindFlow(t.id);const next=$('#next'),onNext=next?.onclick;if(next&&onNext)next.onclick=()=>{const s=state(t.id),missing=s.answers.findIndex(a=>a===null);if(questionIndex===s.answers.length-1&&missing!==-1){toast('還有 '+s.answers.filter(a=>a===null).length+' 題未答，先回到未完成的地方。');jump(t.id,missing);return;}onNext();};};
function methods(){return `<article class="prose qd-methods"><p class="eyebrow">HOW TO READ YOUR RESULTS</p><h1>讓測驗成為線索，讓生活幫你確認</h1><p>本站七份測驗皆為原創探索。目前尚未完成心理計量驗證；研究概念、題目、故事包裝與介面設計分開看待。</p><h2>先分清楚在回答什麼</h2><ul><li>日常自述：你覺得自己平常或近期怎麼做，不是觀察者測量的能力。</li><li>重要程度：你希望保留的條件，不表示現況已經滿足。</li><li>情境取捨：在指定選項裡選什麼，不代表完整的人生價值觀。</li></ul><h2>計分是描述，不是人口排名</h2><p>十二題自述與偏好題各有四個面向，每面向三題。情境價值題呈現選擇次數；靠岸故事六面向各三題。所有面向都保留，同分並列；不提供準確率、稀有度、診斷、職涯適任或配對率。</p><h2>概念來源與本站的差別</h2>${sourceList({sources:Object.keys(D.sources)})}<h2>如何讓參考價值繼續增加</h2><ol><li>先由心理計量與相關領域專業者檢查每個面向、題目用語與適用範圍。</li><li>邀請不同背景的自願試用者說明如何理解題目，修正混淆與誘導。</li><li>以另行說明用途、獨立同意的研究資料評估題項、構念結構、重測與不同群體的適用性。現有匿名統計不會被當成已取得研究同意。</li><li>有支持證據才擴大宣稱；改題或改計分時另發版本，不覆寫歷史。</li></ol><p>目前閱讀內容版本：${D.contentVersion}。這次更新補充解讀、提問與生活小實驗，沒有把原創題庫宣稱成正式量表，也沒有變更舊題目或舊分數。</p><a class="button secondary" href="#tests">回心理測驗</a></article>`;}
const previousRender=render;
render=function(){
 const [page,id]=location.hash.slice(1).split('/');
 if(page==='test-methods'){canvasVersion++;activeCanvas=null;if($('#modal').open)closeModal();$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');app.innerHTML=methods();document.title='測驗方法與來源｜心海獸';window.scrollTo({top:0,behavior:'instant'});app.focus({preventScroll:true});return;}
 previousRender();
 if(page==='story'&&id==='intro')app.querySelector('.story-invitation')?.insertAdjacentHTML('afterend',introGuide('harbor'));
 if(page==='story'&&id==='play'){const target=app.querySelector('.story-question'),s=state('harbor');target?.insertAdjacentHTML('beforebegin',flow('harbor',s.index,s.answers));bindFlow('harbor');}
 if(page==='story'&&id==='result'){const r=globalThis.MindseaHistoryUI?.activeRecord?.('harbor');if(r)app.querySelector('.story-reading')?.insertAdjacentHTML('afterend',guide(r));}
 if(page==='test-record'){const r=globalThis.MindseaHistoryUI?.records?.().find(r=>r.id===id);if(r)app.querySelector('.th-detail-actions')?.insertAdjacentHTML('beforebegin',guide(r));}
};
globalThis.MindseaQuizExperience={introGuide,guide,flow,jump};
render();
})();

(function(root){
'use strict';
const KEY='mindsea-test-history-v1',IDS=['values','emotions','self','soul','heartsource','relationships','romance','work','harbor','friendship'];
const copy=x=>JSON.parse(JSON.stringify(x));
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const text=(x,max=2000)=>typeof x==='string'&&x.length<=max;
const date=x=>typeof x==='string'&&x.length<=40&&Number.isFinite(Date.parse(x));
const identifier=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
function hash(value){let h=2166136261;for(const c of JSON.stringify(value))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(16);}
const newId=()=>root.crypto?.randomUUID?.()||'attempt-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const fresh=()=>({schemaVersion:1,records:[],drafts:{}});
function questions(test){return test.questions.map((q,i)=>({id:test.id+'-q'+(i+1)+'-'+hash(q.text),text:test.mode==='story'&&q.note?q.text+'\n'+q.note:q.text,options:(test.mode==='story'?q.options.map(o=>({label:o.text,value:o.value,dimension:q.d})):test.mode==='choice'?q.options.map((o,value)=>({label:o.text,value,dimension:o.d})):(test.mode==='preference'?test.options:['非常不符合','比較不符合','普通／不確定','比較符合','非常符合']).map((label,value)=>({label,value,dimension:q.d}))).map(o=>({...o,id:'option-'+hash(o.label)+'-'+o.value}))}));}
function metadata(id,title,mode,qs,answers,meta){
 if(!Array.isArray(answers)||answers.length!==qs.length||answers.some((a,i)=>!qs[i].options.some(o=>o.value===a)))throw Error('請先完成這份測驗。');
 const now=meta.savedAt||new Date().toISOString(),origin=meta.origin||'completed';
 return {id:meta.id||newId(),testId:id,testTitle:title,mode,origin,startedAt:origin==='legacy-import'?null:meta.startedAt||null,completedAt:origin==='legacy-import'?null:now,savedAt:now,questionnaireVersion:'q1-'+hash(qs),scoringVersion:mode==='story'?'story-1':mode==='preference'?'preference-1':mode==='soul'?'soul-1':'legacy-1',questions:qs,answers:[...answers]};
}
function captureLegacy(test,answers,meta={}){
 if(test.mode==='story')return captureStory(test,answers,meta);
 if(test.mode==='preference')return capturePreference(test,answers,meta);
 const qs=questions(test),record=metadata(test.id,test.short,test.mode,qs,answers,meta),raw=[0,0,0,0];
 answers.forEach((a,i)=>{const option=qs[i].options.find(o=>o.value===a);raw[option.dimension]+=test.mode==='choice'?1:a;});
 const max=Math.max(...raw),leaders=raw.map((v,i)=>v===max?i:-1).filter(i=>i>=0),k=leaders[0],tie=leaders.length>1,low=test.mode==='scale'&&max<=3;
 const title=low?'慢慢靠岸的探索者':tie?(test.mode==='choice'?'多彩的平衡者':'多面的觀察者'):test.types[k];
 const summary=low?'這次的描述與你目前不太接近。可以從一個小小的觀察開始，不必急著找到類型。':tie?'你與不同面向都有一些連結，它們可以在不同情境裡陪你前進。':test.summaries[k];
 record.result={title,summary,tip:test.tips[k],matches:low?[]:leaders.map(i=>({id:'dimension-'+i,name:test.types[i],description:test.summaries[i]})),dimensions:test.dimensions.map((label,i)=>({id:'dimension-'+i,label,raw:raw[i],max:12,divisor:test.mode==='choice'?1:test.questions.filter(q=>q.d===i).length,unit:test.mode==='choice'?'count':'mean',left:'',right:''}))};
 return normalizeRecord(record)||(()=>{throw Error('無法建立測驗紀錄。')})();
}
function capturePreference(test,answers,meta={}){
 const record=metadata(test.id,test.short,'preference',questions(test),answers,meta),raw=[0,0,0,0];
 answers.forEach((value,i)=>raw[test.questions[i].d]+=value);
 record.result={title:test.short+'｜這次的完整輪廓',summary:test.summary,tip:test.reflection+' '+test.experiment,matches:[],dimensions:test.dimensions.map((label,i)=>({id:'dimension-'+i,label,raw:raw[i],max:12,divisor:3,unit:'mean',left:'',right:''}))};
 return normalizeRecord(record)||(()=>{throw Error('無法建立偏好探索紀錄。')})();
}
function captureStory(test,answers,meta={}){
 const record=metadata(test.id,test.title,'story',questions(test),answers,meta),r=root.MindseaStory.score(answers,test);
 record.result={title:r.title,summary:r.summary,tip:r.story.practice,matches:r.matches,dimensions:test.dimensions.map((label,i)=>({id:test.keys[i],label,raw:r.raw[i],max:9,divisor:3,unit:'mean',left:'',right:''})),story:copy(r.story)};
 return normalizeRecord(record)||(()=>{throw Error('無法建立情境測驗紀錄。')})();
}
function captureSoul(G,answers,meta={}){
 const qs=G.QUESTIONS.map((q,i)=>({id:'soul-q'+(i+1)+'-'+hash(q.text),text:q.text,options:[{id:'left',label:q.left,value:0,dimension:q.axis},{id:'right',label:q.right,value:1,dimension:q.axis}]}));
 const record=metadata('soul','心海靈譜','soul',qs,answers,meta),r=G.classify(answers),selected=r.matches.find(t=>t.code===meta.selectedCode)||r.matches[0];
 record.result={title:r.matches.length>1?'幾道微光之間':selected.name,summary:selected.description,tip:selected.reminder,matches:r.matches.map(t=>({id:t.code,name:t.name,description:t.description})),dimensions:G.AXES.map((a,i)=>({id:'axis-'+i,label:a.name,raw:r.scores[i],max:4,divisor:1,unit:'axis',left:a.left,right:a.right}))};
 return normalizeRecord(record)||(()=>{throw Error('無法建立靈譜紀錄。')})();
}
function heartsourceQuestions(S){return S.QUESTIONS.map(q=>({id:q.id,text:q.text,options:S.OPTIONS.map((label,value)=>({id:'importance-'+value,label,value,dimension:q.dimension}))}));}
function captureHeartsource(S,answers,meta={}){
 const record=metadata('heartsource','十二心源價值探索','heartsource',heartsourceQuestions(S),answers,meta),r=S.classify(answers);
 record.scoringVersion='heartsource-1';
 record.result={title:r.raw.every(v=>v===0)?'暫時還沒有共鳴的方向':r.flat?'這次沒有單一主心源':r.matches.length>1?'幾個同樣重要的方向':r.matches[0].name,summary:r.flat?'這次十二個方向的分數相同，先保留完整輪廓，不必勉強選一型。':r.matches.length>1?'這些方向在本次答案中同分；它們是生活價值的線索，不是固定人格。':r.matches[0]?.description||'這些目標目前可能不太貼近你，可以稍後再探索。',tip:'選一個有共鳴或不符合的方向，回想一次具體的選擇；再選一項自己願意嘗試的生活練習。',matches:r.matches.map(t=>({id:t.id,name:t.name,description:t.description})),dimensions:S.TYPES.map((t,i)=>({id:t.id,label:t.label,raw:r.raw[i],max:12,divisor:3,unit:'mean',left:'',right:''}))};
 return normalizeRecord(record)||(()=>{throw Error('無法建立十二心源紀錄。')})();
}
function normalizeRecord(x){
 if(x?.testId==='friendship')return root.MindseaFriend?.normalizeRecord(x)||null;
 if(!object(x)||!identifier(x.id)||!IDS.includes(x.testId)||!text(x.testTitle,100)||!['choice','scale','soul','heartsource','preference','story'].includes(x.mode)||!['completed','legacy-import'].includes(x.origin)||!date(x.savedAt)||!(x.startedAt===null||date(x.startedAt))||!(x.completedAt===null||date(x.completedAt)))return null;
 if(x.origin==='legacy-import'&&x.completedAt!==null||x.origin==='completed'&&!date(x.completedAt)||!text(x.questionnaireVersion,100)||!text(x.scoringVersion,100))return null;
 if(x.mode!==(x.testId==='harbor'?'story':x.testId==='heartsource'?'heartsource':x.testId==='soul'?'soul':x.testId==='values'?'choice':['relationships','romance','work'].includes(x.testId)?'preference':'scale'))return null;
 const total=x.testId==='harbor'?18:x.testId==='heartsource'?36:12;
 if(!Array.isArray(x.questions)||x.questions.length!==total||!Array.isArray(x.answers)||x.answers.length!==total||!object(x.result))return null;
 const result=x.result,dimCount=x.mode==='story'?6:x.mode==='heartsource'?12:x.mode==='soul'?3:4;
 if(!text(result.title,150)||!text(result.summary)||!text(result.tip)||!Array.isArray(result.matches)||result.matches.length>(x.mode==='heartsource'?12:8)||!Array.isArray(result.dimensions)||result.dimensions.length!==dimCount)return null;
 const qs=[];
 for(let i=0;i<total;i++){
  const q=x.questions[i],count=['choice','story'].includes(x.mode)?4:['scale','heartsource','preference','story'].includes(x.mode)?5:2;
  if(!object(q)||!identifier(q.id)||!text(q.text,1000)||!Array.isArray(q.options)||q.options.length!==count||qs.some(p=>p.id===q.id))return null;
  const options=[];
  for(const o of q.options){if(!object(o)||!identifier(o.id)||!text(o.label,1000)||!Number.isInteger(o.value)||o.value<0||o.value>=count||!Number.isInteger(o.dimension)||o.dimension<0||o.dimension>=dimCount||options.some(p=>p.value===o.value||p.id===o.id))return null;options.push({id:o.id,label:o.label,value:o.value,dimension:o.dimension});}
  if(!Number.isInteger(x.answers[i])||!options.some(o=>o.value===x.answers[i]))return null;
  qs.push({id:q.id,text:q.text,options});
 }
 const expected=Array(dimCount).fill(0);
 x.answers.forEach((value,i)=>{const o=qs[i].options.find(o=>o.value===value);expected[o.dimension]+=x.mode==='choice'?1:value;});
 const dimensions=[];
 for(let i=0;i<dimCount;i++){
  const d=result.dimensions[i];if(!object(d)||!identifier(d.id)||!text(d.label,150)||!Number.isInteger(d.raw)||d.raw!==expected[i]||d.max!==(x.mode==='story'?9:x.mode==='soul'?4:12)||d.raw<0||d.raw>d.max||!Number.isInteger(d.divisor)||d.divisor<1||d.divisor>12||d.unit!==(x.mode==='soul'?'axis':['scale','heartsource','preference','story'].includes(x.mode)?'mean':'count')||!text(d.left,150)||!text(d.right,150))return null;
  if(['scale','heartsource','preference','story'].includes(x.mode)&&d.divisor!==qs.filter(q=>q.options.every(o=>o.dimension===i)).length)return null;
  dimensions.push({id:d.id,label:d.label,raw:d.raw,max:d.max,divisor:d.divisor,unit:d.unit,left:d.left,right:d.right});
 }
 const matches=[];for(const m of result.matches){if(!object(m)||!identifier(m.id)||!text(m.name,150)||!text(m.description)||matches.some(p=>p.id===m.id))return null;matches.push({id:m.id,name:m.name,description:m.description});}
 let story;
 if(x.mode==='story'){
  const v=result.story;if(!object(v)||!identifier(v.id)||!text(v.version,100)||!text(v.tagline,300)||!text(v.watch)||!text(v.sentence,500)||!text(v.practice)||!text(v.share,500)||!Array.isArray(v.needs)||v.needs.length>18||!v.needs.every(n=>text(n,500)))return null;
  story={id:v.id,tagline:v.tagline,needs:[...v.needs],watch:v.watch,sentence:v.sentence,practice:v.practice,share:v.share,version:v.version};
 }
 return {id:x.id,testId:x.testId,testTitle:x.testTitle,mode:x.mode,origin:x.origin,startedAt:x.startedAt,completedAt:x.completedAt,savedAt:x.savedAt,questionnaireVersion:x.questionnaireVersion,scoringVersion:x.scoringVersion,questions:qs,answers:[...x.answers],result:{title:result.title,summary:result.summary,tip:result.tip,matches,dimensions,...(story?{story}:{})}};
}
function normalize(x){
 if(!object(x)||x.schemaVersion!==1||!Array.isArray(x.records)||!object(x.drafts))return null;
 const data=fresh();for(const raw of x.records){const r=normalizeRecord(raw);if(!r||data.records.some(p=>p.id===r.id))return null;data.records.push(r);}
 for(const [testId,d] of Object.entries(x.drafts)){
  if(!IDS.includes(testId)||!object(d)||!identifier(d.id)||!(d.startedAt===null||date(d.startedAt))||!date(d.updatedAt)||!['draft','completed'].includes(d.status)||!text(d.version,100))return null;
  data.drafts[testId]={id:d.id,startedAt:d.startedAt,updatedAt:d.updatedAt,status:d.status,version:d.version};
 }
 return data;
}
function merge(data,records){
 const next=copy(data);for(const raw of records){const r=normalizeRecord(raw);if(!r)throw Error('備份內有無效的測驗紀錄。');const existing=next.records.find(p=>p.id===r.id);if(existing){if(JSON.stringify(existing)!==JSON.stringify(r))throw Error('備份含有相同編號但內容不同的紀錄，未匯入。');}else next.records.push(r);}
 return next;
}
function createRepository(storage){
 let data=fresh(),dirty=false,readFailed=false;
 try{const raw=storage.getItem(KEY);if(raw){const parsed=normalize(JSON.parse(raw));if(!parsed)throw Error();data=parsed;}}catch{readFailed=true;}
 function write(next){if(readFailed)throw Error('先前的測驗紀錄無法讀取，目前不會覆寫原資料。');storage.setItem(KEY,JSON.stringify(next));root.MindseaMember?.changed();}
 return {
  get data(){return data;},get dirty(){return dirty||readFailed;},get readFailed(){return readFailed;},
  save(){try{write(data);dirty=false;return true;}catch{dirty=true;return false;}},
  add(record){const r=normalizeRecord(record);if(!r)throw Error('無效的測驗紀錄。');const existing=data.records.find(p=>p.id===r.id);if(existing){if(JSON.stringify(existing)!==JSON.stringify(r))throw Error('相同編號的紀錄已有不同內容，先前資料已保留。');return {record:existing,saved:this.save()};}data.records.push(r);return {record:r,saved:this.save()};},
  remove(id){const next=copy(data);next.records=next.records.filter(r=>r.id!==id);for(const key of IDS)if(next.drafts[key]?.id===id)delete next.drafts[key];write(next);data=next;dirty=false;},
  importBackup(value){if(!object(value)||value.format!=='mindsea-test-history'||value.schemaVersion!==1||!Array.isArray(value.records)||value.records.length>5000)throw Error('這不是有效的測驗紀錄備份。');const next=merge(data,value.records);write(next);const count=next.records.length-data.records.length;data=next;dirty=false;return count;},
  exportBackup(){return {format:'mindsea-test-history',schemaVersion:1,exportedAt:new Date().toISOString(),records:copy(data.records)};},
  clear(){storage.removeItem(KEY);root.MindseaMember?.changed();data=fresh();dirty=false;readFailed=false;}
 };
}
const api={KEY,IDS,hash,newId,fresh,questions,captureLegacy,capturePreference,captureStory,captureSoul,heartsourceQuestions,captureHeartsource,normalizeRecord,normalize,merge,createRepository};
root.MindseaTestHistory=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);

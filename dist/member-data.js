(function(root){
'use strict';
const KEYS={garden:'mindsea-garden-v3',reflection:'mindsea-reflection-v1',history:'mindsea-test-history-v1',answers:'mindsea-v2',learning:'mindsea-learning-v1'};
function normalize(value){
 if(!value||value.schemaVersion!==1||!value.garden||!value.reflection||!value.history||!value.answers||typeof value.answers!=='object'||Array.isArray(value.answers))return null;
 const garden=root.MindseaGrowth.normalize(value.garden),reflection=root.MindseaReflection.normalize(value.reflection),history=root.MindseaTestHistory.normalize(value.history);
 if(!garden||!reflection||!history||history.records.length>5000)return null;
 const answers={};
 for(const [id,s] of Object.entries(value.answers)){
  if(!['values','emotions','self'].includes(id)||!s||!Array.isArray(s.answers)||s.answers.length!==12||!s.answers.every(a=>a===null||Number.isInteger(a)&&a>=0&&a<=(id==='values'?3:4))||!Number.isInteger(s.index)||s.index<0||s.index>11)return null;
  answers[id]={answers:[...s.answers],index:s.index};
 }
 const learning=value.learning===undefined?undefined:root.MindseaLearning?.normalize(value.learning);if(value.learning!==undefined&&!learning)return null;
 return {schemaVersion:1,garden,reflection,history,answers,...(learning?{learning}:{})};
}
function capture(storage){
 const result={schemaVersion:1};
 const defaults={garden:()=>root.MindseaGrowth.fresh(),reflection:()=>root.MindseaReflection.fresh(),history:()=>root.MindseaTestHistory.fresh(),answers:()=>({})};
 for(const [name,key] of Object.entries(KEYS)){const raw=storage.getItem(key);if(name==='learning'&&raw===null)continue;result[name]=raw===null?defaults[name]():JSON.parse(raw);}
 const valid=normalize(result);if(!valid)throw Error('本機有無法讀取的資料，沒有上傳或覆寫；請先匯出原本備份。');return valid;
}
function apply(storage,value){
 const valid=normalize(value);if(!valid)throw Error('這份會員備份格式不正確。');
 const previous=Object.fromEntries(Object.values(KEYS).map(k=>[k,storage.getItem(k)]));
 try{for(const [name,key]of Object.entries(KEYS))name==='learning'&&!valid.learning?storage.removeItem(key):storage.setItem(key,JSON.stringify(valid[name]));}
 catch(error){for(const [key,raw]of Object.entries(previous))try{if(raw===null)storage.removeItem(key);else storage.setItem(key,raw);}catch{}throw Error('裝置儲存空間不足，無法載入；請先下載本機備份。');}
 return valid;
}
const api={KEYS,normalize,capture,apply};root.MindseaMemberData=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);

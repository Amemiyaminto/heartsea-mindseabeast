import published from './published-catalog.json' with {type:'json'};
import '../dist/story-core.js';
import '../dist/friend-core.js';
import '../dist/test-history-core.js';
import '../dist/heartsource-core.js';
export const H=globalThis.MindseaTestHistory;
export const CATALOG=published;
export const NOTICE_VERSION='2026-12-02-v1';
export const MIN_SAMPLE=10;
export function score(version,answers,id,now,startedAt){
 const definition=version.definition,templates=version.resultTemplates;
 let r;
 if(version.testId==='heartsource'){const S={...version.definition,...version.resultTemplates};S.classify=a=>globalThis.MindseaHeartsource.classify(a,S);r=H.captureHeartsource(S,answers,{id,savedAt:now,startedAt});}
 else if(version.testId==='soul'){
  const G={...definition,...templates,classify(a){
   if(!Array.isArray(a)||a.length!==12||a.some(v=>v!==0&&v!==1))throw Error('請完成十二題。');
   const scores=[0,0,0];a.forEach((v,i)=>scores[definition.QUESTIONS[i].axis]+=v);
   const distance=t=>t.code.split('').reduce((s,c,i)=>s+Math.abs(scores[i]-(c==='1'?4:0)),0),min=Math.min(...templates.TYPES.map(distance));
   return {scores,matches:templates.TYPES.filter(t=>distance(t)===min)};
  }};r=H.captureSoul(G,answers,{id,savedAt:now,startedAt});
 }else r=H.captureLegacy({...definition,...templates},answers,{id,savedAt:now,startedAt});
 if(r.mode!=='story'&&r.result.matches.length>1)r.result.tip='從這次並列的面向中，選一個最有共鳴的地方，記下一個最近的生活片段；不用急著選定唯一的類型。';
 r.scoringVersion=version.definition.mode==='story'?'story-1':version.definition.mode==='preference'?'preference-1':version.testId==='heartsource'?'heartsource-1':version.testId==='soul'?'soul-2':'legacy-2';
 return r;
}

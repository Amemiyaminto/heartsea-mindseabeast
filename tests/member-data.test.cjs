const test=require('node:test'),assert=require('node:assert/strict');
global.MindseaGrowth=require('../dist/growth-core.js').MindseaGrowth||global.MindseaGrowth;
global.MindseaReflection=require('../dist/reflection-core.js');
global.MindseaTestHistory=require('../dist/test-history-core.js');
const D=require('../dist/member-data.js');
const state=()=>({schemaVersion:1,garden:MindseaGrowth.fresh(),reflection:MindseaReflection.fresh(),history:MindseaTestHistory.fresh(),answers:{}});
function storage(){const values={};return {values,getItem:k=>values[k]??null,setItem(k,v){values[k]=v;},removeItem(k){delete values[k];}};}
test('Member snapshots preserve Traditional Chinese private text and drafts without granting growth',()=>{
 const store=storage(),input=state();input.reflection.draft.thought='<script>這是自己的話</script>';input.garden.pets.kun.xp=80;input.garden.pets.kun.journals=[{date:'2026-12-03',text:'今天給自己一點空間'}];input.answers.self={answers:Array(12).fill(null),index:3};
 D.apply(store,input);const result=D.capture(store);assert.deepEqual(result,input);assert.equal(result.garden.pets.kun.xp,80);
});
test('Invalid or corrupt snapshots never overwrite existing local data',()=>{
 const store=storage();D.apply(store,state());const before=JSON.stringify(store.values),invalid=state();invalid.answers.values={answers:[999],index:0};
 assert.throws(()=>D.apply(store,invalid));assert.equal(JSON.stringify(store.values),before);
 store.values[D.KEYS.reflection]='broken';assert.throws(()=>D.capture(store));assert.equal(store.values[D.KEYS.reflection],'broken');
});
test('A partial browser storage failure rolls back earlier keys',()=>{
 const store=storage();D.apply(store,state());const before=JSON.stringify(store.values),save=store.setItem;let failed=false;
 store.setItem=(key,value)=>{if(key===D.KEYS.reflection&&!failed){failed=true;throw Error('quota');}save(key,value);};
 const next=state();next.garden.pets.kun.xp=200;assert.throws(()=>D.apply(store,next));assert.equal(JSON.stringify(store.values),before);
});

test('Only untouched device defaults count as empty; answers, private text and rewards are preserved',()=>{
 assert.equal(D.isEmpty(state()),true);
 for(const change of [s=>s.garden.pets.kun.xp=10,s=>s.garden.selected='fox',s=>s.reflection.draft.event='我的故事',s=>s.answers.self={answers:[1,...Array(11).fill(null)],index:0}]){
  const value=state();change(value);assert.equal(D.isEmpty(value),false);
 }
 const freshAnswers=state();freshAnswers.answers.self={answers:Array(12).fill(null),index:0};assert.equal(D.isEmpty(freshAnswers),true);
 assert.equal(D.isEmpty({schemaVersion:1}),false);
});

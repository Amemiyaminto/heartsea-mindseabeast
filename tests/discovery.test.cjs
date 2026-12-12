const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('../dist/heartsource-core.js'),L=require('../dist/learning-core.js'),H=require('../dist/test-history-core.js');
require('../dist/growth-core.js');require('../dist/reflection-core.js');const D=require('../dist/member-data.js');
const now='2026-12-04T00:00:00.000Z';
function storage(){const values={};return {values,getItem:k=>values[k]??null,setItem(k,v){values[k]=v;},removeItem(k){delete values[k];}};}
const member=()=>({schemaVersion:1,garden:MindseaGrowth.fresh(),reflection:MindseaReflection.fresh(),history:H.fresh(),answers:{}});
test('Twelve directions each have three independent original items; all twelve can lead',()=>{
 assert.equal(S.TYPES.length,12);assert.equal(S.QUESTIONS.length,36);assert.equal(new Set(S.QUESTIONS.map(q=>q.id)).size,36);
 for(let d=0;d<12;d++){assert.equal(S.QUESTIONS.filter(q=>q.dimension===d).length,3);const answers=S.QUESTIONS.map(q=>q.dimension===d?4:0);const r=S.classify(answers);assert.deepEqual(r.matches.map(t=>t.id),[S.TYPES[d].id]);assert.equal(r.means[d],4);assert.ok(Math.abs(r.centered[d]-(4-4/12))<1e-10);}
});
test('Flat, zero, tied and invalid answers cannot be forced into a single personality',()=>{
 assert.equal(S.classify(Array(36).fill(2)).matches.length,12);assert.equal(S.classify(Array(36).fill(0)).matches.length,0);
 const tied=S.QUESTIONS.map(q=>q.dimension<2?4:0);assert.equal(S.classify(tied).matches.length,2);
 for(const bad of [Array(35).fill(2),Array(36).fill(null),Array(36).fill(5),Array(36),[...Array(35).fill(1),NaN]])assert.throws(()=>S.classify(bad));
});
test('Frozen heartsource snapshots validate raw scores and round-trip with old eight-type history',()=>{
 const record=H.captureHeartsource(S,Array(36).fill(2),{id:'new-source',savedAt:now});assert.equal(record.result.dimensions.length,12);assert.ok(H.normalizeRecord(record));
 const broken=structuredClone(record);broken.result.dimensions[0].raw++;assert.equal(H.normalizeRecord(broken),null);
 const old=H.captureSoul(MindseaGrowth,Array(12).fill(0),{id:'legacy-eight',savedAt:now});const merged=H.merge(H.fresh(),[old,record]);assert.equal(H.normalize(merged).records.length,2);assert.equal(merged.records[0].questionnaireVersion,old.questionnaireVersion);
});
test('Learning validation rejects malformed points and keeps missing intensity missing',()=>{
 const value=L.fresh();value.flow=[{id:'one',at:now,emotion:'還說不上來',intensity:null,note:'<script>自己的話</script>'}];value.progress['boundary-reply']={status:'paused',at:now};assert.deepEqual(L.normalize(value),value);
 for(const intensity of [-1,11,'4']){const bad=structuredClone(value);bad.flow[0].intensity=intensity;assert.equal(L.normalize(bad),null);}
 const bad=structuredClone(value);bad.progress.unknown={status:'tried',at:now};assert.equal(L.normalize(bad),null);
});
test('Full backups preserve new private content; loading an old backup clears the previous account learning key',()=>{
 const store=storage(),old=member(),next={...member(),learning:L.fresh()};next.learning.flow=[{id:'private',at:now,emotion:'生氣',intensity:8,note:'只屬於我'}];
 D.apply(store,next);assert.deepEqual(D.capture(store),next);assert.equal(D.capture(store).garden.pets.kun.xp,0);
 D.apply(store,old);assert.equal(store.getItem(L.KEY),null);assert.deepEqual(D.capture(store),old);
});
test('Invalid learning backups leave all existing member keys unchanged',()=>{
 const store=storage();D.apply(store,{...member(),learning:L.fresh()});const before=JSON.stringify(store.values),bad={...member(),learning:L.fresh()};bad.learning.heartsource.answers.pop();assert.throws(()=>D.apply(store,bad));assert.equal(JSON.stringify(store.values),before);
});
function ui(hash,learning=L.fresh(),records=[],reflection=globalThis.MindseaReflection.fresh()){
 const store=storage();store.setItem(L.KEY,JSON.stringify(learning));store.setItem('mindsea-reflection-v1',JSON.stringify(reflection));const nodes={},app={innerHTML:'',focus(){},querySelectorAll(selector){return nodes[selector]||[];},querySelector(){return null;}},navigation={classList:{remove(){}},links:[],appendChild(a){this.links.push(a);},insertBefore(a){this.links.push(a);},querySelector(){return null;}};
 const context={console,globalThis:null,Intl,Date,Math,Map,Set,Number,Array,String,JSON,structuredClone,setTimeout,clearTimeout,MindseaGrowth:globalThis.MindseaGrowth,MindseaReflection:globalThis.MindseaReflection,asset:s=>'assets/'+s,icon:()=>'',MindseaLearning:L,MindseaHeartsource:S,MindseaTestHistory:H,MindseaLearningContent:require('../docs/content/self-discovery-draft.zh-TW.json'),MindseaHistoryUI:{records:()=>records,beginHeartsource(){},completeHeartsource(){throw Error('Incomplete answers must not complete');}},localStorage:store,location:{hash},document:{body:{dataset:{}},title:'',querySelector(){return null;},getElementById(id){return nodes['#'+id]||null;},querySelectorAll(){return [];},createElement(){return {dataset:{}}; }},window:{scrollTo(){}},app,canvasVersion:0,activeCanvas:null,render(){},go(){},modal(){},closeModal(){},toast(){},$:selector=>selector==='#navigation'?navigation:selector==='#menu'?{setAttribute(){}}:selector==='#modal'?{open:false}:nodes[selector]||null};
 context.history={replaceState(_state,_title,target){context.location.hash=target;}};context.globalThis=context;vm.createContext(context);vm.runInContext(fs.readFileSync('dist/reflection-ui.js','utf8'),context);vm.runInContext(fs.readFileSync('dist/discovery-ui.js','utf8'),context);return {context,store,app,nodes,navigation};
}
test('Private flow text is escaped and missing measurements never create fabricated SVG data',()=>{
 const data=L.fresh();data.flow=[{id:'x',at:now,emotion:'生氣',intensity:null,note:'<img src=x onerror=alert(1)>'}];const {app}=ui('#emotion-flow',data);assert.ok(app.innerHTML.includes('&lt;img'));assert.ok(!app.innerHTML.includes('<img src=x'));assert.ok(!app.innerHTML.includes('<circle '));
});
test('Incomplete heartsource completion stays in the quiz and never uploads',()=>{
 const {context,nodes,app}=ui('#heartsource-play/35');let click;nodes['#ds-complete']={addEventListener(type,cb){click=cb;}};context.render();click();assert.ok(app.innerHTML.includes('請先回到尚未回答的題目'));assert.ok(app.innerHTML.includes('第 36 題'));
});

test('Pausing and changing methods never erase an already tried practice',()=>{
 const data=L.fresh();assert.equal(L.mark(data,'boundary-reply','tried',now),true);assert.equal(L.mark(data,'boundary-reply','paused',now),true);assert.equal(L.normalize(data).progress['boundary-reply'].tried,true);assert.equal(data.progress['boundary-reply'].status,'paused');assert.equal(L.mark(data,'boundary-reply','prefer-another',now),true);assert.equal(data.progress['boundary-reply'].tried,true);
});
test('Failure writing the new learning key rolls back every previously written member key',()=>{
 const store=storage();D.apply(store,{...member(),learning:L.fresh()});const before=JSON.stringify(store.values),set=store.setItem;let once=true;store.setItem=(key,value)=>{if(key===L.KEY&&once){once=false;throw Error('quota');}set(key,value);};const value={...member(),learning:L.fresh()};value.garden.pets.kun.xp=120;assert.throws(()=>D.apply(store,value));assert.equal(JSON.stringify(store.values),before);
});

test('All new routes render and a result keeps every tied direction visible',()=>{
 const r=H.captureHeartsource(S,Array(36).fill(2),{id:'tied-result',savedAt:now});
 for(const route of ['#heartsource','#journey','#practice/boundary-reply/0','#practice/if-then-small-step/3','#research','#emotion-flow','#heartsource-result']){const u=ui(route,L.fresh(),[r]);assert.ok(u.app.innerHTML.length>300,route);if(route==='#heartsource-result')for(const t of S.TYPES)assert.ok(u.app.innerHTML.includes(t.name));}
});
test('Completed heartsource follows account automatic backup without an extra opt-in control',()=>{
 for(const checked of [false,true]){const data=L.fresh();data.heartsource.answers=Array(36).fill(2);const u=ui('#heartsource-play/35',data);let click,submitted=null,destination='';u.nodes['#ds-complete']={addEventListener(type,fn){click=fn;}};if(checked)u.nodes['#ds-cloud-copy']={checked:true};u.context.MindseaHistoryUI.completeHeartsource=(answers,consent)=>{submitted={answers,consent};return true;};u.context.go=route=>{destination=route;};u.context.render();click();assert.equal(submitted.consent,true);assert.ok(!u.app.innerHTML.includes('id="ds-cloud-copy"'));assert.equal(submitted.answers.length,36);assert.equal(destination,'heartsource-result');}
});

test('Unified awareness includes resumable reflection and every practice without migrating private data',()=>{
 const reflection=globalThis.MindseaReflection.fresh();reflection.draft.event='原本的草稿';reflection.draft.step=2;
 const learning=L.fresh();L.mark(learning,'boundary-reply','tried',now);
 const u=ui('#awareness',learning,[],reflection);
 assert.equal((u.app.innerHTML.match(/<h1>/g)||[]).length,1);assert.ok(u.app.innerHTML.includes('<h1>自我覺察</h1>'));
 assert.ok(u.app.innerHTML.includes('href="#checkin/2"'));assert.ok(u.app.innerHTML.includes('已試過 1／14'));
 for(const t of globalThis.MindseaReflection.TOPICS)assert.ok(u.app.innerHTML.includes('#reflect-topic/'+t.id));
 for(const c of u.context.MindseaLearningContent.cards)assert.ok(u.app.innerHTML.includes('#practice/'+c.id));
 assert.deepEqual(JSON.parse(u.store.getItem('mindsea-reflection-v1')),reflection);assert.deepEqual(JSON.parse(u.store.getItem(L.KEY)),learning);
 assert.equal(u.navigation.links.filter(a=>a.textContent==='自我覺察').length,1);assert.equal(u.navigation.links.some(a=>a.textContent==='練習旅程'),false);
});
test('Both former entries return to the same awareness page and check-in still opens its saved draft',()=>{
 for(const [old,target] of [['#reflect','#awareness'],['#journey','#awareness/practices']]){
  const u=ui(old);assert.equal(u.context.location.hash,target);assert.ok(u.app.innerHTML.includes('<h1>自我覺察</h1>'));assert.ok(u.app.innerHTML.includes('把覺察帶進日常練習'));
 }
 const reflection=globalThis.MindseaReflection.fresh();reflection.draft.event='原有感受';
 const u=ui('#checkin/1',L.fresh(),[],reflection);assert.ok(u.app.innerHTML.includes('原有感受'));assert.ok(u.app.innerHTML.includes('href="#awareness"'));
});

test('Practice filters stay within awareness and preserve both stores',()=>{
 const u=ui('#awareness'),before=JSON.stringify(u.store.values);let click;
 u.nodes['[data-intent]']=[{dataset:{intent:'boundaries'},addEventListener(type,cb){click=cb;}}];u.context.render();click();
 assert.equal(u.context.location.hash,'#awareness/practices');assert.ok(u.app.innerHTML.includes('<h1>自我覺察</h1>'));
 const cards=u.context.MindseaLearningContent.cards;
 for(const c of cards)assert.equal(u.app.innerHTML.includes('href="#practice/'+c.id+'"'),c.intentTags.includes('boundaries'));
 assert.equal(JSON.stringify(u.store.values),before);
});

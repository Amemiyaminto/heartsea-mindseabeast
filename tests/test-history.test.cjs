const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const H=require('../dist/test-history-core.js'),ctx=vm.createContext({Intl,Date,Math});
const dist=path.join(__dirname,'../dist');
vm.runInContext(fs.readFileSync(path.join(dist,'data.js'),'utf8')+'\nglobalThis.TESTS=TESTS;',ctx);
vm.runInContext(fs.readFileSync(path.join(dist,'growth-core.js'),'utf8'),ctx);
const main=fs.readFileSync(path.join(dist,'main.js'),'utf8');
for(const name of ['calculate','resultData'])vm.runInContext(main.split(/\r?\n/).find(line=>line.startsWith('function '+name+'(')),ctx);
const now='2026-11-19T04:00:00.000Z',clone=x=>JSON.parse(JSON.stringify(x));
const create=(id='one')=>H.captureLegacy(ctx.TESTS.values,Array(12).fill(0),{id,savedAt:now});
function storage(){let values={};return {getItem:k=>values[k]??null,setItem(k,v){values[k]=v;},removeItem(k){delete values[k];}};}

test('All three legacy snapshots match the existing result and scoring rules',()=>{
 for(const id of ['values','emotions','self'])for(let seed=0;seed<15;seed++){
  const t=ctx.TESTS[id],answers=Array.from({length:12},(_,i)=>(seed+i)%(t.mode==='choice'?4:5));
  const current=ctx.resultData(t,ctx.calculate(t,answers)),record=H.captureLegacy(t,answers,{id:id+seed,savedAt:now});
  assert.deepEqual(record.result.dimensions.map(d=>d.raw),Array.from(current.raw));
  assert.equal(record.result.title,current.name);assert.equal(record.result.summary,current.summary);
  assert.ok(H.normalizeRecord(clone(record)));assert.equal(record.questions.length,12);
 }
});
test('Soul snapshots preserve every tied type and selected story',()=>{
 const G=ctx.MindseaGrowth,counts=[0,0,0],answers=G.QUESTIONS.map(q=>counts[q.axis]++<2?0:1);
 const r=G.classify(answers),record=H.captureSoul(G,answers,{id:'soul-one',savedAt:now,selectedCode:r.matches[5].code});
 assert.equal(record.result.matches.length,8);assert.equal(record.result.summary,r.matches[5].description);
 assert.deepEqual(record.result.dimensions.map(d=>d.raw),[2,2,2]);assert.ok(H.normalizeRecord(clone(record)));
});
test('Snapshot words, answers and versions remain independent from later definition changes',()=>{
 const t=clone(ctx.TESTS.values),record=H.captureLegacy(t,Array(12).fill(0),{id:'frozen',savedAt:now});
 const before=clone(record);t.questions[0].text='新版題目';t.types[0]='新版類型';t.summaries[0]='新版說明';
 assert.deepEqual(record,before);
 assert.notEqual(record.questionnaireVersion,H.captureLegacy(t,Array(12).fill(0),{savedAt:now}).questionnaireVersion);
 assert.ok(record.questions[0].options.every(o=>o.id&&typeof o.value==='number'));
});
test('Legacy imports keep their completion date unknown',()=>{
 const record=H.captureLegacy(ctx.TESTS.values,Array(12).fill(0),{id:'legacy',origin:'legacy-import',savedAt:now,startedAt:now});
 assert.equal(record.completedAt,null);assert.equal(record.startedAt,null);assert.equal(record.savedAt,now);
 assert.equal(H.normalizeRecord({...record,completedAt:now}),null);
});
test('Malformed scores, answer vectors and prototype-shaped records are rejected',()=>{
 for(const edit of [r=>r.result.dimensions[0].raw=99,r=>r.answers[0]=8,r=>r.questions[0].options[0].dimension=99,r=>r.origin='unknown',r=>r.id='../record',r=>r.result.matches=[{id:'x',name:{bad:1},description:''}]]){
  const record=create();edit(record);assert.equal(H.normalizeRecord(record),null);
 }
 assert.throws(()=>H.captureLegacy(ctx.TESTS.values,Array(12).fill(null)));
 assert.equal(H.normalize(JSON.parse('{"schemaVersion":1,"records":[],"drafts":{"__proto__":{}}}')),null);
});
test('Repository keeps separate attempts, deduplicates retries and does not silently drop older records',()=>{
 const s=storage(),repo=H.createRepository(s);
 for(let i=0;i<45;i++)assert.equal(repo.add(create('record-'+i)).saved,true);
 repo.add(create('record-1'));assert.equal(repo.data.records.length,45);
 const conflict=create('record-1');conflict.result.summary='不同內容';assert.throws(()=>repo.add(conflict));
 const restored=H.createRepository(s);assert.equal(restored.data.records.length,45);
 restored.remove('record-1');assert.equal(restored.data.records.length,44);assert.equal(H.createRepository(s).data.records.length,44);
});
test('Backup merge is idempotent, rejects conflicts and retains existing drafts',()=>{
 const repo=H.createRepository(storage());repo.add(create());
 repo.data.drafts.self={id:'draft',startedAt:now,updatedAt:now,status:'draft',version:'v1'};repo.save();
 const backup=repo.exportBackup();assert.equal(repo.importBackup(backup),0);
 backup.records[0].result.summary='相同編號但不同內容';assert.throws(()=>repo.importBackup(backup));
 assert.notEqual(repo.data.records[0].result.summary,backup.records[0].result.summary);
 assert.ok(repo.data.drafts.self);
});
test('Quota failures keep pending records in memory and do not delete or replace prior data',()=>{
 const s=storage(),repo=H.createRepository(s);repo.add(create('first'));
 s.setItem=()=>{throw Error('quota');};assert.equal(repo.add(create('pending')).saved,false);
 assert.equal(repo.data.records.length,2);assert.equal(repo.dirty,true);
 assert.equal(H.createRepository(s).data.records.length,1);assert.equal(repo.exportBackup().records.length,2);
 assert.throws(()=>repo.remove('first'));assert.equal(repo.data.records.length,2);
 assert.throws(()=>repo.importBackup({format:'mindsea-test-history',schemaVersion:1,records:[create('third')]}));
 assert.equal(repo.data.records.length,2);
});
test('Unreadable existing data is preserved rather than overwritten',()=>{
 const s=storage();s.setItem(H.KEY,'broken-json');const repo=H.createRepository(s);
 assert.equal(repo.readFailed,true);assert.equal(repo.add(create()).saved,false);assert.equal(s.getItem(H.KEY),'broken-json');
});

// Exercise the production history controller through its public hooks and event
// bindings. This small DOM boundary does not claim browser/layout coverage.
function historyUI(s=storage()){
 const nodes=new Map(),current={},output={html:'',append:''};
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{classList:{remove(){},toggle(){}},setAttribute(){},addEventListener(type,fn){this[type]=fn;},focus(){},open:false});return nodes.get(selector);};
 const app=node('#app');Object.defineProperty(app,'innerHTML',{get:()=>output.html,set:v=>{output.html=v;output.append='';}});
 app.querySelector=()=>({insertAdjacentHTML:(_,html)=>{output.append+=html;}});
 const c=vm.createContext({Intl,Date,Math,localStorage:s,location:{hash:'#self-map/tests'},document:{querySelectorAll:()=>[]},window:{scrollTo(){}},$:node,app,canvasVersion:0,activeCanvas:null,icon:()=>'',closeModal(){},modal(html){output.modal=html;},toast(message){output.toast=message;},render(){},state(id){return current[id]??=(JSON.parse(s.getItem('mindsea-v2')||'{}')[id]||{answers:Array(12).fill(null),index:0});}});
 for(const file of ['data.js','preference-data.js','growth-core.js','heartsource-core.js','test-history-core.js','test-history-ui.js'])vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),c,{filename:file});
 return {c,output,node,current,read:()=>JSON.parse(s.getItem(H.KEY)||'{"records":[],"drafts":{}}'),navigate(hash){c.location.hash=hash;vm.runInContext('render()',c);}};
}
test('Production completion hooks archive all four tests, preserve retakes and survive reload',()=>{
 const s=storage(),u=historyUI(s),api=u.c.MindseaHistoryUI;
 for(const id of ['values','emotions','self']){
  u.current[id]={answers:Array(12).fill(id==='values'?0:3),index:11};
  api.beginLegacyDraft(id);assert.equal(api.completeLegacy(id),true);api.completeLegacy(id);
 }
 const answers=Array(12).fill(0);api.beginSoulDraft();assert.equal(api.completeSoul(answers),true);api.completeSoul(answers);
 assert.equal(u.read().records.length,4);assert.ok(H.normalize(u.read()));
 const first=u.read().records[0];api.restart('values');api.beginLegacyDraft('values');api.completeLegacy('values');
 assert.equal(u.read().records.length,5);assert.deepEqual(u.read().records[0],first);
 const restored=historyUI(s);restored.navigate('#test-record/'+first.id);
 assert.ok(restored.output.html.includes(first.questions[0].text));assert.equal((restored.output.html.match(/<li>/g)||[]).length,12);
 restored.navigate('#self-map/tests');assert.equal(restored.read().records.length,5);
});
test('The unified results page hides device imports while preserving old backup compatibility',()=>{
 const s=storage(),garden=clone(ctx.MindseaGrowth.fresh());garden.pets.kun.xp=70;garden.soul.answers=Array(12).fill(0);
 s.setItem('mindsea-garden-v3',JSON.stringify(garden));
 s.setItem('mindsea-v2',JSON.stringify(Object.fromEntries(['values','emotions','self'].map(id=>[id,{answers:Array(12).fill(0),index:11}]))));
 const before=s.getItem('mindsea-garden-v3'),u=historyUI(s);
 assert.equal(u.read().records.length,0);assert.ok(!u.output.html.includes('舊版結果'));assert.ok(!u.output.html.includes('id="import-old-results"'));
 u.node('#import-old-results').click();assert.equal(u.read().records.length,0);
 u.node('#history-confirm').onclick();assert.equal(u.read().records.length,4);
 assert.ok(u.read().records.every(r=>r.completedAt===null&&r.origin==='legacy-import'));
 assert.equal(s.getItem('mindsea-garden-v3'),before);assert.ok(!u.output.html.includes('id="import-old-results"'));
});
test('History renders escaped snapshots and warns when completion cannot be saved',()=>{
 const s=storage(),r=create('escaped');r.result.summary='<img src=x onerror=alert(1)>';
 H.createRepository(s).add(r);const u=historyUI(s);u.navigate('#test-record/escaped');
 assert.ok(u.output.html.includes('&lt;img src=x onerror=alert(1)&gt;'));assert.ok(!u.output.html.includes(r.result.summary));
 s.setItem=()=>{throw Error('quota');};u.current.emotions={answers:Array(12).fill(4),index:11};
 u.c.MindseaHistoryUI.beginLegacyDraft('emotions');assert.equal(u.c.MindseaHistoryUI.completeLegacy('emotions'),false);
 u.navigate('#self-map/tests');assert.ok(u.output.html.includes('尚未成功寫入瀏覽器'));
 assert.ok(u.output.html.includes('我的測驗結果 <span>2 份'));assert.equal(u.read().records.length,1);
});

test('A person can opt in to server scoring after initially keeping the same heartsource result local',()=>{
 const u=historyUI(),api=u.c.MindseaHistoryUI,uploads=[];u.c.MindseaCloud={onCompleted:r=>uploads.push(r.id)};api.beginHeartsource();const answers=Array(36).fill(2);assert.equal(api.completeHeartsource(answers,false),true);assert.equal(uploads.length,0);assert.equal(api.completeHeartsource(answers,true),true);assert.equal(uploads.length,1);assert.equal(u.read().records.filter(r=>r.testId==='heartsource').length,1);assert.equal(uploads[0],u.read().records[0].id);
});

test('Three new preference completions archive, auto-upload, survive reload and retain frozen questions',()=>{
 const s=storage(),u=historyUI(s),uploads=[];u.c.MindseaCloud={onCompleted:r=>uploads.push(JSON.parse(JSON.stringify(r)))};
 for(const id of ['relationships','romance','work']){u.current[id]={answers:Array(12).fill(3),index:11};u.c.MindseaHistoryUI.beginLegacyDraft(id);assert.equal(u.c.MindseaHistoryUI.completeLegacy(id),true);}
 assert.equal(u.read().records.length,3);assert.equal(uploads.length,3);assert.ok(uploads.every(r=>r.mode==='preference'&&r.result.matches.length===0));
 const first=u.read().records[0],restored=historyUI(s);restored.navigate('#test-record/'+first.id);assert.ok(restored.output.html.includes(first.questions[0].text));assert.ok(restored.output.html.includes('重要程度平均'));
 assert.equal(u.c.MindseaHistoryUI.completeLegacy('work'),true);assert.equal(u.read().records.length,3);
});

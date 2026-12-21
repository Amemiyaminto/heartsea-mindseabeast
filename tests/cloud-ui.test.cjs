const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const H=require('../dist/test-history-core.js'),catalog=require('../server/published-catalog.json');
const record=(id='one')=>H.captureLegacy(catalog[0].definition,Array(12).fill(0),{id});
const settle=async()=>{for(let i=0;i<35;i++)await new Promise(resolve=>setImmediate(resolve));};
function controller({signedIn=true,cloud=true,local=[],matches=true,rows=[],deleted=[],failList=false,store={}}={}){
 const nodes=new Map(),events={},calls=[],timers=new Map();let sequence=0;
 const state={signedIn,cloud,userId:'alice',local,matches,rows,deleted,failList,offline:false,delay:null,backup:[]};
 const node=id=>{if(!nodes.has(id))nodes.set(id,{checked:false,classList:{remove(){},toggle(){}},setAttribute(){},focus(){},insertAdjacentHTML(){},addEventListener(kind,fn){this[kind]=fn;},open:false});return nodes.get(id);};
 const app=node('#app');app.innerHTML='';
 const context=vm.createContext({MindseaTestHistory:H,MindseaHistoryUI:{localRecords:()=>state.local,removeLocal:id=>{state.local=state.local.filter(r=>r.id!==id);}},MindseaMember:{get localAccountMatches(){return state.matches;}},MindseaAuth:{ready:Promise.resolve(),headers:async()=>({})},app,document:{querySelector:()=>null,visibilityState:'visible'},$:node,canvasVersion:0,activeCanvas:null,render(){app.innerHTML='Unified results';},window:{addEventListener(name,fn){events[name]=fn;},dispatchEvent(e){events[e.type]?.(e);},scrollTo(){}},location:{hash:'#self-map/tests',reload(){}},history:{replaceState(a,b,hash){context.location.hash=hash;}},localStorage:{getItem:k=>store[k]??null,setItem(k,v){store[k]=v;}},Intl,Date,Math,Event,AbortSignal,JSON,console,setTimeout(fn,ms){timers.set(++sequence,{fn,ms});return sequence;},clearTimeout(id){timers.delete(id);},fetch:async(url,options={})=>{
  calls.push({url,options});const data=options.body?JSON.parse(options.body):null,account=state.userId;
  if(state.offline)throw Error('連線中斷');let result={},status=200;
  if(url==='/api/session')result={signedIn:state.signedIn,userId:state.signedIn?account:null,isAdmin:false,available:true,cloud:state.cloud,statistics:false,noticeVersion:'2026-12-02-v1'};
  else if(url==='/api/member/state')result={state:{history:{records:state.backup}}};
  else if(url==='/api/record-deletions')result={clientIds:state.deleted};
  else if(url.startsWith('/api/records/')&&options.method==='DELETE'){const id=url.split('/').at(-1);state.deleted.push(id);state.rows=state.rows.filter(r=>r.id!==id);result={deleted:true};}
  else if(url==='/api/attempts'&&options.method==='POST'){
   if(state.deleted.includes(data.clientId)){status=410;result={error:'已刪除'};}else{const r=data.snapshot||state.local.find(r=>r.id===data.clientId)||record(data.clientId);state.rows.push(r);result={record:{...r,id:'server-'+data.clientId},source:data.source};}
  }else if(url.startsWith('/api/attempts')){
   const snapshotRows=state.rows.slice();
   if(state.delay){const wait=state.delay;state.delay=null;await wait;}
   if(state.failList){status=state.failStatus||503;result={error:'連線暫停'};}else result={records:snapshotRows.map(r=>({id:'server-'+r.id,clientId:r.id,record:r})),cursor:null};
  }
  return {ok:status===200,status,json:async()=>result};
 }});
 vm.runInContext(fs.readFileSync('dist/cloud-tests.js','utf8'),context,{filename:'cloud-tests.js'});
 return {context,state,events,calls,timers,store,app};
}
test('Login automatically loads account results and exports use that same collection',async()=>{
 const u=controller({rows:[record('from-phone')]});await settle();assert.equal(u.context.MindseaCloud.records().length,1);assert.equal(u.context.MindseaCloud.records()[0].id,'from-phone');assert.equal(u.context.MindseaCloud.state().loaded,true);assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);
});
test('New completions upload answers automatically, deduplicate retries, and keep statistics off',async()=>{
 const r=record(),u=controller({local:[]});await settle();u.state.local=[r];u.context.MindseaCloud.onCompleted(r);await settle();
 const sent=u.calls.filter(c=>c.url==='/api/attempts'&&c.options.method==='POST');assert.equal(sent.length,1);const body=JSON.parse(sent[0].options.body);assert.equal(body.source,'completed');assert.deepEqual(body.answers,r.answers);assert.equal(body.result,undefined);assert.equal(sent[0].options.headers['X-Mindsea-Account'],'alice');
 u.context.MindseaCloud.onCompleted(r);await settle();assert.equal(u.calls.filter(c=>c.options.method==='POST').length,1);assert.equal(u.context.MindseaCloud.records().length,1);assert.ok(u.context.MindseaCloud.state().message.includes('已儲存至帳號'));
});
test('Existing snapshots join automatically as unverified history; a foreign cache never uploads',async()=>{
 const u=controller({local:[record('legacy')]});await settle();const body=JSON.parse(u.calls.find(c=>c.options.method==='POST').options.body);assert.equal(body.source,'local-import');assert.equal(body.snapshot.id,'legacy');
 const other=controller({local:[record('private')],matches:false,rows:[record('own')]});await settle();assert.equal(other.calls.filter(c=>c.options.method==='POST').length,0);assert.deepEqual(Array.from(other.context.MindseaCloud.records(),r=>r.id),['own']);
});
test('Offline completions stay in the account queue and automatically retry after reconnect',async()=>{
 const u=controller();await settle();u.state.offline=true;u.context.MindseaCloud.onCompleted(record('offline'));await settle();assert.equal(u.context.MindseaCloud.records()[0].id,'offline');assert.ok(!u.context.MindseaCloud.state().message.includes('已儲存至帳號'));assert.ok(u.timers.size<=1);
 u.state.offline=false;u.events.online();await settle();assert.equal(u.context.MindseaCloud.state().pending,0);assert.equal(u.state.rows[0].id,'offline');
});
test('An existing pause remains paused and never silently uploads old or new results',async()=>{
 const u=controller({cloud:false,local:[record('old')]});await settle();u.context.MindseaCloud.onCompleted(record('new'));await settle();assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);assert.ok(u.context.MindseaCloud.state().message.includes('已暫停'));
});
test('Deletion propagates and stale snapshots cannot recreate a result on reconnect',async()=>{
 const r=record('removed'),u=controller({local:[r],rows:[r]});await settle();await u.context.MindseaCloud.remove(r.id);await settle();assert.equal(u.context.MindseaCloud.records().length,0);assert.ok(u.state.deleted.includes(r.id));
 u.state.local=[r];u.events.online();await settle();assert.equal(u.context.MindseaCloud.records().length,0);assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);
});
test('A server tombstone suppresses old cached pending uploads before automatic import',async()=>{
 const r=record('removed'),store={'mindsea-cloud-queue-v1':JSON.stringify({alice:{pending:{removed:r},uploaded:{}}})},u=controller({store,local:[r],deleted:[r.id]});await settle();assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);assert.equal(u.context.MindseaCloud.records().length,0);
});
test('Account switch invalidates in-flight responses and never displays the preceding account',async()=>{
 const u=controller({rows:[record('alice-private')]});await settle();let finish;u.state.delay=new Promise(resolve=>finish=resolve);const refresh=u.context.MindseaCloud.refresh();await settle();
 u.state.userId='bob';u.state.matches=false;u.state.rows=[record('bob-own')];u.events['mindsea-auth-change']();await settle();finish();await refresh;await settle();assert.deepEqual(Array.from(u.context.MindseaCloud.records(),r=>r.id),['bob-own']);
});
test('Legacy cloud routes return to the single result page and do not offer source tabs',async()=>{
 const u=controller();await settle();u.context.location.hash='#cloud-tests';u.context.render();assert.equal(u.context.location.hash,'#self-map/tests');
 const source=fs.readFileSync('dist/cloud-tests.js','utf8');for(const removed of ['我的雲端測驗紀錄','本機測驗紀錄','cloud-import-local','cloud-refresh','cloud-more','紀錄來源'])assert.ok(!source.includes(removed));
});

test('Old account backup results are visible and migrate even if this device has conflicting unrelated progress',async()=>{
 const r=record('backup-only'),u=controller({matches:false});await settle();u.state.backup=[r];await u.context.MindseaCloud.refresh();await settle();assert.equal(u.context.MindseaCloud.records()[0].id,r.id);const body=JSON.parse(u.calls.find(c=>c.options.method==='POST').options.body);assert.equal(body.source,'local-import');assert.equal(body.snapshot.id,r.id);
});

test('Persistent rate limiting uses bounded automatic retries rather than an endless loop',async()=>{
 const u=controller({failList:true});u.state.failStatus=429;await settle();
 for(let i=0;i<4;i++){assert.equal(u.timers.size,1);const [id,timer]=u.timers.entries().next().value;u.timers.delete(id);timer.fn();await settle();}
 assert.equal(u.timers.size,0);assert.equal(u.context.MindseaCloud.state().loaded,false);assert.ok(u.context.MindseaCloud.state().message.includes('連線暫停'));
});


test('An acknowledged direct result cannot be erased by a list response started before the save',async()=>{
 const u=controller();await settle();let finish;u.state.delay=new Promise(resolve=>finish=resolve);const refresh=u.context.MindseaCloud.refresh();await settle();
 const r=record('direct-ack');u.context.MindseaCloud.accept(r,'server-direct-ack','alice');u.state.rows=[r];finish();await refresh;await settle();
 assert.deepEqual(Array.from(u.context.MindseaCloud.records(),r=>r.id),['direct-ack']);assert.equal(u.context.MindseaCloud.state().loaded,true);assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);
 assert.throws(()=>u.context.MindseaCloud.accept(record('foreign'),'server-foreign','bob'));
});

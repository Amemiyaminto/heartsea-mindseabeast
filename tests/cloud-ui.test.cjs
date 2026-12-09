const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const H=require('../dist/test-history-core.js');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function settle(){for(let i=0;i<20;i++)await tick();}
function controller({cloud=false,failList=false}={}){
 const nodes=new Map(),calls=[],store={},state={cloud,statistics:false,records:[],failList};
 const node=id=>{if(!nodes.has(id))nodes.set(id,{checked:false,classList:{remove(){},toggle(){}},setAttribute(){},focus(){},insertAdjacentHTML(){},addEventListener(kind,fn){this[kind]=fn;},open:false});return nodes.get(id);};
 const app=node('#app');app.innerHTML='';app.querySelector=()=>({insertAdjacentHTML(){}});
 const localStorage={getItem:k=>store[k]??null,setItem(k,v){store[k]=v;}};
 const context=vm.createContext({MindseaTestHistory:H,MindseaHistoryUI:{records:()=>[],snapshot:r=>'<div class="th-result">snapshot-'+r.id+'</div>'},app,document:{},$:node,canvasVersion:0,activeCanvas:null,render(){app.innerHTML='<nav class="th-tabs"></nav>';},window:{addEventListener(){}},location:{hash:'#cloud-tests'},localStorage,Intl,Date,Math,console,closeModal(){},modal(html){context.dialog=html;},setTimeout,JSON,fetch:async(url,options={})=>{
  calls.push({url,options});const data=options.body?JSON.parse(options.body):null;let result={};
  if(url==='/api/session')result={signedIn:true,userId:'alice',isAdmin:false,available:true,cloud:state.cloud,statistics:state.statistics,noticeVersion:'2026-12-02-v1'};
  else if(url==='/api/preferences'){state.cloud=data.cloud;state.statistics=data.statistics;result=data;}
  else if(url.startsWith('/api/attempts/')){const detail=state.details?.[url.split('/').at(-1)];if(!detail)return {ok:false,json:async()=>({error:'找不到這份雲端紀錄。'})};result={record:detail,source:'completed'};}
  else if(url==='/api/attempts'&&options.method==='POST'){state.records.push({id:'cloud-'+data.clientId,clientId:data.clientId,testId:data.testId,testTitle:'測驗',title:'結果',source:'completed',receivedAt:new Date().toISOString()});result={record:{id:'cloud-'+data.clientId}};}
  else if(url==='/api/attempts'){if(state.failList)return {ok:false,json:async()=>({error:'連線暫停'})};result={records:state.records,cursor:null};}
  return {ok:true,json:async()=>result};
 }});
 vm.runInContext(fs.readFileSync('dist/cloud-tests.js','utf8'),context,{filename:'cloud-tests.js'});
 return {context,node,calls,state,store,app};
}
test('Paused test saving stays paused until resumed; completions send answers rather than client scores',async()=>{
 const u=controller();await settle();const record={id:'attempt-one',testId:'values',questionnaireVersion:'q1-one',answers:Array(12).fill(0),startedAt:null,result:{title:'client text'}};
 u.context.MindseaCloud.onCompleted(record);await settle();assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);
 assert.ok(!u.app.innerHTML.includes('id="cloud-enabled"'));u.node('#cloud-resume').click();await settle();
 assert.equal(u.state.cloud,true);assert.equal(u.state.statistics,false);
 u.context.MindseaCloud.onCompleted(record);await settle();const sent=u.calls.find(c=>c.url==='/api/attempts'&&c.options.method==='POST');assert.ok(sent);
 const body=JSON.parse(sent.options.body);assert.deepEqual(body.answers,record.answers);assert.equal(body.source,'completed');assert.equal(body.result,undefined);assert.equal(sent.options.headers['X-Mindsea-Account'],'alice');
 assert.equal(Object.keys(JSON.parse(u.store['mindsea-cloud-queue-v1']).alice.pending).length,0);
 assert.equal(JSON.parse(u.store['mindsea-cloud-queue-v1']).alice.uploaded['attempt-one'],'cloud-attempt-one');
});
test('Failed list reads stop retrying automatically and expose a manual recovery action',async()=>{
 const u=controller({failList:true});await settle();const count=u.calls.length;await settle();assert.equal(u.calls.length,count);assert.ok(u.app.innerHTML.includes('連線暫停'));assert.ok(u.app.innerHTML.includes('cloud-refresh'));
 u.state.failList=false;u.node('#cloud-refresh').click();await settle();assert.ok(u.app.innerHTML.includes('還沒有成功上傳'));
});
test('Queued records remain account-scoped and legacy records are not silently uploaded',async()=>{
 const u=controller({cloud:true});await settle();assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);
 assert.ok(u.app.innerHTML.includes('本機舊紀錄不參與統計'));assert.ok(u.app.innerHTML.includes('上傳最多 10 份'));
});

test('A failed detail navigation cannot display the previous record under a new ID',async()=>{
 const u=controller();await settle();const catalog=require('../server/published-catalog.json');
 u.state.details={first:H.captureLegacy(catalog[0].definition,Array(12).fill(0),{id:'first'})};
 u.context.location.hash='#cloud-record/first';u.context.render();await settle();assert.ok(u.app.innerHTML.includes('snapshot-first'));
 u.context.location.hash='#cloud-record/missing';u.context.render();await settle();assert.ok(!u.app.innerHTML.includes('snapshot-first'));assert.ok(u.app.innerHTML.includes('找不到這份雲端紀錄'));
});

test('Account-enabled new tests save automatically while statistics stay separately off',async()=>{
 const u=controller({cloud:true});await settle();
 assert.ok(!u.app.innerHTML.includes('id="cloud-enabled"'));
 u.context.MindseaCloud.onCompleted({id:'automatic-test',testId:'values',questionnaireVersion:'q1-one',answers:Array(12).fill(1),startedAt:null});await settle();
 assert.equal(u.calls.filter(c=>c.url==='/api/attempts'&&c.options.method==='POST').length,1);
 assert.equal(u.state.statistics,false);
 u.node('#cloud-statistics').checked=true;u.node('#cloud-preferences').click();await settle();
 assert.equal(u.state.cloud,true);assert.equal(u.state.statistics,true);
 u.node('#cloud-statistics').checked=false;u.node('#cloud-preferences').click();await settle();
 assert.equal(u.state.cloud,true);assert.equal(u.state.statistics,false);
});

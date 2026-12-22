const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{webcrypto,createHash}=require('node:crypto');
require('../dist/growth-core.js');const G=global.MindseaGrowth,R=require('../dist/reflection-core.js'),H=require('../dist/test-history-core.js');
global.MindseaReflection=R;global.MindseaTestHistory=H;const D=require('../dist/member-data.js');
const fingerprint=async state=>Buffer.from(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(state)))).toString('hex');
const settle=async()=>{for(let i=0;i<30;i++)await new Promise(resolve=>setImmediate(resolve));};
const freshState=()=>({schemaVersion:1,garden:G.fresh(),reflection:R.fresh(),history:H.fresh(),answers:{}});
async function controller({owner='alice',offline=false,signedIn=true,authConfig={enabled:false},local=freshState(),remoteState,remoteRevision=2,metaRevision=2,baseline,enabled=true,configured=true,current=true}={}){
 const values={},nodes=new Map(),events={},timers=new Map(),calls=[];let sequence=0,reloads=0,modalHtml='';
 const storage={getItem:k=>values[k]??null,setItem(k,v){values[k]=v;},removeItem(k){delete values[k];}};D.apply(storage,local);
 const server={revision:remoteRevision,state:remoteState===undefined?structuredClone(local):remoteState,enabled,configured,current,updatedAt:'2026-12-03T00:00:00Z',offline,signedIn,preferencesOffline:false};
 if(owner)values['mindsea-member-device-v1']=JSON.stringify({userId:owner,revision:metaRevision,fingerprint:await fingerprint(baseline||local),enabled:true});
 function node(id){if(!nodes.has(id))nodes.set(id,{dataset:{},classList:{remove(){},toggle(){}},appendChild(){},setAttribute(){},querySelectorAll(){return[];},addEventListener(event,fn){this[event]=fn;},focus(){}});return nodes.get(id);}
 const app=node('#app');
 const ctx=vm.createContext({MindseaMemberData:D,MindseaAuth:{ready:Promise.resolve(),config:authConfig,error:'',headers:async()=>({}),email:async()=>{}},MindseaGrowth:G,MindseaReflection:R,MindseaTestHistory:H,localStorage:storage,crypto:{subtle:{async digest(algorithm,bytes){return createHash('sha256').update(bytes).digest();}}},TextEncoder,Intl,Date,JSON,Blob,URL,Event,console,app,$:node,canvasVersion:0,activeCanvas:null,render(){},modal(html){modalHtml=html;},closeModal(){},location:{hash:'#member',reload(){reloads++;}},document:{createElement:()=>node('created')},window:{addEventListener(name,fn){events[name]=fn;},dispatchEvent(event){events[event.type]?.(event);}},setTimeout(fn){timers.set(++sequence,fn);return sequence;},clearTimeout(id){timers.delete(id);},fetch:async(url,options={})=>{
  const data=options.body?JSON.parse(options.body):null;calls.push({url,options,data});let response,status=200;
  if(url==='/api/session')response={signedIn:server.signedIn,userId:server.signedIn?'alice':null,email:'alice@example.test',authProvider:'sites',available:true,isAdmin:false};
  else if(url==='/api/member/preferences'){
   if(options.method==='POST'){if(server.preferencesOffline)throw Error('settings offline');server.enabled=data.enabled;server.configured=true;server.current=true;}
   response={enabled:server.enabled,configured:server.configured,current:server.current,noticeVersion:'2026-12-09-auto-backup-v1'};
  }else if(url==='/api/member/state'&&options.method==='POST'){
   if(server.offline)throw Error('offline');
   if(data.revision!==server.revision){status=409;response={error:'另一台裝置已更新'};}else{server.state=data.state;server.revision++;response={revision:server.revision,updatedAt:server.updatedAt};}
  }else if(url==='/api/member/state')response={revision:server.revision,state:server.state,updatedAt:server.updatedAt};
  else if(url==='/api/account-data'){server.state=null;server.revision=0;server.enabled=false;server.configured=true;response={deleted:true,backupPaused:true};}
  return {ok:status===200,status,json:async()=>response};
 }});
 vm.runInContext(fs.readFileSync('dist/member-ui.js','utf8'),ctx);await settle();
 return {ctx,values,storage,server,timers,calls,app,events,node,get reloads(){return reloads;},get modalHtml(){return modalHtml;},async change(){const data=D.capture(storage);data.reflection.draft.event='今天想慢慢整理';D.apply(storage,data);ctx.MindseaMember.changed();const entry=timers.entries().next().value;if(entry){timers.delete(entry[0]);entry[1]();}await settle();}};
}
test('Navigation signout confirms before clearing device data and preserves the remote account snapshot',async()=>{
 const u=await controller();let signouts=0,resets=0;
 u.ctx.MindseaAuth.signout=async()=>{signouts++;};u.ctx.MindseaCloud={resetAccount(id){assert.equal(id,'alice');resets++;}};
 const local=JSON.stringify(u.values),remote=JSON.stringify(u.server.state);
 u.ctx.MindseaMember.signout();assert.ok(u.modalHtml.includes('雲端內容仍保留'));assert.equal(signouts,0);
 u.node('#member-cancel').onclick();assert.equal(JSON.stringify(u.values),local);
 u.ctx.MindseaMember.signout();u.node('#member-confirm').onclick();await settle();
 assert.equal(signouts,1);assert.equal(resets,1);assert.equal(u.reloads,1);
 for(const key of Object.values(D.KEYS))assert.equal(u.storage.getItem(key),null);
 assert.equal(JSON.stringify(u.server.state),remote);assert.ok(!u.app.innerHTML.includes('id="member-signout"'));
});
test('Navigation signout failure preserves device contents and reports the failure outside the account page',async()=>{
 const u=await controller();let notice='';u.ctx.location.hash='#home';u.ctx.toast=text=>notice=text;
 u.ctx.MindseaAuth.signout=async()=>{throw Error('登出暫時失敗');};const before=D.capture(u.storage);
 u.ctx.MindseaMember.signout();u.node('#member-confirm').onclick();await settle();
 assert.deepEqual(D.capture(u.storage),before);assert.equal(u.reloads,0);assert.equal(notice,'登出暫時失敗');
});
test('A bound device uploads changed private data with its expected revision and records success',async()=>{
 const u=await controller();await u.change();const writes=u.calls.filter(c=>c.options.method==='POST');assert.equal(writes.length,1);assert.equal(writes[0].data.revision,2);assert.equal(u.server.state.reflection.draft.event,'今天想慢慢整理');assert.equal(JSON.parse(u.values['mindsea-member-device-v1']).revision,3);
});
test('Signed-in account opens the result collection and keeps privacy controls on the settings route',async()=>{
 const u=await controller();u.ctx.MindseaAccountRecords={view:id=>`<section id="member-results">${id}的測驗收藏</section>`,bind(){}};u.ctx.render();
 assert.ok(u.app.innerHTML.includes('alice的測驗收藏'));assert.ok(!u.app.innerHTML.includes('測驗完成，紀錄就會留下'));assert.ok(!u.app.innerHTML.includes('id="member-statistics"'));assert.ok(u.app.innerHTML.includes('href="#member/settings"'));
 u.ctx.location.hash='#member/settings';u.ctx.render();assert.ok(u.app.innerHTML.includes('帳號設定'));assert.ok(u.app.innerHTML.includes('id="member-delete"'));assert.ok(u.app.innerHTML.includes('id="member-pause"'));assert.ok(u.app.innerHTML.includes('id="member-statistics"'));
});
test('A different account cannot silently upload the previous owner\'s local content',async()=>{
 const local=freshState();local.reflection.draft.event='前一個人的文字';const u=await controller({owner:'bob',local});await u.change();assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);assert.equal(u.ctx.MindseaMember.enabled,false);assert.ok(u.app.innerHTML.includes('另一個帳號'));
});
test('A concurrent device update stops autosync and leaves both versions intact',async()=>{
 const u=await controller();u.server.revision=3;u.server.state.reflection.draft.event='另一台的內容';await u.change();assert.equal(u.ctx.MindseaMember.enabled,false);assert.equal(D.capture(u.storage).reflection.draft.event,'今天想慢慢整理');assert.equal(u.server.state.reflection.draft.event,'另一台的內容');assert.equal(u.timers.size,0);
});
test('Network failures preserve local edits without an unbounded retry loop',async()=>{
 const u=await controller({offline:true});await u.change();assert.equal(u.calls.filter(c=>c.options.method==='POST').length,1);assert.equal(u.timers.size,0);assert.equal(D.capture(u.storage).reflection.draft.event,'今天想慢慢整理');assert.ok(u.ctx.MindseaMember.message.includes('本機內容仍保留'));
});

test('Link-only login does not ask for a code or offer an unconfigured Google provider',async()=>{
 const u=await controller({signedIn:false,authConfig:{enabled:true,provider:'supabase',emailMode:'link',googleEnabled:false,emailTestOnly:true}});
 u.ctx.render();assert.ok(u.app.innerHTML.includes('寄送登入連結'));assert.ok(u.app.innerHTML.includes('專案團隊信箱'));assert.ok(!u.app.innerHTML.includes('id="member-google"'));assert.ok(!u.app.innerHTML.includes('id="member-code-form"'));
 u.node('#member-email').value='owner@example.test';u.node('#member-email-form').submit({preventDefault(){}});await settle();
 assert.ok(u.app.innerHTML.includes('重新寄送登入連結'));assert.ok(u.app.innerHTML.includes('同一個瀏覽器'));assert.ok(!u.app.innerHTML.includes('id="member-code-form"'));
});
test('Explicit OTP and Google configuration keeps the alternative login methods available',async()=>{
 const u=await controller({signedIn:false,authConfig:{enabled:true,provider:'supabase',emailMode:'otp',googleEnabled:true}});
 u.ctx.render();assert.ok(u.app.innerHTML.includes('id="member-google"'));assert.ok(u.app.innerHTML.includes('寄送登入驗證碼'));
 u.node('#member-email').value='owner@example.test';u.node('#member-email-form').submit({preventDefault(){}});await settle();
 assert.ok(u.app.innerHTML.includes('id="member-code-form"'));
});

test('First login automatically configures and backs up existing progress without an enable button',async()=>{
 const local=freshState();local.reflection.draft.event='登入前的進度';
 const u=await controller({owner:null,local,remoteState:null,remoteRevision:0,configured:false});
 assert.equal(u.server.state.reflection.draft.event,'登入前的進度');assert.equal(u.server.revision,1);
 assert.equal(u.ctx.MindseaMember.enabled,true);assert.ok(!u.app.innerHTML.includes('id="member-enable"'));
 assert.equal(u.calls.filter(c=>c.url==='/api/member/state'&&c.options.method==='POST').length,1);
});
test('An empty new device loads cloud progress automatically without overwriting it or rewarding growth',async()=>{
 const cloud=freshState();cloud.garden.pets.kun.xp=80;cloud.reflection.draft.event='雲端的故事';
 const u=await controller({owner:null,remoteState:cloud,remoteRevision:4});
 assert.equal(D.capture(u.storage).reflection.draft.event,'雲端的故事');assert.equal(D.capture(u.storage).garden.pets.kun.xp,80);
 assert.equal(u.reloads,1);assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);
 assert.equal(JSON.parse(u.values['mindsea-member-device-v1']).revision,4);
});
test('A clean bound device follows newer cloud progress, while simultaneous edits keep both versions',async()=>{
 const cloud=freshState();cloud.reflection.draft.event='另一台的新進度';
 const clean=await controller({remoteState:cloud,remoteRevision:3});assert.equal(clean.reloads,1);assert.equal(D.capture(clean.storage).reflection.draft.event,'另一台的新進度');
 const local=freshState();local.reflection.draft.event='這台的新進度';
 const dirty=await controller({local,baseline:freshState(),remoteState:cloud,remoteRevision:3});
 assert.equal(dirty.reloads,0);assert.equal(dirty.ctx.MindseaMember.enabled,false);assert.equal(dirty.calls.filter(c=>c.options.method==='POST').length,0);
 assert.equal(D.capture(dirty.storage).reflection.draft.event,'這台的新進度');assert.equal(dirty.server.state.reflection.draft.event,'另一台的新進度');
});
test('Unbound meaningful device data never silently replaces an existing cloud account',async()=>{
 const local=freshState(),cloud=freshState();local.reflection.draft.event='本機';cloud.reflection.draft.event='雲端';
 const u=await controller({owner:null,local,remoteState:cloud});assert.equal(u.ctx.MindseaMember.enabled,false);assert.equal(u.reloads,0);
 assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);assert.ok(u.app.innerHTML.includes('#member/settings'));u.ctx.location.hash='#member/settings';u.ctx.render();assert.ok(u.app.innerHTML.includes('保留這台裝置的其他進度'));
});
test('An explicit pause persists across reconnects and cloud deletion never recreates the backup',async()=>{
 const local=freshState();local.reflection.draft.event='保留本機';const paused=await controller({local,enabled:false});
 await paused.ctx.MindseaMember.refresh();assert.equal(paused.calls.filter(c=>c.options.method==='POST').length,0);assert.equal(paused.ctx.MindseaMember.enabled,false);
 const u=await controller({local});u.node('#member-delete').click();u.node('#member-confirm').onclick();await settle();
 assert.equal(u.server.state,null);assert.equal(u.server.enabled,false);assert.equal(u.ctx.MindseaMember.enabled,false);
 assert.equal(D.capture(u.storage).reflection.draft.event,'');assert.equal(u.reloads,1);assert.equal(u.calls.filter(c=>c.url==='/api/member/state'&&c.options.method==='POST').length,0);
});
test('Clearing data on a bound device is a local edit and is not undone by auto-restore',async()=>{
 const cloud=freshState();cloud.reflection.draft.event='原進度';const u=await controller({local:cloud});
 D.apply(u.storage,freshState());await u.ctx.MindseaMember.refresh();
 assert.equal(u.reloads,0);assert.equal(u.server.state.reflection.draft.event,'');assert.equal(u.server.revision,3);
});
test('A failed pause stays paused locally and is retried as a pause when connectivity returns',async()=>{
 const u=await controller();u.server.preferencesOffline=true;u.node('#member-pause').click();await settle();
 assert.equal(u.ctx.MindseaMember.enabled,false);assert.equal(JSON.parse(u.values['mindsea-member-device-v1']).localPaused,true);
 u.server.preferencesOffline=false;await u.ctx.MindseaMember.refresh();assert.equal(u.server.enabled,false);assert.equal(u.ctx.MindseaMember.enabled,false);
});

test('Unsaved form input prevents a newer cloud snapshot from replacing the open page',async()=>{
 const u=await controller();u.events.input({target:{id:'reflection-event'}});
 u.server.state.reflection.draft.event='新的雲端內容';u.server.revision++;
 await u.ctx.MindseaMember.refresh();
 assert.equal(u.reloads,0);assert.equal(u.ctx.MindseaMember.enabled,false);
 assert.equal(D.capture(u.storage).reflection.draft.event,'');assert.equal(u.server.state.reflection.draft.event,'新的雲端內容');
});
test('A new empty account prepares automatic backup without uploading an empty snapshot',async()=>{
 const u=await controller({owner:null,remoteState:null,remoteRevision:0,configured:false});
 assert.equal(u.ctx.MindseaMember.enabled,true);assert.equal(u.server.configured,true);
 assert.equal(u.calls.filter(c=>c.url==='/api/member/state'&&c.options.method==='POST').length,0);
 await u.change();assert.equal(u.server.state.reflection.draft.event,'今天想慢慢整理');assert.equal(u.server.revision,1);
});
test('Resuming a paused backup saves pending local changes without a second upload step',async()=>{
 const original=freshState(),local=freshState();local.reflection.draft.event='暫停時的修改';
 const u=await controller({local,baseline:original,remoteState:original,enabled:false});
 u.node('#member-resume').click();await settle();
 assert.equal(u.server.enabled,true);assert.equal(u.ctx.MindseaMember.enabled,true);
 assert.equal(u.server.state.reflection.draft.event,'暫停時的修改');assert.equal(u.server.revision,3);
});

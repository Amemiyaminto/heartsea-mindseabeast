const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{webcrypto,createHash}=require('node:crypto');
require('../dist/growth-core.js');const G=global.MindseaGrowth,R=require('../dist/reflection-core.js'),H=require('../dist/test-history-core.js');
global.MindseaReflection=R;global.MindseaTestHistory=H;const D=require('../dist/member-data.js');
const fingerprint=async state=>Buffer.from(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(state)))).toString('hex');
const settle=async()=>{for(let i=0;i<30;i++)await new Promise(resolve=>setImmediate(resolve));};
async function controller({owner='alice',offline=false,signedIn=true,authConfig={enabled:false}}={}){
 const values={},nodes=new Map(),events={},timers=new Map(),calls=[];let sequence=0;
 const storage={getItem:k=>values[k]??null,setItem(k,v){values[k]=v;},removeItem(k){delete values[k];}};
 const state={schemaVersion:1,garden:G.fresh(),reflection:R.fresh(),history:H.fresh(),answers:{}};D.apply(storage,state);
 const server={revision:2,state:structuredClone(state),enabled:true,updatedAt:'2026-12-03T00:00:00Z',offline};
 values['mindsea-member-device-v1']=JSON.stringify({userId:owner,revision:2,fingerprint:await fingerprint(state),enabled:true});
 function node(id){if(!nodes.has(id))nodes.set(id,{dataset:{},classList:{remove(){},toggle(){}},appendChild(){},setAttribute(){},querySelectorAll(){return[];},addEventListener(event,fn){this[event]=fn;},focus(){}});return nodes.get(id);}
 const app=node('#app');
 const ctx=vm.createContext({MindseaMemberData:D,MindseaAuth:{ready:Promise.resolve(),config:authConfig,error:'',headers:async()=>({}),email:async()=>{}},MindseaGrowth:G,MindseaReflection:R,MindseaTestHistory:H,localStorage:storage,crypto:{subtle:{async digest(algorithm,bytes){return createHash('sha256').update(bytes).digest();}}},TextEncoder,Intl,Date,JSON,Blob,URL,console,app,$:node,canvasVersion:0,activeCanvas:null,render(){},modal(){},closeModal(){},location:{hash:'#member',reload(){}},document:{createElement:()=>node('created')},window:{addEventListener(name,fn){events[name]=fn;}},setTimeout(fn){timers.set(++sequence,fn);return sequence;},clearTimeout(id){timers.delete(id);},fetch:async(url,options={})=>{
  const data=options.body?JSON.parse(options.body):null;calls.push({url,options,data});let response,status=200;
  if(url==='/api/session')response={signedIn,userId:signedIn?'alice':null,email:'alice@example.test',authProvider:'sites',available:true,isAdmin:false};
  else if(url==='/api/member/preferences')response={enabled:server.enabled,noticeVersion:'2026-12-04-learning-v1'};
  else if(url==='/api/member/state'&&options.method==='POST'){
   if(server.offline)throw Error('offline');
   if(data.revision!==server.revision){status=409;response={error:'另一台裝置已更新'};}else{server.state=data.state;server.revision++;response={revision:server.revision,updatedAt:server.updatedAt};}
  }else if(url==='/api/member/state')response={revision:server.revision,state:server.state,updatedAt:server.updatedAt};
  return {ok:status===200,status,json:async()=>response};
 }});
 vm.runInContext(fs.readFileSync('dist/member-ui.js','utf8'),ctx);await settle();
 return {ctx,values,storage,server,timers,calls,app,events,node,async change(){const data=D.capture(storage);data.reflection.draft.event='今天想慢慢整理';D.apply(storage,data);ctx.MindseaMember.changed();const entry=timers.entries().next().value;if(entry){timers.delete(entry[0]);entry[1]();}await settle();}};
}
test('A bound device uploads changed private data with its expected revision and records success',async()=>{
 const u=await controller();await u.change();const writes=u.calls.filter(c=>c.options.method==='POST');assert.equal(writes.length,1);assert.equal(writes[0].data.revision,2);assert.equal(u.server.state.reflection.draft.event,'今天想慢慢整理');assert.equal(JSON.parse(u.values['mindsea-member-device-v1']).revision,3);
});
test('A different account cannot silently upload the previous owner\'s local content',async()=>{
 const u=await controller({owner:'bob'});await u.change();assert.equal(u.calls.filter(c=>c.options.method==='POST').length,0);assert.equal(u.ctx.MindseaMember.enabled,false);assert.ok(u.app.innerHTML.includes('另一個帳號'));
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

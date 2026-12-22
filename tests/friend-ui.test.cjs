const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const F=require('../dist/friend-core.js');
const token='11111111-1111-4111-8111-111111111111',at='2026-12-21T00:00:00.000Z',expiresAt='2027-01-20T00:00:00.000Z';
const record=(role='host',length=6)=>F.record({id:role==='host'?'friend-host-sample':'friend-guess-sample',role,questions:F.QUESTIONS.slice(0,length),answers:Array(length).fill(role==='host'?0:1),referenceAnswers:Array(length).fill(0),inviteToken:token,expiresAt,now:at});
const preview=(extra={})=>({token,isOwner:false,questions:F.QUESTIONS.slice(0,6),expiresAt,questionnaireVersion:F.VERSION,...extra});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function settle(){for(let i=0;i<6;i++)await tick();}
function ui({hash='#friend/intro',signedIn=true,recording=true,enabled=true,fetcher}={}){
 const nodes=new Map(),listeners={},drafts=F.fresh(),values={},requests=[],accepted=[],copied=[],scrolls=[];let visibleIds=new Set(),modalIds=new Set(),radios=[],html='',modalHtml='',saves=0;
 const status={signedIn,userId:signedIn?'alice':null,checking:false,recording},records=[];
 function node(id){if(nodes.has(id))return nodes.get(id);const handlers={};const n={id:id.replace(/^#/,''),dataset:{},value:'',checked:false,disabled:false,attributes:{},style:{},classList:{add(){},remove(){},toggle(){}},focus(){},addEventListener(type,fn){(handlers[type]||=[]).push(fn);},setAttribute(k,v){this.attributes[k]=v;},removeAttribute(k){delete this.attributes[k];},getAttribute(k){return this.attributes[k];},async emit(type){for(const fn of handlers[type]||[])await fn({target:this,currentTarget:this});if(type==='click')await this.onclick?.();}};nodes.set(id,n);return n;}
 const app=node('#app');app.querySelector=selector=>selector==='.progress-fill'?node('#progress'):selector==='.friend-quiz-panel .question-meta'&&html.includes('class="question-meta"')?{textContent:html.match(/class="question-meta">([^<]+)/)[1]}:null;
 Object.defineProperty(app,'innerHTML',{get(){return html;},set(v){html=v;visibleIds=new Set([...v.matchAll(/\bid="([^"]+)"/g)].map(m=>'#'+m[1]));for(const id of visibleIds)nodes.delete(id);radios=[...v.matchAll(/<input([^>]*name="friend-answer"[^>]*)>/g)].map(m=>{const value=m[1].match(/value="([01])"/)[1],n=node('#friend-answer-'+value);n.value=value;n.checked=/\bchecked\b/.test(m[1]);return n;});}});
 const $=id=>['#app','#menu','#navigation','#modal'].includes(id)||visibleIds.has(id)||modalIds.has(id)?node(id):null;
 const ctx={console,Date,Intl,JSON,Math,Promise,Map,Set,Array,Object,String,Number,Error,Response,URL,Blob,AbortSignal,setTimeout,clearTimeout,crypto:globalThis.crypto,MindseaFriend:F,MindseaCollection:{friendshipVisible:enabled},MindseaCloud:{state:()=>status,records:()=>records,accept(r,serverId,owner){assert.equal(owner,status.userId);accepted.push({record:r,serverId,owner});records.push(r);}},MindseaAuth:{headers:async()=>({Authorization:'Bearer test'})},MindseaMember:{localAccountMatches:true,foreignData:false},MindseaHistoryUI:{records:()=>records},app,$,document:{body:{dataset:{}},title:'',querySelectorAll(s){if(s==='input[name="friend-answer"]')return radios;if(s==='[data-friend-login]')return html.includes('data-friend-login')?[node('#login-link')]:[];return[];}},window:{scrollTo(options){scrolls.push(options);},addEventListener(type,fn){(listeners[type]||=[]).push(fn);}},location:{hash,origin:'https://heartsea.test',pathname:'/'},history:{replaceState(_a,_b,target){ctx.location.hash=target;}},sessionStorage:{setItem(k,v){values[k]=v;},getItem(k){return values[k]||null;},removeItem(k){delete values[k];}},navigator:{},canvasVersion:0,activeCanvas:null,state(id){assert.equal(id,'friendship');return drafts;},persist(){saves++;return true;},toast(v){ctx.lastToast=v;},go(route){ctx.location.hash='#'+route;},modal(v){modalHtml=v;modalIds=new Set([...v.matchAll(/\bid="([^"]+)"/g)].map(m=>'#'+m[1]));for(const id of modalIds)nodes.delete(id);},closeModal(){},copyText:async v=>{copied.push(v);},render(){const r=records.find(r=>ctx.location.hash==='#test-record/'+r.id);app.innerHTML=r?ctx.MindseaFriendUI.historyDetail(r):'base page';},async fetch(url,options){requests.push({url,options});return fetcher?fetcher(url,options):new Response(JSON.stringify(preview()),{status:200});}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('dist/friend-ui.js','utf8'),ctx);
 return {ctx,app,$,node,drafts,status,requests,accepted,copied,scrolls,values,listeners,get radios(){return radios;},get saves(){return saves;},get modalHtml(){return modalHtml;},emit(type){for(const fn of listeners[type]||[])fn();}};
}
test('Anonymous visitors see the cover and login entry without creating or publishing a draft',()=>{
 const u=ui({signedIn:false});assert.ok(u.app.innerHTML.includes('friendship-cover.webp'));assert.ok(u.app.innerHTML.includes('data-friend-login'));assert.equal(u.requests.length,0);assert.equal(u.drafts.host,null);
 u.ctx.location.hash='#friend/create';u.ctx.render();assert.ok(u.app.innerHTML.includes('登入後'));assert.equal(u.drafts.host,null);
});
test('Creator choices save to the existing draft, skip leaves null and navigation keeps the draft identity',async()=>{
 const u=ui({hash:'#friend/create'}),id=u.drafts.host.id;assert.equal(u.drafts.host.answers.filter(x=>x!==null).length,0);
 await u.radios[1].emit('change');assert.equal(u.drafts.host.answers[0],1);assert.ok(!u.$('#friend-next').disabled);await u.$('#friend-next').emit('click');
 assert.equal(u.drafts.host.index,1);assert.equal(u.drafts.host.id,id);await u.$('#friend-skip').emit('click');assert.equal(u.drafts.host.answers[1],null);assert.equal(u.drafts.host.index,2);assert.ok(u.saves>=3);
});
test('Publishing only confirms success after the server response and keeps skipped answers out of the invitation',async()=>{
 let succeed=false;const r=record();const u=ui({hash:'#friend/create',fetcher:async()=>succeed?new Response(JSON.stringify({record:r,serverId:'server-host'})):new Response(JSON.stringify({error:'暫時無法儲存'}),{status:503})});
 u.drafts.host.answers=[...Array(6).fill(0),...Array(6).fill(null)];const id=u.drafts.host.id;u.ctx.location.hash='#friend/review';u.ctx.render();await u.$('#friend-publish').emit('click');await settle();
 assert.equal(u.accepted.length,0);assert.equal(u.drafts.host.id,id);assert.ok(u.app.innerHTML.includes('暫時無法儲存'));assert.equal(JSON.parse(u.requests[0].options.body).clientId,id);
 succeed=true;await u.$('#friend-publish').emit('click');await settle();assert.equal(u.accepted.length,1);assert.equal(u.drafts.host,null);assert.equal(JSON.parse(u.requests[1].options.body).clientId,id);assert.equal(u.ctx.location.hash,'#test-record/'+r.id);
});
test('A guesser gets questions first and only sees comparisons after a complete server-scored submission',async()=>{
 const r=record('guest');const u=ui({hash:'#friend/invite/'+token,fetcher:async(url)=>new Response(JSON.stringify(url.endsWith('/guess')?{record:r,serverId:'server-guest'}:preview()))});await settle();
 assert.ok(u.app.innerHTML.includes('開始猜朋友'));assert.ok(!u.app.innerHTML.includes('朋友的選擇</strong>'));
 u.ctx.location.hash='#friend/play/'+token;u.ctx.render();const d=u.drafts.guests[token];d.answers=[...Array(5).fill(1),...Array(7).fill(null)];d.index=5;u.ctx.render();await u.radios[1].emit('change');await u.$('#friend-next').emit('click');await settle();
 const posted=JSON.parse(u.requests.find(r=>r.url.endsWith('/guess')).options.body);assert.equal(posted.answers.length,6);assert.ok(!('score'in posted));assert.equal(u.ctx.location.hash,'#test-record/'+r.id);assert.ok(u.app.innerHTML.includes('朋友的選擇</strong>'));assert.equal(u.accepted.length,1);
});
test('A delayed response after logout cannot load another account’s invitation or accept its result',async()=>{
 let resolve;const pending=new Promise(r=>{resolve=r;});const u=ui({hash:'#friend/invite/'+token,fetcher:()=>pending});await tick();u.status.signedIn=false;u.status.userId=null;u.emit('mindsea-auth-change');resolve(new Response(JSON.stringify(preview({previous:record('guest'),serverId:'old-server'}))));await settle();
 assert.equal(u.accepted.length,0);assert.ok(u.app.innerHTML.includes('登入後'));assert.ok(!u.app.innerHTML.includes('朋友的選擇</strong>'));
});
test('A host opening their own play link gets the invitation entry instead of a broken guessing form',async()=>{
 const u=ui({hash:'#friend/play/'+token,fetcher:async()=>new Response(JSON.stringify(preview({isOwner:true,ownerRecordId:'friend-host-sample'})))});await settle();assert.ok(u.app.innerHTML.includes('這是你建立的心海邀請'));assert.ok(!u.app.innerHTML.includes('先保留目前的探索'));assert.equal(u.radios.length,0);
});
test('Completed invitation links return to the private saved result and sharing requires an unchecked result choice',async()=>{
 const r=record('guest');const u=ui({hash:'#friend/invite/'+token,fetcher:async()=>new Response(JSON.stringify(preview({previous:r,serverId:'server'})))});await settle();assert.equal(u.ctx.location.hash,'#test-record/'+r.id);
 await u.ctx.MindseaFriendUI.share(r);assert.ok(u.modalHtml.includes('id="friend-include-result"'));assert.ok(!u.modalHtml.includes('id="friend-include-result" checked'));
 await u.$('#friend-share-send').emit('click');assert.ok(u.copied[0].endsWith('#friend/invite/'+token));assert.ok(!u.copied[0].includes('0／6'));
 u.$('#friend-include-result').checked=true;await u.$('#friend-share-send').emit('click');assert.ok(u.copied[1].includes('0／6'));assert.ok(!u.copied[1].includes('referenceAnswers'));
});


test('Opening the quiz and changing question reset its viewport while same-question saves preserve reading position',async()=>{
 const u=ui({hash:'#friend/create'});assert.equal(u.scrolls.length,1);await u.radios[0].emit('change');await u.$('#friend-next').emit('click');assert.equal(u.scrolls.length,2);u.ctx.render();assert.equal(u.scrolls.length,2);
});


test('Nonconsecutive invitation questions save guesses against original question IDs, not their displayed position',async()=>{
 const u=ui({hash:'#friend/invite/'+token,fetcher:async()=>new Response(JSON.stringify(preview({questions:F.QUESTIONS.filter((q,i)=>i%2===1)})))});await settle();u.ctx.location.hash='#friend/play/'+token;u.ctx.render();await u.radios[0].emit('change');const draft=u.drafts.guests[token];assert.equal(draft.answers[1],0);assert.equal(draft.answers[0],null);await u.$('#friend-next').emit('click');await u.radios[1].emit('change');assert.equal(draft.answers[3],1);assert.equal(draft.answers[2],null);
});


test('Hidden friendship routes return to the catalog without loading invitations or creating drafts',()=>{
 for(const hash of ['#friend/intro','#friend/create','#friend/review','#friend/invite/'+token,'#friend/play/'+token]){const u=ui({hash,enabled:false});assert.equal(u.ctx.location.hash,'#tests');assert.equal(u.requests.length,0);assert.equal(u.drafts.host,null);assert.equal(u.radios.length,0);}
});
test('Hidden friendship preserves history reading and export/deletion controls while removing create/share actions',async()=>{
 const u=ui({enabled:false}),r=record();const html=u.ctx.MindseaFriendUI.historyDetail(r);assert.ok(html.includes('我分享的題目與選擇'));assert.ok(html.includes('export-one-record'));assert.ok(html.includes('delete-test-record'));assert.ok(!html.includes('href="#friend/create"'));assert.ok(!html.includes('id="friend-share-invite"'));await u.ctx.MindseaFriendUI.share(r);assert.equal(u.requests.length,0);assert.equal(u.modalHtml,'');
});

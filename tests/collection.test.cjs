const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const F=require('../dist/friend-core.js'),H=require('../dist/test-history-core.js'),P=require('../dist/preference-data.js'),C=require('../dist/collection-core.js'),S=require('../dist/story-core.js');
const now='2026-12-12T08:00:00.000Z';
test('Every approved category keeps its on-site tests and story exploration is discoverable and search combines with its category',()=>{
 const context=vm.createContext({});vm.runInContext(fs.readFileSync('dist/data.js','utf8')+'\nglobalThis.tests=TESTS;',context);const tests={...context.tests,...P,harbor:S.DEFINITION};
 assert.equal(C.find(tests).length,7);for(const c of C.categories.filter(c=>c.id!=='all'))assert.equal(C.find(tests,c.id).length,c.id==='relationships'?2:1);
 assert.equal(C.find(tests,'romance','相處')[0].id,'romance');assert.equal(C.find(tests,'career','戀愛').length,0);assert.equal(C.find(tests,'all','不存在').length,0);assert.ok(!C.order.includes('heartsource'));
});
test('Preference snapshots preserve all four dimensions and reject unanswered or tampered answers',()=>{
 for(const t of Object.values(P)){
  for(const value of [0,2,4]){const r=H.capturePreference(t,Array(12).fill(value),{id:t.id,savedAt:now});assert.deepEqual(r.result.dimensions.map(d=>d.raw),Array(4).fill(value*3));assert.equal(r.result.matches.length,0);assert.equal(r.scoringVersion,'preference-1');assert.ok(H.normalizeRecord(r));assert.deepEqual(H.normalizeRecord(JSON.parse(JSON.stringify(r))),r);}
  assert.throws(()=>H.capturePreference(t,Array(12).fill(null)));assert.throws(()=>H.capturePreference(t,Array(11).fill(4)));assert.throws(()=>H.capturePreference(t,Array(12).fill(5)));
  const r=H.capturePreference(t,Array(12).fill(3),{id:t.id,savedAt:now});r.result.dimensions[0].raw++;assert.equal(H.normalizeRecord(r),null);
 }
});
test('Original published questionnaire versions stay unchanged and preference releases append',()=>{
 const catalog=require('../server/published-catalog.json'),versions={values:'q1-95617ef3',emotions:'q1-7109f8df',self:'q1-96250691',soul:'q1-8905149a',heartsource:'q1-ba49186a'};
 assert.equal(catalog.length,10);for(const [id,version]of Object.entries(versions))assert.equal(catalog.find(v=>v.testId===id).questionnaireVersion,version);
 for(const t of Object.values(P))assert.equal(catalog.find(v=>v.testId===t.id).questionnaireVersion,H.capturePreference(t,Array(12).fill(2)).questionnaireVersion);
});
test('Selected AI exports omit answers by default and cannot silently include unselected records',()=>{
 const records=Object.values(P).map(t=>H.capturePreference(t,Array(12).fill(3),{id:t.id,savedAt:now}));records[0].accountEmail='private@example.test';
 const pack=C.aiBundle(records,{ids:['romance'],now});assert.equal(pack.records.length,1);assert.equal(pack.records[0].testId,'romance');assert.equal(pack.includesAnswers,false);assert.ok(!('responses'in pack.records[0]));assert.ok(!JSON.stringify(pack).includes('private@example.test'));assert.ok(!JSON.stringify(pack).includes('login'));
 const text=C.markdown(pack);assert.ok(text.includes('戀愛相處偏好'));assert.ok(!text.includes('我的選擇：'));assert.ok(!text.includes('人際互動偏好'));
 const full=C.aiBundle(records,{ids:['relationships'],includeAnswers:true,now});assert.equal(full.records[0].responses.length,12);assert.ok(C.markdown(full).includes('我的選擇：比較重要'));assert.ok(!C.markdown(full).includes('戀愛相處偏好'));
 assert.throws(()=>C.aiBundle(records,{ids:[]}));assert.throws(()=>C.aiBundle(records,{ids:['missing']}));
 const bad=structuredClone(records[0]);bad.answers.pop();assert.throws(()=>C.aiBundle([bad]));
});
function ui(hash='#home',records=[]){
 const nodes=new Map(),groups=new Map(),events={};let modalHtml='',focusCount=0;
 function node(id){if(nodes.has(id))return nodes.get(id);const n={id,dataset:{},attributes:{},value:'',checked:false,classList:{remove(){},toggle(){},add(){}},addEventListener(type,fn){this[type]=fn;},setAttribute(k,v){this.attributes[k]=v;},getAttribute(k){return this.attributes[k];},removeAttribute(k){delete this.attributes[k];},remove(){},append(){},focus(){focusCount++;},insertAdjacentHTML(){},querySelector(){return null;},querySelectorAll(){return[];}};let html='';Object.defineProperty(n,'innerHTML',{get(){return html;},set(v){html=v;if(id==='#app'){groups.set('[data-collection-category]',[...v.matchAll(/data-collection-category="([^"]+)"/g)].map(m=>{const x=node('cat-'+m[1]);x.dataset.collectionCategory=m[1];return x;}));}if(id==='#navigation'){n.querySelectorAll=()=>[...v.matchAll(/data-nav="([^"]+)"/g)].map(m=>{const x=node('nav-'+m[1]);x.dataset.nav=m[1];return x;});}}});nodes.set(id,n);return n;}
 const app=node('#app'),store={},states={};
 const ctx={console,Date,Intl,JSON,Map,Set,Array,Number,String,Math,Blob,URL,setTimeout,clearTimeout,MindseaCollection:C,MindseaHistoryUI:{records:()=>records},MindseaTestHistory:H,app,$:node,document:{querySelector:()=>null,querySelectorAll:s=>groups.get(s)||[],createElement:()=>node('created'),body:{append(){},dataset:{}},title:''},location:{hash,origin:'https://heartsea.test',pathname:'/'},history:{replaceState(_a,_b,target){ctx.location.hash=target;}},window:{addEventListener(name,fn){events[name]=fn;},scrollTo(){}},navigator:{},canvasVersion:0,activeCanvas:null,detailIndex:0,questionIndex:0,modal(html){modalHtml=html;},closeModal(){},toast(){},copyText(){},render(){app.innerHTML='legacy page';},result(){return 'legacy result';},resultData(t,raw){return {raw,k:0,scores:raw.map(v=>v/12*100),tie:false};},detailPanel(){return '';},resultNav(){return '';},bars(t,r){return t.dimensions.map((label,i)=>label+':'+r.raw[i]).join(',');},quiz(){return '<div class="quiz-actions"></div>';},bind(){node('#next').onclick=()=>{ctx.completed=true;};},persist(){},updateQuiz(){ctx.quizRefreshed=true;},icon(){return '';},state(id){return states[id]??=( {answers:Array(12).fill(null),index:0});}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('dist/data.js','utf8')+fs.readFileSync('dist/preference-data.js','utf8')+fs.readFileSync('dist/story-core.js','utf8'),ctx);vm.runInContext(fs.readFileSync('dist/collection-ui.js','utf8'),ctx);
 return {ctx,app,node,groups,states,events,get modalHtml(){return modalHtml;},get focusCount(){return focusCount;}};
}
test('Homepage and catalog show all seven active internal tests with five header destinations',()=>{
 const u=ui();assert.equal((u.node('#collection-grid').innerHTML.match(/class="collection-test-card(?:\s|")/g)||[]).length,7);
 assert.deepEqual([...u.node('#collection-grid').innerHTML.matchAll(/collection-art-(\w+)/g)].map(m=>m[1]),C.order);
 assert.ok(u.app.innerHTML.includes('每一次探索'));assert.ok(u.app.innerHTML.includes('所有站內測驗'));assert.ok(!u.app.innerHTML.includes('從這三份探索開始'));assert.ok(!u.app.innerHTML.includes('#heartsource'));assert.ok(!u.app.innerHTML.includes('外站'));
 assert.equal((ui('#tests').node('#collection-grid').innerHTML.match(/class="collection-test-card(?:\s|")/g)||[]).length,7);
 assert.deepEqual(u.node('#navigation').querySelectorAll().map(n=>n.dataset.nav),['home','tests','awareness','records','member']);
 for(const hash of ['#awareness','#awareness/practices','#practice/name-feelings','#checkin','#reflect-topic/energy','#emotion-flow'])assert.equal(ui(hash).node('nav-awareness').attributes['aria-current'],'page');
 for(const hash of ['#heartsource','#heartsource-play/0','#heartsource-result']){const old=ui(hash);assert.equal(old.ctx.location.hash,'#tests');assert.ok(old.app.innerHTML.includes('心理測驗收藏館'));}
});
test('Category and search updates preserve the page and narrow to the romance entry',()=>{
 const u=ui(),before=u.app.innerHTML,focus=u.focusCount;u.node('cat-romance').click();assert.ok(u.node('#collection-grid').innerHTML.includes('戀愛相處偏好'));assert.ok(!u.node('#collection-grid').innerHTML.includes('工作環境偏好'));
 u.node('#collection-search').input({target:{value:'不存在'}});assert.ok(u.node('#collection-grid').innerHTML.includes('沒有符合的測驗'));assert.equal(u.app.innerHTML,before);assert.equal(u.focusCount,focus);
 u.node('#collection-clear').onclick();assert.equal((u.node('#collection-grid').innerHTML.match(/class="collection-test-card(?:\s|")/g)||[]).length,7);
 assert.equal(u.node('#collection-clear').hidden,true);
});
test('Homepage search and category routes retain every matching test',()=>{
 const u=ui();u.node('#collection-search').input({target:{value:'工作'}});
 assert.ok(u.node('#collection-grid').innerHTML.includes('工作環境偏好'));
 assert.equal((u.node('#collection-grid').innerHTML.match(/class="collection-test-card(?:\s|")/g)||[]).length,1);
 assert.equal(u.node('#collection-clear').hidden,false);
 const relationships=ui('#tests/relationships');assert.equal((relationships.node('#collection-grid').innerHTML.match(/class="collection-test-card(?:\s|")/g)||[]).length,2);
 relationships.node('#collection-clear').onclick();assert.equal((relationships.node('#collection-grid').innerHTML.match(/class="collection-test-card(?:\s|")/g)||[]).length,7);
});
test('Editorial story cards preserve resume and completed-result destinations',()=>{
 const u=ui();u.ctx.MindseaStoryUI={progress:()=>({count:3,done:false})};u.ctx.render();
 assert.ok(u.node('#collection-grid').innerHTML.includes('href="#story/play">繼續探索'));
 u.ctx.MindseaStoryUI.progress=()=>({count:18,done:true});u.ctx.render();
 assert.ok(u.node('#collection-grid').innerHTML.includes('href="#story/result">查看上次結果'));
});
test('Preference flow skips without fabricating answers and revisits incomplete questions before completing',()=>{
 const u=ui('#play/romance'),t=u.ctx.MindseaPreferences.romance;u.ctx.questionIndex=0;u.ctx.bind({page:'play'},t);u.node('#preference-skip').click();assert.equal(u.states.romance.index,1);assert.equal(u.states.romance.answers[0],null);
 u.ctx.questionIndex=11;u.states.romance.answers=Array(12).fill(3);u.states.romance.answers[2]=null;u.ctx.bind({page:'play'},t);u.node('#next').onclick();assert.equal(u.states.romance.index,2);assert.ok(!u.ctx.completed);
 u.states.romance.answers[2]=4;u.ctx.questionIndex=11;u.ctx.bind({page:'play'},t);u.node('#next').onclick();assert.equal(u.ctx.completed,true);
});
test('History export dialog makes answer inclusion an explicit unchecked choice',()=>{
 const r=H.capturePreference(P.romance,Array(12).fill(3),{id:'one',savedAt:now}),u=ui('#self-map/tests',[r]);
 // The history button is inserted into an existing page; bind uses the same action group.
 u.groups.set('[data-ai-export]',[u.node('export-action')]);u.ctx.location.hash='#self-map/tests';u.ctx.render();u.node('export-action').click();assert.ok(u.modalHtml.includes('value="one" checked'));assert.ok(u.modalHtml.includes('id="ai-answers"'));assert.ok(!u.modalHtml.includes('id="ai-answers" checked'));
});


test('Temporarily hidden friendship has no catalog or search entry while its history format remains available',()=>{
 assert.equal(C.friendshipVisible,false);assert.ok(!C.order.includes('friendship'));assert.equal(C.find({},'relationships','心海默契').length,0);assert.equal(H.IDS.includes('friendship'),true);
});

 test('Account menu puts signout below the account link, follows session state and invokes the shared action',()=>{
 const u=ui();let signedIn=false,calls=0;u.ctx.MindseaCloud={state:()=>({signedIn})};u.ctx.MindseaMember={signout(){calls++;}};
 assert.ok(/data-nav="member">登入帳號<\/a><button[^>]+id="navigation-signout"/.test(u.node('#navigation').innerHTML));
 assert.equal(u.node('#navigation-signout').hidden,true);signedIn=true;u.events['mindsea-records-change']();
 assert.equal(u.node('nav-member').textContent,'我的帳號');assert.equal(u.node('#navigation-signout').hidden,false);
 u.node('#navigation-signout').click();assert.equal(calls,1);signedIn=false;u.events['mindsea-records-change']();
 assert.equal(u.node('nav-member').textContent,'登入帳號');assert.equal(u.node('#navigation-signout').hidden,true);
 });

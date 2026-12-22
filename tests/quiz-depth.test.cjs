const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../dist/quiz-depth-core.js'),H=require('../dist/test-history-core.js'),S=require('../dist/story-core.js');
global.MindseaQuizDepth=D;global.MindseaTestHistory=H;
const C=require('../dist/collection-core.js'),P=require('../dist/preference-data.js');
const data=vm.createContext({});vm.runInContext(fs.readFileSync('dist/data.js','utf8')+'\nglobalThis.tests=TESTS;',data);
const tests={...data.tests,...P};
function record(id,value=2){return id==='harbor'?H.captureStory(S.DEFINITION,Array(18).fill(value),{id:'one'}):H.captureLegacy(tests[id],Array(12).fill(value),{id:'one'});}
test('All seven guides match the actual published constructs and preserve frozen records',()=>{
 let count=0;
 for(const id of C.order){const r=record(id),before=JSON.stringify(r),p=D.pack(r);assert.ok(p,id);assert.deepEqual(p.dimensions.map(d=>d.label),r.result.dimensions.map(d=>d.label));assert.equal(JSON.stringify(r),before);assert.equal(H.normalizeRecord(r).scoringVersion,r.scoringVersion);count+=p.dimensions.length;assert.equal(p.experiment.length,3);assert.ok(p.sources.every(s=>/^https:\/\//.test(s.url)));}
 assert.equal(count,30);assert.equal(D.pack({testId:'heartsource'}),null);assert.equal(D.pack({testId:'friendship'}),null);
});
test('Zero, flat and tied profiles get all dimensions without invented ranking or diagnostic cutoffs',()=>{
 for(const id of C.order)for(const value of [0,id==='harbor'?3:2]){const r=record(id,value),p=D.pack(r);assert.equal(p.dimensions.length,id==='harbor'?6:4);if(id!=='values')assert.ok(p.dimensions.every(d=>d.value===value.toFixed(1)+' / '+(id==='harbor'?3:4)));assert.ok(!('percentile' in p));assert.ok(!('diagnosis' in p));assert.ok(!('winner' in p));}
 const value=record('values',0);assert.equal(D.pack(value).dimensions.reduce((n,d)=>n+Number(d.value.split(' / ')[0]),0),12);
});
test('Unknown or mismatched dimensions are not assigned the current explanation',()=>{
 const r=record('romance');r.result.dimensions[0].label='不相同的構念';assert.equal(D.pack(r),null);
 const b=record('emotions');b.result.dimensions[0].raw=13;assert.equal(D.pack(b),null);
 const c=record('work');c.result.dimensions[0].divisor=0;assert.equal(D.pack(c),null);
});
test('AI exports label current reading separately and keep answers and unselected records out',()=>{
 const r=record('romance'),other=record('work');other.id='other';r.email='private@example.test';
 const before=JSON.stringify(r),bundle=C.aiBundle([r,other],{ids:[r.id]}),text=C.markdown(bundle);
 assert.equal(bundle.records.length,1);assert.equal(bundle.records[0].readingGuide.contentVersion,D.contentVersion);assert.ok(text.includes('與原始結果分開'));assert.ok(text.includes('Schwartz')===false);assert.ok(text.includes('自我決定理論'));assert.ok(!text.includes('我的選擇：'));assert.ok(!JSON.stringify(bundle).includes('private@example.test'));assert.ok(!text.includes('工作環境偏好'));assert.equal(JSON.stringify(r),before);
});
function ui(){
 const nodes=new Map(),groups=new Map(),states={},calls={persist:0,next:0,updates:0,renders:0},notices=[];
 const node=id=>{if(!nodes.has(id))nodes.set(id,{dataset:{},disabled:false,style:{},attributes:{},textContent:'',classList:{toggle(){}},setAttribute(k,v){this.attributes[k]=v;},addEventListener(k,fn){this[k]=fn;},querySelector(){return null;},focus(){}});return nodes.get(id);};
 const app={querySelector:()=>null,focus(){},innerHTML:''};
 const ctx=vm.createContext({MindseaQuizDepth:D,MindseaMember:{foreignData:false},app,$:node,TESTS:tests,storeData:states,questionIndex:0,detailIndex:0,canvasVersion:0,activeCanvas:null,document:{title:'',querySelectorAll:s=>groups.get(s)||[]},window:{scrollTo(){}},location:{hash:'#tests'},intro:()=>'<div><section class="sample"></section></div>',result:()=>'<div><div class="result-bottom"></div></div>',detailPanel:()=>'',quiz:()=>'<section><fieldset></fieldset></section>',state(id){return states[id]??={answers:Array(id==='harbor'?18:12).fill(null),index:0};},persist(){calls.persist++;return true;},go(){calls.go=true;},toast:message=>notices.push(message),bind(){node('#next').onclick=()=>calls.next++;},updateQuiz(t){calls.updates++;ctx.bind({page:'play'},t);},render(){calls.renders++;}});
 vm.runInContext(fs.readFileSync('dist/quiz-depth-ui.js','utf8'),ctx);
 return {ctx,node,groups,states,calls,notices,app};
}
test('Intro explains scope; results and dimension tabs offer concrete prompts without categorical score thresholds',()=>{
 const u=ui(),t=tests.emotions,raw=[0,6,9,12];
 const intro=u.ctx.intro(t),html=u.ctx.result(t,{raw});assert.ok(intro.includes('最近兩週'));assert.ok(intro.includes('沒有測量症狀'));assert.ok(html.includes('問問自己'));assert.ok(html.includes('0.0 / 4'));assert.ok(html.includes('3.0 / 4'));assert.ok(html.includes('情緒調節研究資源'));
 u.ctx.detailIndex=0;assert.ok(!u.ctx.detailPanel(t,{raw}).includes('較少出現'));assert.ok(!u.ctx.result(t,{raw},true).includes('qd-guide'));
});
test('Question navigation preserves answers and revisits missing items instead of submitting an incomplete test',()=>{
 const u=ui(),t=tests.self,s=u.ctx.state('self');s.answers[0]=4;
 u.ctx.MindseaQuizExperience.jump('self',11);assert.equal(u.ctx.questionIndex,11);assert.equal(s.index,11);assert.equal(s.answers[0],4);assert.equal(s.answers[11],null);
 s.answers[11]=2;u.node('#next').onclick();assert.equal(u.calls.next,0);assert.equal(u.ctx.questionIndex,1);assert.ok(u.notices[0].includes('未答'));
 s.answers.fill(2);u.ctx.MindseaQuizExperience.jump('self',11);u.node('#next').onclick();assert.equal(u.calls.next,1);
 u.ctx.MindseaMember.foreignData=true;const saved=u.calls.persist;u.ctx.MindseaQuizExperience.jump('self',4);assert.equal(u.calls.persist,saved);assert.equal(u.calls.go,true);
});
test('Story overview uses eighteen real answers; a jump changes only the draft index',()=>{
 const u=ui(),s=u.ctx.state('harbor');s.answers[2]=3;const before=JSON.stringify(s.answers),html=u.ctx.MindseaQuizExperience.flow('harbor',2,s.answers);
 assert.equal((html.match(/data-qd-jump=/g)||[]).length,18);assert.ok(html.includes('id="qd-answered">1</span> / 18'));u.ctx.MindseaQuizExperience.jump('harbor',17);assert.equal(s.index,17);assert.equal(JSON.stringify(s.answers),before);
});
test('Answer feedback updates completion without auto-advancing or announcing a preferred answer',()=>{
 const u=ui(),radio=u.node('radio');u.groups.set('input[name="answer"]',[radio]);u.ctx.bind({page:'play'},tests.romance);u.ctx.state('romance').answers[0]=4;radio.change();assert.equal(u.node('#qd-answered').textContent,'1');assert.ok(u.node('#qd-feedback').textContent.includes('沒有標準答案'));assert.equal(u.calls.next,0);assert.equal(u.ctx.questionIndex,0);
});

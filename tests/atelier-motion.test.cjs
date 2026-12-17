const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup({reduced=false,story=false}={}){
 const calls=[],windows=new Map(),events=new Map(),timers=new Set(),observers=[];
 const classes=()=>{const set=new Set();return {add:x=>set.add(x),remove:x=>set.delete(x),contains:x=>set.has(x),toggle(x,on){if(on)set.add(x);else set.delete(x);}};};
 const element=()=>({classList:classes(),style:{},animate(frames,options){const animation={frames,options,cancelled:false,cancel(){this.cancelled=true;},finished:new Promise(()=>{})};calls.push(animation);return animation;}});
 const content=element(),bar=element(),section=element(),header=element(),button=element();button.disabled=false;button.getAttribute=()=>null;
 section.getBoundingClientRect=()=>({top:1100});bar.style.width='8%';
 const meta={textContent:'QUESTION 1',dataset:{}},state={nextQuestion:'QUESTION 1',nextWidth:'8%'};
 const field={id:'draft-event',selectionStart:3,selectionEnd:6,focus(){document.activeElement=this;},setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b;}};
 const app=element();app.contains=el=>el===field;app.querySelector=selector=>selector==='.question-meta'?(story?null:meta):selector==='.story-question-count'?(story?meta:null):selector==='.progress-fill'?(story?null:bar):selector==='.story-progress>span'?(story?bar:null):content;
 app.querySelectorAll=selector=>selector==='.a-reveal-pending'?(section.classList.contains('a-reveal-pending')?[section]:[]):[section];
 const media={matches:reduced,addEventListener(name,fn){this.changed=fn;}};
 class Observer{constructor(fn){this.fn=fn;observers.push(this);}disconnect(){this.disconnected=true;}observe(el){this.element=el;}unobserve(el){this.unobserved=el;}}
 const window={scrollY:0,innerHeight:800,matchMedia:()=>media,IntersectionObserver:Observer,scrollTo({top}){this.scrollY=top;},addEventListener(name,fn){if(!windows.has(name))windows.set(name,new Set());windows.get(name).add(fn);},removeEventListener(name,fn){windows.get(name)?.delete(fn);}};
 const document={activeElement:app,querySelector:()=>header,getElementById:id=>id===field.id?field:null,addEventListener(name,fn){events.set(name,fn);}};
 const ctx=vm.createContext({app,document,window,location:{hash:'#home'},IntersectionObserver:Observer,requestAnimationFrame:fn=>{fn();return 1;},setTimeout:fn=>{timers.add(fn);return fn;},clearTimeout:fn=>timers.delete(fn),render(){window.scrollY=0;document.activeElement=app;meta.textContent=state.nextQuestion;bar.style.width=state.nextWidth;},updateQuiz(){meta.textContent=state.nextQuestion;bar.style.width=state.nextWidth;}});
 vm.runInContext(fs.readFileSync('dist/atelier-motion.js','utf8'),ctx);
 return {ctx,window,document,media,app,field,state,bar,section,button,calls,events,windows,timers,observers};
}
test('Same-route saves keep reading position and draft focus without replaying page entrance',()=>{
 const u=setup(),count=u.calls.length;u.window.scrollY=460;u.document.activeElement=u.field;u.ctx.render();
 assert.equal(u.window.scrollY,460);assert.equal(u.document.activeElement,u.field);assert.equal(u.field.selectionStart,3);assert.equal(u.field.selectionEnd,6);assert.equal(u.calls.length,count);
});
test('Route changes animate immediately; quiz replacement interpolates the previous progress',()=>{
 const u=setup(),count=u.calls.length;u.ctx.location.hash='#play/values';u.window.scrollY=400;u.ctx.render();assert.equal(u.window.scrollY,0);assert.ok(u.calls.length>count);
 u.state.nextQuestion='QUESTION 2';u.state.nextWidth='16%';u.ctx.updateQuiz({id:'values'});
 assert.ok(u.calls.some(a=>a.frames[0].width==='8%'&&a.frames[1].width==='16%'));assert.equal(u.bar.style.width,'16%');
});
test('Reduced motion skips entrances and reveals, including a change made while animations run',()=>{
 const quiet=setup({reduced:true});quiet.ctx.location.hash='#tests';quiet.ctx.render();assert.equal(quiet.calls.length,0);assert.equal(quiet.observers.length,0);
 const u=setup();assert.ok(u.calls.length>0);assert.equal(u.section.classList.contains('a-reveal-pending'),true);u.media.matches=true;u.media.changed();
 assert.ok(u.calls.every(a=>a.cancelled));assert.equal(u.section.classList.contains('a-reveal-pending'),false);
 // An already queued observer callback remains safe after preference cleanup.
 u.observers[0].fn([{target:u.section,isIntersecting:true}]);
});
test('Press feedback never delays an action and cleans up both cancellation listeners',()=>{
 const u=setup();u.events.get('pointerdown')({button:0,target:{closest:()=>u.button}});assert.equal(u.button.classList.contains('is-pressed'),true);assert.equal(u.windows.get('pointerup').size,1);assert.equal(u.windows.get('pointercancel').size,1);
 [...u.windows.get('pointerup')][0]();assert.equal(u.button.classList.contains('is-pressed'),false);assert.equal(u.windows.get('pointerup').size,0);assert.equal(u.windows.get('pointercancel').size,0);assert.equal(u.timers.size,0);
});
test('Disabled buttons and reduced-motion mode receive no press animation',()=>{
 const u=setup();u.button.disabled=true;u.events.get('pointerdown')({button:0,target:{closest:()=>u.button}});assert.equal(u.timers.size,0);
 u.button.disabled=false;u.media.matches=true;u.events.get('pointerdown')({button:0,target:{closest:()=>u.button}});assert.equal(u.button.classList.contains('is-pressed'),false);
});

test('Story question changes reset the viewport so the next question and choices remain discoverable',()=>{
 const u=setup({story:true});u.ctx.location.hash='#story/play';u.ctx.render();u.window.scrollY=610;u.state.nextQuestion='生活片段 02 / 18';u.ctx.render();assert.equal(u.window.scrollY,0);assert.ok(u.calls.some(a=>a.options.duration===320));
 u.window.scrollY=340;u.ctx.render();assert.equal(u.window.scrollY,340);
});
test('Answer counts changing in place do not masquerade as a new story question',()=>{
 const u=setup({story:true});u.ctx.location.hash='#story/play';u.ctx.render();const meta=u.app.querySelector('.story-question-count');meta.dataset.question='1';u.ctx.render();u.window.scrollY=310;u.state.nextQuestion='生活片段 01 / 18 已完成 1 題';const n=u.calls.length;u.ctx.render();assert.equal(u.window.scrollY,310);assert.equal(u.calls.length,n);
});

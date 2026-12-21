const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup({route='#story/intro',reduced=false,paused=false}={}){
 const events=new Map(),windows=new Map(),calls=[],timers=new Map(),frames=new Map(),values={},created=[];let seq=0,renders=0;
 if(paused)values['heartsea-ambient-motion-v1']='paused';
 function node(){const styles=new Map(),listeners=new Map();return {children:[],attributes:{},style:{setProperty(k,v){styles.set(k,v);},removeProperty(k){styles.delete(k);},getPropertyValue:k=>styles.get(k)},append(n){this.children.push(n);},setAttribute(k,v){this.attributes[k]=v;},addEventListener(k,fn){listeners.set(k,fn);},listeners,querySelector(){return null;},remove(){this.removed=true;},getBoundingClientRect(){return {left:0,top:0,width:400,height:300};},animate(keyframes,options){const a={keyframes,options,cancelled:false,cancel(){this.cancelled=true;},finished:new Promise(()=>{})};calls.push(a);return a;}};}
 const hero=node(),footer=node(),choice=node(),bar=node(),meters=[node(),node()],emblem=node(),actions=node(),body=node();body.dataset={};
 const app={innerHTML:'question choices remain',querySelector:sel=>sel==='.story-cover-art'?(ctx.location.hash==='#story/intro'?hero:null):sel==='.story-progress>span'?bar:sel==='.story-result>.story-actions'?actions:null,querySelectorAll:sel=>ctx.location.hash==='#story/result'?(sel==='.story-track i'?meters:sel.includes('emblem')?[emblem]:[]):[]};
 const media={matches:reduced,addEventListener(_,fn){this.change=fn;}},fine={matches:true,addEventListener(_,fn){this.change=fn;}};
 const document={body,visibilityState:'visible',createElement(){const n=node();created.push(n);return n;},querySelector:sel=>sel.includes('footer')?footer:null,addEventListener(name,fn){events.set(name,fn);}};
 const ctx=vm.createContext({app,document,window:{matchMedia:q=>q.includes('reduced')?media:fine,addEventListener(name,fn){windows.set(name,fn);}},location:{hash:route},localStorage:{getItem:k=>values[k]??null,setItem(k,v){values[k]=v;}},setTimeout(fn){timers.set(++seq,fn);return seq;},clearTimeout(id){timers.delete(id);},requestAnimationFrame(fn){frames.set(++seq,fn);return seq;},cancelAnimationFrame(id){frames.delete(id);},render(){renders++;}});
 vm.runInContext(fs.readFileSync('dist/sea-motion.js','utf8'),ctx);const toggle=footer.children[0];
 return {ctx,app,document,body,hero,choice,bar,meters,media,fine,toggle,events,windows,calls,timers,frames,values,get renders(){return renders;}};
}
test('Background motion has one persistent decorative layer and a working persisted pause control',()=>{
 const u=setup();assert.equal(u.body.dataset.seaMotion,'active');assert.equal(u.body.children.length,1);assert.equal(u.body.children[0].attributes['aria-hidden'],'true');
 u.toggle.listeners.get('click')();assert.equal(u.body.dataset.seaMotion,'paused');assert.equal(u.values['heartsea-ambient-motion-v1'],'paused');assert.equal(u.toggle.attributes['aria-pressed'],'true');
 u.ctx.render();u.ctx.render();assert.equal(u.body.children.length,1);assert.equal(u.app.innerHTML,'question choices remain');assert.equal(setup({paused:true}).body.dataset.seaMotion,'paused');
});
test('Reduced motion, hidden tabs and non-scene routes stop ambient work without hiding answers',()=>{
 const quiet=setup({reduced:true,route:'#story/result'});assert.equal(quiet.body.dataset.seaMotion,'off');assert.equal(quiet.calls.length,0);assert.equal(quiet.toggle.disabled,true);assert.equal(quiet.app.innerHTML,'question choices remain');
 const u=setup();u.document.visibilityState='hidden';u.events.get('visibilitychange')();assert.equal(u.body.dataset.seaMotion,'paused');u.document.visibilityState='visible';u.events.get('visibilitychange')();assert.equal(u.body.dataset.seaMotion,'active');
 u.ctx.location.hash='#member';u.ctx.render();assert.equal(u.body.dataset.seaMotion,'off');assert.equal(u.toggle.hidden,true);
});
test('Choice feedback leaves the answer action immediate and clears ripples when the page is hidden',()=>{
 const u=setup({route:'#story/play'}),target={name:'story-answer',closest:()=>u.choice};u.events.get('change')({target});assert.equal(u.renders,0);assert.equal(u.choice.children.length,1);assert.equal(u.timers.size,1);assert.equal(u.calls.length,2);
 u.document.visibilityState='hidden';u.events.get('visibilitychange')();assert.equal(u.timers.size,0);assert.ok(u.choice.children[0].removed);assert.ok(u.calls.every(a=>a.cancelled));
 u.events.get('change')({target});assert.equal(u.choice.children.length,1);
});
test('Result meters reveal on entry and stay still during same-page updates',()=>{
 const u=setup({route:'#story/result'}),n=u.calls.length;assert.equal(n,4);u.ctx.render();assert.equal(u.calls.length,n);
 u.ctx.location.hash='#tests';u.ctx.render();u.ctx.location.hash='#story/result';u.ctx.render();assert.equal(u.calls.length,n*2);
});
test('Pointer parallax schedules at most one frame and cancels it when visibility or pointer capability changes',()=>{
 const u=setup(),event={pointerType:'mouse',clientX:400,clientY:300,target:{closest:()=>u.hero}};u.events.get('pointermove')(event);u.events.get('pointermove')(event);assert.equal(u.frames.size,1);
 u.document.visibilityState='hidden';u.events.get('visibilitychange')();assert.equal(u.frames.size,0);
 u.document.visibilityState='visible';u.events.get('visibilitychange')();u.events.get('pointermove')(event);u.fine.matches=false;u.fine.change();assert.equal(u.frames.size,0);
});


test('Friendship choices use the shared ripple without delaying form input and stop when paused',()=>{
 const u=setup({route:'#friend/create'}),target={name:'friend-answer',closest:()=>u.choice};u.events.get('change')({target});assert.equal(u.renders,0);assert.equal(u.body.dataset.seaMotion,'active');assert.equal(u.choice.children.length,1);
 u.document.visibilityState='hidden';u.events.get('visibilitychange')();assert.equal(u.timers.size,0);assert.ok(u.choice.children[0].removed);
});

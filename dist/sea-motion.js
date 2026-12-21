(function(){
'use strict';
const media=window.matchMedia('(prefers-reduced-motion: reduce)'),fine=window.matchMedia('(hover: hover) and (pointer: fine)');
const KEY='heartsea-ambient-motion-v1',easing='cubic-bezier(.22,1,.36,1)';
let paused=false,lastRoute='',pointerFrame=0,pointerTarget=null,animations=[],rippleTimers=new Map();
try{paused=localStorage.getItem(KEY)==='paused';}catch{}
const supported=()=>/^#(?:home(?:\/|$)|tests(?:\/|$)|story(?:\/|$)|friend(?:\/|$)|intro(?:\/|$)|play(?:\/|$)|result(?:\/|$)|analysis(?:\/|$)|share(?:\/|$))/.test(location.hash||'#home');
const moving=()=>supported()&&!paused&&!media.matches&&document.visibilityState!=='hidden';
const atmosphere=document.createElement('div');atmosphere.id='sea-atmosphere';atmosphere.className='sea-atmosphere';atmosphere.setAttribute('aria-hidden','true');
const wave='M0 180C120 120 240 120 360 180S600 240 720 180S960 120 1080 180S1320 240 1440 180S1680 120 1800 180S2040 240 2160 180S2400 120 2520 180S2760 240 2880 180V340H0Z';
atmosphere.innerHTML=`<div class="sea-halo sea-halo-lavender"></div><div class="sea-halo sea-halo-gold"></div><div class="sea-motes">${Array.from({length:12},(_,i)=>`<i style="--sea-x:${7+(i*23)%88}%;--sea-y:${5+(i*17)%88}%;--sea-delay:${-i*1.7}s;--sea-duration:${9+i%5*2}s"></i>`).join('')}</div><div class="sea-water"><svg class="sea-wave sea-wave-back" viewBox="0 0 2880 340" preserveAspectRatio="none"><path d="${wave}"/></svg><svg class="sea-wave sea-wave-front" viewBox="0 0 2880 340" preserveAspectRatio="none"><path d="${wave}"/></svg></div>`;
document.body.append(atmosphere);
const toggle=document.createElement('button');toggle.type='button';toggle.className='button small sea-motion-toggle';toggle.id='sea-motion-toggle';toggle.setAttribute('aria-controls','sea-atmosphere');
(document.querySelector('.site-footer .footer-bottom')||document.querySelector('.site-footer'))?.append(toggle);
function stop(){
 for(const a of animations)a.cancel();animations=[];
 if(pointerFrame){cancelAnimationFrame(pointerFrame);pointerFrame=0;}
 if(pointerTarget){pointerTarget.style.removeProperty('--sea-pointer-x');pointerTarget.style.removeProperty('--sea-pointer-y');pointerTarget=null;}
 for(const [node,timer]of rippleTimers){clearTimeout(timer);node.remove();}rippleTimers.clear();
}
function mode(){
 document.body.dataset.seaMotion=!supported()||media.matches?'off':moving()?'active':'paused';
 toggle.hidden=!supported();toggle.disabled=media.matches;toggle.setAttribute('aria-pressed',String(paused));toggle.textContent=media.matches?'依裝置設定減少動態':paused?'開啟背景動態':'暫停背景動態';
 if(!moving())stop();
}
function animate(node,frames,options){
 if(!moving()||!node?.animate)return;
 const a=node.animate(frames,{easing,...options});animations.push(a);a.finished.then(()=>{animations=animations.filter(x=>x!==a);},()=>{});
}
function decorate(){
 const hero=app.querySelector('.story-cover-art')||app.querySelector('.collection-hero');
 if(hero&&!hero.querySelector('.sea-hero-light')){const light=document.createElement('div');light.className='sea-hero-light';light.setAttribute('aria-hidden','true');light.innerHTML='<i></i><i></i><i></i>';hero.append(light);}
}
function reveal(){
 app.querySelectorAll('.story-track i').forEach((node,i)=>animate(node,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:760,delay:i*70}));
 app.querySelectorAll('.story-result-cover .story-emblem path').forEach(node=>animate(node,[{strokeDasharray:'280',strokeDashoffset:'280'},{strokeDasharray:'280',strokeDashoffset:'0'}],{duration:1100}));
 const actions=app.querySelector('.story-result>.story-actions');animate(actions,[{opacity:.4,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:500});
}
toggle.addEventListener('click',()=>{paused=!paused;try{localStorage.setItem(KEY,paused?'paused':'active');}catch{}mode();});
const previous=render;
render=function(){
 stop();previous();decorate();mode();const route=location.hash||'#home';if(route!==lastRoute&&route==='#story/result')reveal();lastRoute=route;
};
document.addEventListener('change',event=>{
 if(!['story-answer','friend-answer'].includes(event.target?.name)||event.target.disabled||!moving())return;
 const choice=event.target.closest(event.target.name==='friend-answer'?'.friend-options .answer':'.story-choice');animate(choice,[{transform:'scale(.987)'},{transform:'scale(1)'}],{duration:220});
 if(choice){const ripple=document.createElement('i');ripple.className='sea-choice-ripple';ripple.setAttribute('aria-hidden','true');choice.append(ripple);const clear=()=>{clearTimeout(rippleTimers.get(ripple));rippleTimers.delete(ripple);ripple.remove();};ripple.addEventListener('animationend',clear,{once:true});rippleTimers.set(ripple,setTimeout(clear,900));}
 const bar=app.querySelector('.story-progress>span')||app.querySelector('.friend-quiz-panel .progress-fill');animate(bar,[{filter:'brightness(1.3)'},{filter:'brightness(1)'}],{duration:500});
});
document.addEventListener('pointermove',event=>{
 if(!moving()||!fine.matches||event.pointerType==='touch')return;
 const hero=event.target.closest?.('.story-cover-art,.collection-hero');if(!hero)return;
 const rect=hero.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const x=Math.max(-1,Math.min(1,(event.clientX-rect.left)/rect.width*2-1)),y=Math.max(-1,Math.min(1,(event.clientY-rect.top)/rect.height*2-1));
 if(pointerFrame)cancelAnimationFrame(pointerFrame);
 if(pointerTarget&&pointerTarget!==hero){pointerTarget.style.removeProperty('--sea-pointer-x');pointerTarget.style.removeProperty('--sea-pointer-y');}
 pointerTarget=hero;pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;if(!moving())return;hero.style.setProperty('--sea-pointer-x',(x*9).toFixed(1)+'px');hero.style.setProperty('--sea-pointer-y',(y*6).toFixed(1)+'px');});
},{passive:true});
document.addEventListener('visibilitychange',mode);
const changed=()=>{mode();decorate();};media.addEventListener?.('change',changed);fine.addEventListener?.('change',()=>{if(!fine.matches){if(pointerFrame){cancelAnimationFrame(pointerFrame);pointerFrame=0;}if(pointerTarget){pointerTarget.style.removeProperty('--sea-pointer-x');pointerTarget.style.removeProperty('--sea-pointer-y');pointerTarget=null;}}});
window.addEventListener('pagehide',()=>{document.body.dataset.seaMotion='paused';stop();});window.addEventListener('pageshow',mode);
decorate();mode();lastRoute=location.hash||'#home';if(lastRoute==='#story/result')reveal();
})();

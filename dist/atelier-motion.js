(function(){
'use strict';
const media=window.matchMedia('(prefers-reduced-motion: reduce)');
const easing='cubic-bezier(.22,1,.36,1)';
let lastRoute=null,lastQuestion='',observer=null,animations=[],headerFrame=0;
const reduced=()=>media.matches;
const questionKey=()=>{const legacy=app.querySelector('.question-meta');if(legacy)return legacy.textContent||'';const story=app.querySelector('.story-question-count');return story?.dataset?.question||story?.textContent||'';};
const progressBar=()=>app.querySelector('.progress-fill')||app.querySelector('.story-progress>span');
function stopAnimations(){for(const animation of animations)animation.cancel();animations=[];}
function animate(element,frames,options){if(!element?.animate||reduced())return;const animation=element.animate(frames,options);animations.push(animation);animation.finished.then(()=>{animations=animations.filter(a=>a!==animation);},()=>{});}
function headerState(){headerFrame=0;document.querySelector('.site-header')?.classList.toggle('is-scrolled',window.scrollY>45);}
window.addEventListener('scroll',()=>{if(!headerFrame)headerFrame=requestAnimationFrame(headerState);},{passive:true});
function reveals(){
 observer?.disconnect();observer=null;
 if(reduced()||!window.IntersectionObserver)return;
 const current=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.remove('a-reveal-pending');entry.target.classList.add('a-reveal-visible');current.unobserve(entry.target);}},{threshold:.08,rootMargin:'0px 0px -18px 0px'});observer=current;
 app.querySelectorAll('.a-arrival,.a-family-section,.a-exploration,.a-reflection-band,.a-keeper,.story-type,.story-spectrum,.story-reading').forEach(element=>{if(element.getBoundingClientRect().top>window.innerHeight*.92){element.classList.add('a-reveal-pending');observer.observe(element);}});
}
function refresh({oldProgress=null,forcedQuestion=false}={}){
 const route=location.hash||'#home',question=questionKey(),pageChanged=route!==lastRoute,questionChanged=forcedQuestion||!!question&&question!==lastQuestion;
 stopAnimations();
 if(!reduced()){
  if(pageChanged){animate(app,[{opacity:.48},{opacity:1}],{duration:300,easing:'ease-out'});const content=app.querySelector('.a-hero-copy,.collection-hero-copy,.story-cover-copy,.story-result-cover,.r-shell,.quiz-panel,.story-quiz-card,.result-wrap,.g-garden,.g-library');animate(content,[{transform:'translateY(10px)'},{transform:'translateY(0)'}],{duration:480,easing});}
  else if(questionChanged)animate(app.querySelector('.story-question')||app.querySelector('.quiz-panel'),[{opacity:.55,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing});
  if(oldProgress!==null&&questionChanged){const bar=progressBar(),target=bar?.style.width;if(bar&&target)animate(bar,[{width:oldProgress},{width:target}],{duration:580,easing});}
 }
 lastRoute=route;lastQuestion=question;headerState();reveals();
}
const previousRender=render;
render=function(){
 const route=location.hash||'#home',same=route===lastRoute,scroll=window.scrollY,oldQuestion=lastQuestion,oldProgress=progressBar()?.style.width??null;
 const focused=document.activeElement,focusId=same&&focused!==app&&app.contains(focused)?focused.id:null;
 const selection=focusId&&typeof focused.selectionStart==='number'?[focused.selectionStart,focused.selectionEnd]:null;
 previousRender();
 const question=questionKey();
 if(same&&question===oldQuestion){window.scrollTo({top:scroll,behavior:'instant'});if(focusId){const target=document.getElementById(focusId);target?.focus({preventScroll:true});if(selection&&target?.setSelectionRange){try{target.setSelectionRange(...selection);}catch{}}}}
 refresh({oldProgress});
};
// The three legacy questionnaires replace their panel without routing.
const previousUpdateQuiz=updateQuiz;
updateQuiz=function(test){const oldProgress=progressBar()?.style.width??null;previousUpdateQuiz(test);refresh({oldProgress,forcedQuestion:true});};
document.addEventListener('pointerdown',event=>{if(reduced()||event.button!==0)return;const button=event.target.closest?.('.button');if(!button||button.disabled||button.getAttribute('aria-disabled')==='true')return;button.classList.add('is-pressed');let timer;const clear=()=>{button.classList.remove('is-pressed');window.removeEventListener('pointerup',clear);window.removeEventListener('pointercancel',clear);clearTimeout(timer);};window.addEventListener('pointerup',clear,{once:true});window.addEventListener('pointercancel',clear,{once:true});timer=setTimeout(clear,300);},{passive:true});
const preferenceChanged=()=>{stopAnimations();observer?.disconnect();app.querySelectorAll('.a-reveal-pending').forEach(element=>element.classList.remove('a-reveal-pending'));if(!reduced())reveals();};
if(media.addEventListener)media.addEventListener('change',preferenceChanged);else media.addListener?.(preferenceChanged);
refresh();
})();

(function(){
'use strict';
const portrait='assets/atelier/xiyu-portrait.webp';
function sign(name){return `<span class="a-sign a-painted-sign a-painted-${name}" aria-hidden="true"></span>`;}
const heading=(en,title,copy='')=>`<div class="a-heading"><p class="eyebrow">${en}</p><h2>${title}</h2>${copy?`<p>${copy}</p>`:''}<span class="a-flourish" aria-hidden="true">✧</span></div>`;

function sideCards(){
 const records=globalThis.MindseaHistoryUI?.records?.()||[],latest=records.at(-1);
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return `<aside class="a-home-side" aria-label="探索與紀錄"><section class="a-side-card a-side-quiz"><div class="a-side-sky" aria-hidden="true"><span class="a-sky-moon"></span><img src="assets/growth/kun-beast.webp" width="180" height="130" alt=""></div><h2>你的心海，閃著哪種微光？</h2><p>三十六道價值提問，<br>看見十二個重視的生活方向。</p><a class="button secondary" href="#heartsource">探索十二心源</a></section><section class="a-side-card a-side-record"><h2 class="a-side-title">我的心海線索</h2><div class="a-side-portrait"><img src="${portrait}" width="1122" height="1402" loading="lazy" alt="汐羽陪你回看自己的探索"></div><h3>${latest?escape(latest.result.title):'為你的心事，留一盞燈'}</h3><p>${latest?'回看這次的回答，看看哪些線索與生活裡的你產生共鳴。':'慢慢探索、輕輕整理。你留下的每一點發現，都可以在這裡回看。'}</p><a class="button secondary" href="#${latest?'test-record/'+escape(latest.id):'self-map'}">${latest?'回看這次紀錄':'看看我的自我地圖'}</a></section></aside>`;
}

home=function(){return `<div class="atelier-home">
 <div class="a-home-layout"><div class="a-main-scene"><section class="a-hero" aria-labelledby="atelier-title"><div class="a-hero-visual"><img class="a-hero-image" src="assets/atelier/xiyu-hero.webp" width="1536" height="1024" alt="汐羽穿著藍紫披風，捧著暖金心燈坐在花窗旁，遠處是一片寧靜的海與瀑布" fetchpriority="high" decoding="async"><div class="a-motes" aria-hidden="true">${Array.from({length:7},(_,i)=>`<i style="--mote:${i}"></i>`).join('')}</div><div class="a-hero-signature">汐羽<span>拾光修燈所的燈師</span></div></div><div class="a-hero-copy"><p class="eyebrow">A LITTLE LIGHT, A LITTLE CLOSER</p><h1 id="atelier-title">在心海的故事裡，<br>找到屬於自己的光</h1><span class="a-hero-flourish" aria-hidden="true">✧</span><p>先安頓此刻的感受，<br class="a-mobile-break">再慢慢認識自己。</p><div class="a-hero-actions"><a class="button" href="#heartsource">探索我的十二心源</a><a class="button secondary" href="#awareness">先安頓此刻心情</a></div><p class="a-hero-note">不必一次想清楚，讓我們從一小步開始。</p></div></section><section class="a-portal-scene" aria-labelledby="atelier-portals-title"><h2 id="atelier-portals-title" class="a-portal-heading">三大入口 · 展開你的心海旅程</h2><div class="a-portals" aria-label="展開你的心海旅程">${[['compass','心理探索','探索內在的感受與需求','tests'],['book','成長花園','與夥伴留下日常的小發現','garden'],['lantern','自我覺察','整理感受，練習照顧自己','awareness']].map(([symbol,title,copy,route])=>`<a class="a-portal" href="#${route}">${sign(symbol)}<h2>${title}</h2><p>${copy}</p></a>`).join('')}</div></section></div>${sideCards()}</div>
 <section class="a-arrival container"><div><p class="eyebrow">WELCOME TO YOUR INNER SEA</p><h2>今天的你，<br>想先從哪裡停靠？</h2><p>有點亂、有點累，或還不知道怎麼說，都可以。<br>先替心裡的事留個位置，再找回自己的步調。</p><a class="text-button" href="#self-map">回看我的自我地圖</a></div><div class="a-arrival-card">${sign('lantern')}<p>「你不需要先變得很好，<br>才值得被溫柔以待。」</p><span>汐羽，陪你慢慢整理</span><a class="button secondary" href="#awareness">留一點時間給自己</a></div></section>
 <section class="a-exploration container">${heading('AT YOUR OWN PACE','讓理解，從一個小提問開始','不替你定義人生，只陪你多看見一點此刻的自己。')}<div class="test-grid">${Object.values(TESTS).map(card).join('')}</div><div class="a-exploration-foot"><p>從十二個價值方向出發，再選擇情緒、界線與生活目標的練習。</p><a class="button secondary" href="#heartsource">探索我的十二心源</a></div></section>
 <section class="a-reflection-band">${globalThis.MindseaReflectionHome?.()||''}</section>
 <section class="a-keeper container"><div class="a-keeper-art"><img src="${portrait}" alt="汐羽的白花髮飾、鰭形耳飾、藍紫披風與心燈" width="1122" height="1402" loading="lazy"></div><div><p class="eyebrow">THE KEEPER OF LITTLE LIGHTS</p><h2>有些光，<br>會在被理解之後，慢慢亮起。</h2><p>我是汐羽，拾光修燈所的燈師。<br>我也還在學習，怎麼照顧敏感的心，<br>怎麼在迷惘的時候，重新接住自己。</p><p>如果你願意，就先在這裡坐一會兒。<br>不用急著找到答案。</p><a class="text-button" href="#self-map/tests">回看我的測驗紀錄</a></div></section>
 </div>`;};
// Artwork is decorative; result names, scores and frozen history remain authoritative.
const previousResult=result;
result=function(...args){return previousResult(...args).replace(/<img\b[^>]*>/,`<figure class="a-result-medallion"><img class="a-result-portrait" src="${portrait}" alt="汐羽陪你回看這次探索" width="1122" height="1402"><figcaption>汐羽，陪你讀懂自己</figcaption></figure>`);};
document.body.classList.add('atelier-mode');
document.querySelectorAll('.brand').forEach(el=>{const footer=!!el.closest('.site-footer');el.classList.add('a-image-brand');el.setAttribute('aria-label','心海獸 Heartsea Beasts 拾光修燈所｜首頁');el.innerHTML=`<img class="a-logo-image" src="assets/brand/heartsea-logo-192.webp" srcset="assets/brand/heartsea-logo-192.webp 192w, assets/brand/heartsea-logo-384.webp 384w, assets/brand/heartsea-logo-800.webp 800w" sizes="${footer?'160px':'(max-width: 700px) 52px, 72px'}" width="192" height="192" alt="心海獸 Heartsea Beasts 拾光修燈所" decoding="async">${footer?'':'<span class="a-header-wordmark"><strong>心海獸</strong><span>拾光修燈所</span></span>'}`;});
// Keep the existing anchors and menu button so their navigation handlers survive.
const headerRow=document.querySelector('.nav-inner'),headerNav=document.querySelector('#navigation'),menuButton=document.querySelector('#menu');
if(headerRow&&headerNav&&menuButton){const actions=document.createElement('div');actions.className='a-header-actions';const cta=headerNav.querySelector('.button');if(cta){cta.textContent='開始整理';cta.setAttribute('aria-label','開始整理此刻心情');actions.appendChild(cta);}menuButton.innerHTML='<span class="a-menu-bars" aria-hidden="true"><i></i><i></i></span>';actions.appendChild(menuButton);headerRow.appendChild(actions);}

document.querySelectorAll('#navigation a').forEach(el=>{for(const child of el.childNodes)if(child.nodeType===3)child.textContent=child.textContent.replace(/[↗→←]/g,'');});
const previousRender=render;
render=function(){
 previousRender();
 const page=location.hash.slice(1).split('/')[0]||'home';
 document.body.dataset.atelierPage=page;
 const saved=app.querySelector('.th-result');if(saved&&!saved.querySelector('.a-record-portrait'))saved.insertAdjacentHTML('afterbegin',`<img class="a-record-portrait" src="${portrait}" width="1122" height="1402" alt="" aria-hidden="true">`);
 const soul=app.querySelector('.g-soul-result');if(soul){soul.querySelector('.g-soul-result-cover')?.insertAdjacentHTML('afterend',`<aside class="a-result-note"><img src="${portrait}" width="1122" height="1402" alt=""><p>每一種可能，都是此刻的一點線索。<br><span>汐羽陪你讀懂結果，也保留你自己的解釋。</span></p></aside>`);}
 // Remove decorative navigation arrows throughout the refreshed theme.
 app.querySelectorAll('a,button').forEach(el=>{for(const child of el.childNodes)if(child.nodeType===3)child.textContent=child.textContent.replace(/[↗→←]/g,'').trim();});
};
render();
})();

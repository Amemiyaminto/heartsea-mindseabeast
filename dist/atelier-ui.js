(function(){
'use strict';
const G=globalThis.MindseaGrowth;
const portrait='assets/atelier/xiyu-portrait.webp';
function sign(name){return `<span class="a-sign a-painted-sign a-painted-${name}" aria-hidden="true"></span>`;}
const heading=(en,title,copy='')=>`<div class="a-heading"><p class="eyebrow">${en}</p><h2>${title}</h2>${copy?`<p>${copy}</p>`:''}<span class="a-flourish" aria-hidden="true">✧</span></div>`;
function families(){return Object.values(G.FAMILIES).map(f=>`<a class="a-family" href="#characters/${f.id}/female" style="--family:${f.color};--family-soft:${f.soft}"><div class="a-family-portrait"><img src="${asset(G.imageFile(f.id,'human','female'))}" alt="${f.female.name}，${f.name}家族的最終人型" width="150" height="230" loading="lazy"></div><h3>${f.female.name}</h3><p>${f.name} · ${f.region}</p></a>`).join('');}

function sideCards(){
 const records=globalThis.MindseaHistoryUI?.records?.()||[],latest=records.at(-1);
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return `<aside class="a-home-side" aria-label="探索與紀錄"><section class="a-side-card a-side-quiz"><div class="a-side-sky" aria-hidden="true"><span class="a-sky-moon"></span><img src="assets/growth/kun-beast.webp" width="180" height="130" alt=""></div><h2>你的心海，閃著哪種微光？</h2><p>十二道生活情境，<br>看見探索、理解與行動的傾向。</p><a class="button secondary" href="#soul">探索心海靈譜</a></section><section class="a-side-card a-side-record"><h2 class="a-side-title">我的心海線索</h2><div class="a-side-portrait"><img src="${portrait}" width="1122" height="1402" loading="lazy" alt="汐羽陪你回看自己的探索"></div><h3>${latest?escape(latest.result.title):'為你的心事，留一盞燈'}</h3><p>${latest?'回看這次的回答，看看哪些線索與生活裡的你產生共鳴。':'慢慢探索、輕輕整理。你留下的每一點發現，都可以在這裡回看。'}</p><a class="button secondary" href="#${latest?'test-record/'+escape(latest.id):'self-map'}">${latest?'回看這次紀錄':'看看我的自我地圖'}</a></section><section class="a-side-card a-side-families"><h2 class="a-side-title">八大家族夥伴</h2><div class="a-mini-families">${Object.values(G.FAMILIES).map(f=>`<a href="#characters/${f.id}/female" aria-label="認識${f.name}"><img src="${asset(G.imageFile(f.id,'human','female'))}" width="58" height="100" alt="${f.female.name}" loading="lazy"></a>`).join('')}</div><a class="text-button" href="#characters">認識所有夥伴</a></section><section class="a-side-card a-side-story"><h2 class="a-side-title">汐羽的故事</h2><div class="a-story-thumb" role="img" aria-label="花窗前的心燈與遠方的海"></div><h3>拾光修燈所的燈師</h3><p>陪人照顧心裡的燈，也學習接納自己的光。</p><a class="button secondary" href="#characters/kun/female">認識汐羽</a></section></aside>`;
}

home=function(){return `<div class="atelier-home">
 <div class="a-home-layout"><div class="a-main-scene"><img class="a-hero-image" src="assets/atelier/xiyu-hero.webp" width="1536" height="1024" alt="汐羽穿著藍紫披風，捧著暖金心燈坐在花窗旁，遠處是一片寧靜的海與瀑布" fetchpriority="high" decoding="async"><div class="a-motes" aria-hidden="true">${Array.from({length:7},(_,i)=>`<i style="--mote:${i}"></i>`).join('')}</div><section class="a-hero" aria-labelledby="atelier-title"><div class="a-hero-copy"><p class="eyebrow">A LITTLE LIGHT, A LITTLE CLOSER</p><h1 id="atelier-title">在心海的故事裡，<br>找到屬於自己的光</h1><span class="a-hero-flourish" aria-hidden="true">✧</span><p>先安頓此刻的感受，<br class="a-mobile-break">再慢慢認識自己。</p><div class="a-hero-actions"><a class="button" href="#reflect">整理此刻心情</a><a class="button secondary" href="#tests">探索心理測驗</a></div><p class="a-hero-note">不必一次想清楚，讓我們從一小步開始。</p></div><a class="a-hero-signature" href="#characters/kun/female">汐羽<span>拾光修燈所的燈師</span></a></section><section class="a-portal-scene" aria-labelledby="atelier-portals-title"><h2 id="atelier-portals-title" class="a-portal-heading">三大入口 · 展開你的心海旅程</h2><div class="a-portals" aria-label="展開你的心海旅程">${[['compass','心理探索','探索內在的感受與需求','tests'],['book','角色故事','走進心海獸的世界','characters/kun/female'],['lantern','日常陪伴','練習溫柔地照顧自己','garden']].map(([symbol,title,copy,route])=>`<a class="a-portal" href="#${route}">${sign(symbol)}<h2>${title}</h2><p>${copy}</p></a>`).join('')}</div></section></div>${sideCards()}</div>
 <section class="a-arrival container"><div><p class="eyebrow">WELCOME TO YOUR INNER SEA</p><h2>今天的你，<br>想先從哪裡停靠？</h2><p>有點亂、有點累，或還不知道怎麼說，都可以。<br>先替心裡的事留個位置，再找回自己的步調。</p><a class="text-button" href="#self-map">回看我的自我地圖</a></div><div class="a-arrival-card">${sign('lantern')}<p>「你不需要先變得很好，<br>才值得被溫柔以待。」</p><span>汐羽，陪你慢慢整理</span><a class="button secondary" href="#reflect">留一點時間給自己</a></div></section>
 <section class="a-family-section">${heading('EIGHT FAMILIES, MANY WAYS TO GROW','八大家族，陪你遇見不同的自己','圖鑑裡是夥伴最終長成的模樣。你可以自由選擇，從一場相遇開始。')}<div class="container a-family-shell"><div class="a-family-rail" id="atelier-families" tabindex="0" aria-label="八大家族角色，可橫向捲動">${families()}</div><div class="a-rail-controls"><button class="text-button" data-atelier-scroll="-1" aria-controls="atelier-families">上一組</button><a class="button secondary" href="#characters">認識全部心海夥伴</a><button class="text-button" data-atelier-scroll="1" aria-controls="atelier-families">下一組</button></div></div></section>
 <section class="a-exploration container">${heading('AT YOUR OWN PACE','讓理解，從一個小提問開始','不替你定義人生，只陪你多看見一點此刻的自己。')}<div class="test-grid">${Object.values(TESTS).map(card).join('')}</div><div class="a-exploration-foot"><p>也可以從十二道生活情境，看看此刻偏好的探索、理解與行動方式。</p><a class="button secondary" href="#soul">探索我的心海靈譜</a></div></section>
 <section class="a-reflection-band">${globalThis.MindseaReflectionHome?.()||''}</section>
 <section class="a-keeper container"><div class="a-keeper-art"><img src="${portrait}" alt="汐羽的白花髮飾、鰭形耳飾、藍紫披風與心燈" width="1122" height="1402" loading="lazy"></div><div><p class="eyebrow">THE KEEPER OF LITTLE LIGHTS</p><h2>有些光，<br>會在被理解之後，慢慢亮起。</h2><p>我是汐羽，拾光修燈所的燈師。<br>我也還在學習，怎麼照顧敏感的心，<br>怎麼在迷惘的時候，重新接住自己。</p><p>如果你願意，就先在這裡坐一會兒。<br>不用急著找到答案。</p><a class="button secondary" href="#characters/kun/female">認識汐羽的故事</a><a class="text-button" href="#cloud-tests">回看我的雲端測驗紀錄</a></div></section>
 </div>`;};
// Artwork is decorative; result names, scores and frozen history remain authoritative.
const previousResult=result;
result=function(...args){return previousResult(...args).replace(/<img\b[^>]*>/,`<figure class="a-result-medallion"><img class="a-result-portrait" src="${portrait}" alt="汐羽陪你回看這次探索" width="1122" height="1402"><figcaption>汐羽，陪你讀懂自己</figcaption></figure>`);};
document.body.classList.add('atelier-mode');
document.querySelectorAll('.brand-symbol').forEach(el=>{el.textContent='';el.classList.add('a-brand-mark');el.innerHTML='<img src="assets/growth/kun-beast.webp" width="64" height="64" alt="" aria-hidden="true">';});
document.querySelectorAll('.brand small').forEach(el=>el.textContent='Heartsea Beasts');
document.querySelectorAll('#navigation a').forEach(el=>{for(const child of el.childNodes)if(child.nodeType===3)child.textContent=child.textContent.replace(/[↗→←]/g,'');});
const previousRender=render;
render=function(){
 previousRender();
 const page=location.hash.slice(1).split('/')[0]||'home';
 document.body.dataset.atelierPage=page;
 document.querySelectorAll('[data-atelier-scroll]').forEach(button=>button.addEventListener('click',()=>{const rail=$('#atelier-families');rail?.scrollBy({left:Number(button.dataset.atelierScroll)*rail.clientWidth*.75,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}));
 const saved=app.querySelector('.th-result');if(saved&&!saved.querySelector('.a-record-portrait'))saved.insertAdjacentHTML('afterbegin',`<img class="a-record-portrait" src="${portrait}" width="1122" height="1402" alt="" aria-hidden="true">`);
 const soul=app.querySelector('.g-soul-result');if(soul){soul.querySelector('.g-soul-result-cover')?.insertAdjacentHTML('afterend',`<aside class="a-result-note"><img src="${portrait}" width="1122" height="1402" alt=""><p>每一種可能，都是此刻的一點線索。<br><span>汐羽陪你讀懂結果，也保留你自己的解釋。</span></p></aside>`);}
 // Remove decorative navigation arrows throughout the refreshed theme.
 app.querySelectorAll('a,button').forEach(el=>{for(const child of el.childNodes)if(child.nodeType===3)child.textContent=child.textContent.replace(/[↗→←]/g,'').trim();});
};
render();
})();

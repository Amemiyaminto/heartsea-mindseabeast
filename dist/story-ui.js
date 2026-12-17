(function(){
'use strict';
const S=globalThis.MindseaStory,H=globalThis.MindseaHistoryUI,D=S.DEFINITION;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const motifs={steady:'M29 26h38v48H29z M39 26v-9h18v9 M25 35h46 M25 66h46 M48 36v29 M38 48l10-10 10 10-10 13z',together:'M17 66h65L69 81H31z M48 17v47 M45 23L22 60h23z M53 29l24 31H53',depth:'M17 32h62v43H17z M17 32l31 25 31-25 M17 75l23-24 M79 75L56 51 M34 23h28',expression:'M48 25v-9 M48 80v-9 M25 48h-9 M80 48h-9 M31 31l-7-7 M72 72l-7-7 M65 31l7-7 M24 72l7-7 M61 48a13 13 0 1 1-26 0 13 13 0 0 1 26 0',space:'M18 69q30-25 60 0 M15 76q12-6 24 0t24 0t18 0 M48 58V27 M48 34q-18-13-25 2 17-2 25 2 M48 34q17-16 25-1-14 1-25 5 M48 28q-8-13-16-7 M48 28q5-15 15-12',pace:'M16 35q12-12 24 0t24 0t18 0 M16 51q12-12 24 0t24 0t18 0 M16 67q12-12 24 0t24 0t18 0',mixed:'M48 15v66 M15 48h66 M25 25l46 46 M25 71l46-46 M48 24l8 16 16 8-16 8-8 16-8-16-16-8 16-8z'};
let storageWarning='',cardStamp=0;
const draft=()=>S.normalizeDraft(storeData.harbor)||S.fresh();
const progress=()=>{const d=draft();return {count:d.answers.filter(a=>a!==null).length,done:d.answers.every(a=>a!==null)};};
const current=()=>H.activeRecord('harbor');
function write(value){storeData.harbor=value;const ok=persist();storageWarning=ok?'':'這次進度尚未成功保存在裝置；離開前請先確認結果已儲存至帳號。';return ok;}
const emblem=(id='mixed')=>`<svg class="story-emblem" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="43"/><path d="${motifs[id]||motifs.mixed}"/></svg>`;
const disclosure='<p class="story-note">心海獸原創關係偏好探索，尚未經信效度驗證，非心理診斷。故事名稱描述這次選擇，不把你固定成一種人。</p>';
const warning=()=>storageWarning?`<p class="th-warning" role="alert">${esc(storageWarning)}</p>`:'';
function start(){
 if(globalThis.MindseaMember?.foreignData){go('member');return;}
 if(storeData.harbor&&!S.normalizeDraft(storeData.harbor)){toast('原本的草稿暫時無法讀取，請先確認或重新開始。');return;}
 const d=draft();H.beginLegacyDraft('harbor');write(d);go('story/play');
}
function restart(){
 modal('<div class="dialog-message"><h2>再寫一封心海書信？</h2><p>這次重新作答會產生另一份紀錄。之前完成的測驗結果會繼續保留。</p><div class="story-actions"><button class="button" id="story-restart-confirm">重新開始</button><button class="button secondary" id="story-restart-cancel">先不要</button></div></div>');
 $('#story-restart-cancel').onclick=closeModal;$('#story-restart-confirm').onclick=()=>{closeModal();H.restart('harbor');write(S.fresh());start();};
}
function intro(){
 const p=progress(),r=current(),invalid=storeData.harbor&&!S.normalizeDraft(storeData.harbor);return `<div class="container story-shell"><section class="story-cover"><div class="story-cover-art"><img src="assets/atelier/xiyu-hero.webp" width="1536" height="1024" alt="汐羽捧著心燈，陪你在窗邊眺望心海" fetchpriority="high"><span class="story-art-caption">汐羽的心海書信</span></div><div class="story-cover-copy"><p class="eyebrow">A LETTER FROM YOUR INNER SEA</p><span class="story-kicker">原創情境測驗・關係互動</span><h1>你會怎麼，<br>把一個人放進心裡？</h1><p class="story-lead">有些人用分享靠近，<br>有些人替彼此留一點空白。</p><p>18 個生活片段，遇見你在乎一個人的方式。</p><div class="story-facts"><span>18 道情境題</span><span>約 4–6 分鐘</span><span>朋友・家人・戀愛皆可</span></div>${warning()}${invalid?'<p class="th-warning" role="alert">原本的草稿暫時無法讀取。可重新開始這份測驗，已完成的歷史紀錄會保留。</p>':''}<div class="story-actions">${p.done&&r?'<a class="button" href="#story/result">回看我的靠岸方式</a><button class="text-button" id="story-retake">重新寫一封</button>':`<button class="button" id="story-start">${p.count?'接著寫（'+p.count+' / 18）':'開始我的靠岸故事'}</button>${p.count||invalid?'<button class="text-button" id="story-retake">重新開始</button>':''}`}</div><p class="story-note">可以先測完再登入收藏；已登入會自動保存結果。</p></div></section><section class="story-invitation"><h2>沒有標準的親近方式。</h2><p>想一位你在意的人，以最近一個月的自己作答。<br>你不需要選最好看的答案，也不用提供對方的名字。</p></section><section class="story-gallery" aria-label="六種靠岸故事">${D.types.map(t=>`<article class="story-type story-tone-${t.id}">${emblem(t.id)}<h3>${esc(t.name)}</h3><p>${esc(t.share)}</p></article>`).join('')}</section>${disclosure}<a class="text-button" href="#tests">回心理測驗收藏館</a></div>`;
}
function quizPage(){
 const d=draft(),i=d.index,q=D.questions[i],count=d.answers.filter(a=>a!==null).length;
 return `<div class="container story-shell story-quiz"><section class="story-quiz-card"><div class="story-quiz-top"><a class="text-button" href="#story/intro">暫停並返回</a><span>汐羽的心海書信</span></div><div class="story-progress" role="progressbar" aria-label="已回答情境題" aria-valuemin="0" aria-valuemax="18" aria-valuenow="${count}"><span style="width:${count/18*100}%"></span></div><p class="story-question-count" data-question="${i+1}">生活片段 ${String(i+1).padStart(2,'0')} / 18 <span>已完成 ${count} 題</span></p><div class="story-question"><fieldset><legend id="story-question-title">${esc(q.text)}</legend><div class="story-choices">${q.options.map((o,j)=>`<label class="story-choice"><input type="radio" name="story-answer" value="${o.value}" ${d.answers[i]===o.value?'checked':''}><span><b aria-hidden="true">${String.fromCharCode(65+j)}</b>${esc(o.text)}</span></label>`).join('')}</div></fieldset>${q.note?`<p class="story-note">${esc(q.note)}</p>`:''}</div><div class="story-actions"><button class="button secondary" id="story-prev" ${i===0?'disabled':''}>上一題</button><button class="button" id="story-next" ${d.answers[i]===null?'disabled':''}>${i===17||count===18?'看見我的靠岸方式':'下一題'}</button></div><button class="text-button" id="story-skip">這題先放一放</button><p class="story-note">選現在比較舒服的方式。可返回修改；未答的題目不會當作零分。</p><p id="story-draft-status" class="story-note" role="status">${esc(storageWarning)}</p></section><aside class="story-keeper"><img src="assets/atelier/xiyu-portrait.webp" width="1122" height="1402" alt="汐羽陪你慢慢回答" loading="lazy"><p>「不用急著成為哪一種人，<br>先聽見自己的聲音就好。」</p></aside></div>`;
}
function details(r){const s=r.result.story;if(!s)return '';return `<section class="story-reading story-tone-${esc(s.id)}"><p class="story-result-tagline">${esc(s.tagline)}</p><h2>你可能喜歡的相處方式</h2><ul>${s.needs.map(n=>`<li>${esc(n)}</li>`).join('')}</ul><div class="story-reading-grid"><section><h2>留一件事，和自己確認</h2><p>${esc(s.watch)}</p></section><section><h2>可以說出口的一句話</h2><blockquote>${esc(s.sentence)}</blockquote></section></div><section class="story-practice"><h2>把理解帶回日常（選做）</h2><p>${esc(s.practice)}</p></section></section>`;}
function spectrum(r){return `<section class="story-spectrum"><h2>這次的六面心海</h2><p class="story-note">每個方向三題，平均 0–3；不是能力、心理健康程度或配對率。</p><div class="story-spectrum-grid">${r.result.dimensions.map(d=>`<div class="story-meter"><div><strong>${esc(d.label)}</strong><span>${(d.raw/d.divisor).toFixed(1)} / 3</span></div><div class="story-track" role="progressbar" aria-label="${esc(d.label)}" aria-valuemin="0" aria-valuemax="9" aria-valuenow="${d.raw}"><i style="width:${d.raw/9*100}%"></i></div></div>`).join('')}</div><details><summary>這份故事怎麼產生？</summary><p>每道情境有自己的偏好分值，每個方向三題相加。分數較高的方向作為這次故事的閱讀入口，六個方向都會保留。同分會一起呈現；全部相同時顯示「複調心海」。沒有稀有度、人口排名或關係成功率。</p></details></section>`;}
function resultPage(){
 const r=current();if(!r)return `<div class="container story-shell"><h1>這封書信，還有幾段空白。</h1><p>答完十八個生活片段後，就能看見這次的靠岸方式。</p><div class="story-actions"><button class="button" id="story-start">繼續我的故事</button><a class="button secondary" href="#self-map/tests">查看以前的測驗紀錄</a></div></div>`;
 const s=r.result.story;return `<div class="container story-shell story-result story-tone-${esc(s.id)}"><a class="text-button" href="#tests">回心理測驗</a><section class="story-result-cover"><div><p class="eyebrow">YOUR WAY TO COME CLOSER</p><span class="story-kicker">這次的靠岸方式${r.result.matches.length>1?'・同分並列':''}</span>${emblem(s.id)}<h1>${esc(r.result.title)}</h1><p class="story-lead">${esc(s.share)}</p><p>${esc(r.result.summary)}</p></div><img src="assets/atelier/xiyu-portrait.webp" width="1122" height="1402" alt="汐羽陪你回看這次的心海書信"></section><div class="story-actions"><button class="button" id="story-share">製作我的分享卡</button><a class="button secondary" href="#test-record/${r.id}">回看這份測驗紀錄</a></div>${warning()}<p id="record-save-status" class="story-note" role="status">${esc(globalThis.MindseaCloud?.state?.().message||'這次的結果已留在測驗紀錄。')}</p>${!globalThis.MindseaCloud?.state?.().signedIn?'<p class="story-note"><a href="#member">登入收藏這次結果</a>，之後用同一帳號回看。</p>':''}${spectrum(r)}${details(r)}${disclosure}<div class="story-actions"><button class="button secondary" id="story-retake">再寫一封心海書信</button><a class="text-button" href="#self-map/tests">我的測驗紀錄</a></div></div>`;
}
function finish(){
 const d=draft(),missing=d.answers.findIndex(a=>a===null);if(missing>=0){d.index=missing;write(d);toast('還有 '+d.answers.filter(a=>a===null).length+' 個片段未回答，先回到這一題。');render();return;}
 const ok=H.completeStory(d.answers),r=current();if(!r){toast(H.lastMessage||'結果尚未產生，答案已保留。');return;}if(!ok)storageWarning=H.lastMessage;go('story/result');
}
function bind(){
 $('#story-start')?.addEventListener('click',start);$('#story-retake')?.addEventListener('click',restart);$('#story-share')?.addEventListener('click',()=>share(current()));
 document.querySelectorAll('input[name="story-answer"]').forEach(n=>n.addEventListener('change',()=>{if(globalThis.MindseaMember?.foreignData){go('member');return;}const d=draft();d.answers[d.index]=Number(n.value);write(d);const count=d.answers.filter(a=>a!==null).length,label=app.querySelector('.story-question-count span');if(label)label.textContent='已完成 '+count+' 題';$('#story-next').disabled=false;if(d.answers.every(a=>a!==null))$('#story-next').textContent='看見我的靠岸方式';const track=app.querySelector('.story-progress');track?.setAttribute('aria-valuenow',String(d.answers.filter(a=>a!==null).length));const fill=track?.querySelector('span');if(fill)fill.style.width=d.answers.filter(a=>a!==null).length/18*100+'%';$('#story-draft-status').textContent=storageWarning;}));
 $('#story-prev')?.addEventListener('click',()=>{const d=draft();if(d.index>0){d.index--;write(d);render();}});
 $('#story-next')?.addEventListener('click',()=>{const d=draft();if(d.answers[d.index]===null)return;if(d.index===17||d.answers.every(a=>a!==null)){finish();return;}d.index++;write(d);render();});
 $('#story-skip')?.addEventListener('click',()=>{const d=draft();if(d.index<17){d.index++;write(d);render();}else finish();});
}
function wrapText(ctx,text,x,y,width,lineHeight){let line='';for(const c of String(text)){if(c==='\n'||ctx.measureText(line+c).width>width){ctx.fillText(line,x,y);y+=lineHeight;line=c==='\n'?'':c;}else line+=c;}if(line){ctx.fillText(line,x,y);y+=lineHeight;}return y;}
async function paintCard(canvas,r,stamp){
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('圖片畫布暫時無法使用。');
 const img=await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('插畫暫時無法讀取。'));image.src='assets/atelier/xiyu-hero.webp';});
 if(stamp!==cardStamp||$('#story-card')!==canvas)return null;
 ctx.fillStyle='#fcf7ef';ctx.fillRect(0,0,1080,1440);ctx.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,0,0,1080,650);
 const veil=ctx.createLinearGradient(0,450,0,690);veil.addColorStop(0,'rgba(252,247,239,0)');veil.addColorStop(1,'#fcf7ef');ctx.fillStyle=veil;ctx.fillRect(0,450,1080,260);
 ctx.strokeStyle='#bda36a';ctx.lineWidth=3;ctx.strokeRect(32,32,1016,1376);ctx.lineWidth=1;ctx.strokeRect(44,44,992,1352);
 ctx.fillStyle='#766680';ctx.font='28px serif';ctx.textAlign='center';ctx.fillText('心海獸・我的靠岸書信',540,700);
 ctx.fillStyle='#4b435b';ctx.font=(r.result.title.length>22?'44':'58')+'px serif';let y=wrapText(ctx,r.result.title,540,800,900,76);
 ctx.font='32px serif';y=wrapText(ctx,r.result.story.share,540,y+18,850,52);
 ctx.font='25px sans-serif';ctx.fillStyle='#746d7b';y=wrapText(ctx,'你會怎麼，把一個人放進心裡？',540,Math.max(y+48,1070),850,42);
 ctx.font='23px sans-serif';ctx.fillText('18 個生活片段，遇見你的靠近方式',540,y+5);ctx.font='20px sans-serif';ctx.fillText('原創自我探索・非心理診斷',540,1285);ctx.fillText(r.questionnaireVersion+' / '+r.scoringVersion,540,1320);
 return await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
}
function share(record){
 if(!record?.result?.story)return;const r=JSON.parse(JSON.stringify(record)),stamp=++cardStamp;
 modal(`<div class="story-share"><p class="eyebrow">A LITTLE PIECE OF YOUR SEA</p><h2>帶走這次的心海</h2><canvas id="story-card" width="1080" height="1440" aria-label="${esc(r.result.title)}的結果分享卡"></canvas><p id="story-card-status" class="story-note" role="status">正在準備分享卡…</p><div class="story-actions"><button class="button" id="story-download" disabled>下載結果圖 PNG</button><button class="button secondary" id="story-share-image" disabled>分享結果圖片</button><button class="button secondary" id="story-copy-link">複製測驗連結</button></div><label class="story-share-choice"><input type="checkbox" id="story-include-result">分享文字包含這次的結果（不含逐題答案）</label><button class="text-button" id="story-share-text">分享或複製文字</button><p class="story-note">圖片含這次的故事結果。預設分享文字只有測驗邀請；不含 Email、帳號或私人紀錄網址。目前為私人預覽，朋友需有網站存取權。</p></div>`);
 const url=location.origin+location.pathname+'#story/intro';let blob=null;
 $('#story-copy-link').onclick=()=>void copyText(url);
 $('#story-share-text').onclick=async()=>{const include=$('#story-include-result').checked,text=(include?'我這次的靠岸方式是「'+r.result.title+'」。\n'+r.result.story.share+'\n':'')+'一起測看看：你會怎麼，把一個人放進心裡？';try{if(navigator.share)await navigator.share({title:D.title,text,url});else await copyText(text+'\n'+url);}catch(e){if(e.name!=='AbortError')toast('分享未完成，可以先複製測驗連結。');}};
 const download=()=>{if(!blob)return;const imageUrl=URL.createObjectURL(blob),a=document.createElement('a');a.href=imageUrl;a.download='Heartsea-Harbor-'+r.id+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(imageUrl),1000);};
 $('#story-download').onclick=download;$('#story-share-image').onclick=async()=>{if(!blob)return;try{const file=new File([blob],'Heartsea-Harbor.png',{type:'image/png'});if(navigator.canShare?.({files:[file]})&&navigator.share)await navigator.share({files:[file],title:D.title});else{download();toast('圖片已下載，可以從相簿分享給朋友。');}}catch(e){if(e.name!=='AbortError')toast('圖片分享未完成，可以改用下載圖片。');}};
 void paintCard($('#story-card'),r,stamp).then(value=>{if(stamp!==cardStamp)return;if(!value)throw Error('分享卡暫時無法產生。');blob=value;$('#story-card-status').textContent='圖片已準備好，可下載、分享或長按預覽圖。';$('#story-download').disabled=false;$('#story-share-image').disabled=false;const preview=document.createElement('img');preview.src=URL.createObjectURL(blob);preview.alt=r.result.title+'分享卡預覽';preview.className='story-card-preview';$('#story-card').replaceWith(preview);setTimeout(()=>URL.revokeObjectURL(preview.src),300000);}).catch(e=>{if(stamp===cardStamp&&$('#story-card-status'))$('#story-card-status').textContent=e.message+' 可以先複製測驗連結。';});
}
globalThis.MindseaStoryUI={progress,share,details,paintCard};
const previous=render;
render=function(){
 let [page,param]=location.hash.slice(1).split('/');
 if(param==='harbor'&&['intro','play','result','analysis','share'].includes(page)){history.replaceState(null,'','#story/'+(page==='intro'?'intro':page==='play'?'play':'result'));page='story';param=location.hash.split('/')[1];}
 if(page!=='story'){previous();if(page==='test-record'){const id=location.hash.split('/')[1],r=H.records().find(x=>x.id===id);if(r?.result.story){app.querySelector('.th-result')?.insertAdjacentHTML('afterend',details(r));app.querySelector('.th-practice')?.remove();}}return;}
 if(globalThis.MindseaMember?.foreignData){history.replaceState(null,'','#member');render();return;}
 canvasVersion++;activeCanvas=null;$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');if($('#modal').open)closeModal();
 if(!['intro','play','result'].includes(param))param='intro';
 app.innerHTML=param==='play'?quizPage():param==='result'?resultPage():intro();document.title=D.title+'｜心海獸';document.body.dataset.atelierPage='story';
 document.querySelectorAll('[data-nav]').forEach(n=>{const active=n.dataset.nav==='tests';n.classList.toggle('active',active);if(active)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');});
 document.querySelectorAll('.collection-mobile-nav a').forEach(n=>{if(n.getAttribute('href')==='#tests')n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');});
 bind();window.scrollTo({top:0,behavior:'instant'});app.focus({preventScroll:true});
};
window.addEventListener('mindsea-auth-change',()=>{cardStamp++;if($('#modal').open&&document.querySelector('.story-share'))closeModal();});render();
})();

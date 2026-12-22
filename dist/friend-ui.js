(function(){
'use strict';
const F=globalThis.MindseaFriend,C=globalThis.MindseaCloud,A=globalThis.MindseaAuth;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=v=>new Intl.DateTimeFormat('zh-TW',{dateStyle:'medium',timeZone:'Asia/Taipei'}).format(new Date(v));
const DISCLAIMER='命中比例只代表這次猜中多少題，不衡量友情、感情契合度、人格或心理健康。';
const RETURN_KEY='heartsea-friend-return-v1';
let epoch=0,invitation=null,invitationAccount='',loading='',error='',busy=false,lastView='';
const available=()=>globalThis.MindseaCollection?.friendshipVisible===true;
const account=()=>C.state();
const path=()=>location.hash.slice(1);
const ready=()=>account().signedIn&&globalThis.MindseaMember?.localAccountMatches&&!globalThis.MindseaMember?.foreignData;
const freshDrafts=()=>state('friendship');
function save(){if(!ready())throw Error('請先確認這台裝置的帳號資料，再保存草稿。');if(!persist())toast('目前裝置無法保存草稿，離開前請先完成或保留目前畫面。');}
function shell(html){return `<div class="container friend-shell">${html}</div>`;}
function note(){return error?`<p class="friend-error" role="alert">${esc(error)}</p>`:'';}
function login(){return `<div class="friend-gate"><h2>登入後，開始這段朋友探索</h2><p>建立邀請和完成猜題後，結果都會留在你的測驗紀錄。</p><a class="button" href="#member" data-friend-login>登入帳號</a><p class="friend-note">網站目前為私人預覽，朋友也需要有網站存取權。</p></div>`;}
function gate(){
 const s=account();
 if(s.checking)return '<p class="friend-note" role="status">正在確認帳號，請稍候…</p>';
 if(!s.signedIn)return login();
 if(!ready())return '<div class="friend-gate"><h2>先接續這個帳號的資料</h2><p>請到帳號頁完成載入或確認裝置資料歸屬，原本內容會保留。</p><a class="button secondary" href="#member">前往帳號設定</a></div>';
 if(!s.recording)return '<div class="friend-gate"><h2>帳號記錄目前已暫停</h2><p>重新開始記錄後，就能建立或完成心海默契。</p><a class="button secondary" href="#member">前往帳號設定</a></div>';
 return '';
}
async function call(endpoint,options={}){
 const stamp=epoch,userId=account().userId;if(!userId)throw Error('請先登入。');
 const headers=await A.headers();if(stamp!==epoch||userId!==account().userId)throw Object.assign(Error('帳號已改變。'),{stale:true});
 const response=await fetch('/api/friend/'+endpoint,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(30000),...options,headers:{'Content-Type':'application/json','X-Mindsea-Account':userId,...headers}});
 let data;try{data=await response.json();}catch{throw Error('連線暫時中斷，請保留草稿後再試。');}
 if(stamp!==epoch||userId!==account().userId)throw Object.assign(Error('帳號已改變。'),{stale:true});
 if(!response.ok)throw Object.assign(Error(data.error||'邀請暫時無法讀取，請稍後再試。'),{status:response.status});return {data,userId};
}
async function run(action){if(busy)return;busy=true;error='';const stamp=epoch;render();try{await action();}catch(e){if(!e.stale&&stamp===epoch)error=(e.name==='TimeoutError'?'尚未確認保存結果，草稿已保留；可以重新送出。':e.message);}finally{if(stamp===epoch){busy=false;render();}}}
function intro(){return shell(`<section class="friend-cover"><img src="assets/atelier/friendship-cover.webp" width="1734" height="907" alt="心海默契：你有多懂我的心海？" fetchpriority="high"><div class="friend-cover-copy"><p class="eyebrow">A LITTLE INVITATION TO KNOW YOU</p><h1>把日常的小偏好，<br>交給朋友來猜。</h1><p>先選自己的答案，再把邀請分享給朋友。猜中的地方是一點熟悉，不同的地方也能開啟新的聊天。</p><div class="friend-steps"><p><strong>選出你的偏好</strong><span>12 道二選一題；至少選 6 題，其他可以略過。</span></p><p><strong>分享一封邀請</strong><span>連結有效 30 天；朋友登入並答完後才會看見答案。</span></p><p><strong>把故事留在紀錄</strong><span>自己的邀請與猜題結果，都能在原本的測驗紀錄回看。</span></p></div><p class="friend-note">這是原創朋友遊戲，非心理量表。${DISCLAIMER}</p>${gate()||'<div class="friend-actions"><a class="button" href="#friend/create">建立我的邀請</a><a class="text-button" href="#self-map/tests">查看我的紀錄</a></div>'}</div></section>`);}
function hostDraft(){const d=freshDrafts();if(!d.host){d.host=F.blank();save();}return d.host;}
function guessDraft(token){const d=freshDrafts();if(!d.guests[token]){if(Object.keys(d.guests).length>=10)throw Error('目前已有十份未完成的朋友草稿，請先完成其中一份。');d.guests[token]=F.blank();save();}return d.guests[token];}
function quiz(role,token){
 const blocked=gate();if(blocked)return shell(blocked);
 const host=role==='host',questions=host?F.QUESTIONS:invitation.questions,draft=host?hostDraft():guessDraft(token),index=Math.min(draft.index,questions.length-1),q=questions[index],sourceIndex=F.QUESTIONS.findIndex(v=>v.id===q.id),value=draft.answers[sourceIndex],count=questions.filter(q=>draft.answers[F.QUESTIONS.findIndex(v=>v.id===q.id)]!==null).length;
 return shell(`<a class="text-button" href="#friend/${host?'intro':'invite/'+token}">回${host?'測驗說明':'邀請說明'}</a><section class="quiz-panel friend-quiz-panel"><div class="quiz-top"><span class="question-meta">第 ${index+1}／${questions.length} 題</span><span>${host?'選自己的偏好':'猜猜朋友會怎麼選'}</span></div><div class="progress-track"><div class="progress-fill" style="width:${count/questions.length*100}%"></div></div><p class="friend-topic">${esc(F.THEMES[q.options[0].dimension])}</p><h1 id="friend-question-title">${esc(q.text)}</h1><fieldset class="friend-options" aria-labelledby="friend-question-title"><legend class="sr-only">${host?'選出比較貼近自己的答案':'猜朋友的選擇'}</legend>${q.options.map(o=>`<label class="answer"><input type="radio" id="friend-answer-${o.value}" name="friend-answer" value="${o.value}" ${value===o.value?'checked':''} ${busy?'disabled':''}><span>${esc(o.label)}</span></label>`).join('')}</fieldset><p id="friend-progress-note" class="friend-note" role="status">已選 ${count} 題${host?' · 至少選 6 題即可建立邀請':' · 完成全部題目後才計算結果'}</p>${note()}<div class="friend-actions quiz-actions"><button class="button secondary" id="friend-prev" ${index===0||busy?'disabled':''}>上一題</button><button class="button" id="friend-next" ${value===null||busy?'disabled':''}>${index===questions.length-1?(host?'確認邀請內容':'完成猜題'):'下一題'}</button>${host?`<button class="text-button" id="friend-skip" ${busy?'disabled':''}>${index===questions.length-1?'略過並確認':'略過這題'}</button>`:''}</div><p class="friend-note">${host?'只選願意讓朋友看見的偏好；兩邊都不適合也可以略過。':'這次沒有標準的「好答案」，只是在猜朋友當下的偏好。'}</p></section>`);
}
function review(){
 const blocked=gate();if(blocked)return shell(blocked);
 const d=hostDraft();let selected;try{selected=F.select(d.answers);}catch{return shell(`<section class="friend-gate"><h1>再選幾個小偏好，就能寄出邀請。</h1><p>目前選了 ${d.answers.filter(v=>v!==null).length} 題，至少需要 6 題。沒有選擇的題目不會放進邀請。</p><a class="button" href="#friend/create">回去選答案</a></section>`);}
 return shell(`<section class="panel friend-review"><p class="eyebrow">YOUR LETTER IS ALMOST READY</p><h1>這 ${selected.questions.length} 題，要邀朋友來猜嗎？</h1><p>建立後會把這份邀請保存在你的帳號。持有連結且有網站存取權的人，登入並完成作答後，就能看見你分享的答案。</p><p>答案建立後不直接修改；想換個時刻的偏好，可以再建立一封。刪除這份邀請紀錄會撤銷連結，朋友已保存的結果仍由對方管理。</p><details class="friend-details"><summary>確認我選了哪些題目</summary><ol>${selected.questions.map((q,i)=>`<li><h2>${esc(q.text)}</h2><p>${esc(q.options.find(o=>o.value===selected.answers[i]).label)}</p></li>`).join('')}</ol></details>${note()}<div class="friend-actions"><button class="button" id="friend-publish" ${busy?'disabled':''}>${busy?'正在建立邀請…':'建立分享邀請'}</button><a class="text-button" href="#friend/create">回去調整</a></div><p class="friend-note">連結有效 30 天。${DISCLAIMER}</p></section>`);
}
function invitePage(token){
 const blocked=gate();if(blocked)return shell(blocked);
 if(!F.isToken(token))return shell('<h1>邀請連結不完整</h1><p>請朋友重新分享完整連結。</p><a class="button secondary" href="#friend/intro">認識心海默契</a>');
 if(!invitation||invitation.token!==token||invitationAccount!==account().userId)return shell(`<h1>正在打開這封邀請…</h1>${note()}${error?'<button class="button secondary" id="friend-retry">再讀取一次</button>':''}`);
 if(invitation.isOwner)return shell(`<section class="friend-gate"><h1>這是你建立的心海邀請</h1><p>先把連結分享給朋友，讓他們來猜猜你會怎麼選。</p><a class="button" href="#test-record/${esc(invitation.ownerRecordId)}">查看我的邀請紀錄</a></section>`);
 if(invitation.previous)return historyDetail(invitation.previous);
 return shell(`<section class="friend-cover"><img src="assets/atelier/friendship-cover.webp" alt="一封心海默契邀請" width="1734" height="907"><div class="friend-cover-copy"><p class="eyebrow">A LETTER FROM YOUR FRIEND</p><h1>朋友的心海裡，<br>藏著哪些小偏好？</h1><p>這封邀請選了 ${invitation.questions.length} 題。每題猜一個答案，全部答完後再一起看差異。每個帳號對同一封邀請保留一份結果，送出後不能改答案。</p><p class="friend-note">邀請有效至 ${time(invitation.expiresAt)}。${DISCLAIMER}</p><div class="friend-actions"><a class="button" href="#friend/play/${token}">開始猜朋友的選擇</a></div></div></section>`);
}
async function loadInvite(token,force=false){
 if(!ready()||!account().recording||!F.isToken(token)||loading===token||!force&&invitation?.token===token&&invitationAccount===account().userId)return;
 const stamp=epoch;loading=token;error='';
 try{const {data,userId}=await call('invites/'+token);if(stamp!==epoch)return;invitation=data;invitationAccount=userId;if(data.previous){C.accept(data.previous,data.serverId,userId);if(['friend/invite/'+token,'friend/play/'+token].includes(path()))go('test-record/'+data.previous.id);}}
 catch(e){if(!e.stale&&stamp===epoch)error=e.message;}
 finally{if(stamp===epoch){loading='';render();}}
}
function historyDetail(r){
 const enabled=available(),host=r.friend.role==='host',comp=host?null:F.compare(r.questions,r.friend.referenceAnswers,r.answers);
 return shell(`<a class="text-button" href="#self-map/tests">回測驗紀錄</a><p class="friend-note">${time(r.completedAt)}</p><section class="friend-result"><p class="eyebrow">HEARTSEA FRIENDSHIP</p><h1>${esc(r.result.title)}</h1><p>${esc(r.result.summary)}</p>${host?`<p>邀請有效至 ${time(r.friend.expiresAt)}；連結失效後，這份紀錄仍可回看。</p>${enabled?'<div class="friend-actions"><button class="button" id="friend-share-invite">分享這封邀請</button></div>':''}`:`<p class="friend-hit"><strong>${comp.correct}<span>／${comp.total} 題</span></strong><span>這次命中 ${comp.percent}%</span></p><p class="friend-note">${DISCLAIMER}</p>`}</section>${host?'':`<section class="friend-comparison"><h2>從這些小差異開始聊聊</h2><ol>${r.questions.map((q,i)=>`<li><span class="friend-match ${r.answers[i]===r.friend.referenceAnswers[i]?'is-match':''}">${r.answers[i]===r.friend.referenceAnswers[i]?'猜中了':'新的發現'}</span><h3>${esc(q.text)}</h3><p><strong>我的猜測</strong>　${esc(q.options.find(o=>o.value===r.answers[i]).label)}</p><p><strong>朋友的選擇</strong>　${esc(q.options.find(o=>o.value===r.friend.referenceAnswers[i]).label)}</p></li>`).join('')}</ol><p>${esc(r.result.tip)}</p></section>`}<details class="friend-details"><summary>${host?'我分享的題目與選擇':'保存與版本資訊'}</summary>${host?`<ol>${r.questions.map((q,i)=>`<li><h3>${esc(q.text)}</h3><p>${esc(q.options.find(o=>o.value===r.answers[i]).label)}</p></li>`).join('')}</ol>`:''}<p>題庫版本：${esc(r.questionnaireVersion)} · 計分版本：${esc(r.scoringVersion)}</p></details><div class="th-detail-actions friend-actions"><button class="button secondary" id="export-one-record" data-id="${esc(r.id)}">匯出這份紀錄</button>${enabled?`<a class="button secondary" href="#friend/create">建立${host?'另一封':'自己的'}邀請</a>`:''}<button class="text-button" id="delete-test-record" data-id="${esc(r.id)}">${host?'刪除紀錄並撤銷邀請':'刪除這份結果'}</button></div><p class="friend-note">${host?'撤銷後不能再開啟連結；朋友已保存的結果仍由對方管理。':'這份結果只屬於目前帳號，沒有公開排行榜。'}完整匯出包含分享答案與邀請代碼，請自行保管；交給 AI 時可選擇只匯出結果。</p>`);
}
function bindQuiz(role,token){
 const host=role==='host',questions=host?F.QUESTIONS:invitation.questions,d=host?hostDraft():guessDraft(token),i=Math.min(d.index,questions.length-1),sourceIndex=F.QUESTIONS.findIndex(q=>q.id===questions[i].id);
 document.querySelectorAll('input[name="friend-answer"]').forEach(n=>n.addEventListener('change',()=>{d.answers[sourceIndex]=Number(n.value);save();$('#friend-next').disabled=false;$('#friend-progress-note').textContent='已選 '+questions.filter(q=>d.answers[F.QUESTIONS.findIndex(v=>v.id===q.id)]!==null).length+' 題';const bar=app.querySelector('.progress-fill');if(bar)bar.style.width=questions.filter(q=>d.answers[F.QUESTIONS.findIndex(v=>v.id===q.id)]!==null).length/questions.length*100+'%';}));
 const move=delta=>{d.index=Math.min(questions.length-1,Math.max(0,i+delta));save();error='';render();};
 $('#friend-prev').onclick=()=>move(-1);
 $('#friend-skip')?.addEventListener('click',()=>{d.answers[sourceIndex]=null;save();if(i===questions.length-1)go('friend/review');else move(1);});
 $('#friend-next').onclick=()=>{if(d.answers[sourceIndex]===null)return;if(i<questions.length-1)move(1);else if(host)go('friend/review');else void run(async()=>{
  const answers=questions.map(q=>d.answers[F.QUESTIONS.findIndex(v=>v.id===q.id)]),{data,userId}=await call('invites/'+token+'/guess',{method:'POST',body:JSON.stringify({questionnaireVersion:F.VERSION,answers})});
  C.accept(data.record,data.serverId,userId);delete freshDrafts().guests[token];save();invitation=null;go('test-record/'+data.record.id);
 });};
}
function bind(){
 document.querySelectorAll('[data-friend-login]').forEach(n=>n.addEventListener('click',()=>{try{sessionStorage.setItem(RETURN_KEY,path());}catch{}}));
 $('#friend-retry')?.addEventListener('click',()=>void loadInvite(path().split('/')[2],true));
 $('#friend-publish')?.addEventListener('click',()=>void run(async()=>{
  const d=hostDraft(),{data,userId}=await call('invites',{method:'POST',body:JSON.stringify({clientId:d.id,questionnaireVersion:F.VERSION,answers:d.answers})});
  C.accept(data.record,data.serverId,userId);freshDrafts().host=null;save();go('test-record/'+data.record.id);
 }));
 const [page,action,token]=path().split('/');
 if(page==='friend'&&(action==='create'||action==='play')&&ready()&&account().recording&&(!token||invitation?.token===token&&!invitation.isOwner&&!invitation.previous))bindQuiz(action==='create'?'host':'guest',token);
}
async function share(r){
 if(!available()){toast('心海默契目前暫時隱藏，既有紀錄仍可回看。');return;}
 if(!F.normalizeRecord(r))return;
 try{await call('invites/'+r.friend.token);}catch(e){toast(e.message);return;}
 modal(`<div class="collection-export"><h2>${r.friend.role==='host'?'分享這封心海邀請':'分享這次的小發現'}</h2><p>連結有效至 ${time(r.friend.expiresAt)}。朋友需有網站存取權並登入，答完後才會看到分享的答案。</p>${r.friend.role==='guest'?'<label class="collection-export-row"><input type="checkbox" id="friend-include-result"><span>在分享文字中附上這次猜中的題數（不附逐題答案）</span></label>':''}<div class="friend-actions"><button class="button" id="friend-share-send">分享或複製邀請</button><button class="button secondary" id="friend-download">下載邀請封面</button></div><p class="friend-note">分享網址不含帳號 Email 或逐題答案。持有連結的人可登入挑戰，請只分享給願意讓他了解偏好的人。</p></div>`);
 $('#friend-share-send').onclick=async()=>{const url=F.url(location.origin,location.pathname,r.friend.token),include=$('#friend-include-result')?.checked,comp=include?F.compare(r.questions,r.friend.referenceAnswers,r.answers):null,text=(include?'我這次猜中 '+comp.correct+'／'+comp.total+' 題。':'一起來玩心海默契，猜猜日常的小偏好。')+' 這是朋友遊戲，不是友情或心理健康的測量。網站目前為私人預覽，需有存取權並登入。';try{if(navigator.share)await navigator.share({title:'心海默契',text,url});else await copyText(text+'\n'+url);}catch(e){if(e.name!=='AbortError')toast('分享未完成，可以稍後再試。');}};
 $('#friend-download').onclick=async()=>{try{const image=new Image();image.src='assets/atelier/friendship-cover.webp';await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;canvas.getContext('2d').drawImage(image,0,0);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error();const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Heartsea-Friendship.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{toast('封面暫時無法下載，請稍後再試。');}};
}
globalThis.MindseaFriendUI={historyDetail,share};
const previous=render;
render=function(){
 const [page,action,token]=path().split('/');
 if(page==='friend'&&!available()){lastView='';history.replaceState(null,'','#tests');previous();return;}
 if(page!=='friend'){
  lastView='';previous();
  if(page==='test-record'){$('#friend-share-invite')?.addEventListener('click',()=>{const r=globalThis.MindseaHistoryUI.records().find(v=>v.id===action);if(r)void share(r);});}
  return;
 }
 if(globalThis.MindseaMember?.foreignData){go('member');return;}
 canvasVersion++;activeCanvas=null;$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');if($('#modal').open)closeModal();document.body.dataset.atelierPage='friend';document.title='心海默契｜心海獸';
 try{
  let html;if(action==='intro'||!action)html=intro();else if(action==='create')html=quiz('host');else if(action==='review')html=review();else if(['invite','play'].includes(action)){
   if(invitation?.token===token&&invitationAccount===account().userId&&action==='play'&&!invitation.isOwner&&!invitation.previous)html=quiz('guest',token);else html=invitePage(token);
  }else html=shell('<h1>找不到這個探索頁面</h1><a class="button secondary" href="#friend/intro">回心海默契</a>');
  app.innerHTML=html;bind();
 }catch(e){app.innerHTML=shell(`<h1>先保留目前的探索</h1><p>${esc(e.message)}</p><a class="button secondary" href="#self-map/tests">回測驗紀錄</a>`);}
 document.querySelectorAll('[data-nav]').forEach(n=>{const current=n.dataset.nav==='tests';n.classList.toggle('active',current);if(current)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');});
 document.querySelectorAll('.collection-mobile-nav a').forEach(n=>{if(n.getAttribute('href')==='#tests')n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');});
 const view=path()+'|'+(app.querySelector('.friend-quiz-panel .question-meta')?.textContent||'');
 if(view!==lastView)window.scrollTo?.({top:0,behavior:'instant'});lastView=view;
 app.focus({preventScroll:true});
 if(['invite','play'].includes(action)&&!error)void loadInvite(token);
};
function resume(){
 let route;try{route=sessionStorage.getItem(RETURN_KEY);}catch{}
 if(!available()){if(route)try{sessionStorage.removeItem(RETURN_KEY);}catch{}if(path().startsWith('friend/'))render();return;}
 if(ready()&&path()==='member'&&route&&/^friend\/(intro|create|review|(?:invite|play)\/[a-f0-9-]{36})$/.test(route)){try{sessionStorage.removeItem(RETURN_KEY);}catch{}go(route);return;}
 if(path().startsWith('friend/'))render();
}
window.addEventListener('mindsea-auth-change',()=>{++epoch;invitation=null;invitationAccount='';loading='';error='';busy=false;if(path().startsWith('friend/'))render();});
window.addEventListener('mindsea-member-ready',resume);
window.addEventListener('mindsea-records-change',resume);
window.addEventListener('online',()=>{if(path().startsWith('friend/')){error='';render();}});
render();
})();

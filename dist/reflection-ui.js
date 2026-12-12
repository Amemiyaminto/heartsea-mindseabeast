(function(){
  'use strict';
  const R=globalThis.MindseaReflection,KEY='mindsea-reflection-v1';
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let data=R.fresh(),saveFailed=false,readFailed=false;
  try{const raw=localStorage.getItem(KEY);if(raw){const restored=R.normalize(JSON.parse(raw));if(restored)data=restored;else readFailed=true;}}catch{readFailed=true;}
  const id=()=>globalThis.crypto?.randomUUID?.()||'note-'+Date.now()+'-'+Math.random().toString(36).slice(2,10);
  const date=value=>new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(value));
  const routeParts=()=>location.hash.slice(1).split('/');
  const notice=()=>readFailed?'<p class="r-save-notice" role="status">先前的整理資料暫時無法讀取。你仍可繼續使用；離開前可以匯出目前這份整理。</p>':'';
  function save(){try{localStorage.setItem(KEY,JSON.stringify(data));globalThis.MindseaMember?.changed();saveFailed=false;readFailed=false;}catch{saveFailed=true;}status();return !saveFailed;}
  function status(){const element=$('#reflection-save-status');if(!element)return;element.textContent=saveFailed?'瀏覽器暫時無法保存。請離開前匯出備份；目前內容仍留在這個頁面。':'已暫存於這個瀏覽器，可以稍後再回來。';element.classList.toggle('failed',saveFailed);}
  const saveStatus=()=>'<p id="reflection-save-status" class="r-save-status" role="status"></p>';
  function companion(){
    const G=globalThis.MindseaGrowth;let garden=G.fresh();
    try{garden=G.normalize(JSON.parse(localStorage.getItem('mindsea-garden-v3')))||garden;}catch{}
    return `<img src="${asset(G.imageFile(garden.selected,G.visibleForm(garden),garden.gender))}" alt="${G.FAMILIES[garden.selected].name}在這裡陪你慢慢整理">`;
  }
  const topicCards=()=>R.TOPICS.map(t=>`<a class="r-topic-card" href="#reflect-topic/${t.id}"><span>${t.number} / EXPLORE</span>${icon(t.icon)}<h3>${t.title}</h3><p>${t.copy}</p><small>${data.topics[t.id]?'接著整理我的線索':'從三個生活提問開始'} ↗</small></a>`).join('');
  globalThis.MindseaReflectionHome=()=>`<section class="container r-home-section"><div class="section-heading"><div><p class="eyebrow">WHEN YOU FEEL READY</p><h2 class="section-title">有餘裕時，再靠近自己一點</h2><p>不用一次想清楚人生。從一個生活片段，慢慢找到自己的線索。</p></div><a class="text-button" href="#self-map">我的自我地圖 ↗</a></div><div class="r-topic-grid">${topicCards()}</div></section>`;
  function hubContent(){
    const draft=data.draft,saved=data.entries.some(e=>e.id===draft.id),hasDraft=R.hasContent(draft)&&!saved;
    return `${notice()}<section class="r-intro"><div><p class="eyebrow">A LITTLE ROOM FOR YOU</p><h1>自我覺察</h1><p class="r-sub">先看見感受與需要，再選一個日常練習。<br>不用一次想清楚，從此刻的一小塊開始。</p></div><div class="r-intro-art">${companion()}<p>我在這裡，陪你慢慢來。</p></div></section><section class="r-welcome-panel"><h2>${hasDraft?'上次寫到一半的話，也在這裡。':'今天，先照顧眼前的自己。'}</h2><p>辨認感受 → 分開事情與想法 → 看見需要 → 留下一小步。<br>每一欄都可以略過，不用把自己說得很完整。</p><div class="r-home-actions"><a class="button" href="#checkin/${hasDraft?draft.step:0}" ${saved?'data-new-checkin':''}>${hasDraft?'接著整理':'整理此刻心情'} ${icon('arrow')}</a><a class="button secondary" href="#awareness/practices">選一個日常練習</a><a class="text-button" href="#self-map">看看我留下的線索 ↗</a></div><p class="r-small-note">約 3–5 分鐘，也可以只留下一句話。紀錄先保存在這個瀏覽器；登入後會自動備份，可至會員中心查看狀態或暫停。</p></section><div class="r-section-head"><h2>有餘裕時，再慢慢認識自己</h2></div><p class="r-section-sub">從具體經驗出發，看看哪些描述有共鳴，也保留還不確定的地方。</p><div class="r-topic-grid">${topicCards()}</div><p class="r-small-note">心海獸提供自我反思提問與日常練習。測驗與角色故事是探索的線索，對自己的理解也能隨著生活改變。</p>`;
  }
  function hub(){return `<div class="container r-shell">${hubContent()}</div>`;}
  globalThis.MindseaReflectionAwareness={content:hubContent,bind:bindReflection};
  function chips(values,selected,kind){return `<div class="r-chips" role="group" aria-label="${kind==='emotions'?'此刻的感受':'此刻的需要'}，最多選三個">${values.map(v=>`<button type="button" class="r-chip" data-reflection-chip="${kind}" data-value="${v}" aria-pressed="${selected.includes(v)}">${v}</button>`).join('')}</div>`;}
  function field(key,label,help,value,max=600,placeholder='寫一句也可以；還不知道的地方可以先留白。'){
    return `<label class="r-field"><span>${label}</span>${help?`<small>${help}</small>`:''}<textarea data-reflection-field="${key}" maxlength="${max}" rows="3" placeholder="${placeholder}">${esc(value)}</textarea></label>`;
  }
  function steps(current){return `<ol class="r-steps" aria-label="整理進度">${['辨認感受','事情與想法','照顧需要','帶走一小步'].map((label,index)=>`<li class="${index===current?'active':index<current?'done':''}" ${index===current?'aria-current="step"':''}><span>0${index+1}</span>${label}</li>`).join('')}</ol>`;}
  function flowActions(step){return `<div class="r-flow-actions">${step?`<a class="text-button" href="#checkin/${step-1}">← 回上一步</a>`:'<a class="text-button" href="#awareness">先停在這裡</a>'}<a class="button" href="#checkin/${step+1}">${step===2?'看看我的整理':'下一步'} ${icon('arrow')}</a></div><p class="r-small-note">可以留白，也可以隨時停下。已填內容會自動暫存。</p>${saveStatus()}`;}
  function recap(d){
    const value=(label,content)=>`<div><dt>${label}</dt><dd${content?'':' class="r-unanswered"'}>${content?esc(content):'這一欄先留白，之後有想到再補上。'}</dd></div>`;
    return `<dl class="r-recap">${value('此刻，我感覺',d.emotions.join('、')+(d.intensity!==null?`${d.emotions.length?'；':''}感受強度 ${d.intensity} / 10`:''))}${value('我觀察到的事情',d.event)}${value('我腦中浮現的想法',d.thought)}${value('我現在可能需要',d.needs.join('、'))}</dl><div class="r-next-step"><strong>我願意試的一小步</strong><p>${d.action?esc(d.action):'現在先停一停也可以。還沒想好下一步，就先讓這裡留白。'}</p></div>`;
  }
  function checkin(step){
    data.draft.step=step;const d=data.draft;let content='';
    if(step===0)content=`<p class="eyebrow">NOTICE / WITHOUT RUSHING</p><h2>此刻的你，感覺怎麼樣？</h2><p>可以挑一到三個，也可以先不選。情緒一起出現，是很平常的事。</p>${chips(R.EMOTIONS,d.emotions,'emotions')}<div class="r-range"><div class="r-range-top"><label for="reflection-intensity">這份感受有多強烈？</label><output id="reflection-intensity-label" for="reflection-intensity">${d.intensity===null?'還沒選擇':d.intensity+' / 10'}</output></div><input id="reflection-intensity" type="range" min="0" max="10" value="${d.intensity??5}" aria-valuetext="${d.intensity===null?'尚未選擇，可略過':d.intensity+' / 10'}"><div><span>0 · 很輕微</span><span>10 · 非常強烈</span></div><button type="button" class="text-button" id="reflection-clear-intensity">先不標強度</button></div><details class="r-grounding"><summary>現在很亂，想先停一下</summary><p>如果方便，先把腳放穩，看看周圍三樣東西，感受身體被椅子或地板支撐。維持舒服的呼吸，喝一口水。覺得不舒服就停下，也可以直接略過。</p></details>${flowActions(step)}`;
    if(step===1)content=`<p class="eyebrow">UNTANGLE / ONE THING AT A TIME</p><h2>把事情與腦中的聲音，分開放。</h2><p>我們先記下你注意到的事，再看看自己怎麼理解它。暫時不需要找到正確答案。</p>${field('event','發生了什麼事？','試著像攝影機一樣，記下看得到、聽得到的部分。',d.event,600,'例如：今天開會時，我提出想法後，大家繼續討論下一題。')}${field('thought','當時，我腦中冒出什麼想法？','想法很真實地影響感受，也可以先當成一個待了解的解讀。',d.thought,600,'例如：我擔心自己的想法不重要，但還不知道大家當時怎麼想。')}${flowActions(step)}`;
    if(step===2)content=`<p class="eyebrow">CARE / WHAT YOU NEED NOW</p><h2>眼前的你，需要一點什麼？</h2><p>先照顧此刻的需要，再決定要不要處理整件事。可以挑最多三個，也可以先留白。</p>${chips(R.NEEDS,d.needs,'needs')}${field('action','接下來，我願意為自己做的一小步','小到今天做得到就好。休息、求助或晚點再決定，也都是選擇。',d.action,300,'例如：今晚先休息，明天再問同事能不能多說明一下。')}<details class="r-grounding"><summary>還想不到，可以借一個小起點</summary><div class="r-action-ideas">${R.ACTIONS.map((a,i)=>`<button type="button" data-reflection-action="${i}">${a}</button>`).join('')}</div></details>${flowActions(step)}`;
    if(step===3){const saved=data.entries.some(e=>e.id===d.id);content=`<p class="eyebrow">YOUR WORDS / YOUR OWN PACE</p><h2>這是你剛剛留下的整理。</h2><p>下面保留的是你的原話。可以回去修改，也可以只帶走其中一句。</p>${recap(d)}<div class="r-summary-actions"><button class="button" id="save-reflection" ${!R.hasContent(d)?'disabled':''}>${saved?'更新這份整理':'留下一份整理'} ${icon('check')}</button><a class="text-button" href="#checkin/1">回去調整內容</a><a class="text-button" href="#self-map">看看我的自我地圖 ↗</a></div>${!R.hasContent(d)?'<p class="r-small-note">這次還沒有填寫內容，可以先停在這裡，或回去留下一個感受。</p>':''}<p class="r-small-note">先把眼前的一點點看清楚，就已經是一個開始。</p>${saveStatus()}`;}
    return `<div class="container r-shell">${notice()}<a class="text-button r-back" href="#awareness">← 回自我覺察</a>${steps(step)}<div class="r-workspace"><section class="r-card">${content}</section><aside class="r-side">${companion()}<p>不用一次想清楚。<br>我們把一小塊放好就好。</p></aside></div></div>`;
  }
  function topicPage(topic){
    const draft=data.topicDrafts[topic.id]||data.topics[topic.id]||R.blankTopic();
    return `<div class="container r-shell r-topic-form">${notice()}<a class="text-button r-back" href="#awareness">← 回自我覺察</a><p class="eyebrow">${topic.number} / A FEW CLUES ABOUT YOU</p><h1>${topic.title}</h1><p class="r-sub">${topic.copy} 每一欄都能留白，從一個想得起來的片段開始就好。</p><form id="reflection-topic-form" class="r-card" data-topic="${topic.id}">${topic.questions.map((q,i)=>field('answer-'+i,`${i+1}. ${q}`,'',draft.answers[i])).join('')}<div class="r-topic-result"><p class="eyebrow">IN YOUR OWN WORDS</p><h2>我想先記住的線索</h2><p class="r-small-note">看看上面的經驗，用自己的話留下一句目前有共鳴的發現。還不確定也能寫下來。</p>${field('clue','此刻，我發現自己……','',draft.clue,300,topic.example)}${field('action','接下來，我想做一個小實驗','試一次，再觀察感受；不需要立刻做重要的人生決定。',draft.action,300,topic.experiment)}</div>${topic.note?`<p class="r-note-line">${topic.note}</p>`:''}<button type="submit" class="button">留在我的自我地圖 ${icon('arrow')}</button>${topic.link?`<p><a class="text-button" href="#${topic.link}">${topic.linkText} ↗</a></p>`:''}<p class="r-small-note">每個主題保留最近一次整理，之後可以再回來修改。探索文字與測驗結果各自保存。</p>${saveStatus()}</form></div>`;
  }
  function completion(key,entry,kind){return entry.action?`<label class="r-check"><input type="checkbox" data-reflection-done="${key}" data-kind="${kind}" ${entry.actionDone?'checked':''}>${kind==='topic'?'這個小實驗，我試過了':'這個小步驟，我做到了'}</label>`:'';}
  function mapPage(){
    return `<div class="container r-shell">${notice()}<a class="text-button r-back" href="#awareness">← 回自我覺察</a><p class="eyebrow">MY MAP / STILL GROWING</p><h1>慢慢長出來的自我地圖</h1><p class="r-sub">這裡收著你親自留下的經驗、偏好與小實驗。<br>有些地方仍空白，也可以隨著生活重新畫。</p>${saveStatus()}<div class="r-section-head"><h2>我正在認識的自己</h2></div><div class="r-map-grid">${R.TOPICS.map(t=>{const item=data.topics[t.id];return `<article class="r-map-card"><p class="eyebrow">${t.number} / ${t.short}</p><h3>${t.title}</h3>${item?`<p class="r-clue">${esc(item.clue||item.answers.find(a=>a.trim())||'這次先留下一個小實驗。')}</p><p class="caption">${date(item.updatedAt)} · 我自己留下的線索</p>${item.action?`<div class="r-next-step"><strong>我想試試</strong><p>${esc(item.action)}</p></div>${completion(t.id,item,'topic')}`:''}`:`<p class="r-clue">${t.copy}</p>`}<a class="text-button" href="#reflect-topic/${t.id}">${item?'重新看看、補充線索':'從一個片段開始'} ↗</a></article>`;}).join('')}</div><div class="r-section-head"><h2>我走過的心情片段</h2><a class="text-button" href="#checkin/0" data-new-checkin>整理新的片段 ↗</a></div><p class="r-section-sub">保留最近 30 份整理，不需要天天完成，也不計連續天數。</p>${data.entries.length?`<div class="r-history">${data.entries.map(e=>`<details><summary><span>${date(e.createdAt)}</span>${esc(e.emotions.join('、')||'留給自己的一段整理')}</summary>${recap(e)}<div class="r-history-footer">${completion(e.id,e,'entry')}<button type="button" class="text-button" data-reflection-delete="${e.id}">刪除這一份</button></div></details>`).join('')}</div>`:'<div class="r-empty">還沒有留下心情片段。<br>想整理的時候，從一個感受開始就好。</div>'}<section class="r-section-head"><h2>把線索好好收著</h2></section><div class="r-backup-tools"><button type="button" class="button secondary" id="export-reflection">${icon('download')}匯出自我整理備份</button><label class="r-import">匯入自我整理備份<input type="file" id="import-reflection" accept="application/json,.json"></label></div><p class="r-small-note">心情文字與自我地圖只存在這個瀏覽器，沒有跨裝置同步。換手機、換網址或清除資料前，請先匯出備份。這份備份包含私人文字，請存放在你信任的位置；花園養成另有自己的備份。</p><p class="r-small-note"><a class="text-button" href="#privacy">隱私與使用說明 ↗</a></p></div>`;
  }
  function exportData(){const blob=new Blob([JSON.stringify({type:'mindsea-reflection',data},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='MindSea-Reflection-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function confirm(title,copy,label,action){modal(`<div class="dialog-message"><h2>${title}</h2><p>${copy}</p><div class="r-summary-actions"><button type="button" class="button" id="reflection-confirm">${label}</button><button type="button" class="button secondary" id="reflection-cancel">先不要</button></div></div>`);$('#reflection-confirm').onclick=()=>{closeModal();action();};$('#reflection-cancel').onclick=closeModal;}
  function beginNew(event){const saved=data.entries.some(e=>e.id===data.draft.id);if(R.hasContent(data.draft)&&!saved){event.preventDefault();confirm('開始整理新的片段？','目前尚未留下的草稿會被新片段取代。你也可以先回去把草稿留成一份整理。','開始新的整理',()=>{data.draft=R.blankDraft();save();go('checkin/0');});}else{data.draft=R.blankDraft();save();}}
  function bindReflection(){
    document.querySelectorAll('[data-new-checkin]').forEach(button=>button.addEventListener('click',beginNew));
    document.querySelectorAll('[data-reflection-chip]').forEach(button=>button.onclick=()=>{const selected=data.draft[button.dataset.reflectionChip],value=button.dataset.value,index=selected.indexOf(value);if(index>=0)selected.splice(index,1);else if(selected.length<3)selected.push(value);else{return toast('先選最多三個就好，也可以取消一個再換。');}button.setAttribute('aria-pressed',String(selected.includes(value)));save();});
    $('#reflection-intensity')?.addEventListener('input',event=>{data.draft.intensity=Number(event.target.value);$('#reflection-intensity-label').textContent=data.draft.intensity+' / 10';event.target.setAttribute('aria-valuetext',data.draft.intensity+' / 10');save();});
    $('#reflection-clear-intensity')?.addEventListener('click',()=>{data.draft.intensity=null;$('#reflection-intensity-label').textContent='還沒選擇';$('#reflection-intensity').setAttribute('aria-valuetext','尚未選擇，可略過');save();});
    document.querySelectorAll('[data-reflection-field]').forEach(element=>element.addEventListener('input',()=>{const form=$('#reflection-topic-form');if(form){const key=form.dataset.topic,draft=data.topicDrafts[key]||data.topics[key]||R.blankTopic();data.topicDrafts[key]={answers:[...draft.answers],clue:draft.clue,action:draft.action};const name=element.dataset.reflectionField;if(name.startsWith('answer-'))data.topicDrafts[key].answers[Number(name.slice(7))]=element.value;else data.topicDrafts[key][name]=element.value;}else data.draft[element.dataset.reflectionField]=element.value;save();}));
    document.querySelectorAll('[data-reflection-action]').forEach(button=>button.onclick=()=>{data.draft.action=R.ACTIONS[Number(button.dataset.reflectionAction)];document.querySelector('[data-reflection-field="action"]').value=data.draft.action;save();});
    $('#save-reflection')?.addEventListener('click',()=>{if(!R.saveEntry(data,new Date().toISOString(),data.draft.id||id()))return;const ok=save();go('self-map');toast(ok?'已留下這份整理。你可以慢慢再回來看看。':'整理目前留在這個頁面，請先匯出備份。');});
    $('#reflection-topic-form')?.addEventListener('submit',event=>{event.preventDefault();const key=event.target.dataset.topic,draft=data.topicDrafts[key]||data.topics[key]||R.blankTopic();if(!R.hasTopicContent(draft)){toast('留下一個生活片段或小實驗就好，其餘可以空白。');return;}const previous=data.topics[key];data.topics[key]={answers:[...draft.answers],clue:draft.clue,action:draft.action,updatedAt:new Date().toISOString(),actionDone:previous?.action===draft.action?previous.actionDone:false};delete data.topicDrafts[key];const ok=save();go('self-map');toast(ok?'這個線索已留在你的自我地圖。':'內容目前留在這個頁面，請先匯出備份。');});
    document.querySelectorAll('[data-reflection-done]').forEach(input=>input.onchange=()=>{const key=input.dataset.reflectionDone,item=input.dataset.kind==='topic'?data.topics[key]:data.entries.find(e=>e.id===key);if(item){item.actionDone=input.checked;save();}});
    document.querySelectorAll('[data-reflection-delete]').forEach(button=>button.onclick=()=>confirm('刪除這一份整理？','這個片段會從目前瀏覽器移除，其他整理與花園會保留。','刪除這一份',()=>{const key=button.dataset.reflectionDelete;data.entries=data.entries.filter(e=>e.id!==key);if(data.draft.id===key)data.draft=R.blankDraft();save();render();}));
    $('#export-reflection')?.addEventListener('click',exportData);
    $('#import-reflection')?.addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;if(file.size>500000){toast('請選擇小於 500 KB 的自我整理 JSON 備份。');event.target.value='';return;}try{const raw=JSON.parse(await file.text()),restored=raw.type==='mindsea-reflection'&&R.normalize(raw.data);if(!restored)throw Error();confirm('匯入這份自我整理備份？','這會取代目前的心情片段與自我地圖。建議先匯出目前備份；測驗與花園不受影響。','使用這份備份',()=>{data=restored;save();render();toast('自我整理備份已匯入。');});}catch{toast('這不是有效的自我整理備份。請確認選的是 MindSea-Reflection 檔案。');}event.target.value='';});
  }
  const previousRender=render;
  render=function(){
    const [page,param]=routeParts(),custom=['reflect','checkin','reflect-topic','self-map'];
    if(!custom.includes(page)){
      previousRender();
      if(page==='privacy'){
        $('.prose').insertAdjacentHTML('beforeend','<h2>心緒整理與自我地圖</h2><p>心情片段、自我探索草稿與地圖線索先保存在這個瀏覽器。登入後預設自動備份，可隨時暫停或刪除；私人文字不會用於 AI 分析或管理者統計。你可以從自我地圖匯出、匯入備份，或刪除單一片段。此版本最多保留 30 份心情整理，每個探索主題保留最近一次內容。清除本機資料也會移除這些文字。</p>');
        $('#clear-data').textContent='清除這台裝置的測驗、花園與自我整理';
        $('#clear-data').addEventListener('click',()=>{data=R.fresh();try{localStorage.removeItem(KEY);readFailed=false;}catch{saveFailed=true;}toast('這台裝置的測驗、花園與自我整理已清除。');});
      }
      if(['result','analysis'].includes(page)&&!app.querySelector('.not-found')){const topic=param==='emotions'?'energy':param==='self'?'strengths':'interests';app.querySelector('.result-wrap')?.insertAdjacentHTML('beforeend',`<section class="r-welcome-panel"><h2>把測驗帶回自己的生活</h2><p>哪個描述有共鳴？留下一個真實經驗，再挑一個願意試的小行動。</p><a class="button secondary" href="#reflect-topic/${topic}">整理我的生活線索 ↗</a></section>`);}
      bindReflection();return;
    }
    canvasVersion++;activeCanvas=null;$('#navigation').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');if($('#modal').open)closeModal();
    if(page==='checkin'){
      const step=param===undefined?data.draft.step:Number(param);
      app.innerHTML=Number.isInteger(step)&&step>=0&&step<=3?checkin(step):hub();save();
    }else if(page==='reflect-topic'){
      const topic=R.TOPICS.find(t=>t.id===param);app.innerHTML=topic?topicPage(topic):hub();
    }else app.innerHTML=page==='self-map'?mapPage():hub();
    document.title=(page==='self-map'?'我的自我地圖':'自我覺察')+'｜心海獸';
    document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav==='awareness'));
    window.scrollTo({top:0,behavior:'instant'});app.focus({preventScroll:true});bindReflection();status();
  };
  const nav=$('#navigation'),link=document.createElement('a');link.href='#awareness';link.dataset.nav='awareness';link.textContent='自我覺察';nav.insertBefore(link,nav.querySelector('[data-nav="tests"]'));
  const cta=nav.querySelector('.button');if(cta){cta.href='#awareness';cta.textContent='先陪我理一理 ↗';}
  render();
})();

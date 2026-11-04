(function(root){
  'use strict';
  const EMOTIONS=['迷茫','焦慮','難過','疲憊','生氣','孤單','平靜','有一點期待','還說不上來'];
  const NEEDS=['休息一下','被聽見','留點空間','知道下一步','有人陪伴','照顧身體','還不確定'];
  const ACTIONS=['先喝一杯水，讓自己坐舒服一點。','暫停看訊息五分鐘，看看窗外。','把今天要做的事減成一件。','問一位信任的人：你現在方便聽我說十分鐘嗎？','把困擾寫下來，明天再決定要不要處理。'];
  const TOPICS=[
    {id:'interests',number:'01',title:'我喜歡、在乎什麼',short:'喜好與價值',icon:'spark',copy:'從那些願意多花一點時間的時刻，找回自己的偏好。',questions:['最近做什麼時，你曾想「如果能再多做一下就好了」？當時有什麼吸引你？','如果暫時放下別人的期待，你想為哪件事多留一點時間？','最近哪個選擇讓你有點不舒服？你可能在保護什麼重要的事？'],example:'例如：我喜歡把散亂的想法整理成看得懂的東西。',experiment:'例如：這週留二十分鐘，做一次沒有人評分的小創作。',link:'intro/values',linkText:'也可以探索核心價值觀'},
    {id:'strengths',number:'02',title:'我擅長的事，藏在哪裡',short:'優勢的線索',icon:'leaf',copy:'用真實做過的事情，分辨能力、喜歡與熟練。',questions:['想起一次你把事情處理得還不錯的經驗：你具體做了什麼？','別人常找你幫哪種忙？哪些讓你有成就感，哪些其實很消耗？','有什麼是你現在還不熟，卻願意練習的？你想保留哪種學習機會？'],example:'例如：我能聽出大家卡住的地方，但不想一直負責安撫所有人。',experiment:'例如：挑一個小任務，觀察自己做完後的成就感和疲憊感。',link:'intro/self',linkText:'也可以探索日常行為特質'},
    {id:'energy',number:'03',title:'怎樣幫自己充電',short:'我的充電地圖',icon:'moon',copy:'留意哪些休息真的有幫助，以及什麼正在耗電。',questions:['回想最近一次稍微恢復精神的時刻：你在哪裡、做什麼、和誰在一起？','哪些事情做完後常讓你更累？是事情本身、時間太長，還是當時的環境？','如果今天只能給自己十分鐘，你最想減少什麼，或補回什麼？'],example:'例如：一個人慢慢走路比一直滑手機更能讓我放鬆。',experiment:'例如：試著散步十分鐘，回來看看身體有沒有一點不同。',link:'intro/emotions',linkText:'也可以探索情緒與壓力'},
    {id:'identity',number:'04',title:'認識此刻的我',short:'我與自己的關係',icon:'cloud',copy:'容納不同情境裡的自己，慢慢找出有共鳴的描述。',questions:['和誰在一起、或在什麼情境裡，你比較能自在地做自己？','「我應該要……」這句話，你最近常怎麼接下去？那是誰的期待？','如果不用一個固定類型定義自己，你會想用哪三個詞描述最近的你？'],example:'例如：我需要慢一點熟悉環境，也會在安心的關係裡變得主動。',experiment:'例如：觀察一個讓我自在的情境，試著多安排一次。',link:'soul',linkText:'也可以探索心海靈譜'},
    {id:'work',number:'05',title:'什麼樣的工作值得試試',short:'工作與生活方向',icon:'bag',copy:'先整理任務、環境與現實條件，再選一個可以驗證的方向。',questions:['有哪些任務你做過後，願意再試一次？哪些即使做得好，也不想天天做？','你比較需要怎樣的工作環境？想想自主空間、互動頻率、節奏、支持與意義。','目前有哪些現實條件要照顧，例如收入、時間、健康或技能？你能用什麼小方式了解一個方向？'],example:'例如：我想探索能整理資訊、節奏較穩定，也有人可以討論的工作。',experiment:'例如：找一位做相關工作的人，問問他真實的一天有哪些任務。',note:'這裡整理的是你的經驗與工作條件。適合程度還需要透過實際任務、技能與生活條件慢慢驗證。'},
    {id:'connection',number:'06',title:'怎樣會感受到愛',short:'關係與被愛的需要',icon:'heart',copy:'從被理解的時刻，練習把需要說得具體一點。',questions:['最近一次覺得被在乎，是對方做了什麼？也可以想想朋友、家人或你對自己的照顧。','當你不舒服時，比較希望對方聽你說、一起找方法、陪在身邊，還是先留點空間？','有什麼是你想練習說出口的需要或界線？你希望怎麼表達？'],example:'例如：比起立刻給建議，我更希望有人先聽完，也問問我的感受。',experiment:'例如：找一個安心的時機，說出「我現在希望你先聽我說一下」。',note:'不同關係、不同時刻的需要可以不一樣。你可以調整自己的答案，也可以尊重彼此的界線。'}
  ];
  const blankDraft=()=>({id:'',step:0,emotions:[],intensity:null,event:'',thought:'',needs:[],action:''});
  const blankTopic=()=>({answers:['','',''],clue:'',action:''});
  const fresh=()=>({version:1,draft:blankDraft(),entries:[],topics:{},topicDrafts:{}});
  const isObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  const text=(x,max)=>typeof x==='string'&&x.length<=max;
  const identifier=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x);
  const timestamp=x=>typeof x==='string'&&x.length<=40&&Number.isFinite(Date.parse(x));
  const selections=(x,allowed,max)=>Array.isArray(x)&&x.length<=max&&new Set(x).size===x.length&&x.every(v=>allowed.includes(v));
  function cleanDraft(x){
    if(!isObject(x)||!(x.id===''||identifier(x.id))||!Number.isInteger(x.step)||x.step<0||x.step>3||!selections(x.emotions,EMOTIONS,3)||!selections(x.needs,NEEDS,3)||!(x.intensity===null||Number.isInteger(x.intensity)&&x.intensity>=0&&x.intensity<=10)||!text(x.event,600)||!text(x.thought,600)||!text(x.action,300))return null;
    return {id:x.id,step:x.step,emotions:[...x.emotions],intensity:x.intensity,event:x.event,thought:x.thought,needs:[...x.needs],action:x.action};
  }
  function cleanTopic(x,saved=false){
    if(!isObject(x)||!Array.isArray(x.answers)||x.answers.length!==3||!x.answers.every(a=>text(a,600))||!text(x.clue,300)||!text(x.action,300)||saved&&(!timestamp(x.updatedAt)||typeof x.actionDone!=='boolean'))return null;
    const result={answers:[...x.answers],clue:x.clue,action:x.action};
    return saved?{...result,updatedAt:x.updatedAt,actionDone:x.actionDone}:result;
  }
  function normalize(x){
    if(!isObject(x)||x.version!==1||!Array.isArray(x.entries)||x.entries.length>30||!isObject(x.topics)||!isObject(x.topicDrafts))return null;
    const draft=cleanDraft(x.draft);if(!draft)return null;
    const entries=[];
    for(const item of x.entries){
      const entry=cleanDraft(item);
      if(!entry||!identifier(entry.id)||!timestamp(item.createdAt)||typeof item.actionDone!=='boolean'||entries.some(e=>e.id===entry.id))return null;
      entries.push({...entry,step:3,createdAt:item.createdAt,actionDone:item.actionDone});
    }
    const topics={},topicDrafts={};
    for(const [key,value] of Object.entries(x.topics)){if(!TOPICS.some(t=>t.id===key))return null;const topic=cleanTopic(value,true);if(!topic)return null;topics[key]=topic;}
    for(const [key,value] of Object.entries(x.topicDrafts)){if(!TOPICS.some(t=>t.id===key))return null;const topic=cleanTopic(value);if(!topic)return null;topicDrafts[key]=topic;}
    return {version:1,draft,entries,topics,topicDrafts};
  }
  const hasContent=d=>!!(d.emotions.length||d.intensity!==null||d.event.trim()||d.thought.trim()||d.needs.length||d.action.trim());
  const hasTopicContent=d=>!!(d.answers.some(a=>a.trim())||d.clue.trim()||d.action.trim());
  function saveEntry(data,now,id){
    if(!hasContent(data.draft)||!timestamp(now)||!identifier(id))return false;
    const previous=data.entries.find(e=>e.id===id),d=cleanDraft(data.draft);
    if(!d)return false;
    data.draft.id=id;data.draft.step=3;
    data.entries=[{...d,id,step:3,createdAt:previous?.createdAt||now,actionDone:previous?.action===d.action?previous.actionDone:false},...data.entries.filter(e=>e.id!==id)].slice(0,30);
    return true;
  }
  const api={EMOTIONS,NEEDS,ACTIONS,TOPICS,blankDraft,blankTopic,fresh,normalize,hasContent,hasTopicContent,saveEntry};
  root.MindseaReflection=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);

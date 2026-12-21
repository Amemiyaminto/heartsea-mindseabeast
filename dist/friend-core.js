(function(root){
'use strict';
const VERSION='friendship-q1',SCORING='friendship-1';
const THEMES=['日常節奏','相處空間','表達方式','休息充電','探索習慣','心意接收'];
const ITEMS=[
 ['一個沒有安排的週末，我更想怎麼開始？','先留白，醒來再決定','先選好一件期待的小事',0],
 ['臨時多出一小時，我比較常選？','找一個安靜角落慢慢待著','出去走走，換個場景',0],
 ['和朋友一起出門時，我比較舒服的節奏是？','一路邊聊邊分享看到的事','不用一直聊天，也很自在',1],
 ['想和朋友約見面，我更喜歡？','提早幾天約好，安心期待','當天有空，再來個小邀約',1],
 ['收到一件有趣的小事，我通常先？','寫訊息把細節慢慢說完','直接語音或見面說給你聽',2],
 ['需要朋友陪一下時，我更希望？','先聽我說，不急著找答案','陪我一起想下一個小步驟',2],
 ['忙了一整天之後，我更想？','先有一段不必回應任何人的時間','找熟悉的人，分享今天的一小段',3],
 ['想讓自己放鬆一下，我會比較偏向？','回到熟悉的音樂、食物或地方','試一點小小的新鮮感',3],
 ['走進一間沒去過的小店，我更可能？','先慢慢看看，找到最想試的','直接選一樣沒碰過的東西',4],
 ['和朋友一起做一件事，我更享受？','把原先想好的小計畫完成','在途中發現意料外的支線',4],
 ['朋友想表達關心時，哪一種更容易被我接住？','記得我提過的小細節','特地空出時間陪我',5],
 ['收到一份心意，我更會留意？','對方寫下的話與背後的想法','一起經歷那一刻的感覺',5]
];
const QUESTIONS=ITEMS.map(([text,left,right,d],i)=>({id:'friend-q'+(i+1),text,options:[{id:'left',label:left,value:0,dimension:d},{id:'right',label:right,value:1,dimension:d}]}));
const DEFINITION={id:'friendship',short:'心海默契',title:'心海默契｜你有多懂我的心海？',desc:'把日常的小偏好變成邀請，讓朋友猜猜你會怎麼選。',category:'relationships',mode:'friend',duration:'3–5',dimensions:THEMES,questions:QUESTIONS};
const clone=v=>JSON.parse(JSON.stringify(v));
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const token=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
const date=x=>typeof x==='string'&&x.length<=40&&Number.isFinite(Date.parse(x));
const binary=x=>x===0||x===1;
const newId=()=>root.crypto.randomUUID();
function select(answers){
 if(!Array.isArray(answers)||answers.length!==12||!answers.every(v=>v===null||binary(v)))throw Error('請保留十二題的原始順序。');
 const qs=QUESTIONS.filter((q,i)=>answers[i]!==null),values=answers.filter(v=>v!==null);
 if(qs.length<6)throw Error('至少選好六題，才能建立邀請。');
 return {questions:clone(qs),answers:values};
}
function compare(questions,expected,answers){
 if(!Array.isArray(questions)||questions.length<6||questions.length>12||!Array.isArray(expected)||!Array.isArray(answers)||expected.length!==questions.length||answers.length!==questions.length||!expected.every(binary)||!answers.every(binary))throw Error('請完成邀請中的每一道題目。');
 const groups=THEMES.map((label,i)=>({id:'theme-'+i,label,raw:0,max:0,divisor:1,unit:'count',left:'',right:''}));let correct=0;
 questions.forEach((q,i)=>{const match=expected[i]===answers[i],g=groups[q.options[0].dimension];g.max++;if(match){correct++;g.raw++;}});
 return {correct,total:questions.length,percent:Math.round(correct/questions.length*100),dimensions:groups.filter(g=>g.max>0)};
}
function record({id:recordId,role,questions,answers,referenceAnswers,inviteToken,expiresAt,now,startedAt=null}){
 const guest=role==='guest',r=guest?compare(questions,referenceAnswers,answers):null;
 return {id:recordId,testId:'friendship',testTitle:'心海默契',mode:'friend',origin:'completed',startedAt,completedAt:now,savedAt:now,questionnaireVersion:VERSION,scoringVersion:SCORING,questions:clone(questions),answers:[...answers],friend:{role,token:inviteToken,expiresAt,...(guest?{referenceAnswers:[...referenceAnswers]}:{})},result:{title:guest?'這次猜中了 '+r.correct+' 題':'一封給朋友的心海邀請',summary:guest?'在 '+r.total+' 題日常偏好中，猜中 '+r.correct+' 題。答案不同，也能成為多認識彼此的起點。':'你選了 '+questions.length+' 個願意分享的小偏好，邀朋友看看你會怎麼選。',tip:'選一題和預期不同的答案，問問彼此：最近有哪個生活片段，讓你更偏向這個選擇？',matches:[],dimensions:guest?r.dimensions:[]}};
}
function normalizeRecord(x){
 if(!object(x)||!id(x.id)||x.testId!=='friendship'||x.mode!=='friend'||x.origin!=='completed'||x.questionnaireVersion!==VERSION||x.scoringVersion!==SCORING||!date(x.savedAt)||!date(x.completedAt)||!(x.startedAt===null||date(x.startedAt))||!object(x.friend)||!['host','guest'].includes(x.friend.role)||!token(x.friend.token)||!date(x.friend.expiresAt))return null;
 if(!Array.isArray(x.questions)||x.questions.length<6||x.questions.length>12||!Array.isArray(x.answers)||x.answers.length!==x.questions.length||!x.answers.every(binary))return null;
 let previous=-1;
 for(const q of x.questions){const index=QUESTIONS.findIndex(v=>v.id===q?.id);if(index<=previous||JSON.stringify(q)!==JSON.stringify(QUESTIONS[index]))return null;previous=index;}
 try{
  const r=record({id:x.id,role:x.friend.role,questions:x.questions,answers:x.answers,referenceAnswers:x.friend.referenceAnswers,inviteToken:x.friend.token,expiresAt:x.friend.expiresAt,now:x.completedAt,startedAt:x.startedAt});
  if(x.testTitle!==r.testTitle||JSON.stringify(x.result)!==JSON.stringify(r.result))return null;
  r.savedAt=x.savedAt;return r;
 }catch{return null;}
}
const blank=()=>({id:newId(),answers:Array(12).fill(null),index:0});
function fresh(){return {schemaVersion:1,host:null,guests:{}};}
function normalizeDrafts(x){
 if(!object(x)||x.schemaVersion!==1||!object(x.guests)||Object.keys(x.guests).length>10)return null;
 const valid=d=>object(d)&&id(d.id)&&Array.isArray(d.answers)&&d.answers.length===12&&d.answers.every(v=>v===null||binary(v))&&Number.isInteger(d.index)&&d.index>=0&&d.index<12;
 if(x.host!==null&&!valid(x.host))return null;
 const out=fresh();out.host=x.host?{id:x.host.id,answers:[...x.host.answers],index:x.host.index}:null;
 for(const [key,d]of Object.entries(x.guests)){if(!token(key)||!valid(d))return null;out.guests[key]={id:d.id,answers:[...d.answers],index:d.index};}return out;
}
function hasProgress(x){return !!(x.host?.answers.some(v=>v!==null)||Object.values(x.guests).some(d=>d.answers.some(v=>v!==null)));}
function url(origin,path,inviteToken){if(!token(inviteToken))throw Error('邀請代碼無效。');return origin+path+'#friend/invite/'+inviteToken;}
const api={VERSION,SCORING,THEMES,QUESTIONS,DEFINITION,select,compare,record,normalizeRecord,blank,fresh,normalizeDrafts,hasProgress,isToken:token,url};root.MindseaFriend=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);

(function(root){
'use strict';
const KEY='mindsea-learning-v1',IDS=['notice-surroundings','choose-regulation','name-feelings','observe-emotion-flow','thought-and-event','supportive-self-talk','boundary-reply','support-needs','value-direction','energy-experiment','one-solvable-problem','if-then-small-step','life-work-experiment','review-my-clues'];
const STATES=['viewed','tried','prefer-another','paused'],EMOTIONS=['迷茫','焦慮','難過','疲憊','生氣','孤單','平靜','有一點期待','還說不上來'];
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x),date=x=>typeof x==='string'&&x.length<=40&&Number.isFinite(Date.parse(x));
const fresh=()=>({version:1,progress:{},flow:[],heartsource:{version:'heartsource-1',answers:Array(36).fill(null),index:0}});
function normalize(x){
 if(!object(x)||x.version!==1||!object(x.progress)||!Array.isArray(x.flow)||x.flow.length>60||!object(x.heartsource))return null;
 const out=fresh(),d=x.heartsource;
 if(d.version!=='heartsource-1'||!Array.isArray(d.answers)||d.answers.length!==36||!d.answers.every(v=>v===null||Number.isInteger(v)&&v>=0&&v<=4)||!Number.isInteger(d.index)||d.index<0||d.index>35)return null;
 out.heartsource={version:d.version,answers:[...d.answers],index:d.index};
 for(const [id,p]of Object.entries(x.progress)){if(!IDS.includes(id)||!object(p)||!STATES.includes(p.status)||!date(p.at)||p.tried!==undefined&&typeof p.tried!=='boolean')return null;out.progress[id]={status:p.status,at:p.at,...(p.tried===undefined?{}:{tried:p.tried})};}
 for(const p of x.flow){if(!object(p)||typeof p.id!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(p.id)||!date(p.at)||!EMOTIONS.includes(p.emotion)||!(p.intensity===null||Number.isInteger(p.intensity)&&p.intensity>=0&&p.intensity<=10)||typeof p.note!=='string'||p.note.length>300||out.flow.some(v=>v.id===p.id))return null;out.flow.push({id:p.id,at:p.at,emotion:p.emotion,intensity:p.intensity,note:p.note});}
 return out;
}
function mark(value,id,status,at){if(!IDS.includes(id)||!STATES.includes(status)||!date(at))return false;const old=value.progress[id];value.progress[id]={status,at,tried:!!old?.tried||old?.status==='tried'||status==='tried'};return true;}
function read(storage){const raw=storage.getItem(KEY);if(raw===null)return fresh();const value=normalize(JSON.parse(raw));if(!value)throw Error('探索旅程資料無法讀取，原內容沒有覆寫。請先匯出備份。');return value;}
function write(storage,value){const valid=normalize(value);if(!valid)throw Error('探索資料格式不正確，原資料已保留。');storage.setItem(KEY,JSON.stringify(valid));root.MindseaMember?.changed();return valid;}
const api={KEY,IDS,STATES,EMOTIONS,fresh,normalize,mark,read,write};root.MindseaLearning=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);

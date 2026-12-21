import '../dist/friend-core.js';
import {FRIEND_INVITE_GET,FRIEND_INVITE_INSERT,FRIEND_GUESS_INSERT} from './friend-sql.mjs';
const F=globalThis.MindseaFriend;
const date=v=>typeof v==='string'&&v.length<=40&&Number.isFinite(Date.parse(v));
export async function friendRoute(ctx){
 const {request,path,db,user,now,body,json,fail,stmt,profile,published,digest,validId}=ctx;
 if(!path.startsWith('/api/friend/'))return null;
 const match=path.match(/^\/api\/friend\/invites\/([a-f0-9-]{36})(\/guess)?$/);
 async function invitation(token){
  if(!F.isToken(token))fail(404,'找不到這封心海邀請。');
  const row=await stmt(db,FRIEND_INVITE_GET,token).first();if(!row)fail(404,'邀請已撤銷，或連結不完整。');
  if(row.expires_at<=now)fail(410,'這封邀請已到期，可以請朋友建立一封新的。');
  const record=F.normalizeRecord(JSON.parse(row.snapshot_json));if(!record||record.friend.role!=='host'||record.friend.token!==token)fail(503,'邀請內容暫時無法確認。');
  return {row,record};
 }
 async function writable(){if(!(await profile(db,user)).cloud)fail(403,'帳號記錄已暫停，請先到帳號設定重新開始記錄。');}
 async function quota(){const row=await stmt(db,'SELECT COUNT(*) AS count FROM attempts WHERE user_id=? AND received_at>?',user.id,new Date(Date.parse(now)-60000).toISOString()).first();if(row.count>=20)fail(429,'建立或作答次數較多，請稍後再試。');}
 const guessClientId=async token=>'friend-guess-'+(await digest(['friend-client',token])).slice(0,48);
 const envelope=(row,clientId,idempotent=false)=>({record:{...JSON.parse(row.snapshot_json),id:clientId},serverId:row.id,idempotent});
 async function prior(clientId,fingerprint){
  if(await stmt(db,'SELECT client_id FROM record_deletions WHERE user_id=? AND client_id=?',user.id,clientId).first())fail(410,'這份紀錄已刪除，不會重新建立。');
  const id=await digest([user.id,clientId]),row=await stmt(db,'SELECT fingerprint,snapshot_json,source FROM attempts WHERE id=? AND user_id=?',id,user.id).first();
  if(row){if(row.fingerprint!==fingerprint)fail(409,'這次邀請已有不同的作答紀錄，原內容已保留。');return {id,result:envelope({...row,id},clientId,true)};}
  return {id,result:null};
 }
 function answers(db,id,record){return record.questions.map((q,i)=>stmt(db,'INSERT INTO answers(attempt_id,ordinal,question_id,value) VALUES(?,?,?,?) ON CONFLICT(attempt_id,ordinal) DO NOTHING',id,i,q.id,record.answers[i]));}
 async function save(operations,record,id,clientId,fingerprint){
  try{await db.batch(operations);}catch(error){
   if(String(error.code).endsWith('_P0410'))fail(410,'這份邀請或紀錄已失效，沒有重新建立。');
   if(String(error.code).endsWith('_P0403'))fail(403,'帳號記錄已暫停，沒有儲存新內容。');throw error;
  }
  const row=await stmt(db,'SELECT snapshot_json,fingerprint,source FROM attempts WHERE id=? AND user_id=?',id,user.id).first();
  if(!row)fail(410,'這份邀請已失效，沒有儲存新內容。');
  if(row.fingerprint!==fingerprint)fail(409,'這次邀請已有不同的作答紀錄，原內容已保留。');
  return json(envelope({...row,id},clientId),201);
 }
 if(path==='/api/friend/invites'&&request.method==='POST'){
  const data=await body(request,8192);await writable();
  if(!validId(data.clientId)||data.clientId.length>70||data.questionnaireVersion!==F.VERSION)fail(400,'邀請版本或提交編號無效。');
  let selected;try{selected=F.select(data.answers);}catch(e){fail(400,e.message);}
  const clientId='friend-host-'+data.clientId,fingerprint=await digest(['friend-host',F.VERSION,data.answers]),existing=await prior(clientId,fingerprint);if(existing.result)return json(existing.result);
  await quota();const version=await published(db,'friendship'),token=crypto.randomUUID(),expiresAt=new Date(Date.parse(now)+30*86400000).toISOString();
  const record=F.record({id:existing.id,role:'host',...selected,inviteToken:token,expiresAt,now,startedAt:date(data.startedAt)&&Date.parse(data.startedAt)<=Date.parse(now)?data.startedAt:null});
  const operations=[stmt(db,'INSERT INTO attempts(id,user_id,client_id,version_id,received_at,source,fingerprint,snapshot_json) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING',existing.id,user.id,clientId,version.id,now,'completed',fingerprint,JSON.stringify(record)),...answers(db,existing.id,record),stmt(db,FRIEND_INVITE_INSERT,token,user.id,existing.id,now,expiresAt)];
  return save(operations,record,existing.id,clientId,fingerprint);
 }
 if(match&&!match[2]&&request.method==='GET'){
  const {row,record}=await invitation(match[1]),clientId=await guessClientId(match[1]),id=await digest([user.id,clientId]);
  const previous=await stmt(db,'SELECT snapshot_json,source FROM attempts WHERE id=? AND user_id=?',id,user.id).first();
  return json({token:match[1],expiresAt:row.expires_at,isOwner:row.user_id===user.id,...(row.user_id===user.id?{ownerRecordId:row.client_id}:{}),questionnaireVersion:F.VERSION,questions:record.questions,...(previous?{previous:{...JSON.parse(previous.snapshot_json),id:clientId},serverId:id}:{})});
 }
 if(match?.[2]&&request.method==='POST'){
  const data=await body(request,8192);await writable();const {row,record:host}=await invitation(match[1]);
  if(row.user_id===user.id)fail(400,'這是你自己建立的邀請，可以先分享給朋友。');
  if(data.questionnaireVersion!==F.VERSION)fail(409,'邀請版本不一致，請重新開啟連結。');
  try{F.compare(host.questions,host.answers,data.answers);}catch(e){fail(400,e.message);}
  const clientId=await guessClientId(match[1]),fingerprint=await digest(['friend-guess',match[1],F.VERSION,data.answers]),existing=await prior(clientId,fingerprint);if(existing.result)return json(existing.result);
  await quota();const version=await published(db,'friendship'),record=F.record({id:existing.id,role:'guest',questions:host.questions,answers:data.answers,referenceAnswers:host.answers,inviteToken:match[1],expiresAt:row.expires_at,now,startedAt:date(data.startedAt)&&Date.parse(data.startedAt)<=Date.parse(now)?data.startedAt:null});
  const operations=[stmt(db,FRIEND_GUESS_INSERT,existing.id,user.id,clientId,version.id,now,'completed',fingerprint,JSON.stringify(record),match[1],now),...answers(db,existing.id,record)];
  return save(operations,record,existing.id,clientId,fingerprint);
 }
 return json({error:'找不到這個心海默契功能。'},404);
}

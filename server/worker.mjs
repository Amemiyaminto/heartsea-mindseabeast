import {RECORD_PRUNE_SQL} from './record-sql.mjs';
import {supabaseProxy} from './supabase-proxy.mjs';
import {H,CATALOG,NOTICE_VERSION,MIN_SAMPLE,score} from './definitions.mjs';
import {memberIdentity,publicAuthSettings} from './member-auth.mjs';
import {memberStateRoute,SYNC_NOTICE} from './member-state.mjs';
import {friendRoute} from './friend-api.mjs';
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','Vary':'Cookie','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}});
class ApiError extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(status,message)=>{throw new ApiError(status,message);};
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(v);
const validDate=v=>typeof v==='string'&&v.length<=40&&Number.isFinite(Date.parse(v));
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))).map(x=>x.toString(16).padStart(2,'0')).join('');
function isAdmin(user,env){const list=value=>String(value||'').split(',').map(s=>s.trim()).filter(Boolean);return !!user&&(list(env.ADMIN_USER_IDS).includes(user.id)||list(env.ADMIN_EMAILS).some(email=>email.toLowerCase()===user.email.toLowerCase()));}
async function body(request,limit=65536){
 if(request.headers.get('Origin')!==new URL(request.url).origin||request.headers.get('Sec-Fetch-Site')==='cross-site')fail(403,'請從心海獸網站內操作。');
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))fail(415,'請傳送 JSON 資料。');
 const reader=request.body?.getReader();if(!reader)fail(400,'缺少資料。');let size=0,chunks=[];
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();fail(413,'這次提交的資料太大，請先下載備份並減少舊紀錄。');}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
 try{const data=JSON.parse(new TextDecoder().decode(bytes));if(!data||typeof data!=='object'||Array.isArray(data))throw Error();return data;}catch{fail(400,'資料格式不正確。');}
}
const stmt=(db,sql,...args)=>db.prepare(sql).bind(...args);
async function ready(db){if(!db)return false;try{await stmt(db,'SELECT id FROM users LIMIT 1').first();return true;}catch{return false;}}
async function profile(db,user){return await stmt(db,'SELECT cloud,statistics FROM users WHERE id=?',user.id).first()||{cloud:0,statistics:0};}
function decodeCursor(value){if(!value)return null;try{const [date,id]=JSON.parse(atob(value));if(!validDate(date)||!validId(id))throw Error();return [date,id];}catch{fail(400,'分頁位置無效。');}}
async function published(db,id){
 const seed=CATALOG.find(v=>v.testId===id);if(!seed)fail(400,'未知的測驗。');
 // Seed trusted, bundled content outside schema migrations. Published rows are immutable.
 let row=await stmt(db,'SELECT v.*,t.definition_json AS template_json FROM test_versions v JOIN result_templates t ON t.version_id=v.id WHERE v.id=?',seed.id).first();
 if(!row){await db.batch([
  stmt(db,'INSERT INTO test_versions(id,test_id,questionnaire_version,definition_json,published_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING',seed.id,seed.testId,seed.questionnaireVersion,JSON.stringify(seed.definition),seed.publishedAt),
  stmt(db,'INSERT INTO result_templates(version_id,definition_json) VALUES(?,?) ON CONFLICT(version_id) DO NOTHING',seed.id,JSON.stringify(seed.resultTemplates))]);
  row=await stmt(db,'SELECT v.*,t.definition_json AS template_json FROM test_versions v JOIN result_templates t ON t.version_id=v.id WHERE v.id=?',seed.id).first();
 }
 if(row.definition_json!==JSON.stringify(seed.definition)||row.template_json!==JSON.stringify(seed.resultTemplates))fail(503,'題庫版本尚待確認，請保留本機紀錄。');
 return {...seed,definition:JSON.parse(row.definition_json),resultTemplates:JSON.parse(row.template_json)};
}
function safeDistribution(counts){const entries=Object.entries(counts);return entries.some(([,count])=>count>0&&count<MIN_SAMPLE)?null:Object.fromEntries(entries);}
async function statistics(db,now){
 const key=now.slice(0,13)+'|'+CATALOG.map(v=>v.id).join('|'),cached=await stmt(db,'SELECT data_json FROM statistics_cache WHERE key=?',key).first();if(cached)return JSON.parse(cached.data_json);
 // Only the latest verified, opted-in attempt per account/test version contributes.
 const rows=(await stmt(db,`SELECT snapshot_json,version_id FROM (
 SELECT a.snapshot_json,a.version_id,ROW_NUMBER() OVER(PARTITION BY a.user_id,a.version_id ORDER BY a.received_at DESC,a.id DESC) AS rank
 FROM attempts a JOIN users u ON u.id=a.user_id WHERE a.source='completed' AND u.statistics=1
 ) WHERE rank=1`).all()).results;
 const groups=CATALOG.filter(v=>v.testId!=='friendship').map(v=>{
  const records=rows.filter(r=>r.version_id===v.id).map(r=>JSON.parse(r.snapshot_json));
  if(records.length<MIN_SAMPLE)return {testId:v.testId,versionId:v.id,suppressed:true};
  const results={},labels={},questionCounts=records[0].questions.map(q=>Object.fromEntries(q.options.map(o=>[o.value,0])));
  for(const r of records){const group=r.result.matches.map(m=>m.id).sort().join('+')||'unclassified';results[group]=(results[group]||0)+1;labels[group]=r.result.matches.map(m=>m.name).join('、')||'未分類';r.answers.forEach((a,i)=>questionCounts[i][a]++);}
  const tied=records.filter(r=>r.result.matches.length>1).length;
  const groups=safeDistribution(results);
  return {testId:v.testId,versionId:v.id,suppressed:false,participants:records.length,resultGroups:groups,resultLabels:groups?labels:null,ties:safeDistribution({tied,single:records.length-tied}),questions:questionCounts.map((c,i)=>({text:records[0].questions[i].text,options:records[0].questions[i].options.map(o=>({value:o.value,label:o.label})),counts:safeDistribution(c)}))};
 });
 const result={generatedAt:now,minSample:MIN_SAMPLE,scope:'每帳號、每版本最近一次；只含同意統計的新作答；全期間固定分組',groups};
 await db.batch([stmt(db,'DELETE FROM statistics_cache'),stmt(db,'INSERT INTO statistics_cache(key,created_at,data_json) VALUES(?,?,?)',key,now,JSON.stringify(result))]);return result;
}
export async function api(request,env){
 const url=new URL(request.url),path=url.pathname,now=new Date().toISOString(),db=env.DB;
 if(path==='/api/auth/config'&&request.method==='GET')return json(publicAuthSettings(env));
 const user=await memberIdentity(request,env);
 if(path==='/api/session'&&request.method==='GET'){
  const available=await ready(db),preferences=user&&available?await profile(db,user):{cloud:0,statistics:0};
  return json({signedIn:!!user,userId:user?.id||null,email:user?.email||null,authProvider:publicAuthSettings(env).provider,isAdmin:isAdmin(user,env),available,cloud:!!preferences.cloud,statistics:!!preferences.statistics,noticeVersion:NOTICE_VERSION});
 }
 if(!user)fail(401,'請先登入後再使用雲端紀錄。');
 if(['POST','DELETE'].includes(request.method)&&request.headers.get('X-Mindsea-Account')!==user.id)fail(409,'登入帳號已改變，請重新整理後再操作。');
 if(!await ready(db))fail(503,'雲端保存目前尚未就緒，請保留本機紀錄。');
 const memberResponse=await memberStateRoute({request,path,db,user,now,body,json,fail,stmt});if(memberResponse)return memberResponse;
 const friendResponse=await friendRoute({request,path,db,user,now,body,json,fail,stmt,profile,published,digest,validId});if(friendResponse)return friendResponse;
 if(path==='/api/preferences'&&request.method==='POST'){
  const data=await body(request);if(typeof data.cloud!=='boolean'||typeof data.statistics!=='boolean'||data.noticeVersion!==NOTICE_VERSION||data.statistics&&!data.cloud)fail(400,'請重新確認保存與統計說明。');
  await db.batch([
   stmt(db,'INSERT INTO users(id,created_at,cloud,statistics) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET cloud=excluded.cloud,statistics=excluded.statistics',user.id,now,+data.cloud,+data.statistics),
   stmt(db,'INSERT INTO consents(id,user_id,notice_version,cloud,statistics,recorded_at) VALUES(?,?,?,?,?,?)',crypto.randomUUID(),user.id,NOTICE_VERSION,+data.cloud,+data.statistics,now),stmt(db,'DELETE FROM statistics_cache')]);
  return json({cloud:data.cloud,statistics:data.statistics});
 }
 if(path==='/api/attempts'&&request.method==='POST'){
  const data=await body(request),preferences=await profile(db,user);if(!preferences.cloud)fail(403,'帳號記錄已暫停，請至帳號設定重新開始記錄。');
  if(!validId(data.clientId)||!['completed','local-import'].includes(data.source))fail(400,'提交編號或來源不正確。');
  if(await stmt(db,'SELECT client_id FROM record_deletions WHERE user_id=? AND client_id=?',user.id,data.clientId).first())fail(410,'這份紀錄已刪除，不會再次加入帳號。');
  let version,record;
  if(data.source==='local-import'){
   record=H.normalizeRecord(data.snapshot);if(!record)fail(400,'本機紀錄格式無效。');
   // Imports are unverified personal history. They never become statistics.
   const known=CATALOG.find(v=>v.testId===record.testId&&v.questionnaireVersion===record.questionnaireVersion);
   version=known?await published(db,known.testId):null;
  }else{
   if(data.testId==='friendship')fail(400,'請從心海默契邀請頁完成作答。');
   version=await published(db,data.testId);if(data.questionnaireVersion!==version.questionnaireVersion)fail(409,'題庫已更新，請重新開始測驗；原答案仍留在本機。');
   try{record=score(version,data.answers,'temporary',now,validDate(data.startedAt)&&Date.parse(data.startedAt)<=Date.now()?data.startedAt:null);}catch{fail(400,'答案不完整或不符合這個題庫。');}
  }
  // Unknown imported versions use a separate, immutable catalog record, never a scoring source.
  const versionId=version?.id||'local-import-'+record.testId;
  const fingerprint=await digest([data.source,data.source==='local-import'?record:[data.testId,data.questionnaireVersion,data.answers]]),id=await digest([user.id,data.clientId]);
  const existing=await stmt(db,'SELECT fingerprint,snapshot_json,source FROM attempts WHERE id=? AND user_id=?',id,user.id).first();
  if(existing){if(existing.fingerprint!==fingerprint)fail(409,'相同提交編號已有不同內容，原紀錄已保留。');return json({record:JSON.parse(existing.snapshot_json),source:existing.source,idempotent:true});}
  const recent=await stmt(db,'SELECT COUNT(*) AS count FROM attempts WHERE user_id=? AND received_at>?',user.id,new Date(Date.now()-60000).toISOString()).first();if(recent.count>=20)fail(429,'保存次數較多，請稍後再試。');
  // Keep reported legacy dates, including unknown dates, in the personal snapshot.
  // received_at separately records the trusted server upload time.
  record.id=id;
  const operations=[];
  if(!version)operations.push(stmt(db,'INSERT INTO test_versions(id,test_id,questionnaire_version,definition_json,published_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING',versionId,record.testId,'unverified',JSON.stringify({unverified:true}),now));
  operations.push(stmt(db,'INSERT INTO attempts(id,user_id,client_id,version_id,received_at,source,fingerprint,snapshot_json) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING',id,user.id,data.clientId,versionId,now,data.source,fingerprint,JSON.stringify(record)));
  record.questions.forEach((q,i)=>operations.push(stmt(db,'INSERT INTO answers(attempt_id,ordinal,question_id,value) VALUES(?,?,?,?) ON CONFLICT(attempt_id,ordinal) DO NOTHING',id,i,q.id,record.answers[i])));
  try{await db.batch(operations);}catch(error){if(String(error.code).endsWith('_P0410'))fail(410,'這份紀錄已刪除，不會再次加入帳號。');throw error;}
  const stored=await stmt(db,'SELECT snapshot_json,fingerprint,source FROM attempts WHERE id=? AND user_id=?',id,user.id).first();if(stored.fingerprint!==fingerprint)fail(409,'相同提交編號已有不同內容，原紀錄已保留。');
  return json({record:JSON.parse(stored.snapshot_json),source:stored.source,idempotent:false},201);
 }
 if(path==='/api/attempts'&&request.method==='GET'){
  const cursor=decodeCursor(url.searchParams.get('cursor')),condition=cursor?' AND (received_at<? OR (received_at=? AND id<?))':'',args=cursor?[user.id,cursor[0],cursor[0],cursor[1]]:[user.id];
  const rows=(await stmt(db,'SELECT id,client_id,received_at,source,snapshot_json FROM attempts WHERE user_id=?'+condition+' ORDER BY received_at DESC,id DESC LIMIT 21',...args).all()).results;
  const page=rows.slice(0,20),last=page.at(-1);return json({records:page.map(r=>{const s=JSON.parse(r.snapshot_json);return {id:r.id,clientId:r.client_id,receivedAt:r.received_at,source:r.source,record:{...s,id:r.client_id},testId:s.testId,testTitle:s.testTitle,title:s.result.title};}),cursor:rows.length>20?btoa(JSON.stringify([last.received_at,last.id])):null});
 }
 if(path==='/api/record-deletions'&&request.method==='GET')return json({clientIds:(await stmt(db,'SELECT client_id FROM record_deletions WHERE user_id=?',user.id).all()).results.map(r=>r.client_id)});
 const recordMatch=path.match(/^\/api\/records\/([A-Za-z0-9_-]{1,100})$/);
 if(recordMatch&&request.method==='DELETE'){
  await body(request);const clientId=recordMatch[1],id=await digest([user.id,clientId]);
  await db.batch([stmt(db,'INSERT INTO users(id,created_at,cloud,statistics) VALUES(?,?,?,0) ON CONFLICT(id) DO UPDATE SET cloud=CASE WHEN excluded.cloud=1 THEN 1 ELSE users.cloud END',user.id,now,0),stmt(db,'INSERT INTO record_deletions(user_id,client_id,deleted_at) VALUES(?,?,?) ON CONFLICT(user_id,client_id) DO NOTHING',user.id,clientId,now),stmt(db,'DELETE FROM answers WHERE attempt_id=? AND EXISTS(SELECT 1 FROM attempts WHERE id=? AND user_id=?)',id,id,user.id),stmt(db,'DELETE FROM attempts WHERE id=? AND user_id=?',id,user.id),stmt(db,RECORD_PRUNE_SQL,user.id,now,user.id,user.id),stmt(db,'DELETE FROM statistics_cache')]);return json({deleted:true});
 }
 const match=path.match(/^\/api\/attempts\/([a-f0-9]{64})$/);
 if(match&&['GET','DELETE'].includes(request.method)){
  const row=await stmt(db,'SELECT snapshot_json,source FROM attempts WHERE id=? AND user_id=?',match[1],user.id).first();if(!row)fail(404,'找不到這份雲端紀錄。');
  if(request.method==='GET')return json({record:JSON.parse(row.snapshot_json),source:row.source});
  await body(request);const original=await stmt(db,'SELECT client_id FROM attempts WHERE id=? AND user_id=?',match[1],user.id).first();await db.batch([stmt(db,'INSERT INTO record_deletions(user_id,client_id,deleted_at) VALUES(?,?,?) ON CONFLICT(user_id,client_id) DO NOTHING',user.id,original.client_id,now),stmt(db,RECORD_PRUNE_SQL,user.id,now,user.id,user.id),stmt(db,'DELETE FROM answers WHERE attempt_id=? AND EXISTS(SELECT 1 FROM attempts WHERE id=? AND user_id=?)',match[1],match[1],user.id),stmt(db,'DELETE FROM attempts WHERE id=? AND user_id=?',match[1],user.id),stmt(db,'DELETE FROM statistics_cache')]);return json({deleted:true});
 }
 if(path==='/api/test-data'&&request.method==='DELETE'){
  await body(request);await db.batch([stmt(db,'INSERT INTO record_deletions(user_id,client_id,deleted_at) SELECT user_id,client_id,? FROM attempts WHERE user_id=? ON CONFLICT(user_id,client_id) DO NOTHING',now,user.id),stmt(db,'DELETE FROM answers WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id=?)',user.id),stmt(db,'DELETE FROM attempts WHERE user_id=?',user.id),stmt(db,'DELETE FROM consents WHERE user_id=?',user.id),stmt(db,'UPDATE users SET cloud=0,statistics=0 WHERE id=?',user.id),stmt(db,'DELETE FROM statistics_cache')]);return json({deleted:true});
 }
 if(path==='/api/account-data'&&request.method==='DELETE'){
  await body(request);await db.batch([stmt(db,'INSERT INTO record_deletions(user_id,client_id,deleted_at) SELECT user_id,client_id,? FROM attempts WHERE user_id=? ON CONFLICT(user_id,client_id) DO NOTHING',now,user.id),stmt(db,'DELETE FROM answers WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id=?)',user.id),stmt(db,'DELETE FROM attempts WHERE user_id=?',user.id),stmt(db,'DELETE FROM consents WHERE user_id=?',user.id),stmt(db,'DELETE FROM member_states WHERE user_id=?',user.id),stmt(db,'INSERT INTO users(id,created_at,cloud,statistics) VALUES(?,?,?,0) ON CONFLICT(id) DO UPDATE SET cloud=CASE WHEN excluded.cloud=1 THEN 1 ELSE users.cloud END',user.id,now,0),stmt(db,'UPDATE users SET cloud=0,statistics=0 WHERE id=?',user.id),stmt(db,'INSERT INTO member_preferences(user_id,enabled,notice_version,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET enabled=excluded.enabled,notice_version=excluded.notice_version,updated_at=excluded.updated_at',user.id,0,SYNC_NOTICE,now),stmt(db,'DELETE FROM statistics_cache')]);return json({deleted:true,backupPaused:true});
 }
 if(path==='/api/admin/statistics'&&request.method==='GET'){
  if(!isAdmin(user,env))fail(403,'這個帳號沒有統計瀏覽權限。');return json(await statistics(db,now));
 }
 return json({error:'找不到這個功能。'},404);
}
export default {async fetch(request,env){
 try{
  const url=new URL(request.url);if(url.pathname.startsWith('/api/'))return env.MEMBER_DATA_PROVIDER==='supabase'?await supabaseProxy(request,env,json):await api(request,env);
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
  if(env.ASSETS)return env.ASSETS.fetch(request);
  return new Response('Static assets unavailable',{status:503});
 }catch(error){if(!(error instanceof ApiError)&&![401,503].includes(error.status))console.error('heartsea-api-failure',error.code||error.name,error instanceof TypeError?error.message:'operation failed');const known=error instanceof ApiError||[401,503].includes(error.status);return json({error:known?error.message:'雲端操作暫時失敗，請保留本機紀錄並稍後重試。'},known?error.status:503);}
}};

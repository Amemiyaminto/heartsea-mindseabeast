import '../dist/growth-core.js';
import '../dist/reflection-core.js';
import '../dist/test-history-core.js';
import '../dist/learning-core.js';
import '../dist/member-data.js';
export const normalizeMemberState=globalThis.MindseaMemberData.normalize;
export const SYNC_NOTICE='2026-12-09-auto-backup-v1';
export async function memberStateRoute({request,path,db,user,now,body,json,fail,stmt}){
 if(!['/api/member/state','/api/member/preferences'].includes(path))return null;
 const preference=await stmt(db,'SELECT enabled,notice_version FROM member_preferences WHERE user_id=?',user.id).first();
 if(path==='/api/member/preferences'&&request.method==='GET')return json({enabled:preference?!!preference.enabled:true,configured:!!preference,current:preference?.notice_version===SYNC_NOTICE,automatic:true,noticeVersion:SYNC_NOTICE});
 if(path==='/api/member/preferences'&&request.method==='POST'){
  const data=await body(request);if(typeof data.enabled!=='boolean'||data.noticeVersion!==SYNC_NOTICE)fail(400,'備份設定已更新，請重新連線。');
  await db.batch([stmt(db,'INSERT INTO users(id,created_at,cloud,statistics) VALUES(?,?,?,0) ON CONFLICT(id) DO UPDATE SET cloud=CASE WHEN excluded.cloud=1 THEN 1 ELSE users.cloud END',user.id,now,+data.enabled),stmt(db,'INSERT INTO member_preferences(user_id,enabled,notice_version,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET enabled=excluded.enabled,notice_version=excluded.notice_version,updated_at=excluded.updated_at',user.id,+data.enabled,SYNC_NOTICE,now),...(!data.enabled?[stmt(db,'UPDATE users SET cloud=0,statistics=0 WHERE id=?',user.id),stmt(db,'DELETE FROM statistics_cache')]:[])]);
  // This records a service setting, not a fabricated explicit consent. Statistics stay separate.
  return json({enabled:data.enabled,configured:true,current:true,automatic:true,noticeVersion:SYNC_NOTICE});
 }
 const get=()=>stmt(db,'SELECT revision,payload_json,updated_at FROM member_states WHERE user_id=?',user.id).first();
 if(request.method==='GET'&&path==='/api/member/state'){
  const row=await get();return json(row?{revision:row.revision,updatedAt:row.updated_at,state:JSON.parse(row.payload_json)}:{revision:0,updatedAt:null,state:null});
 }
 if(request.method==='POST'&&path==='/api/member/state'){
  if(!preference?.enabled||preference.notice_version!==SYNC_NOTICE)fail(403,'自動備份已暫停或設定已更新，請回會員中心重新連線。');
  const data=await body(request,2*1024*1024),state=normalizeMemberState(data.state);
  if(!state||!Number.isSafeInteger(data.revision)||data.revision<0||data.revision>=2147483647)fail(400,'同步內容或版本不正確，原資料已保留。');
  const deleted=new Set((await stmt(db,'SELECT client_id FROM record_deletions WHERE user_id=?',user.id).all()).results.map(r=>r.client_id));
  state.history.records=state.history.records.filter(r=>!deleted.has(r.id));
  const payload=JSON.stringify(state);
  // Compare-and-swap is a single atomic SQL statement, including the first write.
  const result=data.revision===0
   ?await stmt(db,'INSERT INTO member_states(user_id,revision,payload_json,updated_at) SELECT ?,1,?,? WHERE EXISTS(SELECT 1 FROM member_preferences WHERE user_id=? AND enabled=1) ON CONFLICT(user_id) DO NOTHING',user.id,payload,now,user.id).run()
   :await stmt(db,'UPDATE member_states SET revision=revision+1,payload_json=?,updated_at=? WHERE user_id=? AND revision=? AND EXISTS(SELECT 1 FROM member_preferences WHERE user_id=? AND enabled=1)',payload,now,user.id,data.revision,user.id).run();
  if((result.meta?.changes??result.changes)!==1)fail(409,'另一台裝置已更新，請先下載兩份備份，再選擇要使用的版本。');
  return json({revision:data.revision+1,updatedAt:now});
 }
 if(request.method==='DELETE'&&path==='/api/member/state'){
  const data=await body(request);if(!Number.isSafeInteger(data.revision)||data.revision<0)fail(400,'請先重新讀取同步版本。');
  const current=await get();if((current?.revision||0)!==data.revision)fail(409,'另一台裝置已更新，請重新讀取。');
  // A tombstone keeps revisions monotonic so a stale tab cannot recreate deleted data.
  const result=await stmt(db,'UPDATE member_states SET revision=revision+1,payload_json=\'null\',updated_at=? WHERE user_id=? AND revision=?',now,user.id,data.revision).run();
  if(current&&(result.meta?.changes??result.changes)!==1)fail(409,'另一台裝置已更新，請重新讀取。');
  await stmt(db,'UPDATE member_preferences SET enabled=0,updated_at=? WHERE user_id=?',now,user.id).run();
  return json({deleted:true,revision:current?data.revision+1:0,updatedAt:now});
 }
 return null;
}

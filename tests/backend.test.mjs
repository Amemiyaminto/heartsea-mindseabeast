import {SYNC_NOTICE} from '../server/member-state.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../server/worker.mjs';
import {CATALOG,H,NOTICE_VERSION} from '../server/definitions.mjs';
function database(){
 const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON;');for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(fs.readFileSync('drizzle/'+file,'utf8'));
 const db={prepare(query){let params=[];return {bind(...values){params=values;return this;},async first(){return sql.prepare(query).get(...params)||null;},async all(){return {results:sql.prepare(query).all(...params)};},async run(){return sql.prepare(query).run(...params);}};},async batch(items){sql.exec('BEGIN');try{const results=[];for(const item of items)results.push(await item.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}};return {db,sql};
}
function client(env,id='alice'){
 return async(path,method='GET',data,extra={})=>{const headers={'Content-Type':'application/json',Origin:'https://heartsea.test','X-Mindsea-Account':id,...(id?{'oai-authenticated-user-id':id}:{}),...extra};const response=await worker.fetch(new Request('https://heartsea.test/api/'+path,{method,headers,...(data===undefined?{}:{body:JSON.stringify(data)})}),env);return {status:response.status,data:await response.json()};};
}
const preferences=(cloud=true,statistics=false)=>({cloud,statistics,noticeVersion:NOTICE_VERSION});
const submission=(testId='values',clientId=crypto.randomUUID())=>({clientId,source:'completed',testId,questionnaireVersion:CATALOG.find(v=>v.testId===testId).questionnaireVersion,answers:Array(testId==='harbor'?18:12).fill(0)});
test('Missing identity/database and cross-origin writes fail closed',async()=>{
 const {db}=database(),env={DB:db},anon=client(env,'');assert.equal((await anon('attempts')).status,401);
 assert.equal((await client({})('session')).data.available,false);
 assert.equal((await client({})('attempts')).status,503);
 assert.equal((await client(env)('preferences','POST',preferences(),{Origin:'https://evil.test'})).status,403);
 assert.equal((await client(env)('preferences','POST',preferences(),{'X-Mindsea-Account':'other'})).status,409);
});
test('Consent is explicit, statistics optional and account separation enforced for all reads/deletes',async()=>{
 const {db,sql}=database(),env={DB:db},alice=client(env),bob=client(env,'bob');
 assert.equal((await alice('attempts','POST',submission())).status,403);
 assert.equal((await alice('preferences','POST',preferences())).status,200);
 const created=await alice('attempts','POST',submission());assert.equal(created.status,201);const id=created.data.record.id;
 assert.equal((await bob('attempts')).data.records.length,0);assert.equal((await bob('attempts/'+id)).status,404);assert.equal((await bob('attempts/'+id,'DELETE',{})).status,404);
 assert.equal((await alice('session')).data.statistics,false);assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM answers').get().n,12);
 assert.equal((await alice('attempts/'+id,'DELETE',{})).status,200);assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM answers').get().n,0);
});
test('Published server-scored tests ignore client scores; repeat submissions are idempotent and conflicts reject',async()=>{
 const {db,sql}=database(),alice=client({DB:db});await alice('preferences','POST',preferences());
 for(const testId of H.IDS.filter(id=>id!=='heartsource'&&id!=='friendship')){const payload={...submission(testId),result:{title:'fake',dimensions:[999]},userId:'bob'};const a=await alice('attempts','POST',payload);assert.equal(a.status,201);assert.notEqual(a.data.record.result.title,'fake');assert.ok(H.normalizeRecord(a.data.record));assert.equal(a.data.record.answers.length,testId==='harbor'?18:12);const b=await alice('attempts','POST',payload);assert.equal(b.status,200);assert.equal(b.data.record.id,a.data.record.id);payload.answers[0]=1;assert.equal((await alice('attempts','POST',payload)).status,409);}
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM attempts').get().n,8);assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM answers').get().n,102);
 const stale=submission();stale.questionnaireVersion='old';assert.equal((await alice('attempts','POST',stale)).status,409);
 const broken=submission();broken.answers=[0];assert.equal((await alice('attempts','POST',broken)).status,400);
});
test('Imports retain reported dates and frozen words; none contributes to statistics',async()=>{
 const {db}=database(),alice=client({DB:db});await alice('preferences','POST',preferences(true,true));
 const snapshot=H.captureLegacy(CATALOG[0].definition,Array(12).fill(0),{id:'old',savedAt:'2026-11-19T00:00:00.000Z',origin:'legacy-import'});snapshot.result.summary='<script>private</script>';
 const imported=await alice('attempts','POST',{source:'local-import',clientId:'old',snapshot});assert.equal(imported.status,201);assert.equal(imported.data.record.completedAt,null);assert.equal(imported.data.record.savedAt,snapshot.savedAt);assert.equal(imported.data.record.result.summary,snapshot.result.summary);
 assert.equal((await alice('attempts/'+imported.data.record.id)).data.source,'local-import');
});
test('Pagination, per-user rate limiting and account deletion preserve other accounts',async()=>{
 const {db,sql}=database(),alice=client({DB:db}),bob=client({DB:db},'bob');await alice('preferences','POST',preferences());await bob('preferences','POST',preferences());await bob('attempts','POST',submission());
 for(let i=0;i<20;i++)assert.equal((await alice('attempts','POST',submission('values','id-'+i))).status,201);
 assert.equal((await alice('attempts','POST',submission())).status,429);
 sql.prepare("UPDATE attempts SET received_at='2026-01-01T00:00:00.000Z' WHERE user_id='alice'").run();assert.equal((await alice('attempts','POST',submission())).status,201);
 const page=await alice('attempts');assert.equal(page.data.records.length,20);assert.ok(page.data.cursor);assert.equal((await alice('attempts?cursor='+encodeURIComponent(page.data.cursor))).data.records.length,1);
 assert.equal((await alice('attempts?cursor=broken')).status,400);
 await alice('account-data','DELETE',{});assert.equal((await alice('attempts')).data.records.length,0);assert.equal((await bob('attempts')).data.records.length,1);assert.equal((await alice('session')).data.cloud,false);
});
test('Statistics require admin, suppress small cohorts and count one latest opted-in verified attempt',async()=>{
 const {db,sql}=database(),env={DB:db,ADMIN_USER_IDS:'owner'},admin=client(env,'owner');
 assert.equal((await client(env)('admin/statistics')).status,403);
 for(let i=0;i<9;i++){const u=client(env,'person-'+i);await u('preferences','POST',preferences(true,true));await u('attempts','POST',submission());}
 let result=await admin('admin/statistics');assert.equal(result.status,200);assert.equal(result.data.groups[0].suppressed,true);assert.ok(!('participants' in result.data.groups[0]));
 const tenth=client(env,'person-9');await tenth('preferences','POST',preferences(true,true));await tenth('attempts','POST',submission());
 result=await admin('admin/statistics');assert.equal(result.data.groups[0].participants,10);
 await tenth('attempts','POST',submission());sql.prepare('DELETE FROM statistics_cache').run();assert.equal((await admin('admin/statistics')).data.groups[0].participants,10);
 await tenth('preferences','POST',preferences(true,false));result=await admin('admin/statistics');assert.equal(result.data.groups[0].suppressed,true);
 assert.ok(!JSON.stringify(result.data).includes('person-'));assert.ok(!JSON.stringify(result.data).includes('snapshot_json'));
});
test('A rare result hides its whole distribution, not just a reconstructable cell',async()=>{
 const {db}=database(),env={DB:db,ADMIN_USER_IDS:'owner'};
 for(let i=0;i<11;i++){const u=client(env,'sample-'+i);await u('preferences','POST',preferences(true,true));const p=submission('self');p.answers=Array.from({length:12},(_,n)=>i===10?(n<3?4:0):(n>=3&&n<6?4:0));await u('attempts','POST',p);}
 const stats=(await client(env,'owner')('admin/statistics')).data.groups.find(g=>g.testId==='self');assert.equal(stats.participants,11);assert.equal(stats.resultGroups,null);assert.equal(stats.questions[0].counts,null);
});
test('Unknown imported question text stays only in the deletable private snapshot',async()=>{
 const {db,sql}=database(),alice=client({DB:db});await alice('preferences','POST',preferences());
 const snapshot=H.captureLegacy(CATALOG[0].definition,Array(12).fill(0),{id:'private-import',origin:'legacy-import'});
 snapshot.questionnaireVersion='private-unknown-version';snapshot.questions[0].text='這段私人文字不應留在共用題庫';
 const response=await alice('attempts','POST',{source:'local-import',clientId:'private-import',snapshot});assert.equal(response.status,201);
 assert.ok(!JSON.stringify(sql.prepare('SELECT * FROM test_versions').all()).includes(snapshot.questions[0].text));
 assert.ok(!JSON.stringify(sql.prepare('SELECT * FROM test_versions').all()).includes(snapshot.questionnaireVersion));
 await alice('account-data','DELETE',{});assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM attempts').get().n,0);assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM answers').get().n,0);
});

const memberSnapshot=()=>({schemaVersion:1,garden:globalThis.MindseaGrowth.fresh(),reflection:globalThis.MindseaReflection.fresh(),history:H.fresh(),answers:{values:{answers:Array(12).fill(null),index:0}}});
const syncPreference={enabled:true,noticeVersion:SYNC_NOTICE};
test('Full backup settings are private; arbitrary owners and invalid snapshots cannot bypass validation',async()=>{
 const {db,sql}=database(),env={DB:db,ADMIN_USER_IDS:'admin'},alice=client(env),bob=client(env,'bob');const state=memberSnapshot();state.reflection.draft.event='只屬於我的私人文字';
 assert.equal((await alice('member/state','POST',{revision:0,state})).status,403);
 assert.equal((await alice('member/preferences','POST',syncPreference)).status,200);
 assert.equal((await alice('member/state','POST',{revision:0,state,userId:'bob'})).status,200);
 assert.equal((await alice('member/state')).data.state.reflection.draft.event,state.reflection.draft.event);
 assert.equal((await bob('member/state')).data.state,null);
 const invalid=structuredClone(state);invalid.reflection.draft.event='x'.repeat(601);
 assert.equal((await alice('member/state','POST',{revision:1,state:invalid})).status,400);
 assert.equal((await alice('member/state')).data.revision,1);
 assert.ok(!JSON.stringify((await client(env,'admin')('admin/statistics')).data).includes(state.reflection.draft.event));
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM attempts').get().n,0);
});
test('Concurrent devices use atomic revisions; stale writes, stale deletes and resurrection are rejected',async()=>{
 const {db}=database(),alice=client({DB:db});const state=memberSnapshot();await alice('member/preferences','POST',syncPreference);
 assert.equal((await alice('member/state','POST',{revision:9,state})).status,409);
 assert.equal((await alice('member/state','POST',{revision:0,state})).data.revision,1);
 assert.equal((await alice('member/state','POST',{revision:0,state})).status,409);
 state.garden.pets.kun.xp=80;assert.equal((await alice('member/state','POST',{revision:1,state})).data.revision,2);
 assert.equal((await alice('member/state','DELETE',{revision:1})).status,409);
 assert.equal((await alice('member/state','DELETE',{revision:2})).data.revision,3);
 assert.equal((await alice('member/state')).data.state,null);
 assert.equal((await alice('member/state','POST',{revision:2,state})).status,403);
 await alice('member/preferences','POST',syncPreference);
 assert.equal((await alice('member/state','POST',{revision:0,state})).status,409);
 assert.equal((await alice('member/state','POST',{revision:3,state})).data.revision,4);
 await alice('member/preferences','POST',{...syncPreference,enabled:false});
 assert.equal((await alice('member/state','POST',{revision:4,state})).status,403);
});
test('Test-only deletion preserves full member backups; full deletion leaves the other account intact',async()=>{
 const {db,sql}=database(),alice=client({DB:db}),bob=client({DB:db},'bob');
 for(const u of [alice,bob]){await u('member/preferences','POST',syncPreference);await u('member/state','POST',{revision:0,state:memberSnapshot()});await u('preferences','POST',preferences());await u('attempts','POST',submission());}
 await alice('test-data','DELETE',{});assert.ok((await alice('member/state')).data.state);assert.equal((await alice('attempts')).data.records.length,0);
 await alice('account-data','DELETE',{});assert.equal((await alice('member/state')).data.state,null);assert.equal((await alice('member/preferences')).data.enabled,false);
 assert.ok((await bob('member/state')).data.state);assert.equal((await bob('attempts')).data.records.length,1);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM member_states').get().n,1);
});

test('New heartsource responses are server scored; twelve-way ties and old history remain independent',async()=>{
 const {db}=database(),alice=client({DB:db}),v=CATALOG.find(v=>v.testId==='heartsource');await alice('preferences','POST',preferences());
 const input={clientId:'heartsource-new',source:'completed',testId:'heartsource',questionnaireVersion:v.questionnaireVersion,answers:Array(36).fill(2),result:{title:'forged'}};
 const r=await alice('attempts','POST',input);assert.equal(r.status,201);assert.notEqual(r.data.record.result.title,'forged');assert.equal(r.data.record.result.matches.length,12);assert.equal(r.data.record.questions.length,36);assert.equal(r.data.record.scoringVersion,'heartsource-1');
 assert.equal((await alice('attempts','POST',{...input,clientId:'bad-length',answers:Array(12).fill(2)})).status,400);
 assert.equal((await alice('attempts','POST',input)).data.idempotent,true);
 assert.equal((await client({DB:db},'bob')('attempts/'+r.data.record.id)).status,404);
});
test('Older settings expose the required automatic-backup upgrade while private text stays out of statistics',async()=>{
 const {db,sql}=database(),alice=client({DB:db}),snapshot=memberSnapshot();snapshot.learning=globalThis.MindseaLearning.fresh();snapshot.learning.flow=[{id:'only-alice',at:'2026-12-04T00:00:00Z',emotion:'生氣',intensity:9,note:'Never send my note to statistics'}];
 await alice('member/preferences','POST',syncPreference);sql.prepare('UPDATE member_preferences SET notice_version=? WHERE user_id=?').run('2026-12-03-members-v1','alice');
 assert.equal((await alice('member/preferences')).data.enabled,true);assert.equal((await alice('member/preferences')).data.current,false);assert.equal((await alice('member/state','POST',{revision:0,state:snapshot})).status,403);
 assert.equal((await alice('member/preferences','POST',syncPreference)).status,200);assert.equal((await alice('member/state','POST',{revision:0,state:snapshot})).status,200);
 const state=(await alice('member/state')).data.state;assert.equal(state.learning.flow[0].note,snapshot.learning.flow[0].note);
 assert.equal((await client({DB:db},'bob')('member/state')).data.state,null);
 const stats=(await client({DB:db,ADMIN_USER_IDS:'owner'},'owner')('admin/statistics')).data;assert.ok(!JSON.stringify(stats).includes('Never send'));
});

test('Default backup is a service setting, not statistical consent; pause and deletion persist',async()=>{
 const {db,sql}=database(),alice=client({DB:db});
 const initial=await alice('member/preferences');assert.equal(initial.data.enabled,true);assert.equal(initial.data.configured,false);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM users').get().n,0);
 await alice('member/preferences','POST',syncPreference);
 assert.equal((await alice('session')).data.cloud,true);assert.equal((await alice('session')).data.statistics,false);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM consents').get().n,0);
 await alice('member/state','POST',{revision:0,state:memberSnapshot()});
 await alice('preferences','POST',preferences());
 await alice('member/preferences','POST',{...syncPreference,enabled:false});
 assert.equal((await alice('session')).data.cloud,false);assert.equal((await alice('session')).data.statistics,false);
 assert.equal((await alice('member/preferences')).data.configured,true);
 assert.equal((await alice('member/state','POST',{revision:1,state:memberSnapshot()})).status,403);
 await alice('account-data','DELETE',{});
 const after=(await alice('member/preferences')).data;assert.equal(after.enabled,false);assert.equal(after.configured,true);
 assert.equal((await alice('member/state')).data.state,null);
 assert.equal((await alice('member/state','POST',{revision:0,state:memberSnapshot()})).status,403);
});

test('Unified records return snapshots, delete across devices, prune backups and reject stale resurrection',async()=>{
 const {db}=database(),alice=client({DB:db}),bob=client({DB:db},'bob');
 await alice('member/preferences','POST',syncPreference);await bob('member/preferences','POST',syncPreference);
 const data=submission('romance','original-client'),saved=await alice('attempts','POST',data),state=memberSnapshot();
 const local={...saved.data.record,id:data.clientId};state.history.records=[local];await alice('member/state','POST',{revision:0,state});
 const list=await alice('attempts');assert.equal(list.data.records[0].record.id,data.clientId);assert.deepEqual(list.data.records[0].record.answers,data.answers);
 assert.equal((await bob('records/'+data.clientId,'DELETE',{})).status,200);assert.equal((await alice('attempts')).data.records.length,1);
 assert.equal((await alice('records/'+data.clientId,'DELETE',{})).status,200);assert.equal((await alice('attempts')).data.records.length,0);
 assert.deepEqual((await alice('record-deletions')).data.clientIds,[data.clientId]);assert.equal((await alice('attempts','POST',data)).status,410);
 const backup=await alice('member/state');assert.equal(backup.data.state.history.records.length,0);
 const stale={...state};assert.equal((await alice('member/state','POST',{revision:backup.data.revision,state:stale})).status,200);
 assert.equal((await alice('member/state')).data.state.history.records.length,0);
 assert.equal((await alice('attempts','POST',{clientId:data.clientId,source:'local-import',snapshot:local})).status,410);
 assert.equal((await bob('record-deletions')).data.clientIds.length,1);
});

test('The original story is server scored, preserves its full narrative, and round-trips through account history',async()=>{
 const {db}=database(),alice=client({DB:db}),bob=client({DB:db},'bob'),v=CATALOG.find(v=>v.testId==='harbor');
 await alice('member/preferences','POST',syncPreference);await bob('member/preferences','POST',syncPreference);
 const answers=v.definition.questions.map(q=>q.d===4?3:0),payload={...submission('harbor','story-client'),answers,result:{title:'fake',story:{id:'fake'}}};
 const saved=await alice('attempts','POST',payload);assert.equal(saved.status,201);assert.equal(saved.data.record.mode,'story');assert.equal(saved.data.record.scoringVersion,'story-1');assert.equal(saved.data.record.result.title,'留白海島');assert.equal(saved.data.record.result.story.id,'space');assert.equal(saved.data.record.result.dimensions.length,6);assert.ok(H.normalizeRecord(saved.data.record));
 const list=await alice('attempts');assert.equal(list.data.records[0].record.result.story.sentence,v.definition.types[4].sentence);assert.equal((await bob('attempts')).data.records.length,0);
 const snapshot=memberSnapshot();snapshot.answers.harbor={answers:[...answers],index:17};snapshot.history.records=[{...saved.data.record,id:'story-client'}];
 assert.equal((await alice('member/state','POST',{revision:0,state:snapshot})).status,200);const backup=await alice('member/state');assert.equal(backup.data.state.answers.harbor.answers.length,18);assert.equal(backup.data.state.history.records[0].result.story.share,v.definition.types[4].share);
 assert.equal((await alice('attempts','POST',payload)).data.idempotent,true);assert.equal((await alice('records/story-client','DELETE',{})).status,200);assert.equal((await alice('member/state')).data.state.history.records.length,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../server/worker.mjs';
import {H,CATALOG,NOTICE_VERSION} from '../server/definitions.mjs';
const F=globalThis.MindseaFriend;
const now='2026-12-21T00:00:00.000Z',expiresAt='2027-01-20T00:00:00.000Z',token='11111111-1111-4111-8111-111111111111';
const sample=(role='host',answers=Array(12).fill(0))=>F.record({id:'friend-example',role,questions:F.QUESTIONS,answers,referenceAnswers:Array(12).fill(0),inviteToken:token,expiresAt,now});
function database(){
 const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON;');for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(fs.readFileSync('drizzle/'+file,'utf8'));
 return {sql,db:{prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(){return sql.prepare(query).get(...args)||null;},async all(){return {results:sql.prepare(query).all(...args)};},async run(){return sql.prepare(query).run(...args);}};},async batch(items){sql.exec('BEGIN');try{const result=[];for(const item of items)result.push(await item.run());sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}}}};
}
function client(env,user='alice'){
 return async(path,method='GET',data,extra={})=>{const headers={'Content-Type':'application/json',Origin:'https://heartsea.test','X-Mindsea-Account':user,...(user?{'oai-authenticated-user-id':user}:{}),...extra};const r=await worker.fetch(new Request('https://heartsea.test/api/'+path,{method,headers,...(data===undefined?{}:{body:JSON.stringify(data)})}),env);return {status:r.status,data:await r.json()};};
}
const enable=u=>u('preferences','POST',{cloud:true,statistics:false,noticeVersion:NOTICE_VERSION});
const create=(answers=Array(12).fill(0),id=crypto.randomUUID())=>({clientId:id,questionnaireVersion:F.VERSION,answers});
const guess=answers=>({questionnaireVersion:F.VERSION,answers});
test('Original preference invitations allow six to twelve choices and never fabricate omitted answers',()=>{
 assert.equal(F.QUESTIONS.length,12);assert.equal(new Set(F.QUESTIONS.map(q=>q.id)).size,12);
 assert.equal(F.select([...Array(6).fill(1),...Array(6).fill(null)]).questions.length,6);
 assert.throws(()=>F.select([...Array(5).fill(0),...Array(7).fill(null)]));
 for(const answers of [Array(11).fill(0),Array(12).fill(2),Array(12).fill(false)])assert.throws(()=>F.select(answers));
 const r=F.compare(F.QUESTIONS,Array(12).fill(0),[...Array(7).fill(0),...Array(5).fill(1)]);assert.equal(r.correct,7);assert.equal(r.percent,58);assert.equal(r.dimensions.reduce((n,d)=>n+d.max,0),12);
});
test('Friend records validate exact frozen questions, references and server result counts; default AI export omits share secrets',async()=>{
 const host=sample(),guest=sample('guest',Array(12).fill(1));assert.deepEqual(H.normalizeRecord(host),host);assert.deepEqual(H.normalizeRecord(guest),guest);
 for(const mutate of [r=>r.result.title='fake score',r=>r.questions[0].text='private custom text',r=>r.friend.referenceAnswers[0]=2,r=>r.answers.pop()]){const r=structuredClone(guest);mutate(r);assert.equal(H.normalizeRecord(r),null);}
 await import('../dist/collection-core.js');const C=globalThis.MindseaCollection,bundle=C.aiBundle([guest],{includeAnswers:false});
 assert.ok(!JSON.stringify(bundle).includes(token));assert.ok(!JSON.stringify(bundle).includes('referenceAnswers'));assert.ok(!JSON.stringify(bundle).includes('responses'));
 assert.equal(C.aiBundle([guest],{includeAnswers:true}).records[0].responses.length,12);
 const url=F.url('https://heartsea.test','/',token);assert.equal(url,'https://heartsea.test/#friend/invite/'+token);assert.ok(!url.includes('answers'));
});
test('Creator drafts and guess drafts remain valid in account snapshots without becoming a new local data domain',async()=>{
 const d=F.fresh();d.host=F.blank();assert.equal(F.hasProgress(d),false);d.host.answers[0]=1;assert.equal(F.hasProgress(d),true);assert.deepEqual(F.normalizeDrafts(d),d);
 const invalid=structuredClone(d);invalid.host.answers[2]=2;assert.equal(F.normalizeDrafts(invalid),null);
 const D=globalThis.MindseaMemberData;const state={schemaVersion:1,garden:MindseaGrowth.fresh(),reflection:MindseaReflection.fresh(),history:H.fresh(),answers:{friendship:d}};
 assert.deepEqual(D.normalize(state),state);assert.equal(D.isEmpty(state),false);
});
test('Invitation preview requires verified identity and never returns the creator answers or identity to a guesser',async()=>{
 const {db,sql}=database(),env={DB:db},alice=client(env),bob=client(env,'bob');await enable(alice);await enable(bob);
 const input=create(),created=await alice('friend/invites','POST',input);assert.equal(created.status,201);const host=created.data.record,t=host.friend.token;
 assert.ok(H.normalizeRecord(host));assert.equal((await client(env,'')('friend/invites/'+t)).status,401);
 const preview=await bob('friend/invites/'+t);assert.equal(preview.status,200);assert.equal(preview.data.isOwner,false);assert.equal(preview.data.questions.length,12);
 for(const key of ['answers','referenceAnswers','record','userId','user_id','ownerRecordId','snapshot_json'])assert.ok(!(key in preview.data));
 assert.ok(!JSON.stringify(preview.data).includes('alice'));
 const mine=await alice('friend/invites/'+t);assert.equal(mine.data.ownerRecordId,host.id);
 assert.equal((await alice('friend/invites','POST',input)).data.idempotent,true);assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM friend_invites').get().n,1);
 assert.equal((await alice('friend/invites','POST',{...input,answers:Array(12).fill(1)})).status,409);
});
test('Guesses are server scored, independently saved, idempotent and immutable even with forged client results',async()=>{
 const {db,sql}=database(),env={DB:db},alice=client(env),bob=client(env,'bob');await enable(alice);await enable(bob);
 const host=(await alice('friend/invites','POST',create())).data.record,t=host.friend.token,endpoint='friend/invites/'+t+'/guess';
 assert.equal((await alice(endpoint,'POST',guess(Array(12).fill(0)))).status,400);
 assert.equal((await bob(endpoint,'POST',guess([0]))).status,400);
 const saved=await bob(endpoint,'POST',{...guess(Array(12).fill(1)),score:100,result:{title:'forged'}});assert.equal(saved.status,201);assert.equal(saved.data.record.result.dimensions.reduce((n,d)=>n+d.raw,0),0);assert.ok(!saved.data.record.id.includes(t));
 assert.equal((await bob(endpoint,'POST',guess(Array(12).fill(1)))).data.idempotent,true);
 assert.equal((await bob(endpoint,'POST',guess(Array(12).fill(0)))).status,409);
 assert.equal((await alice('attempts/'+saved.data.serverId)).status,404);assert.equal((await bob('attempts/'+saved.data.serverId)).status,200);
 assert.equal((await bob('attempts')).data.records.length,1);assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM answers').get().n,24);
 const prior=await bob('friend/invites/'+t);assert.equal(prior.data.previous.id,saved.data.record.id);
 assert.equal((await bob('attempts','POST',{clientId:'bypass',source:'completed',testId:'friendship',questionnaireVersion:F.VERSION,answers:Array(12).fill(0)})).status,400);
});
test('Skipping only affects the selected invitation, never scores unanswered questions as matches',async()=>{
 const {db}=database(),env={DB:db},alice=client(env),bob=client(env,'bob');await enable(alice);await enable(bob);
 const host=(await alice('friend/invites','POST',create([...Array(6).fill(1),...Array(6).fill(null)]))).data.record;
 const r=await bob('friend/invites/'+host.friend.token+'/guess','POST',guess(Array(6).fill(1)));assert.equal(r.status,201);assert.equal(r.data.record.questions.length,6);assert.equal(r.data.record.result.dimensions.reduce((n,d)=>n+d.raw,0),6);
});
test('Cross-origin writes, account changes, paused recording, expired or revoked links fail without leaking records',async()=>{
 const {db,sql}=database(),env={DB:db},alice=client(env),bob=client(env,'bob');await enable(alice);await enable(bob);
 assert.equal((await alice('friend/invites','POST',create(),{Origin:'https://other.test'})).status,403);
 assert.equal((await alice('friend/invites','POST',create(),{'X-Mindsea-Account':'bob'})).status,409);
 const host=(await alice('friend/invites','POST',create())).data.record,endpoint='friend/invites/'+host.friend.token;
 await bob('preferences','POST',{cloud:false,statistics:false,noticeVersion:NOTICE_VERSION});assert.equal((await bob(endpoint+'/guess','POST',guess(Array(12).fill(0)))).status,403);await enable(bob);
 sql.prepare("UPDATE friend_invites SET expires_at='2020-01-01T00:00:00.000Z'").run();assert.equal((await bob(endpoint)).status,410);
 await alice('records/'+host.id,'DELETE',{});assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM friend_invites').get().n,0);assert.equal((await bob(endpoint)).status,404);
});
test('Deleting an invitation revokes access but preserves a friend’s saved result; deleting that result cannot resurrect it',async()=>{
 const {db,sql}=database(),env={DB:db},alice=client(env),bob=client(env,'bob');await enable(alice);await enable(bob);
 const host=(await alice('friend/invites','POST',create())).data.record,endpoint='friend/invites/'+host.friend.token,other=(await bob(endpoint+'/guess','POST',guess(Array(12).fill(0)))).data.record;
 await bob('records/'+other.id,'DELETE',{});assert.equal((await bob(endpoint+'/guess','POST',guess(Array(12).fill(0)))).status,410);
 const next=(await alice('friend/invites','POST',create())).data.record;
 await bob('friend/invites/'+next.friend.token+'/guess','POST',guess(Array(12).fill(0)));
 await alice('account-data','DELETE',{});assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM friend_invites').get().n,0);assert.equal((await bob('attempts')).data.records.length,1);
 assert.equal((await alice('session')).data.cloud,false);
});
test('The friendship game has its own immutable release and never appears in anonymous psychology statistics',async()=>{
 const prior=JSON.parse(fs.readFileSync('server/published-catalog.json','utf8'));assert.equal(prior.length,10);assert.equal(prior.find(v=>v.testId==='friendship').questionnaireVersion,F.VERSION);
 const {db}=database(),env={DB:db,ADMIN_USER_IDS:'admin'},alice=client(env);await enable(alice);await alice('friend/invites','POST',create());
 const stats=await client(env,'admin')('admin/statistics');assert.equal(stats.status,200);assert.ok(!stats.data.groups.some(g=>g.testId==='friendship'));assert.equal(stats.data.groups.length,9);
});

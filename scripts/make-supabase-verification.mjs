import fs from 'node:fs';
import {CATALOG,score} from '../server/definitions.mjs';
import '../dist/growth-core.js';
import '../dist/reflection-core.js';
import '../dist/learning-core.js';
const ids=['00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'];
const owner=ids.map(id=>'supabase:'+id),now='2026-12-04T00:00:00.000Z';
const literal=s=>"'"+String(s).replaceAll("'","''")+"'";
const call=ops=>'public.heartsea_backend_v2('+literal(JSON.stringify(ops))+"::jsonb)";
const op=(operation,args)=>({operation,args});
const state={schemaVersion:1,garden:globalThis.MindseaGrowth.fresh(),reflection:globalThis.MindseaReflection.fresh(),history:globalThis.MindseaTestHistory.fresh(),answers:{},learning:globalThis.MindseaLearning.fresh()};
state.reflection.draft.event='synthetic transaction test';
state.learning.progress['name-feelings']={status:'tried',at:now,tried:true};
state.learning.flow.push({id:'synthetic-flow',at:now,emotion:'平靜',intensity:3,note:'synthetic private note'});
state.learning.heartsource.answers[0]=3;
const fixtures=[];
for(let i=0;i<2;i++){
 const id=String(i+1).repeat(64),v=CATALOG.find(v=>v.testId==='heartsource'),record=score(v,Array(36).fill(2),id,now,null);
 fixtures.push(op('preferences_save',[owner[i],now,1,0]),op('consent_insert',['qa-consent-'+i,owner[i],'2026-12-02-v1',1,0,now]),op('attempt_insert',[id,owner[i],'qa-client',v.id,now,'completed','f'.repeat(64),JSON.stringify(record)]));
 record.questions.forEach((q,k)=>fixtures.push(op('answer_insert',[id,k,q.id,record.answers[k]])));
 fixtures.push(op('member_preferences_save',[owner[i],1,'2026-12-04-learning-v1',now]));
}
let sql=`-- Synthetic fixtures only. The enclosing transaction rolls back ALL auth/application changes.\nBEGIN;\nINSERT INTO auth.users(id,email,email_confirmed_at) VALUES\n`+ids.map((id,i)=>`(${literal(id)},'heartsea-transaction-${i}@example.invalid',now())`).join(',\n')+';\nSELECT '+call(fixtures)+';\n';
sql+=`DO $verify$\nDECLARE result jsonb; failed boolean:=false;\nBEGIN\n`;
sql+=` result:=${call([op('state_insert',[owner[0],JSON.stringify(state),now,owner[0]])])};\n IF (result->0->'meta'->>'changes')::integer<>1 THEN RAISE EXCEPTION 'first snapshot'; END IF;\n`;
sql+=` result:=${call([op('state_insert',[owner[0],JSON.stringify(state),now,owner[0]])])};\n IF (result->0->'meta'->>'changes')::integer<>0 THEN RAISE EXCEPTION 'duplicate first revision'; END IF;\n`;
sql+=` result:=${call([op('state_update',[JSON.stringify(state),now,owner[0],1,owner[0]])])};\n IF (result->0->'meta'->>'changes')::integer<>1 THEN RAISE EXCEPTION 'revision update'; END IF;\n`;
sql+=` result:=${call([op('state_update',[JSON.stringify(state),now,owner[0],1,owner[0]])])};\n IF (result->0->'meta'->>'changes')::integer<>0 THEN RAISE EXCEPTION 'stale revision accepted'; END IF;\n`;
sql+=` BEGIN\n PERFORM ${call([op('preferences_save',[owner[0],now,0,0]),op('invalid_operation',[])])};\n EXCEPTION WHEN OTHERS THEN failed:=true; END;\n IF NOT failed OR (SELECT cloud FROM heartsea.users WHERE id=${literal(owner[0])})<>1 THEN RAISE EXCEPTION 'batch rollback'; END IF;\n`;
sql+=` result:=${call([op('member_preferences',[owner[0]]),op('state_get',[owner[0]])])};\n IF result->0->'results'->0->>'notice_version' IS DISTINCT FROM '2026-12-04-learning-v1' THEN RAISE EXCEPTION 'renewed consent missing'; END IF;\n IF ((result->1->'results'->0->>'payload_json')::jsonb->'learning') IS DISTINCT FROM ${literal(JSON.stringify(state.learning))}::jsonb THEN RAISE EXCEPTION 'private learning round trip'; END IF;\n IF has_function_privilege('authenticated','public.heartsea_backend_v2(jsonb)','execute') OR has_function_privilege('anon','public.heartsea_backend_v2(jsonb)','execute') THEN RAISE EXCEPTION 'RPC exposed'; END IF;\n IF has_table_privilege('authenticated','heartsea.attempts','INSERT') THEN RAISE EXCEPTION 'client scoring bypass'; END IF;\nEND;\n$verify$;\n`;
for(let i=0;i<2;i++){
 sql+=`SELECT set_config('request.jwt.claim.sub',${literal(ids[i])},true);\nSET LOCAL ROLE authenticated;\nDO $rls$ BEGIN\n IF (SELECT count(*) FROM heartsea.users)<>1 OR (SELECT count(*) FROM heartsea.attempts)<>1 OR (SELECT count(*) FROM heartsea.answers)<>36 THEN RAISE EXCEPTION 'owner row isolation'; END IF;\n IF EXISTS(SELECT 1 FROM heartsea.attempts WHERE user_id<>${literal(owner[i])}) THEN RAISE EXCEPTION 'foreign attempts visible'; END IF;\n IF (SELECT count(*) FROM heartsea.member_states)<>${i===0?1:0} THEN RAISE EXCEPTION 'private snapshot isolation'; END IF;\nEND; $rls$;\nRESET ROLE;\n`;
}
sql+='SELECT '+call([op('state_tombstone',[now,owner[0],2]),op('member_preferences_pause',[now,owner[0]])])+';\n';
sql+=`DO $delete$\nDECLARE result jsonb;\nBEGIN\n result:=${call([op('state_update',[JSON.stringify(state),now,owner[0],3,owner[0]])])};\n IF (result->0->'meta'->>'changes')::integer<>0 THEN RAISE EXCEPTION 'paused snapshot accepted'; END IF;\n PERFORM ${call([op('answers_delete_all',[owner[0]]),op('attempts_delete',[owner[0]]),op('consents_delete',[owner[0]]),op('state_delete_all',[owner[0]]),op('member_preferences_delete',[owner[0]]),op('profile_delete',[owner[0]])])};\n IF EXISTS(SELECT 1 FROM heartsea.users WHERE id=${literal(owner[0])}) OR (SELECT count(*) FROM heartsea.attempts WHERE user_id=${literal(owner[1])})<>1 THEN RAISE EXCEPTION 'delete isolation'; END IF;\nEND; $delete$;\nSELECT 'passed' AS transaction_checks,'36-item heartsource, private learning round trip, renewed consent, owner RLS, direct-write denial, atomic rollback, stale revision, pause, deletion' AS coverage;\nROLLBACK;\n`;
fs.writeFileSync('supabase/tests/membership.sql',sql);console.log('Generated rollback-only database verification.');

// Generate rollback-only, synthetic database smoke checks. No real accounts or answers are read.
import fs from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import '../dist/friend-core.js';
const F=globalThis.MindseaFriend,q=v=>"'"+String(v).replaceAll("'","''")+"'",json=v=>q(JSON.stringify(v))+'::jsonb';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex'),now=new Date().toISOString(),expiresAt=new Date(Date.now()+30*86400000).toISOString();
const auth=[randomUUID(),randomUUID()],users=auth.map(id=>'supabase:'+id),rpc=ops=>'public.heartsea_backend_v4('+json(ops)+')',op=(operation,args)=>({operation,args});
function fixture(){
 const token=randomUUID(),client='friend-host-'+randomUUID(),guestClient='friend-guess-'+hash(['friend-client',token]).slice(0,48),hostId=hash([users[0],client]),guestId=hash([users[1],guestClient]);
 const host=F.record({id:hostId,role:'host',questions:F.QUESTIONS,answers:Array(12).fill(0),inviteToken:token,expiresAt,now}),guest=F.record({id:guestId,role:'guest',questions:F.QUESTIONS,answers:Array(12).fill(1),referenceAnswers:host.answers,inviteToken:token,expiresAt,now});
 const values=(r,user,client)=>[r.id,user,client,'friendship-1',now,'completed','synthetic-fingerprint',JSON.stringify(r)];
 const answerOps=r=>r.questions.map((v,i)=>op('answer_insert',[r.id,i,v.id,r.answers[i]]));
 const hostOps=[op('attempt_insert',values(host,users[0],client)),...answerOps(host),op('friend_invite_insert',[token,users[0],hostId,now,expiresAt])];
 const guessOp=op('friend_guess_insert',[...values(guest,users[1],guestClient),token,now]),guestOps=[guessOp,...answerOps(guest)];
 return {token,client,guestClient,hostId,guestId,hostOps,guestOps,guessOp};
}
const a=fixture(),b=fixture();
const remove=(who,id,client)=>[op('record_delete_mark',[who,client,now]),op('answers_delete_one',[id,id,who]),op('attempt_delete_one',[id,who])];
const sql=`BEGIN;
INSERT INTO auth.users(id) VALUES (${q(auth[0])}::uuid),(${q(auth[1])}::uuid);
SET LOCAL ROLE service_role;
DO $verify$
DECLARE r jsonb; rejected boolean;
BEGIN
 PERFORM ${rpc(users.map(id=>op('member_profile_save',[id,now,1])))};
 PERFORM ${rpc(a.hostOps)};
 r:=${rpc([op('friend_invite_get',[a.token])])};
 IF r#>>'{0,results,0,user_id}'<>${q(users[0])} THEN RAISE EXCEPTION 'Invitation read failed'; END IF;
 PERFORM ${rpc(a.guestOps)};
 PERFORM ${rpc(a.guestOps)};
 IF (SELECT count(*) FROM heartsea.attempts WHERE user_id=${q(users[1])})<>1 THEN RAISE EXCEPTION 'Duplicate guess created'; END IF;
 IF (SELECT count(*) FROM heartsea.answers WHERE attempt_id=${q(a.guestId)})<>12 THEN RAISE EXCEPTION 'Answers not atomic'; END IF;
 -- A later invalid command rolls back every preceding operation in the same RPC batch.
 rejected:=false;
 BEGIN
  PERFORM ${rpc([op('preferences_save',[users[0],now,0,0]),op('intentionally_unknown',[])])};
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM<>'Unknown operation' THEN RAISE; END IF; rejected:=true;
 END;
 IF NOT rejected OR (SELECT cloud FROM heartsea.users WHERE id=${q(users[0])})<>1 THEN RAISE EXCEPTION 'Batch rollback failed'; END IF;
 -- Paused accounts cannot publish an invitation, even after an earlier attempt insert.
 PERFORM ${rpc([op('preferences_save',[users[0],now,0,0])])};
 rejected:=false;
 BEGIN PERFORM ${rpc(b.hostOps)};
 EXCEPTION WHEN SQLSTATE 'P0403' THEN rejected:=true; END;
 IF NOT rejected OR EXISTS(SELECT 1 FROM heartsea.attempts WHERE id=${q(b.hostId)}) THEN RAISE EXCEPTION 'Pause guard or rollback failed'; END IF;
 PERFORM ${rpc([op('preferences_save',[users[0],now,1,0])])};
 PERFORM ${rpc(b.hostOps)};PERFORM ${rpc(b.guestOps)};
 PERFORM ${rpc(remove(users[1],b.guestId,b.guestClient))};
 rejected:=false;
 BEGIN PERFORM ${rpc([b.guessOp])};
 EXCEPTION WHEN SQLSTATE 'P0410' THEN rejected:=true; END;
 IF NOT rejected OR EXISTS(SELECT 1 FROM heartsea.attempts WHERE id=${q(b.guestId)}) THEN RAISE EXCEPTION 'Deleted guess resurrected'; END IF;
 PERFORM ${rpc(remove(users[0],a.hostId,a.client))};
 IF EXISTS(SELECT 1 FROM heartsea.friend_invites WHERE token=${q(a.token)}) THEN RAISE EXCEPTION 'Invitation not revoked'; END IF;
 IF NOT EXISTS(SELECT 1 FROM heartsea.attempts WHERE id=${q(a.guestId)} AND user_id=${q(users[1])}) THEN RAISE EXCEPTION 'Friend result incorrectly removed'; END IF;
 rejected:=false;
 BEGIN PERFORM ${rpc([a.guessOp])};
 EXCEPTION WHEN SQLSTATE 'P0410' THEN rejected:=true; END;
 IF NOT rejected THEN RAISE EXCEPTION 'Revoked invitation accepted'; END IF;
 IF has_function_privilege('authenticated','public.heartsea_backend_v4(jsonb)','execute') OR has_table_privilege('authenticated','heartsea.friend_invites','select') THEN RAISE EXCEPTION 'Unexpected browser privileges'; END IF;
END;
$verify$;
ROLLBACK;
SELECT 'passed: read, write, idempotence, rollback, pause, revoke, other-account preservation, deletion marker and client denial' AS friendship_verification;
`;
fs.mkdirSync('outputs/supabase',{recursive:true});fs.writeFileSync('outputs/supabase/verify-friendship.sql',sql);console.log('Prepared rollback-only synthetic friendship verification.');

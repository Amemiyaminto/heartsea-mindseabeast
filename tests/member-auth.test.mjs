import test from 'node:test';
import assert from 'node:assert/strict';
import {memberIdentity,publicAuthSettings} from '../server/member-auth.mjs';
const env={MEMBER_AUTH_PROVIDER:'supabase',SUPABASE_URL:'https://example-project.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_public_example'};
const token='example.valid-token-123456789';
test('External member configuration fails closed and only exposes public settings',async()=>{
 const request=new Request('https://heartsea.test/api/session',{headers:{'oai-authenticated-user-id':'forged-platform-user'}});
 assert.equal(await memberIdentity(request,env),null);
 assert.equal((await memberIdentity(request,{})).id,'forged-platform-user');
 await assert.rejects(memberIdentity(request,{...env,SUPABASE_URL:'https://attacker.test'}),e=>e.status===503);
 await assert.rejects(memberIdentity(request,{...env,MEMBER_AUTH_PROVIDER:'unknown-provider'}),e=>e.status===503);
 assert.equal(publicAuthSettings({...env,SUPABASE_PUBLISHABLE_KEY:'sb_secret_not_for_browsers'}).enabled,false);
 assert.equal('publishableKey' in publicAuthSettings({...env,SUPABASE_PUBLISHABLE_KEY:'sb_secret_not_for_browsers'}),false);
});
test('A bearer is verified at the configured provider; forged browser owner IDs and unconfirmed emails are rejected',async()=>{
 const saved=globalThis.fetch,calls=[];let confirmed=true,status=200;
 globalThis.fetch=async(url,options)=>{calls.push({url,options});return new Response(JSON.stringify({id:'11111111-1111-4111-8111-111111111111',email:'member@example.test',email_confirmed_at:confirmed?'2026-12-03T00:00:00Z':null}),{status});};
 try{
  const request=new Request('https://heartsea.test/api/session',{headers:{Authorization:'Bearer '+token,'oai-authenticated-user-id':'another-owner'}});
  const user=await memberIdentity(request,env);assert.equal(user.id,'supabase:11111111-1111-4111-8111-111111111111');
  assert.equal(calls[0].url,'https://example-project.supabase.co/auth/v1/user');assert.equal(calls[0].options.redirect,'error');
  confirmed=false;await assert.rejects(memberIdentity(request,env),e=>e.status===401);
  status=401;await assert.rejects(memberIdentity(request,env),e=>e.status===401);
  status=500;await assert.rejects(memberIdentity(request,env),e=>e.status===503);
 }finally{globalThis.fetch=saved;}
});

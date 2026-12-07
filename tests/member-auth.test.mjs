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
  assert.equal(calls[0].url,'https://example-project.supabase.co/auth/v1/user');assert.equal(calls[0].options.redirect,'manual');
  confirmed=false;await assert.rejects(memberIdentity(request,env),e=>e.status===401);
  status=401;await assert.rejects(memberIdentity(request,env),e=>e.status===401);
  status=500;await assert.rejects(memberIdentity(request,env),e=>e.status===503);
  status=302;await assert.rejects(memberIdentity(request,env),e=>e.status===503);
 }finally{globalThis.fetch=saved;}
});

// Exercise our browser adapter without sending a real email or creating accounts.
async function browserAuth({initializationError=null,emailError=null}={}){
 const {readFileSync}=await import('node:fs'),vm=await import('node:vm');const calls=[],returns=[];let options;
 class GoTrueClient{
  constructor(o){options=o;}
  async initialize(){return {error:initializationError};}
  async getSession(){return {data:{session:null},error:null};}
  onAuthStateChange(){}
  async signInWithOtp(value){calls.push(value);return {error:emailError};}
 }
 const context=vm.createContext({GoTrueClient,URL,history:{replaceState(_state,_title,url){returns.push(url);}},location:{origin:'https://heartsea.test',href:'https://heartsea.test/#error=access_denied'},window:{dispatchEvent(){}},Event,setTimeout,fetch:async()=>({ok:true,json:async()=>({enabled:true,url:'https://example.supabase.co',publishableKey:'sb_publishable_test'})})});
 vm.runInContext(readFileSync('client/member-auth.mjs','utf8').replace(/^import .*;\n/,''),context);
 await context.MindseaAuth.ready;return {auth:context.MindseaAuth,calls,options,returns};
}
test('An expired callback permits requesting a fresh link while retaining PKCE and the fixed return URL',async()=>{
 const {auth,calls,options,returns}=await browserAuth({initializationError:{message:'expired'}});
 assert.equal(auth.error,'');assert.match(auth.notice,/重新寄送/);assert.equal(options.flowType,'pkce');assert.equal(options.detectSessionInUrl,true);
 assert.deepEqual(returns,['/#member']);
 await auth.email('owner@example.test');assert.equal(calls[0].email,'owner@example.test');assert.equal(calls[0].options.emailRedirectTo,'https://heartsea.test/#member');
});
test('Email delivery restrictions explain the next action without exposing provider details',async()=>{
 const {auth}=await browserAuth({emailError:{code:'email_address_not_authorized',message:'private details'}});
 await assert.rejects(auth.email('owner@example.test'),error=>/專案團隊信箱/.test(error.message)&&!error.message.includes('private details'));
 const limited=await browserAuth({emailError:{status:429}});await assert.rejects(limited.auth.email('owner@example.test'),/暫時限制/);
});
test('Only explicit public configuration enables Google or OTP',()=>{
 const defaults=publicAuthSettings(env);assert.equal(defaults.emailMode,'link');assert.equal(defaults.googleEnabled,false);
 const enabled=publicAuthSettings({...env,MEMBER_EMAIL_MODE:'otp',SUPABASE_GOOGLE_ENABLED:'true',MEMBER_EMAIL_TEST_ONLY:'true'});
 assert.equal(enabled.emailMode,'otp');assert.equal(enabled.googleEnabled,true);assert.equal(enabled.emailTestOnly,true);
});

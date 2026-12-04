import test from 'node:test';
import assert from 'node:assert/strict';
import {postgresDatabase} from '../server/postgres-db.mjs';
import {supabaseProxy} from '../server/supabase-proxy.mjs';
const env={MEMBER_AUTH_PROVIDER:'supabase',SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_example'};
const json=(data,status=200)=>Response.json(data,{status});
test('Fixed database operations preserve atomic batches; arbitrary SQL is rejected',async()=>{
 const saved=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,options)=>{calls.push({url,options});return json(JSON.parse(options.body).operations.map(()=>({results:[],meta:{changes:1}})));};
 try{
  const db=postgresDatabase(env.SUPABASE_URL,'server-only-example');assert.throws(()=>db.prepare('SELECT arbitrary SQL'),/Unknown server/);
  const result=await db.batch([db.prepare('SELECT cloud,statistics FROM users WHERE id=?').bind('test'),db.prepare('SELECT enabled,notice_version FROM member_preferences WHERE user_id=?').bind('test')]);
  assert.equal(calls.length,1);assert.equal(result.length,2);assert.deepEqual(JSON.parse(calls[0].options.body).operations.map(x=>x.operation),['profile','member_preferences']);
  assert.equal(calls[0].url,env.SUPABASE_URL+'/rest/v1/rpc/heartsea_backend_v2');
 }finally{globalThis.fetch=saved;}
});
test('Proxy fails closed for incomplete settings and unsigned data requests',async()=>{
 await assert.rejects(supabaseProxy(new Request('https://heartsea.test/api/session'),{},json),e=>e.status===503);
 assert.equal((await supabaseProxy(new Request('https://heartsea.test/api/attempts'),env,json)).status,401);
 assert.equal((await (await supabaseProxy(new Request('https://heartsea.test/api/session'),env,json)).json()).signedIn,false);
});
test('Proxy preserves account/origin checks and strips platform identity and cookies',async()=>{
 const saved=globalThis.fetch,calls=[];globalThis.fetch=async(url,options)=>{calls.push({url,options});return json({saved:true});};
 try{
  const req=new Request('https://heartsea.test/api/member/state',{method:'POST',headers:{Authorization:'Bearer test-session',Origin:'https://heartsea.test','Content-Type':'application/json','X-Mindsea-Account':'supabase:test','oai-authenticated-user-id':'forged','Cookie':'private-browser-cookie'},body:'{}'});
  assert.equal((await supabaseProxy(req,env,json)).status,200);assert.equal(calls[0].url,env.SUPABASE_URL+'/functions/v1/heartsea-api/api/member/state');
  const h=calls[0].options.headers;assert.equal(h.get('Origin'),'https://heartsea.test');assert.equal(h.get('X-Mindsea-Account'),'supabase:test');assert.equal(h.has('Cookie'),false);assert.equal(h.has('oai-authenticated-user-id'),false);
 }finally{globalThis.fetch=saved;}
});

test('Supabase statistics cache operations stay local and never cause shared table writes',async()=>{
 const saved=globalThis.fetch;globalThis.fetch=()=>{throw Error('Unexpected cache request');};
 try{const db=postgresDatabase(env.SUPABASE_URL,'server-only-example');assert.equal(await db.prepare('SELECT data_json FROM statistics_cache WHERE key=?').bind('hour').first(),null);assert.equal((await db.batch([db.prepare('DELETE FROM statistics_cache').bind()]))[0].meta.changes,0);}finally{globalThis.fetch=saved;}
});

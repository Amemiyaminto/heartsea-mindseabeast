import worker from './worker.mjs';
import {memberIdentity} from './member-auth.mjs';
import {postgresDatabase} from './postgres-db.mjs';
const SITE_ORIGIN='https://heartsea-cloud-preview.blackdog14.chatgpt.site';
export async function edgeHandler(request,runtime){
 const path=new URL(request.url).pathname.replace(/^\/heartsea-api(?=\/|$)/,'');
 if(!path.startsWith('/api/')||['/api/auth/config'].includes(path))return new Response(null,{status:404});
 const env={MEMBER_AUTH_PROVIDER:'supabase',SUPABASE_URL:runtime.SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY:runtime.SUPABASE_ANON_KEY,DB:postgresDatabase(runtime.SUPABASE_URL,runtime.SUPABASE_SERVICE_ROLE_KEY)};
 try{
  const user=await memberIdentity(request,env);
  if(!user)return new Response(JSON.stringify({error:'請先登入。'}),{status:401,headers:{'Content-Type':'application/json'}});
  const administrator=await env.DB.prepare('SELECT email FROM administrators WHERE email=?').bind(user.email.toLowerCase()).first();
  if(administrator)env.ADMIN_USER_IDS=user.id;
  const url=new URL(request.url);
  // A fixed origin prevents callers selecting a different origin to bypass the original CSRF checks.
  const internal=new Request(SITE_ORIGIN+path+url.search,request);
  return await worker.fetch(internal,env);
 }catch(error){return new Response(JSON.stringify({error:'雲端驗證或保存暫時無法使用，請保留本機內容。'}),{status:[401,503].includes(error.status)?error.status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}
}

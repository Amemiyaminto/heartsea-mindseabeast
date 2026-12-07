import {authSettings,publicAuthSettings} from './member-auth.mjs';
export async function supabaseProxy(request,env,json){
 const settings=authSettings(env),url=new URL(request.url);
 if(!settings.enabled)throw Object.assign(new Error('會員登入服務尚未完成設定。'),{status:503});
 if(url.pathname==='/api/auth/config'&&request.method==='GET')return json(publicAuthSettings(env));
 if(!request.headers.get('Authorization')){
  if(url.pathname==='/api/session'&&request.method==='GET')return json({signedIn:false,userId:null,email:null,authProvider:'supabase',isAdmin:false,available:true,cloud:false,statistics:false,noticeVersion:'2026-12-02-v1'});
  return json({error:'請先登入後再使用雲端紀錄。'},401);
 }
 const headers=new Headers();
 for(const key of ['Authorization','Content-Type','Origin','Sec-Fetch-Site','X-Mindsea-Account'])if(request.headers.has(key))headers.set(key,request.headers.get(key));
 headers.set('apikey',settings.key);
 let response;
 // Cloudflare's 2026-12-01 runtime does not support redirect:'error'.
 // Manual mode keeps credentials on the fixed host; reject redirects ourselves.
 try{response=await fetch(settings.url+'/functions/v1/heartsea-api'+url.pathname+url.search,{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:request.body,duplex:'half',redirect:'manual',signal:AbortSignal.timeout(25000)});}catch{throw Object.assign(new Error('雲端保存暫時無法連線，請保留本機紀錄。'),{status:503});}
 if(response.status>=300&&response.status<400)throw Object.assign(new Error('雲端服務回應異常，請保留本機紀錄並稍後重試。'),{status:503});
 const output=new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'});
 return new Response(response.body,{status:response.status,headers:output});
}

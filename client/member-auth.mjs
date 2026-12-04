import {GoTrueClient} from '@supabase/auth-js';
let client=null,config=null,initialError='';
const changed=()=>window.dispatchEvent(new Event('mindsea-auth-change'));
const ready=(async()=>{
 try{
  const response=await fetch('/api/auth/config',{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw Error();config=await response.json();
  if(config.enabled){
   client=new GoTrueClient({url:config.url+'/auth/v1',headers:{apikey:config.publishableKey},storageKey:'mindsea-member-auth-v1',flowType:'pkce',autoRefreshToken:true,persistSession:true,detectSessionInUrl:true});
   const initialized=await client.initialize();if(initialized.error)throw initialized.error;
   let lastId=(await client.getSession()).data.session?.user.id||null;
   client.onAuthStateChange((event,session)=>{const nextId=session?.user.id||null;if(event!=='INITIAL_SESSION'&&nextId!==lastId){lastId=nextId;setTimeout(changed,0);}});
  }
 }catch{initialError='登入服務暫時無法讀取，請稍後重試。';}
})();
function requireClient(){if(!client)throw Error('Google／Email 登入尚未啟用。');return client;}
globalThis.MindseaAuth={
 ready,
 get config(){return config;},get error(){return initialError;},
 async headers(){await ready;if(initialError)throw Error(initialError);if(!client)return {};const {data,error}=await client.getSession();if(error)throw Error('登入已失效，請重新登入。');return data.session?{Authorization:'Bearer '+data.session.access_token}:{};},
 async google(){await ready;const {error}=await requireClient().signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/#member'}});if(error)throw Error('Google 登入未完成，請確認服務設定後重試。');},
 async email(email){await ready;const {error}=await requireClient().signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:location.origin+'/#member'}});if(error)throw Error('驗證信未送出，請稍後重試或確認 Email 登入設定。');},
 async verify(email,token){await ready;const {error}=await requireClient().verifyOtp({email,token,type:'email'});if(error)throw Error('驗證碼無效或已過期，請重新寄送。');},
 async signout(){await ready;if(client){const {error}=await client.signOut({scope:'local'});if(error)throw Error('登出未完成，請稍後再試。');}else location.assign('/signout-with-chatgpt?return_to=%2F%23member');}
};

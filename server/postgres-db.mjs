import {OPERATIONS} from './postgres-operations.mjs';
const normalize=sql=>sql.replace(/\s+/g,' ').trim();
const known=new Map(OPERATIONS.map(op=>[normalize(op.sql),op]));
// This adapter runs only inside Supabase Edge Functions. The privileged key never reaches Sites or a browser.
export function postgresDatabase(url,serviceKey){
 if(!url||!serviceKey)throw Error('Database configuration missing');
 const isCache=item=>['stats_cache','stats_clear','stats_save'].includes(item.operation);
 const empty=()=>({results:[],meta:{changes:0}});
 async function execute(items){
  // Aggregate statistics are infrequent; recompute after every request/consent change.
  // Avoid shared cache writes and stale consent on the Free deployment.
  const commands=items.filter(item=>!isCache(item));
  if(!commands.length)return items.map(empty);
  const response=await fetch(url+'/rest/v1/rpc/heartsea_backend_v4',{
   method:'POST',headers:{apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json'},
   body:JSON.stringify({operations:commands.map(item=>({operation:item.operation,args:item.args}))}),
   signal:AbortSignal.timeout(15000),redirect:'manual'
  });
  if(!response.ok){const details=await response.json().catch(()=>({}));throw Object.assign(Error('Database operation failed'),{code:'database_'+response.status+'_'+String(details.code||'unknown').replace(/[^A-Za-z0-9_]/g,'')});}
  const result=await response.json();if(!Array.isArray(result)||result.length!==commands.length)throw Error('Database response invalid');let index=0;return items.map(item=>isCache(item)?empty():result[index++]);
 }
 return {
  prepare(sql){
   const op=known.get(normalize(sql));if(!op)throw Error('Unknown server database operation');
   const item={operation:op.name,args:[],bind(...args){this.args=args;return this;},async first(){return (await execute([this]))[0].results[0]||null;},async all(){return (await execute([this]))[0];},async run(){return (await execute([this]))[0];}};
   return item;
  },
  batch:execute
 };
}

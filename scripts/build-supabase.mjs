import {build} from 'esbuild';
await build({entryPoints:['supabase/functions/heartsea-api/index.mjs'],outfile:'outputs/supabase/heartsea-api.mjs',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:false});
console.log('Built Supabase Edge API with fixed transaction operations and server-side scoring.');

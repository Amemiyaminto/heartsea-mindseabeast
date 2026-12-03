import {build} from 'esbuild';
await build({entryPoints:['client/member-auth.mjs'],outfile:'dist/member-auth.js',bundle:true,format:'iife',platform:'browser',target:'es2022',supported:{'template-literal':false},minify:true,legalComments:'eof'});
console.log('Built pinned Supabase Auth client locally (no CDN or private keys).');

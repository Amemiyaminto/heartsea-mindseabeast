import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json; charset=utf-8'};
const clients=new Set();
const reload=`<script>(()=>{const stream=new EventSource('/__heartsea/events');stream.addEventListener('change',()=>location.reload());})();</script>`;
const server=http.createServer((req,res)=>{
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);return res.end('Invalid URL')}
 if(pathname==='/__heartsea/events'){res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});res.write(': connected\n\n');clients.add(res);req.on('close',()=>clients.delete(res));return}
 if(pathname==='/__heartsea/health'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({status:'ok',project:'heartsea-mindseabeast'}))}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end('Method not allowed')}
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(path.resolve(root)+path.sep)){res.writeHead(403);return res.end('Forbidden')}
 fs.stat(file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404);return res.end('Not found')}const ext=path.extname(file).toLowerCase();res.writeHead(200,{'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')return res.end();if(ext==='.html')return fs.readFile(file,'utf8',(error,html)=>res.end(error?'Unable to read page':html.replace('</body>',reload+'</body>')));fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)})
});
let timer;const watcher=fs.watch(root,{recursive:true},()=>{clearTimeout(timer);timer=setTimeout(()=>{for(const client of clients)client.write('event: change\ndata: refresh\n\n')},160)});
const heartbeat=setInterval(()=>{for(const client of clients)client.write(': keepalive\n\n')},15000);
server.listen(Number(process.env.PORT??5173),process.env.HOST||'0.0.0.0',()=>{console.log('HEARTSEA_PREVIEW_URL=http://127.0.0.1:'+server.address().port);console.log('心海獸預覽已啟動。修改 dist/ 後會自動重新整理。')});
function close(){clearTimeout(timer);clearInterval(heartbeat);watcher.close();for(const c of clients)c.end();server.close(()=>process.exit(0))}process.on('SIGTERM',close);process.on('SIGINT',close);

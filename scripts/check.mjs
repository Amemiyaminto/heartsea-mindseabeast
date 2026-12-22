import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),dist=path.join(root,'dist');
for(const name of ['quiz-depth-core.js','quiz-depth-ui.js','account-records.js','quiz-art.js','friend-core.js','friend-ui.js','sea-motion.js','story-core.js','story-ui.js','preference-data.js','collection-core.js','collection-ui.js','heartsource-core.js','learning-core.js','learning-content.js','discovery-ui.js','data.js','main.js','growth-core.js','growth-ui.js','reflection-core.js','reflection-ui.js','test-history-core.js','test-history-ui.js','cloud-tests.js','member-data.js','member-auth.js','member-ui.js','atelier-ui.js','atelier-motion.js'])new vm.Script(fs.readFileSync(path.join(dist,name),'utf8'),{filename:name});
const context=vm.createContext({Intl,Date});vm.runInContext(fs.readFileSync(path.join(dist,'growth-core.js'),'utf8'),context);const G=context.MindseaGrowth;
let assets=0;for(const id of Object.keys(G.FAMILIES))for(const stage of G.STAGES)for(const gender of stage.id==='beast'?['female']:['female','male']){if(!fs.existsSync(path.join(dist,'assets',G.imageFile(id,stage.id,gender))))throw Error('Missing character illustration');assets++}
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');for(const [,file]of html.matchAll(/(?:src|href)="([^"#]+\.(?:js|css|jpg))"/g))if(!fs.existsSync(path.join(dist,file)))throw Error('Missing '+file);
if(assets!==40)throw Error('Expected 40 character assets');if(!html.includes('lang="zh-Hant"'))throw Error('Missing Traditional Chinese language marker');
console.log('PASS: frontend JavaScript sources compile; eight families and 40 character assets are available.');

for(const name of ['xiyu-hero.webp','xiyu-portrait.webp','friendship-cover.webp']){const bytes=fs.readFileSync(path.join(dist,'assets/atelier',name));if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid atelier artwork: '+name);}
console.log('PASS: approved Xiyu hero and portrait assets are available.');

const artContext=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(dist,'quiz-art.js'),'utf8'),artContext);
for(const id of Object.keys(artContext.MindseaQuizArt.descriptions))for(const size of [640,1280]){const name=`${id}-${size}.webp`,bytes=fs.readFileSync(path.join(dist,'assets/quizzes',name));if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid quiz illustration: '+name);}
console.log('PASS: seven quiz illustrations and both responsive image sizes are available.');

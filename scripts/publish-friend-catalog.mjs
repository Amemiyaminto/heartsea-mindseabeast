import fs from 'node:fs';
import '../dist/friend-core.js';
const catalog=JSON.parse(fs.readFileSync('server/published-catalog.json','utf8')),F=globalThis.MindseaFriend,id='friendship-1',prior=catalog.find(v=>v.id===id);
const entry={id,testId:'friendship',questionnaireVersion:F.VERSION,publishedAt:prior?.publishedAt||new Date().toISOString(),definition:F.DEFINITION,resultTemplates:{version:F.SCORING,scope:'朋友猜中日常偏好的比例；非心理量表、不納入匿名統計'}};
if(prior&&JSON.stringify(prior)!==JSON.stringify(entry))throw Error('Published release changed; append a new version.');
if(!prior)catalog.push(entry);
fs.writeFileSync('server/published-catalog.json',JSON.stringify(catalog,null,2)+'\n');console.log('Appended original friendship game; previous releases unchanged.');

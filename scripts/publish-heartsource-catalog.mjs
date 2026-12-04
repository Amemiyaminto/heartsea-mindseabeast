import fs from 'node:fs';
import '../dist/heartsource-core.js';
import '../dist/test-history-core.js';
const S=globalThis.MindseaHeartsource,H=globalThis.MindseaTestHistory,catalog=JSON.parse(fs.readFileSync('server/published-catalog.json','utf8'));
const entry={id:'heartsource-2026-12-04-1',testId:'heartsource',questionnaireVersion:H.captureHeartsource(S,Array(36).fill(2)).questionnaireVersion,publishedAt:'2026-12-04T00:00:00.000Z',definition:{TYPES:S.TYPES,QUESTIONS:S.QUESTIONS,OPTIONS:S.OPTIONS},resultTemplates:{version:'heartsource-1'}};
const old=catalog.find(v=>v.id===entry.id);if(old&&JSON.stringify(old)!==JSON.stringify(entry))throw Error('Published version is immutable; create a new release.');
if(!old){catalog.push(entry);fs.writeFileSync('server/published-catalog.json',JSON.stringify(catalog,null,2)+'\n');}
console.log('Prepared a new heartsource release; previous four releases preserved.');

// Append an immutable release; never rewrite a previously published definition.
import fs from 'node:fs';
import '../dist/story-core.js';
import '../dist/test-history-core.js';
const catalog=JSON.parse(fs.readFileSync('server/published-catalog.json','utf8')),definition=globalThis.MindseaStory.DEFINITION;
const sample=globalThis.MindseaTestHistory.captureStory(definition,Array(18).fill(2));
const entry={id:'harbor-2026-12-13-1',testId:'harbor',questionnaireVersion:sample.questionnaireVersion,publishedAt:'2026-12-13T00:00:00.000Z',definition,resultTemplates:{version:'story-1'}};
const prior=catalog.find(v=>v.id===entry.id);if(prior&&JSON.stringify(prior)!==JSON.stringify(entry))throw Error('Published release changed; append a new version.');if(!prior)catalog.push(entry);
fs.writeFileSync('server/published-catalog.json',JSON.stringify(catalog,null,2)+'\n');
console.log('Appended original 18-item story exploration; prior releases unchanged.');

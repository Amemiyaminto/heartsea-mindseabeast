// Append immutable on-site exploration definitions. Existing releases are never edited.
import fs from 'node:fs';
import '../dist/preference-data.js';
import '../dist/test-history-core.js';
const catalog=JSON.parse(fs.readFileSync('server/published-catalog.json','utf8')),H=globalThis.MindseaTestHistory;
for(const definition of Object.values(globalThis.MindseaPreferences)){
 const sample=H.capturePreference(definition,Array(12).fill(2));
 const entry={id:definition.id+'-2026-12-12-1',testId:definition.id,questionnaireVersion:sample.questionnaireVersion,publishedAt:'2026-12-12T00:00:00.000Z',definition,resultTemplates:{version:'preference-1'}};
 const old=catalog.find(v=>v.id===entry.id);if(old&&JSON.stringify(old)!==JSON.stringify(entry))throw Error('Published release changed; append a new version.');if(!old)catalog.push(entry);
}
fs.writeFileSync('server/published-catalog.json',JSON.stringify(catalog,null,2)+'\n');
console.log('Appended three preference explorations; all prior releases preserved.');

// Run only when publishing a NEW immutable questionnaire release, then review.
import fs from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({Intl,Date,Math});
for(const name of ['data.js','growth-core.js','test-history-core.js'])vm.runInContext(fs.readFileSync('dist/'+name,'utf8')+(name==='data.js'?'\nglobalThis.TESTS=TESTS;':''),ctx);
const {MindseaGrowth:G,MindseaTestHistory:H,TESTS}=ctx;
const release='2026-12-02-1',publishedAt='2026-12-02T00:00:00.000Z';
const definitions=H.IDS.filter(id=>id!=='heartsource').map(id=>{
 const definition=id==='soul'?{id:'soul',AXES:G.AXES,QUESTIONS:G.QUESTIONS}:TESTS[id];
 const resultTemplates=id==='soul'?{TYPES:G.TYPES}:{types:definition.types,summaries:definition.summaries,tips:definition.tips,strengths:definition.strengths,challenges:definition.challenges};
 const sample=id==='soul'?H.captureSoul(G,Array(12).fill(0)):H.captureLegacy(definition,Array(12).fill(0));
 return {id:id+'-'+release,testId:id,questionnaireVersion:sample.questionnaireVersion,publishedAt,definition,resultTemplates};
});
fs.mkdirSync('server',{recursive:true});fs.writeFileSync('server/published-catalog.json',JSON.stringify(definitions,null,2)+'\n');
console.log('Published catalog written; review before committing. Existing database versions must never be edited.');

const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('../dist/story-core.js'),H=require('../dist/test-history-core.js'),C=require('../dist/collection-core.js');
const answersFor=(dims)=>S.DEFINITION.questions.map(q=>dims.includes(q.d)?3:0);
test('Each original story has three independent items; any of six directions can lead',()=>{
 assert.equal(S.DEFINITION.questions.length,18);
 for(let i=0;i<6;i++){assert.equal(S.DEFINITION.questions.filter(q=>q.d===i).length,3);const a=answersFor([i]),r=S.score(a);assert.deepEqual(r.raw,Array.from({length:6},(_,k)=>k===i?9:0));assert.equal(r.matches[0].id,S.DEFINITION.keys[i]);assert.equal(r.story.id,S.DEFINITION.keys[i]);assert.deepEqual(S.score(a),r);}
 for(const q of S.DEFINITION.questions){assert.deepEqual(q.options.map(o=>o.value).sort(),[0,1,2,3]);assert.equal(new Set(q.options.map(o=>o.text)).size,4);}
});
test('Flat, zero, tied, missing and sparse responses never produce an arbitrary single type',()=>{
 for(const v of [0,1,2,3]){const r=S.score(Array(18).fill(v));assert.equal(r.title,'複調心海');assert.equal(r.matches.length,0);assert.equal(r.story.id,'mixed');}
 assert.deepEqual(S.score(answersFor([0,4])).matches.map(t=>t.id),['steady','space']);
 for(const a of [Array(17).fill(0),Array(18).fill(null),Array(18),Array(18).fill(4),[...Array(17).fill(0),'1']])assert.throws(()=>S.score(a));
 assert.equal(S.normalizeDraft({answers:Array(18),index:0}),null);
});
test('Story snapshots preserve full result text, validate dimensions and export without answers by default',()=>{
 const a=answersFor([4]),r=H.captureStory(S.DEFINITION,a,{id:'frozen-story'});assert.equal(r.mode,'story');assert.equal(r.result.story.id,'space');assert.equal(r.result.story.version,'story-1');assert.deepEqual(H.normalizeRecord(JSON.parse(JSON.stringify(r))),r);
 const corrupt=structuredClone(r);corrupt.result.dimensions[0].raw++;assert.equal(H.normalizeRecord(corrupt),null);
 const bad=structuredClone(r);delete bad.result.story;assert.equal(H.normalizeRecord(bad),null);
 const pack=C.aiBundle([r],{ids:[r.id]});assert.ok(C.markdown(pack).includes(r.result.story.sentence));assert.equal(pack.includesAnswers,false);assert.ok(!('responses'in pack.records[0]));assert.equal(C.aiBundle([r],{includeAnswers:true}).records[0].responses.length,18);
 const changed=structuredClone(S.DEFINITION);changed.types[4].summary='future wording';assert.notEqual(H.captureStory(changed,a).result.summary,r.result.summary);assert.deepEqual(H.normalizeRecord(r).result,r.result);
});
const settle=async()=>{for(let i=0;i<15;i++)await new Promise(resolve=>setImmediate(resolve));};
function controller(values={}){
 const nodes=new Map(),groups=new Map(),uploads=[],drawn=[],shares=[],timers=[];let dialog='';
 const storage={getItem:k=>values[k]??null,setItem(k,v){values[k]=v;},removeItem(k){delete values[k];}};
 function node(id){if(nodes.has(id))return nodes.get(id);const n={id,open:false,disabled:false,checked:false,classList:{remove(){},toggle(){}},setAttribute(){},removeAttribute(){},getAttribute(){return '';},focus(){},addEventListener(type,fn){this[type]=fn;},append(){},click(){this.onclick?.();},remove(){},insertAdjacentHTML(){},replaceWith(value){this.replacement=value;},querySelector(){return null;},getContext(){return {fillRect(){},drawImage(){},strokeRect(){},fillText(t){drawn.push(t);},measureText(t){return {width:t.length*26};},createLinearGradient(){return {addColorStop(){}};}};},toBlob(fn){fn(new Blob(['image'],{type:'image/png'}));}};nodes.set(id,n);return n;}
 const app=node('#app');let html='';Object.defineProperty(app,'innerHTML',{get:()=>html,set(v){html=v;groups.set('input[name="story-answer"]',[...v.matchAll(/name="story-answer" value="(\d+)"/g)].map((m,i)=>{const n=node('option-'+i);n.value=m[1];return n;}));}});
 const ctx={console,Intl,Date,Math,JSON,Array,Number,String,Map,Set,Blob,File,URL,Image:class{set src(_v){this.naturalWidth=1536;this.naturalHeight=1024;queueMicrotask(()=>this.onload());}},localStorage:storage,storeData:JSON.parse(values['mindsea-v2']||'{}'),app,$:node,canvasVersion:0,activeCanvas:null,location:{hash:'#story/intro',origin:'https://heartsea.test',pathname:'/'},history:{replaceState(_a,_b,hash){ctx.location.hash=hash;}},document:{querySelectorAll:s=>groups.get(s)||[],createElement:()=>node('created-'+Math.random()),body:{append(){},dataset:{}}},window:{scrollTo(){},addEventListener(){}},navigator:{share:async data=>shares.push(data)},setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){},render(){},icon(){return '';},go(hash){ctx.location.hash='#'+hash;ctx.render();},toast(message){ctx.lastToast=message;},copyText(text){ctx.copied=text;},modal(value){dialog=value;node('#modal').open=true;},closeModal(){node('#modal').open=false;},persist(){storage.setItem('mindsea-v2',JSON.stringify(ctx.storeData));return true;},state(id){if(id==='harbor')return ctx.storeData.harbor||ctx.MindseaStory.fresh();return {answers:Array(12).fill(null),index:0};},MindseaMember:{foreignData:false,changed(){}},MindseaCloud:{state:()=>({signedIn:true,message:'saved'}),records:()=>ctx.MindseaHistoryUI?.localRecords()||[],onCompleted:r=>uploads.push(JSON.parse(JSON.stringify(r)))}};
 vm.createContext(ctx);for(const file of ['data.js','preference-data.js','story-core.js','growth-core.js','heartsource-core.js','test-history-core.js','test-history-ui.js','story-ui.js'])vm.runInContext(fs.readFileSync('dist/'+file,'utf8'),ctx,{filename:file});
 return {ctx,node,groups,values,uploads,drawn,shares,get html(){return html;},get dialog(){return dialog;},start(){node('#story-start').click();},answer(value){const n=groups.get('input[name="story-answer"]').find(n=>Number(n.value)===value);assert.ok(n);n.change();node('#story-next').click();}};
}
test('Production story flow skips incomplete items, resumes its 18-item draft and archives/auto-uploads once',()=>{
 const u=controller();assert.ok(u.html.includes('18 道情境題'));u.start();u.node('#story-skip').click();assert.equal(u.ctx.storeData.harbor.answers[0],null);assert.equal(u.ctx.storeData.harbor.index,1);
 for(let i=1;i<18;i++)u.answer(S.DEFINITION.questions[i].d===4?3:0);
 assert.equal(u.uploads.length,0);assert.equal(u.ctx.storeData.harbor.index,0);assert.ok(u.ctx.lastToast.includes('未回答'));
 const resumed=controller(u.values);assert.equal(resumed.ctx.MindseaStoryUI.progress().count,17);resumed.start();resumed.answer(0);
 assert.equal(resumed.uploads.length,1);assert.equal(resumed.ctx.location.hash,'#story/result');assert.equal(resumed.uploads[0].answers.length,18);assert.equal(resumed.uploads[0].result.story.id,'space');assert.ok(resumed.html.includes('留白海島'));assert.ok(resumed.html.includes('0.0 / 3'));
 resumed.ctx.render();assert.equal(resumed.uploads.length,1);const old=JSON.stringify(resumed.ctx.MindseaHistoryUI.localRecords()[0]);
 resumed.node('#story-retake').click();resumed.node('#story-restart-confirm').onclick();assert.equal(resumed.ctx.MindseaStoryUI.progress().count,0);assert.equal(resumed.ctx.MindseaHistoryUI.localRecords().length,1);assert.equal(JSON.stringify(resumed.ctx.MindseaHistoryUI.localRecords()[0]),old);
});
test('Sharing uses frozen result text and a test invitation, omitting identity and raw responses',async()=>{
 const u=controller(),r=H.captureStory(S.DEFINITION,answersFor([4]),{id:'secret-record-id'});r.accountEmail='private@example.test';u.ctx.MindseaStoryUI.share(r);await settle();
 assert.ok(u.dialog.includes('分享文字包含這次的結果'));assert.ok(!u.dialog.includes('id="story-include-result" checked'));
 await u.node('#story-share-text').onclick();assert.equal(u.shares.length,1);assert.equal(u.shares[0].url,'https://heartsea.test/#story/intro');assert.ok(!u.shares[0].text.includes('留白海島'));assert.ok(!JSON.stringify(u.shares).includes('secret-record-id'));
 u.node('#story-include-result').checked=true;await u.node('#story-share-text').onclick();assert.ok(u.shares[1].text.includes('留白海島'));assert.ok(!JSON.stringify(u.shares).includes('private@example.test'));assert.ok(!u.drawn.join('').includes('private@example.test'));assert.ok(u.drawn.includes(r.result.story.share));assert.equal(u.node('#story-download').disabled,false);
});
test('Account progress validation preserves all eighteen story answers and old data',()=>{
 require('../dist/growth-core.js');require('../dist/reflection-core.js');const M=require('../dist/member-data.js');
 const value={schemaVersion:1,garden:global.MindseaGrowth.fresh(),reflection:global.MindseaReflection.fresh(),history:H.fresh(),answers:{harbor:{answers:[null,...Array(17).fill(1)],index:6},self:{answers:Array(12).fill(3),index:11}}};
 assert.deepEqual(M.normalize(value),value);const invalid=structuredClone(value);invalid.answers.harbor.answers.pop();assert.equal(M.normalize(invalid),null);
});

test('An unreadable story draft is preserved until the user chooses to restart it',()=>{
 const values={'mindsea-v2':JSON.stringify({harbor:{answers:[9],index:0}})},u=controller(values),original=values['mindsea-v2'];assert.ok(u.html.includes('原本的草稿暫時無法讀取'));assert.ok(u.html.includes('id="story-retake"'));
 u.start();assert.equal(values['mindsea-v2'],original);u.node('#story-retake').click();u.node('#story-restart-confirm').onclick();assert.equal(u.ctx.location.hash,'#story/play');assert.equal(u.ctx.storeData.harbor.answers.length,18);assert.ok(u.ctx.storeData.harbor.answers.every(a=>a===null));
});

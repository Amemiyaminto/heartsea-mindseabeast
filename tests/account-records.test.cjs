const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const H=require('../dist/test-history-core.js'),C=require('../dist/collection-core.js'),P=require('../dist/preference-data.js'),S=require('../dist/story-core.js');
const make=(id='first',day='2026-12-20')=>H.capturePreference(P.romance,Array(12).fill(3),{id,savedAt:day+'T10:00:00.000Z'});
function controller(items=[make()]){
 const state={signedIn:true,userId:'alice',loaded:true,checking:false,message:'測驗結果已儲存至帳號。'},events={},downloads=[],shares=[],copies=[],notices=[];
 const host={dataset:{accountOwner:'alice'},innerHTML:'',contains:()=>true,querySelectorAll:()=>[],addEventListener(type,fn){this[type]=fn;}};
 const URLMock={createObjectURL(blob){downloads.push(blob);return 'blob:test';},revokeObjectURL(){}};
 const ctx=vm.createContext({Intl,Date,Object,Array,Map,Set,String,JSON,Blob,URL:URLMock,TESTS:P,MindseaCollection:C,MindseaTestHistory:H,MindseaCloud:{state:()=>state,records:()=>items},MindseaQuizArt:{image:id=>'<img alt="" src="'+id+'.webp">'},location:{hash:'#member',origin:'https://heartsea.test',pathname:'/'},navigator:{share:async value=>shares.push(value)},copyText:async value=>copies.push(value),toast:text=>notices.push(text),setTimeout:fn=>fn(),window:{addEventListener:(name,fn)=>events[name]=fn},document:{querySelector:()=>host,activeElement:null,body:{append(){}},createElement:()=>({click(){},remove(){}})}});
 vm.runInContext(fs.readFileSync('dist/account-records.js','utf8'),ctx);ctx.MindseaAccountRecords.bind();
 const click=(id,action)=>host.click({target:{closest:()=>({dataset:{recordId:id,accountAction:action}})}});
 return {ctx,state,items,host,events,downloads,shares,copies,notices,click};
}
test('Account cards retain repeat attempts, sort newest first and offer three actions per completed quiz',()=>{
 const u=controller([make('older','2026-12-19'),make('newer','2026-12-20')]),html=u.ctx.MindseaAccountRecords.view('alice');
 assert.equal((html.match(/class="account-result-card"/g)||[]).length,2);assert.ok(html.indexOf('#test-record/newer')<html.indexOf('#test-record/older'));
 for(const text of ['查看結果','匯出結果','分享連結'])assert.equal(html.split('>'+text+'<').length-1,2);
 assert.ok(!html.includes('測驗結果已儲存至帳號。'));assert.ok(html.includes('戀愛相處偏好'));
});
test('Account changes clear the cards and reject stale export or share actions',async()=>{
 const u=controller();u.host.innerHTML=u.ctx.MindseaAccountRecords.view('alice');u.state.userId='bob';
 u.events['mindsea-records-change']();assert.ok(!u.host.innerHTML.includes('class="account-result-card"'));assert.ok(!u.host.innerHTML.includes('戀愛相處偏好'));
 await u.click('first','export');await u.click('first','share');assert.equal(u.downloads.length,0);assert.equal(u.shares.length,0);assert.ok(u.notices.at(-1).includes('帳號或紀錄已變更'));
});
test('Export downloads only the chosen frozen result without answers or account identity',async()=>{
 const u=controller([make('first'),make('other')]);await u.click('first','export');assert.equal(u.downloads.length,1);
 const text=await u.downloads[0].text();assert.equal((text.match(/## 戀愛相處偏好/g)||[]).length,1);assert.ok(text.includes(u.items[0].result.summary));assert.ok(!text.includes('我的選擇：'));assert.ok(!text.includes('alice'));assert.ok(!text.includes('other'));
});
test('Share links open the matching test and never contain private results, record IDs or answers',async()=>{
 const u=controller();await u.click('first','share');assert.equal(u.shares[0].url,'https://heartsea.test/#intro/romance');assert.ok(!JSON.stringify(u.shares).includes(u.items[0].result.summary));assert.ok(!JSON.stringify(u.shares).includes('first'));
 u.ctx.navigator.share=undefined;await u.click('first','share');assert.equal(u.copies[0],'https://heartsea.test/#intro/romance');
 const story=H.captureStory(S.DEFINITION,Array.from({length:18},(_,i)=>i%4),{id:'story'});u.items.push(story);u.ctx.navigator.share=async value=>u.shares.push(value);await u.click('story','share');assert.equal(u.shares.at(-1).url,'https://heartsea.test/#story/intro');
});
test('Loading, empty and pending states do not fabricate completed account saves',()=>{
 const u=controller([]);u.state.loaded=false;u.state.checking=true;assert.ok(u.ctx.MindseaAccountRecords.view('alice').includes('正在載入'));
 u.state.loaded=true;u.state.checking=false;assert.ok(u.ctx.MindseaAccountRecords.view('alice').includes('還沒有完成的測驗'));
 u.items.push(make());u.state.message='正在儲存測驗紀錄…';assert.ok(u.ctx.MindseaAccountRecords.view('alice').includes('正在儲存測驗紀錄'));
});

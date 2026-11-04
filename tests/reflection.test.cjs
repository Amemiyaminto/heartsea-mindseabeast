const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../dist/reflection-core.js');
const now='2026-11-04T04:00:00.000Z';

test('A partial reflection and unfinished topic survive backup round trips without invented answers',()=>{
  const data=R.fresh();
  data.draft.emotions=['迷茫','疲憊'];data.draft.event='開會後，我還沒有想清楚要說什麼。';
  data.topicDrafts.work=R.blankTopic();data.topicDrafts.work.answers[2]='目前需要穩定收入，也需要固定休息。';
  const restored=R.normalize(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(restored,data);assert.equal(restored.draft.intensity,null);
  assert.equal(restored.draft.thought,'');assert.equal(restored.topics.work,undefined);
});
test('Malformed backups and unsafe record shapes are rejected',()=>{
  for(const change of [d=>d.version=2,d=>d.draft.intensity=11,d=>d.draft.emotions=['unknown'],d=>d.draft.emotions=['迷茫','迷茫'],d=>d.draft.event='a'.repeat(601),d=>d.topics.unknown=R.blankTopic(),d=>d.entries=Array(31).fill({})]){
    const data=R.fresh();change(data);assert.equal(R.normalize(data),null);
  }
  assert.equal(R.normalize(JSON.parse('{"version":1,"draft":{},"topics":{"__proto__":{}},"entries":[],"topicDrafts":{}}')),null);
});
test('Saving the same reflection updates one record and preserves its original date',()=>{
  const data=R.fresh();data.draft.thought='我擔心別人沒有聽見我的想法。';
  assert.ok(R.saveEntry(data,now,'session-one'));
  data.entries[0].actionDone=true;data.draft.thought='也可能大家當時正在趕進度，我還不確定。';
  assert.ok(R.saveEntry(data,'2026-11-05T04:00:00.000Z','session-one'));
  assert.equal(data.entries.length,1);assert.equal(data.entries[0].createdAt,now);
  assert.equal(data.entries[0].actionDone,true);
  data.draft.action='明天找個時間確認。';R.saveEntry(data,now,'session-one');
  assert.equal(data.entries[0].actionDone,false);
});
test('Empty reflections are not saved; only the latest thirty distinct entries are retained',()=>{
  const data=R.fresh();assert.equal(R.saveEntry(data,now,'empty'),false);
  for(let i=0;i<35;i++){data.draft=R.blankDraft();data.draft.event='片段 '+i;assert.ok(R.saveEntry(data,now,'entry-'+i));}
  assert.equal(data.entries.length,30);assert.equal(data.entries[0].id,'entry-34');
  assert.equal(data.entries.at(-1).id,'entry-5');assert.ok(R.normalize(data));
});
test('Private Unicode text is preserved literally and never turned into a derived profile',()=>{
  const data=R.fresh();data.draft.event='<img src=x onerror=alert(1)> 我不確定，想慢慢來。';
  data.topics.work={...R.blankTopic(),clue:'我願意先觀察，不急著換工作。',updatedAt:now,actionDone:false};
  R.saveEntry(data,now,'private-note');const restored=R.normalize(JSON.parse(JSON.stringify(data)));
  assert.equal(restored.entries[0].event,data.draft.event);assert.deepEqual(restored.topics.work,data.topics.work);
  assert.equal(restored.entries[0].thought,'');assert.deepEqual(restored.entries[0].needs,[]);
});

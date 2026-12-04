(function(root){
'use strict';
const TYPES=[
 {
  "id": "autonomy",
  "name": "自主行路者",
  "label": "自主選擇",
  "value": "自我定向－行動",
  "description": "重視能按自己認同的方式決定與行動。",
  "pressureQuestion": "別人替我決定時，我在意的是選擇權、資訊不足，還是其他事？",
  "boundaryQuestion": "哪些事我願意自己決定，哪些可以協商？",
  "practice": "boundary-reply"
 },
 {
  "id": "curiosity",
  "name": "觀潮問知者",
  "label": "自由思考",
  "value": "自我定向－思想",
  "description": "重視理解、發問與形成自己的看法。",
  "pressureQuestion": "想法被否定時，我希望被理解、補充資訊，還是先留空間？",
  "boundaryQuestion": "我想保留哪個可以不立刻同意的問題？",
  "practice": "thought-and-event"
 },
 {
  "id": "exploration",
  "name": "逐浪探索者",
  "label": "新鮮挑戰",
  "value": "刺激",
  "description": "重視變化、新體驗與適度挑戰。",
  "pressureQuestion": "最近的煩躁與缺少變化、負擔太多或其他條件有關嗎？",
  "boundaryQuestion": "想嘗試的新事，怎麼兼顧自己與別人的界線？",
  "practice": "life-work-experiment"
 },
 {
  "id": "enjoyment",
  "name": "悅感拾光者",
  "label": "生活愉悅",
  "value": "享樂",
  "description": "重視感官愉悅與值得享受的日常。",
  "pressureQuestion": "我想增加享受、休息，還是減少目前的負擔？",
  "boundaryQuestion": "怎樣為享受留空間，也照顧自己的資源？",
  "practice": "energy-experiment"
 },
 {
  "id": "achievement",
  "name": "攀星實踐者",
  "label": "成果精進",
  "value": "成就",
  "description": "重視做出有份量的成果與展現能力。",
  "pressureQuestion": "成果不如預期時，我需要回饋、資源，還是暫停比較？",
  "boundaryQuestion": "哪個成果值得投入，哪個期待可以放下？",
  "practice": "if-then-small-step"
 },
 {
  "id": "influence",
  "name": "主導拓境者",
  "label": "決策影響",
  "value": "權力－支配",
  "description": "重視對共同決策與安排具有影響力；不代表有權侵犯他人。",
  "pressureQuestion": "我想表達觀點、擁有更多決定權，還是知道責任如何分配？",
  "boundaryQuestion": "擁有影響力時，如何保留別人的選擇與不同意？",
  "practice": "boundary-reply"
 },
 {
  "id": "resources",
  "name": "資源籌策者",
  "label": "資源掌握",
  "value": "權力－資源",
  "description": "重視重要物質與社會資源的掌握、調度。與基本生存安全分開理解。",
  "pressureQuestion": "這次的擔心來自基本生活不足，還是對資源調度缺少掌握？",
  "boundaryQuestion": "資源與責任怎麼分配，才是雙方同意的？",
  "practice": "one-solvable-problem"
 },
 {
  "id": "security",
  "name": "安岸守望者",
  "label": "安全安穩",
  "value": "安全",
  "description": "重視安穩、保護與可預期的生活條件。",
  "pressureQuestion": "目前有哪些真實風險？哪些資訊或支持能讓我更有把握？",
  "boundaryQuestion": "哪些安全條件是我需要說清楚的？",
  "practice": "support-needs"
 },
 {
  "id": "tradition",
  "name": "承光傳習者",
  "label": "文化傳承",
  "value": "傳統",
  "description": "重視延續自己珍惜的文化、習俗與共同意義。",
  "pressureQuestion": "被改變的是我珍惜的意義、習慣，還是別人的要求？",
  "boundaryQuestion": "哪些傳統是我願意保留的，哪些想重新協商？",
  "practice": "value-direction"
 },
 {
  "id": "coordination",
  "name": "守約協序者",
  "label": "規範協調",
  "value": "遵從",
  "description": "重視共同規範與避免破壞協調；不要求服從有害的規則。",
  "pressureQuestion": "這個約定是否清楚、公平，也容許表達不同意？",
  "boundaryQuestion": "哪個規範願意遵守，哪個需要提出疑問？",
  "practice": "boundary-reply"
 },
 {
  "id": "care",
  "name": "暖燈護伴者",
  "label": "親近關懷",
  "value": "仁慈",
  "description": "重視照顧親近的人與互相信任的支持。",
  "pressureQuestion": "我願意照顧的範圍，和目前能承擔的範圍一樣嗎？",
  "boundaryQuestion": "我可以提供多少，也希望得到哪些回應？",
  "practice": "boundary-reply"
 },
 {
  "id": "fairness",
  "name": "衡光共生者",
  "label": "公平共生",
  "value": "普世",
  "description": "重視公平、包容及人與自然的共同福祉。",
  "pressureQuestion": "我想改變的事有哪些可行部分？我需要誰一起分擔？",
  "boundaryQuestion": "如何關心更大的議題，也保留休息與有限的責任？",
  "practice": "one-solvable-problem"
 }
],QUESTIONS=[
 {
  "id": "heartsource-q01",
  "text": "日常安排能由我依自己的意願決定。",
  "dimension": 0
 },
 {
  "id": "heartsource-q02",
  "text": "遇到不懂的事，能繼續追問與探索原因。",
  "dimension": 1
 },
 {
  "id": "heartsource-q03",
  "text": "生活中能接觸以前沒有試過的體驗。",
  "dimension": 2
 },
 {
  "id": "heartsource-q04",
  "text": "日常有讓自己享受與感到愉快的時光。",
  "dimension": 3
 },
 {
  "id": "heartsource-q05",
  "text": "在重視的事情上做出能展現能力的成果。",
  "dimension": 4
 },
 {
  "id": "heartsource-q06",
  "text": "在共同事務中，對最後決定有較大的影響力。",
  "dimension": 5
 },
 {
  "id": "heartsource-q07",
  "text": "即使基本生活已有保障，仍能增加可支配的資產。",
  "dimension": 6
 },
 {
  "id": "heartsource-q08",
  "text": "生活有基本保障，能減少人身或生計上的威脅。",
  "dimension": 7
 },
 {
  "id": "heartsource-q09",
  "text": "保留自己珍惜的家庭、文化或信仰傳統。",
  "dimension": 8
 },
 {
  "id": "heartsource-q10",
  "text": "自己的行動能顧及共同約定與合理規範。",
  "dimension": 9
 },
 {
  "id": "heartsource-q11",
  "text": "在親近的人需要時，成為可信賴的支持。",
  "dimension": 10
 },
 {
  "id": "heartsource-q12",
  "text": "不同背景的人都能被公平對待。",
  "dimension": 11
 },
 {
  "id": "heartsource-q13",
  "text": "即使有別人建議，我仍能選擇自己認同的做法。",
  "dimension": 0
 },
 {
  "id": "heartsource-q14",
  "text": "即使和周圍看法不同，也能形成自己的理解。",
  "dimension": 1
 },
 {
  "id": "heartsource-q15",
  "text": "在可承擔的範圍內，嘗試帶有挑戰的事情。",
  "dimension": 2
 },
 {
  "id": "heartsource-q16",
  "text": "能細細體驗自己喜歡的食物、音樂或風景。",
  "dimension": 3
 },
 {
  "id": "heartsource-q17",
  "text": "透過努力，達成具有挑戰性的目標。",
  "dimension": 4
 },
 {
  "id": "heartsource-q18",
  "text": "有機會主導團體的方向與重要安排。",
  "dimension": 5
 },
 {
  "id": "heartsource-q19",
  "text": "對重要資源的分配與使用有掌握權。",
  "dimension": 6
 },
 {
  "id": "heartsource-q20",
  "text": "重要的生活安排具有穩定與可預期性。",
  "dimension": 7
 },
 {
  "id": "heartsource-q21",
  "text": "讓具有共同意義的習俗被繼續實踐。",
  "dimension": 8
 },
 {
  "id": "heartsource-q22",
  "text": "避免因一時衝動而干擾他人或破壞協調。",
  "dimension": 9
 },
 {
  "id": "heartsource-q23",
  "text": "照顧熟悉的人，讓彼此的生活更好。",
  "dimension": 10
 },
 {
  "id": "heartsource-q24",
  "text": "做選擇時，也顧及自然環境與其他生命。",
  "dimension": 11
 },
 {
  "id": "heartsource-q25",
  "text": "有空間依自己的判斷調整生活方式。",
  "dimension": 0
 },
 {
  "id": "heartsource-q26",
  "text": "有機會深入研究自己感興趣的問題。",
  "dimension": 1
 },
 {
  "id": "heartsource-q27",
  "text": "能偶爾離開熟悉的做法，迎接一些變化。",
  "dimension": 2
 },
 {
  "id": "heartsource-q28",
  "text": "做選擇時，也為生活的樂趣保留位置。",
  "dimension": 3
 },
 {
  "id": "heartsource-q29",
  "text": "自己完成的成果能在相關標準中獲得肯定。",
  "dimension": 4
 },
 {
  "id": "heartsource-q30",
  "text": "需要分配工作時，能決定他人的任務安排。",
  "dimension": 5
 },
 {
  "id": "heartsource-q31",
  "text": "能透過累積物質或社會資源，擴大自己的影響。",
  "dimension": 6
 },
 {
  "id": "heartsource-q32",
  "text": "自己和關心的人能在安全的環境生活。",
  "dimension": 7
 },
 {
  "id": "heartsource-q33",
  "text": "學習並傳承所屬文化中對自己重要的做法。",
  "dimension": 8
 },
 {
  "id": "heartsource-q34",
  "text": "在共同生活中，盡力遵守雙方已同意的行為界線。",
  "dimension": 9
 },
 {
  "id": "heartsource-q35",
  "text": "在重要關係中維持真誠、可靠與互相幫忙。",
  "dimension": 10
 },
 {
  "id": "heartsource-q36",
  "text": "願意理解不同群體，維護超越熟人圈的共同福祉。",
  "dimension": 11
 }
];
const OPTIONS=['目前不重要','比較不重要','中等重要','比較重要','非常重要'];
function classify(answers,definition={TYPES,QUESTIONS}){
 if(!Array.isArray(answers)||answers.length!==36||Array.from(answers).some(v=>!Number.isInteger(v)||v<0||v>4))throw Error('請完成三十六題；略過的題目不會當作零分。');
 const raw=Array(12).fill(0);answers.forEach((a,i)=>raw[definition.QUESTIONS[i].dimension]+=a);
 const max=Math.max(...raw),min=Math.min(...raw),overall=raw.reduce((a,b)=>a+b,0)/36;
 const matches=max===0?[]:definition.TYPES.filter((t,i)=>raw[i]===max);
 return {raw,means:raw.map(v=>v/3),centered:raw.map(v=>v/3-overall),overall,matches,flat:max===min,near:definition.TYPES.filter((t,i)=>raw[i]<max&&max-raw[i]<=1)};
}
const api={ID:'heartsource',VERSION:'heartsource-1',TYPES,QUESTIONS,OPTIONS,classify};
root.MindseaHeartsource=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);

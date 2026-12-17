(function(root){
'use strict';
const DEFINITION={
  "id": "harbor",
  "slug": "harbor",
  "title": "你會怎麼，把一個人放進心裡？",
  "short": "心海靠岸方式",
  "category": "relationships",
  "icon": "heart",
  "color": "lavender",
  "duration": "4–6",
  "desc": "18 個生活片段，遇見你在乎一個人的方式。",
  "intro": "想一位你在意的人，朋友、家人或戀愛對象都可以。以最近一個月的自己作答，選現在比較舒服的方式，不用選理想中的答案。",
  "mode": "story",
  "dimensions": [
    "穩定聯絡",
    "共同經歷",
    "深度理解",
    "主動表達",
    "自主空間",
    "慢慢熟悉"
  ],
  "keys": [
    "steady",
    "together",
    "depth",
    "expression",
    "space",
    "pace"
  ],
  "questions": [
    {
      "text": "你們最近都很忙，如果要維持聯絡，哪一種安排最讓你舒服？",
      "d": 0,
      "options": [
        {
          "text": "說好大概哪段時間有空，改變時再告訴彼此。",
          "value": 3
        },
        {
          "text": "不先約時間，有空再聊就好。",
          "value": 0
        },
        {
          "text": "偶爾知道對方近況就夠了，不一定形成習慣。",
          "value": 1
        },
        {
          "text": "大致有個聯絡節奏，偶爾改變也沒關係。",
          "value": 2
        }
      ]
    },
    {
      "text": "好不容易都有一個下午，你最想怎麼安排？",
      "d": 1,
      "options": [
        {
          "text": "各自做原本想做的事，之後交換近況。",
          "value": 0
        },
        {
          "text": "找一件都感興趣的事，一起完整體驗。",
          "value": 3
        },
        {
          "text": "先各自安排，最後見面喝杯飲料。",
          "value": 1
        },
        {
          "text": "一起做點小事，不一定要特別規劃。",
          "value": 2
        }
      ]
    },
    {
      "text": "對方提起最近換了一個新環境，你通常更想聽什麼？",
      "d": 2,
      "options": [
        {
          "text": "哪裡不一樣、每天大概在做什麼。",
          "value": 0
        },
        {
          "text": "聊聊發生的事，也問一句適不適應。",
          "value": 1
        },
        {
          "text": "聽聽對方最在意哪一段經驗，再聊聊自己的想法。",
          "value": 2
        },
        {
          "text": "如果對方願意，慢慢聊這個改變帶來的期待與擔心。",
          "value": 3
        }
      ]
    },
    {
      "text": "路上看到一件讓你想到對方的小東西，你比較可能？",
      "d": 3,
      "options": [
        {
          "text": "拍下來，當下就傳一句「看到這個想到你」。",
          "value": 3
        },
        {
          "text": "先留著，之後剛好聊天再提。",
          "value": 1
        },
        {
          "text": "心裡想到就覺得很好，不一定特別說。",
          "value": 0
        },
        {
          "text": "等到適合的時間，再主動分享這件小事。",
          "value": 2
        }
      ]
    },
    {
      "text": "這個週末已經一起待了一整天，隔天你更偏好？",
      "d": 4,
      "options": [
        {
          "text": "如果都想相處，就繼續一起安排。",
          "value": 0
        },
        {
          "text": "留出大半天，做自己想做的事。",
          "value": 3
        },
        {
          "text": "一起吃飯，其他時間各自安排。",
          "value": 2
        },
        {
          "text": "大致一起活動，中間各自休息一下。",
          "value": 1
        }
      ]
    },
    {
      "text": "剛認識一位聊得來的人，你舒服的熟悉速度是？",
      "d": 5,
      "options": [
        {
          "text": "多接觸幾次，先從日常話題慢慢了解。",
          "value": 2
        },
        {
          "text": "頻率對上了，短時間熟起來也很自然。",
          "value": 0
        },
        {
          "text": "分散在一段時間裡，慢慢累積不同情境下的相處。",
          "value": 3
        },
        {
          "text": "先聊得多一點，再看看想不想更深入認識。",
          "value": 1
        }
      ]
    },
    {
      "text": "對方臨時需要改掉原本約好的行程，你希望接下來怎麼安排？",
      "d": 0,
      "options": [
        {
          "text": "先不補約，之後有機會再說。",
          "value": 0
        },
        {
          "text": "說明一下情況，再一起訂出新的安排。",
          "value": 3
        },
        {
          "text": "告訴彼此最近哪幾天可能有空，不急著確定。",
          "value": 2
        },
        {
          "text": "這次取消沒關係，想到新活動時再找對方。",
          "value": 1
        }
      ]
    },
    {
      "text": "回頭想一段重要的關係，哪種共同活動的頻率最合你意？",
      "d": 1,
      "options": [
        {
          "text": "偶爾做點事，其他時候各自生活也很好。",
          "value": 1
        },
        {
          "text": "不一定要有共同活動，保持聯絡就很足夠。",
          "value": 0
        },
        {
          "text": "固定留一些時間，持續累積共同經驗。",
          "value": 3
        },
        {
          "text": "有適合的機會就一起參與，不必固定。",
          "value": 2
        }
      ]
    },
    {
      "text": "看完一部讓你有感觸的作品，你比較想和對方聊到哪裡？",
      "d": 2,
      "options": [
        {
          "text": "哪一段讓自己想到過去的經驗或改變了想法。",
          "value": 3
        },
        {
          "text": "喜不喜歡，以及幾個印象深刻的片段。",
          "value": 1
        },
        {
          "text": "推薦對方看看，交換一句心得就很滿足。",
          "value": 0
        },
        {
          "text": "為什麼喜歡那一段，也想聽聽對方不同的理解。",
          "value": 2
        }
      ]
    },
    {
      "text": "對方最近做了一件讓你很欣賞的事，你通常怎麼表達？",
      "d": 3,
      "options": [
        {
          "text": "有機會聊到時，再說說自己注意到的地方。",
          "value": 1
        },
        {
          "text": "想到就主動告訴對方，講清楚自己欣賞什麼。",
          "value": 3
        },
        {
          "text": "私下替對方高興，不一定特別表達。",
          "value": 0
        },
        {
          "text": "找個舒服的時機，主動說一句肯定或祝福。",
          "value": 2
        }
      ]
    },
    {
      "text": "對方想邀你一起培養興趣，你會希望保留多少自己的安排？",
      "d": 4,
      "options": [
        {
          "text": "我喜歡大量重疊的生活，有興趣就一起投入。",
          "value": 0
        },
        {
          "text": "可以有一些共同活動，也固定留一些自己的時段。",
          "value": 2
        },
        {
          "text": "大部分一起安排，偶爾再各自活動。",
          "value": 1
        },
        {
          "text": "共享一部分就很好，也保留清楚、持續的個人時間。",
          "value": 3
        }
      ]
    },
    {
      "text": "聊到比較私人的生活經驗時，你較舒服的分享方式是？",
      "d": 5,
      "options": [
        {
          "text": "從比較容易說的部分開始，依相處感受逐步分享。",
          "value": 3
        },
        {
          "text": "剛好談到、氣氛也適合，就可以一次聊得很深。",
          "value": 0
        },
        {
          "text": "先說一些，再用幾次談話慢慢補上。",
          "value": 2
        },
        {
          "text": "對話順利時可以多分享，只保留少部分之後再聊。",
          "value": 1
        }
      ]
    },
    {
      "text": "如果你們有一個只屬於彼此的小習慣，你更喜歡？",
      "d": 0,
      "options": [
        {
          "text": "不需要固定習慣，每次有新的互動就很好。",
          "value": 0
        },
        {
          "text": "偶爾重複就好，不一定要維持節奏。",
          "value": 1
        },
        {
          "text": "有個穩定、雙方都做得到的習慣。",
          "value": 3
        },
        {
          "text": "大致維持，忙的時候自然調整。",
          "value": 2
        }
      ]
    },
    {
      "text": "想讓關係再靠近一點，你會多想安排一次一起做事的機會？",
      "d": 1,
      "options": [
        {
          "text": "很想，共同做過一件事，會讓我更有連結感。",
          "value": 3
        },
        {
          "text": "不太需要，共同活動不是我建立連結的主要方式。",
          "value": 0
        },
        {
          "text": "有合適的活動可以試試，不特別安排也沒關係。",
          "value": 1
        },
        {
          "text": "蠻想的，一起體驗會讓彼此更熟悉。",
          "value": 2
        }
      ]
    },
    {
      "text": "對方說「最近有點煩，但現在不太想說」，你希望未來的相處是？",
      "d": 2,
      "options": [
        {
          "text": "不一定需要聊原因，照平常的方式相處也很好。",
          "value": 0
        },
        {
          "text": "等對方願意時，希望能有一段時間好好理解這份感受。",
          "value": 3
        },
        {
          "text": "有機會知道大概發生什麼事就足夠。",
          "value": 1
        },
        {
          "text": "等對方願意，再一起聊聊最在意的部分。",
          "value": 2
        }
      ],
      "note": "無論選哪一項，都請尊重對方現在不想談的決定。"
    },
    {
      "text": "你很珍惜這段關係，平常會多常主動讓對方知道？",
      "d": 3,
      "options": [
        {
          "text": "有重要時刻才會特別表達，平常放在心裡。",
          "value": 0
        },
        {
          "text": "偶爾主動提起，更多時候順著當下的話題。",
          "value": 1
        },
        {
          "text": "常在日常主動分享、道謝或說出在意。",
          "value": 3
        },
        {
          "text": "隔一段時間會找機會表達，不一定天天說。",
          "value": 2
        }
      ]
    },
    {
      "text": "一段關係很親近時，你希望個人生活的界線是？",
      "d": 4,
      "options": [
        {
          "text": "保有清楚的個人時間與選擇，再一起協商交集。",
          "value": 3
        },
        {
          "text": "多數事情都很樂意一起決定。",
          "value": 0
        },
        {
          "text": "以共同安排為主，少數事情各自決定。",
          "value": 1
        },
        {
          "text": "共同與個人的安排各留一部分。",
          "value": 2
        }
      ],
      "note": "無論偏好如何，每個人都保有拒絕、隱私與身體自主的權利。"
    },
    {
      "text": "關係開始變親近時，哪種前進方式讓你最自在？",
      "d": 5,
      "options": [
        {
          "text": "多一些相處再決定，過程中可以逐步調整距離。",
          "value": 2
        },
        {
          "text": "雙方都願意的話，可以很快進入更親近的相處。",
          "value": 0
        },
        {
          "text": "留一段觀察與適應的時間，一次前進一小步。",
          "value": 3
        },
        {
          "text": "確認彼此想法差不多，就可以比較快往前。",
          "value": 1
        }
      ]
    }
  ],
  "types": [
    {
      "id": "steady",
      "name": "留燈港灣",
      "description": "比起時刻黏在一起，你更在意彼此說好的事，有沒有被放在心上。",
      "tagline": "你珍惜的在乎，是能安心期待的日常。",
      "summary": "從這次的選擇看來，你可能比較喜歡大致有節奏的聯絡，以及能商量、能調整的約定。你不一定需要一直待在一起；知道彼此對這段關係有相近的期待，會讓靠近更自在。",
      "needs": [
        "一起討論做得到的聯絡頻率",
        "計畫改變時，願意告訴彼此",
        "小小的約定，也被認真看待"
      ],
      "watch": "你期待的穩定，對方知道具體是什麼嗎？可以協商頻率，也替彼此留下臨時調整的空間。",
      "sentence": "我不需要你一直回覆，但如果這幾天會很忙，可以先讓我知道嗎？",
      "practice": "選一件雙方都做得到的小約定，試一週，再聊聊是否舒服。",
      "share": "不是時刻在線，而是說好的在乎，有地方落下。"
    },
    {
      "id": "together",
      "name": "並肩帆船",
      "description": "和你一起做過的那些小事，慢慢變成了關係的重量。",
      "tagline": "你喜歡的親近，是一起把日子過成回憶。",
      "summary": "從這次的選擇看來，你可能常透過共同體驗感受到連結。不一定是盛大的旅行，買一頓晚餐、散一小段路，也可能讓一段關係變得具體。",
      "needs": [
        "找一件雙方都感興趣的小事",
        "相處時專心投入眼前的活動",
        "一起累積不用特別精彩的回憶"
      ],
      "watch": "一起做事之外，彼此對這段相處的感受，也可以找個時間說一說。",
      "sentence": "這週要不要一起散步半小時？沒什麼大事，也想和你待一下。",
      "practice": "各提一件想一起做的小事，選雙方都有餘裕的一件。",
      "share": "和你並肩的那些小事，都是我收藏的風景。"
    },
    {
      "id": "depth",
      "name": "深海書信",
      "description": "比起把每天都說完，你更珍惜有人願意聽懂那句話的後半段。",
      "tagline": "你想靠近的，是一個人看世界的方式。",
      "summary": "從這次的選擇看來，你可能比較珍惜能慢慢交換想法與感受的對話。你不一定需要每次都聊很深，只是希望重要的事情，有機會被好好理解。",
      "needs": [
        "有不被打斷的談話時間",
        "可以分享不同的看法",
        "先確認對方現在願不願意談"
      ],
      "watch": "理解不一定要在當下發生。對方想先休息，或暫時說不出來，也可以被尊重。",
      "sentence": "如果你現在有心力，我想聽聽這件事對你來說是什麼感覺。",
      "practice": "問一個開放的問題，先聽完，再確認自己的理解是否接近。",
      "share": "我想聽見的，是你沒有急著說完的那一半。"
    },
    {
      "id": "expression",
      "name": "晨光浪花",
      "description": "想到你的那一刻，你就會想把一點生活的光，遞到對方手裡。",
      "tagline": "你的在乎，常從一句「想到你」開始。",
      "summary": "從這次的選擇看來，你可能比較習慣主動分享生活，或把欣賞與感謝說出來。小小的訊息、照片或問候，是你願意遞出去的連結邀請，不需要每次都得到同樣形式的回應。",
      "needs": [
        "可以主動分享日常的小發現",
        "想道謝或欣賞時能說出口",
        "接受彼此表達方式不完全相同"
      ],
      "watch": "你的分享對方是否收得舒服？可以直接問，不用從回覆快慢猜測整段關係。",
      "sentence": "看到這個想到你，分享給你，不用急著回我。",
      "practice": "說出一件具體欣賞的事，觀察這樣表達對自己和對方的感受。",
      "share": "想分享的第一個念頭裡，剛好有你。"
    },
    {
      "id": "space",
      "name": "留白海島",
      "description": "能安心靠近，也能自在回到自己的生活，是你珍惜的相處方式。",
      "tagline": "你珍惜的親近，是不用把自己收起來。",
      "summary": "從這次的選擇看來，你可能比較喜歡：一起相處時投入彼此，也保留可以各自生活的空間。對你而言，一段關係裡仍能保有自己的興趣、時間和決定，會讓靠近變得更自在。",
      "needs": [
        "邀約時，可以直接討論雙方的時間",
        "有自己的安排時，不必先證明自己仍然在乎",
        "想靠近時可以說，想獨處時也能協商"
      ],
      "watch": "當你想要一點空間時，對方是否知道你偏好的聯絡方式？需要空間和願意說清楚，可以同時存在。",
      "sentence": "我想把今晚留給自己。我們可以明天下午再聊。",
      "practice": "下次安排相處時，說一件期待一起做的事，也說一段想留給自己的時間。",
      "share": "能一起看海，也能各自發光。"
    },
    {
      "id": "pace",
      "name": "慢熟潮汐",
      "description": "你願意靠近，只是希望每一次前進，都跟得上自己的步調。",
      "tagline": "你的靠近，是一點一點長出來的安心。",
      "summary": "從這次的選擇看來，你可能比較喜歡透過一段時間的相處，逐步認識對方，也讓對方認識自己。分享多少、距離多近，都可以隨彼此的意願慢慢調整。",
      "needs": [
        "從容易分享的話題開始",
        "保有決定何時再靠近的餘裕",
        "雙方都能說出舒服與不舒服"
      ],
      "watch": "你希望慢一點時，可以說出目前願意的下一小步，讓對方有機會理解。",
      "sentence": "我很願意繼續認識你，只是希望先照現在這個步調慢慢來。",
      "practice": "說出一個目前舒服的相處安排，過一段時間再確認要不要調整。",
      "share": "潮汐慢一點，也是在朝你靠近。"
    }
  ],
  "scoringVersion": "story-1"
};
function normalizeDraft(value){
 if(!value||!Array.isArray(value.answers)||value.answers.length!==18||!Array.from(value.answers).every(a=>a===null||Number.isInteger(a)&&a>=0&&a<=3)||!Number.isInteger(value.index)||value.index<0||value.index>17)return null;
 return {answers:[...value.answers],index:value.index};
}
const fresh=()=>({answers:Array(18).fill(null),index:0});
function score(answers,definition=DEFINITION){
 if(!Array.isArray(answers)||answers.length!==definition.questions.length||Array.from(answers).some((a,i)=>!definition.questions[i].options.some(o=>o.value===a)))throw Error('請先完成十八個生活片段。');
 const raw=definition.dimensions.map(()=>0);answers.forEach((a,i)=>raw[definition.questions[i].d]+=a);
 const max=Math.max(...raw),flat=raw.every(v=>v===raw[0]),leaders=flat?[]:raw.map((v,i)=>v===max?i:-1).filter(i=>i>=0),types=leaders.map(i=>definition.types[i]);
 const single=types.length===1,t=single?types[0]:null;
 const story=single?{id:t.id,tagline:t.tagline,needs:t.needs,watch:t.watch,sentence:t.sentence,practice:t.practice,share:t.share,version:definition.scoringVersion}:{id:'mixed',tagline:flat?'先把完整的自己留下來，不急著選定一種方式。':'你在乎人的方式，可以不只一種。',needs:types.length?types.map(x=>x.description):['留意哪些描述貼近自己，也保留不同意的空間。'],watch:'這次的分布沒有唯一的故事入口。可以回想一段真實相處，看看哪些線索適合自己。',sentence:'我想和你聊聊，我們各自喜歡怎樣的相處方式。',practice:'選一個有共鳴的面向，記下一次舒服的相處，再想一件願意說出口的小事。',share:'我的心海，有不只一種靠岸的方式。',version:definition.scoringVersion};
 return {raw,story,title:single?t.name:flat?'複調心海':types.map(x=>x.name).join('・'),summary:single?t.summary:flat?(max===0?'這六種方式目前可能都不太像你。可以先回看題目，保留自己的說法。':'這次六個方向的分數相同，先保留完整輪廓；分數相同不代表六種偏好都很強烈。'):'這些方向在本次作答中同分。你可能在不同情境裡，使用不同的靠近方式。',matches:types.map(t=>({id:t.id,name:t.name,description:t.description}))};
}
const api={DEFINITION,fresh,normalizeDraft,score};root.MindseaStory=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof TESTS!=='undefined')TESTS.harbor=DEFINITION;
if(typeof location!=='undefined'&&typeof history!=='undefined'){const route=location.hash.match(/^#(intro|play|result|analysis|share)\/harbor(?:$|\/)/);if(route)history.replaceState(null,'','#story/'+(['intro','play'].includes(route[1])?route[1]:'result'));}
})(globalThis);

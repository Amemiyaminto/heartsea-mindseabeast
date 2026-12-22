(function(){
'use strict';
// Editorial imagery only. Never used to infer, score or label a person's answers.
const descriptions=Object.freeze({
 harbor:'夕光下的小帆船駛向燈塔港灣，岸邊心燈與紫藤映照海面',
 self:'海邊花窗前的金色古鏡，映出藍天與海洋，旁邊是一枚虹彩貝殼',
 emotions:'月光、雨雲與晨曦交織的潮汐，一只玻璃瓶輕輕收藏發光的水滴',
 values:'攤開的空白手帳上放著星形羅盤，遠方海岸小徑通向明亮天際',
 relationships:'海邊露臺上的兩張藤椅與雙人茶席，花枝以柔軟藍緞帶相連',
 romance:'海窗前兩封以粉色絲帶輕繫的信箋，白花與月色陪伴兩點暖光',
 work:'晨光中的海景書桌，擺著手帳、金色檯燈、綠色盆栽與茶杯'
});
function image(id,{thumbnail=false}={}){
 if(!Object.hasOwn(descriptions,id))return '';
 const base='assets/quizzes/'+id;
 const sizes=thumbnail?'(max-width: 700px) calc(100vw - 48px), (max-width: 1100px) 44vw, 370px':'(max-width: 960px) calc(100vw - 48px), 900px';
 return `<img class="quiz-theme-image" src="${base}-${thumbnail?640:1280}.webp" srcset="${base}-640.webp 640w, ${base}-1280.webp 1280w" sizes="${sizes}" width="1280" height="853" alt="${thumbnail?'':descriptions[id]}" ${thumbnail?'loading="lazy"':'fetchpriority="high"'} decoding="async">`;
}
globalThis.MindseaQuizArt=Object.freeze({descriptions,image});
})();

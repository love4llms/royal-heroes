// Six base attributes: HP, attack, defence, critical, resilience, agility.
const roster = [
 ['御龍將軍','龍槍突刺','御龍護陣',0xffbf43,[960,150,62,12,20,32],0,0],
 ['百花仙子','春風小癒','百花回春',0xff9dc0,[760,128,32,15,17,26],0,0],
 ['銀月書生','月刃','銀月劍雨',0xa4dfff,[730,166,29,20,12,36],3,5000],
 ['紫蝶姑娘','蝶影','紫蝶蝕心',0xcd83ff,[750,160,34,18,13,29],5,8000],
 ['飛羽公子','穿雲箭','追風連矢',0x60ead4,[780,174,34,23,16,39],7,12000],
 ['赤焰女將','烈焰斬','鳳火破甲',0xff632e,[940,185,54,19,19,34],10,18000],
 ['洛神公主','清泉','洛水清音',0x73f4ff,[840,166,43,15,22,28],15,25000],
 ['玄冥王子','霜刃','玄雷封脈',0xa79fff,[850,193,45,24,20,31],20,35000]
].map(([name,small,ultimate,color,stats,gate,price],id)=>({id,name,small,ultimate,color,stats,gate,price}));
const crops=['南瓜','番茄','小麥','葡萄','茄子','胡蘿蔔'];
const attrs=['氣血','攻擊','防禦','會心','韌性','敏捷'];
const patrols=['百花宮','紫蝶閣','銀月殿','赤焰樓','御龍殿','皇家禁衛'];
const key='royal-heroes-campaign-v1';
function fresh(){return {clear:0,owned:[0,1],team:[0,1],bag:Array(6).fill(0),growth:roster.map(()=>Array(6).fill(0)),gold:0}}
let save=JSON.parse(localStorage.getItem(key)||'null')||fresh();
function persist(){localStorage.setItem(key,JSON.stringify(save))}

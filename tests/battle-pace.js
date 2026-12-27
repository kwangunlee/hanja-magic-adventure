const assert=require('node:assert/strict');
global.window=global;
require('../js/data.js');
require('../js/battle-pace.js');
function battle(id,lv=8,retry=0,def={}){
  const enemy=DATA.ENEMIES[id];
  const b={en:[{...enemy,max:enemy.hp,stun:0}],def,ink:5};
  BATTLE_PACE.prepare(b,{lv,party:['bulssi','iseul']},retry);
  return b;
}
const hit=BATTLE_PACE.damage;
const tutorial=battle('inkblob',1,0,{id:'p1'});
assert.equal(tutorial.en[0].max,22);
assert.equal(tutorial.reviewEnabled,undefined);
for(const lv of [1,5,10,18]){
  const s={party:[],lv},old=DATA.ENEMIES.inkblob.hp;
  const b={en:[{hp:old,max:old}],def:{}};
  BATTLE_PACE.prepare(b,s,0);
  const hp=b.en[0].max;
  // 공격력 24, 명필. 불씨·약점·강화 없이 기본 화염 한 번.
  const dmg=Math.round(24*1.5*(1+.1*(lv-1)));
  hit(b.en[0],1,dmg,false);
  assert(b.en[0].hp>0 && dmg>=old);
  console.log('Lv',lv,'기본 화염',dmg,'먹방울',old,'→',hp);
}
for(const id of Object.keys(DATA.ENEMIES).filter(id=>DATA.ENEMIES[id].boss)){
  const b=battle(id),e=b.en[0],again=battle(id,8,1).en[0];
  assert(e.max>again.max && !again.guardFloor);
  assert(hit(e,1,10000,false).broke);
  assert.equal(e.stun,1);
  assert.equal(hit(e,1,10000,false).dealt,0);
  assert.equal(e.hp,Math.ceil(e.max*.35));
  hit(e,2,10000,true);assert.equal(e.hp,1);
  hit(e,2,10000,false);assert.equal(e.hp,0);
}
const b=battle('ashbat');
assert.equal(BATTLE_PACE.review(b,['一','火','大'],c=>c!=='一'),'火');
assert(!BATTLE_PACE.reward(b,'水'));
assert(BATTLE_PACE.reward(b,'火力'));
assert.equal(b.ink,6);
b.ink=10;assert(!BATTLE_PACE.reward(b,'火'));
b.lastReview=b.review;b.review='';
assert.equal(BATTLE_PACE.review(b,['火','水'],()=>true),'水');
assert.equal(BATTLE_PACE.review(b,['大'],()=>true),'');
console.log('첫 턴 방패 · 재도전 · 복습 먹물 통과');

// node tests/character-art.js — 실제 모델 뼈대와 동작을 GPU 없이 검사
const assert = require('node:assert/strict');
global.THREE = require('../dev/three.min.js');
global.window = global;
global.location = { search: '' };
require('../js/models.js');
require('../js/brush-parts.js');
require('../js/hero-art.js');
const { B, tick, setMood, setHeroGender } = MODELS;
const npc = B.grandma;
for (const id of ['heroBoy','heroGirl','butdol']) {
  MODELS.useOriginal(true);
  const old = B[id]();
  MODELS.useOriginal(false);
  const m = B[id](), u = m.userData;
  if(id==='butdol') assert.ok(u.sculpt && u.tip.children[0].geometry.index.count>1000);
  assert.equal(B.grandma, npc);
  assert.equal(u.arms.length, 2);
  assert.equal(u.legs.length, old.userData.legs.length);
  assert.equal(u.float, old.userData.float);
  for (const mood of ['normal','happy','surprised','sad','angry','hurt','grin']) {
    setMood(m,mood);
    tick(m,1,false,{sleep:true});
    assert.ok(u.face.eyes[0].ball.scale.y < .2);
    setMood(m,null);
    tick(m,2,false);
    assert.equal(u.mood,'normal');
    assert.equal(u.face.eyes[0].ball.scale.y,1);
  }
  for (const opt of [{ride:'bike'},{ride:'kick'},{ride:'skate'},{pose:'sit'},{pose:'lie'},{pose:'eat'},
    {pose:'jump'},{gesture:'wave'},{speed:.8},{speed:1.65},{}]) {
    for(let i=0;i<40;i++) tick(m,3+i/60,!!opt.speed,opt);
    m.updateMatrixWorld(true);
    m.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }
  for (const act of ['cast','attack']) {
    u.gesture(act);
    tick(m,6,false,{dt:.1});
    assert.ok(u.arms[1].rotation.x<-.5);
  }
  console.log(id,'OK');
}
for (const g of ['girl','boy','girl']) {
  setHeroGender(g);
  assert.equal(!!B.hero().userData.skirt,g==='girl');
}
// 상점 문틀의 둥근 상자는 인덱스가 없는 삼각형 목록이다.
const shop = MODELS.batchDollParts(new THREE.Group(),'fixture',p=>{
  p.add(MODELS.BOX(.2,2,.2,'#112233'), MODELS.SPH(.15,'#ffab32'));
});
assert.ok(shop.geometry.index.count>shop.geometry.attributes.position.count);
assert.ok(shop.geometry.index.array.every(i=>i<shop.geometry.attributes.position.count));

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

// 시선 복귀, 발 들기, 회전 뒤 장식의 잔동작을 여러 프레임 간격에서 확인한다.
for(const fps of [20,60,120]){
  const dt=1/fps;
  for(const id of ['heroGirl','heroBoy','butdol','elder','grandma']){
    const m=B[id](), u=m.userData;
    Object.assign(u,{phase:.1,idleAt:120,blinkAt:120});
    const {e,hl,ball}=u.face.eyes[0], neutral=e.position.x;
    if(u.human)assert.equal(hl.parent,ball);
    const cycle=(moving,opt)=>{
      const max=[0,0];
      for(let i=0;i<fps;i++){
        tick(m,i*dt,moving,{dt,...opt});
        if(u.child){
          for(const [j,l] of u.legs.entries())max[j]=Math.max(max[j],l.position.y-.42);
          assert.ok(u.legs.some(l=>l.position.y===.42));
        }
      }
      return max;
    };
    cycle(false,{look:.48,pitch:.12});
    assert.ok(e.position.x>neutral && e.position.x-neutral<=u.face.er*.191,id);
    cycle(false,{look:-.48,pitch:-.12});
    assert.ok(e.position.x<neutral,id);
    const lifts=cycle(true,{speed:1.6,turn:1.4});
    if(u.child)assert.ok(lifts.every(x=>x>.055&&x<=.086),id);
    if(u.animateArt)assert.ok(u.trailTurn>1,id);
    cycle(false,{pose:'sit'});
    assert.ok(Math.abs(e.position.x-neutral)<1e-6,id);
    if(u.animateArt)assert.ok(u.trailTurn<.002,id);
    if(u.child)assert.ok(u.legs.every(l=>l.position.y===.42));
  }
  console.log('시선과 걸음 복귀',fps,'fps OK');
}

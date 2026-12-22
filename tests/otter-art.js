// node tests/otter-art.js — 관평천에서 잠수와 재등장, 관절 움직임 확인
const assert = require('node:assert/strict');
global.window = global;
global.location = {search:''};
global.THREE = require('../dev/three.min.js');
const E = {ticks:[], sceneHooks:[], area:{id:'gp'}, hero:{position:{x:0,z:0}}};
const S = {flags:{p_done:1, otter_tracks:1}, time:1080};
global.ENGINE = {E};
global.GAME_API = {E,S};
require('../v2/js/gpmap.js');
require('../js/models.js');
require('../js/hero-art.js');
require('../js/otter-art.js');
const timer = global.setInterval;
global.setInterval = () => {};
require('../js/heron.js');
require('../js/wild.js');
global.setInterval = timer;

for (const fps of [20,60,120]) {
  for (const flee of [true,false]) {
    E.ents=[];
    E.sceneHooks[0](new THREE.Scene(),E.area,S);
    const en = WILD.list().find(o=>o.id==='otter');
    const tick=E.ticks[0], dt=1/fps;
    tick(dt,0);
    Object.assign(en.w,{st:'dive',t:0,flee});
    let hidden=false, frames=0;
    while (en.w.st==='dive' && frames<fps*5) {
      tick(dt,++frames*dt);
      hidden ||= en.hidden && !en.obj.visible;
    }
    assert.ok(hidden);
    assert.ok(frames*dt >= (flee?4.5:2.2) && frames*dt <= (flee?4.5:3.4)+dt+.001);
    tick(dt,frames*dt+dt);
    assert.equal(en.w.st,'look');
    assert.ok(!en.hidden && en.obj.visible && !en.w.under);
  }
}
const m=WILD.otterModel(), u=m.userData;
for (const mode of ['walk','sit','swim','eat','roll','tub','dive','look']) {
  for(let i=0;i<60;i++){
    u.b.rotation.set(0,0,0);
    u.head.rotation.set(0,0,0);
    MODELS.otterArt.animate(u,mode,1/60,i/60);
    assert.equal(u.fish.visible,mode==='eat');
    if(mode==='walk') assert.equal(u.paws[0].position.y,u.paws[3].position.y);
    m.updateMatrixWorld(true);
    m.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }
}
console.log('수달 잠수·재등장 및 관절 검사 통과');

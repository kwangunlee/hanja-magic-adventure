// 관평천의 실제 굽이에서 양방향으로 이륙한 뒤 돌아와 물에 앉기까지.
const assert=require('node:assert/strict');
global.window=global;
global.location={search:''};
global.THREE=require('../dev/three.min.js');
const E={ticks:[],sceneHooks:[],area:{id:'gp'},hero:{position:{x:0,z:0}},ents:[]};
const S={time:750,flags:{p_done:1,sneak_tip:1}};
global.ENGINE={E};global.GAME_API={E,S,AU:{play(){}}};
require('../v2/js/gpmap.js');require('../js/models.js');require('../js/hero-art.js');
require('../js/otter-art.js');require('../js/heron.js');
const original=global.setInterval;
global.setInterval=()=>{};require('../js/wild.js');global.setInterval=original;
for(const fps of [20,60,120])for(const side of [-1,1]){
  E.ents=[];E.hero.position={x:0,z:0};
  E.sceneHooks[0](new THREE.Scene(),E.area,S);
  const dt=1/fps,tick=E.ticks[0],en=WILD.list().find(e=>e.id==='heron'),{obj,w}=en;
  const u=obj.userData;
  tick(dt,0);assert.ok(!en.hidden&&u.wings.length===2);
  const rest=u.head.position.y,base=[en.x,en.z];
  w.t=.01;
  for(let i=0;i<fps*.44;i++)tick(dt,i*dt);
  assert.equal(w.st,'strike');assert.ok(u.head.position.y<-.39);
  E.hero.position={x:en.x-3,z:en.z+3*side};
  WILD.startle(en,6);
  E.hero.position={x:0,z:0};
  let frames=0,turns=0,last=0;
  const step=()=>{
    const x=en.x,z=en.z,y=w.y;
    tick(dt,frames++*dt);obj.updateMatrixWorld(true);
    assert.ok(Math.abs(w.y+u.shadow.position.y-.053)<1e-6);
    assert.ok(Math.abs(w.y-y)<3.35*dt);
    assert.ok(Math.hypot(x-en.x,z-en.z)<7.35*dt,[fps,side,w.st,w.t,x,z,en.x,en.z].join(' '));
    if(frames%6===0){
      obj.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)));
      assert.ok(u.neck.skin.geometry.attributes.position.array.every(Number.isFinite));
    }
  };
  while(w.st==='fly'){
    const age=w.t;
    WILD.startle(en,4);
    assert.equal(w.t,age,'비행 도중 다시 놀라도 시간이 초기화되지 않아야 한다');
    step();
    const a=u.wings[0].arm.rotation.z;
    if(a*last<0)turns++;last=a;
    if(w.t>1.2&&w.t<5){
      assert.ok(u.head.position.y<rest*.45);
      assert.ok(u.legs.every(l=>l.leg.rotation.x>1.3));
      assert.ok(u.wings.every(j=>j.arm.visible&&!j.folded.visible));
    }
    assert.ok(frames<fps*6);
  }
  assert.ok(turns>=7&&turns<=16);
  assert.ok(en.hidden&&w.under&&w.y>5&&Math.hypot(en.x-base[0],en.z-base[1])>16);
  w.t=dt*.5;step();assert.equal(w.st,'land');
  while(w.st==='land'){step();assert.ok(frames<fps*11)}
  assert.equal(w.st,'stand');assert.equal(w.y,0);
  assert.ok(Math.hypot(en.x-base[0],en.z-base[1])<.01);
  assert.ok(u.wings.every(j=>!j.arm.visible&&j.folded.visible));
  console.log(fps,side,frames,turns,'착지 확인');
}

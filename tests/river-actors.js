// node tests/river-actors.js  실제 관평천 지도와 수정판의 다리 폭으로 경로와 관절을 검사한다.
const assert=require('node:assert/strict');
global.window=global;
global.location={search:''};
global.THREE=require('../dev/three.min.js');
require('../v2/js/gpmap.js');
const bridges=GP_MAP.bridges.map(b=>({...b,w:b.w+1.2}));
const E={ticks:[],sceneHooks:[],area:{id:'gp',bridges},hero:{position:{x:0,z:0}},frozen:true};
const S={flags:{p_done:1,otter_tracks:1},time:1080};
global.ENGINE={E};global.GAME_API={E,S};
for(const m of ['models','hero-art','otter-art','heron'])require('../js/'+m+'.js');
const timer=setInterval;
global.setInterval=()=>{};
require('../js/wild.js');
global.setInterval=timer;
function onDeck(x,z,r=0){
  return bridges.some(b=>{
    const across=Math.abs(b.rot||0)>.7;
    return Math.abs(x-b.x)<(across?b.len:b.w)*.5+r&&Math.abs(z-b.z)<(across?b.w:b.len)*.5+r;
  });
}
for(const fps of [20,60,120]){
  let seed=81;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  E.ents=[];S.time=1080;
  E.sceneHooks[0](new THREE.Scene(),E.area,S);
  const list=WILD.list(),birds=list.filter(e=>e.id==='duck'),ot=list.find(e=>e.id==='otter'),dog=list.find(e=>e.id==='raccoon');
  const dt=1/fps,tick=E.ticks[0];
  let under=0,peak=0,legDelta=0,dips=0;
  const before=new Map();
  // 상판 바로 남쪽의 물에서 출발해 아래로 잠수한 뒤 북쪽에서 고개를 내민다.
  Object.assign(ot.w,{s:WILD.surfaceS(WILD.sOf(91.8,-17.3)-2),dir:1,st:'swim',t:4});
  tick(dt,0);
  Object.assign(ot.w,{dir:1,st:'dive',t:0,flee:true});
  for(let i=0;i<fps*90;i++){
    const t=i*dt;
    if(i===fps*2)Object.assign(birds[0].w,{st:'dabble',t:1.9});
    if(i===fps*9)Object.assign(birds[1].w,{st:'flee',t:4});
    tick(dt,t);
    for(const e of [ot,...birds]){
      const u=e.obj.userData;
      if(e.obj.visible)assert.ok(!onDeck(e.x,e.z,e===ot?.55:.38),JSON.stringify([fps,t,e.id,e.w.st,e.x,e.z]));
      else if(e===ot&&onDeck(e.x,e.z))under++;
      if(e===ot)continue;
      if(u.b.rotation.x>1)dips++;
      if(before.has(e))peak=Math.max(peak,Math.abs(u.b.rotation.x-before.get(e))*fps);
      before.set(e,u.b.rotation.x);
    }
  }
  assert.ok(under>0 && dips>0,JSON.stringify({under,dips}));
  assert.ok(peak<6.5,'오리 자세 변경 과속 '+peak);
  S.time=1320;
  let prev=null;
  for(let i=0;i<fps*25;i++){
    if(i===fps*2)Object.assign(dog.w,{st:'sniff',t:2});
    if(i===fps*7)Object.assign(dog.w,{st:'flee',t:4});
    tick(dt,i*dt+90);
    const u=dog.obj.userData;
    assert.ok(Number.isFinite(u.head.position.y+u.tail.rotation.x));
    const a=u.legs[0].rotation.x;
    if(prev!==null)legDelta=Math.max(legDelta,Math.abs(a-prev)*fps);
    prev=a;
  }
  assert.ok(legDelta<13,'너구리 발 급회전 '+legDelta);
  console.log(fps,'상판 노출 0, 수중 통과',under,'프레임, 오리 몸통 / 너구리 다리 최대 각속도',peak.toFixed(2),legDelta.toFixed(2));
}

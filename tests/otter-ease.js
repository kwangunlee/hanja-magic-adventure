// 자동 진행 모드를 끄고 실제 관평천의 접근·잠수·친밀도를 시험한다.
const assert=require('node:assert/strict');
global.window=global;
global.location={search:''};
global.THREE=require('../dev/three.min.js');
const E={ticks:[],sceneHooks:[],area:{id:'gp'},hero:{position:{x:0,z:0}}};
const S={flags:{p_done:1,otter_tracks:1,otter_photo:1,otter_done:1},time:1080,area:'gp',day:1};
global.ENGINE={E};
global.GAME_API={E,S,save(){},AU:{play(){}},banner(){},ask:(html,opts)=>{
  assert.ok(opts.some(o=>o.v==='greet' && o.t.includes('인사하기')));
  return 'greet';
}};
require('../v2/js/gpmap.js');
for(const name of ['models','hero-art','otter-art'])require('../js/'+name+'.js');
const timer=global.setInterval;
global.setInterval=()=>{};
for(const name of ['heron','wild','otter'])require('../js/'+name+'.js');
global.setInterval=timer;
let seed=72;
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
(async()=>{
  S.otter={lv:2,heart:19,dd:1,day:{}};
  assert.equal(OTTER.state().heart,25);
  for(let day=1;day<=20;day++){
    S.day=day;
    for(const h of [0,6,17,22]){S.time=h*60;assert.equal(WILD.present('otter',S),true)}
  }
  S.day=1;S.time=1080;
  for(const fps of [20,60,120]){
    S.otter={lv:0,heart:8,dd:1,day:{visit:1}};
    E.ents=[];E.sceneHooks[0](new THREE.Scene(),E.area,S);
    const en=WILD.list().find(o=>o.id==='otter'),w=en.w;
    let count=0;
    const approach=(sec,dist,speed,ride=false)=>{
      for(let i=0;i<Math.round(sec*fps);i++){
        E.vx=speed;E.ride=ride;E.hero.position={x:en.x-dist,z:en.z};
        for(const tick of E.ticks)tick(1/fps,++count/fps);
      }
    };
    w.st='look';w.t=w.look=25;
    approach(3,2,0);approach(3,2,1);
    assert.equal(w.alarm,0);
    approach(1,4,2.6);assert(w.alarm>0 && w.alarm<.4);
    approach(1,2,-3);assert.equal(w.alarm,0);
    approach(1.5,5,5,true);assert(w.flee);
    assert.equal(S.otter.heart,8);assert(Math.abs(w.dive.to-w.dive.from)<=4.76);
    approach(1,4,0);assert(w.under);
    approach(2,4,0);assert(!w.under && !w.flee && w.safeTime>7);
    approach(7,3,5,true);assert(!w.flee && !w.alarm);
    assert.equal(S.otter.heart,8);
    console.log(fps,'fps 접근·후퇴·잠수·안심 통과');
    S.otter={lv:0,heart:0,dd:1,day:{}};
    delete S.flags.otter_photo;delete S.flags.otter_done;
    await ENT_FN.animal(en);
    assert.ok(!S.otter.day.greet);
    assert.equal(S.otter.heart,0);
    S.flags.otter_photo=1;
    for(const day of [1,2]){
      if(day===2)S.flags.otter_done=1;
      S.day=day;approach(.1,6,0);OTTER.onPhoto();await ENT_FN.animal(en);
      en.obj.userData.greeting=0;
      await ENT_FN.animal(en);
      assert.ok(en.obj.userData.greeting>0);
      assert.equal(S.otter.heart,13*day);assert.equal(S.otter.lv,day);
    }
    S.day=1;
  }
})().catch(e=>{console.error(e);process.exitCode=1});

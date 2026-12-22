// 실제 하천 지도에서 매 프레임 위치, 동작, 소품과 촬영 중 속도를 검사한다.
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
let seed=45;
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
for(const fps of [20,60,120])for(const lens of [false,true]){
  E.ents=[];E.sceneHooks[0](new THREE.Scene(),E.area,S);
  const en=WILD.list().find(o=>o.id==='otter'),u=en.obj.userData;
  E.camLook=lens?{subject:en}:null;
  const dt=1/fps,seen=new Set(),route=[];
  let last,speed=0,dy=0;
  for(let i=0;i<fps*165;i++){
    E.ticks[0](dt,i*dt);
    const p=en.obj.position;
    if(last){
      speed=Math.max(speed,Math.hypot(p.x-last.x,p.z-last.z)/dt);
      dy=Math.max(dy,Math.abs(p.y-last.y)/dt);
    }
    assert.ok(Number.isFinite(p.x+p.y+p.z+en.obj.rotation.y+u.head.rotation.y));
    last=p.clone();seen.add(u.pose);
    if(u.pose!==route.at(-1))route.push(u.pose);
    if(u.pose==='catch'||u.pose==='hunt')assert.ok(u.fish.visible);
    if(u.pose==='carry'||u.pose==='stone')assert.ok(u.pebble.visible);
    else assert.ok(!u.pebble?.visible);
    assert.equal(en.hidden,!en.obj.visible);
  }
  for(const key of ['hunt','catch','swim','stone','carry','groom','dive','look'])assert.ok(seen.has(key),route.join(' '));
  assert.ok(speed<(lens?3.6:5.2)&&dy<3,JSON.stringify({speed,dy}));
  console.log(fps,lens?'촬영':'탐험',seen.size,'동작',route.length,'전환','최대 수평·수직 속도',speed.toFixed(2),dy.toFixed(2));
}

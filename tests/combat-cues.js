// node tests/combat-cues.js — 방어 입력 구간과 시각 안내, 충돌 후의 자세·효과 정리
const assert=require('node:assert/strict');
global.window=global;
global.location={search:''};
global.THREE=require('../dev/three.min.js');
require('../js/models.js');
require('../js/hero-art.js');
const M=MODELS,T=THREE;
async function test(reduce){
  global.matchMedia=()=>({matches:reduce});
  delete require.cache[require.resolve('../js/combat.js')];
  require('../js/combat.js');
  const art=BATTLE_ART;
  for(const dur of [950,1000]){
    const [frames,opts]=art.guardCue({querySelector:()=>({animate:(...args)=>args})},dur);
    assert.equal(opts.duration,1.15*dur);
    const center=frames.find(f=>f.offset>.7&&f.offset<.9);
    assert.equal(art.guardGrade(center.offset*opts.duration/dur),'perfect');
    if(!reduce)assert.match(center.transform,/scale\(1\)/);
    else assert.equal(new Set(frames.map(f=>f.transform)).size,1);
    for(let i=0;i<=dur*1.2;i++){
      const t=i/dur;
      assert.equal(art.guardGrade(t),t>.76&&t<1.05?'perfect':t>.55&&t<=1.15?'good':'miss');
    }
  }
  for(const fps of [20,60,120]){
    const dt=1/fps,scene=new T.Scene(),h=M.B.heroGirl(),foe=M.B.inkblob(),tweens=[];
    global.ENGINE={mode:'battle',BT:{scene,party:[h]},tween:(duration,fn)=>new Promise(done=>tweens.push({duration,fn,done}))};
    let batches=0,peak=0;
    for(const shape of ['wave','gale','blaze'])art.weave(h,[foe],{shape,key:'水力'},1.15,['#ffffff','#55ccff','#88ffff']);
    for(const kind of ['big','power','heal','shield','stop','weak','first'])art.rune(h,kind);
    assert.equal(tweens.length,reduce?0:10);
    for(const tw of tweens){
      for(let i=0;i<=fps;i++)tw.fn(i/fps);
      tw.done();
    }
    tweens.length=0;
    await Promise.resolve();
    assert.equal(scene.children.length,0);
    for(const [m,guard] of [[foe,false],[h,true],[h,false]]){
      art.impact(m,m===h?'ink':'火',guard);art.react(m,guard);
      scene.traverse(o=>{if(o.isInstancedMesh)o.addEventListener('dispose',()=>batches++)});
      for(let i=1;i<=fps;i++){
        const t=i*dt;
        for(const tw of tweens){
          tw.fn(Math.min(1,t/tw.duration));
          if(t>=tw.duration)tw.done();
        }
        M.tick(m,t,false,{dt,still:true});art.pose(m,dt,t,m===foe);
        const x=m.userData.body.position.x;
        if(m===foe)peak=Math.max(peak,x);
        assert.ok(Math.abs(x)<.23);
      }
      tweens.length=0;
      await Promise.resolve();
      assert.equal(m.userData.reaction,null);
      assert.ok(Math.abs(m.userData.body.position.x)<1e-6);
      assert.equal(scene.children.length,0);
    }
    assert.equal(batches,reduce?0:3);
    assert.ok(reduce?peak<.03:peak>=.2);
    console.log(fps,reduce?'동작 줄이기':'일반','최대 밀림',peak.toFixed(3),'원점 복귀와 효과 정리 확인');
  }
}
test(false).then(()=>test(true)).catch(e=>{console.error(e);process.exitCode=1});

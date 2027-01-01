// node tests/pace.js game.html — 단일 HTML의 실제 이동 루프를 고정된 프레임으로 실행한다.
const {chromium}=require('playwright'), fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:844,height:390}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const html=fs.readFileSync(process.argv[2],'utf8')
   .replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
   .replace('requestAnimationFrame(loop);','')
   .replace('requestAnimationFrame(loop);','window.stepGame=dt=>loop(last+1000*dt);');
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
  await p.goto('http://127.0.0.1/pace?lowgfx');
  await p.waitForSelector('#bNew');
  await p.evaluate(async()=>{
    const {S,PK}=__game;
    Object.assign(S,{area:'gp',voice:false,flags:{p_done:1,'tr:intro':1,got_net:1,got_bag:1},rides:['bike','kick','skate']});
    LIFE.ensure();
    for(const ev of PK.areas.gp.onEnter||[])S.flags['en:'+ev.id]=1;
    await __game.enterArea('gp','start');
    const {E}=ENGINE;
    E.onTrigger=E.onEncounter=E.onLeaf=null;
    // 충돌·외부 이벤트가 없는 직선에서 이동 속도만 비교한다.
    E.boxes=[];E.cols=[];E.polys=[];E.water=[];E.decor=[];E.ents=[];E.leaves=[];
    ENGINE.walk.rebuild();
  });
  const result=await p.evaluate(()=>{
    const {E}=ENGINE;
    E.S.travelPace='classic'; // 기존 속도도 선택할 수 있어야 한다.
    E.ticks=[];E.onTick=null; // 시작 시점에 다시 등록되는 동물·생활 콜백까지 시험 직전에 분리
    const record={},round=x=>Number(x.toFixed(3));
    function sample(type,fps=60){
      function frames(n){for(let f=0;f<Math.round(n*fps);f++)stepGame(1/fps)}
      E.keys={};E.vx=E.vz=0;E.stick=E.target=null;E.frozen=E.sneak=false;
      E.hero.position.set(0,0,0);ENGINE.placeParty();ENGINE.setRide(['kick','skate','bike'].includes(type)?type:null);
      frames(.3);
      if(type==='key')E.keys.r=1;
      else if(type==='shift')E.keys={r:1,run:1};
      else if(type==='diag')E.keys={r:1,d:1};
      else if(type==='tap')E.target={x:45,z:0};
      else E.stick={x:1,z:0,power:type==='gentle'?.55:1};
      E.sneak=type==='sneak';
      const speeds=[],wheel=E.rideObj?.userData.wheels[0];
      const startWheel=wheel?.rotation.x;
      for(const sec of [.25,.55,.5,1.2]){frames(sec);speeds.push(round(Math.hypot(E.vx,E.vz)))}
      const x=E.hero.position.x,run=!!E.running;
      const rolling=wheel ? Math.abs((wheel.rotation.x-startWheel)*E.rideObj.userData.wr-x)<1e-5 : null;
      const upright=type==='bike' ? E.rideObj.userData.pedals.every(p=>Math.abs(p.rotation.x+p.parent.rotation.x)<1e-5) : null;
      E.stick=E.target=null;E.keys={};frames(1.6);
      const drift=round(E.hero.position.x-x),stopped=E.vx===0&&E.vz===0&&!E.running;
      E.stick={x:1,z:0,power:1};frames(.35);
      return {speeds,run,drift,restart:round(E.vx),stopped,rolling,upright};
    }
    for(const mode of ['key','stick','tap','gentle','shift','sneak','diag','kick','skate','bike'])record[mode]=sample(mode);
    record.slow=sample('stick',30);
    record.high=sample('stick',120);
    E.S.travelPace='quick';
    record.quick=sample('stick');
    record.quiet=sample('sneak');
    record.light=sample('gentle');
    record.quickBike=sample('bike');
    sample('bike');
    E.frozen=true;
    stepGame(1/60);
    record.frozen=E.vx===0&&E.vz===0;
    E.frozen=false;E.stick=null;
    ENGINE.setRide(null);
    for(let i=0;i<45;i++)stepGame(1/60);
    record.dismount=!E.rideObj&&E.hero.userData.legs.every(l=>l.visible)&&E.hero.userData.body.position.z===0;
    // 바닥/페달/발판에 닿는 신발 중심을 120Hz로 확인한다. 긴 정지 뒤 하차도 별도 확인한다.
    const T=THREE, M=MODELS;
    for(const gender of ['boy','girl']){
      M.setHeroGender(gender);
      const h=M.build('hero'),u=h.userData;
      const shoes=[h.getObjectByName('ankle-1'),h.getObjectByName('ankle1')];
      for(const [kind,speed] of [['walk',3.5],['run',5.6],['bike',9],['kick',6.6],['skate',7.6]]){
        const ride=kind==='walk'||kind==='run'?null:kind;
        u.mv=1;u.sp=speed/3.5;u.gait=0;
        let air=0,longest=0,hit=false;
        for(let i=0;i<180;i++){
          M.tick(h,i/120,true,{ride,speed:u.sp,dt:1/120,distance:speed/120});
          const [left,right]=shoes.map(f=>f.position.y);
          if(!shoes[0].parent.visible||!Number.isFinite(left+right)||Math.min(left,right)<.074)throw Error(kind+' 발 높이');
          if(!ride){
            air=Math.min(left,right)>.092?air+1:0;
            longest=Math.max(longest,air);
          }
          if(ride==='bike')shoes.forEach((f,j)=>{
            const a=(2*j-1)*.09;
            if(Math.abs(f.position.y-(.369-a*Math.cos(u.gait)))>.001 ||
               Math.abs(f.position.z-(.05-a*Math.sin(u.gait)))>.001)throw Error('페달 위치');
          });
          if(ride==='kick'||ride==='skate'){
            const y=ride==='kick' ? .261 : .281;
            if(Math.abs(left-y)>.001)throw Error(kind+' 고정발');
            if(right<.09)hit=true;
            if(ride==='skate'&&i>100&&Math.abs(right-y)>.001)throw Error('보드 복귀');
          }
        }
        if(kind==='walk'&&longest>0)throw Error('걸을 때 두 발이 동시에 뜸');
        if(kind==='run'&&(!longest||longest>12))throw Error('달리기 체공 시간');
        if((ride==='kick'||ride==='skate')&&!hit)throw Error('발 구름 누락');
      }
    }
    return record;
  });
  assert.deepEqual(errors,[]);
  assert.ok(result.frozen&&result.dismount);
  for(const k of ['key','stick','tap','diag','slow','high']){
    const {speeds:[start,walk,ramp,run],drift,stopped,restart}=result[k];
    assert.ok(start>3&&start<=3.5&&Math.abs(walk-3.5)<.01,k);
    assert.ok(ramp>walk&&ramp<run&&Math.abs(run-5.6)<.01&&result[k].run,k);
    assert.ok(stopped&&restart<3.51&&drift<.31,k);
  }
  assert.ok(result.shift.speeds[0]>5);
  assert.ok(result.quick.speeds[0] > result.key.speeds[0] && result.quick.speeds[1] > 6.3);
  assert.ok(result.quick.run && result.quick.speeds.at(-1)===6.4 && result.quick.drift<.31);
  assert.deepEqual(result.quiet,result.sneak);
  assert.deepEqual(result.light.speeds,result.gentle.speeds);
  assert.deepEqual(result.quickBike,result.bike);
  assert.ok(!result.gentle.run&&result.gentle.speeds.at(-1)<2);
  assert.ok(!result.sneak.run&&result.sneak.speeds.at(-1)===3.5);
  const {kick,skate,bike}=result;
  for(const [ride,limit] of [[kick,6.6],[skate,7.6],[bike,9]]){
    assert.ok(ride.stopped&&!ride.run&&ride.rolling);
    assert.ok(Math.abs(ride.speeds.at(-1)-limit)<.01);
  }
  assert.ok(kick.speeds[0]>skate.speeds[0]&&skate.speeds[0]>bike.speeds[0]);
  assert.ok(bike.upright&&kick.drift<bike.drift&&bike.drift<skate.drift&&skate.drift<.82);
  console.log('이동 검증 통과',result);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

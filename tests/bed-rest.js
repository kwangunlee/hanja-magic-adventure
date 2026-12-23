// node tests/bed-rest.js previous.html fixed.html
// 기본은 WebGL 포함. FAST=1은 매 프레임의 그리기만 생략한다.
const assert=require('node:assert/strict'),fs=require('node:fs');
const [prior,current]=process.argv.slice(2),kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await require('playwright')[kind].launch(kind==='webkit'?{}:{
    executablePath:process.env.CHROME_PATH||undefined,
    args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  try{
    const page=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390},reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.setDefaultTimeout(90000);
    const url='http://127.0.0.1/demo/?lowgfx&v=';
    await page.route('**/*',r=>{
      if(!r.request().isNavigationRequest())return r.abort();
      let body=fs.readFileSync(r.request().url().endsWith('prev')?prior:current,'utf8');
      if(process.env.FAST)body=body.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
      return r.fulfill({contentType:'text/html',body});
    });
    await page.goto(url+'prev');await page.waitForSelector('#bNew');
    await page.evaluate(()=>{
      const s=__game.S;
      Object.assign(s,{area:'home',name:'다온',gender:'girl',lv:5,coins:43,learned:['一','大'],deck:['一'],voice:false,
        flags:{p_done:1,'tr:intro':1,'en:home_first':1,'en:arcade_first':1,home_visit:1,got_bag:1,got_net:1},time:600,day:7,energy:21,pos:[-13.2,-6.3],bag:[{k:'fish',id:'pirami',cm:12}]});
      LIFE.ensure();GAME_API.save();
      // 침대 위에서 저장하던 더 오래된 버전까지 재현한다.
      const key='hanja-preview-95';
      localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),pos:[-13.2,-6.3]}));
      for(const i of [2,3])localStorage.setItem('hanja-preview-95:p'+i,JSON.stringify({...s,name:'별'+i}));
      localStorage.setItem('hanja-adventure-2','family');
    });
    const others=()=>page.evaluate(()=>['hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2'].map(k=>localStorage.getItem(k)));
    const keep=await others();
    const tap=async q=>{await page.locator(q).tap();console.log('터치',q)};
    const state=()=>page.evaluate(()=>{
      const s=__game.S, e=ENGINE.E, p=e.hero.position, save=JSON.parse(localStorage.getItem('hanja-preview-95'));
      return {day:s.day,time:s.time,energy:s.energy,boost:s.inkBoost,well:s.cond?.well,practiced:s.today?.practiced,
        pose:e.heroPose,locked:e.frozen,blocked:ENGINE.blocked(p.x,p.z),pos:[p.x,p.z],saved:save.pos,
        savedTime:save.time,savedEnergy:save.energy,clock:document.querySelector("#sleepClock").textContent,
        stats:[save.name,save.lv,save.coins,save.bag[0].id],label:document.querySelector('#act span').textContent};
    });
    const awake=async()=>{
      await page.waitForFunction(()=>!ENGINE.E.heroPose&&!ENGINE.E.frozen);
      const r=await state();
      assert.equal(r.blocked,false);
      assert.deepEqual(r.pos,[-11.9,-6.2]);
      assert.deepEqual(r.saved,r.pos);
      assert.deepEqual(r.stats,['다온',5,43,'pirami']);
      assert.deepEqual(await others(),keep);
      return r;
    };
    const start=async night=>{
      await page.waitForSelector('#act[data-bed]:not([data-waking])');
      assert.equal((await state()).label,night?'아침 7시까지 자기':'낮잠 자기 · 90분');
      await tap('#act');
      await page.waitForSelector('#act[data-waking]');
      const r=await state();
      assert.equal(r.label,'일어나기');assert.equal(r.locked,false);
      return r.time;
    };
    await page.goto(url+'fixed');await tap('#bCont');
    await page.waitForFunction(()=>ENGINE.E.area?.id==='home' && !!ENGINE.E.onTick);
    await awake();console.log('이전판 침대 위 저장 → 침대 옆');
    const t=await start(false);
    await page.waitForFunction(()=>ENGINE.E.heroPoseOpt?.slept>=12);
    const midway=await state();
    assert.ok(midway.time>t+10 && midway.time<t+60 && midway.energy>21 && midway.energy<76);
    assert.equal(midway.boost,0);
    assert.match(midway.clock,/오전 10:\d\d · 기운 \d+/);
    if(process.env.SHOT)await page.screenshot({path:process.env.SHOT});
    console.log('낮잠 도중',midway.clock);
    await page.waitForFunction(()=>!ENGINE.E.heroPose);
    await page.waitForTimeout(3800);
    const a=await awake();
    assert.equal(a.energy,76);assert.equal(a.boost,2);assert.equal(a.day,7);
    assert.ok(a.time>=t+90 && a.time<t+119);
    console.log('낮잠 한 번',t,a.time,a.energy);
    await page.reload();await tap('#bCont');await page.waitForFunction(()=>ENGINE.E.area?.id==='home');
    assert.equal((await awake()).energy,76);
    if(process.env.BRIEF){assert.deepEqual(errors,[]);return}
    const t2=await start(false);
    await page.waitForFunction(()=>ENGINE.E.heroPoseOpt?.slept>=10);
    await page.evaluate(()=>GAME_API.save());
    const part=await state();
    assert.ok(part.savedTime>t2+9 && part.savedEnergy>76);
    await tap('#act');
    const cancelled=await awake();
    assert.ok(cancelled.energy>76 && cancelled.energy<100 && cancelled.time-t2<36);
    assert.equal(cancelled.savedEnergy,cancelled.energy);
    await page.waitForTimeout(1500);
    const later=await awake();
    assert.equal(later.energy,cancelled.energy);
    assert.ok(later.time-cancelled.time<5);
    console.log('일어나기 및 도중 저장');
    await start(false);
    await page.keyboard.press('Space');await awake();
    await start(false);await tap('#hMenu');await awake();
    await start(false);
    const stick=await page.locator('#stick').boundingBox();
    assert.equal(await page.locator('#stick').isVisible(),true);
    await page.mouse.move(stick.x+stick.width*.77,stick.y+stick.height*.5);
    await page.mouse.down();
    await page.waitForFunction(()=>!ENGINE.E.heroPose&&ENGINE.E.hero.position.x > -11.85);
    await page.mouse.up();
    assert.equal(await page.locator('#hMenu').getAttribute('aria-expanded'),'true');
    await tap('#hMenu');
    console.log('키보드, 메뉴, 펼친 메뉴에서 조이스틱으로 기상 및 이동');
    for(const [time,day] of [[22*60,8],[2*60,7]]){
      await page.evaluate(t=>{
        const s=__game.S,e=ENGINE.E;
        Object.assign(s,{time:t,day:7,energy:10,today:{practiced:1},inkBoost:0,cond:{}});
        e.vx=e.vz=0;e.hero.position.set(-11.9,0,-6.2);
      },time);
      await page.waitForFunction(()=>document.querySelector('#act span').textContent.includes('아침'));
      await start(true);
      await page.waitForFunction(()=>ENGINE.E.heroPoseOpt?.slept>=24);
      const n=await state();
      assert.ok(n.energy>10 && n.energy<100 && n.boost===0 && !n.well);
      assert.ok(n.time>=time+23 && n.time<time+70);
      console.log('밤잠 도중',n.clock);
      await page.waitForFunction(()=>!ENGINE.E.heroPose);
      await page.waitForTimeout(1100);
      const r=await awake();
      assert.equal(r.day,day);assert.ok(r.time>=420 && r.time<445);
      assert.equal(r.energy,100);assert.equal(r.well,5);assert.equal(r.boost,5);
      assert.equal(r.practiced,day===7?1:undefined);
      console.log('밤잠 한 번',time,r.day,r.time);
    }
    await start(false);await tap('#hExit');
    await page.waitForFunction(()=>__game.S.area==='gp'&&!ENGINE.E.frozen);
    await page.waitForTimeout(3600);
    const r=await state();assert.ok(r.pose==null&&!r.locked&&r.day===7&&r.time<475);
    assert.deepEqual(await others(),keep);
    assert.deepEqual(errors,[]);
    console.log('잠들기 전에 나가기, 남은 칸과 가족판 보존');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

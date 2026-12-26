// node tests/claw-zoom.js preview.html  ·  Chromium 모바일 두 터치 또는 WebKit의 합성 포인터
const assert=require('node:assert/strict'),pw=require('playwright');
const kind=process.env.BROWSER||'chromium';
(async()=>{
 const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader','--disable-gpu-compositing','--disable-accelerated-2d-canvas']});
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({path:process.argv[2],contentType:'text/html'}):r.abort());
  await p.goto('https://game.test/?lowgfx');await p.waitForSelector('#bNew');
  await p.evaluate(()=>{
    const original=PLAY.studio;PLAY.studio=el=>window.cabinet=original(el);
    window.game=PLAY.claw('m1',true);
  });
  let canvas=p.locator('.machine canvas');await canvas.waitFor();
  const tap=s=>p.locator('.machine '+s).tap();
  const close=()=>tap('[data-x]');
  const snap=async n=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+n+'.png'})};
  const aim=()=>p.evaluate(()=>cabinet.scene.children.find(o=>o.children?.some(m=>m.renderOrder===9)).position.toArray());
  const fixed=async()=>assert.deepEqual(await p.evaluate(()=>[cabinet.cam.zoom,visualViewport.scale]),[1,1]);
  await p.waitForTimeout(480);await snap('front');
  const initial=await aim();
  let send;
  if(kind==='chromium'){
    const client=await p.context().newCDPSession(p);
    send=(type,points)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([id,x])=>({id,x,y:190}))});
  }else{
    await canvas.evaluate(c=>{c.setPointerCapture=()=>{};window.testPointers={}});
    send=(type,points)=>canvas.evaluate((c,[type,points])=>{
      const next=Object.fromEntries(points),prev=window.testPointers;
      const fire=(type,id,x)=>c.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,pointerType:'touch',pointerId:+id,clientX:x,clientY:190,button:0}));
      for(const id in next)fire(prev[id]?'move':'down',id,next[id]);
      for(const id in prev)if(!next[id])fire(type==='Cancel'?'cancel':'up',id,prev[id]);
      window.testPointers=next;
    },[type,points]);
  }
  await send('Start',[[1,320]]);await send('Start',[[1,320],[2,520]]);
  await send('Move',[[1,260],[2,580]]);await fixed();
  await snap('close');
  await send('Move',[[1,340],[2,500]]);await fixed();
  await send('End',[[1,340]]);await send('Move',[[1,390]]);await send('End',[]);
  assert.deepEqual(await aim(),initial);
  assert.equal(await p.locator('.machine button').count(),3);
  await fixed();
  await tap('[data-view]');await fixed();
  await p.waitForTimeout(650);await snap('above');
  await send('Start',[[1,380]]);await send('Move',[[1,452]]);await send('End',[]);
  await p.waitForFunction(x=>cabinet.scene.children.find(o=>o.children?.some(m=>m.renderOrder===9)).position.x>x,initial[0]);
  await send('Start',[[1,320],[2,500]]);await send('Cancel',[]);
  await tap('[data-b]');await fixed();
  await p.waitForSelector('.machine canvas[data-state="down"]');await fixed();
  await close();await p.waitForSelector('.machine',{state:'detached'});
  await p.evaluate(()=>{window.game=PLAY.claw('m2',true)});
  await canvas.waitFor();await fixed();await close();
  await p.evaluate(async()=>{
    Object.assign(__game.S.flags,{p_done:1,'tr:intro':1,'en:arcade_first':1,got_bag:1});
    await GAME_API.enterArea('arcade','start');
  });
  await p.waitForFunction(()=>ENGINE.E.area?.id==='arcade'&&!ENGINE.E.frozen);
  canvas=p.locator('#gl');
  if(kind==='webkit')await canvas.evaluate(c=>{c.setPointerCapture=()=>{}});
  await p.waitForTimeout(1500);
  assert.ok(await p.locator('#hZoom').isHidden());
  await send('Start',[[1,320]]);await send('Start',[[1,320],[2,520]]);
  await send('Move',[[1,250],[2,590]]);await send('End',[]);
  await p.keyboard.press('c');await canvas.dispatchEvent('wheel',{deltaY:-160,bubbles:true,cancelable:true});
  await snap('arcade');
  assert.deepEqual(await p.evaluate(()=>[ENGINE.E.view.zoom,ENGINE.E.view.distance,visualViewport.scale]),[1,1,1]);
  await p.evaluate(()=>GAME_API.enterArea('gp','arcade'));
  await p.waitForFunction(()=>ENGINE.E.area?.id==='gp'&&!ENGINE.E.frozen);
  await p.locator('#hZoom').tap();
  assert.equal(await p.evaluate(()=>ENGINE.E.view.zoom),.57);
  assert.deepEqual(errors,[]);console.log('PASS',kind,'캐치팡팡 고정 배율, 한 손 잔류, 정면/위, 이동, 취소, 재시작, 관평동 확대 복귀');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

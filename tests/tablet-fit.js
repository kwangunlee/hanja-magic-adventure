// BROWSER=webkit node tests/tablet-fit.js preview.html (기본 Chromium)
const assert=require('node:assert/strict'),pw=require('playwright');
const kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader','--disable-gpu','--disable-gpu-compositing','--disable-accelerated-2d-canvas']});
  try{
    const p=await b.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:2,viewport:{width:1024,height:768},
      userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15'});
    p.setDefaultTimeout(90000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      for(const [key,value] of Object.entries({platform:'MacIntel',maxTouchPoints:5,hardwareConcurrency:8}))
        Object.defineProperty(navigator,key,{value});
    });
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({path:process.argv[2],contentType:'text/html'}):r.abort());
    const cdp=kind==='chromium'?await p.context().newCDPSession(p):null;
    const settle=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
    async function zoom(scale){
      if(cdp)await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:scale});
      else await p.evaluate(scale=>{
        // Linux WebKit에는 iOS의 핀치 입력이 없다. 확대 후 화면을 옮긴 상태를 주입한다.
        const x=scale===1?0:82,y=scale===1?0:37;
        for(const [key,value] of Object.entries({scale,width:innerWidth/scale,height:innerHeight/scale,
          pageLeft:x,pageTop:y,offsetLeft:x,offsetTop:y}))Object.defineProperty(visualViewport,key,{value,configurable:true});
        visualViewport.dispatchEvent(new Event('resize'));
        visualViewport.dispatchEvent(new Event('scroll'));
      },scale);
      await settle();
    }
    async function check(selectors){
      const clipped=await p.evaluate(selectors=>{
        const {width,height,offsetLeft:x,offsetTop:y}=visualViewport;
        return selectors.filter(s=>{
          const r=document.querySelector(s)?.getBoundingClientRect();
          return !r?.width||!r.height||r.left<x-1||r.right>x+width+1||r.top<y-1||r.bottom>y+height+1;
        });
      },selectors);
      assert.deepEqual(clipped,[],JSON.stringify(p.viewportSize()));
    }
    await p.goto('https://game.test/?play=claw&machine=m1');
    await p.waitForSelector('.machine canvas');
    assert.ok(await p.evaluate(()=>ENGINE.iPad&&ENGINE.lowEnd&&ENGINE.R.domElement.width*ENGINE.R.domElement.height<=1350000&&document.querySelector('.machine canvas').width<=1350));
    const machine=['.machine','.machine canvas','.railPad','.machine [data-x]','.machine [data-view]','.playAction','.playPrompt'];
    for(const [width,height] of [[744,600],[832,646],[768,630],[768,1024],[1024,660],[1194,738],[1024,820]]){
      await p.setViewportSize({width,height});await settle();await check(machine);
      assert.ok(await p.evaluate(()=>{
        const r=document.querySelector('.machine canvas').getBoundingClientRect();
        return Math.abs(r.height-r.width*.54)<1;
      }));
    }
    assert.ok(await p.evaluate(()=>!document.querySelector('.playOverlay').dispatchEvent(new Event('gesturestart',{bubbles:true,cancelable:true}))));
    await zoom(1.75);await check(machine);
    await p.locator('.machine [data-view]').tap();
    assert.equal(await p.locator('.machine [data-view]').textContent(),'앞에서');
    await p.locator('.machine [data-x]').tap();
    await p.waitForSelector('.machine',{state:'detached'});
    await check(['#app','#bNew']);
    console.log('PASS',kind,'인형뽑기 크기, 확대 복구, 시점 전환, 나가기');
    await zoom(1);
    await p.goto('https://game.test/?story=sejong');
    await p.waitForFunction(()=>window.ENGINE?.E.area?.id==='sejong'&&!ENGINE.E.frozen&&ENGINE.R.info.render.frame>=3);
    await p.waitForSelector('#stick');
    await zoom(1.8);
    const hud=['#app','#gl','#mini','#stick','#hZoom','#hMenu'];
    await check(hud);
    await p.locator('#hZoom').tap();
    assert.equal(await p.evaluate(()=>ENGINE.E.view.zoom),.57);
    await p.locator('#hZoom').tap();
    assert.equal(await p.evaluate(()=>ENGINE.E.view.zoom),1);
    await zoom(1);await check(hud);
    const rect=await p.locator('#stick').boundingBox();
    await p.mouse.move(rect.x+rect.width*.8,rect.y+rect.height/2);await p.mouse.down();
    await p.setViewportSize({width:1024,height:760});await settle();
    assert.ok(await p.evaluate(()=>ENGINE.E.stick?.x>.5));
    await p.mouse.up();
    assert.ok(await p.evaluate(()=>!ENGINE.E.stick));
    assert.deepEqual(errors,[]);
    console.log('PASS',kind,'세종시 미니맵, 시점, 조이스틱, 주소 표시줄 높이 변화');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

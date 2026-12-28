// BROWSER=webkit node tests/sejong-trial.js 배포본.html
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
(async()=>{
  const kind=process.env.BROWSER||'chromium';
  const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(90000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const source=fs.readFileSync(process.argv[2],'utf8');
    const html=process.env.QUICK?source.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();'):source;
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
    const url='https://game.test/hanja-magic-adventure-preview/?story=sejong'+(process.env.LOW?'&lowgfx':'');
    await p.addInitScript(()=>{
      if(!new URL(location.href).searchParams.has('story'))return;
      for(const base of ['hanja-preview-95','hanja-adventure-2'])for(const suffix of ['',':p2',':p3',':cur']){
        const k=base+suffix;
        if(!localStorage.getItem(k))localStorage.setItem(k,suffix===':cur'?'3':'test-'+k);
      }
      const log=window.slotAccess=[];
      for(const key of ['getItem','setItem','removeItem','clear']){
        const api=Storage.prototype[key];
        Storage.prototype[key]=function(...args){
          if(key==='clear'||/^hanja-(preview-95|adventure-2)/.test(args[0]))log.push([key,args[0]]);
          return api.apply(this,args);
        };
      }
    });
    const ready=()=>p.waitForFunction(()=>ENGINE.E.area?.id==='sejong'&&!ENGINE.E.frozen&&document.querySelector('#ov').hidden&&!document.querySelector('#hExit').hidden);
    const check=()=>p.evaluate(()=>{GAME_API.save();return window.slotAccess}).then(log=>assert.deepEqual(log,[]));
    const load=async to=>{await p.goto(to,{waitUntil:'domcontentloaded'});await ready();await check()};
    await load(url);
    assert.match(await p.textContent('#quest b'),/저장 안 됨.*토끼밭/);
    assert.equal(await p.evaluate(()=>__game.S.flags.sjStump),undefined);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/trial-'+kind+'.png'});
    await p.evaluate(()=>{__game.S.flags.sjStump=1;GAME_API.save()});
    await p.reload({waitUntil:'domcontentloaded'});await ready();await check();
    assert.equal(await p.evaluate(()=>__game.S.flags.sjStump),undefined);
    for(const branch of ['farm','well','pier','nuts','study']){
      await p.goto(url+'&stage='+branch,{waitUntil:'domcontentloaded'});
      await p.waitForSelector(branch==='study'?'[data-sj="7"]':branch==='nuts'?'[data-confirm]':'[data-sj="next"]');
      assert(await p.evaluate(()=>!!ENGINE.E.camLook?.scene));
      await check();await p.locator('[data-sj="close"]').first().tap();await ready();
      assert(!await p.evaluate(()=>!!ENGINE.E.camLook));await check();
      console.log(branch,'시작·종료 확인');
    }
    for(const branch of ['city','library','fountain','bridge']){
      await p.goto(url+'&stage='+branch,{waitUntil:'domcontentloaded'});
      const sel=branch==='city'?'.sjAtlas [data-act=close]':'.sjTop [data-sj=close]';
      await p.waitForSelector(sel);
      if(branch!=='city')assert(await p.evaluate(()=>!!ENGINE.E.camLook?.from));
      await check();await p.locator(sel).tap();await ready();await check();
      assert(!await p.evaluate(()=>!!ENGINE.E.camLook));
      console.log(branch,'바로가기·나가기·기록 격리 확인');
    }
    await load(url+'&stage=final');
    assert.equal(await p.evaluate(()=>ENGINE.nearest()?.id),'sjStage');
    await p.waitForSelector('#act:visible');
    const r=await p.locator('#act').boundingBox();
    await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    await p.waitForSelector('[data-sj="fight"]');
    assert.equal(await p.locator('[data-sk="help"]').count(),0);
    await p.locator('.sjTop [data-sj="close"]').tap();await ready();await check();
    await p.locator('#hExit').tap();await p.waitForURL(u=>!u.searchParams.has('story')&&!u.searchParams.has('stage'),{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#bNew');
    await p.evaluate(()=>Object.entries(localStorage).filter(([k])=>/^hanja-(preview-95|adventure-2)/.test(k))).then(rows=>{
      assert.equal(rows.length,8);for(const [k,v] of rows)assert.equal(v,k.endsWith(':cur')?'3':'test-'+k);
    });
    assert.deepEqual(errors,[]);
    console.log('PASS',kind,'호수공원 즉시 시작 · 재접속 초기화 · 단장 바로가기 · 슬롯 접근 없음 · 제목 복귀');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

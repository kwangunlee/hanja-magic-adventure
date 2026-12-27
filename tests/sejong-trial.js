// BROWSER=webkit node tests/sejong-trial.js 배포본.html
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
(async()=>{
  const kind=process.env.BROWSER||'chromium';
  const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(30000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const html=fs.readFileSync(process.argv[2],'utf8');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
    const url='https://game.test/hanja-magic-adventure-preview/?story=sejong';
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
    const load=async to=>{await p.goto(to);await ready();await check()};
    await load(url);
    assert.match(await p.textContent('#quest b'),/저장 안 됨.*토끼밭/);
    assert.equal(await p.evaluate(()=>__game.S.flags.sjStump),undefined);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/trial-'+kind+'.png'});
    await p.evaluate(()=>{__game.S.flags.sjStump=1;GAME_API.save()});
    await p.reload();await ready();await check();
    assert.equal(await p.evaluate(()=>__game.S.flags.sjStump),undefined);
    await load(url+'&stage=final');
    assert.equal(await p.evaluate(()=>ENGINE.nearest()?.id),'sjStage');
    await p.waitForSelector('#act:visible');
    const r=await p.locator('#act').boundingBox();
    await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    await p.waitForSelector('[data-sj="fight"]');
    await p.locator('.sjTop [data-sj="close"]').tap();await ready();await check();
    await p.locator('#hExit').tap();await p.waitForURL('https://game.test/hanja-magic-adventure-preview/');
    await p.waitForSelector('#bNew');
    await p.evaluate(()=>Object.entries(localStorage).filter(([k])=>/^hanja-(preview-95|adventure-2)/.test(k))).then(rows=>{
      assert.equal(rows.length,8);for(const [k,v] of rows)assert.equal(v,k.endsWith(':cur')?'3':'test-'+k);
    });
    assert.deepEqual(errors,[]);
    console.log('PASS',kind,'호수공원 즉시 시작 · 재접속 초기화 · 단장 바로가기 · 슬롯 접근 없음 · 제목 복귀');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

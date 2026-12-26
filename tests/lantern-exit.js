// node tests/lantern-exit.js 이전.html 수정판.html · 기존 슬롯, 체험, 이야기 등 서로 다른 진입 경로에서 빠져나오기
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const [old,next]=process.argv.slice(2),kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader','--disable-gpu-compositing','--disable-accelerated-2d-canvas']});
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='warning'&&/Error:/.test(m.text()))errors.push(m.text())});
  p.setDefaultTimeout(50000);
  try{
    const url='https://game.test/hanja-magic-adventure-preview/?lowgfx&autotest';
    let page=fs.readFileSync(next,'utf8');
    if(process.env.NO_FRAMES)page=page.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:r.request().url().endsWith('&old')?fs.readFileSync(old,'utf8'):page}):r.abort());
    const tap=s=>p.locator(s).tap(),wait=s=>p.waitForSelector(s);
    const resized=(width,height)=>p.setViewportSize({width,height});
    const snap=async n=>{if(process.env.SHOTS){await p.waitForTimeout(330);await p.screenshot({path:process.env.SHOTS+n+'.png'})}};
    const leave=async(esc=false)=>{
      const sel='.mfLeave:visible';
      await wait(sel);
      assert.equal(await p.locator(sel).count(),1);
      assert.ok(await p.locator(sel).evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.height>=44&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===el;
      }));
      if(esc)await p.keyboard.press('Escape');else await tap(sel);
    };
    const ready=()=>p.waitForFunction(()=>!__game.S.night&&!__game.depth&&!ENGINE.E.frozen&&ENGINE.E.area?.id==='gp'&&document.querySelector('#ov').hidden);
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95:p2')));
    const others=()=>p.evaluate(()=>Object.entries(localStorage).filter(([k])=>/^hanja-(adventure-2|preview-95)(:p[23])?$/.test(k)&&k!=='hanja-preview-95:p2').sort());
    await p.goto(url+'&old');await wait('#bNew');
    await p.evaluate(()=>{
      const s=__game.S;
      Object.assign(s,{area:'gp',name:'구름',lv:5,coins:84,gender:'girl',learned:['一','十','友'],deck:['一','十'],pos:[-43,43.12],
        flags:{p_done:1,'tr:intro':1,c3done:1},kkaebiHint:1,kkaebiNight:{step:9,won:true,answer:'share'},met:['kkaebi'],bag:[{k:'bug',id:'stag'}]});
      LIFE.ensure();GAME_API.save();
      for(const i of [2,3])localStorage.setItem('hanja-preview-95:p'+i,JSON.stringify({...s,name:'다온'+i}));
      localStorage.setItem('hanja-preview-95:cur','2');
      for(const suffix of ['',':p2',':p3'])localStorage.setItem('hanja-adventure-2'+suffix,'family'+suffix);
    });
    const baseline=await others();
    await p.goto(url);await tap('#bCont');await ready();
    const home=async()=>{
      await ready();
      assert.deepEqual(await p.evaluate(()=>{
        const s=__game.S;return [s.name,s.lv,s.coins,s.bag[0].id,s.learned.join(''),document.querySelectorAll('.mfScene,.knHud,.knIntro').length,
          document.body.classList.contains('inNight'),!!ENGINE.E.camLook];
      }),['다온2',5,84,'stag','一十友',0,false,false]);
      assert.deepEqual(await others(),baseline);
    };
    const start=async direct=>{await p.evaluate(d=>{window.travel=GAME_API.startNight(false,d)},direct);await wait(direct?'.mfList':'.knIntro')};
    const play=async id=>{await tap('[data-play="'+id+'"]');await tap('[data-kn="0"]');await wait('.mfBoard')};
    await start(true);await snap('hub');await leave();await home();
    await start(true);await tap('[data-k="album"]');await wait('.mfAlbum');await leave();await home();
    await start(true);await tap('[data-play="2"]');await wait('.mfLevels');await leave();await home();
    await start(true);await play(5);await tap('.mfSwitch');await wait('.mfLevels');await snap('switch');await leave();await home();
    assert.deepEqual((await saved()).kkaebiNight.yard.won,Array(8).fill(0));
    console.log('PASS 목록, 등불, 난이도, 장단 도중 단계 변경, 미완성 보상 없음');
    await start(false);await tap('[data-kn="fun"]');await play(1);
    await p.evaluate(()=>{for(let i=0;i<12&&!document.querySelector('.mfWin');i++)document.querySelector('.mfHelp').click()});
    await wait('.mfResult');await snap('result');await leave();await home();
    const record=(await saved()).kkaebiNight;
    assert.equal(record.yard.won[1],1);assert.equal(record.yard.dust,3);
    await start(false);await tap('[data-kn="start"]');await wait('.knPause');await snap('field');
    await tap('.knPause');await tap('[data-kn="fun"]');await wait('.mfHub');await leave(true);await home();
    await start(false);await tap('[data-kn="start"]');await wait('.moonJump');await tap('.moonJump');await play(3);await leave();await home();
    assert.equal((await saved()).kkaebiNight.yard.dust,3);
    console.log('PASS 이야기, 결과, Esc, 축제 재입장, 별가루 한 번만 지급');
    for(const step of [2,6]){
      await p.evaluate(step=>{__game.S.kkaebiNight={step,bridge:step===2?1:3};GAME_API.save()},step);
      await start(false);await tap('[data-kn="start"]');await wait('.knPause');
      await p.evaluate(()=>{window.pending=__game.interact(NIGHT.next())});
      await wait('.mfPlay');await leave();await home();
      assert.equal((await saved()).kkaebiNight.step,step);
      if(step===2)assert.equal((await saved()).kkaebiNight.bridge,1);
    }
    await start(false);await tap('[data-kn="start"]');await wait('.knPause');await leave();await home();
    console.log('PASS 돌다리, 장단, 마을에서 나가기 및 체크포인트');
    const before=await saved();
    await p.goto(url+'&story=kkaebi&play=yard');await wait('.mfHub');
    await resized(390,735);await snap('portrait');await play(0);await snap('play');await leave();
    await p.waitForURL(u=>u.pathname===new URL(url).pathname&&!u.searchParams.has('story')&&!u.searchParams.has('play'));
    await wait('#bCont');
    assert.deepEqual(await saved(),before);assert.deepEqual(await others(),baseline);
    await resized(844,390);await tap('#bCont');await home();assert.deepEqual(errors,[]);
    console.log('PASS 체험에서 본편 열기, 재접속, 세 칸과 가족판 분리',kind);
  }catch(e){
    console.error(await p.evaluate(()=>[document.body.innerText.slice(-200),window.__game?.S?.area,window.ENGINE?.E?.frozen]),errors);
    throw e;
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

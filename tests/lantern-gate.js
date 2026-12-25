// node tests/lantern-gate.js /tmp/game.html  ·  깨비 합류 직후 옛 저장과 외전 완료 저장
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='warning'&&/Error:/.test(m.text()))errors.push(m.text())});
  p.setDefaultTimeout(82000);
  const tap=sel=>p.locator(sel).tap(),kn=id=>tap('[data-kn="'+id+'"]');
  const slots=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/^hanja-(preview-95|adventure-2)/.test(k))));
  try{
    const base='http://127.0.0.1/hanja-magic-adventure-preview/?autotest&lowgfx';
    let html=fs.readFileSync(process.argv[2],'utf8');
    if(process.env.NO_FRAMES)html=html.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
    await p.goto(base);
    await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=__game.S;
      Object.assign(s,{area:'gp',name:'하늘',lv:6,coins:57,gender:'girl',learned:['一','十','友'],deck:['一','十'],
        flags:{p_done:1,'tr:intro':1,c1done:1,c2done:1,c3done:1},party:[],pos:[41,-3.2],met:['kkaebi'],bag:[{k:'fish',id:'pirami',cm:13}]});
      LIFE.ensure();GAME_API.save();
      for(const n of [2,3])localStorage.setItem('hanja-preview-95:p'+n,JSON.stringify({...s,name:'하늘'+n}));
      for(const k of ['','2','3'])localStorage.setItem('hanja-adventure-2'+(k?':p'+k:''),'family'+k);
      localStorage.setItem('hanja-preview-95:cur','3');
    });

    const old=await slots();
    const play=async()=>{
      await p.reload();await tap('#bPlayers');await tap('[data-go="3"]');await p.waitForSelector('#stick');
    };
    const home=()=>p.waitForFunction(()=>__game.S.area==='gp'&&ENGINE.E.area.id==='gp'&&!ENGINE.E.frozen);
    const route=async()=>{
      if(!await p.locator('#hQuest').isVisible())await tap('#hMenu');
      await tap('#hQuest');await tap('.moonRoute');
    };
    await play();
    await tap('.moonInvite');await p.waitForSelector('.knIntro');
    const arrival=JSON.parse((await slots())['hanja-preview-95:p3']);
    const leaves=arrival.leaves?.gp?.length||0;
    assert.equal(arrival.coins,57+leaves);
    assert.equal(arrival.xp,2*leaves);
    console.log('길에서 주운 잎',leaves,'입장 직전 동전',arrival.coins);
    await kn('leave');await home();
    assert.equal(await p.evaluate(()=>__game.S.kkaebiHint),1);
    console.log('동료 명단 없이 3장 완료한 저장에서 초대·그네 옆 이동 성공');
    await play();
    await p.waitForTimeout(3100);
    assert.equal(await p.locator('.moonInvite').count(),0);
    await route();await p.waitForSelector('.knIntro');
    await kn('leave');await home();
    console.log('한 번만 초대·수첩으로 다시 길 찾기 통과');
    await p.evaluate(()=>{
      __game.S.kkaebiNight={step:9,won:true,answer:'share'};GAME_API.save();
    });
    await play();await route();await p.waitForSelector('.mfList');
    await tap('[data-play="1"]');await kn(0);
    await p.evaluate(()=>{
      const b=document.querySelector('.mfHelp');
      for(let i=0;i<4;i++)b.click();
    });
    await tap('.mfResult .sideWord');
    assert.match(await p.locator('.mfResult .sideWord').innerText(),/一心.*일심/);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'yard.png'});
    await kn('back');await tap('.knBack');await home();
    const now=await slots();
    for(const k in old)if(k!=='hanja-preview-95:p3')assert.equal(now[k],old[k]);
    const d=JSON.parse(now['hanja-preview-95:p3']);
    assert.deepEqual([d.kkaebiNight.yard.won[1],d.kkaebiNight.answer,d.coins,d.bag[0].id],[1,'share',arrival.coins,'pirami']);
    assert.deepEqual(errors,[]);
    console.log('완료 기록에서 놀이마당 직행·해당 칸에만 등불 적립·복귀 통과');
  }catch(e){
    console.error(await p.evaluate(()=>{const g=window.GAME_API;return [g?.S.night,g?.E.frozen,g?.E.hero?.position,!!g?.E.target,document.body.innerText.slice(-250)]}),errors.slice(0,3));throw e;
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

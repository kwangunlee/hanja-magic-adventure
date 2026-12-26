// node tests/stag-trail.js preview.html  ·  일반 조작 한 번과 여섯 위치 회귀 시험
const pw=require('playwright'),assert=require('node:assert/strict');
const kind=process.env.BROWSER||'chromium';
(async()=>{
 const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:960,height:540},hasTouch:true,isMobile:true});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('console',m=>{if(m.type()==='warning'&&/Error:/.test(m.text()))errors.push(m.text())});
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({path:process.argv[2],contentType:'text/html'}):r.abort());
  const url='https://game.test/?lowgfx';
  const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+name+'.png'})};
  const tap=async s=>{
    if(s!=='#act')return p.locator(s).tap();
    // 행동 버튼은 계속 위아래로 움직인다.
    const r=await p.locator(s).boundingBox();
    await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  };
  const enter=async a=>p.evaluate(async a=>{
    const s=__game.S,area=GAME_API.PK.areas[a];
    Object.assign(s.flags,{p_done:1,got_bag:1,got_net:1,'tr:intro':1,'tr:forest_in':1});
    for(const ev of area.onEnter||[])s.flags['en:'+ev.id]=1;
    area.spawns.test=a==='gp'?[-85.48,-12.27,Math.PI]:[-38,0,Math.PI];
    LIFE.ensure();await GAME_API.enterArea(a,'test');
  },a);
  await p.goto(url);await p.waitForSelector('#bNew');
  await p.evaluate(()=>{document.querySelector('#title').hidden=true;__game.S.time=650});
  await enter('gp');
  const ready=()=>p.waitForFunction(()=>!ENGINE.E.frozen&&!__game.depth&&document.querySelector('#ov').hidden);
  await ready();
  await p.waitForFunction(()=>!document.querySelector('#act').hidden&&document.querySelector('#act').textContent.includes('사슴벌레 수컷 잡기'));
  await p.waitForTimeout(1400);await shot('prompt');await tap('#act');await p.waitForSelector('[data-state="lure"]');
  await tap('.playStage [data-x]');await ready();
  assert.equal(await p.evaluate(()=>ENGINE.nearest().id),'stag');
  await tap('#act');await p.waitForSelector('[data-state="lure"]');await shot('lure');
  await tap('[data-b]');await p.waitForSelector('[data-state="track"]');
  await p.evaluate(()=>{
    const btn=document.querySelector('[data-b]');
    function press(){if(btn.isConnected){if(!btn.disabled&&btn.classList.contains('hot'))btn.click();requestAnimationFrame(press)}}
    press();
  });
  await p.waitForSelector('.catchX');await shot('caught');await tap('.catchX');await ready();
  const check=await p.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('hanja-preview-95'));
    return [s.caught['b:stag'],s.flags.oak_invite,!!s.flags.oak_stag,s.bag[0].id,ENGINE.E.ents.filter(e=>e.data?.forage).length];
  });
  assert.deepEqual(check,[1,1,false,'stag',2]);
  console.log('PASS 실제 잡기 버튼, 취소 후 다시 잡기, 수액, 가방, 콩이 초대');
  await p.goto(url+'&autotest');await p.waitForSelector('#bCont');
  await p.evaluate(()=>{document.querySelector('#title').hidden=true});
  for(const [area,expected] of [['gp',['stag','flatstag_f','sawstag']],['forest',['flatstag','sawstag_f','stag_f']]]){
    await enter(area);await ready();
    const found=await p.evaluate(async()=>{
      const e=ENGINE.E,p=e.hero.position,found=[];
      for(const bug of e.ents.filter(n=>n.data?.forage)){
        const path=ENGINE.walk.plan(p.x,p.z,bug.cx,bug.cz,1,true);
        if(ENGINE.blocked(bug.cx,bug.cz)||!path?.length)throw Error('접근 불가 '+bug.id);
        const last=path.at(-1);
        if(Math.hypot(last.x-bug.x,last.z-bug.z)>bug.r)throw Error('경로 이탈');
        p.set(last.x,0,last.z);
        if(ENGINE.nearest()!==bug)throw Error('다른 상호작용 '+bug.id);
        await __game.interact(bug);
        if(e.ents.includes(bug)||bug.obj.parent)throw Error('중복 채집');
        found.push(__game.S.bag.at(-1).id);
      }
      return found;
    });
    assert.deepEqual(found,expected);
  }
  const data=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('hanja-preview-95'));return [Object.keys(s.caught).length,s.bag.length,!!s.flags.oak_deer]});
  assert.deepEqual(data,[6,7,false]);assert.deepEqual(errors,[]);
  console.log('PASS 등산로와 도깨비숲 여섯 자리 이동 경로, 암수 도감, 재진입, 밤나무산 진행 분리');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

// BROWSER=webkit node tests/sejong-residents.js 이전.html 수정판.html
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
const [old,build]=process.argv.slice(2),kind=process.env.BROWSER||'chromium';
(async()=>{
  const browser=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.on('console',m=>{if(/TypeError|ReferenceError|RangeError/.test(m.text()))errors.push(m.text())});
    page.setDefaultTimeout(20000);
    const source=file=>fs.readFileSync(file,'utf8').replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
      .replace('AUTO ? ms * 0.03 : ms','ms * .02');
    const previous=source(old),next=source(build);
    await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:r.request().url().endsWith('&old')?previous:next}):r.abort());
    const base='https://game.test/?lowgfx',tap=s=>page.locator(s).first().tap();
    async function action(){
      // 행동 버튼은 위아래로 계속 움직이므로 실제 터치 지점으로 누른다.
      const bar=page.locator('#act:visible');
      await bar.waitFor();
      const r=await bar.boundingBox();
      await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    }
    const pick=k=>tap('[data-sj="'+k+'"]');
    const ready=()=>page.waitForFunction(()=>ENGINE.E.area?.id==='sejong'&&!ENGINE.E.frozen&&document.querySelector('#ov').hidden);
    const load=async()=>{await page.goto(base);await tap('#bCont');await ready()};
    const snapshot=()=>page.evaluate(()=>Object.entries(localStorage).filter(([k])=>/^hanja-(preview-95|adventure-2)/.test(k)).sort());
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95')));
    const close=async()=>{await pick('close');await ready()};
    const map=async()=>{await tap('#sjAtlas');await tap('[data-act=ticket]')};
    const visit=async k=>{
      await ready();await map();await pick(k);await pick('bus');await ready();
      await page.waitForFunction(k=>ENGINE.nearest()?.data?.speaker===k,k);
      await action();await page.waitForSelector('.sjPaper');
    };
    await page.goto(base+'&old');await page.waitForSelector('#bNew');
    await page.evaluate(()=>{
      Object.assign(GAME_API.S,{sjClassic:true,area:'sejong',pos:[0,12],diff:'easy',day:3,name:'하늘',time:915,
        coins:21,flags:{p_done:1,c1done:1,'tr:intro':1,sjWon:1,sjEncore:1},sjLead:'sjLetter3'});
      LIFE.ensure();GAME_API.save();
      for(const k of ['hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2','hanja-adventure-2:p2','hanja-adventure-2:p3'])localStorage.setItem(k,'untouched');
    });
    const others=async()=>(await snapshot()).filter(([k])=>k!=='hanja-preview-95');
    const keep=await others();
    await load();
    assert.deepEqual(await page.evaluate(()=>{
      const e=ENGINE.E,root=e.scene.getObjectByName('sjResidents');
      const guest=e.ents.filter(n=>n.data?.type==='sjGuest');
      return [e.tick.filter(m=>m===root).length,root.children.length,guest.length,guest.filter(n=>n.hidden).length];
    }),[1,5,6,1]);
    await visit('host');await pick('hint');assert.match(await page.textContent('.sjPaper'),/편지/);await close();
    await visit('light');assert.equal(await page.locator('[data-sj=boss]').count(),0);await close();
    await visit('mail');await pick('1');await pick('0');await pick('2');await page.waitForSelector('[data-sj="0"]');
    assert.match(await page.textContent('.sjPaper'),/맨 앞/);
    await pick('2');await pick('undo');await pick('0');await pick('2');await pick('1');await close();
    assert.equal((await state()).coins,24);await load();await visit('mail');await close();assert.equal((await state()).coins,24);
    console.log('집배원부터 시작 · 오답과 지우기 · 재접속 · 재보상 방지');
    await visit('book');await pick('right');await close();assert(!(await state()).flags.sjSeatFriend);
    await visit('book');await pick('hand');await pick('friend');await close();assert.equal((await state()).coins,27);
    await visit('lens');await pick('find');await ready();await load();
    const wing=await page.evaluate(()=>{
      const E=ENGINE.E,en=E.ents.find(e=>e.data?.speaker==='wing');
      E.hero.position.set(en.x,0,en.z+1.2);ENGINE.placeParty();
      return [en.hidden,en.obj.visible,ENGINE.nearest()?.id];
    });
    assert.deepEqual(wing,[false,true,'sjGuest_wing']);
    await action();await close();await page.waitForFunction(()=>ENGINE.E.ents.find(e=>e.data?.speaker==='wing').hidden);
    await visit('light');await pick('frog');await pick('boss');await pick('ok');await ready();
    assert.equal(await page.evaluate(()=>!!ENGINE.E.camLook),false);
    await load();await visit('light');await close();
    const s=await state();
    assert.equal(s.coins,36);assert(s.flags.sjSeatFinal&&s.flags.sjEncore);
    assert.equal(s.sjLead,'sjLetter3');assert.deepEqual(await others(),keep);
    console.log('단서 복원 · 초대장과 엔딩 · 동전 15개 한 번 · 본편 목표와 다른 저장 유지');
    const saved=await snapshot();
    await page.goto(base+'&story=sejong&lesson=classic&stage=ticket');await page.waitForSelector('[data-sj=hint]');
    await pick('board');await pick('lens');await pick('walk');
    await page.waitForSelector('[data-sj=find]');await pick('find');await ready();
    assert.deepEqual(await snapshot(),saved);
    assert.deepEqual(errors,[]);
    console.log(kind,'PASS 체험 링크 · 걸어서 주민 만나기 · 저장 격리');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

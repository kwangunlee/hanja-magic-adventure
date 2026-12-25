// node tests/moon.js standalone.html · SHOTS=... BROWSER=webkit ALL_NIGHTS=1
const assert=require('node:assert/strict'),fs=require('node:fs');
const file=process.argv[2],kind=process.env.BROWSER||'chromium';
(async()=>{
  const browser=await require('playwright')[kind].launch(kind==='webkit'?{}:{
    executablePath:process.env.CHROME_PATH||undefined,
    args:['--enable-unsafe-swiftshader','--disable-gpu-compositing','--disable-accelerated-2d-canvas']});
  try{
    const p=await browser.newPage({viewport:{width:960,height:540},isMobile:true,hasTouch:true});
    const errors=[];p.setDefaultTimeout(75000);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    const url='http://127.0.0.1/hanja-magic-adventure-preview/index.html?story=bulssi'+(process.env.LOW?'&lowgfx':'');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({
      contentType:'text/html',body:fs.readFileSync(file)}):r.abort());
    const button=k=>p.locator('[data-dm="'+k+'"]'),tap=k=>button(k).tap();
    const scene=n=>p.waitForSelector('.dm[data-scene="'+n+'"]');
    const storage=()=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('bulssi-bakery-demo-1')));
    const slots=()=>p.evaluate(()=>['hanja-preview-95','hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2'].map(k=>localStorage.getItem(k)));
    const shot=async n=>{
      await p.waitForTimeout(380);
      if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+n+'.png'});
      const out=await p.locator('.dm button').evaluateAll(bs=>bs.filter(b=>{
        const r=b.getBoundingClientRect();
        return r.top<0||r.left<0||r.bottom>innerHeight+1||r.right>innerWidth+1;
      }).map(b=>b.dataset.dm));
      assert.deepEqual(out,[],n);
    };
    const resize=(w,h)=>p.setViewportSize({width:w,height:h});
    await p.goto(url);await scene('home');await shot('home');
    await p.evaluate(()=>{
      ['hanja-preview-95','hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2'].forEach((k,i)=>localStorage.setItem(k,JSON.stringify({name:'시험'+i,coins:87})));
    });
    const original=await slots();
    await resize(375,736);await shot('portrait');await tap('begin');await shot('ink');
    const paper=await p.locator('.dmPaper canvas').boundingBox();
    await p.mouse.move(paper.x+4,paper.y+paper.height/3);await p.mouse.down();
    for(const [a,b] of [[.97,.33],[.97,.66],[.03,.66]])await p.mouse.move(paper.x+paper.width*a,paper.y+paper.height*b,{steps:5});
    await p.mouse.up();
    assert.match(await button('dry').innerText(),/별빵/);
    await shot('paper');await tap('dry');await scene('divide');await shot('share');
    await tap('bun1');await tap('check');await scene('divide');await tap('undo');
    await p.reload();await tap('begin');await scene('divide');
    const route=['水木光','風山大','上月友'];
    const targets=[[2,2,2],[1,2,3],[2,4,3]];
    for(let night=0;night<(process.env.ALL_NIGHTS?3:1);night++){
      if(night){
        await tap('list');await tap('letter'+night);await tap('dry');await tap('dry');
      }
      await resize(night===1?360:844,night===1?720:390);
      await tap('tip');
      for(const [i,n] of targets[night].entries())for(let j=0;j<n;j++)await tap('bun'+i);
      await shot('bread'+night);await tap('check');await scene('oven');
      await tap('小');await tap('火');await tap('大');await tap('小');
      await p.waitForFunction(()=>parseFloat(document.querySelector('.dmHeat i').style.left)>=50);
      await shot('oven'+night);await tap('小');await tap('launch');await scene('sail');
      console.log('PASS letter, sharing, fire',night+1);
      for(let leg=0;leg<3;leg++){
        if(!night&&leg===1){await p.reload();await tap('begin');await scene('sail')}
        if(!night)await resize(...[[960,540],[375,736],[844,390]][leg]);
        await shot('dock'+night+leg);
        await tap('cast');
        if(!night&&leg===0){
          await tap('lane2');await tap('pause');await p.waitForSelector('.dmVeil');await tap('unpause');
          await p.keyboard.press('ArrowRight');assert.ok(await button('lane2').evaluate(b=>b.classList.contains('dmOn')));
          await p.touchscreen.tap(480,213);
          assert.ok(await button('lane1').evaluate(b=>b.classList.contains('dmOn')));
          await shot('sailing');await shot('turn');
        }
        if(!night&&leg===1){await tap('lane0');await shot('upriver')}
        if(night&&leg===0)await shot('river'+night);
        await p.waitForSelector('.dmGate');
        const h=route[night][leg];
        await p.locator('.dmGate button:not([data-dm="rune'+h+'"])').first().tap();
        await p.waitForSelector('.dmTried');await shot('gate'+night+leg);
        await tap('rune'+h);await shot('clue'+night+leg);await tap('next');
        assert.equal((await storage()).delivery.step,leg+4);
        console.log('PASS river',night+1,leg+1);
      }
      await scene('guess');await shot('guess'+night);
      for(const h of route[night]){
        await tap('peek'+h);
        const tip=await p.locator('.dmHint').innerText();
        assert.ok(tip.includes(h)&&tip.includes('→')&&!tip.includes('undefined'));
      }
      await shot('word'+night);
      await tap('who'+(night+1)%3);await scene('guess');await tap('who'+night);await scene('end');
      await shot('answer'+night);await resize(375,736);await shot('thanks'+night);
      const book=await storage();
      assert.equal(book.delivery.done,night+1);
      assert.equal(book.earned,book.delivery.best.reduce((x,y)=>x+y,0)+10*(night+1));
      await p.reload();await tap('list');await shot('list'+night);await tap('reply');await scene('end');
      assert.deepEqual(await storage(),book);
      console.log('PASS delivery',JSON.stringify(book.delivery));
    }
    assert.deepEqual(await slots(),original);assert.deepEqual(errors,[]);
    console.log('PASS',kind,'trial separate from all saves');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

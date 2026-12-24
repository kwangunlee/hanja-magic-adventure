// node tests/indoor-exit.js previous.html fixed.html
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
        flags:{p_done:1,'tr:intro':1,'en:home_first':1,'en:arcade_first':1,home_visit:1,got_bag:1,got_net:1},pos:[0,7.2],bag:[{k:'fish',id:'pirami',cm:12}]});
      LIFE.ensure();GAME_API.save();
      for(const i of [2,3])localStorage.setItem('hanja-preview-95:p'+i,JSON.stringify({...s,name:'별'+i}));
      localStorage.setItem('hanja-adventure-2','family');
    });
    const others=()=>page.evaluate(()=>['hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2'].map(k=>localStorage.getItem(k)));
    const keep=await others();
    const tap=async q=>{await page.locator(q).tap();console.log('터치',q)};
    const inside=()=>page.waitForFunction(()=>__game.S.area==='home'&&!ENGINE.E.frozen&&!document.querySelector('#hExit').hidden);
    const outside=async()=>{
      await page.waitForFunction(()=>__game.S.area==='gp'&&ENGINE.E.area.id==='gp'&&!ENGINE.E.frozen);
      assert.deepEqual(await page.evaluate(()=>{
        const a=JSON.parse(localStorage.getItem('hanja-preview-95'));
        return [a.area,a.name,a.lv,a.coins,a.bag[0].id,!!a.flags.home_visit,document.querySelector('#hExit').hidden];
      }),['gp','다온',5,43,'pirami',true,true]);
      assert.deepEqual(await others(),keep);
    };
    await page.goto(url+'fixed');await tap('#bCont');await inside();
    console.log('집 안 저장 재개');
    await page.waitForSelector('#act');
    assert.equal(await page.evaluate(()=>ENGINE.nearest()?.id),'exit');
    await page.evaluate(()=>{ENGINE.E.hero.position.set(-9,0,-6.2);GAME_API.save()});
    await page.setViewportSize({width:390,height:844});
    await tap('#rotOk');
    await tap('#hMenu');
    if(process.env.SHOT)await page.screenshot({path:process.env.SHOT});
    await tap('#hExit');await outside();console.log('세로, 방 안에서 메뉴를 연 채 나가기');
    assert.deepEqual(errors,[]);
    const go=async id=>{await page.evaluate(id=>__game.enterArea(id,'start'),id);await page.waitForTimeout(370)};
    await page.setViewportSize({width:844,height:390});
    await go('home');await inside();
    await page.evaluate(()=>{
      const e=ENGINE.E, baby=e.ents.find(n=>n.id==='baby');
      Object.assign(baby,{x:e.hero.position.x+.1,z:e.hero.position.z});
      if(ENGINE.nearest()?.id!=='exit')throw Error('현관에서 가족이 행동 버튼을 가로챔');
    });
    assert.match(await page.locator('#act').innerText(),/밖으로 나가기/);
    // 행동 버튼은 계속 움직인다. 정지 대기 없이 사용자가 누를 위치를 직접 터치한다.
    const box=await page.locator('#act').boundingBox();
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await outside();console.log('가로, 현관 행동 버튼');
    await go('home');await inside();
    const pos=await page.evaluate(()=>ENGINE.worldToScreen(0,.08,9));
    assert.ok(pos.x>0 && pos.x<844 && pos.y>0 && pos.y<390);
    await page.touchscreen.tap(pos.x,pos.y);
    await outside();console.log('현관 매트 터치');
    await go('arcade');await tap('#hExit');await outside();console.log('오락실 나가기');
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

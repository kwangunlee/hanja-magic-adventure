// node tests/lantern.js /tmp/game.html   (standalone.py로 만든 수정판)
// 별도 Chromium 프로필에서만 실행. 대사·필기·전투 입력은 게임의 autotest, 길찾기와 놀이는 터치.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='warning'&&/Error:/.test(m.text()))errors.push(m.text())});
  p.setDefaultTimeout(35000);
  const tap=sel=>p.locator(sel).tap(),kn=id=>tap('[data-kn="'+id+'"]');
  const ready=id=>p.waitForFunction(k=>!ENGINE.E.frozen&&NIGHT.next()?.id===k,id);
  const lead=async id=>{await ready(id);console.log('등불',id);await tap('.knLead')};
  const slots=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/^hanja-(preview-95|adventure-2)/.test(k))));
  const invite=async()=>{
    if(!await p.locator('#hPeople').isVisible())await tap('#hMenu');
    await tap('#hPeople');await p.getByRole('button',{name:/깨비 외전/}).tap();await kn('start');
  };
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
        flags:{p_done:1,'tr:intro':1,c1done:1},party:['kkaebi'],met:['kkaebi'],bag:[{k:'fish',id:'pirami',cm:13}]});
      LIFE.ensure();GAME_API.save();
      for(const n of [2,3])localStorage.setItem('hanja-preview-95:p'+n,JSON.stringify({...s,name:'하늘'+n}));
      for(const k of ['','2','3'])localStorage.setItem('hanja-adventure-2'+(k?':p'+k:''),'family'+k);
      localStorage.setItem('hanja-preview-95:cur','3');
    });
    const old=await slots();
    await p.goto(base+'&story=kkaebi');await kn('start');
    for(const id of ['人','心','友','gate'])await lead(id);
    for(const selector of ['.mfTiles','.mfCoins','.mfPipe']){
      await p.waitForSelector(selector);
      await p.evaluate(()=>{
        for(let i=0;i<64&&!document.querySelector('.mfWin');i++){
          const b=document.querySelector('.mfHelp');b.click();b.click();
        }
      });
    }
    for(const id of ['granny','flour'])await lead(id);
    await tap('.knPads button:first-child');await tap('.knPads button:nth-child(2)');
    await ready('water');
    await p.reload();await kn('start');
    await lead('water');await lead('pot');
    for(let i=0;i<6;i++)await tap('.knPot');
    await lead('drum');
    for(let j=0;j<3;j++){
      await p.waitForSelector('.mfReplay:enabled');
      const pads=await p.locator('.mfDrums button').all();
      const pattern=await p.evaluate(async()=>{
        const btn=document.querySelector('.mfReplay'),seq=[];
        const o=new MutationObserver(()=>{
          const k=[...document.querySelectorAll('.mfDrums button')].findIndex(b=>b.classList.contains('lit'));
          if(k>=0)seq.push(k);
        });
        o.observe(document.querySelector('.mfDrums'),{subtree:true,attributeFilter:['class']});
        btn.click();
        while(btn.disabled)await new Promise(r=>setTimeout(r,10));
        o.disconnect();return seq;
      });
      assert.equal(pattern.length,[3,4,4][j]);
      for(const k of pattern)await pads[k].tap();
    }
    await lead('shadow');await lead('knock');
    await kn('answer');await kn('share');await lead('feast');await kn('stay');
    await ready('feast');
    assert.deepEqual(await p.evaluate(()=>[__game.S.night.won,__game.S.night.answer,NIGHT_ART.stage.lit,ENGINE.E.area.id]),[true,'share',true,'kkCourt']);
    assert.deepEqual(await slots(),old);
    console.log('체험 결말·재접속·저장 6칸 격리 통과');
    await p.goto(base);await tap('#bPlayers');await tap('[data-go="3"]');await p.waitForSelector('#stick');
    const read=()=>p.evaluate(()=>{const {area,name,lv,coins,learned,deck,flags,party,bag}=__game.S,{x,z}=ENGINE.E.hero.position;return {area,name,lv,coins,learned,deck,flags,party,bag,x,z}});
    const original=await read();
    await invite();
    assert.equal(await p.locator('[data-kn=choose]').count(),0);
    await lead('人');await ready('心');await tap('.knPause');await kn('leave');
    await p.waitForFunction(()=>__game.S.area==='gp'&&ENGINE.E.area.id==='gp'&&!ENGINE.E.frozen);
    assert.deepEqual(await read(),original);
    await p.reload();await tap('#bPlayers');await tap('[data-go="3"]');await p.waitForSelector('#stick');
    await invite();await ready('心');
    await tap('.knPause');await kn('leave');
    await p.waitForFunction(()=>__game.S.area==='gp'&&ENGINE.E.area.id==='gp'&&!ENGINE.E.frozen);
    const now=await slots();
    for(const key of Object.keys(old))if(key!=='hanja-preview-95:p3')assert.equal(now[key],old[key]);
    const save=JSON.parse(now['hanja-preview-95:p3']);
    assert.deepEqual(save.kkaebiNight.seals,['人']);assert.equal(save.night,undefined);
    assert.deepEqual(errors,[]);
    console.log('친구 도감 진입·복귀 위치·능력치·배낭·3번 칸 이어 하기 통과');
    // 집에서 전투 직전의 별책을 이어 결말까지 진행한다. 임시 기술·장비를 집으로 가져오지 않는다.
    await p.evaluate(()=>{
      const key='hanja-preview-95:p3',d=JSON.parse(localStorage.getItem(key));
      d.area='home';d.pos=[-8,-6];d.kkaebiNight={step:7};
      localStorage.setItem(key,JSON.stringify(d));
    });
    await p.reload();await tap('#bPlayers');await tap('[data-go="3"]');await p.waitForSelector('#stick');
    const originalHome=await p.evaluate(()=>[ENGINE.E.hero.position.x,ENGINE.E.hero.position.z,__game.S.coins]);
    await invite();await lead('shadow');await lead('knock');await kn('tap');await kn('call');
    await lead('feast');await kn('leave');
    await p.waitForFunction(()=>__game.S.area==='home'&&ENGINE.E.area.id==='home'&&!ENGINE.E.frozen);
    const result=await p.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem('hanja-preview-95:p3'));
      return [ENGINE.E.hero.position.x,ENGINE.E.hero.position.z,s.coins,s.kkaebiNight.won,s.kkaebiNight.answer,
        s.area,s.learned.join(''),s.bag[0].id,s.night===undefined,ENGINE.E.scene.children.some(c=>c.position.x===-7.46&&c.position.y===1.43)];
    });
    assert.deepEqual(result,[...originalHome,true,'call','home','一十友','pirami',true,true]);
    assert.deepEqual(errors,[]);
    console.log('집에서 끝까지 진행·방망이 장식·원래 주문과 물건 보존 통과');
  }catch(e){
    console.error(await p.evaluate(()=>{const g=window.GAME_API;return [g?.S.night,g?.E.frozen,g?.E.hero?.position,!!g?.E.target,document.body.innerText.slice(-250)]}),errors.slice(0,3));throw e;
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

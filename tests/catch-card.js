// 자동 성공 모드에서 건너뛰던 실제 채집 결과 창과 입력 복귀를 확인한다.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:640,height:320},hasTouch:true,reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const url=(process.env.GAME_URL||'http://127.0.0.1:8766').replace(/\/$/,'');
    await p.goto(url+'/index.html?lowgfx');
    await p.waitForSelector('#bNew');
    await p.evaluate(async()=>{
      const {S,PK}=__game;
      Object.assign(S,{name:'다온',gender:'girl',area:'gp',lv:2,learned:['一'],deck:['一'],diff:'easy',flags:{p_done:1,'tr:intro':1,got_bag:1,got_net:1}});
      LIFE.ensure();
      for(const e of PK.areas.gp.onEnter||[])S.flags['en:'+e.id]=1;
      await __game.enterArea('gp','home',[36.5,21.6]);
      ENGINE.E.onTrigger=null;ENGINE.E.onEncounter=null;
      const en=ENGINE.E.ents.find(e=>e.kind==='bug'&&e.id==='whitebf');
      window.result=__game.interact(en);
    });
    await p.waitForSelector('.playStage canvas[data-state="track"]',{timeout:90000});
    await p.evaluate(()=>{
      const btn=document.querySelector('[data-b]');
      const capture=()=>{
        if(!btn.isConnected)return;
        if(btn.classList.contains('hot')&&!btn.disabled)btn.click();
        requestAnimationFrame(capture);
      };
      capture();
    });
    const card=p.locator('.catchOverlay');
    await card.waitFor({timeout:150000});
    const check=async()=>{
      const measures=await p.evaluate(()=>{
        const m=document.querySelector('.catch');
        return [m.getBoundingClientRect().height,...['.catchX','[data-v]'].map(sel=>{
          const b=m.querySelector(sel),r=b.getBoundingClientRect();
          return r.bottom<innerHeight&&r.top>0&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })];
      });
      assert.deepEqual(measures.slice(1),[true,true]);
      assert.match(await card.innerText(),/배추흰나비/);
    };
    await check();
    await card.locator('[data-v]').tap();
    await p.evaluate(()=>window.result);
    const verify=async n=>{
      await p.waitForFunction(()=>document.getElementById('ov').hidden&&!ENGINE.E.frozen&&!ENGINE.E.playingMini);
      assert.deepEqual(await p.evaluate(()=>[__game.S.caught['b:whitebf'],__game.S.bag.filter(i=>i.id==='whitebf').length]),[n,n]);
    };
    await verify(1);
    const pos=await p.evaluate(()=>ENGINE.E.hero.position.x);
    await p.keyboard.down('d');await p.waitForFunction(x=>ENGINE.E.hero.position.x>x+.35,pos);await p.keyboard.up('d');
    console.log('배추흰나비 잡기 · 가방 1개 · 계속 걷기 · 이동 확인');
    let n=1;
    for(const [width,height,action] of [[844,390,'x'],[390,844,'background'],[640,320,'Escape'],[640,320,'auto']]){
      await p.setViewportSize({width,height});
      if(height>width)await p.locator('#rotOk').tap();
      await p.evaluate(()=>{window.result=LIFE.give({k:'bug',id:'whitebf'})});
      await card.waitFor();await check();
      if(action==='x')await card.locator('.catchX').tap();
      if(action==='background')await p.touchscreen.tap(4,15);
      if(action==='Escape')await p.keyboard.press('Escape');
      await card.waitFor({state:'detached',timeout:8000});
      await verify(++n);
      console.log(width,height,action,'OK');
    }
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

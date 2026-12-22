// 카메라 · 동시 터치 · 손가락 떼기 순서 · 월드 좌표 안내와 이동 · 지도 바닥
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',e=>{if(e.text().includes('Shader Error'))errors.push(e.text())});
    const url=(process.env.GAME_URL||'http://127.0.0.1:8766').replace(/\/$/,'');
    if(process.env.NEXT_HTML)await p.route('**/next.html*',r=>r.fulfill({contentType:'text/html',path:process.env.NEXT_HTML}));
    await p.goto(url+(process.env.NEXT_HTML?'/next.html':'/index.html')+'?lowgfx');
    await p.waitForSelector('#bNew');
    await p.evaluate(async()=>{
      const {S,PK}=__game;
      Object.assign(S,{name:'다온',lv:3,xp:16,gender:'girl',diff:'easy',area:'gp',learned:['一','十'],deck:['一','十'],voice:false,
        flags:{p_done:1,'tr:intro':1,'en:home_first':1,got_net:1,got_bag:1,got_rod:1,c1done:1,c2done:1}});
      LIFE.ensure();
      for(const a of ['gp','home'])for(const ev of PK.areas[a].onEnter||[])S.flags['en:'+ev.id]=1;
      await __game.enterArea('gp','start',[20.5,-4]);
      // 전투·대화가 난입하지 않는 상태에서 수동 조작과 경로 계산을 각각 시험한다.
      ENGINE.E.onTrigger=null;ENGINE.E.onEncounter=null;
    });
    await p.waitForSelector('#stick');
    const session=await p.context().newCDPSession(p);
    const send=(type,...points)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
    const state=()=>p.evaluate(()=>{
      const {view,hero,target,stick}=ENGINE.E;
      return {...view,hx:hero.position.x,hz:hero.position.z,walk:!!target,pad:!!stick};
    });
    const layers=await p.evaluate(()=>ENGINE.E.scene.children.filter(m=>m.userData.floorLayer!=null).map(m=>[m.renderOrder,m.material.depthFunc===THREE.AlwaysDepth]));
    console.log('지도 바닥',layers.length,new Set(layers.map(([n])=>n)).size);
    assert.ok(layers.length>5&&layers.every(([n,ordered])=>ordered&&n<0));
    for(const [width,height] of [[844,390],[640,320],[390,844]]){
      await p.setViewportSize({width,height});
      await p.waitForTimeout(250);
      if(await p.locator("#rotate").isVisible())await p.locator("#rotOk").tap();
      await p.evaluate(()=>{
        const e=ENGINE.E;
        e.hero.position.set(20.5,0,-4);e.vx=e.vz=0;e.target=null;ENGINE.placeParty();
      });
      const stick=await p.locator('#stick').boundingBox(),sx=stick.x+stick.width/2,sy=stick.y+stick.height/2;
      const xx=width*.13,yy=height*.58;
      await send('Start',[sx,sy,1]);
      await send('Start',[sx,sy,1],[xx,yy,2]);
      await send('Move',[sx,sy,1],[xx+Math.max(width,520)*Math.PI/7.8,yy-height*.1,2]);
      await p.waitForFunction(()=>Math.abs(ENGINE.E.view.angle+Math.PI/2)<.055,null,{timeout:4000});
      await send('End',[xx+Math.max(width,520)*Math.PI/7.8,yy-height*.1,2]);
      const a=await state();
      assert.ok(a.pitch<0&&!a.walk&&a.pad,JSON.stringify(a));
      await send('Move',[sx,sy-stick.height*.4,1]);
      await p.waitForTimeout(350);
      const c=await state();
      await send('End');
      assert.ok(c.hx>a.hx+.3&&Math.abs(c.hz-a.hz)<.24,JSON.stringify(c));
      const pinch=(x,id)=>[width*x,yy,id];
      await send('Start',pinch(.32,1),pinch(.48,2));
      await send('Move',pinch(.1,1),pinch(.72,2));
      await send('End',pinch(.72,2));
      await send('Move',pinch(.2,1));
      await send('End');
      const z=await state();
      assert.ok(z.zoom===.5&&!z.walk&&!z.pad&&Math.abs(z.yaw-a.yaw)<.005,JSON.stringify(z));
      await send('Start',pinch(.1,1),pinch(.72,2));
      await send('Move',pinch(.36,1),pinch(.42,2));
      await send('Cancel');
      assert.equal((await state()).zoom,1.65);
      await p.locator('#hZoom').tap();
      await p.waitForFunction(()=>Math.abs(Math.sin(ENGINE.E.view.angle))<.01&&Math.abs(ENGINE.E.view.distance-1)<.01,null,{timeout:4000});
      assert.ok(!(await state()).walk);
      await p.mouse.move(xx,yy);await p.mouse.wheel(0,-180);
      await p.waitForFunction(()=>ENGINE.E.view.zoom<.9,null,{timeout:4000});
      await p.keyboard.press('c');
      assert.equal((await state()).zoom,1);
      await p.touchscreen.tap(xx,yy);
      await p.waitForFunction(()=>!!ENGINE.E.target,null,{timeout:3000});
      await p.evaluate(()=>ENGINE.E.target=null);
      console.log(width,height,'동시 조작 · 양방향 핀치 · 탭 · 복귀 통과');
    }
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})()

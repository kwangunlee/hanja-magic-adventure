// 관평동의 실제 건물, 물길, 현관과 상가를 대상으로 한다. 임시 브라우저에서만 저장한다.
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
      await __game.enterArea('gp','start',[36.5,16]);
      // 전투·대화가 난입하지 않는 상태에서 수동 조작과 경로 계산을 각각 시험한다.
      ENGINE.E.onTrigger=null;ENGINE.E.onEncounter=null;
    });
    const result=await p.evaluate(()=>{
      const {E,walk:w}=ENGINE;
      const test=(condition,msg)=>{if(!condition)throw Error(msg)};
      const home=E.ents.find(e=>e.id==='home_in');
      test(E.house&&w.blocked(36.5,16)&&!w.blocked(home.x,home.z),'현관과 벽');
      test(Math.abs(E.hero.position.z-E.area.spawns.home[1])<.1,'집터와 겹친 이전 저장 위치');
      test(!E.leaves.some(l=>Math.abs(l.x-36.5)<3.82&&Math.abs(l.z-16)<2.1),'집터 안에 갇힌 잎');
      const rows=[-5.8,-5.61,-5.1,-5,-4.7,-4.3,-3.9,-3.2];
      for(const z of rows)for(const k of [1,-1]){
        const start=k>0?5.2:47.5,q={x:start,z};
        for(let i=0;i<470;i++)w.move(q,.09*k,0);
        test((q.x-start)*k>42.2,'상가 '+z+' '+k);
      }
      for(const x of [13.5,20.5,27.5,34.5]){
        const q={x,z:-4};w.move(q,0,-9);test(q.z<-12.9,'가로등 옆 골목 '+x);
      }
      const wall={x:10,z:-4};w.move(wall,0,-14);test(wall.z>-6.01&&wall.z<-5.75,'가게 벽 관통');
      const slide={x:9,z:-5.91};w.move(slide,2,-2);test(slide.x>10.8&&slide.z>-6.01,'벽면 미끄러짐');
      const water={x:95,z:1};w.move(water,9,0);
      test(water.x<98&&w.blocked(99,1),'물길 관통');
      test(!w.blocked(101,9.41)&&!w.blocked(101,12.01),'넓어진 다리');
      const hole=E.boxes.find(a=>a.hole);
      if(hole){
        const x=(hole.x0+hole.x1)/2,z=(hole.z0+hole.z1)/2;
        test(w.blocked(x,z),'작아지기 전 울타리');E.shrink=true;
        test(!w.blocked(x,z),'작아진 뒤 울타리');E.shrink=false;
        const q={x,z};w.recover(q);test(!w.blocked(q.x,q.z),'작아지기 종료');
      }
      const starts={...E.area.spawns,bakery:[10,-4],park:[61,-42],east:[104,1],otter:[96,1],behind:[36.5,12],west:[-57,40],town:[-13,1]};
      let trials=0,seed=473;
      const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
      for(let count=0;count<115;){
        const x=rand()*210-105,z=rand()*150-75;
        if(!w.blocked(x,z))starts['random'+(++count)]=[x,z];
      }
      for(const [id,[x,z]] of Object.entries(starts)){
        const q={x,z},g={x:home.x,z:home.z+.65,guide:true};
        test(!w.blocked(x,z),'출발점 '+id);
        for(let i=0;i<2000;i++){
          const d=w.steer(q,g,.05);if('arrived' in d)break;
          const dist=Math.min(d.len,.235);w.move(q,d.dx*dist,d.dz*dist);
          test(!w.blocked(q.x,q.z),'집으로 가는 도중 충돌 '+id);
        }
        test(Math.hypot(q.x-g.x,q.z-g.z)<.15,'집 도착 실패 '+id+' '+JSON.stringify(q));
        trials++;
      }
      return {rows:rows.length*2,home:trials,hole:!!hole};
    });
    console.log(result);
    const start=(x,z)=>p.evaluate(([x,z])=>{
      const e=ENGINE.E;e.hero.position.set(x,0,z);e.vx=e.vz=0;e.target=null;e.frozen=false;
      ENGINE.placeParty();
    },[x,z]);
    for(const viewport of [{width:390,height:844},{width:640,height:320},{width:844,height:390}]){
      await p.setViewportSize(viewport);
      if(viewport.height>viewport.width)await p.locator('#rotOk').tap();
      await p.waitForSelector('#hDoor');
      const obscured=await p.evaluate(()=>['#hDoor','#stick','#mini'].filter(sel=>{
        const el=document.querySelector(sel),b=el.getBoundingClientRect();
        return b.width<38||b.height<38||!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
      }));
      assert.deepEqual(obscured,[],'터치 버튼이 가려짐 '+viewport.width+' '+obscured);
    }
    await start(5.2,-5.6);
    await p.keyboard.down('d');await p.waitForFunction(()=>ENGINE.E.hero.position.x>15);
    await p.keyboard.up('d');console.log('간판과 가로등 통과');
    for(const [x,z,a,c] of [[10,-4,10,-13],[95,1,104,1]]){
      await start(x,z);
      await p.evaluate(([x,z])=>{ENGINE.E.target={x,z}},[a,c]);
      await p.waitForFunction(()=>!ENGINE.E.target);
      const dist=await p.evaluate(([x,z])=>Math.hypot(ENGINE.E.hero.position.x-x,ENGINE.E.hero.position.z-z),[a,c]);
      assert.ok(dist<.17,'목적지 오차 '+dist);console.log('자동 우회',a,c,dist);
    }
    await start(41,-3.2);
    const homeButton=async()=>{await p.locator('#mini').tap();await p.locator('#mDoor').tap()};
    await homeButton();await p.waitForFunction(()=>ENGINE.E.guideDots?.visible);
    await p.keyboard.press('ArrowLeft');
    assert.equal(await p.evaluate(()=>ENGINE.E.target),null);
    await p.locator('#hDoor').tap();await p.waitForFunction(()=>ENGINE.E.guideDots?.visible);
    await p.locator('#hDoor').tap();assert.equal(await p.evaluate(()=>ENGINE.E.target),null);
    await p.locator('#hDoor').tap();await p.waitForFunction(()=>!ENGINE.E.target);
    assert.equal(await p.evaluate(()=>__game.S.area),'gp');
    assert.match(await p.locator('#act').innerText(),/우리 집/);
    await p.waitForTimeout(750);
    const screen=await p.evaluate(()=>{
      const m=ENGINE.E.house.userData.entry.badge;
      return ENGINE.worldToScreen(m.parent.position.x,m.position.y,m.parent.position.z+m.position.z);
    });
    console.log('도착 후 입장 대기',screen);
    assert.equal(await p.evaluate(({x,y})=>document.elementFromPoint(x,y).id,screen),'gl');
    await p.touchscreen.tap(screen.x,screen.y);
    await p.waitForFunction(()=>__game.S.area==='home'&&ENGINE.E.area.id==='home');
    assert.deepEqual(errors,[]);
    console.log('우리 집 표식 터치 입장 확인');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

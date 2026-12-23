// CHROME_PATH=/usr/bin/chromium node tests/action-views.js before.html before captures
// 단일 HTML의 실제 카메라, 조명, 애니메이션을 일정한 시간 간격으로 재생한다.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [file,label,out]=process.argv.slice(2);
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  try{
    const p=await b.newPage({viewport:process.env.PORTRAIT?{width:390,height:844}:{width:844,height:390},hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,160))});
    p.on('console',e=>{if(/Shader Error|VALIDATE_STATUS|TypeError|ReferenceError/.test(e.text()))errors.push(e.text().slice(0,500))});
    const html=fs.readFileSync(file,'utf8')
      .replace('canvas, antialias: true','canvas, preserveDrawingBuffer:true, antialias: true')
      .replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
      .replace('requestAnimationFrame(loop);','').replace('requestAnimationFrame(loop);','window.step=()=>loop(last+1000/60);window.paint=renderFrame;')
      .replace('window.__game = {','window.testGuard=guardPrompt;window.__game = {')
      .replace('floats=group(river)','floats=window.testFloat=group(river)')
      .replace('target=group(scene)','target=window.testAim=group(scene)')
      .replace('if(!ended)stage?.draw(elapsed);','')
      .replaceAll('raf=requestAnimationFrame(frame);','window.mini={frame,stage,cv,play};');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
    await p.addInitScript(()=>{let s=443;Math.random=()=>((s=Math.imul(s,1664525)+1013904223)>>>0)/4294967296});
    await p.goto('http://127.0.0.1/views'+(process.env.STANDARD?'':'?lowgfx'));
    await p.waitForSelector('#bNew',{timeout:90000});
    const wanted=(process.env.VIEWS||'castle,gate,arena,hit,guard,fish,water,claw,above').split(',');
    await p.evaluate(()=>{
      const {S,PK}=__game,E=ENGINE.E;
      Object.assign(S,{gender:'girl',lv:7,area:'castle',time:840,day:2,weather:{k:'clear',until:1e8},
        flags:{p_done:1,'tr:intro':1,c1done:1,c2done:1,c3done:1,c4done:1,c5done:1},learned:['一','大','火','水'],deck:['一']});
      LIFE.ensure();MODELS.setHeroGender('girl');
      ENGINE.loadArea(PK.areas.castle,S,'start');
      E.onTick=E.onTrigger=E.onEncounter=null;E.frozen=false;
      window.advance=n=>{for(let i=0;i<n;i++)step()};
      window.moveToShot=(x,z,from,at)=>{
        E.hero.position.set(x,0,z);E.hero.rotation.y=1.35;ENGINE.placeParty();
        E.camLook={from,at,fov:41};advance(35);
      };
      window.sim=n=>{for(let i=0;i<n;i++)mini.frame(window.mt=(window.mt||50)+1000/60)};
    });
    const snap=async(name,miniature=false)=>{
      if(!wanted.includes(name))return;
      const [data,stats]=await p.evaluate(miniature=>{
        if(miniature){mini.stage.draw(1/60);return [mini.cv.toDataURL(),mini.cv.dataset.state]}
        paint();
        return [ENGINE.R.domElement.toDataURL(),ENGINE.R.info.render.calls];
      },miniature);
      const png=Buffer.from(data.split(',')[1],'base64');
      assert.ok(png.length>20000,name+' 빈 화면');
      fs.writeFileSync(path.join(out,name+'-'+label+'.png'),png);console.log(name,stats,png.length);
      assert.deepEqual(errors,[]);
    };
    await p.evaluate(()=>moveToShot(-33,.45,[-36,5.25,9],[-30,1.23,-1.4]));
    await snap('castle');
    await p.evaluate(()=>moveToShot(10,1.3,[5.3,4.8,6.6],[14,1.6,-.5]));
    await snap('gate');
    await p.evaluate(()=>{
      const {PK,S}=__game;ENGINE.E.camLook=null;
      const bt=ENGINE.loadBattle(PK.themes.castle(S),['hero','butdol','bulssi'],['inkknight','inkcrow','inkknight'],{seed:5});
      for(const m of [...bt.party,...bt.foes])Object.assign(m.userData,{phase:.74,blinkAt:90,idleAt:100});
      advance(24);
    });
    await snap('arena');
    await p.evaluate(()=>{
      const [h]=ENGINE.BT.party,[m]=ENGINE.BT.foes;
      BATTLE_ART.cast(h,[m],'火');ENGINE.camPush(.72,.8);advance(34);
      BATTLE_ART.impact(m,'火');BATTLE_ART.react(m);advance(6);
    });
    await snap('hit');
    await p.evaluate(()=>{
      advance(65);
      const [h]=ENGINE.BT.party;
      BATTLE_ART.impact(h,'ink',true);BATTLE_ART.react(h,true);advance(8);
    });
    await snap('guard');
    if(await p.evaluate(()=>!!BATTLE_ART.guardGrade)){
      const result=await p.evaluate(async()=>{
        const grades=[];
        for(const [t,big] of [[.45,false],[.65,false],[.905,true],[1.08,true]]){
          const started=performance.now(),promise=testGuard(big);
          const event=new PointerEvent('pointerdown',{button:0,cancelable:true});
          Object.defineProperty(event,'timeStamp',{value:started+(big?1000:950)*t});
          window.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',repeat:true}));
          window.dispatchEvent(event);
          grades.push(await promise);
        }
        return grades;
      });
      assert.deepEqual(result,['miss','good','perfect','good']);console.log('방어 판정',result.join(','));
    }
    await p.evaluate(async()=>{
      await Promise.all([PLAY.pond.decode(),PLAY.habitats.decode()]);
      PLAY.fish('gp',()=>({id:'pirami',cm:14}),true);
    });
    await p.waitForFunction(()=>window.mini);
    const old=await p.evaluate(()=>!BATTLE_ART.guardGrade);
    const probe=async(name,delta)=>{
      const [rect,x,y]=await p.evaluate(drag=>{
        const box=mini.cv.getBoundingClientRect();
        mini.stage.cam.updateMatrixWorld();
        const [x,y]=drag?mini.stage.project(testAim.position):[283,331];
        return [[box.x,box.y,box.width/1000,box.height/540],x,y];
      },!!delta);
      const [left,top,w,h]=rect;
      const [dx,dy]=delta||[0,0];
      await p.mouse.move(left+x*w,top+y*h);
      await p.mouse.down();
      if(delta)await p.mouse.move(left+(x+dx)*w,top+(y+dy)*h,{steps:6});
      await p.mouse.up();
      const [a,b]=await p.evaluate(drag=>{
        sim(drag?4:49);
        mini.stage.cam.updateMatrixWorld();
        const q=(drag?testAim:testFloat).position.clone();
        if(!drag)q.y=0; // 찌의 상하 흔들림을 빼고 수면 접점을 잰다.
        return mini.stage.project(q);
      },!!delta);
      const error=Math.hypot(a-x-dx,b-y-dy);
      console.log(name,'1000×540 기준 오차',error.toFixed(2));
      if(!old)assert.ok(error<2.5,name+' 위치 오차 '+error);
    };
    await p.evaluate(()=>sim(2));
    await probe('낚시');
    await snap('fish',true);
    await p.evaluate(()=>{
      for(let i=0;i<400&&mini.cv.dataset.state!=='bite';i++)sim(1);
      mini.play.key('Space',true);sim(30);
    });
    await snap('water',true);
    await p.evaluate(()=>{
      document.querySelector('.playStage [data-x]').click();
      PLAY.claw(Object.keys(LIFE_DATA.MACHINES)[0],true);sim(27);
    });
    await snap('claw',true);
    await probe('정면 집게',[79,27]);
    await p.evaluate(()=>{document.querySelector('[data-view]').click();sim(80)});
    await snap('above',true);
    await probe('수직 집게',[-61,-34]);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

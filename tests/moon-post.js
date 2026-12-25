// node tests/moon-post.js previous.html preview.html  ·  격리된 저장 세 칸과 첫 편지
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
const [before,after]=process.argv.slice(2),kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await pw[kind].launch(kind==='webkit'?{}:{
    executablePath:process.env.CHROME_PATH||undefined,
    args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('console',m=>{if(m.type()==='warning'&&/Error:/.test(m.text()))errors.push(m.text())});
  p.setDefaultTimeout(81000);
  const base='http://127.0.0.1/hanja-magic-adventure-preview/?lowgfx';
  let html=fs.readFileSync(after,'utf8');
  if(process.env.NO_FRAMES)html=html.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
  const tap=s=>p.locator(s).tap(),dm=k=>tap('[data-dm="'+k+'"]');
  const snap=async n=>{
    if(!process.env.SHOTS)return;
    await p.waitForTimeout(450);await p.screenshot({path:process.env.SHOTS+n+'.png'});
  };
  const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95:p3')));
  const rest=()=>p.evaluate(()=>['hanja-preview-95','hanja-preview-95:p2','hanja-preview-95:cur','hanja-adventure-2'].map(k=>localStorage.getItem(k)));
  async function resume(){
    await p.goto(base);await tap('#bCont');
    await p.waitForFunction(()=>ENGINE.E.area?.id==='gp'&&!ENGINE.E.frozen&&ENGINE.mode==='explore');
  }
  try{
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',
      body:r.request().url().endsWith('old')?fs.readFileSync(before):html}):r.abort());
    await p.goto(base+'&old');await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=__game.S;
      Object.assign(s,{name:'구름',gender:'girl',area:'gp',time:670,pos:[9.2,1.6],learned:['一','大','火'],lv:4,
        flags:{p_done:1,'tr:intro':1,portal_fire:1,'en:back_c1':1,c1done:1,got_bag:1,sprout1:1},
        party:[],coins:48,bulssiBakery:{birthday:true,cases:{baker:[[0,1,1]]},artwork:{baker:[[1,[4,5],[7,9]]]}}});
      LIFE.ensure();GAME_API.save();
      localStorage.setItem('hanja-preview-95:p2',JSON.stringify({...s,name:'봄'}));
      localStorage.setItem('hanja-preview-95:p3',JSON.stringify({...s,name:'가을'}));
      localStorage.setItem('hanja-preview-95:cur','3');
      localStorage.setItem('hanja-adventure-2','family');
    });
    const keep=await rest(),old=await data();
    await resume();
    console.log('town loaded');
    await p.waitForSelector('.postInvite');await snap('invite');
    assert.equal((await data()).flags.bulssiPostHint,1);
    assert.equal(await p.evaluate(()=>ENGINE.blocked(7.55,-3.94)),false);
    await tap('.postLater');await snap('street');
    await resume();await p.waitForTimeout(2400);
    assert.equal(await p.locator('.postInvite').count(),0);
    await tap('#mini');await p.waitForSelector('.postPin');await snap('map');
    await tap('#mZoom');await p.waitForTimeout(350);await snap('zoom');
    await tap('.postPin');await p.waitForSelector('.dm[data-scene=letter]');await snap('letter');
    const distance=()=>p.evaluate(()=>{const a=ENGINE.E.hero.position;return Math.hypot(a.x-7.55,a.z+3.94)});
    assert.ok(await distance()<1.53);
    console.log('PASS c1done without party, one invitation, later, zoom map, walk to envelope');
    await dm('home');await dm('leave');await p.waitForFunction(()=>!BAKERY.active);
    assert.equal(await p.evaluate(()=>ENGINE.nearest()?.id),'bulssiPost');
    await p.waitForSelector('#act:not([hidden])');await snap('action');
    const r=await p.locator('#act').boundingBox();
    await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    await dm('dry');await dm('dry');await p.waitForSelector('.dm[data-scene=divide]');
    await dm('home');await dm('leave');
    await p.waitForFunction(()=>!ENGINE.E.ents.some(e=>e.id==='bulssiPost'));
    const saved=await data();
    assert.equal(saved.bulssiBakery.delivery.step,1);
    assert.deepEqual(saved.bulssiBakery.artwork,old.bulssiBakery.artwork);
    assert.deepEqual(saved.learned,old.learned);assert.deepEqual(await rest(),keep);
    await resume();await tap('#mini');await p.waitForSelector('#mX');
    assert.equal(await p.locator('.postPin').count(),0);await tap('#mX');
    if(!await p.locator('#hPeople').isVisible())await tap('#hMenu');
    await tap('#hPeople');await tap('.bkInvite');await dm('begin');await p.waitForSelector('.dm[data-scene=divide]');
    console.log('PASS physical action, read, remove on first checkpoint, resume from friends, cake art + saves');
    if(!process.env.QUICK){
      const variant=async mode=>{
        await p.evaluate(mode=>{
          const k='hanja-preview-95:p3',s=JSON.parse(localStorage.getItem(k));
          delete s.bulssiBakery;delete s.flags.c1done;delete s.flags.bulssiPostHint;
          if(mode==='both'){s.flags.c3done=1;s.flags.join_bulssi=1;s.flags['en:back_c3']=1}
          else if(mode==='party')s.party=['bulssi'];
          s.pos=[9.2,1.6];localStorage.setItem(k,JSON.stringify(s));
        },mode);
        await resume();console.log('조건 검사',mode);
      };
      await variant('locked');
      assert.equal(await p.evaluate(()=>ENGINE.E.ents.some(e=>e.id==='bulssiPost')),false);
      await tap('#mini');await p.waitForSelector('#mX');assert.equal(await p.locator('.postPin').count(),0);
      await variant('party');
      await p.evaluate(()=>GAME_API.enterArea('gp','fire'));
      await p.waitForSelector('.postWalk');await tap('.postWalk');
      await p.waitForSelector('.dm[data-scene=letter]');await dm('home');await dm('leave');
      await variant('both');await p.waitForSelector('.moonInvite');
      assert.equal(await p.locator('.postInvite').count(),0);
      await p.waitForSelector('.postWalk');assert.equal(await p.locator('.moonInvite').count(),0);
      await p.waitForSelector('.postInvite',{state:'detached'});
      const point=await p.evaluate(()=>{
        const e=ENGINE.E.ents.find(e=>e.id==='bulssiPost');
        return ENGINE.worldToScreen(e.x,1.43,e.z);
      });
      await p.touchscreen.tap(point.x,point.y);
      await p.waitForSelector('.dm[data-scene=letter]');
      assert.ok(await distance()<1.53);
      assert.deepEqual(await rest(),keep);
      console.log('PASS locked, party join, guided walk, two invitations in sequence, auto-dismiss');
    }
    assert.deepEqual(errors,[]);
  }catch(e){
    console.log(await p.evaluate(()=>({area:ENGINE.E.area?.id,hero:ENGINE.E.hero?.position,mode:ENGINE.mode,
      nearby:ENGINE.nearest()?.id,target:ENGINE.E.target?.ent?.id,flags:GAME_API.S.flags,
      info:document.body.innerText.slice(-300)})).catch(()=>null),errors.slice(0,3));
    await snap('error');throw e;
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

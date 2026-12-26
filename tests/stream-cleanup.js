// node tests/stream-cleanup.js 이전.html 수정판.html
// 테스트 전용 출처에 이전 저장을 만들고, 수정판에서 이어서 줍고 보상받는다.
const assert = require('node:assert/strict'), fs = require('node:fs'), pw = require('playwright');
const [old, next] = process.argv.slice(2), kind = process.env.BROWSER || 'chromium';
(async () => {
  const b = await pw[kind].launch(kind === 'webkit' ? {} : {
    executablePath:process.env.CHROME_PATH, args:['--enable-unsafe-swiftshader','--disable-gpu-compositing','--disable-accelerated-2d-canvas']
  });
  const p = await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors = [];
  p.on('pageerror',e => errors.push(e.message));
  p.on('console',m => { if (/Error:/.test(m.text())) errors.push(m.text().slice(0,160)); });
  p.setDefaultTimeout(75000);
  try {
    const url = 'https://game.test/hanja-magic-adventure-preview/?lowgfx';
    let page = fs.readFileSync(next,'utf8');
    if (process.env.NO_FRAMES) page = page.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
    await p.route('**/*',r => r.request().isNavigationRequest() ? r.fulfill({contentType:'text/html',
      body:r.request().url().endsWith('&old') ? fs.readFileSync(old,'utf8') : page}) : r.abort());
    const tap = s => p.locator(s).tap();
    const play = async () => {
      await p.goto(url); await tap('#bCont');
      await p.waitForFunction(() => !__game.depth && !ENGINE.E.frozen && ENGINE.E.area?.id==='gp' && document.querySelector('#ov').hidden);
    };
    const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('hanja-preview-95:p2')));
    const others = () => p.evaluate(() => Object.entries(localStorage).filter(([k]) =>
      /^hanja-(adventure-2|preview-95)(:p[23])?$/.test(k) && k!=='hanja-preview-95:p2').sort());
    const snap = async name => { if (process.env.SHOTS) {
      await p.waitForTimeout(560);
      await p.screenshot({path:process.env.SHOTS+name+'.png'});
    } };
    const items = () => p.evaluate(() => ENGINE.E.ents.filter(e=>e.kind==='trash'||e.kind==='otrash')
      .map(e=>[e.id,e.x,e.z,ENGINE.blocked(e.x,e.z),e.obj.parent===ENGINE.E.scene]));
    const button = id => `#cleanupRoutes [data-giver="${id}"]`;
    const collect = async (id,n) => {
      const btn=p.locator(button(id));
      await btn.waitFor({state:"visible"});
      assert.ok(await btn.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.height>=44 && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
      }));
      await btn.tap();
      if (id==='ranger' && n===5) {
        await p.waitForFunction(()=>document.querySelector('#heading span').textContent.startsWith('쓰레기 '));
        await snap('walking');
      }
      await p.waitForFunction(([id,n]) => id==='otter' ? __game.S.otter.trash.length===n :
        __game.S.town.reqs.find(r=>r.giver===id).left===5-n, [id,n]);
      const s = await saved();
      assert.equal(id==='otter' ? s.otter.trash.length : 5-s.town.reqs.find(r=>r.giver===id).left,n);
      console.log(kind,id,n);
    };
    await p.goto(url+'&old'); await p.waitForSelector('#bNew');
    await p.evaluate(() => {
      const s=__game.S;
      Object.assign(s,{name:'하늘',gender:'girl',area:'gp',pos:[81,-22.6],lv:5,day:2,time:660,coins:43,
        learned:['一','十','友'],deck:['一','十'],party:[],autoLines:false,bag:[{k:'bug',id:'stag'}],
        flags:{p_done:1,'tr:intro':1,q_guard:1,q_guard1:1,'foe:gp_park':1,got_bag:1,otter_photo:1,
          otter_meet:1,otter_tracks:1,otter_done:1,got_camera:1},town:{day:2,stamps:2,reqs:[
          {id:'ranger_trash_2',giver:'ranger',type:'trash',left:5,state:'new',label:'관평천 물가 쓰레기 5개 줍기'}]}});
      for(const e of GAME_API.PK.areas.gp.onEnter||[])s.flags['en:'+e.id]=1;
      LIFE.ensure(); GAME_API.save();
      for (const i of [2,3]) localStorage.setItem('hanja-preview-95:p'+i,JSON.stringify({...s,name:'구름'+i}));
      localStorage.setItem('hanja-preview-95:cur','2');
      for (const suffix of ['',':p2',':p3']) localStorage.setItem('hanja-adventure-2'+suffix,'family'+suffix);
    });
    const baseline=await others();
    await play();
    assert.equal((await items()).length,0);
    await p.evaluate(()=>{__game.interact(ENGINE.E.ents.find(e=>e.id==='ranger'));});
    await tap('#dlg .dbox');
    await tap('#ov [data-i="0"]');
    await p.waitForFunction(()=>document.querySelector('#dtext').textContent.includes('쓰레기 찾기'));
    await tap('#dlg .dbox');
    const five=await items();
    assert.equal(five.length,5);
    assert.ok(five.every(e=>!e[3] && e[4]));
    await p.waitForFunction(()=>!__game.depth && !ENGINE.E.frozen && document.querySelector("#dlg").hidden);
    await snap('accepted');
    await p.evaluate(()=>{window.firstTrash=ENGINE.E.ents.find(e=>e.kind==='trash');});
    await tap('#quest summary');
    await p.waitForSelector('#quest[open] #cleanupRoutes button');
    await collect('ranger',1);
    await p.waitForSelector('#quest:not([open]) + #cleanupRoutes button');
    await p.evaluate(()=>ENT_FN.trash(window.firstTrash));
    assert.equal((await items()).length,4);
    await collect('ranger',2);
    const left=await items();
    assert.equal(left.length,3);
    await p.evaluate(()=>{FAM.advanceTo(480); TOWN_REQ.make(__game.S); GAME_API.save();});
    await play();
    assert.deepEqual(await items(),left);
    await p.setViewportSize({width:667,height:375});
    for(const n of [3,4,5])await collect('ranger',n);
    assert.equal((await items()).length,0);
    await snap('report');
    await tap(button('ranger'));
    await p.waitForFunction(()=>document.querySelector('#dtext').textContent.includes('반짝반짝'));
    await tap('#dlg .dbox');
    await p.waitForFunction(()=>__game.S.town.stamps===3);
    await tap('#dlg .dbox');
    await p.waitForFunction(()=>!document.querySelector('#cleanupRoutes button'));
    const done=await saved();
    assert.equal(done.town.stamps,3);
    assert.equal(done.town.reqs.find(r=>r.giver==='ranger').state,'done');
    assert.ok(done.coins>=48);
    assert.deepEqual(done.learned,['一','十','友']);
    assert.equal(done.bag[0].id,'stag');
    assert.deepEqual(await others(),baseline);
    console.log(kind,'accepted, saved, day change, reload, report, reward OK');
    // 한쪽은 2개 주운 이전 저장. 다른 의뢰인, 수달이와 동시에 진행해도 섞이지 않는다.
    await p.goto(url+'&old'); await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=__game.S;
      s.flags.otter_m2=1; s.otter.trash=[];
      const r={id:'guard_trash_2',giver:'guard',type:'trash',left:3,state:'doing',label:'관평천 물가 쓰레기 5개 줍기'};
      s.town={day:s.day-1,stamps:3,reqs:[r,{...r,id:'ranger_trash_2',giver:'ranger',left:5}]};
      s.pos=[88,31]; GAME_API.save();
    });
    await play();
    const mixed=await items();
    assert.equal(mixed.length,14);
    assert.equal(new Set(mixed.map(e=>e[0])).size,14);
    assert.ok(mixed.every(e=>!e[3] && e[4]));
    assert.equal(await p.locator('#cleanupRoutes button').count(),3);
    await snap('mixed');
    await p.evaluate(()=>{
      const E=ENGINE.E;
      const guard=E.ents.find(e=>e.id==='guard');
      for(const e of E.ents.filter(e=>/^(o?trash)$/.test(e.kind))){
        const end=ENGINE.walk.plan(guard.x,guard.z,e.x,e.z,e.r,true).at(-1);
        if (!end || Math.hypot(end.x-e.x,end.z-e.z)>e.r)throw Error('no path '+e.id);
      }
    });
    for(let n=1;n<=6;n++)await collect('otter',n);
    assert.ok((await saved()).flags.otter_m2_clean);
    assert.equal((await items()).length,8);
    assert.equal((await saved()).town.reqs[0].left,3);
    await p.evaluate(()=>{ENGINE.E.hero.position.set(92,0,21);});
    await collect('guard',3);
    assert.equal((await saved()).town.reqs[1].left,5);
    assert.deepEqual(await others(),baseline);
    assert.deepEqual(errors,[]);
    console.log(kind,'old 2/5, simultaneous requests, otter, other saves OK');
  } catch(err) {
    console.error(errors,await p.evaluate(()=>({dlg:document.querySelector('#dtext')?.textContent,
      controls:document.querySelector('#cleanupRoutes')?.innerText,day:__game.S.day,town:__game.S.town,
      target:ENGINE.E.target?.ent?.id,pos:ENGINE.E.hero?.position,area:__game.S.area})));
    throw err;
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

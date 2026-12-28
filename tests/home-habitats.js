// 임시 브라우저의 두 번째 칸에서만 실행한다. GAME_URL은 로컬 게임 폴더.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(60000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{window.ADVENTURE_PREVIEW=true;});
    await p.goto((process.env.GAME_URL||'http://127.0.0.1:8765')+'/index.html?lowgfx');
    await p.waitForSelector('#bNew');
    const key='hanja-preview-95';
    const seed=await p.evaluate(k=>{
      const s=LIFE.ensure(),fish=Object.keys(LIFE_DATA.FISH),bugs=Object.keys(LIFE_DATA.BUGS);
      Object.assign(s,{area:'home',pos:[0,1.3],lv:6,day:1,time:790,
        flags:{p_done:1,'en:home_first':1,'tr:intro':1,home_visit:1,got_bag:1,got_net:1,got_rod:1},
        bag:[{k:'fish',id:'swiri',cm:9},{k:'bug',id:'beetle_f'},{k:'fish',id:'swiri',cm:11},{k:'plush',id:'bau'}]});
      s.home.fish=fish;s.home.bugs=bugs;
      const save=name=>JSON.stringify({...s,name});
      localStorage.setItem(k+':cur','2');
      localStorage.setItem(k,save('가람'));
      localStorage.setItem(k+':p2',save('봄'));
      localStorage.setItem(k+':p3',save('여름'));
      return {other:[save('가람'),save('여름')],fish,bugs};
    },key);
    const start=async()=>{
      await p.reload({waitUntil:'domcontentloaded'});
      await p.click('#bCont');
      await p.waitForFunction(()=>ENGINE.E.area?.id==='home'&&!GAME_API.depth&&!ENGINE.E.frozen);
      await p.waitForTimeout(1250);
    };
    const tap=q=>p.locator('.habitatView '+q).tap();
    const visit=async id=>{
      await p.evaluate(id=>{
        const g=GAME_API,e=g.E.ents.find(e=>e.id===id);
        if(!e?.tapLabel)throw Error('유리 영역 누락 '+id);
        g.interact(e);
      },id);
      await p.waitForSelector('.habitatView');
    };
    const close=async()=>{
      await tap('[data-x]');
      await p.waitForFunction(()=>!document.querySelector('.habitatView')&&!ENGINE.E.frozen&&!ENGINE.E.camLook);
    };
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+':p2')),key);
    await start();
    const point=await p.evaluate(()=>{
      const mesh=ENGINE.E.ents.find(e=>e.id==='tank').tapLabel;
      return ENGINE.worldToScreen(...mesh.getWorldPosition(new THREE.Vector3()).toArray());
    });
    await p.touchscreen.tap(point.x,point.y);
    await p.waitForSelector('.habitatView');
    assert.equal(await p.locator('.habitatView h2').innerText(),'거실 어항');
    assert.doesNotMatch(await p.locator('.habRow').innerText(),/cm/);
    await tap('[data-pause]');
    assert.equal(await p.locator('.habitatView [data-pause]').innerText(),'움직이기');
    await tap('[data-put]');
    assert.deepEqual((await saved()).home.fishCm,[...seed.fish.map(()=>null),9,11]);
    assert.deepEqual((await saved()).home.fish,[...seed.fish,'swiri','swiri']);
    assert.equal((await saved()).flags.tank_fish,1);
    assert.equal(await p.locator('.habitatView [data-put]').isVisible(),false);
    assert.deepEqual((await p.locator('.habRow [data-pick]').allTextContents()).slice(0,2),['쉬리 · 11 cm','쉬리 · 9 cm']);
    const center=await p.evaluate(()=>{
      const obj=ENGINE.E.camLook.scene.getObjectByName('resident-swiri');
      return ENGINE.worldToScreen(...obj.position.toArray());
    });
    await p.touchscreen.tap(center.x,center.y);
    await p.waitForSelector('.habNote strong');
    const yaw=()=>p.evaluate(()=>ENGINE.E.camLook.scene.getObjectByName('resident-swiri').rotation.y);
    const oldYaw=await yaw();
    await p.mouse.move(400,200);await p.mouse.down();await p.mouse.move(505,215);await p.mouse.up();
    await p.waitForFunction(y=>Math.abs(ENGINE.E.camLook.scene.getObjectByName('resident-swiri').rotation.y-y)>.7,oldYaw);
    await p.keyboard.press('Escape');
    await tap('[data-step="-1"]');
    assert.equal(await p.locator('.habRow [data-pick]').count(),seed.fish.length-6);
    await close();
    console.log('어항 터치 이동, 옛 기록, 길이 두 개, 이전 쪽 통과');
    await visit('bugbox');
    await tap('[data-put]');
    assert.deepEqual((await saved()).home.bugs,[...seed.bugs,'beetle_f']);
    assert.equal((await saved()).flags.box_bug,1);
    assert.deepEqual((await saved()).bag,[{k:'plush',id:'bau'}]);
    const scan=async ids=>{
      const names=[];
      for(let n=0;n<ids.length;n+=4){
        if(n)await tap('[data-step="1"]');
        const page=await p.locator('.habRow [data-pick]').allTextContents();
        for(let i=0;i<page.length;i++){
          await tap('[data-pick="'+i+'"]');
          assert.equal(await p.locator('.habNote strong').innerText(),page[i]);
          assert.ok((await p.locator('.habNote p').innerText()).length);
          await tap('[data-all]');
        }
        names.push(...page);
      }
      assert.equal(names.length,ids.length);
    };
    await scan([...seed.bugs,'beetle_f']);
    await close();
    await start();
    await visit('tank');
    await scan([...seed.fish,'swiri','swiri']);
    await close();
    await p.evaluate(()=>{const s=GAME_API.S;s.home.fish=[];s.home.bugs=[];});
    for(const id of ['tank','bugbox']){
      await visit(id);
      assert.equal(await p.locator('.habRow [data-pick]').count(),0);
      assert.match(await p.locator('.habNote').innerText(),/가방/);
      await close();
    }
    assert.deepEqual(await p.evaluate(k=>[localStorage.getItem(k),localStorage.getItem(k+':p3')],key),seed.other);
    assert.deepEqual(errors,[]);
    console.log('전체 물고기',seed.fish.length,'종, 곤충',seed.bugs.length,'종·암수, 재실행, 빈 통, 다른 두 칸 유지 통과');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

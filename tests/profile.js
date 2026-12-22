// GAME_URL=http://127.0.0.1:8765 node tests/profile.js
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
(async () => {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const p = await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    const tap=selector=>p.locator(selector).tap();
    const spots=()=>p.evaluate(()=>ENGINE.E.scene.children.filter(o=>o.name==='복주머니').map(o=>[o.position.x,o.position.z]));
    await p.goto(url+'/index.html?lowgfx');
    await p.waitForSelector('#bNew');
    await p.evaluate(async()=>{
      Object.assign(__game.S,{name:'다온',gender:'girl',lv:3,xp:16,diff:'normal',energy:50,
        flags:{p_done:1,'tr:intro':1},learned:['一','十'],deck:['一','十']});
      MODELS.setHeroGender('girl');
      await __game.enterArea('gp','start',[41,-3.2]);
    });
    await tap('#hMenu');
    await tap('#hSelf');
    assert.match(await p.textContent('.profile h3'),/Lv 3 다온/);
    assert.match(await p.textContent('.kitStats'),/65 \/ 76/);
    await tap('nav [data-tab="weapons"]');
    assert(await p.isDisabled('[data-equip="spring"]'));
    await tap('[data-close]');
    const locations=await spots();
    assert.equal(locations.length,6);
    for(let i=0;i<3;i++){
      await p.evaluate(([x,z])=>ENGINE.E.hero.position.set(x,0,z),locations[i]);
      await p.waitForFunction(n=>Object.keys(__game.S.gear.found).length===n,i+1);
    }
    await p.evaluate(()=>GAME_API.refreshArea());
    assert.equal((await spots()).length,3);
    await p.keyboard.press('i');
    await tap('nav [data-tab="weapons"]');
    await tap('[data-equip="spring"]');
    await tap('nav [data-tab="pocket"]');
    await tap('[data-use="rice"]');
    await p.keyboard.press('Escape');
    await p.reload();
    await p.waitForSelector('#bCont');
    assert.deepEqual(await p.evaluate(()=>[__game.S.gear.weapon,__game.S.energy,__game.S.gear.stock]),['spring',75,{ink:1,peach:1,rice:0}]);
    await tap('#bCont');
    await p.waitForSelector('#hud');
    await p.waitForFunction(()=>ENGINE.mode==='explore' && !ENGINE.E.frozen);
    assert.equal((await spots()).length,3);
    await p.evaluate(()=>{__game.run([['battle',{id:'trial',enemies:['inkblob']}]])});
    await p.waitForSelector('#battlePocket:enabled');
    assert.equal(await p.textContent('#inkCount'),'5/10');
    await tap('#battlePocket');
    await tap('[data-use="ink"]');
    assert.equal(await p.textContent('#inkCount'),'8/10');
    assert(await p.isDisabled('#battlePocket'));
    assert(await p.isEnabled('#cards [data-c="十"]'));
    assert.deepEqual(errors,[]);
    console.log('내 정보·복주머니·착용·재접속·전투 아이템 통과');
  } finally {await browser.close();}
})();

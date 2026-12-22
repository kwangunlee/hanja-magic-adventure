// GAME_URL=http://127.0.0.1:8765 node tests/recovery.js
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
(async () => {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const errors=[];
    const p = await browser.newPage({viewport:{width:844,height:390}});
    p.on('pageerror',e=>errors.push(e.message));
    const go = async (state, auto) => {
      await p.goto(url + '/index.html?lowgfx' + (auto ? '&autotest' : ''));
      await p.waitForSelector('#bNew');
      await p.evaluate(s=>localStorage.setItem('hanja-adventure-2', JSON.stringify(s)), state);
      await p.reload();
      await p.click('#bCont');
    };
    const base={v:2, diff:'normal', flags:{'tr:intro':1}, learned:['一'], deck:['一'], area:'gp', pos:[41,-3.2], xp:8};
    for (const flags of [{}, {p_rain:1}, {p_rain:1,p_win:1}]) {
      await go({...base,flags:{...base.flags,...flags}},true);
      await p.waitForFunction(()=>__game.S.flags.p_done && !__game.depth,null,{timeout:60000});
      const s=await p.evaluate(()=>__game.S);
      assert.deepEqual(s.learned,['一','大']);
      assert.ok(s.flags.p_win);
      if(flags.p_win) assert.equal(s.xp,8);
      console.log('도입 복구',flags,s.xp);
    }
    await go({...base,flags:{...base.flags,p_done:1},learned:['一','十','敎'],deck:['十']},false);
    await p.waitForFunction(()=>ENGINE.mode==='explore' && ENGINE.E.hero && !__game.depth);
    await p.waitForTimeout(900);
    const review = await p.evaluate(()=>{
      const s=__game.S;
      LeafBook.exam(s,[{ch:'一十'},{ch:'敎外'}]);
      LeafBook.record(s,'一',0);
      __game.openBook();
      return [...document.querySelectorAll('[data-review]')].map(x=>x.textContent);
    });
    assert.deepEqual(review.sort(),['十쓰기','敎읽기'].sort());
    await p.click('#bkX');
    await p.evaluate(()=>{__game.run([['battle',{id:'test',enemies:['inkblob']}]])});
    await p.waitForSelector('.card[data-c="一"]:enabled');
    assert.equal(await p.locator('.card[data-c="十"]').isDisabled(),true);
    assert.deepEqual(await p.evaluate(()=>__game.S.deck),['十']);
    await p.click('.card[data-c="一"]');
    await p.waitForSelector('#pad svg');
    const {x,y,width,height}=await p.locator('#pad svg').boundingBox();
    await p.waitForTimeout(450);
    await p.mouse.move(x+width*.16,y+height*.54);
    await p.mouse.down();
    await p.mouse.move(x+width*.85,y+height*.48,{steps:20});
    await p.mouse.up();
    await p.waitForSelector('#pad',{state:'detached',timeout:18000});
    await p.waitForFunction(()=>!document.querySelector('#cards .card[data-c="十"]')?.disabled && document.querySelector('#cards .card[data-c="十"]'));
    assert.deepEqual(await p.evaluate(()=>__game.S.deck),['十']);
    assert.deepEqual(errors,[]);
    console.log('복습·기본 주문·실제 한 획·먹물 회복 통과');
  } finally { await browser.close(); }
})();

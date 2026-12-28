// 자동 성공 모드를 쓰지 않고 실제 입력으로 두 놀이와 저장을 확인한다.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(90000);
    const tap = selector => p.locator(selector).tap();
    const state = name => p.waitForSelector('.playStage canvas[data-state="'+name+'"]');
    const spot = (type,machine='m1') => p.evaluate(([type,machine])=>{
      window.playing=LIFE.interact({kind:'spot',data:{type,place:'gp',machine}});
    },[type,machine]);
    const steer=(x,z)=>p.evaluate(([x,z])=>{
      for(const [code,n] of [[x>0?'ArrowRight':'ArrowLeft',Math.abs(x)],[z>0?'ArrowDown':'ArrowUp',Math.abs(z)]]){
        for(let i=0;i<n;i++)for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code}));
      }
    },[x,z]);
    const saved = () => p.evaluate(()=>JSON.parse(localStorage.getItem(window.ADVENTURE_PREVIEW?'hanja-preview-95':'hanja-adventure-2')));
    async function answer(id,coins){
      await p.waitForSelector('.toyTicket');
      const pending=await saved();
      assert.equal(pending.plushTicket.id,id);
      assert.equal(pending.coins,coins);
      assert.ok(!pending.caught['p:'+id]);
      const meaning=await p.evaluate(t=>PLUSH_WORDS.entry(t.id,t.word)[2],pending.plushTicket);
      await p.locator('[data-meaning]').filter({hasText:meaning}).tap();
      await p.waitForSelector('.prizeCard');
      assert.equal((await saved()).plushTicket,undefined);
      await p.waitForTimeout(420);
    }
    await p.goto((process.env.GAME_URL || 'http://127.0.0.1:8765')+'/index.html?lowgfx');
    await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      Object.assign(__game.S,{flags:{p_done:1,got_rod:1,got_bag:1},learned:['一'],deck:['一'],coins:5});
      LIFE.ensure();document.querySelector('#title').hidden=true;GAME_API.save();
    });
    await spot('claw');await state('aim');
    // 원격 브라우저의 왕복 지연에 관계없이 lift의 첫 프레임에 취소를 보낸다.
    await p.evaluate(()=>{
      const cv=document.querySelector('.playStage canvas'),exit=document.querySelector('[data-x]');
      const observer=new MutationObserver(()=>{
        if(cv.dataset.state!=='lift')return;
        observer.disconnect();
        exit.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'touch',button:0}));
      });
      observer.observe(cv,{attributeFilter:['data-state']});
    });
    await tap('[data-b]');
    await p.waitForSelector('.playStage',{state:'detached'});
    assert.equal(await p.locator('.prizeCard').count(),0);
    assert.equal((await saved()).coins,5);
    assert.deepEqual((await saved()).bag,[]);
    await spot('claw');await state('aim');
    const r=await p.locator('.playStage canvas').boundingBox();
    await p.touchscreen.tap(r.x+r.width*.47,r.y+r.height*.55);
    await tap('[data-b]');await state('lift');await state('aim');
    assert.match(await p.locator('.playPrompt').innerText(),/빈손/);
    assert.equal((await saved()).coins,5);
    await steer(-1,5);await tap('[data-b]');await state('lift');await state('aim');
    assert.match(await p.locator('.playPrompt').innerText(),/미끄러/);
    await tap('[data-view]');await steer(-3,0);
    await tap('[data-b]');await answer('bulssi',5);
    const first=await saved();
    assert.equal(first.coins,3);
    assert.deepEqual(first.bag,[{k:'plush',id:'bulssi'}]);
    assert.equal(first.caught['p:bulssi'],1);
    await tap('[data-again]');await state('aim');await p.keyboard.press('Escape');
    await p.reload();await p.waitForSelector('#bNew');
    assert.deepEqual(await p.evaluate(()=>__game.S.bag),first.bag);
    await p.evaluate(()=>{document.querySelector('#title').hidden=true});
    await p.evaluate(()=>{
      document.querySelector('#title').hidden=true;
      const fish=PLAY.fish;
      PLAY.fish=place=>fish(place,()=>({id:'catfish',cm:47}));
    });
    await spot('fish');await state('idle');await tap('[data-b]');
    await state('bite');await state('lost');
    assert.equal((await saved()).bag.length,1);
    await tap('[data-b]');await state('idle');
    // 같은 프레임에서 안내에 응답해 원격 브라우저 속도에 의존하지 않는다.
    const reel=async balance=>{
      await p.evaluate(balance=>{
        let held=false;
        const cv=document.querySelector('.angling canvas'),info=document.querySelector('.reelInfo');
        function input(){
          const state=cv.dataset.state;
          const press=state==='bite'||(state==='reel'&&(!balance||!info.classList.contains('danger')));
          if(held!==press){
            held=press;window.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code:'Space'}));
          }
          if(!['jump','lost'].includes(state))requestAnimationFrame(input);
        }
        requestAnimationFrame(input);
      },balance);
      await tap('[data-b]');
    };
    await reel(false);await state('lost');
    assert.match(await p.locator('.playPrompt').innerText(),/끊겼/);
    assert.equal((await saved()).bag.length,1);
    await tap('[data-b]');await state('idle');
    await reel(true);await state('jump');
    await p.waitForSelector('.prizeCard');
    const f=await saved(),fish=f.bag[1];
    assert.equal(fish.k,'fish');assert.equal(f.caught['f:'+fish.id],fish.cm);
    assert.equal(f.coins,3);
    await tap('[data-again]');await state('idle');await tap('[data-x]');
    await p.setViewportSize({width:390,height:844});
    await spot('claw','m3');await state('aim');await steer(-12,-4);await tap('[data-b]');await answer('inkblob',3);
    assert.equal(await p.locator('[data-again]').count(),0);
    assert.equal((await saved()).coins,0);assert.equal((await saved()).bag[2].id,'inkblob');
    await tap('[data-v]');await spot('claw','m2');await state('aim');
    assert(await p.locator('[data-b]').isDisabled());await tap('[data-x]');
    await p.setViewportSize({width:844,height:390});
    await p.evaluate(()=>{
      const s=__game.S;s.coins=5;
      while(s.bag.length<11)s.bag.push({k:'plush',id:'butdol'});
    });
    await spot('claw','m2');await state('aim');
    await steer(-4,5);await p.keyboard.press('Space');
    await answer('hwiri',5);
    assert.equal(await p.locator('[data-again]').count(),0);
    assert.equal((await saved()).bag[11].id,'hwiri');
    await tap('[data-v]');
    await p.evaluate(()=>{
      const s=__game.S;s.area='home';
      ENGINE.loadArea(__game.PK.areas.home,s,'start');
    });
    await spot('deco');
    await p.selectOption('[data-slot=s1]','bulssi');await tap('[data-ok]');
    assert(await p.evaluate(()=>!!ENGINE.E.scene.getObjectByName('plush_bulssi')));
    assert.equal((await saved()).home.slots.s1,'bulssi');
    await spot('tank');await tap('[data-put]');
    assert.deepEqual((await saved()).home.fish,[fish.id]);
    assert.deepEqual((await saved()).bag,[]);
    assert.equal(await p.evaluate(()=>ENGINE.E.playingMini),false);
    assert.deepEqual(errors,[]);
    console.log('입질 재시도·감기·뽑기·취소·가방·저장·장식·어항 통과');
  } finally { await browser.close(); }
})();

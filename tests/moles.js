// 캐치팡팡 실제 입장과 한 판, 보상 저장, 재도전과 중단. 개인 저장과 분리한 임시 브라우저.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(100000);
    await p.addInitScript(()=>{window.ADVENTURE_PREVIEW=true;});
    const url=(process.env.GAME_URL||'http://127.0.0.1:8765')+'/index.html?lowgfx';
    await p.goto(url);
    await p.waitForSelector('#bNew');
    const key='hanja-preview-95';
    await p.evaluate(k=>{
      const s=LIFE.ensure();
      Object.assign(s,{area:'arcade',pos:[6.5,-1.9],name:'봄',day:2,weekShown:2,time:620,coins:1,
        flags:{p_done:1,'tr:intro':1,'en:arcade_first':1,got_bag:1,arcade_visit:1},bag:[{k:'fish',id:'pirami',cm:12}]});
      localStorage.setItem(k+':cur','2');
      localStorage.setItem(k+':p2',JSON.stringify(s));
      localStorage.setItem(k,'다른 주인공');localStorage.setItem(k+':p3','세 번째 칸');
    },key);
    const enter=async()=>{
      await p.reload({waitUntil:'domcontentloaded'});await p.click('#bCont');
      await p.waitForFunction(()=>ENGINE.E.area?.id==='arcade'&&!ENGINE.E.frozen);
      await p.waitForTimeout(1000);
    };
    const tap=q=>p.locator('.burrow '+q).first().tap();
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+':p2')),key);
    const state=s=>p.waitForSelector('.burrow canvas[data-state="'+s+'"]');
    const play=async()=>{
      const target=await p.evaluate(()=>{
        const e=ENGINE.E.ents.find(e=>e.id==='moles');
        if(!e?.tapLabel)throw Error('기계가 없어요');
        return ENGINE.worldToScreen(...e.tapLabel.getWorldPosition(new THREE.Vector3()).toArray());
      });
      await p.touchscreen.tap(target.x,target.y);
      await state('ready');
    };
    await enter();
    assert.equal(await p.evaluate(()=>ENGINE.E.ents.filter(e=>e.data?.type==='claw').length),6);
    await play();
    await tap('[data-b]');await state('playing');
    await tap('[data-b]');await state('pause');
    const clock=()=>p.locator('.burrow [data-time]').textContent();
    const paused=await clock();await p.waitForTimeout(1300);
    assert.equal(await clock(),paused);
    await p.evaluate(()=>{
      // 같은 구멍을 연달아 눌러도 한 번만 득점해야 한다.
      // 직전 두더지를 바로 잡아도 같은 프레임에 다른 두 구멍에서 올라와야 한다.
      window.doubleHits=window.pairs=window.badPair=0;
      const watch=new MutationObserver(records=>{
        const fresh=records.filter(r=>r.target.dataset.up).map(r=>r.target);
        if(fresh.length<2)return;
        window.pairs++;
        const score=()=>Number.parseInt(document.querySelector('[data-score]').textContent);
        if(new Set(fresh).size!==2||fresh.filter(b=>b.dataset.up==='gold').length>1)window.badPair++;
        for(const b of fresh){
          const before=score();
          b.click();
          if(score()-before<(b.dataset.up==='gold'?20:10))window.badPair++;
          const after=score();b.click();if(after!==score())window.doubleHits++;
        }
      });
      watch.observe(document.querySelector('.burrowHits'),{subtree:true,attributes:true,attributeFilter:['data-up']});
      const id=setInterval(()=>{
        const card=document.querySelector('.burrow canvas');
        if(!card||card.dataset.state==='result'){watch.disconnect();clearInterval(id);return;}
        const b=document.querySelector('.moleSlot[data-up="normal"],.moleSlot[data-up="gold"]');
        if(!b)return;
        b.click();
        const score=document.querySelector('[data-score]').textContent;
        b.click();
        if(score!==document.querySelector('[data-score]').textContent)window.doubleHits++;
      },80);
    });
    await tap('[data-b]');await state('playing');
    await state('result');
    assert.equal(await p.evaluate(()=>window.doubleHits),0);
    assert.equal(await p.evaluate(()=>window.badPair),0);
    const pairs=await p.evaluate(()=>window.pairs);
    assert.ok(pairs>=2,'두 마리 동시 등장 '+pairs+'번');
    console.log('같은 프레임 두 마리 등장과 양쪽 득점',pairs,'번');
    const snapshot=await saved();
    assert.ok(snapshot.moles.best[0]>=150);
    assert.equal(snapshot.coins,4);assert.equal(snapshot.moles.paid,3);
    assert.deepEqual(snapshot.bag,[{k:'fish',id:'pirami',cm:12}]);
    const action=()=>p.locator('.burrow [data-b]').innerText();
    assert.equal(await action(),'2판 시작');
    assert.match(await p.locator('.burrowCard').innerText(),/1판 만점/);
    await tap('[data-speed]');assert.equal(await action(),'1판 시작');
    await tap('[data-speed]');await tap('[data-speed]');
    assert.equal(await action(),'2판 시작');
    await tap('[data-b]');await state('playing');
    assert.match(await p.locator('.burrow .playPrompt').innerText(),/^2판/);
    // 놓친 판은 다음 판으로 건너뛰지 않고 같은 판을 다시 할 수 있다.
    await state('result');assert.equal(await action(),'2판 재도전');
    assert.deepEqual((await saved()).moles,snapshot.moles);
    await tap('[data-b]');await state('playing');
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!ENGINE.E.playingMini&&!ENGINE.E.frozen);
    assert.deepEqual((await saved()).moles,snapshot.moles);
    await enter();await play();
    assert.match(await p.locator('.burrow .playPrompt').innerText(),new RegExp(snapshot.moles.best[0]+'점'));
    await tap('[data-x]');
    await p.waitForFunction(()=>!ENGINE.E.playingMini&&!ENGINE.E.frozen&&document.querySelector("#ov").hidden);
    assert.deepEqual(await p.evaluate(k=>[localStorage.getItem(k),localStorage.getItem(k+':p3')],key),['다른 주인공','세 번째 칸']);
    assert.deepEqual(errors,[]);
    console.log('PASS 기계 터치·정지·재개·중복 득점 방지·동전·재도전 중단·기록 복원·가방·세 칸',snapshot.moles);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

// BROWSER=webkit node tests/plush-words.js preview.html
// 집게 성공을 고정해서 복구와 보상 순서를 반복한다. 집게 조작은 playroom.js, field-guide.js에서 검사한다.
const assert=require('node:assert/strict'),pw=require('playwright'),fs=require('node:fs');
const kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader','--disable-gpu-compositing']});
  try{
    const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
    const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    p.setDefaultTimeout(60000);
    const html=fs.readFileSync(process.argv[2],'utf8');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort());
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95')));
    const url='https://game.test/?lowgfx';
    const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+name+'.png'})};
    await p.goto(url+'&play=claw&sample=bulssi');
    await p.waitForSelector('.toyTicket');
    assert.equal(await saved(),null);
    assert.deepEqual(await p.evaluate(()=>{
      const w=PLUSH_WORDS, ids=new Set(Object.values(LIFE_DATA.MACHINES).flatMap(m=>m.set)), words=new Set();
      for(const id of ids){
        const s={};
        for(let i=0;i<3;i++){
          const key=w.pick(s,id), [word,name,meaning,scene]=w.entry(id,key);
          if(!scene||!meaning||[...word].map(h=>w.reading(h).split(' ').at(-1)).join('')!==name)throw Error(word);
          words.add(key);w.remember(s,key);
        }
        if(new Set(w.stories[id].map(r=>r[2])).size!==3)throw Error(id);
      }
      return [ids.size,words.size,w.pick({learned:['火','力']},'bulssi'),w.pick({sjStudy:{地:1}},'milkseal')];
    }),[19,57,'火力','地上']);
    await p.locator('[data-meaning]').filter({hasText:'용암'}).tap();
    await p.waitForSelector('.prizeCard');assert.equal(await saved(),null);
    console.log(kind,'PASS 인형 19종, 독음·순환 57개, 배운 글자 우선, 체험 무저장');
    await p.goto(url);await p.waitForSelector('#bNew');
    const prepare=()=>p.evaluate(()=>{
      Object.assign(GAME_API.S,{area:'arcade',name:'다온',flags:{p_done:1,got_bag:1,'tr:intro':1,'en:arcade_first':1},coins:9,learned:['一','火','力'],deck:['一']});
      LIFE.ensure();GAME_API.save();
    });
    await prepare();
    const win=async()=>{
      await p.evaluate(()=>{
        PLAY.claw=async()=> 'bulssi';
        window.attempt=LIFE.interact({kind:'spot',data:{type:'claw',machine:'m1'}});
      });
      await p.waitForSelector('.toyTicket');
    };
    await win();
    const t=(await saved()).plushTicket;
    assert.deepEqual(t,{mid:'m1',id:'bulssi',word:'火力'});
    await p.keyboard.press('Escape');await p.touchscreen.tap(3,4);
    await p.locator('[data-meaning]').filter({hasText:'용암'}).tap();
    await p.locator('[data-meaning]').filter({hasText:'불에서'}).tap();
    await p.waitForSelector('[data-meaning].guided');
    const pending=await saved();
    assert.equal(pending.coins,9);assert.deepEqual(pending.bag,[]);
    assert.ok(!pending.caught['p:bulssi']&&!pending.plushWords&&!pending.flags.won_plush);
    await shot('hint');
    await p.reload();await p.locator('#bCont').tap();await p.waitForSelector('.toyTicket');
    assert.deepEqual((await saved()).plushTicket,t);
    assert.equal(await p.locator('.toySound b').textContent(),'화력');
    await shot('restored');
    await p.evaluate(()=>{
      const btn=[...document.querySelectorAll('[data-meaning]')].find(el=>el.textContent.includes('불이 내는 힘'));
      btn.click();btn.click();
    });
    await p.waitForSelector('.prizeCard');
    const first=await saved();
    assert.equal(first.coins,7);assert.deepEqual(first.bag,[{k:'plush',id:'bulssi'}]);
    assert.deepEqual(first.plushWords,{火力:1});assert.equal(first.caught['p:bulssi'],1);
    assert.ok(!first.plushTicket&&first.flags.won_plush);
    assert.deepEqual(first.learned,['一','火','力']);
    await p.waitForTimeout(450);await shot('success');
    await p.locator('.prizeCard [data-v]').tap();
    console.log(kind,'PASS 오답·닫기 시도, 새로고침, 정답 두 번 눌러도 지급과 결제 한 번');
    for(const [key,meaning] of [['火山','용암'],['火光','불에서']]){
      await win();
      assert.equal((await saved()).plushTicket.word,key);
      await p.locator('[data-meaning]').filter({hasText:meaning}).tap();
      await p.waitForSelector('.prizeCard');await p.waitForTimeout(450);
      await p.locator('.prizeCard [data-v]').tap();
      await p.evaluate(()=>window.attempt);
    }
    await p.evaluate(()=>LIFE.openBag('dex'));
    await p.locator('.toyNotebook summary').tap();
    await p.waitForSelector('.toyNotebook img');await shot('notebook');
    assert.equal(await p.locator('.toyNotebook .toyHanja').count(),3);
    assert.equal((await saved()).coins,3);
    assert.equal((await saved()).caught['p:bulssi'],3);
    assert.deepEqual(errors,[]);
    console.log(kind,'PASS 반복 획득, 낱말장과 본편 한자 분리');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

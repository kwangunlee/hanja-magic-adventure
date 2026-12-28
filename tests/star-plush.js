// BROWSER=webkit node tests/star-plush.js before.html after.html
// 같은 브라우저의 이전 저장으로 시작한다. 테스트 모드 없이 키로 집게를 움직인다.
const assert=require('node:assert/strict'),pw=require('playwright'),fs=require('node:fs');
const kind=process.env.BROWSER||'chromium';
(async()=>{
 const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader','--disable-gpu-compositing']});
 try{
  const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(90000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const url='https://game.test/?lowgfx&v=';
  await p.route('**/*',r=>{
    if(!r.request().isNavigationRequest())return r.abort();
    let body=fs.readFileSync(process.argv[r.request().url().endsWith('old')?2:3],'utf8');
    if(process.env.NO_FRAMES)body=body.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
      .replace('renderer.render(scene,cam);','if(frames===1)renderer.render(scene,cam);');
    return r.fulfill({body,contentType:'text/html'});
  });
  const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+name+'.png',scale:'css'})};
  const tap=q=>p.locator(q).tap(), act=k=>tap('[data-do="'+k+'"]');
  const saved=(slot=1)=>p.evaluate(i=>JSON.parse(localStorage.getItem('hanja-preview-95'+(i===1?'':':p'+i))),slot);
  const state=k=>p.waitForSelector('.machine canvas[data-state="'+k+'"]');
  const steer=(x,z)=>p.evaluate(([x,z])=>{
   for(const [code,n] of [[x>0?'ArrowRight':'ArrowLeft',Math.abs(x)],[z>0?'ArrowDown':'ArrowUp',Math.abs(z)]])
    for(let i=0;i<n;i++)for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code}));
  },[x,z]);
  const enter=async()=>{
   await p.evaluate(()=>{window.result=LIFE.interact({kind:'spot',data:{type:'claw',machine:'star'}})});
   await state('aim');
  };
  const claim=async(slot=1)=>{
   await p.waitForSelector('.toyTicket');
   const t=(await saved(slot)).plushTicket;
   const meaning=await p.evaluate(t=>PLUSH_WORDS.entry(t.id,t.word)[2],t);
   await p.locator('[data-meaning]').filter({hasText:meaning}).tap();
   await p.waitForSelector('.starPrize');await p.waitForTimeout(450);
  };
  await p.goto(url+'old');await p.waitForSelector('#bNew');
  await p.evaluate(()=>{
   const s=GAME_API.S;
   Object.assign(s,{area:'arcade',name:'나래',flags:{p_done:1,got_bag:1,'tr:intro':1,'en:arcade_first':1},coins:0,learned:['一'],deck:['一'],
     caught:{'p:otter':1,'p:bulssi':6,'p:calico':3},home:{plush:['otter'],slots:{s1:'otter'}}});
   LIFE.ensure();GAME_API.save();
  });
  await p.goto(url+'new');await p.waitForSelector('#bNew');
  await p.evaluate(()=>{document.querySelector('#title').hidden=true});
  assert.deepEqual(await p.evaluate(()=>LIFE_DATA.starPass(GAME_API.S)),{passes:3,stars:0});
  assert.deepEqual(await p.evaluate(()=>LIFE_DATA.starPass({caught:{'p:otter':9,'p:iseul':2}})),{passes:0,stars:2});
  await enter();await p.waitForTimeout(850);await shot('machine');
  await tap('[data-b]');await state('lift');await state('aim');
  assert.ok(!(await saved()).plushTicket);await tap('[data-x]');
  await enter();await steer(0,5);await tap('[data-b]');await p.waitForSelector('.toyTicket');
  assert.equal((await saved()).plushTicket.id,'starotter');
  assert.equal((await saved()).bag.length,0);
  assert.equal(await p.evaluate(()=>LIFE_DATA.starPass(GAME_API.S).passes),3);
  await shot('quiz');
  console.log('PASS 이전 뽑기 소급, 빗나감, 재입장, 정답 전 별빛권 보존');
  await p.reload();await tap('#bCont');await claim();
  assert.equal(await p.evaluate(()=>LIFE_DATA.starPass(GAME_API.S).passes),2);
  await shot('prize');await tap('[data-send-otter]');await p.waitForSelector('[data-do=send]');await shot('confirm');
  await act('cancel');
  assert.equal((await saved()).bag[0].id,'starotter');
  assert.ok(!(await saved()).flags.otter_plush);
  await p.evaluate(()=>LIFE.openBag());await tap('.bag [data-i="0"]');await act('friends');await tap('[data-to=sudal]');
  await p.waitForSelector('[data-do=send]:enabled');
  await p.evaluate(()=>{const el=document.querySelector('[data-do=send]');el.click();el.click()});
  await p.waitForSelector('[data-do=done]');await shot('friend');
  const first=await saved();
  assert.deepEqual(first.bag,[]);assert.equal(first.coins,0);
  assert.equal(first.otter.heart,100);assert.equal(first.otter.lv,5);
  assert.deepEqual(first.plushGifts.sudal,{id:'starotter',count:1});
  for(let i=1;i<=5;i++)assert.equal(first.flags['fr'+i],1);
  for(const key of ['otter_photo','otter_done','fr2_told','fr4_told','otter_talk','otter_m1_done'])assert.ok(!first.flags[key]);
  assert.equal(first.caught['p:starotter'],1);assert.equal(first.home.slots.s1,'otter');
  await act('done');await tap('.bag [data-x]');
  assert.deepEqual(await p.evaluate(()=>{
    const e=ENGINE.E.ents.find(en=>en.data?.machine==='star'),h=ENGINE.E.hero.position;
    h.set(e.x,0,e.z);
    return [ENGINE.blocked(e.x,e.z),ENGINE.nearest()===e];
  }),[false,true]);
  console.log('PASS 문제 복구, 취소와 재선택, 중복 방지, 수달이 100점, 기존 이야기 및 장식 보존');
  await p.reload();await p.waitForSelector('#bNew');
  assert.deepEqual(await p.evaluate(()=>[OTTER.state().heart,OTTER.hearts(),BAG_ACTIONS.canGiftOtter(GAME_API.S,{k:'plush',id:'starotter'})]),[100,'♥♥♥♥♥',false]);
  await p.evaluate(()=>{document.querySelector('#title').hidden=true});
  for(const [x,id] of [[-12,'tanuki'],[11,'chipmunk']]){
   await enter();await steer(x,-4);await tap('[data-b]');await claim();
   assert.equal((await saved()).bag.at(-1).id,id);
   assert.equal(await p.locator('[data-send-otter]').count(),0);
   await tap('.starPrize [data-v]');
  }
  await enter();assert.ok(await p.locator('.machine [data-b]').isDisabled());
  await tap('[data-x]');assert.equal((await saved()).coins,0);
  await p.evaluate(()=>LIFE.openBag('dex'));await shot('dex');
  assert.match(await p.locator('.bag').innerText(),/별빛 희귀 인형\s*3\/3/);
  await tap('.bag [data-x]');
  // 다른 칸에서 획득 직후와 수달이 대화 양쪽으로 보내 본다.
  for(const slot of [2,3]){
    await p.evaluate(slot=>{
      const s=GAME_API.S;
      const item={k:'plush',id:'starotter'};
      const player={...s,flags:{p_done:1,got_bag:1,otter_photo:1,otter_done:1,'tr:intro':1,'en:arcade_first':1},
        caught:{'p:bulssi':3},bag:[],plushGifts:{},plushTicket:{mid:'star',id:'starotter',word:'友情'},
        otter:{heart:30,lv:2,day:{},trash:[]}};
      if(slot===3){delete player.plushTicket;player.bag=[item];player.caught['p:starotter']=1}
      localStorage.setItem('hanja-preview-95:p'+slot,JSON.stringify(player));
      localStorage.setItem('hanja-preview-95:cur',slot);
    },slot);
    await p.reload();await p.waitForSelector('#bCont');
    if(slot===2){
      await tap('#bCont');await claim(slot);await tap('[data-send-otter]');
    }else{
      await p.evaluate(()=>{window.otterDialog=OTTER.menu({})});
      await p.locator('#ov button').filter({hasText:'수달이 인형 선물하기'}).tap();
    }
    await act('send');await act('done');
    const s=await saved(slot);
    assert.equal(s.otter.heart,100);assert.equal(s.otter.lv,5);assert.equal(s.bag.length,0);
    assert.equal(s.plushGifts.sudal.count,1);
    assert.ok(!s.flags.otter_talk&&!s.flags.otter_m1_done);
  }
  assert.equal((await saved()).bag.length,2);
  console.log('PASS 금빛 기계 접근, 획득 직후와 수달이 메뉴에서 선물, 세 칸 분리');
  assert.deepEqual(errors,[]);console.log('PASS 수달이 최고 호감도 재접속, 너구리·다람쥐 뽑기, 잔여 0장');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

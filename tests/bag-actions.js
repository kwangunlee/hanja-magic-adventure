// node tests/bag-actions.js previous.html fixed.html · 이전판의 가득 찬 가방에서 한 개씩 처리한다.
const assert=require('node:assert/strict'),fs=require('node:fs');
const [prior,current]=process.argv.slice(2),kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await require('playwright')[kind].launch(kind==='webkit'?{}:{
    executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  try{
    const p=await b.newPage({viewport:{width:740,height:360},hasTouch:true,isMobile:true});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(65000);
    const url='http://127.0.0.1/hanja-magic-adventure-preview/?lowgfx&v=';
    await p.route('**/*',r=>{
      if(!r.request().isNavigationRequest())return r.abort();
      let body=fs.readFileSync(r.request().url().endsWith('prev')?prior:current,'utf8');
      if(process.env.NO_FRAMES)body=body.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
      return r.fulfill({contentType:'text/html',body});
    });
    const tap=q=>p.locator(q).tap(),pick=i=>tap('.bag [data-i="'+i+'"]'),act=k=>tap('[data-do="'+k+'"]');
    const shot=async k=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+k+'.png'})};
    const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95:p3')));
    await p.goto(url+'prev');await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=__game.S;
      Object.assign(s,{area:'gp',name:'봄',lv:5,coins:7,learned:['一','十'],flags:{p_done:1,'tr:intro':1,home_visit:1,got_bag:1},
        met:['hero','kong','kkaebi','butdol'],caught:{'p:bulssi':8,'b:ladybug':1,'f:pirami':13,'p:iseul':2},
        bag:[{k:'fish',id:'pirami',cm:13},{k:'bug',id:'ladybug'},...Array.from({length:10},(_,i)=>({k:'plush',id:i===1||i===4?'iseul':'bulssi'}))]});
      LIFE.ensure();GAME_API.save();
      localStorage.setItem('hanja-preview-95:p3',JSON.stringify(s));
      localStorage.setItem('hanja-preview-95:cur','3');
      localStorage.setItem('hanja-preview-95:p2','slot2');
      localStorage.setItem('hanja-adventure-2','family');
    });
    const original=await stored(),others=()=>p.evaluate(()=>['hanja-preview-95','hanja-preview-95:p2','hanja-adventure-2'].map(k=>localStorage.getItem(k)));
    const keep=await others();
    await p.goto(url+'new');await tap('#bCont');await p.waitForSelector('#stick');
    if(!await p.locator('#hBag').isVisible())await tap('#hMenu');
    await tap('#hBag');await p.waitForSelector('.bag');
    assert.equal(await p.locator('.bag button.icell').count(),12);
    await pick(2);await shot('gift');await act('discard');await act('back');await act('cancel');
    assert.deepEqual((await stored()).bag,original.bag);
    await pick(3);await act('friends');await shot('friends');
    assert.equal(await p.locator('[data-to=hero],[data-to=elder]').count(),0);
    await tap('[data-to=kong]');await act('friends');await tap('[data-to=kkaebi]');await shot('confirm');
    assert.deepEqual((await stored()).bag,original.bag);
    await act('send');await shot('sent');await act('done');
    const after=await stored();
    assert.deepEqual(after.plushGifts,{kkaebi:{id:'iseul',count:1}});
    assert.deepEqual(after.bag,original.bag.filter((_,i)=>i!==3));
    console.log('가득 찬 가방, 취소·대상 변경·인형 한 개만 선물 통과');
    await pick(2);await act('discard');await act('drop');
    assert.equal((await stored()).bag.length,10);
    for(let i=1;i<=2;i++){
      await pick(2);await act('friends');await tap('[data-to=sib]');await act('send');await act('done');
      const r=await stored();
      assert.equal(r.coins,10);assert.equal(r.plushGifts.sib.count,i);assert.equal(r.home.slots.s6,'bulssi');
      assert.equal(r.home.plush.length,1);
    }
    for(let i=0;i<2;i++){await pick(0);await act('release')}
    await p.reload();await p.waitForSelector('#bCont');
    const saved=await p.evaluate(()=>__game.S);
    assert.equal(saved.bag.length,6);assert.deepEqual(saved.caught,original.caught);
    assert.deepEqual(saved.plushGifts.kkaebi,after.plushGifts.kkaebi);assert.equal(saved.flags.gift_sib,1);
    assert.deepEqual(await others(),keep);assert.deepEqual(errors,[]);
    console.log('버리기·동생 첫 선물 한 번·놓아주기·도감 유지·재접속·저장 격리 통과');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

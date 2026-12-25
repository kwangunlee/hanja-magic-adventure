// node tests/bakery.js previous.html preview.html · 실제 임시 브라우저에서만 사용한다.
const assert=require('node:assert/strict'),fs=require('node:fs');
const [prior,current]=process.argv.slice(2),kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await require('playwright')[kind].launch(kind==='webkit'?{}:{
    executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  try{
    const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    p.setDefaultTimeout(70000);
    const url='http://127.0.0.1/hanja-magic-adventure-preview/index.html?lowgfx';
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({
      contentType:'text/html',body:fs.readFileSync(r.request().url().endsWith('old')?prior:current)}):r.abort());
    const button=k=>p.locator('[data-bk="'+k+'"]'),tap=k=>button(k).tap();
    const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95:p3')));
    const others=()=>p.evaluate(()=>['hanja-preview-95','hanja-preview-95:p2','hanja-preview-95:cur','hanja-adventure-2'].map(k=>localStorage.getItem(k)));
    const snap=async name=>{if(process.env.SHOTS)await p.waitForTimeout(350);if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+name+'.png'})};
    const phase=n=>p.waitForSelector('.bkShop[data-phase="'+n+'"]');
    const canvas=p.locator('.bkCanvas');
    async function fill(list){
      for(let i=0;i<3;i++)for(let j=0;j<list[i];j++)await tap('add'+i);
      await tap('mix');await phase('mix');
    }
    async function mix(){
      const b=await canvas.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2,r=b.height*.2;
      await p.mouse.move(x+r,y);await p.mouse.down();
      for(let i=1;i<=36;i++)await p.mouse.move(x+r*Math.cos(i*.4),y+r*Math.sin(i*.4));
      await p.mouse.up();
      assert.equal(await p.locator('.bkMix b').textContent(),'100%');
      await tap('oven');await phase('bake');
    }
    async function heat(){
      const rect=await button('heat').boundingBox();
      await p.mouse.move(rect.x+22,rect.y+22);await p.mouse.down();
    }
    async function bake(){
      await heat();
      await p.waitForSelector('.bkNow');await p.mouse.up();
      await tap('take');
      const next=await p.locator('.bkShop').getAttribute('data-phase');
      if(next!=='decor')console.log('화덕 상태',await p.locator('.bkUi').innerText());
      assert.equal(next,'decor');
    }
    async function fruit(i,count,from=0){
      await tap('pick'+i);
      const b=await canvas.boundingBox();
      const unit=Math.min(b.width/5.22,b.height/4.82);
      for(let j=from;j<from+count;j++){
        const a=j*Math.PI/3;
        await p.touchscreen.tap(b.x+b.width/2+Math.cos(a)*unit*.88,b.y+b.height/2+(Math.sin(a)*.71-.38)*unit);
      }
    }
    async function paint(ring=false){
      await tap('pen');await phase('decor');await tap(ring?'ink2':'ink1');
      const b=await canvas.boundingBox(),unit=Math.min(b.width,b.height)/4.64;
      const xy=(x,z)=>[b.x+b.width/2+x*unit,b.y+b.height/2+(z*.969-.01)*unit];
      await p.touchscreen.tap(...xy(.77,0));
      await tap('erase');
      assert.equal(await button('erase').isDisabled(),true);
      const pts=ring?Array.from({length:34},(_,i)=>[1.12*Math.cos(i*.19),1.12*Math.sin(i*.19)]):
        Array.from({length:41},(_,i)=>{
          const t=i*Math.PI/20;
          return [Math.sin(t)**3*.72,.18-.048*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))];
        });
      await p.mouse.move(...xy(...pts[0]));await p.mouse.down();
      for(const coord of pts.slice(1))await p.mouse.move(...xy(...coord));
      await p.mouse.up();
      await snap(ring?'inkRing':'inkHeart');
      await tap('toppings');await phase('decor');
    }

    await p.goto(url+'&old');await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=__game.S;
      Object.assign(s,{area:'gp',name:'하늘',gender:'girl',lv:6,day:4,coins:19,learned:['一','火','水'],party:['bulssi','iseul','kkaebi'],
        met:['kong','kkaebi','bulssi'],flags:{p_done:1,c1done:1,c2done:1,c3done:1,'en:back_c1':1,'en:back_c2':1,'en:back_c3':1,portal_fire:1,sprout1:1,got_bag:1,'tr:intro':1},
        bag:[{k:'plush',id:'bulssi'}],plushGifts:{kkaebi:{id:'iseul',count:1}},kkaebiNight:{step:9,won:true},time:650});
      LIFE.ensure();GAME_API.save();
      localStorage.setItem('hanja-preview-95:p2',JSON.stringify({...s,name:'구름'}));
      localStorage.setItem('hanja-preview-95:p3',JSON.stringify({...s,name:'달빛',pos:[10,-3]}));
      localStorage.setItem('hanja-preview-95:cur','3');
      localStorage.setItem('hanja-adventure-2','family');
    });
    const keep=await others(),old=await state();
    if(!process.env.TRIAL_ONLY){
      await p.goto(url);await p.locator('#bCont').tap();console.log('resumed');
      await p.waitForFunction(()=>ENGINE.E.area?.id==='gp'&&!ENGINE.E.frozen&&ENGINE.R.info.render.calls>0);
      console.log('gp loaded');
      if(!await p.locator('#hPeople').isVisible())await p.locator('#hMenu').tap();
      await p.locator('#hPeople').tap();console.log('friends');await p.waitForSelector('.bkInvite');await snap('friends');
      assert.equal(await p.locator('.knInvite:not(.bkInvite)').count()>=1,true);
      await p.locator('.bkInvite').tap();await p.locator('[data-dm=shop]').tap();await phase('cover');await snap('intro');
      await tap('start');await tap('add0');await tap('undo');await tap('mix');await phase('measure');
      await fill([2,1,1]);await snap('bowl');await mix();
      await tap('exit');await p.waitForSelector('.bkPause');await tap('resume');
      await bake();await paint();await fruit(0,3);await snap('strawberry');
      await tap('finish');await snap('birthday');await tap('blow');await phase('receipt');
      const after=await state();
      assert.equal(after.bulssiBakery.artwork.baker[0][0],1);
      assert.ok(after.bulssiBakery.artwork.baker[0].length>20);
      assert.ok(after.bulssiBakery.bakes.baker>=76);
      assert.equal(after.coins,22);assert.equal(after.bulssiBakery.birthday,true);
      for(const k of ['name','lv','bag','plushGifts','kkaebiNight','learned','party','area'])assert.deepEqual(after[k],old[k]);
      assert.deepEqual(await others(),keep);
      console.log('PASS previous slot 3, recipe undo, stir, oven pause, wish, +3 once, other saves');
      await tap('exit');await p.waitForFunction(()=>!BAKERY.active&&ENGINE.E.area.id==='gp');
      await p.reload();await p.locator('#bCont').tap();
      await p.waitForFunction(()=>ENGINE.E.area?.id==='gp'&&!ENGINE.E.frozen);
      await p.evaluate(()=>{const npc=ENGINE.E.ents.find(e=>e.id==='baker');__game.interact(npc)});
      await p.getByText('달빛 배달과 마법 빵집',{exact:true}).tap();await p.locator('[data-dm=shop]').tap();
      await tap('start');await phase('board');
      assert.equal((await state()).coins,22);
      assert.equal((await state()).bulssiBakery.cases.baker.length,3);
      await tap('gallery');await phase('gallery');await snap('keepsake');
      assert.deepEqual((await state()).bulssiBakery.artwork,after.bulssiBakery.artwork);
      await tap('orders');
      await tap('order1');await tap('exit');await tap('leave');
      assert.equal((await state()).coins,22);
      assert.equal((await state()).bulssiBakery.cases.baker.length,3);
      await p.waitForFunction(()=>!BAKERY.active&&ENGINE.E.area.id==='gp');
      console.log('PASS baker after reload, early exit');
      // 기존 작품을 가진 3번 칸에서 직접 보상, 중복 수령, 기록 갱신을 확인한다.
      const mail=k=>p.locator('[data-dm="'+k+'"]').tap();
      for(const [stars,expected] of [[6,38],[4,38],[8,40]]){
        await p.evaluate(stars=>{
          Object.assign(GAME_API.S.bulssiBakery.delivery,{night:0,step:6,stars});
          BAKERY.open();
        },stars);
        await mail('begin');await mail('who0');
        const saved=await state();
        assert.equal(saved.coins,expected);
        assert.equal(saved.bulssiBakery.delivery.best[0],Math.max(stars,6));
        assert.equal(saved.bulssiBakery.delivery.done,1);
        assert.deepEqual(saved.bulssiBakery.artwork,after.bulssiBakery.artwork);
        await mail('list');await mail('reply');await mail('list');await mail('home');await mail('leave');
        assert.equal((await state()).coins,expected);
        assert.deepEqual(await others(),keep);
      }
      console.log('PASS delivery awards +16, +0, +2 and preserved art, other slots');
    }
    console.log('opening trial');await p.goto(url+'&story=bulssi');await p.locator('[data-dm=shop]').tap();await phase('cover');
    const main=await state();
    assert.equal(await button('start').textContent().then(t=>t.includes('케이크')),true);
    await tap('start');await fill([2,1,1]);
    for(let i=0;i<4;i++)await tap('stir');
    await tap('oven');console.log('test burn');await heat();await p.waitForFunction(()=>document.querySelector('[data-bk=take]').textContent==='다시 굽기');
    await p.mouse.up();await tap('take');await bake();
    await fruit(0,3);await tap('finish');await tap('blow');await tap('board');
    console.log('PASS isolated birthday, burn + retry');
    await tap('level2');await tap('order1');await snap('hard');await tap('hint');
    await fill([4,3,3]);for(let i=0;i<8;i++)await tap('stir');
    await tap('oven');
    // 달인 화덕에서 직접 불을 조절한다.
    for(let i=0;i<8&&!await p.locator('.bkNow').count();i++){
      await heat();await p.waitForFunction(()=>parseFloat(document.querySelector('.bkHeatInfo i').style.left)>68||document.querySelector('.bkNow'));
      await p.mouse.up();
      await p.waitForFunction(()=>parseFloat(document.querySelector('.bkHeatInfo i').style.left)<43||document.querySelector('.bkNow'));
    }
    // 초록 칸에 들어온 뒤 버튼으로 옮겨 가서 손을 늦게 떼도 누른 순간의 굽기여야 한다.
    await p.waitForSelector('.bkNow');await p.waitForTimeout(680);
    const take=await button('take').boundingBox();
    await p.mouse.move(take.x+take.width/2,take.y+take.height/2);await p.mouse.down();
    const browning=()=>p.locator('.bkBrowning i').evaluate(x=>x.style.left);
    const held=await browning();await p.waitForTimeout(950);
    assert.equal(await browning(),held);
    assert.ok(await button('take').evaluate(el=>el.classList.contains('bkNow')));
    await p.mouse.up();await phase('decor');
    await paint(true);await fruit(2,3);await tap('finish');await phase('decor');
    await fruit(4,3,3);await snap('donut');await tap('finish');
    await phase('deliver');await snap('math');
    await tap('cash4');await phase('deliver');await tap('cash3');
    await phase('receipt');await snap('profit');
    const book=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('bulssi-bakery-demo-1')));
    assert.equal(book.artwork.kong[0][0],2);
    assert.ok(book.artwork.kong[0].length>20);
    assert.equal(book.earned,11);assert.equal(book.hearts.kong,2);assert.equal(book.best.kong,3);
    await tap('board');await tap('gallery');await tap('next');await phase('gallery');
    assert.ok((await p.locator('.bkTicket').innerText()).includes('콩이'));
    const v=await canvas.boundingBox();
    await p.mouse.move(v.x+v.width/2,v.y+v.height/2);await p.mouse.down();await p.mouse.move(v.x+v.width/2+105,v.y+v.height/2);await p.mouse.up();
    await snap('display');await tap('prev');
    assert.ok((await p.locator('.bkTicket').innerText()).includes('생일'));
    await tap('orders');await tap('more');await tap('order5');await phase('measure');await tap('exit');await tap('leave');
    await p.waitForSelector('#bCont');
    assert.deepEqual(await state(),main);assert.deepEqual(await others(),keep);assert.deepEqual(errors,[]);
    console.log('PASS hard mode, heat control, toppings, change, payout, trial + family isolation');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

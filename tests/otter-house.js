// 집에 놀러 온 수달이. 놀이 중단, 토닥이기, 물장구, 조약돌과 하루 한 번 친밀도. 개인 저장과 분리한 임시 브라우저.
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
      Object.assign(s,{area:'home',pos:[-4.6,9.2],otter:{heart:86,lv:5,dd:2,day:{},home:true,follow:true,trash:[]},name:'봄',day:2,weekShown:2,time:620,coins:1,
        flags:{p_done:1,'tr:intro':1,'en:home_first':1,got_bag:1,home_visit:1,otter_done:1,otter_photo:1,otter_talk:1,otter_visit:1},bag:[{k:'fish',id:'pirami',cm:12}]});
      localStorage.setItem(k+':cur','2');
      localStorage.setItem(k+':p2',JSON.stringify(s));
      localStorage.setItem(k,'다른 주인공');localStorage.setItem(k+':p3','세 번째 칸');
    },key);
    const enter=async()=>{
      await p.reload({waitUntil:'domcontentloaded'});await p.click('#bCont');
      await p.waitForFunction(()=>ENGINE.E.area?.id==='home'&&!ENGINE.E.frozen);
      await p.waitForTimeout(1000);
    };
    const tap=q=>p.locator('.otterVisit '+q).first().tap();
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+':p2')),key);
    const state=s=>p.waitForSelector('.otterVisit canvas[data-state="'+s+'"]');
    const visit=async()=>{
      await p.evaluate(()=>{GAME_API.interact(ENGINE.E.ents.find(e=>e.kind==='otterhome'))});
      await p.locator('#ov button').filter({hasText:'같이 놀기'}).tap();
      await state('free');
    };
    const quit=async()=>{
      await tap('[data-x]');
      await p.waitForFunction(()=>!ENGINE.E.frozen&&!ENGINE.E.playingMini&&document.querySelector('#ov').hidden);
    };
    const hit=async(x,y)=>{
      const r=await p.locator('.otterVisit canvas').boundingBox();
      await p.touchscreen.tap(r.x+x*r.width/1000,r.y+y*r.height/540);
    };
    await enter();await visit();await quit();
    assert.equal((await saved()).otter.heart,86);
    await visit();await hit(500,205);await state('nap');
    for(let i=0;i<2;i++){await p.waitForTimeout(350);await tap('[data-pat]')}
    await p.waitForSelector('.otterVisit [data-pat]:has-text("깨우기")');
    await tap('[data-pat]');await state('free');
    await tap('[data-water]');
    for(const x of [260,730,490]){await p.waitForTimeout(200);await hit(x,367)}
    await state('cheer');
    await tap('[data-b]');await state('hide');await state('choose');
    const title=()=>p.locator('.otterVisit header span').innerText();
    assert.equal(await title(),'1단계 · 4번 섞기');
    // 틀리면 같은 경로를 다시 보여 준다. 바로 다른 조개를 열 수 없다.
    const find=async()=>{
      let count=0;
      for(const x of [205,402,598,795]){
        await hit(x,384);
        await p.waitForFunction(()=>['retry','found'].includes(document.querySelector('.otterVisit canvas').dataset.state));
        count++;
        if(await p.locator('.otterVisit [data-state="found"]').count())break;
        await state('hide');await state('choose');
      }
      await state('found');return count;
    };
    const attempts=await find();
    const next=attempts===1?'2단계 · 5번 섞기':'1단계 · 4번 섞기';
    await tap('[data-b]');await state('choose');
    assert.equal(await title(),next);
    await tap('[data-b]');
    const meaning=await title();
    assert.match(meaning,/^힌트 · [가-힣]+ [가-힣]$/);
    await tap('[data-b]');
    const answer=await title();
    assert.ok(answer.endsWith(meaning.slice(5)));
    assert.match(answer,/^[水山木月日土火]/);
    await find();assert.equal(await title(),answer);
    assert.equal(await p.locator('.otterVisit [data-b]').innerText(),'한 번 더');
    await quit();
    const record=await saved();
    assert.equal(record.otter.heart,88);assert.equal(record.otter.day.play,1);
    await enter();await visit();await tap('[data-pat]');await quit();
    assert.equal((await saved()).otter.heart,88);
    assert.deepEqual(await p.evaluate(k=>[localStorage.getItem(k),localStorage.getItem(k+':p3')],key),['다른 주인공','세 번째 칸']);
    assert.deepEqual(errors,[]);
    console.log('수달이와 세 놀이 · 다시 도전 · 중단 · 하루 친밀도와 세 칸 저장 통과');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

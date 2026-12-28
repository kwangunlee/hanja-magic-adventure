// 실제 체험 링크에서 저장 없이 새 표본과 봉제 인형을 검사한다.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
    p.setDefaultTimeout(100000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{window.ADVENTURE_PREVIEW=true});
    const url=(process.env.GAME_URL||'http://127.0.0.1:8766')+'/index.html?lowgfx&play=';
    const click=q=>p.locator(q).tap();
    const state=k=>p.waitForSelector('[data-state="'+k+'"]');
    const unsaved=async()=>assert.equal(await p.evaluate(()=>localStorage.getItem('hanja-preview-95')),null);
    await p.goto(url+'bugs&bug=flatstag_f');
    await state('lure');
    assert.match(await p.locator('.playStage strong').innerText(),/넓적사슴벌레 암컷/);
    await click('[data-b]');await state('track');
    await p.evaluate(()=>{
      const b=document.querySelector('[data-b]');
      const press=()=>{
        if(!b.isConnected||document.querySelector('.playStage canvas').dataset.state!=='track')return;
        if(b.classList.contains('hot')&&!b.disabled)b.click();
        requestAnimationFrame(press);
      };
      press();
    });
    await p.waitForSelector('.prizeCard');
    assert.match(await p.locator('.prizeCard').innerText(),/세로/);
    await click('[data-v]');await unsaved();
    const valid=await p.evaluate(()=>{
      const ids=[...PLAY.beetles.map(id=>'bug_'+id),...Object.keys(LIFE_DATA.FISH).map(id=>'fish_'+id),
        ...Object.keys(SOFT_TOYS[1]).map(id=>'plush_'+id)];
      return ids.filter(id=>{
        const m=MODELS.build(id,{plain:true});m.remove(m.userData.blob);
        const size=new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
        return size.toArray().every(n=>n>0&&isFinite(n));
      });
    });
    assert.equal(valid.length,24);
    await p.evaluate(()=>{GAME_API.S.flags.oak_flatstag=1;window.inspection=PLAY.inspectBug('flatstag_f')});
    await click('[data-pair]');await p.waitForSelector('strong:text("넓적사슴벌레 수컷")');await click('[data-x]');
    await p.goto(url+'claw&machine=polar');
    await state('aim');await click('[data-view]');
    const r=await p.locator('.playStage canvas').boundingBox();
    await p.mouse.move(r.x+r.width*.5,r.y+r.height*.5);
    await p.mouse.down();
    await p.mouse.move(r.x+r.width*.44,r.y+r.height*.65,{steps:4});
    await p.mouse.up();
    await click('[data-b]');await p.waitForSelector('.toyTicket');
    await unsaved();
    await p.locator('[data-meaning]').filter({hasText:'생물이 자라는 것'}).tap();
    await p.waitForSelector('.prizeCard');
    assert.match(await p.locator('.toyLearned').innerText(),/生長/);
    await p.waitForTimeout(420);
    assert.match(await p.locator('.prizeCard h2').innerText(),/새싹 개구리/);
    await click('[data-v]');await unsaved();
    assert.deepEqual(errors,[]);
    console.log('곤충 추적, 암수 비교, 24개 모델, 화면 끌기, 새 인형, 체험 저장 분리 통과');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

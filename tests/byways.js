// 각 샛길을 실제 선택 창으로 풀며 취소, 오답, 재방문과 보상을 검사한다.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const url=process.env.GAME_URL||'http://127.0.0.1:8766';
  if(process.env.NEXT_HTML)await p.route('**/index.html*',r=>r.fulfill({contentType:'text/html',path:process.env.NEXT_HTML}));
  await p.goto(url+'/index.html?lowgfx');await p.waitForSelector('#bNew');
  await p.evaluate(()=>{
    const s=__game.S;Object.assign(s,{flags:{p_done:1,'tr:intro':1,got_bag:1},coins:11,learned:['一'],deck:['一']});
    LIFE.ensure();
  });
  const answers=p.locator('[data-i]');
  for(const [id,c] of Object.entries({fire:'力',river:'水',forest:'止',mountain:'山',sky:'風',castle:'光'})){
    const result=await p.evaluate(async id=>{
      const area=__game.PK.areas[id];area.foes=[];
      for(const t of area.triggers)__game.S.flags['tr:'+t.id]=1;
      await GAME_API.enterArea(id,'start');
      const e=ENGINE.E.ents.find(e=>e.data.type==='restore');
      ENGINE.E.hero.position.set(e.x,0,e.z);
      window.site=e;
      return {blocked:ENGINE.blocked(e.x,e.z),near:ENGINE.nearest()===e};
    },id);
    assert.deepEqual(result,{blocked:false,near:true});
    const start=async()=>{
      await p.evaluate(()=>{GAME_API.banner('오늘의 소식');GAME_API.banner('마을 소식');window.pending=__game.interact(window.site)});
      await answers.first().waitFor();
      assert.equal(await p.locator('.banner').count(),0);
    };
    await start();await answers.last().tap();
    assert.equal(await p.evaluate(()=>!!__game.S.flags[window.site.id]),false);
    await start();
    const idx=(await answers.allInnerTexts()).findIndex(s=>s.startsWith(c));
    assert.ok(idx>=0);
    await answers.nth((idx+1)%3).tap();
    await p.getByText(/다시 골라 볼까/).waitFor();
    await answers.nth(idx).tap();
    await p.evaluate(()=>window.pending);
    await p.evaluate(()=>__game.interact(window.site));
    assert.ok(await p.evaluate(()=>window.site.hidden&&__game.S.flags[window.site.id]));
  }
  // 샛길에 겹쳐 태어난 반짝이 잎은 기존 규칙에 따라 각 1동전을 지급한다.
  const result=await p.evaluate(()=>({coins:__game.S.coins,leaves:Object.values(__game.S.leaves||{}).flat().length}));
  console.log(result);
  assert.equal(result.coins-result.leaves,17);
  assert.deepEqual(await p.evaluate(()=>__game.S.learned),['一']);
  assert.deepEqual(errors,[]);console.log('PASS 샛길 6곳, 취소, 힌트, 공지 정리, 중복 보상 방지');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

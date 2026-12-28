// BROWSER=webkit node tests/sejong-puzzles.js 이전.html 수정판.html
// 이전 배포본으로 가상의 저장을 만들고 새 버튼을 눌러 중단, 보상, 복원, 비행과 체험 격리를 확인한다.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const [from,to]=process.argv.slice(2),kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:kind==='webkit'?'reduce':'no-preference'});
    p.setDefaultTimeout(45000);
    const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
    p.on('console',m=>{if(/TypeError|ReferenceError|RangeError/.test(m.text()))errors.push(m.text())});
    const html=file=>fs.readFileSync(file,'utf8').replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
    const old=html(from),next=html(to),url='https://game.test/?lowgfx';
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:r.request().url().endsWith('&old')?old:next}):r.abort());
    const tap=s=>p.locator(s).first().tap(),act=x=>tap('[data-do="'+x+'"]'),stamp=i=>tap('[data-stamp="'+i+'"]');
    const ready=()=>p.waitForFunction(()=>ENGINE.E.area?.id==='sejong'&&!ENGINE.E.frozen&&document.querySelector('#ov').hidden);
    const load=async()=>{await p.goto(url);await tap('#bCont');await ready()};
    const atlas=async()=>{await tap('#sjAtlas');await tap('[data-act=puzzles]')};
    const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95')));
    const all=()=>p.evaluate(()=>Object.entries(localStorage).filter(([k])=>/hanja-(preview-95|adventure-2)/.test(k)).sort());
    const rest=async()=>(await all()).filter(([k])=>k!=='hanja-preview-95');
    await p.goto(url+'&old');await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=GAME_API.S;
      Object.assign(s,{sjClassic:true,area:'sejong',pos:[-31,-28.5],name:'별이',diff:'normal',day:3,time:1010,coins:23,learned:['一','大','火','水'],
        flags:{p_done:1,c1done:1,'tr:intro':1,sjLetter0:1,sjLetter1:1,sjNut:1,sjStump:1,sjLetter3Solved:1},sjCompanion:1});
      LIFE.ensure();GAME_API.save();
      for(const k of ['hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2','hanja-adventure-2:p2','hanja-adventure-2:p3'])localStorage.setItem(k,'keep'+k);
    });
    const keep=await rest(),first=await state();
    await load();
    await p.waitForSelector('#act:visible');await p.locator('#act').tap({force:true});await tap('[data-sj=stamp]');
    await p.waitForSelector('.psBooks');
    await act('check');assert.equal((await state()).coins,23);
    await act('hint');assert.equal(await p.locator('.psHint').count(),0);
    await act('hint');assert.equal(await p.locator('.psHint').count(),2);
    const book=()=>p.evaluate(()=>GAME_API.S.sjPuzzles.boards[1]);
    const swap=async()=>{await tap('[data-key="0"]');await tap('[data-key="1"]')};
    const start=await book();await swap();await act('undo');assert.deepEqual(await book(),start);
    await swap();await act('reset');assert.deepEqual(await book(),start);
    await swap();const moved=await book();assert.notDeepEqual(moved,start);
    await tap('[data-level="2"]');await tap('[data-level="1"]');assert.deepEqual(await book(),moved);
    await act('close');await ready();await load();await atlas();await stamp(0);
    assert.deepEqual(await book(),moved);
    await act('list');await stamp(5);
    await act('hint');await act('hint');await tap('.psHint');
    await act('list');await stamp(5);
    assert.equal(await p.evaluate(()=>GAME_API.S.sjPuzzles.boards[16].a.length),2);
    await act('undo');
    assert.equal(await p.evaluate(()=>GAME_API.S.sjPuzzles.boards[16].a.length),1);
    await act('list');await stamp(0);
    // 한 수 힌트가 가리킨 DOM 버튼으로 끝까지 해결한다.
    const solve=async()=>{
      await p.waitForSelector('.psTable');
      return p.evaluate(()=>{
        const q=s=>document.querySelector('.psGame '+s);
        const hint=()=>q('[data-do=hint]').click();
        hint();
        for(let i=0;i<45;i++){
          hint();
          const keys=[...document.querySelectorAll('.psHint')].map(el=>el.dataset.key);
          if(!keys.length)break;
          for(const k of keys)q('[data-key="'+k+'"]').click();
        }
        q('[data-do=check]').click();
        if(!q('.psWon'))throw Error('힌트로 못 푼 판 '+q('h2').textContent+' '+q('.psMsg').textContent);
        const spell=['등산','화로','동급생','일출','성좌','하천','저금','답신'];
        const n=+q('.psWon').parentElement.className.match(/topic(\d+)/)[1];
        q('[data-do=word]').click();
        const answers=[...document.querySelectorAll('.psWord button')];
        if(answers.length!==2)throw Error('낱말 보기 누락');
        answers.find(b=>b.textContent===spell[n]).click();
        if(!q('.psWord').textContent.includes('맞았어!'))throw Error('우표 낱말 판정 오류');
        if(!q('.psWhy')?.textContent)throw Error('이번 판 풀이 누락');
        if(q('.psWon').textContent.includes('undefined'))throw Error('결과 문구 누락');
        return GAME_API.S.coins;
      });
    };
    let total=23;
    for(let id=0;id<8;id++){
      if(id)await stamp(id);
      for(let d=0;d<3;d++){
        await tap('[data-level="'+d+'"]');
        assert.equal(await solve(),total+=d+1);
        if(d<2)await act('up');
      }
      if(id===0){
        const prev=(await state()).sjPuzzles.boards[2].seed;
        await act('repeat');assert.equal(await solve(),total);
        assert.notEqual((await state()).sjPuzzles.boards[2].seed,prev);
      }
      if(id<7)await act('list');
      console.log('우표',id+1,'동전',total);
    }
    await act('fly');await p.waitForSelector('.psTripBar');
    const pos=()=>p.evaluate(()=>ENGINE.E.hero.position.toArray());
    const oldPos=await pos();
    await tap('[data-wait]');await tap('[data-skip]');await tap('[data-skip]');
    await tap('[data-land]');await p.waitForSelector('.psAlbum');
    assert.deepEqual(await pos(),oldPos);
    assert.equal(await p.evaluate(()=>!!ENGINE.E.camLook),false);
    assert.match(await p.textContent('.psAlbum header'),/8\/8.*24\/24/);
    await tap('[data-close]');await tap('[data-act=close]');await ready();
    await load();await atlas();await p.waitForSelector('[data-air]');
    const last=await state();
    assert.equal(last.coins,71);assert.equal(last.sjCompanion,1);assert.equal(last.diff,'normal');
    for(const k in first.flags)assert.equal(last.flags[k],first.flags[k]);
    assert.deepEqual(first.learned,last.learned);assert.deepEqual(await rest(),keep);
    const original=await all();
    await p.goto(url+'&story=sejong&lesson=classic&stage=puzzle4');
    await p.waitForSelector('.psGlass');await solve();await act('list');
    assert.match(await p.textContent('.psAlbum header'),/1\/8.*1\/24/);
    await tap('[data-close]');await ready();
    await p.goto(url+'&story=sejong&lesson=classic&stage=puzzles');await p.waitForSelector('.psAlbum');
    assert.match(await p.textContent('.psAlbum header'),/0\/8.*0\/24/);
    assert.deepEqual(await all(),original);assert.deepEqual(errors,[]);
    console.log('PASS',kind,'24단계 및 새 판, 동행, 중단, 복원, 비행, 체험 격리');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

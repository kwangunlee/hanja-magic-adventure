// BROWSER=webkit node tests/sejong-news.js 이전.html 수정판.html
// 이전 배포본으로 가상의 저장을 만들고 새 버튼을 눌러 편집, 복원, 간판과 체험 격리를 확인한다.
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
    const tap=s=>p.locator(s).first().tap(),press=x=>tap('[data-news="'+x+'"]'),pick=x=>tap('[data-sj="'+x+'"]');
    const ready=()=>p.waitForFunction(()=>ENGINE.E.area?.id==='sejong'&&!ENGINE.E.frozen&&document.querySelector('#ov').hidden);
    const load=async()=>{await p.goto(url);await tap('#bCont');await ready()};
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95')));
    const snapshot=()=>p.evaluate(()=>Object.entries(localStorage).filter(([k])=>/^hanja-(preview-95|adventure-2)/.test(k)).sort());
    const others=async()=>(await snapshot()).filter(([k])=>k!=='hanja-preview-95');
    const atlas=async()=>{await tap('#sjAtlas');await tap('[data-act=press]')};
    const journal=async()=>{
      if(await p.getAttribute('#hMenu','aria-expanded')!=='true'){await tap('#hMenu');await p.waitForTimeout(350)}
      await tap('#hQuest');
    };
    await p.goto(url+'&old');await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=GAME_API.S;
      Object.assign(s,{sjClassic:true,area:'sejong',pos:[0,12],name:'별이',diff:'hard',day:3,time:1010,coins:23,learned:['一','大','火','水'],
        flags:{p_done:1,c1done:1,'tr:intro':1,sjNut:1,sjStump:1,sjWell:1,sjBoat:1,sjWon:1},sjCompanion:1,
        sjStudy:{春:1,夏:1,秋:1,冬:1},sjRecall:{春:1,夏:-2},sjPuzzles:{boards:[{seed:1234,won:true}],levels:[0]}});
      SJ_LETTERS.jobs.forEach(t=>s.flags[t.id]=1);
      LIFE.ensure();GAME_API.save();
      for(const k of ['hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2','hanja-adventure-2:p2','hanja-adventure-2:p3'])localStorage.setItem(k,'keep'+k);
    });
    const untouched=await others(),before=await saved();
    await load();await atlas();
    const start=(await saved()).sjNews.draft;
    assert.equal(start.opts.length,3);
    await tap('[data-title]:not([data-title="'+start.id+'"])');await press('help');
    await tap('[data-title="'+start.id+'"]');
    const line=k=>tap('[data-line="'+k+'"]');
    await line(start.extra);await line((start.extra+1)%3);await press('check');
    assert.match(await p.textContent('.snHint'),/번을 빼고/);
    const mid=(await saved()).sjNews;
    assert(mid.draft.help&&mid.draft.head&&!mid.turn);
    await press('close');await tap('[data-act=close]');await ready();await load();
    await journal();await tap('[data-press]');
    assert.deepEqual((await saved()).sjNews,mid);
    assert.equal(await p.locator('[data-line][aria-pressed=true]').count(),2);
    await line(start.extra);await line((start.extra+2)%3);await press('check');
    assert.equal(await p.textContent('.snSeal'),'함께 발행');
    await press('library');
    assert.equal(await p.locator('[data-copy]').count(),1);
    await tap('[data-copy]');assert.equal(await p.textContent('.snSeal'),'다시 읽기');
    await press('close');await tap('#qX');await ready();
    const stats=()=>p.evaluate(()=>SJ_NEWS.stats(GAME_API.S));
    assert.deepEqual(await stats(),{seen:20,printed:1,solo:0,spaced:0,repeat:1});
    await atlas();
    const runs=await p.evaluate(()=>{
      const s=GAME_API.S,seen=[],q=sel=>document.querySelector('.snPage '+sel);
      for(let i=0;i<39;i++){
        const lines=[...document.querySelectorAll('.snNotes u')].map(el=>el.textContent);
        const answers=Object.entries(SJ_ARTICLES).flatMap(([word,d])=>d.stories.filter(a=>[a.a,a.detail,a.b].every(x=>lines.includes(x))).map(a=>({word,a})));
        if(answers.length!==1)throw Error('기사 단서 중복');
        const {word,a}=answers[0];
        const b=[...document.querySelectorAll('[data-title]')].filter(x=>x.textContent===word);
        if(b.length!==1)throw Error('성어 후보 누락 '+word);
        seen.push([s.sjNews.draft.id,a.a]);
        b[0].click();
        for(const line of [a.a,a.b])q('[data-line="'+lines.indexOf(line)+'"]').click();
        q('[data-news=check]').click();
        if(q('.snReason')?.textContent!==a.reason||document.querySelector('.snPage').textContent.includes('undefined'))throw Error('풀이 '+word);
        if(i<38)q('[data-news=edit]').click();
      }
      return seen;
    });
    assert.equal(runs[2][0],start.id);
    assert.equal(new Set(runs.map(x=>x[1])).size,39);
    assert.deepEqual(await stats(),{seen:20,printed:40,solo:20,spaced:20,repeat:0});
    await press('library');assert.equal(await p.locator('[data-copy]').count(),40);
    await press('close');await tap('[data-act=close]');await ready();await load();
    assert.equal((await stats()).printed,40);
    const current=await saved();
    for(const k of ['diff','coins','flags','learned','sjStudy','sjRecall','sjCompanion','sjPuzzles'])assert.deepEqual(current[k],before[k]);
    assert.deepEqual(await others(),untouched);
    console.log(kind,'성어 20개, 기사 40편, 힌트와 오답, 중단과 재개, 시간차 복습, 이전 저장 보존');
    await journal();await tap('[data-learn]');await pick('7');await pick('signs');
    await pick('signHint');const ch=await p.textContent('.sjSign b');
    await pick('close');await pick('close');await tap('#qX');await ready();
    assert.equal((await saved()).sjSigns[ch],-1);
    await load();await journal();await tap('[data-learn]');await pick('7');await pick('signs');
    assert.equal(await p.textContent('.sjSign b'),ch);
    await pick('yes');await pick('ok');await pick('close');await pick('close');await tap('#qX');await ready();
    assert((await saved()).sjSigns[ch]>0);assert.equal((await saved()).coins,before.coins);
    const orig=await snapshot();
    await p.goto(url+'&story=sejong&lesson=classic&stage=press');await p.waitForSelector('.snNotes');
    await press('help');await press('close');await ready();
    await p.goto(url+'&story=sejong&lesson=classic&stage=signs');await p.waitForSelector('.sjSign');
    await pick('no');await pick('yes');await pick('close');await ready();
    assert.deepEqual(await snapshot(),orig);assert.deepEqual(errors,[]);
    console.log(kind,'PASS 간판 재도전, 체험 격리, 세 칸과 가족판');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

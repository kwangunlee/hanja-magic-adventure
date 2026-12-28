// node tests/sejong-first.js before.html after.html. 이전 프리뷰 저장으로 기본 그림 놀이를 연다.
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
const [old,build]=process.argv.slice(2),kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader','--disable-gpu-compositing','--disable-accelerated-2d-canvas']});
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  try{
    p.setDefaultTimeout(50000);
    const read=f=>fs.readFileSync(f,'utf8').replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
      // 테스트에서 필기와 방어를 성공시키고 단장전 카드는 게임의 자동 선택을 사용한다.
      .replace("if (AUTO) { LOG.push('[쓰기]","if (true) { LOG.push('[쓰기]")
      .replace("if (AUTO) return Promise.resolve(pick(['perfect', 'good', 'miss']));","return Promise.resolve('perfect');")
      .replace("if (AUTO) { const cs =","if (AUTO || B.def.id==='sjFinal') { const cs =")
      .replace('},330);','},5);').replace('AUTO ? ms * 0.03 : ms','ms * .015');
    const before=read(old),after=read(build),url='https://game.test/?lowgfx';
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:r.request().url().endsWith('&old')?before:after}):r.abort());
    await p.goto(url+'&old');await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=GAME_API.S;
      Object.assign(s,{area:'sejong',pos:[0,12],name:'별이',diff:'hard',day:4,time:930,coins:30,
        lv:7,party:['bulssi'],learned:[...'一大火十土水木'],deck:[...'一大火十土水木'],
        flags:{p_done:1,'tr:intro':1,c1done:1,otter_done:1},otter:{heart:81,lv:4},
        sjNews:{turn:0,byId:{},draft:{id:'sjStump',issue:0,extra:1,opts:['sjStump','sjBoat'],marked:[0],head:true,help:false}},
        sjPuzzles:{boards:[{a:[0,1,2],seed:100,won:false}],levels:[1]}});
      LIFE.ensure();GAME_API.save();
      for(const k of ['hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2','hanja-adventure-2:p2','hanja-adventure-2:p3'])localStorage.setItem(k,'keep'+k);
    });
    const readState=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95')));
    const other=()=>p.evaluate(()=>Object.entries(localStorage).filter(([k])=>/hanja-(preview-95|adventure-2)/.test(k)&&k!=='hanja-preview-95').sort());
    const keep=await other(),start=await readState();
    const ready=()=>p.waitForFunction(()=>ENGINE.E.area?.id==='sejong'&&!ENGINE.E.frozen&&document.querySelector('#ov').hidden);
    const load=async()=>{await p.goto(url);await p.locator('#bCont').tap();await ready()};
    await load();
    const test=async key=>{console.log('검사',key);await p.evaluate(async key=>{
      const s=GAME_API.S,E=ENGINE.E,q=x=>document.querySelector('#ov '+x),delay=ms=>new Promise(r=>setTimeout(r,ms));
      const ok=(x,msg)=>{if(!x)throw Error(msg+' '+document.querySelector('#ov').innerText.slice(0,150))};
      const wait=async(f,why,tries=180)=>{for(let i=0;i<tries;i++){if(f())return;await delay(22)}ok(false,why)};
      const one=async sel=>{await wait(()=>q(sel),sel);q(sel).click();await delay(1)};
      const pick=id=>one('[data-sj="'+id+'"]'),sk=id=>one('[data-sk="'+id+'"]');
      const idle=()=>wait(()=>!E.frozen&&document.querySelector('#ov').hidden,'돌아오기');
      async function visit(id){
        await idle();const en=E.ents.find(e=>e.id===id);
        ok(en,id);E.hero.position.set(en.x,0,en.z);GAME_API.interact(en);
        await wait(()=>q('button'),id);
      }
      const solve=async(wrong=false)=>{
        const sel='[data-right="1"]';
        await wait(()=>q(sel),'놀이 열기');
        const first=q('.skBody');
        if(wrong&&q('[data-right="0"]')){
          q('[data-right="0"]').click();ok(q('.skCue')&&q('.skTip').textContent,'도움말');
        }
        for(let i=0;i<12&&first.isConnected;i++){
          const right=q(sel);ok(right,'누를 곳');right.click();
          await wait(()=>!first.isConnected||!right.isConnected&&!first.querySelector('.skWon'),'반응');
          if(!first.querySelector(sel)&&first.isConnected)await wait(()=>!first.isConnected,'결과');
        }
        ok(!first.isConnected,'완료');
      };
      if(key==='park'){
        for(const id of ['sjStump','sjWell','sjBoat','sjNut']){
          await visit(id);
          if(id==='sjNut'){await one('[data-time="1"]');await one('[data-confirm]')}
          else{await pick('next');await pick('0');await pick('read')}
          await sk('try');await solve(true);await sk('close');ok(s.flags[id],id);
        }
        await visit('sjStage');
        ok(q('[data-sj="fight"]')&&!q('[data-sk="help"]'),'첫 결말은 대결로만');
        await pick('close');await idle();ok(!s.flags.sjWon&&!SJ_CITY.ready(s),'나가면 미완료');
        const fights=[],prepare=BATTLE_PACE.prepare;
        BATTLE_PACE.prepare=(b,s,retry)=>{prepare(b,s,retry);if(b.def.id==='sjFinal')fights.push(b)};
        await visit('sjStage');await pick('fight');await wait(()=>fights.length,'전투 시작');
        const boss=fights[0].en[0];
        ok(boss.id==='sjCloud'&&boss.weather==='hard'&&boss.stageFloors.length===5&&!s.flags.sjWon,'어려움 유지');
        await wait(()=>q('.result'),'전투 종료',1800);
        ok(q('.result').textContent.includes('승리')&&boss.hp===0&&fights[0].turn>=5,'단장전 승리');
        BATTLE_PACE.prepare=prepare;
        await one('[data-i="0"]');await pick('ok');await idle();ok(s.flags.sjWon,'첫 결말');
        await visit('sjStage');await sk('rematch');await pick('close');await idle();
        ok(s.flags.sjWon,'재대결을 나가도 결말 유지');
        const now=s.coins;
        for(let i=0;i<2;i++){await visit('sjStage');await solve();await pick('ok')}
        ok(s.coins===now+2,'일일 중복');
      }
      if(key==='resume'){
        await visit('sjLetter1');await pick('play');await solve();await sk('close');await idle();
        ok(s.flags.sjLetter1Solved&&!s.flags.sjLetter1,'중간 저장');
      }
      if(key==='city'){
        const now=s.coins;
        for(const j of SJ_LETTERS.jobs){
          await visit(j.id);await pick('play');
          if(j.i!==1)await solve(true);
          await sk('try');await solve(true);await pick('close');ok(s.flags[j.id],j.name);
        }
        ok(s.coins===now+72,'도시 보상');
        await visit('sjStage');await solve();await pick('ok');await idle();
        ok(s.flags.sjEncore&&s.coins===now+84,'두 번째 결말');
        for(let i=0;i<8;i++){
          s.sjCompanion=i+1;const mail=SJ_CITY.post(s);E.hero.position.set(mail.at[0],0,mail.at[1]);
          document.querySelector('#sjPost').click();await solve(true);await pick('ok');await idle();
          ok(s.flags[mail.id],'비밀 편지');
        }
        ok(s.coins===now+116,'편지');
      }
      if(key==='ticket'){
        const now=s.coins;
        await visit('sjGuest_lens');await sk('wing');await idle();
        ok(E.target?.ent?.id==='sjGuest_wing'&&!E.target.ent.hidden,'자동 길 안내');
        await wait(()=>s.flags.sjSeatWing&&q('[data-sj="close"]'),'종이학에 자동 도착',900);
        await pick('close');
        for(const id of ['book','mail','light']){
          await visit('sjGuest_'+id);await solve(true);await pick('close');
        }
        ok(s.flags.sjSeatFinal&&s.coins===now+15,'초대장');
      }
      if(key==='puzzles'){
        const now=s.coins;
        for(let i=0;i<8;i++)for(let d=0;d<3;d++){
          SEJONG.puzzles(i);if(d)await sk(String(d));
          await solve(true);
          if(d===0){await sk('word');await solve(true);await sk('list');await one('[data-close]')}
          else await sk('close');
          await idle();ok(s.sjPuzzles.boards[i*3+d]?.won,'우표 '+i+' '+d);
        }
        SEJONG.puzzles(0);await solve();await sk('close');await idle();
        ok(SJ_PUZZLES.count(s)===8&&s.coins===now+48,'별 중복 방지');
      }
      if(key==='news'){
        SEJONG.press();
        for(let i=0;i<40;i++){await solve(true);await sk(i===39?'close':'next')}
        await idle();
        ok(!s.sjPictureNews,'체험 분리');
        SJ_NEWS.open();
        for(let i=0;i<40;i++){await solve();await sk(i===39?'close':'next')}
        await idle();ok(SJ_NEWS.pictureCount(s)===40,'그림 신문 40편');
      }
      if(key==='study'){
        for(const n of [7,6]){
          await visit('sjStudy');await pick(String(n));
          for(const k of ['pair','peek','jump','pair','peek','jump']){
            await pick(k);await sk('go');await solve();if(k!=='jump')await solve();await sk('again');
          }
          for(const k of ['life','signs']){
            await pick(k);for(let i=0;i<(k==='signs'?3:2);i++){await solve(!i);await sk('ok')}
          }
          await pick('close');await idle();ok(SJ_STUDY.count(s,n)===12,'글자 수');
        }
      }
      if(key==='switch'){
        document.querySelector('#sjAtlas').click();await one('[data-act=mode]');await pick('classic');
        await one('[data-act=close]');await idle();ok(!SJ_FIRST.on(),'도전 놀이');
        await visit('sjLetter0');await pick('again');await one('[data-quit]');await idle();
        document.querySelector('#sjAtlas').click();await one('[data-act=mode]');await pick('little');
        await one('[data-act=close]');await idle();ok(SJ_FIRST.on(),'그림 놀이');
      }
      await idle();
    },key)};
    await test('park');await test('resume');await load();
    for(const key of ['city','ticket','puzzles','news','study','switch'])await test(key);
    const end=await readState();
    assert.deepEqual(keep,await other());assert.deepEqual(end.sjNews,start.sjNews);
    assert.deepEqual(end.sjPuzzles.boards[0].a,start.sjPuzzles.boards[0].a);
    assert.deepEqual(end.sjPuzzles.levels,[1]);assert.equal(end.otter.heart,81);assert.equal(end.diff,'hard');
    assert.equal(end.flags.sjEncore,1);assert.deepEqual(errors,[]);
    console.log(kind,'PASS 그림 놀이, 이전 슬롯, 보상과 가족판 분리');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

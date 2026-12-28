// node tests/sejong.js 이전.html 수정판.html (BROWSER=webkit 또는 chromium)
// 탐험/전투 카드/도장/저장 로직은 실제 배포본. 배경을 생략하고 필기와 방어만 자동 성공으로 고정한다.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const [old,build]=process.argv.slice(2),kind=process.env.BROWSER||'chromium';
(async()=>{
  const browser=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390},reducedMotion:kind==='chromium'?'no-preference':'reduce'});
    p.setDefaultTimeout(26000);
    const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack?.slice(0,120))});
    p.on('console',m=>{if(/TypeError|ReferenceError|RangeError/.test(m.text()))errors.push(m.text())});
    const url='https://game.test/hanja-magic-adventure-preview/?lowgfx';
    const html=file=>fs.readFileSync(file,'utf8').replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
      .replace("if (AUTO) { LOG.push('[쓰기]","if (true) { LOG.push('[쓰기]")
      .replace("if (AUTO) return Promise.resolve(pick(['perfect', 'good', 'miss']));","return Promise.resolve('perfect');")
      .replace('AUTO ? ms * 0.03 : ms','ms * .05');
    // 추가 재대결 한 판에서만 적의 공격 직전에 체력을 1로 두고 완벽 방어의 마지막 반격을 검증한다.
    const next=html(build).replace('async function enemyAct(e) {',`async function enemyAct(e) {
      if(window.finishByGuard && B.def.rematch){
        e.hp=1;delete e.stageFloors;delete e.guardFloor;window.guardTurn=B.turn;
      }`);
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:r.request().url().endsWith('&old')?html(old):next}):r.abort());
    const tap=sel=>p.locator(sel).first().tap({force:sel==='#act'});
    const pick=id=>tap('[data-sj="'+id+'"]');
    const others=()=>p.evaluate(()=>Object.entries(localStorage).filter(([k])=>/^hanja-(adventure-2|preview-95)(:p[23])?$/.test(k)&&!k.endsWith('95:p2')).sort());
    const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95:p2')));
    const ready=async id=>p.waitForFunction(id=>ENGINE.E.area?.id===id&&!ENGINE.E.frozen&&!__game.depth&&document.querySelector('#ov').hidden,id);
    const load=async id=>{await p.goto(url);await tap('#bCont');await ready(id)};
    const visit=async id=>{
      await ready('sejong');
      const found=await p.evaluate(id=>{
        const e=ENGINE.E.ents.find(e=>e.id===id);
        if(ENGINE.blocked(e.x,e.z))return 'blocked';
        ENGINE.E.hero.position.set(e.x,0,e.z);
        return ENGINE.nearest()?.id;
      },id);
      assert.equal(found,id);await p.waitForTimeout(100);await tap('#act');
    };
    await p.goto(url+'&old');await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=__game.S;
      Object.assign(s,{sjClassic:true,area:'gp',pos:[41,-3],lv:7,time:960,day:3,coins:29,learned:['一','大','火','十','土','水','木'],deck:['一','大','火','十','土','水','木'],party:['bulssi'],diff:'normal',
        name:'예슬',flags:{p_done:1,c1done:1,'tr:intro':1,fr2:1,otter_done:1,otter_photo:1},otter:{heart:27,lv:2,day:{},dd:3,trash:[]}});
      for(const e of GAME_API.PK.areas.gp.onEnter||[])s.flags['en:'+e.id]=1;
      LIFE.ensure();GAME_API.save();
      for(const suffix of ['',':p2',':p3'])localStorage.setItem('hanja-adventure-2'+suffix,'family'+suffix);
      for(const i of [2,3])localStorage.setItem('hanja-preview-95:p'+i,JSON.stringify({...s,name:'호수'+i}));
      localStorage.setItem('hanja-preview-95:cur','2');
    });
    const keep=await others(),original=await state();
    await load('gp');
    await tap('#hMenu');await p.waitForTimeout(360);await tap('#hQuest');await tap('[data-bus]');await pick('ride');await ready('sejong');
    const badPaths=await p.evaluate(()=>{
      const places=ENGINE.E.ents.filter(e=>e.kind==='spot'),bad=[];
      for(const from of places)for(const to of places){
        if(from===to)continue;
        const q={x:from.x,z:from.z},goal={x:to.x,z:to.z,ent:to,guide:true};
        let success=false;
        for(let i=0;i<3600;i++){
          const step=ENGINE.walk.steer(q,goal,.02);
          if(step.arrived!=null){success=step.arrived;break}
          const d=Math.min(.29,step.len);ENGINE.walk.move(q,step.dx*d,step.dz*d);
        }
        if(!success)bad.push([from.id,to.id]);
      }
      return bad;
    });
    console.log('동선 확인',badPaths);assert.deepEqual(badPaths,[]);
    await visit('sjStage');await pick('ok');
    for(const id of ['sjStump','sjWell','sjBoat']){
      if(id==='sjWell'){
        await p.waitForSelector('[data-sj="next"]',{timeout:18000});
        assert.equal(await p.evaluate(()=>ENGINE.nearest()?.id),id);
      }else await visit(id);
      await pick('next');await pick('1');await pick('0');await pick('read');
      await pick('meaning');
      await pick(id==='sjStump'?'sjBoat':'sjStump');await pick(id);
      await pick('miss');await pick('solve');
      await pick(id==='sjStump'?'guide':'ok');
      assert((await state()).flags[id]);
      console.log('결말과 뜻',id);
      if(id==='sjWell'){
        await load('sejong');await visit('sjStump');await pick('play');await pick('next');await pick('0');await pick('read');await pick('meaning');await pick('sjStump');await pick('ok');
        assert.equal((await state()).coins,original.coins+6);
      }
    }
    await visit('sjNut');await tap('[data-confirm]');await tap('[data-time="1"]');await tap('[data-confirm]');await pick('more');await pick('same');await pick('solve');await pick('ok');
    assert((await state()).flags.sjNut);console.log('조삼모사 성공');
    await visit('sjStudy');await pick('7');await pick('pairs');
    for(let i=0;i<4;i++){await tap('[data-ch="'+i+'"]');await tap('[data-read="'+i+'"]')}
    // 한 판에서 익힌 글자를 새로운 낱말에서도 찾고 힌트 뒤의 재시도와 보상을 확인한다.
    await pick('apply');
    const solve=async(wrong=false)=>{
      const letter=await p.textContent('.sjSentence u');
      const sentence=await p.textContent('.sjSentence');
      const ch=letter==='지'?(sentence.includes('폐지')?'紙':'地'):'春夏秋冬天入出字休旗'['춘하추동천입출자휴기'.indexOf(letter)];
      assert(ch,sentence);
      const options=p.locator('.sjApply footer button');
      if(wrong)await options.filter({hasNotText:ch}).first().tap();
      await options.filter({hasText:ch}).tap();
      await p.locator('.sjApply h2').filter({hasText:ch}).waitFor();
      await pick('ok');return ch;
    };
    const coinsBefore=(await state()).coins;
    const retry=await solve(true);await solve();await solve();await pick('ok');
    assert.equal((await state()).sjRecall[retry],-1);assert.equal((await state()).coins,coinsBefore+2);
    await pick('close');await load('sejong');
    if(await p.getAttribute('#hMenu','aria-expanded')!=='true'){await tap('#hMenu');await p.waitForTimeout(350)}
    await tap('#hQuest');await tap('[data-learn]');await pick('7');await pick('apply');
    assert.equal(await solve(),retry);
    assert.equal((await state()).coins,coinsBefore+3);
    await pick('close');await pick('close');
    await tap('[data-tale="sjStump"]');await pick('try');
    const wrong=p.locator('.sjChoices footer button:not([data-sj="sjStump"])').first();
    await wrong.tap();await pick('sjStump');await pick('ok');
    assert.equal((await state()).coins,coinsBefore+3);
    await tap('#qX');
    console.log('수첩 오답·새 문장 재시도·보상·다른 맥락에서 성어 쓰기 통과');
    await visit('sjStudy');await pick('6');await pick('route');await tap('.sjCrossing [data-exit]');
    await ready('sejong');assert(!await p.evaluate(()=>!!ENGINE.E.camLook));
    await visit('sjStudy');await pick('6');await pick('route');
    for(let i=0;i<4;i++){
      const text=await p.textContent('.sjLine');
      const words=['조식','야경','주간','양지','근처','원거리','속도','통로','개장','공원','가로수','태양'];
      const ch='朝夜晝陽近遠速通開園樹太'[words.findIndex(w=>text.includes(w+'!'))];
      if(!i){
        await p.locator('.sjCrossing [data-step]').filter({hasNotText:ch}).first().tap();
        assert.equal(await p.locator('[data-step]:disabled').count(),0);
        assert.match(await p.textContent('.sjLine'),/찾아봐/);
      }
      await p.locator('[data-step]').filter({hasText:ch}).tap();
    }
    await pick('again');await pick('7');await pick('memory');
    const readings={'春':'봄 춘','夏':'여름 하','秋':'가을 추','冬':'겨울 동','天':'하늘 천','地':'따 지','入':'들 입','出':'날 출','紙':'종이 지','字':'글자 자','休':'쉴 휴','旗':'기 기'};
    const seen={};
    for(let i=0;i<8;i++){
      const b=p.locator('[data-memory="'+i+'"]');
      await b.tap();
      const t=await b.textContent();
      (seen[readings[t]||t]??=[]).push(i);
    }
    for(const pair of Object.values(seen)){
      if(!await p.locator('[data-memory]').count())break;
      assert.equal(pair.length,2);
      const sel=i=>'[data-memory="'+i+'"]';
      if(!await p.locator(sel(pair[0])).isDisabled()){
        await tap(sel(pair[0]));await tap(sel(pair[1]));
      }
    }
    await p.locator('[data-sj="again"]').waitFor();await pick('close');
    const studied=await state();
    assert.equal(Object.keys(studied.sjStudy).length,12);assert.deepEqual(studied.learned,original.learned);
    console.log('7급·6급 독립 12자');
    await load('sejong');await visit('sjStage');await pick('fight');
    for(const [i,id] of ['sjWell','sjStump','sjBoat'].entries()){
      await p.waitForFunction(n=>document.querySelector('#turnPlan:not([hidden]) strong')?.textContent===n+'턴',i+1);
      await tap('#sjCast');await pick(id);assert(await p.isDisabled('#sjCast'));
      console.log('성어 효과',await p.textContent('#sjCast'));
      assert.match(await p.textContent('.sjThreat'),[/물보라/,/불꽃비/,/돌개바람/][i]);
      await tap('#cards [data-c="'+['土','水','木'][i]+'"]');
    }
    for(let i=0;i<8;i++){
      await p.waitForSelector('#cards .card[aria-disabled=false],.result');
      if(await p.locator('.result').count())break;
      await tap('#cards .card[aria-disabled=false]');
    }
    await tap('.modal [data-i="0"]');await pick('ok');await ready('sejong');
    assert((await state()).flags.sjWon);
    const prize=(await state()).coins;
    await visit('sjStage');await pick('rematch');await p.locator('.sjTop [data-sj="close"]').tap();await ready('sejong');
    const beforeEncore=await state();
    await visit('sjStage');await pick('rematch');await pick('fight');
    for(let i=0;i<10;i++){
      await p.waitForSelector('#cards .card[aria-disabled=false],[data-sj="ok"]');
      if(await p.locator('[data-sj="ok"]').count())break;
      await tap('#cards .card[aria-disabled=false]');
    }
    await pick('ok');await ready('sejong');
    const encore=await state();
    for(const key of ['coins','xp','lv','sjRound','sjQuizDay'])assert.equal(encore[key],beforeEncore[key],key);
    assert.deepEqual(encore.gear.stock,beforeEncore.gear.stock);
    console.log('재대결 보상·도구 보존 통과');
    await p.evaluate(()=>{window.finishByGuard=true});
    await visit('sjStage');await pick('rematch');await pick('fight');
    await tap('#cards [data-c="一"]');await pick('ok');await ready('sejong');
    assert.equal(await p.evaluate(()=>window.guardTurn),1);
    console.log('마지막 반격 뒤 추가 턴 없이 승리');
    await visit('sjStage');await pick('sjStump');await pick('ok');
    await visit('sjStage');await pick('sjWell');await pick('ok');
    assert.equal((await state()).coins,prize+2);
    await visit('sjStage');await pick('sjBoat');await pick('ok');
    await visit('sjStage');await pick('sjNut');await pick('ok');
    assert.equal((await state()).coins,prize+2);
    await ready('sejong');await tap('#hExit');await ready('gp');await load('gp');
    assert.deepEqual(await others(),keep);
    const final=await state();
    assert.equal(final.otter.heart,27);assert.deepEqual(final.learned,original.learned);
    assert.equal(final.sjRound,4);assert.equal(final.flags.sjWon,1);
    assert.deepEqual(errors,[]);console.log('PASS',kind,'무대·재방문·귀환·저장 복구·다른 칸 및 가족판 보존');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

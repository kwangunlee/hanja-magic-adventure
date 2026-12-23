// node tests/word-magic.js preview.html
// 시험용 브라우저 안에서만 대기와 프레임 렌더링을 줄이고 피해 주사위를 1로 고정한다.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(35000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const html=fs.readFileSync(process.argv[2],'utf8')
      .replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
      .replace('window.__game = {','window.audit={get b(){return B},writeSpell,castSpell,renderCards};window.__game = {')
      .replace('const wait = ms => new Promise','const wait = ms => window.matrixTest?Promise.resolve():new Promise')
      .replace('rnd(0.92, 1.08)','1');
    const url='http://127.0.0.1/hanja-magic-adventure-preview/?lowgfx';
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
    const tap=s=>p.locator(s).tap(),pick=c=>tap('[data-letter="'+c+'"]');
    const mix=async key=>{for(const c of key)await pick(c);await tap('#compose')};
    // 기존 모험 한 칸의 발견과 고정만 저장한다.
    await p.goto(url);await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=__game.S;
      Object.assign(s,{name:'가을',area:'gp',lv:4,coins:47,learned:[...'一火山水力'],deck:['一','火'],flags:{p_done:1,'tr:intro':1}});
      LIFE.ensure();GAME_API.save();
      for(const i of [2,3])localStorage.setItem('hanja-preview-95:p'+i,JSON.stringify({...s,name:'산'+i}));
      localStorage.setItem('hanja-adventure-2','family');
    });
    const storage=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('hanja-'))));
    const before=await storage();
    await p.goto(url);await p.waitForSelector('#bPlayers');
    await tap('#bPlayers');await tap('[data-go="1"]');await p.waitForSelector('#stick');
    await p.evaluate(()=>__game.openBook());await tap('#bkWords');
    assert.equal(await p.locator('[data-letter]').count(),5);
    assert.equal(await p.locator('[data-letter="雷"]').count(),0);
    await tap('[data-tab="list"]');await tap('#mixMore');
    await mix('水力');await tap('#pinWord');await tap('#mixMore');await mix('火山');await tap('#wordClose');
    await p.goto(url);await p.waitForSelector('#bNew');
    assert.deepEqual(await p.evaluate(()=>[__game.S.spellbook,__game.S.pinnedSpell,__game.S.coins,__game.S.deck]),[['火山','水力'],'水力',47,['一','火']]);
    const saved=await storage();
    for(const key of ['hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2'])assert.equal(saved[key],before[key]);
    console.log('PASS 모험 도감과 고정 저장, 다른 칸 유지');
    await p.goto(url+'&practice=pair');await p.waitForSelector('#wordMix');
    await tap('#wordMix');assert.equal(await p.locator('[data-letter]').count(),59);
    await mix('火父');assert.equal(await p.locator('#castWord').count(),0);
    await tap('#erase');await tap('#clue');assert.match(await p.textContent('.inscription'),/힌트/);
    await tap('#erase');await mix('火山');assert.equal(await p.locator('#castWord').isDisabled(),true);
    await tap('#erase');await pick('火');await pick('山');await tap('#reverseWord');await tap('#compose');await tap('#pinWord');
    await tap('#erase');await mix('火山');await tap('[data-tab="list"]');await tap('[data-sort="ready"]');
    assert.equal(await p.locator('[data-word]').count(),1);
    await tap('[data-sort="area"]');assert.equal(await p.locator('[data-word]').count(),2);
    await tap('#wordClose');assert.match(await p.textContent('#surge'),/山火/);
    assert.deepEqual(await p.evaluate(()=>[audit.b.ink,audit.b.turn,__game.S.spellbook]),[4,1,['山火','火山']]);
    console.log('PASS 연습 격리, 힌트, 순서 변경, 중복, 비용, 정렬, 고정');
    await p.evaluate(()=>{
      Object.assign(audit.b,{ink:10,turn:2});
      WORD_LINKS.landed(audit.b.en[0],'水力',1);
      audit.renderCards();
    });
    await tap('#linkCast');
    assert.equal((await p.textContent('[data-slot="0"]')).trim(),'雷');
    assert.equal(await p.textContent('[data-slot="1"]'),'?');
    assert.equal(await p.evaluate(()=>__game.S.spellbook.includes('雷光')),false);
    await pick('光');await tap('#compose');
    assert.match(await p.textContent('.chainNote'),/감전 ×1.5/);
    await tap('#wordClose');
    assert.match(await p.textContent('#linkCast'),/雷光/);
    console.log('PASS 미발견 연계 힌트 → 직접 조합 → 연계 바로가기');
    const report=await p.evaluate(async()=>{
      const {all,words,known,lock,discover}=WORDS;
      const check=(ok,note)=>{if(!ok)throw Error(note)};
      const s={learned:DATA.ORDER.slice()},b=audit.b;
      const c=document.createElement('canvas');c.style.cssText='width:280px;height:140px';document.body.appendChild(c);
      window.matrixTest=true;
      check(!discover({learned:['水']},'水力')&&!discover(s,'火父'),'미학습');
      check(words.六月.name==='유월'&&words.十月.name==='시월'&&words.雷光.name==='뇌광','독음');
      check(words.火力.burn&&words.水力.all&&words.水力.shield&&words.大風.flyBonus,'대표 마법');
      for(const h of all){
        const k=h.key;
        check(h.name&&h.meaning&&h.desc&&h.cost>=2&&h.cost<=5&&h.pow*(h.hits||1)<=64,k+' 범위');
        check(discover(s,k)&&!discover(s,k),k+' 중복');
        check(lock(s,{...b,ink:h.cost-1},k)&&lock(s,{...b,support:'大'},k)&&!lock(s,{...b,ink:10,cds:{}},k),k+' 조건');
        const stop=INK_ART.preview(c,h);
        check(c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v),k+' 그림');stop();
        const pending=audit.writeSpell(k);await Promise.resolve();
        check(document.querySelector('.whead').textContent.includes(k),k+' 제목');
        document.querySelector('#wCancel').click();check((await pending).cancel,k+' 취소');
        Object.assign(b,{hp:10,max:100,ink:10,cds:{},attack:1,combo:0,big:1,power:0,shield:0,tgt:0});
        for(const e of b.en)Object.assign(e,{hp:1000,max:1000,el:'중립',fly:false,weak:0,burn:0,stun:0,mark:null});
        await audit.castSpell(k,{g:{m:1,gold:false,t:'시험'}});
        for(const [i,e] of b.en.entries()){
          const hit=!i||h.all;
          check(1000-e.hp===(hit?(h.pow+(k==='一心'?4:0))*(h.hits||1):0),k+' 피해 '+i);
          check(e.burn===(hit&&h.burn?2:0)&&e.weak===(hit&&h.weak||0),k+' 상태');
          if(h.stun===1&&hit)check(e.stun===1,k+' 기절');
        }
        check(b.hp===10+Math.round(100*(h.pct||0))&&b.shield===(h.shield||0),k+' 체력과 방패');
        check(b.ink===10-h.cost+(h.inkGain||0)&&(!h.cd||b.cds[k]===h.cd+1),k+' 먹물과 대기');
      }
      for(const [k,el,dmg,fly,veil] of [['火力','金',96],['火力','火',24],['水力','火',76],['大風','火',57,true],['四月','墨',28],['白光','墨',85],['白金','墨',37,false,'風'],['大風','墨',10,false,'風']]){
        Object.assign(b.en[0],{hp:1000,el,fly,veilKey:veil});b.ink=10;
        await audit.castSpell(k,{g:{m:1,gold:false,t:'시험'}});
        check(1000-b.en[0].hp===dmg,k+' 특수 계산 '+(1000-b.en[0].hp));
      }
      const cast=async key=>{
        b.ink=10;const hp=b.en.map(e=>e.hp);
        await audit.castSpell(key,{from:{x:200,y:160},g:{m:1,gold:false,t:'연계 시험'}});
        return b.en.map((e,i)=>hp[i]-e.hp);
      };
      const [a,d]=b.en;
      const clear=()=>{
        Object.assign(b,{turn:1,tgt:0,cds:{},ink:10});
        for(const e of b.en)Object.assign(e,{hp:1000,el:'중립',fly:false,charging:false,veilKey:null,mark:null,stun:0});
      };
      clear();await cast('水力');
      check(!WORD_LINKS.suggest(b,s),'같은 턴 발동 금지');
      b.turn=2;
      check(WORD_LINKS.suggest(b,s).key==='雷光','뇌광 안내');
      check(!WORD_LINKS.suggest(b,{learned:['水','力']}),'미학습 힌트');
      const hint=WORD_LINKS.suggest(b,{learned:[...'水力雷光']});
      check(!hint.found&&hint.key==='雷光','미발견 힌트');
      await cast('一');b.turn=3;
      check((await cast('雷光')).join()==='56,56'&&!a.mark&&!d.mark,'충전 후 두 대상 감전');
      clear();await cast('水力');b.turn=4;
      check((await cast('雷光')).join()==='37,37','만료');
      clear();await cast('火力');b.turn++;
      check((await cast('大風')).join()==='55,41','한 대상만 불바람');
      b.turn++;check((await cast('大王')).join()==='90,0','연속 내려찍기');
      clear();a.charging=true;d.charging=true;await cast('中止');
      check(!a.charging&&a.stun===1&&d.charging,'선택한 적의 필살기만 취소');
      b.turn++;b.tgt=1;
      check(!WORD_LINKS.suggest(b,{learned:[...'大王'],spellbook:['大王']}),'다른 대상 추천 방지');
      b.tgt=0;check((await cast('大王'))[0]===90,'빈틈 협공');
      clear();await cast('中止');b.turn++;
      check((await cast('國軍')).join()==='66,0'&&!a.mark,'국군 3연타에 한 번의 배율');
      clear();await cast('中止');b.turn++;a.hp=1;
      check((await cast('國軍')).join()==='1,32','연타로 대상을 바꾸면 연계 배율 종료');
      clear();a.veilKey='光';await cast('白金');
      check(a.hp===963&&!a.veilOff,'백금은 관통 후 장막 유지');
      clear();__game.S.party=['bau','kkaebi','hwiri','iseul'];
      check((await cast('一心'))[0]===44,'일심 상한');
      return [known(s).length,new Set(all.map(h=>h.shape)).size,new Set(all.map(h=>h.move)).size,all.filter(h=>[...h.key].every(c=>DATA.GRADE[c]==='8급')).length];
    });
    assert.deepEqual(report,[280,22,30,207]);assert.deepEqual(await storage(),saved);
    assert.deepEqual(errors,[]);
    console.log('PASS 피해, 대상, 회복, 방패, 먹물, 대기, 속성, 쓰기 취소, 그림',report);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

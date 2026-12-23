// node tests/spell-turns.js preview.html
// 고정된 피해 주사위로 같은 적을 때린다. 자동 명필 모드 없이 매번 패드에 획을 쓴다.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
    const html=fs.readFileSync(process.argv[2],'utf8')
      .replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
      .replace('window.__game = {','window.probe=()=>B; window.__game = {')
      .replace('rnd(0.92, 1.08)','1').replace('rnd(0.85, 1.15)','1');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort());
    const card=c=>'#cards button[data-c="'+c+'"]',tap=s=>p.locator(s).tap();
    const start=async()=>{
      await p.goto('http://127.0.0.1/index.html?practice=hanbal&lowgfx');
      await p.waitForSelector(card('水'));assert.deepEqual(errors,[]);
    };
    const turn=async(n,ink,hp,foe)=>{
      await p.waitForFunction(t=>document.querySelector('#turnPlan:not([hidden]) strong')?.textContent===t+'턴',n);
      const actual=await p.evaluate(()=>{const b=probe();return [b.turn,b.ink,b.hp,b.en[0].hp]});
      console.log('turn / ink / hp / boss',actual);assert.deepEqual(actual,[n,ink,hp,foe]);
      assert.deepEqual(errors,[]);
    };
    const draw=async ch=>{
      await p.waitForFunction(c=>document.querySelector('.whead .hz')?.textContent===c,ch);
      await p.waitForTimeout(275);
      assert.match(await p.locator('.spellInfo').textContent(),/먹물 [0-9]+/);
      const result=await p.evaluate(c=>{
        const svg=document.querySelector('#pad svg'),rect=svg.getBoundingClientRect(),pad=Math.round(.07*rect.width),s=(rect.width-2*pad)/1024;
        const trace=(type,[x,y])=>svg.dispatchEvent(new MouseEvent('mouse'+type,{clientX:rect.x+pad+x*s,clientY:rect.y+pad+(900-y)*s,bubbles:true}));
        const cues=[];
        for(const line of HANJA_STROKES[c].medians){
          const dot=svg.querySelector('.strokeCue circle');
          cues.push(dot && Math.abs(+dot.getAttribute('cx')-pad-line[0][0]*s)<1 && Math.abs(+dot.getAttribute('cy')-pad-(900-line[0][1])*s)<1);
          trace('down',line[0]);
          for(let i=1;i<line.length;i++){
            const [x,y]=line[i-1],[u,v]=line[i],n=Math.ceil(Math.hypot(u-x,v-y)/24);
            for(let j=1;j<=n;j++)trace('move',[x+(u-x)*j/n,y+(v-y)*j/n]);
          }
          trace('up',line.at(-1));
        }
        return cues.every(Boolean)&&!svg.querySelector('.strokeCue');
      },ch);
      assert.ok(result,'획 표시 '+ch);
      await p.waitForFunction(c=>document.querySelector('.whead .hz')?.textContent!==c,ch);
    };
    const cast=async c=>{await tap(card(c));await draw(c)};
    await start();
    assert.deepEqual(await p.locator('.rackName').allTextContents(),['공격','강화','상태','회복']);
    await tap('#wordMix');await tap('[data-letter="水"]');await tap('[data-letter="力"]');await tap('#compose');
    await tap('#castWord');await draw('水');await p.waitForSelector('#wCancel');await tap('#wCancel');
    await turn(1,4,76,210);await tap('#surge');await draw('水');await draw('力');
    await turn(2,2,73,53); // 水力 38 × 1.725 × 1.2 × 2 / 방패로 11 → 3
    await start();await cast('水');await turn(2,4,65,102);
    await cast('心');await turn(2,1,76,102);
    assert.equal(await p.locator(card('大')).getAttribute('aria-disabled'),'true');
    const locked=await p.locator(card('大')).boundingBox();
    await p.touchscreen.tap(locked.x+15,locked.y+15);assert.equal(await p.locator('#pad').count(),0);
    await cast('一');await turn(3,4,65,81);
    await start();await cast('大');await turn(1,3,76,210);
    await tap(card('水'));await tap('#wCancel');await turn(1,3,76,210);
    await cast('一');await turn(2,6,65,170);
    assert.equal(await p.locator(card('大')).getAttribute('aria-disabled'),'true');
    await cast('止');await turn(2,3,65,170);await cast('一');await turn(3,6,65,149);
    const touch=await p.context().newCDPSession(p);
    async function replace(old,ch){
      const {x,y}=await p.locator(card(old)).boundingBox();
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+20,y:y+20}]});
      await p.waitForSelector('.swapBook');
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await tap('[data-pick="'+ch+'"]');await tap('#swapCard');
      assert.equal(await p.locator('#pad').count(),0);
      assert.ok(await p.evaluate(c=>__game.S.deckEdited&&__game.S.deck.includes(c),ch));
    }
    await replace('止','先');await turn(3,6,65,149);
    await cast('先');await turn(3,4,65,149);await tap('#endTurn');await turn(4,6,65,149);
    await replace('先','止');
    assert.equal(await p.locator(card('止')).getAttribute('aria-disabled'),'true');
    await replace('止','先');
    assert.equal(await p.locator(card('先')).getAttribute('aria-disabled'),'true');
    await replace('先','敎');await tap(card('敎'));await tap('#wCancel');await turn(4,6,65,149);
    await replace('敎','年');await cast('年');await turn(4,9,65,149);
    assert.equal(await p.locator(card('止')).count(),0);
    await replace('年','止');await cast('水');await turn(5,9,65,24);
    assert.equal(await p.locator(card('止')).getAttribute('aria-disabled'),'false');
    await p.goto('http://127.0.0.1/index.html?practice=chain&lowgfx');
    await p.waitForSelector('#surge');
    assert.match(await p.textContent('#surge'),/水力/);
    await tap('#surge');await draw('水');await draw('力');
    await p.waitForSelector('#linkCast');
    assert.match(await p.textContent('#linkCast'),/雷光/);
    assert.match(await p.textContent('#turnHint'),/감전 ×1.5/);
    assert.deepEqual(await p.evaluate(()=>probe().en.map(e=>e.hp)),[363,441]);
    await tap('#linkCast');await p.waitForSelector('#wCancel');
    assert.match(await p.textContent('.spellInfo'),/감전 ×1.5/);
    await tap('#wCancel');await p.waitForSelector('#linkCast');
    assert.equal(await p.evaluate(()=>probe().ink),10);
    await tap('#linkCast');await draw('雷');await draw('光');
    await p.waitForFunction(()=>document.querySelector('#turnPlan:not([hidden]) strong')?.textContent==='3턴');
    // 37 × 1.725 × 1.2 × 1.08(연속 명필) × 1.5(감전) = 124.0758
    assert.deepEqual(await p.evaluate(()=>probe().en.map(e=>[e.hp,!!e.mark])),[[239,false],[317,false]]);
    assert.equal(await p.locator('.castArt').count(),0);
    assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).filter(k=>/^hanja-(preview|adventure)/.test(k))),[]);
    assert.deepEqual(errors,[]);console.log('PASS');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});

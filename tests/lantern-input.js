// node tests/lantern-input.js preview.html  ·  출제 시점의 문제만 복사하고 이후는 실제 버튼으로 푼다.
const assert=require('node:assert/strict'),fs=require('node:fs');
const kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await require('playwright')[kind].launch(kind==='webkit'?{}:{
    executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  try{
    const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000);
    let body=fs.readFileSync(process.argv[2],'utf8');
    if(process.env.NO_FRAMES)body=body.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body}):r.abort());
    const url='http://127.0.0.1/hanja-magic-adventure-preview/?story=kkaebi&lowgfx&autotest';
    const tap=q=>p.locator(q).tap(), kn=i=>tap('[data-kn="'+i+'"]');
    const tile=(group,i)=>tap('.mf'+group+' button:nth-child('+(i+1)+')');
    await p.goto(url+'&play=yard');await p.waitForSelector('.mfList');
    await p.evaluate(()=>{
      MOON_BOARDS.forEach((draw,id)=>MOON_BOARDS[id]=(c,q,l)=>{
        window.sample=structuredClone(q);
        return draw(c,q,l);
      });
    });
    for(let id=0;id<8;id++){
      await tap('[data-play="'+id+'"]');await kn(id===5?3:1);
      await p.waitForSelector('.mfBoard');
      const q=await p.evaluate(()=>sample);
      if(id===0){
        const moves=await p.evaluate(()=>MOON_PUZZLES.fill(sample));
        const [i,a]=moves[0];
        const pos=async selector=>{
          const r=await p.locator(selector).boundingBox();
          return {x:r.x+r.width/2,y:r.y+r.height/2};
        };
        const src=await pos('.mfTray button:nth-child('+(i+1)+')'),dst=await pos('.mfTiles button:nth-child('+(a+1)+')');
        await p.mouse.move(src.x,src.y);await p.mouse.down();await p.mouse.move(dst.x,dst.y,{steps:5});await p.mouse.up();
        assert.equal(await p.locator('.mfTiles .placed').count(),q.pieces[i].length);
        await tap('.mfUndo');assert.equal(await p.locator('.mfTiles .placed').count(),0);
        for(const [k,j] of moves){await tile('Tray',k);await tile('Tiles',j)}
      }else if(id===1){
        const answer=await p.evaluate(()=>MOON_PUZZLES.findSum(sample));
        await tile('Coins',q.bank.indexOf(answer[0]));
        for(const cmd of ['back','1']){
          await tap('.mfSwitch');await kn(cmd);
          assert.equal(await p.locator('.mfCoins .chosen').innerText(),String(answer[0]));
          assert.deepEqual(await p.evaluate(()=>sample),q);
        }
        await tile('Coins',q.bank.indexOf(answer[1]));
      }else if(id===2){
        for(const i of q.path){
          const {target,rot,period}=q.tiles[i];
          for(let n=(target-rot%period+period)%period;n>0;n--)await tile('Pipe',i);
        }
      }else if(id===3){
        for(const k of new Set(q.cards)){
          await tile('Pairs',q.cards.indexOf(k));await tile('Pairs',q.cards.lastIndexOf(k));
        }
      }else if(id===4){
        for(const [i,c] of q.cells.entries())if(!c){
          await tile('Grid',i);await tile('Keys',q.solution[i]-1);
        }
      }else if(id===5){
        for(const seq of q.patterns){
          await p.waitForSelector('.mfReplay:enabled');
          const keys=seq.slice().reverse();
          await tile('Drums',keys.shift());await tap('.mfSwitch');await kn('back');
          assert.equal(await p.locator('.mfNotes .hit').count(),1);
          for(const k of keys)await tile('Drums',k);
        }
      }else if(id===6){
        for(const i of q.gaps)await tile('ChoicesArt',q.bank.indexOf(q.line[i]));
      }else{
        await tile('Odd',q.indices[0]);
        await tile('Odd',Array.from({length:q.n**2},(_,i)=>i).find(k=>!q.indices.includes(k)));
        assert.equal(await p.locator('.mfOdd .good').count(),0);
        for(const i of q.indices)await tile('Odd',i);
      }
      await p.waitForSelector('.mfResult');
      const [wins,clean]=await p.evaluate(i=>[__game.S.night.yard.won[i],__game.S.night.yard.clean[i]],id);
      assert.deepEqual([wins,clean],[1,id===7?0:1]);console.log('직접 조작',id);
      if(id===7){
        await kn('again');await p.waitForSelector('.mfBoard');
        assert.notDeepEqual(await p.evaluate(()=>sample),q);
        await tap('.mfSwitch');await kn(3);
        assert.equal(await p.locator('.mfOdd button').count(),36);
        await tap('.mfExit');
      }else await kn('back');
    }
    await tap('.knBack');await p.waitForSelector('.knIntro');
    await p.evaluate(()=>sessionStorage.setItem('hanja-kkaebi-preview-v1',JSON.stringify({step:2})));
    await p.goto(url);await kn('start');await p.waitForFunction(()=>!ENGINE.E.frozen&&NIGHT.next()?.id==='gate');
    await p.evaluate(()=>{const e=NIGHT.next();ENGINE.E.hero.position.set(e.x,0,e.z+1)});
    await tap('.knLead');await p.waitForSelector('.mfTiles');
    const progress=await p.evaluate(()=>{
      const b=document.querySelector('.mfHelp');
      for(let n=0;n<12&&!document.querySelector('.mfWin');n++)b.click();
      const r=JSON.parse(sessionStorage.getItem('hanja-kkaebi-preview-v1'));
      return [r.bridge,r.yard.won[0],!!document.querySelector('.mfWin')];
    });
    assert.deepEqual(progress,[1,2,true]);await p.reload();await p.waitForSelector('.knIntro');
    assert.equal(await p.evaluate(()=>__game.S.night.bridge),1);
    assert.deepEqual(errors,[]);console.log('돌다리 성공 연출 중 저장과 재접속 통과');
  }catch(e){
    console.error(await p.evaluate(()=>document.body.innerText.slice(-175)).catch(()=>kind+' 화면 종료'));throw e;
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

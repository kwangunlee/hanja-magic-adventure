// node tests/lantern-yard.js /tmp/game.html  ·  여덟 놀이와 전체 단계의 실제 화면 입력
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  try{
    const p=await b.newPage({viewport:{width:740,height:360},isMobile:true,hasTouch:true});
    let html=fs.readFileSync(process.argv[2],'utf8');
    if(process.env.NO_FRAMES)html=html.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='warning'&&/Error:/.test(m.text()))errors.push(m.text())});
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
    await p.goto('http://127.0.0.1/hanja-magic-adventure-preview/?story=kkaebi&play=yard&lowgfx&autotest');
    p.setDefaultTimeout(15000);
    const tap=sel=>p.locator(sel).tap(),kn=id=>tap('[data-kn="'+id+'"]');
    await p.waitForSelector('.mfList');
    for(let id=0;id<8;id++){
      for(let l=0;l<(id===4?7:4);l++){
        if(id===4&&l===4)await p.setViewportSize({width:1024,height:768});
        if(id===6)await p.setViewportSize({width:667,height:320});
        await tap('[data-play="'+id+'"]');await kn(l);
        if(id===5){
          for(let j=0;j<3;j++){
            await p.waitForSelector('.mfReplay:enabled');
            const pads=await p.locator('.mfDrums button').all();
            const pattern=await p.evaluate(async()=>{
              const btn=document.querySelector('.mfReplay'),seq=[];
              const o=new MutationObserver(()=>{
                const k=[...document.querySelectorAll('.mfDrums button')].findIndex(b=>b.classList.contains('lit'));
                if(k>=0)seq.push(k);
              });
              o.observe(document.querySelector('.mfDrums'),{subtree:true,attributeFilter:['class']});
              btn.click();
              while(btn.disabled)await new Promise(r=>setTimeout(r,10));
              o.disconnect();return seq;
            });
            assert.equal(pattern.length,[3,4,5,5][l]+j);
            if(l===3)pattern.reverse();
            for(const k of pattern)await pads[k].tap();
          }
        }else{
          await p.waitForSelector('.mfBoard');
          const overflow=await p.evaluate(()=>{
            const bounds=document.querySelector('.mfFrame').getBoundingClientRect();
            return [...document.querySelectorAll('.mfFrame button')].some(b=>{
              const r=b.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||r.bottom>bounds.bottom+4;
            });
          });
          assert.equal(overflow,false,'화면 범위 '+id+' '+l);
          const solved=await p.evaluate(()=>{
            for(let n=0;n<64;n++){
              if(document.querySelector('.mfWin'))return n;
              const help=document.querySelector('.mfHelp');
              help.click();help.click();
            }
            return -1;
          });
          assert.ok(solved>0,'힌트로 완성 '+id+' '+l);
        }
        await kn('back');
        console.log('성공',id,l);
      }
    }
    const wins=[4,4,4,4,7,4,4,4];
    const y=await p.evaluate(()=>__game.S.night.yard);
    assert.deepEqual(y.won,wins);
    assert.deepEqual(y.rank,wins.map(()=>1));
    assert.equal(y.dust,7*(3+5+7+9)+7*6+12+8);
    await tap('[data-k=album]');await tap('[data-lamp="2"]');
    await tap('[data-k=up]');await tap('[data-k=equip]');await tap('[data-k=back]');
    await p.reload();await p.waitForSelector('.mfList');
    const saved=await p.evaluate(()=>__game.S.night.yard);
    assert.deepEqual(saved.won,wins);assert.equal(saved.favorite,2);
    assert.equal(saved.rank[2],2);assert.equal(saved.dust,y.dust-12);
    console.log('35단계 · 오늘의 세 등불 · 별가루 · 등불 꾸미기와 동행 재접속 통과');
    await tap('.knBack');await p.waitForSelector('.knIntro');
    assert.equal(await p.evaluate(()=>__game.S.night.step),0);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

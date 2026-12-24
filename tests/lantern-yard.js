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
    await p.waitForSelector('.kpMenu');
    for(let id=0;id<8;id++){
      for(let l=0;l<(id===4?7:3);l++){
        if(id===4&&l===4)await p.setViewportSize({width:1024,height:768});
        if(id===6)await p.setViewportSize({width:667,height:320});
        await tap('[data-play="'+id+'"]');await kn(l);
        if(id===5){
          for(let j=0;j<3;j++){
            await p.waitForSelector('.knReplay:enabled');
            const pads=await p.locator('.knDrums button').all();
            const pattern=await p.evaluate(async()=>{
              const btn=document.querySelector('.knReplay'),seq=[];
              const o=new MutationObserver(()=>{
                const k=[...document.querySelectorAll('.knDrums button')].findIndex(b=>b.classList.contains('lit'));
                if(k>=0)seq.push(k);
              });
              o.observe(document.querySelector('.knDrums'),{subtree:true,attributeFilter:['class']});
              btn.click();
              while(btn.disabled)await new Promise(r=>setTimeout(r,10));
              o.disconnect();return seq;
            });
            assert.equal(pattern.length,2+l+j);
            for(const k of pattern)await pads[k].tap();
          }
        }else{
          await p.waitForSelector('.kpBoard');
          const overflow=await p.evaluate(()=>{
            const bounds=document.querySelector('.kpPanel').getBoundingClientRect();
            return [...document.querySelectorAll('.kpPanel button')].some(b=>{
              const r=b.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||r.bottom>bounds.bottom+4;
            });
          });
          assert.equal(overflow,false,'화면 범위 '+id+' '+l);
          const solved=await p.evaluate(()=>{
            for(let n=0;n<32;n++){
              if(document.querySelector('.kpWon'))return n;
              document.querySelector('.kpHelp').click();
              const b=document.querySelector('button.hint');
              if(!b)return -1;
              b.click();
            }
            return -1;
          });
          assert.ok(solved>0,'힌트로 완성 '+id+' '+l);
        }
        await kn('back');
        console.log('성공',id,l);
      }
    }
    await tap('.knBack');await p.waitForSelector('.knIntro');
    assert.equal(await p.evaluate(()=>__game.S.night.step),0);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

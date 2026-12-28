// BROWSER=webkit node tests/sejong-city.js standalone.html
// 실제 버튼과 임의 문제로 16개 사건을 섞어 풀고, 중단·복습·저장·두 번째 결말을 검사한다.
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
const kind=process.env.BROWSER||'chromium';
(async()=>{
  const b=await pw[kind].launch(kind==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390},reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    p.setDefaultTimeout(25000);
    const html=fs.readFileSync(process.argv[2],'utf8').replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
      .replace('AUTO ? ms * 0.03 : ms','ms * .02');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
    const url='https://game.test/?lowgfx',tap=s=>p.locator(s).first().tap(),pick=id=>tap('[data-sj="'+id+'"]');
    const ready=()=>p.waitForFunction(()=>ENGINE.E.area?.id==='sejong'&&!ENGINE.E.frozen&&document.querySelector('#ov').hidden);
    await p.goto(url);
    await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      const s=GAME_API.S;
      Object.assign(s,{sjClassic:true,area:'sejong',pos:[0,12],diff:'normal',day:3,time:960,name:'예슬',coins:23,
        flags:{p_done:1,c1done:1,'tr:intro':1,sjWon:1,sjNut:1,sjStump:1,sjWell:1,sjBoat:1}});
      LIFE.ensure();GAME_API.save();
      for(const key of ['hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2'])localStorage.setItem(key,'untouched');
    });
    const load=async()=>{await p.goto(url);await tap('#bCont');await ready()};
    await load();
    const jobs=await p.evaluate(()=>SJ_LETTERS.jobs);
    assert.equal(new Set(jobs.map(j=>j.word)).size,16);
    assert(jobs.every(j=>j.word.length===4&&j.read.length===4&&j.example&&j.wrong&&j.tip));
    const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hanja-preview-95')));
    const visit=async id=>{
      await ready();
      await tap('#sjAtlas');
      await tap(id==='sjStage'?'[data-route="sjStage"]':'[data-pin="'+id+'"]');
      await tap('[data-act=bus]');await ready();
      assert.equal(await p.evaluate(()=>ENGINE.nearest()?.id),id);
      await p.locator('#act:visible').tap();
    };
    // 판마다 수와 배치가 달라진다. 표시된 값과 단서만 읽어서 판을 푼다.
    const play=async j=>{
      await p.waitForSelector('.play-'+j.kind);
      if(j.kind==='echo')await p.waitForFunction(()=>document.querySelector('.cityGame .sjLine')?.textContent.includes('네 차례'));
      await p.evaluate(j=>{
        const q=s=>document.querySelector('.cityGame '+s),keys=()=>[...q('.cityBoard').querySelectorAll('button')];
        const tap=i=>q('[data-key="'+i+'"]').click(),tryIt=()=>q('[data-try]').click();
        const hint=()=>q('[data-hint]').click(),line=()=>q('.sjLine').textContent;
        const take=arr=>arr.forEach(tap);
        const ids=els=>els.map(b=>+b.dataset.key);
        if(j.kind==='order'||j.kind==='pack'){
          tryIt();take(j.kind==='order'?[0,1,2,3]:[0,1,2]);tryIt();
        }else if(j.kind==='pipes'){
          for(let i=0;i<32&&q('.cityBoard');i++){
            hint();q('.clue').click();
          }
        }else if(j.kind==='maze'){
          hint();take(ids(keys().filter(b=>b.classList.contains('clue'))).slice(1));
        }else if(j.kind==='find'){
          const ch=line().trim().split(/\s+/)[2];
          take(ids(keys().filter(b=>b.textContent===ch)));
        }else if(j.kind==='balance'){
          take(ids(keys()).filter(v=>v%2===0));tryIt();
        }else if(j.kind==='sum'){
          const total=parseInt(q('strong').textContent.split('/')[1]);
          const board=keys();
          for(let mask=1;mask<(1<<board.length);mask++){
            const sel=board.filter((b,i)=>mask&(1<<i));
            if(sel.reduce((n,b)=>n+parseInt(b.textContent),0)!==total)continue;
            take(ids(sel));tryIt();break;
          }
        }else if(j.kind==='echo'){
          hint();take(line().split(' → ').map(s=>j.props.indexOf(s)));
        }
        if(q('.cityBoard'))throw Error(j.kind+' failed '+line());
      },j);
    };
    for(const i of [1,3,0,2,5,7,4,6,10,8,9,11,13,12,14,15]){
      const j=jobs[i];
      await p.evaluate(i=>GAME_API.S.diff=['easy','normal','hard'][i%3],i);
      await visit(j.id);await pick('play');
      if(i===1){await tap('[data-quit]');await visit(j.id);await pick('play')}
      await play(j);
      if(i===1){
        await pick('close');await load();
        assert((await state()).flags[j.id+'Solved']);assert(!(await state()).flags[j.id]);
        await visit(j.id);await pick('play');
      }
      await pick('use');await pick('other');
      assert(!(await state()).flags[j.id]);
      await pick('example');await pick(i===0?'join':'close');await ready();
      assert((await state()).flags[j.id]);console.log(j.place,j.name,j.kind);
    }
    await load();
    const s=await state();assert.equal(s.sjCompanion,1);assert.equal(s.coins,23+8*9);
    await visit('sjLetter0');await pick('close');await ready();
    await tap('#sjPost');await pick('go');
    await p.waitForSelector('#sjPost.near');
    await tap('#sjPost');await pick('sjLetter0');await pick('sjLetter1');await pick('ok');
    assert((await state()).flags.sjPost0);await ready();
    const reached=await p.evaluate(()=>{
      const s=GAME_API.S,failed=[];
      for(let i=0;i<8;i++){
        s.sjCompanion=i+1;
        if(!i)continue;
        const m=SJ_CITY.post(s);
        for(const j of SJ_LETTERS.jobs.slice(2*i,2*i+2)){
          const pos={x:j.at[0],z:j.at[1]+1.56},goal={x:m.at[0],z:m.at[1],guide:true};
          for(let k=0;k<2300;k++){
            const v=ENGINE.walk.steer(pos,goal,.02);
            if(v.arrived!=null)break;
            const r=Math.min(v.len,.128);ENGINE.walk.move(pos,r*v.dx,r*v.dz);
          }
          if(Math.hypot(pos.x-goal.x,pos.z-goal.z)>2.85)failed.push(j.id);
        }
      }
      s.sjCompanion=1;
      return failed;
    });
    assert.deepEqual(reached,[]);
    await visit('sjLetter0');await pick('read');await pick('try');await pick('sjLetter0');await pick('ok');
    await visit('sjLetter0');await pick('again');await play(jobs[0]);await pick('use');await pick('example');await pick('ok');
    assert.equal((await state()).coins,s.coins+4);
    await visit('sjStage');for(const v of ['내일','우리','내일','다시','만나','ok'])await pick(v);
    await load();assert((await state()).flags.sjEncore);assert.equal((await state()).coins,s.coins+16);
    await visit('sjStage');await pick('close');await ready();
    await tap('#mini');assert.match(await p.textContent('.sjAtlas header'),/8\/8.*20\/20/);await tap('[data-act=close]');
    assert(await p.evaluate(()=>['hanja-preview-95:p2','hanja-preview-95:p3','hanja-adventure-2'].every(k=>localStorage.getItem(k)==='untouched')));
    assert.deepEqual(errors,[]);
    console.log(kind,'PASS 도시 16개 사건·이어 읽기·재도전·동행·답장·두 번째 결말');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

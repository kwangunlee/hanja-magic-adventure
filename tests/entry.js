// 글월나라 입장 때 첫 수업이 누락되었거나 이전 장면이 멈춘 채 끝난 경우를 재현한다.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto((process.env.GAME_URL||'http://127.0.0.1:8766')+'/index.html?lowgfx&autotest');
    await p.waitForSelector('#bNew');
    const result=await p.evaluate(async()=>{
      const {S,PK,enterArea}=__game,E=ENGINE.E;
      Object.assign(S,{name:'다온',diff:'easy',gender:'girl',lv:3,learned:['一','大'],deck:['一','大'],
        flags:{'tr:intro':1,p_done:1,got_bag:1,portal_fire:1}});
      LIFE.ensure();
      const done=[];
      for(const area of Object.values(PK.areas).filter(a=>a.group==='glwol')){
        const intro=area.triggers.find(t=>t.id.endsWith('_in'));
        const glyph=PK.scripts[intro.s].find(([type])=>type==='learn')[1];
        S.flags['tr:'+intro.id]=1;
        E.frozen=true;
        await enterArea(area.id,'start',area.spawns.start);
        if(!S.learned.includes(glyph)||E.frozen||E.ents.some(e=>e.id===intro.id))throw Error(area.id+' 수업 복구');
        done.push(glyph);
      }
      E.frozen=true;
      await enterArea('fire','start');
      if(E.frozen||S.learned.filter(c=>c==='力').length!==1)throw Error('입장 후 잠금 또는 중복 수업');
      return done;
    });
    assert.deepEqual(errors,[]);
    assert.deepEqual(result,['力','水','止','山','風','光']);
    console.log('입구 수업 복구와 재입장 통과',result.join(' '));
  }finally{await browser.close()}
})()

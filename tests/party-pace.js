// node tests/party-pace.js 이전.html 수정판.html
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const runs=[];
    for(const file of process.argv.slice(2)){
      const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      const html=fs.readFileSync(file,'utf8').replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
        .replace('requestAnimationFrame(loop);','').replace('requestAnimationFrame(loop);','window.step=dt=>loop(last+1000*dt);');
      await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
      await p.goto('https://game.test/?lowgfx');await p.waitForSelector('#bNew');
      const result=await p.evaluate(async()=>{
        const {S,PK}=__game,E=ENGINE.E,out=[];
        Object.assign(S,{name:'호수',area:'gp',lv:7,diff:'hard',flags:{p_done:1,'tr:intro':1},deck:['一','火'],learned:['一','火']});
        LIFE.ensure();
        for(const ev of PK.areas.gp.onEnter||[])S.flags['en:'+ev.id]=1;
        for(const party of [[],['bulssi','iseul','kkaebi','bau','hwiri']]){
          S.party=party;await __game.enterArea('gp','start');
          E.ticks=[];E.onTick=E.onEncounter=E.onTrigger=E.onLeaf=null;
          let tris=0;
          for(const m of E.party)m.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});
          const row={friends:party.length,tris};
          for(const fps of [60,20,15,10,8]){
            E.hero.position.set(28,0,-1);ENGINE.placeParty();
            E.vx=E.vz=E.walkTime=0;E.stick={x:1,z:0,power:1};E.sneak=false;
            for(let i=0;i<fps*4;i++)step(1/fps);
            row[fps]=+(E.hero.position.x-28).toFixed(2);
          }
          const x=E.hero.position.x;step(8);row.resume=E.hero.position.x-x;
          E.stick=null;out.push(row);
        }
        return out;
      });
      console.log(file,result);runs.push(result);
      if(runs.length===2){
        for(const r of result){
          for(const fps of [60,20,15,10,8])assert(Math.abs(r[fps]-r[60])<.45 && r[fps]>17);
          assert(r.resume<.4);
        }
        assert.equal(result[0][10],result[1][10]);
        assert(result[1].tris<runs[0][1].tris);
        const tap=q=>p.locator(q).tap();
        await tap('#hMenu');await tap('#hSelf');await tap('[data-level="easy"]');
        await tap('[data-close]');await tap('#hSet');
        assert(await p.isChecked('#sdf-easy'));await tap('#stOk');
        await p.reload();await p.waitForSelector('#bCont');
        assert.deepEqual(await p.evaluate(()=>[__game.S.diff,__game.S.lv,__game.S.party.length,__game.S.learned.length]),['easy',7,5,2]);
      }
      assert.deepEqual(errors,[]);await p.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

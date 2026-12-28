// CHROME_PATH=/usr/bin/chromium node tests/sejong-walkers.js 수정판.html
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:844,height:390}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    // 배포본에는 관찰용 전역 변수를 두지 않는다. 시험 중에만 실제 경로를 채집한다.
    const body=fs.readFileSync(process.argv[2],'utf8')
      .replace('const root=new T.Group(),all=populate(area);','const root=new T.Group(),all=window.crowd=populate(area);')
      .replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body,contentType:'text/html'}):r.abort());
    await p.goto('https://game.test/?story=sejong&lowgfx');
    await p.waitForFunction(()=>window.crowd&&!ENGINE.E.frozen);
    const stats=await p.evaluate(()=>{
      const e=ENGINE.E,root=e.scene.getObjectByName('sjResidents');
      const visitors=crowd.filter(n=>n.route);
      const xy=n=>[n.x,n.z];
      const start=visitors.map(xy),bad=new Set(),overlap=new Set(),spots=new Set();
      const unchanged=()=>visitors.every((n,i)=>n.x===start[i][0]&&n.z===start[i][1]);
      e.camLook={};root.userData.anim(0,.1);
      if(root.visible||!unchanged())throw Error('이야기 연출 중 주민 이동');
      e.camLook=null;
      let maxDrawn=0;
      for(let step=0;step<450;step++){
        root.userData.anim(step*.1,.1);
        for(const group of root.children){
          if(group.count>group.instanceMatrix.count)throw Error('주민 그리기 용량 초과');
        }
        maxDrawn=Math.max(maxDrawn,crowd.filter(n=>n.model).length);
        for(const n of crowd){
          if(!n.seat&&ENGINE.blocked(n.x,n.z))bad.add(n.id);
          if(n.route&&e.area.spots.some(s=>Math.hypot(n.x-s.x,n.z-s.z)<1.03))spots.add(n.id);
          for(let j=0;j<n.id;j++){
            const o=crowd[j];
            if(Math.abs(n.x-o.x)<1&&Math.hypot(n.x-o.x,n.z-o.z)<.83)overlap.add(n.id+'-'+j);
          }
        }
      }
      return {total:crowd.length,movers:visitors.length,moved:!unchanged(),blocked:[...bad],overlap:[...overlap],
        spots:[...spots],models:maxDrawn,each:SJ_MAP.hubs.map(([x,z])=>crowd.filter(n=>!n.route&&Math.hypot(n.x-x,n.z-z)<6).length)};
    });
    assert.deepEqual(errors,[]);assert(stats.total>=150&&stats.movers>=90&&stats.moved);
    assert(stats.each.every(n=>n>=3));assert(stats.models>0&&stats.models<stats.total);
    for(const list of [stats.blocked,stats.overlap,stats.spots])assert.deepEqual(list,[]);
    console.log('PASS 주민 경로 45초 · 이야기 장면 · 건물과 물가 · 사건 지점',stats);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

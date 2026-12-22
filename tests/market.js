// 기존 단일 파일과 개발판에서 같은 저장 상태의 수집물 위치와 상가 이용 동선을 비교한다.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true});
    const url=(process.env.GAME_URL||'http://127.0.0.1:8766').replace(/\/$/,'');
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(/Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text())});
    const here=async(old=false)=>{
      if(old)await p.route('**/old.html*',r=>r.fulfill({contentType:'text/html',path:process.env.OLD_HTML}));
      await p.goto(url+(old?'/old.html':'/index.html')+'?lowgfx');
      await p.waitForSelector('#bNew');
      return p.evaluate(()=>{
        const {E}=ENGINE,{PK,S}=__game;
        Object.assign(S,{name:'봄',lv:3,gender:'girl',diff:'easy',area:'gp',time:780,coins:13,
          learned:['一'],deck:['一'],flags:{p_done:1,'tr:intro':1,got_bag:1,p_rain:1}});
        LIFE.ensure();
        ENGINE.loadArea(PK.areas.gp,S,'start');
        E.frozen=true;E.onEncounter=E.onTrigger=null;
        return {
          leaves:E.leaves.map(a=>a.key),
          bugs:E.ents.filter(e=>e.kind==='bug').map(e=>[e.id,e.cx,e.cz]),
          rides:E.ents.filter(e=>e.kind==='ride').map(e=>[e.id,e.x,e.z])
        };
      });
    };
    const before=process.env.OLD_HTML?await here(true):null;
    const after=await here();
    if(before)assert.deepEqual(after,before,'예전 수집물 좌표');
    const stats=await p.evaluate(()=>{
      const {E,walk}=ENGINE,{S,PK}=__game;
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const shops=()=>E.tall.filter(o=>o.userData.setSign);
      check(shops().length===7,'상점 개수');
      const erased=shops().filter(o=>o.userData.smear?.visible).map(o=>o.userData.pid);
      check(erased.length===6&&!erased.includes('arcade'),'지우개 거인 등장');
      S.flags.eraser_done=1;
      const keys=E.leaves.map(l=>l.key);
      S.leaves={gp:keys.slice(0,4)};
      ENGINE.loadArea(PK.areas.gp,S,'start');
      check(!E.leaves.some(e=>S.leaves.gp.includes(e.key)),'주운 잎이 다시 나타남');
      check(E.leaves.every((e,i)=>e.key===keys[i+4]),'남은 잎 위치가 바뀜');
      check(shops().length===7&&shops().every(o=>!o.userData.smear?.visible),'간판 복구');
      const names=new Set();
      for(const shop of shops()){
        const {windowMats}=shop.userData;
        check(windowMats.every(m=>E.decorMats.includes(m)),'야간 점등');
        names.add(windowMats[1].map);
        const {x,z}=shop.position;
        check(!walk.blocked(x,z+3)&&walk.blocked(x,z+2),'가게 앞길 또는 실내 '+x);
      }
      check(names.size===7,'간판별 글씨');
      const entrance=E.ents.find(e=>e.id==='arcade_in');
      check(!walk.blocked(entrance.x,entrance.z),'오락실 입구');
      const rows=[-5.8,-5.61,-5.1,-5,-4.7,-4.3,-3.9,-3.2,-2,-1,0,.5,.85];
      for(const z of rows)for(const sign of [-1,1]){
        const x=sign>0?6:53.5,point={x,z};
        for(let i=0;i<475;i++)walk.move(point,.1*sign,0);
        check(Math.abs((point.x-x)*sign-47.5)<.01,'상가 통과 실패 '+JSON.stringify({x,z,point}));
      }
      const remaining=E.leaves.length;
      const record=[...keys.slice(0,3),'100,65'];
      S.leaves.gp=record.slice();
      ENGINE.loadArea(PK.areas.gp,S,'start');
      check(E.leaves.length===keys.length-4&&S.leaves.gp.join('|')===record.join('|'),'옛 위치 기록 처리');
      S.leaves.gp=keys;
      ENGINE.loadArea(PK.areas.gp,S,'start');
      check(!E.leaves.length,'완료한 지역의 잎이 다시 나타남');
      return {erased,restored:names.size,walks:rows.length*2,remaining};
    });
    assert.equal(stats.remaining,after.leaves.length-4);
    assert.deepEqual(errors,[]);
    console.log({...stats,compared:!!before,leaves:after.leaves.length,bugs:after.bugs.length,rides:after.rides.length});
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

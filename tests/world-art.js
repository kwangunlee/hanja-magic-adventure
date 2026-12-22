// 지역 전체와 실제로 등록된 인물·적을 순회하고, 관절과 전투 원점이 유지되는지 검사한다.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(/Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text())});
   const url=process.env.GAME_URL||'http://127.0.0.1:8766';
   await p.goto(url+'/index.html?lowgfx');
   await p.waitForSelector('#bNew');
   const report=await p.evaluate(async()=>{
     const {PK,S}=__game,E=ENGINE.E,M=MODELS;
     const check=(ok,msg)=>{if(!ok)throw Error(msg)};
     const next=()=>new Promise(r=>requestAnimationFrame(r));
     document.querySelector('#title').hidden=true;
     Object.assign(S,{name:'봄이',gender:'girl',lv:3,diff:'easy',coins:20,time:1080,
       learned:['一','大'],deck:['一','大'],flags:{p_done:1,'tr:intro':1,got_camera:1,otter_tracks:1}});
     LIFE.ensure();
     const areas=Object.values(PK.areas),npcs=new Set(),enemies=Object.keys(DATA.ENEMIES);
     for(const a of areas){
       for(const tr of a.triggers||[])S.flags['tr:'+tr.id]=1;
       for(const n of a.npcs||[])npcs.add(ENGINE.val(n.model,S)||n.id);
       S.area=a.id;ENGINE.loadArea(a,S,'start');
       E.frozen=true;E.onEncounter=E.onTrigger=null;
       await next();
       check(E.area.id===a.id&&E.hero.visible,a.id);
       const layers=E.scene.children.filter(m=>m.userData.floorLayer!=null);
       for(const m of layers)check(m.renderOrder<0&&m.material.depthFunc===THREE.AlwaysDepth,a.id+' 바닥');
       check(E.hero.position.toArray().every(Number.isFinite),a.id+' 시작 위치');
       for(const e of E.ents)if(e.obj?.visible)check(e.obj.position.toArray().every(Number.isFinite),a.id+' '+e.id);
     }
     for(const id of new Set([...npcs,...enemies,'heroBoy','heroGirl','butdol','bulssi','bau','hwiri','iseul'])){
       check(!!M.B[id],id+' 전용 모델 누락');
       const model=M.build(id);
       for(let j=0;j<6;j++){
         M.tick(model,.37*j,j>3,{wave:!j,dt:.05});
         if(DATA.ENEMIES[id])BATTLE_ART.pose(model,.05,j*.37,true);
         model.updateMatrixWorld(true);
         model.traverse(m=>check(m.matrixWorld.elements.every(Number.isFinite),id+' 관절'));
       }
       const box=new THREE.Box3().setFromObject(model);
       check(!box.isEmpty()&&box.max.y>.12,id+' 크기');
     }
     const a=PK.areas.gp;S.area='gp';ENGINE.loadArea(a,S,'start');
     const arena=ENGINE.loadBattle(ENGINE.val(a.theme,S),['hero','butdol'],['inkblob','inkrat']);
     const hero=arena.party[0],foe=arena.foes[0],start=foe.position.clone();
     const count=arena.scene.children.length;
     BATTLE_ART.cast(hero,[foe],'火');ENGINE.camPush(.6,.56);
     await ENGINE.tween(.56,()=>{});
     for(const big of [true,false]){
       await BATTLE_ART.strike(foe,hero,big);
       check(foe.position.distanceTo(hero.position)<2.1,'타격 시점');
       BATTLE_ART.react(hero,!big);BATTLE_ART.impact(hero,'ink',!big);
       ENGINE.camShake(.3);
       await ENGINE.tween(.52,()=>{});
       check(foe.position.distanceTo(start)<1e-5,'복귀 위치');
       check(!hero.userData.reaction,'피격 잔류');
     }
     await next();
     check(count===arena.scene.children.length,'전투 효과 잔류');
     check(ENGINE.cam.position.distanceTo(arena.camBase)<.001,'카메라 원점');
     const shots=[{id:'otter',stars:3,img:'old'},{id:'otter',stars:3,img:'new'},{id:'otter',stars:2,img:'blurry'}];
     check(WILD.bestPhoto(shots,'otter',true).img==='new'&&shots[0].img==='old','액자 동점 사진');
     return {areas:areas.length,npcs:npcs.size,enemies:enemies.length};
   });
   console.log(report);
   assert.ok(report.areas>=10&&report.npcs>=22&&report.enemies>=18);
   assert.deepEqual(errors,[]);
 } finally {await browser.close()}
})()

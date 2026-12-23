// node tests/cast-views.js /path/to/index.html before /path/to/captures
// 독립 배포본의 루프를 일정 간격으로 진행한 뒤 실제 WebGL 프레임을 읽는다.
const {chromium}=require('playwright'), fs=require('node:fs'), path=require('node:path');
const assert=require('node:assert/strict');
const [file,label,out]=process.argv.slice(2);
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  try{
    const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(/Shader Error|VALIDATE_STATUS|TypeError|ReferenceError/.test(m.text()))errors.push(m.text().slice(0,500))});
    const html=fs.readFileSync(file,'utf8').replace('canvas, antialias: true','canvas, preserveDrawingBuffer:true, antialias: true')
      .replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();')
      .replace('requestAnimationFrame(loop);','').replace('requestAnimationFrame(loop);','window.step=()=>loop(last+1000/30);window.paint=renderFrame;');
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
    await p.addInitScript(()=>{let s=20049;Math.random=()=>((s=Math.imul(s,1664525)+1013904223)>>>0)/4294967296});
    await p.goto('http://127.0.0.1/cast'+(process.env.STANDARD?'':'?lowgfx'));
    await p.waitForSelector('#bNew',{timeout:90000});
    await p.evaluate(()=>{
      const {S,PK}=__game,E=ENGINE.E;
      Object.assign(S,{gender:'girl',lv:4,area:'gp',time:1290,day:2,weather:{k:'clear',until:1e8},
        flags:{p_done:1,'tr:intro':1,got_camera:1,otter_tracks:1},learned:['一','大'],deck:['一']});
      LIFE.ensure();MODELS.setHeroGender('girl');
      ENGINE.loadArea(PK.areas.gp,S,'start');
      E.onTick=E.onTrigger=E.onEncounter=null; E.frozen=false;
      E.hero.position.set(42.95,0,-2.86);E.hero.rotation.y=.27;ENGINE.placeParty();
      for(const m of [E.hero,...E.party,...E.ents.filter(q=>q.kind==='npc').map(q=>q.obj)]){
        Object.assign(m.userData,{phase:.74,blinkAt:90,idleAt:100});
      }
      E.party[0].rotation.y=.56;
      E.camLook={from:[43.28,1.84,1.28],at:[43.22,1.04,-3.25],fov:34};
    });
    for(const name of ['lantern','teacher','boy','duck','dip','bank','otter','plumage']){
      const [data,...stats]=await p.evaluate(name=>{
        const {E,R}=ENGINE, S=__game.S;
        const advance=n=>{for(let i=0;i<n;i++)step()};
        const aim=(from,at,fov=34)=>{E.camLook={from,at,fov};step()};
        const lens=(en,angle,r,y,cy)=>{
          const a=en.obj.rotation.y+angle, p=en.obj.position;
          aim([p.x+r*Math.sin(a),y,p.z+r*Math.cos(a)],[p.x,cy,p.z],30);
        };
        if(name==='lantern')advance(48);
        if(name==='teacher'){
          E.hero.rotation.y=1.07;advance(21);
          aim([44.6,1.53,.32],[43.71,1.12,-3.61],31);
        }
        if(name==='boy'){
          S.time=845;MODELS.setHeroGender('boy');
          E.scene.remove(E.hero);E.hero=MODELS.build('hero');E.scene.add(E.hero);
          Object.assign(E.hero.userData,{phase:1.06,blinkAt:90,idleAt:100});
          E.hero.position.set(11.88,0,-3.24);E.hero.rotation.y=-.59;ENGINE.placeParty();E.party[0].rotation.y=.1;
          advance(50);aim([8.92,1.62,1.14],[11.02,1.05,-3.73],30);
        }
        if(name==='duck'||name==='dip'){
          const bird=WILD.list().find(o=>o.id==='duck');
          Object.assign(bird.w,{st:name==='duck'?'swim':'dabble',t:6});
          advance(name==='duck'?37:13);
          lens(bird,name==='duck'?1.01:-1.3,1.49,.55,.18);
        }
        if(name==='bank'){
          S.time=1305;
          const animal=WILD.list().find(o=>o.id==='raccoon');
          Object.assign(animal.w,{st:'walk',t:5});advance(56);
          lens(animal,.87,1.98,.76,.33);
        }
        if(name==='otter'){
          const animal=WILD.list().find(o=>o.id==='otter');
          S.time=1110;E.camLook.subject=animal;
          Object.assign(animal.w,{st:'swim',t:6});advance(35);
          lens(animal,.63,2.18,.58,.2);
        }
        if(name==='plumage'){
          // 경로를 바꾸기 전후에도 똑같은 지점과 방향에서 깃털과 부리를 비교한다.
          const bird=WILD.list().find(o=>o.id==='duck'), pos=WILD.at(WILD.sOf(99,2.6),.45);
          Object.assign(bird.w,{st:'swim',t:7});
          S.time=845;
          advance(30);
          aim([pos.x+1.67,.67,pos.z+.91],[pos.x,.2,pos.z],30);
          bird.obj.position.set(pos.x,-.025,pos.z);
          bird.obj.rotation.y=0;
        }
        paint();
        return [R.domElement.toDataURL(),SKY.night(),R.info.render.calls,R.info.render.triangles];
      },name);
      fs.writeFileSync(path.join(out,name+'-'+label+'.png'),Buffer.from(data.split(',')[1],'base64'));
      console.log(name,...stats);
      assert.deepEqual(errors,[]);
      if(process.env.STANDARD)break;
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

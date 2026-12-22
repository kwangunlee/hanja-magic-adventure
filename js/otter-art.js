// 관평천 수달이. 물가, 동행, 아기, 집, 인형이 같은 관절을 쓴다.
(() => {
  const T=THREE, M=MODELS, {put,geo,mat,batchDollParts:batch}=M;
  const fur='#83472c', dark='#4b261e', honey='#ac6240', bib='#ffe0ab', nose='#29171c';
  const group=(parent,x,y,z)=>put(parent,new T.Group(),[x,y,z]);
  function oval(p,c,x,y,z,w,h,d,angle=0,n=12) {
    const shape=geo('otter-ball'+n,()=>new T.SphereGeometry(1,n,n*2/3));
    return put(p,new T.Mesh(shape,mat(c)),[x,y,z],[w,h,d],[0,0,angle]);
  }
  function build(){
    const root=new T.Group(), b=group(root,0,0,0), head=group(b,0,.222,.466);
    batch(b,'otter-coat',p=>{
      oval(p,fur,0,.123,-.016,.237,.209,.531,0,21);
      oval(p,honey,0,.142,.26,.207,.18,.266);
      oval(p,bib,0,.038,.168,.18,.136,.335,0,18);
      oval(p,bib,0,.104,.368,.159,.152,.186);
    });
    batch(head,'otter-head',p=>{
      oval(p,fur,0,0,0,.256,.215,.224,0,24);
      oval(p,bib,0,-.076,.074,.224,.127,.157,0,18);
      for(const s of [-1,1]){
        oval(p,fur,s*.196,.139,-.053,.072,.071,.043);
        oval(p,'#e89772',s*.201,.142,-.018,.044,.044,.018);
        oval(p,'#fff0c9',s*.057,-.04,.199,.084,.061,.059);
        oval(p,honey,s*.113,.121,.152,.036,.011,.012,s*.19);
        oval(p,'#e79576',s*.163,-.048,.178,.032,.014,.009,s*.2);
        for(let j=0;j<3;j++){
          oval(p,'#98654a',s*(.075+j*.014),-.04+(j%2)*.016,.255-j*.002,.005,.005,.005,0,9);
          oval(p,'#ffe4ba',s*.204,-.046-j*.024,.205,.09,.004,.004,s*(.12-j*.16),9);
        }
        const smile=put(p,M.TOR(.028,.005,nose,Math.PI),[s*.028,-.048,.252],1,[0,0,Math.PI]);
        smile.scale.y=.72;
      }
      oval(p,nose,0,.004,.248,.052,.032,.027);
      oval(p,'#ad7a66',-.015,.018,.272,.012,.005,.004);
    });
    const eyes=[-1,1].map(s=>{
      const eye=group(head,s*.113,.046,.196);
      oval(eye,'#241522',0,0,0,.041,.048,.029,0,15);
      oval(eye,'#9c5223',0,-.019,.022,.023,.013,.006);
      oval(eye,'#ffffff',-.011,.016,.027,.013,.013,.006).userData.eye=1;
      oval(eye,'#fff5d6',.013,-.013,.028,.005,.005,.004);
      return eye;
    });
    const tail=group(b,0,.116,-.379), tip=group(tail,0,0,-.308);
    oval(tail,fur,0,0,-.104,.141,.112,.252,0,18);
    oval(tip,fur,0,0,-.059,.086,.069,.204);
    oval(tip,fur,0,0,-.221,.049,.042,.115);
    const paws=[-1,1,-1,1].map((s,i)=>{
      const paw=group(b,s*.161,.031,i<2?.277:-.253);
      batch(paw,'otter-paw',p=>{
        oval(p,fur,0,.024,0,.075,.103,.094);
        oval(p,dark,0,-.078,.022,.077,.052,.096);
        for(const k of [-1,0,1]) oval(p,'#653222',k*.035,-.083,.093,.024,.03,.039,0,9);
      });
      return paw;
    });
    const fish=group(head,0,-.102,.258);
    batch(fish,'otter-fish',p=>{
      oval(p,'#76bac8',0,0,0,.164,.055,.048);
      oval(p,'#d9f6ed',.014,-.022,.008,.134,.037,.043);
      for(const s of [-1,1]) oval(p,'#418ca7',-.171,s*.028,0,.065,.025,.02,-s*.52);
      oval(p,nose,.113,.009,.035,.011,.011,.01);
    });
    fish.visible=false;
    root.userData={b,head,tail,tip,paws,fish,eyes};
    root.traverse(o=>{if(o.isMesh)o.castShadow=true});
    return root;
  }

  // 기존 행동에서 정한 위치와 방향은 유지하고 관절만 보간한다.
  function animate(u,mode,dt,t,age=0,left=0,carryingFish=false){
    const {b,head,tail,tip,paws,eyes,fish}=u;
    const hunt=mode==='hunt',stone=mode==='stone'||mode==='carry',groom=mode==='groom';
    const swim=hunt||mode==='catch'||mode==='carry'||mode==='swim'||mode==='torock', walk=mode==='walk', land=walk||mode==='sit';
    const eating=mode==='eat', upright=eating||groom||mode==='rock'||mode==='sit';
    const rate=walk?13:hunt?8.4:swim?5.7:eating?9:2.3;
    u.phase=(u.phase||0)+dt*rate;
    const ph=u.phase, beat=Math.sin(ph), breath=Math.sin(t*2.6), blend=1-Math.exp(-dt*12);
    const pitch=b.rotation.x+(swim?.055*beat:0);
    const mix=(key,value)=>u[key]=T.MathUtils.lerp(u[key]??value,value,blend);
    u.pitch=mix('pitch',pitch);
    u.pose=mode;
    b.rotation.x=u.pitch;
    b.rotation.y=mix('swerve',swim?.055*beat:0);
    b.rotation.z=mix('bank',b.rotation.z);
    b.position.y=mix('height',(land?0:.009*breath)+(upright?.17*Math.abs(Math.sin(u.pitch)):0));
    head.rotation.x+=walk?.05*Math.abs(beat):swim?-.04*beat:.035*breath;
    head.rotation.z=mode==='look'||mode==='sit'?.16*Math.sin(t*2.4):0;
    if(mode==='look') head.rotation.y=.29*Math.sin(t*1.8);
    if(groom)head.rotation.z=.22*Math.sin(ph*2);
    head.rotation.set(mix('nod',head.rotation.x),mix('glance',head.rotation.y),mix('tilt',head.rotation.z));
    const blink=Math.max(0,1-Math.abs(t%3.7-3.45)/.095);
    for(const eye of eyes)eye.scale.y=(1-.94*blink)*(eating?.84+.15*beat:groom?.6+.38*Math.cos(ph*2):1);
    tail.rotation.y=(swim?.29:walk?.22:.105)*Math.sin(ph-.55);
    tip.rotation.y=(swim?.39:.15)*Math.sin(ph-1.24);
    tail.rotation.x=mix('tailTilt',upright?-u.pitch*1.45:mode==='dive'?.42:.09+.07*beat);
    tip.rotation.x=swim?.13*Math.sin(ph-1.1):0;
    // 조약돌은 배 쪽으로 끌어올렸다가 두 앞발 사이에 받치고 천천히 내려놓는다.
    if(stone&&!u.pebble){
      u.pebble=group(b,0,0,0);
      oval(u.pebble,'#667d83',0,0,0,.132,.089,.112,-.24);
      oval(u.pebble,'#b6cec1',.003,.023,.006,.131,.018,.111,-.24);
    }
    const grip=Math.min(1,Math.max(0,mode==='stone'?(age-.65)/1.08:left/.82));
    if(u.pebble){
      u.pebble.visible=stone;
      if(stone){
        u.pebble.position.set(.014*beat,-.155+.136*grip,.59+.06*grip);
        u.pebble.rotation.y=.34*beat;
      }
    }
    for(let i=0;i<4;i++){
      const p=paws[i],front=i<2, s=i%2?1:-1;
      const step=ph+(i===0||i===3?0:Math.PI), lift=Math.max(0,Math.cos(step));
      p.visible=true;
      p.position.set(s*.161,.031,front?.277:-.253);
      p.rotation.set(0,0,0);
      if(walk){
        p.position.z+=.104*Math.sin(step);
        p.position.y+=.081*lift;
        p.rotation.x=-.32*lift;
      }else if(stone&&front){
        p.position.set(s*(.207-.072*grip),-.095+.096*grip,.505+.058*grip);
        p.rotation.set(-1.03,0,-s*.49);
      }else if(groom&&front){
        const rub=.5+.5*Math.sin(2*ph+s*1.1);
        p.position.set(s*(.16+.042*rub),.032+.237*rub,.579-.08*rub);
        p.rotation.set(-1.6-.45*rub,s*.24,-s*.42);
      }else if(upright&&front){
        p.position.set(s*(eating?.109:.135),eating?-.012:.01,eating?.493:.355);
        p.rotation.x=eating?-1.05+.1*beat:-.65;
      }else if(swim||mode==='dive'||mode==='look'||mode==='tub'){
        p.position.x=s*(.207+.032*Math.sin(step));
        p.rotation.x=.83+.61*Math.sin(step);
        p.rotation.z=s*(.53+.23*Math.cos(step));
      }
    }
    if(u.greeting>0){
      u.greeting=Math.max(0,u.greeting-dt);
      const a=Math.min(1,u.greeting*3,(2.2-u.greeting)*4);
      if(!eating&&mode!=='dive'){
        const wave=Math.sin(12*u.greeting);
        head.rotation.z+=.28*a;
        b.position.y+=.12*a;
        for(const eye of eyes)eye.scale.y*=1-.55*a;
        const hand=paws[1];
        hand.position.x+=a*(.128+.062*wave);
        hand.position.y+=a*(.295+.03*wave);
        hand.position.z+=.076*a;
        hand.rotation.z+=a*(1.95+.56*wave);
      }
    }
    // 같은 물고기를 입 쪽으로 이동시켜 덮치는 순간에도 모양이 이어진다.
    const chase=hunt?Math.max(0,Math.min(1,left/.95)):0;
    fish.visible=eating||hunt||mode==='catch'||(mode==='torock'&&!!carryingFish);
    if(fish.visible){
      fish.position.set(.22*chase*Math.sin(t*4),-.102+.073*chase,.258+(.46+.096*Math.cos(t*5))*chase);
      fish.rotation.set(0,chase*(-1.25+.35*beat),.15*beat);
      fish.scale.setScalar(hunt?Math.min(1,age*3):1);
    }
  }
  M.otterArt={build,animate};
})();

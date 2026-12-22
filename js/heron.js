// 관평천 왜가리. +Z가 부리 방향이고 물에 선 발을 높이의 기준으로 삼는다.
(() => {
  const T=THREE,M=MODELS,{put,mat,geo,CYL,CONE}=M;
  const pi=Math.PI,gray='#8797a8',slate='#667889',white='#f1f0e9',ink='#253143';
  const mix=(a,b,k)=>a+(b-a)*k,clamp=x=>Math.min(1,Math.max(0,x));
  function ease(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
  const joint=(p,x,y,z)=>put(p,new T.Group(),[x,y,z]);
  const oval=(p,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>put(p,new T.Mesh(geo('ardeaOval',()=>new T.SphereGeometry(1,14,10)),mat(c)),[x,y,z],[w,h,d],[rx,ry,rz]);
  const batch=(p,id,f)=>M.batchDollParts(p,'ardea-'+id,f);
  // 깃축 양쪽의 폭을 다르게 하고 끝을 둥글게 다듬는다.
  function feather(p,c,x,y,z,length,width,yaw,roll=0){
    const shape=geo('ardeaFeather',()=>{
      const coords=[],indices=[];
      for(let i=0;i<=10;i++){
        const t=i/10,r=Math.sqrt(Math.max(.001,1-(t-.45)**2/.56**2))*(1-.31*t);
        for(const k of [-1,0,1])coords.push(t,(1-k*k)*.016-.041*t*t,k*r*(1+k*.18));
        if(i)for(let k=0;k<2;k++){
          const a=i*3+k;indices.push(a-3,a-2,a,a,a-2,a+1,a,a-2,a-3,a+1,a-2,a);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(indices);
      // 양면에 서로 반대인 법선이 필요하다.
      const flat=g.toNonIndexed();flat.computeVertexNormals();g.dispose();return flat;
    });
    put(p,new T.Mesh(shape,mat(c)),[x,y,z],[length,length,width],[0,yaw,roll]);
  }
  function wing(b,side){
    const mirror=joint(b,0,0,0);mirror.scale.x=side;
    const arm=joint(mirror,.135,.078,.087),elbow=joint(arm,.44,0,-.11),wrist=joint(elbow,.55,0,.081);
    arm.rotation.order=elbow.rotation.order=wrist.rotation.order='YXZ';
    batch(arm,'arm',p=>{
      for(let i=0;i<7;i++)feather(p,i%2?slate:'#586677',i*.071,-.016,.02-i*.016,.56,.092,1.78-.053*i);
      oval(p,gray,.203,.014,-.165,.346,.09,.245,0,.18);
      for(let i=0;i<5;i++)feather(p,i%2?'#94a5b7':'#a9b7c5',.02+i*.095,.067,-.046,.34,.105,1.62,.01);
    });
    batch(elbow,'elbow',p=>{
      for(let i=0;i<9;i++)feather(p,i%2?'#354256':'#46566b',i*.061,-.013,i*.009,.525+i*.005,.093,1.59-i*.052);
      oval(p,'#92a2b2',.259,.023,-.073,.373,.074,.197,0,-.14);
      for(let i=0;i<7;i++)feather(p,i%2?'#7e91a5':'#8e9fb2',i*.079,.061,.024+i*.011,.384,.089,1.59-i*.048);
      oval(p,'#bfccd0',.268,.066,.045,.335,.046,.089,0,-.14);
    });
    batch(wrist,'primaries',p=>{
      for(let i=0;i<10;i++){
        const angle=.023+i*.115;
        feather(p,i%2?ink:'#303b51',.054-i*.009,-i*.003,.072-i*.014,.495+.218*Math.sin(.25+i*.33),.069+i*.0028,angle);
      }
      oval(p,'#40536a',.13,.013,-.09,.378,.052,.184,0,.51);
      for(let i=0;i<5;i++)feather(p,i%2?'#77889e':'#8396ac',.02,.046,.07-i*.018,.414,.071,.08+i*.215);
    });
    const folded=joint(b,0,0,0);folded.scale.x=side;
    batch(folded,'folded',p=>{
      oval(p,slate,.159,.024,-.17,.115,.184,.418,.17);
      oval(p,gray,.173,.087,-.134,.108,.141,.367,.19);
      for(let i=0;i<6;i++){
        oval(p,i<3?'#9eabb9':'#74849a',.233,.106-i*.035,-.245,.049,.045,.247,.16-i*.036);
        oval(p,i%2?ink:'#38465a',.149-i*.009,.035-i*.014,-.459,.047,.034,.229,.18);
      }
    });
    return {arm,elbow,wrist,folded,side};
  }
  function spread(w,open,phase,force,brake){
    const {arm,elbow,wrist,folded}=w,shut=1-open;
    arm.visible=open>.025;folded.visible=open<.93;
    folded.scale.set(w.side*(1-.56*open),1-.68*open,1-.2*open);
    arm.scale.set(.37+.63*open,.72+.28*open,.56+.44*open);
    const beat=Math.cos(phase),up=Math.max(0,Math.sin(phase-pi));
    arm.rotation.set(-1.29*shut+.19*brake,1.39*shut+.13,.13+force*.86*beat+.21*brake);
    elbow.rotation.set(.1*brake,-.29-.71*shut-.12*up*force,.036+.35*force*(Math.cos(phase-.73)-beat));
    wrist.rotation.set(-.23*force*up+.26*brake,.15+1.36*shut+.38*up*force,-.18-.51*force*Math.sin(phase+pi)+.19*brake);
  }
  // 매 프레임 새 메시를 만들지 않고 S자로 접는 목의 여섯 단면 사이를 잇는다.
  function neck(b){
    const N=24,K=10,g=new T.BufferGeometry(),coords=new Float32Array((N+1)*K*3),colors=[],index=[];
    const path=new T.CatmullRomCurve3(Array.from({length:6},()=>new T.Vector3()));
    for(let j=0;j<=N;j++)for(let i=0;i<K;i++){
      new T.Color((i===1||i===4)&&j>2&&j<16?'#4a5866':i>=6?'#b9c3cb':white).toArray(colors,colors.length);
      const a=j*K+i,c=j*K+(i+1)%K;
      if(j)index.push(a-K,a,c-K,c-K,a,c);
    }
    g.setIndex(index);g.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const skin=put(b,new T.Mesh(g,mat('#ffffff',{vertexColors:true,side:T.DoubleSide})));
    skin.frustumCulled=false;
    const v=new T.Vector3(),next=new T.Vector3(),prev=new T.Vector3();
    const rest=[[.025,.159],[.214,.336],[.374,.277],[.523,.191],[.68,.247],[.736,.342]];
    const air=[[.04,.19],[.018,.36],[.127,.43],[.209,.32],[.245,.348],[.242,.45]];
    const spear=[[.02,.206],[-.036,.356],[-.141,.502],[-.259,.623],[-.352,.745],[-.466,.85]];
    function bend(fold,dip,sway){
      path.points.forEach((p,i)=>{
        const k=i/5,y=mix(rest[i][0],air[i][0],fold),z=mix(rest[i][1],air[i][1],fold);
        p.set(sway*k,mix(y,spear[i][0],dip),mix(z,spear[i][1],dip));
      });
      for(let j=0;j<=N;j++){
        const t=j/N,r=.052+.074*(1-t)**3+.012*t**7;
        path.getPoint(t,v);path.getPoint(Math.max(0,t-.01),prev);path.getPoint(Math.min(1,t+.01),next);
        next.sub(prev).normalize();
        for(let i=0;i<K;i++){
          const a=i*2*pi/K,u=r*Math.sin(a),k=(j*K+i)*3;
          coords[k]=v.x+r*Math.cos(a);coords[k+1]=v.y-next.z*u;coords[k+2]=v.z+next.y*u;
        }
      }
      g.attributes.position.needsUpdate=true;g.computeVertexNormals();
      return path.points[5];
    }
    return {skin,bend};
  }
  function build(){
    const g=new T.Group(),b=joint(g,0,.93,0);
    batch(b,'body',p=>{
      oval(p,'#cfd6db',0,-.036,-.035,.207,.208,.42);
      oval(p,gray,0,.047,-.13,.211,.199,.413,.14);
      oval(p,white,0,-.024,.196,.173,.193,.199);
      for(const k of [-1,1]){
        oval(p,ink,k*.137,.015,.243,.053,.133,.095,.47);
        for(let i=0;i<3;i++)oval(p,'#eef1ee',k*(.04+i*.038),-.091,.278-i*.018,.035,.144,.045,.07+i*.21);
      }
    });
    const tail=joint(b,0,.013,-.382);
    batch(tail,'tail',p=>{
      for(let i=-4;i<=4;i++)feather(p,i%2?'#586c83':'#788a9c',i*.016,0,0,.338,.055,pi/2-i*.113);
    });
    const head=joint(b,0,.75,.36);
    batch(head,'face',p=>{
      oval(p,white,0,0,.012,.09,.09,.157);
      for(const side of [-1,1]){
        oval(p,ink,side*.055,.038,-.026,.035,.028,.133,-.099);
        oval(p,ink,side*.035,.047,-.197,.017,.013,.164,-.129,side*.056);
        oval(p,'#f6c73d',side*.079,.014,.06,.019,.025,.026);
        oval(p,'#181828',side*.096,.015,.062,.007,.014,.013);
        oval(p,'#ffffff',side*.102,.022,.068,.003,.004,.004);
      }
      put(p,CONE(.042,.39,'#edab36',null,10),[0,.001,.285],1,[pi/2+.014,0,0]);
      oval(p,'#99532a',0,-.009,.259,.039,.006,.195);
      put(p,CONE(.031,.357,'#e58a26',null,10),[0,-.021,.272],1,[pi/2-.042,0,0]);
    });
    const legs=[-1,1].map(side=>{
      const leg=joint(g,side*.069,.82,-.086),shin=joint(leg,0,-.392,0),foot=joint(shin,0,-.456,0);
      put(leg,CYL(.03,.019,.392,'#9e8253',null,9),[0,-.196,0]);
      put(shin,CYL(.022,.014,.456,'#b58b4b',null,9),[0,-.228,0]);
      oval(shin,'#897649',0,0,0,.028,.035,.028);
      batch(foot,'foot',p=>{
        for(let i=-1;i<=1;i++)oval(p,'#9c7539',i*.036,0,.079,.011,.01,.113,0,.415*i);
        oval(p,'#b39255',0,.003,-.04,.014,.012,.065);
      });
      return {leg,shin,foot,side};
    });
    g.userData={b,head,tail,neck:neck(b),wings:[wing(b,-1),wing(b,1)],legs};
    g.traverse(m=>{if(m.isMesh)m.castShadow=true});
    pose(g,0,{});
    return g;
  }
  function pose(o,t,{open=0,phase=0,force=0,fly=0,dip=0,crouch=0,tuck=0,brake=0,bank=0}){
    const {b,head,neck,tail,legs,wings}=o.userData;
    const breath=Math.sin(t*2.34)*(1-fly)*(1-dip),lift=.034*force*Math.cos(phase+pi)*fly;
    b.position.y=.93-.157*crouch-.131*dip+.009*breath+lift;
    b.rotation.set(.19*dip-.082*fly-.21*brake,0,bank);
    const glance=(1-fly)*(1-dip)*Math.sin(t*.89);
    head.position.copy(neck.bend(fly,dip,.039*glance));
    head.rotation.set(1.08*dip+.073*(1-fly)+.065*fly+.15*brake,.33*glance,-bank*.76);
    tail.rotation.x=.14-.24*brake+.06*force*Math.sin(phase-.5);
    tail.scale.x=.61+.51*brake+.35*open;
    for(const w of wings)spread(w,open,phase,force,brake);
    for(const {leg,shin,foot,side} of legs){
      const k=clamp(tuck+side*tuck*(1-tuck)*.14);
      leg.position.y=b.position.y-.11;
      const h=clamp((leg.position.y-.024)/.848),a=Math.acos(h);
      leg.rotation.x=mix(a*1.075,1.41,k);
      const sh=mix(-a*.925,1.53,k);
      shin.rotation.x=sh-leg.rotation.x;
      foot.rotation.x=pi*ease(0,.81,k)-sh;
      foot.scale.x=1-.65*k;
    }
    o.userData.h=1.57-.47*fly-.94*dip;
  }
  const duration=5.25;
  function lift(en,hero,at){
    const w=en.w,p=at(w.s);
    w.upstream=((en.x-hero.x)*p.tx+(en.z-hero.z)*p.tz)>=0?1:-1;
    w.dip=clamp((.736-en.obj.userData.head.position.y)/1.202);
    w.st='fly';w.t=0;w.leapt=false;w.touch=false;
  }
  function course(w,time,at,west){
    // 먼저 발로 밀어 떠오른 뒤 속도를 얻는다. 물길의 꺾인 부분은 양쪽 표본을 섞어 선회한다.
    const u=Math.max(0,time-.31),distance=5.36*(u-.62*(1-Math.exp(-u/.62)));
    const lateral=-west*(1.9-2.34*(1-Math.exp(-distance/2.93)));
    const s=w.s+w.upstream*distance*(1-.91*Math.exp(-distance/3.8));
    const p=at(s,0),r=.67+Math.min(distance*.54,1.42);
    const a=at(s-r,0),b=at(s+r,0),dx=b.x-a.x,dz=b.z-a.z;
    const offset=lateral/(Math.hypot(dx,dz)||1);
    return {x:.5*p.x+.25*(a.x+b.x)-dz*offset,z:.5*p.z+.25*(a.z+b.z)+dx*offset};
  }
  function tick(en,dt,t,at,west,wake){
    const {w,obj:o}=en,u=o.userData;
    const face=a=>{
      const d=Math.atan2(Math.sin(a-o.rotation.y),Math.cos(a-o.rotation.y));
      o.rotation.y+=d*(1-Math.exp(-dt*7.3));return d;
    };
    if(w.st==='away'){
      w.t-=dt;
      if(w.t>0)return;
      w.st='land';w.t=0;w.under=false;w.touch=false;
    }
    if(w.st==='fly'||w.st==='land'){
      const inbound=w.st==='land';
      w.t=Math.min(duration,w.t+dt);
      const age=inbound?duration-w.t:w.t;
      const u0=Math.max(0,age-.31);
      const p=course(w,age,at,west),ahead=course(w,age+.055,at,west);
      const yaw=age>.27?Math.atan2(ahead.x-p.x,ahead.z-p.z):w.face;
      const turning=face(yaw+(inbound?pi:0));
      const fly=ease(.21,.99,age),open=ease(.045,.51,age),tuck=ease(.31,1.17,age);
      const crouch=ease(0,.185,age)*(1-ease(.19,.355,age));
      const brake=inbound?ease(.18,.69,age)*(1-ease(.76,1.83,age)):0;
      const force=ease(.13,.43,age)*(1-.91*ease(1.77,2.34,age)+.63*ease(3.02,3.84,age));
      const phase=inbound?pi*.27-2*pi*1.43*u0:2*pi*(1.29*u0+.299*(1-Math.exp(-2*u0)));
      const bank=clamp(Math.abs(turning))*.278*Math.sign(turning)*fly;
      const dip=inbound?0:(w.dip||0)*(1-ease(0,.28,age));
      pose(o,t,{open,phase,force,fly,tuck,crouch,bank,brake,dip});
      w.y=1.18*u0+.54*(1-Math.exp(-u0*3.6));
      en.x=p.x;en.z=p.z;
      if(!inbound&&!w.leapt&&age>=.31){w.leapt=true;wake(en.x,en.z,.81)}
      if(inbound&&!w.touch&&age<=.31){w.touch=true;wake(en.x,en.z,.88)}
      if(w.t>=duration){
        if(inbound){
          w.st='stand';w.t=rnd(4,8);w.y=0;w.alarm=0;
        }else{
          w.under=true;w.st='away';w.t=rnd(40,70);en.hidden=true;o.visible=false;
        }
      }
    }else{
      en.x=w.x;en.z=w.z;w.y=0;
      if(w.newPose){o.rotation.y=w.face;w.newPose=false}else face(w.face);
      w.t-=dt;
      let dip=0;
      if(w.st==='strike'){
        const age=1.05-w.t;
        dip=ease(.12,.36,age)*(1-ease(.42,1.01,age));
        if(!w.pecked&&age>.34){
          w.pecked=true;wake(en.x+Math.sin(o.rotation.y)*.96,en.z+Math.cos(o.rotation.y)*.96,.65);
        }
        if(w.t<=0){w.st='stand';w.t=rnd(5,9)}
      }else if(w.t<=0){w.st='strike';w.t=1.05;w.pecked=false}
      pose(o,t,{dip});
    }
    if(u.shadow){
      u.shadow.position.y=.053-w.y;
      u.shadow.scale.set(1+w.y*.206,1.38+w.y*.21,1);
      u.shadow.material.opacity=.2/(1+w.y*.74);
    }
  }
  const rnd=(low,high)=>mix(low,high,Math.random());
  window.HERON={build,lift,tick};
})();

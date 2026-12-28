// 세종시의 일상. 사건 친구와 달리 길·터치·저장·미니맵을 차지하지 않는 행인들.
(() => {
  const T=THREE,M=MODELS,E=ENGINE.E,pi=Math.PI;
  const ink='#263247',paper='#fff5d5',gold='#ffbd45',brick='#d64838',aqua='#21a6a1';
  const coats=['#be4553','#147e86','#4664a6','#e68b36','#81509e','#357551','#ec6281','#3a91c8','#b95937','#6b78be'];
  const hair=['#282336','#49302a','#743d28','#554139','#242032','#97877c'];
  const joint=(p,x,y,z)=>M.put(p,new T.Group(),[x,y,z]);
  const clamp=v=>Math.min(1,Math.max(0,v));
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));

  // 머리, 팔다리와 소품의 위치만 갱신한다. 화면에 보이는 모든 주민이 여섯 번의 그리기를 공유한다.
  function painter(root,limit){
    const shadow=M.blobShadow(1),mat=M.mat('#ffffff',{roughness:.78});
    function pool(shape,max,material=mat){
      const mesh=new T.InstancedMesh(shape,material,limit*max);
      mesh.count=0;mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(mesh);
      return mesh;
    }
    const round=pool(M.geo('sj-people-ball',()=>new T.SphereGeometry(1,8,6)),34);
    const globe=pool(M.geo('sj-people-head',()=>new T.SphereGeometry(1,16,11)),5);
    const box=pool(M.geo('sj-cube',()=>new T.BoxGeometry()),19);
    const tube=pool(M.geo('sj-people-coat',()=>new T.CylinderGeometry(.74,1,1,12)),5);
    const jacket=pool(M.jacket(),1);
    const spot=pool(shadow.geometry,2,shadow.material);
    const local=new T.Object3D(),world=new T.Matrix4(),ballShadow=new T.Vector3();
    function make(n){
      const id=n.id,k=n.style,coat=coats[k%coats.length],h=hair[(k*7+id)%hair.length];
      const skin=['#ffcfaa','#e8a778','#ffd6b4','#f8b887'][id%4],trim=k%3===2?gold:paper;
      const rig=M.rig(),u=rig.userData,b=u.body,parts=[];
      rig.scale.setScalar(n.size);u.human=true;u.phase=n.phase;
      function part(mesh,parent,c,x,y,z,sx,sy=sx,sz=sx,rx=0,rz=0){
        local.position.set(x,y,z);local.scale.set(sx,sy,sz);local.rotation.set(rx,0,rz);local.updateMatrix();
        parts.push({mesh,parent,color:new T.Color(c),matrix:local.matrix.clone()});
      }
      part(spot,rig,paper,0,.021,0,1.49,1.14,1,-pi/2);
      const young=n.size<.89||n.job==='balloon'||!!n.game;
      u.hip=.714;
      part(jacket,b,coat,0,0,0,1);
      part(tube,b,k%3===1?ink:coat,0,.718,0,.23,.117,.169);
      part(tube,b,skin,0,1.249,0,.085,.175,.086);
      part(round,b,trim,0,1.208,.017,.134,.054,.102);
      part(box,b,trim,.093,1.051,.152,.077,.055,.018);
      const head=u.head=joint(b,0,1.481,0),eyes=joint(head,0,-.018,.391);
      head.scale.set(young?.608:.472,young?.632:.527,young?.627:.529);
      part(globe,head,skin,0,0,0,.421,.426,.428);
      part(globe,head,h,0,.114,-.083,.457,.402,.437);
      for(let i=-1;i<=1;i++)part(round,head,h,i*.191,.227,.276,.159,.104,.103,0,-.25+i*.31);
      for(const d of [-1,1]){
        part(round,head,skin,d*.409,-.025,.005,.084,.099,.068);
        part(round,eyes,ink,d*.141,0,.012,.047,.071,.032);
        part(round,eyes,paper,d*.141-.01,.028,.041,.015);
        part(round,head,h,d*.148,.095,.388,.082,.017,.021,0,-.126*d);
        part(round,head,'#8e392c',d*.032,-.119,.411,.039,.013,.012,0,d*.32);
        const arm=joint(b,d*.21,1.14,0),leg=joint(b,d*.105,u.hip,0);
        arm.rotation.z=d*.157;u.arms.push(arm);u.legs.push(leg);
        part(round,arm,coat,0,-.086,0,.089,.161,.095);
        part(round,arm,coat,0,-.301,.014,.073,.149,.079,-.2);
        part(round,arm,trim,0,-.409,.037,.072,.035,.075);
        part(round,arm,skin,0,-.472,.048,.054,.079,.066);
        part(tube,leg,ink,0,-.282,0,.093,.618,.105);
        part(round,leg,k%2?paper:'#512e30',0,-.644,.049,.092,.072,.141);
      }
      const job=n.job;
      const bagRoot=joint(b,0,.276,0);
      bagRoot.scale.set(.791,1.056,.61);
      const held=joint(b,0,.264,.106);held.scale.set(.768,.934,.905);
      if(job==='run'||job==='post'||job==='garden'){
        const cap=job==='garden'?gold:coat;
        part(globe,head,cap,0,.275,-.018,.478,.277,.469);
        part(round,head,cap,0,.231,job==='garden'?0:.36,job==='garden' ? .595:.346,.046,job==='garden' ? .59:.249);
        part(round,head,paper,0,.349,.435,.057,.059,.032);
      }else if(k%3===1){
        for(const d of [-1,1]){
          part(round,head,h,d*.37,.254,-.12,.173);
          part(round,head,gold,d*.402,.286,.024,.061);
        }
      }else if(k%3===2){
        part(globe,head,h,0,-.061,-.261,.453,.51,.278);
        part(round,head,coat,.328,.208,.227,.119,.074,.086);
        part(round,head,gold,.328,.208,.304,.049);
      }
      if(job==='read'||job==='map'){
        for(const d of [-1,1]){
          part(box,held,job==='read'?brick:aqua,.152*d,.716,.411,.31,.026,.32,.69,.22*d);
          part(box,held,paper,.152*d,.74,.394,.285,.034,.294,.69,.22*d);
          for(let j=-1;j<=1;j++)part(box,held,'#ac8653',d*.146,.76+j*.049,.38+j*.06,.154,.012,.013,.69,.22*d);
        }
      }else if(job==='photo'){
        part(box,held,ink,0,.806,.444,.461,.247,.162);
        part(box,held,paper,-.116,.927,.451,.11,.053,.117);
        part(round,held,'#9ccbcf',0,.80,.528,.117,.117,.067);
        part(round,held,ink,0,.8,.57,.082,.082,.052);
      }else if(job==='balloon'){
        const hand=u.arms[0];u.string=joint(hand,0,-.471,.045);
        part(box,u.string,paper,0,.64,0,.014,1.28,.014);
        part(globe,u.string,k%2?brick:aqua,0,1.53,0,.276,.353,.276);
        part(round,u.string,paper,-.12,1.675,.198,.042,.076,.034);
        part(tube,u.string,gold,0,1.18,0,.047,.087,.047);
      }else if(job==='garden'||job==='flowers'){
        const hand=u.arms[0];
        part(tube,hand,'#b87936',0,-.488,.067,.169,.248,.165);
        for(let j=0;j<4;j++)part(round,hand,[brick,gold,paper,'#56b262'][j],Math.sin(j*2)*.118,-.334,Math.cos(j*2)*.12,.098);
      }else if(job==='run'){
        part(round,head,trim,-.428,.008,.025,.094,.149,.139);
        part(round,head,trim,.428,.008,.025,.094,.149,.139);
        part(box,bagRoot,paper,0,.674,.262,.281,.166,.038);
        part(box,bagRoot,coat,0,.68,.287,.121,.068,.016);
      }else{
        const bag=job==='post'?gold:k%2?aqua:brick;
        part(box,bagRoot,bag,0,.677,-.298,.465,.468,.20);
        part(box,bagRoot,trim,0,.663,-.401,.34,.088,.027);
        for(const d of [-1,1])part(box,bagRoot,bag,d*.174,.713,.197,.059,.301,.053,0,-d*.197);
      }
      return {rig,parts,eyes};
    }
    // 공 한 개를 두 친구가 주고받는다. 공이 손에 닿으면 잠깐 멈추고 다시 던진다.
    const orange=new T.Color('#ff6626');
    function toss(n,u,t){
      const q=(t+n.game.phase)/1.48,flight=clamp((q%1-.22)/.78);
      const y=4*flight*(1-flight),from=Math.floor(q)%2===0;
      const throwing=(n===n.game.first)===from;
      const reach=Math.max(0,1-(throwing?flight:1-flight)*2);
      for(const [i,arm] of u.arms.entries())arm.rotation.set(-1.17-.58*reach,0,i?-.38:.38);
      u.head.rotation.x=-.32*y+.13*reach;
      if(n!==n.game.first)return;
      const a=n.game.first,b=n.game.other,d=.43/gap(a,b);
      const f=d+(from?flight:1-flight)*(1-2*d),x=a.x+f*(b.x-a.x),z=a.z+f*(b.z-a.z);
      world.makeScale(.181,.181,.181).setPosition(x,1.078+1.37*y,z);
      round.setMatrixAt(round.count,world);round.setColorAt(round.count++,orange);
      world.makeRotationX(-pi/2);world.scale(ballShadow.setScalar(.65-.26*y));world.setPosition(x,.073,z);
      spot.setMatrixAt(spot.count++,world);
    }
    function draw(n,t,dt,h){
      const {rig,parts,eyes}=n.model||(n.model=make(n));
      const job=n.job,u=rig.userData,near=gap(n,h)<3.8,watch=near&&!n.route&&!n.seat;
      const yaw=Math.atan2(h.x-n.x,h.z-n.z);
      const look=watch && !n.game ? .47*Math.sin(yaw-n.angle) : .16*Math.sin(t*1.3+n.phase);
      rig.position.set(n.x,n.floor,n.z);rig.rotation.y=n.angle;
      const wave=watch&&!n.met&&job==='chat'&&!LAKE_ART.reduce;
      n.met=near;
      M.tick(rig,t,!!n.route&&n.moving&&!LAKE_ART.reduce,{dt:dt||1e-7,speed:n.speed/1.78,look,still:true,wave,
        pose:n.seat?job==='read'?'read':'sit':null,seatY:.65/n.size-.47});
      eyes.scale.y=LAKE_ART.reduce?1:clamp(Math.abs((t+n.phase)%4.5-2.25)*13+.03);
      const [l,r]=u.arms,beat=Math.sin(t*2.5+n.phase);
      if(n.game)toss(n,u,t);
      else if(job==='dance'){
        const swing=Math.sin(3.4*t+n.phase);
        l.rotation.z=-1.33-.79*swing;r.rotation.z=1.33-.79*swing;
        u.body.rotation.z=.153*swing;u.body.position.y=.08*swing*swing;
      }else if(job==='map'||job==='photo'){
        l.rotation.set(-1.39,0,.36);r.rotation.set(-1.39,0,-.36);
        u.head.rotation.x=job==='map' ? .285+.04*beat:-.06;
      }else if(job==='balloon'){
        l.rotation.set(-.52,0,-.92);
        u.string.quaternion.copy(l.quaternion).invert();u.string.rotation.z=.16+.081*beat;
      }else if(job==='flowers'||job==='garden'){
        l.rotation.set(-.72,0,-.64);
      }else if(job==='chat'&&!u.act){
        r.rotation.x-=.34+.32*beat;u.head.rotation.x+=.072*beat;
      }
      rig.updateMatrixWorld();
      for(const {mesh,parent,color,matrix} of parts){
        const i=mesh.count++;
        mesh.setMatrixAt(i,world.multiplyMatrices(parent.matrixWorld,matrix));
        if(mesh!==spot)mesh.setColorAt(i,color);
      }
    }
    return draw;
  }


  function populate(area){
    const all=[],rng=WORLD.rng(817);
    const spots=area.spots,trees=SJ_MAP.trees;
    function add(x,z,angle,job,size=1,seat=false,floor=.04){
      const id=all.length;
      const n={id,x,z,angle,job,size,seat,floor,style:Math.floor(rng()*10),phase:rng()*6,speed:0};
      all.push(n);return n;
    }
    // 시설 앞 두 사람이 서로를 보되 사건 배우, 도착 지점, 출입구에 자리를 내준다.
    const trades=['map','photo','post','balloon','flowers','map','garden','flowers',
      'photo','balloon','photo','post','map','flowers','photo','map'];
    const clear=(x,z)=>!ENGINE.blocked(x,z)&&!trees.some(([a,b,r])=>(a-x)**2+(b-z)**2<(.45+r*.23)**2);
    const vacancy=(x,z)=>clear(x,z)&&!spots.some(p=>(p.x-x)**2+(p.z-z)**2<2.29**2)
      &&!all.some(n=>!n.route&&(n.x-x)**2+(n.z-z)**2<1.24**2);
    for(const j of SJ_LETTERS.jobs){
      const [x,z]=j.at,d=(j.i%2||j.i===4)?1:-1;
      const group=[];
      const play=[4,12,15].includes(j.i),dance=j.i===8||j.i===9;
      const kind=play?'catch':dance?'dance':'chat';
      for(const [side,dz,angle,job,size] of [
        [3.18,.16,dance ? .06:-1.07,kind,play ? .89:1.09],[play?5.82:4.74,1.16,dance?-.1:2.08,kind,.86],
        [-3.49,1.59,.86,trades[j.i],1.01]
      ]){
        for(const offset of [0,.84,-.75,1.72,2.46]){
          const a=x+d*side,b=z+dz+offset;
          if(vacancy(a,b)){group.push(add(a,b,angle*d,job,size));break}
        }
      }
      const resident=group.find(n=>n.job===trades[j.i]);
      if(resident&&j.i===0)resident.guest='book';
      if(resident&&j.i===10){resident.guest='mail';resident.job='post'}
      if(group.length>=2&&!dance&&group[0].job===group[1].job){
        const [first,other]=group;
        first.angle=Math.atan2(other.x-first.x,other.z-first.z);
        other.angle=first.angle+pi;
        if(play&&other.job==='catch'){
          first.game=other.game={first,other,phase:j.i*.71};
        }
      }
    }
    add(-5,9.04,.06,'read',1.02,true);
    add(5,9.04,-.18,'sit',.97,true);
    add(-4.23,13.47,1.23,'chat',1.12).guest='host';
    add(-2.79,13.83,-1.79,'balloon',.80);
    add(6.61,13.9,-1.08,'map');
    add(-6.56,6.1,1.18,'chat',.9);
    add(-5.09,6.53,-1.98,'chat',1.05);
    add(7.43,7.26,-2.65,'photo');
    add(-6.71,1.83,-.76,'photo',1.08).guest='lens';
    add(6.68,.35,-.92,'balloon',.85);
    add(-10.31,-4.36,1.1,'map',1.05);
    add(7.57,-4.33,-.41,'flowers');
    add(-6.67,-17.76,1.98,'chat',1.02);
    add(-5.28,-18.38,-1.06,'chat',.82);
    add(5.76,-18.03,-2.05,'photo').guest='light';
    // 긴 보행로는 건물·화단·물가 앞에서 끊고 보행 가능한 구간에만 왕복 길을 만든다.
    const commuters=['post','walk','run','walk','flowers','walk','balloon','run'];
    let order=0;
    function lane(x,z,a,b,job,phase,speed,floor=.04){
      const size=job==='balloon' ? .81:.9+rng()*.22;
      const n=add(x,z,Math.atan2(a-x,b-z),job,size,false,floor);
      const length=Math.hypot(a-x,b-z);
      n.route={x,z,dx:(a-x)/length,dz:(b-z)/length,length};
      n.speed=speed||((job==='run'?2.64:1.13)+rng()*.33);
      n.at=length*phase;n.sign=order++%2?1:-1;
      if(n.sign<0)n.angle+=pi;
      n.x=x+n.at*n.route.dx;n.z=z+n.at*n.route.dz;
    }
    lane(-1.7,10.61,-1.7,1.02,'post',.25);
    lane(1.53,1.54,1.53,10.75,'run',.65);
    lane(-10.28,7.49,-7.76,9.37,'walk',.28);
    lane(-1.16,-5.86,-1.16,-17.51,'walk',.52,1.26,.097);
    lane(1.12,-5.91,1.12,-15.42,'run',.21,2.78,.097);
    lane(-4.39,-1.08,2.32,-1.08,'balloon',.25);
    lane(9.16,6.42,11.23,9.79,'walk',.42);
    // 갈림길에서 이미 정해진 다른 왕복 구간과 겹치지 않도록 한다.
    function reserved(x,z){
      for(const n of all){
        if(!n.route)continue;
        const r=n.route,u=x-r.x,v=z-r.z;
        const t=Math.max(0,Math.min(r.length,u*r.dx+v*r.dz));
        if((u-r.dx*t)**2+(v-r.dz*t)**2<1.18**2)return true;
      }
      return false;
    }
    for(const path of area.paths.filter(p=>p.cityWalk)){
      for(let i=1;i<path.pts.length;i++){
        const [x,z]=path.pts[i-1],[a,b]=path.pts[i],length=Math.hypot(a-x,b-z);
        const dx=(a-x)/length,dz=(b-z)/length;
        if(Math.min(x,a)>=-15&&Math.max(x,a)<=15&&Math.abs(z)<16)continue;
        const side=order%2 ? .81:-.81;
        const ox=x-dz*side,oz=z+dx*side;
        let start=null;
        for(let t=.48;t<=length+.35;t+=.32){
          const u=ox+t*dx,v=oz+t*dz;
          const ok=t<length-.48&&(Math.abs(u)>13||Math.abs(v)>16)&&vacancy(u,v)&&!reserved(u,v);
          if(ok&&start===null)start=t;
          if(start===null||(ok&&t-start<14))continue;
          const end=t-.43;
          if(end-start>3.1){
            const job=commuters[order%commuters.length];
            lane(ox+dx*start,oz+dz*start,ox+dx*end,oz+dz*end,job,.2+.6*rng());
          }
          start=ok?t+1.33:null;
        }
      }
    }
    // 이응다리는 지도에 저장된 원형 다리의 중심선을 공유한다. 양쪽 차선에 서로 다른 속도.
    const ring=SJ_MAP.ring.slice(0,-1),edges=[];
    let length=0;
    for(let i=1;i<ring.length;i++){
      const [x,z]=ring[i-1],[a,b]=ring[i],len=Math.hypot(a-x,b-z);
      edges.push({x,z,dx:(a-x)/len,dz:(b-z)/len,start:length});
      length+=len;
    }
    for(let i=0;i<edges.length;i++){
      const e=edges[i],prev=edges[(i+edges.length-1)%edges.length];
      e.cx=(e.dx+prev.dx)/2;e.cz=(e.dz+prev.dz)/2;
      e.next=edges[(i+1)%edges.length];
    }
    for(let i=0;i<10;i++){
      const n=add(0,0,0,i%2?'run':'walk',.91+rng()*.21,false,.137);
      n.sign=i%2?-1:1;n.at=length*(i+.23)/10;n.speed=i%2?2.88:1.19;
      n.route={edges,length};
    }
    return all;
  }
  function move(n,dt,h){
    const p=n.route;
    if(!p||(!dt&&n.moving!==undefined))return;
    if(p.edges){
      n.at=(p.length+n.at+dt*n.speed*n.sign)%p.length;
    }else if(n.wait>0)n.wait-=dt;
    else{
      n.at+=dt*n.speed*n.sign;
      if(n.at>=p.length||n.at<=0){
        n.at=n.at<=0?0:p.length;
        n.sign*=-1;n.wait=n.job==='run' ? .43:1.38+.72*Math.sin(n.phase);
      }
    }
    let line=p;
    if(p.edges){
      let i=p.edges.length-1;
      while(i>0&&p.edges[i].start>n.at)i--;
      line=p.edges[i];
    }
    const {dx,dz}=line,d=n.at-(line.start||0);
    const lane=p.edges ? .75*n.sign : 0;
    let x=line.x+d*dx,z=line.z+d*dz;
    if(p.edges){
      // 코너에서 차선의 양 끝을 잇는다. 모서리를 지날 때 위치가 튀지 않는다.
      const w=d/((line.next.start||p.length)-line.start);
      x-=lane*(line.cz+(line.next.cz-line.cz)*w);
      z+=lane*(line.cx+(line.next.cx-line.cx)*w);
    }
    // 같이 걷는 일행의 앞으로 들어오면 행인 쪽에서 비켜 준다.
    let side=0;
    const dodge=v=>{
      const a=x-v.x,b=z-v.z,dist=Math.hypot(a,b);
      if(dist>1.7||side)return;
      const k=(b*dx-a*dz>=0?1:-1)*clamp((1.7-dist)*1.14);
      if(Math.abs(lane+k)<1.47&&(!p.edges||Math.sign(lane+k)===n.sign)&&!ENGINE.blocked(x-dz*k,z+dx*k))side=k;
    };
    if(Math.abs(x-h.x)<8&&Math.abs(z-h.z)<8){
      dodge(h);
      for(const m of E.party)if(m.visible)dodge(m.position);
    }
    n.offset=((n.offset||0)-side)*Math.exp(-dt*6)+side;
    if(Math.abs(n.offset)>.01&&ENGINE.blocked(x-dz*n.offset,z+dx*n.offset))n.offset=0;
    n.x=x-dz*n.offset;n.z=z+dx*n.offset;
    const goal=Math.atan2(dx*n.sign,dz*n.sign);
    n.angle=dt?n.angle+delta(goal-n.angle)*(1-Math.exp(-dt*8)):goal;
    n.moving=!(n.wait>0);
  }
  E.sceneHooks.push((scene,area)=>{
    if(area.id!=='sejong')return;
    const root=new T.Group(),all=populate(area);
    SJ_TICKET.install(scene,E.S,all);
    root.name='sjResidents';scene.add(root);
    const low=ENGINE.lowGfx||ENGINE.lowEnd,limit=low?14:24,paint=painter(root,limit);
    const frustum=new T.Frustum(),matrix=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),1.56);
    const nearby=[];
    let time=0;
    root.userData.anim=(_,dt)=>{
      root.visible=!E.camLook;
      if(!root.visible)return;
      dt=E.frozen||LAKE_ART.reduce?0:Math.min(.1,dt);
      time+=dt;
      const hero=E.hero.position,cam=ENGINE.cam;
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
      nearby.length=0;
      for(const n of all){
        move(n,dt,hero);
        n.distance=gap(n,hero);
        if(n.distance>(low?18:26))continue;
        bounds.center.set(n.x,1,n.z);
        if(frustum.intersectsSphere(bounds))nearby.push(n);
      }
      nearby.sort((a,b)=>(b.guest?1:0)-(a.guest?1:0)||a.distance-b.distance);
      for(const mesh of root.children)mesh.count=0;
      let shown=0;
      for(const n of nearby){
        if(shown===limit)break;
        paint(n,time,dt,hero);shown++;
      }
      for(const mesh of root.children){
        mesh.instanceMatrix.needsUpdate=true;
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      }
    };
    E.tick.push(root);
  });
})();

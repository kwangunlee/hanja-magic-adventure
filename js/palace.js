// 묵왕성의 돌길과 성문, 글월나라 여섯 전투장의 배경. 길의 높이와 충돌 판정은 그대로 둔다.
(()=>{
  const T=THREE,M=MODELS,{put,geo,mat}=M;
  const cube=geo('palace-stone',()=>new T.BoxGeometry());
  const gem=geo('palace-crystal',()=>new T.OctahedronGeometry());
  const loop=geo('palace-loop',()=>new T.TorusGeometry(1,.048,6,40));
  const roof=geo('palace-roof',()=>new T.CylinderGeometry(.25,1,1,4));
  const shape=(g,form,col,x,y,z,w,h=w,d=w,a=0)=>put(g,new T.Mesh(form,mat(col)),[x,y,z],[w,h,d],[0,0,a]);
  const block=(g,...a)=>shape(g,cube,...a);
  const navy='#282344',jade='#3c727d',gold='#f0ad52',bone='#fff2ac',red='#a2354f';
  const halls={
    castle:['#261b45','#762451','#ff9742','#af7ded'],
    fire:['#391e32','#993f24','#ffb23e','#ff7651'],
    forest:['#163833','#315d3e','#ffd766','#93ff9d'],
    river:['#173955','#286679','#8efbff','#ffbbcb'],
    mountain:['#36334d','#894f41','#ffd067','#ec9961'],
    sky:['#39396b','#7369ae','#6dfffc','#ffda89']
  };
  let glow,walk;
  function mist(){
    if(glow)return glow;
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d'),s=g.createRadialGradient(64,64,0,64,64,64);
    for(const [k,a] of [[0,1],[.14,.81],[.36,.36],[.71,.08],[1,0]])s.addColorStop(k,'rgba(255,255,255,'+a+')');
    g.fillStyle=s;g.fillRect(0,0,128,128);
    return glow=new T.CanvasTexture(c);
  }
  // 등불의 빛을 한 묶음으로 그린다. 화면 크기와 원근에 따라 빛의 반경도 달라진다.
  const lights=new Map();
  function glowAt(parent,positions,color,size){
    const tag=color+':'+size;
    if(!lights.has(tag))lights.set(tag,new T.PointsMaterial({color,size,map:mist(),transparent:true,opacity:.77,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
    const geom=geo('lamp-'+tag+positions.join(),()=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3)));
    const pts=new T.Points(geom,lights.get(tag));pts.renderOrder=2;parent.add(pts);
  }
  function lantern(g,x,z,col,scale=1){
    const h=put(g,new T.Group(),[x,0,z],scale);
    for(const [y,w,t,c] of [[.1,.95,.2,navy],[.25,.78,.14,jade],[.58,.42,.58,navy],[.84,.78,.14,gold],[.94,.89,.12,navy],
      [1.37,.57,.76,col],[1.77,.84,.14,navy],[1.86,.99,.07,gold]])block(h,c,0,y,0,w,t,w);
    for(const a of [-1,1])for(const b of [-1,1])block(h,red,.305*a,1.35,.305*b,.068,.79,.068);
    for(const y of [1.11,1.6])block(h,red,0,y,0,.65,.044,.65);
    shape(h,roof,jade,0,2.04,0,.81,.37,.81).rotation.y=Math.PI*.25;
    shape(h,gem,bone,0,2.36,0,.13,.21,.13);
  }
  function pavement(){
    if(walk)return walk;
    const c=document.createElement('canvas');c.width=1024;c.height=512;
    const g=c.getContext('2d'),rand=WORLD.rng(431);
    g.fillStyle='#201933';g.fillRect(0,0,1024,512);
    for(let row=0;row<6;row++)for(let j=-1;j<5;j++){
      const x=j*256+128*(row%2),y=46+70*row;
      const s=g.createLinearGradient(x,y,x+84,y+156);
      s.addColorStop(0,['#696583','#706680','#636485'][Math.floor(rand()*3)]);s.addColorStop(1,'#494564');
      g.fillStyle=s;g.fillRect(x+1,y+1,254,68);g.fillStyle='#b2a5c2';g.fillRect(x+1,y+1,254,2);
    }
    for(let i=0;i<14000;i++){
      g.fillStyle=i%2?'#29123422':'#ffe9de1f';g.fillRect(rand()*1024,rand()*512,rand()*5,rand()*3);
    }
    for(let n=0;n<2;n++){
      g.fillStyle='#31264f';g.fillRect(0,0,1024,46);
      g.strokeStyle='#f2ba66';g.lineWidth=3;
      for(let x=0;x<1024;x+=64){
        g.strokeRect(x+2,5,60,32);g.strokeRect(x+17,12,30,18);
      }
      g.translate(1024,512);g.rotate(Math.PI);
    }
    g.translate(512,256);g.strokeStyle='#ffe4ab';g.lineWidth=3;
    for(const r of [125,137,34]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);g.beginPath();g.moveTo(0,-34);g.quadraticCurveTo(44,-65,0,-114);g.quadraticCurveTo(-44,-65,0,-34);g.stroke();
    }
    const texture=new T.CanvasTexture(c);texture.encoding=T.sRGBEncoding;
    texture.wrapS=T.RepeatWrapping;texture.repeat.x=11;texture.anisotropy=4;
    walk=new T.MeshStandardMaterial({map:texture,roughness:.67,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    return walk;
  }
  function corridor(scene){
    const path=put(scene,new T.Mesh(geo('castle-paving',()=>new T.PlaneGeometry(90,3.78)),pavement()),[0,.028,0],1,[-Math.PI/2,0,0]);
    path.receiveShadow=true;
    const pos=[];
    for(const x of [-38,-30,-22,-10,-2,7,13,21,29,34])for(const k of [-1,1])pos.push(x,1.34,3.24*k);
    M.batchDollParts(scene,'palace-lamps',g=>{
      for(let i=0;i<pos.length;i+=3)lantern(g,pos[i],pos[i+2],bone);
    });
    glowAt(scene,pos,'#ff9b3e',4.75);
  }
  function door(span){
    const g=new T.Group(),wings=[],lock=new T.Group();
    // 자물쇠와 좌우 문짝을 따로 묶어 門을 쓰면 양쪽으로 열리게 한다.
    for(const side of [-1,1]){
      const wing=new T.Group();
      g.add(wing);wings.push(wing);
      M.batchDollParts(wing,'castle-wing-'+span+'-'+side,h=>{
        for(let i=0;i<span;i++){
          const x=side*(.25+i*.5);
          block(h,navy,x,1.67,0,.116,3.34,.12);
          shape(h,gem,gold,x,.45,0,.116,.23,.116);
        }
        for(const y of [.16,2.85,3.31]){
          block(h,red,side*span/4,y,0,span/2,.25,.37);
          block(h,gold,side*span/4,y+.105,0,span/2,.052,.396);
        }
        for(const x of [side*2.24,side*(span*.5-.24)]){
          block(h,navy,x,1.86,0,.54,3.72,.63);
          for(const y of [.24,.63,2.67,3.56])block(h,gold,x,y,0,.67,.12,.72);
          shape(h,gem,'#ef638c',x,4.07,0,.29,.49,.29);
        }
      });
    }
    g.add(lock);
    M.batchDollParts(lock,'castle-seal',h=>{
      for(const side of [-1,1]){
        for(const k of [-1,1])for(let i=1;i<=6;i++){
          const x=k*(.36+i*.26),y=1.96+.054*i*i*.53;
          shape(h,loop,gold,x,y,side*.29,.197,.098,.18,k*.16*i);
        }
        shape(h,loop,bone,0,1.94,.42*side,1.04);
        block(h,gold,0,1.94,.33*side,1.48,1.48,.17,Math.PI/4);
        block(h,red,0,1.94,.42*side,1.37,1.37,.15,Math.PI/4);
      }
    });
    for(const k of [-1,1]){
      const l=WORLD.label3d('門',{wd:1.02,ht:1.02,w:256,h:256,bg:'#a2354f',color:'#fff6c4',font:'"Noto Serif KR",serif',weight:900,size:212});
      l.material.emissiveMap=l.material.map;l.material.emissive.setHex(0x786552);
      l.position.set(0,1.94,k*.508);l.rotation.y=k<0?Math.PI:0;lock.add(l);
    }
    g.userData.unlock=k=>{
      const t=Math.min(1,k/.42),u=Math.max(0,(k-.24)/.76);
      lock.rotation.y=t*Math.PI;
      lock.scale.setScalar(1-t*t);
      lock.position.y=3*t*t;
      wings.forEach((wing,i)=>{wing.position.x=(i?1:-1)*u*u*(3-2*u)*(span/2+1);});
    };
    g.userData.box=[span,.9];return g;
  }
  // 달문 안쪽 먼 산과 별. 기존 무작위 장식이 달을 가리지 않게 문 뒤에 겹쳐 놓는다.
  const views=new Map();
  function ridges(id,dark,paint,accent){
    if(views.has(id))return views.get(id);
    const cv=document.createElement('canvas');cv.width=1152;cv.height=896;
    const c=cv.getContext('2d'),rand=WORLD.rng(730);
    // 세로 화면에서 달문 위로도 밤하늘이 이어지도록 원래 구도의 아래 가운데를 유지한다.
    c.scale(.5,.5);c.translate(768,1408);
    const sky=c.createLinearGradient(0,0,0,384);
    sky.addColorStop(0,dark);sky.addColorStop(.71,accent);sky.addColorStop(1,paint);
    c.fillStyle=sky;c.fillRect(-768,-1408,2304,1792);
    for(let i=0;i<160;i++){
      c.fillStyle=i%5?'#fffff5aa':bone;
      c.fillRect(rand()*768,rand()*310,1+rand()*3,1+rand()*3);
    }
    const stars=WORLD.rng(613);
    for(let i=0;i<950;i++){
      const x=stars()*2304-768,y=stars()*1670-1408;
      if (x>=0 && x<768 && y>=0) continue;
      c.fillStyle=i%3?'#c8eeff99':bone;
      c.fillRect(x,y,2+stars()*3,2+stars()*3);
    }
    for(let layer=0;layer<3;layer++){
      c.fillStyle=[paint+'99',dark+'cc',dark][layer];
      c.beginPath();c.moveTo(-768,384);
      for(let x=-768;x<=1536;x+=8){
        const y=264+35*layer-Math.min(510,Math.abs(x-384))*.26+18*Math.cos(x*.038+layer*2)+rand()*10;
        c.lineTo(x,y);
      }
      c.lineTo(1536,384);c.fill();
    }
    const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;
    const m=new T.MeshBasicMaterial({map:tex,toneMapped:false});
    views.set(id,m);return m;
  }
  function battle(scene,id){
    if(!halls[id])return;
    const [dark,paint,flame,accent]=halls[id];
    M.batchDollParts(scene,'hall-'+id,g=>{
      // 달문, 겹처마, 살창과 양편 석등
      for(const k of [-1,1]){
        for(let i=0;i<3;i++){
          const n=k*(5.7+4.2*i);
          block(g,dark,n,1.68,-6.73,4.23,3.4,.33);
          for(let j=-5;j<=5;j++)block(g,j%2?paint:jade,n+j*.35,1.93,-6.52,.081,2.47,.1);
          for(const y of [.33,.67,2.57,3.12])block(g,paint,n,y,-6.39,4.19,.15,.19);
          for(const x of [-2.08,2.08]){
            block(g,paint,n+x,1.87,-6.26,.38,3.74,.51);
            for(const y of [.32,2.96,3.37])block(g,gold,n+x,y,-6.26,.46,.102,.58);
          }
          block(g,dark,n,3.52,-6.48,4.35,.64,1.43);
          block(g,gold,n,3.21,-5.73,4.35,.069,.08);
        }
        for(const x of [4.76,8.96,12.8])lantern(g,k*x,-4.75,bone,.92);
        for(let i=0;i<5;i++){
          const x=k*(3.58+i*2.5);
          block(g,paint,x,.51,-4.96,.28,1.02,.38);
          shape(g,gem,accent,x,1.12,-4.96,.17,.26,.17);
          for(const y of [.32,.74])block(g,gold,x+k*1.25,y,-5,2.52,.084,.14);
        }
      }
      for(const r of [2.46,2.68,2.94])shape(g,loop,r===2.68?paint:gold,0,1.32,-6.57,r,r,2);
      for(let j=0;j<5;j++)block(g,j%2?paint:dark,0,.065+j*.12,-4.99-j*.37,5.94-j*.36,.17,.44);
      for(let i=-5;i<=5;i++){
        const x=i*.715,y=3.55+i*i*.027;
        block(g,jade,x,y,-6.29,.81,.37,1.71,i*.076);
        block(g,gold,x,y-.17,-5.41,.82,.082,.19,i*.076);
      }
    });
    glowAt(scene,[-8.96,1.24,-4.52,-4.76,1.24,-4.52,4.76,1.24,-4.52,8.96,1.24,-4.52],flame,5.7);
    put(scene,new T.Mesh(geo('moon-vale',()=>new T.PlaneGeometry(34.8,27.067)),ridges(id,dark,paint,accent)),[0,12.7335,-8.75]);
    const disc=geo('full-moon',()=>new T.CircleGeometry(1,56));
    put(scene,new T.Mesh(disc,new T.MeshBasicMaterial({color:bone})),[0,1.92,-8.35],.91);
    glowAt(scene,[0,1.92,-8.13],accent,7);
  }
  window.PALACE={corridor,door,battle};
})();

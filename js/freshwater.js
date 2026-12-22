// 관평천·맑은내 물고기. 머리부터 꼬리자루까지의 단면을 연결하고 종별 무늬와 지느러미를 더한다.
(() => {
  const T=THREE,M=MODELS,{put,mat}=M,cache=new Map();
  // 등, 옆구리, 지느러미, 체고의 절반, 너비의 절반, 입 높이, 꼬리 갈래 깊이
  const traits={
    pirami:['#264652','#9bc7c0','#ce8855',.293,.163,-.015,.27],
    songsari:['#6d7455','#c9d9b4','#e6c584',.244,.14,.103,0],
    bungeo:['#464532','#bca768','#8b724c',.493,.238,-.063,.214],
    goldcarp:['#894415','#fcb243','#de6325',.425,.25,-.115,.27],
    swiri:['#303e4b','#a69b81','#e3a852',.236,.137,-.061,.212],
    minnow:['#474934','#b5ad79','#a59667',.276,.158,.006,.22],
    mikkuraji:['#3e3420','#bda361','#93723d',.2,.151,-.057,0],
    catfish:['#1b2426','#655744','#5c584a',.236,.234,.018,0]
  };
  function skin(id,back,flank){
    const cv=document.createElement('canvas');cv.width=1024;cv.height=384;
    const c=cv.getContext('2d'),gradient=c.createLinearGradient(0,0,0,384);
    for(const [y,col] of [[0,back],[.24,back],[.49,flank],[.73,id==='goldcarp'?'#ffe399':'#e0ddc6'],[1,'#fff6e2']])gradient.addColorStop(y,col);
    c.fillStyle=gradient;c.fillRect(0,0,1024,384);
    let seed=617;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    if(id==='pirami')for(let i=0;i<11;i++){
      const x=298+69*i;PLAY.ellipse(c,x,164+rand()*45,15+rand()*9,68+rand()*31,'#1a556398',-.08);
    }
    if(id==='swiri'){
      for(const [y,col,h] of [[174,'#23384b',69],[214,'#ffba2b',37],[248,'#2e394b',16]]){
        c.fillStyle=col;c.fillRect(221,y,808,h);
      }
    }
    if(['catfish','mikkuraji','minnow'].includes(id)){
      for(let i=0;i<680;i++){
        const x=rand()*1024,y=rand()*262;
        PLAY.ellipse(c,x,y,rand()*13+2,rand()*10+1,rand()<.66?'#241e1575':'#dac68e40',rand()*3);
      }
      if(id==='mikkuraji')for(let i=0;i<26;i++)PLAY.ellipse(c,248+i*31,181+rand()*43,16,14,'#2f2918af',0);
    }
    if(!['catfish','mikkuraji'].includes(id)){
      const r=['goldcarp','bungeo'].includes(id)?15:9;
      for(let j=0;j<17;j++)for(let i=0;i<50;i++){
        const x=267+i*r*1.62+(j%2)*r*.81,y=23+j*20;
        c.beginPath();c.ellipse(x,y,r,r*.93,0,-1.17,1.17);c.strokeStyle='#201b1848';c.lineWidth=2.1;c.stroke();
        c.beginPath();c.ellipse(x,y,r-3,r*.93-3,0,-1.06,.32);c.strokeStyle='#fff7c64c';c.lineWidth=2.4;c.stroke();
      }
      for(let x=267;x<1024;x+=22)PLAY.ellipse(c,x,205+22*Math.sin(x*.003),2.4,1.9,'#262626a6');
    }
    for(let i=0;i<5500;i++)PLAY.ellipse(c,rand()*1024,rand()*384,rand()*2,1,'#fffad840');
    if(id!=='catfish'){
      c.lineWidth=5;c.strokeStyle='#302b2580';c.beginPath();c.moveTo(200,83);c.bezierCurveTo(271,145,277,280,181,337);c.stroke();
      c.lineWidth=3;c.strokeStyle='#f1e3bbac';c.stroke();
    }
    const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;return tex;
  }
  function create(id){
    const [back,flank,tint,h,w,mouth,fork]=traits[id],root=new T.Group();
    const cat=id==='catfish',loach=id==='mikkuraji',rice=id==='songsari',carp=id==='goldcarp',tall=carp||id==='bungeo';
    const long=cat||loach;
    // 각 단면의 중심 높이, 세로·가로 반지름은 최대 단면에 대한 비율.
    const stations=[[-1.17,mouth,.048,.04],[-1.13,mouth,.23,cat?.61:.28],[-1.05,mouth*.84,.42,cat?.86:.49],
      [-.91,mouth*.46,.61,cat?1.16:.77],[-.72,0,.83,cat?1.35:.93],[-.52,h*.024,.946,cat?1.22:1],
      [-.31,h*.04,1,1],[-.09,h*.025,.988,.91],[.21,0,long?.92:.87,long?.81:.72],[.48,0,long?.82:.65,.51],
      [.74,0,long?.69:.45,.31],[.95,0,long?.55:.34,.22],[1.09,0,long?.51:.37,.16],[1.12,0,.14,.05]];
    const geometry=new T.BufferGeometry(),verts=[],uv=[],ix=[],n=36;
    for(const [i,[x,y,a,b]] of stations.entries()){
      for(let j=0;j<n;j++){
        const th=2*Math.PI*j/n,cos=Math.cos(th),sin=Math.sin(th);
        verts.push(x,y+h*a*cos,w*b*sin);uv.push((x+1.17)/2.29,.5+.5*cos);
        const k=n*i+j,l=n*i+(j+1)%n;
        if(i)ix.push(k-n,l-n,k,l-n,l,k);
      }
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(ix);geometry.computeVertexNormals();
    const skinMat=new T.MeshStandardMaterial({map:skin(id,back,flank),roughness:cat?.31:.41,metalness:carp?.25:.08});
    put(root,new T.Mesh(geometry,skinMat)).name='flex';
    const finMat=mat(tint,{side:T.DoubleSide,transparent:true,opacity:cat?.91:.74,depthWrite:false,roughness:.48});
    const rays=mat(back,{transparent:true,opacity:.52,side:T.DoubleSide,depthWrite:false});
    // 각 지느러미는 가느다란 줄기가 펼쳐지는 부채꼴이다.
    function fin(p,base,edge,z=0){
      const curve=new T.CatmullRomCurve3(edge.map(([x,y])=>new T.Vector3(x,y,z)));
      const points=curve.getPoints(32),positions=[],indices=[],bones=[];
      for(let j=0;j<=32;j++){
        const a=j/32,u=base[0]+a*(base[2]-base[0]),v=base[1]+a*(base[3]-base[1]),q=points[j];
        positions.push(u,v,z,q.x,q.y,z+.018*Math.sin(a*Math.PI));
        const k=j*2;
        if(j)indices.push(k-2,k-1,k,k,k-1,k+1);
        if(j%2===0)bones.push(u,v,z,q.x,q.y,z+.004,q.x+.009,q.y+.003,z+.004);
      }
      const add=(xyz,m,idx)=>{
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        if(idx)geo.setIndex(idx);
        geo.computeVertexNormals();const panel=put(p,new T.Mesh(geo,m));
        if(p===root)panel.name='flex';
      };
      add(positions,finMat,indices);add(bones,rays);
    }
    const tail=put(root,new T.Group(),[1.04,0,0]);tail.name='tail';
    const a=long?.19:rice?.255:tall?.435:.339;
    fin(tail,[-.04,a*.37,-.04,-a*.37],fork?
      [[.46,a],[.422,a*.67],[.46-fork,.006],[.405,-a*.78],[.447,-a]]:
      [[.27,a],[.39,a*.73],[.42,0],[.4,-a*.75],[.28,-a]]);
    if(tall)fin(root,[-.35,h*.82,.69,h*.38],[[-.16,h+.24],[.04,h+.11],[.53,h*.95],[.76,h*.77]]);
    else if(rice)fin(root,[.48,.13,.87,.07],[[.59,.31],[.78,.3],[.91,.155]]);
    else if(cat)fin(root,[-.36,.18,-.2,.176],[[-.24,.33],[-.13,.235]]);
    else fin(root,[-.104,h*.85,.38,h*.58],[[.047,h+.2],[.203,h+.17],[.44,h+.025]]);
    if(cat)fin(root,[-.24,-.175,1.09,-.06],[[-.13,-.34],[.42,-.345],[.85,-.27],[1.24,-.161]]);
    else fin(root,[rice?.09:.36,-h*.62,.78,-h*.32],[[rice?.24:.6,-h*1.22],[.701,-h*1.16],[.81,-h*.9],[.86,-h*.62]]);
    const line=(pts,r,col)=>put(root,new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),14,r,7),mat(col)));
    const eye=cat?.035:rice?.092:loach?.048:.072;
    for(const side of [-1,1]){
      const x=-.91,y=mouth*.46+h*.219,z=side*(cat?1.098:.74)*w;
      for(const [radius,depth,col] of [[1.06,0,back],[.884,.12,'#e0bc72'],[.612,.27,'#060f15'],[.158,.45,'#ffffff']]){
        const gleam=depth>.4;
        put(root,M.SPH(eye*radius,col,{roughness:.24}),[x-(gleam?.022:0),y+(gleam?.022:0),z+side*depth*eye],[1,1,.48]);
      }
      line([[-1.177,mouth,.002*side],[-1.113,mouth-.021,side*w*(cat?.7:.344)],[-1.02,mouth-.017,side*w*(cat?.975:.55)]],.009,'#37291f');
      const count=loach?5:carp||cat?2:0;
      for(let i=0;i<count;i++){
        const l=cat&&!i?.75:cat?.28:carp?.195:.128;
        line([[-1.12+i*.028,mouth-.016,side*(cat?.144:.039)],[-1.175+i*.048,mouth-.056,side*(.13+l*.34)],
          [-1.17+l*.72+i*.054,mouth-l*(cat?.27:.77)-i*.014,side*(.108+l*.66)]],cat?.01:.007,back);
      }
      const finRoot=put(root,new T.Group(),[-.58,-h*.32,side*w*(cat?1.15:.933)]);
      finRoot.name='pectoral'+side;finRoot.rotation.y=-.36*side;
      fin(finRoot,[0,.015,.04,-.067],[[.285,-.049],[.39,-.095],[.396,-.131],[.285,-.207],[.189,-.204]]);
      if(!cat)fin(root,[.009,-h*.78,.154,-h*.67],[[.13,-h-.094],[.205,-h-.116],[.283,-h-.085],[.26,-h*.963]],side*w*.36);
    }
    return root;
  }
  PLAY.makeFish=(id,stage)=>{
    if(!cache.has(id))cache.set(id,create(id));
    const root=cache.get(id).clone(),tail=root.getObjectByName('tail'),fins=[-1,1].map(k=>root.getObjectByName('pectoral'+k));
    // 물속에서는 몸통 뒤쪽에서 꼬리로 파동을 보낸다. 도감과 어항의 공유 정점은 그대로 둔다.
    const flex=[];
    if(stage)for(const part of root.children){
      if(part.name!=='flex')continue;
      const source=part.geometry.attributes.position;
      part.geometry=stage.own(part.geometry.clone());
      flex.push([source,part.geometry.attributes.position]);
    }
    return {root,tail,mouth:traits[id][5],swim(t){
      const bend=x=>.126*Math.pow(Math.max(0,x+.275),2)*Math.sin(t-x*1.86);
      for(const [src,dst] of flex){
        for(let i=0;i<dst.count;i++)dst.setZ(i,src.getZ(i)+bend(src.getX(i)));
        dst.needsUpdate=true;
      }
      tail.position.z=bend(1.04);
      tail.rotation.y=-.52*Math.sin(t-2.49);
      fins.forEach((f,i)=>{f.rotation.y=(i?1:-1)*(-.42+.31*Math.cos(t*.69))});
    }};
  };
  for(const id of Object.keys(traits))M.B['fish_'+id]=()=>{
    const rig=M.rig({h:.5}),u=rig.userData,f=PLAY.makeFish(id);
    put(u.body,f.root,[0,.27,0],.295,[0,Math.PI/2,0]);
    u.swim=true;u.fishTail=f.tail;return rig;
  };
  PLAY.fishIcon=id=>ENGINE.icon('fish_'+id);
})();

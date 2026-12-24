// 도깨비 별책의 밤 무대. 나무와 집, 박석, 등살은 모양별로 묶어 그린다.
(() => {
  const T=THREE,M=MODELS,E=ENGINE.E,{sin,cos,PI}=Math,TAU=PI*2;
  const night={sky:'#182353',fog:'#323066',ground:'#25405a',skyLight:'#cfddff',groundLight:'#d899be',hemi:.63,sunCol:'#cddfff',sun:.87,rim:'#b6fff6',rimI:.96,fogNear:11,fogFar:38,arena:'#5d4271',deco:['rock','bush']};
  const theme=()=>({...night});
  const shapes={box:new T.BoxGeometry(1,1,1),orb:new T.IcosahedronGeometry(1,1),leaf:new T.IcosahedronGeometry(1,0),
    pole:new T.CylinderGeometry(1,1,1,9),cone:new T.CylinderGeometry(.42,1,1,9),lamp:new T.SphereGeometry(1,14,9)};
  const basic=new T.MeshBasicMaterial(),mat=new T.MeshStandardMaterial({roughness:.86});
  const wood='#803d43',edge='#2c203c',gold='#ffcd6b',red='#ff7351',ice='#80fff7',jade='#22af9c';
  let stage=null,haloMap;
  function halo(g,x,y,z,color,size,alpha=.65){
    if(!haloMap){
      const cv=document.createElement('canvas');cv.width=cv.height=96;
      const c=cv.getContext('2d'),gr=c.createRadialGradient(48,48,0,48,48,48);
      for(const [k,v] of [[0,1],[.17,.65],[.44,.24],[.74,.06],[1,0]])gr.addColorStop(k,'rgba(255,255,255,'+v+')');
      c.fillStyle=gr;c.fillRect(0,0,96,96);haloMap=new T.CanvasTexture(cv);
    }
    const s=new T.Sprite(new T.SpriteMaterial({map:haloMap,color,transparent:true,opacity:alpha,blending:T.AdditiveBlending,depthWrite:false}));
    s.position.set(x,y,z);s.scale.setScalar(size);g.add(s);return s;
  }
  function batch(scene){
    const list={},tmp=new T.Object3D(),clusters=[];
    let current=null;
    function cluster(x,z,r,h){
      current={x,z,r,h,parts:[],hidden:false};
      clusters.push(current);
    }
    // 카메라의 시선을 가리는 큰 덩어리만 빼고, 변한 묶음만 GPU에 다시 보낸다.
    const zero=new T.Matrix4().makeScale(0,0,0);
    function reveal(){
      const a=E.camLook;
      const h=E.hero.position,cam=ENGINE.cam.position;
      const x=a?a.at[0]:h.x,z=a?a.at[2]:h.z,dx=cam.x-x,dz=cam.z-z;
      const len=Math.max(.1,Math.hypot(dx,dz));
      for(const c of clusters){
        const ahead=((c.x-x)*dx+(c.z-z)*dz)/len;
        const side=Math.abs((c.x-x)*dz-(c.z-z)*dx)/len;
        const hide=ahead>.7&&ahead<len+c.r&&side<c.r+1.9&&c.h>=(ahead-c.r)*(cam.y-1)/len-.25;
        if(hide===c.hidden)continue;
        for(const [mesh,i,m] of c.parts){
          mesh.setMatrixAt(i,hide?zero:m);mesh.instanceMatrix.needsUpdate=true;
        }
        c.hidden=hide;
      }
    }
    function shape(key,col,x,y,z,a,b,c,rx=0,ry=0,rz=0,lit=false){
      tmp.position.set(x,y,z);tmp.scale.set(a,b,c);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
      (list[key+(lit?'!':'')]??=[]).push([tmp.matrix.clone(),col,current]);
    }
    function beam(col,a,b,r,flat=false,lit=false){
      const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
      tmp.position.lerpVectors(start,end,.5);tmp.scale.set(r,dir.length()+.016,r);
      tmp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());tmp.updateMatrix();
      (list[(flat?'box':'pole')+(lit?'!':'')]??=[]).push([tmp.matrix.clone(),col,current]);
    }
    function finish(){
      for(const [key,items] of Object.entries(list)){
        const lit=key.endsWith('!'),mesh=new T.InstancedMesh(shapes[key.replace('!','')],lit?basic:mat,items.length);
        mesh.frustumCulled=false;mesh.receiveShadow=!lit;
        items.forEach(([m,col,owner],i)=>{owner?.parts.push([mesh,i,m]);mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(col))});
        scene.add(mesh);
      }
    }
    return {shape,beam,finish,cluster,end:()=>current=null,reveal};
  }
  function club(obj,x,y,z,scale=1){
    const g=M.put(obj,new T.Group(),[x,y,z],scale,[0,.05,-.57]);
    const {put,CYL,TOR,SPH}=M;
    put(g,CYL(.053,.063,.72,'#9e4635'),[0,0,0]);
    put(g,CYL(.15,.14,.48,'#e89147'),[0,.4,0]);
    for(const h of [.18,.57,-.32])put(g,CYL(h<0?.072:.16,h<0?.072:.16,.043,gold),[0,h,0]);
    for(let i=0;i<8;i++)put(g,SPH(.038,'#60324e'),[.15*cos(i*PI/2),.29+.16*(i%2),.15*sin(i*PI/2)]);
    for(const side of [-1,1]){
      put(g,TOR(.063,.018,side>0?red:ice),[.056*side,-.39,0]);
      put(g,CYL(.014,.031,.21,side>0?red:jade),[.06*side,-.54,0]);
    }
    return g;
  }
  function table(scene){
    M.put(scene,M.BOX(.9,.09,.34,'#68364a'),[-7.46,.88,-9.25]);
    club(scene,-7.46,1.43,-9.25,.78);
  }
  // 또리의 봉숭아빛 뿔, 옥색 허리띠와 쪽빛 머리. 깨비 모델의 공유 재질은 건드리지 않는다.
  M.B.ttori=()=>{
    const m=M.B.kkaebi(),u=m.userData;
    const palette=new Map([['#7f98ff','#f58272'],['#ff8a4a','#383768'],['#f2c040','#2dbfaf']].map(([a,b])=>[new T.Color(a).getHex(),b]));
    m.traverse(o=>{
      const c=palette.get(o.material?.color?.getHex());
      if(c)o.material=M.mat(c);
    });
    M.put(u.body,M.TOR(.29,.065,'#226674'),[0,.91,0],1,[PI/2,0,0]);
    M.put(u.body,M.SPH(.087,gold),[0,.91,.37]);
    for(const s of [-1,1])M.put(u.head,M.SPH(.065,'#df5450'),[s*.26,1.12,.347],[1.3,.62,.68]);
    return m;
  };
  M.B.nightShade=()=>{
    const r=M.rig({h:2.25,float:true}),b=r.userData.body,{put,SPH,CONE,CYL,TOR}=M;
    put(b,SPH(.72,'#413061'),[0,1.04,0],[1,1.03,.83]);
    for(let i=0;i<10;i++){
      const a=i*TAU/10;
      put(b,SPH(.25,i%2?'#533976':'#342954'),[sin(a)*.52,.61+.1*sin(3*a),cos(a)*.37],[.93,1.48,1]);
    }
    const head=put(b,new T.Group(),[0,1.24,.34]);r.userData.head=head;
    put(head,SPH(.68,'#4e3b7c'),[0,.06,0],[1,.94,.72]);
    put(head,SPH(.61,'#ffe1a4'),[0,.06,.16],[.94,.89,.66]);
    for(const side of [-1,1]){
      put(head,CONE(.16,.54,gold),[side*.38,.53,.02],1,[0,0,side*-.4]);
      put(head,SPH(.125,'#2f224f'),[side*.214,.087,.55],[1,1.29,.5]);
      put(head,SPH(.045,ice,M.GLOW(ice,.9)),[side*.212,.1,.604]);
      put(head,SPH(.09,'#e67868'),[side*.36,-.065,.476],[1,.46,.38]);
      put(head,SPH(.105,'#772d4f'),[side*.25,.285,.5],[1.2,.36,.6],[0,0,side*.31]);
      put(b,SPH(.21,'#6c5397'),[side*.77,.89,.3]);
    }
    put(head,SPH(.06,'#804053'),[0,-.123,.543],[.87,1,.4]);
    put(b,TOR(.13,.037,gold),[0,.65,.66]);
    put(b,CYL(.035,.082,.26,'#ef6057'),[0,.45,.66]);return r;
  };
  function spirit(scene,x,z,kind){
    const g=M.put(scene,new T.Group(),[x,1,z]),{put,SPH,CONE}=M;
    const c=[ice,'#ff9565','#ffdb6c'][kind];
    put(g,SPH(.265,c,M.GLOW(c,.68)),[0,0,0],[1,1.13,1]);
    put(g,CONE(.21,.42,c,M.GLOW(c,.55)),[-.036,.26,0],1,[0,0,.32]);
    for(const s of [-1,1])put(g,SPH(.031,edge),[s*.084,.02,.253],[1,1.9,.91]);
    halo(g,0,0,0,c,1.8,.68);return g;
  }
  // 달과 별은 먼 능선 뒤에 둔다.
  function sky(scene,rng){
    if(scene.userData.sky)scene.userData.sky.visible=false;
    const sky=new T.Mesh(new T.SphereGeometry(95,36,24),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,
      vertexShader:'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:`varying vec3 v;
      void main(){vec3 d=normalize(v);
        float t=smoothstep(-.035,.31,d.y);
        vec3 sky=mix(vec3(.43,.26,.52),vec3(.055,.086,.23),t);
        float l=length(d-normalize(vec3(.14,.143,-1.)));
        sky+=vec3(.69,.49,.25)*exp(-l*12.);
        sky=mix(sky,vec3(1.,.93,.69),1.-smoothstep(.060,.061,l));
        gl_FragColor=vec4(sky,1.);
      }`
    }));
    sky.renderOrder=-30;scene.add(sky);
    const stars=[];
    for(let i=0;i<880;i++){
      const a=rng()*TAU,h=.02+rng()*.6;
      stars.push(70*cos(a),70*h,70*sin(a));
    }
    const points=new T.BufferGeometry();points.setAttribute('position',new T.Float32BufferAttribute(stars,3));
    scene.add(new T.Points(points,new T.PointsMaterial({color:'#ffeebf',size:.098,fog:false})));
  }
  function paint(scene,zone,lit=false){
    const arena=zone==='battle',trail=zone==='kkPath',fair=zone==='kkMarket',court=zone==='kkCourt';
    const rng=WORLD.rng(trail?314:fair?418:512),{shape,beam,finish,cluster,end,reveal}=batch(scene);
    const box=(...a)=>shape('box',...a),orb=(...a)=>shape('orb',...a);
    const pick=a=>a[Math.floor(rng()*a.length)];
    const lights=[];
    sky(scene,rng);
    const flat=(type,col,x,y,z,w,h,d,rz=0)=>shape(type,col,x,y,z,w,h,d,0,0,rz,true);
    function lamp(x,y,z,size=1,c=red,glow=true){
      const on=(...a)=>glow?flat(...a):shape(...a);
      on('lamp',glow?c:'#464367',x,y,z,.256*size,.325*size,.255*size);
      for(const k of [-1,1]){
        shape('pole',edge,x,y+k*.32*size,z,.117*size,.066*size,.117*size);
        on('pole',gold,x,y+k*.285*size,z,.145*size,.034*size,.145*size);
      }
      shape('cone','#bc3841',x,y-.48*size,z,.046*size,.24*size,.046*size);
      if(glow){
        flat('lamp','#fff2a2',x,y,z+.172*size,.14*size,.23*size,.101*size);
        if(lights.length<42)lights.push(halo(scene,x,y,z+.025,c,size*2.45,.64));
      }
    }
    function cable(x0,y0,z0,x1,y1,z1,n,on){
      let a=[x0,y0,z0];
      for(let i=1;i<=n;i++){
        const k=i/n,b=[x0+(x1-x0)*k,y0+(y1-y0)*k-sin(k*PI)*.68,z0+(z1-z0)*k];
        beam(edge,a,b,.025);if(i<n)lamp(b[0],b[1]-.27,b[2],.76,[gold,red,'#ff8391',ice][i%4],on);a=b;
      }
    }
    function tree(x,z,h,pink=false){
      cluster(x,z,h*.5,h*1.2);
      const d=.24*h,tip=x+sin(x*z)*.54;
      shape('cone','#422d48',x,h*.31,z,d*.25,h*.66,d*.25,0,0,(x-tip)/h);
      for(let i=0;i<5;i++){
        const a=i*2.4+x,r=.23*h,xx=tip+cos(a)*r,zz=z+sin(a)*r,y=(.62+i*.07)*h;
        beam('#493348',[x,h*.33,z],[xx,y,zz],.025*h);
        const shade=pick(pink?['#d45f82','#af4c81','#f98694']:['#1b5b6a','#175559','#226977','#2a5076']);
        orb(shade,xx,y,zz,h*.283,h*.154,h*.246);
        for(let j=0;j<4;j++)shape('leaf',pick(pink?['#ffb786','#eb7499','#fb9da9']:['#438c8b','#367577','#258474']),xx+(rng()-.5)*h*.39,y+h*.112,zz+(rng()-.5)*h*.4,h*.136,h*.107,h*.135);
      }
      end();
    }
    function pavilion(x,z,w,on,gate=false){
      const h=gate?3.6:2.73,span=w*.5;
      cluster(x,z,w*.64,h+2);
      if(!gate){
        box('#61384b',x,1.23,z,w,2.46,2.25);
        box('#502d48',x,.2,z,w+.65,.39,2.84);
        box('#a45c4f',x,.48,z,w+.33,.19,2.51);
        for(let i=-2;i<=2;i++){
          const u=x+i*w*.18;
          flat('box',on?(i%2?'#ffd37b':'#ffab58'):'#42466b',u,1.57,z+1.14,w*.15,1.64,.08);
          for(let j=-1;j<=1;j++)box(wood,u+j*w*.044,1.57,z+1.202,.035,1.64,.05);
        }
        for(let i=0;i<5;i++)box(wood,x,.8+i*.38,z+1.206,w,.058,.07);
      }
      for(const side of [-1,1]){
        const xx=x+side*(span-.26);
        shape('pole','#b14938',xx,h/2,z+.97,.16,h,.16);
        shape('pole','#9e8698',xx,.23,z+.97,.32,.46,.32);
        for(const k of [0,.34])box('#15968e',xx,h-.26-k,z+1,.64,.18,.64);
        lamp(xx-side*.39,h-.97,z+1.44,1.06,red,on);
      }
      for(const [i,c] of ['#a84033','#228c8d','#d9a947','#205959'].entries())box(c,x,h-.25+i*.11,z,w+.43,.119,3.04);
      // 기와지붕의 양쪽 끝을 들어 올리고 기왓골과 단청 처마를 잇는다.
      const n=Math.round(w*3.5),dx=(w+1.45)/n;
      for(let j=0;j<n;j++){
        const u=(j+.5)/n*2-1,xx=x+u*(span+.725),y=h+.41+.45*u**4;
        for(const side of [-1,1]){
          box(j%2?'#283658':'#23304c',xx,y,z+side*.91,dx+.036,.18,2.22,side*.38);
          beam('#495075',[xx,y+.5,z],[xx,y-.31,z+side*1.96],.048);
          box('#39a5a0',xx,y-.51,z+side*1.87,dx,.108,.22);
          flat('orb',j%2?gold:'#ff907e',xx,y-.33,z+side*1.99,.062,.065,.059);
        }
        box('#475474',xx,y+.49,z,dx+.04,.19,.29);
      }
      end();
    }
    function sign(g,text,x,y,z,wd=2.3){
      const board=WORLD.sprite(text,{w:512,h:128,size:57,font:'Jua,sans-serif',weight:400,color:'#fff1c8',stroke:11});
      board.scale.set(wd,wd/4,1);board.position.set(x,y,z);g.add(board);
    }
    if(arena){
      pavilion(0,-6.3,6.2,true,true);
      for(const side of [-1,1]){
        pavilion(side*6.9,-7.6,5.65,true);tree(side*5.2,-5,4.8,true);
        cable(0,5,-6,side*12,5.3,-4.9,9,true);
      }
      finish();return;
    }
    const pair=(x,z,c=ice)=>{
      shape('pole',wood,x,.83,z,.067,1.65,.067);
      shape('pole',gold,x,1.49,z,.104,.08,.104);
      lamp(x,1.93,z,.85,c);
      const pool=new T.Mesh(M.geo('knPool',()=>new T.PlaneGeometry(4.2,4.2)),new T.MeshBasicMaterial({
        color:c,map:haloMap,transparent:true,opacity:.33,depthWrite:false,blending:T.AdditiveBlending}));
      pool.rotation.x=-PI/2;pool.position.set(x,.102,z);scene.add(pool);
      shape('cone',edge,x,2.28,z,.39,.18,.39);
    };
    const party=[],wishes=[];
    const actor=(id,x,z,h=1)=>{
      const m=M.build(id,{plain:true});m.position.set(x,0,z);m.scale.setScalar(h);
      party.push(m);scene.add(m);return m;
    };
    const paper=(x,y,z,c)=>{
      const o=M.put(scene,new T.Group(),[x,y,z]);
      M.put(o,M.CYL(.18,.165,.43,c,M.GLOW(c,.83)),[0,0,0]);
      for(const side of [-1,1])M.put(o,M.CYL(.176,.176,.038,wood),[0,side*.2,0]);
      halo(o,0,0,.1,c,1.35);wishes.push({o,x,y,z});
    };
    if(zone==='pier'){
      for(const side of [-1,1]){
        tree(side*8.2,-1,6,true);tree(side*12,-4.2,8.1,true);
        for(let i=0;i<3;i++)pavilion(side*(3.9+6.1*i),-8.2-rng()*1.3,6.1,true);
        box('#302e55',side*9.17,-.88,0,10,1.57,3.6);
        box('#4c877a',side*9.17,-.09,0,10,.18,3.6);
        for(let j=0;j<5;j++){
          const x=side*(4.42+j*.39);
          box(j%2?'#be7856':'#a15b46',x,-.05,0,.367,.21,1.62);
        }
        for(let j=0;j<8;j++){
          const x=side*(5.45+rng()*4.2),z=.89+rng()*.75;
          orb('#30675f',x,.028,z,.37,.16,.27);
          for(let u=0;u<3;u++)flat('orb',u===0?gold:'#ffa0b3',x+.105*cos(u*2),.184,z+.097*sin(u*2),.076,.094,.078);
        }
        for(const x of [5.9,7.9,10.5])pair(side*x,-.97,x===7.9?ice:red);
        for(let i=0;i<20;i++){
          const x=side*(1.4+i*.75),y=.3+rng()*.44,z=-4.15+rng()*.44;
          orb('#333952',x,-.01,z,.81,y,.69);
          orb('#247371',x,y-.05,z,.64,.18,.52);
        }
        for(let j=0;j<6;j++)paper(side*(.78+1.38*j),.7+rng()*2,-3-rng()*4,j%2?red:gold);
      }
      box('#244971',0,-.67,-2,46,.16,20);
      for(let i=0;i<250;i++){
        const x=rng()*32-16,z=rng()*9-6;
        flat('orb',pick(['#347787','#3c7a98','#306888','#58b4b1']),x,-.586+rng()*.004,z,.09+rng()*.72,.009,.017+rng()*.048);
      }
      pavilion(0,-15,8.35,true,true);
      for(let j=0;j<3;j++)cable(-14,6.3-j*.63,-6-j*2,14,6.5-j*.62,-6-j*2,26,true);
      finish();return {lights,wishes};
    }
    let swing;
    const depth=trail?24:17,half=trail?18:17;
    for(let i=0;i<48;i++){
      const a=i/48*TAU,d=38+rng()*15;
      shape('leaf',i%2?'#252353':'#153054',sin(a)*d,0,cos(a)*d,7,2+rng()*10,7);
    }
    for(let i=-depth;i<=depth;i+=2.9)for(const q of [-1,1])tree(q*(half+.9+rng()*2),i,4+rng()*4,rng()<.19);
    for(const q of [-1,1])for(let x=-18;x<19;x+=3)tree(x,q*(depth+4.2+rng()*3),3.5+rng()*4,rng()<.21);
    for(const [x,z,w,d] of layouts[zone]){
      if(!trail)continue;
      for(let i=-w/2+.55;i<w/2;i+=.93){
        const y=.56+rng()*.66;
        orb(pick(['#375378','#25385e','#436180']),x+i,.23,z,.79,y,d*.52);
        orb('#358577',x+i,y+.1,z,.66,.32,d*.39);
        if(rng()<.2)tree(x+i,z,2.7+rng()*1.4,rng()<.18);
      }
    }
    for(const path of E.area.paths){
      for(let j=1;j<path.pts.length;j++){
        const [x,z]=path.pts[j-1],[a,b]=path.pts[j],len=Math.hypot(a-x,b-z),angle=Math.atan2(a-x,b-z);
        for(let k=0;k<len;k+=.86){
          const u=x+(a-x)*k/len,v=z+(b-z)*k/len;
          for(let i=-1;i<=1;i++){
            const s=i*.89+(rng()-.5)*.22;
            shape('pole',pick(['#687597','#757c9b','#50648a','#596d8d']),u+s*cos(angle),.052+rng()*.009,v-s*sin(angle),.36+rng()*.16,.042,.3+rng()*.11,0,angle+.18*(rng()-.5));
          }
          if(rng()<.3){
            const s=(rng()<.5?1:-1)*1.57;
            flat('orb',ice,u+s*cos(angle),.115,v-s*sin(angle),.067,.076,.071);
          }
        }
      }
    }
    for(let i=0;i<645;i++){
      const x=(rng()-.5)*half*2,z=(rng()-.5)*depth*2;
      if(i<290){
        const h=.1+rng()*.27;
        for(let j=-1;j<=1;j++)shape('leaf',pick(['#266f75','#378c78','#438876']),x+j*.067,.08,z,.056,h,.096,0,0,j*-.52);
        if(i%4===0)flat('orb',pick([ice,gold,'#f4a5d4']),x,h+.046,z,.056,.071,.059);
      }else shape('leaf',pick(['#ffa75d','#ce6087','#5cab95','#9287d7']),x,.089,z,.078,.013,.041,0,rng()*TAU);
    }
    if(trail){
      for(const q of [-1,1]){
        tree(q*7,13,6,true);tree(q*9,20,6);tree(q*14,7,6,true);
        for(const z of [12,3,-4,-16])pair(q*(z===12?2.16:2.7),z,q>0?red:ice);
        for(let j=0;j<3;j++){
          const x=q*(3+j*.72);
          shape('pole','#804646',x,1.18,15.2,.068,2.36,.068);
          box('#d26a48',x,2.37,15.2,.74,.13,.23);
        }
      }
      pavilion(0,11.3,5.64,true,true);
      pavilion(0,-20.4,6.1,true,true);
      cable(-7,4.6,15,7,4.6,15,11,true);
      for(let i=0;i<2;i++){
        const x=3.9+i*2.8;
        for(const s of [-1,1])beam('#e7914d',[x,2.78,18.8],[x,0,18.8+s],.089);
      }
      beam('#e86a4b',[3.8,2.78,18.8],[6.9,2.78,18.8],.12);
      swing=M.put(scene,new T.Group(),[5.3,2.78,18.8]);
      for(const x of [-.51,.51])M.put(swing,M.CYL(.023,.023,2.1,'#f9db93'),[x,-1.05,0]);
      M.put(swing,M.BOX(1.34,.136,.48,'#d96350'),[0,-2.1,0]);
      shape('cone','#ffe2a7',5.4,.23,20.4,.36,.28,.36,0,0,PI);
      for(const u of [-1,1])box('#c28c58',5.4+u*.126,.39,20.4,.22,.154,.25);
      const bench=WORLD.build('bench');bench.position.set(-2.9,.04,18);scene.add(bench);
      for(const [x,z,i] of [[-10,7,0],[10,0,1],[-7,-9,2]]){
        const c=[ice,red,gold][i];
        for(let n=0;n<3;n++)shape('pole',n===1?'#55738b':'#324368',x,.11+n*.19,z,1.14-n*.22,.23,1.14-n*.22);
        for(let n=0;n<12;n++)flat('orb',c,x+cos(n*TAU/12),.32,z+sin(n*TAU/12),.068,.075,.07);
        const y=1.53;
        flat('pole','#253150',x,y,z,.834,.21,.834);
        shape('pole',wood,x,1,z,.46,.99,.46);
        const ring=new T.Mesh(M.geo('nightRing',()=>new T.TorusGeometry(.755,.052,6,42)),M.mat(c,M.GLOW(c,.82)));
        ring.position.set(x,1.67,z);scene.add(ring);
        const char=WORLD.sprite('人心友'[i],{size:158,color:'#fff0ab',font:'"Noto Serif KR",serif',stroke:15});
        char.position.set(x,1.66,z+.23);char.scale.setScalar(1.43);scene.add(char);
        halo(scene,x,1.72,z+.12,c,3.4);
      }
    }else{
      const on=fair||lit;
      for(const s of [-1,1]){
        for(let i=0;i<4;i++)pavilion(s*(13.6-rng()),10-i*7,5.7,on);
        for(const z of [-9,-1,7])tree(s*10.8,z,4.6+rng(),true);
        pavilion(s*6.3,-14.6,5.9,on);
        for(let i=0;i<4;i++)pair(s*(fair?5.9:4.2),-10+i*6,on?gold:ice);
      }
      pavilion(0,-14.6,6.5,on,true);
      for(const z of [-11,-4,4,12])cable(-12,5.2,z,12,5.2,z,19,on);
      if(fair){
        actor('grandma',-4.1,6.05);sign(scene,'문방구 할머니',-4.1,2.36,6.05,3.6);
        // 붉은 천막, 메밀 자루, 옹기와 샘물
        for(const x of [-11.3,-8.7])shape('pole',wood,x,1.15,-4,.093,2.3,.093);
        box(wood,-10,.61,-3.84,3,.93,1);
        for(let i=-4;i<=4;i++)box(i%2?'#d34550':'#ffe9ae',-10+i*.4,2.52,-4,.408,.14,1.65,.21);
        for(let i=0;i<5;i++){
          const x=-11.15+i*.55;shape('cone','#d59160',x,1.25,-3.7,.27,.42,.29);
          for(let n=0;n<14;n++)orb(['#d8b594','#ede2a5','#bc8375'][i%3],x+(rng()-.5)*.33,1.44+rng()*.065,-3.69+(rng()-.5)*.24,.048,.036,.039);
        }
        sign(scene,'메밀 가게',-10,2.14,-3,3.1);
        const well= WORLD.build('rock');well.position.set(10,.24,.98);scene.add(well);
        for(let i=0;i<12;i++)orb('#6884a4',10+cos(i*.524),.16,2+sin(i*.524),.36,.38,.37);
        flat('pole','#56dce7',10,.42,2,.96,.042,.96);
        halo(scene,10,.78,2,ice,2.86);
        sign(scene,'옹달샘',10,2,2,2.4);
        shape('pole','#34324a',5,.28,-6,1.03,.56,1.03);
        shape('cone','#d06b38',5,.68,-6,.65,.36,.65);
        orb('#253658',5,1.04,-6,.93,.57,.93);
        shape('pole','#161f44',5,1.37,-6,.89,.11,.89);
        flat('pole','#f9ca91',5,1.44,-6,.76,.058,.76);
        for(let i=0;i<7;i++)flat('orb',gold,5+.73*cos(i),.66,-6+.73*sin(i),.11,.23,.13);
        beam('#ffaf56',[5.22,1.34,-6],[5.82,2.18,-6],.052);
        sign(scene,'묵 쑤는 곳',5,2.57,-6,2.9);
        for(let j=-1;j<=1;j++){
          const x=j*1.42;
          shape('pole',wood,x,.45,-11,.13,.91,.13);
          shape('pole','#9d3b46',x,1.11,-11,.65,.82,.65,PI*.5);
          shape('pole','#f5cc8d',x,1.11,-10.56,.595,.1,.595,PI*.5);
          for(let i=0;i<10;i++)flat('orb',gold,x+.5*sin(i*TAU/10),1.11+.5*cos(i*TAU/10),-10.48,.04,.04,.04);
        }
        sign(scene,'도깨비 장단',0,2.49,-11,3.2);
      }else{
        tree(0,-9,8.1,true);
        for(let j=0;j<40;j++){
          const a=j*TAU/40;
          box(j%2?'#3a5780':'#537497',4.3*cos(a),.048,-3+4.3*sin(a),.57,.13,.26,0,-a-PI/2);
          if(lit&&j%2===0)paper(6.2*cos(a),1+rng()*4,-4+4.9*sin(a),j%4?red:gold);
        }
        for(const [i,x] of [-1.27,1.27].entries()){
          shape('pole',wood,x,.37,.54,.77,.19,.77);
          for(let j=-1;j<=1;j++)shape('pole',edge,x+j*.36,.15,.54,.049,.3,.049);
          shape('cone','#efdeb4',x,.61,.54,.36,.3,.36,0,0,PI);
          for(const u of [-1,1])box('#b88969',x+u*.132,.79,.54,.21,.145,.24);
        }
        if(lit){
          actor('ttori',.66,-3.9,.96);
          for(const [i,x] of [-5,5,-7,7].entries())actor(i%2?'ttori':'kkaebi',x,i<2?-5:.8,.56+i*.086);
        }else actor('nightShade',0,-4,1.38);
      }
    }
    finish();
    const motes=[],coords=[];
    for(let i=0;i<340;i++){
      const x=(rng()-.5)*half*2,z=(rng()-.5)*depth*2;
      motes.push([x,rng()*3,z,rng()*TAU]);coords.push(x,0,z);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    const group=new T.Points(geo,new T.PointsMaterial({color:lit?'#ffdc7e':'#a9fff9',size:.091,transparent:true,opacity:.91,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(group);
    const wisp=spirit(scene,0,0,0);
    Object.assign(E.view,{pitch:-.174,tilt:-.174,zoom:.87,distance:.87});
    const friend=E.party.find(m=>m.userData.id==='kkaebi');
    const fade=[];
    if(friend){
      friend.traverse(o=>{
        if(!o.isMesh||o.userData.blob||o.material.transparent)return;
        o.material=o.material.clone();o.material.transparent=true;fade.push(o.material);
      });
    }
    stage={scene,reveal,friend,wisp,party,lit,lights,fade,motes,geo,swing,wishes};
  }
  const layouts={
    kkPath:[[0,5,12,2],[-10,-3,11,1.9],[10,-8,10,2],[0,-12,7,1.82],[-13,13,7,2],[14,10,5,2],[-13,-16,7,2],[12,-15,9,2]],
    kkMarket:[[-10,-4,3,1],[10,1.75,2,1.67],[5,-6,1.51,1.45],[0,-11,3.9,1]],
    kkCourt:[[0,-9,1.86,1.84],[-1.27,.54,1.15,1],[1.27,.54,1.15,1]]
  };
  const props=id=>[
    ...layouts[id].map(([x,z,w,d])=>['nightBlock',x,z,0,{w,d}]),
    ...(id==='kkPath'?[]:[...[-1,1].flatMap(s=>[10,3,-4,-11].map(z=>['nightBlock',s*13.25,z,0,{w:5.46,d:2.2}])),
      ...[-6.3,6.3].map(x=>['nightBlock',x,-14.6,0,{w:5.8,d:2.3}])])
  ];
  E.sceneHooks.push((scene,area,s)=>{
    stage=null;
    if(area.id==='home'&&s.kkaebiNight?.won)table(scene);
    if(s.night&&layouts[area.id]){paint(scene,area.id,s.night.won);dress(s)}
    const y=s.kkaebiNight?.yard;
    if(area.id==='home'&&s.kkaebiNight?.won&&y?.rank?.[y.favorite])M.put(scene,FESTIVAL.light(y.favorite,y.rank[y.favorite]),[-6.81,1.36,-9.3],.72);
  });
  E.ticks.push((dt,t)=>{
    if(!stage||E.scene!==stage.scene)return;
    const {party,lit,wisp,motes,geo,lights,fade,swing,wishes}=stage;
    stage.reveal();
    const r=E.S.night;
    const alpha=lit?1:Math.min(1,.65+r.seals.length*.093+(r.step>=5 ? .08 : 0));
    fade.forEach(m=>m.opacity=alpha);
    if(swing)swing.rotation.x=.24*sin(t*1.5);
    for(const [i,m] of party.entries()){
      M.tick(m,t,false,{dt,still:true});
      m.rotation.y=Math.atan2(E.hero.position.x-m.position.x,E.hero.position.z-m.position.z);
      if(lit)m.position.y=.22*Math.max(0,sin(3*t+i));
    }
    for(const {o,x,y,z} of wishes){
      o.position.set(x+.45*sin(t+x),.6+(y+t*.65)%8,z+.26*sin(t+z));o.rotation.z=sin(y+t)*.13;
    }
    const p=geo.attributes.position;
    for(let i=0;i<motes.length;i++){
      const [x,y,z,a]=motes[i];p.setXYZ(i,x+.45*sin(a+t),y+.24+.31*sin(a+t*.78),z+.34*cos(t+a));
    }
    p.needsUpdate=true;
    lights.forEach((s,i)=>s.material.opacity=.57+.14*sin(i+t*2.5));
    const dst=window.NIGHT?.next();
    wisp.visible=!!dst&&!E.camLook;
    if(dst){
      const h=E.hero.position,l=Math.hypot(dst.x-h.x,dst.z-h.z),k=Math.min(1,2.6/Math.max(.1,l));
      wisp.position.set(h.x+(dst.x-h.x)*k,1.26+.19*sin(t*3),h.z+(dst.z-h.z)*k);
      wisp.rotation.y=ENGINE.E.view.angle;
    }
  });
  function dress(s=E.S){
    const y=s?.night?.yard,id=y?.favorite;
    if(!stage||!y?.rank?.[id])return;
    if(stage.reward)stage.wisp.remove(stage.reward);
    stage.reward=M.put(stage.wisp,FESTIVAL.light(id,y.rank[id]),[.45,-.14,0],.69);
  }
  window.NIGHT_ART={dress,flame:(s,x,z)=>spirit(s,x,z,0),theme,props,club,pier:s=>paint(s,'pier'),arena:s=>paint(s,'battle'),get stage(){return stage}};
})();

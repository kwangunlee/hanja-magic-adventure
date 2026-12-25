// 달빛 배달 · 카메라 앞의 물길을 이어 붙이고 배와 노는 물결에 맞춰 움직인다.
(() => {
  const T=THREE,TAU=Math.PI*2;
  const {sin,cos,PI}=Math;
  function river(host,night){
    const low=!!window.ENGINE?.lowGfx;
    const r=new T.WebGLRenderer({alpha:true,antialias:!low,powerPreference:'high-performance'});
    r.outputEncoding=T.sRGBEncoding;
    let density=low?.8:Math.min(devicePixelRatio,1.52),slowFrames=0;
    r.setPixelRatio(density);
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.1,118);
    const fog=['#355288','#685477','#235674'][night];
    scene.fog=new T.FogExp2(fog,.026);
    scene.add(new T.HemisphereLight(0xd0f3ff,0x8e729b,.94));
    const key=new T.DirectionalLight('#ffdeb0',.95);key.position.set(-6,7,4);scene.add(key);
    const fill=new T.DirectionalLight('#9adfff',.9);fill.position.set(3,3,-6);scene.add(fill);
    const canvas=r.domElement;host.prepend(canvas);
    const v=(...p)=>new T.Vector3(...p),geos=new Map(),mats=new Map();
    const place=(p,o,x=0,y=0,z=0)=>{o.position.set(x,y,z);p.add(o);return o};
    const group=(p,...a)=>place(p,new T.Group(),...a);
    const geo=(id,fn)=>{if(!geos.has(id))geos.set(id,fn());return geos.get(id)};
    function mat(c){
      if(typeof c==='object')return c;
      if(!mats.has(c))mats.set(c,c[0]==='!'?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshLambertMaterial({color:c}));
      return mats.get(c);
    }
    const mesh=(p,g,c,...a)=>place(p,new T.Mesh(g,mat(c)),...a);
    function ball(p,c,x,y,z,w,h=w,d=w){
      const o=mesh(p,geo('round',()=>new T.SphereGeometry(1,10,7)),c,x,y,z);
      o.scale.set(w,h,d);return o;
    }
    function stick(p,c,x,y,z,w,h,ratio=1){
      const o=mesh(p,geo('pole'+ratio,()=>new T.CylinderGeometry(ratio,1,1,9)),c,x,y,z);
      o.scale.set(w,h,w);return o;
    }
    function box(p,c,x,y,z,w,h,d){
      const o=mesh(p,geo('cube',()=>new T.BoxGeometry()),c,x,y,z);o.scale.set(w,h,d);return o;
    }
    function tube(p,id,c,rad,points,loop=false){
      return mesh(p,geo(id,()=>new T.TubeGeometry(new T.CatmullRomCurve3(points,loop),42,rad,6,loop)),c);
    }
    const c=document.createElement('canvas');c.width=c.height=96;
    const ctx=c.getContext('2d'),glow=ctx.createRadialGradient(48,48,0,48,48,48);
    for(const [at,color] of [[0,'#fff'],[.19,'#ffffffe8'],[.42,'#ffffff72'],[1,'#ffffff00']])glow.addColorStop(at,color);
    ctx.fillStyle=glow;ctx.fillRect(0,0,96,96);
    const tex=new T.CanvasTexture(c);
    function halo(parent,x,y,z,w,h,color=0xffa028,opacity=.7){
      const id='halo'+color+opacity;
      if(!mats.has(id))mats.set(id,new T.SpriteMaterial({color,map:tex,opacity,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
      const s=place(parent,new T.Sprite(mats.get(id)),x,y,z);s.scale.set(w,h,1);return s;
    }
    let seed=2026+night;
    const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    const water=new T.ShaderMaterial({
      uniforms:{clock:{value:0},distanceSailed:{value:0},tint:{value:new T.Color(fog)}},
      vertexShader:`varying vec3 wp;
      void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader:`varying vec3 wp;uniform float clock,distanceSailed;uniform vec3 tint;
      void main(){
        float x=wp.x,z=wp.z-distanceSailed;
        float a=sin(z*2.7+sin(x*1.7+clock)+sin(z*4.+x*.3+clock*.9)*.7-clock);
        float b=cos(z*7.+x*.3-clock+1.4*sin(x*2.2+z*1.1+clock));
        float ripple=a*.6+b*.4;
        vec3 col=mix(vec3(.014,.12,.245),vec3(.018,.42,.506),.46+.22*a+.08*b+.19*cos(.57*x+z*.21));
        col+=vec3(.07,.32,.33)*smoothstep(.83,.97,ripple)*.62;
        float path=x+3.6+.26*wp.z+.48*ripple;
        col+=vec3(.64,.8,.88)*exp(-path*path*.78)*(.08+smoothstep(.42,.91,ripple)*.76);
        col+=vec3(.11,.51,.42)*smoothstep(4.1,6.9,abs(x))*(.4+a*.3);
        gl_FragColor=vec4(mix(col,tint, smoothstep(17.,68.,-wp.z)),1.);
      }`});
    const sea=mesh(scene,geo('water',()=>new T.PlaneGeometry(160,116)),water,0,0,-40);
    sea.rotation.x=-PI/2;
    // 같은 재질의 둑과 수목은 인스턴스로 묶어 휴대폰에서 그리기 호출을 줄인다.
    function batch(root){
      const byShape=new Map();
      root.updateMatrixWorld(true);
      for(const o of [...root.children]){
        if(!o.isMesh)continue;
        const k=o.geometry.uuid+o.material.uuid;
        if(!byShape.has(k))byShape.set(k,[]);
        byShape.get(k).push(o);
      }
      for(const list of byShape.values()){
        if(list.length<2)continue;
        const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
        list.forEach((o,i)=>{m.setMatrixAt(i,o.matrix);root.remove(o)});
        m.frustumCulled=false;root.add(m);
      }
    }
    const bank=group(scene);
    const loop=80;
    const stone=geo('rocks',()=>new T.IcosahedronGeometry(1,0));
    function rock(x,y,z,size,col){
      const o=mesh(bank,stone,col,x,y,z);o.scale.set(size,size*(.45+random()*.65),size);o.rotation.y=random()*6;
    }
    function lantern(p,x,y,z,s){
      stick(p,'#723620',x,y,z,.28*s,.72*s);
      stick(p,'!#ffb32d',x,y,z,.296*s,.57*s);
      stick(p,'!#fff3a0',x,y,z,.298*s,.39*s);
      halo(p,x,y,z+.05,2.5*s,2.6*s);
    }
    for(const side of [-1,1])for(let i=0;i<40;i++){
      const z=-i*2,x=(7.8+.68*cos(i*PI*.25))*side;
      rock(x,.1,z,1.4+random(),i%2?'#244253':'#283248');
      rock(x+side*1,.38,z,1.55,'#206251');
      const h=1.44+random()*4.15;
      const treeX=x+side*(.83+random()*3.3);
      stick(bank,'#332739',treeX,h/2,z,.17,h);
      for(let j=0;j<3;j++)stick(bank,j%2?'#155765':'#12394c',treeX,h*(.6+j*.25),z,h*(.38-j*.06),h*.63,0);
      if(i%4===0){
        const post=side*5.98;
        stick(bank,'#743f2a',post,1.02,z,.104,2.15);
        box(bank,'#814021',post-side*.26,2,z,.94,.14,.16);
        lantern(bank,post-side*.56,1.49,z,.76);halo(bank,post-side*.56,.06,z,.74,2.4,0xff8c31,.43);
      }
      for(let j=0;j<5;j++){
        const w=.08+.32*random(),lx=side*(4.55+random()*2.2),lz=z+random()*2;
        stick(bank,j%2?'#288a71':'#175b63',lx,.026,lz,w,.045);
        if(j===1&&i%2){
          for(let k=0;k<5;k++)ball(bank,'#ff9bab',lx+.085*sin(k*1.26),.11,lz+.085*cos(k*1.26),.08,.113,.08);
          ball(bank,'!#ffd773',lx,.19,lz,.056);
        }
        const reed=stick(bank,'#60a671',side*(6.04+random()),.24,z+random(),.052,.66+random(),0);
        reed.rotation.z=random()-.5;
      }
      if(i%6===2){
        const house=x+side*2.84;
        box(bank,'#663d3c',house,2.06,z,3.6,3,3.8);
        for(let l=-1;l<=1;l++)box(bank,'!#ffc65d',house+1.81*(-side),2.1,z+l,.04,.9,.64);
        stick(bank,'#18263e',house,4,z,3.7,1.45,.25).rotation.y=PI/4;
      }
    }
    batch(bank);
    const farBank=bank.clone();scene.add(farBank);
    const bridge=group(scene);
    for(let k=-14;k<=14;k++){
      const x=k*.6,h=2.48-.027*x*x;
      box(bridge,'#ae5540',x,h,0,.72,.43,2.12).rotation.z=-.054*x;
      box(bridge,'#e87845',x,h+.87,1,.72,.1,.1).rotation.z=-.054*x;
      if(k%2===0)box(bridge,'#792837',x,h+.51,1,.104,.84,.1);
      if(k%4===0)lantern(bridge,x,h+1.31,1,.82);
    }
    batch(bridge);
    // 가까워질 때 다리가 별이나 배를 가리지 않도록 다리 전용 재질만 흐리게 한다.
    const fade=[];
    for(const o of bridge.children){
      const m=o.material.clone();m.transparent=true;
      mats.set(m.uuid,m);o.material=m;fade.push([m,m.opacity]);
    }
    const motes=[];
    for(let j=0;j<330;j++)motes.push((random()-.5)*24,random()*5,-random()*loop);
    const dustGeo=geo('motes',()=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(motes,3)));
    const dustMat=new T.PointsMaterial({color:'#fff399',size:.14,transparent:true,map:tex,depthWrite:false,blending:T.AdditiveBlending});
    bank.add(new T.Points(dustGeo,dustMat));farBank.add(new T.Points(dustGeo,dustMat));
    // 강 위에 겹쳐 보이던 먼 수평선을 안개에 감춘다.
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const m=mesh(scene,geo('ridge',()=>new T.ConeGeometry(1,1,9)),'#152e50',side*(14+i*6),-1,-42+i*2);
      m.scale.set(13+i*2,18+8*sin(i*3.2+1),9);
    }
    const boat=group(scene);
    //  뱃전과 용골을 잇는 곡면과 두 겹의 나무 테두리
    function rim(t,k){
      return v(.83*sin(t)*k,.17+.24*(k-.4)+.24*cos(t)**4,1.64*cos(t)*k);
    }
    const hull=geo('hull',()=>{
      const vert=[],ids=[];
      for(let j=0;j<=5;j++)for(let i=0;i<=48;i++){
        const q=rim(TAU*i/48,.32+.68*Math.sin(PI*.1*j));
        vert.push(q.x,q.y-(5-j)*.102,q.z);
        const n=j*49+i;
        if(i<48&&j<5)ids.push(n,n+1,n+49,n+49,n+1,n+50);
      }
      const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vert,3));
      g.setIndex(ids);g.computeVertexNormals();return g;
    });
    mat('#98441d').side=T.DoubleSide;
    mesh(boat,hull,'#98441d');
    for(const k of [1,.92])tube(boat,'lip'+k,k===1?'#ffb844':'#783414',.055,Array.from({length:40},(_,i)=>rim(TAU*i/40,k)),true);
    for(let j=-5;j<=5;j++)box(boat,j%2?'#ac6330':'#d78648',0,.16,j*.235,1.37*Math.sqrt(1-(j*.159)**2),.095,.23);
    box(boat,'#cc532a',0,.32,0,1.55,.09,.44);
    const fox=MODELS.build('bulssi',{plain:true});
    fox.remove(fox.userData.blob);fox.scale.multiplyScalar(.85);
    place(boat,fox,0,.355,.04);fox.rotation.y=.48;
    const head=fox.userData.head;
    stick(head,'#fff0cd',0,1.39,0,.235,.195);
    for(let k=-1;k<=1;k++)ball(head,'#fff6e6',k*.151,1.54-.036*Math.abs(k),0,.177,.17,.223);
    ball(fox.userData.body,'#009c9a',0,.68,0,.346,.087,.337);
    stick(boat,'#88412b',-.42,.78,.88,.038,.98);
    lantern(boat,-.42,1.23,.88,.66);
    const lamp=new T.PointLight('#ffa344',1.5,3.6);
    place(boat,lamp,-.51,1.22,.84);
    for(let k=-1;k<=1;k++){
      ball(boat,'#d67a32',k*.278,.38,-.875,.214,.196,.264);
      for(let j=-1;j<=1;j++)ball(boat,'#ffca78',k*.278,.564,-.888+j*.089,.104,.018,.018);
    }
    const paddles=[];
    for(const d of [-1,1]){
      const p=group(boat,d*.59,.48,.05);
      stick(p,'#dd9255',0,-.33,0,.033,1.65);
      ball(p,'#b56329',0,-1.04,0,.163,.418,.044);
      paddles.push(p);
      ball(boat,'#ff8c35',d*.37,.615,.06,.104,.133,.123);
    }
    const foam=[];
    for(let j=0;j<38;j++)foam.push(ball(scene,'!#98f8fa',0,.048,0,.03));
    const spray=group(boat);
    for(let i=0;i<11;i++){
      const a=i*TAU/11;
      ball(spray,i%2?'!#fff8b3':'!#ffcf4a',1.1*cos(a),.32+.6*(i%3),1.1*sin(a),.055,.115,.055);
    }
    const lights=[];
    for(let i=0;i<5;i++){
      const root=group(scene);
      const star=geo('star',()=>{
        const s=new T.Shape();
        for(let k=0;k<10;k++){
          const a=k*TAU/10,d=k%2?.146:.329;
          s[k?'lineTo':'moveTo'](d*sin(a),d*cos(a));
        }
        s.closePath();return new T.ExtrudeGeometry(s,{depth:.057,bevelSize:.03,bevelThickness:.034,bevelSegments:2});
      });
      if(night===1){
        stick(root,'#9e3327',0,-.15,0,.42,.91);
        stick(root,'!#ed6138',0,-.15,0,.44,.69);
        halo(root,0,0,0,2,2,0xff6139);
      }else if(night===2){
        const fold=geo('paperBoat',()=>{
          const g=new T.BufferGeometry();
          g.setAttribute('position',new T.Float32BufferAttribute([
            -.93,-.12,0, -.42,-.55,.22, .42,-.55,.22,
            -.93,-.12,0, .42,-.55,.22, .93,-.12,0,
            -.49,-.12,0, .49,-.12,0, 0,.51,-.15
          ],3));
          return g;
        });
        mat('!#f3edda').side=T.DoubleSide;
        mesh(root,fold,'!#f3edda');
        box(root,'!#53bdff',0,-.34,.18,1.19,.1,.08);
      }
      const y=night===2?.66:0,z=night===1?.46:.02;
      mesh(root,star,'!#ffea67',0,y,z);halo(root,0,y,z,1.46,1.46);
      halo(root,0,-.37,0,.82,.39,0xffe952);
      lights.push(root);
    }
    const torches=[-1,0,1].map(d=>{
      const p=group(scene);
      stick(p,'#6a3a24',0,.64,0,.094,1.33);
      stick(p,'#ffb448',0,1.27,0,.49,.1);
      stick(p,'!#ea6b2a',0,.76,0,.58,.17);
      lantern(p,0,1.78,0,1.14);return p;
    });

    function fit(){
      const w=host.clientWidth,h=host.clientHeight;
      if(!w||!h)return;
      r.setSize(w,h,false);cam.aspect=w/h;
      cam.fov=cam.aspect<1?57:48;cam.updateProjectionMatrix();
    }
    const ro=new ResizeObserver(fit);ro.observe(host);fit();
    function render(t,dt,state){
      const {travel,x,speed,lean,track,found,remain}=state;
      const narrow=cam.aspect<1;
      spray.visible=state.flash>0;
      if(spray.visible){
        const p=1-state.flash/.45;
        spray.scale.setScalar(.7+p*.72);spray.position.y=2.1*Math.sin(p*PI);
      }
      const lane=narrow?1.78:3.16;
      if(dt>.065&&density>.76&&++slowFrames>=9){
        slowFrames=0;density=Math.max(.75,density*.8);r.setPixelRatio(density);
      }
      const y=narrow?9.2:6.9;
      cam.position.set(x*.24,y,narrow?11.9:11.74);
      cam.lookAt(x*.21,narrow?1.28:1.13,-.97);
      boat.position.set(x*lane,.047+.039*sin(t*3.64),3.24);
      boat.rotation.set(.05*sin(t*2.14),-.43*lean,.043*sin(t*3.3)-.14*lean);
      MODELS.tick(fox,t,false,{dt,still:true,look:lean*.37});
      fox.rotation.y=.45+lean*.53+.2*sin(t*1.6);
      paddles.forEach((p,i)=>{
        const d=i?1:-1,a=t*4.82;
        p.rotation.set(-.7*sin(a)*speed,0,d*(1.09+.28*cos(a)*speed),'ZXY');
      });
      foam.forEach((o,i)=>{
        const q=(t*1.13+i*.181)%1;
        o.position.set(boat.position.x+(i%2?1:-1)*(.8+.63*q),.061,3+2.22*q);
        o.scale.set(.072,.024,.117).multiplyScalar((1-q)*speed);
      });
      bank.position.z=travel%loop+10;farBank.position.z=bank.position.z-loop;
      farBank.visible=farBank.position.z> -56;
      bridge.position.z=-27+travel%41;
      const alpha=Math.min(1,Math.max(0,(-bridge.position.z-1)/7));
      bridge.visible=alpha>0;
      for(const [m,opacity] of fade)m.opacity=opacity*alpha;
      water.uniforms.clock.value=t;water.uniforms.distanceSailed.value=travel;
      lights.forEach((o,i)=>{
        const delta=remain-(26-i*5.2);
        o.visible=!found[i]&&delta> -1&&delta<29;
        o.position.set(lane*track[i],.63+.12*sin(t*3.3+i),3.25-delta);
        o.rotation.set(night?-.19:-.34,.35*sin(t*2.5+i),.12*sin(t*3.3+i));
      });
      torches.forEach((p,i)=>{
        p.position.set(lane*(i-1)*1.18,0,-remain-2.12);p.visible=remain<16;
      });
      r.render(scene,cam);
    }
    function dispose(){
      ro.disconnect();scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
      geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
      tex.dispose();water.dispose();dustMat.dispose();r.dispose();r.forceContextLoss();canvas.remove();
    }
    return {host,render,dispose};
  }
  window.MoonRiver={river};
})();

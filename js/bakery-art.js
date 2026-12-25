// 한밤의 마법 빵집 · 그릇, 거품기, 빵과 장식은 같은 3D 작업대에서 그린다.
(() => {
  const T=THREE, tau=Math.PI*2;
  function stage(){
    const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    r.outputEncoding=T.sRGBEncoding;
    r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.82;
    r.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
    const canvas=r.domElement, scene=new T.Scene(), cam=new T.OrthographicCamera(-3,3,3,-3,.1,50);
    canvas.className='bkCanvas';
    scene.add(new T.HemisphereLight(0xffefd9,0xd69c88,.53));
    function sun(c,intensity,x,y,z){
      const l=new T.DirectionalLight(c,intensity);
      l.position.set(x,y,z);scene.add(l);return l;
    }
    sun(0xffefd7,.93,-6,7,2);
    const rim=sun(0xffcb75,.85,4,4,-6);
    const model=new T.Group();
    scene.add(model);
    const mats=new Map(), geos=new Map(), textures=[];
    function mat(color){
      if(typeof color==='object')return color;
      if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.6}));
      return mats.get(color);
    }
    function geo(id,build){
      if(!geos.has(id))geos.set(id,build());
      return geos.get(id);
    }
    function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
    function group(p,...v){return put(p,new T.Group(),...v)}
    function mesh(p,g,c,...v){return put(p,new T.Mesh(g,mat(c)),...v)}
    function ball(p,c,x,y,z,w,h=w,d=w){
      const b=mesh(p,geo('ball',()=>new T.SphereGeometry(1,18,12)),c,x,y,z);
      b.scale.set(w,h,d);return b;
    }
    function lathe(p,profile,c,y=0){
      const g=geo('lathe'+profile,()=>new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),80));
      return mesh(p,g,c,0,y,0);
    }
    function ring(p,c,y,r,th){
      const o=mesh(p,geo('ring'+r+','+th,()=>new T.TorusGeometry(r,th,10,80)),c,0,y,0);
      o.rotation.x=Math.PI/2;return o;
    }
    function rod(p,c,x,y,z,rad,len){
      return mesh(p,geo('rod'+rad+','+len,()=>new T.CylinderGeometry(rad,rad,len,24)),c,x,y,z);
    }
    function around(count,rad,fn){
      for(let i=0;i<count;i++){const a=tau*i/count;fn(rad*Math.sin(a),rad*Math.cos(a),a,i)}
    }
    function tex(size,draw){
      const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
      const t=new T.CanvasTexture(c);textures.push(t);return t;
    }
    const shadowMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(128,c=>{
      const g=c.createRadialGradient(64,64,2,64,64,64);
      g.addColorStop(0,'#351005f5');g.addColorStop(.64,'#351005bc');g.addColorStop(1,'#35100500');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    })});
    function shade(p,x,y,z,rad){
      const s=mesh(p,geo('shadow',()=>new T.PlaneGeometry(2,2)),shadowMat,x,y,z);
      s.scale.setScalar(rad);s.rotation.x=-Math.PI/2;return s;
    }
    const crumb=tex(256,(c,w)=>{
      c.fillStyle='#eee';c.fillRect(0,0,w,w);
      for(let i=0;i<2800;i++){
        c.fillStyle=i%3?'#fff8':'#70402042';
        c.beginPath();c.arc(Math.random()*w,Math.random()*w,.1+Math.random()*1.2,0,tau);c.fill();
      }
    });
    crumb.wrapS=crumb.wrapT=T.RepeatWrapping;crumb.repeat.set(4,1.4);
    const breadMat=new T.MeshStandardMaterial({map:crumb,bumpMap:crumb,bumpScale:.018,roughness:.92});
    const glaze=new T.MeshStandardMaterial({color:0xc73141,roughness:.26});
    const metal=new T.MeshStandardMaterial({color:0xa0b8c8,roughness:.46,metalness:.57});
    const shell='#147071',gold='#e89d3d',ivory='#fbebd8',cream='#ffefd9';
    let egg,flour,batter,spoon,mix,base,top,light,decor,wax,display,oven,bun,level,kind,pan,foam;
    const batterPaint=new T.MeshStandardMaterial({color:'#fff5df',roughness:.6});
    const milk=new T.Color('#fff4da'),dough=new T.Color('#ffc568');
    function bowl(){
      shade(model,.1,.02,.09,2.93);
      lathe(model,[[0,.15],[1.1,.15],[1.34,.21],[1.56,.35],[1.79,.6],[1.98,1],[2.08,1.4],[2.04,1.45]],shell);
      lathe(model,[[1.98,1.46],[1.92,1.45],[1.79,1.11],[1.6,.78],[1.32,.46],[1,.32],[0,.32]],ivory);
      ring(model,gold,1.44,2,.073);ring(model,gold,1.2,2.025,.026);
      mix=group(model,0,1.13,0);
      batter=ball(mix,batterPaint,0,-.05,0,1.78,.14,1.78);
      foam=group(mix,0,.091,0);
      around(3,.02,(_,__,a)=>{
        const points=Array.from({length:42},(_,j)=>{
          const r=.06+j*.036;
          return new T.Vector3(Math.sin(j*.102)*r,-.04*r*r,Math.cos(j*.102)*r);
        });
        const swirl=mesh(foam,geo('ripple',()=>new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.039,6,false)),'#ffd68a');
        swirl.rotation.y=a;
      });
      flour=group(mix);egg=group(mix);
      shade(flour,0,.077,0,1.58);
      for(let j=0;j<8;j++){
        const x=Math.sin(j*2.4),z=Math.cos(j*2.4);
        ball(flour,'#fff6df',x*.71,.03,z*.62,.72,.31-j*.018,.71);
      }
      for(let i=0;i<5;i++){
        const a=i*2.4,o=group(egg,Math.sin(a)*.89,.27,Math.cos(a)*.89);
        shade(o,0,.01,0,.64);
        ball(o,'#fff4bb',0,0,0,.58,.09,.52);
        ball(o,'#ff991c',0,.07,0,.31,.24,.3);ball(o,'#ffefbb',-.12,.27,.06,.064,.025,.046);
      }
      spoon=group(model);
      rod(spoon,'#a04425',0,1.96,0,.124,1.42);
      ball(spoon,'#cc7540',0,2.65,0,.124);
      rod(spoon,gold,0,1.38,0,.137,.17);
      for(let i=0;i<4;i++){
        const points=[];
        for(let n=0;n<=24;n++)points.push(new T.Vector3(.38*Math.sin(tau*n/24),.66+.64*Math.cos(tau*n/24),0));
        const loop=mesh(spoon,geo('whisk',()=>new T.TubeGeometry(new T.CatmullRomCurve3(points),40,.024,6,false)),metal);
        loop.rotation.y=i*Math.PI/4;
      }
      spoon.rotation.z=-.87;spoon.rotation.x=-.15;
    }
    function rosette(p,x,y,z,size=1){
      const o=mesh(p,geo('swirl',()=>{
        const g=new T.LatheGeometry([[0,0],[.143,0],[.162,.057],[.14,.11],[.11,.16],[.061,.211],[.02,.25],[0,.28]].map(v=>new T.Vector2(...v)),36);
        const a=g.attributes.position;
        for(let i=0;i<a.count;i++){
          const x=a.getX(i),y=a.getY(i),z=a.getZ(i),s=1+.18*Math.cos(Math.atan2(x,z)*6+y*32);
          a.setXYZ(i,x*s+y*y*.82,y,z*s);
        }
        g.computeVertexNormals();return g;
      }),cream,x,y,z);
      o.scale.setScalar(size);
    }
    function fruit(p,id,x,y,z,rotation){
      const o=group(p,x,y,z);
      o.rotation.y=rotation;
      if(id===0){
        const g=geo('berry',()=>{
          const s=new T.SphereGeometry(.19,24,20),v=s.attributes.position;
          for(let i=0;i<v.count;i++){
            const f=1+v.getY(i)*1.85;
            v.setXYZ(i,v.getX(i)*f,v.getY(i)*1.38,v.getZ(i)*f);
          }
          const pos=[],normal=[];
          s.computeVertexNormals();
          // 딸기 씨 모양은 같은 기하 안에 넣어 한 번에 그린다.
          const a=s.toNonIndexed();pos.push(...a.attributes.position.array);normal.push(...a.attributes.normal.array);
          const first=pos.length/3;
          for(let j=-2;j<=2;j++){
            const h=j*.083,rad=Math.sqrt(.19*.19-(h/1.38)**2)*(1+h*1.32);
            around(10,rad,(u,v,t)=>{
              const seed=new T.SphereGeometry(1,4,3).scale(.014,.027,.014).translate(u,h,v).toNonIndexed();
              pos.push(...seed.attributes.position.array);normal.push(...seed.attributes.normal.array);
            });
          }
          const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
          b.addGroup(0,first,0);b.addGroup(first,pos.length/3-first,1);return b;
        });
        mesh(o,g,[mat('#ef2536'),mat('#ffda8e')],0,.23,0);
        around(5,.095,(u,v,t)=>{const l=ball(o,'#589438',u,.449,v,.064,.029,.141);l.rotation.y=t});
        o.rotation.z=.39;
      }else if(id===1){
        ball(o,'#45448a',0,.14,0,.178,.16,.178);ball(o,'#202050',0,.29,0,.069,.021,.069);
        ball(o,'#989fcf',-.07,.26,.06,.034,.012,.035);
      }else if(id===2){
        const g=geo('star',()=>{
          const sh=new T.Shape();
          for(let i=0;i<10;i++){
            const a=i*Math.PI/5,r=i%2?.108:.224;
            sh[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
          }
          sh.closePath();
          return new T.ExtrudeGeometry(sh,{depth:.052,bevelSize:.024,bevelThickness:.024,bevelSegments:3});
        });
        mesh(o,g,'#ffbf27',0,.064,0).rotation.x=-1.37;
      }else if(id===3){
        around(5,.123,(u,v)=>ball(o,'#ffe1f1',u,.075,v,.098,.063,.095));
        ball(o,gold,0,.12,0,.078);
      }else{
        const g=geo('choc',()=>new T.BoxGeometry(.27,.14,.26,2,1,2));
        mesh(o,g,'#602b22',0,.12,0).rotation.x=.28;
        mesh(o,g,'#91503d',0,.18,0).scale.set(.8,.38,.8);
      }
      return o;
    }
    function pastries(prize){
      shade(model,.1,.015,.05,2.76);
      const color=oven?'#3e353e':prize?'#ffc34a':ivory;
      lathe(model,[[0,.04],[1.52,.04],[2.11,.19],[2.28,.31],[2.25,.35],[2.02,.27],[1.68,.2],[0,.2]],color);
      ring(model,gold,.33,2.25,.032);ring(model,oven?'#916549':shell,.28,2.08,.035);
      if(prize&&!oven)around(32,2.157,(x,z)=>ball(model,'#fff2be',x,.327,z,.039));
      shade(model,0,.21,0,2.01);
      base=group(model,0,.22,0);
      top=group(base);
      if(bun){
        lathe(base,[[0,0],[1.28,0],[1.51,.12],[1.59,.32],[1.53,.54],[1.26,.76],[.9,.89],[.5,.97],[0,1]],breadMat);
        if(!oven){
          around(16,1.26,(x,z,a)=>{const b=ball(base,'#fff3ae',x,.785,z,.028,.018,.074);b.rotation.y=a;b.rotation.x=.46});
          ball(top,cream,0,.91,0,1.1,.17,1.1);level=1.04;
        }
      }else if(kind==='ring'){
        ring(base,breadMat,.44,1.01,.52);
        if(!oven){
          const icing=mesh(top,geo('sugar',()=>new T.TorusGeometry(1.01,.529,24,72)),glaze,0,.51,0);
          icing.rotation.x=Math.PI/2;
          around(36,1.04,(x,z,a,i)=>{
            const t=ball(top,i%2?cream:gold,x,1.03,z,.019,.028,.061);t.rotation.y=a+i;
          });
          level=1.04;
        }
      }else{
        lathe(base,[[0,0],[1.39,0],[1.48,.06],[1.49,.84],[1.46,.95],[1.37,1.01],[0,1.026]],breadMat);
        if(!oven){
          lathe(base,[[1.45,.26],[1.5,.32],[1.5,.6],[1.45,.67]],cream);
          around(24,1.47,(x,z,a,i)=>{
            const b=ball(base,i%2?'#ff6260':'#ee413e',x,.475,z,.15,.146,.05);b.rotation.y=a;
          });
          lathe(top,[[1.39,.87],[1.49,.87],[1.53,.95],[1.49,1.06],[1.43,1.09],[0,1.09]],cream);
          around(23,1.333,(x,z,a,i)=>{
            shade(top,x,1.092,z,.23);rosette(top,x,1.077,z,1.09);
            ball(top,cream,x*1.083,.93,z*1.083,.079,.111+.099*Math.sin(7*a),.079);
          });
          level=1.09;
        }
      }
      decor=group(top);
    }
    function decorate(order){
      changed=true;decor.clear();
      order.forEach(({id,x,z},i)=>{
        const y=kind==='ring'?.51+Math.sqrt(Math.max(.01,.529**2-(Math.hypot(x,z)-1.01)**2)):bun?1.08-.086*(x*x+z*z):level;
        shade(decor,x,y+.006,z,.228);
        fruit(decor,id,x,y,z,i*2.399);
      });
    }
    function candle(){
      const p=group(top,0,level,0);
      rod(p,'#ff6895',0,.375,0,.073,.75);
      for(let i=0;i<5;i++)rod(p,ivory,0,.105+i*.133,0,.074,.051);
      rod(p,'#34222a',0,.78,0,.012,.11);
      wax=group(p,0,.84,0);
      ball(wax,'#ff9e21',0,.144,0,.096,.212,.096);
      ball(wax,ivory,0,.102,.043,.06,.117,.065);
      light=new T.PointLight('#f7af4c',1.2,3);
      put(wax,light,.1,.26,.23);
    }
    function fit(){
      const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
      r.setSize(w,h,false);
      const tilt=oven?.45:display?.52:pan?.92:.97;
      const y=oven?.34:display?.94:pan?.94:.61;
      cam.position.set(0,y+12*Math.sin(tilt),12*Math.cos(tilt));cam.lookAt(0,y,0);
      const extent=Math.max(oven?2.04:display?2.15:2.41,2.61*h/w);
      Object.assign(cam,{left:-extent*w/h,right:extent*w/h,top:extent,bottom:-extent});
      cam.updateProjectionMatrix();cam.updateMatrixWorld();
    }
    let changed=true;
    const resize=new ResizeObserver(()=>{fit();changed=true});resize.observe(canvas);
    function show(phase,type,order,lit,prize){
      changed=true;model.clear();model.rotation.y=0;
      pan=phase==='measure'||phase==='mix';oven=phase==='bake';
      display=['deliver','receipt','wish','gallery'].includes(phase);
      bun=type==='bun';kind=type;rim.intensity=oven?1.55:.65;
      wax=null;
      if(pan)bowl();else{
        pastries(prize);
        if(!oven){decorate(order);if(lit)candle()}
      }
      fit();
    }
    const ray=new T.Raycaster();
    function spot(clientX,clientY){
      const b=canvas.getBoundingClientRect(),v=new T.Vector3();
      ray.setFromCamera({x:(clientX-b.left)*2/b.width-1,y:1-(clientY-b.top)*2/b.height},cam);
      if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-level-.22),v))return;
      const d=Math.hypot(v.x,v.z);
      if(d>(bun?1.27:1.64)||kind==='ring'&&d<.38)return;
      const f=kind==='ring'?Math.min(1.27,Math.max(.76,d))/d:Math.min(1,(bun?.94:1.08)/(d||1));
      return {x:v.x*f,z:v.z*f};
    }
    const start=new T.Color('#ffe3a0'),toast=new T.Color('#dd863c'),burn=new T.Color('#643021');
    let previousInput='';
    function draw(s,t){
      // 멈춰 있는 재료와 장식은 입력이나 화면 크기가 달라진 경우에만 다시 그린다.
      const input=pan?s.portions.join(',')+':'+s.angle:oven?s.cook+':'+s.heat:'';
      if(!changed&&!display&&input===previousInput)return;
      changed=false;previousInput=input;
      if(pan){
        const [f,e,m]=s.portions,progress=s.stir;
        batter.visible=!!m;batter.scale.x=batter.scale.z=1.59+.057*m;
        batterPaint.color.copy(milk).lerp(dough,progress);
        foam.scale.setScalar(progress);
        foam.rotation.y=-s.angle*.52;
        flour.visible=!!f&&progress<.98;flour.scale.set(1,.55+.16*f,1).multiplyScalar(1-progress);
        egg.children.forEach((o,i)=>{o.visible=i<e;o.scale.setScalar(1-progress)});
        mix.rotation.y=-s.angle*.68;
        spoon.visible=s.phase==='mix';spoon.position.set(.99*Math.cos(s.angle),.85,.78*Math.sin(s.angle));
        spoon.rotation.y=.27*Math.sin(s.angle);
      }else{
        const u=oven?Math.min(1,s.cook/100):1;
        breadMat.color.copy(start).lerp(toast,u);
        if(oven){
          breadMat.color.lerp(burn,Math.max(0,(s.cook-96)/28));
          base.scale.set(.84+.16*u,.24+u*.79,.84+.16*u);
          rim.intensity=1+Math.sin(t*9)*.14+s.heat/90;
        }
        if(display)model.rotation.y=s.phase==='gallery'?s.turn:Math.sin(t*.74)*.42;
        if(wax){wax.rotation.z=Math.sin(t*6)*.16;light.intensity=1.23+.26*Math.sin(t*8)}
      }
      r.render(scene,cam);
    }
    function dispose(){
      resize.disconnect();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
      [breadMat,batterPaint,glaze,metal,shadowMat,...textures].forEach(m=>m.dispose());
      r.dispose();r.forceContextLoss();
    }
    return {canvas,show,spot,draw,dispose,decorate};
  }
  window.BakeryArt={stage};
})();

// 한밤의 마법 빵집 · 그릇, 거품기, 빵과 장식은 같은 3D 작업대에서 그린다.
(() => {
  const T=THREE, tau=Math.PI*2;
  const penLimit=240;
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
    const rim=sun(0xffce97,.85,4,4,-6);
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
    // 이음매에서 빛이 끊기지 않도록 양쪽 법선을 합친다. 각 단면은 바깥쪽부터 안으로 감는다.
    function surface(name,cols,rows,section){
      return geo(name,()=>{
        const pts=[],uv=[],rgb=[],indices=[],stride=cols+1;
        for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
          const a=tau*i/cols, v=j/rows, n=j*stride+i;
          const [radius,height,tint=1]=section(a,v,j);
          pts.push(radius*Math.sin(a),height,radius*Math.cos(a));
          uv.push(i/cols,v);
          if(typeof tint==='number')rgb.push(tint,tint,tint);else rgb.push(...tint);
          if(i<cols&&j<rows)indices.push(n,n+1,n+stride,n+1,n+stride+1,n+stride);
        }
        const g=new T.BufferGeometry();
        for(const [key,array,k] of [['position',pts,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(array,k));
        g.setIndex(indices);g.computeVertexNormals();
        const norm=g.attributes.normal,v=new T.Vector3();
        for(let n=0;n<norm.count;n+=stride){
          v.fromBufferAttribute(norm,n).add(new T.Vector3().fromBufferAttribute(norm,n+cols)).normalize();
          norm.setXYZ(n,v.x,v.y,v.z);norm.setXYZ(n+cols,v.x,v.y,v.z);
        }
        return g;
      });
    }
    const wave=(a)=>.47*Math.sin(a*3+.24)+.33*Math.cos(7*a)+.2*Math.sin(11*a);
    function paint(id,color,opts){
      if(!mats.has(id))mats.set(id,new T.MeshStandardMaterial({color,...opts}));
      return mats.get(id);
    }
    // 같은 빵을 다시 봐도 기공과 빵가루의 무늬는 같다.
    let seed=337;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const crumb=tex(256,(c,w)=>{
      c.fillStyle='#eecfa1';c.fillRect(0,0,w,w);
      for(let i=0;i<4900;i++){
        const x=rand()*w,y=rand()*w,k=.27+rand()**4*1.96;
        c.fillStyle=i%3?'#fffbdd88':'#612d116a';
        c.beginPath();c.ellipse(x,y,k,k*(.4+rand()),0,0,tau);c.fill();
      }
    });
    crumb.wrapS=crumb.wrapT=T.RepeatWrapping;crumb.repeat.set(3,1);
    const grain=tex(128,(c,w)=>{
      c.fillStyle='#fff';c.fillRect(0,0,w,w);
      for(let i=0;i<6000;i++){
        c.fillStyle=i%4?'#6b421125':'#a869464f';c.fillRect(rand()*w,rand()*w,1,1);
      }
    });
    grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(4,1.4);
    const breadMat=paint('bread','#ffffff',{map:crumb,bumpMap:crumb,bumpScale:.046,roughness:.74,vertexColors:true});
    const glaze=paint('syrup','#eb3559',{roughness:.255,vertexColors:true});
    const metal=paint('steel','#d9e4ef',{roughness:.31,metalness:.4});
    const shell='#147071',gold='#e89d3d',ivory='#fbebd8';
    const cream=paint('cream','#fff1e2',{bumpMap:grain,bumpScale:.008,roughness:.55});
    let egg,flour,batter,spoon,mix,base,top,light,decor,wax,display,oven,bun,level,kind,pan,foam,painting;
    const batterPaint=paint('batter','#fff5df',{vertexColors:true,roughness:.28});
    const milk=new T.Color('#fff7ec'),dough=new T.Color('#fbbc56');
    function bowl(){
      shade(model,.11,.02,.1,2.78);
      lathe(model,[[0,.15],[1.1,.15],[1.34,.21],[1.56,.35],[1.79,.6],[1.98,1],[2.08,1.4],[2.04,1.45]],shell);
      lathe(model,[[2.03,1.45],[1.92,1.45],[1.79,1.11],[1.6,.78],[1.32,.46],[1,.32],[0,.32]],ivory);
      ring(model,gold,1.44,2,.073);ring(model,gold,1.2,2.025,.026);
      ring(model,'#6cafa2',1.08,1.994,.019);
      around(36,1.96,(x,z,a)=>{const petal=ball(model,'#b1dcc7',x,.98,z,.025,.074,.048);petal.rotation.set(.4,a,.44,'YXZ')});
      mix=group(model,0,1.06,0);
      // 반죽 표면은 그릇 내벽까지 채우고 젓는 방향을 따라 높이가 다른 세 겹의 소용돌이를 회전시킨다.
      batter=mesh(mix,surface('ribbons',112,44,(a,v)=>{
        const r=(1-v)*1.77,w=3*a+v*15,swirl=Math.sin(w)+.34*Math.sin(w*2);
        const f=Math.sin(v*Math.PI)**.58;
        return [r,.04*Math.exp(-v*32)+.082*f*swirl-.15*v**6,
          .92+.16*f*swirl-.17*v**4-.24*Math.exp(-v*28)];
      }),batterPaint);
      foam=group(batter);
      for(let i=0;i<30;i++){
        const a=i*2.399,r=1.58+.052*Math.sin(i*4.18);
        ball(foam,'#fff4ca',r*Math.sin(a),.016,r*Math.cos(a),.023+.019*Math.sin(i*2.1));
      }
      flour=group(mix);
      shade(flour,0,.017,0,1.72);
      const powder=paint('powder','#fff7ed',{vertexColors:true,map:grain,bumpMap:grain,bumpScale:.06,roughness:1});
      mesh(flour,surface('flour',104,46,(a,v)=>{
        const r=(1-v)*(1.46+.115*wave(a)),x=r*Math.sin(a),z=r*Math.cos(a);
        const hill=(u,w,h)=>Math.exp(-((u-x)**2+(w-z)**2)*h);
        const ridges=.044*Math.sin(8*x+5*z)*Math.sin(7*z+x)+.014*Math.sin(31*x+11*z)+.009*Math.cos(32*z+13*x);
        const h=.04+(.12+.49*hill(-.36,-.28,3.4)+.24*hill(-.29,.61,7)+.27*hill(.54,-.25,7)+ridges)*Math.min(1,v*4);
        return [r,h-.075*(1-v)**14,.8+.33*h+ridges-.24*(1-v)**9];
      }),powder);
      egg=group(mix);
      const yolk=paint('yolk','#ff8404',{roughness:.19});
      const white=paint('white','#fff3c3',{roughness:.23,vertexColors:true});
      for(let i=0;i<6;i++){
        const a=i*2.399+1,o=group(egg,Math.sin(a)*1.05,0,Math.cos(a)*1.05);
        o.rotation.y=a;
        shade(o,0,0,0,.65);
        mesh(o,surface('white',48,12,(a,v)=>[(.58+wave(a)*.099)*(1-v),.116*Math.sin(v*2.2)-.028,.79+.27*v]),white);
        ball(o,yolk,0,.096,0,.326,.246,.326);
        ball(o,'#fffac7',-.087,.315,.068,.065,.012,.033);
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
            around(9+j,rad,(u,v,t)=>{
              const seed=new T.SphereGeometry(1,4,3).scale(.012,.021,.012).translate(u,h,v).rotateY(j*.31).toNonIndexed();
              pos.push(...seed.attributes.position.array);normal.push(...seed.attributes.normal.array);
            });
          }
          const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
          b.addGroup(0,first,0);b.addGroup(first,pos.length/3-first,1);return b;
        });
        mesh(o,g,[paint('strawberry','#ec1631',{roughness:.31}),mat('#ffd680')],0,.23,0);
        const leaf=geo('sepal',()=>{
          const s=new T.SphereGeometry(1,10,8),p=s.attributes.position;
          for(let i=0;i<p.count;i++){
            const z=p.getZ(i);
            p.setXYZ(i,p.getX(i)*.053*(1-.79*z),p.getY(i)*.019-.077*z*z,z*.129);
          }
          s.computeVertexNormals();return s;
        });
        around(6,.087,(u,v,t,i)=>{mesh(o,leaf,i%2?'#5b932a':'#78af34',u,.479,v).rotation.y=t});
        rod(o,'#6fa535',0,.495,0,.014,.086).rotation.z=-.35;
        o.rotation.z=.27;
      }else if(id===1){
        ball(o,paint('blueberry','#464983',{roughness:.41}),0,.14,0,.178,.16,.178);
        ball(o,'#1d204c',0,.293,0,.076,.014,.076);
        around(5,.061,(u,v,a)=>{ball(o,'#6669a4',u,.304,v,.021,.016,.037).rotation.y=a});
        o.rotation.z=.24;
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
        const g=geo('choc',()=>{
          const sh=new T.Shape();
          sh.moveTo(-.132,-.138);sh.lineTo(.132,-.138);sh.lineTo(.132,.138);sh.lineTo(-.132,.138);sh.closePath();
          return new T.ExtrudeGeometry(sh,{depth:.052,bevelSize:.019,bevelThickness:.019,bevelSegments:3});
        });
        mesh(o,g,'#612613',0,.054,0).rotation.x=-Math.PI/2;
        for(const x of [-.067,.067])for(const z of [-.069,.069]){
          const bit=mesh(o,g,paint('chocolate','#843b27',{roughness:.3}),x,.118,z);
          bit.rotation.x=-Math.PI/2;bit.scale.set(.4,.4,.85);
        }
      }
      return o;
    }
    // 생크림 옆면에 박힌 딸기 단면. 시럽과 과육 안쪽은 색을 다르게 칠한다.
    function slices(){
      const map=tex(192,(c,w)=>{
        c.fillStyle='#fff1de';c.fillRect(0,0,w,w);
        const grad=c.createRadialGradient(96,128,10,96,104,89);
        grad.addColorStop(0,'#ffebcb');grad.addColorStop(.46,'#ff7761');
        grad.addColorStop(.86,'#dd1830');grad.addColorStop(1,'#af1720');
        c.fillStyle=grad;c.beginPath();c.moveTo(96,12);
        c.bezierCurveTo(58,12,4,111,20,156);
        c.bezierCurveTo(32,186,160,186,172,156);
        c.bezierCurveTo(188,111,134,12,96,12);c.fill();
        c.lineWidth=3;c.strokeStyle='#fff4c6ac';
        for(let k=-6;k<=6;k++){
          const a=k*.29;
          c.beginPath();c.moveTo(96+32*Math.sin(a),125-50*Math.cos(a));
          c.lineTo(96+64*Math.sin(a)*(.82-.2*Math.cos(a)),125-97*Math.cos(a));c.stroke();
        }
      });
      map.wrapS=T.RepeatWrapping;map.repeat.x=18;
      return paint('slices','#ffffff',{map,roughness:.54});
    }
    // 부푼 모양과 색 얼룩은 화덕부터 완성 접시까지 같은 위치에 남긴다.
    function pastries(prize){
      shade(model,.09,.015,.085,2.76);
      const color=oven?'#3e353e':prize?'#ffc34a':ivory;
      lathe(model,[[0,.04],[1.52,.04],[2.11,.19],[2.28,.31],[2.25,.35],[2.02,.27],[1.68,.2],[0,.2]],color);
      ring(model,gold,.33,2.25,.032);ring(model,oven?'#916549':shell,.28,2.08,.035);
      if(!oven){
        ring(model,prize?'#ffefd0':'#cf974e',.241,1.861,.012);
        around(32,2.16,(x,z,a)=>{
          const star=ball(model,prize?'#fff7cf':gold,x,.317,z,.02,.017,.061);
          star.rotation.set(-.32,a,0,'YXZ');
        });
      }
      shade(model,0,.21,0,2.02);
      base=group(model,0,.22,0);
      top=group(base);
      const crust=(shape,profile,amount)=>{
        mesh(base,surface(shape,96,profile.length-1,(a,v,j)=>{
          const [rad,y,brown]=profile[j],r=rad*(1+.012*wave(a)+.005*Math.sin(9*a+v));
          const k=wave(a+.7*v),furrows=Math.cos(10*a-.75*v);
          return [r,y+amount*(k+.54*furrows)*rad*y,[1+.08*k,brown+.076*k,brown**1.6+.054*k]];
        }),breadMat);
      };
      if(bun){
        crust('butter',[[0,0,.76],[1.27,0,.56],[1.47,.1,.7],[1.548,.21,1.5],[1.59,.34,1.22],[1.57,.48,.83],
          [1.49,.61,.66],[1.32,.74,.62],[1.16,.83,.78],[.96,.91,.97],[.69,.95,1],[0,.988,1]],.055);
        if(!oven){
          around(29,1.29,(x,z,a,i)=>{
            const t=1+Math.sin(i*12.94)*.06;
            const b=ball(base,'#fff1ba',x*t,.79+(1-t)*.86+.04*wave(a),z*t,.022,.018,.068);
            b.rotation.set(-.61,a,i*2.83,'YXZ');
          });
          mesh(top,surface('pastryCream',112,26,(a,v)=>{
            const r=(1.16-v*1.16)*(1+.032*Math.cos(18*a+5*v));
            return [r,.83+.24*Math.sin(v*2.1)**.44+.023*Math.sin(a*18+v*11)*(1-v)];
          }),cream);
          around(20,1.039,(x,z,a)=>rosette(top,x,.91,z,.85));
          level=1.04;
        }
      }else if(kind==='ring'){
        const loop=(a,v,p,w)=>[1.025+w*Math.cos(p)+.012*wave(a),.46+w*.94*Math.sin(p)+.01*wave(a*2)];
        mesh(base,surface('brioche',112,44,(a,v)=>{
          const p=v*tau-Math.PI/2,k=wave(a+p*.15),q=Math.sin(p);
          const band=Math.exp(-((q+.19)**2)*40);
          return [...loop(a,v,p,.487+.012*k),[1+.18*band,.94+.76*band+.12*k,.7+.58*band+.12*k]];
        }),breadMat);
        if(!oven){
          // 도넛 윗면만 덮고 길이가 다른 시럽 자국을 가장자리에서 안으로 말아 넣는다.
          mesh(top,surface('icing',176,29,(a,v,j)=>{
            const u=Math.max(0,Math.min(1,(j-2)/25));
            const drops=(.5+.5*Math.cos(13*a+.7*Math.sin(8*a)))**3;
            const end=.18+.095*Math.cos(7*a)-(.51+.21*Math.sin(5*a))*drops;
            const p=end+(Math.PI+.12+.15*wave(a)-end)*u;
            const radius=j===0||j===29?.469:j===1||j===28?.511:.524;
            const shade=.84+Math.sin(p)*.18+wave(a)*.04;
            return [...loop(a,v,p,radius),[shade,shade**2,shade**1.6]];
          }),glaze);
          around(54,1,(x,z,a,i)=>{
            const p=1.59+.64*Math.sin(i*2.43),[r,y]=loop(a,0,p,.528);
            const t=ball(top,[cream,'#ffb949','#ffd4e7','#79eece','#eff586'][i%5],x*r,y,z*r,.02,.021,.058);
            t.rotation.set(p-1.57,a,a*2,'YXZ');
            t.rotateY(Math.sin(i*9.1)*1.57);
          });
          level=.953;
        }
      }else{
        crust('genoise',[[0,0,.7],[1.39,0,.6],[1.46,.045,.91],[1.48,.11,1.29],[1.48,.29,1.55],
          [1.47,.45,.64],[1.48,.68,1.62],[1.48,.81,1.15],[1.46,.93,.73],[1.4,1,.75],[1.28,1.028,.63],
          [.96,1.07,.75],[.55,1.085,.97],[0,1.09,1.13]],.017);
        if(!oven){
          if(!mats.has('slices'))slices();
          mesh(base,geo('filling',()=>new T.CylinderGeometry(1.503,1.503,.434,108,1,true)),mats.get('slices'),0,.46,0);
          ring(base,cream,.677,1.473,.034);ring(base,cream,.24,1.476,.038);
          mesh(top,surface('frost',160,15,(a,v,j)=>{
            const drip=(.5+.5*Math.cos(a*15+.7*Math.sin(9*a)))**2;
            const edge=.879-(.101+.064*Math.cos(a*4))*drip;
            if(j<4)return [[1.422,edge+.03],[1.49,edge],[1.529,edge+.043],[1.534,.961]][j];
            const r=[1.516,1.484,1.423,1.32,1.21,1.13,1,.8,.6,.4,.2,0][j-4];
            return [r,j===4?1.039:j===5?1.078:1.101];
          }),cream);
          around(20,1.33,(x,z,a,i)=>{
            shade(top,x,1.107,z,.218);rosette(top,x,1.084,z,1.185);
            if(i%2===0)ball(top,'#db3241',x*.93,1.34,z*.93,.061);
          });
          level=1.101;
        }
      }
      decor=group(top);
    }

    function decorate(order){
      changed=true;decor.clear();
      order.forEach(({id,x,z},i)=>{
        const y=kind==='ring'?.46+Math.sqrt(Math.max(.01,.524**2-(Math.hypot(x,z)-1.025)**2))*.94:bun?1.08-.086*(x*x+z*z):level;
        shade(decor,x,y+.006,z,.228);
        fruit(decor,id,x,y,z,i*2.399);
      });
    }
    // 손가락으로 그린 한 획을 구슬과 짧은 선분으로 이어서, 돌려 봐도 빵 표면을 따라간다.
    const sauces=['#562018','#d31753','#fff8e2'].map(c=>new T.Color(c));
    const syrupMat=paint('syrupPen','#fff',{roughness:.25});
    function stamps(name,make){
      const ink=new T.InstancedMesh(geo(name,make),syrupMat,penLimit);
      ink.frustumCulled=false;ink.count=0;
      return ink;
    }
    const dots=stamps('dots',()=>new T.SphereGeometry(1,9,6));
    const lines=stamps('lines',()=>new T.CylinderGeometry(1,1,1,9,1,true));
    const stamp=new T.Object3D(),up=new T.Vector3(0,1,0),delta=new T.Vector3();
    function surfaceHeight(x,z){
      const d=Math.hypot(x,z),a=Math.atan2(x,z);
      if(kind==='ring')return .46+.94*Math.sqrt(Math.max(.01,.524**2-(d-1.025)**2))+.01*wave(a*2);
      if(bun){
        const v=Math.max(0,1-d/1.16);
        return .83+.24*Math.sin(v*2.1)**.44+.023*Math.sin(a*18+v*11)*(1-v);
      }
      return level;
    }
    function pipe(strokes){
      dots.count=lines.count=0;
      const width=.044;
      for(const [flavor,...points] of strokes){
        let prev=null;
        for(const [ix,iz] of points){
          const x=ix/100,z=iz/100,y=surfaceHeight(x,z)+.023;
          const v=new T.Vector3(x,y,z);
          stamp.position.copy(v);stamp.scale.setScalar(width);stamp.quaternion.identity();
          stamp.updateMatrix();dots.setMatrixAt(dots.count,stamp.matrix);dots.setColorAt(dots.count++,sauces[flavor]);
          if(prev){
            delta.subVectors(v,prev);
            stamp.position.lerp(prev,.5);
            stamp.scale.set(width,delta.length(),width);
            stamp.quaternion.setFromUnitVectors(up,delta.normalize());
            stamp.updateMatrix();lines.setMatrixAt(lines.count,stamp.matrix);lines.setColorAt(lines.count++,sauces[flavor]);
          }
          prev=v;
        }
      }
      for(const m of [dots,lines]){
        m.visible=m.count>0;
        m.instanceMatrix.needsUpdate=true;
        if(m.instanceColor)m.instanceColor.needsUpdate=true;
      }
      changed=true;
    }

    const candleGlow=new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:tex(64,c=>{
      const glow=c.createRadialGradient(32,32,0,32,32,32);
      glow.addColorStop(0,'#fff49dcc');glow.addColorStop(.4,'#ff942444');glow.addColorStop(1,'#ff871300');
      c.fillStyle=glow;c.fillRect(0,0,64,64);
    })});
    function candle(){
      const p=group(top,0,level,0);
      rod(p,'#ff6895',0,.375,0,.073,.75);
      for(let i=0;i<5;i++)rod(p,ivory,0,.105+i*.133,0,.074,.051);
      rod(p,'#34222a',0,.78,0,.012,.11);
      wax=group(p,0,.84,0);
      put(wax,new T.Sprite(candleGlow),0,.163,.132).scale.setScalar(.92);
      ball(wax,'#ff9e21',0,.144,0,.096,.212,.096);
      ball(wax,ivory,0,.102,.043,.06,.117,.065);
      light=new T.PointLight('#f7af4c',1.2,3);
      put(wax,light,.1,.26,.23);
    }
    // 주문 손님은 본편과 같은 뼈대를 쓴다. 한 WebGL 캔버스에서 손님을 먼저,
    // 깊이 버퍼를 비우고 접시를 그려 두 카메라의 거리와 각도를 따로 맞춘다.
    const actors=new Map(),counter=new T.Scene();
    counter.add(new T.HemisphereLight(0xfff5e8,0xe4a696,.72));
    const key=new T.DirectionalLight(0xffefe4,1.09);
    key.position.set(-3,5,4);counter.add(key);
    const bounce=new T.DirectionalLight(0xffb957,1.15);
    bounce.position.set(3,3,-4);counter.add(bounce);
    const front=new T.OrthographicCamera(-1,1,1,-1,.1,40);
    front.position.set(0,0,10);
    let visitor;
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function welcome(phase,id,score){
      if(visitor)counter.remove(visitor.actor);
      visitor=null;
      if(!id||!['wish','receipt','deliver'].includes(phase))return;
      if(!actors.has(id)){
        const actor=MODELS.build(id,{plain:true});
        actor.remove(actor.userData.blob);
        const box=new T.Box3().setFromObject(actor);
        const scale=(id==='hwiri'?1.73:id==='baker'||id==='bau'?2.76:3.09)/Math.max(1,box.max.y-box.min.y);
        actor.scale.multiplyScalar(scale);
        actors.set(id,{actor,headroom:box.max.y*scale+(actor.userData.float?.26:0)});
      }
      const {actor,headroom}=actors.get(id),done=phase==='receipt';
      actor.userData.act=null;
      const lively=['kong','baby','sib','kkaebi','hwiri'].includes(id);
      visitor={actor,id,headroom,lively,done,score,start:null};
      counter.add(actor);
    }
    function serveScene(t){
      if(!visitor){r.render(scene,cam);return}
      const {actor,id,headroom,lively,done,score}=visitor;
      if(visitor.start===null&&t>0)visitor.start=t;
      const since=still?3:Math.max(0,t-(visitor.start||t)),now=still?1:t;
      const delight=done&&score===3;
      const mood=done?(delight&&since<.42?'surprised':score>1&&since<1.76?'happy':'grin'):id==='baker'?'surprised':'normal';
      MODELS.setMood(actor,mood);
      const lift=Math.sin(Math.PI*Math.min(1,since/1.52));
      MODELS.tick(actor,now,false,{still:true,look:.08*Math.sin(now*1.5),pitch:done?.12-.17*lift:.23});
      const u=actor.userData;
      if(done&&lift>0){
        if(delight&&lively){
          u.body.position.y+=.088*lift*(1-Math.cos(since*9));
          u.arms.forEach((a,i)=>a.rotation.z+=(i?1:-1)*lift*(2.23+.32*Math.sin(since*12)));
        }else{
          u.body.rotation.x+=.155*lift;
          if(u.arms[1])u.arms[1].rotation.z+=lift*(score>1?2.22+.29*Math.sin(since*18):.45);
        }
      }
      actor.position.set(id==='baker'?-.45:0,(id==='hwiri'?2.1:2.43)-headroom-(done?0:.11*Math.exp(-since*6)),0);
      actor.rotation.y=id==='baker'?.2:.086*Math.sin(now*.94);
      if(id==='hwiri'){
        actor.rotation.y=-.65+.15*Math.sin(now*2);
        actor.rotation.z=-.22-.16*lift;
        u.wings.forEach((wing,i)=>wing.rotation.x=(i?1:-1)*(.54+.24*Math.sin(now*(delight?8:4))));
      }
      front.right=2.67*canvas.width/canvas.height;front.left=-front.right;
      front.top=2.67;front.bottom=-2.67;front.updateProjectionMatrix();
      r.render(counter,front);
      r.autoClear=false;r.clearDepth();r.render(scene,cam);r.autoClear=true;
    }
    function fit(){
      const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
      r.setSize(w,h,false);
      const tilt=painting?1.32:oven?.46:display?(kind==='ring'?.76:.57):pan?.92:.97;
      const y=painting?1.22:visitor?(kind==='ring'?1.49:1.81):oven?.34:display?.94:pan?.94:.61;
      cam.position.set(0,y+12*Math.sin(tilt),12*Math.cos(tilt));cam.lookAt(0,y,0);
      const extent=painting?2.32*Math.max(1,h/w):Math.max(visitor?2.67:oven?2.04:display?2.15:2.41,2.61*h/w);
      Object.assign(cam,{left:-extent*w/h,right:extent*w/h,top:extent,bottom:-extent});
      cam.updateProjectionMatrix();cam.updateMatrixWorld();
    }
    let changed=true;
    const resize=new ResizeObserver(()=>{fit();changed=true});resize.observe(canvas);
    function show(phase,type,order,lit,prize,guest,grade,strokes=[],pen=false){
      painting=phase==='decor'&&pen;
      welcome(phase,guest,grade);
      changed=true;model.clear();model.rotation.y=0;
      pan=phase==='measure'||phase==='mix';oven=phase==='bake';
      display=['deliver','receipt','wish','gallery'].includes(phase);
      bun=type==='bun';kind=type;rim.intensity=oven?1.55:.65;
      wax=null;
      if(pan)bowl();else{
        pastries(prize);
        if(!oven){top.add(dots,lines);pipe(strokes);decorate(order);if(lit)candle()}
      }
      fit();
    }
    const ray=new T.Raycaster();
    function spot(clientX,clientY,pen=false){
      const b=canvas.getBoundingClientRect(),v=new T.Vector3();
      ray.setFromCamera({x:(clientX-b.left)*2/b.width-1,y:1-(clientY-b.top)*2/b.height},cam);
      if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-level-.22),v))return;
      if(pen){
        // 손끝에서 도넛의 휘어진 표면으로 투영한다. 빈 구멍은 건너뛰지 않는다.
        const h=surfaceHeight(v.x,v.z);
        ray.ray.intersectPlane(new T.Plane(up,-h-.22),v);
        const radius=Math.hypot(v.x,v.z);
        if(kind==='ring'?radius<.655||radius>1.39:radius>(bun?.93:1.19))return;
        return [Math.round(v.x*100),Math.round(v.z*100)];
      }
      const d=Math.hypot(v.x,v.z);
      if(d>(bun?1.27:1.64)||kind==='ring'&&d<.38)return;
      const f=kind==='ring'?Math.min(1.27,Math.max(.76,d))/d:Math.min(1,(bun?.94:1.08)/(d||1));
      return {x:v.x*f,z:v.z*f};
    }
    const start=new T.Color('#fffbd8'),toast=new T.Color('#e18745'),burn=new T.Color('#5f2319');
    let previousInput='';
    function draw(s,t){
      // 멈춰 있는 재료와 장식은 입력이나 화면 크기가 달라진 경우에만 다시 그린다.
      const input=pan?s.portions.join(',')+':'+s.angle+':'+s.stir:oven?s.cook+':'+s.heat:'';
      if(!changed&&!display&&input===previousInput)return;
      changed=false;previousInput=input;
      if(pan){
        const [f,e,m]=s.portions,progress=s.stir,remain=1-progress;
        mix.position.y=.91+Math.min(5,m)*.052;
        mix.rotation.y=-s.angle*.68-.884;
        batter.visible=!!m;
        batter.scale.x=batter.scale.z=.98+.015*m;
        batter.scale.y=.05+progress*1.1;batter.rotation.y=-s.angle*.47;
        batterPaint.color.copy(milk).lerp(dough,Math.min(1,progress*1.3));
        foam.visible=progress>.16;
        flour.visible=!!f&&progress<.98;
        flour.scale.set(1,.5+.22*f,1).multiplyScalar(remain**.75);
        flour.position.x=-.11*remain;
        egg.children.forEach((o,i)=>{
          o.visible=i<e&&progress<.98;
          o.position.y=(f?.22:0)*remain;
          o.scale.set(remain**.34,remain**1.7,remain**.54);
          o.position.x=Math.sin(i*2.399+1)*1.05*remain**.5;
          o.position.z=Math.cos(i*2.399+1)*1.05*remain**.5;
        });
        spoon.visible=s.phase==='mix';
        spoon.position.set(.83*Math.cos(s.angle)-.26,mix.position.y-.22,.76*Math.sin(s.angle));
        spoon.rotation.y=.3*Math.sin(s.angle);

      }else{
        const doneness=s.cook??91, u=Math.min(1,doneness/93);
        breadMat.color.copy(start).lerp(toast,u);
        breadMat.color.lerp(burn,Math.max(0,(doneness-97)/23));
        if(oven){
          base.scale.set(.84+.16*u,.24+u*.79,.84+.16*u);
          rim.intensity=1+Math.sin(t*9)*.14+s.heat/90;
        }
        if(display)model.rotation.y=s.phase==='gallery'?s.turn:Math.sin(t*.74)*.42;
        if(wax){wax.rotation.z=Math.sin(t*6)*.16;light.intensity=1.23+.26*Math.sin(t*8)}
      }
      serveScene(t);
    }
    function dispose(){
      dots.dispose();lines.dispose();actors.clear();resize.disconnect();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
      [shadowMat,candleGlow,...textures].forEach(m=>m.dispose());
      r.dispose();r.forceContextLoss();
    }
    return {canvas,show,spot,draw,dispose,decorate,pipe};
  }
  window.BakeryArt={stage,penLimit};
})();

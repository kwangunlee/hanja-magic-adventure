// 각주구검 · 주인공의 카메라와 WebGL 렌더러를 빌려 쓰는 호수 나루
(() => {
  const T=THREE,M=MODELS,{put,CYL,SPH,BOX,geo,mat,batchDollParts:batch}=M;
  const group=(p,...v)=>put(p,new T.Group(),v.length?v:[0,0,0]);
  const ink='#162638',gold='#e4ae61',cedar='#6a3825',linen='#f1d4a4',jade='#216165',scarlet='#ae3728';
  const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
  const tau=Math.PI*2,rng=WORLD.rng;
  const slab=(p,c,x,y,z,w,h,d,a=0)=>put(p,new T.Mesh(geo('sj-cube',()=>new T.BoxGeometry()),mat(c)),[x,y,z],[w,h,d],[0,0,a]);
  const ball=(p,c,x,y,z,a,b=a,d=a)=>put(p,new T.Mesh(geo('sj-orb',()=>new T.SphereGeometry(1,12,9)),mat(c)),[x,y,z],[a,b,d]);
  function line(p,c,r,...pts){
    const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)));
    return put(p,new T.Mesh(new T.TubeGeometry(path,Math.max(6,pts.length*2),r,6,false),mat(c)));
  }
  function ribbon(p,c,points){
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(points.concat(points).flat(),3));
    const idx=[],n=points.length;
    for(let k=2;k<points.length;k+=2)idx.push(k-2,k-1,k,k,k-1,k+1,n+k,n+k-1,n+k-2,n+k+1,n+k-1,n+k);
    mesh.setIndex(idx);mesh.computeVertexNormals();
    return put(p,new T.Mesh(mesh,mat(c)));
  }
  function hull(p){
    const boat=batch(p,'lake-barge',q=>{
      const profile=(t,h,k)=>[(t-.5)*(4.07+.57*h),-.2+h+.3*Math.pow(2*t-1,4),k*(.57+.33*h)*(.045+.955*Math.pow(Math.sin(Math.PI*t),.64))];
      const ts=Array.from({length:29},(_,i)=>i/28);
      for(const k of [-1,1]){
        for(const [i,col] of [ink,cedar,'#995231','#a65c38','#834132',jade,ink].entries()){
          const h=i*.137;
          ribbon(q,col,ts.flatMap(t=>[profile(t,h,k),profile(t,h+.137,k)]));
          line(q,i===4||i===6?gold:'#492824',i===4?.025:.012,...ts.map(t=>profile(t,h,k)));
        }
        for(let j=1;j<18;j++)ball(q,gold,...profile(j/18,.76,k),.027);
        line(q,'#cb8649',.054,...ts.map(t=>profile(t,.962,k)));
        for(const x of [-1.73,1.74])put(q,CYL(.05,.059,.38,cedar),[x,.93,k*.47]);
      }
      ribbon(q,'#a57648',ts.flatMap(t=>[profile(t,.9,-1),profile(t,.9,1)]));
      for(let i=2;i<28;i+=2)line(q,cedar,.008,profile(i/28,.907,-1),profile(i/28,.907,1));
      for(const k of [-1,1]){
        for(let i=0;i<3;i++)slab(q,'#b17a4b',-1.45+i*1.32,.823,0,.19,.06,i===0?1.14:1.39);
        line(q,'#ab884d',.014,[-.76,3.51,0],[-.5,2.2,k*.37],[-.38,.8,k*.74]);
      }
      put(q,CYL(.042,.071,3.61,cedar),[-.76,2.46,0]);
      ball(q,gold,-.76,4.28,0,.088);
      for(let i=0;i<7;i++){
        const y=1.26+i*.346,w=1.55-i*.112;
        const curve=(t,h)=>[-.79-t*(w-.11*h)+t*t*.14,y+h*.346+.19*t,.065+.305*Math.sin(t*Math.PI)+.027*Math.sin(h*Math.PI)];
        for(let l=0;l<3;l++)ribbon(q,i===0||i===6?'#b13b2b':i%2?linen:'#f9e2ba',ts.flatMap(t=>[curve(t,l/3),curve(t,(l+1)/3)]));
        line(q,'#804126',.017,...ts.map(t=>curve(t,0)));
      }
      // 가로대와 뱃줄, 뱃머리 등불
      line(q,cedar,.024,[-1.69,3.9,0],[-.73,3.68,0]);
      line(q,'#ba9558',.017,[-.76,4.19,0],[.17,2.97,0],[1.79,1.22,0]);
      line(q,cedar,.04,[1.68,.85,0],[1.68,1.61,0],[1.96,1.73,0]);
      slab(q,ink,1.77,1.62,0,.76,.056,.076);
      ball(q,'#ec6134',1.96,1.24,0,.175,.235,.175);
      for(const y of [1.02,1.45])put(q,CYL(.11,.12,.065,ink),[1.96,y,0]);
      for(const x of [-1.52,-1.06]){
        put(q,CYL(.207,.192,.45,'#bc7944'),[x,1,.14]);
        for(const y of [.86,1.14])put(q,CYL(.212,.212,.043,ink),[x,y,.14]);
      }
      for(let i=0;i<3;i++){
        const loop=Array.from({length:33},(_,k)=>[1.19+.266*Math.cos(k*tau/32),.753+i*.052,.19+.26*Math.sin(k*tau/32)]);
        line(q,'#dbb572',.035,...loop);
      }
    });
    LANDSCAPE.surface(boat,'wood');
    put(p,SPH(.1,'#ffcb63',M.GLOW('#ff9332',1.2)),[1.96,1.25,.111],[1.16,1.46,.69]);
    const s=M.person({top:'#1e616d',bottom:'#202f4c',coat:'#245e62',mustache:'#42302a',hair:'short',hairCol:'#271a17',collar:1});
    put(p,s,[.32,.775,.077],1.06);s.scale.y=1.21;
    batch(s.userData.head,'sj-reed-hat',q=>{
      put(q,CYL(.11,.664,.344,'#c89243',{},36),[0,1.726,0]);
      for(let i=0;i<6;i++){
        const r=.659-i*.091;
        put(q,CYL(r,r+.019,.021,i<2?cedar:'#9a5d33',{},36),[0,1.563+i*.057,0]);
      }
      put(q,CYL(.118,.15,.063,ink),[0,1.91,0]);
    });
    const cross=group(p,.34,.436,.792);
    for(const k of [-1,1])slab(cross,'#fff1be',0,0,0,.071,.415,.031,.8*k);
    const oar=group(p,-.91,1.05,.64);
    slab(oar,cedar,0,0,0,2.17,.076,.079);
    slab(oar,'#aa6036',-1.02,0,0,.76,.193,.085);
    oar.rotation.y=.72;oar.rotation.z=.54;
    return {s,cross,oar};
  }
  function lake(scene){
    scene.background=new T.Color('#f6bd89');scene.fog=new T.FogExp2('#fbc1a1',.026);
    scene.add(new T.HemisphereLight('#c1daff','#84667c',.86));
    put(scene,new T.DirectionalLight('#ffe2b8',1.29),[-7,6,4]);
    put(scene,new T.DirectionalLight('#ffa755',2.41),[4,5,-6]);
    const sky=new T.Mesh(new T.SphereGeometry(105,48,24),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,
      vertexShader:'varying vec3 v; void main(){v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 v;
        void main(){
          vec3 d=normalize(v-cameraPosition);
          vec3 col=mix(vec3(1.,.735,.48),vec3(.39,.408,.656),smoothstep(.047,.314,d.y));
          col=mix(col,vec3(.125,.342,.603),smoothstep(.28,.74,d.y));
          vec2 uv=d.xz/max(.034,d.y);
          float band=sin(uv.y*2.+uv.x*.4)+sin(uv.y*5.43+sin(uv.x*2.))*.53+cos(uv.x*8.+uv.y*14.)*.2;
          col=mix(col,vec3(1.,.817,.679),.39*smoothstep(.64,1.74,band)*smoothstep(.05,.14,d.y));
          float r=distance(d,normalize(vec3(-.205,.124,-1.)));
          col+=vec3(.37,.28,.15)*exp(-r*10.);
          col=mix(vec3(1.,.986,.794),col,smoothstep(.048,.05,r));
          gl_FragColor=vec4(col,1.);
        }`
    }));scene.add(sky);
    const water=new T.ShaderMaterial({
      uniforms:{u:{value:0},ship:{value:0}},
      vertexShader:`varying vec3 v;uniform float u;
        void main(){v=(modelMatrix*vec4(position,1.)).xyz;
          v.y+=.028*sin(1.9*v.x+u+v.z*.74)+.016*cos(v.z*3.1-u);
          gl_Position=projectionMatrix*viewMatrix*vec4(v,1.); }`,
      fragmentShader:`varying vec3 v; uniform float u;uniform float ship;
        float hash(vec2 p){return fract(sin(dot(p,vec2(11.9,37.1)))*12953.763);}
        float noise(vec2 p){
          vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
        }
        void main(){
          vec2 p=v.xz; float a=noise(p*vec2(1.52,8.)+vec2(u*.49,u*.71));
          float b=noise(p*vec2(3.,20.)-vec2(u*.73,u*.31));
          float n=.65*a+.35*b;
          // 낮은 각도의 따뜻한 하늘과 양안의 서늘한 나무색. 반사 방향은 카메라를 따른다.
          vec3 ray=normalize(v-cameraPosition);
          float grazing=pow(max(.0,1.+ray.y),3.);
          vec3 lake=mix(vec3(.028,.173,.216),vec3(.19,.458,.48),n);
          vec3 sky=mix(vec3(.61,.44,.514),vec3(1.,.684,.416),smoothstep(.34,.83,grazing));
          float woods=smoothstep(2.6,5.6,abs(p.x)+(n-.52)*3.)*smoothstep(-1.5,3.8,-p.y);
          vec3 c=mix(lake,sky,grazing*(.4+n)*(1.-woods));
          c=mix(c,vec3(.135,.235,.241),woods*(1.-n*.65));
          float dx=abs(ray.x+.205+(n-.51)*.38);
          float shine=exp(-dx*12.)*smoothstep(.23,.68,n);
          c=mix(c,vec3(1.,.60,.255),shine*.93);
          c+=vec3(1.,.92,.6)*(smoothstep(.73,.855,n)*.32+shine*smoothstep(.51,.74,n)*.83);
          vec2 f=p-vec2(ship,0);
          c*=1.-.59*(1.-smoothstep(.69,1.35,length(f*vec2(.44,1.))));
          float shade=(1.-smoothstep(.51,1.,abs(f.x+.84+(n-.55)*2.)))*smoothstep(.5,1.,f.y)*(1.-smoothstep(1.,4.2,f.y));
          c=mix(c,vec3(.99,.57,.33),shade*.52);
          float w=length(f*vec2(.41,.89))+.17*(n-.5);
          c+=vec3(.64,.75,.62)*(1.-smoothstep(.01,.04,abs(w-.86)))*smoothstep(.2,.75,n);
          c=mix(c,vec3(.91,.74,.66),smoothstep(14.,43.,-p.y));
          gl_FragColor=vec4(c,1.);
        }`
    });
    const w=new T.Mesh(new T.PlaneGeometry(100,100,140,140),water);
    w.rotation.x=-Math.PI/2;scene.add(w);return water.uniforms;
  }

  function banks(scene){
    // 먼 둑은 숲을 세 색으로 나눠 같은 메시를 인스턴스로 그린다.
    // 재입장 시에도 기하 캐시 콜백과 별개로 잎의 행렬을 채운다.
    const randTree=rng(152),trees=[];
    for(const k of [-1,1])for(let j=0;j<30;j++)trees.push({
      x:k*(5.3+randTree()*10.7),z:-7.12+(randTree()-.5)*5,
      h:1.36+randTree()*2.74,type:j%5<3?0:j%5-2
    });
    const dummy=new T.Object3D();
    for(let i=0;i<3;i++){
      const row=trees.filter(t=>t.type===i);
      const m=new T.InstancedMesh(LANDSCAPE.leaves(i,0),LANDSCAPE.foliage(),row.length);
      row.forEach(({x,z,h},idx)=>{
        dummy.position.set(x,h-.06,z);dummy.rotation.y=randTree()*tau;
        dummy.scale.set(.87,.83+.58*randTree(),.93);dummy.updateMatrix();
        m.setMatrixAt(idx,dummy.matrix);
      });
      scene.add(m);
    }
    batch(scene,'sj-riverside',p=>{
      const rand=rng(957);
      for(let i=0;i<38;i++){
        const x=(rand()-.5)*100,y=3+rand()*6;
        ball(p,i%2?'#293951':'#405a66',x,-2,-27-rand()*14,7+8*rand(),y,7);
      }
      for(const {x,z,h} of trees){
        put(p,CYL(.045,.135,h,cedar),[x,h*.5,z]);
        ball(p,'#294440',x,.29,z,.82,.31,.67);
      }
      for(const k of [-1,1]){
        ball(p,'#48483d',11*k,-.53,-7,6.8,1.04,4.38);
        for(let i=0;i<17;i++){
          const x=7+i*.92,h=2.3+rand()*7;
          slab(p,i%3?'#334565':'#55768b',k*x,h/2,-19-h*.44,.88,h,.91);
          for(let n=1;n*1.03<h;n++)slab(p,n%4?'#dbb37f':'#82978b',k*x,n,-18.53-h*.44,.78,.18,.04);
        }
      }
      // 구름다리
      const arch=t=>1.06+1.04*Math.sin(Math.PI*t);
      for(let j=0;j<42;j++){
        const t=(j+.5)/42,x=(t-.5)*29,h=arch(t);
        for(const y of [0,.53])slab(p,y?gold:'#50392c',x,h+y,-14,.724,y?.05:.17,.41,.108*Math.cos(Math.PI*t));
        slab(p,cedar,x,h+.235,-14,.049,.5,.079);
        if(j%6===0)put(p,CYL(.245,.34,h,ink),[x,h*.5,-14]);
        if(j%2===0)ball(p,'#ffd18a',x,h+.59,-14,.063);
      }
      for(const k of [-1,1]){
        for(let i=0;i<48;i++){
          const x=k*(5.1+rand()*5.8),z=-2+rand()*6.9;
          ball(p,i%2?'#42816e':'#62936b',x,.062,z,.24,.027,.26);
          if(i%5)continue;
          for(let j=0;j<7;j++){
            const a=j*tau/7;
            const b=ball(p,j%2?'#c86a62':'#ffdfb3',x+.09*Math.cos(a),.16,z+.09*Math.sin(a),.064,.169,.071);
            b.rotation.set(-.8,-a,0,'YXZ');
          }
        }
      }
    });
  }
  function beacon(scene,x,color){
    const a=group(scene,x,0,x<0?.62:-.49);
    const p=group(a);
    batch(p,'sj-banner-'+color,q=>{
      put(q,CYL(.042,.067,2.78,cedar),[0,1.39,0]);
      for(const y of [.14,.32])put(q,CYL(.41,.395,.165,y<.18?color:linen),[0,y,0]);
      put(q,CYL(.29,.36,.045,ink),[0,.43,0]);
      ball(q,gold,0,2.83,0,.092);
    });
    const flag=new T.Mesh(new T.PlaneGeometry(1.05,.688,16,3),new T.MeshStandardMaterial({side:T.DoubleSide,color}));
    flag.position.set(.56,2.33,0);p.add(flag);
    const attr=flag.geometry.attributes.position;
    return {p,tick:t=>{
      p.position.y=.068+.045*Math.sin(t+2*x);p.rotation.z=.03*Math.cos(1.3*t+x);
      for(let i=0;i<attr.count;i++){
        const d=attr.getX(i)+.525;
        attr.setZ(i,d*.163*Math.sin(6*d-3.47*t));
      }
      attr.needsUpdate=true;flag.geometry.computeVertexNormals();
    }};
  }
  function make(){
    const scene=new T.Scene(),water=lake(scene),boat=group(scene);
    const actor=hull(boat);
    banks(scene);
    const flags=[beacon(scene,-5.82,'#ed3323'),beacon(scene,4.3,'#0856df')];
    const sword=group(scene);
    batch(sword,'sj-jade-blade',q=>{
      slab(q,'#aed4e0',0,-.216,0,.115,.819,.063);
      slab(q,'#fff4ce',-.047,-.216,.034,.016,.819,.018);
      put(q,CYL(.074,.008,.165,'#e4f6f3',{},4),[0,-.709,0]);
      slab(q,gold,0,.19,0,.528,.074,.114);
      slab(q,jade,0,.36,0,.085,.32,.09);
      for(let i=0;i<5;i++)slab(q,gold,0,.24+.067*i,0,.108,.017,.106,.23);
      ball(q,gold,0,.55,0,.082);
    });
    const spray=group(scene,-2.55,.07,1.1);
    const drops=Array.from({length:22},()=>put(spray,SPH(.048,'#def8fe',M.GLOW('#67dccc',.37))));
    const circles=Array.from({length:3},()=>put(spray,new T.Mesh(geo('sj-splash-ring',()=>new T.TorusGeometry(.56,.014,5,56)),
      new T.MeshBasicMaterial({color:'#dafaf9',transparent:true,opacity:.78})),[0,0,0],1,[Math.PI/2,0,0]));
    const foam=Array.from({length:19},()=>put(scene,new T.Mesh(geo('sj-skim',()=>new T.TorusGeometry(.36,.014,5,22,1.7)),
      new T.MeshBasicMaterial({color:'#c3f6e4',transparent:true})),[0,0,0],1,[Math.PI/2,0,0]));
    return {scene,actor,water,boat,flags,sword,circles,drops,foam};
  }
  let stage;
  function show(){
    const g=GAME_API,E=ENGINE.E;
    stage??=make();
    const {scene,water,boat,actor,flags,sword,circles,drops,foam}=stage;
    sword.visible=true;
    const before=E.camLook,calm=LAKE_ART.reduce;
    const m=g.modal(`<div class="lakeFrame" role="dialog" aria-label="배 위의 표식">
      <header><div><small>호수 나루　/　세종 이야기</small>배 위의 표식</div>
      <div><button data-rewind>다시 보기</button><button data-sj="close">닫기</button></div></header>
      <footer><div aria-live="polite"></div><nav></nav></footer></div>`,'lakeCinema');
    const text=m.querySelector('footer div'),controls=m.querySelector('nav');
    const little=SJ_FIRST.on(),off=little?SJ_FIRST.listen(m.querySelector('header div+div'),()=>m.querySelector('footer').innerText):null;
    let phase,epoch,skip,theta=0,tilt=0,base,travel=0,rang=false;
    const now=()=>performance.now()/1000;
    function begin(value){
      phase=value;epoch=now();skip=0;base=null;rang=false;
      if(phase===0){
        text.innerHTML='<b>뱃사람</b>　“앗, 내 칼!” 빨간 깃발 앞에서 칼이 빠졌어. 배에 표시를 새기면 나중에 찾을 수 있을까?';
        controls.innerHTML='<button data-sj="next">배 출발하기 ›</button>';
      }else if(phase===1){
        text.innerHTML='<b>뱃사람</b>　“가위표 바로 아래에 칼이 있겠지?”<br>구조대에 어느 깃발 앞을 알려 줄까?';
        controls.innerHTML='<button data-sj="0">빨간 깃발</button><button data-sj="1">파란 깃발</button>';
      }else{
        text.innerHTML='<b>각주구검　刻舟求劍</b>　가위표는 배를 따라갔지만 칼은 호수 바닥에 그대로 있었어.';
        controls.innerHTML='<button data-sj="read">네 글자 살펴보기 ›</button>';
      }
      if(little)text.textContent=['빨간 깃발 앞에서 칼이 풍덩! 배가 떠나네.','칼이 빠진 곳은 어디였지?','배만 움직였어. 칼은 빨간 깃발 앞에 있어!'][phase];
    }
    begin(0);
    const grip=new T.Vector3();
    const aim={scene,from:[-1,2.3,6.8],at:[-2.73,1.1,0],fov:40,follow(dt){
      const age=now()-epoch+skip,t=calm?1:now()*.9;
      const drop=phase===0?clamp((age-.35)/1.12):1;
      const sail=phase===0?0:phase===1?ease(age/(calm?.25:3.9)):1;
      const rise=phase===2?ease(age/(calm?.18:1.15)):0;
      travel=sail;
      const x=-2.91+5.59*sail;
      boat.position.set(x,.062+.051*Math.sin(t*1.98),0);
      boat.rotation.set(.034*Math.sin(1.71*t),-.061*Math.cos(t*.7),.035*Math.sin(t*1.18));
      water.ship.value=x;water.u.value=t;
      actor.cross.visible=drop>.87;
      const {s,oar}=actor;
      M.tick(s,t,false,{dt,still:true});
      s.rotation.y=.06-.92*rise+.29*Math.sin(sail*3.1);
      s.userData.neck.rotation.x=.09+.18*Math.sin(drop*Math.PI);
      s.userData.arms[1].rotation.x=-1.06-.63*Math.sin(Math.PI*drop)-.33*rise;
      oar.rotation.y=.75+.3*Math.sin(6*Math.PI*sail);oar.rotation.z=.49+.16*Math.cos(sail*Math.PI*6);
      for(const f of flags)f.tick(t);
      sword.position.set(-2.23-.32*drop,2.13+.62*Math.sin(Math.PI*drop)-2.97*drop*drop+rise*2.12,.47+.66*drop);
      sword.rotation.set(0,0,.45+drop*4.67+rise*2.88);
      if(phase===0&&drop<.36){
        const hand=s.userData.arms[1].localToWorld(grip.set(0,-.48,.055));
        hand.x+=.36*Math.sin(sword.rotation.z);hand.y-=.36*Math.cos(sword.rotation.z);
        sword.position.lerp(hand,1-ease(drop/.36));
      }
      if(phase===0&&drop>.87&&!rang){rang=true;g.AU.play('water')}
      const pulse=phase===0?age-1.285:phase===2?age-.17:10;
      for(const [i,o] of circles.entries()){
        const k=(pulse-i*.13)/1.27;o.visible=k>=0&&k<=1;
        if(o.visible){o.scale.setScalar(.25+2*k);o.material.opacity=.77*(1-k)}
      }
      drops.forEach((d,i)=>{
        const k=pulse*(1.37+(i%3)*.12);
        d.visible=k>=0&&k<1;
        if(d.visible)d.position.set(k*Math.sin(i*2.4),k*(1-k)*(1+i%5*.53),k*Math.cos(i*2.4));
      });
      foam.forEach((f,i)=>{
        f.visible=true;
        const k=(t*.42+i*.146)%1,side=i%2?1:-1;
        f.position.set(x+1.76-k*5.42,.074,side*(.57+1.12*k));
        f.rotation.z=side>0?.41:-2;
        f.material.opacity=(.14+Math.sin(sail*Math.PI)*.68)*Math.sin(k*Math.PI);
        f.scale.setScalar(.32+1.45*k);
      });
      const wide=phase===0?0:phase===1?ease(age/(calm?.25:2.3)):1;
      const aspect=innerWidth/innerHeight,dist=(8.55+1.93*wide)*Math.max(1,1.79/aspect);
      const yaw=-.11*(1-wide)-.073*wide+theta;
      const center=-3.31*(1-wide);
      this.fov=40;
      this.at=[center,1.54-.78*wide,0];
      this.from=[center+Math.sin(yaw)*dist,2.03+1.25*wide+tilt*dist,Math.cos(yaw)*dist];
    }};
    E.camLook=aim;aim.follow(0);
    const frame=m.firstElementChild;
    frame.onpointerdown=e=>{if(!e.target.closest('button,footer,header'))base=[e.clientX,e.clientY,theta,tilt]};
    frame.onpointermove=e=>{
      if(!base||!e.buttons)return;
      theta=Math.max(-.53,Math.min(.53,base[2]+(e.clientX-base[0])/innerWidth*1.75));
      tilt=Math.max(-.087,Math.min(.26,base[3]+(e.clientY-base[1])/innerHeight*.6));
    };
    frame.onpointerup=e=>{
      if(base&&phase===1&&Math.hypot(e.clientX-base[0],e.clientY-base[1])<11){
        for(const [i,f] of flags.entries()){
          const v=new T.Vector3(0,1.68,0);f.p.localToWorld(v);v.project(ENGINE.cam);
          if(Math.abs(e.clientX-innerWidth*(1+v.x)*.5)<innerHeight*.145&&Math.abs(e.clientY-innerHeight*(1-v.y)*.5)<innerHeight*.21)controls.querySelector('[data-sj="'+i+'"]').click();
        }
      }
      base=null;
    };
    frame.onpointercancel=()=>{base=null};
    return new Promise(resolve=>{
      frame.onclick=e=>{
        const b=e.target.closest('button');if(!b)return;
        const k=b.dataset.sj;
        if(b.hasAttribute('data-rewind')){theta=tilt=0;begin(0);return}
        if(k==='next'){theta=tilt=0;g.AU.play('water');begin(1);return}
        if(k==='1'){
          if(little){text.textContent='빨간 깃발 앞에 풍덩! 빨간 깃발을 눌러 봐.';return}
          skip=4;text.innerHTML='<b>배만 움직였어.</b>　가위표는 지금 파란 깃발 앞에 있어. 칼을 떨어뜨린 순간은 어디였지?';return;
        }
        if(k==='0'){
          if(travel<.96){skip=4;aim.follow(0)}
          g.AU.play('learn');theta=0;tilt=0;begin(2);return;
        }
        if(k==='read'||k==='close'){off?.();E.camLook=before;g.closeModal(m);resolve(k==='read')}
      };
    });
  }
  // 뜻 풀이를 읽는 동안에는 옆에서 배가 정박해 있다.
  function recall(){
    const {scene,water,boat,actor,flags,foam}=stage;
    for(const o of [...foam,...stage.circles,...stage.drops,stage.sword])o.visible=false;
    let t=water.u.value;
    const look={scene,fov:40,follow(dt){
      if(!LAKE_ART.reduce)t+=dt;
      const side=innerWidth>Math.max(590,innerHeight),aspect=innerWidth/innerHeight;
      const dist=side?Math.max(9.4,15.5/aspect):Math.max(9,7.93/aspect);
      const center=2.68+(side?dist*.206*aspect:0);
      const y=side?1.89:1.89-dist*.219;
      this.from=[center,y+2.56,dist];this.at=[center,y,0];
      boat.position.set(2.68,.051+.046*Math.sin(t*1.91),0);
      boat.rotation.set(0,.12,.025*Math.cos(t));
      water.u.value=t;water.ship.value=2.68;actor.cross.visible=true;
      M.tick(actor.s,t,false,{dt,still:true});
      for(const f of flags)f.tick(t);
    }};
    look.follow(0);return look;
  }
  window.SJ_PIER={show,hull,lake,banks,group,ball,slab,line,recall};
})();

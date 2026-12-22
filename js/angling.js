// 낚시터와 도감, 가방에서 같은 물고기를 그린다.
(() => {
  const {open,clamp,ease,ellipse,box,grad,glint,label}=PLAY;
  const pond=PLAY.pond=new Image();
  pond.src='images/pond.webp';
  const fishColors={
    // 등, 옆구리, 지느러미, 몸 높이
    pirami:['#11486a','#57c6eb','#ff7660',1],
    songsari:['#e8732c','#ffb44e','#ff9848',.86],
    bungeo:['#395768','#93b4b9','#6b8e9a',1.32],
    mikkuraji:['#5a3527','#b6854b','#976035',.66],
    swiri:['#374b58','#97c7b0','#f28239',.95],
    goldcarp:['#e04c0a','#ffbd1f','#ff7016',1.25]
  };
  function path(c,d,fill,line,width=2){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
    return p;
  }
  // 머리를 왼쪽으로 두고 꼬리와 가슴지느러미를 따로 움직인다.
  function swimmer(c,id,x,y,size,beat=0,angle=0,dir=1){
    const [back,side,fin,h]=fishColors[id],loach=id==='mikkuraji';
    const edge='#273b4b';
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size*dir,size*h);
    c.lineCap='round';c.lineJoin='round';
    const tint=grad(c,-22,44,fin,'#ffe9ad',fin);
    c.save();c.translate(38,0);c.rotate(beat*.32);c.scale(1-.14*beat*beat,1);
    path(c,loach?'M0 -5 Q35 -25 28 0 Q35 25 0 5Z':'M0 -6 Q16 -25 31 -23 Q29 -9 21 0 Q29 9 31 23 Q16 25 0 6Z',tint,edge);
    path(c,'M6 -2L22 -13 M6 2L22 13 M6 0H18',null,back+'88',1.4);c.restore();
    path(c,'M-22 -18 Q-1 -44 12 -30 L25 -9 M11 17 L30 23 L25 8',tint,edge);
    path(c,'M-11 -18L1 -29 M-4 -17L8 -27 M4 -15L14 -23',null,back+'99',1.6);
    const body='M-54 1 C-49 -26 -15 -34 15 -19 Q31 -11 43 -6 L43 6 C18 11 10 26 -24 23 Q-48 22 -54 1Z';
    const shape=path(c,body,grad(c,-26,47,back,side,side,'#fff6d7','#fffef1'));
    c.save();c.clip(shape);
    if(id==='swiri'||loach){
      path(c,'M-45 -4Q-9 -10 46 -3',null,'#ffd05b',9);
      path(c,'M-45 0 Q-9 -6 46 1',null,'#262c38',6);
    }
    for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
      const px=-11+i*10+(j?5:0), py=-6+j*9;
      if(loach)ellipse(c,px,py,2,3,'#643525');
      else path(c,'M'+px+' '+py+'q7 4 0 8',null,'#fff6c878',1.8);
    }
    path(c,'M-35 -16Q-18 -24 3 -17',null,'#ffffff85',3);c.restore();
    c.strokeStyle=edge;c.lineWidth=2;c.stroke(shape);
    path(c,'M-24 -9Q-17 3 -26 13 M-53 4Q-48 9 -43 5',null,edge,1.7);
    c.save();c.translate(-17,5);c.rotate(.15*beat);
    path(c,'M0 0Q10 -7 26 6Q15 22 0 0Z',tint,edge,1.6);c.restore();
    if(loach||id==='goldcarp')path(c,'M-51 5Q-65 11 -63 18 M-49 6Q-58 19 -51 23',null,back,2.5);
    c.scale(1,1/h);
    ellipse(c,-36,-3,9,9,'#fffbed');ellipse(c,-37,-3,7,7,'#172439');ellipse(c,-39,-6,2.8,2.8,'white');
    ellipse(c,-35,8,5,2.4,'#ff8a7caa');c.restore();
  }
  const icons={};
  PLAY.fishIcon=id=>{
    if(!icons[id]){
      const cv=document.createElement('canvas');cv.width=cv.height=350;
      const c=cv.getContext('2d');
      swimmer(c,id,165,171,2.4,.35,.18);
      glint(c,245,77,19,'#fff8b5');glint(c,78,232,13,'white');
      icons[id]=cv.toDataURL();
    }
    return icons[id];
  };
  // 등에서 배까지 이어지는 단면을 따라 비늘을 두르고 꼬리로 갈수록 더 크게 휜다.
  function makeFish(s,id){
    const {T,scene,group,texture,own,mesh,material,ball,tube,rod}=s;
    const [back,side,fin,height]=fishColors[id],loach=id==='mikkuraji',gold=id==='goldcarp';
    const root=group(scene),body=group(root);
    body.scale.y=height;
    const skin=texture(768,384,(c,w,h)=>{
      c.fillStyle=grad(c,0,h,back,back,side,'#fff5d1','#fff8de');c.fillRect(0,0,w,h);
      if(id==='swiri'||loach){
        c.fillStyle='#ffd76c';c.fillRect(0,145,w,45);c.fillStyle='#342f35';c.fillRect(0,167,w,39);
      }
      for(let i=0;i<19;i++)for(let j=0;j<12;j++){
        const x=200+i*31+j%2*15,y=45+j*23;
        if(loach){ellipse(c,x,y,6,4,'#573729a0');continue}
        c.beginPath();c.arc(x,y,17,-1.1,1.1);c.lineWidth=3;c.strokeStyle='#331e452c';c.stroke();
        c.beginPath();c.arc(x,y+3,14,-.3,1);c.strokeStyle='#fffbda83';c.stroke();
      }
      c.strokeStyle=back+'af';c.lineWidth=7;c.beginPath();c.moveTo(178,101);c.quadraticCurveTo(246,205,158,280);c.stroke();
      ellipse(c,120,226,43,17,'#ff858677');
    });
    const xyz=[],uv=[],idx=[],nx=40,ny=32;
    for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
      const u=i/nx,a=j/ny*2*Math.PI;
      const r=.055+.46*Math.pow(Math.sin(Math.PI*u),.7)*(1.36-.93*u);
      xyz.push(-1.17+2.26*u,r*Math.cos(a),r*.7*Math.sin(a));
      uv.push(u,Math.abs(1-2*j/ny));
      const n=i*(ny+1)+j;
      if(i<nx&&j<ny)idx.push(n,n+1,n+ny+1,n+1,n+ny+2,n+ny+1);
    }
    const geo=own(new T.BufferGeometry());
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    mesh(body,geo,material('white',{map:skin,roughness:.27,metalness:.08,side:T.DoubleSide}));
    const fan=material(fin,{side:T.DoubleSide,roughness:.32});
    function foil(p,pts){
      const shape=new T.Shape(pts.map(a=>new T.Vector2(...a)));
      mesh(p,own(new T.ShapeGeometry(shape)),fan);
      for(let i=1;i<pts.length-1;i++){
        const [x,y]=pts[i];rod(p,'#ffdf9f',[0,0,.006],[x*.87,y*.87,.006],.007);
      }
    }
    const tail=group(body,1.04,0,0);
    foil(tail,[[0,0],[.19,.26],[.43,.42],[.65,.48],[.53,.18],[.42,0],[.53,-.18],[.65,-.48],[.43,-.42],[.19,-.26],[0,-.04]]);
    foil(group(body,-.26,.36,0),[[0,0],[.15,.31],[.32,.37],[.43,.35],[.62,.13],[.84,-.08],[.7,-.17]]);
    const fins=[];
    for(const sign of [-1,1]){
      const finJoint=group(body,-.48,-.11,sign*.341);
      foil(finJoint,[[0,0],[.29,.018],[.5,-.064],[.48,-.19],[.37,-.28],[.23,-.26]]);
      fins.push(finJoint);
      ball(body,'#fff9cf',-.862,.094,sign*.235,.14,.14,.064);
      ball(body,'#162133',-.89,.086,sign*.27,.116,.119,.064);
      ball(body,'#fffeee',-.922,.121,sign*.338,.035);
      if(loach||gold)tube(body,back,[[-1.16,-.03,.04*sign],[-1.23,-.15,.14*sign],[-1.08,-.305,.22*sign]],.016);
    }
    ball(body,loach?'#c59167':'#ff9374',-1.155,-.042,0,.061,.049,.105);
    tube(body,'#492632',[[-1.173,-.026,.066],[-1.099,-.057,.126],[-1.045,-.023,.157]],.012);
    function swim(t){
      const pos=geo.attributes.position,wave=Math.sin(t);
      for(let i=0;i<=nx;i++){
        const u=i/nx,v=.29*u*u*Math.sin(t+3-3*u);
        for(let j=0;j<=ny;j++){
          const n=i*(ny+1)+j;
          pos.setZ(n,xyz[n*3+2]+v);
        }
      }
      pos.needsUpdate=true;tail.position.z=.29*wave;tail.rotation.y=-.59*wave;
      fins[0].rotation.y=.32+.2*wave;fins[1].rotation.y=-fins[0].rotation.y;
    }
    return {root,swim};
  }
  function fishingView(s,pond,gold,id){
    const {scene,cam,vec,group,mesh,T,own,material,flat,texture,plane,rod,cylinder,box,ball,ring,light,put}=s;
    light('#fffbe8','#94eee6');
    const river=group(scene),deep=group(scene),fish=makeFish(s,id);
    const map=own(new T.Texture(pond));map.needsUpdate=true;
    // 물결 좌표에서 반사광과 파문을 계산한다.
    const time={value:0},impact={value:new T.Vector2()};
    const water=own(new T.ShaderMaterial({
      uniforms:{image:{value:map},time,impact},depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:`varying vec2 q;uniform float time;uniform sampler2D image;uniform vec2 impact;
      void main(){
        vec2 uv=q;
        float wet=1.-smoothstep(.635,.738,q.y+.018*q.x);
        vec2 p=q*vec2(45.,123.);
        float waves=sin(p.y+time*1.76+sin(p.x+time))+.48*sin(2.18*p.y-time*2.3+sin(p.x*1.7));
        vec2 d=(q-impact)*vec2(1.,1.6);
        float r=length(d),ring=sin(162.*r-time*6.)*exp(-17.*r);
        uv.y+=wet*(.0023*waves+.013*ring);uv.x+=wet*.002*sin(p.x+time+p.y*.61);
        vec3 col=texture2D(image,uv).rgb;
        float sparkle=pow(max(0.,waves/1.48),12.)*.36;
        col+=wet*(vec3(.6,1.,1.)*sparkle+max(0.,ring)*.44);
        gl_FragColor=vec4(col,1.);
      }`
    }));
    const lake=mesh(river,own(new T.PlaneGeometry(2,2)),water);lake.frustumCulled=false;lake.renderOrder=-20;
    const pole=group(river),cork=material('#dd934b'),trim=material('#e5ad52',{metalness:.3}),black=material('#202137',{roughness:.31});
    const floats=group(river);
    cylinder(floats,black,0,.26,0,.018,.54);
    cylinder(floats,'#fff4a9',0,.33,0,.02,.19);
    ball(floats,'#ff3324',0,.54,0,.048,.079,.048);
    ball(floats,'#fafbe8',0,.014,0,.116,.21,.116);
    ball(floats,gold?'#ffbf16':'#fc3227',0,.097,0,.121,.155,.121);
    cylinder(floats,black,0,.008,0,.126,.051);
    const guides=[],sections=[];
    for(let i=0;i<20;i++){
      sections.push(cylinder(pole,i<4?cork:i%4===0?trim:black,0,0,0,i<4?.081:.041-.00142*i,1));
      if(i%4===3)guides.push(ring(pole,trim,0,0,0,.052,.011));
    }
    const reel=group(pole);
    for(const [z,r,h,m] of [[0,.226,.21,black],[.11,.221,.05,trim],[.16,.182,.08,black],[.21,.141,.011,trim],[.24,.104,.05,black]]){
      cylinder(reel,m,0,0,z,r,h).rotation.x=Math.PI/2;
    }
    rod(reel,black,[0,0,.28],[.19,.12,.28],.021);
    ball(reel,cork,.19,.12,.3,.045,.045,.081);
    const lineGeo=own(new T.BufferGeometry().setFromPoints(Array.from({length:25},()=>vec())));
    const line=put(river,new T.Line(lineGeo,own(new T.LineBasicMaterial({color:0xfffadc}))));
    line.frustumCulled=false;
    const circles=[],spray=[];
    for(let i=0;i<4;i++){
      const r=ring(river,flat('#e4ffff',{transparent:true}),0,0,0,1,.016);r.rotation.x=-Math.PI/2;circles.push(r);
    }
    for(let i=0;i<28;i++)spray.push(ball(river,'#acf6ff',0,0,0,.035,.073,.04));
    // 물속의 광선과 자갈, 수초
    s.backdrop(deep,true);
    const grass=[];
    for(let i=0;i<14;i++){
      const side=i%2?1:-1,x=side*(2.96+i*17%35/15),length=.82+i%7*.29;
      const blade=ball(deep,['#248967','#129897','#6ab74d'][i%3],x,-1.91+length*.38,i%4-.8,.103,length*.62,.046);
      grass.push(blade);
    }
    const bubbles=[];
    const bubbleMat=flat('#bfffff',{transparent:true,opacity:.5});
    for(let i=0;i<33;i++)bubbles.push(ring(deep,bubbleMat,0,0,0,.024+i%4*.014,.006));
    const lure=group(deep);
    cylinder(lure,'#e4ffff',0,1.5,0,.006,3);
    ball(lure,'#fab03f',0,0,0,.094,.11,.074);
    ball(lure,'#ffe396',-.038,.055,.05,.027);
    const up=vec(0,1,0),start=vec(-1.85,.24,3.52),tip=vec(),float=vec();
    function animate(state,t,age,x,y,progress,approach){
      const swim=state==='reel'||state==='bite'||(state==='wait'&&age>.54);
      const jump=state==='jump',pull=state==='reel';
      river.visible=!swim;deep.visible=swim;fish.root.visible=swim||jump;
      time.value=t;
      if(swim){
        const beat=t*(pull?13:5);
        fish.swim(beat);
        grass.forEach((o,i)=>o.rotation.z=.24*Math.sin(t*1.1+i));
        bubbles.forEach((o,i)=>o.position.set((i*199%85)/10-4.2+.12*Math.sin(t+i),(i*.374+t*(.28+i%4*.079))%5-2.5,i%5-2.7));
        cam.position.set(-.32+.29*Math.sin(1.5*t),.24+.15*Math.sin(t),5.47-.62*progress);
        cam.lookAt(0,.06,0);
        const px=.1+(1-approach)*2.44-.13*progress,py=.03+.093*Math.sin(beat*.6);
        fish.root.position.set(px,py,0);
        fish.root.rotation.set(-.17,.16+.13*Math.sin(beat),pull ? .16+.19*Math.sin(beat):.05*Math.sin(beat));
        lure.position.set(-1.07-.17*progress,approach<.975 ? .06*Math.sin(t*3):py-1.14*Math.sin(fish.root.rotation.z),.21);
        return;
      }
      const k=state==='idle'?0:state==='cast'?ease(clamp(age/.56)):1;
      const j=jump?clamp(age/1.15):0;
      cam.position.set(0,2.73,6.5);cam.lookAt(0,.59,0);cam.updateMatrixWorld();
      const endpoint=vec((x-500)*.014,0,(y-305)*.021);
      if(jump){
        endpoint.set(-1.25,.13,1.3);
        fish.root.position.set(.46-j*.81,.05+1.48*Math.sin(j*2.26),1.25);
        fish.root.rotation.set(-.25,.32-.63*j,.84-.93*j);
        fish.swim(t*14);
      }
      const bend=jump?Math.sin(j*Math.PI):Math.sin(k*Math.PI);
      tip.set(-1.28+k*.62-bend*.39,1.96-.45*k+.36*bend+.045*Math.sin(2*t),1.18-k*.73);
      const curve=new T.QuadraticBezierCurve3(start,vec(-1.25,1.16+bend*1.31,2.04),tip);
      sections.forEach((o,i)=>{
        const a=curve.getPoint(i/20),b=curve.getPoint((i+1)/20);
        o.position.lerpVectors(a,b,.5);o.scale.y=a.distanceTo(b)+.003;o.quaternion.setFromUnitVectors(up,b.sub(a).normalize());
        if(i%4===3)guides[(i-3)/4].position.copy(o.position).add(vec(.044,0,0));
      });
      reel.position.copy(curve.getPoint(.294)).add(vec(.15,.03,.06));reel.rotation.z=j*14;
      float.copy(tip).add(vec(.53,-1.16,0)).lerp(endpoint,k);float.y+=bend*(jump?0:1.08)+.036*Math.sin(t*4);
      floats.position.copy(float);floats.rotation.z=.08*Math.sin(t*3)+.31*Math.sin(2*Math.PI*k);
      const end=float.clone().add(vec(-.54*Math.sin(floats.rotation.z),.54,0));
      const data=lineGeo.attributes.position;
      for(let i=0;i<=24;i++){
        const pt=tip.clone().lerp(end,i/24);data.setXYZ(i,pt.x,pt.y-.33*Math.sin(i/24*Math.PI),pt.z);
      }
      data.needsUpdate=true;
      const hit=endpoint.clone().project(cam);impact.value.set(.5+.5*hit.x,.5+.5*hit.y);
      circles.forEach((o,i)=>{
        const q=(t*.56+i/4)%1;
        o.position.copy(endpoint);o.scale.setScalar(.12+q*1.11);o.material.opacity=(1-q)*.94;
      });
      spray.forEach((o,i)=>{
        const v=age*(jump?1.04:2.4);o.visible=(state==='wait'||jump)&&v<1;
        if(!o.visible)return;
        o.position.set((jump ? .14:endpoint.x)+Math.cos(17*i)*1.66*v,4*v*(1-v)*(.21+i%6*.19),(jump?1.02:endpoint.z)+Math.sin(17*i)*v);
        o.scale.set(.029,.048,.029).multiplyScalar(1.35-v);
      });
    }
    return animate;
  }
  PLAY.fish=async(place,choose,demo=false)=>{
    const all=Object.entries(LIFE_DATA.FISH).filter(([,v])=>v.where.includes(place));
    const caught=all.filter(([id])=>GAME_API.S.caught?.['f:'+id]).length;
    const title=(place==='gp'?'관평천':'맑은내')+' 낚시';
    const gold=GAME_API.S.flags.gold_float;
    const sub=demo?'무료 체험':'도감 '+caught+'/'+all.length+(gold?' · 황금 찌':'');
    if(!pond.naturalWidth)await pond.decode();
    if(!PLAY.habitats.naturalWidth)await PLAY.habitats.decode();
    return open({three:true,kind:'angling',title,sub,action:'던지기',cancel:null},({g,stage,cv,btn,finish,message,hold,find})=>{
      const fish=choose(),animate=fishingView(stage,pond,gold,fish.id);
      cv.insertAdjacentHTML('afterend','<span class="biteCue" hidden>!</span><progress max="1" aria-label="감은 줄" hidden></progress>');
      const alert=find('.biteCue'),meter=find('progress');
      let diving=false,retry=false,state='idle',age=0,x=626,y=305,delay,progress=0,held=false;
      const next=s=>{state=s;age=0;cv.dataset.state=s};
      function hook(){
        next('reel');g.AU.play('crit');
        message('걸렸다! 꾹 누르면 줄이 감겨요.','꾹 감기',true);
      }
      function press(pos){
        held=true;
        if(state==='idle'){
          if(pos){x=clamp(pos[0],440,804);y=clamp(pos[1],245,373)}
          next('cast');g.AU.play('stroke',2);
          delay=.65+(1.35+Math.random())*(window.SKY?.wet()>.5 ? .6 : 1)*(window.SKY?.weekday().ch==='水' ? .7 : 1);
          message('물고기가 다가와요.','기다려요');
        }else if(state==='bite')hook();
        if(state==='reel'){
          progress+=.06;message('조금씩 가까워져요!','감는 중',true);
        }
      }
      function lift(){
        held=false;
        if(state==='reel')message('쉬어도 괜찮아요. 다시 꾹 눌러요.','꾹 감기',true);
      }
      hold(cv,press,lift);hold(btn,()=>press(),lift);
      next('idle');message('물 위를 톡 눌러 찌를 던져요.','던지기');
      return {
        reset:lift,
        key(code,down){if(code==='Space'||code==='Enter')down?press():lift()},
        frame(dt,t){
          age+=dt;
          if(state==='cast'&&age>=.56){next('wait');g.AU.play('water')}
          if(state==='wait'&&age>=delay){
            next('bite');g.AU.play('buff');
            message('입질이 왔어요! 꾹 눌러요.','꾹 감기',true);
            if(held)hook();
          }
          if(state==='bite'&&age>(gold?4.8:3.2)){
            next('wait');retry=true;delay=1.6;message('곧 다시 물 거예요.','기다려요');
          }
          if(state==='reel'&&held)progress+=dt*.43;
          if(progress>=1&&state==='reel'){
            next('jump');progress=1;g.AU.play('water');message('와, 잡았다!','성공!');
          }
          if(state==='jump'&&age>=1.15){finish(fish);return}
          const approach=state!=='wait'?1:retry?1-.24*Math.sin(Math.PI*age/delay):ease(clamp(age/delay));
          const under=state==='reel'||state==='bite'||(state==='wait'&&age>.54);
          if(under!==diving){
            diving=under;
            cv.animate([{opacity:.35},{opacity:1}],{duration:270});
          }
          alert.hidden=state!=='bite';meter.hidden=state!=='reel';
          meter.value=progress;
          animate(state,t,age,x,y,progress,approach);
        }
      };
    });
  };
})();

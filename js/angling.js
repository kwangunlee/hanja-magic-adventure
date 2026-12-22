// 낚시터와 도감, 가방에서 같은 물고기를 그린다.
(() => {
  const {open,clamp,ease}=PLAY;
  const pond=PLAY.pond=new Image();
  pond.src='images/pond.webp';
  function fishingView(s,pond,gold,{id,cm}){
    const {scene,cam,vec,group,mesh,T,own,material,flat,texture,plane,rod,cylinder,box,ball,ring,light,put}=s;
    light('#fffbe8','#94eee6');
    const river=group(scene),deep=group(scene),fish=PLAY.makeFish(id,s);
    scene.add(fish.root);
    fish.root.scale.setScalar(.41+.13*Math.sqrt(cm));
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
    let surge=0;
    function animate(state,t,age,x,y,progress,approach,burst){
      const lost=state==='lost',swim=lost||state==='reel'||state==='bite'||(state==='wait'&&age>.54);
      const jump=state==='jump',pull=state==='reel';
      river.visible=!swim;deep.visible=swim;fish.root.visible=swim||jump;
      time.value=t;
      if(swim){
        const beat=t*(pull?13:5);
        surge+=((burst?1:0)-surge)*.18;fish.swim(beat);
        grass.forEach((o,i)=>o.rotation.z=.24*Math.sin(t*1.1+i));
        bubbles.forEach((o,i)=>o.position.set((i*199%85)/10-4.2+.12*Math.sin(t+i),(i*.374+t*(.28+i%4*.079))%5-2.5,i%5-2.7));
        cam.position.set(-.32+.29*Math.sin(1.5*t),.24+.15*Math.sin(t),5.47-.62*progress);
        cam.lookAt(0,.06,0);
        const px=.03+(1-approach)*2.44-.13*progress+(lost?age*5:0)+.42*surge;
        const py=.05+.093*Math.sin(beat*.6)-.22*surge;
        fish.root.position.set(px,py,0);
        fish.root.rotation.set(-.17,.16+.13*Math.sin(beat),pull ? .16+.19*Math.sin(beat):.05*Math.sin(beat));
        lure.position.set(.03-1.17*fish.root.scale.x,lost?age*3:.06*Math.sin(t*3),.04);
        if(!lost&&approach>.98)lure.position.copy(fish.root.localToWorld(vec(-1.17,fish.mouth,0)));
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
    const title=demo?'민물고기 낚시':(place==='gp'?'관평천':'맑은내')+' 낚시';
    const gold=GAME_API.S.flags.gold_float;
    const sub=demo?'무료 체험':'도감 '+caught+'/'+all.length+(gold?' · 황금 찌':'');
    if(!pond.naturalWidth)await pond.decode();
    if(!PLAY.habitats.naturalWidth)await PLAY.habitats.decode();
    const attempt=()=>open({three:true,kind:'angling',title,sub,action:'던지기',cancel:null},({g,stage,cv,btn,finish,message,hold,find})=>{
      const fish=choose(),animate=fishingView(stage,pond,gold,fish);
      const line=PLAY.fight(fish,gold,g.S.diff==='easy');
      cv.insertAdjacentHTML('afterend','<span class="biteCue" hidden>!</span><div class="reelInfo" hidden><label>감은 줄 <progress max="1"></progress></label><label>줄 힘 <progress max="1"></progress></label></div>');
      const alert=find('.biteCue'),info=find('.reelInfo'),distance=find('progress'),strain=find('label:last-child progress');
      let diving=false,state='idle',age=0,x=626,y=305,delay,progress=0,held=false,burst=false,rest=false;
      const next=s=>{state=s;age=0;cv.dataset.state=s};
      function lost(reason){
        next('lost');burst=false;g.AU.play('water');
        message({snap:'줄이 끊겼어요! 빨개지면 손을 떼요.',loose:'줄이 풀렸어요! 조금씩 다시 감아요.',miss:'놓쳤어요! 느낌표가 뜰 때 눌러요.'}[reason],'다시 준비');
      }
      function press(pos){
        if(held)return;
        held=true;
        if(state==='lost'){finish('retry');return}
        if(state==='idle'){
          if(pos){x=clamp(pos[0],440,804);y=clamp(pos[1],245,373)}
          next('cast');g.AU.play('stroke',2);
          delay=.77+(1.1+Math.random())*(window.SKY?.wet()>.5 ? .6 : 1)*(window.SKY?.weekday().ch==='水' ? .7 : 1);
          message('손을 떼고 느낌표를 기다려요.','기다려요');
        }else if(state==='bite'){
          next('reel');g.AU.play('crit');
        }
      }
      function lift(){held=false}
      hold(cv,press,lift);hold(btn,()=>press(),lift);
      next('idle');message('물 위를 톡 눌러 찌를 던져요.','던지기');
      return {
        reset:lift,
        key(code,down){if(code==='Space'||code==='Enter')down?press():lift()},
        frame(dt,t){
          age+=dt;
          if(state==='cast'&&age>=.56){next('wait');g.AU.play('water')}
          if(state==='wait'&&age>=delay){
            next('bite');g.AU.play('buff');message('지금! 한 번 더 눌러요!','챔질!',true);
          }
          if(state==='bite'&&age>line.bite)lost('miss');
          if(state==='reel'){
            const a=line.step(dt,held);
            progress=a.progress;burst=a.burst;
            distance.value=progress;strain.value=a.tension;
            rest=a.tension>(rest?.22:.64);
            const release=rest||((a.warn||burst)&&line.power>.38&&a.slack<1.3);
            info.classList.toggle('danger',release);
            if(release)message('힘껏 달아나요! 손을 떼요.','놓기!');
            else message(a.slack>1.2?'줄이 느슨해요! 다시 눌러요.':line.power>.65?'힘이 세요! 빨개지면 놓아요.':'꾹 눌러서 줄을 감아요.',held?'감는 중':'꾹 감기',true);
            if(a.result==='caught'){
              next('jump');g.AU.play('win');message(LIFE_DATA.FISH[fish.id].name+' '+fish.cm+'cm!','잡았다!');
            }else if(a.result)lost(a.result);
          }
          if(state==='jump'&&age>=1.15){finish(fish);return}
          const under=state==='reel'||state==='bite'||state==='lost'||(state==='wait'&&age>.54);
          if(under!==diving){diving=under;cv.animate([{opacity:.35},{opacity:1}],{duration:270})}
          alert.hidden=state!=='bite';info.hidden=state!=='reel';
          animate(state,t,age,x,y,progress,state==='wait'?ease(clamp(age/delay)):1,burst);
        }
      };
    });
    let result;
    do{result=await attempt()}while(result==='retry');
    return result;
  };
})();

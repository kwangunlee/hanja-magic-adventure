// 3축 레일과 관절 세 개가 있는 캐치팡팡. 조이스틱을 놓으면 가까운 인형으로 정렬한다.
(() => {
  const {open,clamp,ease}=PLAY,pi=Math.PI;
  const places=[[-1.97,-.76],[-.36,1.05],[1.38,-.95],[2.92,.92]];
  const themes={m1:['#c52f65','#ff7593','#672465','#ffd79f'],m2:['#1467a3','#47cad7','#293672','#fff5bd'],m3:['#6132b3','#b396fe','#372059','#75f5f8']};
  function cabinet(s,mid){
    const {T,scene,cam,texture,material,flat,group,box,ball,plane,cylinder,rod,ring,shadow,mesh,own,tube,light}=s;
    const [base,pastel,dark,accent]=themes[mid],cream='#fff3d7';
    const gloss=material(base,{roughness:.18}),milk=material(cream,{roughness:.28});
    const chrome=material('#bfd9ea',{metalness:.34,roughness:.21});
    const bulb=flat('#fff9cf'),rim=flat(accent),glass=material('#b4e9ff',{opacity:.11,transparent:true,depthWrite:false,side:T.DoubleSide});
    light('#fff6ff','#fecadf');
    scene.background=new T.Color(dark);
    const sky=texture(1024,512,(c,w,h)=>{
      c.fillStyle=PLAY.grad(c,0,h,dark,base,pastel);c.fillRect(0,0,w,h);
      for(let i=0;i<100;i++)PLAY.glint(c,i*319%w,i*79%h,i%9+2,'#fff3c7ab');
      for(let i=0;i<19;i++)PLAY.ellipse(c,i*61,513-i%3*21,102,88,'#fff5daaa');
    });
    plane(scene,flat('white',{map:sky}),0,2.8,-3.49,12,7);
    box(scene,pastel,0,-.19,0,11.9,.36,7);
    for(const k of [-1,1]){
      box(scene,glass,k*5.31,2,0,.04,5,6.1);
      for(const z of [-3.25,2.6]){
        cylinder(scene,gloss,k*5.32,2.4,z,.23,5.6);
        cylinder(scene,rim,k*5.26,2.35,z+.19,.033,5.2);
      }
      for(let i=0;i<15;i++)ball(scene,bulb,k*4.98,i*.34,-3.2,.088);
      box(scene,gloss,k*5.3,.21,0,.43,.41,6.8);
      box(scene,rim,k*5.3,.45,0,.34,.09,6.8);
    }
    for(let i=0;i<31;i++){
      const x=i*.36-5.4;
      ball(scene,bulb,x,.42,-3.01,.078);
      if(i%2===0)ball(scene,[pastel,cream,'#ffc445','#9cdfe7'][i%7%4],x,.07,-2.74,.37);
    }
    // 인형 배출구 앞의 빛나는 난간과 선물 통로
    box(scene,gloss,0,-.28,2.61,12,.67,.32);
    box(scene,rim,0,.08,2.61,12,.075,.3);
    box(scene,glass,0,.49,2.58,11,.76,.03);
    box(scene,chrome,0,.88,2.58,11,.041,.047);
    for(let j=0;j<2;j++){
      const m=flat('white',{transparent:true,opacity:.12,depthWrite:false});
      plane(scene,m,-4.29+j*.29,2.7,2.55,j ? .065:.21,6).rotation.z=-.37;
    }
    // 별 장식
    const star=(x,y,z,r,col)=>{
      const path=new T.Shape();
      for(let i=0;i<10;i++){
        const a=i*pi/5,k=i%2?r*.5:r;
        path[i?'lineTo':'moveTo'](k*Math.sin(a),k*Math.cos(a));
      }
      path.closePath();
      return mesh(scene,own(new T.ExtrudeGeometry(path,{depth:.11,bevelThickness:.045,bevelSize:.04,bevelSegments:3})),col,[x,y,z]);
    };
    const stars=[star(-3.85,2.95,-3,.7,'#ffcc47'),star(3.82,2.4,-3,.45,accent),star(.18,3.34,-3,.35,cream)];
    for(const st of stars)rod(scene,accent,[st.position.x,st.position.y,-3.08],[st.position.x,5,-3.08],.014);
    const chute=group(scene,-3.62,0,1.05);
    cylinder(chute,base,0,.32,0,1.06,.68);
    cylinder(chute,flat('#371835'),0,.673,0,.91,.02);
    ring(chute,rim,0,.69,0,1.01,.09).rotation.x=pi/2;
    ring(chute,milk,0,.54,0,1.07,.05).rotation.x=pi/2;
    const sign=texture(384,96,(c,w,h)=>{
      c.fillStyle=dark;c.fillRect(0,0,w,h);
      PLAY.label(c,'선물 받는 곳',192,68,54,'#fff7c9');
    });
    plane(chute,flat('white',{map:sign}),0,.33,1.09,1.72,.43);
    const toys=LIFE_DATA.MACHINES[mid].set.map((id,i)=>{
      const [x,z]=places[i],y=z<0 ? .51:.08;
      const pad=group(scene,x,y,z);
      cylinder(pad,milk,0,-.11,0,1,.19);
      cylinder(pad,gloss,0,-.38,0,.96,.4);
      ring(pad,rim,0,-.17,0,.99,.037).rotation.x=pi/2;
      shadow(pad,0,.007,.04,1.98,1.68);
      const halo=ring(pad,bulb,0,.025,0,.98,.054);halo.rotation.x=pi/2;
      const toy=TOYS.doll(id);
      // 짧은 보풀과 가장자리의 부드러운 역광
      const felt=material('white',{vertexColors:true,roughness:.96});
      felt.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
          float fiber=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
          outgoingLight*=.92+.16*fiber;
          outgoingLight+=vec3(.24,.17,.14)*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
          #include <output_fragment>`);
      };
      toy.children[0].material=felt;
      toy.position.set(x,y,z);toy.rotation.set(-.12,-x*.105,0);
      scene.add(toy);
      return {toy,x,y,z,halo};
    });
    for(let i=0;i<24;i++){
      const x=((i*79)%23)/2.35-4.8,z=i%2?-2.18:2.1;
      if(x<-2&&z>0)continue;
      ball(scene,[cream,'#67d9d5','#ffcf48',base][i%4],x,.14,z,.21);
    }
    // 좌우 레일, 앞뒤 이동 받침과 늘어나는 강철 줄
    const rail=group(scene);
    for(const z of [-.16,.16])rod(rail,chrome,[-6,4.41,z],[6,4.41,z],.075);
    box(rail,gloss,0,4.61,0,12,.32,.47);
    box(rail,rim,0,4.54,.248,12,.061,.04);
    const car=group(rail);
    box(car,chrome,0,4.33,0,1,.36,.68);
    for(const x of [-.31,.31])ball(car,dark,x,4.42,.33,.108);
    const cable=cylinder(car,'#394358',0,0,0,.055,1);
    const head=group(car);
    cylinder(head,chrome,0,.33,0,.22,.34);
    ball(head,milk,0,0,0,.48,.38,.48);
    cylinder(head,gloss,0,-.07,0,.5,.24);
    ring(head,rim,0,-.19,0,.48,.037).rotation.x=pi/2;
    ball(head,'#27213f',0,.014,.43,.326,.184,.12);
    for(const k of [-1,1])ball(head,bulb,k*.126,.033,.547,.036,.076,.02);
    const fingers=[];
    for(let i=0;i<3;i++){
      const axle=group(head);axle.rotation.y=i*2*pi/3+pi/6;
      const arm=group(axle,0,-.2,.31);
      const joint=group(arm,0,-.9,.36);
      rod(arm,chrome,[0,0,0],[0,-.9,.36],.083);
      ball(arm,dark,0,-.9,.36,.133);
      ball(arm,accent,.065,-.9,.36,.091);
      tube(joint,chrome,[[0,0,0],[0,-.39,.02],[0,-.74,-.14],[0,-.86,-.36]],.075);
      ball(joint,gloss,0,-.86,-.36,.103,.096,.15);
      fingers.push({arm,joint});
    }
    function place(x,y,z,grip,sway,above){
      for(const part of rail.children)part.visible=part===car||!above;
      for(const part of car.children)part.visible=part===head||!above;
      rail.position.z=z;car.position.x=x;head.position.y=y;
      head.rotation.z=sway;
      cable.position.y=(4.34+y)/2;cable.scale.y=Math.max(.02,4.35-y);
      for(const {arm,joint} of fingers){arm.rotation.x=-.39+.38*grip;joint.rotation.x=.07+.07*grip}
    }
    cam.position.set(0,5.68,9.65);cam.lookAt(0,1.85,0);
    return {stars,toys,place};
  }
  PLAY.claw=(mid,demo=false)=>{
    const data=LIFE_DATA.MACHINES[mid],s=GAME_API.S;
    return open({three:true,kind:'machine',title:data.name,sub:demo?'무료 체험':'동전 <b>'+s.coins+'</b>개 · 한 번에 '+data.cost+'개',action:'뽑기!',cancel:null,
      controls:'<div class="railPad" aria-label="집게 이동"><i></i></div><button data-view aria-label="위에서 보기">위에서</button>'},
    ({g,cv,stage,find,btn,finish,listen,message,point})=>{
      const {cam,vec,project}=stage,{stars,toys,place}=cabinet(stage,mid);
      const pad=find('.railPad'),view=find('[data-view]');
      let index=0,x=toys[0].x,z=toys[0].z,y=3.68,age=0,state='aim',fromX,fromZ;
      let stick=null,dx=0,dz=0,above=false,angle=0,follow=0;
      const name=()=>LIFE_DATA.PLUSH[data.set[index]].replace(' 인형','');
      const can=()=>demo||(s.coins>=data.cost&&s.bag.length<LIFE.BAG_MAX);
      btn.disabled=!can();
      function select(i){
        if(state!=='aim')return;
        index=(i+toys.length)%toys.length;
        if(!btn.disabled)message(name()+' 선택!','뽑기!');
      }
      if(can())message('인형을 톡 누르거나 집게를 움직여요.','뽑기!');
      else message('동전을 모아 와요.','동전 부족');
      function nearest(distance){
        let best=Infinity,n=index;
        toys.forEach((v,i)=>{const d=distance(v);if(d<best){best=d;n=i}});
        if(n!==index||!stick)select(n);
      }
      function release(){stick=null;dx=dz=0;pad.firstChild.style.transform=''}
      function slide(e){
        if(e.pointerId!==stick)return;
        const b=pad.getBoundingClientRect(),r=b.width*.3;
        dx=(e.clientX-b.left-b.width/2)/r;dz=(e.clientY-b.top-b.height/2)/r;
        const n=Math.max(1,Math.hypot(dx,dz));dx/=n;dz/=n;
        pad.firstChild.style.transform='translate('+dx*r+'px,'+dz*r+'px)';
      }
      pad.onpointerdown=e=>{if(state==='aim'){stick=e.pointerId;pad.setPointerCapture(stick);slide(e)}};
      pad.onpointermove=slide;pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=release;
      view.onclick=()=>{above=!above;view.textContent=above?'앞에서':'위에서';btn.focus({preventScroll:true})};
      listen(cv,'pointerdown',e=>{
        if(state!=='aim')return;
        const [a,b]=point(e);
        nearest(({x,y,z})=>{const [u,v]=project(vec(x,y+.97,z));return Math.hypot(u-a,v-b)});
        g.AU.play('stroke',index);
      });
      const next=n=>{state=n;age=0;cv.dataset.state=n};
      function drop(){
        if(state!=='aim'||!can())return;
        release();above=false;btn.disabled=view.disabled=true;
        fromX=x;fromZ=z;next('align');g.AU.play('click');
        message(name()+' 쪽으로 가요.','두근두근');
      }
      btn.onclick=drop;
      return {
        reset:release,
        key(code,down){
          if(!down||state!=='aim')return;
          if(code==='ArrowLeft'||code==='ArrowRight')select(index+(code==='ArrowLeft'?-1:1));
          else if(code==='ArrowUp'||code==='ArrowDown')select((index&2)+(code==='ArrowDown'?1:0));
          else if(document.activeElement===view)view.click();
          else drop();
        },
        frame(dt,t){
          age+=dt;
          const target=toys[index],start=target.y+2.28,peak=3.68;
          let grip=0,sway=0,held=false;
          const phase=duration=>ease(clamp(age/duration));
          switch(state){
            case 'aim':
              if(stick!==null){
                x=clamp(x+dx*dt*4.5,-2.3,3.3);z=clamp(z+dz*dt*3,-1.52,1.42);
                nearest(o=>Math.hypot(o.x-x,o.z-z));
              }else{x+=(target.x-x)*(1-Math.exp(-11*dt));z+=(target.z-z)*(1-Math.exp(-11*dt))}
              sway=.04*Math.sin(t*3);break;
            case 'align':{
              const k=phase(.45);x=fromX+(target.x-fromX)*k;z=fromZ+(target.z-fromZ)*k;
              if(k===1){next('down');g.AU.play('stroke',1)}break;
            }
            case 'down':y=peak+(start-peak)*phase(.64);if(age>=.64)next('hug');break;
            case 'hug':
              grip=phase(.36);
              if(grip===1){next('lift');g.AU.play('buff');message('꼭 안았어요!','올라가요')}break;
            case 'lift':
              held=true;grip=1;y=start+(peak-start)*phase(.61);
              if(age>=.61)next('carry');break;
            case 'carry':{
              held=true;grip=1;
              const k=phase(.8+Math.abs(target.x+3.62)*.076);
              x=target.x+(-3.62-target.x)*k;z=target.z+(1.05-target.z)*k;
              sway=-.13*Math.sin(k*2*pi);if(k===1)next('release');break;
            }
            case 'release':
              grip=1-phase(.24);
              if(age>=.77){g.AU.play('win');finish(data.set[index]);return}
          }
          cv.dataset.state=state;
          toys.forEach((v,i)=>{
            const active=i===index;
            v.halo.visible=active&&state==='aim';v.halo.scale.setScalar(.97+Math.sin(t*6)*.04);
            if(!active)return;
            if(held||state==='release'){
              const drop=state==='release'?Math.max(0,age-.12):0;
              v.toy.position.set(x+1.6*sway,y-2.28-6*drop*drop,z);
              v.toy.rotation.z=sway;v.toy.visible=v.toy.position.y>-.27;
              v.toy.scale.setScalar(1-.58*clamp(drop*2));
            }else v.toy.scale.set(1,1-.045*grip,1);
          });
          stars.forEach((o,i)=>o.rotation.z=.24*Math.sin(t*1.4+i));
          place(x,y,z,grip,sway,angle>.44);
          const smooth=1-Math.exp(-dt*5);
          angle+=((above?1:0)-angle)*smooth;
          follow+=((held||state==='release'?1:0)-follow)*smooth;
          cam.position.set(x*.32,5.48+5.35*angle-.97*follow,9.65-4.79*angle-1.12*follow);
          cam.lookAt(x*(.08+.45*follow),1.61-.42*angle+.29*follow,0);
        }
      };
    });
  };
})();

// 인형의 몸통 단면과 세 갈래 집게가 닿는 방향을 함께 고려한다.
(() => {
  const {open,clamp,ease}=PLAY,pi=Math.PI;
  const places=[[-1.97,-.76],[-.36,1.05],[1.38,-.95],[2.92,.92]];
  const themes={forest:['#207e73','#80cf9b','#173866','#ffcc62'],polar:['#5252ad','#8fa1fa','#332461','#90f9ff'],m1:['#c52f65','#ff7593','#672465','#ffd79f'],m2:['#1467a3','#47cad7','#293672','#fff5bd'],m3:['#6132b3','#b396fe','#372059','#75f5f8']};
  themes.star=['#3955a2','#799ddd','#171244','#ffda64'];
  const starPlaces=[[.4,.9],[-1.98,-.8],[2.66,-.8]];
  // 귀와 꼬리 끝은 무게중심을 받치지 못한다. 몸통 중간 높이의 꼭짓점으로 폭과 두께를 구한다.
  function bodySize(mesh){
    const g=mesh.geometry,p=g.attributes.position;
    if(!g.boundingBox)g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    let rx=.25,rz=.25;
    for(let i=0;i<p.count;i++){
      const t=(p.getY(i)-min.y)/(max.y-min.y||1);
      if(t<.21||t>.61)continue;
      rx=Math.max(rx,Math.abs(p.getX(i)*mesh.scale.x));
      rz=Math.max(rz,Math.abs(p.getZ(i)*mesh.scale.z));
    }
    return {rx:clamp(rx,.32,.62),rz:clamp(rz,.32,.62)};
  }
  function contact(v,x,z,core){
    if(!v)return {centered:false,edge:false,load:[0,0,0]};
    const a=v.toy.rotation.y,c=Math.cos(a),s=Math.sin(a);
    const dx=x-v.x,dz=z-v.z,side=c*dx-s*dz,depth=s*dx+c*dz;
    const fit=r=>core*clamp(.77+.51*r,.9,1.055);
    const error=Math.hypot(side/fit(v.rx),depth/fit(v.rz));
    const load=[];
    for(let i=0;i<3;i++){
      const angle=i*2*pi/3+pi/6-a;
      const ux=Math.sin(angle),uz=Math.cos(angle);
      const reach=Math.hypot(v.rx*ux,v.rz*uz);
      load.push(clamp((reach-side*ux-depth*uz+.11)/.52));
    }
    const centered=error<=1&&Math.min(...load)>.055;
    return {centered,edge:!centered&&error<.71/core,load};
  }
  function cabinet(s,mid){
    const {T,scene,cam,texture,material,flat,group,box,ball,plane,cylinder,rod,ring,shadow,mesh,own,tube,light}=s;
    const [base,pastel,dark,accent]=themes[mid],cream='#fff3d7';
    const gloss=material(base,{roughness:.18}),milk=material(cream,{roughness:.28});
    const chrome=material('#bfd9ea',{metalness:.34,roughness:.21});
    const bulb=flat('#fff9cf'),rim=flat(accent),glass=material('#b4e9ff',{opacity:.11,transparent:true,depthWrite:false,side:T.DoubleSide});
    // 솜의 흰 부분과 도기의 하이라이트가 함께 날아가지 않도록 밝기를 나눈다.
    scene.add(new T.HemisphereLight('#f4f6ff','#ffc4bf',.54));
    s.sun('#fff4de',.82,-4,6,4);
    s.sun('#c3eaff',.64,3,4,-4);
    scene.background=new T.Color(dark);
    const sky=texture(1024,512,(c,w,h)=>{
      c.fillStyle=PLAY.grad(c,0,h,dark,base,pastel);c.fillRect(0,0,w,h);
      for(let i=0;i<100;i++)PLAY.glint(c,i*319%w,i*79%h,i%9+2,'#fff3c7ab');
      for(let i=0;i<19;i++)PLAY.ellipse(c,i*61,513-i%3*21,102,88,'#fff5daaa');
    });
    plane(scene,flat('white',{map:sky}),0,2.8,-3.49,12,7);
    // 퀼팅 받침과 배출구 둘레에 들어오는 간접 조명
    const quilt=texture(1024,512,(c,w,h)=>{
      c.fillStyle=base;c.fillRect(0,0,w,h);
      for(let row=-1;row<10;row++)for(let i=-1;i<13;i++){
        const x=96*i+(row%2)*48,y=64*row;
        const fade=c.createRadialGradient(x-6,y-9,4,x,y,64);
        fade.addColorStop(0,pastel);fade.addColorStop(1,base);
        c.fillStyle=fade;c.fillRect(x-48,y-32,96,64);
        c.strokeStyle='#fff6ce84';c.lineWidth=2;c.setLineDash([5,4]);c.strokeRect(x-46,y-30,92,60);
      }
    });
    box(scene,material('white',{map:quilt,roughness:.82}),0,-.19,0,11.9,.36,7);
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
    const led=flat(accent,{transparent:true,opacity:.9});
    ring(chute,led,0,.69,0,.86,.024).rotation.x=pi/2;
    const trim=material('#ffe39b',{metalness:.28,roughness:.36});
    const toys=LIFE_DATA.MACHINES[mid].set.map((id,i)=>{
      const rare=mid==='star';
      const [x,z]=(rare?starPlaces:places)[i],y=z<0 ? .51:.08;
      const pad=group(scene,x,y,z);
      shadow(scene,x,.004,z,2.85,2.51);
      cylinder(pad,trim,0,-.135,0,1,.16);
      cylinder(pad,milk,0,-.046,0,.947,.089);
      ring(pad,gloss,0,-.018,0,.867,.021).rotation.x=pi/2;
      cylinder(pad,gloss,0,-.38,0,.96,.4);
      ring(pad,rim,0,-.17,0,.99,.037).rotation.x=pi/2;
      if(rare){
        ring(pad,rim,0,.008,0,.902,.048).rotation.x=pi/2;
        const medallion=star(x,y+2.28,z-.56,.146,'#ffdc5e');
        stars.push(medallion);
      }
      shadow(pad,0,.011,.04,1.98,1.68);
      const toy=TOYS.doll(id);
      // 짧은 보풀과 가장자리의 부드러운 역광
      const felt=material('white',{vertexColors:true,roughness:.96});
      felt.onBeforeCompile=shader=>{
        // 섬유 무늬를 인형 표면에 붙여 시점 변경과 흔들림에도 보풀이 따라간다.
        shader.vertexShader='varying vec3 stitch;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          stitch=position;`);
        shader.fragmentShader='varying vec3 stitch;\n'+shader.fragmentShader.replace('#include <output_fragment>',`
          vec3 q=fract(floor(stitch*155.)*vec3(.1031,.11369,.13787));
          q+=dot(q,q.yzx+19.19);
          float fiber=fract((q.x+q.y)*q.z);
          outgoingLight*=.79+.12*fiber;
          outgoingLight+=vec3(.15,.086,.057)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
          #include <output_fragment>`);
      };
      toy.children[0].material=felt;
      toy.position.set(x,y,z);toy.rotation.set(-.12,-x*.105,0);
      scene.add(toy);
      return {toy,x,y,z,...bodySize(toy.children[0])};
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
    const lamps=new T.InstancedMesh(own(new T.SphereGeometry(1,8,6)),bulb,28);
    own(lamps);
    for(let i=0;i<28;i++)lamps.setMatrixAt(i,new T.Matrix4().makeScale(.051,.051,.034).setPosition(i*.4-5.4,4.654,.238));
    rail.add(lamps);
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
    function place(x,y,z,grip,sway,above,load){
      rail.visible=!above;
      led.opacity=.64+.34*Math.cos(x*4);
      rail.position.z=z;car.position.x=x;head.position.y=y;
      head.rotation.z=sway;
      cable.position.y=(4.34+y)/2;cable.scale.y=Math.max(.02,4.35-y);
      for(const [i,{arm,joint}] of fingers.entries()){
        const touch=load[i]*grip;
        arm.rotation.x=-.39+.38*grip-.048*touch;
        joint.rotation.x=.07+.07*grip+.091*touch;
      }
    }
    cam.position.set(0,5.68,9.65);cam.lookAt(0,1.85,0);
    return {stars,toys,place};
  }
  PLAY.claw=(mid,demo=false)=>{
    const data=LIFE_DATA.MACHINES[mid],s=GAME_API.S;
    const {passes,stars:progress}=LIFE_DATA.starPass(s);
    const sub=demo?'무료 체험':data.rare?'★ 별빛권 '+passes+'장 · 성공 시 1장':'동전 '+s.coins+'개 · 성공 시 '+data.cost+'개';
    return open({three:true,kind:'machine',title:data.name,sub,action:'뽑기!',cancel:null,
      controls:'<div class="railPad" aria-label="집게 이동"><i></i></div><button data-view aria-label="시점 전환">위에서</button>'},
    ({g,cv,stage,find,btn,finish,listen,message,point})=>{
      const {T,own,cam,scene,flat,box,group,ring}=stage,{stars,toys,place}=cabinet(stage,mid);
      const pad=find('.railPad'),view=find('[data-view]'),target=group(scene);
      const line=flat('#fffba9',{depthTest:false,transparent:true,opacity:.94,depthWrite:false});
      const edgeLine=flat('#593047',{depthTest:false,transparent:true,opacity:.76,depthWrite:false});
      ring(target,edgeLine,0,0,0,.4,.044).rotation.x=pi/2;
      ring(target,line,0,0,0,.4,.024).rotation.x=pi/2;
      for(const k of [-1,1]){
        box(target,line,k*.42,0,0,.2,.03,.04);
        box(target,line,0,0,k*.42,.04,.03,.2);
      }
      target.children.forEach(m=>m.renderOrder=m.material===edgeLine?8:9);
      // 정면에서도 집게가 어느 줄 위에 떠 있는지 수직 점선으로 보여 준다.
      const guide=group(scene);
      const dash=flat('#fff8a4',{transparent:true,opacity:.94,depthWrite:false});
      const spot=ring(guide,dash,0,.075,0,.27,.028);spot.rotation.x=pi/2;
      const dots=own(new T.InstancedMesh(own(new T.CylinderGeometry(.014,.014,.082,6)),dash,13));
      for(let i=0;i<13;i++)dots.setMatrixAt(i,new T.Matrix4().makeTranslation(0,.16+i*.154,0));
      guide.add(dots);
      const can=demo||((data.rare?passes>0:s.coins>=data.cost)&&s.bag.length<LIFE.BAG_MAX);
      const core=s.diff==='easy'?.44:.36,peak=3.68,keys=new Set();
      let index=-1,x=.4,z=0,y=peak,age=0,state='aim',fromX,fromZ,distance=Infinity;
      let hold=contact(null),swing=0,speed=0;
      let stick=null,drag=null,dx=0,dz=0,above=false,angle=0,delay=0;
      const hands=new Set();
      function stopPad(){stick=null;dx=dz=0;pad.firstChild.style.transform=''}
      function release(){keys.clear();hands.clear();drag=null;stopPad()}
      const next=n=>{state=n;age=0;cv.dataset.state=n};
      function ready(hint){
        next('aim');view.disabled=false;btn.disabled=!can;
        message(can?hint:data.rare?'일반 인형 3개마다 별빛권 1장 · 지금 '+progress+'/3':'동전을 모아 와요.',can?'뽑기!':data.rare?'별빛권 필요':'동전 부족');
      }
      ready(data.rare?'희귀 인형 · 수달이 인형을 수달이에게 선물해 봐요!':'한 손가락으로 이동 · 위에서 중심을 맞춰요');
      function move(a,b){
        x=clamp(a,-2.74,3.76);z=clamp(b,-1.75,1.71);
        if(can)message(above?'노란 원을 머리 한가운데로!':'앞뒤가 헷갈리면 위에서 봐요.','뽑기!');
      }
      function slide(e){
        if(e.pointerId!==stick)return;
        const b=pad.getBoundingClientRect(),r=b.width*.3;
        dx=(e.clientX-b.left-b.width/2)/r;dz=(e.clientY-b.top-b.height/2)/r;
        const n=Math.max(1,Math.hypot(dx,dz));dx/=n;dz/=n;
        const travel=pad.offsetWidth*.3;
        pad.firstChild.style.transform='translate('+dx*travel+'px,'+dz*travel+'px)';
      }
      pad.onpointerdown=e=>{if(state==='aim'&&stick===null&&!hands.size&&e.button===0){stick=e.pointerId;pad.setPointerCapture(stick);slide(e)}};
      pad.onpointermove=slide;pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===stick)stopPad()};
      view.onclick=()=>{release();above=!above;view.textContent=above?'앞에서':'위에서';move(x,z);btn.focus({preventScroll:true})};
      // 오락실은 고정 배율이다. 두 손가락이 닿으면 진행 중이던 끌기도 멈춘다.
      const overlay=find('.machine').closest('.playOverlay');
      for(const ev of ['gesturestart','gesturechange','wheel','touchstart','touchmove'])listen(overlay,ev,e=>{
        if(e.cancelable&&(!e.touches||e.touches.length>1))e.preventDefault();
      });
      listen(cv,'pointerdown',e=>{
        if(state!=='aim'||stick!==null||e.button!==0)return;
        hands.add(e.pointerId);
        cv.setPointerCapture(e.pointerId);
        if(hands.size>1){drag=null;return}
        const from=stage.onPlane(...point(e),1.5);
        if(from)drag={id:e.pointerId,from,x,z,lastX:e.clientX,lastY:e.clientY};
      });
      listen(cv,'pointermove',e=>{
        if(drag?.id!==e.pointerId||(e.clientX===drag.lastX&&e.clientY===drag.lastY))return;
        drag.lastX=e.clientX;drag.lastY=e.clientY;
        const to=stage.onPlane(...point(e),1.5);
        if(to)move(drag.x+(to.x-drag.from.x),drag.z+(to.z-drag.from.z));
      });
      for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(cv,ev,e=>{
        if(hands.delete(e.pointerId))drag=null;
      });
      function drop(){
        if(state!=='aim'||!can)return;
        release();above=false;btn.disabled=view.disabled=true;view.textContent='위에서';
        fromX=x;fromZ=z;distance=Infinity;
        toys.forEach((o,i)=>{const d=Math.hypot(o.x-x,o.z-z);if(d<distance){distance=d;index=i}});
        hold=contact(toys[index],x,z,core);swing=speed=0;
        next('align');g.AU.play('click');message('집게가 내려가요.','두근두근');
      }
      btn.onclick=drop;
      const axis=(a,b)=>Number(keys.has('Arrow'+a))-Number(keys.has('Arrow'+b));
      const step=amount=>move(x+axis('Right','Left')*amount,z+axis('Down','Up')*amount);
      return {
        reset:release,
        key(code,down){
          if(!down){keys.delete(code);return}
          if(state!=='aim')return;
          if(code.startsWith('Arrow')){keys.add(code);step(.2);delay=.22}
          else if(document.activeElement===view)view.click();
          else drop();
        },
        frame(dt,t){
          age+=dt;
          const v=toys[index],start=(distance<.74?v.y:.02)+2.14;
          const {centered,edge,load}=hold;
          let grip=0,sway=0,held=false;
          const phase=duration=>ease(clamp(age/duration));
          switch(state){
            case 'aim':
              if(stick!==null)move(x+dx*dt*2.75,z+dz*dt*2.25);
              if(keys.size&&(delay-=dt)<=0)step(dt*2.1);
              sway=.028*Math.sin(t*3);break;
            case 'align':if(age>=.43){next('down');g.AU.play('stroke',1)}break;
            case 'down':y=peak+(start-peak)*phase(.64);if(age>=.64)next('hug');break;
            case 'hug':
              grip=phase(.36);
              if(grip===1){
                next('lift');g.AU.play(centered?'buff':'click');
                message(centered?'꼭 안았어요!':edge?'끝에 걸렸어요…':'앗, 빗나갔어요!','올라가요');
              }break;
            case 'lift':{
              const k=phase(.83);grip=1;y=start+(peak-start)*k;
              if(centered)held=true;
              if(edge){
                // 가장자리만 물면 잠깐 들린 뒤 미끄러지고 쿠션 위에서 작게 튀어 오른다.
                const fall=Math.max(0,age-.33);
                const bounce=clamp((age-.65)/.16);
                const lift=Math.max(0,.48*ease(clamp(age/.33))-4.85*fall*fall)+.043*Math.sin(pi*bounce);
                v.toy.position.y=v.y+lift;
                v.toy.rotation.z=(v.x-x)*lift;
                v.toy.rotation.x=-.12+(v.z-z)*lift;
              }
              if(age>=.83){
                if(centered)next('carry');
                else{
                  const dir=Math.abs(v.x-x)>Math.abs(v.z-z)?(x<v.x?'오른쪽':'왼쪽'):(z<v.z?'앞쪽':'뒤쪽');
                  ready((edge?'미끄러졌어요! ':'빈손이에요. ')+dir+'으로 조금 더!');grip=0;
                }
              }break;
            }
            case 'carry':{
              held=true;grip=1;
              const k=phase(.8+Math.abs(fromX+3.62)*.076);
              x=fromX+(-3.62-fromX)*k;z=fromZ+(1.05-fromZ)*k;
              // 레일의 가속과 감속을 따라 줄이 처지는 진자 운동
              const slide=Math.sign(-3.62-fromX)*Math.min(1,Math.abs(fromX+3.62)/3);
              const step=Math.min(dt,.04);
              speed+=(-26*swing-5.2*speed-4*slide*Math.sin(2*pi*k))*step;
              swing=clamp(swing+speed*step,-.145,.145);sway=swing;
              if(k===1)next('release');break;
            }
            case 'release':
              grip=1-phase(.24);sway=swing*Math.exp(-age*8);
              if(age>=.77){g.AU.play('win');finish(data.set[index]);return}
          }
          if(held||state==='release'){
            const fall=state==='release'?Math.max(0,age-.12):0;
            const k=state==='lift'?phase(.53):1;
            v.toy.position.set(x+1.6*sway+(v.x-fromX)*(1-k),y-2.14-6*fall*fall,z+(v.z-fromZ)*(1-k));
            v.toy.rotation.z=sway+(v.x-fromX)*.5*Math.sin(pi*k);v.toy.visible=v.toy.position.y>-.27;
            v.toy.scale.setScalar(1-.58*clamp(fall*2));
          }else if(v){
            const pressure=(centered||edge)?grip*(state==='lift'?1-phase(.42):1):0;
            v.toy.scale.set(1+.026*pressure,1-.061*pressure,1+.026*pressure);
          }
          stars.forEach((o,i)=>o.rotation.z=.24*Math.sin(t*1.4+i));
          const smooth=1-Math.exp(-dt*7);
          if(!drag)angle+=((above?1:0)-angle)*smooth;
          place(x,y,z,grip,sway,angle>.34,load);
          target.visible=state==='aim';target.position.set(x,1.5,z);
          guide.visible=state==='aim'&&angle<.62;guide.position.set(x,0,z);
          cam.position.set(0,5.48+5.35*angle,9.65-9.6*angle);
          cam.lookAt(0,1.61*(1-angle),0);
        }
      };
    });
  };
})();

// 우리 집에 놀러 온 수달이. 거실과 놀이판이 같은 나무 대야와 관절을 쓴다.
(() => {
  const T=THREE, M=MODELS, {put,geo,mat,SPH,CYL,TOR,batchDollParts:batch}=M;
  const pi=Math.PI, sin=Math.sin, cos=Math.cos, clamp=x=>Math.max(0,Math.min(1,x));
  const group=(p,...xyz)=>put(p,new T.Group(),xyz);
  function basin(parent){
    const tub=group(parent,0,0,0);
    batch(tub,'guest-wood',p=>{
      put(p,CYL(.99,.88,.42,'#985428',null,48),[0,.21,0]);
      const plank=geo('guest-stave',()=>new T.BoxGeometry(.131,.43,.026));
      for(let i=0;i<44;i++){
        const a=pi*i/22;
        put(p,new T.Mesh(plank,mat(['#ce8148','#e29b59','#d28c52','#e3a269'][i%4])),
          [.94*sin(a),.22,.94*cos(a)],1,[0,a,0]).rotateX(.23);
      }
      for(const [y,r,c,w] of [[.08,.93,'#5d5550',.023],[.32,.98,'#5d5550',.024],[.345,.99,'#ddb15c',.01],[.43,.986,'#ffcc86',.045]]){
        put(p,TOR(r,w,c),[0,y,0],1,[pi/2,0,0]);
      }
    });
    const water=put(tub,CYL(.958,.958,.014,'#57c9c9',{roughness:.22},64),[0,.431,0]);
    const toy=group(tub,-.65,.47,.24);
    batch(toy,'guest-duck',p=>{
      put(p,SPH(.12,'#ffb626'),[0,0,0],[.87,.66,1.18]);
      put(p,SPH(.089,'#ffcd33'),[0,.093,.058]);
      put(p,SPH(.052,'#ff7423'),[0,.075,.143],[1,.39,.87]);
      for(const s of [-1,1]){
        put(p,SPH(.012,'#331813'),[s*.054,.11,.122]);
        put(p,SPH(.069,'#ffe56a'),[s*.081,.018,-.018],[.56,.68,1.27]);
      }
    });
    const rings=[0,1].map(()=>put(tub,TOR(1,.009,'#c9fff2'),[0,.445,0],.5,[pi/2,0,0]));
    tub.userData={water,toy,rings,h:.8};
    return tub;
  }
  function ripple(tub,t,x,z){
    const {rings,toy}=tub.userData;
    toy.position.set(-.65+.06*sin(t*1.37),.473+.012*sin(t*3),.2+.16*cos(t*.99));
    toy.rotation.set(.11*sin(t*2.6),1+.38*sin(t*1.6),.08*cos(t*3));
    rings.forEach((r,i)=>{
      const f=(.55*t+.5*i)%1;
      r.position.set(x,.443+.001*i,z);
      r.scale.set(.25+f*.4,.21+f*.38,1);
      r.visible=f<.92;
    });
  }
  function build(s){
    const tub=basin(s),otter=M.otterArt.build();
    tub.position.set(-4.6,0,7.6);
    put(s,otter,[-4.6,.31,7.6]);
    otter.userData.h=.81;
    return {tub,otter};
  }
  // 먼저 몸통을 돌리고 머리가 시선을 따라간다. 멀리서는 헤엄, 세수, 돌 놀이, 낮잠.
  function forelegs(u){
    if(!u.arms)u.arms=[-1,1].map(side=>({
      obj:put(u.b,SPH(1,'#83472c'),[0,0,0]),
      root:new T.Vector3(side*.142,.105,.26),
      axis:new T.Vector3(0,1,0),dir:new T.Vector3()
    }));
    u.arms.forEach(({obj,root,axis,dir},i)=>{
      const wrist=u.paws[i].position;
      obj.position.copy(root).lerp(wrist,.5);
      dir.subVectors(wrist,root);
      obj.scale.set(.071,.5*dir.length()+.051,.073);
      obj.quaternion.setFromUnitVectors(axis,dir.normalize());
    });
  }
  function pose(o,mode,dt,t,age,look=0,pet=0){
    const u=o.userData, nap=mode==='nap', swim=mode==='swim', stone=mode==='stone';
    const pitch=nap?-.09:swim?-.18:stone?-.68:-.94;
    u.b.rotation.set(pitch,0,nap?-.49:swim?.08*sin(t*4):.04*sin(t*2));
    u.head.rotation.set(nap?-.51:swim?-.15:stone?.56:.62+pet*.13,look,0);
    M.otterArt.animate(u,mode,dt,t,age);
    const k=1-Math.exp(-dt*6);
    u.rest=T.MathUtils.lerp(u.rest||0,nap?1:0,k);
    u.curl=T.MathUtils.lerp(u.curl||0,nap?1:stone?.6:0,k);
    u.tail.rotation.y+=u.curl*1.37;
    u.tip.rotation.y+=u.curl*1.45;
    u.head.rotation.y-=u.rest*.82;
    u.head.rotation.z+=(1-u.rest)*pet*.26*sin(t*6);
    u.eyes.forEach(e=>e.scale.y*=1-.91*Math.max(u.rest,pet));
    if(stone)u.tail.rotation.x+=.94;
  }
  function tick(o,tub,dt,t,hero){
    const u=o.userData,age=u.age=((u.age||0)+dt)%25;
    const dx=hero.x-tub.position.x,dz=hero.z-tub.position.z;
    const near=Math.hypot(dx,dz)<3.4;
    const mode=u.greeting>0?'sit':age<6?'swim':age<10?'groom':age<14?'stone':age<19&&!near?'nap':'sit';
    const swim=mode==='swim', angle=age*pi/3, k=1-Math.exp(-dt*3);
    const goal=swim?pi/2-angle:mode==='nap'?1.38:near?Math.atan2(dx,dz):.52*sin(t);
    o.rotation.y+=k*Math.atan2(sin(goal-o.rotation.y),cos(goal-o.rotation.y));
    o.position.lerp(new T.Vector3(tub.position.x+(swim?.3*cos(angle):.03),
      (mode==='nap'?.413:mode==='stone'?.425:.315)+.015*sin(t*2.7),tub.position.z+(swim?.24*sin(angle):0)),k);
    pose(o,mode,dt,t,age-10,.14*sin(t*2));
    forelegs(u);
    ripple(tub,t,o.position.x-tub.position.x,o.position.z-tub.position.z);
  }

  // 햇살이 드는 창, 화분과 나무 벽은 한 장에 그려 둔다.
  function room(c,w,h){
    const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
    const grad=(y,a,b,d)=>{
      const g=c.createLinearGradient(0,y,0,y+d);
      g.addColorStop(0,a);g.addColorStop(1,b);return g;
    };
    function oval(x,y,a,b,col,r=0){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,r,0,pi*2);c.fill();
    }
    rect(0,0,w,h,grad(0,'#682e23','#ffcc78',360));
    for(let i=0;i<14;i++)rect(100*i,0,4,h,'#361c2c30');
    rect(223,0,884,289,'#6d3826');
    rect(234,0,862,276,grad(0,'#61ceee','#fffee3',215));
    c.save();c.beginPath();c.rect(234,0,862,270);c.clip();
    for(let i=0;i<84;i++){
      const x=220+(i*137)%930,y=192+sin(i*2.3)*42+64*sin(pi*(x-220)/900);
      oval(x,y,40,38,['#a0df80','#d3ed84','#80c871','#72c886'][i%4]);
      oval(x+22,y-19,10,10,'#ffffcd7a');
    }
    c.restore();
    for(const x of [230,430,666,879,1081]){
      rect(x,0,18,280,'#be8051');rect(x+14,0,6,270,'#ffe199');
    }
    rect(206,259,917,26,'#e5a065');rect(204,254,921,9,'#fff5ac');
    for(const [x,y,s] of [[165,347,1.15],[1130,329,.9],[1250,370,1.4],[300,280,.61]]){
      c.save();c.translate(x,y);c.scale(s,s);
      for(let i=0;i<9;i++){
        const a=i*.3-1.25;
        oval(sin(a)*65,-57-76*cos(a),21,78,['#1e725b','#85b940','#458c51','#b5d94d'][i%4],a);
      }
      rect(-46,-82,92,78,grad(-82,'#fff4d6','#b57848',80));oval(0,-82,47,10,'#ffda91');
      c.restore();
    }
    rect(0,346,w,h,grad(346,'#b07645','#ffdb8a',135));
    const sun=c.createRadialGradient(452,128,20,452,128,410);
    sun.addColorStop(0,'#fff8beaa');sun.addColorStop(1,'#ffad3000');rect(0,0,w,h,sun);
    // 작은 캔버스를 다시 확대해서 배경에만 얕은 초점을 준다.
    const sm=document.createElement('canvas');sm.width=200;sm.height=108;
    sm.getContext('2d').drawImage(c.canvas,0,0,200,108);
    c.drawImage(sm,0,0,w,h);
  }
  function waterMap(c,w,h){
    const g=c.createRadialGradient(w*.4,h*.55,10,w*.5,h*.5,w*.52);
    g.addColorStop(0,'#aaffdf');g.addColorStop(.72,'#48d8d3');g.addColorStop(.94,'#158f9a');g.addColorStop(1,'#176678');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<180;i++){
      c.beginPath();c.ellipse((i*137)%w,(i*83)%h,11+i%29,4+i%9,i*.74,0,1.7);
      c.strokeStyle=i%4?'#ffffe736':'#e3ffff87';c.lineWidth=1+i%3;c.stroke();
    }
  }
  function studio(a){
    const {scene,cam,texture,material,flat,ball,group,shadow,sun,ring,own}=a;
    scene.background=texture(1320,713,room);
    scene.add(new T.HemisphereLight('#fcfff9','#ffd3bc',.89));
    sun('#fff1ce',.94,-4,6,4);sun('#fff5b6',1.33,-4,4,-5);sun('#a6f6ff',.52,4,2,1);
    cam.position.set(0,1.93,3.98);cam.lookAt(0,.326,.15);
    cam.fov=32;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const tub=basin(scene);
    tub.position.y=-.438;tub.scale.set(2.35,1,1.52);
    const {water,toy}=tub.userData;
    water.material=material('#a8dbd9',{map:texture(512,512,waterMap),roughness:.53});
    toy.scale.set(.72,1.65,1.09);
    const o=put(scene,M.otterArt.build(),[0,-.08,-.12],1.25);
    const u=o.userData;
    // 얼굴과 등만 짧은 털결과 따뜻한 가장자리 빛을 더한다. 공유 재질은 바꾸지 않는다.
    const fur=own(u.head.children[0].material.clone());
    fur.roughness=.89;
    fur.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 vCoat;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCoat = position;');
      shader.fragmentShader='varying vec3 vCoat;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 grain = fract(floor(vCoat * vec3(265.,122.,238.)) * vec3(.1031,.1030,.0973));
        grain += dot(grain, grain.yzx+33.33);
        diffuseColor.rgb *= .91 + .18*fract((grain.x+grain.y)*grain.z);
      `).replace('#include <output_fragment>',`outgoingLight += vec3(.34,.16,.051)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        #include <output_fragment>`);
    };
    for(const piece of [u.b,u.head])piece.children.find(m=>m.isMesh).material=fur;
    const contact=shadow(scene,0,.009,0,1.51,1.1);
    contact.material.color.set('#13565c');
    const duckShade=shadow(scene,0,.009,0,.7,.46);
    const bubbles=group(scene);
    const glass=material('#d3ffff',{transparent:true,depthWrite:false,opacity:.34,roughness:.1});
    const shine=flat('#f9ffff');
    for(let i=0;i<26;i++){
      const x=(i%2?1:-1)*(1.45+.51*sin(i)),z=.58*cos(i*7),r=.019+.035*(1+sin(i*8));
      ball(bubbles,glass,x,.036,z,r);ball(bubbles,shine,x-.36*r,.036+.68*r,z+.42*r,r*.21);
    }
    // 물장구 하나마다 독립적인 파문과 포물선. 정해 둔 수만 돌려 쓴다.
    const splashes=Array.from({length:4},()=>{
      const p=group(scene),glint=flat('#edffff',{transparent:true,depthWrite:false});
      p.visible=false;
      const wave=ring(p,glint,0,.017,0,1,.018);wave.rotation.x=-pi/2;
      const drops=Array.from({length:9},(_,i)=>ball(p,i%3?'#87f5ff':glint,0,0,0,.03,.056,.03));
      return {p,wave,drops};
    });
    let next=0;
    function splash(x,z){
      const s=splashes[next++%4];s.time=0;s.p.position.set(x,0,z);s.p.visible=true;
    }
    function frame(dt,t){
      ripple(tub,t,o.position.x/2.35,0);
      contact.position.x=o.position.x;duckShade.position.set(toy.position.x*2.35,.009,toy.position.z*1.52);
      for(const s of splashes){
        if(!s.p.visible)continue;
        const f=(s.time+=dt)/.72;
        if(f>=1){s.p.visible=false;continue}
        s.wave.scale.setScalar(.05+.44*f);s.wave.material.opacity=1-f;
        s.drops.forEach((m,i)=>{
          const k=f*(1.06+.17*(i%3)),r=k*.42;
          m.position.set(r*sin(i*2.4),k*(1-k)*(1.2+i%4*.29),r*cos(i*2.4));
          m.visible=k<1;
          m.rotation.z=-.49*sin(i*2.4);
        });
      }
    }
    return {o,splash,frame};
  }

  // 조개를 덮을 때 빛깔과 글자가 사라진다. 위치를 놓친 아이만 뜻과 글자를 차례로 볼 수 있다.
  const words=[['水','물 수'],['山','메 산'],['木','나무 목'],['月','달 월'],['日','날 일'],['土','흙 토'],['火','불 화']];
  const stages=[
    {size:4,turns:4,beat:.84},
    {size:4,turns:5,beat:.72},
    {size:5,turns:6,beat:.64},
    {size:5,turns:8,beat:.57}
  ];
  // 이웃한 두 쌍이 동시에 바뀌거나, 나란한 세 개가 한 칸씩 돌아간다.
  // 배열은 각 조개의 도착 자리다. 두 자리 건너갈 때는 위로 띄운다.
  const exchanges={
    4:[[1,0,3,2],[1,2,0,3],[2,0,1,3],[0,2,3,1],[0,3,1,2]],
    5:[[1,0,3,2,4],[1,0,2,4,3],[0,2,1,4,3],
       [1,2,0,3,4],[2,0,1,3,4],[0,2,3,1,4],[0,3,1,2,4],[0,1,3,4,2],[0,1,4,2,3]]
  };
  function shuffle({size,turns},answer){
    const path=[Array.from({length:size},(_,i)=>i)];
    let idle=0,paired=false;
    for(let turn=0;turn<turns;turn++){
      const from=path[turn],previous=path[turn-1],slot=from[answer];
      const choices=exchanges[size].filter(move=>{
        // 돌이 든 조개는 첫 번째부터 움직이고 연속으로 쉬지 않는다.
        if(move[slot]===slot&&(!turn||previous[answer]===slot||idle>=Math.floor(turns/3)))return false;
        if(!paired&&turn===turns-1&&move.some((v,i)=>Math.abs(v-i)===2))return false;
        return !previous||from.some((v,i)=>move[v]!==previous[i]);
      });
      const step=choices[Math.floor(Math.random()*choices.length)];
      if(step[slot]===slot)idle++;
      if(step.every((v,i)=>Math.abs(v-i)<2))paired=true;
      path.push(from.map(v=>step[v]));
    }
    return path;
  }
  function tray(a){
    const {scene,ball,flat,texture,plane,group,material,shadow}=a;
    const p=group(scene,0,.06,.755);
    const stone=group(p,0,0,0);
    ball(stone,material('#009498',{roughness:.13}),0,.08,0,.151,.119,.138);
    ball(stone,'#8ae5ec',0,.105,0,.154,.02,.138).rotation.z=-.18;
    ball(stone,'#e9ffff',-.05,.164,.077,.034);
    const labels=words.map(([ch])=>flat('white',{map:texture(144,144,c=>{
      c.fillStyle='#fffadf';c.beginPath();c.arc(72,72,69,0,pi*2);c.fill();
      c.strokeStyle='#be7136';c.lineWidth=6;c.stroke();
      c.font='bold 94px "Noto Serif KR",serif';c.fillStyle='#3e2230';c.textAlign='center';c.textBaseline='middle';
      c.fillText(ch,72,78);
    }),transparent:true,depthWrite:false}));
    const pearl=new T.Color('#ffd3a1');
    const cups=['#f48775','#84cfc8','#c09ae7','#efb743','#88b4fb'].map((col,i)=>{
      const shell=group(p,0,0,0),shade=shadow(p,0,-.044,0,.95,.62);
      const paint=material(col),color=paint.color.clone();
      ball(shell,paint,0,.027,0,.346,.121,.263);
      for(let j=-4;j<=4;j++){
        const angle=.285*j;
        const ridge=ball(shell,paint,.194*sin(angle),.081+.065*cos(angle),0,.086,.173,.195);
        ridge.rotation.z=-angle;
      }
      ball(shell,'#ffe6ac',0,.003,0,.332,.049,.274);
      const letter=plane(shell,labels[i],0,.189,.214,.322,.322,-.48);
      const jewel=ball(shell,'#ffab35',0,.172,.184,.072,.069,.036);
      return {shell,letter,shade,jewel,paint,color};
    });
    p.visible=false;
    let answer,selected,chars,path,tempo,showHint,size,scale;
    const x=i=>(i-(size-1)/2)*.88;
    function start(level,replay){
      p.visible=true;selected=-1;showHint=false;
      const stage=stages[level];
      size=stage.size;
      scale=size===4?.86:.71;
      p.scale.setScalar(scale);
      if(!replay){
        answer=Math.floor(Math.random()*size);
        path=shuffle(stage,answer);
        // 매번 글자와 색의 조합도 바뀐다.
        const deck=words.map((_,i)=>i);
        chars=Array.from({length:size},()=>deck.splice(Math.floor(Math.random()*deck.length),1)[0]);
        cups.forEach(({letter,shell,shade},i)=>{
          shell.visible=shade.visible=i<size;
          if(i<size)letter.material=labels[chars[i]];
        });
      }
      tempo=stage.beat*(replay?1.35:1);
      stone.position.x=x(answer);
      draw(0,0);
    }
    function draw(age,dt){
      const progress=Math.max(0,age-1.77)/tempo;
      const turn=Math.min(path.length-2,Math.floor(progress));
      const from=path[turn],to=path[turn+1];
      const f=clamp((progress-turn)/.94),eased=.5-.5*cos(pi*f);
      // 같은 순간에 교차하는 두 쌍도 각각 위아래로 비껴간다.
      const flying=from.findIndex((slot,i)=>Math.abs(to[i]-slot)===2);
      const reveal=showHint||selected>=0;
      const closed=reveal?0:clamp((age-1.06)/.49);
      stone.visible=age<1.66||selected===answer;
      if(selected===answer)stone.position.x=x(to[answer]);
      cups.forEach(({shell,shade,letter,jewel,paint,color},i)=>{
        if(i>=size)return;
        const shift=to[i]-from[i];
        const arc=shift?sin(pi*f):0;
        // 두 조개가 교차할 때는 한 조개만 높이 띄우고, 회전 때는 가장 멀리 가는 조개가 위로 지나간다.
        const high=flying<0?shift===1:i===flying;
        const lift=i===selected?.44:i===answer?.43*(1-clamp((age-1.12)/.5)):0;
        paint.color.lerpColors(color,pearl,closed);
        letter.visible=closed<1;letter.scale.setScalar(1-closed);
        jewel.visible=closed>0;jewel.scale.set(.072*closed,.069*closed,.036*closed);
        shell.position.x=x(from[i])+(x(to[i])-x(from[i]))*eased;
        shell.position.z=(high?-.36:.22)*arc;
        shell.position.y=arc*(high?.37:.015)+(reveal?
          T.MathUtils.lerp(shell.position.y,lift,1-Math.exp(-dt*13)):lift);
        shell.rotation.z=-Math.sign(shift)*arc*.17;
        shade.position.set(shell.position.x,-.042,shell.position.z);
      });
      return progress>=path.length-1;
    }
    function select(slot){selected=path[path.length-1].indexOf(slot);return selected===answer}
    function slotAt(px,py){
      // 실제 렌더링 위치 중 가장 가까운 조개로 판정한다. 작은 화면에서도 세로로 넉넉하게 받는다.
      let nearest=-1,distance=1;
      for(let i=0;i<size;i++){
        const [cx,cy]=a.project(a.vec(x(i)*scale,p.position.y+.16*scale,p.position.z+.12*scale));
        const d=Math.hypot((px-cx)/(120*scale),(py-cy)/75);
        if(d<distance){nearest=i;distance=d}
      }
      return nearest;
    }
    return {p,start,draw,select,slotAt,reveal:()=>{showHint=true},hint:()=>words[chars[answer]],letter:()=>words[chars[selected]]};
  }

  function visit({stage:a,cv,g,find,hold,listen,point,message,btn},result){
    const {o,splash,frame}=studio(a),u=o.userData,game=tray(a);
    const talk=find('header span'),petButton=find('[data-pat]'),waterButton=find('[data-water]');
    const hearts=document.createElement('div');
    hearts.className='guestHearts';hearts.setAttribute('aria-hidden','true');
    cv.parentElement.appendChild(hearts);
    let clock=0,since=0,shuffleAt=0,lastPat=-2,look=0,pet=0,side=0,strike=0,drag=false;
    let level=0,hints=0,replayed=false;
    let mode='free',notes=[],echo=0,next=0,nap=0,joy=0;
    const state=s=>{mode=cv.dataset.state=s;since=clock};
    function say(sub,hint,action='조약돌 찾기'){
      talk.textContent=sub;message(hint,action);
    }
    function love(){
      joy=1;result.played=true;
      hearts.replaceChildren();
      for(let i=0;i<5;i++){
        const h=document.createElement('i');h.textContent='♥';
        h.style.left=(i%2?67+i*3:31-i*3)+'%';h.style.animationDelay=i*.12+'s';hearts.appendChild(h);
      }
    }
    function clear(){
      game.p.visible=false;notes=[];echo=0;side=strike=nap=look=pet=0;
      u.greeting=0;state('free');
    }
    function pat(){
      if(clock-lastPat<.095)return;
      if(mode!=='nap')clear();
      lastPat=clock;state('nap');pet=1;
      nap++;love();g.AU.play('leaf');
      say(nap>=3?'새근새근…':nap===2?'한 번 더!':'눈이 스르르 감겨요',nap>=3?'톡 누르면 다시 일어나요':'머리를 쓰다듬어 재워 줘요');
    }
    function wake(){
      clear();u.greeting=2.2;
      say('잘 잤어!','머리나 물을 만져 봐요');
    }
    function water(){
      clear();state('listen');say('어디를 칠까?','물 위를 세 번 톡톡톡!');
    }
    function tapWater(x,z){
      if(mode==='echo')return;
      if(mode!=='listen')water();
      const time=clock-since;
      const last=notes[notes.length-1];
      if(last&&time-last.time<.10)return;
      notes.push({x,z,time});
      splash(x,z);look=x*.27;g.AU.play('water');
      say('첨벙!  '+notes.length+' / 3','다른 쪽 물도 쳐 봐요');
      if(notes.length===3){
        state('echo');next=.55;echo=0;
        say('이번엔 내 차례!','수달이가 따라 해요');
      }
    }
    const stageName=()=> (level+1)+'단계 · '+stages[level].turns+'번 섞기';
    function hideStone(replay=false){
      clear();hints=0;replayed=replay;
      game.start(level,replay);shuffleAt=clock;state('hide');g.AU.play('click');
      say(stageName(),replay?'같은 길로 천천히 다시 볼게요':'돌을 덮은 조개를 따라가요','다시 보기');
    }
    function stoneButton(){
      if(mode==='choose'&&hints<2){
        const [ch,word]=game.hint();
        hints++;game.reveal();g.AU.play('click');
        if(hints===1)say('힌트 · '+word,'어느 글자일까요?','글자 힌트');
        else say(ch+'  '+word,ch+' 조개를 찾아 눌러요','다시 보기');
      }else hideStone(game.p.visible&&mode!=='found');
    }
    function pick(slot){
      if(mode!=='choose')return;
      if(game.select(slot)){
        const [ch,word]=game.hint();
        const stars=hints?'★':replayed?'★★':'★★★';
        const last=level===stages.length-1;
        const perfect=!hints&&!replayed;
        state('found');love();u.greeting=2.2;g.AU.play('learn');
        const feedback=perfect?(last?'마지막 단계 성공!':'한 번에 찾았다!'):'한 번에 찾으면 별 세 개!';
        say(ch+'  '+word,stars+'  '+feedback,perfect&&!last?'다음 단계':'한 번 더');
        if(perfect&&!last)level++;
      }else{
        const [ch,word]=game.letter();
        state('retry');g.AU.play('click');
        say(ch+'  '+word,'여긴 비었네. 다시 보여 줄게!','다시 보기');
      }
    }
    function touch(xy){
      if(!xy)return;
      const [x,y]=xy;
      if(game.p.visible){
        if(mode==='choose'){
          const slot=game.slotAt(x,y);
          if(slot!==-1)pick(slot);
        }
        return;
      }
      if(mode==='nap'&&nap>=3){wake();return}
      const [hx,hy]=a.project(u.head.getWorldPosition(a.vec()));
      if(mode!=='listen'&&mode!=='echo'&&Math.hypot(x-hx,y-hy)<114){
        drag=true;pat();return;
      }
      const p=a.onPlane(x,y);
      if(!p)return;
      const scale=Math.max(1,Math.hypot(p.x/1.76,p.z/.98));
      tapWater(p.x/scale,p.z/scale);
    }
    hold(cv,touch,()=>{drag=false});
    listen(window,'keydown',e=>{
      if(mode!=='choose'||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
      const digit=/^(?:Digit|Numpad)([1-5])$/.exec(e.code);
      if(digit&&Number(digit[1])<=stages[level].size)pick(Number(digit[1])-1);
    });
    listen(cv,'pointermove',e=>{
      if(clock-lastPat<.32||!drag||nap>=3||mode!=='nap'||!e.isPrimary)return;
      const [x,y]=point(e),[hx,hy]=a.project(u.head.getWorldPosition(a.vec()));
      if(Math.hypot(x-hx,y-hy)<142)pat();
    });
    hold(petButton,()=>mode==='nap'&&nap>=3?wake():pat());
    hold(waterButton,water);hold(btn,stoneButton);
    wake();say('오늘도 놀러 왔어!','머리를 쓰다듬거나 물을 톡 쳐 봐요');
    return {
      reset(){drag=false},
      key(code,down){
        if(!down)return;
        const focus=document.activeElement;
        if((code==='Enter'||code==='Space')&&[btn,petButton,waterButton].includes(focus)){focus.click();return}
        const i=code==='ArrowLeft'?0:code==='ArrowRight'?2:1;
        if(game.p.visible){
          if(mode==='found'){hideStone();return}
          const last=stages[level].size-1;
          pick(i===0?0:i===2?last:Math.round(last/2));
        }else if(code==='Space'||code==='Enter')mode==='nap'&&nap>=3?wake():pat();
        else tapWater(i-1,.67);
      },
      frame(dt,t){
        clock=t;
        const age=t-since,k=1-Math.exp(-dt*6);
        const petText=nap>=3?'깨우기':'토닥토닥';
        if(petButton.textContent!==petText)petButton.textContent=petText;
        if(game.p.visible){
          const done=game.draw(clock-shuffleAt,dt);
          if(mode==='hide'&&done){
            state('choose');
            say(stageName(),'파란 돌은 어디 있을까요?','힌트');
          }else if(mode==='retry'&&age>1.12)hideStone(true);
        }
        if(mode==='echo'&&age>=next){
          if(echo===3){
            state('cheer');love();u.greeting=2.2;
            say('우리 제법 잘 맞는데?','다시 물을 치면 따라 할게!');
          }else{
            const n=notes[echo++];
            look=n.x*.28;strike=1;side=n.x<0?-1:1;
            splash(n.x,n.z);splash(side*.35,.42);
            g.AU.play('water');
            next=age+(echo===3?.65:Math.max(.36,Math.min(.98,notes[echo].time-n.time)));
          }
        }
        const sleeping=nap>=3,active=mode==='echo'||mode==='listen';
        pet+=k*((sleeping||mode==='nap'&&age<.55?1:0)-pet);
        const action=sleeping?'nap':mode==='free'&&age%13>10?'groom':'sit';
        const bounce=Math.max(0,sin(joy*2*pi))*.06;
        o.rotation.y+=k*((sleeping?.94:look*.42)-o.rotation.y);
        o.position.lerp(a.vec(active?look*.75:sleeping?-.22:0,
          (sleeping?.026:-.204)+bounce+.017*sin(t*2.38)-strike*.07,game.p.visible?-.3:-.12),k);
        pose(o,action,dt,t,age,look,pet);
        if(strike>0){
          const hand=u.paws[side<0?0:1];
          hand.position.x+=side*.12*strike;
          hand.position.y-=.17*strike;hand.position.z-=.113*strike;
          u.head.rotation.z+=side*.15*strike;
        }
        forelegs(u);
        joy=Math.max(0,joy-dt*1.5);strike=Math.max(0,strike-dt*3.4);
        frame(dt,t);
      }
    };
  }
  async function play(demo=false){
    const g=GAME_API,E=g.E;
    if(E.playingMini||(!demo&&(!g.S.otter?.home||g.S.area!=='home')))return false;
    const frozen=E.frozen,result={played:false};
    E.frozen=true;E.vx=E.vz=0;E.stick=E.target=null;E.keys={};
    try{
      await PLAY.open({kind:'otterVisit',title:'수달이랑 놀자',sub:'',three:true,
        controls:'<button type="button" data-pat>토닥토닥</button><button type="button" data-water>물장구</button>',
        action:'조약돌 찾기',cancel:null},api=>visit(api,result));
      return !demo&&result.played;
    }finally{E.keys={};E.frozen=frozen||g.depth>0}
  }
  window.OTTER_HOUSE={build,tick,play};
})();

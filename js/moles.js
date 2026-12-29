// 캐치팡팡 · 땅속 광산의 두더지 장난감
(() => {
  const T=THREE,M=MODELS,{put,mat,geo,batchDollParts:batch}=M;
  const {clamp,ease}=PLAY;
  const difficulties=[
    {title:'천천히',interval:1.18,stay:1.72,minStay:1.06,max:2,between:[2,5]},
    {title:'보통',interval:.94,stay:1.23,minStay:.83,max:2,between:[2,4]},
    {title:'도전',interval:.68,stay:.97,minStay:.67,max:3,between:[1,3]}
  ];
  const duration=25, dailyMax=6;

  // 한 마리씩 몇 번 나온 뒤 두 마리가 같은 프레임에 올라온다.
  // 빈자리가 부족하면 추첨을 반복하지 않고 둘 다 나올 수 있을 때까지 기다린다.
  function rhythm(level,lap=1){
    // 만점 다음 판은 조금 더 빠르게. 오래 이어 가도 아이가 반응할 시간은 남긴다.
    const boost=1-Math.pow(.71,lap-1);
    const range=(a,b)=>a+(b-a)*Math.random();
    const roll=(a,b)=>Math.floor(range(a,b+1));
    let singles=roll(2,3),crown=roll(4,6),previous=[],quick=false;
    let untilBrief=roll(1,2);
    return (holes,run)=>{
      const pair=singles===0, n=pair?2:1;
      const up=holes.filter(h=>h.up);
      if(up.length+n>level.max)return null;
      const pool=holes.filter(h=>!h.up&&!previous.includes(h.i));
      const pace=(1-.20*run/duration)*(1-.27*boost);
      const stay=level.stay*(1-.16*run/duration)*(1-.17*boost);
      const batch=[];
      const royalFree=!up.some(h=>h.royal);
      let brief=false;
      for(let j=0;j<n;j++){
        const [hole]=pool.splice(roll(0,pool.length-1),1);
        const royal=--crown<=0&&royalFree;
        if(royal)crown=roll(4,6);
        // 일반 두더지 사이에 짧게 나오는 한 마리를 섞되 첫 등장과 왕관은 보호한다.
        if(!pair&&!royal){
          brief=untilBrief===0;
          untilBrief=brief?roll(1,3):untilBrief-1;
        }
        // 쌍은 한 손으로도 두 번 칠 수 있게 늦게 내려가는 쪽을 둔다.
        const seconds=pair?stay*range(.94,1.10)+.12+j*.19:
          stay*(brief?range(.62,.76):range(.82,1.12));
        const floor=level.minStay+(pair?.18+j*.15:0);
        batch.push({hole,royal,seconds:Math.max(floor,seconds)+(royal?.12:0)});
      }
      previous=batch.map(b=>b.hole.i);
      singles=pair?roll(...level.between):singles-1;
      // 짧은 간격을 연달아 내지 않고, 두 마리를 친 뒤에는 한 박자 쉰다.
      const fast=!pair&&!brief&&!quick&&Math.random()<.36;
      const gap=pair?range(1.38,1.78):fast?range(.5,.74):range(.9,1.38);
      quick=fast;
      return {batch,delay:level.interval*gap*pace};
    };
  }

  const slots=Array.from({length:9},(_,i)=>({x:(i%3-1)*2.86,z:(Math.floor(i/3)-1)*2.04+.26}));
  const oval=(p,c,x,y,z,w,h=w,d=w)=>put(p,new T.Mesh(geo('mole-egg',()=>new T.SphereGeometry(1,14,10)),mat(c)),[x,y,z],[w,h,d]);
  const box=(p,c,x,y,z,w,h,d)=>put(p,M.BOX(w,h,d,c),[x,y,z]);
  const ink='#24192a',cream='#ffe1a5',gold='#ffb91e',red='#ec4137',teal='#057573';

  // 움직이는 눈과 앞발은 몸과 분리한다. 일반·왕관 두 종류의 기하를 모든 구멍에서 공유한다.
  function toy(parent,royal){
    const root=put(parent,new T.Group()), face=put(root,new T.Group());
    face.rotation.x=-.66;
    const fur=royal?'#dc7327':'#734037';
    batch(face,'burrow-fur-'+royal,p=>{
      oval(p,fur,0,-.14,-.14,.53,.67,.44);
      oval(p,cream,0,-.28,.22,.38,.42,.16);
      for(const k of [-1,1]){
        oval(p,fur,k*.46,.19,.01,.154,.16,.11);
        oval(p,'#fa8d72',k*.47,.19,.076,.111,.105,.064);
      }
      oval(p,fur,0,.075,.015,.586,.494,.477);
      oval(p,cream,0,-.052,.38,.363,.22,.188);
      for(const k of [-1,1]){
        oval(p,'#ff8b66',k*.373,-.014,.36,.095,.05,.046);
        oval(p,'#fdf5dd',k*.05,-.225,.515,.052,.088,.04);
        for(let i=0;i<2;i++)oval(p,'#a96849',k*(.159+.055*i),-.08+.041*i,.543-i*.021,.016);
      }
      oval(p,ink,0,-.133,.55,.105,.051,.025);
      oval(p,'#eb4963',0,.008,.582,.148,.092,.085);
      oval(p,'#ffdcd0',-.042,.045,.65,.043,.016,.014);
      if(royal){
        put(p,M.CYL(.352,.316,.203,gold),[0,.547,0]);
        for(let j=0;j<7;j++){
          const a=j*2*Math.PI/7,x=Math.sin(a)*.276,z=Math.cos(a)*.276;
          put(p,M.CONE(.138,.31,gold),[x,.729,z]);
          oval(p,'#fff094',x,.884,z,.052);
        }
        oval(p,red,0,.572,.348,.081,.083,.045);
      }else{
        oval(p,'#ff9517',0,.397,-.03,.52,.294,.5);
        oval(p,'#ffbf2a',0,.389,.06,.582,.083,.56);
        oval(p,'#ffc348',0,.519,.023,.117,.19,.454);
        oval(p,'#344456',0,.497,.478,.173,.166,.075);
        oval(p,'#fff5c7',0,.505,.532,.12,.12,.047);
      }
    });
    const eyes=put(face,new T.Group(),[0,.151,.445]);
    batch(eyes,'burrow-eyes',p=>{
      for(const k of [-1,1]){
        oval(p,ink,k*.221,0,0,.067,.094,.043);
        oval(p,'#ffffff',k*.221-.019,.03,.044,.022);
      }
    });
    const paws=[-1,1].map(k=>{
      const paw=put(face,new T.Group(),[k*.425,-.249,.38]);
      batch(paw,'burrow-glove',p=>{
        oval(p,'#c7774d',0,0,0,.153,.144,.125);
        for(let j=-1;j<=1;j++)oval(p,cream,j*.077,-.069,.085,.044,.097,.045);
      });
      return paw;
    });
    return {root,face,eyes,paws};
  }

  function cabinet(){
    const g=new T.Group();
    batch(g,'burrow-cab',p=>{
      box(p,ink,0,.14,0,1.48,.24,1.34);
      box(p,red,0,.75,0,1.43,1.17,1.3);
      box(p,ink,0,.72,.655,.58,.75,.05);
      box(p,gold,0,.89,.698,.29,.11,.044);
      box(p,gold,0,1.29,0,1.56,.24,1.43);
      box(p,teal,0,1.41,0,1.51,.144,1.38);
      box(p,ink,0,1.91,-.598,1.51,1.2,.21);
      box(p,red,0,2.39,-.49,1.6,.57,.24);
      box(p,gold,0,2.68,-.5,1.63,.085,.26);
      for(const side of [-1,1]){
        box(p,gold,side*.619,.711,.644,.068,1.04,.068);
        for(let j=0;j<4;j++)oval(p,'#fff9b6',side*.68,1.59+.145*j,-.464,.056);
      }
      for(const x of [-.452,0,.452])for(const z of [-.31,.166,.54])
        put(p,M.CYL(.164,.187,.048,ink),[x,1.485,z]);
    });
    const sign=M.textTex('두더지 잡기',{w:512,h:144,size:87,font:'Jua,sans-serif',weight:400,bg:'#253458',color:'#fff6aa'});
    put(g,new T.Mesh(geo('mole-board',()=>new T.PlaneGeometry(1.44,.4)),mat('#ffffff',{map:sign,emissiveMap:sign,emissive:'#ffffff',emissiveIntensity:.46})),[0,2.39,-.364]);
    const doll=toy(g,true).root;
    doll.scale.setScalar(.49);
    g.userData.anim=t=>doll.position.set(0,1.672+.112*Math.sin(t*2.5),-.02);
    g.userData.box=[1.52,1.4];
    const hit=put(g,M.SBOX(1.52,2.58,1.37,'#fff',{transparent:true,opacity:0,depthWrite:false}),[0,1.34,0]);
    hit.name='burrow-cabinet';
    return g;
  }
  ENGINE.E.sceneHooks.push((scene,area)=>{
    if(area.id!=='arcade')return;
    const en=ENGINE.E.ents.find(e=>e.id==='moles');
    if(en)en.tapLabel=scene.getObjectByName('burrow-cabinet');
  });

  // 나무 테두리와 잔디가 깔린 장난감 상판. 원형으로 오려 낸 곳 아래에 두더지와 통을 둔다.
  function playfield(stage){
    const {scene,cam,group,material,flat,plane,texture,own,vec}=stage;
    cam.fov=8;
    cam.position.set(0,41,33);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    scene.add(new T.HemisphereLight(0xffeddf,0x92708f,.73));
    stage.sun('#fff2ce',1.1,-4,7,2);
    stage.sun('#afe7ff',.56,4,3,-5);
    scene.background=new T.Color('#1b1941');
    const w=12.16,d=7.47;
    const map=texture(1440,884,(c,X,Y)=>{
      c.scale(X/w,Y/d);c.translate(w/2,d/2);
      c.fillStyle=PLAY.grad(c,-d/2,d,'#0a7265','#35a36c','#59b448','#0a6e5f');
      c.fillRect(-w/2,-d/2,w,d);
      for(const s of slots){
        const light=c.createRadialGradient(s.x,s.z,0,s.x,s.z,1.54);
        light.addColorStop(0,'#124134');light.addColorStop(.65,'#154f46aa');light.addColorStop(.88,'#edfa7e21');light.addColorStop(1,'#daff9700');
        c.fillStyle=light;c.fillRect(s.x-1.54,s.z-1.54,3.08,3.08);
      }
      let seed=141;
      const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
      for(let i=0;i<4500;i++){
        const x=(rnd()-.5)*w,z=(rnd()-.5)*d;
        PLAY.ellipse(c,x,z,.011,.018+.047*rnd(),i%2?'#d1ff8059':'#06463438',rnd()*1.6-.8);
      }
      for(const s of slots){
        c.globalCompositeOperation='destination-out';
        PLAY.ellipse(c,s.x,s.z,.829,.829,'#000');
      }
    });
    plane(scene,material('#fff',{map,alphaTest:.52,roughness:.92}),0,0,0,w,d,-Math.PI/2);
    const housing=group(scene);
    batch(housing,'burrow-housing',p=>{
      box(p,'#351d37',0,-2.23,0,13.55,.64,8.75);
      for(const k of [-1,1]){
        box(p,'#bb593d',6.32*k,-.08,0,.62,.62,8.29);
        box(p,gold,6.07*k,.07,0,.1,.21,7.7);
        box(p,'#db7741',0,-.13,k*3.97,12.5,.6,.58);
        box(p,gold,0,.07,k*3.69,12.28,.19,.104);
        for(let i=-6;i<=6;i++)oval(p,'#fff09c',k*6.336,.208,i*.524,.133,.078,.133);
      }
    });
    for(const k of [-1,1]){
      const island=group(scene,k*5.1,0,0);
      island.scale.x=k;
      batch(island,'burrow-garden',p=>{
        for(let j=0;j<16;j++){
          const z=-3.33+j*.44,x=.13+.25*Math.sin(j*1.79);
          oval(p,j%3===0?'#197558':'#2f9148',x,.06,z,.513,.208,.439);
          for(let i=-1;i<=1;i++)
            oval(p,i?'#54ae39':'#abda3c',x+i*.125,.226,z,.094,.26+.088*Math.cos(j),.083).rotation.z=-i*.62;
          if(j%3===0){
            for(let i=0;i<5;i++)oval(p,'#fffbd3',x+Math.sin(i*1.257)*.15,.422,z+.134*Math.cos(i*1.257),.106,.073,.119);
            oval(p,'#ffb51e',x,.485,z,.112);
          }
        }
        for(const [x,z,r] of [[-.2,-1.95,.391],[.22,1.77,.306],[-.21,2.17,.246]]){
          oval(p,cream,x,.37,z,r*.535,.4,r*.535);
          oval(p,'#fa4140',x,.598,z,r,.223,r);
          for(let i=0;i<4;i++)oval(p,'#fff5cd',x+r*.55*Math.sin(i*1.57),.776,z+r*.55*Math.cos(i*1.57),r*.18,.049,r*.18);
        }
      });
    }
    const pit=own(new T.CylinderGeometry(.842,.825,1.76,48,1,true));
    const lining=texture(512,128,(c,w,h)=>{
      c.fillStyle=PLAY.grad(c,0,h,'#402333','#974829','#4e2230','#281323','#100e1b','#080811');
      c.fillRect(0,0,w,h);
      for(let x=0;x<w;x+=32){
        c.fillStyle='#20091080';c.fillRect(x,0,3,h);
        c.fillStyle='#ffc17144';c.fillRect(x+3,0,1,h);
      }
    });
    const wall=flat('#fff',{map:lining,side:T.DoubleSide});
    const collar=own(new T.TorusGeometry(.91,.115,10,52));
    const underside=material('#883a1c');
    const cavity=flat('#0e091a');
    const rim=own(new T.TorusGeometry(.861,.082,10,56));
    const amber=material('#eda339',{roughness:.38,metalness:.22}),active=flat('#fff16b');
    const shadowMap=texture(128,128,(c,w,h)=>{
      const dark=c.createRadialGradient(64,64,18,64,64,63);
      dark.addColorStop(0,'#1b0f19');dark.addColorStop(.88,'#1b0f1988');dark.addColorStop(1,'#1b0f1900');
      c.fillStyle=dark;c.fillRect(0,0,w,h);
    });
    const shade=flat('#fff',{map:shadowMap,opacity:.58,transparent:true,depthWrite:false});
    const holes=slots.map((s,i)=>{
      const base=group(scene,s.x,0,s.z);
      stage.mesh(base,pit,wall,[0,-.86,0]);
      stage.mesh(base,collar,underside,[0,-.022,0],1,[-Math.PI/2,0,0]);
      const lip=stage.mesh(base,rim,amber,[0,.067,0],1,[-Math.PI/2,0,0]);
      stage.cylinder(base,cavity,0,-1.39,0,.838,.07);
      const shadow=plane(base,shade,0,.163,.18,1,1,-Math.PI/2);
      const model=toy(base,false);
      const [x,y]=stage.project(vec(s.x,0,s.z));
      return {i,x,y,base,model,lip,amber,active,shadow};
    });
    const king=toy(scene,true);
    // 왕관은 한 번에 하나만 나온다.
    const mallet=group(scene);
    batch(mallet,'burrow-hammer',p=>{
      put(p,M.CYL(.074,.085,1.44,'#ffb32a'),[0,-.736,0]);
      put(p,M.CYL(.105,.099,.485,teal),[0,-1.246,0]);
      put(p,M.CYL(.31,.31,.78,red),[0,0,0],1,[0,0,Math.PI/2]);
      for(const k of [-1,1]){
        put(p,M.CYL(.358,.358,.187,'#ff5450'),[k*.397,0,0],1,[0,0,Math.PI/2]);
        put(p,M.CYL(.333,.333,.059,gold),[k*.262,0,0],1,[0,0,Math.PI/2]);
      }
    });
    mallet.visible=false;
    return {holes,king,mallet};
  }

  function round({g,stage,cv,find,hold,listen,btn,message},demo){
    const {holes,king,mallet}=playfield(stage);
    const board=cv.parentElement, score=find('[data-score]'), time=find('[data-time]');
    const pick=find('[data-speed]'), page=find('.playStage'), bar=find('.moleClock i');
    const hitLayer=document.createElement('div');
    hitLayer.className='burrowHits';
    board.append(hitLayer);
    // 3D 구멍 위치를 화면 좌표로 바꾼다. 화면 비율과 해상도가 달라져도 누르는 자리는 같다.
    const mark=(el,h)=>{el.style.left=h.x/10+'%';el.style.top=(h.y-16)/5.4+'%';};
    for(const h of holes){
      const el=document.createElement('button');
      el.type='button';el.className='moleSlot';el.dataset.slot=h.i+1;
      el.setAttribute('aria-label',(h.i+1)+'번 구멍');
      mark(el,h);hitLayer.append(el);h.button=el;
      hold(el,()=>strike(h));
    }
    const card=document.createElement('aside');card.className='burrowCard';card.hidden=true;
    page.append(card);
    let mode='ready',speed=0,run=0,left=duration,next=0,wave,count=0,hammerAge=1,whack;
    let points=0,hits=0,shown=0,chain=0,longest=0,clock=0;
    // 난이도별 연속 도전은 이 기계에서 노는 동안만 유지한다.
    const laps=difficulties.map(()=>1);
    let finishedSpeed=-1,perfect=false;
    const best=demo?{}:{...g.S.moles?.best};
    const guide=document.createElement('span');
    guide.className='burrowGuide';
    guide.textContent=demo?'무료 체험 · 저장 안 함':'무료 · 5마리마다 동전 1개';
    page.append(guide);
    function state(value){
      mode=value;guide.hidden=value!=='ready';cv.dataset.state=value;page.dataset.mode=value;
      pick.hidden=!['ready','result'].includes(value);
      card.hidden=true;
      for(const h of holes)h.button.disabled=value!=='playing';
    }
    function hud(){
      score.textContent=points+'점';
      time.textContent=Math.ceil(left)+'초';
      bar.style.transform='scaleX('+left/duration+')';
      bar.classList.toggle('urgent',left<=5);
    }
    function pace(){
      pick.textContent=difficulties[speed].title+'  ›';
      pick.setAttribute('aria-label','난이도 바꾸기 · '+difficulties[speed].title);
      if(mode==='ready')message('두더지를 톡! 왕관은 2배 · 최고 '+(best[speed]||0)+'점','시작');
      else if(mode==='result'){
        const same=finishedSpeed===speed;
        const hint=!same?difficulties[speed].title:perfect?'조금 더 빨라져요':'모두 잡으면 다음 판!';
        message('최고 '+(best[speed]||0)+'점 · '+hint,laps[speed]+'판 '+(same&&!perfect?'재도전':'시작'));
      }
    }
    function rise(h,royal,seconds){
      Object.assign(h,{royal,age:0,seconds,hit:false,out:0,up:true});
      if(royal)h.base.add(king.root);
    }
    function animate(h,dt){
      h.model.root.visible=h.up&&!h.royal;
      h.shadow.visible=h.up;
      if(!h.up)return;
      if(h.royal)king.root.visible=true;
      h.age+=dt;
      if(h.hit)h.out+=dt;
      const model=h.royal?king:h.model;
      const progress=mode==='ready'?1:Math.min(ease(clamp(h.age/.17)),
        h.hit?1-ease(clamp(h.out/.17)):ease(clamp((h.seconds-h.age)/.22)));
      const alive=progress>.2 && !h.hit;
      if(alive!==h.live){
        h.live=alive;
        h.button.dataset.up=alive?(h.royal?'gold':'normal'):'';
        h.button.setAttribute('aria-label',(h.i+1)+'번 '+(alive?h.royal?'왕관 두더지':'두더지':'구멍'));
      }
      const wobble=clock*3.4+h.i*2.7;
      model.root.position.set(0,-1.06+progress*(1.5+.055*Math.sin(wobble)),.095);
      h.shadow.scale.set(1.87*progress,1.43*progress,1);
      model.root.rotation.y=Math.sin(wobble*.61)*.22;
      model.face.rotation.z=.089*Math.cos(wobble)+(h.hit?.26:0);
      model.eyes.scale.y=h.hit||Math.sin(wobble*.63)>.996?.09:1;
      model.paws.forEach((p,i)=>p.position.y=-.232+.069*Math.cos(wobble+Math.PI*i));
      h.lip.material=alive&&h.royal?h.active:h.amber;
      if((h.hit&&h.out>=.17)||(!h.hit&&h.age>=h.seconds)){
        h.up=model.root.visible=false;
        if(!h.hit&&mode==='playing'){chain=0;runningHint();}
      }
    }
    function clear(){
      for(const h of holes){
        h.up=h.live=h.model.root.visible=h.shadow.visible=false;
        h.button.dataset.up='';h.lip.material=h.amber;
        h.button.setAttribute('aria-label',(h.i+1)+'번 구멍');
      }
      king.root.visible=mallet.visible=false;
      hammerAge=1;
      for(const node of hitLayer.querySelectorAll('i'))node.remove();
    }
    function spray(h,points){
      const el=document.createElement('i');
      el.className='molePop';
      el.textContent=points?'+'+points:'퐁';
      if(points>=20)el.classList.add('double');
      mark(el,h);hitLayer.append(el);
      el.onanimationend=()=>el.remove();
      if(hitLayer.childElementCount>18)hitLayer.querySelector('i')?.remove();
    }
    function strike(h){
      if(mode!=='playing'||(h.hit&&h.up))return;
      hammerAge=0;whack=h;
      if(!h.live){chain=0;g.AU.play('click');spray(h,0);runningHint();return;}
      h.hit=true;
      hits++;chain++;longest=Math.max(chain,longest);
      const value=(h.royal?20:10)+(chain%5===0?10:0);
      points+=value;
      g.AU.play(h.royal?'crit':'hit');
      spray(h,value);hud();runningHint();
    }
    function runningHint(){
      const combo=chain>1?' · '+chain+'연속!':'';
      message(laps[speed]+'판 · '+hits+'/'+shown+'마리'+combo+' · 모두 잡으면 다음 판!','멈춤');
    }
    function spawn(){
      const group=wave(holes,run);
      if(!group)return;
      for(const {hole,royal,seconds} of group.batch)rise(hole,royal,seconds);
      shown+=group.batch.length;
      runningHint();
      next=group.delay;
    }
    function start(){
      clear();state('countdown');
      points=hits=shown=chain=longest=run=0;left=duration;next=0;
      wave=rhythm(difficulties[speed],laps[speed]);
      count=2.2;hud();message(laps[speed]+'판 · 모두 잡으면 다음 판!','멈춤');
      g.AU.play('click');
    }
    function pause(){
      if(mode!=='playing'&&mode!=='countdown')return;
      state('pause');card.classList.remove('counting');card.textContent='잠깐 쉬어요';card.hidden=false;
      message('남은 시간은 그대로예요','계속하기');
    }
    function end(){
      clear();state('result');
      const lap=laps[speed];
      finishedSpeed=speed;
      perfect=shown>0&&hits===shown;
      if(perfect)laps[speed]++;
      const record=points>(best[speed]||0);
      best[speed]=Math.max(points,best[speed]||0);
      let note='무료 체험 · 기록은 저장되지 않아요';
      if(!demo){
        const s=g.S,day=s.day||1;
        const used=s.moles?.day===day?s.moles.paid||0:0;
        const coins=Math.max(0,Math.min(3,Math.floor(hits/5),dailyMax-used));
        s.moles={day,best,paid:used+coins};
        s.coins=(s.coins||0)+coins;
        g.save();g.updateHud();
        note=coins?'동전 +'+coins+'개 · 오늘 '+(dailyMax-used-coins)+'개 더 가능':
          used>=dailyMax?'오늘 동전은 다 모았어요!':'5마리부터 동전을 받아요';
      }
      card.innerHTML=`<small>${difficulties[speed].title} · ${lap}판 ${perfect?'만점!':record?'새 기록!':'끝'}</small><b>${points}점</b>
        <span>${hits}/${shown}마리 · 최고 ${longest}연속</span><strong>${note}</strong>`;
      card.hidden=false;pace();
      g.AU.play(perfect||record?'level':'click');
    }
    function action(){
      if(mode==='ready'||mode==='result')start();
      else if(mode==='pause'){state('countdown');count=1.2;runningHint();}
      else pause();
    }
    function change(){
      if(!pick.hidden){speed=(speed+1)%difficulties.length;pace();g.AU.play('click');}
    }
    pick.onclick=change;btn.onclick=action;
    listen(window,'keydown',e=>{
      if(e.repeat)return;
      if(/^Digit[1-9]$/.test(e.code))strike(holes[Number(e.code.slice(-1))-1]);
      if(/^Numpad[1-9]$/.test(e.code)){
        const i=Number(e.code.slice(-1))-1;
        strike(holes[(2-Math.floor(i/3))*3+i%3]);
      }
    });
    state('ready');clear();pace();hud();
    for(const i of [0,4,8])rise(holes[i],i===4,Infinity);
    return {
      reset:pause,
      key(code,down){
        if(!down)return;
        if(code==='ArrowLeft'||code==='ArrowRight')change();
        if(code==='Space'||code==='Enter'){
          const focused=document.activeElement;
          if(focused===pick)change();
          else if(focused?.dataset.slot && mode==='playing')strike(holes[Number(focused.dataset.slot)-1]);
          else action();
        }
      },
      frame(dt){
        if(mode==='pause'||mode==='result')return;
        clock+=dt;
        if(mode==='countdown'){
          count-=dt;
          card.classList.add('counting');card.hidden=false;card.textContent=count>1.2?'2':count>.28?'1':'시작!';
          if(count>0)return;
          card.classList.remove('counting');state('playing');runningHint();
        }
        if(mode==='playing'){
          run+=dt;left=Math.max(0,duration-run);hud();
          if(left<=0){end();return;}
          next-=dt;
          // 마지막 두 마리도 모두 칠 수 있도록 종료 직전에는 새 두더지를 내지 않는다.
          if(next<=0&&left>Math.min(1.36,difficulties[speed].stay+.08))spawn();
        }
        for(const h of holes)animate(h,dt);
        if(hammerAge<.28){
          hammerAge+=dt;
          const a=clamp(hammerAge/.28),k=whack.i%3===2?-1:1;
          const strike=1-Math.abs(a-.22)/.78;
          mallet.visible=a<1;
          mallet.position.set(whack.base.position.x+k*(.36+.41*(1-strike)),.64+1.64*(1-strike),whack.base.position.z+.1);
          mallet.rotation.set(-.65,0,k*(.63+.47*(1-strike)));
          mallet.scale.setScalar(1-ease(clamp((a-.62)/.38)));
        }
      }
    };
  }

  async function open(demo=false){
    const g=GAME_API,E=g.E;
    if(E.playingMini || (!demo && (E.frozen || g.S.area!=='arcade')))return;
    const frozen=E.frozen;
    E.frozen=true;E.vx=E.vz=0;E.stick=E.target=null;E.keys={};
    try{
      await PLAY.open({kind:'burrow',title:'두더지 잡기',three:true,
        sub:'<b data-score></b><b data-time></b><em class="moleClock"><i></i></em>',
        controls:'<button type="button" data-speed></button>',action:'시작',cancel:null},api=>round(api,demo));
    }finally{E.keys={};E.frozen=frozen||g.depth>0;}
  }
  window.MOLES={cabinet,open};
  window.SPOT_FN=Object.assign(window.SPOT_FN||{},{moles:()=>open()});
})();

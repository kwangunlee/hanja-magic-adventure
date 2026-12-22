// 주 경로 밖에 있는 작은 복구 놀이. 틀려도 비용이 없고, 지역마다 한 번만 보상한다.
(() => {
  const {E}=ENGINE,T=THREE,M=MODELS,{put}=M;
  const sites={
    fire:['멈춘 쇠망치','모루에 쇳덩이가 있어. 망치를 내리칠 힘을 보태 줄래?','力','大一',
      '#bd663e','#ffb633',[[-23,0],[-22,3],[-18,6],[-12,6],[-9,2],[-9,0]],[-16,6]],
    river:['목마른 연꽃','잎이 바싹 말랐어. 뿌리에 무엇을 줄까?','水','火力',
      '#659880','#4dddda',[[-24,6],[-24,8],[-22,10],[-17,10],[-14,8],[-13,6]],[-20,9.7]],
    forest:['돌고 도는 도깨비불','빙글빙글 너무 어지러워! 장난을 멈춰 줘.','止','水力',
      '#54785b','#c1fc6b',[[-19,0],[-17,-4],[-14,-6],[-10,-6],[-10,-3],[-13,-3]],[-13,-4.6]],
    mountain:['흩어진 돌탑','돌을 쌓아 봉우리가 셋인 산을 만들어 볼까?','山','土木',
      '#ae815f','#ffd177',[[-8,0],[-7,-3],[-3,-5],[0,-3],[4,-6],[6,-3],[6,0]],[-3,-5]],
    sky:['잠든 바람개비','날개가 꿈쩍도 안 해. 무엇이 불어야 돌아갈까?','風','山土',
      '#9386d6','#a4ecff',[[-26,0],[-26,3],[-23,6],[-19,6],[-16,3],[-19,1],[-21,4]],[-20,5]],
    castle:['빛을 잃은 등불','그림자가 길을 삼켰어. 등불에 무엇을 채울까?','光','止力',
      '#704774','#ffafcf',[[-31,0],[-31,4],[-28,4],[-28,7],[-24,7],[-24,4],[-21,4],[-21,0]],[-26,7]]
  };
  const extend={};
  const flag=id=>'detour_'+id;
  for(const [id,[title,,,,col,,pts,[x,z]]] of Object.entries(sites)){
    extend[id]={paths:[{pts,col,w:1.63,y:.029}],spots:[{id:flag(id),type:'restore',label:title+' 살펴보기',x,z,r:2.5}]};
  }
  GAME_PACKS.push({id:'byways',version:1,extend});
  let tick=null;
  E.sceneHooks.push((scene,a,s)=>{
    tick=null;
    if(!sites[a.id])return;
    const [title,,ch,,,color]=sites[a.id],en=E.ents.find(e=>e.id===flag(a.id));
    const g=put(scene,new T.Group(),[en.x,0,en.z]);en.obj=g;
    const box=(p,c,x,y,z,w,h,d)=>put(p,M.BOX(w,h,d,c),[x,y,z]);
    const ball=(p,c,x,y,z,w,h,d)=>put(p,M.SPH(1,c),[x,y,z],[w,h,d]);
    const brass='#d48b42',wood='#6c3826',dark='#43324a';
    put(g,M.CYL(1.5,1.64,.22,wood),[0,.11,0]);
    put(g,M.CYL(1.43,1.48,.14,brass),[0,.26,0]);
    put(g,M.CYL(1.33,1.34,.075,dark),[0,.35,0]);
    for(let i=0;i<12;i++)ball(g,color,Math.sin(i*Math.PI/6)*1.45,.345,Math.cos(i*Math.PI/6)*1.45,.071,.064,.071);
    const label=put(g,WORLD.sprite(ch,{s:1.08,stroke:13,size:159,color:'#fff5be',strokeColor:dark,font:'"Noto Serif KR",serif'}),[0,3,0]);
    const ready=()=>s.flags[en.id];
    const hub=put(g,new T.Group(),[0,.38,0]);
    let animate;
    if(a.id==='fire'){
      box(hub,brass,0,.32,0,1.19,.61,.68);box(hub,dark,0,.66,0,1.39,.13,.8);
      const hammer=put(hub,new T.Group(),[-1,.94,0]);
      box(hammer,wood,.54,0,0,1.46,.13,.13);box(hammer,'#8c94aa',1.08,.12,0,.45,.74,.49);
      const iron=box(hub,color,.13,.78,0,.87,.12,.35);
      animate=(k,t)=>{hammer.rotation.z=1.1-k*(.65+.45*Math.cos(4*t));iron.visible=k>.2};
    }else if(a.id==='river'){
      ball(hub,'#5aac62',0,.071,0,1.26,.13,1.23);
      const flower=put(hub,new T.Group(),[0,.21,0]);
      ball(flower,'#ffce43',0,.33,0,.39,.3,.39);
      const petals=[];
      for(let i=0;i<11;i++){
        const axis=put(flower,new T.Group(),[0,0,0],1,[0,i*2.4,0]);
        petals.push(ball(axis,i%2?'#ff6385':'#ffe1dc',0,.54,.34,.27,.57,.21));
      }
      animate=(k,t)=>petals.forEach((p,i)=>{p.rotation.x=k*(i%2?1.15:.68);p.position.z=.27+k*(i%2?.49:.26);p.position.y=.57-k*.22+.04*Math.sin(t+i)});
    }else if(a.id==='forest'){
      const lights=put(hub,new T.Group(),[0,.49,0]);
      for(let i=0;i<3;i++){
        const orb=put(lights,new T.Group(),[.86*Math.sin(i*2.094),.42,.86*Math.cos(i*2.094)]);
        ball(orb,color,0,0,0,.39,.41,.39);put(orb,M.CONE(.31,.71,color),[0,.45,0]);
        for(const x of [-1,1])ball(orb,dark,x*.14,0,.34,.045,.067,.04);
      }
      animate=(k,t,dt)=>{lights.rotation.y+=dt*2.59*(1-k);lights.position.y=.51+.14*Math.sin(t*3)};
    }else if(a.id==='mountain'){
      const rocks=[];
      for(let i=-1;i<=1;i++)for(let j=0;j<(i===0?4:2);j++){
        const stone=put(hub,M.ROCK(.52,j%2?'#e2ae69':'#a78b81'),[i*.73,0,0],[.84-.08*j,.52,.78]);
        rocks.push({stone,j});
      }
      animate=k=>rocks.forEach(({stone,j})=>{stone.position.y=.22+j*.415*k;stone.position.z=(1-k)*(.4*j-.6)});
    }else if(a.id==='sky'){
      box(hub,wood,0,.89,0,.14,1.78,.14);
      const rotor=put(hub,new T.Group(),[0,1.32,.19]);
      for(let j=0;j<4;j++){
        const blade=put(rotor,new T.Group(),[0,0,0],1,[0,0,j*Math.PI/2]);
        put(blade,M.CONE(.37,1.1,[color,'#ffd04b','#f4767c','#5fd08a'][j]),[.19,.53,0],[1,1,.21],[0,0,Math.PI-.29]);
      }
      ball(rotor,brass,0,0,.13,.18,.18,.14);
      animate=(k,t,dt)=>rotor.rotation.z-=k*dt*3;
    }else{
      for(const y of [.19,1.63])box(hub,brass,0,y,0,1.56,.18,1.56);
      for(const x of [-.6,.6])for(const z of [-.6,.6])box(hub,wood,x,.95,z,.12,1.46,.12);
      const m=put(hub,M.SPH(.55,color,M.GLOW('#ff9562',1.2)),[0,.87,0]);
      animate=(k,t)=>m.scale.setScalar(k*(1+.067*Math.sin(t*4)));
    }
    let amount=ready()?1:0;
    tick=(dt,t)=>{
      const active=!!ready();en.hidden=active;
      label.visible=!active;label.position.y=3.25+.15*Math.sin(t*2);
      amount=Math.min(1,amount+(active?dt*1.6:0));
      animate(amount,t,dt);
    };
    en.hidden=!!ready();en.data.label=title+' 살펴보기';
    tick(0,0);
  });
  E.ticks.push((dt,t)=>tick?.(dt,t));
  SPOT_FN.restore=async en=>{
    const g=GAME_API,s=g.S;
    if(E.frozen||s.flags[en.id])return;
    E.frozen=true;E.target=null;E.vx=E.vz=0;
    try{
      const [title,question,ch,others]=sites[E.area.id],choices=[...others];
      choices.splice((title.length+question.length)%3,0,ch);
      let hint='';
      for(;;){
        const v=await g.ask(`<h2>${title}</h2><p>${question}</p><p class="note">${hint}</p>`,
          [...choices.map(c=>({t:c+' '+DATA.HANJA[c].hun+' '+DATA.HANJA[c].eum,v:c})),{t:'나중에',v:''}]);
        if(!v)return;
        if(v===ch)break;
        if(/autotest/.test(location.search))return;
        hint='다시 골라 볼까? '+DATA.HANJA[ch].hun+' '+DATA.HANJA[ch].eum+' 자를 찾아봐.';
      }
      s.flags[en.id]=1;s.coins=(s.coins||0)+1;en.hidden=true;
      g.AU.play('leaf');g.save();g.updateHud();
      const p=ENGINE.toScreen(en.obj,1.3);
      g.FX.sparkle(p.x,p.y,'#ffdf58');g.floatText(p.x,p.y,'동전 +1');
    }finally{E.frozen=!!g.depth}
  };
  window.Byways={record:s=>{
    const list=Object.keys(sites).filter(id=>s.flags[flag(id)]);
    return list.length?`<p class="note">샛길에서 되찾은 글자 ${list.length}/6 · ${list.map(id=>sites[id][2]).join(' ')}</p>`:'';
  }};
})();

// 콩이와 밤나무산으로. 채집 기록은 가방을 비우거나 도중에 귀가해도 남는다.
(() => {
  const M=MODELS,T=THREE,E=ENGINE.E;
  function eligible(s){
    return s.flags.p_done&&s.flags.got_net&&s.flags.got_bag&&
      (s.flags.caught_bug||Object.keys(s.caught||{}).some(k=>k.startsWith('b:')&&s.caught[k]>0));
  }
  function oak(){
    const g=new T.Group();
    M.batchDollParts(g,'oak-97',r=>{
      const {put,CYL,SPH}=M;
      put(r,CYL(.34,.68,4.8,'#70412c'),[0,2.4,0]);
      for(let i=0;i<12;i++){
        const a=i*2.4,x=Math.sin(a),z=Math.cos(a);
        put(r,CYL(.086,.17,2.8,i%2?'#955434':'#593525'),[x*.44,1.4,z*.44],1,[z*-.11,0,x*.11]);
        if(i<6)put(r,CYL(.124,.26,2.62,'#714631'),[x*.82,3.18,z*.82],1,[z*.84,0,-x*.84]);
        put(r,SPH(1.28,['#6f962e','#88b532','#477438','#91b444'][i%4]),[x*1.48,4+i*.17,z*1.46],[1.13,.77,1.1]);
      }
      for(let i=0;i<6;i++)put(r,SPH(.095,'#ffc038'),[.22*Math.cos(i*1.5),.72+i*.19,.582],[1,1.5,1]);
      for(let i=0;i<11;i++)put(r,SPH(.37,i%2?'#6c972d':'#508249'),[Math.sin(i*2.41)*.85,.11,Math.cos(i*2.41)*.83],[1,.61,.9]);
    });
    g.userData.r=.73;g.userData.tall=5.5;
    return g;
  }
  const slope=.215;
  const route=[[-11,36],[-10,31],[-5,24],[7,19],[12,15],[9,11],[0,8],[-12,4],[-14,-1],[-8,-6],[7,-10],[13,-15],[8,-21],[-4,-25],[-5,-29],[2,-33]];
  const spurs=[[[-5,24],[-13,22],[-18,17],[-13,11],[0,8]],[[9,11],[18,7],[18,-3],[7,-10]],[[-8,-6],[-18,-12],[-14,-21],[-4,-25]]];
  // 흔적은 지도에 미리 표시하지 않는다. 같은 등반 중에는 위치와 종류가 유지된다.
  const traces=[
    ['ladybug',-6,26,'풀잎에 작은 빨간 점이 보여!','풀잎 살피기'],
    ['whitebf',6,20,'꽃잎 같은 흰 날개가 팔랑여.','들꽃 살피기'],
    ['beetle',11,12,'수액이 반짝여. 뿔이 보이니?','수액 자국 살피기'],
    ['beetle_f',-16,15,'나무 밑에서 바스락 소리가 나!','나무 밑 살피기'],
    ['dragonfly',-15,1,'물가에 긴 날개가 반짝여!','개울가 살피기'],
    ['stag',-8,-7,'저기 나무껍질 틈에 집게 같은 게 있어.','나무 틈 살피기'],
    ['cicada',17,1,'맴맴! 소리가 어디서 들리지?','나무줄기 살피기'],
    ['flatstag',17,-5,'검고 납작한 등이 보여!','통나무 살피기'],
    ['sawstag',-17,-14,'낙엽 아래에 작은 톱날이 움직여!','낙엽 들추기'],
    ['stag_f',10,-20,'다리에 빨간 무늬가 보여!','수액 자국 살피기'],
    ['tigerbf',-6,-27,'노란 날개에 까만 줄이 보여.','꽃밭 살피기'],
    ['flatstag_f',-15,-21,'검은 등에 가느다란 줄이 보여!','나무뿌리 살피기'],
    ['sawstag_f',12,-14,'짧게 휜 작은 턱이 움직여!','참나무 틈 살피기']
  ];
  const total=traces.length;
  const species=s=>new Set(traces.filter(([id])=>s.flags['oak_'+id]).map(([id])=>id.split('_')[0])).size;
  const pairs=s=>PLAY.beetles.filter(id=>!id.endsWith('_f')&&s.flags['oak_'+id]&&s.flags['oak_'+id+'_f']).length;
  // 추가 어휘는 읽기 카드다. 공식 게임의 배운 글자, 주문, 시험에는 포함하지 않는다.
  const extra={登:['오를','등','7급'],林:['수풀','림','7급'],川:['내','천','7급'],草:['풀','초','7급'],花:['꽃','화','7급'],石:['돌','석','6급']};
  const lessons=[
    [-9,29,'登山','등산','산에 오르는 일이야. 지금 우리가 하고 있지!'],
    [2,19,'草花','풀과 꽃','풀잎 밑에도, 꽃잎 위에도 작은 손님이 있어.'],
    [3,8,'木林','나무와 수풀','나무 木이 두 개 모이면 수풀 林이 돼.'],
    [-12,2,'水川','물과 내','산에서 흘러내리는 물이 모여 작은 내를 이루지.'],
    [9,-12,'土石','흙과 돌','흙길과 돌길에서는 발소리가 어떻게 다를까?'],
    [-2.7,-30.8,'上下','위와 아래','올라온 길을 내려다봐. 아까보다 훨씬 높아졌지?']
  ];
  const theme=()=>({sky:'#aadaef',fog:'#cdeabe',fogNear:21,fogFar:49,ground:'#548b41',sunCol:'#ffdfa5',sun:1.17,hemi:.69,tufts:false,arena:'#b09864',deco:['pine']});
  const trees=traces.filter(([id])=>/stag|beetle|cicada/.test(id)).map(([,x,z])=>['oak97',x,z-1.86]);
  function curve(points){
    const spline=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
    return spline.getPoints((points.length-1)*6).map(v=>[v.x,v.z]);
  }
  const area={
    id:'grove',name:'밤나무산',sub:'콩이와 참나무 숲길 탐험',group:'home',noRide:true,noRain:true,
    w:50,d:76,slope,theme,edge:false,music:'travel',timeK:()=>.14,spawns:{start:[-10,32,Math.PI]},leafCount:11,
    paths:[{pts:curve(route),w:3.16,col:'#bb8952'},...spurs.map(pts=>({pts:curve(pts),w:1.95,col:'#986b3c',y:.025}))],
    props:[...trees,['bench',2.8,-34.45],['rock',6,-34],['rock',-18,-2],['rock',-15,-4],['mushroom',-13,13],['mushroom',16,5],
      ...[[-15,27],[-4,32],[1,23],[-19,23],[1,14],[9,4],[-7,1],[0,-4],[-9,-13],[4,-18],[-21,-20],[12,-28],[15,22],[-12,-31],[15,-9],[-1,-19],[-2,17]].map(([x,z])=>['oak97',x,z])],
    water:[{pts:[[-28,-6],[-21,-3],[-18,1],[-21,6],[-26,9]],w:2.1,col:'#4aa8e0'}],
    spots:s=>[
      {id:'oakBook',type:'studyOak',label:'정상에서 수첩 완성',x:3,z:-32.5,r:3.1},
      ...lessons.map(([x,z,pair],i)=>({id:'word'+i,type:'groveWord',index:i,label:pair+' 표지판 읽기',x,z,free:false,r:2.1})),
      ...traces.map(([id,x,z,hint,label],i)=>({id:'trace'+i,type:'trace',bug:id,x,z,hint,label,r:2.6,free:false}))
    ],
    portals:[{id:'oakExit',to:'gp',x:-11,z:35,label:'놀이터',col:'#ffd160'}],
    onEnter:[{id:'oakFirst',s:'oakFirst'}]
  };
  const quest={id:'oakWalk',title:'숨은 이야기 · 숲의 두 장수',giver:'콩이',req:'oak_invite',steps:[
    {t:'놀이터의 콩이와 밤나무산에 가자',done:'oak_walk',at:{gp:[-49.3,37.6]}},
    {t:'아랫길 수액이 맺힌 참나무에서 장수풍뎅이를 찾자',done:'oak_rhino'},
    {t:'개울 위쪽 숲에서 사슴벌레를 찾자',done:'oak_deer'},
    {t:'정상 벤치에서 콩이와 관찰 수첩을 완성하자',done:'oak_done',at:{grove:[3,-32.5]}}
  ]};
  function objective(s){
    return quest.steps.slice(1).find(step=>!s.flags[step.done])||{t:'다른 갈림길도 탐험해 보자'};
  }
  GAME_PACKS.push({id:'oakWalk',version:1,areas:{grove:area},themes:{grove:theme},props:{oak97:oak},quests:[quest],
    extend:{gp:{spawns:{grove:[-47.7,36.1,Math.PI]}}},
    scripts:{oakFirst:[['say','kong','참나무에 수액이 맺혔어. 바스락 소리가 나는 곳을 살펴봐!','happy'],
      ['say','kong','난 왼쪽 샛길도 궁금해. 두 장수를 만나면 정상에서 수첩을 완성하자!']]}});
  function invite(s){
    if(s.flags.oak_beetle||s.flags.oak_beetle_f)s.flags.oak_rhino=1;
    if(s.flags.oak_stag||s.flags.oak_stag_f)s.flags.oak_deer=1;
    if(!s.flags.oak_invite&&eligible(s))s.flags.oak_invite=1;
  }
  const count=s=>new Set(traces.filter(([id])=>s.flags['oak_'+id]).map(([id])=>id)).size;
  let clues=[];
  const book=document.createElement('button');
  book.id='fieldBook';book.type='button';book.hidden=true;
  document.getElementById('hud').appendChild(book);
  async function pause(action){
    const g=GAME_API;if(E.frozen||g.depth)return;
    E.target=null;E.vx=E.vz=0;E.frozen=true;
    try{return await action(g,g.S)}finally{E.frozen=!!g.depth}
  }
  function word(c){
    const h=DATA.HANJA[c], [hun,sound,grade]=extra[c]||[h.hun,h.eum,DATA.GRADE[c]];
    return `<span><b class="hz">${c}</b> ${hun} ${sound} · ${grade}</span>`;
  }
  async function sign(g,s,i){
    const [,,pair,title,desc]=lessons[i],chars=[...pair];
    s.flags['trailWord'+i]=1;g.save();
    const v=await g.ask(`<h2>${title}</h2><div class="hillWords">${chars.map(word).join('')}</div><p>${desc}</p>`,
      [{t:'계속 걷기',v:''},...chars.filter(c=>!extra[c]).map(c=>({t:c+' 써 보기',v:c,c:'red'}))]);
    if(v)await g.practice(v);
  }
  window.SPOT_FN.groveWord=en=>pause((g,s)=>sign(g,s,en.data.index));
  book.onclick=()=>pause(async(g,s)=>{
    const ids=[...new Set(traces.map(a=>a[0]))];
    const clues=['풀잎','아랫길 들꽃','참나무','왼쪽 샛길','개울','나무 틈','오른쪽 숲','통나무','낙엽길','정상 아래 수액','정상 꽃밭','왼쪽 윗길','오른쪽 오르막'];
    for(;;){
      const m=g.modal(`<div class="mcard hillBook"><h2>관찰 수첩 · ${species(s)}/9종 · 암수 ${pairs(s)}/4쌍</h2>
        <div class="hillGrid">${ids.map((id,i)=>s.flags['oak_'+id]?`<button data-viewbug="${id}"><img src="${g.EN.icon('bug_'+id)}" alt="">${LIFE_DATA.BUGS[id].name}</button>`:`<span>？<small>${clues[i]}</small></span>`).join('')}</div>
        <p>${s.flags.oak_done?'숲의 두 장수 완료! 다른 갈림길도 살펴봐요.':objective(s).t}</p>
        <div class="row">${lessons.map((a,i)=>s.flags['trailWord'+i]?`<button class="btn sm hz" data-word="${i}">${a[2]}</button>`:'').join('')}</div>
        <div class="row"><button class="btn red" data-back>계속 걷기</button><button class="btn" data-home>놀이터로</button></div></div>`);
      const choice=await new Promise(resolve=>m.querySelectorAll('button').forEach(b=>b.onclick=()=>resolve(b.dataset)));
      g.closeModal(m);
      if(choice.viewbug){await PLAY.inspectBug(choice.viewbug);continue}
      if(choice.word!=null){await sign(g,s,+choice.word);continue}
      if(choice.home!=null)await g.enterArea('gp','grove');
      return;
    }
  });
  E.sceneHooks.push((scene,a,s)=>{
    invite(s);clues=[];book.hidden=a.id!=='grove';
    document.getElementById('hud').classList.toggle('onHill',!book.hidden);
    if(book.hidden)return;
    const friend=M.build('kong');friend.name='oakFriend';scene.add(friend);
    E.party.unshift(friend);ENGINE.placeParty();
    const {put,CYL,BOX}=M;
    for(const en of E.ents.filter(e=>e.kind==='spot')){
      const d=en.data;
      if(d.type==='trace'){
        if(s.flags['oak_'+d.bug]&&!s.flags.oak_done){en.hidden=true;continue}
        const o=put(scene,new T.Group(),[en.x,-slope*en.z,en.z]);en.obj=o;
        const bug=M.build('bug_'+d.bug);bug.scale.setScalar(1.7);o.add(bug);
        const spark=put(o,M.CONE(.115,.39,'#ffe568',M.GLOW('#ffbf2d',1)),[0,1.16,0]);
        spark.rotation.z=Math.PI;clues.push({en,bug,spark});
      }else{
        const o=put(scene,new T.Group(),[en.x,-slope*en.z,en.z-.39]);en.obj=o;
        put(o,CYL(.079,.105,1.53,'#6c4122'),[0,.73,0]);
        put(o,BOX(1.91,.86,.16,'#864623'),[0,1.49,0]);
        const label=d.type==='groveWord'?lessons[d.index][2]:'정상';
        put(o,WORLD.label3d(label,{w:256,h:122,wd:1.74,ht:.76,size:78,font:'"Noto Serif KR", serif',weight:700,color:'#fff9cf',bg:'#12554c'}),[0,1.49,.096]);
      }
    }
  });
  E.ticks.push((dt,t)=>{
    if(E.area!==area)return;
    const p=E.hero.position,s=E.S;
    const text='▲ '+Math.max(0,Math.round((35-p.z)*slope))+' m · 수첩 '+count(s)+'/'+total;
    if(book.textContent!==text)book.textContent=text;
    for(const {en,bug,spark} of clues){
      const d=Math.hypot(p.x-en.x,p.z-en.z);
      en.obj.visible=!en.hidden&&d<8.2;
      if(!en.obj.visible)continue;
      if(d<5&&!en.data.discovered&&!E.frozen){
        en.data.discovered=true;
        FAM.barkAt({obj:E.party[0]},en.data.hint);
        GAME_API.AU.play('leaf');
      }
      spark.visible=d<5;spark.position.y=1.3+.18*Math.sin(4*t);
      bug.visible=d<6.1;bug.position.x=.29*Math.sin(t*2);bug.rotation.y=.8*Math.cos(t*2);
      bug.userData.scuttle?.(t*7);M.tick(bug,t,true,{dt});
    }
  });
  window.SPOT_FN.trace=async en=>{
    if(en.hidden||E.frozen)return;
    const g=GAME_API,s=g.S,id=en.data.bug;
    E.frozen=true;E.target=null;E.vx=E.vz=0;
    try{
      const ok=/autotest/.test(location.search)||await PLAY.bug(id,!!en.obj.children[0].userData.flap);
      if(!ok)return;
      for(const entry of clues){
        if(entry.en.data.bug===id){entry.en.hidden=true;entry.en.obj.visible=false}
      }
      await LIFE.give({k:'bug',id});
      if(species(s)===9&&!s.flags.oak_master){s.flags.oak_master=1;g.save();await g.banner('밤나무산 탐험가','곤충 9종을 모두 발견했어요!',2100)}
      if(pairs(s)===4&&!s.flags.oak_pair){s.flags.oak_pair=1;g.save();await g.banner('딱정벌레 관찰왕','네 종류의 암수를 모두 찾았어요!',2100)}
    }finally{E.frozen=!!g.depth}
  };
  async function offer(){
    const g=GAME_API,s=g.S;
    if(!eligible(s)||s.area!=='gp')return false;
    E.frozen=true;
    try{
      const left=Number(!s.flags.oak_rhino)+Number(!s.flags.oak_deer);
      const room=LIFE.BAG_MAX-(s.bag||[]).length;
      const can=room>=Math.max(1,left);
      const go=await g.ask(`<h2>콩이의 초대 · 밤나무산</h2><p>“참나무에 누가 왔는지 같이 보러 갈래?”</p>
        <p class="note">${can?'채집한 곤충 '+(2-left)+'/2 · 언제든 놀이터로 돌아올 수 있어요.':'가방이 가득 차면 관찰 수첩에 기록하고 놓아줘요.'}</p>`,
        [{t:'같이 가자!',v:true,c:'red'},{t:'놀이터 이야기',v:false},{t:'다음에',v:'later'}]);
      if(go!==true)return go==='later';
      s.flags.oak_walk=1;g.save();await g.enterArea('grove','start');return true;
    }finally{E.frozen=!!g.depth}
  }
  const illustrations=()=>['beetle','stag'].map(id=>`<div><img width="100" src="${ENGINE.icon('bug_'+id)}" alt=""><b>${LIFE_DATA.BUGS[id].name}</b></div>`).join('');
  async function study(){
    const g=GAME_API,s=g.S;
    if(!s.flags.oak_rhino||!s.flags.oak_deer)return g.run([['say','kong','아래쪽 참나무랑 개울 위쪽 숲을 더 살펴보자!']]);
    E.frozen=true;
    try{
      if(!s.flags.oak_done){
        let first=true;
        for(;;){
          const answer=await g.ask(`<h2>숲의 두 장수</h2><div class="oakPair">${illustrations()}</div>
            <p>${first?'그림의 수컷 중 긴 큰턱이 한 쌍 있는 친구는 누구일까?':'장수풍뎅이 수컷은 머리에 갈라진 뿔이 있어. 큰턱 한 쌍은 누구에게 있을까?'}</p>`,
            [{t:'사슴벌레',v:1},{t:'장수풍뎅이',v:2},{t:'나중에',v:0}]);
          if(!answer)return;
          if(answer===1)break;
          first=false;
        }
        if(!s.flags.oak_done){s.flags.oak_done=1;s.coins+=3;g.save();g.updateQuest();g.updateHud();g.AU.play('level')}
        await g.banner('숲의 두 장수 · 관찰 수첩 완성','동전 3개를 받았어요!',1550);
      }
      const back=await g.ask(`<h2>콩이와 나의 관찰 수첩</h2><div class="oakPair">${illustrations()}</div>
        <p>수컷 장수풍뎅이는 뿔로, 수컷 사슴벌레는 큰턱으로 힘겨루기를 해요. 둘 다 참나무 수액을 좋아해요.</p>
        <p>산 山 · 나무 木 · 숲에서 만난 곤충은 살펴본 자리에 놓아줘요.</p>`,
        [{t:'놀이터로',v:true,c:'red'},{t:'더 둘러보기',v:false}]);
      if(back)await g.enterArea('gp','grove');
    }finally{E.frozen=!!g.depth}
  }
  window.SPOT_FN.studyOak=study;
  window.GROVE={invite,offer,objective};
})();

// 챕터 2 · 세종시 이야기 축제. 기존 마법 글자·획순과 별도로 네 글자 성어를 모은다.
(() => {
  const G=()=>GAME_API,E=ENGINE.E,A=LAKE_ART,T=THREE,M=MODELS;
  const tales=[
    {id:'sjStump',at:[-9,5],place:'토끼밭',title:'당근은 누가 심지?',name:'수주대토',word:'守株待兔',
      read:['지킬 수','그루 주','기다릴 대','토끼 토'],literal:'그루터기를 지키며 토끼를 기다린다.',
      field:'秋　가을 추 · 가을에 곡식을 거두는 일을 추수라고 해.',answers:['풀이 무성해졌어','당근이 저절로 자랐어','토끼가 줄을 섰어'],
      hint:'토끼가 나타난 건 딱 한 번이야. 그동안 밭에 씨를 뿌린 사람이 있었을까?',
      ending:'풀만 잔뜩 자란 밭에서 토끼 한 마리가 웃었어. “아저씨, 당근은요?” 그제야 농부가 괭이를 들었지.',
      meaning:'한 번 얻은 행운이 또 올 거라 믿고 노력하지 않는 모습이야.',
      quiz:['한 번 찍어 맞혔다고 다음 시험도 공부하지 않는 친구','길에서 동전을 주운 뒤 매일 그 자리만 지키는 아이','한 번 경품을 탔다고 일은 잊고 추첨만 기다리는 어른']},
    {id:'sjWell',at:[9,5],place:'우물 정원',title:'하늘이 이만하다고?',name:'정저지와',word:'井底之蛙',
      read:['우물 정','밑 저','갈 지','개구리 와'],literal:'우물 밑의 개구리. 여기서 之는 ‘~의’라는 뜻이야.',
      field:'天　하늘 천 · 밤하늘의 별을 관찰하는 곳이 천문대야.',answers:['끝없이 펼쳐진 하늘','동그란 하늘 한 조각','우물보다 작은 호수'],
      hint:'두 손으로 동그라미를 만들어 한쪽 눈에 대고 봐. 손을 떼면 무엇이 달라져?',
      ending:'“어? 내 하늘이 어디까지 늘어난 거야?” 거북이가 웃었어. “하늘은 그대로야. 네가 밖으로 나온 거지.”',
      meaning:'자기가 본 좁은 세상이 전부라고 생각하는 모습이야.',
      quiz:['우리 반에서 제일 빠르니 세계에서 가장 빠르다고 믿는 친구','동네에 눈이 안 오니까 세상엔 눈이 없다고 말하는 아이','우리 집 김치만 먹어 보고 모든 김치가 맵다고 하는 친구']},
    {id:'sjBoat',at:[-4.6,-4],place:'호수 나루',title:'칼을 떨어뜨린 뱃사람',name:'각주구검',word:'刻舟求劍',
      read:['새길 각','배 주','구할 구','칼 검'],literal:'배에 표시를 새겨 물에 빠뜨린 칼을 찾는다.',
      field:'旗　기 기 · 우리나라를 나타내는 깃발은 태극기야.',
      ending:'구조대가 빨간 깃발 아래에서 칼을 건졌어. 뱃사람은 머리를 긁적였지. “가위표는 배를 탔는데 칼은 못 탔구나!”',
      meaning:'상황이 달라졌는데도 옛 방법만 고집하는 모습이야.',
      quiz:['정류장이 옮겨졌는데도 옛 안내판만 보고 버스를 기다리는 사람','자리를 바꿨는데도 옛 자리표대로 공책을 나눠 주는 친구','강물이 불어 징검돌이 잠겨도 예전 길로만 가려는 아이']}
  ];
  const monkey={id:'sjNut',at:[5,-4],place:'원숭이 간식집',name:'조삼모사',word:'朝三暮四',
    read:['아침 조','석 삼','저물 모','넉 사'],literal:'아침에 세 개, 저녁에 네 개. 아침밥을 조식이라고 할 때도 朝를 써.',
    ending:'아침에 네 개를 준다고 하자 원숭이들은 폴짝폴짝 신이 났어. 그런데 하루에 받은 도토리는 여전히 일곱 개였지.',
    meaning:'눈앞의 차이만 보고, 전체는 달라지지 않은 걸 알아차리지 못하는 모습이야.',
    quiz:['아침 3개, 저녁 4개인 간식을 아침 4개, 저녁 3개로 바꿨더니 더 받는다고 좋아하는 친구','스티커를 오늘 2장, 내일 3장 대신 오늘 3장, 내일 2장 받으면 더 많다고 믿는 아이','오늘 4쪽, 내일 2쪽 읽을 책을 오늘 2쪽, 내일 4쪽으로 바꾸고 읽을 양이 줄었다고 기뻐하는 친구']};
  const study={id:'sjStudy',at:[4.38,5],place:'한자 놀이터'};
  const stage={id:'sjStage',at:[0,-18.3],place:'수상 무대'};
  const open=s=>!!s.flags.c1done&&!s.night;
  const known=s=>tales.filter(t=>s.flags[t.id]);
  const complete=s=>known(s).length===tales.length;
  const theme=()=>({tufts:false,sky:'#889dba',fog:'#e3bca1',fogNear:22,fogFar:65,ground:'#7f914e',sunCol:'#ffd199',sun:1.32,arena:'#9bd4ca',deco:['reeds','blossom','lamp']});
  const point=(id,x,z,label,type='sjTale')=>({type,id,x,z,label,r:2.65,free:false});
  const park=[
    ['bench',-5,9],['bench',5,9],
    ['sjSolid',-9,3,0,{w:1.64,d:1.64}],['sjSolid',9,3,0,{w:2.2,d:1.78}],
    ['sjSolid',4.38,3,0,{w:2.55,d:1.1}],['sjSolid',5,-5.55,0,{w:2.55,d:1.1}],
    ['sjSolid',4.1,15.5,0,{w:4.7,d:1.54}],['sjSolid',0,-21.64,0,{w:8,d:2.18}],
    ['lamp',-2.9,-4.9],['lamp',2.9,-4.9],['lamp',-3.3,-17.8],['lamp',3.3,-17.8]
  ];
  for(const k of [-1,1]){
    park.push(['lamp',k*12.4,5.2]);
  }
  const sejong={id:'sejong',name:'세종시 · 호수공원',sub:'챕터 2  ·  네 글자의 비밀',group:'city',w:44,d:48,theme,
    edge:false,noRain:true,timeK:()=>.32,music:'village',leafCount:0,
    spawns:{start:[0,12,Math.PI]},props:park,roads:[{pts:[[-25,16],[25,16]],w:5.4}],
    paths:[[[0,14],[0,-6]], [[-12,5],[12,5]], [[-11,5],[-9,-1],[-5,-4],[5,-4],[9,-1],[11,5]],
      [[-11,5],[-9,10],[0,12],[9,10],[11,5]], [[-20,-18.9],[20,-18.9]]].map((pts,i)=>({pts,w:i===0?4.9:3.4,col:i%2?'#b89c79':'#c9b18a',y:.019+i*.004})),
    water:[{pts:[[-45,-11.7],[45,-11.7]],w:10.6,bank:'#b7ce91',col:'#309ec1'}],
    bridges:[{x:0,z:-11.7,len:12.5,w:5}],
    spots:[point('sjReturn',4.1,12,'관평동으로 돌아가기','exit'),...[...tales,monkey,study,stage].map(t=>point(t.id,...t.at,t.place+' 살펴보기'))]};
  SJ_CITY_ART.expand(sejong);
  Object.assign(sejong.spots[0],{to:'gp',spawn:'sejong'});
  GAME_PACKS.push({id:'sejong',version:1,areas:{sejong},themes:{sejong:theme},names:{sjCloud:['먹구름 단장']},
    props:{sjSolid:o=>{const v=new T.Group();v.userData.box=[o.w,o.d];return v}},
    extend:{gp:{spawns:{sejong:[39.5,-2.8,Math.PI]},spots:s=>open(s)?[point('sjBus',39.5,-1.45,'챕터 2 · 세종시 버스','sjBus')]:[]}}});
  DATA.ENEMIES.sjCloud={name:'먹구름 단장',el:'水',hp:136,atk:7,xp:34,boss:true,fly:true,lines:['뒷이야기는 안 돼!','내가 결말을 지킬 거야!']};
  function destination(s){
    if(!s.flags.sjWon)return tales.find(t=>!s.flags[t.id])||stage;
    return !s.flags.sjNut?monkey:stage;
  }
  function guide(t){
    const ent=entity(t.id);
    if(!ent||E.area.id!=='sejong')return;
    G().S.sjLead=t.id;G().updateQuest();
    E.target={x:ent.x,z:ent.z,ent,guide:true};
  }
  function objective(s){
    const side=SJ_CITY.active(s),n=SJ_CITY.friends(s).length;
    if(side)return {t:side.friend.name+' · '+side.place+'에서 만나자',at:{sejong:side.at}};
    if(SJ_CITY.ready(s))return {t:'답장 여덟 통을 수상 무대로 가져가자',at:{sejong:stage.at}};
    if(s.flags.sjWon&&s.flags.sjNut&&n<8)return {t:'여덟 통의 답장 '+n+'/8 · 탐험 지도에서 친구 찾기',at:{}};
    const target=destination(s);
    return {t:s.flags.sjWon?(target===monkey?'보너스 도장 · 원숭이 간식집에 가 보자':
      s.sjQuizDay===(s.day||1)?'축제 성공! 자유 탐험 · 나가기로 귀환':'수상 무대 · 오늘의 이야기 풀기'):target===stage?'다리를 건너 수상 무대에 올라가자':'이야기 '+known(s).length+'/3 · '+target.place+'에 가 보자',
      at:{sejong:s.flags.sjWon&&s.flags.sjNut&&s.sjQuizDay===(s.day||1)?null:target.at}};
  }
  const entity=id=>E.ents.find(e=>e.id===id&&e.kind==='spot');
  let lamps=[];
  const stamps=s=>[...tales,monkey].filter(t=>s.flags[t.id]);
  function illuminate(s){
    for(const {t,badge,halo} of lamps){
      const lit=t===stage?s.flags.sjWon:s.flags[t.id];
      badge.material.color.set(lit?'#fff27e':'#ffffff');
      halo.material.color.set(lit?'#fff08b':'#90fbff');
    }
  }
  E.sceneHooks.push((scene,area,s)=>{
    lamps=[];
    if(area.id==='gp'&&entity('sjBus')){
      const b=A.bus(scene,39.5,.52,false);
      A.text(b,'세종시 버스',0,2.77,0,3.55);
      entity('sjBus').obj=b;
    }
    if(area.id!=='sejong')return;
    const exit=E.exitSpot=entity('sjReturn');
    exit.obj=A.bus(scene,4.1,15.5,true);
    A.text(exit.obj,'관평동 버스',0,2.81,0,3.6);
    SJ_CITY_ART.install(scene,s);A.festival(scene);SJ_SCENES.park(scene);
    const stump=A.group(scene,-9,.05,3),well=A.group(scene,9,.06,3),boat=A.group(scene,-5,0,-8.3);
    const rabbit=A.grove(stump),frog=A.well(well);SJ_PIER.hull(boat);
    const band=A.group(scene,0,0,-21.6);A.hall(band);
    const papers=tales.map((_,i)=>{
      const paper=A.group(band,2.25*(i-1),i===1?3.55:2.98,.1);
      M.put(paper,M.BOX(.8,.98,.09,'#ffb043'),[0,0,0]);
      M.put(paper,M.BOX(.69,.85,.1,'#fff2ba'),[0,0,.02]);
      for(const y of [.19,.04,-.11])M.put(paper,M.BOX(.43,.046,.03,'#95422b'),[0,y,.086]);
      M.put(paper,M.BOX(.117,.117,.03,'#cb4133'),[.17,-.28,.086]);
      return paper;
    });
    const boss=A.cloud();M.put(band,boss,[0,.62,.85],1.4);
    const wave=[];
    for(let i=0;i<14;i++){
      const k=i%2?-1:1,h=i%3===1?'#fff19a':i%3===2?'#ec857c':'#7eeeda';
      const o=M.put(scene,M.CYL(.18,.28,.39,h,M.GLOW(h,.35),8),[k*(3.85+i*.81),.31,-12.5+Math.sin(i)*1.15]);
      M.put(o,M.CYL(.2,.2,.07,'#553c33'),[0,.22,0]);wave.push(o);
    }
    A.stall(scene,5,-5.55,true);
    A.stall(scene,4.38,3,false);
    for(const t of [...tales,monkey,study,stage]){
      const [x,z]=t.at,en=entity(t.id);
      const halo=new T.Mesh(M.geo('sj-line',()=>new T.RingGeometry(.91,1.03,48)),new T.MeshBasicMaterial({color:'#90fbff',side:T.DoubleSide}));
      halo.rotation.x=-Math.PI/2;halo.position.set(x,.09,z);scene.add(halo);
      const badge=A.text(scene,t.place,x,t===stage?2.24:3.52,z-1.5,3.35);
      en.obj=badge;en.tapLabel=badge;lamps.push({t,badge,halo});
    }
    illuminate(s);
    const timer=A.group(scene);
    timer.userData.anim=(t,dt)=>{
      const h=E.hero.position;
      for(const {badge,t} of lamps){
        const dist=Math.hypot(t.at[0]-h.x,t.at[1]-h.z);
        badge.visible=!E.camLook?.ticket&&dist>2.65 && dist<16;
      }
      if(A.reduce)t=1;
      papers.forEach((paper,i)=>{
        paper.visible=!!s.flags[tales[i].id];paper.rotation.z=.13*Math.sin(t*1.52+i);
        paper.position.y=(i===1?3.74:3.13)+.12*Math.sin(t*1.72+i);
      });
      rabbit(t);frog(t);
      boat.position.set(-6+1.7*Math.sin(t*.48),.06+.08*Math.sin(t*1.9),-8.72);
      boat.rotation.z=.06*Math.sin(t*1.5);boat.rotation.y=.14*Math.cos(t*.48);
      M.setMood(boss,s.flags.sjEncore||s.flags.sjSeatFinal?'happy':s.flags.sjWon?'normal':'sad');
      boss.position.y=.84+.14*Math.sin(t*1.65);boss.rotation.y=.28*Math.sin(t);
      wave.forEach((o,i)=>{o.position.y=.33+.058*Math.sin(t*2+i);o.rotation.z=.11*Math.sin(t+i)});
    };
    E.tick.push(timer);timer.userData.anim(0,0);
  });

  // 고사 속의 선택 → 결말 → 뜻 → 일상에서 그 말이 어울리는 곳.
  function panel(title,html,buttons,extra=''){
    const g=G();
    return new Promise(resolve=>{
      const m=g.modal(`<section class="sjPaper ${extra}" role="dialog" aria-label="${title}">
        <div class="sjTop"><span>세종  ·  이야기 축제</span><button type="button" data-sj="close">닫기</button></div>
        <h2>${title}</h2>${html}<footer>${buttons.map(([id,text])=>`<button type="button" data-sj="${id}">${text}</button>`).join('')}</footer></section>`);
      const unbind=SJ_FIRST.on()?SJ_FIRST.listen(m.querySelector('.sjTop'),()=>[title,...Array.from(m.querySelectorAll('p,.skIntro,footer button'),el=>el.innerText)].join('. ')):null;
      m.onclick=e=>{
        const btn=e.target.closest('[data-sj]');if(!btn)return;
        unbind?.();
        g.AU.play('click');g.closeModal(m);resolve(btn.dataset.sj);
      };
    });
  }
  function glyphs(t){
    return '<div class="sjGlyphs">'+[...t.word].map((ch,i)=>`<div><b>${ch}</b>${t.read[i]}</div>`).join('')+'</div>';
  }
  const list=arr=>{
    const a=arr.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    return a;
  };
  const scraps=[
    '종이 뒤에 단장의 낙서가 있어. “오늘도 객석이 꽉 찼다!”',
    '눈물 자국 아래에 적혀 있어. “그런데 끝이라고 말하면…”',
    '세 장을 잇자 마지막 줄이 보여. “다들 집에 가 버리잖아.”'
  ];
  async function detail(t,first,result){
    const s=G().S,n=known(s).length,next=destination(s);
    if(!first&&SJ_FIRST.on())return SJ_FIRST.page(t.name,SJ_FIRST.ribbon(t),[['play','이야기 다시 보기'],['ok','돌아가기']]);
    if(!first)return panel(t.name,glyphs(t)+'<p>'+t.literal+'</p><p class="sjNote">'+t.meaning+'</p>'+SJ_NEWS.gloss(t),
      [['play','이야기 다시 보기'],['ok','돌아가기']]);
    const line=scraps[n-1];
    const name='결말 '+n+'/3 · 동전 +3';
    const go=await panel(t.name+' · '+name,glyphs(t)+'<p class="sjNote">'+t.meaning+'</p>'+
      '<p>'+result+'</p><p class="sjScrap">'+line+'</p>',[['guide',next.place+'까지 걷기'],['ok','직접 갈게']],'sjPrize');
    if(go==='guide')guide(next);
  }
  async function story(t){
    const first=!G().S.flags[t.id];
    if(!first&&await detail(t,false)!=='play')return;
    if(!await (t.id==='sjBoat'?SJ_PIER.show():SJ_SCENES.story(t)))return;
    if(SJ_FIRST.on())return finishLittle(t,first);
    return SJ_SCENES.stage(t.id,()=>readTale(t,first));
  }
  async function readTale(t,first){
    const g=G(),s=g.S;
    if(await panel(t.name,glyphs(t)+'<p>'+t.literal+'</p><p class="sjLine sjField">'+t.field+'</p>',[['meaning','이 말의 뜻은?']])!=='meaning')return;
    const choices=list(tales.map(u=>[u.id,u.meaning]));
    let clue=t.ending;
    while(true){
      const id=await panel(t.name+'의 뜻 찾기',`<p class="sjLine">${clue}</p>`,choices,'sjChoices');
      if(id==='close')return;
      if(id===t.id)break;
      choices.splice(choices.findIndex(c=>c[0]===id),1);
      clue='그건 '+tales.find(u=>u.id===id).place+' 이야기야. '+t.literal;
    }
    if(first){
      const result=await SJ_CITY.resolve(t);
      if(!result)return;
      s.flags[t.id]=1;s.coins=(s.coins||0)+3;
      illuminate(s);g.save();g.updateHud();g.updateQuest();
      g.AU.play('learn');
      if(!A.reduce)g.FX.burst(innerWidth*.32,innerHeight*.4,'#ffd572');
      await detail(t,true,result);
    }else await panel('맞았어! '+t.name,glyphs(t)+'<p>'+t.meaning+'</p>',[['ok','돌아가기']]);
  }
  async function finishLittle(t,first){
    const g=G(),s=g.S;
    if(!await SJ_FIRST.use(t)||!first)return;
    if(s.flags[t.id])return;
    s.flags[t.id]=1;s.coins=(s.coins||0)+3;
    illuminate(s);g.save();g.updateHud();g.updateQuest();g.AU.play('learn');
    const next=destination(s);
    const msg=t===monkey?'도토리는 모두 일곱 개야.':scraps[known(s).length-1];
    if(await SJ_FIRST.page(t.name+' · 동전 +3',SJ_FIRST.ribbon(t)+'<p>'+msg+'</p>',[['go',next.place+' 가기'],['close','직접 갈게']])==='go')guide(next);
  }
  async function acornTale(){
    const first=!G().S.flags.sjNut;
    if(!first&&await detail(monkey,false)!=='play')return;
    if(!await SJ_SCENES.story(monkey))return;
    if(SJ_FIRST.on())return finishLittle(monkey,first);
    return SJ_SCENES.stage(monkey.id,()=>compareNuts(first));
  }
  async function compareNuts(first){
    const g=G(),s=g.S;
    const opts=list([['same','그대로 7개'],['more','하나 늘어 8개'],['less','하나 줄었어']]);
    let msg='“우와! 이제 더 많이 먹을 수 있어!” 원숭이들이 신났어. 하루에 먹는 도토리는?';
    while(true){
      const id=await panel('3 + 4 → 4 + 3',`<p>${msg}</p>`,opts);
      if(id==='close')return;
      if(id==='same')break;
      msg='아침 하나가 늘면서 저녁 하나가 줄었어. 두 바구니를 더해 봐.';
      opts.splice(opts.findIndex(c=>c[0]===id),1);
    }
    const result=first?await SJ_CITY.resolve(monkey):monkey.ending;
    if(!result)return;
    if(first){s.flags.sjNut=1;s.coins=(s.coins||0)+3;g.save();illuminate(s);g.updateHud()}
    g.AU.play('learn');
    await panel('조삼모사'+(first?' · 동전 +3':''),glyphs(monkey)+`<p>${result}</p><p class="sjNote">${monkey.meaning}</p>`,[['ok','공원으로']]);
  }
  async function daily(){
    const g=G(),s=g.S,day=s.day||1,round=Number.isSafeInteger(s.sjRound)&&s.sjRound>=0?s.sjRound:0;
    const pool=s.flags.sjNut?[...tales,monkey]:tales;
    const t=pool[round%pool.length],example=t.quiz[Math.floor(round/pool.length)%3];
    let hint='';
    if(SJ_FIRST.on(s)){
      const a=SJ_FIRST.tale(t),b=pool[(round+1)%pool.length],answer=await SJ_FIRST.ask('오늘의 한마디',a.pic,
        [a.hook,...a.news][Math.floor(round/pool.length)%3],t.name+'<small>'+a.meaning+'</small>',b.name+'<small>'+SJ_FIRST.tale(b).meaning+'</small>',a.meaning,[['rematch','단장과 다시 겨루기']]);
      if(answer==='rematch')return festival(true);
      if(answer!=='yes')return;
    }else{
    const options=list(pool.map(u=>[u.id,u.name]));
    while(true){
      const pick=await stagePanel(s,'이럴 때 무슨 말이 어울릴까?',`<p class="sjLine">${example}</p><p>${hint||'세종시 오늘의 한마디 · 하루 한 번 동전 2개'}</p>`,[...options,['rematch','단장과 재대결']]);
      if(pick==='rematch')return festival(true);
      if(pick==='close')return;
      if(pick===t.id)break;
      hint=t.literal;options.splice(options.findIndex(a=>a[0]===pick),1);
    }
    }
    const fresh=s.sjQuizDay!==day;
    if(fresh){s.sjQuizDay=day;s.coins=(s.coins||0)+2}
    s.sjRound=(round+1)%(pool.length*3);g.save();g.updateHud();g.AU.play('learn');
    await panel(t.name+(fresh?' · 동전 +2':''),glyphs(t)+'<p>'+t.meaning+'</p>',[['ok','돌아가기']]);
  }
  function stagePanel(s,...args){
    return SJ_SCENES.stage('sjStage',()=>panel(...args),tales.map(t=>s.flags[t.id]));
  }
  async function festival(rematch=false){
    const g=G(),s=g.S;
    if(!rematch&&SJ_CITY.ready(s))return SJ_CITY.encore();
    if(s.flags.sjWon&&!rematch)return daily();
    if(!complete(s)){
      const next=destination(s);
      await stagePanel(s,'무대에 결말이 필요해!',`<p>세 이야기의 결말이 지워져 공연을 할 수 없어. 빈 페이지에 알맞은 결말을 찾아줘.</p><p class="sjNote">${next.place}의 결말이 아직 비어 있어.</p>`,[['guide',destination(s).place+'까지 걷기'],['ok','직접 갈게']]).then(v=>{if(v==='guide')guide(destination(s))});return;
    }
    if(SJ_FIRST.on(s)&&!rematch){
      const next=await SJ_FIRST.page('먹구름 단장의 비밀',`<div class="skLine">${SJ_FIRST.draw('구름')}“마지막 장을 읽으면 다들 집에 갈까 봐 숨겼어.”</div>`,[['help','같이 공연하자!'],['battle','마법으로 겨루기']]);
      if(next==='close')return;
      if(next==='help'){
        for(const [i,t] of tales.entries()){
          const a=SJ_FIRST.tale(t),other=SJ_FIRST.tale(tales[(i+1)%3]).pic;
          const pic=await SJ_FIRST.ask('단장의 무대 · '+t.name,'구름',a.end,SJ_FIRST.draw(a.pic)+a.pic,SJ_FIRST.draw(other)+other,a.pic+' 그림을 골라 봐.',[],'어떤 그림이 어울릴까?');
          if(pic!=='yes')return;
        }
        s.flags.sjWon=1;g.save();illuminate(s);g.updateQuest();g.AU.play('learn');
        await SJ_FIRST.page('한 번 더!',`<div class="skLine">${SJ_FIRST.draw('하트')}“끝나도 또 보러 올게!” 단장님이 활짝 웃었어.</div><p>이제 친구 여덟 명의 답장을 모아 보자.</p>`,[['ok','친구 만나러 가기']]);
        if(SJ_CITY.ready(s))await SJ_CITY.encore();
        return;
      }
    }
    const rule=s.diff==='easy'?'세 턴 동안 성어를 맞히면 방패, 먹물, 공격 힘을 얻어.':'오른쪽 위 날씨를 읽어 봐. 약점 주문은 강타를 풀어 줘. 처음 세 턴엔 성어도 맞혀 봐!';
    const v=rematch?await stagePanel(s,'앙코르 공연',`<p class="sjLine">“이번에는 내 마법을 몇 번이나 막을 수 있을까?”</p><p>${rule}</p><p>재대결은 보상과 소모품 사용 없이 연습해.</p>`,[['fight','다시 겨루기'],['close','다음에']]):
      await stagePanel(s,'먹구름 단장의 비밀',`<p>세 장을 건네자 단장의 갓에서 먹물이 비처럼 쏟아졌어.</p>
      <p class="sjLine">“끝까지 읽으면 다들 집에 가잖아. 마지막 장을 숨기면… 여기 남아 줄 줄 알았어.”</p>
      <p>${rule}</p>`,[['fight','단장 도와주기'],['close','조금 이따가']]);
    if(v!=='fight')return;
    await g.run([['battle',{id:'sjFinal',boss:true,enemies:['sjCloud'],rematch}],['flag','sjWon']]);
    E.frozen=true;illuminate(s);g.updateQuest();
    if(!A.reduce)['#ffcd53','#5ef3f9','#f698bb'].forEach((color,i)=>g.FX.burst(innerWidth*(.27+.23*i),innerHeight*.34,color));
    if(rematch)return panel('앙코르 성공!',`<p>“우리 둘 다 한 수 배웠네!” 단장이 갓을 벗어 인사했어.</p>`,[['ok','공원으로']]);
    await stagePanel(s,'마지막 장 다음에는',`<p class="sjLine">“단장님, 한 번 더!”</p><p>개구리는 무대 밖까지 폴짝 뛰고, 토끼는 당근을 나눠 줬어. 뱃사람은 배에 새 표식을 새겼지. ‘내일도 공연!’</p><p>“아하! 결말이 있어야 다음 이야기도 시작되는구나.”</p>
      <p class="sjNote">그때 바람이 편지를 흩뜨렸어. 도시 친구 여덟 명의 답장을 모으면 단장에게 마지막 약속을 전할 수 있어.</p>`,[['ok','축제 둘러보기']]);
    if(SJ_CITY.ready(s))await SJ_CITY.encore();
  }
  async function pause(fn){
    if(E.frozen||G().depth||!document.querySelector('#ov').hidden)return;
    E.frozen=true;E.target=null;E.vx=E.vz=0;
    try{await fn()}finally{E.frozen=!!G().depth;G().updateQuest()}
  }
  SPOT_FN.sjTale=en=>pause(()=>{
    if(en.id===study.id)return SJ_SCENES.stage('sjStudy',()=>SJ_STUDY.play(panel));
    if(en.id===monkey.id)return acornTale();
    if(en.id===stage.id)return festival();
    return story(tales.find(t=>t.id===en.id));
  });
  SPOT_FN.sjBus=()=>pause(async()=>{
    const g=G(),s=g.S;
    if(!open(s)||s.area!=='gp')return;
    if(E.heroPose)E.onStand?.();
    const v=await stagePanel(s,'챕터 2 · 세종시',`<p class="sjLine">${known(s).length?objective(s).t:'“토끼가 그루터기에 쿵! 그다음엔… 어?” 세종 호수공원에서 온 초대장이야. 먹구름 단장이 세 이야기의 결말을 지웠대. 직접 결말을 찾아 공연을 열어 주자!'}</p>
      <p>호수공원에서 결말을 찾거나 탐험 지도를 열어 친구들의 답장을 모아 봐. ‘나가기’를 누르면 관평동으로 돌아와.</p>`,[['ride','세종시 버스 타기'],['close','다음에']],'sjStory');
    if(v==='ride')await g.enterArea('sejong','start');
  });
  async function reviewTale(t,s){
    if(SJ_FIRST.on(s))return SJ_FIRST.use(t,true);
    const again=await panel(t.name,glyphs(t)+'<p>'+t.literal+'</p><p class="sjLine">'+t.meaning+'</p>'+SJ_NEWS.gloss(t),
      [['try','어떤 상황에 쓸까?'],['close','수첩으로']]);
    if(again!=='try')return;
    // 배운 성어 하나만 있어도 문맥으로 연습할 수 있다. 수첩에서는 보상과 일일 횟수를 쓰지 않는다.
    const others=list([...tales,monkey].filter(u=>u!==t)).slice(0,s.diff==='easy'?1:2);
    let hint='이 말과 어울리는 장면을 골라 봐.';
    const examples=list([t,...others]).map(u=>[u.id,list(u.quiz)[0]]);
    while(true){
      const id=await panel(t.name+' · 어떤 상황일까?',`<p class="sjLine">${hint}</p>`,examples,'sjChoices');
      if(id==='close')return;
      if(id===t.id)break;
      const u=others.find(o=>o.id===id);
      hint='그건 '+u.meaning+' 이번에는 '+t.literal;
      examples.splice(examples.findIndex(o=>o[0]===id),1);
    }
    G().AU.play('learn');
    await panel(t.name+' · 맞았어!',glyphs(t)+'<p>'+examples.find(o=>o[0]===t.id)[1]+'</p><p class="sjNote">'+t.meaning+'</p>',[['ok','수첩으로']]);
  }
  function journal(m,s){
    if(!open(s))return;
    const row=document.createElement('section');row.className='sjTicket';
    const r=SJ_NEWS.stats(s);
    row.innerHTML=`<div><b>챕터 2 · 세종시</b>　${s.flags.sjWon?'축제 완성':'공연 준비 '+known(s).length+' / 3'}</div>
      <div>${s.area==='gp'?'<button type="button" data-bus>세종시 버스 타기 ›</button>':s.area==='sejong'?'<button type="button" data-guide>'+destination(s).place+'까지 걷기 ›</button>':'관평동 서예 학원 옆에서 출발해요'}
      </div>${s.area==='sejong'?'<div class="sjPaths">'+[...tales,monkey,study,stage].map(t=>`<button type="button" data-route="${t.id}">${t.place}</button>`).join('')+'</div>':''}<div><button type="button" data-mode class="skChange">${SJ_FIRST.toggle(s)} · 바꾸기</button><button type="button" data-learn>한자 놀이터 · 7급 ${SJ_STUDY.count(s,7)} / 6급 ${SJ_STUDY.count(s,6)}</button>
      </div>${r.seen?`<div><button data-press>세종신문 · ${SJ_FIRST.on(s)?SJ_NEWS.pictureCount(s):r.printed}편 발행</button>${SJ_FIRST.on(s)?'':' 혼자 적용한 성어 '+r.solo+'개'}</div>`:''}
      <div>${s.area==='sejong'?'<button data-atlas>도시 탐험 지도 · 답장 '+SJ_CITY.friends(s).length+'/8</button>':''} 사자성어 ${r.seen}/20　${[...stamps(s),...SJ_LETTERS.jobs.filter(j=>s.flags[j.id])].map(t=>`<button type="button" data-tale="${t.id}">${t.name}</button>`).join('')}</div>`;
    row.onclick=async e=>{
      if(E.frozen||G().depth||!m.isConnected||document.querySelector('.sjPaper'))return;
      if(e.target.hasAttribute('data-atlas')){G().closeModal(m);SJ_CITY.atlas();return}
      const dest=[...tales,monkey,study,stage].find(t=>t.id===e.target.dataset.route);
      if(dest&&s.area==='sejong'){G().closeModal(m);guide(dest);return}
      if(e.target.hasAttribute('data-guide')){G().closeModal(m);guide(destination(s));return}
      if(e.target.hasAttribute('data-mode')){SJ_FIRST.switchMode(s);row.remove();journal(m,s);return}
      if(e.target.hasAttribute('data-bus')){G().closeModal(m);SPOT_FN.sjBus();return}
      const isStudy=e.target.hasAttribute('data-learn'),isPress=e.target.hasAttribute('data-press');
      const tale=[...stamps(s),...SJ_LETTERS.jobs.filter(j=>s.flags[j.id])].find(t=>t.id===e.target.dataset.tale);
      if(!isStudy&&!isPress&&!tale)return;
      E.frozen=true;E.target=null;E.vx=E.vz=0;
      m.inert=true;
      try{
        if(isStudy)await SJ_STUDY.play(panel,true);
        else if(isPress)await SJ_NEWS.open();
        else if(tale.friend)await SJ_CITY.review(tale);
        else await reviewTale(tale,s);
      }finally{
        E.frozen=!!G().depth;m.inert=false;
        if((isStudy||isPress)&&m.isConnected){row.remove();journal(m,s)}
      }
    };
    m.querySelector('h2').after(row);
  }

  // 세 단서를 한 턴씩 끼워 넣는다. 쓰기나 공격을 막지 않고 선택한 효과는 전투 안에서만 쓴다.
  const calls=[
    ['우물 안 개구리','자기가 본 것만 믿는 마음','방패 +1',1],
    ['토끼만 기다리기','행운만 믿기','먹물 +2',0],
    ['배에 새긴 표시','옛 방법만 고집','공격 ×1.3',2]
  ];
  function battle(b,plan,update){
    if(b.def.id!=='sjFinal'||b.turn>3)return;
    const call=calls[b.turn-1],t=tales[call[3]],hint=plan.querySelector('#turnHint');
    const solved=b.sjSolved===b.turn;

    const choice=document.createElement('button');
    choice.id='sjCast';choice.type='button';
    choice.textContent=solved?t.name+' · '+call[2]:'성어 맞히기';
    choice.disabled=solved;
    if(!plan.querySelector('#linkCast'))hint.textContent=solved?(b.support?'이제 공격할 차례':'효과 발동!'):call[0];
    plan.querySelector('small')?.remove();
    hint.after(choice);
    choice.onclick=async()=>{
      if(!document.querySelector('#ov').hidden||b.sjSolved===b.turn||!choice.isConnected)return;
      const opts=list(tales.map(u=>[u.id,u.name]));
      let clue=call[1];
      while(true){
        const pick=await panel(call[0],`<p class="sjLine">${clue}</p><p>어떤 사자성어일까? 맞히면 ${call[2]}</p>`,opts);
        if(pick==='close')return;
        if(pick===t.id)break;
        opts.splice(opts.findIndex(c=>c[0]===pick),1);clue=t.literal;
      }
      b.sjSolved=b.turn;
      if(b.turn===1)b.shield++;
      if(b.turn===2)b.ink=Math.min(10,b.ink+2);
      if(b.turn===3)b.sjPower=b.turn;
      G().AU.play('buff');BATTLE_ART.rune(ENGINE.BT.party[0],['shield','ink','power'][b.turn-1]);
      update();
    };
  }
  SJ_NEWS.init([...tales,monkey]);
  SJ_CITY.init({panel,glyphs,guide,pause,park:[...tales,monkey,study,stage]});
  const trial=key=>SJ_CITY.trial(key)||new Map([['farm',tales[0]],['well',tales[1]],['pier',tales[2]],['nuts',monkey],['study',study],['final',stage]]).get(key);
  window.SEJONG={atlas:SJ_CITY.atlas,signs:()=>pause(()=>SJ_STUDY.trial(panel)),press:()=>pause(()=>SJ_NEWS.open(true)),puzzles:i=>pause(()=>SJ_PUZZLES.open(i)),trial,journal,objective,battle,...SJ_STORM};
})();

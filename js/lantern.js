// 깨비의 별책. 모험 저장에는 이정표와 선택만 남긴다.
(() => {
  const E=ENGINE.E,G=()=>window.GAME_API,R=()=>G().S.night;
  const cache='hanja-kkaebi-preview-v1';
  const clues=['人','心','友'],goods=['flour','water'];
  function area(id,name,w,d,start,routes,actions){
    return {id,name,w,d,group:'night',edge:false,noRain:true,noRide:true,leafCount:0,timeK:()=>0,
      theme:NIGHT_ART.theme,props:NIGHT_ART.props(id),spawns:{start:[...start,Math.PI]},
      paths:routes.map((pts,i)=>({pts,w:3.45,col:id==='kkMarket'?'#936469':'#52658a',y:.023+.009*i})),
      spots:actions.map(([id,x,z,label])=>({id,x,z,label,type:'nightLight',free:false,r:2.28}))};
  }
  const areas={
    kkPath:area('kkPath','반딧불 숲',36,48,[0,19],[
      [[0,21],[0,9],[-10,7],[-9,1],[10,0],[4,-4],[-7,-9],[-6,-16],[0,-19],[0,-21]],
      [[0,9],[9,7],[10,0]],[[0,0],[0,-7],[-7,-9]]],
      [['人',-10,7,'발자국 살피기'],['心',10,0,'쪽지 펼치기'],['友',-7,-9,'매듭 풀기'],['gate',0,-19,'돌다리 건너기']]),
    kkMarket:area('kkMarket','달빛 장터',34,34,[0,13],[
      [[0,15],[0,6],[-1,-2],[0,-12]], [[-10,-2.7],[-4,6],[0,6],[10,3.5],[5,-4.8],[0,-10]],
      [[-10,-2.7],[0,-2],[5,-4.8]]],
      [['granny',-4.1,6.05,'할머니께 여쭙기'],['flour',-10,-2.65,'메밀 고르기'],['water',10,3.4,'샘물 담기'],['pot',5,-4.8,'묵 쑤기'],['drum',0,-9.8,'장단 맞추기']]),
    kkCourt:area('kkCourt','소원을 거는 마을',32,32,[0,11],[
      [[0,14],[0,3],[0,-8]],[[-10,4],[0,3],[10,4]]],
      [['shadow',0,-3,'그림자에게 다가가기'],['knock',0,1.7,'밥상 두드리기'],['feast',0,-3,'또리와 나눠 먹기']])
  };
  const unlocked=s=>!s.night&&!!(s.party?.includes('kkaebi')||s.flags?.join_kkaebi||s.flags?.c3done);
  const marker=s=>unlocked(s)?[{id:'moonGate',x:-43,z:43.12,r:1.87,free:false,type:'moonGate',
    label:s.kkaebiNight?.won?'도깨비 놀이마당':'깨비의 도깨비불'}]:[];
  const entrance=()=>E.ents.find(o=>o.id==='moonGate');
  function walkToGate(){
    const en=entrance();
    if(en&&!E.frozen&&!G().depth)E.target={x:en.x,z:en.z,ent:en,guide:true};
  }
  SPOT_FN.moonGate=async()=>{
    if(!unlocked(G().S)||!entrance()||E.frozen)return;
    if(G().S.otter?.follow){await G().run([['say','kkaebi','수달이와 산책을 마치고 같이 가자!']]);return}
    await G().startNight(false,!!G().S.kkaebiNight?.won);
  };
  function journal(m,s){
    if(!unlocked(s))return;
    const b=document.createElement('button');b.className='knInvite moonRoute';
    b.innerHTML='<small>깨비의 초대</small> 놀이터 그네 옆, 파란 도깨비불 <b>'+(s.area==='gp'?'길 안내 ›':'동네에서 찾아봐')+'</b>';
    b.disabled=s.area!=='gp';
    b.onclick=()=>{G().closeModal(m);walkToGate()};m.querySelector('h2').after(b);
  }
  let entry,tip,elapsed;
  E.sceneHooks.push((scene,area,s)=>{
    tip?.remove();tip=null;entry=null;elapsed=0;
    if(area.id!=='gp'||!unlocked(s))return;
    const e=entrance();if(!e)return;
    entry=NIGHT_ART.flame(scene,e.x,e.z);
    const sign=WORLD.sprite(s.kkaebiNight?.won?'도깨비 놀이마당':'깨비의 초대',{w:512,h:128,size:57,font:'Jua,sans-serif',weight:400,color:'#fff1c8',stroke:12});
    sign.scale.set(3.6,.9,1);sign.position.set(e.x,2.52,e.z);scene.add(sign);
  });
  E.ticks.push((dt,t)=>{
    if(!entry||E.S?.night||G().S!==E.S)return;
    entry.position.y=1.29+.17*Math.sin(t*2.1);entry.rotation.y=E.view.angle;
    if(E.frozen||G().depth||!document.getElementById('ov').hidden)return;
    elapsed+=dt;
    const s=G().S;
    if(!s.kkaebiHint&&!s.kkaebiNight?.step&&elapsed>2.5&&!tip){
      tip=document.createElement('button');tip.className='moonInvite';tip.innerHTML='놀이터 그네 옆에 파란 불이 떠 있어! <b>길 안내 ›</b>';
      tip.onclick=()=>{tip.remove();walkToGate()};
      document.getElementById('hud').append(tip);s.kkaebiHint=1;G().notify('hQuest');G().save();
    }
    if(tip&&elapsed>11)tip.remove();
  });
  GAME_PACKS.push({id:'lanternNight',version:2,areas,extend:{gp:{spots:marker}},
    themes:Object.fromEntries(Object.keys(areas).map(id=>[id,NIGHT_ART.theme])),
    names:{ttori:['또리'],nightShade:['망각의 그림자']},
    props:{nightBlock:o=>{const g=new THREE.Group();g.userData.box=[o.w,o.d];return g}}});
  const shade={name:'망각의 그림자',el:'墨',hp:205,atk:8,xp:0,boss:true,lines:['내가 놓으면… 사라져 버려.','그 이름만은 가져가지 마!']};
  function progress(raw){
    const step=Number.isInteger(raw?.step)&&raw.step>=0&&raw.step<=9?raw.step:0;
    const filter=(keys,items)=>keys.filter(key=>Array.isArray(items)&&items.includes(key));
    const seals=step>=2?clues.slice():filter(clues,raw?.seals);
    const items=step>=5?goods.slice():filter(goods,raw?.items);
    return {yard:raw?.yard,step:step===1&&seals.length===3?2:step===4&&items.length===2?5:step,seals,items,
      bridge:step>2?3:step===2&&[1,2,3].includes(raw?.bridge)?raw.bridge:0,won:step===9,answer:raw?.answer==='share'?'share':'call'};
  }
  function player(record,parent,trial){
    return {name:trial?'하람':parent.name,gender:parent.gender||'boy',lv:3,party:['kkaebi'],
      learned:[...'一人心友大力水火山止'],deck:[...'一水火心大力止'],spellbook:['一心','友人'],pinnedSpell:'一心',
      diff:'easy',time:1230,flags:{p_done:1},bgm:parent.bgm,sfx:parent.sfx,voice:parent.voice,autoLines:parent.autoLines,night:{...progress(record),yard:NIGHT_YARD.read(trial,record?.yard)}};
  }
  function remember(r){try{sessionStorage.setItem(cache,JSON.stringify(progress(r)))}catch(e){}}
  function recall(){try{return JSON.parse(sessionStorage.getItem(cache))}catch(e){return null}}
  function invite(m,s,launch){
    const b=document.createElement('button'),info=s.kkaebiNight;
    b.className='knInvite';
    b.disabled=!['gp','home'].includes(s.area)||!!(E.heroPose||E.frozen||s.otter?.follow||G().depth);
    b.innerHTML='<small>깨비 외전</small> 도깨비가 사라지는 밤 <b>'+(b.disabled?'집이나 동네에서 쉬고 있을 때 열려요':info?.won?'다시 축제로 ›':info?.step?'이어 하기 ›':'시작하기 ›')+'</b>';
    if(info?.won){
      const line=document.createElement('span');
      line.textContent=info.answer==='share'?'“오늘도 네 몫은 따로 덜어 뒀지!”':'“똑똑! 내 이름 한 번 더 불러 줄래?”';
      b.append(line);
    }
    b.onclick=()=>launch(false);m.querySelector('.tabs').after(b);
    if(info?.won){
      const play=document.createElement('button');play.className='knInvite moonReturn';play.disabled=b.disabled;
      play.textContent='달빛 놀이마당으로 바로 가기　›';play.onclick=()=>launch(true);b.after(play);
    }
  }
  let trial,leave,hud,busy=false;
  const steps=[[],clues,['gate'],['granny'],goods,['pot'],['drum'],['shadow'],['knock'],['feast']];
  const acts=['빈 그네','반딧불 숲','반딧불 숲','달빛 장터','달빛 장터','달빛 장터','비밀 장단','마지막 등불','마지막 등불','두 그릇의 약속'];
  function available(en){
    const r=R();
    return steps[r.step].includes(en.id)&&!r.seals.includes(en.id)&&!r.items.includes(en.id);
  }
  function next(){
    if(!G()?.S.night||!E.ents)return;
    for(const id of steps[R().step]){
      const en=E.ents.find(e=>e.id===id&&e.data?.type==='nightLight');
      if(en&&available(en))return en;
    }
  }
  function status(){
    if(!hud||!E.marker||!R())return;
    const r=R(),dst=next();
    for(const e of E.ents)if(e.data?.type==='nightLight')e.hidden=!available(e);
    ENGINE.setMarker(dst?.x,dst?.z);
    const count=r.step===1?'　'+r.seals.length+' / 3':r.step===4?'　'+r.items.length+' / 2':r.step===2?'　'+r.bridge+' / 3':'';
    hud.querySelector('small').textContent=acts[r.step]+count;
    hud.querySelector('b').textContent=(dst?.data.label||'이야기 시작')+'　›';
    hud.querySelector('.moonJump').hidden=!r.won;
    hud.querySelector('.knLead').hidden=!dst;
    hud.hidden=busy;
  }
  function choice(title,blurb,options){
    return new Promise(resolve=>{
      const g=G(),m=g.modal(`<section class="knCard"><small>깨비 외전　✦　${acts[R().step]}</small>
        <h2>${title}</h2><p>${blurb}</p><div class="knOptions">${options.map(([id,label])=>`<button data-kn="${id}">${label}</button>`).join('')}</div></section>`,'knGame');
      m.querySelectorAll('button').forEach(b=>b.onclick=()=>{g.closeModal(m);resolve(b.dataset.kn)});
    });
  }
  function lock(on){
    busy=on;E.frozen=on;E.target=null;E.vx=E.vz=0;
    if(on){hud.hidden=true;document.getElementById('act').hidden=true}
    else status();
  }
  function go(step){
    const g=G();
    g.S.night=progress({...R(),step});
    g.save();status();
  }
  const say=(who,text,mood)=>['say',who,text,mood];
  const k=(text,mood)=>say('kkaebi',text,mood),h=text=>say('hero',text),n=text=>['narr',text];
  const write=(ch,msg)=>['write',ch,msg];
  const play=async(...lines)=>{await G().run(lines);E.frozen=true};
  async function at(from,look,...lines){
    E.camLook={from,at:look,fov:40};
    // 가까운 시점에서 대상을 등으로 가리지 않도록 카메라 뒤의 일행을 잠시 숨긴다.
    const actors=[E.hero,...E.party],prior=actors.map(m=>m.visible);
    if(R().step)actors.forEach(m=>m.visible=false);
    try{await play(...lines)}finally{actors.forEach((m,i)=>m.visible=prior[i]);E.camLook=null}
  }
  async function enter(step){
    const zone=step<3?'kkPath':step<7?'kkMarket':'kkCourt';
    const pos=step>=8?[0,3.35]:areas[zone].spawns.start.slice(0,2);
    await G().enterArea(zone,'start',pos);
    E.frozen=true;
  }
  function introCard(){
    const g=G(),r=R();
    return new Promise(resolve=>{
      const m=g.modal(`<div class="knCover">
        <div class="knEdition"><i></i> 친구 이야기　·　깨비</div>
        <h1>도깨비가<br><em>사라지는 밤</em></h1>
        <p>“내 이름, 내일도 기억해 줄 거지?”</p>
        <div><button data-kn="start">${r.step?(r.won?'축제로 돌아가기':'이어 하기'):'이야기 시작'}　›</button>
        ${trial||r.won?'<button data-kn="fun">놀이마당</button>':''}
        ${trial?'<button data-kn="choose">장면 선택</button>':''}</div>
        <small>${trial?'체험판　·　모험 저장과 별개로 진행해요':'내 모험에서 이어지는 작은 이야기'}</small>
        </div><button class="knClose" data-kn="leave">${trial?'본편 열기':'돌아가기'}</button>`,'knIntro');
      m.querySelectorAll('button').forEach(b=>b.onclick=()=>{g.closeModal(m);resolve(b.dataset.kn)});
    });
  }
  const select=()=>choice('어디부터 해 볼까?','이 탭의 체험 진행만 선택한 장면으로 바뀌어.',[
    ['0','처음부터'],['1','등불 찾기'],['3','장터 탐험'],['6','장단 놀이'],['7','그림자 전투'],['9','등불 축제'],['back','취소']]);
  async function exit(){
    if(!hud)return;
    lock(true);
    G().save();E.camLook=null;hud.remove();hud=null;busy=false;
    document.body.classList.remove('inNight');
    delete DATA.ENEMIES.nightShade;
    await leave();
  }
  async function pause(){
    if(busy||G().depth||E.frozen)return;
    lock(true);
    let cmd=await choice('도깨비가 사라지는 밤',trial?'이 탭에서 마지막으로 마친 장면까지 기억해.':'언제든 친구 도감에서 이어 할 수 있어.',[
      ['continue','계속 놀기'],...(trial||R().won?[['fun','놀이마당']]:[]),...(trial?[['choose','장면 선택']]:[]),['leave',trial?'본편 열기':'내 모험으로']]);
    if(cmd==='leave')return exit();
    if(cmd==='fun'&&await NIGHT_YARD.yard()==='leave')return exit();
    if(cmd==='choose'){
      cmd=await select();
      if(cmd!=='back')await jump(+cmd);
    }
    lock(false);
  }
  async function jump(step){
    G().S.night=progress({step,yard:R().yard});
    await enter(step);
    if(step===0){pose();await prologue()}
  }
  function pose(){
    const f=NIGHT_ART.stage?.friend;
    if(f){
      f.position.set(2.2,0,19.5);f.rotation.y=-.18;
      E.hero.position.set(.65,0,19.3);E.hero.rotation.y=1.02;
      E.party[0].visible=false;
      E.trail=E.trail.map(()=>[2.2,19.5]);
    }
  }
  function frame(){
    if(E.camLook?.scene)return;
    const wide=innerWidth/innerHeight>1.4;
    E.camLook={from:[2.3,1.96,24.65],at:[wide?-.32:.38,1.28,18.7],fov:wide?39:45};
  }
  async function start(isTrial,onLeave,direct){
    trial=isTrial;leave=onLeave;busy=true;
    DATA.ENEMIES.nightShade=shade;
    document.body.classList.add('inNight');
    hud=document.createElement('div');hud.className='knHud';
    hud.innerHTML='<button class="knLead" title="누르면 이곳으로 걸어가요"><i>✦</i><span><small></small><b></b></span></button><button class="knPause">이야기 ☰</button>';
    hud.querySelector('.knPause').onclick=pause;
    const fun=document.createElement('button');
    fun.className='moonJump';fun.textContent='놀이마당　›';
    fun.onclick=async()=>{
      if(!R().won||E.frozen||busy)return;
      lock(true);
      try{if(await NIGHT_YARD.yard()==='leave')return await exit()}
      finally{if(hud)lock(false)}
    };
    hud.append(fun);
    hud.insertAdjacentHTML('beforeend',NIGHT_YARD.leaveButton());
    hud.querySelector('.mfLeave').onclick=()=>{if(!busy&&!G().depth&&!E.frozen)exit()};
    hud.querySelector('.knLead').onclick=()=>{
      const en=next();if(!en||busy||E.frozen||G().depth)return;
      E.target={x:en.x,z:en.z,ent:en,guide:true};
    };
    document.getElementById('hud').append(hud);
    if(direct&&R().won){
      await enter(9);lock(true);await NIGHT_YARD.yard(true);return exit();
    }
    await enter(0);lock(true);
    pose();
    frame();window.addEventListener('resize',frame);
    let cmd,openYard=trial&&new URLSearchParams(location.search).get('play')==='yard';
    do{
      cmd=openYard?'fun':await introCard();
      openYard=false;
      if(trial&&cmd==='choose')cmd=await select();
      if(cmd==='fun')cmd=await NIGHT_YARD.yard()==='leave'?'leave':'back';
    }while(cmd==='back');
    window.removeEventListener('resize',frame);
    E.camLook=null;
    if(cmd==='leave')return exit();
    if(cmd!=='start')await jump(Number(cmd));
    else if(!R().step)await prologue();
    else await enter(R().step);
    lock(false);
  }
  async function prologue(){
    await at([2.85,1.6,24.65],[1.5,.72,19],
      n('아무도 타지 않은 그네가 끼익, 끼익. 그 아래에는 묵 한 그릇.'),
      k('어라? 분명히 두 그릇이었는데…'),
      h('깨비야, 손 좀 펴 봐. 네 손바닥 사이로 그네가 보여!'),
      k('또 시작이네. 누가 내 이름을 잊을 때마다 조금씩 투명해지거든.','sad'),
      k('{N}, 너도 어른이 되면… 내 이름을 잊을 거야?'));
    E.party[0].visible=true;E.hero.position.set(0,0,19);ENGINE.placeParty();
    await play(h('깨비, 깨비, 깨비! 일단 세 번 불러 뒀어. 자, 한 그릇은 누구 거야?'),
      k('그게… 이름이 안 떠올라. 어쩌지? 나도 누군가를 잊었나 봐.'),
      say('butdol','숲으로 불빛 세 개가 날아갔어! 왼쪽 위를 누르면 내가 길을 찾아볼게.'));
    go(1);
  }
  const fragments={
    人:[n('돌 위에 맨발 자국이 두 줄. 한 줄은 깊고, 한 줄은 종종걸음이에요.'),
      write('人','두 발자국 사이에 사람 인을 써 보자.'),
      k('작은 쪽이 나야. 비 오면 늘 저 큰 발자국만 밟고 집에 갔어. 발이 하나도 안 젖었지!')],
    心:[n('반으로 접은 종이에서 고소한 냄새가 나요. 희미한 글씨를 손가락으로 짚어 봅니다.'),
      write('心','마음 심으로 지워진 쪽지를 읽어 보자.'),
      n('“오늘도 두 그릇. 한 그릇은 파 빼고.”'),k('나, 파 못 먹는 거 어떻게 알았지? 너한테도 아직 말 안 했는데.')],
    友:[n('빨간 실로 묶은 나무 방망이 두 자루. 손잡이에 같은 모양이 새겨져 있어요.'),
      write('友','벗 우를 써서 매듭에 담긴 기억을 깨워 줘.'),
      k('똑똑, 하면 쿵짝! 문에 키가 안 닿아서 방망이로 두드렸지. 누가 꼭 열어 줬는데…')]
  };
  async function recover(en){
    const r=R();
    await at([en.x+2.2,2.3,en.z+5],[en.x,1.29,en.z],...fragments[en.id]);
    r.seals.push(en.id);
    ENGINE.puff(en.x,en.z,'#ffe59a',2);
    if(r.seals.length===3){
      await play(h('저 문 너머에서 고소한 냄새가 나. 누가 묵을 쑤나 봐!'));
      go(2);
    }
  }
  function echo(ch,obj){
    const p=ENGINE.toScreen(obj,1);
    if(p&&Number.isFinite(p.x))G().FX.ring(p.x,p.y,'#ffe3a6',136);
    const b=document.createElement('div');b.className='knEcho';
    b.textContent=ch==='一心'?'一心　·　두 마음이 한 장단으로':'友人　·　친구의 손이 닿았어';
    document.getElementById('app').append(b);
    setTimeout(()=>b.remove(),1650);
  }
  async function fight(){
    await at([2.1,2.34,2],[0,1.25,-4],
      n('집집마다 등이 꺼져 있어요. 딱 하나, 그림자의 가슴속에서 불이 깜빡거려요.'),
      say('nightShade','쉿. 저 아이가 잊은 이름이 여기서 자고 있어. 불러도 대답이 없으면… 그땐 정말 사라져.'),
      k('내가 먼저 잊었구나. 이번엔 내가 대답할게. 문을 열어 줘!'),
      say('butdol','감고 있는 먹물을 벗기자! 一心은 마음을 모으는 공격, 友人은 친구의 회복이야.'));
    await play(['battle',{id:'lanternShadow',boss:true,enemies:['nightShade'],events:[
      {at:.55,steps:[n('검은 먹물 사이로 작은 주먹이 보여요. 똑, 똑.'),k('…또리? 또리야! 나 여기 있어!')]}
    ]}]);
    await play(say('nightShade','다행이다. 이 이름을 나 혼자 지키는 줄 알았어.'),
      n('마지막 먹물 한 방울이 그릇 안으로 떨어졌어요. 똑, 똑. 이번에는 밥상 밑에서 들려요.'));
    go(8);
  }
  async function answer(){
    const r=R();
    const reply=await choice('똑, 똑.','누군가 상 밑에서 두드려. 우리만 아는 답은 뭐였지?',[
      ['tap','똑, 똑!'],['answer','쿵, 짝!']]);
    if(reply==='tap')await play(k('똑똑은 문을 열어 달라는 소리야. 내가 쿵 할 때, 네가 짝 해 줄래?'));
    await at([2.4,2.25,4.2],[0,.83,.54],k('쿵!'),h('짝!'),n('바닥에 고인 달빛이 물결쳐요. 작은 손이 쏙 올라왔어요.'));
    r.answer=await choice('깨비가 먼저 손을 내밀었어요','손끝이 조금 떨려요. 옆에서 뭐라고 말해 줄까?',[
      ['call','또리야, 우리 왔어!'],['share','네 몫도 챙겨 왔어.']]);
    await play(h(r.answer==='call'?'또리야, 우리 왔어!':'또리야, 네 몫도 챙겨 왔어.'),say('ttori','…파는 뺐지?'),k('그건 내 그릇이잖아!','happy'));
    go(9);await enter(9);
    await at([2.4,2.12,3.1],[.4,1.05,-3.78],
      n('등불이 한 집, 또 한 집 켜져요. 어느새 온 동네가 쿵짝, 쿵짝!'),
      say('ttori','그네에서 매일 너를 기다렸어. 한 그릇 더 차려 놓으면 냄새 맡고 찾아올까 봐.'),
      k('네가 날 잊은 줄 알았는데… 나부터 널 잊고 있었어. 미안해.','sad'),
      say('ttori','이제 우리 둘 다 또 잊으면 어쩌지?'),h('그럼 내가 두드릴게. 그때 둘이 같이 문 열어 줘.'));
  }
  async function finish(){
    await at([.15,1.55,.53],[.64,.6,-3.72],
      say('ttori','이 방망이는 네 거야, {N}. 우리 집 문은 이제 네 키에도 닿을 거야.'),
      k('내일은 그네 밑에 세 그릇. 네 그릇엔 파 넣을 거야?','happy'),
      n('손바닥을 펴 보니, 그네는 보이지 않았어요. 대신 꼭 잡은 깨비 손이 보였지요.'));
    const cmd=await choice('세 번째 나무 방망이',trial?'깨비 이야기 끝. 본편에서 깨비와 이 밤을 보내면 집에 방망이가 놓여요.':'우리 집에 작은 방망이를 놓았어. 친구 도감에서 축제에 다시 올 수 있어.',
      [['fun','놀이마당'],['stay','축제 더 보기'],['leave',trial?'본편 열기':'내 모험으로']]);
    if(cmd==='fun'&&await NIGHT_YARD.yard()==='leave')return exit();
    if(cmd==='leave')await exit();
  }
  async function act(en){
    if(busy||!R()||!available(en)||!E.ents.includes(en))return;
    lock(true);
    const r=R();
    try{
      if(clues.includes(en.id))return await recover(en);
      switch(en.id){
        case 'gate':{
          if(!r.bridge)await play(k('앗, 다리가 끊어졌어! 또리랑 여기서 놀던 게 생각나. 수수께끼를 풀면 돌이 떠오를 거야.'));
          const result=await NIGHT_YARD.cross();
          if(result==='leave')return await exit();
          if(!result)break;
          await play(k('똑, 똑.'),n('문 저편에서 쿵, 짝! 장터가 열렸어요.'));
          go(3);await enter(3);break;
        }
        case 'granny':
          await at([-1.8,2.17,11.4],[-4.1,1.02,6.05],
            say('grandma','어쩐 일이니, 깨비야. 오늘은 네가 쪽지를 들고 왔네?'),
            k('할머니, 이 글씨 누구 거예요?'),
            say('grandma','또리지. 아침마다 메밀을 갈아 가더니 오늘은 안 보이더구나.'),
            k('또… 리. 이름을 부르니까 가슴이 따끔해. 이번엔 내가 만들어 줄래.'),
            say('grandma','그래. 가게에서 메밀가루를 받고 옹달샘에서 물을 길어 오렴.'));
          go(4);break;
        case 'water':
          await play(write('水','물 수를 써서 바가지에 맑은 샘물을 받아 봐.'),k('저기 봐. 물에 비친 내 얼굴이 조금 더 또렷해졌어.'));
          r.items.push('water');break;
        case 'flour':
          if(await NIGHT_GAMES.pick())r.items.push('flour');break;
        case 'pot':
          if(await NIGHT_GAMES.cook()){
            await play(k('파 없는 건 내 거, 파 듬뿍은 또리 거. 이번에는 꼭 따뜻할 때 줘야지.'),
              n('장터 끝에 북이 셋. 문 안에선 아무 소리도 들리지 않아요.'));
            go(6);
          }break;
        case 'drum':{
          const result=await NIGHT_YARD.drum();
          if(result==='leave')return await exit();
          if(result){go(7);await enter(7)}break;
        }
        case 'shadow':await fight();break;
        case 'knock':await answer();break;
        case 'feast':await finish();break;
      }
      if(r.step===4&&r.items.length===2)go(5);
    }finally{
      if(hud){G().save();lock(false)}
    }
  }
  SPOT_FN.nightLight=act;
  addEventListener('keydown',e=>{
    if(!hud||e.key!=='Escape'||e.repeat||e.defaultPrevented)return;
    const ov=document.getElementById('ov');
    const button=ov.hidden?hud.querySelector('.mfLeave'):ov.lastElementChild?.querySelector('.mfLeave,.knClose');
    if(button?.getClientRects().length){e.preventDefault();button.click()}
  });
  window.NIGHT={unlocked,journal,start,player,invite,remember,recall,status,next,echo};
})();

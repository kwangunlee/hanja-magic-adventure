// 맨 앞줄의 빈자리 · 단장이 숨긴 마지막 장과는 별도로, 관객들이 보낸 초대장을 복원한다.
(() => {
  const E=ENGINE.E,G=()=>GAME_API,A=LAKE_ART,M=MODELS;
  const cast={
    host:['해솔','축제 안내원','호수공원 버스 정류장'],
    lens:['나래','사진사','토끼 그루터기 옆'],
    book:['한결','사서','국립세종도서관'],
    mail:['바람','집배원','이응다리 북단'],
    light:['윤슬','조명 기사','수상 무대 오른편']
  };
  const clues=[
    ['lens','sjSeatWing','종이학','무대 위에 서는 사람'],
    ['book','sjSeatFriend','편지의 글자','친구로 초대해요'],
    ['mail','sjSeatStamp','세 개의 소인','이야기 세 편을 다 들려준 분']
  ];
  const total=f=>clues.filter(([,key])=>f[key]).length;
  const label=id=>'sjGuest_'+id;
  const wingHidden=f=>!f.sjSeatTrail||!!f.sjSeatWing;
  const line=text=>'<p class="sjLine">'+text+'</p>';
  const note=text=>'<p class="sjNote">'+text+'</p>';
  const progress=f=>'<div class="sjEvidence">'+clues.map(([,key,name,truth])=>
    '<div'+(f[key]?' class="found"':'')+'><b>'+name+'</b>'+(f[key]?truth:'?')+'</div>').join('')+'</div>';
  const record=s=>s.flags.sjSeatFinal?'✓ 초대장 전달':('단서 '+total(s.flags)+'/3');
  function row(s){
    return '<button class="sjCase" data-act="ticket">주민의 부탁　·　맨 앞줄의 빈자리 <span>'+record(s)+'</span></button>';
  }
  function hint(f){
    if(f.sjEncore)return '친구를 다시 만나고 싶으면 지도에서 한 곳을 골라 함께 걸어 봐. 둘만 열 수 있는 편지도 있대.';
    if(f.sjWon)return '한 친구에게는 두 사연이 있어. 둘 다 도와주면 단장님께 보낼 답장에 한 글자를 적어 준대.';
    if(!f.sjStump)return '토끼 그루터기에서 첫 이야기를 찾아봐. 나무 밑에 토끼가 매일 올까?';
    if(!f.sjWell)return '우물 밖을 보려면 개구리의 눈높이부터 바꿔 봐. 한곳에만 있으면 모르는 게 많거든.';
    if(!f.sjBoat)return '나룻배가 움직여도 물에 빠뜨린 칼은 따라가지 않아. 강가에서 변하지 않은 것을 찾아봐.';
    return '세 결말을 모았네! 다리를 건너 단장님을 만나 봐. 마지막 장보다 헤어지는 게 더 무서운 분이야.';
  }
  let panel;
  function reward(flag,coins){
    const g=G(),s=g.S;
    if(s.flags[flag])return;
    s.flags[flag]=1;s.coins=(s.coins||0)+coins;
    g.save();g.updateHud();g.AU.play('learn');
  }
  const pick=['board','단서 수첩 열기'],leave=['close','둘러보기'];
  async function travel(id){
    const en=E.ents.find(e=>e.id===label(id));
    if(!en)return;
    if(id==='wing'){
      // 이동은 장면 갱신보다 먼저 실행된다. 방금 발견한 종이학을 바로 길 안내 대상으로 연다.
      en.hidden=wingHidden(G().S.flags);
      if(!en.hidden)E.target={x:en.x,z:en.z,ent:en,guide:true};
      return;
    }
    const [name,,where]=cast[id],g=G(),d=Math.hypot(E.hero.position.x-en.x,E.hero.position.z-en.z);
    const answer=await panel(where,line(name+' · '+cast[id][1])+'<p>이름표를 누르거나 가까이 가서 말을 걸어 봐.</p>',
      [['walk','걸어가기 · '+Math.ceil(d)+'m'],['bus','축제 버스'],['back','수첩으로']]);
    if(answer==='back')return true;
    if(answer==='walk')E.target={x:en.x,z:en.z,ent:en,guide:true};
    if(answer==='bus'){
      // 방문자를 포개 놓거나 본편에서 추적 중인 사건을 바꾸지 않는다.
      const place=[[0,1.3],[1.32,0],[-1.32,0],[0,-1.34]].find(([x,z])=>!ENGINE.blocked(en.x+x,en.z+z));
      if(!place){E.target={x:en.x,z:en.z,ent:en,guide:true};return}
      await g.fade(true);
      E.target=null;E.hero.position.set(en.x+place[0],0,en.z+place[1]);ENGINE.placeParty();
      g.save();await g.fade(false);
    }
  }
  async function board(){
    const f=G().S.flags;
    for(;;){
      const buttons=clues.map(([who,key,name])=>[who,(f[key]?'✓ ':'')+cast[who][0]+' · '+name]);
      buttons.push(['light',f.sjSeatFinal?'무대 다시 보기':'윤슬 · 초대장 전달'],['host','해솔 · 본편 힌트']);
      const intro=f.sjSeatFinal?'내일은 먹구름 단장님도 관객이야!':total(f)===3?'무대 오른편 윤슬에게 가서 표의 주인을 찾아 주자.':
        f.sjSeatTrail&&!f.sjSeatWing?'한자 놀이터와 같은 쪽 벤치 옆에서 금빛 종이학을 찾아봐.':'맨 앞줄에 이름 없는 표가 한 장 있어. 누굴 위한 걸까? 세 주민을 원하는 순서로 만나 봐.';
      let go;
      if(SJ_FIRST.on()&&!f.sjSeatFinal){
        const next=clues.find(([,key])=>!f[key]);
        const [id,text]=next?(next[0]==='lens'&&f.sjSeatTrail?['wing','종이학 따라가기']:[next[0],cast[next[0]][0]+' 만나기']):['light','윤슬에게 표 주기'];
        go=await SJ_FIRST.page('빈자리의 주인 · 단서 '+total(f)+'/3',`<div class="skLine">${SJ_FIRST.draw('편지')}${next?'이 표는 누구 걸까? 한 명씩 만나 보자.':'단서를 다 찾았어! 무대로 가자.'}</div>`,[[id,text],['close','직접 찾기']]);
      }else go=await panel('단서 수첩 · '+record(G().S),line(intro)+progress(f),buttons,'sjClues');
      if(go==='close')return;
      if(!await travel(go))return;
    }
  }
  async function librarian(f){
    if(SJ_FIRST.on()){
      if(await SJ_FIRST.ask('한결 · 사라진 글자','편지','친구를 뜻하는 글자 友를 찾아 줘.',SJ_FIRST.draw('友')+'벗 우',SJ_FIRST.draw('手')+'손 수','友 모양을 찾아 봐.')!=='yes')return;
      reward('sjSeatFriend',3);
      return panel('동전 +3','<p>친구를 부르는 편지였어!</p>',[pick,leave]);
    }
    let text='“빗물에 한 글자가 번졌어. 초대장을 쓴 아이들이 이 자리에 친구를 부르고 싶댔어.”';
    for(;;){
      const word=await panel('한결 · 번진 초대장',line(text)+
        '<div class="sjImprint">우리들의 <b>?</b> 으로 초대합니다</div>'+note('‘벗 우’를 찾아 봐. 아래에 又 모양이 남아 있어.'),
        SJ_PLAY.mix([['hand','手'],['right','右'],['friend','友']]),'sjClues sjTorn');
      if(word==='close')return;
      if(word==='friend')break;
      text=word==='hand'?'手는 손이야. 편지를 쓴 아이들이 부르고 싶은 건 손일까, 함께 놀 친구일까?':
        '右도 우라고 읽지만 오른쪽을 뜻해. 아래쪽이 네모난 口가 아니라 又인 글자를 찾아봐.';
    }
    reward('sjSeatFriend',3);
    return panel('한결 · 동전 +3',line('“友는 벗 우, 친구라는 뜻이야. 이름이 없어도 이 편지를 받은 사람은 우리 친구라는 걸 알겠어!”')+progress(f),[pick,leave]);
  }
  async function postman(f){
    if(SJ_FIRST.on()){
      if(await SJ_FIRST.sequence('바람 · 도장 찍기',[['토끼','토끼 도장을 찍자.','토끼','배'],['배','이번엔 배 도장!','배','개구리'],['개구리','마지막은 개구리!','개구리','토끼']],[],true)!=='win')return;
      reward('sjSeatStamp',3);
      return panel('동전 +3','<p>이야기 셋을 들려준 친구의 표야!</p>',[pick,leave]);
    }
    const stamps=['토끼','개구리','나룻배'],marks=SJ_PLAY.mix(stamps.slice());
    let order=[],why='왼쪽부터 차례로 소인을 찍어 줘.';
    for(;;){
      const slots=[0,1,2].map(i=>'<b>'+(order[i]||i+1)+'</b>').join('');
      const opts=marks.filter(k=>!order.includes(k)).map(k=>[String(stamps.indexOf(k)),k]);
      if(order.length)opts.push(['undo','한 칸 지우기']);
      const v=await panel('바람 · 뒤섞인 소인',line('“토끼 바로 다음이 나룻배야. 개구리는 첫 번째가 아니었어.”')+
        '<div class="sjImprint">'+slots+'</div>'+note(why),opts,'sjClues');
      if(v==='close')return;
      if(v==='undo'){order.pop();continue}
      order.push(stamps[Number(v)]);
      if(order.length<3)continue;
      if(order.join('')==='토끼나룻배개구리')break;
      why=order[0]==='개구리'?'개구리는 맨 앞에 올 수 없어. 두 칸이 붙어 있는 토끼와 배부터 생각해 봐.':
        '토끼 뒤에 바로 나룻배가 와야 해. 둘을 나란히 붙여서 다시 찍어 보자.';
      order=[];
    }
    reward('sjSeatStamp',3);
    return panel('바람 · 동전 +3',line('“도장이 이어지니 글씨가 보여! 세 이야기를 모두 들려준 분께. 토끼도 개구리도 뱃사람도 자기 이야기만 알 텐데?”')+progress(f),[pick,leave]);
  }
  async function finish(f){
    if(total(f)<3)return panel('윤슬 · 불이 꺼진 뒤',line('“매일 마지막 박수가 끝나면 혼자 남는 분이 있어. 관객석을 바라보면서 말이야. 이 표가 그분 것인지 확인해 줄래?”')+progress(f),[pick,leave]);
    if(SJ_FIRST.on()){
      if(await SJ_FIRST.ask('윤슬 · 맨 앞줄의 손님','구름','무대에서 세 이야기를 들려준 친구는?','먹구름 단장','우물 속 개구리','먹구름 모자를 쓴 분이야.')!=='yes')return;
    }else{
    let question='“초대장을 다 맞췄네! 맨 앞줄에 누구 이름을 적을까?”';
    for(;;){
      const who=await panel('윤슬 · 빈자리의 주인',line(question)+progress(f),
        SJ_PLAY.mix([['host','안내원 해솔'],['boss','먹구름 단장'],['frog','우물 속 개구리']]),'sjClues');
      if(who==='close')return;
      if(who==='boss')break;
      question=who==='frog'?'개구리도 무대에 올랐지. 그런데 토끼와 뱃사람 이야기까지 들려준 건 누구였지?':
        '해솔은 관객에게 표를 나눠 줬어. 무대에 올라 이야기를 들려준 분을 다시 찾아봐.';
    }
    }
    reward('sjSeatFinal',6);
    const old=E.camLook;
    const overlay=document.querySelector('#ov'),wide=innerWidth>590&&innerWidth>innerHeight;
    overlay.classList.add('sjWing');
    E.camLook={from:[2.44,2.63,-11.94],at:[wide?3.69:.54,wide ? .97:.06,-20.55],fov:wide?41:59,ticket:true};
    try{
      await panel('먹구름 단장 · 동전 +6',line('“나를 초대한 거야? 늘 무대에 서느라 관객이 되어 볼 생각은 못 했어.”')+
        '<p>윤슬이 빨간 의자에 금빛 종이학을 올려놓았어.</p>'+note(f.sjEncore?'“우리 내일 다시 만나. 이번엔 맨 앞줄에서!”':'“내일은 내가 맨 앞줄에서 너희 이야기를 들어도 될까?”'),[['ok','의자 보러 가기']]);
    }finally{overlay.classList.remove('sjWing');E.camLook=old}
  }
  async function talk(id){
    const f=G().S.flags,s=clues.find(([who])=>who===id);
    let v;
    if(id==='host'){
      v=await panel('해솔 · 맨 앞줄의 빈자리',line(f.sjSeatFinal?'“오늘은 단장님이 맨 앞줄에서 제일 먼저 박수를 치셨어!”':
        SJ_FIRST.on()?'“어라? 표에 이름이 없어! 주인을 찾아 주자.”':'“내일 공연 표가 딱 한 장 남았어. 이름이 번져서 주인을 못 찾겠어. 사진사와 사서, 집배원이 도와줄 거야.”')+progress(f),[pick,['hint','본편 힌트'],leave],'sjClues');
      if(v==='hint')v=await panel('해솔의 귀띔',line(hint(f)),[pick,leave]);
    }else if(s&&f[s[1]]){
      const again={lens:'벤치 옆 종이학 기억나? 날개에 ‘무대 위에 서는 사람’이라고 쓰여 있었지.',book:'友는 벗 우, 右는 오른 우. 같은 소리라도 초대장에는 친구라는 뜻이 어울려.',mail:'토끼, 나룻배, 개구리! 세 이야기를 모두 아는 분을 초대한 거야.'};
      v=await panel(cast[id][0]+' · '+s[2],line(again[id])+note(hint(f)),[pick,leave]);
    }else if(id==='lens'){
      if(SJ_FIRST.on()){
        v=await SJ_FIRST.page('나래 · 금빛 종이학','<p>벤치에 종이학이 앉았어. 같이 찾으러 가자!</p>',[['wing','종이학 따라가기'],pick]);
        if(v==='wing'){f.sjSeatTrail=1;G().save();return travel('wing')}
      }else v=await panel('나래 · 사진 속 종이학',line('“표를 물고 날던 종이학이 벤치 옆에 내려앉았어. 사진 한쪽에 한자 놀이터 간판이 보였고, 거기 앉은 사람은 책을 읽지 않았어.”')+
        note('버스 앞 벤치 두 개 중 어느 쪽일까? 금빛 종이학을 찾아 눌러 봐.'),[['find','종이학 찾기'],pick]);
      if(v==='find'&&!f.sjSeatTrail){f.sjSeatTrail=1;G().save()}
    }else if(id==='wing'){
      if(!f.sjSeatTrail||f.sjSeatWing)return;
      reward('sjSeatWing',3);
      v=await panel('종이학의 날개 · 동전 +3',line('접힌 날개를 펴니 작은 글씨가 보여. “늘 무대 위에 서는 분께, 오늘은 이쪽으로 오세요.”')+progress(f),[pick,leave]);
    }else if(id==='book')v=await librarian(f);
    else if(id==='mail')v=await postman(f);
    else if(id==='light'&&!f.sjSeatFinal)v=await finish(f);
    else v=await panel('윤슬 · 맨 앞줄의 약속',line('“저 금빛 종이학 보이지? 저긴 이제 단장님 자리야. 무대와 관객석이 바뀌면 어떤 이야기가 펼쳐질까?”')+note(hint(f)),[pick,leave]);
    if(v==='board')await board();
  }

  // 프리퀄에서 빠져나온 종이학. 찾기 전과 초대장 전달 후에는 서로 다른 곳에 둔다.
  function crane(p,x,y,z){
    const {group,slab}=SJ_PIER,g=group(p,x,y,z);
    M.batchDollParts(g,'sj-seat-crane',q=>{
      const ivory='#fff1bf',gold='#ee9e1e';
      slab(q,gold,0,0,0,.34,.17,.27,.18);
      slab(q,ivory,-.202,.216,0,.075,.476,.084,.37);
      slab(q,'#b94725',-.352,.428,0,.197,.078,.071,.33);
      slab(q,ivory,.271,.142,0,.466,.068,.076,.64);
      for(const side of [-1,1]){
        const w=group(q,0,.02,0);w.rotation.x=-.43*side;
        for(let j=0;j<5;j++)slab(w,j===4?gold:ivory,j*.067,0,(j+.5)*.117*side,.52-.096*j,.043,.121);
      }
    });
    return g;
  }
  function install(scene,s,all){
    const {slab,group}=SJ_PIER,f=s.flags,people=[];
    function register(id,x,z,obj,txt,width){
      const badge=A.text(scene,txt,x,id==='wing'?1.81:2.34,z,width);
      const en={id:label(id),kind:'spot',x,z,r:1.68,obj,tapLabel:badge,
        data:{type:'sjGuest',speaker:id,label:id==='wing'?'종이학 펼치기':cast[id][0]+'에게 말 걸기'}};
      E.ents.push(en);people.push(en);
    }
    for(const n of all)if(n.guest){
      const id=n.guest;
      // 모형은 주민 묶음에서 그리고, 이름을 직접 눌러도 행인 대신 이 사람에게 간다.
      register(id,n.x,n.z,group(scene,n.x,0,n.z),'! '+cast[id][0],3.88);
    }
    const wing=crane(scene,6.47,.91,9.36);
    register('wing',6.47,9.36,wing,'금빛 종이학',3.96);
    const chair=group(scene,1.52,.091,-16.8);
    chair.rotation.y=-1.37;
    M.batchDollParts(chair,'sj-guest-seat',q=>{
      for(const d of [-1,1]){
        for(const z of [-.307,.33])slab(q,'#63352e',d*.43,.33,z,.098,.61,.103);
        slab(q,'#ffce64',d*.45,.844,-.363,.097,.961,.098);
      }
      slab(q,'#992f28',0,.985,-.33,.914,.623,.109);
      slab(q,'#fdc365',0,1.298,-.33,1.052,.055,.124);
      slab(q,'#efac44',0,.521,0,1.034,.086,.896);
      slab(q,'#c93c2b',0,.615,0,1.034,.138,.896);
    });
    const bird=crane(chair,0,.832,0);bird.scale.setScalar(.83);
    const runner=group(scene);
    runner.userData.anim=t=>{
      const h=E.hero.position;
      chair.visible=!!f.sjSeatFinal&&Math.hypot(h.x-chair.position.x,h.z-chair.position.z)<30;
      for(const en of people){
        const d=Math.hypot(h.x-en.x,h.z-en.z);
        if(en.data.speaker==='wing'){
          en.hidden=wingHidden(f);wing.visible=!en.hidden&&d<18;
          if(!A.reduce){wing.rotation.y=t*1.5;wing.position.y=.973+.116*Math.sin(t*2.9)}
        }
        en.tapLabel.visible=!en.hidden&&!E.camLook&&d<10.5;
      }
    };
    E.tick.push(runner);runner.userData.anim(0);
  }
  function init(api){
    panel=api.panel;
    SPOT_FN.sjGuest=en=>api.pause(()=>talk(en.data.speaker));
  }
  const trial=key=>key==='ticket'?{id:label('host'),at:[-4.23,12.16]}:null;
  window.SJ_TICKET={init,row,install,board,trial};
})();

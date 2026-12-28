// 세종시 · 여덟 통의 답장. 기존 도장과 같은 flags에 사건별로만 기록한다.
(() => {
  const E=ENGINE.E,G=()=>GAME_API,{crew,jobs}=SJ_LETTERS,{mix}=SJ_PLAY;
  const mate=j=>jobs[j.i^1],done=(s,i)=>!!(s.flags[jobs[2*i].id]&&s.flags[jobs[2*i+1].id]);
  const friends=s=>crew.filter((_,i)=>done(s,i));
  const count=s=>jobs.filter(t=>s.flags[t.id]).length;
  const ready=s=>!!s.flags.sjWon&&friends(s).length===crew.length&&!s.flags.sjEncore;
  const active=s=>jobs.find(j=>j.id===s.sjLead&&!s.flags[j.id]);
  const closest=s=>{
    const d=j=>Math.hypot(j.at[0]-E.hero.position.x,j.at[1]-E.hero.position.z);
    return jobs.filter(j=>!s.flags[j.id]).sort((a,b)=>d(a)-d(b))[0];
  };
  const aliases='library center office fountain park museum garden greenhouse theatre plaza bridge hall school pavilion history press'.split(' ');
  const trial=key=>SJ_TICKET.trial(key)||jobs.find(j=>aliases[j.i]===key||key==='mission'+(j.i+1));
  let panel,glyphs,pause,guide,park;
  function init(api){
    ({panel,glyphs,pause,guide,park}=api);
    SJ_TICKET.init(api);
    postButton.onclick=()=>pause(letter);
    SPOT_FN.sjCity=en=>pause(()=>encounter(jobs.find(j=>j.id===en.id)));
  }
  function award(key,coins){
    const g=G(),s=g.S;
    if(s.flags[key])return;
    s.flags[key]=1;s.coins=(s.coins||0)+coins;
    g.save();g.updateHud();g.updateQuest();SJ_CITY_ART.refresh();
    g.AU.play('learn');
    if(!LAKE_ART.reduce){
      if(key==='sjEncore'){
        g.FX.burst(innerWidth*.1,innerHeight*.28,'#ffcf74');
        g.FX.burst(innerWidth*.9,innerHeight*.28,'#69e2cc');
      }else g.FX.burst(innerWidth*.32,innerHeight*.42,'#ffcf74');
    }
  }
  async function atDoor(j,fn){
    const [x,z]=j.at,before=E.camLook,overlay=document.querySelector('#ov');
    const cast=[E.hero,...E.party].filter(o=>o.visible);
    for(const o of cast)o.visible=false;
    const wide=innerWidth>=innerHeight,off=wide?1.08*innerWidth/innerHeight:0;
    E.camLook={from:[x+off+.68,1.56,z+4.36],at:[x+off,wide?1.08:.1,z-.78],fov:39};
    overlay.classList.add('sjWing');
    try{return await fn()}
    finally{
      E.camLook=before;overlay.classList.remove('sjWing');
      for(const o of cast)o.visible=true;
    }
  }
  async function example(j){
    const opts=mix([['example',j.example],['other',j.wrong]]);
    let hint='어느 장면에 이 말을 쓰면 좋을까?';
    while(true){
      const v=await panel(j.name+' · 어디에 어울릴까?',`<p class="sjLine">${hint}</p>`,opts,'sjChoices');
      if(v==='close')return false;
      if(v==='example')return true;
      hint=SJ_ARTICLES[j.name].why+' '+j.tip;
    }
  }
  async function review(j){
    if(SJ_FIRST.on())return SJ_FIRST.use(j,true);
    if(await panel(j.name+' · '+j.place,glyphs(j)+`<p class="sjLine">${j.end}</p><p>${j.meaning}</p>`+SJ_NEWS.gloss(j),[['try','새 상황에서 찾아보기'],['close','돌아가기']])==='try'){
      const d=SJ_ARTICLES[j.name],[story,reason]=d.note;
      const pair=jobs.find(t=>t.name===d.compare);
      const other=pair?[pair]:[];
      const safer=mix(jobs.filter(t=>t!==j&&t!==pair&&['반신반의','청출어람','일석이조','과유불급'].includes(t.name)));
      other.push(...safer.slice(0,(G().S.diff==='easy'?1:2)-other.length));
      let hint=story;
      const opts=mix([j,...other]).map(t=>[t.id,t.name]);
      while(true){
        const v=await panel('어떤 말이 어울릴까?',`<p class="sjLine">${hint}</p>`,opts);
        if(v==='close')return;
        if(v===j.id)break;
        const miss=other.find(o=>o.id===v);
        hint=story+' '+miss.name+' · '+miss.meaning+' '+d.ask;
      }
      await panel('맞았어! '+j.name,glyphs(j)+'<p>'+reason+'</p>',[['ok','돌아가기']]);
    }
  }
  const links=[
    '“선생님이 우리 지도에 길 하나를 더 그려 달래. 계단을 못 오르는 아이도 오고 싶대.”','“이번엔 할머니가 남긴 지도도 같이 봐 줄래?”',
    '“다행히 편지는 살렸어. 그런데 공연이 취소될지도 몰라!”','“분수의 물방울을 보고 깨달았어. 다음 소나기가 오기 전에 준비할 게 있어.”',
    '“다들 한 술씩 보태 줬잖아. 이번엔 우리가 소리를 하나씩 모아 보자.”','“그날 박자를 맞춘 친구들이 도시락을 들고 공원에 왔대.”',
    '“이 물이 꼭 필요한 화분이 하나 더 있어. 아무리 기다려도 꽃이 안 피거든.”','“온실에서 자란 아이들을 밖으로 옮기려는데 샘이 막혔어.”',
    '“성공한 춤도 기쁜데, 공연을 도와준 사람들이 안 보여.”','“무대를 다시 세웠으니 맨 뒤에서 연습만 하던 내 춤을 보여 줄게.”',
    '“이번엔 만나는 곳을 정확히 적었어. 근데 배달할 게 두 개야.”','“배달을 마치고 동생과 약속했는데, 같은 다리에서 서로를 놓쳤어.”',
    '“약과랑 제일 잘 맞는 차를 찾아냈어. 마지막 한 잔을 전하고 싶어.”','“차와 곁들일 약과가 필요해. 그런데 한 입 먹어 볼래?”',
    '“소문은 틀렸어. 그럼 단장은 왜 결말을 감췄을까?”','“단장의 마음은 조금 알겠어. 이 소문도 사실인지 직접 확인하자.”'
  ];
  const greetings=['“할머니 손글씨로 단장님께 답장하고 싶어.”','“이 편지들, 오늘 안에 꼭 지켜 내야 해.”','“단장님이 알아들을 박자 하나만 찾으면 돼.”','“내 답장엔 꽃 한 송이를 넣을 거야.”','“단장님이 무대에 오르면 나도 할 수 있을까?”','“한 통도 빠뜨리지 않고 배달할 거야!”','“단장님도 단 걸 좋아하실까?”','“단장님에 관한 소문, 어디까지가 사실일까?”'];
  async function encounter(j){
    const g=G(),s=g.S,f=j.friend,k=mate(j),flag=j.id+'Solved',again=!!s.flags[j.id];
    const met=s.flags[k.id],resume=!again&&s.flags[flag];
    const kid=SJ_FIRST.on(s),t=SJ_FIRST.tale(j);
    const line=met?links[k.i]:greetings[j.i>>1];
    const puzzle=j.i>>1;
    const actions=again?[['again','다시 놀기'],['read',j.name+' 복습']]:[['play',resume?'결말 이어 읽기':'내가 도울게']];
    actions.push(['stamp',(SJ_PUZZLES.star(s,puzzle)?'★ ':'퍼즐 · ')+SJ_PUZZLES.title(puzzle)]);
    const v=await atDoor(j,()=>kid?panel(f.name+' · '+t.title,
      `<div class="skIntro">${SJ_FIRST.draw(t.pic)}<div>${resume?'놀이를 마쳤어! 결말을 같이 볼까?':t.hook}</div></div>`,actions):panel(f.name+' · '+j.title,
      `<p class="sjNote" style="background:${f.col}">${j.place}　·　${f.role}</p>
       <p>${again?j.end:resume?'“다 풀었구나! 함께 결말을 읽어 볼까?”':line}</p>${again||resume?'':'<p class="sjLine">'+j.scene+'</p>'}`,
      actions));
    if(v==='stamp')return SJ_PUZZLES.open(puzzle);
    if(v==='close')return;
    if(v==='read')return review(j);
    if(!resume){
      if(kid?await SJ_FIRST.city(j)!=='win':!await SJ_PLAY.play(j))return;
      if(!again){s.flags[flag]=1;g.save()}
    }
    if(kid){
      if(!await SJ_FIRST.use(j))return;
    }else{
      if(await atDoor(j,()=>panel(j.name,glyphs(j)+`<p>${j.end}</p><p class="sjNote">${j.meaning}</p>`+SJ_NEWS.gloss(j),[['use','이럴 때도 쓸까?']]))!=='use')return;
      if(!await example(j))return;
    }
    if(again)return panel(j.name+' · 맞았어!',kid?SJ_FIRST.ribbon(j):glyphs(j)+'<p>'+j.meaning+'</p>',[['ok','돌아가기']]);
    delete s.flags[flag];delete s.sjLead;
    if(!met)s.sjLead=k.id;
    award(j.id,met?6:3);
    const next=ready(s)?park.at(-1):met?closest(s)||park.slice(0,3).find(t=>!s.flags[t.id])||park.at(-1):k;
    const bring=ready(s)?'답장 여덟 통을 수상 무대에서 열어 보자.':next===park.at(-1)?'이제 먹구름 단장을 만나러 가자.':met?next.place+'에도 도움이 필요하대.':'“'+k.place+'에서 한 번 더 만나면 편지를 마칠 수 있어.”';
    const buttons=[['go',next.place+'까지 걷기'],['city','탐험 지도']];
    if(met)buttons.push(['press','누리와 신문 만들기']);
    if(!met&&!SJ_PUZZLES.star(s,puzzle))buttons.push(['stamp','퍼즐 · '+SJ_PUZZLES.title(puzzle)]);
    if(met)buttons.push(['join',f.name+' · 같이 걷기']);
    const pick=await atDoor(j,()=>panel((met?'답장 「'+f.letter+'」':'이야기 한 쪽')+' · 동전 +'+(met?6:3),
      `<p class="sjLine">${kid?(met?'둘이 해냈어! 답장 한 통을 받았어.':j.name+'! '+t.meaning):met?f.bye:'이야기 수첩에 ‘'+j.name+'’을 그려 넣었어!'}</p><p>${bring}</p><p class="sjNote">답장 ${friends(s).length} / 8　·　도시 사건 ${count(s)} / 16</p>`,buttons));
    if(pick==='go')guide(next);
    if(pick==='stamp')return SJ_PUZZLES.open(puzzle);
    if(pick==='city')return browse(next);
    if(pick==='press')return SJ_NEWS.open();
    if(pick==='join'){s.sjCompanion=(j.i>>1)+1;g.save()}
  }
  const cases={
    sjStump:['솔이 어제 우연히 바람에 날려 온 씨앗을 주웠어. 오늘도 바람만 기다린대. 내일 꽃밭을 만들려면?','남은 씨앗을 함께 심자','바람이 불 자리만 지키자','바람이 또 씨앗을 실어 올 거라는 보장이 있을까?','솔이 흙을 덮고 물을 줬어. “기다리는 동안 우리도 할 수 있는 게 있네!”'],
    sjWell:['누리가 교실 창문에서 본 하늘만 보고 세종시 어디에도 구름이 없다고 기사를 냈어.','다른 동네 사진도 모으자','같은 창에서 사진을 더 찍자','창이 보여 주는 하늘 밖은 어떻게 알 수 있지?','이응다리 사진에는 구름 한 점! 누리는 기사의 제목을 ‘우리 교실에서 본 하늘’로 바꿨어.'],
    sjBoat:['강이가 달리는 축제 버스에서 장갑을 떨어뜨리고 창문에 점을 찍었어. 어디서 찾아야 할까?','떨어질 때 지나던 정류장에 문의하자','종점에 도착하면 창문 아래를 보자','버스와 함께 움직인 건 점일까, 장갑일까?','정류장에 맡겨 둔 장갑을 찾았어. 강이가 버스 창문의 점을 쓱 지웠어.'],
    sjNut:['별이 과자 한 봉지를 두 봉지로 나눠 담았더니 손님이 두 배라며 좋아해. 뭐라고 말할까?','두 봉지에 든 과자를 모두 세어 보자','봉지가 두 개니까 두 배야','과자를 새로 구웠니?','“봉지가 늘어도 과자는 그대로야!” 별이 포장에 전체 개수를 써 붙였어.']
  };
  async function resolve(t){
    const [scene,yes,no,tip,end]=cases[t.id],opts=mix([['solve',yes],['miss',no]]);
    let line=scene;
    while(true){
      const v=await panel(t.name+' · 오늘의 세종시','<p class="sjLine">'+line+'</p>',opts,'sjChoices');
      if(v==='close')return false;
      if(v==='solve')return end;
      line=scene+' '+tip;
    }
  }
  async function encore(){
    const s=G().S;
    if(!ready(s))return;
    const ov=document.querySelector('#ov'),before=E.camLook;
    const cast=[E.hero,...E.party].filter(o=>o.visible);
    for(const o of cast)o.visible=false;
    const far=Math.max(9.9,17.5*innerHeight/innerWidth);
    E.camLook={from:[0,3.21,far-19.77],at:[0,.37,-19.77],fov:40};
    ov.classList.add('sjFinale');
    try{return await reply()}
    finally{
      ov.classList.remove('sjFinale');E.camLook=before;
      for(const o of cast)o.visible=true;
    }
  }
  async function reply(){
    if(SJ_FIRST.on()){
      const answer=await SJ_FIRST.sequence('여덟 친구의 약속',[
        ['하트','친구들이 보낸 말이야. ‘우리’를 찾아 줘.','우리','혼자'],
        ['해','오늘 자고 일어나면?','내일','어제'],
        ['편지','우리 내일 또 보자! ‘또’는?','다시','그만'],
        ['꽃','우리 내일 다시…','만나','안녕']
      ]);
      if(answer!=='win')return;
    }else{
    const notes=crew.map(f=>f.letter).join(''),chunks=mix(['우리','내일','다시','만나']);
    let text='',clue='누가 · 언제 · 또 한 번 · 무엇을 할까?';
    while(text!==notes){
      const opts=chunks.filter(c=>!text.includes(c)).map(c=>[c,c]);
      const v=await panel('여덟 통의 답장',`<p>단장이 모자를 눌러썼어. 친구들의 약속을 완성해 줘.</p><p class="sjNote">${text||'○ ○　○ ○　○ ○　○ ○'}</p><p>${clue}</p>`,opts);
      if(v==='close')return;
      const prompts=['누가','언제','또 한 번','무엇을 할까'];
      if(notes.startsWith(text+v)){
        text+=v;G().AU.play('leaf');
        clue='다음에는 ‘'+prompts[text.length/2]+'’에 어울리는 말이 필요해.';
      }else clue='친구들의 등불을 읽어 봐. ‘'+prompts[text.length/2]+'’에 해당하는 말은 ‘'+notes[text.length]+'’로 시작해.';
    }
    }
    award('sjEncore',12);
    await panel('우리 내일 다시 만나',`<p>여덟 개의 등이 환해졌어. “끝이라고 말해도 다시 올 거야?”</p><p class="sjLine">“응. 이번엔 단장님이 우리 동네로 놀러 와!”</p><p>단장은 지우개를 내려놓고, 빈 종이에 관평동으로 가는 버스를 그리기 시작했어.</p><p class="sjNote">두 번째 결말　·　동전 +12</p>`,[['ok','함께 놀러 가기']]);
  }
  // 둘이 함께 찾아가는 장소. 거리 안내를 켜도 편지는 현장에서만 열 수 있다.
  const shortMail=['선생님께 지도를 배웠어. 이번에는 내가 선생님보다 잘 그렸어!','미리 줄을 꽉 묶었어. 바람이 불어도 끄떡없었어.','말없이 눈을 보고 첫 박자를 같이 쳤어.','날마다 한 봉지씩 치웠어. 쓰레기 산이 꽃밭이 됐어!','함께 비를 맞고 무대를 세웠어. 박수도 같이 받았지!','같이 자전거를 타도 난 경주, 동생은 그림을 원해.','한 달 동안 힘들게 연습했어. 드디어 맛있는 약과 완성!','내가 단장님이라면 어떤 마음일까?'];
  const mail=[
    [[-31,-19],1,'옛 지도에 없는 횡단보도 근처','다온이 스승에게 보낸 편지야. “선생님 덕분에 지도를 그리기 시작했어요. 그런데 올해는 선생님보다 내 지도가 높은 점수를 받았어요. 미워하시면 어떡하죠?”','“네가 나보다 더 멋진 지도를 그리는 날을 기다렸어.” 선생님이 금색 별표를 찍어 보냈어.'],
    [[-67,-37],0,'청사와 분수 사이 산책로','은재가 바람이 불기 전에 현수막 줄을 한 번 더 맸어. 잠시 뒤 돌풍이 불었는데도 떨어진 게 하나도 없었지.','우산을 잃은 아이에게 은재가 여분의 우비를 건넸어. 그 아이는 내년 안전 대장을 맡기로 했대.'],
    [[-5,57],1,'박물관 남쪽 갈림길','무대가 어두워졌을 때 마루와 동생이 서로를 쳐다봤어. 말하지 않아도 똑같은 순간에 첫 박자를 쳤지.','종이를 뒤집으니 둘이 그린 악보가 포개져 있어. 쉼표까지 똑같아!'],
    [[60,15],0,'수목원에서 강으로 내려가는 길','솔은 학교 뒤 공터의 쓰레기를 매일 한 봉지씩 치웠어. 일 년 뒤에는 거기에 꽃밭을 만들 수 있었대.','편지 속 작은 봉투에는 그 꽃밭에서 처음 거둔 씨앗이 들어 있었어.'],
    [[-65,67],1,'광장의 남쪽 숲길','유담과 단원들은 비를 맞으며 함께 무대를 세웠어. 공연이 끝난 뒤엔 모두 손을 잡고 박수를 받았지.','“내 이름만 적힌 상장은 싫어요.” 유담이 단원들의 이름을 한 줄 한 줄 적어 넣었어.'],
    [[54,66],0,'이응다리 서쪽 난간','강이와 동생은 나란히 자전거를 타고 있었어. 강이는 가장 빨리 도착하고 싶었지만 동생은 천천히 강 풍경을 그리고 싶었대.','말을 나눈 둘은 갈 때는 경주하고 돌아올 때는 함께 강을 그리기로 했어.'],
    [[-35,24],1,'학교에서 호수 쪽으로 난 길','별은 반죽이 자꾸 갈라져 한 달이나 연습해야 했어. 드디어 약과가 완성된 날, 할머니가 손뼉을 치며 웃었지.','별은 제일 맛있게 구워진 첫 약과를 꼭꼭 싸서 할머니 책상에 올려 두었어.'],
    [[-105,-42],1,'역사공원과 학교 사이','누리가 기사를 쓸 때마다 이제는 한 번 더 생각한대. “내가 이 기사의 주인공이라면 어떻게 느낄까?”','신문 마지막 면에 단장이 답을 적었어. “내 마음을 먼저 물어봐 줘서 고마워.”']
  ].map(([at,index,hint,story,end],i)=>({at,i,index,hint,story,end,id:'sjPost'+i}));
  const post=s=>{
    const m=mail[s.sjCompanion-1];
    return m&&done(s,m.i)&&!s.flags[m.id]?m:null;
  };
  const distance=m=>Math.hypot(E.hero.position.x-m.at[0],E.hero.position.z-m.at[1]);
  async function letter(){
    const g=G(),s=g.S,m=post(s);
    if(!m)return;
    const f=crew[m.i];
    if(distance(m)>2.85){
      const v=await panel(f.name+'의 비밀 우편함',`<p>둘이서만 열 수 있는 편지가 있어.</p><p class="sjLine">${m.hint}</p><p>금빛 봉투를 찾아서 가까이 다가가 봐.</p>`,[['go','같이 찾아가기'],['close','직접 찾을게']]);
      if(v==='go')E.target={x:m.at[0],z:m.at[1],guide:true};
      return;
    }
    const pair=jobs.slice(m.i*2,m.i*2+2),j=pair[m.index],opts=mix(pair).map(t=>[t.id,t.name]);
    if(SJ_FIRST.on(s)){
      const a=SJ_FIRST.tale(j),other=pair[1-m.index];
      if(await SJ_FIRST.ask(f.name+'의 비밀 편지',a.pic,shortMail[m.i],j.name+'<small>'+a.meaning+'</small>',other.name+'<small>'+SJ_FIRST.tale(other).meaning+'</small>',a.meaning)!=='yes')return;
    }else{
    let hint='편지에 제목을 붙여 줄래?';
    while(true){
      const v=await panel(f.name+'의 숨은 편지','<p class="sjLine">'+m.story+'</p><p>'+hint+'</p>',opts);
      if(v==='close')return;
      if(v===j.id)break;
      hint=pair[1-m.index].meaning+' '+j.tip;
    }
    }
    award(m.id,4);
    await panel(j.name+' · 동전 +4',glyphs(j)+'<p>'+m.end+'</p><p class="sjNote">'+j.meaning+'</p>',[['ok','같이 걷기']]);
  }
  const postButton=document.querySelector('#sjPost');
  function updatePost(s){
    const m=post(s),b=postButton;
    if(!m){if(!b.hidden)b.hidden=true;return}
    const d=distance(m),text=d<=2.85?'✉ 편지 열기':crew[m.i].name+' · 비밀 편지 '+Math.ceil(d)+'m';
    if(b.textContent!==text)b.textContent=text;
    if(b.hidden)b.hidden=false;
    b.classList.toggle('near',d<=2.85);
  }
  function map(){
    const d=SJ_MAP,path=(points,color,width)=>`<polyline points="${points.map(p=>p.join(',')).join(' ')}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
    const poly=(p,c)=>`<polygon points="${p.map(x=>x.join(',')).join(' ')}" fill="${c}"/>`;
    return `<svg viewBox="-130 -112 260 224" aria-hidden="true">
      <rect x="-130" y="-112" width="260" height="224" fill="#dcdabe"/>
      ${d.parks.map(p=>poly(p,'#9fbe90')).join('')}
      ${d.ways.map(w=>path(w.pts,'#f9f4db',w.w*.78)).join('')}
      ${E.area.paths.map(p=>path(p.pts,'#b49772',1.3)).join('')}
      ${poly(d.lake,'#589cae')}${poly(d.water,'#589cae')}
      ${path([[-18,-11.7],[18,-11.7]],'#589cae',9)}
      ${path(d.ring,'#faf5db',3)}
      <g fill="#52645c" font-size="9"><text x="103" y="-96">북 ↑</text><text x="-64" y="-90">어진동</text><text x="24" y="-53">호수공원</text><text x="-105" y="31">나성동</text><text x="84" y="15">수목원</text><text x="1" y="93" fill="white">금 강</text><text x="93" y="97">시청</text></g>
    </svg>`;
  }
  const xy=([x,z])=>'left:'+(50+x/2.6)+'%;top:'+(50+z/2.24)+'%';
  async function browse(initial){
    const g=G(),s=g.S,all=[...jobs,...park];
    let t=initial||(ready(s)?park.at(-1):active(s)||closest(s)||park[0]);
    const pin=(j,v,at)=>`<button style="${xy(at)}" data-pin="${j.id}" title="${j.place}" aria-label="${j.place}">${v}</button>`;
    const row=j=>`<button data-route="${j.id}"><b>${s.flags[j.id]?'✓':j.friend?j.i+1:'★'}</b>${j.place}<small>${s.flags[j.id]?j.name:j.friend?j.friend.name+' · '+(SJ_FIRST.on(s)?SJ_FIRST.tale(j).title:j.title):j.title||'찾아가기'}</small></button>`;
    const m=g.modal(`<div class="sjAtlas" role="dialog" aria-label="세종시 탐험 지도">
      <header><strong>세종시</strong><button data-act="puzzles">★ 별빛 퍼즐 ${SJ_PUZZLES.count(s)}/8</button>${SJ_NEWS.stats(s).seen?'<button data-act="press">세종신문</button>':''}<span>친구 ${friends(s).length}/8　성어 ${SJ_NEWS.stats(s).seen}/20</span><button data-act="close">닫기</button></header>
      <div class="sjMapCol"><div class="sjPlan">${map()}
        ${jobs.map(j=>pin(j,j.i+1,[[-32,-22],[-20,-47],[-51,-54],[-85,-34],[24,11],[-5,35],[54,-5],[80,-25],[-39,50],[-68,58],[54,50],[82,93],[-56,25],[-23,72],[-110,-62],[-112,-18]][j.i])).join('')}
        ${pin(park[0],'★',[0,0])}<i style="${xy([E.hero.position.x,E.hero.position.z])}" title="내 위치"></i>
      </div><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors · ODbL · 게임용 각색</a></div>
      <div class="sjItinerary"><div class="sjCard"></div><div class="sjStops">
      <button class="skChange" data-act="mode">${SJ_FIRST.toggle(s)} · 바꾸기</button>
      ${SJ_TICKET.row(s)}
      <p class="sjWhy">${s.flags.sjEncore?'무대에 다시 오면 단장의 오늘의 문제가 기다려.':ready(s)?'단장님께 친구들의 약속을 전하러 수상 무대로 가자!':'헤어지기 싫어 마지막 장을 숨긴 단장님. 친구의 부탁 두 가지를 도우면 단장님께 보낼 답장을 받아.'}</p>
      <h3>★ 호수공원 · 결말 세 장을 모아 단장 만나기</h3><div>${park.map(row).join('')}</div>
      <h3>도시의 친구들 · 누구부터 만나도 좋아!</h3><div>${jobs.map(row).join('')}</div>
      </div></div></div>`,'cityAtlas');
    const q=sel=>m.querySelector(sel);
    const show=()=>{
      const i=t.i>>1,f=t.friend;
      for(const b of m.querySelectorAll('[data-pin],[data-route]')){
        const id=b.dataset.pin||b.dataset.route;
        b.classList.toggle('picked',id===t.id||(!f&&b.dataset.pin===park[0].id));
        b.classList.toggle('sent',!!s.flags[id]);
      }
      q('.sjCard').innerHTML=`<b>${t.place}　·　${f?f.name+'의 부탁':t.title||'축제 마당'}</b>
        <p>${f?s.flags[t.id]?t.name+'　'+t.meaning:(SJ_FIRST.on(s)?SJ_FIRST.tale(t).title:t.title)+'　/　'+f.role: t===park.at(-1)?(ready(s)?'편지를 열어 약속을 완성해 봐.':'단장이 마지막 장을 감춘 이유를 알아내자.'):t===park.at(-2)?'7급과 6급 한자로 단어를 완성해 봐.':'사라진 결말을 찾아 이야기를 되살려 줘.'}</p>
        <div><button data-act="bus">축제 버스</button><button data-act="walk">걸어가기</button>
        ${f&&done(s,i)?`<button data-act="join">${s.sjCompanion===i+1?'동행 끝':'함께 걷기'}</button>`:''}
        ${s.flags[t.id]?'<button data-act="read">다시 읽기</button>':''}</div>`;
    };
    show();
    const act=await new Promise(resolve=>{
      m.onclick=e=>{
        const b=e.target.closest('button');if(!b)return;
        g.AU.play('click');
        if(b.dataset.act)return resolve(b.dataset.act);
        t=all.find(o=>o.id===(b.dataset.route||b.dataset.pin));show();
        if(b.dataset.pin)q('[data-route="'+t.id+'"]').scrollIntoView({block:'nearest'});
      };
    });
    g.closeModal(m);
    if(act==='close')return;
    if(act==='mode'){
      const choice=await panel('세종시 놀이 고르기','<p>그림부터 보고 싶으면 그림 놀이를 골라.</p>',[['little','그림 놀이 · 한 걸음씩'],['classic','도전 놀이 · 예전 문제']]);
      if(choice!=='close'&&(choice==='classic')===SJ_FIRST.on(s))SJ_FIRST.switchMode(s);
      return browse(t);
    }
    if(act==='ticket')return SJ_TICKET.board();
    if(act==='puzzles'){await SJ_PUZZLES.open();return browse(t)}
    if(act==='press'){await SJ_NEWS.open();return browse(t)}
    if(act==='join'){
      const idx=(t.i>>1)+1;
      s.sjCompanion=s.sjCompanion===idx?0:idx;g.save();return browse(t);
    }
    if(act==='read'){
      if(SJ_FIRST.on(s))await SJ_FIRST.use(t,true);
      else if(t.friend)await review(t);
      else await panel(t.name,glyphs(t)+'<p>'+t.literal+'</p><p>'+t.meaning+'</p>',[['ok','지도 보기']]);
      return browse(t);
    }
    if(act==='walk'){guide(t);return}
    if(act==='bus'){
      await g.fade(true);
      const z=t.at[1]+(t.friend&&!ENGINE.blocked(t.at[0],t.at[1]+1.56)?1.56:0);
      E.hero.position.set(t.at[0],0,z);ENGINE.placeParty();
      E.target=null;s.sjLead=t.id;g.save();g.updateQuest();await g.fade(false);
    }
  }
  const atlas=()=>pause(()=>browse());
  window.SJ_CITY={post,updatePost,init,trial,active,atlas,ready,count,review,encore,resolve,friends};
})();

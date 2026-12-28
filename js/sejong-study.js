// 본편 붓통과 사자성어 수첩에서 독립한 세종시 읽기 놀이.
(() => {
  // [글자, 훈음, 낱말, 뜻] · 한자로 7급/6급 표와 대조. 한국 획순은 평가하지 않는다.
  const levels={
    7:[
      ['春','봄 춘','춘분','봄에 낮과 밤의 길이가 거의 같아지는 날'],['夏','여름 하','하계','여름철'],
      ['秋','가을 추','추석','음력 팔월 보름에 지내는 명절'],['冬','겨울 동','동계','겨울철'],
      ['天','하늘 천','천체','하늘에 있는 별이나 행성 같은 물체'],['地','따 지','지하','땅 아래'],
      ['入','들 입','입구','들어가는 곳'],['出','날 출','출구','나가는 곳'],
      ['紙','종이 지','한지','우리나라의 전통 종이'],['字','글자 자','한자','중국에서 생겨 우리도 쓰는 글자'],
      ['休','쉴 휴','휴식','하던 일을 멈추고 잠깐 쉬기'],['旗','기 기','국기','나라를 나타내는 깃발']
    ],
    6:[
      ['朝','아침 조','조식','아침에 먹는 밥'],['夜','밤 야','야경','밤에 보이는 경치'],
      ['晝','낮 주','주간','해가 떠 있는 동안'],['陽','볕 양','양지','햇볕이 잘 드는 곳'],
      ['近','가까울 근','근처','가까운 곳'],['遠','멀 원','원거리','먼 거리'],
      ['速','빠를 속','속도','움직이는 빠르기'],['通','통할 통','통로','지나다닐 수 있는 길'],
      ['開','열 개','개장','놀이공원 등이 문을 여는 일'],['園','동산 원','공원','누구나 산책하거나 놀 수 있는 곳'],
      ['樹','나무 수','가로수','길을 따라 심은 나무'],['太','클 태','태양','커다란 빛을 내는 해']
    ]
  };
  // 배운 낱말과 다른 쓰임에서 같은 글자를 찾는다. 대괄호 안의 소리에 밑줄을 긋는다.
  const lives={
    春:['오늘은 봄이 시작된다는 입[춘]이야.','봄이 시작된다는 절기야.'],
    夏:['더워져서 시원한 [하]복으로 갈아입었어.','여름에 입는 옷이야.'],
    秋:['벼가 익어서 농부가 [추]수를 시작했어.','가을에 익은 곡식을 거두는 일이야.'],
    冬:['찬 바람이 불어서 따뜻한 [동]복을 입었어.','겨울에 입는 옷이야.'],
    天:['별을 보려고 [천]문대에 갔어.','하늘의 별과 행성을 관찰하는 곳이야.'],
    地:['땅이 흔들리는 [지]진 대피 훈련을 했어.','땅이 갑자기 흔들리는 현상이야.'],
    入:['학교에 처음 들어가는 날, [입]학식에 갔어.','학생이 되어 학교에 들어가는 일을 축하해.'],
    出:['경주가 시작돼! [출]발선에 서자.','떠나거나 달리기 시작하는 선이야.'],
    紙:['다 쓴 신문과 공책을 폐[지]로 모았어.','쓰고 나서 버리는 종이를 말해.'],
    字:['돌에 새긴 글[자]를 읽어 봤어.','말을 눈으로 보게 적은 기호야.'],
    休:['오늘은 학교도 쉬는 [휴]일이야.','일하거나 공부하다가 쉬는 날이야.'],
    旗:['우리나라의 깃발은 태극[기]야.','태극 무늬가 있는 우리나라 국기야.'],
    朝:['아침에 전교생이 모여 [조]회를 했어.','학교 등에서 아침에 여는 모임이야.'],
    夜:['밤에 활동하는 부엉이는 [야]행성 동물이야.','주로 밤에 활동하는 성질이야.'],
    晝:['낮과 밤을 합쳐 [주]야라고 해. 앞 글자를 골라 봐.','낮 주와 밤 야를 써서 낮과 밤을 함께 불러.'],
    陽:['햇빛을 받아 전기를 만드는 태[양]광 발전소에 갔어.','태양광은 해에서 나오는 빛이야.'],
    近:['가까운 곳까지는 걸어가자. [근]거리니까!','거리가 가까워.'],
    遠:['멀리 있는 달을 망[원]경으로 봤어.','먼 곳의 물체를 크게 보여 주는 도구야.'],
    速:['빠르게 달리는 고[속] 열차를 탔어.','아주 빠른 속도를 말해.'],
    通:['차와 사람이 다니는 길에서는 교[통] 신호를 지켜.','사람이나 차가 오가는 걸 말해.'],
    開:['벚꽃이 피는 [개]화 시기가 다가와.','꽃봉오리가 열리며 꽃이 피는 일이야.'],
    園:['동물들이 사는 동물[원]에 갔어.','동물을 기르며 사람들이 구경할 수 있게 한 곳이야.'],
    樹:['[수]목원에서 여러 종류의 나무를 봤어.','나무를 모아 가꾸고 연구하는 곳이야.'],
    太:['지구는 [태]양계의 행성이야.','태양과 그 주위를 도는 행성 등이 한 식구야.']
  };
  // 한자의 생김새에서 출발해 비슷한 소리의 낱말 중 뜻이 통하는 곳을 찾는다.
  // [맞는 표지, 다른 표지, 공통으로 살필 소리, 비교 설명]
  const signs={
    春:['입춘 · 봄맞이 행사','입추 · 가을맞이 행사','춘','입춘은 봄이, 입추는 가을이 시작되는 때야.'],
    夏:['하복 · 여름 교복 판매','하교 · 수업 뒤 귀가 안내','하','하복은 여름옷이야. 하교는 학교에서 집으로 돌아가는 일이야.'],
    秋:['추수 · 가을걷이 체험','추가 · 한 명 더 신청','추','추수는 가을에 곡식을 거두는 일이야. 추가는 더 보태는 일이야.'],
    冬:['동계 · 겨울 운동 교실','동쪽 · 해 뜨는 쪽 전망대','동','동계는 겨울철을 가리켜. 동쪽은 방향을 나타내.'],
    天:['천문대 · 별 보기','천 원 · 입장료 내기','천','천문대는 하늘을 관찰하는 곳이야. 천 원의 천은 수를 나타내.'],
    地:['지하 · 땅 아래 승강장','폐지 · 버린 종이 수거함','지','지하는 땅 아래야. 폐지의 지는 종이 지(紙)야.'],
    入:['입장 · 공연장 안으로','퇴장 · 공연장 밖으로','입','입장은 안으로 들어가는 일이고 퇴장은 밖으로 나가는 일이야.'],
    出:['출발 · 경주 시작','도착 · 경주 끝','출','출발은 길을 떠나거나 움직이기 시작하는 거야. 도착은 다다르는 일이야.'],
    紙:['색지 · 색을 입힌 종이','지하 · 땅 아래 매장','지','색지는 색깔이 있는 종이야. 지하의 지는 땅을 가리키는 地야.'],
    字:['문자 · 글로 전하는 소식','의자 · 앉아서 쉬는 곳','자','문자는 말을 적는 글자야. 의자는 앉을 때 쓰는 가구야.'],
    休:['휴식 · 잠깐 쉬는 곳','휴대 · 들고 다니는 물건','휴','휴식할 때는 잠깐 쉬어. 휴대는 손에 들거나 몸에 지니는 일이야.'],
    旗:['국기 · 나라를 상징하는 깃발','악기 · 소리를 내는 도구','기','국기는 나라의 깃발이야. 악기의 기는 도구를 뜻해.'],
    朝:['조식 · 아침 식사','조명 · 무대 불빛','조','조식은 아침에 먹는 밥이야. 조명은 빛을 비추는 일이야.'],
    夜:['야경 · 해가 진 뒤 경치','야외 · 건물 밖 행사','야','야경은 밤 풍경이야. 야외는 낮에도 갈 수 있는 건물 밖이야.'],
    晝:['주간 · 해가 떠 있는 시간','주말 · 한 주의 끝','주','여기서 주간은 낮 동안이야. 주말의 주는 일주일을 가리켜.'],
    陽:['양지 · 볕이 드는 쉼터','양쪽 · 두 방향 출구','양','양지는 해가 비치는 곳이야. 양쪽은 두 쪽 모두를 뜻해.'],
    近:['근처 · 가까운 가게','근육 · 몸을 움직이는 힘','근','근처는 가까운 곳이야. 근육은 몸을 움직이게 하는 조직이야.'],
    遠:['원거리 · 멀리 있는 곳','공원 · 나무가 있는 쉼터','원','원거리는 먼 거리야. 공원의 원은 동산 원(園)이야.'],
    速:['고속 · 빠른 열차','약속 · 만나기로 정한 시간','속','고속은 빠른 속도야. 약속은 서로 지키기로 정한 일이야.'],
    通:['통로 · 오가는 길','물통 · 물을 담는 그릇','통','통로는 서로 통하는 길이야. 물통은 물을 담는 그릇이야.'],
    開:['개장 · 문을 여는 시간','개수 · 물건의 수','개','개장은 문을 열어 손님을 받는 일이야. 개수는 몇 개인지를 뜻해.'],
    園:['정원 · 꽃과 나무를 가꾼 뜰','원거리 · 먼 곳까지 가는 버스','원','정원은 나무와 꽃을 가꾸는 뜰이야. 원거리의 원은 멀 원(遠)이야.'],
    樹:['가로수 · 길가의 나무','생수 · 마시는 물','수','가로수는 길을 따라 심은 나무야. 생수의 수는 물 수(水)야.'],
    太:['태양 · 지구를 비추는 큰 별','태풍 · 강한 비바람을 몰고 오는 폭풍','태','태양에는 클 태를 써. 태풍의 태는 바람을 가리키는 다른 글자야.']
  };
  async function readSigns(panel,s,cards){
    const notes=s.sjSigns||{};
    const items=shuffled(cards).sort(([a],[b])=>(notes[a]||0)-(notes[b]||0)).slice(0,3);
    let alone=0;
    for(const [i,[ch,read]] of items.entries()){
      const [yes,no,sound,why]=signs[ch],opts=shuffled([['yes',yes],['no',no]]);
      let helped=false;
      while(true){
        const v=await panel('거리의 간판 · '+(i+1)+' / '+items.length,
          `<div class="sjSign"><b>${ch}</b><span>어느 간판의 ‘${sound}’에 이 글자를 쓸까?</span></div>
          <p class="sjLine">${helped?'‘'+read+'’을 생각하고 간판의 설명을 다시 읽어 봐.':'소리와 뜻이 둘 다 맞는 간판을 찾아 줘.'}</p>`,
          helped?opts:[...opts,['signHint','뜻 보기']],'sjChoices sjStreet');
        if(v==='close')return;
        if(v==='yes')break;
        helped=true;notes[ch]=-1;s.sjSigns=notes;GAME_API.save();
      }
      if(!helped){alone++;notes[ch]=s.day||1}
      s.sjSigns=notes;GAME_API.save();GAME_API.AU.play('leaf');
      const v=await panel(ch+' · '+read,`<p class="sjSignResult">${yes}</p><p>${why}</p>`,
        [['ok',i+1===items.length?'결과 보기':'다음 간판']],'sjApply');
      if(v==='close')return;
    }
    await panel('거리의 간판',`<p>뜻을 보지 않고 처음에 고른 간판 ${alone} / ${items.length}개</p>
      <p class="sjLine">${alone===items.length?'소리와 뜻을 함께 잘 살폈어.':'도움을 받은 글자는 다음에 먼저 만나자.'}</p>`,[['ok','돌아가기']]);
  }

  async function applyWords(panel,s,cards){
    const progress=s.sjRecall||{},day=s.day||1;
    const rank=([ch])=>progress[ch]||0;
    const round=shuffled(cards).sort((a,b)=>rank(a)-rank(b)).slice(0,3);
    let solo=0;
    for(const [i,c] of round.entries()){
      const [ch,read,word]=c,[sentence,why]=lives[ch];
      const line=sentence.replace(/\[(.)\]/,'<u>$1</u>');
      const choices=shuffled([c,...shuffled(cards.filter(a=>a!==c)).slice(0,s.diff==='easy'?1:2)]);
      let hint='',opts=choices.map((a,j)=>[String(j),'<b>'+a[0]+'</b>']);
      while(true){
        const a=await panel('생활 속 한자 · '+(i+1)+' / '+round.length,
          '<p class="sjSentence">'+line+'</p><p class="sjLine">'+(hint||'밑줄 친 소리와 뜻에 맞는 한자를 찾아봐.')+'</p>',opts,'sjApply');
        if(a==='close')return;
        if(choices[+a]===c)break;
        const other=choices[+a];
        progress[ch]=progress[ch]>0||progress[ch]===-2?-2:-1;
        s.sjRecall=progress;GAME_API.save();
        hint='고른 글자는 ‘'+other[1]+'’. '+other[2]+'에 쓰여. '+why+' ‘'+read+'’을 찾아봐.';
        opts=opts.filter(([id])=>id!==a);
      }
      const paid=progress[ch]>0||progress[ch]===-2;
      const bonus=!hint&&!paid;
      if(!hint)solo++;
      // 헷갈린 글자는 다음 판 맨 앞에 둔다. 이미 받은 보상을 반복 지급하지 않는다.
      progress[ch]=hint?(paid?-2:-1):day;
      if(bonus){s.coins=(s.coins||0)+1;GAME_API.updateHud()}
      s.sjRecall=progress;GAME_API.save();GAME_API.AU.play('leaf');
      const res=await panel(ch+' · '+read+(bonus?' · 동전 +1':''),'<p class="sjSentence">'+line+'</p><p>'+why+'</p><p class="sjNote">'+word+'에서 익힌 '+ch+'도 같은 글자야.</p>',
        [['ok',i+1===round.length?'결과 보기':'다음 문장']],'sjApply');
      if(res==='close')return;
    }
    await panel('생활 속 한자', '<p>혼자 맞힌 글자 '+solo+' / '+round.length+'자</p><p class="sjLine">'+
      (solo===round.length?'새 낱말에서도 척척 찾아냈어!':'힌트를 본 글자는 다음에 먼저 만나자.')+'</p>',[['ok','돌아가기']]);
  }
  const shuffled=xs=>{
    const a=xs.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[j],a[i]]=[a[i],a[j]]}
    return a;
  };
  const book=s=>s.sjStudy||{};
  const count=(s,n)=>levels[n].filter(([ch])=>book(s)[ch]).length;
  function earn(cards){
    const g=GAME_API,s=g.S,done=book(s);
    let earned=0;
    for(const [ch] of cards)if(!done[ch]){done[ch]=1;earned++}
    s.sjStudy=done;s.coins=(s.coins||0)+earned;g.save();g.updateHud();
    return earned;
  }
  function board(title,body,setup){
    const g=GAME_API;
    return new Promise(resolve=>{
      const m=g.modal(`<section class="sjPaper sjBoard" role="dialog" aria-label="${title}"><div class="sjTop">세종 · 체험마당<button type="button" data-exit>닫기</button></div>
        <h2>${title}</h2>${body}<p class="sjLine" aria-live="polite"></p></section>`);
      let ended=false;
      function finish(value){if(!ended){ended=true;g.closeModal(m);resolve(value)}}
      m.querySelector('[data-exit]').onclick=()=>finish(false);
      setup(m,finish,text=>m.querySelector('.sjLine').textContent=text);
    });
  }
  function pairs(cards){
    // 선택한 글자와 같은 훈음을 잇는다. 글자를 누르면 훈음과 낱말이 아래에 보인다.
    const easy=GAME_API.S.diff==='easy';
    return board('등불 짝 잇기',`<div class="sjMatch"><div>${cards.map(([ch],i)=>`<button type="button" data-ch="${i}"><b>${ch}</b></button>`).join('')}</div>
      <div>${shuffled(cards).map(c=>`<button type="button" data-read="${cards.indexOf(c)}">${c[1]}</button>`).join('')}</div></div><button type="button" data-clue>도움말</button>`,
      (m,finish,say)=>{
        let sel=null,left=cards.length;
        const clue=m.querySelector('[data-clue]');
        clue.hidden=true;
        clue.onclick=()=>{if(sel){const [ch,read,word]=cards[sel.dataset.ch];say(ch+' · '+read+' — '+word+'에 쓰는 글자야.')}};
        say('위쪽 한자 등불을 고르고 아래에서 뜻과 소리를 찾아 봐.');
        for(const b of m.querySelectorAll('[data-ch]'))b.onclick=()=>{
          sel?.classList.remove('picked');sel=b;sel.classList.add('picked');
          const [ch,read,word,desc]=cards[b.dataset.ch];SJ_SCENES.light(ch,cards.length-left);
          clue.hidden=easy;clue.textContent=ch+' 힌트 보기';
          say(easy?ch+' '+read+' · '+word+' — '+desc:word+' · '+desc);
        };
        for(const b of m.querySelectorAll('[data-read]'))b.onclick=()=>{
          if(!sel)return say('먼저 위쪽에서 글자를 골라 줘.');
          if(sel.dataset.ch!==b.dataset.read)return say('다시 찾아봐. '+cards[sel.dataset.ch][0]+' · '+cards[sel.dataset.ch][1]+'!');
          const card=cards[b.dataset.read];say('연결! '+card[2]+' · '+card[3]);
          sel.disabled=b.disabled=true;sel=null;clue.hidden=true;GAME_API.AU.play('leaf');
          if(!--left)finish(true);else SJ_SCENES.light(card[0],cards.length-left);
        };
      });
  }
  async function route(cards,fromTown){
    const order=shuffled(cards);
    const easy=GAME_API.S.diff==='easy';
    const crossing=fromTown?board.bind(null,'호수 징검돌'):SJ_SCENES.stones.bind(null,order);
    return crossing(`<div class="sjSteps">${order.map((c,i)=>`<button type="button" data-step="${i}"><b>${c[0]}</b><small>${easy?c[1]:'·'}</small></button>`).join('')}</div>`,
      (m,finish,say,land)=>{
        let n=0;
        const prompt=()=>say((n+1)+'번째 돌 · '+cards[n][2]+'! '+cards[n][3]+'에 어울리는 글자는?');
        prompt();
        for(const b of m.querySelectorAll('[data-step]'))b.onclick=()=>{
          const row=order[b.dataset.step];
          if(row!==cards[n]){
            for(const step of m.querySelectorAll('[data-step]:enabled'))step.querySelector('small').textContent=order[step.dataset.step][1];
            return say(row[0]+' · '+row[1]+'. '+cards[n][2]+'에 쓰는 ‘'+cards[n][1]+'’을 찾아봐.');
          }
          if(!easy)for(const step of m.querySelectorAll('[data-step]:enabled'))step.querySelector('small').textContent='·';
          b.disabled=true;b.querySelector('small').textContent=(n+1)+'번째';GAME_API.AU.play('water');
          land?.(+b.dataset.step);SJ_SCENES.light(row[0],n+1);if(++n===cards.length)finish(true);else prompt();
        };
      });
  }
  function memory(cards){
    const deck=shuffled(cards.flatMap(c=>[[c,0],[c,1]]));
    return board('반딧불 기억 카드',`<div class="sjMemory" style="--cols:${Math.min(cards.length,4)}">${deck.map((entry,i)=>
      `<button type="button" data-memory="${i}" aria-label="${i+1}번 카드 뒤집기">✦</button>`).join('')}</div>`,(m,finish,say)=>{
      let first=null,pending=null,left=cards.length;
      say('두 장씩 뒤집어 한자와 훈음이 맞는 짝을 찾아봐. 시간제한은 없어!');
      function hide(b){b.classList.remove('picked');b.textContent='✦';b.setAttribute('aria-label',(+b.dataset.memory+1)+'번 카드 뒤집기')}
      for(const b of m.querySelectorAll('[data-memory]'))b.onclick=()=>{
        if(first===b)return;
        if(pending){pending.forEach(hide);pending=null}
        const [c,reading]=deck[b.dataset.memory];
        b.innerHTML=reading?c[1]:'<b>'+c[0]+'</b>';
        b.removeAttribute('aria-label');b.classList.add('picked');
        if(!first){
          first=b;say(reading?c[1]+' 글자를 찾아 줘.':GAME_API.S.diff==='easy'?c[0]+' · '+c[1]+'을 찾아 줘.':c[2]+'에 쓰는 '+c[0]+'의 뜻과 소리는?');return;
        }
        const [other]=deck[first.dataset.memory];
        if(other===c){
          b.disabled=first.disabled=true;
          GAME_API.AU.play('leaf');say('맞았어! '+c[2]+' · '+c[3]);
          if(!--left)finish(true);else SJ_SCENES.light(c[0],cards.length-left);
        }else{
          say(other[0]+' '+other[1]+' · '+c[0]+' '+c[1]+' — 다음 카드를 누르면 다시 가려져.');
          pending=[first,b];
        }
        first=null;
      };
    });
  }
  // 처음에는 두 글자만. 한자·읽기 표시를 함께 주고, 문장과 간판은 나중에 다시 찾게 한다.
  const pictures='꽃 해 도토리 눈 구름 새싹 집 신발 편지 책 달 깃발 밥 달 해 해 집 달 토끼 다리 가방 꽃 나무 해'.split(' ');
  const picture=ch=>pictures['春夏秋冬天地入出紙字休旗朝夜晝陽近遠速通開園樹太'.indexOf(ch)];
  async function smallQuiz(s,action,cards){
    const F=SJ_FIRST,sign=action==='signs',name=sign?'그림 간판':'한자 탐정';
    const marks=sign?(s.sjSigns??={}):(s.sjRecall??={});
    const list=shuffled(cards).sort(([a],[b])=>(marks[a]||0)-(marks[b]||0)).slice(0,sign?3:2);
    for(const [ch,read,word] of list){
      const other=shuffled(cards.filter(v=>v[0]!==ch))[0]||levels[7].find(v=>v[0]!==ch);
      const [sentence,why]=lives[ch],signsRow=signs[ch];
      const opt=(x,y)=>x+'<small>'+y+'</small>';
      const marker={};
      const line=sign?'어느 간판일까?':sentence.replace(/\[(.)\]/,'<u>$1</u>');
      const result=await F.ask(name,picture(ch),line,sign?signsRow[0]:opt(ch,read),sign?signsRow[1]:opt(other[0],other[1]),sign?signsRow[3]:why,[],
        sign?ch+' · '+read:word+'의 ‘'+read+'’ 찾기',marker);
      if(result!=='yes')return;
      const paid=marks[ch]>0||marks[ch]===-2;
      if(!sign&&marker.solo&&!paid){s.coins=(s.coins||0)+1;GAME_API.updateHud()}
      marks[ch]=marker.solo?(s.day||1):paid?-2:-1;
      GAME_API.save();
      if(await F.page(ch+' · '+read+(!sign&&marker.solo&&!paid?' · 동전 +1':''),'<p>'+(sign?signsRow[3]:why)+'</p>',[['ok','알겠어!']])==='close')return;
    }
  }
  async function littlePlay(panel){
    const s=GAME_API.S,F=SJ_FIRST;
    let n;
    for(;;){
      if(!n)n=await panel('한자 놀이터','<p>그림을 보고 두 글자씩 놀자.</p>',[7,6].map(k=>[k,k+'급 · '+count(s,k)+' / 12자']));
      if(n==='close')return;
      const done=book(s),notes=levels[n].filter(c=>done[c[0]]);
      const act=await panel(n+'급 · 그림 한자','<p>'+(notes.length>=2?'오늘은 어떤 놀이를 할까?':'한 판 놀면 간판과 한자 탐정이 열려.')+'</p>',
        [['pair','등불 켜기'],['jump','토끼 징검돌'],['peek','짝꿍 찾기'],...(notes.length>=2?[['life','한자 탐정'],['signs','그림 간판']]:[]),['notes','내 글자 '+notes.length+'개'],['back','급수 바꾸기']]);
      if(act==='close')return;
      if(act==='back'){n=null;continue}
      if(act==='life'||act==='signs'){await smallQuiz(s,act,notes);continue}
      if(act==='notes'){
        await F.page('내 글자',notes.length?notes.map(([ch,read,w,desc])=>`<details><summary>${ch}　${read} · ${w}</summary>${desc}　${s.sjSigns?.[ch]>0?'간판 ✓':''} ${s.sjRecall?.[ch]>0?'문장 ✓':''}</details>`).join(''):'두 글자씩 모아 봐.',[['ok','돌아가기']]);continue;
      }
      const two=shuffled(levels[n]).sort(([a],[b])=>Number(!!done[a])-Number(!!done[b])).slice(0,2);
      const caption=two.map(([ch,read,w])=>`<div class="skLine">${F.draw(picture(ch))}<div><b>${ch}　${read}</b><br>${w}</div></div>`).join('');
      if(await F.page('오늘의 두 글자',caption,[['go','시작!']])!=='go')return;
      if(act==='jump'){
        const jump=await F.sequence('토끼 징검돌',two.map(([ch,r],i)=>['토끼',r+' · '+ch+' 돌로 폴짝!',ch,two[1-i][0]]));
        if(jump!=='win')return;
      }else{
        for(const [i,[ch,read,w]] of two.entries()){
          const [alt,r]=two[1-i];
          SJ_SCENES.light(ch,i);
          const match=act==='peek';
          const v=await F.ask(match?'짝꿍 찾기':'등불 켜기',match?picture(ch):'등불',
            match?w+'에 쓰는 글자는?':ch+' · '+read+' 등불을 켜 줘.',
            match?ch+'<small>'+read+'</small>':F.draw(ch),match?alt+'<small>'+r+'</small>':F.draw(alt),ch+' · '+read,[],match?read:'같은 모양을 찾아 봐.');
          if(v!=='yes')return;
        }
      }
      const coins=earn(two);
      if(await F.page(coins?'동전 +'+coins:'두 글자 성공!',caption,[['again','다른 놀이'],['close','그만하기']])==='close')return;
    }
  }
  async function play(panel,fromTown=false){
    if(SJ_FIRST.on())return littlePlay(panel);
    const s=GAME_API.S;
    let n;
    while(true){
      n=await panel('세종 한자 놀이터',`<p>등불, 징검돌, 기억 카드 중 하나를 골라 봐. 새 글자 하나마다 동전 1개! 사자성어와 따로 모아.</p>`,
        [7,6].map(k=>[k,k+'급 · '+count(s,k)+' / '+levels[k].length+'자']));
      if(n==='close')return;
      const done=book(s);
      const notes=levels[n].filter(c=>done[c[0]]);
      const action=await panel(n+'급 · 오늘의 놀이',`<p class="sjLine">${notes.length?'생활 속 한자는 문장을 읽고 글자 찾기, 거리의 간판은 한자를 보고 낱말 찾기야.':'처음이라면 등불 짝 잇기부터! 한 판을 끝내면 생활 속 한자와 거리의 간판이 열려.'}</p>`,
        [['pairs','등불 짝 잇기'],['route','호수 징검돌'],['memory','반딧불 기억 카드'],...(notes.length>=2?[['apply','생활 속 한자'],['signs','거리의 간판']]:[]),['notes','배운 글자 '+notes.length+'개'],['back','급수 바꾸기']]);
      if(action==='close')return;
      if(action==='back')continue;
      if(action==='apply'){await applyWords(panel,s,notes);continue}
      if(action==='signs'){await readSigns(panel,s,notes);continue}
      if(action==='notes'){
        await panel(n+'급 · 배운 글자',notes.length?'<div class="sjWords">'+notes.map(([ch,read,word,desc])=>`<div><b>${ch}</b><span>${read} · ${word}<small>${desc}</small><small>${s.sjRecall?.[ch]>0?'새 낱말 성공':s.sjRecall?.[ch]<0?'다시 볼 글자':'생활 속 한자에 도전!'}</small><small>${s.sjSigns?.[ch]>0?'간판 혼자 성공':s.sjSigns?.[ch]<0?'간판 다시 보기':'간판에 도전!'}</small></span></div>`).join('')+'</div>':'<p>한 판을 끝내면 여기에 글자가 생겨.</p>',[['back','돌아가기']]);
        continue;
      }
      const size=s.diff==='hard'?6:s.diff==='normal'?4:3;
      const cards=shuffled(levels[n]).sort((a,b)=>Number(!!done[a[0]])-Number(!!done[b[0]])).slice(0,size);
      const games={pairs,route,memory};
      SJ_SCENES.light('字',0);
      if(!await games[action](cards,fromTown))return;
      const coins=earn(cards);
      GAME_API.AU.play('learn');
      const end=await panel(n+'급 · '+count(s,n)+' / '+levels[n].length+'자',`<div class="sjGlyphs">${cards.map(([ch,read])=>`<div><b>${ch}</b>${read}</div>`).join('')}</div>
        <p>${coins?'새 글자 '+coins+'자 · 동전 +'+coins:'한 판을 마쳤어. 뜻을 떠올리며 간판도 읽어 볼까?'}</p>`,[['apply','생활 속 한자'],['signs','거리의 간판'],['again','한 판 더'],['close',fromTown?'수첩으로':'공원으로']]);
      if(end==='apply')await applyWords(panel,s,levels[n].filter(([ch])=>book(s)[ch]));
      else if(end==='signs')await readSigns(panel,s,levels[n].filter(([ch])=>book(s)[ch]));
      else if(end!=='again')return;
    }
  }
  const reading=h=>Object.values(levels).flat().find(row=>row[0]===h)?.[1];
  window.SJ_STUDY={play,count,reading,trial:panel=>{
    const cards=[levels[7][5],levels[6][11],levels[6][7]];
    return SJ_FIRST.on()?smallQuiz(GAME_API.S,'signs',cards):readSigns(panel,GAME_API.S,cards);
  }};
})();

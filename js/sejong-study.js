// 본편 붓통과 사자성어 수첩에서 독립한 세종시 읽기 놀이.
(() => {
  // [글자, 훈음, 낱말, 뜻] · 한자로 7급/6급 표와 대조. 한국 획순은 평가하지 않는다.
  const levels={
    7:[
      ['春','봄 춘','춘분','봄에 낮과 밤의 길이가 거의 같아지는 날'],['夏','여름 하','하계','여름철'],
      ['秋','가을 추','추석','가을에 달이 둥글게 뜨는 명절'],['冬','겨울 동','동계','겨울철'],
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
        hint=other[0]+'는 ‘'+other[1]+'’. 이번에는 ‘'+read+'’을 찾아봐.';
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
          const [ch,read,word,desc]=cards[b.dataset.ch];
          clue.hidden=easy;clue.textContent=ch+' 힌트 보기';
          say(easy?ch+' '+read+' · '+word+' — '+desc:word+' · '+desc);
        };
        for(const b of m.querySelectorAll('[data-read]'))b.onclick=()=>{
          if(!sel)return say('먼저 위쪽에서 글자를 골라 줘.');
          if(sel.dataset.ch!==b.dataset.read)return say('다시 찾아봐. '+cards[sel.dataset.ch][0]+' · '+cards[sel.dataset.ch][1]+'!');
          const card=cards[b.dataset.read];say('연결! '+card[2]+' · '+card[3]);
          sel.disabled=b.disabled=true;sel=null;clue.hidden=true;GAME_API.AU.play('leaf');
          if(!--left)finish(true);
        };
      });
  }
  async function route(cards){
    const order=shuffled(cards);
    const easy=GAME_API.S.diff==='easy';
    return board('호수 징검돌',`<div class="sjSteps">${order.map((c,i)=>`<button type="button" data-step="${i}"><b>${c[0]}</b><small>${easy?c[1]:'·'}</small></button>`).join('')}</div>`,
      (m,finish,say)=>{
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
          if(++n===cards.length)finish(true);else prompt();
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
          if(!--left)finish(true);
        }else{
          say(other[0]+' '+other[1]+' · '+c[0]+' '+c[1]+' — 다음 카드를 누르면 다시 가려져.');
          pending=[first,b];
        }
        first=null;
      };
    });
  }
  async function play(panel,fromTown=false){
    const s=GAME_API.S;
    let n;
    while(true){
      n=await panel('세종 한자 놀이터',`<p>등불, 징검돌, 기억 카드 중 하나를 골라 봐. 새 글자 하나마다 동전 1개! 사자성어와 따로 모아.</p>`,
        [7,6].map(k=>[k,k+'급 · '+count(s,k)+' / '+levels[k].length+'자']));
      if(n==='close')return;
      const done=book(s);
      const notes=levels[n].filter(c=>done[c[0]]);
      const action=await panel(n+'급 · 오늘의 놀이',`<p class="sjLine">${notes.length?'생활 속 한자에서 새 낱말로 복습해 봐. 혼자 처음 맞히면 글자마다 동전 1개!':'처음이라면 등불 짝 잇기부터! 한 판을 끝내면 생활 속 한자가 열려.'}</p>`,
        [['pairs','등불 짝 잇기'],['route','호수 징검돌'],['memory','반딧불 기억 카드'],...(notes.length>=2?[['apply','생활 속 한자']]:[]),['notes','배운 글자 '+notes.length+'개'],['back','급수 바꾸기']]);
      if(action==='close')return;
      if(action==='back')continue;
      if(action==='apply'){await applyWords(panel,s,notes);continue}
      if(action==='notes'){
        await panel(n+'급 · 배운 글자',notes.length?'<div class="sjWords">'+notes.map(([ch,read,word,desc])=>`<div><b>${ch}</b><span>${read} · ${word}<small>${desc}</small><small>${s.sjRecall?.[ch]>0?'새 낱말 성공':s.sjRecall?.[ch]<0?'다시 볼 글자':'생활 속 한자에 도전!'}</small></span></div>`).join('')+'</div>':'<p>한 판을 끝내면 여기에 글자가 생겨.</p>',[['back','돌아가기']]);
        continue;
      }
      const size=s.diff==='hard'?6:s.diff==='normal'?4:3;
      const cards=shuffled(levels[n]).sort((a,b)=>Number(!!done[a[0]])-Number(!!done[b[0]])).slice(0,size);
      const games={pairs,route,memory};
      if(!await games[action](cards))return;
      const coins=earn(cards);
      GAME_API.AU.play('learn');
      const end=await panel(n+'급 · '+count(s,n)+' / '+levels[n].length+'자',`<div class="sjGlyphs">${cards.map(([ch,read])=>`<div><b>${ch}</b>${read}</div>`).join('')}</div>
        <p>${coins?'새 글자 '+coins+'자 · 동전 +'+coins:'모두 기억했구나! 복습 성공'}</p>`,[['apply','생활 속 한자'],['again','한 판 더'],['close',fromTown?'수첩으로':'공원으로']]);
      if(end==='apply')await applyWords(panel,s,levels[n].filter(([ch])=>book(s)[ch]));
      else if(end!=='again')return;
    }
  }
  // 도토리 일곱 개를 아침과 저녁 바구니에 직접 나누어 담는다.
  function acorns(){
    return board('아침 셋, 저녁 넷',`<p>원숭이들이 아침에 세 개는 적대. 일곱 개를 그대로 두고 아침에 하나 더 줄 수 있을까?</p>
      <div class="sjNuts"><button type="button" data-time="0"></button><button type="button" data-time="1"></button></div>
      <footer><button type="button" data-confirm>원숭이에게 보여 주기</button></footer>`,(m,finish,say)=>{
      let am=3;
      const btns=m.querySelectorAll('[data-time]');
      const paint=()=>{
        btns.forEach((b,i)=>{const n=i?7-am:am;b.innerHTML=(i?'저녁':'아침')+' '+n+'개<div>'+'<i></i>'.repeat(n)+'</div>';b.disabled=!n});
        say('도토리가 든 바구니를 누르면 반대쪽으로 하나가 옮겨져.');
      };
      paint();
      btns.forEach((b,i)=>b.onclick=()=>{am+=i?1:-1;paint();GAME_API.AU.play('click')});
      m.querySelector('[data-confirm]').onclick=()=>am===4?finish(true):say('아침이 '+am+'개야. 아침을 4개로 맞춰 봐.');
    });
  }
  window.SJ_STUDY={play,acorns,count};
})();

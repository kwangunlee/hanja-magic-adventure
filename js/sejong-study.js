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
    return board('등불 짝 잇기',`<div class="sjMatch"><div>${cards.map(([ch],i)=>`<button type="button" data-ch="${i}"><b>${ch}</b></button>`).join('')}</div>
      <div>${shuffled(cards).map(c=>`<button type="button" data-read="${cards.indexOf(c)}">${c[1]}</button>`).join('')}</div></div>`,
      (m,finish,say)=>{
        let sel=null,left=cards.length;
        say('위쪽 한자 등불을 고르고 아래에서 뜻과 소리를 찾아 봐.');
        for(const b of m.querySelectorAll('[data-ch]'))b.onclick=()=>{
          sel?.classList.remove('picked');sel=b;sel.classList.add('picked');
          const [ch,read,word,desc]=cards[b.dataset.ch];
          say(ch+' '+read+' · '+word+' — '+desc);
        };
        for(const b of m.querySelectorAll('[data-read]'))b.onclick=()=>{
          if(!sel)return say('먼저 위쪽에서 글자를 골라 줘.');
          if(sel.dataset.ch!==b.dataset.read)return say('다시 찾아봐. '+cards[sel.dataset.ch][0]+'는 '+cards[sel.dataset.ch][1]+'!');
          const card=cards[b.dataset.read];say('연결! '+card[2]+' · '+card[3]);
          sel.disabled=b.disabled=true;sel=null;GAME_API.AU.play('leaf');
          if(!--left)finish(true);
        };
      });
  }
  async function route(cards){
    const order=shuffled(cards);
    return board('호수 징검돌',`<div class="sjSteps">${order.map((c,i)=>`<button type="button" data-step="${i}"><b>${c[0]}</b><small>${c[1]}</small></button>`).join('')}</div>`,
      (m,finish,say)=>{
        let n=0;
        const prompt=()=>say((n+1)+'번째 돌 · '+cards[n][2]+'! '+cards[n][3]+'에 어울리는 글자는?');
        prompt();
        for(const b of m.querySelectorAll('[data-step]'))b.onclick=()=>{
          const row=order[b.dataset.step];
          if(row!==cards[n])return say(row[0]+'는 '+row[1]+'. '+cards[n][2]+'에 쓰는 ‘'+cards[n][1]+'’을 찾아봐.');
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
          first=b;say(reading?c[1]+' 글자를 찾아 줘.':c[0]+' · '+c[1]+'을 찾아 줘.');return;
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
      const action=await panel(n+'급 · 오늘의 놀이',`<p class="sjLine">새로운 글자를 먼저 만나요. 익힌 글자는 수첩에 남아요.</p>`,
        [['pairs','등불 짝 잇기'],['route','호수 징검돌'],['memory','반딧불 기억 카드'],['notes','배운 글자 '+notes.length+'개'],['back','급수 바꾸기']]);
      if(action==='close')return;
      if(action==='back')continue;
      if(action==='notes'){
        await panel(n+'급 · 배운 글자',notes.length?'<div class="sjWords">'+notes.map(([ch,read,word,desc])=>`<div><b>${ch}</b><span>${read} · ${word}<small>${desc}</small></span></div>`).join('')+'</div>':'<p>한 판을 끝내면 여기에 글자가 생겨.</p>',[['back','돌아가기']]);
        continue;
      }
      const size=s.diff==='hard'?6:s.diff==='normal'?4:3;
      const cards=shuffled(levels[n]).sort((a,b)=>Number(!!done[a[0]])-Number(!!done[b[0]])).slice(0,size);
      const games={pairs,route,memory};
      if(!await games[action](cards))return;
      const coins=earn(cards);
      GAME_API.AU.play('learn');
      if(await panel(n+'급 · '+count(s,n)+' / '+levels[n].length+'자',`<div class="sjGlyphs">${cards.map(([ch,read])=>`<div><b>${ch}</b>${read}</div>`).join('')}</div>
        <p>${coins?'새 글자 '+coins+'자 · 동전 +'+coins:'모두 기억했구나! 복습 성공'}</p>`,[['again','한 판 더'],['close',fromTown?'수첩으로':'공원으로']])!=='again')return;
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

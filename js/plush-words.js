// 캐치팡팡의 인형 꼬리표. 전투 한자 습득, 단어 마법 발견, 세종시 간판 점수와 별개다.
(() => {
  // 같은 인형의 세 낱말은 서로의 선택지다. 예문은 뜻을 짐작할 수 있는 장면으로 쓴다.
  const stories={
    starotter:[
      ['友情','우정','친구끼리 서로 아끼는 마음','수달이가 가장 아끼는 조약돌을 단짝에게 건넸어요.'],
      ['星座','성좌','여러 별을 이어 만든 별자리','수달이가 밤하늘의 별 일곱 개를 이어 국자 모양을 그렸어요.'],
      ['江邊','강변','강을 따라 이어진 물가','수달이가 강 바로 옆 모래밭에 발자국을 남겼어요.']
    ],
    tanuki:[
      ['森林','삼림','나무들이 빽빽이 자라는 숲','너구리가 커다란 나무들 사이에서 나뭇잎 모자를 찾았어요.'],
      ['野生','야생','사람이 기르지 않고 자연에서 살아감','숲속 너구리는 스스로 먹이를 구하고 보금자리도 찾아요.'],
      ['夜行','야행','밤에 돌아다니는 일','낮잠을 푹 잔 너구리가 해가 진 뒤에 산책을 나섰어요.']
    ],
    chipmunk:[
      ['收集','수집','여러 가지 물건을 모으는 일','다람쥐가 모양이 다른 도토리를 하나씩 모았어요.'],
      ['貯藏','저장','나중에 쓰도록 간직해 둠','다람쥐가 겨울에 먹으려고 도토리를 땅속에 묻어 뒀어요.'],
      ['食糧','식량','살아가는 데 필요한 먹을거리','다람쥐가 겨울을 나려면 도토리와 밤이 넉넉해야 해요.']
    ],
    butdol:[
      ['敎室','교실','수업을 하는 방','붓돌이가 칠판 앞에 서서 친구들에게 글씨를 가르쳐요.'],
      ['學生','학생','학교에서 배우는 사람','붓돌이도 오늘은 책가방을 메고 선생님께 글씨를 배워요.'],
      ['韓紙','한지','우리나라의 전통 종이','붓돌이가 닥나무 껍질로 만든 종이에 글씨를 써요.']
    ],
    bulssi:[
      ['火山','화산','용암이나 재가 뿜어져 나오는 산','불씨가 산꼭대기에서 흘러내리는 붉은 용암을 봤어요.'],
      ['火力','화력','불이 내는 힘','불씨가 장작을 더 넣자 불이 세져서 물이 금방 끓어요.'],
      ['火光','화광','불에서 나오는 빛','깜깜한 밤, 불씨가 든 횃불 덕분에 길이 환해졌어요.']
    ],
    iseul:[
      ['水中','수중','물속','이슬이가 잠수해서 물고기 옆을 헤엄쳐요.'],
      ['水上','수상','물 위','이슬이가 띄운 종이배가 물에 둥둥 떠 있어요.'],
      ['水力','수력','흐르거나 떨어지는 물의 힘','이슬이가 물길을 열자 커다란 물레방아가 돌아가요.']
    ],
    kkaebi:[
      ['月光','월광','달에서 오는 빛','깨비가 등불을 껐는데도 보름달 덕분에 마당이 환해요.'],
      ['友人','우인','가깝게 사귀는 친구','깨비가 늘 함께 놀던 단짝에게 초대장을 보냈어요.'],
      ['一心','일심','여럿이 함께 품은 한마음','깨비와 친구들이 마음을 모아 꺼진 등불을 살렸어요.']
    ],
    bau:[
      ['山中','산중','산속','바우가 산길을 한참 오르자 사방이 나무와 바위로 둘러싸였어요.'],
      ['下山','하산','산에서 내려오는 일','바우가 꼭대기에서 도시락을 먹고 산 아래 마을로 돌아와요.'],
      ['山地','산지','산이 많은 땅','바우가 지도를 펴니 산과 산이 줄줄이 이어져 있어요.']
    ],
    hwiri:[
      ['風力','풍력','바람의 힘','휘리가 바람을 불자 멈춰 있던 풍차가 돌아가요.'],
      ['東風','동풍','동쪽에서 불어오는 바람','휘리가 해 뜨는 동쪽에서 서쪽으로 나뭇잎을 날려요.'],
      ['北風','북풍','북쪽에서 불어오는 바람','휘리가 북쪽에서 남쪽으로 눈송이를 날려요.']
    ],
    turtle:[
      ['長生','장생','오래도록 사는 것','느릿 할배는 백 살이 넘었는데도 아주 건강해요.'],
      ['一生','일생','태어나서 죽을 때까지의 기간','느릿 할배는 알에서 깨어난 날부터 마지막 날까지의 이야기를 써요.'],
      ['生年','생년','태어난 해','느릿 할배가 달력에서 자신이 태어난 연도를 가리켜요.']
    ],
    inkblob:[
      ['白紙','백지','아무것도 쓰지 않은 흰 종이','먹방울이가 글씨를 쓰려고 새하얀 종이를 펼쳤어요.'],
      ['大小','대소','큼과 작음','먹방울이가 커다란 점과 아주 작은 점을 나란히 찍어요.'],
      ['中心','중심','한가운데','먹방울이가 동그라미 한가운데에 점을 콕 찍어요.']
    ],
    peachbun:[
      ['生日','생일','태어난 날을 기념하는 날','딸기 토끼가 케이크에 나이만큼 초를 꽂았어요.'],
      ['果實','과실','나무나 풀에 맺히는 열매','딸기 토끼가 꽃이 진 자리에 빨갛게 익은 딸기를 발견했어요.'],
      ['草食','초식','주로 식물을 먹는 것','딸기 토끼는 풀과 잎을 오물오물 씹어 먹어요.']
    ],
    panda:[
      ['竹林','죽림','대나무가 우거진 숲','판다가 좋아하는 대나무가 빽빽하게 자라 있어요.'],
      ['大木','대목','크고 굵은 나무','판다가 두 팔을 활짝 벌려도 줄기를 다 안을 수 없어요.'],
      ['樹木','수목','나무를 통틀어 이르는 말','판다가 소나무와 참나무를 한데 묶어 부를 말을 찾고 있어요.']
    ],
    maple:[
      ['丹楓','단풍','가을에 잎이 붉거나 노랗게 물드는 것','레서판다의 초록 잎사귀가 빨갛고 노랗게 변했어요.'],
      ['秋風','추풍','가을에 부는 바람','가을이 되자 선선한 바람이 레서판다의 꼬리를 간질여요.'],
      ['山水','산수','산과 물이 어우러진 경치','레서판다가 산봉우리와 굽이치는 강을 한 폭에 담았어요.']
    ],
    calico:[
      ['三色','삼색','세 가지 빛깔','삼색이의 털은 하양, 까망, 주황이 섞여 있어요.'],
      ['門外','문외','문의 바깥쪽','삼색이가 문을 넘어 밖에서 방울을 울려요.'],
      ['下校','하교','수업을 마치고 학교에서 돌아옴','삼색이가 마지막 수업을 마치고 집에 오는 아이를 마중 가요.']
    ],
    snowpeng:[
      ['氷山','빙산','바다에 떠다니는 커다란 얼음덩이','펭귄이 바다에 떠 있는 산만 한 얼음을 지나가요.'],
      ['南北','남북','남쪽과 북쪽','펭귄이 지구본의 남극과 북극을 하나씩 짚어요.'],
      ['冬季','동계','겨울철','펭귄이 겨울에 열리는 눈썰매 대회에 목도리를 두르고 왔어요.']
    ],
    sprout:[
      ['生長','생장','생물이 자라는 것','개구리 머리 위 새싹이 어제보다 한 뼘 더 컸어요.'],
      ['水生','수생','물에서 사는 것','개구리가 연못에 뿌리를 내리고 사는 연꽃을 살펴봐요.'],
      ['春風','춘풍','봄에 부는 바람','겨울잠에서 깬 개구리의 뺨에 따뜻한 봄바람이 스쳐요.']
    ],
    honeybear:[
      ['冬眠','동면','동물이 겨울을 나는 긴 잠','꿀꽃 곰이 겨울 내내 굴에서 자고 봄에 깨어났어요.'],
      ['日光','일광','해에서 오는 빛','꿀꽃 곰이 해가 비치는 따뜻한 곳에서 털을 말려요.'],
      ['花粉','화분','꽃에서 생기는 고운 가루','꿀꽃 곰이 꽃향기를 맡자 코끝에 노란 가루가 묻었어요.']
    ],
    milkseal:[
      ['水泳','수영','물속을 헤엄치는 일','물범이 지느러미로 물을 저으며 바위까지 헤엄쳐요.'],
      ['海水','해수','바닷물','물범이 사는 바다의 물은 짠맛이 나요.'],
      ['地上','지상','땅 위','물범이 물에서 나와 모래사장에 누워 쉬어요.']
    ]
  };
  const extra={情:'뜻 정',星:'별 성',座:'자리 좌',江:'강 강',邊:'가 변',森:'수풀 삼',野:'들 야',行:'다닐 행',
    收:'거둘 수',集:'모을 집',貯:'쌓을 저',藏:'감출 장',糧:'양식 량',
    果:'열매 과',實:'열매 실',草:'풀 초',食:'먹을 식',竹:'대 죽',林:'수풀 림',
    丹:'붉을 단',楓:'단풍나무 풍',色:'빛 색',氷:'얼음 빙',季:'계절 계',眠:'잘 면',
    花:'꽃 화',粉:'가루 분',泳:'헤엄칠 영',海:'바다 해'};
  const known=(s,h)=>s.learned?.includes(h)||!!s.sjStudy?.[h];
  function reading(h){
    const d=DATA.HANJA[h];
    return d?d.hun+' '+d.eum:SJ_STUDY.reading(h)||extra[h];
  }
  function pick(s,id){
    const counts=s.plushWords||{};
    const score=([word])=>[...word].filter(h=>known(s,h)).length;
    // 우선 덜 만난 낱말을 고르고, 횟수가 같으면 배운 글자가 많은 것부터 읽는다.
    return [...stories[id]].sort((a,b)=>(counts[a[0]]||0)-(counts[b[0]]||0)||score(b)-score(a))[0][0];
  }
  const entry=(id,key)=>stories[id]?.find(([word])=>word===key);
  function remember(s,key){
    const counts=s.plushWords ||= {};
    counts[key]=(counts[key]||0)+1;
  }
  function ask(s,id,key,demo=false){
    const g=GAME_API, [word,name,meaning,scene]=entry(id,key);
    const answers=stories[id].map(row=>row[2]);
    for(let i=answers.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [answers[i],answers[j]]=[answers[j],answers[i]];
    }
    const familiar=[...word].every(h=>known(s,h));
    const badge=demo?'무료 체험':s.plushWords?.[key]?'다시 만난 낱말':familiar?'배운 글자로 만든 말':'새 낱말';
    const m=g.modal(`<section class="toyTicket" role="dialog" aria-modal="true" aria-labelledby="ticketTitle" tabindex="-1">
      <div class="toyWindow">
        <span class="toyRibbon">${LIFE_DATA.MACHINES.star.set.includes(id)?'★ 희귀 인형':'캐치팡팡'}</span>
        <figure><img src="${TOYS.icon(id)}" alt=""></figure>
        <strong>${LIFE_DATA.PLUSH[id]}</strong>
        <span>${demo?'체험용 인형이에요':'뜻을 맞히면 내 가방으로!'}</span>
      </div>
      <div class="toyPaper">
        <div class="toyLetters">
          ${[...word].map(h=>`<div><b>${h}</b><span>${reading(h)}</span></div>`).join('')}
          <div class="toySound"><small>${badge}</small><b>${name}</b></div>
        </div>
        <p class="toyScene">${scene}</p>
        <h2 id="ticketTitle">‘${name}’은 무슨 뜻일까요?</h2>
        <div class="toyChoices">${answers.map((a,i)=>`<button type="button" data-meaning><i>${i+1}</i>${a}</button>`).join('')}</div>
        <p role="status" class="toyHint">글자 아래의 뜻과 소리를 읽어 봐요.</p>
      </div></section>`,'plushQuiz');
    const card=m.querySelector('.toyTicket');
    card.focus({preventScroll:true});
    return new Promise(resolve=>{
      let finished=false;
      const hint=m.querySelector('.toyHint');
      const choices=[...m.querySelectorAll('[data-meaning]')];
      choices.forEach((btn,i)=>btn.onclick=()=>{
        if(finished||btn.disabled)return;
        if(answers[i]!==meaning){
          btn.disabled=true;
          btn.querySelector('i').textContent='×';
          const other=stories[id].find(row=>row[2]===answers[i]);
          hint.textContent='그건 ‘'+other[1]+'’의 뜻이에요. 다시 골라 봐요!';
          hint.classList.add('retry');
          const left=choices.filter(b=>!b.disabled);
          if(left.length===1)left[0].classList.add('guided');
          g.AU.play('click');
          return;
        }
        finished=true;
        g.closeModal(m);
        resolve();
      });
    });
  }
  const glyphs=word=>'<b class="toyHanja">'+word+'</b>';
  function summary(id,key){
    const [word,name,meaning]=entry(id,key);
    return `<div class="toyLearned">${glyphs(word)} <strong>${name}</strong> · ${meaning}</div>`;
  }
  function notebook(m,s){
    const collected=Object.entries(stories).flatMap(([id,items])=>items.filter(([key])=>s.plushWords?.[key]).map(row=>[id,...row]));
    if(!collected.length)return;
    const details=document.createElement('details');
    details.className='toyNotebook';
    details.innerHTML=`<summary>인형 낱말장 · ${collected.length} / ${Object.values(stories).flat().length}</summary>`;
    // 펼쳤을 때만 인형 그림을 그린다.
    details.ontoggle=()=>{
      if(!details.open||details.childElementCount>1)return;
      details.insertAdjacentHTML('beforeend',collected.map(([id,word,name,meaning,scene])=>`<div>
        <img src="${TOYS.icon(id)}" alt="${LIFE_DATA.PLUSH[id]}">
        <div>${glyphs(word)} <strong>${name}</strong> · ${meaning}<br>
          <span>${[...word].map(reading).join(' + ')}</span><br><small>${scene}</small></div>
      </div>`).join(''));
    };
    m.querySelector('.bstat2').after(details);
  }
  window.PLUSH_WORDS={stories,pick,entry,ask,remember,summary,notebook,reading};
})();

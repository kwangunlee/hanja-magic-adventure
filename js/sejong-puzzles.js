// 세종시 별빛 우체국. 우표를 모으는 일은 답장·본편과 독립이고, 중단한 판은 수준별로 이어진다.
(() => {
  const {crew}=SJ_LETTERS,B=SJ_BRAIN,{stamps,board,facts,names}=SJ_STAMPS;
  const levels=['새싹','도전','고수'],ids=B.seq(8);
  const sets=[
    ['할머니의 서가','순서 추리','山 메 산','책 두 권씩 바꿔서 단서를 모두 맞춰 줘.','책을 두 번에 걸쳐 골라 자리를 바꿔.','‘바로’가 붙으면 사이에 다른 책을 끼울 수 없어.','책등 사이에서 첫 나루의 그림엽서를 찾았어. 지도에 山이 보이면 산이 있는 곳이야.'],
    ['잠든 등불 거리','원인과 결과','火 불 화','가로등이 한꺼번에 꺼졌어. 모두 밝혀 줄래?','누른 등과 상하좌우 등이 함께 켜지거나 꺼져.','같은 등을 두 번 누르면 처음과 같아. 가장자리는 이웃이 적어.','밤길이 환해지자 마지막 버스도 길을 찾았어. 등화의 火는 불빛을 뜻해.'],
    ['두 악단의 약속','규칙 찾기','同 같을 동','다리 양쪽의 두 악단이 동시에 연주하는 박자마다 박수를 표시해 줘.','●와 ◆가 같은 칸에 올 때만 아래에 ★을 찍어.','첫 줄과 둘째 줄의 반복 길이가 달라. 손가락으로 한 줄씩 짚어 봐.','박수가 딱 맞았어! 동시에 소리를 냈지. 同時는 같은 때라는 말이야.'],
    ['유리 온실의 아침','빛과 공간','日 날 일','그늘 속 꽃봉오리가 추워해. 거울을 돌려 햇빛을 꽃에 보내 줘.','거울을 누르면 기울기가 바뀌어.','왼쪽에서 들어오는 빛은 오른쪽이 높은 거울에서 위로, 낮은 거울에서 아래로 꺾여.','온실에 첫 꽃이 피었어. 日은 해를 뜻하기도 해. 日光은 햇빛이야.'],
    ['별자리 무대','접기와 대칭','星 별 성','바람이 무대의 별 절반을 날렸어. 빈 쪽에 별을 다시 켜 줘.','금빛 선을 따라 접으면 별끼리 겹쳐야 해.','가운데 선에서 한 칸 떨어진 별은 다른 쪽에서도 한 칸 떨어져.','두 무용수가 서로를 거울처럼 비추며 춤췄어. 별 무리를 星座라고 써.'],
    ['한 번만 건너는 다리','경로 설계','川 내 천','우편 자전거로 모든 다리를 딱 한 번씩 건너서 ★에 도착해 줘.','●에서 출발해 옆 섬을 눌러. 같은 섬은 다시 가도 돼.','작은 고리를 지나치면 돌아올 길이 없을 수 있어. 다리는 밝은 것만 쓸 수 있어.','다리마다 초대장을 하나씩 걸었어. 하천의 川은 물이 흐르는 내를 뜻해.'],
    ['사라진 가격표','수학 추리','金 쇠 금','가게 영수증만 남았어. 간식 한 개의 값을 찾아 줘.','같은 간식은 값이 같아. +와 −로 한 개 값을 정해.','같은 간식끼리 찾아 값을 반으로 나눠 봐.','정확한 값으로 따뜻한 간식을 샀어. 금액의 金은 돈을 뜻해.'],
    ['한 통의 진짜 편지','참과 거짓','信 믿을 신','취재 수첩에 사실과 소문이 섞였어. 편지가 있는 우체통을 찾아 줘.','왼쪽부터 하나씩 편지가 들었다고 생각해 봐.','우체통 하나를 골라 그때 맞는 문장이 몇 개인지 세어 봐.','편지에는 내일 공연을 기다린다고 쓰여 있어. 信은 편지라는 뜻도 있어.']
  ];
  // 우표를 받은 후, 원할 때만 우표 속 글자를 다른 낱말에서 한 번 더 읽는다.
  const words=[
    ['산길을 따라 정상까지 올라갔어.','등산','계산','등산의 산은 山이야. 계산할 때의 산은 수를 셈한다는 뜻이야.'],
    ['숯불을 담아 손을 녹이는 그릇이야.','화로','화분','화로는 불을 담는 그릇이야. 화분의 화는 꽃을 뜻해.'],
    ['서로 같은 반에서 공부하는 친구야.','동급생','동쪽','동급생은 같은 학년이나 학급의 친구야. 동쪽은 해가 뜨는 방향이야.'],
    ['해가 떠오르는 모습을 보러 갔어.','일출','일등','일출은 해가 나오는 일이야. 일등의 일은 숫자 하나야.'],
    ['밤하늘에 별이 무리지어 보였어.','성좌','성문','성좌는 별자리야. 성문은 성에 드나드는 문이야.'],
    ['비가 그치자 동네 개울이 맑아졌어.','하천','천장','하천은 강이나 시내야. 천장은 방 안에서 머리 위에 있는 부분이야.'],
    ['장난감을 사려고 돈을 모아 두었어.','저금','금지','저금의 금은 돈을 뜻해. 금지는 하지 못하게 막는 일이야.'],
    ['누리가 보낸 편지에 답장을 썼어.','답신','신발','답신은 편지 등에 답하는 거야. 信에는 믿음과 편지의 뜻이 있어.']
  ];
  const gift=(s,id,d)=>!!s.sjPuzzles?.boards?.[3*id+d]?.won;
  const star=(s,i)=>levels.some((_,d)=>gift(s,i,d));
  const count=s=>ids.filter(i=>star(s,i)).length;
  const title=i=>SJ_FIRST.on()?SJ_FIRST.names[i]:sets[i][0];
  const progress=(s,i)=>levels.map((l,d)=>`<i class="${gift(s,i,d)?'earned':''}" aria-label="${l} ${gift(s,i,d)?'완료':'미완료'}">★</i>`).join('');
  const seed=()=>Math.floor(Math.random()*4294967296);
  function state(s){
    if(!s.sjPuzzles||!Array.isArray(s.sjPuzzles.boards)||!Array.isArray(s.sjPuzzles.levels))s.sjPuzzles={boards:[],levels:[]};
    return s.sjPuzzles;
  }
  function loadCard(s,id,d){
    const db=state(s),i=id*3+d,old=db.boards[i],won=!!old?.won;
    db.levels[id]=d;
    let b;
    if(Number.isInteger(old?.seed)){
      b=B.create(id,d,old.seed);
      if(B.valid(b,old.a))return [b,old];
    }
    const before=b&&JSON.stringify({...b,seed:0});
    for(let t=0;t<20;t++){
      b=B.create(id,d,seed());
      if(!before||before!==JSON.stringify({...b,seed:0}))break;
    }
    const card=db.boards[i]={seed:b.seed,a:b.start,won};
    return [b,card];
  }
  const startLevel=(s,id)=>{
    const v=s.sjPuzzles?.levels?.[id];
    return Number.isInteger(v)&&v>=0&&v<3?v:({easy:0,normal:1,hard:2}[s.diff]??1);
  };
  function help(b){
    if(b.id===6&&b.d===1)return '두 영수증을 비교해 봐. 한 개 더 있는 간식의 값은 두 합계의 차이야.';
    if(b.id===6&&b.d===2)return '셋이 든 영수증에서 둘이 든 영수증 값을 빼면 빠진 간식 값이 나와.';
    if(b.id===4&&b.axis===2)return '대각선으로 종이를 접어 봐. 1행 3열의 별은 3행 1열로 가.';
    return sets[b.id][5];
  }
  function task(b){
    if(b.id===2)return '●는 '+b.w+'칸, ◆는 '+b.h+'칸씩 반복해. 겹치는 박자에만 ★을 찍어.';
    if(b.id===7)return '딱 '+b.target+'문장만 참이야. 편지가 있는 우체통은?';
    if(b.id===6)return '한 개 값은 1~'+b.limit+'냥. 간식마다 값이 달라.';
    return sets[b.id][3];
  }
  function meter(b,a){
    if(b.id===1)return '불이 켜진 등　'+B.seq(b.n).filter(i=>(a[0]>>i)&1).length+' / '+b.n;
    if(b.id===2)return '표시한 박수　'+a.filter(Boolean).length+'번';
    if(b.id===3)return B.trace(b,a).hit?'꽃이 빛을 받았어!':'빛의 시작　왼쪽 노란 해';
    if(b.id===4)return '옮긴 별　'+a.length+' / '+b.answer.length;
    if(b.id===5)return '건넌 다리　'+(a.length-1)+' / '+b.edges.length;
    if(b.id===6)return '영수증　'+b.rows.length+'장';
    return '';
  }
  function feedback(b,a){
    switch(b.id){
      case 0:return '표시한 단서를 다시 봐. 나머지 책은 그대로 둘 수 있을까?';
      case 1:return '남은 등도 함께 켜 보자. 순서가 달라도 괜찮아.';
      case 2:return '한 악단이 쉬는 박자에는 박수를 치지 않아. 빈칸도 다시 봐.';
      case 3:return '빛이 꽃을 지나쳤어. 어디에서 방향을 바꿔야 할까?';
      case 4:return a.length!==b.answer.length?'별의 수를 먼저 맞춰 봐.':'별의 수는 같아. 선에서 떨어진 거리를 비교해 봐.';
      case 5:return B.extend(b,a)?'아직 밝은 다리가 남아 있어.':'길이 막혔어. 한 수씩 되돌려 다른 다리를 찾아봐.';
      case 6:{
        if(a.includes(0))return '아직 값이 비어 있는 간식이 있어.';
        const i=b.rows.findIndex((r,k)=>B.sum(r,a)!==b.totals[k]);
        return (i+1)+'번째 합은 지금 '+B.sum(b.rows[i],a)+'냥이야. '+b.totals[i]+'냥으로 맞춰 줘.';
      }
      case 7:return !a.length?'우체통 하나를 먼저 골라 봐.':'여기를 고르면 참인 문장이 '+b.clues.filter(c=>B.truth(c,a[0])).length+'개야. 딱 '+b.target+'개여야 해.';
    }
  }
  function note(b,a,k){
    switch(b.id){
      case 0:return (k[0]+1)+'번째 자리에는 '+B.symbols[a[k[1]]]+' 책을 놓아 봐.';
      case 1:return '빛나는 테두리의 등을 눌러 봐. 이웃도 함께 바뀌어.';
      case 2:return (k+1)+'번째 박수 표시를 바꿔 봐.';
      case 3:return '테두리를 표시한 거울을 돌려 봐.';
      case 4:return '표시한 칸의 반대편 별을 확인해 봐.';
      case 5:return k<0?'이 길로는 다 건널 수 없어. 한 수 뒤로 가 봐.':'표시한 섬으로 가는 다리를 건너 봐.';
      case 6:return names[b.foods[Math.abs(k)-1]]+' 값을 1냥 '+(k>0?'올려':'내려')+' 봐.';
      case 7:return '표시한 통에 편지가 있다고 생각하고 문장마다 참인지 확인해 봐.';
    }
  }
  // 이번 판의 배치와 직접 찾은 값을 이용해 짧게 풀이한다.
  function explain(b,a){
    switch(b.id){
      case 0:return a.map(v=>B.symbols[v]).join(' → ')+' 순서에서만 단서가 모두 맞아.';
      case 1:return '이 판은 '+b.moves+'번만 눌러도 돼. 같은 등을 두 번 누르면 처음으로 돌아와.';
      case 2:return a.flatMap((v,i)=>v?[i+1]:[]).join('·')+'번째 박자에 두 악단의 소리가 겹쳐.';
      case 3:return '빛이 거울에서 직각으로 '+b.glass.length+'번 꺾여 꽃에 닿았어.';
      case 4:return b.axis===2?'대각선으로 접으면 가로와 세로의 자리가 서로 바뀌어.':'선 양쪽에서 같은 거리의 별 '+a.length+'쌍이 딱 겹쳐.';
      case 5:return '다리 '+b.edges.length+'개를 한 번씩 건넜어. 중간 섬에서는 들어가는 길과 나오는 길이 짝을 이뤄.';
      case 6:{
        const t=b.totals,i=b.d===2?b.rows[2][2]:b.rows[0][0];
        const calc=b.d===0?t[0]+' ÷ 2':(b.d===1?t[0]:t[2])+' − '+(b.d===1?t[1]:t[0]);
        return names[b.foods[i]]+' 한 개 값은 '+calc+' = '+a[i]+'냥이야.';
      }
      case 7:return B.symbols[b.ids[a[0]]]+' 우체통에 편지를 넣으면 '+b.clues.flatMap((c,i)=>B.truth(c,a[0])?[i+1]:[]).join('·')+'번째 문장만 참이야.';
    }
  }
  // 조작한 판은 닫을 때와 수준을 바꿀 때 바로 저장한다. 연속 탭은 한 번에 기록한다.
  function play(id,level){
    const g=GAME_API,s=g.S,[b,card]=loadCard(s,id,level);
    const [name,skill,word]=sets[id],epilogue=sets[id][6],history=[];
    // 막다른 길에서 그만뒀어도 지나온 섬을 하나씩 되짚을 수 있다.
    if(id===5)for(let i=1;i<card.a.length;i++)history.push(card.a.slice(0,i));
    const [han,meaning,read]=word.split(' ');
    let selected=-1,checked=false,hints=0,finished=false,closed=false,timer;
    return new Promise(resolve=>{
      const m=g.modal(`<section class="psGame topic${id}" role="dialog" aria-label="${name}">
        <header><button data-do="list">‹ 우표첩</button><h2>${name}</h2>
         <div class="psLevels" aria-label="퍼즐 난이도">${levels.map((x,i)=>`<button data-level="${i}" aria-pressed="${level===i}">${gift(s,id,i)?'★ ':''}${x}</button>`).join('')}</div>
         <button data-do="close">닫기</button></header>
        <div class="psPlay"><div class="psTable"></div><div class="psTools"><button data-do="reset">처음부터</button><button data-do="undo">한 수 뒤로</button><button data-do="hint">힌트</button></div></div>
        <aside><div class="psTag">${crew[id].name}　·　${skill} <small><b>${han}</b> ${meaning} ${read}</small></div>
         <p class="psTask">${task(b)}</p><div class="psFacts"></div><div class="psMsg" aria-live="polite"></div>
         <button class="psGo" data-do="check">확인하기</button></aside>
      </section>`,'psModal');
      const q=t=>m.querySelector(t),say=text=>{q('.psMsg').textContent=text};
      const render=(text=sets[id][4])=>{
        q('.psTable').innerHTML=board(b,card.a,selected,checked);
        q('.psFacts').innerHTML=facts(b,card.a,checked)||'<span>'+meter(b,card.a)+'</span>';
        q('[data-do=undo]').disabled=!history.length&&selected===-1;
        q('[data-do=reset]').disabled=selected===-1&&B.seq(b.start.length).every(i=>card.a[i]===b.start[i])&&card.a.length===b.start.length;
        say(text);
      };
      const end=v=>{
        if(closed)return;
        closed=true;clearTimeout(timer);g.save();g.closeModal(m);resolve(v);
      };
      const change=(next,log=true)=>{
        if(log){history.push(card.a);if(history.length>100)history.shift()}
        card.a=next;checked=false;selected=-1;clearTimeout(timer);timer=setTimeout(()=>g.save(),300);
        g.AU.play(id===3?'water':id===4?'leaf':'click');
        if(id===5&&!B.extend(b,next))return render('앞으로 다 건널 수 없는 길이야. 한 수 뒤로 가 보자.');
        render([1,3,5].includes(id)&&B.solved(b,next)?'준비됐어. 확인하기로 결과를 보자.':sets[id][4]);
      };
      const win=()=>{
        finished=true;clearTimeout(timer);
        const before=count(s),coins=card.won?0:level+1,why=explain(b,card.a);
        card.won=true;delete card.a;
        s.coins=(s.coins||0)+coins;
        g.save();g.updateHud();g.updateQuest();SJ_CITY_ART.refresh();g.AU.play('learn');
        const all=count(s),bonus=before<8&&all===8;
        q('.psGame').innerHTML=`<div class="psWon"><div class="psSeal">${stamps[id]}</div>
          <section><div class="psTag">${crew[id].name}의 우표　·　${levels[level]} ${coins?'　동전 +'+coins:'　다시 풀기 성공'}</div>
          <h2>${bonus?'별빛 우체국이 문을 열었어!':name+' 성공!'}</h2><p class="psWhy">${why}</p><div class="psWord" aria-live="polite"><p>${epilogue}</p>
          <p class="psFinish">${all===8?'우표 8종 완성! 호수공원 입구에 별빛 우편 기구가 떴어.':'모은 우표 '+all+' / 8　·　여덟 종류를 모아 우편 기구를 띄워 봐.'}</p>
          <button data-do="word">${han} 낱말 찾기</button></div>
          <div class="psAgain"><button data-do="list">우표첩</button><button data-do="repeat">새 문제</button>
          ${all===8?'<button data-do="fly">기구 타기</button>':''}
          ${level<2?'<button data-do="up">다음 단계</button>':''}<button class="psGo" data-do="close">돌아가기</button></div></section></div>`;
      };
      m.onclick=e=>{
        const btn=e.target.closest('button');if(closed||!btn||btn.disabled)return;
        const what=btn.dataset.do;
        if(['list','close','repeat','up','fly'].includes(what))return end(what);
        if(finished){
          const [story,yes,no,why]=words[id];
          if(what==='word'){
            q('.psWord').innerHTML=`<p>${story}　어느 말에 ${han} 글자가 들어갈까?</p>
              ${SJ_PLAY.mix([yes,no]).map(v=>'<button data-do="pick">'+v+'</button>').join(' ')}`;
          }else if(what==='pick'){
            const correct=btn.textContent===yes;
            q('.psWord').innerHTML=`<p>${correct?'맞았어!':'두 말을 비교해 봐.'}　${word} · ${yes}</p><p>${why}</p>`;
            g.AU.play(correct?'learn':'leaf');
          }
          return;
        }
        if(btn.hasAttribute('data-level')){
          const i=+btn.dataset.level;if(i!==level)end(i);return;
        }
        if(what==='reset')return change(b.start);
        if(what==='undo'){
          if(selected!==-1){selected=-1;return render()}
          if(history.length)return change(history.pop(),false);
          return;
        }
        if(what==='check'){
          if(B.solved(b,card.a))return win();
          selected=-1;checked=id!==7||card.a.length>0;render(feedback(b,card.a));g.AU.play('click');return;
        }
        if(what==='hint'){
          if(!hints++){btn.textContent='한 수 힌트';return say(help(b))}
          const k=B.step(b,card.a);
          if(k===null)return say('이제 확인하기를 눌러 봐.');
          selected=-1;render(note(b,card.a,k));
          for(const v of Array.isArray(k)?k:[k])q('[data-key="'+v+'"]')?.classList.add('psHint');
          return;
        }
        if(!btn.hasAttribute('data-key'))return;
        let k=+btn.dataset.key;
        if(id===0){
          if(selected===k){selected=-1;return render()}
          if(selected<0){selected=k;checked=false;return render('이 책과 자리를 바꿀 책을 눌러 줘.')}
          k=[selected,k];
        }
        const next=B.act(b,card.a,k);
        if(next===card.a)return say('밝은 다리로 연결된 이웃 섬을 눌러 줘.');
        change(next);
      };
      render();
    });
  }
  function album(){
    const g=GAME_API,s=g.S;
    return new Promise(resolve=>{
      const m=g.modal(`<section class="psAlbum" role="dialog" aria-label="별빛 우체국">
        <header><h2>별빛 우체국</h2>${count(s)===8?'<button data-air>기구 타기</button>':''}<span>우표 ${count(s)}/8　·　별 ${ids.reduce((v,i)=>v+levels.filter((_,k)=>gift(s,i,k)).length,0)}/24</span><button data-close>닫기</button></header>
        <p>${count(s)===8?'호수공원 입구에 별빛 우편 기구가 떴어. 새 문제로 다시 도전해 봐!':'바람에 우표가 흩어졌어. 친구들을 도와 여덟 종류를 모으면 호수공원에 우편 기구가 떠올라.'}</p>
        <div class="psShelf">${ids.map(i=>`<button class="topic${i}" data-stamp="${i}"><span>${stamps[i]}</span><div><b>${title(i)}</b><small>${crew[i].name} · ${SJ_FIRST.on(s)?sets[i][2]:sets[i][1]}</small><div>${progress(s,i)}</div></div></button>`).join('')}</div></section>`,'psModal');
      m.onclick=e=>{
        const b=e.target.closest('button');if(!b)return;
        g.AU.play('click');g.closeModal(m);
        resolve(b.hasAttribute('data-close')?null:b.hasAttribute('data-air')?'fly':+b.dataset.stamp);
      };
    });
  }
  async function little(id,d){
    const g=GAME_API,s=g.S,db=state(s),k=3*id+d;
    const controls=[['list','우표첩'],...['1단계','2단계','3단계'].map((v,i)=>[String(i),(gift(s,id,i)?'★ ':'')+v])];
    const res=await SJ_FIRST.puzzle(id,d,controls);
    if(res!=='win')return /^[012]$/.test(res)?Number(res):res;
    // 도전판의 seed, 풀던 답, 선택 단계는 그대로 두고 두 모드가 최초 보상만 공유한다.
    const card=db.boards[k]??={},coins=card.won?0:d+1;
    card.won=true;s.coins=(s.coins||0)+coins;g.save();g.updateHud();g.updateQuest();SJ_CITY_ART.refresh();
    const [line,yes,no,why]=words[id],han=sets[id][2];
    const buttons=[['list','우표첩'],['word','낱말 놀이'],['again','한 번 더']];
    if(count(s)===8)buttons.unshift(['fly','기구 타기']);
    else if(d<2)buttons.push(['up','다음 단계']);
    const go=await SJ_FIRST.page(crew[id].name+'의 우표 · '+count(s)+'/8',
      `<div class="skLine"><span class="skPic">${stamps[id]}</span><div>${han} · ${yes}<br>${coins?'별을 모았어! 동전 +'+coins:'다시 해냈어!'}</div></div>`,buttons);
    if(go!=='word')return go;
    const ok=await SJ_FIRST.ask(han, '',line,yes,no,why,[],han+' · '+yes);
    if(ok==='yes')return SJ_FIRST.page(yes,`<p>${why}</p>`,[['list','우표첩'],['again','다시 놀기']]);
    return 'list';
  }
  async function open(start){
    let id=start,level;
    for(;;){
      if(id==null){id=await album();if(id==null)return;level=null}
      if(id==='fly'){await SJ_CITY_ART.fly();id=null;continue}
      const child=SJ_FIRST.on();
      level??=child?0:startLevel(GAME_API.S,id);
      const v=await (child?little(id,level):play(id,level));
      if(v==='close')return;
      if(v==='list')id=null;
      if(v==='fly')id='fly';
      if(v==='up')level++;
      if(typeof v==='number')level=v;
    }
  }
  window.SJ_PUZZLES={title,open,count,star};
})();

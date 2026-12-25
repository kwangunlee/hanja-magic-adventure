// 불씨 외전 · 한밤의 마법 빵집. 본편은 현재 칸, 바로 놀기는 탭 안의 체험 기록만 쓴다.
(() => {
  const shelves=['images/bakery.webp','images/bench.webp','images/hearth.webp'];
  const goods=['딸기','블루베리','별사탕','꽃사탕','초콜릿'];
  const syrups=['초코','딸기','우유'];
  const foods=['케이크','도넛','크림빵'], models=['cake','ring','bun'];
  const ingredients=['밀가루','달걀','우유'],units=['컵','개','컵'];
  const numbers='〇一二三四五六七八九十';
  const guests=[
    ['baker','빵집 사장님',0,0,'내 생일을 기억했구나! 이렇게 따뜻한 불빛은 처음이야.'],
    ['kong','콩이',1,2,'별사탕을 하나씩 세면서 먹을 거야!'],
    ['mom','엄마',0,0,'딸기 향이 가득하네. 한 조각씩 나눠 먹자!'],
    ['sib','동생',1,4,'초콜릿은 마지막 한 입까지 아껴 둬야지!'],
    ['dad','아빠',2,1,'이 빵을 싸서 같이 낚시하러 갈까?'],
    ['baby','막내',2,3,'까아! 꼬오옷!'],
    ['iseul','이슬',0,1,'블루베리에 맺힌 물방울까지 반짝여요.'],
    ['kkaebi','깨비',2,2,'별사탕이라니! 오늘 밤은 방망이도 반짝이겠어!'],
    ['bau','바우',2,4,'초콜릿 바위… 바우가… 제일 좋아해.'],
    ['hwiri','휘리',1,3,'꽃향기를 타고 구름봉까지 날아갈래요!'],
    ['butdol','붓돌이',0,4,'먹물인 줄 알았더니 달콤한 초콜릿이잖아!']
  ];
  const regulars=[
    '', '학교 끝나자마자 달려왔어. 이번엔 별을 어디부터 먹지?',
    '네가 만든 케이크, 오늘은 엄마가 차를 내릴게.', '지난번엔 한 입에 먹었는데 오늘은 반씩 나눠 먹자!',
    '강가에 자리를 잡아 뒀어. 이 빵도 챙겨 가자!', '하나 더! 냠냠!',
    '다음에는 시냇물에 차갑게 식힌 산딸기도 가져올게요.',
    '방망이로 뚝딱 해도 네 빵은 못 만들겠더라!', '산꼭대기까지… 달콤한 냄새가 났어.',
    '구름보다 폭신하다고 친구들에게 자랑했어요!', '붓으로 이 맛을 어떻게 그리면 좋을까?'
  ];
  const key='bulssi-bakery-demo-1';
  const G=()=>window.GAME_API;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const unlocked=s=>!s.night&&!!(s.flags?.c1done||s.flags?.join_bulssi||s.party?.includes('bulssi'));
  let active=false;
  function invite(m,s,launch){
    if(!unlocked(s))return;
    const b=document.createElement('button');
    b.className='knInvite bkInvite';
    b.disabled=!['gp','home'].includes(s.area)||!!(G().E.heroPose||G().E.frozen||G().depth);
    b.innerHTML='<small>불씨 외전</small> 달빛 배달 <b>'+(b.disabled?'집이나 동네에서 만나요':s.bulssiBakery?.delivery?'배달과 빵집 ›':'젖은 편지 ›')+'</b>';
    b.onclick=launch;m.querySelector('.tabs').after(b);
  }
  function ledger(raw){
    const safe=n=>Number.isSafeInteger(n)&&n>0?n:0;
    const counts=o=>Object.fromEntries(guests.map(([id])=>[id,safe(o?.[id])]));
    // 예전 작품은 기본 굽기로 전시한다. 좌표 배열은 그대로 둔다.
    const cases={},bakes={},artwork={};
    for(const [id] of guests){
      const v=raw?.cases?.[id];
      if(Array.isArray(v)&&v.length&&v.length<=14&&v.every(a=>Array.isArray(a)&&a.length===3&&
        a.every(Number.isInteger)&&a[0]>=0&&a[0]<goods.length&&Math.hypot(a[1],a[2])<=129)){
        cases[id]=v;
        const cook=raw?.bakes?.[id];
        bakes[id]=Number.isInteger(cook)&&cook>=63&&cook<120?cook:91;
        const strokes=raw?.artwork?.[id];
        let left=BakeryArt.penLimit;
        if(Array.isArray(strokes)&&strokes.every(line=>{
          if(!Array.isArray(line)||line.length<2||!syrups[line[0]]||!Number.isInteger(line[0]))return false;
          left-=line.length-1;
          return left>=0&&line.slice(1).every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&Math.hypot(...p)<=140);
        }))artwork[id]=strokes;
      }
    }
    return {cases,bakes,artwork,delivery:MoonMail.read(raw?.delivery),birthday:raw?.birthday===true,sales:safe(raw?.sales),earned:safe(raw?.earned),best:counts(raw?.best),hearts:counts(raw?.hearts),level:clamp(safe(raw?.level),0,2)};
  }
  function badge(x){return '<span class="bkCoin">'+x+'</span>'}
  function stars(n){return '<span class="bkStars" aria-label="별 '+n+'개">'+'★'.repeat(n)+'<i>'+'★'.repeat(3-n)+'</i></span>'}
  const art=[
    '<path d="M8 21C6 5 54 6 51 22Q46 48 30 54Q13 49 8 21Z" fill="#f04449"/><path fill="#5eab54" d="M30 12L16 5L20 14L8 18L22 22L31 16L40 22L54 16L41 13L43 5Z"/><path d="M19 28l1 2m9-5v2m12 0-1 2M26 38v2m9-3v2" stroke="#ffe8a0" stroke-width="3"/>',
    '<circle cx="30" cy="31" r="22" fill="#535798"/><ellipse cx="32" cy="20" rx="11" ry="7" fill="#909fdd"/><path fill="#25294c" d="M25 19l4-5 4 3 6-1-1 5-6 3z"/><path d="M16 25l-1 4" stroke="white" stroke-width="3"/>',
    '<path fill="#ffc728" d="M30 4l8 16 18 3-13 13 3 18-16-9-16 9 3-18L4 23l18-3Z"/><path d="M15 26l10-2 5-11" stroke="#ffe89a" stroke-width="4" fill="none"/>',
    Array.from({length:5},(_,i)=>`<circle cx="30" cy="16" r="12" fill="#ffb9cf" transform="rotate(${i*72} 30 30)"/>`).join('')+'<circle cx="30" cy="30" r="10" fill="#ffb728"/>',
    '<g transform="rotate(25 30 30)"><rect x="11" y="6" width="38" height="48" rx="4" fill="#6a362a"/><path d="M15 10h30v38H15z" fill="#9d5333"/><path stroke-width="4" d="M30 10v37M15 28h30"/></g>',
    '<path d="M14 15l-4-9q19 4 38-1l-4 10q14 23 5 38H10Q5 29 14 15Z" fill="#ffe4b0"/><path d="M13 18h32M13 22h34" stroke="#cd6454" stroke-width="3"/><path d="M29 48V27m0 9-6-6m7 6 6-6m-7 12-7-6m8 6 7-6" stroke="#b57837" stroke-width="3"/>',
    '<path d="M11 35C11 18 22 5 30 5s19 13 19 30a19 19 0 0 1-38 0Z" fill="#eaa577"/><path d="M19 30q1-10 8-15" fill="none" stroke="#ffe2af" stroke-width="5"/>',
    '<path d="M20 7h20v10l8 12v23H12V29l8-12Z" fill="#f9f5dc"/><rect x="18" y="5" width="24" height="9" rx="4" fill="#e8654d"/><path d="M13 28h34v16H13z" fill="#58b9d6"/><path fill="white" d="M30 29q-10 13 0 12q10 1 0-12Z"/>'
  ];
  const icon=i=>`<svg viewBox="0 0 60 60" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" stroke="#69392b">${art[i]}</svg>`;
  const button=(key,title,style='')=>`<button type="button" data-bk="${key}" class="${style}">${title}</button>`;
  function open(trial=false,fromPost=false){
    if(active)return;
    const g=G(),owner=g.S;
    if(!trial&&(!unlocked(owner)||g.EN.mode!=='explore'||g.depth||g.E.frozen||g.E.heroPose||!['home','gp'].includes(owner.area)))return;
    let raw;
    if(trial){try{raw=JSON.parse(sessionStorage.getItem(key))}catch{}}else raw=owner.bulssiBakery;
    const book=ledger(raw);
    active=true;
    const root=g.modal('','bkShop');
    root.setAttribute('role','dialog');root.setAttribute('aria-label','불씨의 한밤의 마법 빵집');
    root.innerHTML='<div class="bkLight"></div><div class="bkView"></div><div class="bkUi"></div><div class="bkNotice" role="status"></div>';
    const $=q=>root.querySelector(q),view=$('.bkView'),ui=$('.bkUi');
    const audience=guests.map((_,i)=>i).filter(i=>i&&(trial||i<=5||i===10||owner.party?.includes(guests[i][0])||owner.met?.includes(guests[i][0])));
    $('.bkLight').innerHTML=Array.from({length:23},(_,i)=>`<i style="left:${(i*47)%100}%;animation-delay:-${i*.77}s;animation-duration:${5+i%6}s"></i>`).join('');
    const portraits=new Map();
    function portrait(i){
      const id=guests[i][0];
      if(!portraits.has(id))portraits.set(id,g.EN.portrait(id,'happy'));
      return `<img alt="" draggable="false" src="${portraits.get(id)}">`;
    }
    let courier,phase,stage,raf,notifyTimer,paused=false,heatId=null,takeId=null,drag=null;
    let order,st,price,received,change,profit,grade,exact,perfect,guest,customer;
    let offset=book.sales,level=book.level,muted=false;
    const sound=(id,n)=>{if(!muted)g.AU.play(id,n)};
    function notify(text){
      const el=$('.bkNotice');el.textContent=text;el.classList.add('show');
      clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>el.classList.remove('show'),1900);
    }
    function save(){
      if(trial){try{sessionStorage.setItem(key,JSON.stringify(book))}catch{}}
      else if(g.S===owner){owner.bulssiBakery=book;g.save();g.updateHud()}
    }
    function clearInput(){heatId=takeId=null;drag=null;$('.bkGhost')?.remove();$('.bkHeat')?.classList.remove('pressed')}
    function close(){
      if(!active)return;
      active=false;courier?.dispose();clearInput();cancelAnimationFrame(raf);clearTimeout(notifyTimer);
      document.removeEventListener('visibilitychange',freeze);window.removeEventListener('blur',clearInput);
      window.removeEventListener('keydown',keyDown,true);window.removeEventListener('keyup',keyUp,true);
      stage?.dispose();g.closeModal(root);
      if(trial){
        const url=new URL(location.href);['story','play','practice'].forEach(k=>url.searchParams.delete(k));location.replace(url.href);
      }else {g.E.keys={};g.E.target=null;g.updateHud();g.updateQuest()}
    }
    const exitBar=()=>`<nav class="bkNav">${phase==='cover'?button('moon','달빛 배달'):''}${button('sound',muted?'소리 켜기':'효과음 끄기','bkSound')}${button('exit',['cover','board','receipt','gallery'].includes(phase)?'나가기 ↗':'Ⅱ  잠깐','bkExit')}</nav>`;
    function page(next,html){
      phase=next;clearInput();$('.bkNotice').classList.remove('show');
      root.dataset.phase=next;
      root.style.backgroundImage='url("'+shelves[next==='cover'||next==='board'?0:next==='bake'?2:1]+'")';
      ui.innerHTML=html+exitBar();
      view.hidden=next==='cover'||next==='board';
      if(!view.hidden){
        if(!stage){stage=BakeryArt.stage();view.append(stage.canvas)}
        st.phase=next;
        stage.show(next,models[order.food],st.toppings,next==='wish'||next==='gallery'&&!guest,
          st.prize,customer[0],next==='receipt'?grade:0,st.strokes,st.pen);
        stage.draw(st,0);
      }
    }
    function cover(){
      const again=book.birthday;
      page('cover',`<section class="bkCover"><div class="bkEyebrow">✦　불씨의 작은 가게　✦</div>
      <h1>한밤의<br><em>마법 빵집</em></h1>
      <p>${again?'“불 켜자! 오늘은 누가 올까?”<br>지금까지 빵 '+book.sales+'개를 팔았어.':'“쉿! 오늘은 사장님 생일이야.<br>우리 둘이 몰래 케이크를 만들자!”'}</p>
      ${button('start',again?'주문 받기　›':'케이크 만들기　›','bkGo')}
      <small>${trial?'체험 모드 · 이 탭에서만 저장':'내 모험에 저장돼요'}</small></section>`);
    }
    const exhibits=()=>guests.map((_,i)=>i).filter(i=>book.cases[guests[i][0]]);
    function gallery(move=0){
      const all=exhibits();
      if(!all.length){board();return}
      guest=all[(all.indexOf(guest)+move+all.length)%all.length]??all[0];
      customer=guests[guest];
      const id=customer[0];
      order={food:customer[2]};
      st={turn:0,cook:book.bakes[id],strokes:book.artwork[id],prize:book.hearts[id]===5,toppings:book.cases[id].map(([id,x,z])=>({id,x:x/100,z:z/100}))};
      page('gallery',`<header class="bkHead"><div class="bkStep">　내 진열장　</div><p>빵을 좌우로 돌려 봐!　${all.indexOf(guest)+1} / ${all.length}</p></header>`+
        ticket(`<div class="bkShowStars">${stars(book.best[id])}</div><p>${!guest?'첫 생일 케이크':st.prize?'단골의 금빛 접시':'이 손님의 최고작'}</p>`)+
        action((all.length>1?button('prev','‹　이전'):'')+button('orders','주문판으로','bkGo')+(all.length>1?button('next','다음　›'):'')));
    }
    function board(){
      const levels=['첫걸음','제빵사','달인'];
      page('board',`<section class="bkBoard"><div class="bkHeading"><h2>오늘의 주문</h2><span>${book.sales}개 판매　${badge(book.earned)}</span>${exhibits().length?button('gallery','진열장','bkShowButton'):''}</div>
        <div class="bkLevels">${levels.map((v,i)=>button('level'+i,v,i===level?'picked':'')).join('')}</div>
        <p>${['숫자를 보고 맞춰요. 천천히 구워도 좋아요.','한자 수량을 읽고 거스름돈도 계산해요.','덧셈과 뺄셈으로 양을 재고 빠르게 구워요.'][level]}</p>
        <div class="bkOrders">${[0,1,2].map(i=>{
          const n=audience[(offset+i)%audience.length],[id,name,food,taste]=guests[n];
          return button('order'+n,`${portrait(n)}<span><strong>${name}</strong><small>${goods[taste]} ${foods[food]}</small></span><span class="bkFriend">♥ ${book.hearts[id]}/5${stars(book.best[id])}</span>`);
        }).join('')}</div>
        <div class="bkFoot"><span>♥ 5 → 금빛 접시와 동전 5개</span>${button('more','다른 손님　›')}</div>
        </section>`);
    }
    function start(n){
      guest=n;customer=guests[n];
      const food=customer[2],first=customer[3],seq=book.sales*5+n;
      const second=(first+1+seq%4)%5;
      const target=n?[2+seq%2,1+level+(level===2?(seq-1)%3:0),2+(seq%3)]:[2,1,1];
      if(n&&level===2)target[0]++;
      const ask=n?[[first,2+(seq%2)],[second,level===2?3:1]]:[[0,3]];
      const cost=target.reduce((a,b)=>a+b,0);
      price=cost+3+level*2;
      received=Math.ceil((price+1)/5)*5;
      change=received-price;
      order={food,ask,target,cost};
      st={portions:[0,0,0],steps:[],toppings:[],selected:first,strokes:[],flavor:0,stir:0,angle:-1.3,heat:0,cook:0,started:false,phase:'measure'};
      measure();
    }
    const title=(step,label,text)=>`<header class="bkHead"><div class="bkStep"><b>${step}</b> ${label}</div><p>${text}</p></header>`;
    function ticket(contents){
      return `<aside class="bkTicket"><div>${portrait(guest)}<span><strong>${guest?customer[1]:'생일 선물'}</strong><small>${guest?goods[customer[3]]+' '+foods[order.food]:'딸기 케이크'}</small></span></div>${contents}</aside>`;
    }
    function amount(n,i){
      if(!level)return n;
      if(level===1)return numbers[n];
      const term=1+(book.sales+guest+2*i)%4;
      if((book.sales+i)%2===0)return numbers[n+term]+'−'+numbers[term];
      const add=Math.min(n-1,term);
      return numbers[n-add]+'+'+numbers[add];
    }
    const action=text=>`<div class="bkTools">${text}</div>`;
    const undo=button('undo','↶  취소','bkUndo');
    function measure(){
      page('measure',title(1,'재료','주문서에 적힌 만큼 넣어 줘!')+
        ticket(order.target.map((n,i)=>`<div class="bkNeed" data-need="${i}">${ingredients[i]}<b>${amount(n,i)}${units[i]}</b></div>`).join('')+(level?button('hint','수량 힌트'):''))+
        action(undo+ingredients.map((v,i)=>button('add'+i,icon(5+i)+v+` <b>0</b>`,'bkPiece')).join('')+button('mix','반죽하기　›','bkGo')));
      counts();
    }
    function counts(){
      let done=true;
      st.portions.forEach((n,i)=>{
        const el=$('[data-need="'+i+'"]'),right=n===order.target[i];
        el.classList.toggle('ready',!level&&right);el.classList.toggle('over',!level&&n>order.target[i]);done&&=right;
        $('[data-bk=add'+i+'] b').textContent=n;
      });
      $('[data-bk=undo]').disabled=!st.steps.length;
      $('[data-bk=mix]').classList.toggle('waiting',!level&&!done);
    }
    function mixing(){
      const i=st.portions.findIndex((n,i)=>n!==order.target[i]);
      if(i>=0){
        notify(ingredients[i]+(st.portions[i]>order.target[i]?' 양이 많아. 취소로 한 번씩 빼 봐!':' 양이 적어. 조금 더 넣어 줘!'));return;
      }
      page('mix',title(2,'반죽','그릇 안에서 손가락을 빙글빙글 돌려 봐!')+
        '<div class="bkSpiral">↻</div>'+action('<div class="bkMix"><span>반죽</span><progress max="1" value="0"></progress><b>0%</b></div>'+button('stir','한 번 젓기','bkPale')+button('oven','화덕으로　›','bkGo')));
      $('[data-bk=oven]').disabled=true;
    }
    function stir(delta){
      if(st.stir>=1)return;
      const before=st.stir;
      st.angle+=delta;st.stir=Math.min(1,st.stir+Math.abs(delta)/(Math.PI*(4+level*2)));
      $('progress').value=st.stir;$('.bkMix b').textContent=Math.floor(st.stir*100)+'%';
      if(Math.floor(st.stir*6)>Math.floor(before*6))sound('stroke',Math.floor(st.stir*6));
      $('.bkSpiral').hidden=true;
      if(st.stir===1){
        $('[data-bk=oven]').disabled=false;$('[data-bk=stir]').disabled=true;
        $('.bkHead p').textContent='매끈한 반죽이 됐어. 화덕에 넣자!';
      }
    }
    function oven(){
      Object.assign(st,{heat:0,cook:0,started:false,hot:0});
      page('bake',title(3,'화덕',guest?'불을 꾹 누르고, 초록 칸에서 손을 떼 봐!':'“내 꼬리로 불을 켤게! 꾹 눌렀다 떼 줘.”')+
        '<div class="bkHeatInfo">불 세기<div><i></i></div><strong>약해요</strong></div>'+
        action(button('heat','<b>火</b> 불 지피기','bkHeat')+
          `<div class="bkBrowning"><b>익은 정도</b><div><span style="left:${(76+level*4)/1.2}%;width:${(30-level*7)/1.2}%"></span><i></i></div><strong>반죽</strong></div>`+button('take','꺼내기','bkGo')));
      $('[data-bk=take]').disabled=true;
    }
    function fire(id){
      if(phase!=='bake'||paused||heatId!==null||st.cook>=120)return;
      st.started=true;heatId=id;$('.bkHeat').classList.add('pressed');sound('fire');
    }
    function tick(dt){
      if(!st.started||st.cook>=120||takeId!==null)return;
      st.heat=clamp(st.heat+(heatId===null?-27:41)*dt,0,100);
      const high=st.heat>78,ok=st.heat>=35&&!high;
      // 오래 센 불을 유지하면 중심보다 먼저 겉이 탄다. 불을 놓으면 식는다.
      st.hot=Math.max(0,st.hot+dt*(high&&heatId!==null?1:-2));
      const risk=st.hot/(level===2?1.9:level===1?2.6:5.45);
      // 불을 놓고 초록 칸에 들어오면 잔열만 남는다. 불을 계속 누르면 그대로 탄다.
      const cooling=heatId===null&&st.cook>=76+level*4;
      const rate=cooling?.15+.19*level:1+.23*level;
      if(st.heat>=8)st.cook=Math.min(120,st.cook+(2+st.heat*.16)*rate*dt);
      if(risk>=1)st.cook=120;
      $('.bkHeatInfo').classList.toggle('hot',high);
      const ready=st.cook>=76+level*4,over=st.cook>106-level*3;
      $('.bkHeatInfo i').style.left=st.heat+'%';
      $('.bkHeatInfo strong').textContent=high?'손 떼기':ok?'좋아요':'꾹 누르기';
      $('.bkBrowning i').style.left=st.cook/1.2+'%';
      $('.bkBrowning strong').textContent=over?'너무 진해':ready?'지금!':st.cook>40?'노릇노릇':'익는 중';
      $('[data-bk=take]').disabled=st.cook<63;
      $('[data-bk=take]').classList.toggle('bkNow',ready&&!over);
      const tip=risk>.43&&high&&!ready&&heatId!==null?'겉이 타고 있어! 불에서 손을 떼 줘.':over?'더 타기 전에 꺼내 줘!':ready?'지금이야! 꺼내기를 눌러 줘!':high?'불이 너무 세! 잠깐 손을 떼자.':st.heat<35?'불 지피기를 꾹 눌러 줘!':'익은 정도가 초록 칸에 오면 꺼내 줘!';
      if($('.bkHead p').textContent!==tip) $('.bkHead p').textContent=tip;
      if(st.cook>=120){
        clearInput();sound('miss');$('.bkHead p').textContent='앗, 탔다! 새 반죽으로 다시 구워 보자.';
        $('[data-bk=heat]').disabled=true;$('[data-bk=take]').textContent='다시 굽기';
      }
    }
    function decorate(pen=false){
      if(st.cook>=120){oven();return}
      perfect=st.cook>=76+level*4&&st.cook<=106-level*3;
      if(st.cook<63)return;
      st.pen=pen;
      if(pen){
        page('decor',title(4,'시럽 펜','색을 골라 빵에 그림을 그려 봐!')+
          action(button('erase','↶ 한 획','bkUndo')+syrups.map((v,i)=>button('ink'+i,'<i></i>'+v,'bkInk')).join('')+
            button('toppings','그림 완성','bkGo')));
        penTools();return;
      }
      page('decor',title(4,'꾸미기','장식을 골라 빵 위를 톡!')+
        ticket(order.ask.map(([id,n])=>`<div class="bkNeed" data-good="${id}">${icon(id)}${goods[id]}<b>0 / ${n}</b></div>`).join('')+(!perfect?button('rebake','다시 굽기'):''))+
        button('pen','<i></i> 시럽 펜','bkPen')+
        action(undo+goods.map((v,i)=>button('pick'+i,icon(i)+`<span>${v}</span>`,'bkPiece')).join('')+button('finish',guest?'포장하기':'초 꽂기','bkGo')));
      placed();
    }
    function penTools(){
      syrups.forEach((_,i)=>$('[data-bk=ink'+i+']').setAttribute('aria-pressed',i===st.flavor));
      $('[data-bk=erase]').disabled=!st.strokes.length;
    }
    function drawLine(x,y){
      const p=stage.spot(x,y,true);
      if(!p){drag.line=null;return}
      const used=st.strokes.reduce((n,s)=>n+s.length-1,0);
      if(used>=BakeryArt.penLimit){
        if(!drag.full)notify('시럽을 다 썼어! 한 획을 지우면 다시 그릴 수 있어.');
        drag.full=true;return;
      }
      const prev=drag.line?.[drag.line.length-1];
      const distance=prev?Math.hypot(p[0]-prev[0],p[1]-prev[1]):0;
      if(prev&&distance<5)return;
      // 도넛 구멍을 가로지르거나 빵 밖에서 되돌아온 선은 끊어서 그린다.
      if(prev&&order.food===1&&Math.hypot(p[0]+prev[0],p[1]+prev[1])<127)drag.line=null;
      if(!drag.line){
        drag.line=[st.flavor];st.strokes.push(drag.line);penTools();
      }else if(order.food===1&&distance>12){
        const parts=Math.ceil(distance/12);
        if(used+parts>BakeryArt.penLimit)return;
        for(let i=1;i<parts;i++)drag.line.push(p.map((v,j)=>Math.round(prev[j]+(v-prev[j])*i/parts)));
      }
      drag.line.push(p);
      stage.pipe(st.strokes);
    }
    function placed(){
      exact=true;
      order.ask.forEach(([id,n])=>{
        const count=st.toppings.filter(x=>x.id===id).length,el=$('[data-good="'+id+'"]');
        el.querySelector('b').textContent=count+' / '+n;el.classList.toggle('ready',n===count);el.classList.toggle('over',count>n);
        exact&&=n===count;
      });
      goods.forEach((_,i)=>$('[data-bk=pick'+i+']').setAttribute('aria-pressed',i===st.selected));
      $('[data-bk=undo]').disabled=!st.toppings.length;
      $('[data-bk=finish]').disabled=!st.toppings.length||(!guest&&!exact);
      if(exact)$('.bkHead p').textContent=guest?'주문대로 만들었어! 더 꾸며도 좋아.':'사장님께 드릴 초를 꽂자!';
      else $('.bkHead p').textContent='장식을 골라 빵 위를 톡! 주문 수량을 맞춰 줘.';
    }
    function place(x,y){
      const pos=stage.spot(x,y);
      if(!pos){notify('빵 위에 올려 줘!');return}
      if(st.toppings.length>=14){notify('장식이 가득해! 하나 빼고 다시 올려 봐.');return}
      if(st.toppings.some(p=>Math.hypot(p.x-pos.x,p.z-pos.z)<.32)||(!guest&&Math.hypot(pos.x,pos.z)<.27)){
        notify(!guest?'가운데는 초 자리야. 빈 곳에 놓아 줘!':'조금 옆으로 옮겨 봐!');return;
      }
      st.toppings.push({...pos,id:st.selected});stage.decorate(st.toppings);sound('stroke',st.selected+2);placed();
    }
    function finish(){
      if(!exact){
        const [id,n]=order.ask.find(([id,n])=>st.toppings.filter(x=>x.id===id).length!==n);
        const delta=n-st.toppings.filter(x=>x.id===id).length;
        notify(goods[id]+' '+Math.abs(delta)+'개'+(delta>0?' 더 올려 줘!':'가 많아. 취소로 빼 줘!'));return;
      }
      if(!guest){
        page('wish',title(5,'생일 축하','“내 불꽃으로 켠 첫 생일 초야. 같이 불자!”')+
          ticket('<p>사장님, 생일 축하해요!</p>')+action(button('blow','후우!　촛불 끄기','bkGo')));
        return;
      }
      // 오답이 항상 정답보다 크거나 가운데 숫자가 늘 정답이 되지 않게 한다.
      const choices=[change,change+1,change>1?change-1:change+2];
      if(change>2&&(guest+book.sales)%3===2)choices.splice(1,2,change-2,change-1);
      for(let i=2;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [choices[i],choices[j]]=[choices[j],choices[i]];
      }
      const pay=level>0?`<div class="bkChange">${choices.map(n=>button('cash'+n,badge(n)+'개')).join('')}</div>`:button('cash'+change,'건네기　›','bkGo');
      page('deliver',title(5,'계산',level?'거스름돈은 몇 개일까?':exact?'완성! 손님에게 직접 건네 줘.':'주문과 수량이 달라. 돌아가서 고칠 수 있어!')+
        ticket(`<p>빵값　${badge(price)}개</p>${level?'<p>받은 돈　'+badge(received)+'개</p>':''}<p>재료비　${badge(order.cost)}개</p>`)+action(button('back','다시 꾸미기','bkUndo')+pay));
    }
    function serve(){
      if(!['deliver','wish'].includes(phase)||!trial&&owner!==g.S)return;
      const id=customer[0],old=book.hearts[id];
      grade=1+Number(perfect)+Number(exact);
      const friend=guest&&grade===3;
      if(!book.cases[id]||grade>=book.best[id]){
        book.bakes[id]=Math.floor(st.cook);
        book.artwork[id]=st.strokes;
        book.cases[id]=st.toppings.map(p=>[p.id,Math.round(100*p.x),Math.round(100*p.z)]);
      }
      book.best[id]=Math.max(grade,book.best[id]);
      book.hearts[id]=Math.min(5,old+(friend?2:exact?1:0));
      st.prize=book.hearts[id]===5;
      const bonus=old<5&&book.hearts[id]===5?5:0;
      const tip=grade===3?1:0,discount=exact?0:2;
      profit=guest?price-order.cost+tip-discount+bonus:3;
      if(guest)book.sales++;else book.birthday=true;
      book.earned+=profit;book.level=level;
      if(!trial)owner.coins=(owner.coins||0)+profit;
      save();
      const line=!exact?'다음에는 주문한 만큼 부탁해. 정성은 고마워!':
        bonus?'우리 이제 단골이지? 네 진열장에 놓을 금빛 접시를 가져왔어!':
        guest&&old>0&&(old<5||book.sales%2===0)?regulars[guest]:customer[4];
      page('receipt',`<section class="bkReceipt">${stars(grade)}
        <h2>${guest?customer[1]+'의 답장':'사장님의 생일'}</h2><div class="bkReply">${portrait(guest)}<p>“${line}”</p></div>
        ${guest?`<p>빵값 ${price} − 재료비 ${order.cost} ${tip?'+ 칭찬 1':discount?'− 수량 할인 2':''}</p><p>단골 ♥ ${book.hearts[id]}/5 ${bonus?'· 단골 선물 +5':''}</p>`:'<p>“화덕을 살려 준 두 친구에게<br>이제 밤마다 가게를 맡길게!”</p>'}
        <strong>${trial?'체험 ':''}동전 +${profit}개</strong></section>
        ${action(button('board',guest?'다음 손님　›':'가게 열기　›','bkGo'))}`);
      sound('level');
      for(let i=0;i<32;i++){
        const c=document.createElement('i');c.className='bkPop';ui.append(c);
        c.style.background=['#ffcf4b','#fff6e2','#ed738b','#68e4d2'][i%4];
        const a=i*2.4,d=15+Math.random()*38;
        c.animate([{opacity:0},{opacity:1,offset:.18},{transform:`translate(${Math.sin(a)*d}vmin,${Math.cos(a)*d}vmin) rotate(${i*35}deg)`,opacity:0}],{duration:950+i*19}).onfinish=()=>c.remove();
      }
    }
    function pause(){
      if(paused||['receipt','cover','board'].includes(phase))return;
      paused=true;clearInput();
      ui.insertAdjacentHTML('beforeend',`<div class="bkPause"><div><h2>잠깐 쉴까?</h2><p>불과 시간이 멈췄어.<br>나가면 지금 만드는 빵만 사라져.</p>${button('resume','계속 만들기','bkGo')}${button('leave','나가기')}</div></div>`);
    }
    function freeze(){if(phase!=='moon'&&document.hidden)pause()}
    function keyDown(e){
      if(phase==='moon')return courier.keyboard(e);
      if(e.code==='Escape'){
        e.preventDefault();
        if(paused)$('[data-bk=resume]').click();else $('[data-bk=exit]').click();
      }
      if(e.code==='Space'&&phase==='bake'&&!paused&&(!e.target.closest?.('button')||e.target.closest('.bkHeat'))){
        e.preventDefault();fire('key');
      }
    }
    function keyUp(e){if(e.code==='Space'&&heatId==='key')clearInput()}
    document.addEventListener('visibilitychange',freeze);
    window.addEventListener('blur',clearInput);
    window.addEventListener('keydown',keyDown,true);window.addEventListener('keyup',keyUp,true);
    root.onclick=e=>{
      const b=e.target.closest('button[data-bk]');
      if(!b||b.disabled||!root.contains(b))return;
      const k=b.dataset.bk,n=Number(k.slice(-1));
      if(k==='moon')return mail();
      if(k==='leave')return close();
      if(k==='resume'){paused=false;$('.bkPause').remove();return}
      if(paused)return;
      if(k==='sound'){muted=!muted;b.textContent=muted?'소리 켜기':'효과음 끄기';return}
      if(k==='exit')return ['cover','board','receipt','gallery'].includes(phase)?close():pause();
      if(k==='heat'){
        if(e.detail===0&&heatId===null&&st.cook<120){st.started=true;st.heat=Math.min(st.heat+28,100)}
        return;
      }
      if(k==='start')g.AU.start();
      sound('click');
      if(k==='start'){if(book.birthday)board();else {level=0;start(0)}}
      else if(k==='board'){offset=book.sales;level=book.level;board()}
      else if(k==='gallery'){guest=exhibits()[0];gallery()}
      else if(k==='prev'||k==='next')gallery(k==='next'?1:-1);
      else if(k==='orders')board();
      else if(k==='more'){offset=(offset+3)%audience.length;board()}
      else if(k.startsWith('level')){level=n;board()}
      else if(k.startsWith('order'))start(Number(k.slice(5)));
      else if(k.startsWith('add')){
        if(st.portions[n]>=6){notify('한 재료는 여섯 번까지만 넣을 수 있어.');return}
        st.portions[n]++;st.steps.push(n);counts();sound('stroke',st.portions[n]);
        const p=document.createElement('div'),rect=b.getBoundingClientRect(),to=view.getBoundingClientRect();
        p.innerHTML=icon(5+n);p.className='bkGhost';root.append(p);
        const x=rect.x+rect.width/2,y=rect.y;
        p.animate([{transform:`translate(${x}px,${y}px)`},{transform:`translate(${to.x+to.width*.48}px,${to.y+to.height*.42}px) scale(.4) rotate(100deg)`,opacity:0}],{duration:440,easing:'ease-in'}).onfinish=()=>p.remove();
      }else if(k==='undo'){
        if(phase==='measure'){st.portions[st.steps.pop()]--;counts()}
        else{st.toppings.pop();stage.decorate(st.toppings);placed()}
      }else if(k==='hint')notify(ingredients.map((v,i)=>v+' '+amount(order.target[i],i).replace(/[一二三四五六七八九十]/g,h=>numbers.indexOf(h))+units[i]).join(' · '));
      else if(k==='mix')mixing();
      else if(k==='stir')stir(Math.PI*1.01);
      else if(k==='oven'||k==='rebake')oven();
      else if(k==='take'||k==='back')decorate();
      else if(k==='pen')decorate(true);
      else if(k==='toppings')decorate();
      else if(k.startsWith('ink')){st.flavor=n;penTools()}
      else if(k==='erase'){st.strokes.pop();stage.pipe(st.strokes);penTools()}
      else if(k.startsWith('pick')){st.selected=n;placed()}
      else if(k==='finish')finish();
      else if(k==='blow')serve();
      else if(k.startsWith('cash')){
        if(n===change)serve();
        else{notify('빵값 '+price+'에 '+n+'을 더하면 '+(price+n)+'이야. '+received+'이 되도록 맞춰 봐!');sound('miss')}
      }
    };
    root.onpointerdown=e=>{
      if(phase==='moon'||phase==='cover'||phase==='board'||paused||!e.isPrimary||e.button!==0)return;
      const b=e.target.closest('button[data-bk]');
      if(b?.disabled)return;
      if(b?.dataset.bk==='heat'){
        b.setPointerCapture(e.pointerId);fire(e.pointerId);return;
      }
      if(b?.dataset.bk==='take'){
        // 손을 뗄 때까지 굽기가 변하지 않는다. 바깥에서 놓거나 취소하면 다시 굽는다.
        takeId=e.pointerId;return;
      }
      const box=view.getBoundingClientRect(),x=e.clientX,y=e.clientY;
      if(phase==='gallery'&&e.target===stage.canvas){
        drag={id:e.pointerId,x};stage.canvas.setPointerCapture(e.pointerId);return;
      }
      if(phase==='mix'&&e.target===stage.canvas){
        drag={id:e.pointerId,x:box.left+box.width/2,y:box.top+box.height/2};
        drag.angle=Math.atan2(y-drag.y,x-drag.x);stage.canvas.setPointerCapture(e.pointerId);
      }
      if(phase==='decor'&&st.pen&&e.target===stage.canvas){
        drag={id:e.pointerId,pen:true};stage.canvas.setPointerCapture(e.pointerId);
        drawLine(x,y);return;
      }
      if(phase==='decor'&&(e.target===stage.canvas||b?.dataset.bk.startsWith('pick'))){
        drag={id:e.pointerId,x,y,picker:!!b};
        if(b){st.selected=Number(b.dataset.bk.slice(4));placed()}
        (b||stage.canvas).setPointerCapture(e.pointerId);
      }
    };
    root.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId||paused)return;
      if(drag.pen){drawLine(e.clientX,e.clientY);return}
      const x=e.clientX-drag.x,y=e.clientY-drag.y;
      if(phase==='gallery'){st.turn+=x*.019;drag.x=e.clientX;return}
      if(phase==='mix'){
        if(Math.hypot(x,y)<12)return;
        const angle=Math.atan2(y,x),d=angle-drag.angle;drag.angle=angle;
        stir(clamp(Math.atan2(Math.sin(d),Math.cos(d)),-.55,.55));
      }else if(phase==='decor'&&Math.hypot(x,y)>7){
        if(!drag.ghost){
          drag.ghost=document.createElement('div');drag.ghost.className='bkGhost';
          drag.ghost.innerHTML=icon(st.selected);root.append(drag.ghost);
        }
        drag.ghost.style.transform=`translate(${e.clientX-20}px,${e.clientY-35}px)`;
      }
    };
    root.onpointerup=e=>{
      if(takeId===e.pointerId){takeId=null;return}
      if(heatId===e.pointerId){clearInput();return}
      if(drag?.id!==e.pointerId)return;
      if(!paused&&phase==='decor'&&!drag.pen&&(!drag.picker||drag.ghost))place(e.clientX,e.clientY);
      clearInput();
    };
    root.onlostpointercapture=root.onpointercancel=e=>{if(e.pointerId===heatId||e.pointerId===takeId||e.pointerId===drag?.id)clearInput()};
    let previous=performance.now(),clock=0;
    const frame=now=>{
      if(!active)return;
      const dt=Math.min(.1,(now-previous)/1000);previous=now;
      if(!paused&&!document.hidden&&stage&&!view.hidden){
        clock+=dt;
        if(phase==='bake')tick(dt);
        stage.draw(st,clock);
      }
      raf=requestAnimationFrame(frame);
    };
    function mail(readNow=false){
      phase=root.dataset.phase='moon';view.hidden=true;ui.innerHTML='';
      root.setAttribute('aria-label','불씨의 달빛 배달');
      root.style.backgroundImage='none';$('.bkLight').hidden=true;
      courier=MoonMail.open({root,book,trial,save,close,shelves,fromPost:readNow,
        sound:(id,n)=>{if(!muted){if(id==='click')g.AU.start();sound(id,n)}},
        audio:toggle=>{if(toggle)muted=!muted;return !muted},
        grant:n=>{
          if(!trial&&g.S===owner)owner.coins=(owner.coins||0)+n;
          book.earned+=n;
        },
        shop:()=>{
          courier=null;$('.bkLight').hidden=false;
          root.setAttribute('aria-label','불씨의 한밤의 마법 빵집');cover();
        }
      });
    }
    mail(fromPost);frame(previous);
  }
  window.BAKERY={get active(){return active},unlocked,invite,open};
})();

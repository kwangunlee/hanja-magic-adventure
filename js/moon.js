// 불씨 외전 · 달빛 배달. 편지마다 빵 한 판, 물길 셋, 사건 하나.
(() => {
  const lake='images/parcel.webp',arrival='images/arrival.webp';
  const people=[['toadgen','먹두꺼비 장군','물가에 사는 무쇠 갑옷 장군'],['kkaebi','깨비','방망이를 쓰는 장난꾸러기'],['iseul','이슬','물방울을 다루는 친구']];
  const letters=[
    {
      name:'이름 없는 편지',stamp:'연잎',who:0,
      note:'불씨에게. 작은 친구 셋이 떨고 있어. 빵 세 개만 부탁해. 내 이름을 알면… 안 올까 봐 못 쓰겠어.',
      reply:'“내 꼬리 불이 꺼졌을 때도 참 추웠어. 추운 밤은 내가 책임진다고 약속했잖아!”',
      task:'별사탕 여섯 개를 빵 세 개에 똑같이 나눠 줘.',marks:['첫째','둘째','셋째'],target:[2,2,2],
      tip:'셋에게 한 개씩 돌리고 나면 몇 개가 남을까?',
      route:[['水','목마른 꽃에게 물을 주자!','水火山','연잎에 젖은 발자국이 콕!'],
             ['木','부러진 노를 고칠 나무를 찾자.','土木金','나뭇가지에 무쇠 갑옷 조각이 걸렸어.'],
             ['光','안개 속에서 길을 비출 빛은?','月風光','“개굴… 딸꾹!” 어디서 들어 본 소리야.']],
      end:'“네 꼬리 불을 꺼서 미안해. 빵은 이 아이들에게 줘.”',
      gift:'불씨가 간식으로 챙겨 온 빵을 반으로 쪼갰어. “장군도 추웠지? 이건 우리 둘이 나눠 먹자.”'
    },{
      name:'사라진 축제 불빛',stamp:'방망이',who:1,
      note:'연못 꼬마들이 별빵 이야기를 해 줬어. 나도 멋진 걸 보여 주려다… 축제 등불을 다 꺼 버렸어! 별빵으로 다시 밝힐 수 있을까?',
      reply:'“등불마다 필요한 별빛의 양이 달라. 등 크기에 맞춰 별사탕을 나누자!”',
      task:'작은 등부터 하나씩 더! 첫 빵에는 한 개야.',marks:['작은 등','중간 등','큰 등'],target:[1,2,3],
      tip:'첫 빵부터 하나, 하나에 하나를 더하면 둘. 그다음은?',
      route:[['風','멈춘 돛을 밀어 줄 바람은?','雷風光','돛에 파란 도깨비불이 붙어 있어!'],
             ['山','가장 높은 산 위에서 축제장을 찾아봐.','山土木','산 너머에서 “뚝딱!” 소리가 나.'],
             ['大','마지막 등불을 크게 키워 줘.','上大長','부러진 방망이에 축제 리본이 묶여 있어.']],
      end:'“방망이로 촛불을 키우려다 바람을 불렀어. 다들 집에 갈 줄 알았는데…”',
      gift:'불씨와 깨비가 빵을 하나씩 나눠 줬어. 등불을 든 친구들이 줄을 잇자 강 위로 별자리가 생겼지!'
    },{
      name:'거꾸로 흐르는 강',stamp:'물방울',who:2,
      note:'축제가 끝난 뒤 종이배 세 척이 길을 잃었어. 물살을 거꾸로 돌려 봤는데… 내 힘이 모자라. 별빵을 실어 줘!',
      reply:'“장군이 노를 빌려줬어. 깨비가 등불도 켜 줬고. 이젠 우리가 도울 차례야!”',
      task:'배에 적힌 식을 풀어 별사탕 아홉 개를 실어 줘.',marks:['五 − 三','一 ＋ 三','六 − 三'],target:[2,4,3],
      tip:'五는 5, 三은 3, 一은 1, 六은 6이야. 더하고 빼 보자!',
      route:[['上','물길을 거슬러 위로 가자.','中下上','작은 물방울이 위로 올라가!'],
             ['月','밤하늘에 뜬 둥근 달을 찾아봐.','日月白','달에 비친 건 갑옷도 방망이도 아니야.'],
             ['友','혼자서는 못 해. 친구를 부르자!','人心友','“제가 물길을 열게요!” 물방울이 대답했어.']],
      end:'“혼자 물살을 돌리느라 지쳤는데… 제 목소리가 들렸군요!”',
      gift:'이슬이 물길을 열고 모두 함께 노를 저었어. 세 척의 종이배가 빵집에 닿았지. 배 안에는 고맙다는 편지가 한 장씩 있었어.'
    }
  ];
  // step 0 편지, 1 나누기, 2 화덕, 3~5 물길, 6 추리, 7 결말
  function read(o){
    const num=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:0;
    const best=letters.map((_,i)=>num(o?.best?.[i],15));
    let done=num(o?.done,3),night=Math.min(done,num(o?.night,2)),step=num(o?.step,7);
    if(step===7&&night>=done)step=0;
    return {night,done,step,best,stars:num(o?.stars,Math.max(0,Math.min(step-3,3))*5)};
  }
  const button=(id,title,cls='')=>`<button type="button" data-dm="${id}" class="${cls}">${title}</button>`;
  const go=(id,title)=>button(id,title,'dmGo');
  const gloss=h=>{const a=DATA.HANJA[h];return a.hun+' '+a.eum};
  const han=h=>'<b class="dmH">'+h+'</b>';
  const shuffle=items=>{
    const out=[...items];
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  };
  const buns=(i,n)=>`<svg viewBox="0 0 158 112" aria-hidden="true">
    <defs><radialGradient id="bread${i}" cx=".42" cy=".27" r=".72">
    <stop stop-color="#fffbb6"/><stop offset=".47" stop-color="#ffbe59"/><stop offset=".78" stop-color="#e88124"/><stop offset="1" stop-color="#98421c"/></radialGradient></defs>
    <ellipse cx="79" cy="86" rx="75" ry="23" fill="#42231877"/><ellipse fill="#a76a48" cx="79" cy="76" rx="77" ry="31"/>
    <ellipse fill="#fce5b9" stroke="#fff9df" stroke-width="4" cx="79" cy="73" rx="75" ry="28"/>
    <path d="M14 69C12 -12 146 -12 144 69C143 107 14 107 14 69" fill="url(#bread${i})" stroke="#9f4f23" stroke-width="2"/>
    <path d="M31 42q8-18 33-24M117 29l5 5" fill="none" stroke="#fff4bd" stroke-width="6" stroke-linecap="round"/>
    <path d="M72 73q7 9 14 0" fill="none" stroke="#633126" stroke-width="3.5" stroke-linecap="round"/>
    <g fill="#552721"><ellipse cx="57" cy="68" rx="3" ry="5"/><ellipse cx="101" cy="68" rx="3" ry="5"/></g>
    <g fill="#ff7762"><ellipse cx="46" cy="73" rx="7" ry="4"/><ellipse cx="112" cy="73" rx="7" ry="4"/></g>
    ${Array.from({length:n},(_,k)=>`<g transform="translate(${79+(k-(n-1)/2)*23} ${38+Math.abs(k-(n-1)/2)*5})"><path fill="#ffdf36" stroke="#ad5215" stroke-width="1.7" stroke-linejoin="round" d="M0-15L4-5L14-4L7 3L9 13L0 8L-9 13L-7 3L-14-4L-4-5Z"/><path d="M-8-2L-2-3L0-10" fill="none" stroke="#fffad1" stroke-width="3"/></g>`).join('')}
    </svg>`;
  function open({root,book,trial,save,grant,sound,audio,close,shop,shelves,fromPost}){
    const d=book.delivery,el=document.createElement('div');
    el.className='dm';root.append(el);
    const $=q=>el.querySelector(q),find=k=>$('[data-dm="'+k+'"]');
    const story=()=>letters[d.night],count=()=>d.night+1+'번째 밤';
    let cleanup,keydown,click,paused=false,freeze,river,raf,clock=0,previous=0;
    const active=()=>el.dataset.scene;
    function clear(){
      cancelAnimationFrame(raf);cleanup?.();cleanup=freeze=keydown=click=null;paused=false;
    }
    function drop(){river?.dispose();river=null}
    function dispose(){clear();drop();document.removeEventListener('visibilitychange',hidden);el.remove()}
    function hidden(){if(document.hidden)freeze?.()}
    document.addEventListener('visibilitychange',hidden);
    function keyboard(e){
      if(e.code==='Escape'){
        e.preventDefault();
        if(active()==='home')close();
        else if(freeze)freeze(true);
        else home();
      }else if(!paused)keydown?.(e);
    }
    function draw(scene,html,bg=lake){
      clear();el.dataset.scene=scene;
      el.style.backgroundImage=bg?'url("'+bg+'")':'';
      el.innerHTML=html;
    }
    const bar=label=>`<header class="dmBar"><span>${label}</span>${button('home','‹　여정으로')}</header>`;
    const row=items=>'<div class="dmRow">'+items+'</div>';
    const tag=text=>'<div class="dmTag">'+text+'</div>';
    const hint=()=>'<div class="dmHint" role="status"></div>';
    const tell=t=>{const a=$('.dmHint');a.innerHTML=t;a.animate([{opacity:.4},{opacity:1}],{duration:260})};
    const sparkles=()=>'<div class="dmDust">'+Array.from({length:24},(_,i)=>`<i style="left:${(i*47)%100}%;top:${(i*37)%100}%;animation-delay:-${i*.71}s"></i>`).join('')+'</div>';
    function home(){
      drop();
      const finished=d.step===7,all=d.done===3;
      const dest=['젖은 편지 열기','별빵 만들기','화덕으로','물길로','두 번째 물길로','마지막 물길로','편지 주인 찾기','답장 보기'][d.step];
      draw('home',sparkles()+`<nav>${button('sound',audio()?'소리 끄기':'소리 켜기')}${button('leave','나가기 ↗')}</nav>
        <section class="dmCover">${tag('✦　불씨의　✦')}<h1>달빛 배달</h1>
        <p>${d.step||d.done?count()+' · '+story().name:'“이름이 지워진 편지야.<br>누가 우리한테 빵을 부탁했을까?”'}</p>
        ${go(finished?'list':'begin',finished?(all?'배달 수첩 열기':'다음 편지 읽기')+'　›':dest+'　›')}
        ${row((finished?button('begin','답장 보기'):d.done?button('list','배달 수첩'):'')+button('shop','마법 빵집 ›'))}
        <small>${trial?'체험판 · 이 탭에서만 저장':'내 모험에 자동 저장'}</small></section>`);
      click=k=>{
        if(k==='leave')close();
        if(k==='sound')find(k).textContent=audio(true)?'소리 끄기':'소리 켜기';
        if(k==='shop'){dispose();shop()}
        if(k==='begin')resume();
        if(k==='list')list();
      };
    }
    function list(){
      draw('list',bar('배달 수첩')+`<main>${tag('획득한 도장　'+d.done+' / 3')}<h2>어느 밤으로 갈까?</h2>
        <div class="dmList">${letters.map((a,i)=>button('letter'+i,`<em>${i<d.done?a.stamp:i<=d.done?'편지':'· · ·'}</em><span>${i+1}번째 밤　${i<=d.done?a.name:'아직 봉인된 편지'}<small>${i<d.done?'★ '+d.best[i]+' / 15　·　다시 놀기':i===d.done?'새 이야기 열기　›':'앞 편지를 배달해 줘!'}</small></span>`)).join('')}</div>
        ${d.step!==7?'<small>진행 중인 편지를 끝내면 다른 밤에도 갈 수 있어.</small>':''}
        ${d.step===7?button('reply','지난 답장 보기'):go('begin','하던 배달 계속하기')}</main>`);
      letters.forEach((_,i)=>find('letter'+i).disabled=i>d.done||d.step!==7);
      click=k=>{
        if(k==='reply'||k==='begin')resume();
        if(k.startsWith('letter')){
          d.night=+k.slice(-1);d.stars=0;jump(0);
        }
      };
    }
    function jump(step){d.step=step;save();resume()}
    function resume(){[letter,divide,oven,sail,sail,sail,deduce,ending][d.step]()}
    el.onclick=e=>{
      const b=e.target.closest('button[data-dm]');
      if(!b||b.disabled||!el.contains(b))return;
      const k=b.dataset.dm;
      sound('click');
      if(k==='home')home();else click?.(k,b);
    };
    function letter(){
      const a=story();
      draw('letter',bar(count()+'　·　'+a.name)+`<main>
        <h2>손가락으로 먹물을 닦아 봐!</h2>
        <article class="dmPaper"><div>${a.note}</div><canvas width="600" height="200" aria-label="먹물 얼룩"></canvas></article>
        <p class="dmReply" role="status"></p>${go('dry','불씨와 같이 말리기')}</main>`);
      const c=$('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
      for(let i=0;i<100;i++){
        ctx.fillStyle=['#1d233c','#1b2944','#213052'][i%3];ctx.beginPath();
        ctx.arc(30+Math.random()*540,25+Math.random()*150,18+Math.random()*48,0,Math.PI*2);ctx.fill();
      }
      ctx.globalCompositeOperation='destination-out';ctx.lineCap='round';ctx.lineWidth=83;
      let opened=false,x0,y0,id;
      function reveal(){
        if(opened)return;
        opened=true;c.style.opacity=0;c.style.pointerEvents='none';
        $('h2').textContent='불씨가 편지를 꼭 쥐었어.';
        $('.dmReply').textContent=a.reply;find('dry').textContent='별빵 만들러 가기　›';sound('stroke',4);
      }
      function wipe(e){
        if(id!==e.pointerId||opened)return;
        const r=c.getBoundingClientRect(),x=(e.clientX-r.x)*600/r.width,y=(e.clientY-r.y)*200/r.height;
        ctx.beginPath();ctx.moveTo(x0??x,y0??y);ctx.lineTo(x+.01,y);ctx.stroke();x0=x;y0=y;
        const data=ctx.getImageData(0,0,600,200).data;
        let erased=0;
        for(let i=3;i<data.length;i+=4*61)if(!data[i])erased++;
        if(erased>1130)reveal();
      }
      c.onpointerdown=e=>{id=e.pointerId;c.setPointerCapture(id);x0=y0=null;wipe(e)};
      c.onpointermove=wipe;c.onlostpointercapture=()=>id=null;
      click=k=>{if(k==='dry'){if(opened)jump(1);else reveal()}};
    }

    function divide(){
      const a=story(),plate=[0,0,0],stack=[],total=a.target.reduce((x,y)=>x+y);
      draw('divide',bar('별빵 공방　·　'+count())+`<main>
        <h2>${a.task}</h2><div class="dmPool"></div>
        <div class="dmTrio">${plate.map((_,i)=>button('bun'+i,`<em>${d.night===2?han(a.marks[i]):a.marks[i]}</em><div></div><strong></strong>`)).join('')}</div>
        ${hint()}${row(button('undo','↶ 하나 빼기')+button('tip','힌트')+go('check','화덕으로　›'))}</main>`,shelves[1]);
      function sync(){
        $('.dmPool').innerHTML='<span>남은 별사탕　'+(total-stack.length)+'개　</span>'+'★'.repeat(total-stack.length);
        plate.forEach((n,i)=>{
          const b=find('bun'+i);
          b.querySelector('div').innerHTML=buns(i,n);
          b.querySelector('strong').textContent=n+'개';
        });
        find('undo').disabled=!stack.length;
      }
      sync();tell('빵을 톡 누르면 별사탕이 하나 올라가!');
      click=(k,b)=>{
        const i=+k.slice(-1);
        if(k==='tip')tell(a.tip);
        if(k==='undo'){plate[stack.pop()]--;sync();tell('마지막 별사탕을 뺐어.')}
        if(k.startsWith('bun')){
          if(stack.length===total)return tell('별사탕을 다 썼어. 하나 빼서 옮겨 볼까?');
          if(plate[i]===5)return tell('이 빵은 꽉 찼어!');
          plate[i]++;stack.push(i);sync();sound('stroke',plate[i]);
          b.querySelector('svg').animate([{transform:'scale(.9)'},{transform:'scale(1.08)'},{transform:'none'}],{duration:320});
          tell(stack.length===total?'잘 나눴는지 확인하고 화덕에 넣자.':'');
        }
        if(k==='check'){
          if(plate.every((n,i)=>n===a.target[i]))return jump(2);
          sound('miss');
          if(d.night===0&&new Set(plate).size>1)return tell('가장 많은 빵과 가장 적은 빵을 비교해 봐.');
          if(d.night===2){
            const j=plate.findIndex((n,i)=>n!==a.target[i]);
            return tell(han(a.marks[j])+' 은 '+['5 − 3','1 + 3','6 − 3'][j]+' 이야. 지금 '+plate[j]+'개야.');
          }
          tell(a.tip);
        }
      };
    }
    function oven(){
      const a=story();
      draw('oven',bar('별빵 공방　·　불꽃 주문')+`<main>
        <h2>차가운 화덕에 불을 붙여 줘!</h2>
        <div class="dmTray">${a.target.map((n,i)=>buns(i,n)).join('')}</div>
        <div class="dmHeat"><div></div><i></i></div>${hint()}
        ${row(shuffle('火大小').map(h=>button(h,han(h),'dmSeal')).join(''))}</main>`,shelves[2]);
      const meter=$('.dmHeat i'),tray=$('.dmTray');
      let heat=0,power=0,slow=false;
      tell('한자를 눌러 불씨의 마법을 써 봐.');
      const setTitle=t=>$('h2').textContent=t;
      function tick(t){
        const dt=Math.min(.08,(t-previous)*.001);previous=t;
        if(!paused&&power===2){
          const last=heat;
          heat+=dt*(slow?8:13);
          if(last<49&&heat>=49){tell('지금이야! 불을 작게 줄여 줘.');sound('stroke',4)}
          if(last<=88&&heat>88)tell('초록 칸이 지났어. 다시 해 보자.');
          meter.style.left=heat+'%';tray.style.setProperty('--heat',heat/100);
          if(heat>=98){
            power=1;slow=true;heat=18;meter.style.left='18%';tray.style.setProperty('--heat',.18);
            setTitle('다시 불을 키워 봐. 이번엔 천천히!');
            tell('너무 뜨거워! '+han('小')+' 로 불을 줄이면 돼.');sound('miss');return;
          }
        }
        raf=requestAnimationFrame(tick);
      }
      click=k=>{
        if(k==='launch')return jump(3);
        if(!'火大小'.includes(k))return;
        const meaning=han(k)+' '+gloss(k);
        if(!power&&k==='火'){
          power=1;heat=18;meter.style.left='18%';sound('fire');
          setTitle('작은 불꽃을 크게 키워 줘!');tell(meaning+'　·　불이 붙었어!');return;
        }
        if(power===1&&k==='大'){
          power=2;sound('fire');setTitle('바늘이 초록 칸에 오면 불을 줄여 줘!');
          tell(meaning+'　·　빵이 부풀기 시작했어.');previous=performance.now();raf=requestAnimationFrame(tick);return;
        }
        if(power===2&&k==='小'){
          if(heat<49)return tell(meaning+'　·　아직 일러. 초록 칸에서 다시 눌러 봐.');
          if(heat>88){heat=26;slow=true;tell('조금 늦었어. 불을 낮췄으니 한 번 더!');return}
          power=3;cancelAnimationFrame(raf);
          setTitle('노릇노릇, 별빵 세 개 완성!');tray.classList.add('dmBaked');
          tell(meaning+'　·　작은 불로 속까지 익혔어.');
          $('.dmRow').innerHTML=go('launch','나룻배 타기　›');sound('level');return;
        }
        tell(meaning+'　·　'+['불부터 붙여야 해.','더 큰 불꽃이 필요해.','불을 작게 할 글자를 찾자.'][power]);
      };
    }
    function sail(){
      const a=story(),leg=d.step-3;
      const [answer,prompt,choices,clue]=a.route[leg];
      const track=[
        [0,1,1,0,-1],[-1,-1,0,1,0],[0,-1,0,1,1],
        [-1,0,1,0,-1],[1,0,0,-1,1],[1,-1,0,1,0],
        [1,0,-1,1,0],[-1,1,0,1,-1],[0,-1,1,-1,0]
      ][d.night*3+leg];
      // 다시 배달할 때는 물길을 거울처럼 뒤집거나 역순으로 이어 준다.
      if(d.night<d.done){
        if(Math.random()<.5)track.reverse();
        if(Math.random()<.5)track.forEach((x,i)=>track[i]=-x);
      }
      const s={travel:leg*31,x:0,speed:0,lean:0,track,found:[],flash:0,remain:31};
      let dest=0,mode='dock',caught=0,lastDraw=0;
      const payoff=d.night===d.done?'별 하나에 동전 하나야.':'최고 기록을 넘겨 봐!';
      const purpose=['별빛을 따라가자!','별빛 등불을 밝혀 줘!','종이배에 별빵을 전해 줘!'][d.night];
      draw('sail',`<div class="dmWater"></div><div class="dmWheel"></div>
        <header class="dmBar"><span>물길 ${leg+1} / 3　<em>★ ${d.stars} / 15</em></span>${button('pause','Ⅱ　잠깐')}</header>
        <div class="dmDeck"></div>`,null);
      const water=$('.dmWater'),wheel=$('.dmWheel'),deck=$('.dmDeck');
      // 세 물길에서 같은 렌더러를 사용한다.
      if(!river){
        try{river=MoonRiver.river(water,d.night)}
        catch{
          deck.innerHTML='<div class="dmDock"><h2>물길을 불러오지 못했어.</h2><p>배달은 저장돼 있어. 다시 출발해 보자.</p>'+button('home','여정으로')+'</div>';
          find('pause').remove();return;
        }
      }else water.replaceWith(river.host);
      deck.innerHTML=`<div class="dmDock">${tag('✦　'+(leg+1)+'번째 물길　✦')}<h2>${purpose}</h2>
        <p>왼쪽 · 가운데 · 오른쪽<br>물길을 톡! ${payoff}</p>${go('cast','출발　›')}</div>`;
      function steer(n){
        if(mode!=='row'||paused)return;
        dest=Math.min(1,Math.max(-1,n));
        deck.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('dmOn',i===dest+1));
      }
      function move(e){
        const rect=wheel.getBoundingClientRect();
        steer(Math.floor(3*(e.clientX-rect.x)/rect.width)-1);
      }
      wheel.onpointerdown=e=>{wheel.setPointerCapture(e.pointerId);move(e)};
      wheel.onpointermove=e=>{if(wheel.hasPointerCapture(e.pointerId))move(e)};
      keydown=e=>{
        if(mode!=='row')return;
        const ix=['ArrowLeft','ArrowUp','ArrowRight'].indexOf(e.code);
        if(ix>=0){e.preventDefault();steer(ix-1)}
        if(e.code==='ArrowDown'){e.preventDefault();steer(0)}
      };
      function gate(){
        mode='gate';s.speed=0;dest=0;
        deck.innerHTML=`<div class="dmGate">${tag('길을 여는 등불　·　'+(leg+1)+' / 3')}<h2>${prompt}</h2>
          ${row(shuffle(choices).map(h=>button('rune'+h,han(h),'dmSeal')).join(''))}${hint()}</div>`;
        tell('뜻이 어울리는 글자를 골라 줘.');
      }
      function render(t){
        const dt=Math.min(.16,(t-previous)*.001);previous=t;
        if(!paused){
          clock+=dt;s.flash=Math.max(0,s.flash-dt);
          if(mode==='row'){
            s.speed=Math.min(1,s.speed+dt*2);
            s.remain=Math.max(0,s.remain-dt*(4.15+d.night*.4)*s.speed);
            s.travel=(leg+1)*31-s.remain;
            track.forEach((x,i)=>{
              const delta=s.remain-(26-i*5.2);
              if(!s.found[i]&&Math.abs(delta)<1.03&&Math.abs(x-s.x)<.48){
                s.found[i]=true;s.flash=.45;caught++;sound('stroke',caught);
                const el=$('.dmBar em');el.textContent='★ '+(d.stars+caught)+' / 15';
                el.animate([{transform:'scale(1.26)',color:'white'},{transform:'none'}],{duration:390});
              }
            });
            if(!s.remain)gate();
          }
          const dx=dest-s.x;
          s.lean+=(Math.max(-1,Math.min(1,dx*2))-s.lean)*Math.min(1,dt*8);
          s.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*3.9);
          if(mode==='row'||!lastDraw||t-lastDraw>158){
            river.render(clock,dt,s);lastDraw=t;
          }
        }
        raf=requestAnimationFrame(render);
      }
      previous=performance.now();render(previous);
      freeze=(toggle=false)=>{
        if(paused){
          if(toggle){paused=false;$('.dmVeil').remove();previous=performance.now()}
          return;
        }
        paused=true;
        el.insertAdjacentHTML('beforeend',`<div class="dmVeil"><div><h2>잠깐 쉬어 가자!</h2><p>여정으로 나가면 이번 물길만 다시 출발해.</p>${row(button('home','여정으로')+go('unpause','계속하기'))}</div></div>`);
      };
      click=(k,b)=>{
        if(k==='pause'||k==='unpause')return freeze(true);
        if(paused)return;
        if(k==='cast'&&mode==='dock'){
          previous=performance.now();
          mode='row';
          deck.innerHTML='<div class="dmSteer">'+['◀ 왼쪽','◆ 가운데','오른쪽 ▶'].map((v,i)=>button('lane'+i,v)).join('')+'</div>';
          steer(0);return;
        }
        if(k.startsWith('lane'))return steer(+k.slice(-1)-1);
        if(k.startsWith('rune')&&mode==='gate'){
          const h=k.slice(-1);
          if(h!==answer){
            b.classList.add('dmTried');sound('miss');
            tell(han(h)+' '+gloss(h)+'　·　다른 등을 밝혀 볼까?');return;
          }
          mode='clue';sound('level');
          deck.innerHTML=`<div class="dmDock">${tag('단서 '+(leg+1)+'　·　'+han(h)+' '+gloss(h))}<h2>${clue}</h2>
            <p class="dmScore">${'★'.repeat(caught)}<i>${'★'.repeat(5-caught)}</i></p>
            ${go('next',leg===2?'편지 주인 찾기　›':'다음 물길로　›')}</div>`;
        }else if(k==='next'&&mode==='clue'){
          d.stars+=caught;if(leg===2)drop();jump(d.step+1);
        }
      };
    }

    const face=i=>'<img alt="" draggable="false" src="'+GAME_API.EN.portrait(people[i][0],'happy')+'">';
    function deduce(){
      const a=story();
      draw('guess',bar('배달 수첩　·　'+count())+`<main><h2>누가 편지를 보냈을까?</h2>
        <div class="dmClues">${a.route.map(([h,,,clue])=>button('peek'+h,han(h)+' '+clue,'dmPeek')).join('')}</div>
        <div class="dmTrio">${shuffle([0,1,2]).map(i=>button('who'+i,face(i)+people[i][1])).join('')}</div>${hint()}</main>`);
      tell('단서를 누르면 한자 뜻과 낱말도 볼 수 있어.');
      click=(k,b)=>{
        const i=+k.slice(-1);
        if(k.startsWith('peek')){
          const h=k.slice(-1);
          tell(SideHanja.reading(h)+'　→　'+SideHanja.example(h));return;
        }
        if(i!==a.who){
          b.classList.add('dmTried');sound('miss');
          tell(people[i][1]+'? '+people[i][2]+'야. 단서를 다시 읽어 봐.');return;
        }
        let coins=0;
        if(d.night===d.done){d.done++;coins=10+d.stars}
        else coins=Math.max(0,d.stars-d.best[d.night]);
        d.best[d.night]=Math.max(d.best[d.night],d.stars);
        d.step=7;grant(coins);save();sound('level');ending(coins);
      };
    }
    function ending(coins=0){
      const a=story();
      draw('end',sparkles()+`<section class="dmFinal">${d.night?face(a.who):''}
        ${tag('✦　'+people[a.who][1]+'의 답장　✦')}<h2>${a.end}</h2>
        <p>${a.gift}</p>${row('<div>'+a.stamp+' 도장　★ '+d.stars+'/15'+(coins?'<br>동전 +'+coins+'개':'')+'</div>'+go('list',d.done<3?'다음 편지　›':'배달 수첩　›'))}</section>`,d.night?lake:arrival);
      click=k=>{if(k==='list')list()};
    }
    if(fromPost)resume();else home();
    return {dispose,keyboard};
  }
  window.MoonMail={open,read};
})();

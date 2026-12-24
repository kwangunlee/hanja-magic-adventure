// 놀이마당. 이야기 중에는 다리 세 구간을 수리하고, 자유 놀이에서는 난이도를 골라 새 판으로.
(() => {
  const G=()=>window.GAME_API,M=MODELS,T=THREE,E=ENGINE.E;
  const {generate,forced,shuffle,levels}=LANTERN_GRID;
  const titles=['조각 다리','숫자 징검돌','돌아라 물길','짝꿍 등 찾기','도깨비 등불','비밀 장단','다음 무늬는?','다른 부적 찾기'];
  const names=['모양','덧셈','길 잇기','기억','논리','순서','규칙 찾기','집중력'];
  const range=n=>Array.from({length:n},(_,i)=>i);
  const first=['오목한 자리에 꼭 맞는 블록을 골라 봐.','','돌을 누르면 돌아가. 왼쪽에서 오른쪽까지 물길을 이어 줘.','두 장씩 뒤집어 같은 그림을 찾아 줘.',''];
  let stage;
  function bridge(){
    if(stage)return stage;
    const s=new T.Scene(),{put,BOX,CYL,SPH}=M;
    s.background=new T.Color('#191d49');
    s.fog=new T.Fog('#363065',12,32);
    s.add(new T.HemisphereLight('#fff4da','#9a93eb',1.23));
    put(s,new T.DirectionalLight('#ffdb94',1.8),[2,5,3]);
    put(s,new T.DirectionalLight('#75dfff',2.4),[-2,3,-4]);
    put(s,BOX(50,.25,35,'#0c3c62'),[0,-.77,-1]);
    const rand=WORLD.rng(492),ripples=[],lights=[],stones=[];
    for(let i=0;i<65;i++){
      if(i<30)put(s,SPH(.019,'#fff4a9',M.GLOW('#ffd95c',.92)),[rand()*34-17,rand()*7+2,-6-rand()*3]);
      const x=rand()*34-17;
      ripples.push(put(s,BOX(.31+rand()*.98,.023,.05,i%3?'#4ca9b6':'#96efdf'),[x,-.637,2-rand()*11]));
    }
    for(let i=-8;i<=8;i++){
      put(s,SPH(1.8,i%2?'#363266':'#18325d'),[i*2.2,.2,-8-rand()*2],[1.32,1+rand()*2.7,1]);
      const g=put(s,new T.Group(),[i*1.32,.04+rand()*1.3,-4-rand()*2]);lights.push(g);
      const c=i%2?'#ffe7a2':'#ff8965';
      put(g,CYL(.22,.2,.53,c,M.GLOW(c,.8)),[0,0,0]);
      for(const y of [-.26,.26])put(g,CYL(.18,.18,.08,'#773846'),[0,y,0]);
    }
    for(const side of [-1,1]){
      put(s,BOX(10,1.6,3.3,'#3a3050'),[side*9.17,-.88,0]);
      put(s,BOX(10,.19,3.3,'#366977'),[side*9.17,-.08,0]);
      for(const x of [5.9,7.8]){
        put(s,CYL(.075,.14,2.1,'#754245'),[x*side,.94,-.81]);
        put(s,SPH(.27,'#ffc064',M.GLOW('#ff9e48',.86)),[x*side,2,-.81],[1,1.36,1]);
        put(s,CYL(.1,.45,.29,'#403863'),[x*side,2.39,-.81]);
      }
    }
    for(let i=0;i<7;i++){
      const block=put(s,new T.Group(),[(i-3)*1.2,-.78,0]);
      put(block,BOX(1.14,.56,1.52,'#314368'),[0,-.35,0]);
      put(block,BOX(1.17,.14,1.59,'#659fa1'),[0,-.077,0]);
      put(block,BOX(.67,.052,.06,'#ffcd6b',M.GLOW('#ffbd48',.7)),[0,-.29,.764]);
      stones.push(block);
    }
    for(let i=0;i<12;i++){
      const x=(i%2?1:-1)*(4.22+rand()*3),z=.96+rand()*.56;
      put(s,SPH(.17,'#2b9684'),[x,.08,z],[1.6,.48,.85]);
      if(i%3===1)put(s,SPH(.087,'#ffd288',M.GLOW('#ffd176',.76)),[x,.19,z]);
    }
    const actor=M.build('kkaebi',{plain:true});actor.scale.setScalar(.88);s.add(actor);
    return stage={s,actor,stones,ripples,lights};
  }
  let active;
  E.ticks.push((dt,t)=>{
    if(!active)return;
    const {actor,stones,ripples,lights}=stage;
    const a=active;
    lights.forEach((m,i)=>{m.position.y=.76+.52*Math.sin(i*9+t*.54);m.rotation.z=.14*Math.sin(i+t)});
    ripples.forEach((m,i)=>{m.scale.x=.97+.48*Math.cos(t+i)});
    stones.forEach((m,i)=>{m.position.y+=((i<Math.round(a.part*7)?0:-.83)-m.position.y)*Math.min(dt*12,1)});
    const prev=a.x;
    const goal=a.part===1?4.92:Math.max(-4.87,Math.round(a.part*7)*1.2-4.8);
    a.x=Math.min(goal,a.x+dt*6.4);
    const running=a.x>prev,air=running?Math.max(0,.22*Math.sin((a.x+4.8)*Math.PI/1.2)):0;
    actor.position.set(a.x,air,0);actor.rotation.y=running?1.46:.32;
    M.tick(actor,t,running,{dt,speed:1.1,still:!running});
  });
  const shapes=[
    ['1100','0011','1010','0101'],['1110','1101','1011','0111'],
    ['111100','011110','101110','010111','110011']
  ];
  function block(p,l){
    const bank=shuffle(shapes[l]),picks=bank.slice(0,l+3),answer=shuffle(picks)[0],width=l===2?3:2;
    const tile=(pattern,mask)=>`<span class="kpBlock" style="--cols:${width}">${[...pattern].map(c=>`<i class="${c==='1'?(mask?'hole':'on'):(mask?'stone':'')}"></i>`).join('')}</span>`;
    p.board.innerHTML='<div class="kpTarget">'+tile(answer,true)+'</div><div class="kpRow">'+picks.map((x,i)=>`<button aria-label="${i+1}번 조각">${tile(x)}</button>`).join('')+'</div>';
    const options=[...p.board.querySelectorAll('button')];
    options.forEach((b,i)=>b.onclick=()=>{
      if(picks[i]===answer){
        p.board.querySelectorAll('.hole').forEach(el=>el.className='on');b.classList.add('good');p.win();
      }else{b.classList.add('wrong');p.say('빈 곳과 블록의 방향도 같아야 해. 다시 골라 봐.')}
    });
    p.help(()=>options[picks.indexOf(answer)]);
  }
  function numbers(p,l){
    const bank=shuffle(range(l===0?6:l===1?9:15).map(i=>i+1)).slice(0,4+l);
    const count=l===2?3:2;
    const combo=shuffle(bank).slice(0,count),sum=a=>a.reduce((x,y)=>x+y,0),goal=sum(combo);
    let chosen=[];
    const prompt=()=>p.say('돌 '+count+'개를 더해서 '+goal+'을 만들어 봐. 한 번 더 누르면 뺄 수 있어.');
    prompt();
    p.board.innerHTML='<div class="kpEquation"></div><div class="kpRow kpNums">'+bank.map(v=>'<button>'+v+'</button>').join('')+'</div>';
    const btns=[...p.board.querySelectorAll('button')];
    function draw(){
      p.board.querySelector('.kpEquation').textContent=range(count).map(i=>chosen[i]||'□').join(' + ')+' = '+goal;
      btns.forEach((b,i)=>b.classList.toggle('good',chosen.includes(bank[i])));
    }
    draw();
    btns.forEach((b,i)=>b.onclick=()=>{
      const d=bank[i];
      if(chosen.includes(d))chosen=chosen.filter(v=>v!==d);
      else{if(chosen.length>=count)chosen=[];chosen.push(d)}
      draw();
      if(chosen.length===count){
        if(sum(chosen)===goal)return p.win();
        p.say('지금은 '+sum(chosen)+'이야. '+Math.abs(goal-sum(chosen))+'만큼 더 '+(sum(chosen)<goal?'커야':'작아야')+' 해.');
      }else prompt();
    });
    p.help(()=>{
      chosen=combo.slice(0,-1);draw();p.say(goal+'에서 '+sum(chosen)+'을 빼면 얼마일까?');
      return btns[bank.indexOf(combo[count-1])];
    });
  }
  function pipe(p,l){
    // 0 위, 1 오른쪽, 2 아래, 3 왼쪽. 직선과 굽은 칸의 입구·출구가 모두 맞아야 한다.
    const cols=l+3,up=Math.random()<.5,start=up?1:0,end=1-start;
    const bend=1+Math.floor(Math.random()*(cols-2));
    const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
    const at=(x,y)=>y*cols+x;
    const path=range(bend+1).map(x=>at(x,start)).concat(range(cols-bend).map(i=>at(i+bend,end)));
    const board=range(cols*2).map(i=>{
      const j=path.indexOf(i),corner=j===bend||j===bend+1,period=corner?4:2;
      const goal=corner?(j===bend?(up?3:2):(up?1:0)):1;
      const turns=j<0||l===0&&!corner?0:1+Math.floor(Math.random()*(period-1));
      return {rot:goal+turns,goal,period,active:j>=0};
    });
    p.board.innerHTML=`<div class="kpPipe" style="--cols:${cols}">${board.map((o,i)=>o.active?
      `<button aria-label="${i+1}번 물길" class="${i===path[0]?'source':i===path.at(-1)?'sink':''}"><svg viewBox="0 0 50 50"><path d="${o.period===4?'M25 0V14Q25 25 36 25H50':'M25 0V50'}" fill="none" stroke="currentColor" stroke-width="12"/></svg></button>`:'<i>✦</i>').join('')}</div>`;
    const tiles=[...p.board.firstElementChild.children];
    function trace(){
      tiles.forEach((t,i)=>{
        t.classList.remove('flow');
        if(board[i].active)t.firstChild.style.transform='rotate('+board[i].rot*90+'deg)';
      });
      let x=0,y=start,from=3;
      for(let k=0;k<path.length;k++){
        const i=at(x,y),o=board[i];if(!o?.active)return;
        const ports=[o.rot%4,(o.rot+(o.period===4?1:2))%4];
        if(!ports.includes(from))return;
        tiles[i].classList.add('flow');
        const d=ports.find(v=>v!==from);x+=dirs[d][0];y+=dirs[d][1];from=(d+2)%4;
        if(x===cols&&y===end){p.win();return}
        if(x<0||x>=cols||y<0||y>1)return;
      }
    }
    tiles.forEach((t,i)=>{if(board[i].active)t.onclick=()=>{board[i].rot++;trace()}});
    trace();
    p.help(()=>{p.say('반짝이는 돌을 한 번씩 돌려서 파란 물길을 이어 봐.');
      return tiles[path.find(i=>board[i].rot%board[i].period!==board[i].goal)]});
  }
  function pairs(p,l){
    const n=[3,4,6][l],ids=shuffle(['kkaebi','hero','ttori','butdol','grandma','kong']).slice(0,n);
    const deck=shuffle([...ids,...ids]),pics=ids.map(id=>ENGINE.portrait(id,'happy'));
    let a=null,busy=false,done=0;
    p.board.innerHTML=`<div class="kpPairs" style="--cols:${n===3?3:4};--rows:${n===6?3:2}">${deck.map((id,i)=>`<button aria-label="${i+1}번 등"><img alt="" src="${pics[ids.indexOf(id)]}"></button>`).join('')}</div>`;
    const cards=[...p.board.querySelectorAll('button')];
    cards.forEach((b,i)=>b.onclick=async()=>{
      if(busy||i===a||b.disabled)return;
      b.classList.add('open');
      if(a===null){a=i;return}
      if(deck[i]===deck[a]){
        b.disabled=cards[a].disabled=true;
        done++;p.progress(done/n);p.say('찾은 짝　'+done+' / '+n);
        if(done===n)p.win();
      }else{
        busy=true;await G().wait(1050);b.classList.remove('open');cards[a].classList.remove('open');busy=false;
      }
      a=null;
    });
    p.help(()=>{
      if(busy)return;
      const v=a??cards.findIndex(c=>!c.disabled);
      if(a===null)cards[v].click();
      return cards[deck.findIndex((x,i)=>x===deck[v]&&i!==v)];
    });
  }
  function grid(p,l){
    const g=generate(l),{n,cells,solution,edges}=g,empty=cells.filter(v=>!v).length;
    const mark=d=>g.shape?' ○▲◆★'[d]:String(d);
    const rules=g.shape?'가로와 세로에 같은 모양이 하나씩만 오도록 채워 봐.':
      g.box?'가로, 세로, 굵은 칸에 1부터 '+n+'까지 한 번씩 넣어 봐.':
      '가로와 세로에 1~'+n+'를 한 번씩. 뾰족한 쪽이 작은 수야.';
    p.say(rules);
    p.board.innerHTML=`<div class="kpGrid ${edges.length?'signs':''}" style="--cols:${n}">${cells.map((d,i)=>{
      const sign=edges.find(([a,b])=>Math.min(a,b)===i);
      return `<button aria-label="${Math.floor(i/n)+1}행 ${i%n+1}열" ${d?'disabled':''}
        class="${g.box&&i%n!==0&&i%g.box===0?'thickX ':''}${g.box&&i>=n&&!(Math.floor(i/n)%2)?'thickY':''}"><span>${d?mark(d):''}</span>${sign?'<i>'+(sign[0]===i?'&lt;':'&gt;')+'</i>':''}</button>`;
    }).join('')}</div><div class="kpKeys">${range(n).map(i=>'<button>'+mark(i+1)+'</button>').join('')}</div>`;
    const slots=[...p.board.querySelectorAll('.kpGrid button')],keys=[...p.board.querySelectorAll('.kpKeys button')];
    let current;
    function select(i){
      current=i;
      slots.forEach((b,j)=>{
        b.classList.toggle('sel',i===j);
        b.classList.toggle('near',g.peers[i].includes(j));
        b.classList.remove('wrong');
      });
      keys.forEach(b=>b.classList.remove('hint'));p.say(rules);
    }
    slots.forEach((b,i)=>b.onclick=()=>select(i));
    select(forced(g,cells)[0]);
    keys.forEach((b,j)=>b.onclick=()=>{
      const d=j+1;
      if(solution[current]!==d){
        const clash=g.peers[current].find(i=>cells[i]===d);
        if(clash!=null){slots[clash].classList.add('wrong');p.say('같은 '+(g.shape?'모양':'수')+'가 이미 있어! 빨간 칸을 봐.')}
        else p.say('다른 칸과도 맞아야 해. 힌트로 한 칸부터 풀어 볼까?');
        return;
      }
      const slot=slots[current];
      slot.firstChild.textContent=mark(d);slot.disabled=true;slot.classList.add('good');slot.classList.remove('sel');
      cells[current]=d;
      const left=cells.filter(v=>!v).length;
      p.progress(1-left/empty);
      if(!left)return p.win();
      select(forced(g,cells)[0]);
    });
    p.help(()=>{
      const [i,d,unit]=forced(g,cells);select(i);
      const row=Math.floor(i/n)+1,col=i%n+1;
      const where=unit>=n*2?'이 작은 상자에서':unit>=n?col+'번째 세로줄에서':unit>=0?row+'번째 가로줄에서':
        g.edges.length?'부등호와 줄을 맞추면':row+'번째 가로줄과 '+col+'번째 세로줄을 보면';
      p.say(where+' '+mark(d)+' 자리는 여기야.');
      return keys[d-1];
    });
  }
  const icons=['☀','☾','✿','◆','▲','●'];
  function pattern(p,l){
    const seq=shuffle(icons),rule=shuffle([[0,1],[0,1,2],[0,0,1],[0,1,1,2],[0,1,2,1]].slice(l===0?0:l===1?1:3,l===0?1:l===1?3:5))[0];
    const output=[...rule,...rule,...rule.slice(0,Math.floor(Math.random()*rule.length))],key=rule[output.length%rule.length];
    const picks=shuffle(range(3+(l===2?1:0)));
    p.say('되풀이되는 무늬를 찾아 마지막 등에 올 그림을 골라 봐.');
    p.board.innerHTML='<div class="kpPattern">'+output.map(k=>'<i>'+seq[k]+'</i>').join('')+'<i>?</i></div><div class="kpRow">'+picks.map(k=>'<button>'+seq[k]+'</button>').join('')+'</div>';
    const btns=[...p.board.querySelectorAll('button')];
    btns.forEach((b,i)=>b.onclick=()=>{
      if(picks[i]===key){p.board.querySelector('i:last-child').textContent=seq[key];p.win()}
      else{b.classList.add('wrong');p.say('처음부터 '+rule.length+'개씩 묶어 볼까?')}
    });
    p.help(()=>{p.say(rule.map(k=>seq[k]).join(' ')+' 순서가 반복돼.');return btns[picks.indexOf(key)]});
  }
  function odd(p,l){
    const n=l+3,target=Math.floor(Math.random()*n*n),rot=Math.floor(Math.random()*4)*90;
    p.say('도깨비불 무늬가 딱 하나 달라. 잘 보고 찾아 줘.');
    p.board.innerHTML=`<div class="kpOdd" style="--cols:${n}">${range(n*n).map(i=>`<button aria-label="${i+1}번 부적">
      <svg viewBox="0 0 48 48" style="transform:rotate(${rot+(target===i?[180,90,0][l]:0)}deg)" aria-hidden="true">
      <path d="M25 2Q26 12 13 18Q-3 37 23 45Q46 46 43 21L37 26Q38 13 25 2" fill="#8ef8dc"/>
      <path d="M24 18Q36 25 34 34Q23 49 15 33Q14 27 24 18" fill="#21a6b4"/>
      <circle cx="${l===2&&i===target?30:19}" cy="29" r="4.5" fill="#172953"/></svg></button>`).join('')}</div>`;
    const tiles=[...p.board.querySelectorAll('button')];
    tiles.forEach((b,i)=>b.onclick=()=>{
      if(i===target){b.classList.add('good');p.win()}
      else{b.classList.add('wrong');p.say(l===2?'검은 점이 어디에 있는지 봐.':'불꽃 끝이 어디를 보는지 봐.')}
    });
    p.help(()=>{p.say((Math.floor(target/n)+1)+'번째 가로줄을 살펴봐.');return tiles[target]});
  }
  const games=[block,numbers,pipe,pairs,grid,null,pattern,odd];
  function play(id,l,story=false){
    if(id===5)return NIGHT_GAMES.beat(l+1);
    return new Promise(resolve=>{
      const g=G(),saved=E.camLook,scene=bridge().s;
      const cam={scene,at:[0,2.99,0],from:[0,4.47,10],fov:38,follow(){
        const k=Math.max(1,1.69*innerHeight/innerWidth);
        this.at[1]=2.99*k;this.from[1]=4.47*k;this.from[2]=10*k;
      }};
      E.camLook=cam;active={x:-4.87,part:0};
      stage.stones.forEach(m=>m.position.y=-.83);
      const m=g.modal(`<section class="kpPanel"><div class="kpText">
        <small>${story?'도깨비 돌다리　'+(id+1)+' / 3':names[id]+'　·　'+(id===4?levels[l][0]:['첫걸음','도전','고수'][l])}</small>
        <h2>${titles[id]}</h2><p role="status">${first[id]||''}</p>
        <div><button class="kpHelp">힌트</button><button class="kpExit">${story?'나중에':'목록'}</button></div>
      </div><div class="kpBoard"></div></section>`,'kpPlay');
      const board=m.querySelector('.kpBoard'),say=t=>m.querySelector('p').textContent=t;
      let finished=false;
      function close(ok){active=null;E.camLook=saved;g.closeModal(m);resolve(ok)}
      const help=f=>m.querySelector('.kpHelp').onclick=()=>{
        board.querySelectorAll('.hint').forEach(el=>el.classList.remove('hint'));
        f()?.classList.add('hint');
      };
      m.querySelector('.kpExit').onclick=()=>close(false);
      const win=async()=>{
        if(finished)return;
        finished=true;
        m.querySelectorAll('button').forEach(b=>b.disabled=true);
        m.classList.add('kpWon');say('성공! 깨비가 건너갈 수 있어!');
        active.part=1;
        await g.wait(matchMedia('(prefers-reduced-motion: reduce)').matches?550:2200);
        if(m.isConnected)close(true);
      };
      games[id]({board,say,help,win,progress:v=>active.part=v},l);
    });
  }
  function menu(){
    return new Promise(resolve=>{
      const g=G(),m=g.modal(`<section class="knCard"><small>깨비와 함께　·　혼자서도 몇 번이든</small>
        <h2>도깨비 놀이마당</h2>
        <div class="kpMenu">${titles.map((title,i)=>`<button data-play="${i}"><i>${['◩','＋','水','◆','▦','♧','✿','✧'][i]}</i><span><small>${names[i]}</small>${title}</span></button>`).join('')}</div>
        <button class="knBack">돌아가기</button></section>`,'knGame kpHub');
      function close(id){g.closeModal(m);resolve(id)}
      m.querySelector('.knBack').onclick=()=>close(-1);
      m.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>close(+b.dataset.play));
    });
  }
  async function yard(choice){
    for(;;){
      const id=await menu();if(id<0)return;
      const options=id===4?levels.map(([label],i)=>[String(i),label]):[['0','첫걸음'],['1','도전'],['2','고수']];
      let action='level',l;
      do{
        if(action==='level'){
          const v=await choice(titles[id],id===4?'모양 맞추기부터 숫자와 부등호까지 골라 봐.':'어느 단계부터 해 볼까?',[...options,['back','목록']]);
          if(v==='back')break;
          l=+v;
        }
        if(!await play(id,l))break;
        action=await choice(id===5?'장단을 맞혔어!':'다리를 건넜어!',titles[id]+'　·　'+options[l][1],[['again','새 문제'],['level','단계 선택'],['back','목록']]);
      }while(action!=='back');
    }
  }
  async function cross(){
    const g=G(),r=g.S.night;
    while(r.bridge<3){
      if(!await play(r.bridge,0,true))return false;
      r.bridge++;g.save();
    }
    return true;
  }
  window.NIGHT_YARD={yard,cross};
})();

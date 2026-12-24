// 각 판은 입력과 판정만 담당한다. 보상·전환·저장은 놀이마당에서 한 번만 처리한다.
(() => {
  const {symbol,colors}=FESTIVAL;
  const {fill,fits,cellsAt,trace,compute,findSum}=MOON_PUZZLES;
  const {forced,shuffle}=LANTERN_GRID;
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const tiles=(n,fn)=>seq(n).map(fn).join('');
  function blocks(p,q){
    const {board}=p,{w,h,slots,pieces}=q;
    const put={},moves=[];
    let selected=0;
    const used=()=>new Set(Object.keys(put).flatMap(k=>cellsAt(q,k,put[k])));
    const piece=(shape,k)=>{
      const xs=shape.map(([x])=>x),x0=Math.min(...xs);
      const cols=Math.max(...xs)-x0+1,rows=Math.max(...shape.map(([,y])=>y))+1;
      return `<button aria-label="${k+1}번 조각" style="--ink:${colors[k]};--c:${cols};--r:${rows}"><span>${shape.map(([x,y],j)=>`<i style="grid-column:${x-x0+1};grid-row:${y+1}">${j?'':'●'}</i>`).join('')}</span></button>`;
    };
    board.innerHTML=`<div class="mfTiles" style="--w:${w};--h:${h}">${tiles(w*h,i=>`<button aria-label="${i+1}번 칸" ${slots.includes(i)?'':'class="rock" disabled'}></button>`)}</div><div class="mfTray">${pieces.map(piece).join('')}</div>`;
    const picks=[...board.querySelectorAll('.mfTray button')],squares=[...board.querySelectorAll('.mfTiles button')];
    function draw(){
      picks.forEach((b,i)=>{b.disabled=i in put;b.classList.toggle('chosen',i===selected)});
      squares.forEach(b=>{b.classList.remove('placed','lit','preview');b.textContent=''});
      for(const [k,a] of Object.entries(put)){
        for(const i of cellsAt(q,k,a)){
          const b=squares[i];b.classList.add('placed');b.style.setProperty('--ink',colors[k]);
          if(i===a)b.textContent='●';
        }
      }
    }
    function undo(){
      if(!moves.length)return;
      selected=moves.pop();delete put[selected];draw();p.progress(moves.length/pieces.length);
      p.say('점이 찍힌 첫 블록을 놓을 칸을 골라 봐.');
    }
    function place(i){
      if(!p.active()||selected===-1)return;
      if(!fits(q,selected,i,used()))return p.miss('밖으로 나가거나 겹쳐. 조각의 점을 다른 자리에 놓아 봐.');
      moves.push(selected);put[selected]=i;selected=pieces.findIndex((_,k)=>!(k in put));draw();
      p.progress(moves.length/pieces.length);
      if(selected===-1)return p.win();
      if(!fill(q,put))p.say('남은 조각이 안 들어가면 한 수 뒤로 돌아가 봐.');
      else p.say('맞았어! 다음 조각의 점은 어디에 놓을까?');
    }
    squares.forEach((b,i)=>b.onclick=()=>place(i));
    picks.forEach((b,k)=>{
      let drag=false,start;
      b.onclick=()=>{if(!b.disabled){selected=k;draw()}};
      b.onpointerdown=e=>{
        if(b.disabled)return;
        selected=k;draw();drag=false;start=[e.clientX,e.clientY];b.setPointerCapture(e.pointerId);
      };
      const hit=e=>squares.indexOf(document.elementFromPoint(e.clientX,e.clientY));
      b.onpointermove=e=>{
        if(!start||!b.hasPointerCapture(e.pointerId)||b.disabled)return;
        if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>9)drag=true;
        squares.forEach(t=>t.classList.remove('preview'));
        const i=hit(e);
        if(drag&&i>=0&&fits(q,k,i,used()))cellsAt(q,k,i).forEach(j=>squares[j].classList.add('preview'));
      };
      b.onpointerup=e=>{if(!start)return;start=null;const i=hit(e);if(drag&&i>=0)place(i);else draw()};
      b.onpointercancel=()=>{start=null;draw()};
    });
    draw();p.undo(undo);
    p.tip(()=>{
      const target=fill(q,put)?.[0];
      return target?'아직 안 채운 첫 칸에는 '+(target[0]+1)+'번 조각이 들어가.':'이 배치로는 다 못 채워. 한 수 되돌려 봐.';
    },()=>{
      const target=fill(q,put)?.[0];
      if(!target)return undo();
      selected=target[0];place(target[1]);
    });
  }
  function sums(p,q){
    const {board}=p,{ops,goal,bank}=q;
    let chosen=[];
    const expr=()=>seq(ops.length+1).map(i=>(i?ops[i-1]:'')+'<b>'+(chosen[i]||'　')+'</b>').join('')+' = '+goal;
    board.innerHTML=`<div class="mfSum"></div><div class="mfCoins" style="--cols:${Math.ceil(bank.length/2)}">${bank.map(v=>'<button>'+v+'</button>').join('')}</div>`;
    const btns=[...board.querySelectorAll('button')];
    function draw(){
      board.firstChild.innerHTML=expr();
      p.progress(Math.min(chosen.length,ops.length)/(ops.length+1));
      btns.forEach((b,i)=>b.classList.toggle('chosen',chosen.includes(bank[i])));
    }
    function insert(v){
      if(chosen.includes(v)){chosen.length=chosen.indexOf(v);draw();return}
      if(chosen.length===ops.length+1)chosen=[];
      chosen.push(v);draw();
      const value=compute(chosen,ops);
      if(value<0){chosen.pop();draw();return p.miss('큰 수에서 작은 수를 빼 봐.')}
      if(chosen.length===ops.length+1){
        if(value===goal)return p.win();
        p.miss('지금 답은 '+value+'이야. '+Math.abs(goal-value)+'만큼 더 '+(goal>value?'크게':'작게')+' 만들어 봐.');
      }else p.say('지금은 '+value+'이야. 다음 돌을 골라 봐.');
    }
    draw();btns.forEach((b,i)=>b.onclick=()=>insert(bank[i]));
    p.undo(()=>{chosen.pop();draw()});
    function suggest(){
      const trial=chosen.slice();
      while(!findSum(q,trial))trial.pop();
      return [trial,findSum(q,trial)[trial.length]];
    }
    p.tip(()=>{
      const [trial,v]=suggest();
      if(chosen.length!==trial.length)return '선택한 돌을 한 개 빼고 다른 수부터 생각해 봐.';
      return trial.length===0?'첫 돌은 '+(v%2?'홀수':'짝수')+'로 시작할 수 있어.':
        '지금까지 '+compute(trial,ops)+'이야. '+goal+'이 되려면 다음 계산은 뭘까?';
    },()=>{const [trial,v]=suggest();chosen=trial;insert(v)});
  }
  function water(p,q){
    const {board}=p,{n,start,goal}=q;
    board.innerHTML=`<div class="mfPipe" style="--cols:${n}">${q.tiles.map((t,i)=>{
      const d=t.period===4?'M25 -2V11Q25 25 38 25H52':'M25 -2V52';
      return `<button aria-label="${i+1}번 물길" class="${i===start?'source':i===goal?'sink':''}">
        <svg viewBox="0 0 50 50"><g fill="none"><path d="${d}" stroke="#c6935d" stroke-width="22"/><path d="${d}" stroke="#132239" stroke-width="17"/><path d="${d}" stroke="currentColor" stroke-width="12"/><path d="${d}" stroke="#ffface" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 10"/></g></svg></button>`;
    }).join('')}</div>`;
    const btns=[...board.firstChild.children],turns=[];
    function draw(){
      const {wet,ok}=trace(q);
      btns.forEach((b,i)=>{
        b.firstElementChild.style.transform='rotate('+90*q.tiles[i].rot+'deg)';
        b.classList.toggle('wet',wet.includes(i));b.classList.remove('lit');
      });
      if(ok)return p.win();
      p.progress(Math.min(.89,wet.length/q.path.length));
    }
    function turn(i,amt=1){turns.push([i,q.tiles[i].rot]);q.tiles[i].rot+=amt;draw()}
    btns.forEach((b,i)=>b.onclick=()=>turn(i));draw();
    p.undo(()=>{if(turns.length){const [i,v]=turns.pop();q.tiles[i].rot=v;draw()}});
    const gap=()=>q.path.find(i=>q.tiles[i].rot%q.tiles[i].period!==q.tiles[i].target);
    p.tip(()=>{
      btns[gap()]?.classList.add('lit');return '표시된 칸을 돌려서 파란 물이 다음 칸으로 흐르게 해 봐.';
    },()=>{const i=gap(),t=q.tiles[i];if(t)turn(i,(t.target-t.rot%t.period+t.period)%t.period)});
  }
  function memory(p,q,l){
    const {board}=p,{cards}=q,n=cards.length/2;
    let first=-1,busy=false,found=0;
    const actors=['kkaebi','ttori','kong','hero','butdol','grandma','bau','hwiri'];
    const face=k=>k<8?symbol(k):'<img alt="" src="'+ENGINE.portrait(actors[k-8],'happy')+'">';
    board.innerHTML=`<div class="mfPairs" style="--cols:${l===3?5:4}">${cards.map((k,i)=>`<button aria-label="${i+1}번 카드"><span>${face(k)}</span></button>`).join('')}</div>`;
    const btns=[...board.firstChild.children];
    btns.forEach((b,i)=>b.onclick=async()=>{
      if(busy||i===first||b.disabled)return;
      b.classList.add('open');
      if(first<0){first=i;return}
      if(cards[first]===cards[i]){
        b.disabled=btns[first].disabled=true;found++;first=-1;
        p.progress(found/n);p.say('찾은 짝　'+found+' / '+n);
        if(found===n)p.win();
      }else{
        busy=true;p.miss('이 두 그림이 있던 자리를 기억해 둬.');
        await GAME_API.wait(930);if(!p.active())return;
        b.classList.remove('open');btns[first].classList.remove('open');first=-1;busy=false;
      }
    });
    function pair(){
      const a=first>=0?first:btns.findIndex(b=>!b.disabled);
      return [a,cards.findIndex((k,i)=>k===cards[a]&&i!==a)];
    }
    p.tip(()=>{
      if(busy)return '뒤집은 카드가 돌아오면 다시 해 봐.';
      const [a,b]=pair();
      return (a+1)+'번의 짝은 '+(Math.floor(b/(l===3?5:4))+1)+'번째 줄에 있어.';
    },()=>{if(!busy){const [a,b]=pair();btns[a].click();btns[b].click()}});
  }
  function sudoku(p,g){
    const {n,cells,solution,edges}=g,empty=cells.filter(v=>!v).length,b=p.board;
    const art=shuffle(seq(12));
    const mark=d=>g.shape?symbol(art[d-1]):d;
    const rules=g.shape?'가로와 세로에 같은 모양은 한 번씩만!':g.box?'가로, 세로, 굵은 상자에 1~'+n+'를 한 번씩 넣어 봐.':'한 줄에 1~'+n+'를 한 번씩. 뾰족한 쪽이 작은 수야.';
    p.say(rules);
    b.innerHTML=`<div class="mfGrid ${edges.length?'signs':''}" style="--cols:${n}">${cells.map((d,i)=>{
      const sign=edges.find(([a,z])=>Math.min(a,z)===i);
      return `<button aria-label="${Math.floor(i/n)+1}행 ${i%n+1}열" ${d?'disabled':''}
        class="${g.box&&i%n&&i%g.box===0?'thickX ':''}${g.box&&i>=n&&!(Math.floor(i/n)%2)?'thickY':''}"><span>${d?mark(d):''}</span>${sign?'<i>'+(sign[0]===i?'&lt;':'&gt;')+'</i>':''}</button>`;
    }).join('')}</div><div class="mfKeys">${tiles(n,i=>'<button>'+mark(i+1)+'</button>')}</div>`;
    const slots=[...b.querySelectorAll('.mfGrid button')],keys=[...b.querySelectorAll('.mfKeys button')];
    let current;
    function select(i){
      current=i;
      slots.forEach((el,j)=>{
        el.classList.toggle('sel',i===j);el.classList.toggle('near',g.peers[i].includes(j));el.classList.remove('wrong');
      });
      p.say(rules);
    }
    slots.forEach((el,i)=>el.onclick=()=>select(i));
    select(forced(g,cells)[0]);
    function put(d){
      if(solution[current]!==d){
        const clash=g.peers[current].find(i=>cells[i]===d);
        if(clash!=null){slots[clash].classList.add('wrong');p.miss('이미 같은 게 있어! 빨간 칸을 봐.')}
        else p.miss('다른 칸에도 맞아야 해. 가로와 세로를 함께 봐.');
        return;
      }
      const el=slots[current];el.firstChild.innerHTML=mark(d);el.disabled=true;el.classList.add('good');el.classList.remove('sel');
      cells[current]=d;
      const left=cells.filter(v=>!v).length;
      p.progress(1-left/empty);
      if(!left)return p.win();
      select(forced(g,cells)[0]);
    }
    keys.forEach((el,j)=>el.onclick=()=>put(j+1));
    p.tip(()=>{
      const [i,d,unit]=forced(g,cells);select(i);
      const row=Math.floor(i/n)+1,col=i%n+1;
      return unit>=0?(unit>=2*n?'이 작은 상자':unit>=n?col+'번째 세로줄':row+'번째 가로줄')+'에서 '+(g.shape?'빠진 무늬':d)+'가 들어갈 수 있는 곳은 한 칸이야.':
        row+'번째 가로줄과 '+col+'번째 세로줄에서 겹치는 걸 지워 봐.';
    },()=>{const [i,d]=forced(g,cells);select(i);put(d)});
  }
  function beat(p,q){
    const {board,story}=p,{patterns,n,reversed}=q;
    if(story)patterns[2]=[0,0,1,2];
    board.innerHTML='<div class="mfNotes"></div><div class="mfDrums">'+tiles(n,i=>`<button style="--ink:${colors[i]}" aria-label="${i+1}번 북"><b>${'人心友水火'[i]}</b><small>${['사람','마음','벗','물','불'][i]}</small></button>`)+'</div><button class="mfReplay">다시 보기</button>';
    const pads=[...board.querySelectorAll('.mfDrums button')],notes=board.firstChild,replay=board.lastChild;
    const wait=GAME_API.wait;
    let round=0,locked=true,idx=0,version=0,shown=false,flash;
    const sequence=()=>reversed&&!story?[...patterns[round]].reverse():patterns[round];
    const draw=()=>notes.innerHTML=sequence().map((i,k)=>`<i class="${k<idx?'hit':''}">${k<idx||shown?'人心友水火'[i]:'·'}</i>`).join('');
    const glow=i=>{
      clearTimeout(flash);
      pads.forEach((b,k)=>b.classList.toggle('lit',k===i));
    };
    const guide=()=>p.say((round+1)+' / 3　'+(reversed&&!story?'거꾸로 쳐 봐!':'이제 네 차례야.'));
    async function show(){
      const key=++version;
      locked=true;replay.disabled=true;idx=0;glow(-1);draw();
      p.say((round+1)+' / 3　깨비 차례야. '+(reversed&&!story?'거꾸로 기억해!':'빛나는 순서를 봐!'));
      await wait(850);
      for(const i of patterns[round]){
        if(!p.active()||version!==key)return;
        glow(i);await wait(580);glow(-1);await wait(220);
      }
      if(!p.active()||version!==key)return;
      guide();locked=false;replay.disabled=false;
    }
    pads.forEach((b,i)=>b.onclick=async()=>{
      if(locked)return;
      if(sequence()[idx]!==i){
        idx=0;draw();glow(-1);p.miss('이 장단부터 다시! 다시 보기를 눌러도 돼.');return;
      }
      idx++;draw();glow(i);guide();
      if(idx===patterns[round].length){
        locked=true;replay.disabled=true;round++;shown=false;p.progress(round/3);
        if(round===3)return p.win();
        p.say('좋아, 우리 제법 잘 맞는데?');
        const pending=version;
        await wait(910);if(p.active()&&pending===version)show();
      }else flash=setTimeout(()=>{if(!locked)glow(-1)},150);
    });
    p.tip(()=>locked?'깨비가 끝낼 때까지 기다려 줘.':'다음은 '+('人心友水火'[sequence()[idx]])+' 북이야.',()=>{
      if(!locked){shown=true;draw();p.say('불이 들어온 글자 다음부터 따라 쳐 봐.')}
    });
    // 시범 도중 단계를 열면 숨은 화면에서 북이 끝나지 않게 한다. 입력 중에는 순서를 유지한다.
    p.onPause(()=>{version++;glow(-1)},()=>{if(locked)show()});
    replay.onclick=show;show();return ()=>{version++;clearTimeout(flash)};
  }
  function pattern(p,q){
    const {line,gaps,bank,kind}=q,board=p.board;
    let pos=0;
    const art=x=>kind==='math'?String(x):symbol(x);
    board.innerHTML=`<div class="mfLineup" style="--cols:${Math.ceil(line.length/2)}">${line.map((x,i)=>`<i class="${gaps.includes(i)?'hole':''}">${gaps.includes(i)?'?':art(x)}</i>`).join('')}</div><div class="mfChoicesArt">${bank.map(x=>'<button>'+art(x)+'</button>').join('')}</div>`;
    const gapsUI=board.querySelectorAll('.hole');gapsUI[0].classList.add('sel');
    function choose(x){
      if(x!==line[gaps[pos]])return p.miss('앞에서 시작한 순서가 끝까지 맞는지 살펴봐.');
      gapsUI[pos].innerHTML=art(x);gapsUI[pos].className='hit';pos++;p.progress(pos/gaps.length);
      if(pos===gaps.length)return p.win();
      gapsUI[pos].classList.add('sel');p.say('이제 마지막 빈칸의 차례야.');
    }
    board.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>choose(bank[i]));
    p.tip(q.tip,()=>choose(line[gaps[pos]]));
  }
  function odd(p,q){
    const {n,indices,kind,color,flip}=q,board=p.board,found=new Set();
    const total=indices.length;
    p.say('무늬가 다른 부적 '+total+'개를 찾아 봐.');
    board.innerHTML=`<div class="mfOdd" style="--cols:${n};--ink:${colors[color]}">${tiles(n*n,i=>{
      const alt=indices.includes(i),rev=alt!==!!flip;
      const a=total===1&&alt?180:0,x=rev?14:50,y=rev?15:49;
      return `<button aria-label="${i+1}번 부적"><span style="transform:rotate(${a}deg)">${symbol(kind)}
        <svg class="mark" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="${total===2?x:50}" cy="${total===3?y:14}" r="9" fill="#392440" stroke="#ffde88" stroke-width="2"/>
        <path d="M-5 0H5${total===4&&rev?'':'M0-5V5'}" transform="translate(${total===2?x:50} ${total===3?y:14})" stroke="#ffe58b" stroke-width="3"/>
        </svg></span></button>`;
    })}</div>`;
    const btns=[...board.querySelectorAll('button')];
    btns.forEach((b,i)=>b.onclick=()=>{
      if(!indices.includes(i)){
        btns.forEach(el=>el.classList.remove('good'));found.clear();p.progress(0);
        return p.miss('한 묶음으로 다시 찾아 봐. '+(total===1?'그림 방향이 달라.':'작은 도장을 살펴봐.'));
      }
      if(found.has(i))return;
      found.add(i);b.classList.add('good');p.progress(found.size/total);
      if(found.size===total)return p.win();
      p.say('남은 부적　'+(total-found.size)+'개');
    });
    const next=()=>indices.find(i=>!found.has(i));
    p.tip(()=>Math.floor(next()/n)+1+'번째 줄에 다른 부적이 있어.',()=>btns[next()].click());
  }
  window.MOON_BOARDS=[blocks,sums,water,memory,sudoku,beat,pattern,odd];
})();

// 세종시 축제 준비 · 사건별로 손을 쓰는 여덟 가지 놀이
(() => {
  function mix(a){
    a=a.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  const seq=n=>Array.from({length:n},(_,i)=>i);
  function play(job){
    const g=GAME_API,d={easy:0,normal:1,hard:2}[g.S.diff]??1;
    return new Promise(resolve=>{
      const m=g.modal(`<section class="sjPaper cityGame" role="dialog" aria-label="${job.title}">
        <div class="sjTop"><span>${job.friend.name}의 부탁</span><button data-quit>닫기</button></div>
        <h2>${job.title}</h2><p>${job.task}</p>
        <div class="cityBoard"></div><p class="sjLine" aria-live="polite"></p>
        <footer><button data-reset>처음부터</button><button data-hint>힌트</button><button data-try>확인</button></footer></section>`);
      const q=s=>m.querySelector(s),grid=q('.cityBoard'),msg=q('.sjLine'),ok=q('[data-try]');
      const say=t=>msg.textContent=t,fx=()=>g.AU.play('click');
      const keys=(v,i,c='',off='')=>`<button data-key="${i}" class="${c}" ${off}>${v}</button>`;
      let over=false,timers=[],tap,reset,help,check,paint;
      const clear=()=>{timers.forEach(clearTimeout);timers=[]};
      const later=(fn,ms)=>timers.push(setTimeout(()=>{if(!over)fn()},ms));
      const end=win=>{if(over)return;over=true;clear();g.closeModal(m);resolve(win)};
      const win=()=>{g.AU.play('leaf');end(true)};
      q('[data-quit]').onclick=()=>end(false);
      q('[data-reset]').onclick=()=>{clear();reset()};
      q('[data-hint]').onclick=()=>help();
      grid.onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){fx();tap(+b.dataset.key)}};
      ok.onclick=()=>check();
      const {kind,props}=job;
      const card=q('.cityGame');
      card.style.setProperty('--friend',job.friend.col);
      card.dataset.mission=job.i;
      grid.classList.add('play-'+kind);
      if(['pack','sum','balance','order'].includes(kind)){
        const pack=kind==='pack',order=kind==='order',split=kind==='balance';
        const amount=order?4:pack?6:[4,6,8][d];
        const all=seq(amount),slots=mix(all),picked=[];
        if(order&&slots.every((v,i)=>v===i))slots.reverse();
        const nums=all.map(()=>1+Math.floor(Math.random()*(d+3)));
        // 두 묶음의 합이 같은 해를 하나 만든 뒤만 섞는다.
        if(split)for(let i=0;i<amount;i+=2)nums[i+1]=nums[i];
        const share=job.name==='십시일반';
        const solution=mix(all).slice(0,share?d+3:amount/2);
        if(share){
          // 한 사람의 도시락으로 끝낼 수 없도록 열 숟갈을 여러 몫으로 나눈다.
          const portions=mix([[3,3,4],[1,2,3,4],[1,1,2,3,3]][d]);
          solution.forEach((v,i)=>nums[v]=portions[i]);
        }
        const total=nums.reduce((a,b)=>a+b);
        const target=split?total/2:solution.reduce((v,i)=>v+nums[i],0);
        const count=()=>picked.reduce((v,i)=>v+nums[i],0);
        const legend=()=>pack?'가방 '+picked.length+' / 3':order?'기록 '+picked.length+' / 4':
          split?'왼쪽 '+count()+'　⚖　오른쪽 '+(total-count()):props[1]+' '+count()+' / '+target+' '+props[0];
        paint=()=>{
          const percent=100*count()/(split?total:target);
          const bar=pack||order?'':'<div class="cityScale" style="--fill:'+Math.min(100,percent)+'%" data-full="'+(percent>100)+'"></div>';
          grid.innerHTML='<strong>'+legend()+'</strong>'+bar+slots.map(i=>{
            const chosen=picked.includes(i),mark=chosen?(order?(picked.indexOf(i)+1)+' · ':split?'왼쪽 ':'✓ '):split?'오른쪽 ':'';
            return keys(mark+(pack||order?props[i]:nums[i]+(split?' kg':props[0])),i,chosen?'lit':'');
          }).join('');
        };
        reset=()=>{picked.length=0;paint();say(order?'먼저 일어난 일부터 눌러 봐.':split?'짐을 누르면 반대편으로 옮겨져.':'한 번 더 누르면 뺄 수 있어.')};
        tap=i=>{
          const at=picked.indexOf(i);
          if(at>=0)picked.splice(at,1);
          else if(pack&&picked.length===3)return say('한 가지를 내려놓고 바꿔 보자.');
          else picked.push(i);
          paint();say(order?picked.map(v=>props[v]).join(' → '):legend());
        };
        check=()=>{
          const good=pack?picked.length===3&&picked.every(i=>i<3):order?picked.length===4&&picked.every((v,i)=>v===i):target===count();
          if(good)return win();
          say(pack?'세 가지 모두 부탁과 관계있는 물건일까?':order?'아직 순서가 맞지 않아. 먼저 할 일과 나중 일을 비교해 봐.':split?'두 쪽의 무게가 아직 달라.':count()<target?'조금 더 필요해.':'넘쳤어. 하나를 덜어 봐.');
        };
        let hinted=false;
        help=()=>{
          if(!hinted){
            hinted=true;
            if(pack)return say(job.task+' 필요 없는 물건부터 빼 보자.');
            if(order)return say('마지막에 일어난 일을 먼저 찾아 두고, 시작부터 하나씩 눌러 봐.');
            if(split)return say('같은 무게 두 개를 찾아 하나씩 양쪽에 나눠 보자.');
            return say(count()>target?'목표보다 '+(count()-target)+props[0]+' 많아. 어떤 걸 바꾸면 될까?':
              count()===target?'목표에 맞았어. 확인을 눌러 줘.':'아직 '+(target-count())+props[0]+' 필요해. 작은 양끼리 더해 봐.');
          }
          if(pack){const missing=props.slice(0,3).find((_,i)=>!picked.includes(i));return say(missing?'빠진 물건을 확인해 봐. '+missing:'준비됐어!')}
          if(order){const i=all.find(i=>picked[i]!==i);return say(i==null?'이제 확인을 눌러.':(i+1)+'번째는 ‘'+props[i]+'’야.')}
          const example=split?all.filter(i=>i%2===0):solution;
          say('이런 방법도 있어. '+example.map(i=>nums[i]).join(' + ')+' = '+target);
        };
      }else if(kind==='echo'){
        const pattern=seq(3+d).map(()=>Math.floor(Math.random()*4));
        let n,busy;
        grid.innerHTML=props.map((v,i)=>keys(v,i)).join('');
        const pulse=i=>{const b=grid.children[i];b.classList.add('lit');g.AU.play(['click','water','leaf','buff'][i]);later(()=>b.classList.remove('lit'),335)};
        const repeat=(speed=670)=>{
          clear();for(const b of grid.children)b.classList.remove('lit');
          busy=true;n=0;say('보고 기억해 봐. 총 '+pattern.length+'번이야.');
          pattern.forEach((v,i)=>later(()=>{pulse(v);say((i+1)+'번째　'+props[v])},310+i*speed));
          later(()=>{busy=false;say('네 차례야. 첫 번째부터 눌러 봐.')},300+pattern.length*speed);
        };
        reset=()=>repeat();ok.textContent='다시 보기';check=()=>repeat(940);
        help=()=>{if(!busy)say(pattern.map(v=>props[v]).join(' → '))};
        tap=i=>{
          if(busy)return;
          pulse(i);
          if(i!==pattern[n])return say('방금 건 ‘'+props[pattern[n]]+'’ 차례야. 거기부터 이어 봐.');
          if(++n===pattern.length)return win();
          say(n+' / '+pattern.length+'　계속해 봐.');
        };
      }else if(kind==='find'){
        const size=[9,12,16][d],marks=mix(props),target=marks[0],board=mix(seq(size).map(i=>i<3?target:marks[1+i%5]));
        const found=new Set();
        grid.style.setProperty('--side',size===9?3:4);
        paint=()=>{grid.innerHTML=board.map((ch,i)=>keys(ch,i,found.has(i)?'lit':'',found.has(i)?'disabled':'')).join('')};
        help=()=>{say(target+' 모양을 찾아 봐.');grid.children[board.findIndex((v,k)=>v===target&&!found.has(k))]?.classList.add('clue')};
        reset=()=>{found.clear();paint();say('찾을 표시　'+target+'　0 / 3')};
        ok.hidden=true;
        tap=i=>{
          if(board[i]!==target)return say('획을 비교해 봐. '+board[i]+' 대신 '+target+' 모양을 찾아.');
          found.add(i);paint();if(found.size===3)return win();say('찾을 표시　'+target+'　'+found.size+' / 3');
        };
      }else if(kind==='maze'){
        const n=4+d,end=n*n-1,steps=mix([...Array(n-1).fill(n),...Array(n-1).fill(1)]);
        const route=[0];steps.forEach(v=>route.push(route.at(-1)+v));
        const walls=new Set(seq(n*n).filter(i=>!route.includes(i)&&Math.random()<.68));
        let path;
        grid.style.setProperty('--side',n);
        paint=()=>{grid.innerHTML=seq(n*n).map(i=>keys(i===end?'★':walls.has(i)?'▧':i===path.at(-1)?'◆':path.includes(i)?'·':'',i,path.includes(i)?'lit':'',walls.has(i)?'disabled':'')).join('')};
        reset=()=>{path=[0];paint();say('◆에서 ★까지 상하좌우로 이어 봐. 빗금 칸은 지나갈 수 없어.')};
        help=()=>{say('한 가지 길을 빛으로 표시했어.');for(const i of route)grid.children[i].classList.add('clue')};
        ok.hidden=true;
        tap=i=>{
          const k=path.at(-1);
          if(path.includes(i))path.length=path.indexOf(i)+1;
          else if(Math.abs(i%n-k%n)+Math.abs(Math.floor(i/n)-Math.floor(k/n))===1)path.push(i);
          else return say('바로 옆 칸만 갈 수 있어. 지나온 곳을 누르면 되돌아가.');
          paint();if(i===end)win();
        };
      }else if(kind==='pipes'){
        // 왼쪽 위의 서쪽 입구부터 오른쪽 아래의 동쪽 출구까지 9칸을 모두 쓴다.
        const glyph=['','╵','╶','└','╷','│','┌','','╴','┘','─','','┐'];
        const path={3:'M50 0Q50 50 100 50',5:'M50 0V100',6:'M100 50Q50 50 50 100',
          9:'M0 50Q50 50 50 0',10:'M0 50H100',12:'M0 50Q50 50 50 100'};
        const tile=v=>'<svg viewBox="0 0 100 100" aria-hidden="true">'+[34,23,5].map(w=>
          '<path d="'+path[v]+'" fill="none" stroke-width="'+w+'"/>').join('')+'</svg>';
        grid.dataset.source=props[0];grid.dataset.dest=props[1];
        const answer=Math.random()<.5?[10,10,12,6,10,9,3,10,10]:[12,6,12,5,5,5,3,9,3];
        const turn=x=>((x<<1)&15)|(x>>3);
        const seed=answer.map(x=>{for(let n=Math.floor(Math.random()*(2+d));n;n--)x=turn(x);return x});
        seed[0]=turn(answer[0]);
        let values;
        function flow(){
          let k=0,entry=8;const seen=new Set();
          while(k>=0&&k<9&&!seen.has(k)&&(values[k]&entry)){
            seen.add(k);const exit=values[k]^entry;
            if((exit===8&&k%3===0)||(exit===2&&k%3===2))break;
            k+=({1:-3,2:1,4:3,8:-1})[exit];entry=({1:4,2:8,4:1,8:2})[exit];
          }
          return seen;
        }
        paint=()=>{
          const filled=flow();
          grid.innerHTML=values.map((v,i)=>keys(tile(v),i,filled.has(i)?'lit':'')).join('');
          for(const [i,b] of [...grid.children].entries())b.setAttribute('aria-label',(i+1)+'번째 조각 '+glyph[values[i]]+' 돌리기');
        };
        tap=i=>{values[i]=turn(values[i]);paint();if(flow().size===9&&(values[8]&2))win()};
        reset=()=>{values=seed.slice();paint();say('왼쪽 위 → 아홉 칸 모두 → 오른쪽 아래. 누르면 시계 방향으로 돌아가.')};
        ok.hidden=true;
        help=()=>{const i=values.findIndex((v,i)=>v!==answer[i]);if(i>=0){grid.children[i].classList.add('clue');say((i+1)+'번 조각을 '+glyph[answer[i]]+' 모양으로 돌려 봐.')}};
      }
      reset();
    });
  }
  window.SJ_PLAY={play,mix};
})();

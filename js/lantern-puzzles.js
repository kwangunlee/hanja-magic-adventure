// 도깨비 놀이마당 문제 생성. 판을 그리기 전에 실제로 만들 수 있는 답을 먼저 정한다.
(() => {
  const {shuffle,generate,levels}=LANTERN_GRID;
  const range=n=>Array.from({length:n},(_,i)=>i),rand=n=>Math.floor(Math.random()*n);
  const pick=a=>a[rand(a.length)];
  const names=['조각 다리','숫자 징검돌','돌아라 물길','짝꿍 등 찾기','도깨비 등불','비밀 장단','다음 무늬는?','다른 부적 찾기'];
  const skills=['공간 감각','암산','경로 찾기','기억력','논리','순서 기억','규칙 찾기','관찰력'];
  const titles=['비취 매듭','황금 엽전','비단 잉어','달토끼','연꽃','오색 장구','별바람','부엉이'];
  const labels=id=>id===4?levels.map(x=>x[0]):['새싹','도전','고수','달인'];
  const detail=[
    ['두 조각 채우기','세 조각 맞추기','네 조각과 빈 모서리','다섯 조각으로 꽉 채우기'],
    ['두 수 더하기','덧셈과 뺄셈','세 수 섞어 계산','구구단과 덧셈·뺄셈'],
    ['3 × 3 굽은 길','4 × 4 샛길','5 × 5 갈림길','6 × 6 물길 미로'],
    ['그림 네 쌍','그림 여섯 쌍','그림 여덟 쌍','그림 열 쌍'],
    ['3 × 3 모양','4 × 4 모양','4 × 4 숫자','6 × 6 숫자','6 × 6 적은 단서','4 × 4 부등호','5 × 5 부등호'],
    ['세 북 따라 치기','네 북 따라 치기','다섯 북, 더 긴 장단','거꾸로 따라 치기'],
    ['반복되는 무늬','두 빈칸의 규칙','두 가지 규칙 섞기','숫자와 계산 규칙'],
    ['무늬 하나 찾기','다른 둘 찾기','작은 차이 세 곳','숨은 차이 네 곳']
  ];
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  function neighbor(i,d,n){
    const x=i%n+dirs[d][0],y=Math.floor(i/n)+dirs[d][1];
    return x<0||x>=n||y<0||y>=n?-1:x+y*n;
  }
  // 인접한 칸만 합친다. 구멍 없는 직사각형에서도 맞는 칸을 고르려면 다른 조각을 함께 봐야 한다.
  function tiles(l){
    const w=[4,4,5,5][l],h=[3,4,4,5][l],n=2+l;
    for(let attempt=0;attempt<200;attempt++){
      const empty=shuffle([0,w-1,w*(h-1),w*h-1]).slice(0,l===0?2:l);
      const slots=range(w*h).filter(i=>!empty.includes(i)),pool=shuffle(slots);
      const groups=range(n).map(()=>[pool.pop()]);
      while(pool.length){
        const moves=groups.map((g,k)=>[k,pool.filter(i=>g.some(j=>i===j+w||i===j-w||Math.abs(i-j)===1&&Math.floor(i/w)===Math.floor(j/w)))])
          .filter(([,v])=>v.length).sort(([a],[b])=>groups[a].length-groups[b].length);
        if(!moves.length)break;
        const [k,v]=moves[0],i=pick(v);groups[k].push(i);pool.splice(pool.indexOf(i),1);
      }
      if(pool.length||groups.some(g=>g.length<3||g.length>7))continue;
      const pieces=groups.map(g=>g.sort((a,b)=>a-b).map(i=>[i%w-g[0]%w,Math.floor(i/w)-Math.floor(g[0]/w)]));
      if(new Set(pieces.map(p=>p.join())).size<n-1)continue;
      return {w,h,slots,pieces};
    }
    // 난수 편향이 있어도 유효한 마지막 판을 제공한다.
    return {w,h,slots:range(w*h),pieces:range(w).map(()=>range(h).map(y=>[0,y]))};
  }
  const cellsAt=(q,k,a)=>q.pieces[k].map(([x,y])=>a+x+y*q.w);
  function fits(q,k,a,used){
    return q.pieces[k].every(([x,y])=>{
      const i=a+x+y*q.w;
      return a%q.w+x>=0&&a%q.w+x<q.w&&q.slots.includes(i)&&!used.has(i);
    });
  }
  function fill(q,placed={}){
    const used=new Set(Object.entries(placed).flatMap(([i,a])=>cellsAt(q,i,a)));
    const a=q.slots.find(i=>!used.has(i));
    if(a==null)return [];
    for(let k=0;k<q.pieces.length;k++){
      if(k in placed||!fits(q,k,a,used))continue;
      const rest=fill(q,{...placed,[k]:a});
      if(rest)return [[k,a],...rest];
    }
  }
  function compute(list,ops){
    return list.slice(1).reduce((a,v,i)=>ops[i]==='+'?a+v:ops[i]==='−'?a-v:a*v,list[0]);
  }
  function math(l){
    const ops=[['+'],[pick(['−','+'])],[pick(['+','−']),pick(['+','−'])],['×',pick(['+','−'])]][l];
    const bank=shuffle(range([10,19,29,12][l]).map(i=>i+1)).slice(0,5+l);
    if(!l&&bank.slice().sort((a,b)=>a-b).slice(0,2).reduce((a,b)=>a+b)>10)bank[0]=1;
    const q={ops,bank};
    // 10 안에서 시작해 단계별로 여러 연산을 섞되 중간 결과도 음수가 되지 않게 한다.
    const allowed=[];
    function list(v){
      if(v.length===ops.length+1){
        const result=compute(v,ops);
        if(result>0&&(l>0||result<=10))allowed.push(result);
        return;
      }
      for(const d of bank){
        if(v.includes(d)||v.length&&compute([...v,d],ops)<0)continue;
        list([...v,d]);
      }
    }
    list([]);
    if(!allowed.length){
      ops[0]='+';
      if(ops.length>1)ops[1]='+';
      q.goal=compute(bank.slice().sort((a,b)=>a-b).slice(0,ops.length+1),ops);
    }else q.goal=pick(allowed);
    return q;
  }
  function findSum(q,chosen=[]){
    if(chosen.length&&compute(chosen,q.ops)<0)return null;
    if(chosen.length===q.ops.length+1)return compute(chosen,q.ops)===q.goal?chosen:null;
    for(const v of q.bank)if(!chosen.includes(v)){
      const r=findSum(q,[...chosen,v]);if(r)return r;
    }
  }
  // 물길을 무작위로 새긴 뒤 빈 칸에는 샛길을 깐다. 다른 경로로 연결해도 인정한다.
  function pipes(l){
    const n=l+3,start=n*rand(n),goal=n*rand(n)+n-1;
    const path=[start],min=[5,8,12,17][l];let budget=2500;
    function carve(i){
      if(!--budget||path.length>min+n)return false;
      if(i===goal)return path.length>=min;
      for(const d of shuffle([0,1,2,3])){
        if(budget<1)return false;
        const j=neighbor(i,d,n);
        if(j<0||path.includes(j))continue;
        path.push(j);if(carve(j))return true;path.pop();
      }
      return false;
    }
    if(!carve(start)){
      path.splice(1);
      for(let x=1;x<n;x++)path.push(start+x);
      for(let j=start+n-1;j!==goal;)path.push(j+=Math.sign(goal-j)*n);
    }
    const dir=(a,b)=>dirs.findIndex((_,d)=>neighbor(a,d,n)===b);
    const tiles=range(n*n).map(i=>{
      const k=path.indexOf(i);
      const a=k<1?3:dir(i,path[k-1]),b=i===goal?1:dir(i,path[k+1]);
      const corner=k<0?rand(2)===1:Math.abs(a-b)!==2;
      const period=corner?4:2,target=k<0?0:corner?((a+1)%4===b?a:b):a%2;
      const turn=k<0?rand(period):l===0&&k%2===0?0:1+rand(period-1);
      return {period,target,rot:target+turn};
    });
    return {n,start,goal,path,tiles};
  }
  function trace(q){
    let i=q.start,from=3;const wet=[];
    while(i>=0&&!wet.includes(i)){
      const {period,rot}=q.tiles[i],ports=[rot%4,(rot+(period===2?2:1))%4];
      if(!ports.includes(from))break;
      wet.push(i);
      const d=ports.find(v=>v!==from);
      if(i===q.goal&&d===1)return {wet,ok:true};
      i=neighbor(i,d,q.n);from=(d+2)%4;
    }
    return {wet,ok:false};
  }
  function pairs(l){
    const ids=shuffle(range(16)).slice(0,[4,6,8,10][l]);
    return {cards:shuffle([...ids,...ids])};
  }
  function rhythm(l){
    const n=[3,4,5,5][l],reversed=l===3;
    const patterns=range(3).map(k=>{
      const notes=range([3,4,5,5][l]+k).map(()=>rand(n));
      if(new Set(notes).size===1)notes[1]=(notes[0]+1)%n;
      return notes;
    });
    return {n,patterns,reversed};
  }
  function sequence(l){
    let line,bank,tip,kind='art';
    if(l===3){
      const a=1+rand(7),b=1+rand(6),start=1+rand(9),type=rand(4);
      line=[start];kind='math';
      for(let k=1;k<9;k++){
        const prev=line.at(-1);
        line.push(type===0?prev+a+k-1:type===1?prev+(k%2?a+b:-b):type===2?prev+(k%2?b:-1):prev+a);
      }
      tip=['더하는 수가 한 칸마다 1씩 커져.','큰 수를 더하고 작은 수를 빼는 걸 번갈아 해.','더한 뒤에는 1씩 빼.','같은 수를 계속 더했어.'][type];
    }else{
      const ids=shuffle(range(12)),rule=pick([
        [[0,1,2],[0,0,1],[0,1,1],[0,1,0,2]],
        [[0,1,2,1],[0,0,1,2],[0,1,1,2,0],[0,1,2,2,3]],
        [[0,1,2,1,3,1],[0,0,1,1,2,2],[0,1,0,2,1,2],[0,1,2,3,4,5]]
      ][l]);
      if(l===2&&rule[4]===4){
        line=range(12).map(i=>ids[i%2?3+(Math.floor(i/2)%2):Math.floor(i/2)%3]);
        tip='한 칸씩 건너뛰어 봐. 두 줄이 따로 반복돼.';
      }else{
        line=range(rule.length*2+rand(2)).map(i=>ids[rule[i%rule.length]]);
        tip=rule.length+'칸이 한 묶음이야. 처음부터 세어 봐.';
      }
    }
    const gaps=l===0?[line.length-1]:[line.length-(l===3?4:3),line.length-1];
    const answer=gaps.map(i=>line[i]);
    const extras=kind==='art'?shuffle(range(12)):shuffle(range(9).map(x=>Math.max(1,answer[0]-4)+x));
    bank=shuffle([...new Set([...answer,...shuffle(line),...extras])].slice(0,l===0?3:l+3));
    return {line,gaps,bank,tip,kind};
  }
  function spot(l){
    const n=l+3,indices=shuffle(range(n*n)).slice(0,l+1);
    return {n,indices,kind:rand(8),color:rand(5),flip:rand(2)};
  }
  const makers=[tiles,math,pipes,pairs,generate,rhythm,sequence,spot];
  function make(id,l,history){
    const key=id+'-'+l,prior=history[key]||[];
    let q,signature;
    for(let tries=0;tries<18;tries++){
      q=makers[id](l);
      const data=[q.pieces,[q.bank?.slice().sort(),q.ops,q.goal],q.path,q.cards,q.cells,q.patterns,[q.line,q.gaps],[q.indices?.slice().sort(),q.kind]][id];
      signature=JSON.stringify(data);
      if(!prior.includes(signature)&&(id!==2||!trace(q).ok))break;
    }
    history[key]=[signature,...prior].slice(0,6);
    return q;
  }
  globalThis.MOON_PUZZLES={names,skills,titles,labels,detail,make,fill,fits,cellsAt,findSum,compute,trace};
})();

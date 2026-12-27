// 별빛 우체국 · 화면과 무관한 문제 생성, 조작, 판정. seed와 수준으로 같은 판을 복원한다.
(() => {
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const same=(a,b)=>a.length===b.length&&a.every((v,i)=>b[i]===v);
  function random(seed){
    let x=seed>>>0;
    const roll=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)};
    const mix=arr=>{
      const a=arr.slice();
      for(let i=a.length-1;i>0;i--){const j=roll(i+1);[a[i],a[j]]=[a[j],a[i]]}
      return a;
    };
    return {roll,mix,pick:a=>a[roll(a.length)]};
  }
  const symbols=['달','산','불','물','별'];
  const perms=a=>a.length?a.flatMap(x=>perms(a.filter(v=>x!==v)).map(p=>[x,...p])):[[]];
  function clue(c,a){
    const [k,x,y]=c,i=a.indexOf(x),j=a.indexOf(y);
    return [i===y,i===j-1,i<j,Math.abs(i-j)===1,Math.abs(i-j)===2,i!==y][k];
  }
  function books(d,{mix}){
    const n=d+3,ids=mix(seq(5)).slice(0,n),answer=mix(ids);
    const facts=[];
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      if(i===j&&d===0)facts.push([0,answer[i],i]);
      if(i+1===j)facts.push([1,answer[i],answer[j]]);
      if(i<j&&d)facts.push([2,answer[i],answer[j]]);
      if(i+1===j&&d)facts.push([3,answer[i],answer[j]]);
      if(i+2===j&&d===2)facts.push([4,answer[i],answer[j]]);
      if(i!==j&&d===2)facts.push([5,answer[i],j]);
    }
    const pool=perms(ids);
    // 남은 순열을 실제로 줄이는 단서만 채택한다. 바로 왼쪽 조건은 항상 하나의 순서를 만든다.
    let clues;
    for(let tries=0;tries<24;tries++){
      let left=pool;
      const chosen=[];
      for(const c of mix(facts)){
        const next=left.filter(a=>clue(c,a));
        if(next.length<left.length){left=next;chosen.push(c)}
        if(left.length===1)break;
      }
      for(let i=chosen.length-1;i>=0;i--){
        if(pool.filter(a=>chosen.every((c,j)=>i===j||clue(c,a))).length===1)chosen.splice(i,1);
      }
      if(chosen.length<=n&&(!d||chosen.some(c=>c[0]>1))){clues=chosen;break}
    }
    clues??=answer.slice(1).map((v,i)=>[1,answer[i],v]);
    const start=mix(pool.filter(a=>a.filter((v,i)=>answer[i]!==v).length>=n-1&&!same(a,answer)))[0];
    return {n,start,answer,clues};
  }

  // 전구를 누른 칸과 상하좌우만 바꾼다. 모두 켠 상태부터 너비 우선으로 최소 조작 수를 기록한다.
  const lampSets=[];
  function lights(d,{pick,roll}){
    const w=d===2?4:3,h=d===0?2:3,n=w*h,goal=(1<<n)-1;
    if(!lampSets[d]){
      const masks=seq(n).map(i=>seq(n).reduce((m,j)=>m|(Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))<=1?1<<j:0),0));
      const steps=new Map([[goal,[]]]);
      for(const [v,path] of steps)for(const [k,m] of masks.entries()){
        if(!steps.has(v^m))steps.set(v^m,[k,...path]);
      }
      lampSets[d]={steps,masks};
    }
    const {steps,masks}=lampSets[d],moves=[1+roll(2),3+roll(2),5+roll(2)][d];
    const start=pick([...steps].filter(([,path])=>path.length===moves))[0];
    return {w,h,n,masks,goal,start:[start],moves};
  }

  // 두 줄에서 소리가 겹치는 박자만 표시한다. 반복 단위를 한 번 이상 눈으로 본 뒤 빈칸을 추론한다.
  function beats(d,{mix,roll}){
    const n=[8,10,12][d],w=[2,3,4][d],h=[4,4,5][d];
    for(let k=0;k<60;k++){
      const p=mix(seq(w)).slice(0,1+(d===2)),q=mix(seq(h)).slice(0,2+(d===2));
      const rows=[seq(n).map(i=>+p.includes(i%w)),seq(n).map(i=>+q.includes(i%h))];
      const answer=seq(n).map(i=>rows[0][i]*rows[1][i]);
      const hide=[d?w+roll(2):n,d===2?h+roll(2):n];
      if(d===0?answer.includes(1):answer.reduce((a,b)=>a+b)>=2&&answer.slice(hide[0]).includes(1))
        return {n,w,h,rows,answer,start:seq(n).fill(0),hide};
    }
    const rows=[seq(n).map(i=>+(i%w===0)),seq(n).map(i=>+(i%h<2))];
    return {n,w,h,rows,answer:seq(n).map(i=>rows[0][i]*rows[1][i]),start:seq(n).fill(0),hide:[w,h]};
  }
  const dx=[0,1,0,-1],dy=[-1,0,1,0];
  const inside=(n,x,y)=>x>=0&&x<n&&y>=0&&y<n;
  // 거울 좌표가 같아도 들어온 방향이 다를 수 있으므로 상태 쌍으로 순환을 판정한다.
  function trace(b,a){
    const {n,startY,glass,end}=b,seen=new Set(),path=[[-.5,startY+.5]];
    let d=1,x=0,y=startY,hit=false;
    while(inside(n,x,y)){
      const i=x+y*n,key=i*4+d;
      if(seen.has(key))return {hit,path};
      seen.add(key);path.push([x+.5,y+.5]);
      if(i===end){hit=true;break}
      const k=glass.indexOf(i);
      if(k>=0)d^=a[k]?3:1;
      x+=dx[d];y+=dy[d];
    }
    if(!hit)path.push([x+.5,y+.5]);
    return {path,hit};
  }
  function garden(d,{mix,roll}){
    const n=4+d,turns=[2,4,5][d];
    for(let attempt=0;attempt<140;attempt++){
      const startY=roll(n),glass=[],answer=[],visited=new Set();
      let dir=1,x=0,y=startY;
      // 먼저 빛이 닿을 꺾은 길을 만들고, 모든 거울 상태를 대입해 지름길이 없는지 본다.
      while(glass.length<turns){
        visited.add(x+y*n);
        const choices=[];
        for(let k=0;k<2;k++){
          const u=dir^(k?3:1),a=x+dx[u],b=y+dy[u];
          if(inside(n,a,b)&&!visited.has(a+b*n))choices.push(k);
        }
        const nx=x+dx[dir],ny=y+dy[dir],straight=inside(n,nx,ny)&&!visited.has(nx+ny*n);
        if(!straight||choices.length&&roll(3)===0){
          if(!choices.length)break;
          const v=mix(choices)[0];answer.push(v);glass.push(x+y*n);dir^=v?3:1;
        }
        x+=dx[dir];y+=dy[dir];
      }
      if(glass.length!==turns)continue;
      while(inside(n,x+dx[dir],y+dy[dir])&&!visited.has(x+dx[dir]+(y+dy[dir])*n)&&roll(3)){
        x+=dx[dir];y+=dy[dir];
      }
      const b={n,glass,startY,end:x+y*n,answer};
      const valid=seq(1<<turns).map(v=>seq(turns).map(k=>(v>>k)&1)).filter(a=>trace(b,a).hit);
      if(valid.length!==1||!same(valid[0],answer))continue;
      const flip=mix(seq(turns)).slice(0,turns-roll(d?2:1));
      return {...b,start:answer.map((v,i)=>v^+flip.includes(i))};
    }
    // 길이 겹치는 후보만 연속으로 뽑혀도 난이도가 같은 검증된 계단형 길로 끝낸다.
    const glass=[1,1+n,2+n,2+2*n,3+2*n].slice(0,turns);
    return {n,glass,startY:0,end:[2+n,3+2*n,3+3*n][d],answer:seq(turns).fill(1),start:seq(turns).fill(0)};
  }
  function symmetry(d,{mix,roll}){
    const n=[4,6,6][d],axis=d===2?2:roll(2);
    const pair=i=>{
      const x=i%n,y=Math.floor(i/n);
      return [y*n+n-1-x,(n-1-y)*n+x,x*n+y][axis];
    };
    const fixed=seq(n*n).filter(i=>i<pair(i)),spots=fixed.map(pair);
    const pattern=mix(fixed).slice(0,[3,6,7][d]+roll(2));
    const answer=pattern.map(pair).sort((a,b)=>a-b);
    return {n,axis,fixed,spots,pattern,answer,start:[]};
  }

  const edge=(edges,a,b)=>edges.findIndex(([p,q])=>p===a&&q===b||p===b&&q===a);
  function trail(b,a){
    const used=new Set();
    for(let i=1;i<a.length;i++){
      const k=edge(b.edges,a[i-1],a[i]);if(k<0||used.has(k))return null;
      used.add(k);
    }
    return used;
  }
  function extend(b,a){
    const used=trail(b,a);
    if(!used)return null;
    const next=(x,path)=>{
      if(used.size===b.edges.length)return x===b.end?path:null;
      for(const [k,[p,q]] of b.edges.entries()){
        if(used.has(k)||p!==x&&q!==x)continue;
        used.add(k);
        const f=next(p===x?q:p,[...path,p===x?q:p]);
        if(f)return f;
        used.delete(k);
      }
      return null;
    };
    return next(a.at(-1),[]);
  }
  // 큰 고리에 지름길과 작은 고리를 붙인다. 홀수 갈래인 섬은 출발과 도착 두 곳뿐이다.
  function bridges(d,{roll,mix}){
    const n=[4,5,6][d],off=roll(n),flip=roll(2)?1:-1;
    const coords=seq(n).map(i=>{
      const a=((i*flip+off)*2/n-.5)*Math.PI;return [70+29*Math.cos(a),50+27*Math.sin(a)];
    });
    const end=2+(d===2&&roll(2)),edges=seq(n).map(i=>[i,(i+1)%n]);
    edges.push([0,end]);
    if(d){
      // 주 고리의 좌우 섬에 작은 삼각 고리를 붙인다. 각 접점의 차수는 두 개씩 늘어난다.
      for(const dir of mix([-1,1]).slice(0,d)){
        const i=coords.reduce((j,p,k)=>dir*(p[0]-coords[j][0])>0?k:j,0);
        const j=coords.length,y=coords[i][1];
        coords.push([70+dir*55,y-15],[70+dir*55,y+15]);
        edges.push([i,j],[j,j+1],[j+1,i]);
      }
    }
    const backwards=roll(2);
    return {n:coords.length,coords,edges,start:[backwards?end:0],end:backwards?0:end};
  }
  const sum=(row,a)=>row.reduce((s,i)=>s+a[i],0);
  function snacks(d,{mix,roll}){
    const n=d===2?3:2,limit=[4,6,8][d],answer=mix(seq(limit).map(i=>i+1)).slice(0,n);
    const foods=mix(seq(3)).slice(0,n),[x,y,z]=mix(seq(n));
    const rows=[[[x,x],[x,y]],[[x,x,y],[x,y]],[[x,y],[x,z],[x,y,z]]][d];
    return {n,foods,rows,limit,answer,totals:rows.map(r=>sum(r,answer)),start:seq(n).fill(0)};
  }
  function truth([k,x],i){return [i===x,i!==x,i<x,i>x,Math.abs(i-x)===1,Math.abs(i-x)!==1][k]}
  function boxes(d,{mix,roll}){
    const n=d+3,answer=roll(n),ids=mix(seq(5)).slice(0,n),target=[1,1+roll(2),2][d];
    const pool=seq(d===0?4:6).flatMap(k=>seq(n).map(x=>[k,x])).filter(c=>{
      const yes=seq(n).filter(i=>truth(c,i)).length;return yes>0&&yes<n;
    });
    for(let iter=0;iter<200;iter++){
      const clues=mix(pool).slice(0,n);
      if(new Set(clues.map(c=>seq(n).map(i=>+truth(c,i)).join(''))).size!==n)continue;
      const options=seq(n).filter(i=>clues.filter(c=>truth(c,i)).length===target);
      if(same(options,[answer]))return {n,ids,clues,target,answer:[answer],start:[]};
    }
    const clues=[[[0,0],[2,2],[3,0]],[[2,1],[2,2],[5,0],[4,0]],[[0,3],[0,1],[5,3],[5,1],[2,2]]][d];
    return {n,ids,clues,target:d?2:1,answer:[2-d],start:[]};
  }

  const makers=[books,lights,beats,garden,symmetry,bridges,snacks,boxes];
  const create=(id,d,seed)=>({id,d,seed,...makers[id](d,random(seed))});
  function valid(b,a){
    if(!Array.isArray(a)||a.length>40||!a.every(Number.isInteger))return false;
    const range=(limit,max)=>a.length===limit&&a.every(k=>k>=0&&k<=max);
    switch(b.id){
      case 0:return a.length===b.n&&b.start.every(v=>a.includes(v));
      case 1:return range(1,b.goal)&&lampSets[b.d].steps.has(a[0]);
      case 2:return range(b.n,1);
      case 3:return range(b.glass.length,1);
      case 4:return a.every((k,i)=>b.spots.includes(k)&&(!i||a[i-1]<k));
      case 5:return a[0]===b.start[0]&&!!trail(b,a);
      case 6:return range(b.n,b.limit);
      case 7:return !a.length||range(1,b.n-1);
    }
  }
  function act(b,a,k){
    const next=a.slice();
    switch(b.id){
      case 0:{
        const [x,y]=k;
        [next[x],next[y]]=[a[y],a[x]];break;
      }
      case 1:next[0]^=b.masks[k];break;
      case 2:case 3:next[k]^=1;break;
      case 4:if(!b.spots.includes(k))return a;
        if(a.includes(k))next.splice(a.indexOf(k),1);else next.push(k);
        next.sort((x,y)=>x-y);break;
      case 5:next.push(k);if(!trail(b,next))return a;break;
      case 6:{
        const i=Math.abs(k)-1;
        next[i]=Math.min(b.limit,Math.max(0,a[i]+Math.sign(k)));break;
      }
      case 7:return [k];
    }
    return next;
  }
  function solved(b,a){
    if(b.id===0)return b.clues.every(c=>clue(c,a));
    if(b.id===1)return a[0]===b.goal;
    if(b.id===3)return trace(b,a).hit;
    if(b.id===5)return a.length===b.edges.length+1&&a.at(-1)===b.end&&!!trail(b,a);
    if(b.id===6)return b.rows.every((r,i)=>sum(r,a)===b.totals[i]);
    if(b.id===7)return !!a.length&&b.clues.filter(c=>truth(c,a[0])).length===b.target;
    return same(a,b.answer);
  }
  // 첫 힌트는 각 게임에 쓰는 생각법, 다음 힌트는 지금 판에서 가능한 한 수다.
  function step(b,a){
    if(solved(b,a))return null;
    switch(b.id){
      case 0:{const i=a.findIndex((v,k)=>v!==b.answer[k]);return [i,a.indexOf(b.answer[i])]}
      case 1:return lampSets[b.d].steps.get(a[0])[0];
      case 2:return a.findIndex((v,k)=>v!==b.answer[k]);
      case 3:return a.findIndex((v,k)=>v!==b.answer[k]);
      case 4:return b.spots.find(k=>a.includes(k)!==b.answer.includes(k));
      case 5:return extend(b,a)?.[0]??-1;
      case 6:{const i=a.findIndex((v,k)=>v!==b.answer[k]);return (i+1)*Math.sign(b.answer[i]-a[i])}
      case 7:return b.answer[0];
    }
  }
  window.SJ_BRAIN={create,act,solved,valid,step,clue,truth,trace,trail,extend,sum,symbols,seq};
})();

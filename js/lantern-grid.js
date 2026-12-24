// 등불 퍼즐 생성기. 답을 가릴 때마다 줄·상자·부등호만으로 다시 풀어 본다.
(() => {
  function shuffle(a){
    const b=[...a];
    for(let i=b.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];
    }
    return b;
  }
  const range=n=>Array.from({length:n},(_,i)=>i);
  const levels=[
    ['유치원',3,3,0,true],['초1',4,6,0,true],['초2',4,8,2],
    ['초3',6,14,3],['초4',6,23,3],['초5',4,10,0,false,5],['초6',5,17,0,false,9]
  ];
  function generate(level){
    const [grade,n,holes,box,shape,signs]=levels[level];
    const ix=range(n),keys=range(n*n);
    const rows=ix.map(y=>ix.map(x=>y*n+x)),cols=ix.map(x=>ix.map(y=>y*n+x));
    const units=[...rows,...cols];
    if(box)for(let y=0;y<n;y+=2)for(let x=0;x<n;x+=box){
      units.push([...rows[y].slice(x,x+box),...rows[y+1].slice(x,x+box)]);
    }
    const peers=keys.map(i=>Array.from(new Set(units.filter(u=>u.includes(i)).flat())).filter(j=>i!==j));
    function order(k){return shuffle(range(n/k)).flatMap(j=>shuffle(range(k)).map(i=>k*j+i))}
    const digits=shuffle(ix.map(i=>i+1)),xs=order(box||1);
    const solution=order(box?2:1).flatMap(y=>xs.map(x=>digits[(x+(box?Math.floor(y/2)+(y%2)*box:y))%n]));
    const edges=signs?shuffle(keys.filter(i=>i%n!==n-1)).slice(0,signs).map(i=>solution[i]<solution[i+1]?[i,i+1]:[i+1,i]):[];
    const grid={n,grade,shape,box,units,peers,edges,solution};
    let best=solution.slice();
    for(let attempt=0;attempt<5;attempt++){
      const cells=solution.slice();let left=holes;
      for(const i of shuffle(keys)){
        cells[i]=0;
        if(!solve(grid,cells))cells[i]=solution[i];
        else if(!--left)break;
      }
      if(cells.filter(Boolean).length<best.filter(Boolean).length)best=cells;
      if(!left)break;
    }
    grid.cells=best;return grid;
  }
  function forced(g,cells){
    const options=cells.map((v,i)=>v?[v]:range(g.n).map(j=>j+1).filter(d=>!g.peers[i].some(k=>cells[k]===d)));
    for(let t=0;t<g.n;t++){
      let changed=false;
      for(const [a,b] of g.edges){
        const less=options[a].filter(x=>options[b].some(y=>x<y)),more=options[b].filter(y=>less.some(x=>x<y));
        if(less.length!==options[a].length||more.length!==options[b].length)changed=true;
        options[a]=less;options[b]=more;
      }
      if(!changed)break;
    }
    const i=options.findIndex((v,k)=>!cells[k]&&v.length===1);
    if(i>=0)return [i,options[i][0],-1];
    for(const [k,u] of g.units.entries()){
      for(let d=1;d<=g.n;d++){
        const choices=u.filter(j=>options[j].includes(d));
        if(choices.length===1&&!cells[choices[0]])return [choices[0],d,k];
      }
    }
  }
  function solve(g,initial){
    const cells=initial.slice();
    for(let i=0;i<initial.length;i++){
      if(!cells.includes(0))return true;
      const move=forced(g,cells);
      if(!move)return false;
      cells[move[0]]=move[1];
    }
    return !cells.includes(0);
  }
  globalThis.LANTERN_GRID={generate,forced,shuffle,levels};
})();

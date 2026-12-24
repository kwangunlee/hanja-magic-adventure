// node tests/lantern-grid.js  ·  모든 문제의 유일해를 독립적인 완전 탐색으로 검증한다.
require('../js/lantern-grid.js');
const assert=require('node:assert/strict');
function count(g,b){
  const k=b.indexOf(0);
  if(k<0)return 1;
  let n=0;
  for(let d=1;d<=g.n;d++){
    if(g.peers[k].some(i=>b[i]===d))continue;
    b[k]=d;
    if(!g.edges.some(([i,j])=>b[i]&&b[j]&&b[i]>=b[j]))n+=count(g,b);
    b[k]=0;
    if(n>1)break;
  }
  return n;
}
for(const [level,[grade,n,holes]] of LANTERN_GRID.levels.entries()){
  for(let k=0;k<100;k++){
    const g=LANTERN_GRID.generate(level),b=g.cells.slice();
    assert.ok(b.filter(v=>!v).length>=holes-2);
    assert.equal(count(g,b),1);
    for(const u of g.units)assert.equal(new Set(u.map(i=>g.solution[i])).size,n);
    while(b.includes(0)){
      const [i,d]=LANTERN_GRID.forced(g,b);
      assert.equal(b[i],0);assert.equal(g.solution[i],d);b[i]=d;
    }
    assert.deepEqual(b,g.solution);
  }
  console.log(grade,'100문제 유일해·단계별 힌트 통과');
}

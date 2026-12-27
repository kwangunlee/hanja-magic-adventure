// node tests/sejong-brain.js — 판을 실제 조작으로 풀기. 순열, 거울, 값, 참인 문장의 해 개수도 따로 센다.
const assert=require('node:assert/strict');
global.window=global;
require('../js/sejong-brain.js');
const {seq,create,act,solved,step,valid,trace,extend}=SJ_BRAIN;
const permutations=a=>a.length?a.flatMap(x=>permutations(a.filter(i=>i!==x)).map(p=>[x,...p])):[[]];
for(let id=0;id<8;id++)for(let d=0;d<3;d++){
  const variants=new Set();
  for(let i=0;i<500;i++){
    const seed=(i*69383)>>>0,b=create(id,d,seed);
    assert.deepEqual(b,create(id,d,seed));
    variants.add(JSON.stringify({...b,seed:0}));
    assert(valid(b,b.start)&&!solved(b,b.start));
    let choices;
    switch(id){
      case 0:choices=permutations(b.start);break;
      case 1:{
        let mask=b.start[0];
        for(const k of seq(b.n)){
          const a=act(b,[mask],k);
          assert.deepEqual(act(b,a,k),[mask]);
          const near=seq(b.n).filter(j=>Math.abs(k%b.w-j%b.w)+Math.abs(Math.floor(k/b.w)-Math.floor(j/b.w))<2);
          assert.deepEqual(near,seq(b.n).filter(j=>(mask^a[0])&(1<<j)));
        }
        break;
      }
      case 2:
        for(let k=0;k<b.n;k++)assert.equal(b.answer[k],b.rows[0][k%b.w]*b.rows[1][k%b.h]);
        break;
      case 3:
        choices=seq(1<<b.glass.length).map(m=>b.glass.map((_,k)=>(m>>k)&1));
        assert(trace(b,b.answer).hit);break;
      case 4:
        assert.equal(b.answer.length,b.pattern.length);assert(b.answer.every(x=>b.spots.includes(x)));break;
      case 5:{
        const degrees=b.coords.map((_,j)=>b.edges.filter(e=>e.includes(j)).length);
        assert.deepEqual(seq(b.n).filter(k=>degrees[k]%2).sort(),[b.start[0],b.end].sort());
        assert.equal(extend(b,b.start).length,b.edges.length);
        assert.equal(new Set(b.edges.map(e=>[...e].sort().join(','))).size,b.edges.length);
        break;
      }
      case 6:choices=seq(b.limit**b.n).map(k=>seq(b.n).map(x=>1+Math.floor(k/b.limit**x)%b.limit));break;
      case 7:choices=seq(b.n).map(x=>[x]);break;
    }
    if(choices)assert.deepEqual(choices.filter(a=>solved(b,a)),[b.answer]);
    let state=b.start;
    for(let j=0;j<40&&!solved(b,state);j++){
      const key=step(b,state);assert.notEqual(key,-1);
      state=act(b,state,key);assert(valid(b,state));
    }
    assert(solved(b,state),'판 '+[id,d,seed]);
    assert.equal(step(b,state),null);
  }
  assert(variants.size>=5);
  console.log(id+1,d,'통과',variants.size,'종류');
}
console.log('PASS 8종 × 3단계 × 500개 = 12,000판');

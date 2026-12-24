// node tests/lantern-puzzles.js · 도깨비 등불의 유일해는 lantern-grid.js에서 별도 검증한다.
require('../js/lantern-grid.js');
require('../js/lantern-puzzles.js');
const assert=require('node:assert/strict');
const {names,labels,make,fill,fits,cellsAt,findSum,compute,trace}=MOON_PUZZLES;
const history={};
for(const id of [0,1,2,3,5,6,7]){
  for(let l=0;l<labels(id).length;l++){
    const seen=new Set(),key=id+'-'+l;
    for(let game=0;game<200;game++){
      const q=make(id,l,history);
      seen.add(history[key][0]);
      assert.ok(history[key].length<=6);
      switch(id){
        case 0:{
          const used=new Set(),answer=fill(q);
          assert.equal(answer.length,q.pieces.length);
          for(const [k,a] of answer){
            assert.ok(fits(q,k,a,used));
            for(const i of cellsAt(q,k,a))used.add(i);
          }
          assert.deepEqual(used,new Set(q.slots));
          break;
        }
        case 1:{
          const answer=findSum(q);
          assert.equal(answer.length,q.ops.length+1);
          assert.equal(new Set(answer).size,answer.length);
          assert.ok(answer.every((x,i)=>q.bank.includes(x)&&compute(answer.slice(0,i+1),q.ops)>=0));
          assert.equal(compute(answer,q.ops),q.goal);
          if(!l)assert.ok(q.goal<=10);
          break;
        }
        case 2:
          assert.equal(trace(q).ok,false);
          q.tiles.forEach(t=>t.rot=t.target);
          assert.deepEqual(trace(q),{wet:q.path,ok:true});
          break;
        case 3:
          assert.equal(new Set(q.cards).size,4+2*l);
          for(const i of q.cards)assert.equal(q.cards.filter(k=>k===i).length,2);
          break;
        case 5:
          assert.equal(q.reversed,l===3);
          q.patterns.forEach((v,j)=>{
            assert.equal(v.length,[3,4,5,5][l]+j);
            assert.ok(new Set(v).size>=2&&v.every(k=>k>=0&&k<q.n));
          });
          break;
        case 6:
          assert.ok(q.gaps.every(i=>q.bank.includes(q.line[i])));
          break;
        case 7:
          assert.equal(new Set(q.indices).size,l+1);
          assert.ok(q.indices.every(i=>i>=0&&i<q.n*q.n));
          break;
      }
    }
    assert.ok(seen.size>=10);
  }
  console.log(names[id], '4단계 800판 확인');
}

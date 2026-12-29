// 같은 난수로 판별 속도 차이를 비교한다. node tests/mini-pace.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const math=Object.create(Math);
let seed=1;
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function logic(file,start,end,names){
  const source=fs.readFileSync(__dirname+'/../js/'+file+'.js','utf8');
  const a=source.indexOf(start),b=source.indexOf(end,a);
  assert.ok(a>=0&&b>a);
  return vm.runInNewContext(source.slice(a,b)+';({'+names+'})',{Math:math});
}
const {difficulties,rhythm}=logic('moles','const difficulties=','const slots=','difficulties,rhythm');
for(const level of difficulties){
  const holes=Array.from({length:9},(_,i)=>({i}));
  function sample(lap){
    seed=630;
    let count=0,total=0,gaps=0,pairs=0,shorts=0,previous=[];
    for(let trial=0;trial<120;trial++){
      const wave=rhythm(level,lap);
      let lastBrief=false;
      previous=[];
      for(let t=0;t<24;t++){
        const {batch,delay}=wave(holes,t);
        const ids=batch.map(b=>b.hole.i);
        assert.equal(new Set(ids).size,batch.length);
        assert.ok(!ids.some(i=>previous.includes(i)));
        previous=ids;
        if(batch.length===2)pairs++;
        assert.ok(batch.filter(b=>b.royal).length<=1);
        for(const b of batch){
          assert.ok(b.seconds>=level.minStay+(b.royal?.12:0));
          if(batch.length===2)assert.ok(b.seconds>=level.minStay+.18);
          if(lap===1&&batch.length===1&&!b.royal){
            const brief=b.seconds<level.stay*(1-.16*t/25)*.8;
            if(brief){assert.ok(t>0&&!lastBrief);shorts++}
            lastBrief=brief;
          }
          total+=b.seconds;count++;
        }
        gaps+=delay;
      }
    }
    assert.ok(pairs>120);
    if(lap===1)assert.ok(shorts>120);
    return {seconds:total/count,gaps};
  }
  const first=sample(1),second=sample(2),late=sample(30);
  assert.ok(second.seconds<first.seconds&&second.seconds>first.seconds*.9);
  assert.ok(second.gaps<first.gaps&&late.gaps>first.gaps*.7);
  assert.ok(late.seconds<second.seconds&&late.seconds>first.seconds*.8);
  console.log(level.title,'1·2·30판 평균 체류(초)',...[first,second,late].map(a=>a.seconds.toFixed(2)));
}

const {stages,shuffle}=logic('otter-house','const stages=','function tray(','stages,shuffle');
for(const [level,stage] of stages.entries()){
  const {size,turns}=stage,ends=new Set();
  for(let trial=0;trial<3000;trial++){
    const answer=trial%size,path=shuffle(stage,answer);
    assert.equal(path.length,turns+1);
    let idle=0,doubles=0;
    for(let j=1;j<path.length;j++){
      const from=path[j-1],to=path[j];
      assert.equal(new Set(to).size,size);
      const shifts=to.map((v,i)=>Math.abs(v-from[i]));
      assert.ok(to.every(v=>v>=0&&v<size)&&Math.max(...shifts)<=2);
      if(shifts.filter(k=>k===1).length===4)doubles++;
      if(j>=2)assert.notDeepEqual(to,path[j-2]);
      if(!shifts[answer]){
        idle++;
        assert.ok(j>1&&path[j-2][answer]!==from[answer]);
      }
    }
    assert.ok(doubles>=1&&idle<=Math.floor(turns/3));
    ends.add(path[turns][answer]);
  }
  assert.equal(ends.size,size);
  console.log(level+1+'단계',size+'개',turns+'번 섞기 3000회 통과');
}

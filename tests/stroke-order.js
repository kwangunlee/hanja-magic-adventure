// node tests/stroke-order.js — 외부 서버 없이 실제 쓰기 엔진으로 58자 전 획을 입력한다.
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const chars=require('../chars.json');
const counts=['','一','二七八九十人力','三大小寸女上下山土','五六父日月中王火水心止木友','四母兄白民北生外','先年西光','弟','門東靑金長','室南軍風','校','國','','雷萬','','','學','韓'];
assert.deepEqual(Object.keys(chars).sort(),[...counts.join('')].sort());
for(const [n,cs] of counts.entries()) for(const c of cs) {
  const {strokes,medians}=chars[c];
  assert.equal(strokes.length,n,c);assert.equal(medians.length,n,c);
  assert.ok(medians.every(m=>m.length>=2&&m.flat().every(Number.isFinite)));
}
// 다음 한자사전의 각 단계와 대조한 부분. h는 가로, v는 세로, s는 짧은 점이다.
for(const [c,steps] of Object.entries({王:'hvhh',北:'hv',生:'-hvh',靑:'hvhh',母:'--ssh',萬:'vhhv',長:'vhhh',水:'v',先:'-hvh',年:'-hhvhv'})){
  [...steps].forEach((kind,i)=>{
    if(kind==='-')return;
    const m=chars[c].medians[i],dx=m.at(-1)[0]-m[0][0],dy=m[0][1]-m.at(-1)[1];
    assert.ok(kind==='s'?Math.hypot(dx,dy)<165:kind==='h'?dx>Math.abs(dy):dy>Math.abs(dx),c+' '+(i+1));
  });
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  const p=await b.newPage();
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.setContent('<div id="sample"></div>');
  for(const src of ['lib/hanzi-writer.min.js','js/data.js','js/writer.js'])await p.addScriptTag({path:path.resolve(__dirname,'..',src)});
  const run=await p.evaluate(async data=>{
    window.HANJA_STROKES=data;
    const host=document.querySelector('#sample'),fail=[];
    let count=0,bad=0;
    for(const [ch,{medians}] of Object.entries(data)){
      const free=!!DATA.HANJA[ch].free;
      const w=WRITER.makeWriter(host,ch,300,true);
      let ok=0,miss=0,complete=0;
      await w.quiz({leniency:1.25,showHintAfterMisses:false,markStrokeCorrectAfterMisses:false,
        onCorrectStroke:()=>ok++,onMistake:()=>miss++,onComplete:()=>complete++});
      const svg=host.querySelector('svg');
      const rect=svg.getBoundingClientRect();
      const trace=(m,cancel=false)=>{
        const pad=free?300*21/342:21;
        const points=[];
        for(let i=1;i<m.length;i++){
          const [a,b]=m[i-1],[c,d]=m[i],n=Math.ceil(Math.hypot(c-a,d-b)/25);
          for(let j=0;j<n;j++)points.push([a+(c-a)*j/n,b+(d-b)*j/n]);
        }
        points.push(m.at(-1));
        const emit=(kind,[x,y])=>{
          const e={clientX:rect.left+pad+x*(300-2*pad)/1024,clientY:rect.top+pad+(900-y)*(300-2*pad)/1024,bubbles:true,pointerId:1,isPrimary:true};
          svg.dispatchEvent(free?new PointerEvent('pointer'+kind,e):new MouseEvent('mouse'+kind,e));
        };
        points.forEach((pt,i)=>emit(i?'move':'down',pt));emit(cancel?'cancel':'up',points.at(-1));
      };
      if(free){trace(medians[0],true);if(ok||miss)fail.push(ch+' cancel')}
      // 교정 전 배열을 틀렸던 위치에서 재현하고 정순으로 계속 쓸 수 있는지도 검사한다.
      const wrongAt={水:0,大:0,王:1,生:2,北:0,靑:1,母:3};
      const order=free?[...medians].reverse():medians;
      for(const [i,m] of order.entries()){
        if(i===wrongAt[ch] || ch==='一'){
          trace(ch==='一'?[...m].reverse():medians[i+1]);
          if(miss!==1||ok!==i)fail.push(ch+' wrong stroke accepted at '+(i+1));
          bad+=miss;miss=0;
        }
        trace(m);
      }
      if(ok!==medians.length||miss||complete!==1)fail.push({ch,ok,miss,complete});
      count+=ok;w.cancelQuiz();
    }
    return {count,bad,fail};
  },chars);
  console.log(run);assert.deepEqual(run,{count:321,bad:8,fail:[]});assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

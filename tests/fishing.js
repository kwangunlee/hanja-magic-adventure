// 실제 게임의 물고기 자료와 같은 줄 감기 계산을 20, 30, 60fps로 반복한다.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../js/'+name+'.js','utf8');
const fish=vm.runInNewContext('('+read('home').split('const FISH = ')[1].split(';')[0]+')');
const ctx={LIFE_DATA:{FISH:fish},PLAY:{}};
vm.runInNewContext(read('fishing'),ctx);
const {fight}=ctx.PLAY;
let n=0;
function run(id,cm,easy,gold,rate,style,delay=0){
  const f=fight({id,cm},gold,easy);
  let held=true,rest=false;
  const pending=Array(delay).fill(true);
  for(let i=0;i<rate*30;i++){
    const a=f.step(1/rate,held);
    if(a.result)return a.result;
    if(style==='balance')held=!(a.warn||a.burst||a.tension>.64);
    if(style==='prompt'){
      rest=a.tension>(rest?.22:.64);
      const red=rest||((a.warn||a.burst)&&f.power>.38&&a.slack<1.3);
      pending.push(!red);
      held=pending.shift();
    }
    if(style==='rest')held=false;
  }
  return 'timeout';
}
for(const [id,{cm:[lo,hi]}] of Object.entries(fish)){
  assert(fight({id,cm:lo}).power<fight({id,cm:hi}).power);
  assert(fight({id,cm:lo},true).bite>fight({id,cm:hi}).bite);
  // 빨간 안내가 켜지거나 꺼지고 0.6초 뒤에 입력을 바꾸는 경우도 확인한다.
  for(let cm=lo;cm<=hi;cm++)for(const easy of [true,false]){
    assert.equal(run(id,cm,easy,false,60,'prompt',36),'caught',id+' '+cm+' 느린 입력');
  }
  for(let cm=lo;cm<=hi;cm++)for(const fps of [20,30,60])for(const easy of [true,false])for(const gold of [true,false]){
    assert.equal(run(id,cm,easy,gold,fps,'balance'),'caught',id+' '+cm);
    assert.equal(run(id,cm,easy,gold,fps,'rest'),'loose');
    if(['catfish','goldcarp'].includes(id))assert.equal(run(id,cm,easy,gold,fps,'hold'),'snap');
    n++;
  }
}
assert.equal(run('songsari',2,true,false,60,'hold'),'caught');
console.log(n+'가지 조합 · 감기와 놓기, 느슨한 줄, 힘센 물고기의 줄 끊김 통과');

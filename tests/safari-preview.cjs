// macOS, Node 20+, Safari의 원격 자동화 허용 후 실행. 자동화 전용 창만 사용한다.
// node tests/safari-preview.cjs
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const base='https://kwangunlee.github.io/hanja-magic-adventure-preview/index.html';
async function test({go,js,click}){
  async function wait(expr,ms=45000){
    const end=Date.now()+ms;
    do{
      if(await js('return !!('+expr+')'))return;
      await delay(180);
    }while(Date.now()<end);
    throw Error('Timed out: '+expr+' '+await js("return document.body.innerText.slice(-160)"));
  }
  async function press(selector){
    await wait('document.querySelector('+JSON.stringify(selector)+')?.getClientRects().length');
    await click(selector);
  }
  await go(base+'?v=702b9e0-5');
  await wait('window.__game && document.querySelector("#bNew")?.getClientRects().length');
  console.log('Environment',await js('return navigator.userAgent'));
  await js(`
    if(Object.keys(localStorage).some(k=>/^hanja-|^kkaebi-/.test(k)))throw Error('Use a fresh automation window');
    if(!window.ADVENTURE_PREVIEW||!window.BAG_ACTIONS)throw Error('Unexpected release');
    const s=__game.S;
    Object.assign(s,{area:'home',name:'검수',gender:'girl',lv:5,time:600,energy:16,coins:32,day:7,
      learned:['一','十'],flags:{p_done:1,'tr:intro':1,'en:home_first':1,home_visit:1,got_bag:1},
      met:['kong','kkaebi'],bag:Array.from({length:12},(_,i)=>({k:'plush',id:i===1?'iseul':'bulssi'})),
      caught:{'p:bulssi':11,'p:iseul':1}});
    // 동생과 방금 화해한 저장으로 시작해 무작위 대화와 가방 검사를 분리한다.
    s.fightAt=s.time+s.day*1440;
    LIFE.ensure();GAME_API.save();
    localStorage.setItem('hanja-preview-95:p2','test2');
    localStorage.setItem('hanja-preview-95:p3',JSON.stringify({...s,pos:[-13.2,-6.3]}));
    localStorage.setItem('hanja-preview-95:cur','3');
    localStorage.setItem('hanja-adventure-2','test-family');
  `);
  const others=()=>js("return ['hanja-preview-95','hanja-preview-95:p2','hanja-adventure-2'].map(k=>localStorage.getItem(k))");
  const original=await others();
  await go(base+'?v=702b9e0-5&resume=1');
  await press('#bCont');
  await wait('window.ENGINE?.E.area?.id==="home" && !ENGINE.E.frozen && ENGINE.R.info.render.calls>0');
  assert.equal(await js('return ENGINE.R.getContext().isContextLost()'),false);
  console.log('PASS saved home, WebGL rendering',await js('return ENGINE.R.info.render.calls'));
  await press('#act[data-bed]:not([data-waking])');
  await wait('ENGINE.E.heroPose==="lie" && ENGINE.E.heroPoseOpt.slept>0');
  await press('#act[data-waking]');
  await wait('!ENGINE.E.heroPose && !ENGINE.E.frozen && !ENGINE.blocked(ENGINE.E.hero.position.x,ENGINE.E.hero.position.z)');
  console.log('PASS sleep, wake');
  if(!await js('return !!document.querySelector("#hBag").getClientRects().length'))await press('#hMenu');
  const saved=()=>js('return JSON.parse(localStorage.getItem("hanja-preview-95:p3"))');
  const initial=await saved();
  await press('#hBag');await press('.bag [data-i="0"]');await press('[data-do=discard]');
  await press('[data-do=back]');await press('[data-do=friends]');await press('[data-to=kkaebi]');
  assert.equal(initial.bag.length,12);
  assert.deepEqual((await saved()).bag,initial.bag);
  await press('[data-do=send]:enabled');await press('[data-do=done]');
  const gift=await saved();
  assert.deepEqual(gift.bag,initial.bag.slice(1));
  assert.deepEqual(gift.plushGifts.kkaebi,{id:'bulssi',count:1});
  console.log('PASS full bag, cancel discard, gift one toy');
  await press('.bag [data-i="0"]');await press('[data-do=discard]');await press('[data-do=drop]:enabled');
  assert.deepEqual((await saved()).bag,initial.bag.slice(2));
  console.log('PASS discard one toy');
  await press('.bag [data-x]');await press('#hExit');
  await wait('ENGINE.E.area?.id==="gp" && !ENGINE.E.frozen');
  const s=await saved();
  assert.deepEqual([s.area,s.coins,s.bag.length,s.plushGifts.kkaebi.count],['gp',32,10,1]);
  assert.deepEqual(s.caught,initial.caught);
  assert.deepEqual(await others(),original);
  console.log('PASS album, door and save isolation');
  await go(base+'?story=kkaebi&play=yard&v=702b9e0-5');
  // 본편에서 새 주소를 여는 동안 마지막 자동 저장이 실행될 수 있다.
  // 체험 시작 시점에 본편 기록을 검증하고, 체험 중에는 저장 시각까지 비교한다.
  await wait('document.querySelector(".mfList")');
  const beforeTrial=await saved();
  const progress=({saved,time,...state})=>state;
  assert.deepEqual(progress(beforeTrial),progress(s));
  assert.equal(beforeTrial.saved>=s.saved && beforeTrial.time>=s.time && beforeTrial.time-s.time<15,true);
  console.log('Main → trial',beforeTrial.saved-s.saved,'ms',beforeTrial.time-s.time,'game minutes');
  await press('[data-play="5"]');await press('[data-kn="0"]');
  await wait('document.querySelector(".mfReplay:enabled")');
  await press('.mfSwitch');await press('[data-kn=back]');await press('.mfReplay');
  await wait('document.querySelector(".mfReplay:enabled")');
  await press('.mfExit');await press('[data-play="4"]');await press('[data-kn="2"]');
  assert.equal(await js('return document.querySelectorAll(".mfGrid button").length'),16);
  assert.deepEqual(await saved(),beforeTrial);assert.deepEqual(await others(),original);
  console.log('PASS real-time drums, resume, 4x4 puzzle, isolated trial');
}
async function safari(){
  if(process.platform!=='darwin')throw Error('Apple Safari requires macOS.');
  const port=4482;
  const driver=spawn('/usr/bin/safaridriver',['-p',String(port)],{stdio:'inherit'});
  async function request(path,data,method=data?'POST':'GET'){
    const response=await fetch('http://127.0.0.1:'+port+path,{method,body:data&&JSON.stringify(data),headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(90000)});
    const {value} = await response.json();
    if(!response.ok||value?.error)throw Error(value?.message||response.statusText);
    return value;
  }
  let path;
  try{
    for(let i=0;i<50;i++){
      if(driver.exitCode!==null)throw Error('safaridriver stopped');
      try{await request('/status');break}catch{await delay(200)}
    }
    const session=await request('/session',{capabilities:{alwaysMatch:{browserName:'safari'}}});
    path='/session/'+session.sessionId;
    console.log('Apple Safari',session.capabilities.browserVersion,session.capabilities.platformName);
    const run=(endpoint,data)=>request(path+endpoint,data);
    await test({go:url=>run('/url',{url}),js:script=>run('/execute/sync',{script,args:[]}),click:async selector=>{
      const node=await run('/element',{using:'css selector',value:selector});
      return run('/element/'+node['element-6066-11e4-a52e-4f735466cecf']+'/click',{});
    }});
  }finally{
    if(path)await request(path,undefined,'DELETE').catch(()=>{});
    driver.kill();
  }
}
if(require.main===module)safari().catch(e=>{console.error(e);process.exitCode=1});
module.exports=test;

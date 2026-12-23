// node tests/preview-slots.js /tmp/before.html /tmp/after.html
// 별도 브라우저에서만 세 칸을 만들고 배포 파일을 교체한 뒤 각 주인공으로 입장한다.
const [before,after]=process.argv.slice(2);
const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
  try{
    const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true});
    p.setDefaultTimeout(90000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const base='http://127.0.0.1/hanja-magic-adventure-preview/?lowgfx&v=';
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',path:r.request().url().endsWith('old')?before:after}):r.abort());
    await p.goto(base+'old');await p.waitForSelector('#bNew');
    await p.evaluate(()=>{
      if(!window.ADVENTURE_PREVIEW)throw Error('preview');
      const s=__game.S;
      Object.assign(s,{area:'gp',name:'하늘1',gender:'girl',lv:4,coins:31,learned:['一','十'],deck:['一','十'],voice:false,
       flags:{p_done:1,'tr:intro':1,got_net:1,got_bag:1,got_rod:1},caught:{'b:ladybug':1},bag:[{k:'fish',id:'pirami',cm:10}]});
      LIFE.ensure();GAME_API.save();
      for(const i of [2,3])localStorage.setItem('hanja-preview-95:p'+i,JSON.stringify({...s,name:'하늘'+i,gender:i===2?'boy':'girl',lv:3+i,coins:30+i}));
      for(const k of ['','2','3'])localStorage.setItem('hanja-adventure-2'+(k?':p'+k:''),'family'+k);
    });
    for(const i of [1,2,3]){
      await p.goto(base+'new'+i);await p.locator('#bPlayers').tap();
      await p.locator('[data-go="'+i+'"]').tap();
      await p.waitForSelector('#stick');
      const result=await p.evaluate(()=>{
        const s=__game.S;
        return [s.name,s.gender,s.lv,s.coins,s.learned.join(''),s.caught['b:ladybug'],s.bag[0].id,...['','2','3'].map(k=>localStorage.getItem('hanja-adventure-2'+(k?':p'+k:'')))];
      });
      assert.deepEqual(result,['하늘'+i,i===2?'boy':'girl',3+i,30+i,'一十',1,'pirami','family','family2','family3']);
      console.log('PASS',i,result);
    }
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

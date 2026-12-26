// node tests/save-copy.js 이전.html 새.html   ·   브라우저 별 격리 저장, 한 칸씩 옮기기
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const [old,next]=process.argv.slice(2);
const url='https://game.test/hanja-magic-adventure-preview/?lowgfx';
const oldBookmark='https://game.test/hanja-magic-adventure-preview/?move=1&v=1ab2899';
const key='hanja-preview-95',family='hanja-adventure-2';
(async()=>{
  const source=await pw[process.env.BROWSER||'chromium'].launch(process.env.BROWSER==='webkit'?{}:{executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  let target;
  const errors=[];
  async function page(browser){
    const p=await browser.newPage({hasTouch:true,viewport:{width:844,height:390},isMobile:true});
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',path:r.request().url().includes('&old')?old:next}):r.abort());
    return p;
  }
  const get=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
  const snap=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+n+'.png'})};
  async function titleOnly(p){
    await p.waitForSelector('#bPlayers');
    assert.equal(await p.locator('.players,.saveCopy').count(),0);
    assert.equal(await p.locator('#ov').isVisible(),false);
  }
  async function openCopy(p){
    await titleOnly(p);
    await p.locator('#bPlayers').tap();
    await p.waitForSelector('.players .transfer');
    assert.equal(await p.locator('.saveCopy').count(),0);
    await p.locator('.players .transfer').tap();
  }
  try{
    const a=await page(source);
    await a.goto(url+'&old');await a.waitForSelector('#bNew');
    const raw=await a.evaluate(key=>{
      const s=__game.S;
      // 실제 숫자 징검돌 이력에는 따옴표가 있다. 한 문제만 풀어도 이전 내보내기 검사가 거부했다.
      const history={};
      for(let l=0;l<4;l++)MOON_PUZZLES.make(1,l,history);
      Object.assign(s,{name:'초롱',lv:6,gender:'girl',area:'gp',pos:[-49,36],coins:31,bag:[{k:'bug',id:'stag'}],
        caught:{'b:stag':1},flags:{got_bag:1,got_net:1,'tr:intro':1,p_done:1,oak_invite:1},learned:['一','十'],deck:['十'],
        kkaebiNight:{wins:4,step:9,won:true,yard:{history,dust:41}}});
      LIFE.ensure();GAME_API.save();
      for(const i of [2,3])localStorage.setItem(key+':p'+i,JSON.stringify({...s,name:'친구'+i,lv:2+i}));
      return localStorage.getItem(key);
    },key);
    const other=await get(a,key+':p2');
    await a.goto(url+'&move=1');
    await titleOnly(a);
    await a.reload();
    await openCopy(a);
    await a.waitForSelector('.saveCopy [data-list] button');
    assert.equal(await a.locator('.saveCopy [data-list] button').count(),3);
    await snap(a,'export');
    await a.locator('.saveCopy [data-list] button').first().tap();
    const code=await a.locator('.saveCopy textarea').inputValue();
    await a.locator('.saveCopy [data-copy]').tap();
    await a.waitForFunction(()=>/복사했어요|전체 선택/.test(document.querySelector('.saveCopy [role=status]').textContent));
    await snap(a,'code');
    await a.setViewportSize({width:390,height:844});
    await a.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:null,configurable:true}));
    await a.locator('.saveCopy [data-copy]').tap();
    assert.match(await a.locator('.saveCopy [role=status]').innerText(),/전체 선택/);
    assert.equal(await a.locator('.saveCopy textarea').evaluate(t=>t.selectionEnd-t.selectionStart),code.length);
    await snap(a,'manual');
    const file=await Promise.all([a.waitForEvent('download'),a.locator('.saveCopy [data-file]').tap()]).then(([file])=>file);
    const path=await file.path();assert.equal(fs.readFileSync(path,'utf8'),code);
    const status=a.locator('.saveCopy [role=status]');
    assert.ok((await status.innerText()).includes(file.suggestedFilename()));
    assert.doesNotMatch(await status.innerText(),/파일 확인 완료/);
    async function verify(text,expected){
      const choose=a.waitForEvent('filechooser');
      await a.locator('.saveCopy [data-verify]').tap();
      await (await choose).setFiles({name:'hanja.txt',mimeType:'text/plain',buffer:Buffer.from(text)});
      await a.waitForFunction(t=>document.querySelector('.saveCopy [role=status]').textContent.includes(t),expected);
      assert.equal(await a.locator('.saveCopy [data-commit]').count(),0);
    }
    await verify(code.slice(0,-4),'확인할 수 없어요');
    await verify(fs.readFileSync(path,'utf8'),'파일 확인 완료');
    await snap(a,'verified');
    await a.locator('.saveCopy [data-out]').tap();
    await a.locator('.saveCopy [data-list] button').nth(1).tap();
    await verify(code,'다른 기록이에요');
    assert.equal(await get(a,key),raw);assert.equal(await get(a,key+':p2'),other);
    const third=await get(a,key+':p3');
    for(const bad of [{name:'"잘못된 이름"'},{kkaebiNight:{yard:{history:{'1-0':['[[1,2],["text"],3]']}}}}]){
      await a.evaluate(([key,raw,bad])=>localStorage.setItem(key+':p3',JSON.stringify({...JSON.parse(raw),...bad})),[key,raw,bad]);
      await a.locator('.saveCopy [data-out]').tap();
      assert.equal(await a.locator('.saveCopy [data-list] button').count(),2);
      assert.match(await status.innerText(),/3번 · 문자 형식/);
      await a.locator('.saveCopy [data-list] button').first().tap();
    }
    await a.evaluate(([key,third])=>localStorage.setItem(key+':p3',third),[key,third]);
    target=await pw.chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader','--disable-gpu-compositing','--disable-accelerated-2d-canvas']});
    const b=await page(target);
    await b.goto(oldBookmark);await openCopy(b);await b.waitForSelector('.saveCopy textarea');
    await b.evaluate(([family,key,other])=>{localStorage.setItem(family,'family');localStorage.setItem(key+':p2',other)},[family,key,other]);
    await b.locator('.saveCopy textarea').fill(code.slice(0,-5));
    await b.locator('[data-check]').tap();
    await b.waitForFunction(()=>document.querySelector('.saveCopy [role=status]').textContent.includes('확인할 수 없어요'));
    assert.equal(await get(b,key),null);
    await b.locator('.saveCopy textarea').fill(code);await b.locator('[data-check]').tap();
    await b.waitForSelector('[data-commit]');await snap(b,'import');
    assert.deepEqual(await b.locator('.saveCopy option').evaluateAll(es=>es.map(e=>e.value)),['1','3']);
    assert.equal(await get(b,key),null);
    await b.locator('[data-commit]').tap();await b.waitForSelector('.players [data-go="1"]');
    assert.match(await b.locator('.players h2').innerText(),/1번에 기록을 가져왔어요/);
    assert.equal(await get(b,key),raw);
    await b.locator('.transfer').tap();await b.locator('.saveCopy [data-in]').tap();
    await b.locator('.saveCopy input[type=file]').setInputFiles({name:'hanja.txt',mimeType:'text/plain',buffer:fs.readFileSync(path)});
    await b.waitForSelector('[data-commit]');
    await b.evaluate(key=>localStorage.setItem(key+':p3','occupied'),key);
    await b.locator('[data-commit]').tap();
    assert.equal(await get(b,key+':p3'),'occupied');
    await b.locator('.saveCopy [data-in]').tap();assert.match(await b.locator('.saveCopy [role=status]').innerText(),/빈칸이 없어요/);
    // 예전 주소로 돌아와도 가져오기 완료 메시지가 다시 뜨지 않고, 기록은 그대로다.
    await b.goto(oldBookmark);await titleOnly(b);
    await b.reload();await titleOnly(b);
    await b.waitForSelector('#bCont');await snap(b,'reopened');
    assert.equal(await get(b,key),raw);
    assert.equal(await get(b,key+':p3'),'occupied');
    await b.goto(url);await titleOnly(b);await b.waitForSelector('#bCont');
    assert.deepEqual(await b.evaluate(()=>{const s=__game.S;return [s.name,s.kkaebiNight.wins,s.bag[0].id,s.coins,s.pos]}),['초롱',4,'stag',31,[-49,36]]);
    await b.locator('#bCont').tap();await b.waitForSelector('#stick');
    assert.equal(await get(b,key+':p2'),other);assert.equal(await get(b,family),'family');assert.deepEqual(errors,[]);
    console.log('PASS',source.browserType().name(),'→ Chromium, 숫자 징검돌, 세 칸, 코드/파일 대조, 잘림, 다른 주인공, 빈칸 재검사, 가족판 보존, 재접속');
  }finally{await target?.close();await source.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

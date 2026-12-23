// node tests/battle-practice.js preview.html
// 연습 전투 전용 임시 브라우저. FAST=1은 매 프레임 그리기만 생략한다.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-gpu','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--disable-gpu-compositing']});
 const fast=!!process.env.FAST;
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 const errors=[]; page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,315))});
 const tap=sel=>page.locator(sel).first().tap(),txt=sel=>page.locator(sel).textContent();
 const touch=await page.context().newCDPSession(page);
 const send=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const wait=sel=>page.waitForSelector(sel,{timeout:90000});
 let html=fs.readFileSync(process.argv[2],'utf8');
 if(fast)html=html.replace('if (scene && !document.hidden) renderFrame();','cam.updateMatrixWorld();');
 const test=async()=>{await wait('#cards button');assert.deepEqual(errors,[]);
   console.log('ready',await page.evaluate(()=>[ENGINE.mode,document.querySelector('#drillNav a[aria-current]').textContent,__game.S.deck,document.querySelector('#hpt').textContent,window.accesses]));
   assert.deepEqual(await page.evaluate(()=>window.accesses),[]);
 };

 try{
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort());
  await page.addInitScript(()=>{
    window.accesses=[];
    if(!localStorage.getItem('setup')){
      localStorage.setItem('setup','1');
      for(const base of ['hanja-preview-95','hanja-adventure-2'])for(const k of ['',':p2',':p3'])localStorage.setItem(base+k,JSON.stringify({name:'하늘'+k,flags:{p_done:1},learned:['一'],deck:['一'],lv:3,area:'gp',v:2}));
      localStorage.setItem('hanja-preview-95:cur','3');
    }
    for(const method of ['getItem','setItem','removeItem','clear']){
      const orig=Storage.prototype[method];
      Storage.prototype[method]=function(k,...a){
        if(method==='clear'||/^hanja-(?:preview|adventure)/.test(k))window.accesses.push(method+':'+k);
        return orig.call(this,k,...a);
      }
    }
  });
  await page.goto('http://127.0.0.1/index.html?practice=battle&lowgfx&v=1');
  const snapshot=()=>page.evaluate(()=>Object.entries(localStorage).sort());
  const initial=await snapshot();
  await test();
  const one='#cards button[data-c="一"]';
 const draw=async()=>{
  await tap(one);await wait('#pad svg');await page.waitForTimeout(310);
  const {x,y,width:w,height:h}=await page.locator('#pad svg').first().boundingBox();
  const pts=await page.evaluate(()=>window.HANJA_STROKES['一'].medians[0]);
  let path=[];
  for(let i=1;i<pts.length;i++){
   const [a,b]=pts[i-1],[c,d]=pts[i],n=Math.ceil(Math.hypot(c-a,d-b)/54);
   for(let j=0;j<n;j++)path.push([a+(c-a)*j/n,b+(d-b)*j/n]);
  }
  path.push(pts.at(-1));
  const pad=Math.round(.07*w),scale=(w-2*pad)/1024;
  for(let i=0;i<path.length;i++)await send(i?'touchMove':'touchStart',x+pad+path[i][0]*scale,y+pad+(900-path[i][1])*scale);
  await send('touchEnd');await page.waitForSelector('#wCancel',{state:'hidden',timeout:12000});console.log('stroke accepted');
 };
  {
   await draw();await wait('.guard .tgt');await wait(one);await draw();await wait('.result');
   assert.match(await txt('.result'),/승리!/);assert.deepEqual(await page.evaluate(()=>window.accesses),[]);
   await tap('#ov button[data-i="0"]');await test();
  }
  await tap('#drillNav a[href*="practice=pair"]');await page.waitForURL(/practice=pair/);await test();
  assert.equal(await page.locator('.ehp').count(),2);
  await tap('#drillNav a[href*="practice=hanbal"]');await page.waitForURL(/practice=hanbal/);await test();
  assert.equal(await page.locator('.ehp').count(),1);
  await tap('#cards [data-c="水"]');await tap('#wCancel');await wait(one);
  for(const [w,h] of [[568,320],[390,844],[320,568],[1024,768]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(280);
   if(await page.locator('#rotOk').isVisible())await tap('#rotOk');
   const miss=await page.evaluate(()=>[...document.querySelectorAll('#drillNav a,#battlePocket,#cards button')].filter(b=>{const p=b.getBoundingClientRect();return !b.contains(document.elementFromPoint(p.x+p.width*.5,p.y+p.height*.5))}).map(b=>b.textContent.slice(0,6)));
   assert.deepEqual(miss,[]);
   const inFrame=await page.evaluate(()=>[...ENGINE.BT.party,...ENGINE.BT.foes].every(m=>{
     const q=ENGINE.toScreen(m,.5);
     return q.x>0&&q.x<innerWidth&&q.y>0&&q.y<innerHeight;
   }));
   assert.ok(inFrame,w+'×'+h+' 전투 구도');
  }
  assert.deepEqual(await page.evaluate(()=>window.accesses),[]);
  assert.deepEqual(await snapshot(),initial);
  await tap('#drillNav a:last-of-type');await wait('#bDrill');
  console.log('main',await txt('#tWho'));assert.match(await txt('#tWho'),/3번/);
  assert.deepEqual(await snapshot(),initial);
  await tap('#bDrill');await test();assert.deepEqual(errors,[]);console.log('PASS');
 }catch(e){console.log('ERROR',e.message.slice(0,280));process.exitCode=1}
 finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,100));process.exitCode=1});

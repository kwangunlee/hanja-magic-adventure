// iPad 시뮬레이터의 기본 Safari에서 공개판의 복사본을 임시 로컬 주소로 연다.
// 실기기 터치 검사는 별도이며 여기서는 DOM 버튼 동작과 WebGL, 저장·복귀를 검사한다.
const http=require('node:http');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const test=require('./safari-preview.cjs');
const base='https://kwangunlee.github.io/hanja-magic-adventure-preview/index.html';
const expected='5920d712dd91b10fbe9bc4d8dfd91d087179e884c2dc80c1331f181cbb9a729b';

function harness(){
  const frame=document.querySelector('iframe');
  const delay=ms=>new Promise(done=>setTimeout(done,ms));
  const log=(...args)=>fetch('/log',{method:'POST',body:args.join(' ').slice(0,450)});
  const console={log};
  const assert={equal(a,b){if(a!==b)throw Error('Expected '+b+', got '+a)},
    deepEqual(a,b){this.equal(JSON.stringify(a),JSON.stringify(b))}};
  const go=url=>new Promise(done=>{
    frame.onload=()=>{
      const d=frame.contentDocument;
      if(!d.getElementById('rotate').hidden)d.getElementById('rotOk').click();
      done();
    };
    frame.src='/game'+new URL(url).search;
  });
  const click=async selector=>{
    await delay(100);
    const el=frame.contentDocument.querySelector(selector);
    if(!el||el.disabled)throw Error('Unavailable '+selector);
    el.scrollIntoView({block:'center'});el.click();
  };
  // 검사 코드만 같은 출처의 게임 창에서 실행한다.
  const js=script=>frame.contentWindow.Function(script)();
  const base='https://kwangunlee.github.io/hanja-magic-adventure-preview/index.html';
  const run=TEST_FUNCTION;
  log('iPad check',navigator.userAgent,innerWidth,innerHeight,'touch points',navigator.maxTouchPoints);
  run({go,click,js}).then(()=>log('DONE')).catch(e=>log('FAILED',e.message,e.stack));
}
async function main(){
  const local=process.env.LOCAL_CHECK;
  const game=local?require('node:fs').readFileSync(local):Buffer.from(await (await fetch(base+'?v=702b9e0-5')).arrayBuffer());
  if(crypto.createHash('sha256').update(game).digest('hex')!==expected)throw Error('Preview version changed');
  const page='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style><iframe></iframe><script>('+
    harness.toString().replace('TEST_FUNCTION',()=>test.toString())+')()</script>';
  const server=http.createServer((req,res)=>{
    const path=req.url.split('?')[0];
    if(path==='/log'&&req.method==='POST'){
      let text='';
      req.on('data',block=>{if(text.length<500)text+=block});
      req.on('end',()=>{
        res.end('ok');console.log('Check:',text.slice(0,500).replace(/[\r\n]/g,' '));
        if(text==='DONE'||text.startsWith('FAILED'))setTimeout(()=>process.exit(text==='DONE'?0:1),250);
      });
      return;
    }
    if(!['/','/game'].includes(path)){res.writeHead(404);return res.end()}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    res.end(path==='/'?page:game);
  });
  server.listen(0,'127.0.0.1',async()=>{
    const url='http://127.0.0.1:'+server.address().port+'/';
    setTimeout(()=>{console.error('iPad test timeout');process.exit(1)},210000);
    if(local){
      const browser=await require('playwright').webkit.launch();
      const p=await browser.newPage({viewport:{width:768,height:1024},isMobile:true,hasTouch:true});
      p.on('pageerror',e=>console.error('WebKit',e.message));
      await p.goto(url);
    }else{
      execFileSync('xcrun',['simctl','openurl',process.argv[2],url]);
    }
  });
}
main().catch(e=>{console.error(e);process.exitCode=1});

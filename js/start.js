// WebGL이 없는 앱 내 브라우저에서도 한자 놀이와 실제 캐릭터를 볼 수 있다.
(() => {
  const loading = document.getElementById('loading');
  const canvas = document.getElementById('gl');
  const options = { antialias:true, powerPreference:'high-performance' };
  const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
  if (context) {
    // 동적 스크립트도 문서에 적힌 의존 순서를 유지한다.
    for (const item of document.querySelector('#gameScripts').content.querySelectorAll('script')) {
      const script = document.createElement('script');
      script.async = false;
      if (item.src) script.src = item.src;
      else script.textContent = item.textContent;
      script.onerror = () => { loading.textContent = '게임 파일을 열지 못했어요. 다시 열어 주세요.'; };
      document.body.appendChild(script);
    }
    return;
  }
  THREE.ColorManagement.legacyMode=false;
  loading.innerHTML = '<section class="panel liteQuiz"><h2>붓돌이와 한자 놀이</h2>' +
    '<canvas aria-label="주인공과 붓돌이"></canvas><p>이 글자를 어떻게 읽을까요?</p>' +
    '<strong></strong><div></div><p role="status"></p>' +
    '<small>이 화면에서는 WebGL을 쓸 수 없어요. 전체 모험은 3D 그래픽을 지원하는 브라우저에서 열어 주세요.</small></section>';
  const renderer = previewRenderer(loading.querySelector('canvas'), true);
  renderer.setSize(420,160);
  const camera=new THREE.OrthographicCamera(-1.5,1.5,1.15,-1.15,.1,30);
  camera.position.set(0,1.4,9); camera.lookAt(0,.96,0);
  const actors=['heroBoy','heroGirl','butdol'].map(id=>MODELS.build(id));
  const scene = new THREE.Scene();
  let round=0, ch, done=false;
  function draw(happy){
    [actors[round%2],actors[2]].forEach((m,i)=>{
      MODELS.setMood(m,happy?'happy':'normal');
      MODELS.tick(m,round+1,false,{gesture:happy?'wave':''});
      scene.add(m); renderer.setViewport(i*210,0,210,160); renderer.render(scene,camera); scene.remove(m);
    });
  }
  const choices=loading.querySelector('div'), result=loading.querySelector('[role=status]');
  const pool=DATA.ORDER.filter(c=>DATA.GRADE[c]==='8급');
  const label=c=>DATA.HANJA[c].hun+' '+DATA.HANJA[c].eum;
  function next(){
    ch=pool[round%pool.length]; done=false;
    loading.querySelector('strong').textContent=ch;
    choices.replaceChildren(); result.textContent=''; draw(false);
    const answers = [ch,pool[(round+7)%pool.length],pool[(round+19)%pool.length]];
    answers.splice(Math.floor(Math.random()*3),0,answers.shift());
    answers.forEach(c=>{
      const btn=document.createElement('button'); btn.className='btn sm'; btn.textContent=label(c);
      btn.onclick=()=>{
        if(done) return;
        if(c!==ch){btn.disabled=true;result.textContent='한 번 더 골라 봐요.';return;}
        done=true; draw(true);
        result.textContent='맞았어요! '+ch+' · '+label(ch);
        const more=document.createElement('button'); more.className='btn sm gold'; more.textContent='다음 글자';
        more.onclick=()=>{round++;next();}; result.append(' ',more); more.focus();
      };
      choices.append(btn);
    });
  }
  next();
})();

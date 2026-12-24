// 두 그릇을 차리는 밤. 틀려도 물건을 잃거나 제한 시간에 쫓기지 않는다.
(() => {
  const G=()=>window.GAME_API;
  function panel(title,body,bind){
    return new Promise(resolve=>{
      const g=G(),m=g.modal(`<section class="knCard"><small>달빛 장터　✦　깨비와 함께</small>
        <h2>${title}</h2>${body}<button class="knBack">나중에 할래</button></section>`,'knGame');
      const finish=ok=>{g.closeModal(m);resolve(ok)};
      m.querySelector('.knBack').onclick=()=>finish(false);
      bind(m,()=>finish(true));
    });
  }
  function grain(i){
    let seed=9193;
    const r=()=>((seed=seed*16807%2147483647)/2147483647);
    let grains='';
    for(let k=0;k<48;k++){
      const a=r()*6.28,d=29*Math.sqrt(r());
      grains+=`<g transform="translate(${50+d*Math.cos(a)} ${34+d*.54*Math.sin(a)}) rotate(${r()*360})">${[
        '<ellipse rx="6.8" ry="3.2" stroke="#e0c498" fill="#fff5dc"/>',
        '<path d="M-6 5L-1-7Q1-8 7 4Z" stroke="#432331" fill="#884634"/><path d="M-1-6L6 4L-1 2" fill="#e39d60"/>',
        '<circle r="5.2" stroke="#a45427" fill="#ffbd53"/><path d="M-3 1Q0-3 2 0" fill="none" stroke="#83441e"/>'
      ][i]}</g>`;
    }
    return `<svg viewBox="0 0 100 85" aria-hidden="true"><path d="M9 37Q11 75 44 77H56Q90 75 91 37" fill="#468897"/><ellipse cx="50" cy="36" rx="40" ry="22" stroke="#a6ffe5" stroke-width="3" fill="#27476c"/>${grains}<path d="M16 53Q50 75 84 53" fill="none" stroke="#ffdd8b" stroke-width="3"/></svg>`;
  }
  function pick(){
    return panel('묵에 쓸 메밀을 찾아봐',`<p role="status">갈색 옷에 뾰족한 모서리가 세 개야.</p>
      <div class="knPads">${[0,1,2].map(i=>`<button aria-label="${i+1}번 그릇">${grain(i)}<b>?</b></button>`).join('')}</div>`,(m,done)=>{
      m.querySelectorAll('.knPads button').forEach((b,i)=>b.onclick=()=>{
        b.querySelector('b').textContent=['쌀','메밀','콩'][i];
        m.querySelector('p').textContent=['길쭉한 흰 쌀이야. 세모를 찾아봐!','정답! 메밀을 곱게 갈아 가루를 받았어.','동글동글한 노란 콩이네. 두부를 만들 때 써.'][i];
        if(i===1){b.classList.add('lit');m.querySelectorAll('button').forEach(n=>n.disabled=true);G().wait(1050).then(done)}
      });
    });
  }
  function cook(){
    return panel('두 그릇만큼 천천히',`<p role="status">솥 안을 빙빙 젓거나 솥을 여섯 번 눌러 봐.</p>
      <button class="knPot" aria-label="묵 젓기"><svg viewBox="0 0 300 166" aria-hidden="true">
      <path d="M34 68Q25 151 131 151H169Q275 151 266 68" fill="#455377" stroke="#121c35" stroke-width="9"/>
      <ellipse cx="150" cy="68" rx="132" ry="60" fill="#15213b" stroke="#879ab8" stroke-width="8"/>
      <ellipse class="knSoup" cx="150" cy="70" rx="118" ry="46" fill="#f5d09d"/>
      <g fill="none" stroke="#fff1c8" stroke-linecap="round" stroke-width="4"><path d="M52 65Q70 35 168 34M170 105Q241 100 247 76M92 86Q66 63 132 54"/><circle cx="192" cy="58" r="7"/><circle cx="79" cy="78" r="5"/></g>
      <g class="knSpoon"><path d="M135 72L181-4L199 1L161 78Q144 86 135 72" stroke="#9e4739" stroke-width="5" fill="#ef9454"/></g></svg></button>
      <div class="knBar"><i></i></div>`,(m,done)=>{
      let n=0,prev=null,moved=false;
      const pot=m.querySelector('.knPot'),msg=m.querySelector('p');
      function stir(amt){
        if(n>=6)return;
        n=Math.min(6,n+amt);
        m.querySelector('.knBar i').style.width=n/6*100+'%';
        m.querySelector('.knSpoon').style.transform='translate('+Math.sin(n*2.14)*52+'px,'+Math.cos(n*2.14)*19+'px)';
        m.querySelector('.knSoup').style.fill='hsl(26 52% '+(80-4*n)+'%)';
        if(n>=3)msg.textContent='벌써 고소한 냄새가 나! 조금만 더 저어 줘.';
        if(n>=6){
          msg.textContent='반짝반짝 윤이 나는 메밀묵 완성!';
          m.querySelector('.knBack').disabled=true;
          G().wait(1000).then(done);
        }
      }
      function angle(e){
        const r=pot.getBoundingClientRect();
        return Math.atan2((e.clientY-r.top)/r.height-.45,(e.clientX-r.left)/r.width-.5);
      }
      pot.onpointerdown=e=>{pot.setPointerCapture(e.pointerId);prev=angle(e);moved=false};
      pot.onpointermove=e=>{
        if(prev==null)return;
        const a=angle(e),delta=Math.abs(Math.atan2(Math.sin(a-prev),Math.cos(a-prev)));
        if(delta>.038){moved=true;stir(Math.min(.44,delta*.51));prev=a}
      };
      pot.onpointercancel=pot.onpointerup=()=>{prev=null};
      pot.onclick=e=>{if(!moved||!e.detail)stir(1)};
    });
  }
  window.NIGHT_GAMES={pick,cook};
})();

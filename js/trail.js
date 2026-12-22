// 탐험용 조작판. 월드 좌표의 +Z는 화면 아래쪽이다.
(() => {
  const {E}=ENGINE;
  const hud=document.getElementById('hud');
  hud.insertAdjacentHTML('beforeend',`
    <div id="heading" hidden><i>➤</i><span></span></div>
    <div id="stick" role="group" aria-label="이동 방향. 살짝 밀면 걷고 끝까지 밀면 달려요.">
    <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M43 16l7-8 7 8M43 84l7 8 7-8M16 43l-8 7 8 7M84 43l8 7-8 7"/></svg><b></b></div>`);
  const pad=document.getElementById('stick'),knob=pad.querySelector('b');
  const arrow=document.getElementById('heading'),direction=arrow.querySelector('i'),distance=arrow.querySelector('span');
  const home=document.getElementById('hDoor');
  let pointer=null;
  function end(){
    if(pointer===null)return;
    E.stick=null;pointer=null;pad.classList.remove('using');knob.style.transform='';
  }
  function move(e){
    if(pointer!==e.pointerId)return;
    const b=pad.getBoundingClientRect(),r=b.width*.34;
    let x=(e.clientX-b.left-b.width/2)/r,z=(e.clientY-b.top-b.height/2)/r;
    const length=Math.hypot(x,z),scale=Math.max(1,length);
    x/=scale;z/=scale;
    knob.style.transform='translate('+x*r+'px,'+z*r+'px)';
    E.stick={x,z,power:Math.min(1,Math.max(0,(length-.12)/.88))};
  }
  pad.onpointerdown=e=>{
    if(pointer!==null||E.frozen||e.button!==0)return;
    e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);
    E.target=null;pad.classList.add('using');move(e);
  };
  pad.onpointermove=move;
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===pointer)end()};
  for(const event of ['blur','pagehide','resize'])addEventListener(event,end);
  document.addEventListener('visibilitychange',end);
  E.sceneHooks.push(end);
  E.ticks.push(()=>{
    const off=E.frozen||!document.getElementById('ov').hidden||hud.hidden||E.camLook;
    if(off)end();
    pad.hidden=!!off;
    const goal=E.target?.guide?E.target:null,next=goal?.route?.[0];
    home.hidden=!E.house||!!off;
    if((home.getAttribute('aria-pressed')==='true')!==!!goal){
      home.setAttribute('aria-pressed',String(!!goal));
      home.querySelector('span').textContent=goal?'멈춤':'우리 집';
      home.title=goal?'집으로 걷기 멈추기':'우리 집 앞까지 걷기';
    }
    const aim=goal?[goal.x,goal.z]:E.mark,p=E.hero.position;
    if(off||!aim){arrow.hidden=true;return}
    const x=aim[0]-p.x,z=aim[1]-p.z,d=Math.hypot(x,z);
    arrow.hidden=d<4||!!(E.house&&!goal&&Math.hypot(E.house.position.x-p.x,E.house.position.z+3-p.z)<4);
    if(!arrow.hidden){
      direction.style.transform='rotate('+Math.atan2(next?next.z-p.z:z,next?next.x-p.x:x)+'rad)';
      const label=(goal?'집 ':'')+Math.round(d)+' m';
      if(distance.textContent!==label)distance.textContent=label;
    }
  });
})();

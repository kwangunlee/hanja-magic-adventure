// 탐험용 조작판. 이동과 시점 입력은 서로 다른 손가락을 추적한다.
(() => {
  const {E}=ENGINE;
  const hud=document.getElementById('hud');
  hud.insertAdjacentHTML('beforeend',`
    <div id="compass" aria-hidden="true"><svg viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="21.5"/><path d="M24 1v5M24 42v5M1 24h5M42 24h5"/>
    <g><path d="M24 7L32 27L24 23L16 27Z" fill="#ffcf64"/><path d="M24 41L32 27L24 23L16 27Z" fill="#fff5d7"/></g></svg>
    <span>끌어 보기</span></div>
    <div id="heading" hidden><i>➤</i><span></span></div>
    <div id="stick" role="group" aria-label="이동 방향. 살짝 밀면 걷고 멀리 밀고 있으면 달려요.">
    <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M43 16l7-8 7 8M43 84l7 8 7-8M16 43l-8 7 8 7M84 43l8 7-8 7"/></svg><b></b></div>`);
  const compass=document.getElementById('compass'),needle=compass.querySelector('g'),hint=compass.querySelector('span');
  const pad=document.getElementById('stick'),knob=pad.querySelector('b');
  const arrow=document.getElementById('heading'),direction=arrow.querySelector('i'),distance=arrow.querySelector('span');
  const home=document.getElementById('hDoor'),exit=document.getElementById('hExit');
  const canvas=document.getElementById('gl'),zoom=document.getElementById('hZoom');
  const view=E.view,hands=new Map();
  const enabled=()=>ENGINE.mode==='explore'&&!E.frozen&&!E.camLook&&!E.focus&&!hud.hidden&&document.getElementById('ov').hidden;
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const fixedSize=()=>E.area?.id==='arcade';
  const changed=()=>!!(view.pitch||view.yaw||view.zoom!==1);
  function updateZoom(){
    zoom.hidden=fixedSize();
    const active=changed();
    zoom.setAttribute('aria-pressed',String(active));
    zoom.querySelector('span').textContent=active?'기본':'가까이';
    zoom.title=active?'기본 시점으로 돌아가기 (C)':'가까이 보기 (C) · 두 손가락이나 휠로 거리 조절';
  }
  function pinchDistance(){
    const [a,b]=hands.values();
    return Math.max(16,Math.hypot(a.x-b.x,a.y-b.y));
  }
  function setZoom(value){view.zoom=clamp(value,.5,1.65);updateZoom()}
  for(const type of ['gesturestart','gesturechange','touchmove'])canvas.addEventListener(type,e=>{
    if(fixedSize()&&(!e.touches||e.touches.length>1))e.preventDefault();
  },{passive:false});
  zoom.onclick=()=>{
    if(!enabled()||fixedSize())return;
    const reset=changed();
    view.yaw=view.pitch=0;
    setZoom(reset?1:.57);
  };
  canvas.addEventListener('wheel',e=>{
    if(!enabled())return;
    e.preventDefault();
    if(fixedSize())return;
    const steps=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    setZoom(view.zoom*Math.exp(clamp(steps,-240,240)*.0014));
  },{passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if(!enabled()||e.button!==0||hands.size>=2)return;
    const x=e.clientX,y=e.clientY;
    hands.set(e.pointerId,{x,y,drag:false,turn:x<=innerWidth*.52||e.pointerType==='mouse'});
    canvas.setPointerCapture(e.pointerId);
    // 두 손에서 한 손으로 바뀔 때 누른 위치로 걷거나 회전하지 않는다.
    if(hands.size===2)for(const h of hands.values()){h.drag=true;h.turn=false}
  });
  canvas.addEventListener('pointermove',e=>{
    const h=hands.get(e.pointerId);
    if(!h||!enabled())return;
    const dx=e.clientX-h.x,dy=e.clientY-h.y;
    if(!h.drag&&Math.hypot(dx,dy)<7)return;
    const pinch=!fixedSize()&&hands.size===2?pinchDistance():0;
    h.x=e.clientX;h.y=e.clientY;h.drag=true;
    if(pinch)setZoom(view.zoom*pinch/pinchDistance());
    else if(h.turn){
      view.yaw-=dx*3.9/Math.max(innerWidth,520);
      view.pitch=clamp(view.pitch+dy*1.3/innerHeight,-.27,.44);
      updateZoom();
    }
  });
  function release(e){
    const h=hands.get(e.pointerId);
    hands.delete(e.pointerId);
    if(e.type==='pointerup'&&h&&!h.drag&&Math.hypot(h.x-e.clientX,h.y-e.clientY)<7&&enabled())ENGINE.tapGround(e);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release);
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
    if(E.heroPose==='lie')E.onStand();
    E.target=null;pad.classList.add('using');move(e);
  };
  pad.onpointermove=move;
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===pointer)end()};
  function clear(){hands.clear();end()}
  for(const event of ['blur','pagehide','resize'])addEventListener(event,clear);
  document.addEventListener('visibilitychange',clear);
  E.sceneHooks.push(()=>{clear();updateZoom()});
  E.ticks.push(()=>{
    const off=E.frozen||!document.getElementById('ov').hidden||hud.hidden||E.camLook;
    if(off)clear();
    pad.hidden=compass.hidden=!!off;
    if(changed()!==(zoom.getAttribute('aria-pressed')==='true'))updateZoom();
    if(!off){
      needle.setAttribute('transform','rotate('+(view.angle*180/Math.PI)+' 24 24)');
      const label=!fixedSize()&&hands.size===2?Math.round(100/view.zoom)+'%':changed()?'시점':'끌어 보기';
      if(hint.textContent!==label)hint.textContent=label;
    }
    const goal=E.target?.guide?E.target:null,next=goal?.route?.[0];
    home.hidden=!E.house||!!off;
    exit.hidden=!E.exitSpot||!!off||!!E.focus;
    if((home.getAttribute('aria-pressed')==='true')!==!!goal){
      home.setAttribute('aria-pressed',String(!!goal));
      home.querySelector('span').textContent=goal?'멈춤':'우리 집';
      home.title=goal?'길 안내 멈추기':'우리 집 앞까지 걷기';
    }
    const aim=goal?[goal.x,goal.z]:E.mark,p=E.hero.position;
    if(off||!aim){arrow.hidden=true;return}
    const x=aim[0]-p.x,z=aim[1]-p.z,d=Math.hypot(x,z);
    arrow.hidden=d<4||!!(E.house&&!goal&&Math.hypot(E.house.position.x-p.x,E.house.position.z+3-p.z)<4);
    if(!arrow.hidden){
      direction.style.transform='rotate('+(Math.atan2(next?next.z-p.z:z,next?next.x-p.x:x)+view.angle)+'rad)';
      const destination=goal?.label || (goal && !goal.ent ? '집' : '');
      const label=(destination ? destination+' ' : '')+Math.round(d)+' m';
      if(distance.textContent!==label)distance.textContent=label;
    }
  });
})();

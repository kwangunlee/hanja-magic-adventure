// 불씨의 달빛 배달 · 빵집 앞에서 첫 편지를 발견한다.
(() => {
  const E=ENGINE.E,T=THREE,G=()=>window.GAME_API;
  const hud=document.getElementById('hud'),overlay=document.getElementById('ov');
  const waiting=s=>{
    const d=s.bulssiBakery?.delivery;
    return BAKERY.unlocked(s)&&!d?.done&&!d?.step;
  };
  const spots=s=>waiting(s)?[{type:'bulssiPost',id:'bulssiPost',x:7.55,z:-3.94,
    free:false,r:1.52,label:'불씨와 편지 열기'}]:[];
  GAME_PACKS.push({id:'moonPost',version:1,extend:{gp:{spots}}});

  // 지도와 거리에서 같은 봉투와 밀랍 인장이 보이도록 한 번만 그린다.
  function drawLetter(g){
    g.lineJoin='round';g.lineWidth=5;g.strokeStyle='#6b3021';
    const face=g.createLinearGradient(0,-34,0,34);
    face.addColorStop(0,'#ffffdf');face.addColorStop(1,'#ffbd52');
    g.fillStyle=face;g.beginPath();
    if(g.roundRect)g.roundRect(-49,-33,98,66,7);
    else g.rect(-49,-33,98,66);
    g.fill();g.stroke();
    g.lineWidth=3.5;g.strokeStyle='#b16c38';
    g.beginPath();g.moveTo(-46,29);g.lineTo(0,-6);g.lineTo(46,29);g.stroke();
    g.fillStyle='#fff7d4';g.beginPath();g.moveTo(-47,-29);
    g.lineTo(0,9);g.lineTo(47,-29);g.fill();g.stroke();
    g.fillStyle='#e44b35';g.strokeStyle='#84291b';g.lineWidth=3;
    g.beginPath();g.arc(0,7,13,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle='#ffed81';g.beginPath();
    for(let i=0;i<8;i++){
      const r=i%2?3.3:9;
      g.lineTo(r*Math.sin(i*Math.PI/4),7-r*Math.cos(i*Math.PI/4));
    }
    g.closePath();g.fill();
  }
  function texture(paint){
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d');g.translate(128,128);g.scale(2,2);paint(g);
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
  }
  // 봉투 재질과 도형은 장면을 다시 불러올 때도 재사용한다.
  function makeMarker(){
    const group=new T.Group(),sparks=[];
    function sprite(tex,size){
      const o=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
      o.scale.setScalar(size);group.add(o);return o;
    }
    const glow=texture(g=>{
      const fill=g.createRadialGradient(0,0,0,0,0,64);
      fill.addColorStop(0,'#fffdda');fill.addColorStop(.45,'#ffb22c85');fill.addColorStop(1,'#ffc03500');
      g.fillStyle=fill;g.fillRect(-64,-64,128,128);
    });
    const halo=sprite(glow,2.65);
    const mail=sprite(texture(g=>{
      g.shadowColor='#ffe08c';g.shadowBlur=16;drawLetter(g);
    }),1.73);
    mail.renderOrder=4;
    const star=texture(g=>{
      g.fillStyle='#fffbd6';g.shadowColor='#ffb637';g.shadowBlur=15;
      g.beginPath();g.moveTo(0,-58);
      for(let i=0;i<4;i++){g.quadraticCurveTo(4,-4,45,0);g.rotate(Math.PI/2)}
      g.closePath();g.fill();
    });
    for(let i=0;i<7;i++)sparks.push(sprite(star,.4));
    const ring=new T.Mesh(new T.RingGeometry(.63,.7,48),new T.MeshBasicMaterial({
      color:0xffdb6b,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false
    }));
    ring.rotation.x=-Math.PI/2;ring.position.y=.106;group.add(ring);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function move(t){
      if(reduced.matches)t=1;
      mail.position.y=halo.position.y=1.43+.11*Math.sin(t*2.4);
      mail.material.rotation=.13+.06*Math.sin(t*1.8);
      ring.material.opacity=.62+.26*Math.cos(t*2.4);
      sparks.forEach((o,i)=>{
        const p=(t*.49+i*.43)%1;
        o.position.set((i%2?-1:1)*(.62+.31*Math.cos(t+i*5)),.38+2*p,.21*Math.sin(t+i));
        o.scale.setScalar(.37*Math.sin(p*Math.PI));
      });
    }
    return {group,move};
  }
  let marker,post,tip,delay=0,shown=0;
  function dismiss(){tip?.remove();tip=null}
  function ready(){
    return post&&E.S===G().S&&E.area.id==='gp'&&ENGINE.mode==='explore'&&
      !E.frozen&&!G().depth&&!E.heroPose&&!E.camLook&&!BAKERY.active&&overlay.hidden;
  }
  function guide(){
    if(!ready())return;
    dismiss();G().AU.play('click');
    E.target={x:post.x,z:post.z,ent:post,guide:true};
  }
  SPOT_FN.bulssiPost=async en=>{
    if(en!==post||!ready()||!waiting(E.S))return;
    dismiss();
    BAKERY.open(false,true);
  };
  function invite(){
    tip=document.createElement('aside');tip.className='postInvite';
    tip.innerHTML='<button type="button" class="postWalk"><img alt=""><span><b>불씨　·　달빛 배달</b>어? 빵집 앞에 우리 편지가 왔어!</span><strong>길 안내 ›</strong></button><button type="button" class="postLater" aria-label="나중에 보기">×</button>';
    tip.querySelector('img').src=ENGINE.portrait('bulssi','happy');
    tip.querySelector('.postWalk').onclick=guide;
    tip.querySelector('.postLater').onclick=dismiss;
    hud.append(tip);shown=0;
    E.S.flags.bulssiPostHint=1;G().notify('hMap');G().save();
  }
  E.sceneHooks.push((scene,area)=>{
    dismiss();delay=0;
    post=area.id==='gp'?E.ents.find(e=>e.data?.type==='bulssiPost'):null;
    if(!post)return;
    marker??=makeMarker();post.obj=marker.group;
    post.obj.position.set(post.x,0,post.z);scene.add(post.obj);marker.move(0);
  });
  E.ticks.push((dt,t)=>{
    if(!post||G().S!==E.S)return;
    const s=E.S;
    if(!waiting(s)){
      dismiss();ENGINE.removeEnt(post);post=null;return;
    }
    marker.move(t);
    if(s.flags.bulssiPostHint&&!tip)return;
    // 깨비의 첫 초대가 먼저 떠 있는 동안이나 대화·메뉴 중에는 시간을 세지 않는다.
    const later=NIGHT.unlocked(s)&&!s.kkaebiHint&&!s.kkaebiNight?.step;
    const ok=ready()&&!document.hidden&&!hud.hidden&&!later&&
      !hud.querySelector('.moonInvite,#quest[open]')&&!document.querySelector('.banner');
    if(tip){
      tip.hidden=!ok;
      if(ok&&(shown+=dt)>8)dismiss();
    }else if(ok&&(delay+=dt)>1.6)invite();
  });

  function mini(g,X,Z){
    if(!post)return;
    g.save();g.translate(X(post.x),Z(post.z)-7);g.scale(.19,.19);drawLetter(g);g.restore();
  }
  function attachMap(m,wrap,cv){
    if(!post||E.area.id!=='gp')return;
    const current=post;
    const pin=document.createElement('button');
    pin.type='button';pin.className='postPin';pin.setAttribute('aria-label','빵집 앞 편지까지 길 안내');
    const icon=document.createElement('canvas');icon.width=112;icon.height=80;
    const g=icon.getContext('2d');g.translate(56,40);drawLetter(g);
    const label=document.createElement('span');label.textContent='빵집 편지 ›';
    pin.append(icon,label);wrap.append(pin);
    const x=.5+post.x/E.area.w,y=.5+post.z/E.area.d;
    function place(){
      pin.style.left=cv.offsetLeft+cv.offsetWidth*x+'px';
      pin.style.top=cv.offsetTop+cv.offsetHeight*y+'px';
    }
    const observer=new ResizeObserver(place);observer.observe(wrap);observer.observe(cv);place();
    pin.onpointerdown=e=>e.stopPropagation();
    pin.onclick=()=>{
      if(post!==current)return;
      G().closeModal(m);guide();
    };
  }
  window.MoonPost={attachMap,mini};
})();

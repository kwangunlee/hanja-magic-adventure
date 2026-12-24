// 놀이마다 돌다리와 교실, 수집 등불에 같은 문양을 쓴다.
(() => {
  const T=THREE,M=MODELS,E=ENGINE.E;
  const colors=['#58edd9','#ffc962','#ff8563','#ffa7c9','#c2a8ff','#ff9966','#96dafa','#fa9c61'];
  const stamp=[
    '<path fill="#80f5cf" d="M9 22 29 11 46 20 26 32Z"/><path fill="#28adac" d="M9 22 26 32V51L9 41Z"/><path fill="#07627c" d="M26 32 46 20V39L26 51Z"/><path fill="#ffd57e" d="M26 32 43 23 57 31 40 41Z"/><path fill="#e87448" d="M26 32 40 41V56L26 48Z"/><path fill="#a84140" d="M40 41 57 31V46L40 56Z"/><path fill="#fff8ac" d="M19 17 29 11 37 15 27 22Z"/>',
    '<circle cx="32" cy="34" r="23" fill="#ad4e2b"/><circle cx="32" cy="30" r="22" fill="#ffb232"/><circle cx="32" cy="30" r="17" fill="#ffdf78"/><path fill="#713041" d="M24 22H40V38H24Z"/><path stroke="#fff5ab" stroke-width="4" fill="none" d="M14 25Q18 14 30 12"/>',
    '<path fill="#ff704c" d="M38 31Q59 28 59 14Q43 12 38 21Q32 14 29 8Q19 24 38 31M14 40Q23 57 39 52L33 41"/><path fill="#fff5d0" d="M43 20Q58 45 34 50Q17 54 8 38Q16 21 36 33Z"/><path fill="#ff6847" d="M17 30Q37 27 32 48L23 49Q26 39 17 30M39 28Q54 32 39 42Z"/><circle cx="16" cy="37" r="3"/><path fill="none" stroke="#58e7fa" d="M8 51Q15 56 22 55M45 48Q53 46 57 37"/>',
    '<ellipse cx="21" cy="23" rx="8" ry="20" transform="rotate(-15 21 23)" fill="#fff4df"/><ellipse cx="43" cy="23" rx="8" ry="20" transform="rotate(15 43 23)" fill="#fff4df"/><path stroke="#f59796" stroke-width="6" d="M18 11 22 25M46 11 42 25"/><ellipse cx="32" cy="39" rx="23" ry="17" fill="#fff4df"/><path stroke-width="5" d="M22 37V39M42 37V39"/><path fill="none" d="M28 43Q32 48 36 43"/><path stroke="#ff9798" stroke-width="4" d="M15 43H19M45 43H49"/>',
    '<path fill="#5ae5be" d="M32 53Q10 58 5 38Q29 32 32 53Q34 32 59 38Q54 58 32 53"/><path fill="#b584ff" d="M32 46Q10 39 10 16Q29 17 32 37Q35 17 54 16Q54 39 32 46Z"/><path fill="#fdadd9" d="M32 5Q55 26 32 47Q9 26 32 5Z"/><path fill="#ffe995" d="M32 22Q42 34 32 41Q22 34 32 22"/>',
    '<path fill="#c25346" d="M14 14Q32 34 50 14V50Q32 30 14 50Z"/><path fill="none" stroke="#ffda83" stroke-width="3" d="M14 15 35 37 51 17M14 47 34 26 52 48"/><ellipse cx="14" cy="32" rx="7" ry="20" fill="#fce3a9"/><ellipse cx="50" cy="32" rx="8" ry="20" fill="#ffd395"/><ellipse cx="51" cy="32" rx="5" ry="15" fill="#e08c4c"/><path stroke="#ffc75d" stroke-width="4" d="M23 46 56 6"/><circle cx="55" cy="7" r="4" fill="#ffe69a"/>',
    '<path fill="#ffdc6a" d="M32 4 40 22 60 25 45 39 49 58 32 48 15 58 19 39 4 25 24 22Z"/><path fill="#fff9b2" stroke="none" d="M32 9V33L10 26 25 25Z"/><path stroke-width="4" d="M25 32V34M39 32V34"/><path fill="none" d="M29 38Q32 41 35 38"/>',
    '<path fill="#b77549" d="M11 9 23 16Q32 12 41 16L53 9Q51 23 55 35Q54 57 32 57Q10 57 9 35Q13 23 11 9Z"/><circle fill="#fff0bc" cx="22" cy="29" r="11"/><circle fill="#fff0bc" cx="42" cy="29" r="11"/><circle cx="22" cy="29" r="5"/><circle cx="42" cy="29" r="5"/><path fill="#ffb439" d="M26 37H38L32 44Z"/><path stroke="#fff0bc" d="M24 47 27 50M40 47 37 50"/>',
    '<path fill="#fa9965" d="M9 34Q32 6 55 34L32 58Z"/><path fill="#ffe5a1" d="M22 28 32 11 42 28 32 39Z"/>',
    '<path fill="#a5e6ff" d="M32 4Q60 36 50 48Q33 67 15 48Q4 34 32 4Z"/><path fill="none" stroke="white" stroke-width="5" d="M19 35Q15 43 23 47"/>',
    '<path fill="#ffa2be" d="M32 20C13-6 1 21 11 33L32 55 53 33C64 14 45-4 32 20Z"/>',
    '<path fill="#ffe896" d="M41 6C10 0 0 46 27 55Q49 61 58 38Q19 51 41 6Z"/>'
  ];
  const symbol=(i,hidden=false)=>`<svg aria-hidden="true" class="mfIcon" viewBox="0 0 64 64" fill="#311d31" stroke="#452637" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3">${hidden?'<path fill="#d4b373" d="M32 9 41 24 56 32 41 40 32 55 23 40 8 32 23 24Z"/>':stamp[i]}</svg>`;
  const {sin,cos,PI}=Math;
  const tone=['#9bf7ef','#ffe195','#ffb18b','#ffc0c3','#e1adff','#ffc181','#9dceff','#ffc587'];
  const {put,SPH,BOX,TOR,CYL,GLOW}=M;
  function light(id,rank=1){
    const node=new T.Group(),c=tone[id],h=id%3===1?.42:.34;
    put(node,SPH(.29,c,GLOW(c,.54)),[0,0,0],[1,h/.29,1]);
    for(const v of [-1,1]){
      put(node,CYL(.185,.185,.08,'#7d3943'),[0,v*(h-.035),0]);
      put(node,CYL(.208,.208,.025,'#ffcd62',GLOW('#ffc472',.55)),[0,v*(h-.079),0]);
    }
    put(node,TOR(.091,.014,'#ffce67'),[0,h+.057,0]);
    put(node,CYL(.028,.061,.26,'#df493f'),[0,-h-.15,0]);
    put(node,SPH(.056,'#ffcc73'),[0,-h-.05,0]);
    // 문양은 양면에 새겨 돌아가는 등도 알아볼 수 있다.
    for(const side of [-1,1]){
      const face=put(node,new T.Group(),[0,0,.281*side],1,[0,side===1?0:PI,0]);
      const col=['#207f80','#ce6c2c','#ce503a','#d65372','#a04ea6','#b13c45','#295982','#8c4836'][id];
      if(id===1)put(face,TOR(.108,.039,col),[0,0,0]);
      else if(id===3||id===7){
        put(face,SPH(.116,col),[0,-.018,0],[1,.86,.18]);
        for(const k of [-1,1]){
          put(face,SPH(.04,col),[.062*k,.076,0],[1,id===3?2.1:1.2,.36],[0,0,-k*.31]);
          put(face,SPH(.016,'#fff3cd'),[.051*k,-.01,.023]);
        }
      }else for(let j=0;j<id+3;j++){
        const a=j*PI*2/(id+3);
        put(face,SPH(.038,col),[.082*sin(a),.082*cos(a),0],[.82,1.75,.43],[0,0,-a]);
      }
    }
    if(rank>1)for(const x of [-1,1]){
      put(node,CYL(.016,.03,.28,'#e79048'),[.108*x,-h-.09,0]);
      put(node,SPH(.046,'#ffe986',GLOW('#ffdb66',.7)),[.108*x,-h-.24,0]);
    }
    if(rank>2)put(node,TOR(.385,.013,'#ffda80',PI*2,GLOW('#ffc566',.7)),[0,0,-.06],[1,1.34,1]);
    return node;
  }
  let stage=null,live=null;
  function make(){
    const scene=new T.Scene();
    scene.fog=new T.Fog('#42365f',12,38);
    scene.add(new T.HemisphereLight('#e4f6ff','#ffcdbe',.86));
    put(scene,new T.DirectionalLight('#ffdf9d',1.12),[-5,6,4]);
    put(scene,new T.DirectionalLight('#95f8fc',1.22),[6,4,-7]);
    const {wishes,lights}=NIGHT_ART.pier(scene);
    const stones=[],wave=[],glints=[],rng=WORLD.rng(319);
    for(let i=0;i<7;i++){
      const b=put(scene,new T.Group(),[1.2*(i-3),-.87,0]);
      put(b,BOX(1.14,.56,1.61,'#392754'),[0,-.354,0]);
      put(b,BOX(1.18,.16,1.68,'#7092a6'),[0,-.08,0]);
      put(b,BOX(.96,.029,1.4,'#a9beb9'),[0,.009,0]);
      for(const side of [-1,1]){
        put(b,BOX(.07,.49,1.64,'#a47b5c'),[side*.42,-.24,0]);
        put(b,SPH(.039,'#ffd56a'),[side*.42,-.276,.836]);
      }
      put(b,BOX(.18,.18,.044,'#ffdf76',GLOW('#ffc552',.74)),[0,-.317,.823],1,[0,0,.785]);
      stones.push(b);
    }
    for(let j=0;j<38;j++){
      const x=(rng()-.5)*16;
      const c=j%4?'#50d8c8':'#ffda95';
      wave.push(put(scene,BOX(.36,.014,.045,c,GLOW(c,.27)),[x,-.574,rng()*5-2]));
    }
    for(let i=0;i<24;i++){
      const c=i%2?'#f8ae83':'#ffdd6b';
      glints.push(put(scene,SPH(.027,c,GLOW(c,1.1)),[0,0,0]));
    }
    const actor=M.build('kkaebi',{plain:true}),pal=M.build('ttori',{plain:true});
    actor.scale.setScalar(.94);pal.scale.setScalar(.83);
    pal.position.set(4.91,0,0);
    scene.add(actor,pal);
    const lanterns=colors.map((_,i)=>put(scene,light(i),[0,0,0],.75));
    return {scene,actor,pal,wave,glints,stones,lanterns,lights,wishes};
  }
  function begin(){
    if(live)return;
    if(!stage)stage=make();
    const before=E.camLook;
    live={before,x:-4.92,fraction:0,mood:0,burst:0,id:-1};
    E.camLook={scene:stage.scene,at:[0,3.04,0],from:[0,4.6,10],fov:38,follow(dt){
      const k=Math.max(1,1.7*innerHeight/innerWidth);
      this.at[1]=3.04*k;this.from[1]=4.6*k;this.from[2]=10*k;
      this.from[0]=Math.sin(performance.now()*.00035)*.21;
    }};
  }
  function end(){if(live){E.camLook=live.before;live=null}}
  function reset(id){
    Object.assign(live,{id,x:-4.86,fraction:0,mood:0,burst:0});
    stage.stones.forEach(b=>b.position.y=id<0?0:-.86);
  }
  function advance(part){
    if(!live)return;
    if(part>live.fraction)live.burst=1;
    live.fraction=Math.max(0,Math.min(part,1));
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  E.ticks.push((dt,t)=>{
    if(!live)return;
    const {actor,pal,wave,glints,lanterns,stones,lights,wishes}=stage;
    const a=live,k=a.fraction>=1?7:Math.floor(a.fraction*7);
    const menu=a.id<0,goal=menu?-4.9:a.fraction>=1?3.81:-4.8+1.2*k;
    const prev=a.x;
    const step=dt*(reduced?24:5.55);
    a.x+=Math.max(-step,Math.min(step,goal-prev));
    const moving=Math.abs(a.x-prev)>.0001,win=a.fraction===1&&!moving;
    a.burst=Math.max(0,a.burst-dt*1.36);
    const hop=moving?.23*Math.abs(sin((a.x+4.8)*PI/1.2)):win?.32*Math.max(0,sin(t*8)):0;
    actor.position.set(a.x,reduced?0:hop,0);actor.rotation.y=moving?Math.sign(a.x-prev)*1.38:win?1:.34;
    pal.position.y=!reduced&&(win||a.burst>.15)?.24*Math.max(0,sin(t*8+.5)):0;
    pal.rotation.y=win?-1:-.51;
    M.tick(actor,t,moving,{dt,speed:1.16,still:!moving,wave:win||menu});
    M.tick(pal,t,false,{dt,still:true,wave:win||a.burst>.3});
    stones.forEach((b,i)=>{
      // 되돌리기와 실수로 길이 짧아져도 깨비가 내려선 돌부터 가라앉힌다.
      const h=menu||i<k||b.position.x<=a.x+.54?0:-.85;
      b.position.y+=(h-b.position.y)*Math.min(1,dt*17);
    });
    lanterns.forEach((m,j)=>{
      m.visible=j===a.id||menu&&E.S.night?.yard?.won?.[j]>0;
      m.position.set(menu?(j-3.5)*1.13:Math.min(4.3,a.x+.79),menu?.92+.14*cos(j+t):1.17+.11*cos(2*t),-.12);
      m.rotation.y=sin(j+t)*.34;
    });
    glints.forEach((m,i)=>{
      const spread=(1-a.burst)*1.6;
      m.position.set(a.x+spread*sin(i*4),.55+spread*(1.4+sin(i*.6))-.4*spread*spread,.58+.5*cos(5*i));
      m.scale.setScalar(a.burst*1.56);
    });
    for(const [i,m] of wave.entries()){
      m.scale.x=1.3+.92*sin(t*2+i*3);
      m.position.y=-.574+.026*sin(t*2+i);
    }
    for(const {o,x,y,z} of wishes){o.position.set(x+.3*cos(y+t*.64),y+.19*sin(t+y),z);o.rotation.z=.19*sin(x+t)}
    lights.forEach((m,i)=>m.material.opacity=.52+.14*sin(i+t*2));
  });
  window.FESTIVAL={colors,symbol,light,begin,end,reset,advance};
})();

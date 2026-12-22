// 전투 애니메이션은 계산된 판정을 받아 연출한다. 저장 상태와 피해량을 바꾸지 않는다.
(() => {
  const T=THREE, M=MODELS, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const skip=/autotest/.test(location.search);
  const ink='#9e68ea',gold='#ffca51',white='#fffbe0';
  const palette={'火':'#ff7036','水':'#42caff','木':'#85d65c','風':'#74efcc','土':'#d99358','雷':'#bf96ff','山':'#e5bb77','光':gold};
  const color=element=>palette[element]||gold;
  const gem=M.geo('sparkGem',()=>new T.OctahedronGeometry(1,0));
  const hoop=M.geo('sparkHoop',()=>new T.TorusGeometry(1,.027,5,48));
  const shell=M.geo('sparkShell',()=>new T.SphereGeometry(1,16,10,-Math.PI*.45,Math.PI*.9));
  const surfaces=new Map();
  function add(parent,shape,c,alpha=1){
    const key=c+'-'+alpha;
    if(!surfaces.has(key))surfaces.set(key,new T.MeshBasicMaterial({
      color:c,transparent:alpha<1,opacity:alpha,side:T.DoubleSide,depthWrite:false,toneMapped:false
    }));
    const m=new T.Mesh(shape,surfaces.get(key));m.renderOrder=4;parent.add(m);
    return m;
  }
  function show(seconds,build){
    if(skip||ENGINE.mode!=='battle')return;
    const scene=ENGINE.BT.scene,root=new T.Group();
    scene.add(root);
    const update=build(root);
    update(0);
    ENGINE.tween(seconds,update).then(()=>scene.remove(root));
  }
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  // 공격자는 뒤꿈치에 무게를 싣고 예비동작, 내딛기, 맞닿기, 돌아오기를 순서대로 한다.
  async function strike(m,hero,big){
    const from=m.position.clone(),to=hero.position.clone(),u=m.userData;
    const gap=big?1.9:1.47;
    to.x+=gap;to.z-=.08;
    const duration=reduce?.16:.32;
    await ENGINE.tween(duration,k=>{
      const push=smooth((k-.32)/.68);
      const pull=Math.sin(Math.min(1,k/.37)*Math.PI);
      m.position.lerpVectors(from,to,push);
      m.position.x+=.24*pull;
      m.position.y+=(big?.53:.31)*Math.sin(Math.PI*push);
      u.strike=push-.45*pull;
    });
    // 판정 시점은 공격자가 가장 가까운 프레임이다.
    ENGINE.tween(reduce?.17:.36,k=>{
      const back=smooth((k-.11)/.89);
      m.position.lerpVectors(to,from,back);
      m.position.y+=.15*Math.sin(Math.PI*back);
      u.strike=1-back;
    });
  }
  function cast(hero,targets,element){
    const c=color(element);
    for(const target of targets){
      if(reduce)continue;
      const start=hero.position.clone(),end=target.position.clone();
      start.x+=.55;start.y+=1.09;end.y+=(target.userData.h||1.4)*target.scale.y*.54;
      show(.56,g=>{
        const wings=Array.from({length:15},(_,i)=>add(g,gem,i%3?c:white,.84));
        const seal=add(g,hoop,c,.88);seal.position.copy(start);seal.rotation.y=1.09;
        return k=>{
          seal.scale.setScalar(Math.max(.001,.64*Math.sin(k*Math.PI)));
          for(const [i,p] of wings.entries()){
            const t=smooth((k-.009*i)*1.09),spiral=t*8+i*2.4;
            const r=(1-i/16)*Math.sin(t*Math.PI);
            p.position.lerpVectors(start,end,t);
            p.position.y+=Math.sin(t*Math.PI)*.68+Math.sin(spiral)*.24*r;
            p.position.z+=Math.cos(spiral)*.31*r;
            p.rotation.z=.35-t*.88;
            p.scale.set(.25*r,.073*r,.067*r);
          }
        };
      });
    }
  }
  function impact(m,el,guard=false){
    if(skip)return;
    const c=guard?gold:el==='ink'?ink:color(el);
    const start=m.position.clone();
    start.y+=(m.userData.h||1.6)*m.scale.y*.53;
    if(guard){start.x+=.67;start.y+=.09}
    show(reduce?.19:.43,g=>{
      g.position.copy(start);
      const ring=add(g,hoop,c,.9);ring.rotation.y=guard?1.03:.24;
      const shield=guard&&add(g,shell,'#92e7ff',.32);
      const chips=Array.from({length:reduce?0:14},(_,i)=>add(g,gem,i%3?c:white,.89));
      return k=>{
        const grow=1-(1-k)**3;
        const weight=smooth((1-k)*4);
        ring.scale.setScalar((guard?.82:1.18)*grow*weight);
        if(shield){
          shield.scale.set(.52*weight,weight,weight);
          shield.rotation.y=1.57;
          ring.position.x=.24;
        }
        for(const [i,p] of chips.entries()){
          const a=i*2.4,dx=Math.cos(a),dy=Math.sin(a),r=(.7+(i*7%5)*.16)*grow,w=(1-k)*(.15+.12*(i%2));
          p.position.set(dx*r,dy*r+.49*k-.62*k*k,Math.sin(i*4)*grow*.61);
          p.rotation.z=a;p.scale.set(w,w*.29,w*.32);
        }
      };
    });
  }
  function react(m,guard=false){
    const u=m.userData;
    u.reaction={t:0,guard};
  }
  function pose(m,dt,t,foe){
    const u=m.userData,b=u.body;
    if(!b||!m.visible)return;
    const beat=Math.sin(t*2.6+u.phase),s=u.strike||0;
    const hit=u.reaction;
    let kick=0,brace=0;
    if(hit){
      hit.t+=dt;
      const k=Math.min(1,hit.t/.42),a=Math.sin(Math.PI*Math.sqrt(k))*(1-k)*1.55;
      if(hit.guard)brace=a;else kick=a;
      if(k===1)u.reaction=null;
    }
    // tick()에서 초기화된 관절에 합성해 연타 때도 위치가 누적되지 않는다.
    if(foe){
      b.rotation.x+=.045+.022*beat+.26*s-.34*kick;
      b.rotation.y+=.064*Math.sin(t*1.7+u.phase)+.11*kick;
      b.scale.y*=1+.08*s-.105*kick;
      b.scale.x*=1-.04*s+.071*kick;
      b.scale.z*=1-.04*s+.071*kick;
      if(u.id==='inkblob'){
        const pulse=.07*Math.sin(4*t+u.phase);
        b.scale.y*=1+pulse;b.scale.x*=1-pulse*.5;b.scale.z*=1-pulse*.5;
      }
    }else{
      const front=m===ENGINE.BT.party[0];
      b.rotation.x+=(front?.066:.032)-.24*kick+.09*brace;
      if(front){
        b.rotation.y-=.105+.04*beat;
        if(u.head)u.head.rotation.y+=.19;
        if(u.arms[0])u.arms[0].rotation.x-=.33+.77*brace;
        if(u.arms[1])u.arms[1].rotation.x-=.21+.99*brace;
        if(u.legs[0])u.legs[0].rotation.x-=.14;
        if(u.legs[1])u.legs[1].rotation.x+=.14;
      }
    }
    b.position.y+=.048*kick-.046*brace;
    b.rotation.z+=kick*(foe?-.105:.105);
  }
  window.BATTLE_ART={strike,cast,impact,react,pose};
})();

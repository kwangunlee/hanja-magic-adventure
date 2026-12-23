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
  // 같은 모양의 파편은 색과 변환만 바꿔 표적마다 한 번에 그린다.
  const dust=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.93,depthWrite:false,toneMapped:false});
  function show(seconds,build){
    if(skip||ENGINE.mode!=='battle')return;
    const scene=ENGINE.BT.scene,root=new T.Group();
    scene.add(root);
    const update=build(root);
    const shards=root.children.filter(p=>p.geometry===gem);
    const batch=shards.length?new T.InstancedMesh(gem,dust,shards.length):null;
    if(batch){
      batch.frustumCulled=false;batch.renderOrder=5;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      for(const [i,m] of shards.entries()){batch.setColorAt(i,m.material.color);root.remove(m)}
      root.add(batch);
    }
    const tick=k=>{
      update(k);
      if(!batch)return;
      for(const [i,m] of shards.entries()){m.updateMatrix();batch.setMatrixAt(i,m.matrix)}
      batch.instanceMatrix.needsUpdate=true;
    };
    tick(0);
    ENGINE.tween(seconds,tick).then(()=>{scene.remove(root);batch?.dispose()});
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
  // 정면에서 보이는 타격광과 바닥의 충격파를 분리한다. 재질과 도형은 전투마다 재사용한다.
  const wave=M.geo('impactRipple',()=>new T.RingGeometry(.91,1,56));
  const shieldRim=M.geo('wardBorder',()=>new T.TorusGeometry(1,.044,6,8));
  const ward=M.geo('wardPane',()=>new T.CircleGeometry(1,8));
  // 보조 주문은 대상의 발밑이나 몸 둘레에서 피어난다. 정지 효과만 안쪽으로 모인다.
  function rune(obj,kind){
    if(reduce)return;
    const heal=kind==='heal', lock=kind==='stop'||kind==='weak', guard=kind==='shield'||kind==='first';
    const c=heal?'#61ffbd':lock?'#d4aeff':guard?'#78ddff':gold;
    show(.78,g=>{
      g.position.copy(obj.position);
      const ring=add(g,guard?shieldRim:hoop,c,.86);
      const petals=Array.from({length:12},(_,i)=>add(g,gem,i%3?c:white));
      const glow=guard?add(g,shell,c,.22):null;
      return k=>{
        const v=Math.sin(Math.PI*k),r=lock?1.45-.95*k:.48+.44*v;
        ring.position.y=lock?1.35-k:.1+.55*k;
        ring.rotation.set(1.57,0,k);ring.scale.setScalar(r*Math.min(1,v*4));
        if(glow){glow.position.y=.84;glow.scale.setScalar(v*1.14);glow.rotation.y=k}
        petals.forEach((p,i)=>{
          const a=i*Math.PI/6+k*(lock?-1:1)*2.3;
          p.position.set(r*Math.cos(a),ring.position.y+(heal?1.25*k:lock?0:(i%2)*.38+k),r*Math.sin(a));
          p.scale.set(.07*v,(heal?.15:lock?.25:.22)*v,.07*v);
          p.rotation.set(0,-a,heal?.95:lock?Math.PI/2:0);
        });
      };
    });
  }
  // 띠와 입자들은 실제 3D 공간을 돈다. 물결의 마루와 회오리는 마당 높이를 기준으로 잡는다.
  function weave(hero,targets,h,duration,inks){
    if(reduce)return;
    const from=hero.position.clone();from.y+=.89;
    const end=targets.reduce((v,o)=>v.add(o.position),new T.Vector3()).multiplyScalar(1/targets.length);
    end.y+=.76;
    const wind=h.shape==='gale',sea=h.shape==='wave',flame=h.el==='火';
    const phase=h.key.charCodeAt(0)+.1*h.key.charCodeAt(1);
    show(duration,g=>{
      const hoops=Array.from({length:3},(_,i)=>add(g,hoop,inks[1+i%2],.68));
      const spray=Array.from({length:42},(_,i)=>add(g,gem,i%4?inks[1+i%2]:white));
      const mark=add(g,wave,inks[2],.7);
      return k=>{
        const t=smooth((k-.08)/.56),v=Math.sin(Math.PI*k),burst=smooth((k-.61)/.39);
        g.position.lerpVectors(from,end,t);
        mark.rotation.x=-Math.PI/2;mark.position.y=.06-g.position.y;
        mark.scale.setScalar(Math.max(.001,(.44+burst*3)*v));
        hoops.forEach((p,i)=>{
          const height=(i-1)*.52;
          p.position.set(wind?0:-.34*i,wind?height+.29:0,0);
          p.rotation.set(wind?1.39:sea?.24:i+k,wind?.08:1.07,i*.5);
          p.scale.setScalar(Math.max(.001,(wind?.6+.32*i:.85+.17*i)*v));
        });
        spray.forEach((p,i)=>{
          const u=i/spray.length,a=phase+u*33+k*(wind?12:6);
          const width=(.72+.28*Math.sin(i*8)+burst)*v;
          if(wind)p.position.set(Math.cos(a)*width*(.3+u),u*2.82-.51,Math.sin(a)*width*(.3+u));
          else p.position.set(-u*2.66*v,Math.cos(a)*width+(sea?.5:0),Math.sin(a)*width*(sea?1.7:1));
          p.rotation.set(a,u,flame?.3:-.24);
          p.scale.set((flame?.34:.14)*v,(sea?.109:.057)*v,.054*v);
        });
      };
    });
  }
  function impact(m,el,guard=false){
    if(skip)return;
    const c=guard?gold:el==='ink'?ink:color(el);
    const start=m.position.clone();
    start.y+=(m.userData.h||1.6)*m.scale.y*.53;
    if(guard){start.x+=.67;start.y+=.09}
    show(reduce?.19:.43,g=>{
      g.position.copy(start);
      const halo=add(g,guard?shieldRim:hoop,guard?'#82faff':c,.94);
      halo.rotation.y=guard?.83:.17;
      const disc=add(g,guard?ward:wave,guard?'#3089de':c,guard?.38:.44);
      disc.rotation.y=halo.rotation.y;
      const crest=guard&&add(g,shieldRim,gold,.94);
      const shield=guard&&add(g,shell,'#99eaff',.22);
      const floor=!reduce&&add(g,wave,guard?'#65f6ff':c,.66);
      const pieces=Array.from({length:reduce?0:16},(_,i)=>{
        const ray=add(g,gem,i%3?c:white,.97);
        const tip=add(g,gem,i%2?white:c,.88);
        return {ray,tip,a:Math.PI*2*i/16+.11*Math.sin(i*41)};
      });
      const star=Array.from({length:reduce?0:4},(_,i)=>add(g,gem,i%2?c:white,.94));
      return k=>{
        const grow=1-(1-k)**3, weight=smooth((1-k)*3);
        // 명중 직후 잠깐 유지한 뒤 테두리 두께만 줄인다.
        const r=(guard?.92:1.28)*(.18+.82*grow);
        halo.scale.setScalar(r*weight);
        disc.scale.setScalar(r*(guard?.98:.75)*weight);
        if(floor){
          floor.rotation.x=-Math.PI/2;
          floor.position.y=.062-start.y;
          floor.scale.setScalar((.22+grow*1.89)*weight);
        }
        if(shield){
          crest.rotation.y=halo.rotation.y;crest.rotation.z=Math.PI/8;
          crest.position.set(.04,0,.04);crest.scale.setScalar(r*.81*weight);
          shield.scale.set(.57*r,r,r).multiplyScalar(weight);
          shield.rotation.y=1.57;
        }
        const fire=1-smooth((k-.11)/.51);
        for(const [i,s] of star.entries()){
          s.position.set(guard?.34:-.42,.04,guard?.47:.63);
          s.rotation.z=i*Math.PI/4+.19;
          s.scale.set((i%2?.5:.84)*fire,.081*fire,.047*fire);
        }
        for(const [i,{ray,tip,a}] of pieces.entries()){
          const dx=Math.cos(a),dy=Math.sin(a),far=(.98+(i*7%5)*.22)*(guard?.84:1);
          const d=.26+far*grow,q=.04+.05*(i%3),span=(i%2?.29:.61)*fire;
          ray.position.set(dx*(d-span*.59),dy*(d-span*.59),.39);
          ray.rotation.z=a;ray.scale.set(span,q*.46*fire,.035*fire);
          tip.position.set(dx*d,dy*d+.6*k-.91*k*k,.28+Math.sin(i*4)*grow*.63);
          tip.rotation.z=a+3*k;tip.scale.set(q,q*.44,.034).multiplyScalar(weight);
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
      // 충돌 자세를 55ms 유지하고 부드럽게 되돌아온다. 피해 판정과 전투 시계는 계속 흐른다.
      const k=Math.min(1,hit.t/.42);
      const a=reduce?.12*(1-k):smooth(hit.t/.045)*(1-smooth((hit.t-.1)/.32));
      if(hit.guard)brace=a;else kick=a;
      if(k===1)u.reaction=null;
    }
    // tick()에서 초기화된 관절에 합성해 연타 때도 위치가 누적되지 않는다.
    if(foe){
      b.position.x=.21*kick;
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
      if(front)b.position.x=-.16*kick-.058*brace;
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
  // 판정 구간과 안내 고리가 같은 시계를 쓴다. 중앙을 지날 때 완벽 방어가 된다.
  const guardWindow={early:.55,open:.76,center:.905,close:1.05,end:1.15};
  function guardGrade(k){
    const w=guardWindow;
    return k>w.open&&k<w.close?'perfect':k>w.early&&k<=w.end?'good':'miss';
  }
  function guardCue(el,duration){
    const w=guardWindow;
    const frame=(t,size,opacity)=>({offset:t/w.end,transform:'translate(-50%,-50%) scale('+(reduce?1.08:size)+')',opacity});
    return el.querySelector('.ring').animate([frame(0,2.14,.33),frame(w.early,1.54,.7),
      frame(w.open,1.2,1),frame(w.center,1,1),frame(w.close,.8,1),frame(w.end,.66,.28)],
      {duration:duration*w.end,easing:'linear',fill:'forwards'});
  }
  window.BATTLE_ART={strike,cast,weave,rune,impact,react,pose,guardGrade,guardCue};
})();

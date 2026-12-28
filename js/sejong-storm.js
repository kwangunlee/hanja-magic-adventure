// 먹구름 단장 · 네 날씨의 예고와 3D 효과. 공격 판정은 battle-pace.js와 game.js에서 한다.
(() => {
  const T=THREE,M=MODELS,PI=Math.PI,tau=2*PI,quiet=LAKE_ART.reduce;
  const crystal=M.geo('sj-prism',()=>new T.OctahedronGeometry(1,0));
  const materials=new Map();
  function light(tint,opacity=1){
    const key=tint+':'+opacity;
    if(!materials.has(key))materials.set(key,new T.MeshBasicMaterial({
      color:tint,side:T.DoubleSide,transparent:opacity<1,opacity,toneMapped:false,depthWrite:false
    }));
    return materials.get(key);
  }
  const jewel=(p,geometry,col,a=1)=>{
    const m=new T.Mesh(geometry,light(col,a));m.renderOrder=4;p.add(m);return m;
  };
  const hoop=(p,c,r,thick,a=1,span=1)=>jewel(p,
    M.geo('sj-wheel-'+[r,thick,span].join('-'),()=>new T.TorusGeometry(r,thick,5,64,tau*span)),c,a);
  // 색마다 한 번만 만드는 빛 번짐. 바닥/갓의 반사광과 타격의 중심광을 공유한다.
  let gleam;
  const glowMats=new Map();
  function glint(p,col,x,y,z,w,h,opacity){
    if(!gleam){
      const cv=document.createElement('canvas');cv.width=cv.height=96;
      const ctx=cv.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
      for(const [f,v] of [[0,1],[.19,.69],[.46,.26],[1,0]])g.addColorStop(f,'rgba(255,255,255,'+v+')');
      ctx.fillStyle=g;ctx.fillRect(0,0,96,96);gleam=new T.CanvasTexture(cv);
    }
    const key=col+':'+opacity;
    if(!glowMats.has(key))glowMats.set(key,new T.SpriteMaterial({
      map:gleam,color:col,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity,toneMapped:false
    }));
    const o=new T.Sprite(glowMats.get(key));
    o.scale.set(w,h,1);o.position.set(x,y,z);o.renderOrder=3;p.add(o);return o;
  }
  function aura(e){
    const scene=ENGINE.BT.scene;
    const root=LAKE_ART.group(scene),seal=LAKE_ART.group(root),crown=LAKE_ART.group(root);
    const ink='#242658',honey='#ffdc83';
    seal.rotation.x=-PI/2;
    const rim=hoop(seal,honey,1.57,.023);
    const wash=jewel(seal,M.geo('sj-dew',()=>new T.RingGeometry(.55,1.53,64)),ink,.35);
    hoop(seal,'#fff4bc',1.28,.016,.81);
    const arcs=[],embers=[];
    for(let i=0;i<4;i++){
      const a=hoop(crown,honey,1.39,.037,.9,.207);
      a.rotation.z=i*PI/2;arcs.push(a);
      const m=jewel(crown,crystal,honey);
      m.position.set(1.39*Math.cos(a.rotation.z),1.39*Math.sin(a.rotation.z),0);
      m.scale.set(.092,.19,.06);m.rotation.z=PI/2+a.rotation.z;
    }
    for(let i=0;i<12;i++){
      const m=jewel(seal,crystal,honey);
      const a=tau*i/12;m.position.set(1.41*Math.cos(a),1.41*Math.sin(a),0);
      m.scale.set(.044,.12,.05);m.rotation.z=a+PI/2;
    }
    for(let i=0;i<9;i++)embers.push(jewel(root,crystal,honey,.85));
    const back=LAKE_ART.group(root,0,1.68,-.64);
    const prior=scene.userData.sjAnimate;
    scene.userData.sjAnimate=t=>{
      prior?.(t);
      root.visible=e.hp>0;
      if(!root.visible)return;
      if(quiet)t=1.2;
      root.position.set(e.obj.position.x,.06,e.obj.position.z);
      crown.position.set(.11,1.77,-.77);
      crown.rotation.set(-.19,.04,t*(e.charging?.98:.21));
      crown.visible=!e.stun&&!e.dispelled;
      back.scale.setScalar(e.charging?1.12+.06*Math.sin(t*4):.94);
      back.visible=!e.stun;

      crown.scale.setScalar(e.charging?1.08+.036*Math.sin(t*5):.94);
      seal.rotation.z=-.28*t;
      embers.forEach((m,i)=>{
        const a=t*.94+tau*i/9,y=(i*.784+t*(e.charging?1.64:.82))%2.6;
        m.position.set(1.48*Math.cos(a),y,1.36*Math.sin(a));
        const size=Math.sin(PI*y/2.6)*(e.charging?.097:.05);
        m.scale.set(size,size*1.9,size);m.rotation.z=.23*Math.sin(a);
      });
    };
    return col=>{
      const gem=e.obj.userData.jade;
      gem.material=light(col);
      gem.clear();glint(gem,col,0,0,.035,.65,.65,.88);
      back.clear();glint(back,col,0,0,0,5.4,4.7,.68);
      for(const o of arcs)o.material=light(col,.88);
      for(const o of embers)o.material=light(col,.85);
      rim.material=light(col);wash.material=light(col,.24);
    };
  }
  function forecast(e,s){
    const f=e.forecast;
    e.sjGlow??=aura(e);e.sjGlow(f.tint);
    const weak=s.learned.includes(f.weak);
    const badge=e.bar.querySelector('.el');
    badge.textContent=e.el;badge.style.background=DATA.EL_COL[e.el];
    const paper=e.bar.querySelector('.sjThreat')||document.createElement('div');
    paper.className='sjThreat';
    paper.style.setProperty('--sky',f.tint);
    e.bar.appendChild(paper);
    const hint=e.weather==='hard'?f.read:f.weak+' · '+f.read;
    e.sjClue=!weak?'원에 맞춰 막기':s.deck.includes(f.weak)?hint+' 사용':f.weak+'로 교체 · 꾹';
    refreshForecast(e);
  }
  function refreshForecast(e){
    if(!e.forecast)return;
    const card=e.bar.querySelector('.sjThreat'),f=e.forecast;
    card.classList.toggle('surge',!!e.charging&&!e.stun);
    const verdict=e.stun?'공격 멈춤':e.dispelled?'약점 적중 · 위력 감소':e.sjClue;
    const marker=e.charging?'강타! ':'';
    card.innerHTML=`<strong>${marker}${f.name}</strong><span>${verdict}</span>
      <small>다음 ${f.next}　${e.hp}/${e.max}</small>`;
  }
  function shards(e,col){
    if(quiet)return;
    const scene=ENGINE.BT.scene,p=LAKE_ART.group(scene,e.obj.position.x,1.41,e.obj.position.z);
    const ring=hoop(p,col,.77,.036,.85);
    const flash=glint(p,col,0,.1,1.32,1,1,.85);
    const echo=hoop(p,'#fff1ba',.81,.018,.76);
    echo.rotation.set(.92,-.24,0);
    const parts=Array.from({length:16},(_,i)=>jewel(p,crystal,i%2?'#ffe6a8':col));
    ENGINE.tween(.48,k=>{
      const r=1.01+1.4*k;
      flash.scale.set(4.8*(1-k),2.1*(1-k),1);
      ring.scale.setScalar(1+k*1.58);ring.visible=k<.54;
      echo.scale.setScalar(.55+k*2.3);echo.visible=k<.78;
      parts.forEach((m,i)=>{
        const a=i*2.3999;
        m.position.set(r*Math.cos(a),.7*r*Math.sin(a)+1.9*k-2.1*k*k,Math.sin(3*a)*k*1.73);
        m.rotation.set(k*6.2,i+k*5.5,a);m.scale.set(.087*(1-k),.27*(1-k),.11*(1-k));
      });
    }).then(()=>scene.remove(p));
  }
  function parry(e){
    e.sjGlow?.('#8effde');GAME_API.AU.play('buff');
    BATTLE_ART.rune(ENGINE.BT.party[0],'shield');
  }
  // 너비가 변하는 물마루와 회오리 띠. 한 번 만든 곡면을 모든 턴에서 재사용한다.
  function ribbon(key,point){
    return M.geo('sj-ribbon-'+key,()=>{
      const pos=[],ix=[];
      for(let i=0;i<=56;i++){
        for(const edge of [-1,1])pos.push(...point(i/56,edge));
        const j=2*i;
        if(i)ix.push(j-2,j-1,j,j,j-1,j+1);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      return g.setIndex(ix);
    });
  }
  function breaker(parent){
    const p=LAKE_ART.group(parent);
    const crest=ribbon('swell',(t,edge)=>{
      const a=-PI*.6+1.61*PI*t,r=.81-.49*t;
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      return edge===1?[x,y,0]:[x+1.62*(1-t)**2,y-2.24*t*(1-t),0];
    });
    const froth=ribbon('froth',(t,edge)=>{
      const a=-PI*.6+1.61*PI*t,r=.81-.49*t+edge*.049*Math.sin(PI*t);
      return [Math.cos(a)*r,Math.sin(a)*r,.018];
    });
    for(let i=0;i<5;i++){
      const curl=LAKE_ART.group(p,.27*Math.cos(1.7*i),.58,.43*(i-2));
      curl.scale.setScalar(.88+.18*Math.cos(i*2.6));
      jewel(curl,crest,['#1246a1','#197ccc','#12bbec','#43dcfc','#48cfff'][i],.81);
      jewel(curl,froth,'#efffff',.96);
    }
    return p;
  }
  function vortex(parent,c){
    const p=LAKE_ART.group(parent);
    const helix=ribbon('twister',(t,edge)=>{
      const a=2.12*tau*t,r=.13+.83*t**1.4,w=edge*.128*Math.sin(t*PI);
      return [r*Math.cos(a),.09+t*1.92+w,r*Math.sin(a)];
    });
    for(let i=0;i<6;i++){
      const strip=jewel(p,helix,[c,'#fff3b4','#d2722a'][i%3],i%3===1?.97:.69);
      strip.scale.set(.77+.07*i,.88+.03*i,.77+.07*i);
      strip.rotation.y=i*2.4;
    }
    return p;
  }
  // 진행 방향은 시전자에서 주인공으로 고정하고 장면 연출만 교체한다.
  async function squall(e,hero,big){
    if(quiet)return BATTLE_ART.strike(e.obj,hero,big);
    const idx=e.forecast?.idx||0,c=e.forecast?.tint||'#52ddff';
    const from=e.obj.position.clone(),to=hero.position.clone();
    const scene=ENGINE.BT.scene,root=LAKE_ART.group(scene),rows=[];
    const stone=M.geo('sj-stone',()=>new T.DodecahedronGeometry(1,0));
    const spark=M.geo('sj-spark',()=>new T.SphereGeometry(1,10,8));
    const N=big?15:10;
    const wind=idx===2?vortex(root,c):null,sea=idx===0?breaker(root):null;
    const wave=glint(root,c,0,0,0,1,1,.71);
    const impact=glint(root,'#fff2b1',to.x,.92,to.z+.45,0,0,.9);
    for(let i=0;i<N;i++){
      const m=LAKE_ART.group(root),glow=i%3===0?'#fff1bc':c;
      if(idx===0){
        jewel(m,spark,i%2?'#e9ffff':'#75eafe',.92).scale.set(.055,.126,.051);
      }else if(idx===1){
        const flame=M.geo('sj-fire-rain',()=>{
          const shape=new T.Shape();
          shape.moveTo(-.2,0);shape.bezierCurveTo(-.17,.33,.4,.14,.83,.05);
          shape.lineTo(.63,.002);shape.lineTo(1.2,-.13);
          shape.bezierCurveTo(.42,-.057,.01,-.36,-.2,0);
          return new T.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:false,curveSegments:8});
        });
        jewel(m,flame,i%2?'#fc3d26':'#ff6b19',.91);
        const hot=jewel(m,flame,'#ffb62b',.96);hot.renderOrder=5;hot.scale.set(.62,.73,.7);hot.position.set(-.064,-.018,.063);
        const core=jewel(m,spark,'#fffad0',.96);core.renderOrder=6;core.position.set(-.04,0,.107);core.scale.set(.158,.088,.075);
        glint(m,'#ff6a1b',.02,.01,.12,1.29,.84,.64).renderOrder=7;
      }else if(idx===2){
        const rock=new T.Mesh(stone,M.mat(i%2?'#87473b':'#cc733b'));
        rock.scale.set(.13,.091,.12);m.add(rock);
      }else{
        const edge=jewel(m,crystal,c,.52);edge.position.x=.48;edge.scale.set(1.02,.065,.04);
        jewel(m,crystal,glow).scale.set(.82,.114,.093);
        const hilt=jewel(m,crystal,'#fff9e3');hilt.position.x=.36;hilt.scale.set(.074,.29,.117);
      }
      rows.push(m);
    }
    const h=big?1.36:1;
    e.obj.userData.strike=0;
    await ENGINE.tween(big?.66:.53,k=>{
      e.obj.userData.strike=Math.sin(k*PI);
      const travel=Math.min(1,k*1.09),pulse=h*Math.sin(travel*PI);
      wave.position.lerpVectors(from,to,travel);
      wave.position.y+=1.35-.48*travel+Math.sin(travel*PI)*[-.68,1.15,.08,0][idx];
      wave.scale.set(pulse*3.4,pulse*2.36,1);
      if(wind){
        wind.position.lerpVectors(from,to,travel);wind.rotation.y=-12*k;wind.scale.setScalar(pulse);
      }
      if(sea){
        sea.position.lerpVectors(from,to,travel);sea.position.y=.146;
        sea.scale.set(pulse*1.32,pulse*1.21,pulse);
      }
      const burst=h*Math.sin(Math.max(0,k-.72)*PI/.28);
      impact.scale.set(3.45*burst,2.56*burst,1);
      rows.forEach((m,i)=>{
        const a=i/(N-1),side=(i%3)-1;
        if(wind||sea){
          const angle=13*k+i*2.4,r=(.31+.83*a)*pulse;
          m.position.copy((wind||sea).position);
          m.position.x+=r*Math.cos(angle);
          m.position.z+=r*Math.sin(angle);
          m.position.y+=pulse*(wind ? .26+1.56*a : 1.14+.41*Math.sin(angle));
          m.rotation.set(0,angle,angle*.7);m.scale.setScalar(pulse);
          return;
        }
        const p=Math.max(0,Math.min(1,(k-a*.27)/.73)),lift=Math.sin(p*PI);
        m.position.lerpVectors(from,to,p);m.position.z+=side*lift*.61;
        m.position.y+=1.55-.62*p+lift*(idx===1?1.24+.61*side+.19*Math.sin(i*4):(a-.5)*3.75);
        m.rotation.z=idx===1?1.1*(p-.5):.62*(a-.5)*(2*p-1);
        m.scale.setScalar(h*Math.pow(lift,.44)*(idx===1 ? .73+.18*Math.sin(i*2) : .92));
      });
    });
    scene.remove(root);e.obj.userData.strike=0;
  }
  window.SJ_STORM={forecast,refreshForecast,parry,squall,shatter:e=>shards(e,e.forecast?.tint||'#ffda68')};
})();

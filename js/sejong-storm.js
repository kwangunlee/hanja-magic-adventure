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
    const parts=Array.from({length:16},(_,i)=>jewel(p,crystal,i%2?'#ffe6a8':col));
    ENGINE.tween(.48,k=>{
      const r=1.01+1.4*k;
      ring.scale.setScalar(1+k*1.58);ring.visible=k<.54;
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
  // 물결은 낮게, 불씨는 포물선으로, 돌은 순서대로 솟고, 금빛 조각은 부채처럼 퍼진다.
  async function squall(e,hero,big){
    if(quiet)return BATTLE_ART.strike(e.obj,hero,big);
    const idx=e.forecast?.idx||0,c=e.forecast?.tint||'#52ddff';
    const from=e.obj.position.clone(),to=hero.position.clone();
    const scene=ENGINE.BT.scene,root=LAKE_ART.group(scene),rows=[];
    const stone=M.geo('sj-stone',()=>new T.DodecahedronGeometry(1,0));
    const N=big?15:10;
    for(let i=0;i<N;i++){
      const m=LAKE_ART.group(root),glow=i%3===0?'#fff1bc':c;
      if(idx===0){
        const curl=hoop(m,glow,.53,.068,.88,.58);
        curl.rotation.z=i*.073-.5;
        const crest=jewel(m,crystal,'#d9fbff');
        crest.position.x=.55;crest.scale.set(.15,.24,.087);
      }else if(idx===1){
        jewel(m,crystal,i%2?'#ff4524':'#ff792c',.9).scale.set(.57,.217,.27);
        const core=jewel(m,crystal,'#fff095');core.scale.set(.36,.135,.14);core.position.set(-.11,0,.14);
      }else if(idx===2){
        const rock=new T.Mesh(stone,M.mat(i%2?'#87473b':'#cc733b'));
        rock.scale.set(.35,.83,.38);m.add(rock);
        const edge=hoop(m,glow,.44,.044);edge.rotation.x=PI/2;edge.position.y=-.29;
      }else{
        jewel(m,crystal,glow).scale.set(.82,.114,.093);
        const hilt=jewel(m,crystal,'#fff9e3');hilt.position.x=.36;hilt.scale.set(.074,.29,.117);
      }
      rows.push(m);
    }
    const h=big?1.36:1;
    e.obj.userData.strike=0;
    await ENGINE.tween(big?.66:.53,k=>{
      e.obj.userData.strike=Math.sin(k*PI);
      rows.forEach((m,i)=>{
        const a=i/(N-1),side=(i%3)-1;
        if(idx===2){
          const p=Math.max(0,Math.min(1,(k-a*.7)*3.34)),pop=Math.sin(PI*p);
          m.position.lerpVectors(from,to,a);m.position.z+=side*.35;m.position.y=.06+.66*pop;
          m.rotation.z=.25+.23*Math.sin(i);m.scale.setScalar(h*pop);
          return;
        }
        const p=Math.max(0,Math.min(1,(k-a*.27)/.73)),lift=Math.sin(p*PI);
        m.position.lerpVectors(from,to,p);m.position.z+=side*lift*.61;
        m.position.y+=1.55-.62*p+lift*(idx===0?-1+.39*side:idx===1?1.24+.61*side:(a-.5)*3.75);
        m.rotation.z=idx===0?2.3*p:idx===1?1.1*(p-.5):.62*(a-.5)*(2*p-1);
        m.scale.setScalar(h*Math.pow(lift,.44)*(idx===0?.67:.92));
      });
    });
    scene.remove(root);e.obj.userData.strike=0;
  }
  window.SJ_STORM={forecast,refreshForecast,parry,squall,shatter:e=>shards(e,e.forecast?.tint||'#ffda68')};
})();

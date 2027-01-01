// 글월나라 길 열기. 장애물의 가로가 로컬 x, 건너가는 방향이 로컬 z이다.
// 닫힌 모습과 마법 조각은 장애물 소속, 열린 모습은 저장한 ob: 플래그에서 재구성한다.
(() => {
  'use strict';
  const T = THREE, EN = ENGINE, { E } = EN, M = MODELS;
  const { put, geo, mat, GLOW, ROCK, CYL, batchDollParts: batch } = M;
  const { P, rng } = WORLD, pi = Math.PI;
  const unit = n => Math.min(1, Math.max(0, n));
  const phase = (k, start, dur) => unit((k - start) / dur);
  const smooth = t => t * t * (3 - 2 * t);
  const out = t => 1 - (1 - t) ** 3;
  const arc = t => 4 * t * (1 - t);
  const group = (p, x=0, y=0, z=0) => put(p, new T.Group(), [x,y,z]);
  const block = (g,c,x,y,z,w,h,d) => put(g,M.SBOX(1,1,1,c),[x,y,z],[w,h,d]);
  const rock = (g,c,x,y,z,w,h=w,d=w) => put(g,ROCK(1,c),[x,y,z],[w,h,d]);
  const batchPart = (p,key,build) => batch(p,'passage-'+key,build);
  const lowMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function base(span, depth) {
    const o = new T.Group();
    o.userData.box = [span,depth];
    return o;
  }
  function gem(parent,c,x,y,z,w,h,d=w,glow=.35) {
    const g = geo('spell-cut',()=>new T.OctahedronGeometry(1));
    return put(parent,new T.Mesh(g,mat(c,GLOW(c,glow))),[x,y,z],[w,h,d]);
  }
  function rod(g,c,a,b,r) {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a));
    const m = put(g,CYL(1,1,1,c,undefined,6),a,[r,dir.length(),r]);
    m.position.addScaledVector(dir,.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
    return m;
  }
  // 같은 모양·재질의 반복 입자를 한 번에 보낸다. 원본은 자세 계산에만 쓰고
  // 불길과 안개처럼 부모도 움직이는 경우 부모의 로컬 행렬까지 합친다.
  function instances(root) {
    const sets=new Map(), parents=new Set(), batches=[], tmp=new T.Matrix4();
    root.traverse(m=>{
      if(!m.isMesh||m.isInstancedMesh||m.material.transparent)return;
      if(m.parent!==root&&m.parent.parent!==root)return;
      const key=m.geometry.id+'-'+m.material.id+'-'+m.castShadow;
      if(!sets.has(key))sets.set(key,[]);
      sets.get(key).push(m);
    });
    for(const list of sets.values()){
      if(list.length<3)continue;
      const first=list[0], mesh=new T.InstancedMesh(first.geometry,first.material,list.length);
      mesh.castShadow=first.castShadow;
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      const parts=list.map(m=>{
        const parent=m.parent===root?null:m.parent;
        if(parent)parents.add(parent);
        m.removeFromParent();
        return {m,parent};
      });
      root.add(mesh);
      batches.push({parts,mesh});
    }
    for(const p of parents)if(!p.children.length)p.removeFromParent();
    function update(){
      for(const p of parents)p.updateMatrix();
      for(const {mesh,parts} of batches){
        let count=0;
        for(const {m,parent} of parts){
          if(!m.visible||parent&&(!parent.visible||!parent.scale.y)||!m.scale.y)continue;
          m.updateMatrix();
          mesh.setMatrixAt(count++,parent?tmp.multiplyMatrices(parent.matrix,m.matrix):m.matrix);
        }
        mesh.count=count;
        mesh.visible=count>0;
        if(count)mesh.instanceMatrix.needsUpdate=true;
      }
    }
    update();
    const dispose=()=>{for(const {mesh} of batches)mesh.dispose()};
    return {update,dispose};
  }
  // 3차원 충격파와 불꽃. 화면을 덮지 않고 마법이 닿은 지점에서만 퍼진다.
  function pulse(g, x, y, z, c, size) {
    const ring = geo('spell-wave',()=>new T.TorusGeometry(1,.025,5,48));
    const waves = [0,1].map(i => put(g,new T.Mesh(ring,mat(i?c:'#fffbe0',GLOW(c,1.6))),
      [x,i ? 0.14:y,z],1,[i?pi/2:-.35,i?0:pi/2,0]));
    const rays = group(g,x,y,z);
    for(let i=0;i<12;i++){
      const a=i*pi/6, d=.86+(i%3)*.07;
      gem(rays,i%2?c:'#fffce5',Math.sin(a)*d,Math.cos(a)*d,0,.034,i%2 ? 0.21:.48,.033,1.6).rotation.z=-a;
    }
    return k => {
      waves.forEach((m,i)=>{
        const t=phase(k,i*.1,.86), s=out(t)*size*(i?1.55:1);
        m.visible=t>0&&t<1;
        m.scale.set(s,s,1-t);
        m.rotation.y=i?0:pi*.32-.39*t;
        if(!i)m.position.y=y*(1-.86*t);
      });
      rays.visible=k>0&&k<.85;
      rays.scale.setScalar(size*arc(unit(k/.85)));
      rays.rotation.y=pi/2-.5;
    };
  }
  // 각 조각은 처음부터 같은 절단면을 맞댄다. 이음매가 먼저 벌어지고 그 안에서 빛이 난다.
  function fracture(parent,stone) {
    const shadow=put(parent,M.blobShadow(2.45),[0,.065,0]);
    const r=rng(824),pieces=[], chunks=group(parent), n=8;
    const layer=(h,rad,dy,twist)=>Array.from({length:n},(_,i)=>{
      const a=(i+twist)*2*pi/n, d=rad*(.9+.17*r());
      return [Math.cos(a)*d,h+r()*dy,Math.sin(a)*d*.85];
    });
    const foot=layer(.015,1.46,0,0), belt=layer(.84,1.82,.91,.32);
    const brow=layer(2.08,1.34,.44,-.1), top=[.2,2.87,-.1], mid=[0,1.28,0];
    const core=put(parent,ROCK(1,'#ff9829',GLOW('#ff7622',2)),[0,1.26,0],[1.57,1.47,1.26]);
    for(let i=0;i<n;i++)for(let high=0;high<=1;high++){
      const j=(i+1)%n, a=belt[i], b=belt[j];
      const u=high?brow[i]:foot[i], v=high?brow[j]:foot[j], tip=high?top:[0,0,0];
      const center=new T.Vector3();
      for(const p of [a,b,u,v,tip,mid])center.add(new T.Vector3(...p));
      center.multiplyScalar(1/6);
      const shape=geo('fracture-'+i+high,()=>{
        const verts=[];
        for(const p of [a,b,u, u,b,v, u,v,tip, mid,b,a, mid,a,u, mid,v,b, mid,u,tip, mid,tip,v])
          verts.push(p[0]-center.x,p[1]-center.y,p[2]-center.z);
        const buf=new T.BufferGeometry();
        buf.setAttribute('position',new T.Float32BufferAttribute(verts,3));
        buf.computeVertexNormals();
        return buf;
      });
      const mesh=put(chunks,new T.Mesh(shape,mat(stone[high*2+i%2],{side:T.DoubleSide,flatShading:true})),center.toArray());
      mesh.castShadow=true;
      const dx=center.x*2.46, dz=center.z*2.08, spin=(r()-.5)*10, height=1.1+high*.72+r()*.87;
      pieces.push((k,charge)=>{
        const motion=out(k), lift=arc(k)*height, remain=1-out(phase(k,.025,.93))*.96;
        mesh.position.set(center.x*(1+.14*charge)+dx*motion,
          (center.y+.22*high*charge)*(1-k)+lift+.07*k,center.z*(1+.14*charge)+dz*motion);
        mesh.rotation.set(k*spin,k*dx,k*dz);
        mesh.scale.setScalar((.983-.067*charge)*remain);
      });
    }
    // 깨지기 전에는 맞물린 16조각을 단일 메시로 그린다.
    const shell=batchPart(parent,'shell-'+stone[0],m=>m.add(chunks.clone()));
    shell.material=mat('#ffffff',{vertexColors:true,side:T.DoubleSide,flatShading:true});
    shell.castShadow=true;
    chunks.visible=false;
    return (k,charge)=>{
      shell.visible=false;chunks.visible=true;
      shadow.visible=core.visible=k<.24;
      core.scale.set(1.57,1.47,1.26).multiplyScalar((.95+charge*.22)*(1-phase(k,0,.24)));
      pieces.forEach(f=>f(k,charge));
    };
  }
  P.boulder=({span=22}={})=>{
    const g=base(span,3), fire=E.area?.id==='fire';
    const stones=fire?['#563649','#744348','#97605b','#b2765c']:['#434054','#534d65','#796779','#998284'];
    const split=fracture(g,stones), sides=[], r=rng(308);
    for(const sign of [-1,1])for(let i=0;i<6;i++){
      const x=sign*(2.12+i*1.58), z=(r()-.5)*.68, s=.75+r()*.36;
      const h=group(g,x,0,z);
      batchPart(h,'rock-'+fire+'-'+i,m=>{
        const v=rng(i+102);
        rock(m,stones[i%2],0,.36,0,1.12,.94,.99).rotation.y=v();
        rock(m,stones[2],-.14,.95,.18,.86,.63+v()*.53,.74).rotation.z=v()*.55;
        rock(m,stones[1],.47,.19,-.8,.52,.46,.34);
        rock(m,stones[3],-.19,.21,-.7,.38,.34,.53);
        for(let b=0;b<3;b++)gem(m,b===1?'#ffde80':'#ef9142',b*.22-.4,.58,-.81,.14,.27+v()*.45).rotation.z=.45-b*.37;
      });
      h.scale.setScalar(s);
      sides.push({h,x,z,s});
    }
    g.userData.cast=(fx,at)=>{
      const blast=pulse(fx,at,1.06,0,'#ffac30',2.28);
      const dust=spray(fx,at,'stone'), delay=x=>Math.abs(x-at)*.016;
      const shards=group(fx,at,1,0);
      for(let i=0;i<15;i++){
        const a=i*2*pi/15;
        const m=gem(shards,i%2?'#ffad21':'#fff9be',0,0,0,.036,.6,.05,1.8);
        m.rotation.z=-a;
      }
      const fragments=shards.children.slice();
      return k=>{
        const t=phase(k,.205+delay(0),.625), charge=smooth(phase(k,.025+delay(0),.18));
        split(t,charge);
        blast(phase(k,.16,.4)); dust(phase(k,.18,.82));
        const v=phase(k,.215,.41);
        shards.rotation.y=1.11+v*.62;
        shards.position.y=1.2+v*.38;
        fragments.forEach((m,i)=>{
          const a=i*2*pi/15, d=.66+out(v)*(2.12+.61*Math.sin(i*12));
          m.position.set(Math.sin(a)*d,Math.cos(a)*d,Math.cos(i*7)*v*.62);
          m.scale.set(.05,.74+.26*Math.cos(i),.05).multiplyScalar(arc(v));
        });
        for(const {h,x,z,s} of sides){
          const u=phase(k,.2+delay(x),.48);
          h.position.set(x+Math.sign(x)*out(u)*1.52,arc(u)*(1+.35*Math.sin(x)),z+Math.sin(x)*u*1.4);
          h.rotation.z=-Math.sign(x)*u*3.5;
          h.scale.setScalar(s*(1-smooth(phase(u,.12,.88))));
        }
      };
    };
    return g;
  };

  // 바닥을 향한 가속과 작은 두 번째 도약. 불티·꽃잎·물방울은 서로 다른 궤적이다.
  function spray(fx,at,kind) {
    const r=rng(623), leaf=kind==='leaf', water=kind==='water', stone=kind==='stone';
    const cols={stone:['#e79440','#764a49','#ac7960','#ffe09a'],leaf:['#87df46','#ffaf6c','#fffca4','#5dc75c'],
      water:['#9cefff','#67d4ff','#eafaff'],wind:['#85fff0','#eafffa'],sun:['#ffe476','#fffbd6'],fire:['#ff7627','#ffdf52']}[kind];
    const bits=Array.from({length:stone?42:32},(_,i)=>{
      const a=2*pi*r(), d=1+r()*2.7, h=.7+r()*2.6, t0=r()*.32, dx=Math.cos(a)*d,dz=Math.sin(a)*d;
      const c=cols[i%cols.length], puff=stone&&i%3===0, chip=stone&&i%3===1, size=.055+r()*.09;
      const m=puff?rock(fx,'#ffddae',0,0,0,1):chip?rock(fx,c,0,0,0,1):gem(fx,c,0,0,0,.44,1,.47,leaf ? 0.15:1);
      m.castShadow=false;
      return k=>{
        const t=phase(k,t0,.66);
        m.visible=t>0&&t<1;
        if(!m.visible)return;
        const u=out(t), v=stone?t:Math.sqrt(t);
        const y=puff ? 0.12+.56*t:stone ? 0.08+(t<.73?arc(t/.73)*h+(1-t/.73)*.73:arc((t-.73)/.27)*.35)
          :.32+arc(t)*h+t*(leaf ? 0.48:1.2);
        m.position.set(at+dx*v+(leaf ? 0.44*Math.sin(t*7+a):0),y,leaf?-1.7+3.4*u+dz*.4:dz*v);
        m.rotation.set(t*a,t*8,a+t*(chip?9:3));
        const s=puff ? 0.49*arc(t):size*arc(t)*(chip?1.55:leaf?1.9:1.32);
        m.scale.set(s*(chip||puff?1:.47),s*(water?1.8:1),s*(leaf ? 0.2:.78));
      };
    });
    return k=>bits.forEach(fn=>fn(k));
  }

  function lip(m,wood,span) {
    const r=rng(921);
    block(m,wood?'#172c41':'#322435',0,.052,0,span,.018,3.22);
    for(const side of [-1,1]){
      block(m,wood?'#245149':'#603c3c',0,.065,side*1.31,span,.015,.64);
      for(let x=-span/2+.32;x<span/2;x+=.65){
        const s=r()*.13+.14;
        rock(m,wood?'#72573e':'#95583d',x,.058,side*1.45,.57,s,.28+r()*.34);
        rock(m,wood?'#799535':'#c78654',x,.14,side*1.58,.54,s*.81,.2+r()*.18);
        if(r()>.58)rock(m,wood?'#b3d64e':'#ebad63',x,.23,side*1.7,.19,.1,.13);
      }
    }
  }
  function leafPair(g,x,y,z,sign) {
    for(const k of [-1,1]){
      const a=gem(g,k===1?'#479934':'#94c932',x+k*.08,y+.13,z,.13,.33,.15);
      a.rotation.set(sign*.45,.52*sign,k*.75);
    }
  }
  function vine(g,sign,k,step,part) {
    const root=new T.Group(),v=step/10;
    const bend=f=>[sign*(2.04+.11*Math.sin(f*7+k*pi)),.16+.25*Math.sin(f*pi)+.092*Math.cos(f*9+k*pi),-2.05+4.10*f];
    const a=bend(v),b=bend(v+.1);
    put(g,root,a);
    part(root,'vine-'+sign+'-'+k+'-'+step,m=>{
      rod(m,k?'#54762a':'#854821',[0,0,0],b.map((x,i)=>(x-a[i])*1.16),k ? 0.087:.137);
      if(k&&step%2===0){
        leafPair(m,0,.01,0,sign);
        if(step%4===0){
          for(let i=0;i<5;i++){
            const ang=i*2*pi/5;
            rock(m,'#fff2c7',.11*Math.sin(ang),.37,.11*Math.cos(ang),.105,.064,.105);
          }
          rock(m,'#ff9b26',0,.424,0,.08);
        }
      }
    });
    return root;
  }
  function bridge(g,wood,span,settled=false) {
    // 움직일 때는 한 줄씩, 완료 뒤에는 원본 재질을 사용해 다리 전체를 한 번만 결합한다.
    const part=settled?((parent,key,draw)=>draw(parent)):batchPart;
    const rows=[], runners=[];
    if(wood)for(const sign of [-1,1])for(let j=0;j<2;j++)
      for(let i=0;i<10;i++)runners.push({m:vine(g,sign,j,i,part),i});
    for(let i=0;i<9;i++){
      const p=group(g,0,0,(i-4)*.427);
      part(p,'deck-'+wood+'-'+span+'-'+i,m=>{
        const r=rng(44+i);
        if(wood){
          block(m,'#703924',0,.04,0,4.08,.065,.428);
          block(m,['#cd7940','#e39649','#d58542'][i%3],0,.081,0,4.19+r()*.15,.06,.396);
          for(const s of [-1,1]){
            block(m,'#95502c',s*1.79,.119,0,.235,.026,.395);
            put(m,CYL(.058,.058,.04,'#ffce72',{},7),[s*1.79,.14,0]);
            for(let j=0;j<3;j++)block(m,j%2?'#b76132':'#f1ac61',s*(.32+r()*.95),.114,r()*.29-.145,.16+r()*.6,.005,.017);
          }
        }else{
          for(let x=-2.33;x<2.2;){
            const w=Math.min(2.33-x,.68+r()*.73);
            block(m,'#7c4c37',x+w/2,.04,0,w,.064,.424);
            block(m,['#d3925b','#e5ac68','#c78050'][Math.floor(r()*3)],x+w/2,.072,0,w-.025,.055,.393);
            x+=w;
          }
          for(const s of [-1,1])rock(m,'#9a6043',s*2.285,.087,0,.23,.18,.31);
        }
      });
      rows.push(p);
    }
    return k=>{
      for(const {m,i} of runners){
        const u=phase(k,.045+i*.049,.19);
        m.visible=u>0;
        m.scale.set(smooth(u),smooth(u),out(u));
      }
      rows.forEach((p,i)=>{
        const u=phase(k,.14+i*.068,.30);
        p.visible=u>0;
        p.position.y=arc(u)*(wood ? 0.98:.44);
        p.rotation.x=(wood?-1.22:.18)*(1-u);
        p.rotation.z=(i%2?1:-1)*.12*arc(u);
        p.scale.set(wood?out(u):smooth(u),u,Math.min(1,2*u));
      });
    };
  }
  function placed(scene,ob,active=false) {
    const g=group(scene,ob.x,0,ob.z);
    g.rotation.y=ob.rot||0;
    g.name=(active?'spell:':'passage:')+ob.id;
    return g;
  }
  // 다리·흙길은 양쪽 길을 모두 개방한다. 주 통로 바깥도 얕은 이끼 둔덕으로 메운다.
  function finish(scene,ob) {
    if(!['gap','boulder','firewall','gate'].includes(ob.kind))return;
    const g=placed(scene,ob), wood=ob.need==='木', sp=ob.opts?.span||5.2;
    batchPart(g,'end-'+ob.id,m=>{
      if(ob.kind==='gap'){
        bridge(m,wood,sp,true)(1);
        for(const s of [-1,1]){
          const r=rng(93+s);
          for(let i=0;i<16;i++){
            const x=s*(2.3+i*.54+r()*.24);
            rock(m,wood?'#7fae42':'#b97c51',x,.026,(r()-.5)*2.84,.24+r()*.32,.071,.28+r()*.38);
            if(i%3===1){
              if(wood)leafPair(m,x,.048,r()-.5,s);
              else rock(m,'#e0a774',x,.041,r()-.5,.36,.15,.25);
            }
          }
        }
      }else if(ob.kind==='boulder'){
        const r=rng(811);
        for(let i=0;i<54;i++){
          const x=(i%2?-1:1)*(1.95+r()*8.66), h=r()*.21+.045;
          rock(m,['#774947','#ad7760','#c2936d'][i%3],x,.025,(r()-.5)*3.5,h*1.67,h,h*1.21).rotation.y=r()*6;
        }
      }else if(ob.kind==='gate'){
        for(const sign of [-1,1])block(m,'#c9873c',0,.04,.3*sign,sp,.022,.08);
      }else{
        for(let i=0;i<14;i++)rock(m,i%2?'#6abdc8':'#87d7d7',i-6.5,.033,Math.sin(i*9)*.49,.51,.026,.22);
      }
    });
    return g;
  }
  P.gap=({span=22,need}={})=>{
    const g=base(span,3.2), wood=need==='木';
    const pit=batchPart(g,'ravine-'+wood+'-'+span,m=>lip(m,wood,span));
    const lights=group(g), motes=[];
    for(let i=0;i<23;i++)motes.push(gem(lights,wood?'#77ffc3':'#ffa54e',i-11,.26,.6*Math.sin(i*4),.035,.087));
    g.userData.anim=t=>motes.forEach((m,i)=>{m.position.y=.23+.115*Math.sin(t*2+i);});
    g.userData.cast=(fx,at)=>{
      const grow=bridge(fx,wood,span), dust=spray(fx,at,wood?'leaf':'stone');
      const wave=pulse(fx,at,.38,-1.28,wood?'#acff51':'#ffb83a',1.36);
      return k=>{
        wave(phase(k,0,.42)); grow(k); dust(phase(k,.06,.94));
        lights.visible=k<.21;
        pit.scale.y=1-smooth(phase(k,.47,.45));
        pit.visible=k<.92;
      };
    };
    return g;
  };

  // 불길 한 줄이 일제히 사라지지 않게 물결을 따라 증기가 올라온다.
  P.firewall=({span=14}={})=>{
    const g=base(span,1.4), flames=[];
    for(let i=0;i<Math.ceil(span/.75);i++){
      const x=(i+.5)*.75-span/2, h=group(g,x,0,.16*Math.sin(i*3.42));
      for(let j=0;j<3;j++){
        const col=['#fa3b13','#ff7c15','#ffe240'][j];
        const flame=geo('spell-flame',()=>{
          const shape=new T.SphereGeometry(1,9,8),p=shape.attributes.position;
          for(let k=0;k<p.count;k++){
            const u=(p.getY(k)+1)*.5, bend=u*u*u*1.2-.42*Math.sin(pi*u), d=1.35-u;
            p.setXYZ(k,p.getX(k)*d+bend,Math.pow(u,1.36),p.getZ(k)*d);
          }
          shape.computeVertexNormals();return shape;
        });
        const m=put(h,new T.Mesh(flame,mat(col,GLOW(col,.8))),
          [j===1 ? 0.23:0,.01,-j*.2],[.59-j*.12,2.4-j*.61,.54-j*.11]);
        m.rotation.y=(j===0?-.58:2.61)+i;
      }
      gem(h,'#ffbd2a',.26,2.42+.27*Math.sin(7*i),0,.065,.147,.063,1.3);
      flames.push({h,x});
    }
    g.userData.anim=t=>flames.forEach(({h,x})=>{
      h.scale.y=.93+.23*Math.sin(t*5+x*6)+.13*Math.cos(x*2);
      h.rotation.z=.09*Math.sin(t*4+x);
    });
    g.userData.cast=(fx,at)=>{
      g.userData.anim=null;
      const water=spray(fx,at,'water'), pulseAt=pulse(fx,at,1,0,'#5bdfff',1.47);
      const mist=flames.map(({x})=>rock(fx,'#c4f5ff',x,0,0,1));
      return k=>{
        water(k); pulseAt(phase(k,0,.54));
        flames.forEach(({h,x},i)=>{
          const t=phase(k,Math.abs(x-at)*.031,.54), u=1-smooth(phase(t,0,.53));
          h.scale.set(Math.sqrt(u),u,Math.sqrt(u));
          mist[i].position.y=.15+out(t)*(1.2+Math.cos(x)*.4);
          mist[i].scale.set(.6,.65,.58).multiplyScalar(arc(t));
        });
      };
    };
    return g;
  };

  for(const dark of [true,false])P[dark?'dark':'fog']=({span=22}={})=>{
    const g=base(span,dark?3.2:2.4), clouds=[],r=rng(83);
    const round=geo('rolling-mist',()=>new T.SphereGeometry(1,14,10));
    const puff=(p,c,x,y,z,w,h,d)=>put(p,new T.Mesh(round,mat(c)),[x,y,z],[w,h,d]);
    for(let i=0;i<span;i++){
      const x=i+.5-span*.5,h=group(g,x,0,(r()-.5)*.47);
      const style=i%7;
      batchPart(h,'cloud-'+dark+'-'+style,m=>{
        const v=rng(74+style);
        const base=dark?'#221331':'#6582b1', top=dark?'#432362':'#c4d4f6';
        puff(m,base,0,.61,0,1.27,1.07,1.19);
        puff(m,top,v()*.6-.3,1.33+v()*.89,.17,1.09,1.12+v()*.47,1.02);
        puff(m,dark?'#351953':'#99abda',-.32,.81+v()*.59,-.61,.71,.56+v()*.38,.77);
        puff(m,dark?'#1b1538':'#829fce',.18,.22,-.92,.88,.63,.61);
        if(v()>.35)puff(m,dark?'#673781':'#e3eeff',-.18,1.64+v()*.9,-.15,.96,.86,.89);
      });
      const mote=gem(h,dark?'#da88ff':'#ebffff',0,.5+r()*2.05,-1.44,.056,.17,.069,1.25);
      h.scale.y=.72+r()*.46;
      clouds.push({x,h,mote,y:h.scale.y});
    }
    g.userData.anim=t=>clouds.forEach(({h,x,mote})=>{
      h.position.y=.11*Math.sin(t*1.75+x*2);
      mote.rotation.y=t*2;
      mote.position.x=.32*Math.sin(t+x);
      mote.scale.y=.08+.09*(1+Math.sin(2*t+x));
    });
    g.userData.cast=(fx,at)=>{
      g.userData.anim=null;
      const magic=spray(fx,at,dark?'sun':'wind'), wave=pulse(fx,at,1.5,0,dark?'#ffd249':'#7affec',2.3);
      const rays=clouds.map(({x})=>gem(fx,dark?'#ffea8c':'#9dfbff',x,1,0,.1,1,.11,1));
      return k=>{
        wave(phase(k,.035,.64)); magic(k);
        clouds.forEach(({x,h,y},i)=>{
          const u=phase(k,.02*Math.abs(at-x),.56), w=arc(u);
          h.scale.set(1,y,1).multiplyScalar(1-smooth(u));
          h.position.set(x+(dark?Math.sign(x-at):1)*u*2.6,u*u*3.7,dark?0:w*Math.sin(u*pi*2+x));
          rays[i].position.y=1+u*1.85;
          rays[i].scale.y=w*(dark?3.6:1.17);
          rays[i].rotation.z=dark ? 0.21*Math.sin(x):1.1;
          rays[i].visible=w>0;
        });
      };
    };
    return g;
  };
  // 동네의 가시덤불은 잎과 가지가 불티로 풀려나고, 철문은 빗장이 풀리며 문살이 접힌다.
  function unravel(o,kind,fx,at) {
    const gate=kind==='gate', pieces=gate?[]:o.children.slice();
    const wave=pulse(fx,at,1.28,0,gate?'#ffdc66':'#ff8344',1.8);
    const motes=spray(fx,at,gate?'sun':'fire');
    const parts=pieces.map(m=>({m,s:m.scale.clone(),p:m.position.clone(),a:m.rotation.z}));
    return k=>{
      const u=smooth(phase(k,.16,.75));
      wave(phase(k,0,.72)); motes(k);
      if(o.userData.unlock)o.userData.unlock(k);
      else if(gate){
        o.scale.y=1-u;
        o.position.y=3.5*u;
        o.scale.x=1-smooth(phase(k,.68,.32));
      }else for(const {m,s,p,a} of parts){
        const t=phase(k,.092*Math.abs(p.x-at),.61);
        m.position.set(p.x+Math.sin(p.z*12)*t,p.y+t*1.5,p.z);
        m.rotation.z=a+t*2;
        m.scale.copy(s).multiplyScalar(1-smooth(t));
      }
    };
  }
  const spells={boulder:['hit',1.48],gap:['buff',1.48],firewall:['water',1.14],
    fog:['wind',1.23],dark:['crit',1.24],thorn:['fire',1.06],gate:['shield',1.18]};
  async function open(en,point) {
    const o=en.obj, kind=en.data.kind, scene=E.scene, [sound,seconds]=spells[kind];
    const reduced=lowMotion(), at=o.worldToLocal(new T.Vector3(point.x,0,point.z)).x;
    const fx=placed(scene,en.data,true);
    o.visible=true;
    const draw=reduced?null:o.userData.cast?o.userData.cast(fx,at):unravel(o,kind,fx,at);
    const particles=draw&&instances(fx);
    let played=false;
    await EN.tween(reduced ? 0.28:seconds,k=>{
      if(scene!==E.scene)return;
      if(!played&&(kind!=='boulder'||k>=.18)){
        played=true;
        AU.play(sound);
      }
      if(draw){
        draw(k);
        if(!o.userData.anim)o.userData.packed?.update();
        particles.update();
      }
    });
    particles?.dispose();
    scene.remove(fx);
    if(scene===E.scene&&E.ents.includes(en))finish(scene,en.data);
  }
  // Three r149는 인스턴스의 전체 폭을 알지 못한다. 엔진이 원래 물체에서
  // 시야 가림 영역과 터치 영역을 구한 다음에 묶고, 먼 벽은 통째로 건너뛴다.
  const live=new Set(), view=new T.Frustum(), projection=new T.Matrix4();
  E.sceneHooks.push((scene,area,S)=>{
    for(const pack of live)pack.dispose();
    live.clear();
    for(const en of E.ents){
      if(!en.wall||!en.obj.userData.anim||!en.obj.userData.cast)continue;
      const o=en.obj, u=o.userData, anim=u.anim, pack=instances(o);
      const box=(u.coverBox||en.tapBox).clone().expandByScalar(2);
      live.add(pack);
      u.packed=pack;
      o.addEventListener('removed',()=>{if(live.delete(pack))pack.dispose()});
      u.anim=(t,dt)=>{
        EN.cam.updateMatrixWorld();
        projection.multiplyMatrices(EN.cam.projectionMatrix,EN.cam.matrixWorldInverse);
        view.setFromProjectionMatrix(projection);
        if(!view.intersectsBox(box)){o.visible=false;return}
        o.visible=true;
        anim(t,dt);
        pack.update();
      };
    }
    for(const ob of area.obstacles||[])if(S.flags['ob:'+ob.id])finish(scene,ob);
  });
  window.PASSAGE={open,handles:kind=>Object.hasOwn(spells,kind)};
})();

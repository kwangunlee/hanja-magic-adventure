// 5단지 거실. 생활 도감의 종 정보와 실제로 집에 넣은 개체를 구분한다.
(() => {
  const T = THREE, M = MODELS, {put, BOX, mat, geo} = M;
  const pageSize = 4, palettes = new Map(), sets = new Map();
  const data = kind => kind === 'fish' ? LIFE_DATA.FISH : LIFE_DATA.BUGS;
  const known = (kind,id) => typeof id === 'string' && Object.hasOwnProperty.call(data(kind),id);
  const length = cm => Number.isFinite(cm) && cm > 0 ? cm : null;
  function residents(kind, ids, cm) {
    const result = [];
    for(let i = ids.length - 1; i >= 0; --i) {
      const id = ids[i];
      if(known(kind,id)) result.push({id, cm:length(cm?.[i]), info:data(kind)[id]});
    }
    return result;
  }
  // 이전 버전은 ID만 저장했다. 옛 개체에는 기록이 없으므로 길이를 추측하지 않는다.
  function deposit(s,kind) {
    const fish = kind === 'fish', h = s.home, store = fish ? h.fish : h.bugs;
    const moved = s.bag.filter(i => i.k === kind && known(kind,i.id));
    if(!moved.length) return false;
    if(fish) {
      const sizes = Array.from(store, (_,i) => length(h.fishCm?.[i]));
      h.fishCm = sizes.concat(moved.map(i => length(i.cm)));
    }
    s.bag = s.bag.filter(i => !moved.includes(i));
    for(const item of moved) store.push(item.id);
    s.flags[fish ? 'tank_fish' : 'box_bug'] = 1;
    return true;
  }

  // 한 장에 물속과 참나무 숲을 담았다. 생물은 모두 별도의 3D 모델이다.
  const plane = () => geo('terrarium-quad', () => new T.PlaneGeometry(1,1));
  function panorama(fish) {
    if(!palettes.has(fish)) {
      const map = new T.TextureLoader().load('images/home-biomes.webp');
      map.encoding = T.sRGBEncoding;
      map.repeat.set(.998,.496);
      map.offset.set(.001,fish ? .502 : .002);
      palettes.set(fish,new T.MeshBasicMaterial({map,toneMapped:false}));
    }
    return new T.Mesh(plane(),palettes.get(fish));
  }
  // 수조의 굴절광과 먼지, 수초 사이로 올라오는 공기 방울은 한 번에 그린다.
  function motes(scene,fish) {
    const pos = [], n = fish ? 130 : 48;
    for(let i=0;i<n;i++) pos.push(Math.sin(i*71.47)*4.8,(i*.618%1)*5,Math.cos(i*4.01)*1.3);
    const shape = new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    const material = new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{time:{value:0}},defines:{WATER:fish?1:0},
      vertexShader:`
        uniform float time; varying float bubble;
        void main(){
          vec3 p=position;
          bubble=0.;
          float phase=position.y*13.;
          float speed=.5+.42*sin(phase);
          #if WATER == 1
            if(abs(p.x)>4.0 && p.z>-.7){
              bubble=1.;
              p.x=sign(p.x)*(3.93+.3*sin(phase))+.10*sin(3.*time+phase);
              p.y=mod(time*(.52+speed*.54)+p.y,5.);
            }else{
              p.x+=.34*sin(time*.53+phase); p.y+=.19*sin(time*.63+phase);
            }
          #else
            p.x+=.36*sin(time*.49+phase); p.y+=.25*sin(time*.6+phase);
          #endif
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize=(2.+speed*3.+bubble*9.*speed)*10./gl_Position.w;
        }`,
      fragmentShader:`
        varying float bubble;
        void main(){
          vec2 d=gl_PointCoord*2.-1.;
          float r=length(d);
          float a=.45*(1.-smoothstep(0.,1.,r));
          if(bubble>.5) a+=.48*(1.-smoothstep(.02,.21,abs(r-.78)))+.72*(1.-smoothstep(.0,.34,length(d+vec2(.32,.44))));
          #if WATER == 1
            gl_FragColor=vec4(.76,.98,1.,a);
          #else
            gl_FragColor=vec4(1.,.94,.57,a);
          #endif
        }`
    });
    put(scene,new T.Points(shape,material));
    return t => {material.uniforms.time.value=t;};
  }

  // 참나무 결을 따라 긴 골과 짧은 균열을 쌓는다.
  function branch(scene) {
    const c=document.createElement('canvas'); c.width=1024; c.height=512;
    const ctx=c.getContext('2d');
    let seed=71243;
    const rnd=() => (seed=seed*16807%2147483647)/2147483647;
    ctx.fillStyle='#462918';ctx.fillRect(0,0,1024,512);
    for(let i=0;i<48000;i++){
      const x=rnd()*1024, y=rnd()*512, w=(i<1800?10:2.6)*rnd(), l=(6+w*7)*rnd();
      const a=25+rnd()*107;
      ctx.strokeStyle='rgba('+a+','+a*.74+','+a*.5+',.63)';
      ctx.lineWidth=w+.42;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3*rnd(),y+l*.3);
      ctx.lineTo(x-4*rnd(),y+l);ctx.stroke();
    }
    const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
    map.wrapS=T.RepeatWrapping;map.wrapT=T.RepeatWrapping;map.repeat.set(1,4.5);
    const bark=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.069,roughness:.94});
    const g=new T.CylinderGeometry(.64,.72,13,72,48, true),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
      const r=1+.04*Math.sin(a*43+y)+.08*Math.sin(a*9-y*.3)+.032*Math.cos(y*8+15*a);
      p.setXYZ(i,x*r,y,z*r);
    }
    g.computeVertexNormals();
    return put(scene,new T.Mesh(g,bark),[0,.91,.3],1,[0,0,Math.PI*.5+.044]);
  }

  // 수면에서 내려오는 빛. 실제 수조의 상단과 옆 유리에서만 반사가 강해진다.
  function water(scene){
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0}},
      vertexShader:`varying vec2 tex;
        void main(){tex=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`,
      fragmentShader:`
        varying vec2 tex; uniform float time;
        void main(){
          vec2 p=tex*vec2(8.,4.);
          float t=time*.7;
          float waves=sin(3.*p.x+sin(4.*p.y+t))+sin(4.*p.y+cos(p.x*3.-t));
          float ripple=pow(max(0.,1.-abs(waves)),5.);
          float stripe=p.x+.38*p.y+.12*sin(t+p.x);
          float rays=pow(.5+.5*sin(4.1*stripe+sin(9.1*stripe+t)),3.);
          float edge=pow(abs(tex.x*2.-1.),34.);
          float a=.10*pow(tex.y,2.)+.20*rays*tex.y+.12*ripple*(.3+tex.y)+.12*edge;
          gl_FragColor=vec4(.48,.96,1.,a);
        }`
    });
    const pane=put(scene,new T.Mesh(plane(),material));
    pane.renderOrder=11;pane.frustumCulled=false;
    return t=>{material.uniforms.time.value=t;};
  }

  // 앞 유리에 가까운 잎은 배경보다 크게 흔들린다.
  function foliage(scene,fish){
    const leaves=[];
    for(const side of [-1,1]){
      const cluster=put(scene,new T.Group(),[side*4.73,-.42,1.12]);
      leaves.push(cluster);
      M.batchDollParts(cluster,'glass-leaves-'+fish+side,g=>{
        for(let i=0;i<13;i++){
          const verts=[],ix=[],n=15, h=(fish?1.98:1.36)+.76*Math.cos(i*14);
          const lean=Math.sin(i*4.63)*.95+.45;
          for(let j=0;j<=n;j++){
            const f=j/n, x=-side*(lean*f+.13*Math.sin(i+f*4.2)), r=(fish?.067:.147)*Math.pow(Math.sin(Math.PI*f),.64);
            for(const k of [-1,0,1])verts.push(x+r*k,.02+h*f,.14*Math.sin(6*f+i)+(k?0:.047));
            const l=j*3;
            if(j)for(let k=l;k<l+2;k++)ix.push(k-3,k-2,k,k-2,k+1,k);
          }
          const shape=new T.BufferGeometry();
          shape.setAttribute('position',new T.Float32BufferAttribute(verts,3));shape.setIndex(ix);shape.computeVertexNormals();
          const colors=fish?['#26722d','#165632','#519c28']:['#37621d','#537922','#729a2e'];
          put(g,new T.Mesh(shape,mat(colors[i%3])),[Math.sin(i)*.61,0,Math.sin(i*15)*.42]);
        }
      });
    }
    return t=>leaves.forEach((o,i)=>{o.rotation.z=(fish?.053:.012)*Math.sin(t*.79+3*i);});
  }

  // 칠성무당벌레의 딱지날개 한가운데 한 점, 좌우 세 점씩.
  function ladybird(){
    const o=new T.Group();
    const dark='#100e11',ivory='#ffedc2';
    M.batchDollParts(o,'home-ladybird',p=>{
      const oval=(c,x,y,z,w,h,d)=>put(p,M.SPH(1,c),[x,y,z],[w,h,d]);
      const stem=(a,b,r)=>{
        const v=new T.Vector3(...a),w=new T.Vector3(...b);
        const rod=put(p,M.CYL(r*.76,r,v.distanceTo(w),dark),v.clone().lerp(w,.5).toArray());
        rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());
      };
      oval(dark,0,.17,0,.41,.125,.48);
      oval(dark,0,.24,.344,.31,.206,.222);
      oval(dark,0,.2,.528,.182,.148,.14);
      for(const k of [-1,1]){
        oval(ivory,k*.217,.34,.443,.076,.057,.073);
        oval(dark,k*.147,.23,.574,.05,.047,.053);
        stem([k*.11,.213,.62],[k*.22,.27,.76],.014);
        oval(dark,k*.22,.27,.76,.023,.022,.035);
        for(const j of [-1,0,1]){
          const a=[k*.21,.17,j*.23],b=[k*.455,.19,j*.32],c=[k*.53,.03,j*.42];
          stem(a,b,.038);stem(b,c,.024);stem(c,[k*.61,.03,j*.48],.015);
        }
      }
      const shell=put(p,new T.Group(),[0,.19,-.078],[.456,.379,.53]);
      put(shell,M.SPH(1,'#c51907'),[0,0,0],[1,1,1]);
      const spot=(x,z,r)=>{
        const v=new T.Vector3(x,Math.sqrt(1-x*x-z*z),z);
        const patch=put(shell,M.SPH(1,dark),v.multiplyScalar(.984).toArray(),[r,.038,r]);
        patch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
      };
      spot(0,.57,.167);
      for(const s of [-1,1])for(const [x,z,r] of [[.65,.35,.185],[.42,-.32,.224],[.84,-.36,.148]])spot(x*s,z,r);
      put(shell,M.SPH(1,dark),[0,0,0],[.013,1.009,1.009]);
    }).material=mat('#f7ede0',{roughness:.28,vertexColors:true});
    return o;
  }

  let shade;
  function contact(){
    if(!shade){
      const cv=document.createElement('canvas');cv.width=cv.height=128;
      const c=cv.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'#0c0502ef');g.addColorStop(.55,'#17070299');g.addColorStop(1,'#17070200');
      c.fillStyle=g;c.fillRect(0,0,128,128);
      shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false});
    }
    return new T.Mesh(plane(),shade);
  }

  function studio(fish) {
    if(sets.has(fish))return sets.get(fish);
    const scene=new T.Scene(), backdrop=put(scene,panorama(fish),[0,2.42,-2.25]);
    scene.background=new T.Color(fish ? '#052c36' : '#1e240d');
    scene.add(new T.HemisphereLight(fish ? 0x9fd9f2 : 0xfff2dc,fish ? 0x36706d : 0x887052,.84));
    const light=(color,strength,x,y,z)=>put(scene,new T.DirectionalLight(color,strength),[x,y,z]);
    light(0xfff1d6,fish?1.12:.94,4,6,3);
    light(fish ? 0x8afaff : 0xffdb8d,1.55,-3,5,-3);
    light(0x9accff,.44,-5,1,4);
    const log=fish?null:branch(scene), drift=motes(scene,fish);
    const sway=foliage(scene,fish), ripple=fish ? water(scene) : null;
    const set={scene,backdrop,log,drift(t){drift(t);sway(t);ripple?.(t);}};
    sets.set(fish,set);
    return set;
  }

  function animal(kind,item,stage) {
    const {id,cm}=item, fish=kind==='fish', pivot=new T.Group();
    const swimmer=fish ? PLAY.makeFish(id,stage) : null;
    const model=fish ? swimmer.root : PLAY.beetles.includes(id) ? PLAY.specimen(id) : id==='ladybug' ? ladybird() : M.B['bug_'+id]();
    const u=model.userData;
    if(u.blob)u.blob.visible=false;
    const box=new T.Box3().setFromObject(model), size=box.getSize(new T.Vector3());
    model.position.copy(box.getCenter(new T.Vector3())).negate();
    pivot.name='resident-'+id;
    pivot.add(model);
    const span=Math.max(size.x,size.y,size.z);
    const fly=!!u.flap, floor=id==='catfish'||id==='mikkuraji';
    const width=fish ? Math.min(3.14,1.08+.28*Math.sqrt(cm||item.info.cm[0])) :
      id==='ladybug' ? .99 : id==='firefly' ? 1.22 : fly ? 1.94 : 2.09;
    function pose(t) {
      if(fish) swimmer.swim(t*(floor?3.1:4.1));
      else {
        u.scuttle?.(t*3.1);
        u.flap?.forEach((wing,j) => {
          wing.rotation.z=(wing.userData.side || (j%2 ? 1 : -1))*(.39+.36*Math.sin(t*(u.flapFast ? 21 : 5)));
        });
      }
    }
    return {id,pivot,span,width,fly,floor,pose,height:size.y*width/span};
  }

  // 위아래 층마다 반대 방향으로 출발하여 회전할 때도 꼬리가 진행 방향을 따른다.
  function groupPose(a,i,n,t,room) {
    const {pivot:p,span,width}=a;
    p.scale.setScalar(width/span*(room ? .87 : 1));
    a.pose(t+i*2);
    if(a.fish){
      const lane=n===1 ? (a.floor ? 1.65 : 2.54) : 3.61-i*(2.09/(n-1));
      const phase=t*(.235+.027*i)+.19+i*3.37;
      const dx=Math.cos(phase), dz=-Math.sin(phase)*.27;
      p.position.set((4.58-width*.48)*Math.sin(phase),lane+.16*Math.sin(1.36*phase+i),.73*dx);
      p.rotation.set(0,Math.atan2(dz,-dx),.075*Math.sin(t*1.5+i));
    }else{
      const x=(i-(n-1)/2)*Math.min(2.34,8.92/n),dir=x>0?-1:1;
      const phase=t*.41+i;
      if(a.fly){
        p.position.set(x+.54*Math.sin(phase),3.29+.23*Math.sin(phase*2.4),.22+.33*Math.cos(phase));
        p.rotation.set(.94,.32*Math.cos(phase),-.22*Math.sin(phase));
      }else{
        const px=x+.19*Math.sin(phase);
        const perch=room?1.24:1.49;
        p.position.set(px,perch+.044*px+a.height*.42,.7);
        if(a.shade){
          a.shade.position.set(px,1.5+.044*px,.77);
          a.shade.scale.set(width*1.05,width*.69,1);
          a.shade.rotation.set(-.92,0,.044);
        }
        p.rotation.set(.56,dir*(1.13+.22*Math.sin(phase)),0);
      }
    }
  }
  function pack(parent,kind,items,stage) {
    const group=put(parent,new T.Group());
    const members=items.map((it,index)=>{
      const a=animal(kind,it,stage);
      group.add(a.pivot);
      if(!a.fly && stage && kind!=='fish')a.shade=put(group,contact());
      return Object.assign(a,{index,fish:kind==='fish'});
    });
    const rank=a=>a.id==='songsari' ? 0 : a.floor ? 3 : a.width*.65;
    const order=members.slice().sort((a,b)=>rank(a)-rank(b));
    const move=t=>order.forEach((a,i)=>groupPose(a,i,order.length,t,!stage));
    move(0);
    return {group,members,move};
  }

  function furniture(kind,ids,cm) {
    const fish=kind==='fish',g=new T.Group(),scale=fish?.24:.208;
    const tank=put(g,new T.Group(),[0,scale*3,0],scale);
    const trim=fish?'#254454':'#384137',steel=fish?'#7aa8b7':'#c09259';
    M.batchDollParts(tank,'vivarium-'+kind,p=>{
      const bar=(w,h,d,col,x,y,z)=>put(p,BOX(w,h,d,col),[x,y,z]);
      bar(10,2.74,3.52,'#4b3023',0,-1.53,0);
      for(let i=0;i<3;i++){
        const x=(i-1)*3.28;
        bar(3.22,2.35,.15,'#a16b46',x,-1.45,1.81);
        bar(1.13,.12,.13,'#e6b773',x,-.71,1.96);
      }
      bar(10.44,.28,3.84,trim,0,-.05,0);
      bar(10.34,.09,3.75,steel,0,.16,0);
      bar(10.15,.21,3.46,fish?'#ad9d73':'#4f3125',0,.31,0);
      for(const side of [-1,1])for(const k of [-1,1])
        bar(.12,4.5,.12,steel,5*side,2.55,k*1.68);
      bar(10.35,.28,3.68,trim,0,4.89,0);
      if(!fish)for(let i=-8;i<=8;i++)bar(.21,.062,2.81,'#18231d',i*.54,5.05,0);
      else bar(9.74,.065,.23,'#c1faff',0,4.74,1.8);
      for(let i=0;i<23;i++){
        const r=.12+.084*Math.cos(i*35);
        put(p,M.CYL(1,1,1,i%2?'#807966':'#b7a685',{},6),[i*.412-4.48,.48,1.32+.14*Math.sin(i)],[r,r,r*.8],[.1,i,.3]);
      }
    });
    put(tank,panorama(fish),[0,2.52,-1.7],[10.04,4.55,1]);
    const glass=put(tank,BOX(10.04,4.48,3.41,fish?'#91e5ff':'#d1efda',{transparent:true,opacity:.105,depthWrite:false,roughness:.09}),[0,2.56,0]);
    glass.name=fish?'glass-tank':'glass-bugbox';
    if(!fish)put(tank,M.CYL(.52,.58,9.95,'#653e22'),[0,.87,.22],1,[0,0,Math.PI/2+.044]);
    const group=pack(tank,kind,residents(kind,ids,cm).slice(0,pageSize));
    g.userData.anim=t=>{if(!ENGINE.E.camLook)group.move(t);};
    g.userData.box=[fish?2.6:2.2,.9];
    return g;
  }

  // 유리를 누르면 전시대 앞의 기존 상호작용 위치로 걸어간다.
  ENGINE.E.sceneHooks.push((scene,area)=>{
    if(area.id!=='home')return;
    for(const en of ENGINE.E.ents){
      if(en.kind==='spot' && (en.id==='tank'||en.id==='bugbox'))
        en.tapLabel=scene.getObjectByName('glass-'+en.id);
    }
  });

  async function open(g,s,kind,auto) {
    const fish=kind==='fish', E=g.E, oldLook=E.camLook;
    let changed=false;
    function moveIn(){
      if(!deposit(s,kind))return;
      changed=true;
      g.save();
      if(!auto)g.AU.play('level');
    }
    if(auto){moveIn();if(changed)g.refreshArea();return;}

    const {scene,backdrop,log,drift}=studio(fish);
    const title=fish?'거실 어항':'곤충 채집통';
    const m=g.modal(`<section role="dialog" aria-modal="true" aria-label="${title}">
      <header><div><h2>${title}</h2><small data-total></small></div>
        <button data-put></button><button data-pause></button><button data-x>닫기</button>
      </header>
      <div class="habField"></div>
      <footer aria-live="polite"></footer>
    </section>`,'habitatView '+(fish?'aquatic':'vivarium'));
    const find=q=>m.querySelector(q), field=find('.habField'), footer=find('footer'), ov=m.parentNode;
    ov.classList.add('observing');
    E.keys={};
    let t=0, page=0, selected=null, turn=0, tilt=0, items=[], display, down;
    let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const buffers=[];
    const stage={own(o){buffers.push(o);return o;}};
    function clear(){
      if(display)scene.remove(display.group);
      for(const obj of buffers)obj.dispose();
      buffers.length=0;
    }
    function follow(dt){
      if(!paused)t+=Math.min(.075,dt);
      const ratio=g.EN.cam.aspect, h=Math.max(5.45,10.17/ratio), w=h*ratio;
      look.fov=360/Math.PI*Math.atan(h/20);
      backdrop.scale.set(w*1.23,h*1.23,1);
      if(log)log.scale.y=Math.max(1,w/11);
      drift(t);
      if(!selected)display.move(t);
      else {
        const {pivot:p,span,fly}=selected;
        selected.pose(t*.65);
        const spanLimit=Math.min(1,field.clientHeight/504*.20+.8);
        // 세로로 돌아선 물고기가 조작부에 가려지지 않도록 회전각에 맞춰 물러난다.
        const yaw=(fish ? .27 : fly ? 0 : -.84)+turn+.13*Math.sin(t*.75);
        const pitch=(fish ? .08 : fly ? 1.19 : selected.id==='ladybug' ? 1.28 : .82)+tilt;
        const fishSize=5.16/(1+.74*Math.abs(Math.sin(yaw)*Math.sin(pitch)));
        p.scale.setScalar((fish ? fishSize : fly ? 3.12 : 2.85)*spanLimit/span);
        p.position.set(0,2.61+.055*Math.sin(t*1.32),1.2);
        p.rotation.set(pitch,yaw,0);
      }
    }
    const look={scene,from:[0,2.42,10],at:[0,2.42,0],follow};
    const label=it=>it.info.name+(it.cm ? ' · '+it.cm+' cm' : '');
    function updatePause(){find('[data-pause]').textContent=paused?'움직이기':'멈추기';}
    function draw(){
      const n=items.length,pages=Math.ceil(n/pageSize), single=selected!==null;
      const bag=s.bag.filter(i=>i.k===kind && known(kind,i.id)).length;
      find('[data-total]').textContent=n+'마리'+(pages>1?'　'+(page+1)+' / '+pages:'');
      const button=find('[data-put]');
      button.hidden=!bag || single;
      button.textContent='가방에서 '+bag+'마리 넣기';
      updatePause();
      for(const a of display.members){
        a.pivot.visible=!single || a===selected;
        if(a.shade)a.shade.visible=!single;
      }
      if(log)log.visible=!single;
      if(single){
        const it=items[page*pageSize+selected.index];
        footer.innerHTML=`<span>손가락으로 돌려 보세요</span><div class="habNote"><div><strong>${label(it)}</strong>
          <p>${it.info.desc}</p></div><button data-all>함께 보기</button></div>`;
      }else if(!n){
        footer.innerHTML='<div class="habNote">'+(bag ? '가방 속 친구를 여기에 넣어 보세요.' :
          fish ? '관평천에서 낚시하고 물고기를 가방에 담아 와요.' : '곤충을 잡아서 가방에 담아 와요.')+'</div>';
      }else{
        const names=display.members.map(a=>`<button data-pick="${a.index}">${label(items[page*pageSize+a.index])}</button>`).join('');
        footer.innerHTML=`<span>${fish?'물고기나':'곤충이나'} 이름을 누르면 가까이 볼 수 있어요</span>
          <div class="habRow">${pages>1?'<button data-step="-1" aria-label="이전">‹</button>':''}
          ${names}${pages>1?'<button data-step="1" aria-label="다음">›</button>':''}</div>`;
      }
      follow(0);
    }
    function load(offset) {
      clear();
      items=residents(kind,fish?s.home.fish:s.home.bugs,fish?s.home.fishCm:null);
      const pages=Math.ceil(items.length/pageSize)||1;
      page=(offset+pages)%pages;
      selected=null;
      display=pack(scene,kind,items.slice(page*pageSize,(page+1)*pageSize),stage);
      draw();
    }
    function choose(a){
      selected=a;turn=tilt=0;
      draw();
    }
    field.onpointerdown=e=>{
      if(!e.isPrimary)return;
      field.setPointerCapture(e.pointerId);
      down={x:e.clientX,y:e.clientY,turn,tilt};
    };
    field.onpointermove=e=>{
      if(!selected||!down||!e.isPrimary)return;
      turn=down.turn+(e.clientX-down.x)*.012;
      tilt=Math.max(-1.4,Math.min(1.4,down.tilt+(e.clientY-down.y)*.009));
    };
    field.onpointercancel=()=>{down=null;};
    field.onpointerup=e=>{
      if(!down||!e.isPrimary)return;
      down=null;
      if(selected)return;
      const r=m.getBoundingClientRect();
      const mouse=new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height);
      const ray=new T.Raycaster();
      ray.setFromCamera(mouse,g.EN.cam);
      scene.updateMatrixWorld();
      const hit=ray.intersectObjects(display.members.map(a=>a.pivot),true)[0];
      if(hit){
        let p=hit.object;
        while(p.parent!==display.group)p=p.parent;
        choose(display.members.find(a=>a.pivot===p));
        return;
      }
      // 작은 송사리와 투명한 날개도 손끝으로 누를 수 있도록 중심에서 24px까지 허용한다.
      let best, nearest=24;
      for(const a of display.members){
        const v=a.pivot.position.clone().project(g.EN.cam);
        const dist=Math.hypot((v.x-mouse.x)*r.width/2,(v.y-mouse.y)*r.height/2);
        if(dist<nearest){best=a;nearest=dist;}
      }
      if(best)choose(best);
    };
    function key(e){
      if(e.key!=='Escape')return;
      e.preventDefault();e.stopImmediatePropagation();
      find(selected?'[data-all]':'[data-x]').click();
    }
    try {
      E.camLook=look;
      load(0);
      addEventListener('keydown',key,true);
      await new Promise(resolve=>{
        m.onclick=e=>{
          const b=e.target.closest('button');
          if(!b)return;
          const d=b.dataset;
          if('x' in d)resolve();
          else if('put' in d){
            moveIn();load(0);
            const hint=footer.querySelector('span');
            if(hint)hint.textContent=(fish?'어항':'채집통')+'에 넣었어요! 이름을 눌러 살펴보세요.';
          }
          else if('step' in d)load(page+Number(d.step));
          else if('pick' in d)choose(display.members[Number(d.pick)]);
          else if('all' in d)choose(null);
          else if('pause' in d){paused=!paused;updatePause();}
        };
      });
    }finally{
      removeEventListener('keydown',key,true);
      clear();
      E.camLook=oldLook;
      E.keys={};
      ov.classList.remove('observing');
      g.closeModal(m);
      if(changed)g.refreshArea();
    }
  }
  window.HABITATS={furniture,open};
})();

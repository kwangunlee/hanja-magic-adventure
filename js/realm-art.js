// 글월나라의 길과 풍경. 지도·충돌·채집 위치가 정해진 뒤에 그림만 더한다.
(() => {
  const T=THREE, {E}=ENGINE, {geo,mat,put,batchDollParts:batch}=MODELS;
  const tau=Math.PI*2, sides=[-1,1];
  const realms={
    // 장, 길 가장자리, 길 바탕, 디딤돌, 빛, 멀리 보이는 산등성이
    fire:     [1,'#582e30','#975844','#b87751','#ffca66','#55333a'],
    river:    [2,'#673e29','#9b693c','#c4935e','#fff1b7','#546558'],
    forest:   [3,'#263f30','#70643e','#9f8c53','#b9f181','#18433f'],
    mountain: [4,'#443940','#695852','#927f6b','#ffdb94','#565466'],
    sky:      [5,'#43457a','#575993','#868ac9','#fff4bb','#767ba7'],
    castle:   [6,'#29132f','#482246','#6a3967','#ffcf84','#241833']
  };

  // 단단한 돌길은 거의 곧게, 흙길은 기존 디딤돌을 따라 부드럽게 휜다.
  function track(id,x){
    if(id==='river')return 6+.43*Math.sin((x+38)*.23)-.36*Math.sin(x*.4);
    if(id==='forest')return 1.04*Math.sin(x*.18)+.44*Math.sin(x*.43);
    if(id==='sky')return .78*Math.sin(x*.18);
    if(id==='mountain')return .74*Math.sin(x*.18);
    return 0;
  }
  function trailMap(area,done){
    const id=area.id, [chapter,edge,earth,paver,sun]=realms[id];
    const river=id==='river', sky=id==='sky', castle=id==='castle', forest=id==='forest';
    const worldX=96, worldZ=24, centerZ=river?4:0, res=2048;
    const c=document.createElement('canvas');c.width=res;c.height=res/4;
    const ctx=c.getContext('2d'),rng=WORLD.rng(840+chapter);
    ctx.scale(res/worldX,res/worldX);ctx.translate(worldX/2,worldZ/2-centerZ);
    ctx.lineCap='round';ctx.lineJoin='round';
    function dot(x,z,w,d,color,a=0){
      ctx.beginPath();ctx.ellipse(x,z,w,d,a,0,tau);ctx.fillStyle=color;ctx.fill();
    }
    function paint(points,color,width){
      ctx.beginPath();for(const [x,z] of points)ctx.lineTo(x,z);
      if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
      else {ctx.closePath();ctx.fillStyle=color;ctx.fill()}
    }
    function wash(x,z,w,d,color){
      ctx.save();ctx.translate(x,z);ctx.scale(w,d);
      const g=ctx.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    // 평평한 바닥에 골짜기의 그늘, 바람이 지나간 결, 이끼 군락을 그린다.
    const bank=river?(done?'#36804c':'#b5863c'):forest?'#75a531':sky?'#7267bd':castle?'#912862':paver;
    for(const side of sides){
      for(let x=-48;x<50;x+=3.1){
        const z=track(id,x)+side*(7+1.8*Math.sin(.47*x));
        wash(x,z,5+rng()*3,3+rng()*3,edge+'86');
        wash(x+1,z-side*2,2+rng()*2,2.7,bank+'80');
      }
      for(let i=0;i<93;i++){
        const x=rng()*93-46.5,z=track(id,x)+side*(3+rng()*6);
        const col=i%3?edge+'26':bank+'48';
        for(let j=0;j<4;j++)dot(x+rng()*1.4,z+.9*rng(),.24+rng()*.65,.15+rng()*.25,col,rng()*.7-.35);
      }
    }
    // 원래 갈림길은 주 경로와 만나는 부분을 제외하고 그대로 드러낸다.
    for(const path of area.paths||[]){
      if(path.w>2)continue;
      paint(path.pts,edge+'52',path.w+.24);
      paint(path.pts,path.col,path.w);
      paint(path.pts,paver+'79',path.w-.31);
      for(let j=1;j<path.pts.length;j++){
        const [x,z]=path.pts[j-1],[u,v]=path.pts[j],n=Math.ceil(Math.hypot(u-x,v-z)*1.2);
        for(let k=0;k<n;k++){
          const t=k/n;
          dot(x+t*(u-x),z+t*(v-z),.3+rng()*.11,.24,paver+'aa',rng()-.5);
        }
      }
    }
    const along=(x,d)=>[x,track(id,x)+d];
    if(!castle){
      // 바탕과 돌 사이 틈은 한 장에 그려 맨땅이 네모나게 잘리는 곳을 없앤다.
      const edges=[];
      for(let i=0;i<=372;i++){
        const x=i*.25-46.5;
        edges.push([x,2.02+.15*Math.sin(x*1.4)+.2*rng(),.16*Math.cos(x*.73+2)]);
      }
      for(const [extra,color] of [[.7,edge+'47'],[.32,edge+'ab'],[.14,edge],[0,earth]]){
        const flank=s=>edges.map(([x,w,n])=>along(x,n+s*(w+extra*(.64+rng()*.66))));
        paint([...flank(1),...flank(-1).reverse()],color);
      }
      if(forest||river){
        for(let x=-47;x<47;x+=.68){
          wash(x,track(id,x),2.45,2.21,paver+'7c');
          for(const k of sides){
            const z=track(id,x)+k*(1.74+rng()*.43);
            for(let j=0;j<4;j++)dot(x+rng()*.6,z+rng()*.33,.08+rng()*.24,.07+rng()*.06,j%2?edge+'81':bank+'bc',rng());
          }
        }
        for(let i=0;i<108;i++){
          const x=rng()*92-46,z=track(id,x)+(rng()-.5)*3.27;
          const w=.14+rng()*.37,d=.095+rng()*.14,a=rng()*.75-.4;
          dot(x,z+.052,w,d,edge+'70',a);dot(x,z,w,d,sun+'55',a);
        }
      }else if(sky){
        for(let x=-47;x<47;x+=1.25)wash(x,track(id,x),3.6,2.33,paver+'93');
        for(const side of sides){
          for(const [d,col] of [[1.79,'#e6faff'],[1.61,'#d6faff91']])
            paint(edges.map(([x])=>along(x,side*(d+.11*Math.sin(x*1.4)))),col,.059);
          for(let x=-44;x<45;x+=4.3){
            const z=track(id,x)+side*1.34;
            ctx.beginPath();ctx.moveTo(x-2.1,z);
            ctx.bezierCurveTo(x-1,z+side*.32,x-.66,z-.72*side,x,z-side*.46);
            ctx.bezierCurveTo(x+.65,z-.15*side,x-.3,z+.16*side,x-.26,z-.24*side);
            ctx.strokeStyle='#e7f9ffbd';ctx.lineWidth=.08;ctx.stroke();
          }
        }
      }else{
        for(let j=-1;j<=1;j++){
          let x=-47+rng();
          while(x<47){
            const w=.86+rng()*1.46,h=.52+rng()*.075,z=j*1.24+.07*(rng()-.5);
            const a=x+.05,b=x+w-.04,v=.08+.16*rng();
            const shape=[[a,z-h+v],[a+.16,z-h],[b-v,z-h],[b,z-h+v],[b,z+h-.09],[b-.16,z+h],[a+v,z+h],[a,z+h-v]].map(([x,d])=>along(x,d));
            paint(shape,rng()<.35?earth:paver);
            paint(shape.slice(0,4),sun+'63',.052);
            paint(shape.slice(4),edge+'85',.072);
            x+=w;
          }
        }
      }
    }else{
      // 묵왕성은 본래의 연꽃 포석과 금테를 그대로 둔다.
      for(const x of [-38,-30,-22,-10,-2,7,13,21,29,34]){
        for(const s of sides){
          wash(x,s*3.24,2.4,1.75,'#e2654077');
          dot(x,s*3.24,.81,.68,'#1a0a20b2');
        }
      }
    }
    // 길을 따라 드문드문 이어지는 잎 장식. 바닥의 결이 비치게 얕게 새긴다.
    for(const [i,x] of [-33,-17,-4,10,25].entries()){
      if(area.obstacles.some(o=>Math.abs(o.x-x)<2.5))continue;
      ctx.save();
      ctx.translate(x,track(id,x)+(i%2?1:-1)*(castle?2.65:1.23));
      ctx.rotate(Math.atan2(track(id,x+.6)-track(id,x-.6),1.2));
      paint([[-.48,-.25],[.08,-.21],[.49,0],[.08,.21],[-.48,.25],[-.16,0]],edge+'8c');
      paint([[-.34,-.18],[.05,-.14],[.39,0],[.05,.14],[-.34,.18],[-.05,0]],sun+'a4');
      ctx.restore();
    }
    for(let i=0;i<4300;i++){
      const x=rng()*93-46.5,z=(river?2:-10.5)+rng()*(river?10:21);
      const w=.013+rng()**4*.094;
      dot(x,z,w,w*.56,i%2?edge+'50':sun+'68',rng()*tau);
    }
    // 회복 전후의 강물은 별도 모델로 그린다.
    if(river){
      ctx.globalCompositeOperation='destination-out';
      const shore=ctx.createLinearGradient(0,1.7,0,3.4);
      shore.addColorStop(0,'#000');shore.addColorStop(1,'#0000');
      ctx.fillStyle=shore;ctx.fillRect(-48,-8,96,11.4);
    }
    ctx.globalCompositeOperation='destination-in';
    const fade=ctx.createLinearGradient(0,centerZ-12,0,centerZ+12);
    for(const k of [0,.1,.9,1])fade.addColorStop(k,k===0||k===1?'#0000':'#000');
    ctx.fillStyle=fade;ctx.fillRect(-48,centerZ-12,96,24);
    const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
    return tex;
  }

  const stone=geo('landmarkStone',()=>new T.DodecahedronGeometry(1));
  const box=geo('realm-board',()=>new T.BoxGeometry());
  const rod=geo('realm-post',()=>new T.CylinderGeometry(1,1,1,8));
  const bud=geo('realm-seed',()=>new T.OctahedronGeometry(1));
  const cliff=geo('realm-cliff',()=>new T.CylinderGeometry(.72,1,1,7));
  const lens=geo('realm-cloud',()=>new T.SphereGeometry(1,8,5));
  const cone=geo('realm-spire',()=>new T.ConeGeometry(1,1,7));
  const make=(p,shape,c,x,y,z,w,h=w,d=w,tilt=0,yaw=0,pitch=0)=>
    put(p,new T.Mesh(shape,mat(c)),[x,y,z],[w,h,d],[pitch,yaw,tilt]);
  function scenery(parent,key,draw){
    const mesh=batch(parent,'realm-'+key,draw);
    mesh.userData.realm=true;mesh.receiveShadow=true;mesh.name='realm-'+key;
    return mesh;
  }
  // 가로로 뻗은 지형을 넓고 좁은 자락으로 나눠, 돌아보아도 골짜기가 이어지게 한다.
  function rim(g,area,side,done){
    const id=area.id,[n,edge,earth,base,sun,far]=realms[id],r=WORLD.rng(211+n+side*9);
    const leaves=id==='forest'||id==='river';
    for(let i=0;i<27;i++){
      const x=-47+i*3.6+r()*.8,z=side*(area.d*.5+.7+Math.sin(x*.35)*.81);
      const h=.38+r()*.92+(side<0?.53:0);
      if(id==='sky'){
        const top=done?'#f3fbff':'#b8c8e1',low=done?'#c6dcfa':'#9195c1';
        make(g,lens,low,x,.02,z,2.98,h,1.86);
        make(g,lens,top,x+.68,h*.36,z-side*.26,1.51,h*.89,1.35);
      }else if(leaves){
        const tint=done?'#508744':id==='forest'?'#25594b':'#867337';
        make(g,stone,far,x,.03,z,2.9,h,2.31,.06,r());
        make(g,stone,tint,x,h*.38,z,2.19,h*.91,1.87,-.15,r());
        for(let k=0;k<4;k++){
          const a=k*.48-.74;
          make(g,bud,k%2?tint:bankColor(id,done),x+k*.28,h*.38,z-side*1.31,.24,.6+r()*.55,.28,-a);
        }
      }else{
        make(g,stone,far,x,-.18,z,3.13,h*.86,1.91,.11,r());
        make(g,cliff,edge,x+.83,.26,z-side*.39,1.2,h*1.07,.94,-.13,r());
        if(i%2)make(g,stone,earth,x-.72,.11,z-side*1.18,.92,.37,.58,.28,r());
      }
    }
    // 먼 경치는 인물이 갈 수 있는 끝보다 더 뒤에 두고 봉우리의 높이를 다르게 한다.
    for(let i=0;i<11;i++){
      const x=-46+i*9+r()*2,z=side*(23+6*r()),h=3+r()*7;
      if(id==='sky'){
        make(g,lens,done?'#c4e6fe':'#8685ae',x,1,z,9,h*.54,6);
        make(g,lens,done?'#f6fafb':'#a6a6ce',x-1.6,1,z,5.8,h*.75,5);
      }else{
        make(g,stone,far,x,0,z,9,h,7,-.2+r()*.4,r());
        if(id==='mountain')make(g,cone,'#c5d7e5',x,h*.85,z,3.8,h*.58,3.5,.07);
      }
    }
    // 서쪽 입구의 뒤편과 동쪽 끝을 막연히 넓은 바닥 대신 둥근 둔덕으로 잇는다.
    if(side===1&&id==='fire')return;
    for(let i=-4;i<=4;i++){
      const z=i*3,x=side*(47.7+1.15*Math.cos(z*.22));
      if(side===1&&id==='river'&&z<3)continue;
      const color=id==='sky'?(done?'#d2eaff':'#929fc7'):far;
      make(g,id==='sky'?lens:stone,color,x,.1,z,2.54,1.49+r(),2.95,0,.4);
    }
  }
  function bankColor(id,done){
    return done?'#97bd4d':id==='forest'?'#55904b':'#d9af49';
  }
  function forgeYard(g,done){
    for(const x of [-30,-14]){
      const z=x===-30?-5.2:-6.2;
      // 가마 옆 장작의 단면, 숯불을 살린 뒤에 빛나는 구리 주괴
      for(const [a,h] of [[-.24,.2],[.21,.2],[0,.54]]){
        make(g,rod,'#643624',x+2.88+a,h,z,.218,1.86,.218,0,0,Math.PI/2);
        make(g,rod,'#e3ae70',x+2.88+a,h,z+.94,.163,.021,.163,0,0,Math.PI/2);
        make(g,rod,'#a3572c',x+2.88+a,h,z+.951,.079,.016,.079,0,0,Math.PI/2);
      }
      for(const k of [-1,1])make(g,box,'#482829',x+2.88,.34,z+k*.48,.049,.83,.58,Math.PI/2);
      for(let j=0;j<5;j++){
        const y=j>2?.31:.11;
        make(g,box,done?'#e87029':'#635a61',x-2.72+(j>2?j-3.5:j-1)*.29,y,z,.267,.194,.64);
        make(g,box,done?'#ffb647':'#aca1a1',x-2.72+(j>2?j-3.5:j-1)*.29,y+.104,z,.217,.03,.54);
      }
    }
    for(const k of sides)for(let i=0;i<7;i++){
      const z=k*(1.77+i*1.4),h=5.49-i*.47;
      make(g,cliff,i%2?'#533637':'#694440',44.36,h*.36,z,1.4,h,1.2,0,i*.31);
      if(i%2)make(g,bud,done?'#ff8e37':'#ca7736',42.93,1.4,z,.24,.72,.22,.17);
    }
  }
  function bank(g,wet){
    const r=WORLD.rng(87);
    for(let i=0;i<18;i++){
      const x=-43+4.9*i+.77*r(),z=2.82+r()*.58;
      // 강이 말랐을 때에는 빈 조개를, 물이 돌아오면 물가의 연꽃을 볼 수 있다.
      if(wet){
        const y=.107,w=.37+r()*.22,v=-1.7+.6*Math.sin(x*.3);
        make(g,rod,'#36764d',x,y,v,w,.053,w);
        make(g,rod,'#709d42',x+.49,y+.04,v+.21,w*.74,.045,w*.74);
        for(let j=0;j<6;j++){
          const a=j*tau/6;
          make(g,bud,j%2?'#ea6987':'#ffdae2',x+.13*Math.cos(a),.24,v+.13*Math.sin(a),.104,.24,.098,.61,-a);
        }
        make(g,bud,'#ffb222',x,.32,v,.112);
      }else{
        for(let j=-2;j<=2;j++){
          const a=j*.34;
          make(g,stone,j%2?'#e9ac89':'#fff3d6',x+Math.sin(a)*.22,.086,z-Math.cos(a)*.22,.075,.08,.25,0,-a);
        }
        make(g,stone,'#b86d4d',x,.083,z,.116,.078,.092);
      }
      if(i%3===1&&i<16){
        make(g,rod,'#784122',x+.86,.164,z,.176,1.78,.16,Math.PI*.49,.2);
        make(g,rod,'#e4a45f',x+1.74,.18,z-.18,.138,.021,.133,Math.PI*.49,.2);
      }
    }
    // 폭포의 각진 양쪽 어깨와 물줄기가 닿는 자리
    for(const k of sides)for(let j=0;j<4;j++){
      const z=-4+k*(2.6+j*1.3),h=8.32-j*1.03;
      make(g,cliff,j%2?'#595c58':'#796959',46.6,h*.5,z,1.66,h,1.12,-.12,.26*j);
      make(g,stone,wet?'#5c8a3f':'#a3834e',46.1,h,z,1.46,.58,1.21);
    }
    for(let i=0;i<15;i++){
      const z=-5.9+i*.27,h=wet?7.25+r()*.6:.46+r()*2.9;
      make(g,cliff,wet?(i%2?'#72c8dc':'#d8f9ff'):'#68584c',45.69,h*.49,z,.244,h,.264,.04);
      make(g,stone,wet?'#fffaf0':'#84715b',45.32-r()*.43,.19,z,.53,.23+r()*.32,.51);
    }
  }
  function mushroom(g,x,z,h,done){
    make(g,cliff,'#ead7ac',x,.43*h,z,.12*h,h,.12*h,-.1);
    make(g,lens,'#ffdd8f',x-.086*h,h*.88,z,h*.52,h*.12,h*.52);
    make(g,lens,done?'#de5d34':'#4460b6',x-.086*h,h,z,h*.565,h*.29,h*.565);
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      make(g,stone,i%2?'#ffdd9c':'#c9fff4',x+h*(Math.sin(a)*.409-.086),h*1.191,z+h*Math.cos(a)*.409,h*.078,h*.048,h*.076);
    }
  }
  function grove(g,done){
    for(const x of [-35,-25,-8,4,14,25,34]){
      const z=-8.4+Math.sin(x*.3)*.68;
      mushroom(g,x,z,1.97+.66*Math.cos(x),done);
      mushroom(g,x+.96,z+.64,.89,done);
      for(let j=-4;j<=4;j++){
        const a=j*.35;
        make(g,bud,j%2?'#2c754b':'#77a735',x-.38+.47*Math.sin(a),.21,z+1.2,.093,.56,.13,-a);
      }
    }
  }
  function highPass(g,lit){
    for(let j=0;j<12;j++){
      const x=18.61+j*.91;
      for(let k=0;k<2+j%3;k++)make(g,box,(j+k)%2?'#746d66':'#968471',x+k%2*.24,1.05+k*.38,-8.38,.88,.355,.77);
    }
    for(const x of [19.36,28.17]){
      make(g,rod,'#54312a',x,2,-8.19,.075,4,.075);
      make(g,bud,'#ecbe5c',x,4.14,-8.19,.145,.284,.145);
      make(g,box,'#b23a24',x+.48,3.35,-8.2,.87,.75,.072);
      make(g,box,'#fcca68',x+.48,3.36,-8.15,.36,.36,.044,Math.PI*.25);
    }
    for(const k of sides){
      make(g,cliff,'#665744',30+k*.55,.57,8.5,.46,1.14,.53,-k*.22);
      if(lit)make(g,bud,'#ffad23',30+k*.6,1.36,8.5,.26,.61,.22,-k*.39);
    }
  }
  function chimes(g){
    for(const x of [-37,-26,-12,3,14,32,41]){
      const z=-8.69;
      // 풍경 아래 꼬리표의 방향을 길을 따라 조금씩 달리한다.
      make(g,rod,'#4c508c',x,1.71,z,.074,3.42,.078);
      make(g,rod,'#585989',x+.48,3.17,z,.07,1.64,.07,-1.37);
      make(g,rod,'#7d5084',x+.95,2.91,z,.022,.71,.022);
      make(g,cliff,'#d18b35',x+.95,2.38,z,.32,.53,.32);
      make(g,rod,'#ffcc70',x+.95,2.13,z,.36,.095,.36);
      make(g,bud,'#7fe5ed',x+.95,1.94,z,.14,.21,.14);
      make(g,box,'#207fba',x+1.08,1.48,z,.21,.64,.07,.41,.13*x);
      make(g,lens,'#e1efff',x,.1,z,.56,.42,.64);
    }
  }
  function hanging(g){
    for(const [x,z] of [[-32,-8],[-22,-9],[0,-8],[8,-9],[30,-8],[40,-9]]){
      make(g,rod,'#cea65d',x,3.73,z+.63,.075,2.15,.075,Math.PI/2);
      make(g,box,'#641637',x,2.54,z+.65,1.49,2.34,.076);
      for(const k of sides)make(g,box,'#f0bd54',x+k*.62,2.54,z+.7,.04,2.3,.025);
      make(g,box,'#cf803a',x,2.54,z+.71,.74,.74,.034,.785);
      make(g,box,'#451838',x,2.54,z+.75,.56,.56,.034,.785);
      make(g,bud,'#ffdf74',x,2.54,z+.78,.16,.35,.095);
      for(let j=-2;j<=2;j++)make(g,bud,'#a52442',x+j*.287,1.37,z+.64,.154,.48-.09*Math.abs(j),.064);
    }
  }
  // 갈 때마다 새 지형을 굽지 않고 현재 길 하나만 보관한다.
  let road=null;
  E.sceneHooks.push((scene,area,S)=>{
    const id=area.id,style=realms[id];
    if(area.group!=='glwol'||!style)return;
    const done=!!S.flags['c'+style[0]+'done'],key=id+done;
    if(road?.key!==key){
      if(road){road.material.map.dispose();road.material.dispose()}
      road={key, material:new T.MeshStandardMaterial({map:trailMap(area,done),roughness:1,transparent:true,depthWrite:false})};
    }
    for(const side of sides)scenery(scene,key+'-rim-'+side,g=>rim(g,area,side,done));
    const lit=id==='mountain'&&!S.flags.kum_done;
    scenery(scene,key+'-landmark-'+lit,g=>{
      if(id==='fire')forgeYard(g,done);
      if(id==='river')bank(g,done);
      if(id==='forest')grove(g,done);
      if(id==='mountain')highPass(g,lit);
      if(id==='sky')chimes(g);
      if(id==='castle')hanging(g);
    });
    const height=id==='castle'?.023:.049;
    const plane=put(scene,new T.Mesh(geo('realm-trail',()=>new T.PlaneGeometry(96,24)),road.material),[0,height,id==='river'?4:0],1,[-Math.PI/2,0,0]);
    plane.name='realm-trail';plane.userData.realm=true;plane.receiveShadow=true;plane.renderOrder=-2;
  });
})();

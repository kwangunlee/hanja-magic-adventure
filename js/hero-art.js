// 한자 마법 대모험 • 주인공 전용 인형과 붓돌이
(() => {
  const T = THREE, M = MODELS, { B, put, geo, mat } = M;
  const original = {heroBoy:B.heroBoy, heroGirl:B.heroGirl, butdol:B.butdol};
  const pink = '#b75765', red = '#ce1642', gold = '#ffbd41', ink = '#251c30',
    hair = '#191526', blue = '#237299', navy = '#173552', ivory = '#fff6dc', skin = '#ffcea5';
  const group = (p,x=0,y=0,z=0) => put(p,new T.Group(),[x,y,z]);
  function bead(p,c,x,y,z,w,h=w,d=w,angle=0,n=12) {
    const g = geo('doll'+n,()=>new T.SphereGeometry(1,n,n*2/3));
    return put(p,new T.Mesh(g,mat(c)),[x,y,z],[w,h,d],[0,0,angle]);
  }
  // 같은 관절에 고정된 장식은 색을 꼭짓점에 담아 한 번에 그린다.
  function batch(p,key,draw) {
    const shape = geo('doll-'+key,()=>{
      const part = new T.Group(), pos=[], norm=[], colors=[], indices=[];
      draw(part);
      part.updateMatrixWorld();
      part.traverse(m=>{
        if(!m.isMesh) return;
        const g=m.geometry.clone().applyMatrix4(m.matrixWorld), offset=pos.length/3;
        pos.push(...g.attributes.position.array);
        norm.push(...g.attributes.normal.array);
        for(let i=0;i<g.attributes.position.count;i++) m.material.color.toArray(colors,colors.length);
        if(g.index) for(const i of g.index.array) indices.push(offset+i);
        else for(let i=0;i<g.attributes.position.count;i++) indices.push(offset+i);
        g.dispose();
      });
      const out=new T.BufferGeometry();
      for(const [name,data] of Object.entries({position:pos,normal:norm,color:colors}))
        out.setAttribute(name,new T.Float32BufferAttribute(data,3));
      return out.setIndex(indices);
    });
    return put(p,new T.Mesh(shape,mat('#ffffff',{vertexColors:true})));
  }
  M.batchDollParts = batch;
  // 회전체의 세로 주름과 곡선, 붓끝의 먹 번짐
  function lathe(p,key,rows,folds,depth) {
    const shape=geo('silk-'+key,()=>{
      const points=rows.map(([r,y])=>new T.Vector2(r,y));
      const g=new T.LatheGeometry(points,64), a=g.attributes.position, colors=[];
      for(let i=0;i<a.count;i++) {
        const [,y,c,bend=0]=rows[i%rows.length], th=Math.floor(i/rows.length)*Math.PI/32;
        const wave=Math.cos(folds*th), r=1+depth*wave;
        a.setXYZ(i,a.getX(i)*r+bend,y,a.getZ(i)*r);
        new T.Color(c).multiplyScalar(.93+.07*wave).toArray(colors,colors.length);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.computeVertexNormals();
      return g;
    });
    return put(p,new T.Mesh(shape,mat('#ffffff',{vertexColors:true})));
  }
  function bow(p,x,y,z,size) {
    const knot=group(p,x,y,z);
    knot.scale.setScalar(size);
    for(const s of [-1,1]){
      bead(knot,red,s*.064,.015,0,.074,.039,.034,s*.4);
      bead(knot,red,s*.034,-.085,0,.027,.112,.016,s*.25);
    }
    bead(knot,gold,0,0,.025,.038);
    return knot;
  }
  function expression(u,p,r) {
    const f=u.face=M.face(p,{x:0,y:0,z:0,r},{sp:r*.386,er:r*.176,ey:-r*.073,brow:ink});
    f.keepBrows=true;
    for(const {e,ball,hl} of f.eyes){
      ball.geometry=geo('iris'+r,()=>new T.SphereGeometry(f.er,16,12));
      ball.material=mat('#261526',{roughness:.24});
      // 눈꺼풀과 반사광도 눈동자와 함께 깜빡인다.
      hl.position.set(-f.er*.29,f.er*.35,f.er*.91);
      ball.add(hl);
      bead(ball,'#995637',0,-f.er*.48,f.er*.75,f.er*.52,f.er*.29,f.er*.15);
      bead(ball,'#ffffff',f.er*.37,-f.er*.35,f.er*.93,f.er*.14);
      bead(ball,ink,0,f.er*.72,0,f.er*1.08,f.er*.29,f.er*.6);
    }
    for(const b of f.brows){
      const m=b.children[0];
      m.geometry=geo('brow'+r,()=>new T.SphereGeometry(f.er,12,8));
      m.scale.set(.92,.22,.3);
      b.position.y-=r*.03;
    }
    f.mouth.position.y+=r*.07;
    f.mouth.position.z+=r*.045;
  }
  // 꽃잎과 씨앗은 옷과 함께 묶어서 그린다.
  function blossom(p,x,y,z,size) {
    const flower=group(p,x,y,z);
    for(let j=0;j<5;j++){
      const a=j*Math.PI*2/5;
      bead(flower,ivory,.6*Math.sin(a),.6*Math.cos(a),0,.32,.45,.14,-a,8);
    }
    bead(flower,gold,0,0,.1,.34,.34,.18,0,8);
    flower.scale.setScalar(size);
  }
  function shoe(p,trim) {
    bead(p,ink,0,-.343,.043,.093,.075,.144);
    bead(p,trim,0,-.32,.11,.083,.056,.087);
    bead(p,ivory,0,-.324,.191,.046,.027,.037);
  }
  // 발 디딜 곳을 먼저 정하고 허벅지와 종아리가 그 사이에서 접히도록 한다.
  function stepLegs(root,tag,trim){
    const u=root.userData, base=group(root), down=new T.Vector3(0,-1,0);
    const delta=new T.Vector3(), bend=new T.Vector3(), dir=new T.Vector3();
    const limbs=[-1,1].map(side=>{
      const thigh=group(base), shin=group(base), foot=group(base);
      foot.name='ankle'+side;
      for(const part of [thigh,shin]){
        bead(part,ivory,0,-.108,0,.092,.154,.091);
      }
      put(shin,M.CYL(.077,.068,.05,trim),[0,-.185,0]);
      const sock=group(foot,0,.343,-.043);
      batch(sock,tag+'-shoe',p=>shoe(p,trim));
      return {side,thigh,shin,foot};
    });
    base.visible=false;
    function segment(part,end){
      dir.subVectors(end,part.position);
      part.scale.y=dir.length()/.216;
      part.quaternion.setFromUnitVectors(down,dir.normalize());
    }
    return (o,turn,stride,run)=>{
      const ride=o.ride, bike=ride==='bike', board=ride==='skate', g=u.gait;
      base.visible=!!ride || (o.distance!=null && stride>.01);
      for(const leg of u.legs)leg.visible=!base.visible;
      if(!base.visible)return;
      base.rotation.z=ride ? -turn*(board ? .045 : .038) : 0;
      for(const {side:s,thigh,shin,foot} of limbs){
        const rear=s>0;
        foot.rotation.set(0,0,0);
        thigh.position.set(.102*s+u.body.position.x,u.body.position.y+u.hip,u.body.position.z+u.hip*Math.sin(u.body.rotation.x));
        if(bike){
          foot.position.set(.147*s,.278-s*.09*Math.cos(g)+.091,.05-s*.09*Math.sin(g));
        }else if(board){
          // 출발할 때 뒷발로 한 번 밀고, 다시 판 위에 올려 옆으로 선다.
          const t=u.launch, out=rear?Math.sin(t*Math.PI):0;
          const push=out*out;
          thigh.position.set(.031*s,u.body.position.y+u.hip-.01,-.135*s);
          foot.position.set(.026*s+.342*out,.281-.203*push,-.212*s-.259*out*Math.tanh(3.55*(t-.5)*Math.PI));
          foot.rotation.y=(rear?1.34:.94)*(1-out);
        }else if(ride==='kick'){
          // 약 0.46만큼 지면을 뒤로 밀고 한 발로 활주하며 다음 발 구름을 준비한다.
          const d=u.kickDistance;
          const push=Math.min(.232,Math.max(-.232,d));
          const off=Math.max(0,Math.abs(d)-.232);
          const lift=Math.sin(Math.min(1,off/.94)*Math.PI/2)**2;
          const z=-.058-push*Math.cos(Math.PI*.5*Math.min(1,off/3));
          foot.position.set(rear ? .281 : -.024,rear ? .077+.153*lift*u.mv : .261,rear ? z*u.mv : .119);
          if(rear)foot.rotation.x=lift*.18*u.mv;
        }else{
          // 지지 구간에서 발을 이동 거리만큼 뒤로 보내 바닥에서 미끄러지지 않게 한다.
          const a=Math.atan2(Math.sin(g)*(-s),Math.cos(g)*(-s));
          const contact=Math.PI*.5*(1-.52*run);
          const swing=Math.max(0,(Math.abs(a)-contact)/(Math.PI-contact));
          const lift=Math.sin(Math.PI*.5*swing);
          const z=Math.min(contact,Math.abs(a))*u.stepLength/Math.PI;
          const follow=(.065+.093*run)*Math.sin(Math.PI*swing);
          foot.position.set(s*.102,.077+lift*lift*(.124+.095*run)*stride,
            .043-Math.sign(a)*(z*(1-lift*lift)+follow)*stride);
          foot.rotation.x=lift*lift*(.15+.32*run)*stride;
        }
        // 무릎 방향을 다리 축에 수직인 평면에 투영한다.
        delta.subVectors(foot.position,thigh.position);
        const half=delta.length()*.5;
        delta.normalize();
        bend.set(Math.sin(foot.rotation.y),0,Math.cos(foot.rotation.y));
        bend.addScaledVector(delta,-bend.dot(delta)).normalize();
        shin.position.lerpVectors(thigh.position,foot.position,.5)
          .addScaledVector(bend,Math.sqrt(Math.max(0,.311*.311-half*half)));
        segment(thigh,shin.position);
        segment(shin,foot.position);
      }
    };
  }
  function child(girl) {
    const root=M.rig({h:1.78}),u=root.userData,b=u.body,head=u.head=group(b,0,1.448);
    u.hip=.662;
    head.scale.set(.553,.587,.574);
    const top=girl?pink:blue, trim=girl?'#742648':navy, tag=girl?'girl':'boy';
    batch(head,tag+'-head',p=>{
      bead(p,skin,0,0,0,.46,.444,.46,0,30);
      bead(p,hair,0,.075,-.074,.497,.475,.46,0,27);
      bead(p,skin,0,-.127,.44,.032,.024,.027);
      for(const s of [-1,1]){
        bead(p,skin,s*.446,-.074,0,.073,.091,.057);
        bead(p,'#f28d78',s*.465,-.073,.043,.034,.05,.018);
        bead(p,ink,s*.397,.089,.14,.096,.205,.137,-s*.2);
        bead(p,hair,s*.312,.27,.284,.108,.221,.104,s*.64);
        bead(p,ink,s*.185,.351,.31,.138,.197,.105,s*.88);
      }
      for(let i=-3;i<=3;i++){
        const a=i*.285;
        bead(p,i%2?hair:ink,.427*Math.sin(a),.034+.046*Math.cos(i*2),-.076-.407*Math.cos(a),.113,.328,.109,-a*.34);
      }
      bead(p,ink,-.054,.312,.373,.115,.222,.092,-.87);
      bead(p,'#413142',-.07,.392,.447,.064,.014,.009,.67);
      if(girl){
        for(let i=0;i<5;i++){
          const a=i*2*Math.PI/5;
          bead(p,i%2?ivory:pink,.361+.067*Math.cos(a),.252+.067*Math.sin(a),.342,.049);
        }
        bead(p,gold,.361,.252,.375,.042);
      }else{
        bead(p,red,0,.518,-.068,.158,.057,.152);
        bead(p,hair,0,.623,-.09,.164,.116,.143);
        bead(p,gold,0,.519,.082,.035);
        bow(p,0,.507,-.22,.9);
      }
    });
    expression(u,head,.46);
    u.child=true;
    u.elbows=[];
    u.stepLegs=stepLegs(root,tag,trim);
    // 손잡이를 몸 좌표로 되돌려 기울어진 상태에서도 양손을 손잡이 중심에 둔다.
    const down=new T.Vector3(0,-1,0),axis=new T.Vector3(0,0,1),grip=new T.Vector3(),inverse=new T.Matrix4();
    u.grasp=(ride,turn)=>{
      const bike=ride==='bike';
      b.updateMatrix();inverse.copy(b.matrix).invert();
      for(const [i,arm] of u.arms.entries()){
        grip.set(i ? .307 : -.307,bike ? .914 : .926,bike ? .25 : .389);
        grip.applyAxisAngle(axis,-turn*.038).applyMatrix4(inverse).sub(arm.position);
        arm.scale.y=grip.length()/.335;
        arm.quaternion.setFromUnitVectors(down,grip.normalize());
      }
    };
    if(girl){
      u.braid=group(head,0,.083,-.43);
      batch(u.braid,'braid',p=>{
        for(let i=0;i<5;i++) bead(p,i%2?ink:hair,(i%2-.5)*.064,-.103*i,0,.128-i*.011,.124,.11);
        bow(p,0,-.43,-.09,1.23);
        bead(p,hair,0,-.541,0,.076,.111,.073);
      });
      u.skirt=group(b,0,.824);u.skirt.scale.set(.78,1.43,.754);
      batch(u.skirt,'skirt-flowers',p=>{
        for(let i=0;i<11;i++){
          const a=i*2*Math.PI/11, g=group(p);
          g.rotation.y=a;
          blossom(g,0,-.26,.414,.043);
          blossom(g,.058,-.204,.398,.021);
        }
      });
      lathe(u.skirt,'skirt',[[0,-.392,navy],[.4,-.392,navy],[.419,-.37,gold],[.422,-.355,ivory],[.424,-.34,blue],[.378,-.154,blue],[.304,-.126,blue],[.232,-.074,navy],[.184,0,navy],[0,0,blue]],16,.031);
    }
    batch(b,tag+'-jacket',p=>{
      put(p,new T.Mesh(M.jacket(),mat(top)),[0,-.04,0],[.97,.968,.974]);
      put(p,M.CYL(.079,.096,.18,skin),[0,1.173,0]);
      put(p,M.CYL(.197,.228,.077,trim),[0,.778,0],[1,1,.821]);
      put(p,M.CYL(.226,.229,.012,gold),[0,.745,0],[1,1,.831]);
      // 사선으로 어깨를 지나는 등짐 끈과 뒤쪽의 매듭
      if(!girl)for(const s of [-1,1]){
        bead(p,trim,.126*s,1.01,-.114,.032,.176,.034,s*.352);
        bead(p,gold,.143*s,1.061,-.133,.034,.023,.021);
      }
      const details=group(p,0,.309,0);details.scale.set(.694,1,.623);
      for(const s of [-1,1]){
        bead(details,ivory,s*.084,.759,.247,.045,.174,.026,-s*.69);
        bead(details,trim,s*.121,.746,.24,.026,.17,.022,-s*.69);
      }
      bow(details,.081,.649,.299,.91);
      if(!girl){
        const scroll=group(details,0,.598,-.313);
        scroll.rotation.z=.97;scroll.scale.set(1,1.15,1);
        put(scroll,M.CYL(.082,.082,.55,ivory),[0,0,0]);
        for(const s of [-1,1]){
          put(scroll,M.CYL(.091,.091,.048,gold),[0,s*.27,0]);
          put(scroll,M.CYL(.087,.087,.035,red),[0,s*.085,0]);
        }
      }
    });
    for(const s of [-1,1]){
      const leg=group(b,s*.102,u.hip),arm=group(b,s*.203,1.072);
      arm.scale.set(.719,1.356,.71);
      arm.rotation.z=s*.168;
      u.legs.push(leg); u.arms.push(arm);
      batch(leg,tag+'-leg',p=>{
        put(p,new T.Mesh(M.cut('hero-pants',[[-.533,.051,.05],[-.49,.074,.073],[-.402,.091,.093],[-.304,.08,.086,.01],[-.191,.103,.103],[.034,.103,.111],[.073,0,0]]),mat(ivory)));
        put(p,M.CYL(.08,.069,.061,trim),[0,-.492,0]);
        shoe(group(p,0,.42-u.hip),trim);
      });
      bead(arm,top,0,-.094,0,.116,.168,.12);
      const elbow=group(arm,0,-.146);
      u.elbows.push(elbow);
      batch(elbow,tag+'-forearm',part=>{
        const p=group(part,0,.146);
        put(p,M.CYL(.106,.137,.16,top),[0,-.18,0]);
        put(p,M.CYL(.138,.138,.035,trim),[0,-.247,0]);
        put(p,M.CYL(.137,.131,.037,ivory),[0,-.281,0]);
        if(girl) blossom(p,0,-.15,.135,.042);
        else for(let j=-1;j<=1;j++) bead(p,gold,.047*j,-.18+.025*(1-Math.abs(j)),.13,.015,.026,.008,.72,8);
        bead(p,skin,0,-.335,0,.085,.085,.088);
      });
    }
    return finish(root);
  }
  function sculptedBrush(){
    const root=M.rig({h:1.77,float:true}),u=root.userData,b=u.body;
    function joint(name) {
      const [pivot,count,bytes]=window.BRUSH_PARTS[name];
      const g=geo('butdol-'+name,()=>{
        const raw=Uint8Array.from(atob(bytes),s=>s.charCodeAt(0)), view=new DataView(raw.buffer);
        const pos=[], normals=[], colors=[], indices=[];
        for(let i=0;i<count*12;i+=12) for(let j=0;j<3;j++){
          pos.push(view.getInt16(i+2*j,true)/30000);
          normals.push(view.getInt8(i+6+j)/127);
          colors.push((raw[i+9+j]/255)**2);
        }
        for(let i=count*12;i<raw.length;i+=2) indices.push(view.getUint16(i,true));
        const out=new T.BufferGeometry();
        for(const [attr,values] of Object.entries({position:pos,normal:normals,color:colors}))
          out.setAttribute(attr,new T.Float32BufferAttribute(values,3));
        return out.setIndex(indices);
      });
      const anchor=group(b,...pivot);
      put(anchor,new T.Mesh(g,mat('#ffffff',{vertexColors:true,roughness:.46})));
      return anchor;
    }
    u.sculpt=joint('Body');
    u.tip=joint('Tip');
    u.knot=joint('Top');
    u.arms.push(joint('Left'),joint('Right'));
    expression(u,group(b,0,1.113,.004),.274);
    u.face.mouth.position.z=.285;
    for(const brow of u.face.brows) brow.position.z+=.014;
    u.sparks=group(b);
    for(const s of [-1,1]){
      bead(b,'#ff9279',s*.169,1.007,.203,.043,.022,.012);
      put(u.sparks,new T.Mesh(geo('spark',()=>new T.OctahedronGeometry(.035)),mat(gold,M.GLOW(gold,.65))),[s*.43,.48+s*.12,0],[.8,1.8,.8]);
    }
    return finish(root);
  }
  function brush(){
    if(window.BRUSH_PARTS) return sculptedBrush();
    const root=M.rig({h:1.63,float:true}),u=root.userData,b=u.body;
    lathe(b,'bamboo',[[0,.54,ink],[.253,.54,ink],[.28,.573,gold],[.28,.6,ivory],[.273,.62,red],[.273,.683,red],[.284,.69,gold],[.284,.728,gold],[.262,.74,'#d88134'],[.281,.95,'#ffcd74'],[.279,1.2,'#ffe4a3'],[.261,1.292,'#d88134'],[.278,1.31,gold],[.278,1.35,gold],[.249,1.36,ink],[.22,1.427,ink],[0,1.431,ink]],13,.004);
    expression(u,group(b,0,1.048,.006),.287);
    u.face.mouth.position.z=.285;
    for(const brow of u.face.brows) brow.position.z+=.013;
    u.tip=group(b,0,.56);
    lathe(u.tip,'bristles',[[0,-.57,ink,.105],[.071,-.503,ink,.038],[.15,-.415,'#142046'],[.212,-.321,'#25416a'],[.247,-.246,'#919bb2'],[.26,-.18,'#fff4d8'],[.254,0,ivory],[0,0,ivory]],16,.024);
    u.knot=group(b,0,1.406);
    put(u.knot,M.TOR(.103,.029,red),[0,.092,0]);
    bow(u.knot,0,.013,.133,.79);
    bead(b,gold,0,.652,.276,.057,.057,.025,.78);
    u.sparks=group(b);
    for(const s of [-1,1]){
      const a=group(b,s*.359,1);
      u.arms.push(a);
      batch(a,'mitten'+s,p=>{
        bead(p,ivory,0,-.061,0,.091,.101,.088);
        bead(p,gold,-s*.061,-.034,.052,.039);
      });
      put(u.sparks,new T.Mesh(geo('spark',()=>new T.OctahedronGeometry(.035)),mat(gold,M.GLOW(gold,.65))),[s*.445,.5+s*.13,0],[.82,1.8,.82]);
    }
    return finish(root);
  }
  function finish(root){
    const u=root.userData;
    M.setMood(root,'normal');
    let action='',left=0;
    u.gesture=name=>{action=name;left=.45;};
    u.animateArt=(t,o,turn)=>{
      left=Math.max(0,left-(o.dt||1/60));
      const swing=Math.sin(u.gait-.55)*u.mv, drift=Math.sin(t*2+u.phase);
      const move=o.gesture||(left?action:'');
      const pulse=left?Math.sin(left*Math.PI/.45):Math.abs(Math.sin(t*4));
      const free=!o.pose&&!o.ride;
      const follow=1-Math.exp(-Math.min(o.dt||1/60,.1)*7);
      const stride=u.mv*(free?1:0);
      u.trailTurn=(u.trailTurn||0)+(turn*stride-(u.trailTurn||0))*follow;
      if(u.head && free)u.head.rotation.y+=drift*.08*(1-u.mv)*(1-Math.min(1,Math.abs(o.look||0)*3));
      if(u.child){
        const run=Math.max(0,Math.min(1,(u.sp-1)/.6));
        u.body.position.z=o.ride==='bike'?-.158:0;
        if(o.ride==='bike')u.body.position.y-=u.hip-.42;
        u.body.position.x=.034*Math.cos(u.gait)*stride;
        if(stride>0){
          u.head.rotation.z-=u.body.rotation.z*.53;
          u.head.rotation.y-=u.body.rotation.y*.68;
          if(o.distance!=null){
            const air=Math.sin(u.gait)**2;
            u.body.position.y=(-.019-.045*air+run*(.153*air-.029))*stride;
          }
        }
        for(let i=0;i<2;i++){
          const flex=o.distance!=null ? stride*(.17+.88*run) : 0;
          u.arms[i].rotation.y=0;
          u.arms[i].scale.y=1.356;
          u.arms[i].rotation.x+=flex*.38;
          u.elbows[i].rotation.x=-flex-(free?.173:0);
        }
        if(o.ride==='bike'||o.ride==='kick')u.grasp(o.ride,turn);
        u.stepLegs(o,turn,stride,run);
      }
      if(u.braid) {
        u.braid.rotation.x=.14+u.mv*.33+.11*swing;
        u.braid.rotation.z=.18*swing+.052*drift-.105*u.trailTurn;
      }
      if(u.skirt) {
        u.skirt.rotation.y=.1*swing-.058*u.trailTurn;
        u.skirt.rotation.x=o.ride==='bike'||o.pose==='sit'||o.pose==='eat'||o.pose==='read'?-.72:.055*swing;
      }
      if(u.tip){
        if(free&&!move){
          u.body.rotation.y+=(o.look||0)*.91;
          u.body.rotation.x+=(o.pitch||0)*.61;
          u.body.rotation.z+=.049*drift*(1-u.mv);
        }
        u.tip.rotation.x=.25*u.mv+.06*drift;
        u.tip.rotation.z=u.trailTurn*.09+.12*drift;
        u.knot.rotation.z=-u.trailTurn*.12+.2*drift;
        u.knot.rotation.x=-.33*u.mv;
        u.sparks.rotation.y=t*1.5;
        u.sparks.position.y=.085*Math.sin(3*t);
        if(u.sculpt){
          const lift=(u.mood==='happy'||u.mood==='surprised') ? .12 : .88;
          u.arms[0].rotation.z=lift+.24*drift;
          u.arms[1].rotation.z=-lift+.24*drift;
        }else{
          u.arms[0].position.y=1+.055*drift;
          u.arms[1].position.y=1-.055*drift+(move==='wave'?.16:0);
        }
      }
      if(move==='wave') u.arms[1].rotation.z=(u.sculpt ? .26 : 2.1)+.32*Math.sin(t*9);
      if(move==='cast'||move==='attack'){
        u.arms[1].rotation.x-=pulse*(move==='cast'?2.22:1.57);
        u.body.rotation.y-=.45*pulse;
        if(move==='cast') u.arms[0].rotation.z-=pulse;
      }
      if(u.mood==='hurt') u.body.rotation.x-=.117*pulse;
      const f=u.face;
      for(let i=0;i<2;i++){
        const eye=f.eyes[i].ball;
        if(o.sleep) eye.scale.y=.09;
        else if(u.asleep) eye.scale.y=eye.userData.sy??1;
        f.brows[i].position.y=f.er*(u.mood==='surprised'?1.9:u.mood==='grin'&&i?1.8:1.48);
        if(u.mood==='grin'&&i) eye.scale.y=.18;
      }
      u.asleep=o.sleep;
    };
    return root;
  }
  const improved={heroBoy:()=>child(false),heroGirl:()=>child(true),butdol:brush};
  M.useOriginal=on=>Object.assign(B,on?original:improved);
  M.useOriginal(new URLSearchParams(location.search).has('original'));
})();

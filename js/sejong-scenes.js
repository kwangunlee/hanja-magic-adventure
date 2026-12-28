// 세종 · 같은 호숫가에서 이어지는 네 편의 짧은 극과 서재, 공연장.
// 카메라만 잠시 빌린다. 이동 중인 가족 캐릭터나 게임의 낮밤, 저장 좌표는 바꾸지 않는다.
(() => {
  const {group,slab,ball,line,lake,banks}=SJ_PIER,T=THREE,A=LAKE_ART,M=MODELS;
  const {put,CYL,geo,mat,batchDollParts:batch}=M;
  const ink='#17283a',wood='#673625',red='#90382c',gold='#e0ac5b',jade='#185355',silk='#ead4a3',tau=2*Math.PI;
  const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
  const disk=(p,c,x,y,z,r,h,b=r,n=24)=>put(p,CYL(r,b,h,c,{},n),[x,y,z]);
  function tree(p,x,z,size,style){
    const g=group(p,x,0,z);g.scale.setScalar(size);
    const crown=LANDSCAPE.crown(g,style,2);
    crown.rotation.y=x*1.67+z;
    batch(g,'sj-maple-bark',q=>{
      line(q,'#422729',.144,[0,-.1,0],[.09,1.06,-.14],[-.21,1.62,.1],[0,2.57,0]);
      for(let i=0;i<8;i++){
        const a=i*2.4,r=1.03-i*.074,x=r*Math.cos(a),z=r*Math.sin(a),y=1.89+.135*i;
        line(q,wood,.069,[0,y-.92,0],[x*.61,y-.49,z*.49],[x,y,z]);
        line(q,'#50322c',.046,[x*.63,y-.46,z*.52],[x*.91,y-.23,z*.72],[x+.3,y+.09,z+.26]);
        line(q,'#5b382f',.077,[x*.59,-.053,z*.59],[x*.17,.125,z*.173],[.01,.49,-.041]);
      }
    });
    return g;
  }
  function lamp(p,x,y,z){
    const g=group(p,x,y,z);
    disk(g,wood,0,.58,0,.017,.63);
    ball(g,'#cb4623',0,0,0,.216,.323,.216);
    for(const k of [-1,1]){
      disk(g,ink,0,k*.287,0,.146,.059);
      disk(g,gold,0,k*.244,0,.155,.025);
    }
    disk(g,red,0,-.48,0,.036,.29,.079);
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      ball(g,'#ed8834',.089*Math.sin(a),0,.089*Math.cos(a),.132,.263,.132);
    }
  }
  // 기와의 처마와 서까래, 기둥을 한 묶음으로 그린다.
  function gate(p,x,z,w=1){
    const g=group(p,x,0,z);g.scale.setScalar(w);
    batch(g,'sj-eave',q=>{
      for(const k of [-1,1]){
        disk(q,red,2.24*k,1.48,0,.122,3.01,.158);
        disk(q,'#6a6557',2.24*k,.19,0,.232,.38,.322);
        for(const h of [.44,2.56,2.73])disk(q,gold,2.24*k,h,0,.164,.049);
        for(let j=0;j<3;j++)slab(q,j%2?red:jade,2.24*k,2.75+j*.14,0,.49+j*.21,.16,.56+j*.2);
        lamp(q,k*1.74,2.13,.25);
      }
      for(const [i,c] of [wood,jade,gold].entries())slab(q,c,0,2.97+i*.1,0,5.81,i===2?.049:.145,1.03);
      for(let i=-18;i<=18;i++){
        const x=i*.17,y=3.66+.35*(i/18)**4;
        for(const k of [-1,1]){
          slab(q,ink,x,y-.24,k*.63,.179,.132,1.42).rotation.x=k*.366;
          line(q,i%3?'#304146':'#34484c',.063,[x,y+.073,0],[x,y-.142,.5*k],[x,y-.39,1.274*k]);
          ball(q,'#73553b',x,y-.379,1.295*k,.061);
        }
      }
      line(q,ink,.106,[-3.14,4.38,0],[-2.22,3.92,0],[0,3.78,0],[2.22,3.92,0],[3.14,4.38,0]);
    });
    return g;
  }
  // 광장 바닥의 놋쇠 상감, 낙엽과 부드러운 나무 그늘은 한 장으로 구워 둔다.
  let plazaMaterial;
  function plaza(){
    if(plazaMaterial)return plazaMaterial;
    const cv=document.createElement('canvas');cv.width=1440;cv.height=920;
    const c=cv.getContext('2d'),r=WORLD.rng(97);
    c.scale(40,40);c.translate(18,6);
    function oval(x,z,w,d,fill,rot=0){
      c.fillStyle=fill;c.beginPath();c.ellipse(x,z,w,d,rot,0,tau);c.fill();
    }
    function pool(x,z,w,d,intensity,rot=0){
      c.save();c.translate(x,z);c.rotate(rot);c.scale(w,d);
      const gr=c.createRadialGradient(0,0,0,0,0,1);
      for(const [v,a] of [[0,1],[.51,.62],[.82,.23],[1,0]])gr.addColorStop(v,'rgba(20,24,51,'+intensity*a+')');
      oval(0,0,1,1,gr);c.restore();
    }
    function lotus(x,z,radius){
      c.save();c.translate(x,z);c.scale(radius,radius);
      for(const [w,color] of [[1,'#503c2f'],[.98,'#eed599'],[.936,'#1d494c'],[.823,'#e9b76c'],[.799,'#54726d'],[.71,'#33575c']])oval(0,0,w,w,color);
      for(let i=0;i<32;i++){
        c.rotate(tau/32);
        oval(0,.881,.022,i%2?.019:.042,i%4?'#efc482':'#ef8545');
      }
      for(let i=0;i<8;i++){
        c.rotate(tau/8);
        c.beginPath();c.moveTo(0,.09);c.quadraticCurveTo(-.296,.45,0,.765);
        c.quadraticCurveTo(.296,.45,0,.09);c.fillStyle='#e6be7f';c.fill();
        c.beginPath();c.moveTo(0,.147);c.quadraticCurveTo(.235,.45,0,.695);c.fillStyle='#b77147';c.fill();
        c.rotate(tau/16);oval(0,.554,.046,.136,'#91bfaa');c.rotate(-tau/16);
      }
      oval(0,0,.18,.18,'#23434c');oval(0,0,.137,.137,'#db8352');
      c.restore();
    }
    for(const k of [-1,1]){
      for(const [start,end] of [[-2.26,3.24],[6.76,13.47]]){
        c.fillStyle='#25494b';c.fillRect(k*2.21-.125,start,.25,end-start);
        for(const w of [-.11,.11]){
          c.fillStyle='#ddb573';c.fillRect(k*2.21+w-.014,start,.028,end-start);
        }
        for(let z=start+.17;z<end;z+=.4){
          c.save();c.translate(k*2.21,z);c.rotate(Math.PI/4);c.fillRect(-.066,-.066,.132,.132);c.restore();
        }
      }
    }
    lotus(0,5,1.84);
    for(const k of [-1,1]){
      for(const z of [7.7,-2.29]){
        pool(k*2.85,z,.58,.55,.86);pool(k*2.85+.42,z+.26,1,.43,.48,.56);
      }
      pool(k*5.0,9.12,1.43,.72,.8);pool(k*5+.47,9.39,1.31,.66,.37);
      for(let j=0;j<3;j++)pool(k*[5.6,7.4,12.8][j],10.8+Math.sin(j)*.36,1.36,1.1,.86);
      for(const [x,z] of [[9.4,12.4],[11.9,1],...Array.from({length:7},(_,j)=>[14.7+Math.sin(2*j)*1.7,-4+j*3.65])]){
        pool(k*x,z,1.22,1.02,.92);pool(k*x+1.31,z+.65,3.49,2.36,.45,.5);
        for(let j=0;j<116;j++){
          const a=r()*tau,d=Math.sqrt(r())*2.76;
          const u=k*x+1.45+Math.cos(a)*d,v=z+.75+.76*Math.sin(a)*d;
          pool(u,v,.15+.55*r(),.1+.32*r(),.23,.35);
          if(j%3===0)oval(u-.93,v-.45,.115,.058,j%2?'#bd5226':'#ffc860',a);
        }
      }
    }
    for(const [x,z,w,d] of [[0,-5.95,3.8,1.1],[4.38,3,2.52,1.36],[5,-5.55,2.8,1.35],[-9,3,2.1,1.5],[9,3,2.1,1.5],[4.1,15.5,3.5,1.48]]){
      pool(x+.66,z+.52,w*1.39,d*1.24,.47);pool(x,z,w,d,.66);
    }
    const map=new T.CanvasTexture(cv);map.encoding=T.sRGBEncoding;map.anisotropy=2;
    plazaMaterial=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
    return plazaMaterial;
  }
  function park(p){
    const floor=put(p,new T.Mesh(geo('sj-plaza',()=>new T.PlaneGeometry(36,23)),plaza()),[0,.048,5.5]);
    floor.rotation.x=-Math.PI/2;floor.renderOrder=-1;
    const foreground=(o,h,w,d)=>{
      o.userData.tall=h;o.userData.boxView=[w,d];ENGINE.E.tall.push(o);
    };
    const maple=(x,z,size,style)=>foreground(tree(p,x,z,size,style),3.46*size,2.75*size,1.7*size);
    for(const k of [-1,1]){
      for(let j=0;j<7;j++)maple(k*(14.7+Math.sin(2*j)*1.7),-4+j*3.65,1.08+j%3*.24,(j+1)%3);
      for(let j=0;j<4;j++)maple(k*(7.4+j*3.66),-21.2,1.47+j%2*.24,j%3);
      maple(k*11.9,1,1.25,1);maple(k*9.4,12.4,1.17,2);
    }
    foreground(gate(p,0,-5.96,1.22),4.91,7.22,1.64);
    foreground(gate(p,4.38,2.86,.86),3.32,4.85,1.91);
    foreground(gate(p,5,-5.61,.865),3.42,5.21,1.89);
    batch(p,'sj-causeway',q=>{
      const rand=WORLD.rng(56);
      for(const k of [-1,1]){
        for(const z of [7.7,-2.29]){
          const x=k*2.85;
          slab(q,'#534834',x,.21,z,.52,.42,.52);
          slab(q,'#292526',x,.47,z,.59,.126,.59);
          slab(q,'#fab740',x,.761,z,.385,.52,.385);
          for(const a of [-1,1])for(const b of [-1,1])slab(q,wood,x+a*.19,.76,z+b*.19,.063,.55,.063);
          disk(q,ink,x,1.112,z,.29,.26,.583,4).rotation.y=Math.PI/4;
          ball(q,gold,x,1.27,z,.074);
        }
        for(let i=0;i<16;i++){
          const z=13-i*1.19;
          if(Math.abs(z-5)<2.2||Math.abs(z+4)<1.7)continue;
          slab(q,i%2?'#967456':'#aa8865',2.43*k,.032,z,.132,.061,1.16);
          slab(q,'#dfbb79',2.27*k,.038,z,.052,.025,1.18);
        }
        for(let i=0;i<200;i++){
          const x=k*(3+rand()*12),z=-4.9+rand()*18;
          slab(q,[gold,red,'#bf6226'][i%3],x,.058,z,.047,.009,.11).rotation.y=rand()*tau;
        }
      }
    });
  }
  function shade(p,x,y,z,w,d){
    const g=group(p,x,y,z);
    const o=put(g,M.blobShadow(1),[0,0,0]);
    o.scale.set(w*2.55,d*2.55,1);
    return g;
  }
  function island(p,well){
    disk(p,'#66584c',0,-.26,0,6.42,.79,6.76,48);
    const floor=disk(p,'#786235',0,.16,0,6.37,.128,6.48,48);
    floor.material=LANDSCAPE.field(well?'#647337':'#8a743b');
    const rand=WORLD.rng(13);
    for(const k of [-1,1]){
      tree(p,k*3.73,-2.55,1.18,k===1?1:0);tree(p,k*5.48,-.34,1.43,k===1?0:2);
      shade(p,k*3.73,.231,-2.55,1.75,1.32);shade(p,k*5.48,.231,-.34,1.83,1.21);
    }
    batch(p,'sj-copse',q=>{
      for(let i=0;i<535;i++){
        const a=i*2.4,r=3.04+rand()*3.04,x=Math.cos(a)*r,z=Math.sin(a)*r;
        if(z>1&&Math.abs(x)<3.16)continue;
        const size=.55+rand()*1.38;
        for(let k=-2;k<=2;k++)LANDSCAPE.sprig(q,x,.216,z,k*.487,a+k,size);
        if(i%4===0)LANDSCAPE.bloom(q,x,.211+.251*size,z,.716,i%8?silk:gold,a);
        if(i%17===0)put(q,M.ROCK(.157,'#766453'),[x,.248,z],[1.3,.68,1.19]);
      }
      for(let i=-6;i<=6;i++){
        disk(q,wood,i*.77,.68,-3.16,.066,.96);
        for(const y of [.71,1.04])slab(q,'#96502f',i*.77,y,-3.11,.78,.084,.069);
      }
    });
  }
  function farm(p){
    island(p,false);
    const stump=group(p,.35,.225,.4);
    A.grove(stump);
    const rabbit=stump.children.at(-1);rabbit.scale.setScalar(.72);
    const farmer=put(p,M.person({top:'#77402b',bottom:ink,coat:'#93472e',hair:'short',hairCol:'#3c261f',collar:1,mustache:'#512c20'}),[-1.34,.247,-.51],1.25);
    farmer.rotation.y=.53;
    disk(farmer.userData.head,'#b6843f',0,1.695,0,.11,.38,.78);
    disk(farmer.userData.head,wood,0,1.539,0,.72,.047);
    const hoe=group(p,-2.05,1.05,.1);
    slab(hoe,wood,0,0,0,.062,1.94,.07);
    slab(hoe,ink,.13,-.92,0,.42,.185,.148);hoe.rotation.z=.25;
    const grass=group(p);
    const soil=batch(p,'sj-soil',q=>{
      for(let j=0;j<6;j++)ball(q,j%2?'#74422a':'#895331',-2.55+j*.96,.202,.36,.43,.167,2.43);
    });
    LANDSCAPE.surface(soil);
    batch(grass,'sj-thicket',q=>{
      const rand=WORLD.rng(287);
      for(let j=0;j<175;j++){
        const x=rand()*5.9-2.95,z=rand()*3.4-1.21;
        if(Math.hypot(x-.35,z-.38)<1.06||Math.hypot(x-1.82,z-.55)<.56)continue;
        for(let k=-1;k<=1;k++)LANDSCAPE.sprig(q,x,.249,z,k*.53,rand()*tau,(1.49+rand()*1.31)*(z>1.06?.676:1));
      }
    });
    shade(p,-1.34,.243,-.51,.93,.51);shade(p,.35,.246,.4,1.57,1.36);
    const shadow=shade(p,2,.348,.54,.55,.316);
    return (a,s,t,dt)=>{
      M.tick(farmer,t,false,{dt,still:true});
      grass.visible=s!==0;
      const dash=s===0?ease((a-.27)/1.91):1,grow=s===0?0:s===1?ease(a/2.6):1;
      farmer.userData.neck.rotation.x=.19+.18*grow+.062*Math.sin(t*2.15);
      farmer.userData.neck.rotation.y=.29-.55*dash+.23*Math.sin(t*1.45);
      const hand=farmer.userData.arms[0];
      hand.rotation.x=-.75-.226*grow;hand.rotation.z=-.358;
      hand.localToWorld(hoe.position.set(0,-.479,.055));
      hoe.rotation.z=.23+.083*grow;
      hoe.position.y-=.107;hoe.position.x+=.026;
      farmer.userData.arms[1].rotation.x=-.31-.53*dash;
      grass.scale.y=.048+grow;grass.position.y=.24*(1-grow);grass.rotation.z=.018*Math.sin(t*2.7);
      rabbit.position.set(s===0?3.88-2.72*dash+.23*ease((a-2.12)/.28):1.44,.153+.48*Math.abs(Math.sin(dash*Math.PI*3)),.1);
      rabbit.rotation.set(.086*Math.sin(t*1.8),s===0?-1.17+.53*dash:-.54,.15*Math.sin(dash*4*Math.PI));
      shadow.position.x=.35+rabbit.position.x;
      return [[.12,1.09,.21],7.36,2.79,.32-.25*grow];
    };
  }
  function well(p){
    island(p,true);
    const wall=group(p),stones=['#536267','#62675f','#95866b','#655a4c'];
    const stone=batch(wall,'sj-shaft',q=>{
      for(let j=0;j<9;j++)for(let i=0;i<16;i++){
        const a=(i+j*.5)*tau/16;
        const b=put(q,M.BOX(.597,.343,j===8?.59:.486,j===8?'#ae9e7b':stones[(i+j)%4]),
          [1.48*Math.sin(a),.38+j*.34,1.48*Math.cos(a)]);
        b.rotation.y=a;
      }
      for(let i=0;i<11;i++){
        const a=i*2.4,count=4+i%7;
        const vine=Array.from({length:count},(_,j)=>{
          const r=1.149+.048*Math.sin(j),b=a+.037*Math.cos(j);
          return [r*Math.sin(b),3.31-j*.097,r*Math.cos(b)];
        });
        line(q,'#3c4821',.016,...vine);
        for(const [j,[x,y,z]] of vine.entries()){
          const side=j%2?-1:1;
          LANDSCAPE.sprig(q,x,y,z,Math.PI+side*.946,a,1-j/count*.53);
        }
      }
      for(let i=0;i<12;i++)ball(q,'#fff4d9',-1.99+i*.445,10+Math.sin(i*.65)*.36,-2.28-.42*Math.sin(i),.81,.42,.671);
    });
    LANDSCAPE.surface(stone,'stone');
    const frog=A.puppet(p,true),turtle=group(p,0,3.34,-1.37);
    batch(turtle,'sj-tortoise',q=>{
      ball(q,'#385447',0,.25,-.22,.58,.39,.62);
      for(let i=0;i<6;i++){
        const a=i*tau/6;
        ball(q,'#797032',.31*Math.cos(a),.497,-.22+.36*Math.sin(a),.203,.132,.192);
      }
      ball(q,'#a19951',0,.596,-.22,.235,.094,.246);
      ball(q,'#879554',0,.19,.419,.341,.315,.375);
      for(const k of [-1,1]){
        ball(q,ink,k*.18,.168,.715,.051,.072,.057);
        ball(q,'#fffdf1',k*.177,.197,.759,.019);
        for(const z of [-.54,.159])ball(q,'#778b41',k*.42,.071,z,.171,.124,.23);
      }
    });
    const shadow=shade(p,0,.242,0,2.6,2.19);
    return (a,s,t)=>{
      const reveal=s===0?0:s===1?ease(a/1.85):1;
      // 먼저 올려다보고, 카메라가 우물의 중앙을 완전히 통과하고 나서 뒤로 빠진다.
      const up=ease(reveal*1.95),out=ease((reveal-.51)/.49);
      turtle.position.set(-1.06*out,3.39+.058*Math.sin(t*2),-1.36+2.21*out);
      turtle.rotation.set(.82*(1-out)+.09*Math.sin(t*1.6),.79*out,.08*Math.cos(t));
      const jump=4*out*(1-out);
      frog.position.set(.78*out,.49+2.83*up+1.52*jump+.068*Math.sin(3*t),.54+.69*out);
      frog.rotation.set(-1.03*(1-up),-.55*out+.19*Math.sin(t*2),-.18*jump);
      frog.visible=s!==0;
      shadow.visible=out>.4;
      return [[0,4.29-.43*out,-.48+1.07*out],.13+7.22*out,.52+4.43*up-.26*out,.22*out];
    };
  }
  function terrace(p){
    const floor=batch(p,'sj-terrace',q=>{
      for(let j=-10;j<11;j++){
        slab(q,j%2?'#884c2f':'#985734',0,.11,j*.387,12,.214,.38);
        for(const k of [-1,1])disk(q,'#39231f',k*3.69,.22,j*.387,.024,.011);
      }
      for(let i=-6;i<=6;i++)disk(q,wood,i*.96,.7,-2.37,.068,1.21);
      for(const y of [.58,1.14])slab(q,wood,0,y,-2.37,12,.096,.136);
    });
    LANDSCAPE.surface(floor,'wood');
    gate(p,0,-1.85,1.4);
  }
  function nuts(p){
    terrace(p);
    const monkey=group(p,0,.91,-.6),head=group(monkey,0,.99,0);
    const fur='#844026',face='#efaa67';
    batch(monkey,'sj-macaque',q=>{
      ball(q,fur,0,.24,0,.48,.56,.4);
      ball(q,face,0,.26,.139,.39,.486,.309);
      line(q,fur,.089,[-.23,.16,0],[-.82,.33,-.24],[-1.23,.7,0],[-.94,.79,.167]);
      for(const k of [-1,1]){
        ball(q,fur,k*.46,.127,.239,.184,.422,.18).rotation.z=.34*k;
        ball(q,face,k*.564,-.129,.348,.165,.135,.16);
      }
      disk(q,red,0,.641,0,.45,.168,.493);
      disk(q,gold,0,.561,0,.5,.024);
    });
    batch(head,'sj-macaque-head',q=>{
      ball(q,fur,0,.092,-.009,.759,.742,.618);
      for(let i=0;i<3;i++)ball(q,fur,-.13+i*.14,.683,-.01,.096,.311-.06*i,.16).rotation.z=-.49;
      for(const k of [-1,1]){
        ball(q,fur,.706*k,.122,-.056,.262,.275,.138);
        ball(q,'#d7784b',.716*k,.122,.028,.175,.174,.078);
        ball(q,face,.246*k,.136,.382,.346,.426,.236);
        ball(q,'#321819',.234*k,.154,.6,.071,.098,.047);
        ball(q,'#fff7de',.234*k-.014,.18,.642,.025);
      }
      ball(q,'#f3bd76',0,-.174,.521,.418,.264,.222);
      ball(q,wood,0,-.077,.734,.079,.058,.049);
      line(q,wood,.018,[-.157,-.21,.72],[0,-.266,.743],[.157,-.21,.72]);
    });
    batch(p,'sj-counter',q=>{
      slab(q,wood,0,.43,.84,7.72,.42,2.25);
      slab(q,gold,0,.644,.84,7.75,.068,2.28);
      slab(q,'#a65d35',0,.726,.84,7.85,.118,2.3);
      slab(q,'#215354',0,.795,.84,6.57,.021,1.76);
    });
    const dishes=[-1.55,1.55].map((x,i)=>{
      const d=group(p,x,.819,.94);
      disk(d,i?ink:red,0,.082,0,.99,.205,.648,40);
      disk(d,gold,0,.186,0,1.013,.049,1.017,40);
      disk(d,i?'#345173':'#ba4c2b',0,.217,0,.956,.043,.962,40);
      return d;
    });
    const seeds=Array.from({length:7},()=>{
      const o=group(p);
      batch(o,'sj-acorn',q=>{
        ball(q,'#b06421',0,0,0,.176,.243,.176);
        disk(q,'#592819',0,.137,0,.168,.155,.212);
        ball(q,wood,0,.207,0,.17,.075,.17);
        disk(q,wood,0,.276,0,.019,.11,.035);
        for(let j=0;j<14;j++)ball(q,'#7e4420',.192*Math.sin(j*tau/14),.113,.192*Math.cos(j*tau/14),.026,.049,.026);
      });
      return o;
    });
    const slot=(i,n)=>{
      const k=i<n?i:6-i;
      return [(i<n?-1.55:1.55)+[-.51,0,.51,-.26,.26,-.28,.28][k],1.269,[.96,1.021,.96,.373,.373,1.491,1.491][k]];
    };
    return (a,s,t,dt,state)=>{
      const {am,prev,stamp}=state,f=A.reduce?1:ease((a-stamp)/.56);
      head.rotation.set(-.16+.068*Math.cos(t*2.7),.194*Math.sin(t*1.52)+(am>3?-.37:.37),.083*Math.cos(t*2.36));
      monkey.position.y=.943+.18*Math.sin(f*Math.PI)+.034*Math.sin(t*4);
      seeds.forEach((o,i)=>{
        const start=slot(i,prev),end=slot(i,am),moving=start[0]!==end[0];
        o.position.set(...start.map((x,j)=>x+(end[j]-x)*f));
        o.position.y+=moving?1.36*Math.sin(f*Math.PI):0;
        o.rotation.z=.3*Math.sin(i*5)+(moving?tau*f:0);
      });
      state.targets=dishes;
      return [[0,1.27,.35],6.14,5.53,.018];
    };
  }
  function library(p){
    terrace(p);
    batch(p,'sj-desk',q=>{
      slab(q,wood,0,.49,0,4.46,.64,1.13);
      slab(q,gold,0,.81,0,4.53,.05,1.16);
      slab(q,'#854b31',0,.92,0,4.66,.17,1.36);
      for(let i=0;i<6;i++){
        const g=group(q,-1.56,1.057+.128*i,0);g.rotation.y=.18*Math.sin(i);
        slab(g,[ink,red,jade][i%3],0,0,0,.98,.126,.65);
        slab(g,silk,0,.006,.019,.925,.074,.65);
      }
      disk(q,ink,1.46,1.28,0,.165,.56,.156);
      for(let i=0;i<5;i++){
        const brush=group(q,1.46,1.31,0);brush.rotation.z=i*.183-.38;
        disk(brush,i%2?wood:gold,0,.566,0,.029,1.24);
        disk(brush,ink,0,1.17,0,.029,.082);
      }
      for(const k of [-1,1]){
        disk(q,red,.736*k,1.931,0,.039,2.13);
        ball(q,gold,.736*k,3.02,0,.083);
      }
      for(const y of [1.23,2.75])slab(q,ink,0,y,0,1.79,.079,.15);
      slab(q,gold,0,1.99,0,1.41,1.49,.08);
      slab(q,silk,0,1.99,.062,1.291,1.42,.069);
    });
    const card=group(p,0,2,.131),lights=[];
    for(let i=0;i<6;i++){
      const o=group(p,(i-2.5)*.54,.644,.75);
      lamp(o,0,0,0);o.scale.setScalar(.69);lights.push(o);
    }
    const glyphs=new Map();
    return (a,s,t,dt,state)=>{
      const word=state.word||'字';
      if(!glyphs.has(word)){
        const mesh=WORLD.label3d(word,{w:256,h:256,wd:1.12,ht:1.12,size:194,color:'#3b251f',font:'SJSerif,serif'});
        glyphs.set(word,put(card,mesh));
      }
      for(const [c,obj] of glyphs)obj.visible=c===word;
      lights.forEach((o,i)=>{o.visible=i<state.lit;o.rotation.z=.092*Math.sin(t*2+i)});
      return [[0,1.64,0],5.86,2.61,.035];
    };
  }
  function concert(p){
    A.hall(p);
    const cloud=put(p,A.cloud(),[0,1.01,.79],1.36);
    const pages=[0,1,2].map(i=>A.page(p,i));
    const shade=put(p,M.blobShadow(1.83),[0,.674,.84]);
    return (a,s,t,dt,state)=>{
      const f=GAME_API.S.flags;
      M.setMood(cloud,f.sjWon?'happy':'sad');
      cloud.userData.animateArt(t);
      cloud.rotation.x=f.sjWon?0:.038+.053*Math.cos(t*1.65);
      cloud.position.y=1.11+.115*Math.sin(t*1.72);cloud.rotation.y=.24+.162*Math.cos(t);
      shade.material.opacity=.78-.1*Math.sin(t*1.72);
      pages.forEach((o,i)=>{
        const b=i*1.32+t*1.45;
        o.visible=!!state.flags[i];
        o.position.set(.38+1.27*(i-1),1.24+(i===1?0:.2)+.07*Math.sin(b),1.9-.1*Math.abs(i-1));
        o.rotation.set(-.095,.26-.18*(i-1),-.135*(i-1)+.055*Math.sin(b));
        o.scale.setScalar(.82);
      });
      return [[0,2.61,1],9.3,3.1,.14];
    };
  }
  const sets={sjWell:well,sjStump:farm,sjNut:nuts,sjStudy:library,sjStage:concert};
  const cache=new Map();
  let world,study;
  function camera(key,state){
    if(!world){
      const scene=new T.Scene(),water=lake(scene);
      banks(scene);water.ship.value=81;world={scene,water};
    }
    const {scene,water}=world;
    if(!cache.has(key)){
      const root=group(scene);
      cache.set(key,{root,animate:sets[key](root)});
    }
    for(const [k,entry] of cache)entry.root.visible=k===key;
    const look={scene,fov:40,follow(dt){
      state.age+=dt;
      const t=A.reduce?1:state.age;
      water.u.value=t;
      const age=A.reduce&&key!=='sjNut'?5:state.age;
      const [target,dist,height,yaw]=cache.get(key).animate(age,state.step,t,dt,state);
      const side=state.side&&innerWidth>innerHeight&&innerWidth>590;
      if(state.side&&!side)target[1]-=dist*.24;
      const closeup=key==='sjWell'||key==='sjNut'||key==='sjStump';
      const ratio=side?(closeup?2.65:1.75):state.side?.83:1.29;
      const d=dist*Math.max(1,ratio*innerHeight/innerWidth);
      const angle=yaw+state.spin,offset=side?d*.206*innerWidth/innerHeight:0;
      this.fov=key==='sjWell'?40+30*(1-ease(dist/6)):40;
      const x=target[0]+offset*Math.cos(angle),z=target[2]-offset*Math.sin(angle);
      this.from=[x+Math.sin(angle)*d,height,z+Math.cos(angle)*d];
      this.at=[x,target[1],z];
    }};
    look.follow(0);return look;
  }
  async function stage(key,fn,flags=[]){
    const E=ENGINE.E,before=E.camLook,state={side:true,age:0,step:2,spin:0,flags,lit:0,am:4,prev:4,stamp:-1};
    if(key==='sjStudy')study=state;
    E.camLook=key==='sjBoat'?SJ_PIER.recall():camera(key,state);
    const overlay=document.querySelector('#ov');overlay.classList.add('sjWing');
    try{return await fn()}
    finally{overlay.classList.remove('sjWing');E.camLook=before;study=null}
  }
  function light(ch,lit){
    if(!study)return;
    study.word=ch;study.lit=lit;
  }
  async function story(tale){
    const E=ENGINE.E,g=GAME_API,before=E.camLook;
    const key=tale.id,isNut=key==='sjNut',farm=key==='sjStump';
    const state={age:0,step:0,spin:0,am:3,prev:3,stamp:-1};
    E.camLook=camera(key,state);
    const m=g.modal(`<div class="lakeFrame lakeDrama" role="dialog" aria-label="${tale.place}">
      <header><div><small>${tale.place}　/　세종 이야기</small>${tale.title||'아침 셋, 저녁 넷'}</div>
      <div><button data-rewind>다시 보기</button><button data-sj="close" data-exit>닫기</button></div></header>
      <footer><div aria-live="polite"></div><nav></nav></footer></div>`,'lakeCinema');
    const frame=m.firstElementChild,caption=frame.querySelector('footer div'),nav=frame.querySelector('nav');
    const little=SJ_FIRST.on(),a=SJ_FIRST.tale(tale);
    const off=little?SJ_FIRST.listen(frame.querySelector('header div+div'),()=>frame.querySelector('footer').innerText):null;
    let drag,options;
    function reset(){
      Object.assign(state,{age:0,step:0,spin:0,am:3,prev:3,stamp:-1});
      options=tale.answers?.map((v,i)=>[i,v]);
      if(options){
        if(little)options=(farm?['풀이 자랐어','당근이 저절로 났어']:['아주 넓어!','아직 작아!']).map((v,i)=>[i,v]);
        for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]]}
      }
      draw();
    }
    function draw(){
      if(little&&isNut){
        caption.textContent=state.am===4?'아침 네 개, 저녁 세 개! 모두 일곱 개야.':a.hook;
        nav.innerHTML=state.am===4?'<button data-confirm>건네기</button>':'<button data-time="1">아침에 하나 더</button>';
        return;
      }
      if(isNut){
        caption.innerHTML='<b>원숭이</b>　“아침 세 개로는 배고파. 하나만 더 줘!”<br>그릇을 누르면 도토리 하나가 반대쪽으로 가.';
        nav.innerHTML=`<button data-time="0" ${state.am?'':'disabled'}>아침 ${state.am}개 →</button><button data-time="1" ${state.am<7?'':'disabled'}>← 저녁 ${7-state.am}개</button><button data-confirm>건네기</button>`;
        return;
      }
      if(state.step===0){
        caption.innerHTML='<b>'+(farm?'농부':'개구리')+'</b>　'+(farm?'토끼가 그루터기에 부딪혀 우연히 한 마리를 잡았어. “여기서 기다리면 내일도 잡겠지?”':'“보이지? 하늘은 우리 우물만 한 동그라미야.” 거북이가 웃었어. “잠깐 밖에 나와 볼래?”');
        if(little)caption.textContent=a.hook;
        nav.innerHTML='<button data-sj="next">'+(farm?'가을까지 기다리기':'우물 밖으로 폴짝')+' ›</button>';
      }else if(state.step===1){
        caption.textContent=farm?'농부가 토끼만 기다린 사이, 밭은 어떻게 변했을까?':'우물을 벗어나니 하늘이 어떻게 보였어?';
        if(little)caption.textContent=farm?'밭에 뭐가 자랐어?':'밖에서 본 하늘은 어때?';
        nav.innerHTML=options.map(([k,v])=>`<button data-sj="${k}">${v}</button>`).join('');
      }else{
        caption.innerHTML='<b>'+tale.name+'　'+tale.word+'</b>　'+tale.ending;
        if(little)caption.textContent=a.end;
        nav.innerHTML='<button data-sj="read">네 글자 살펴보기 ›</button>';
      }
    }
    function transfer(i){
      if(little&&(!i||state.am>=4))return;
      const next=state.am+(i?1:-1);
      if(next<0||next>7)return;
      Object.assign(state,{prev:state.am,am:next,stamp:state.age});draw();g.AU.play('click');
    }
    frame.onpointerdown=e=>{if(!e.target.closest('header,footer'))drag=[e.clientX,e.clientY,state.spin]};
    frame.onpointermove=e=>{if(drag&&e.buttons)state.spin=Math.max(-.68,Math.min(.68,drag[2]+1.83*(e.clientX-drag[0])/innerWidth))};
    frame.onpointercancel=()=>{drag=null};
    frame.onpointerup=e=>{
      if(drag&&isNut&&Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)<11){
        const pt=new T.Vector2(e.clientX*2/innerWidth-1,1-e.clientY*2/innerHeight),ray=new T.Raycaster();
        ray.setFromCamera(pt,ENGINE.cam);
        const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-1.14),new T.Vector3());
        if(hit)state.targets.forEach((o,i)=>{if(Math.hypot(hit.x-o.position.x,hit.z-o.position.z)<1.21)transfer(i)});
      }
      drag=null;
    };
    reset();
    try{
      return await new Promise(resolve=>{
        frame.onclick=e=>{
          const b=e.target.closest('button');if(!b)return;
          const k=b.dataset.sj;
          if(k==='close'||k==='read')return resolve(k==='read');
          if(b.hasAttribute('data-rewind'))return reset();
          if(isNut){
            if(b.hasAttribute('data-time'))return transfer(+b.dataset.time);
            if(state.am===4)return resolve(true);
            caption.textContent='아침이 '+state.am+'개야. 일곱 개 중 아침 몫을 네 개로 맞춰 봐.';return;
          }
          if(k==='next'){Object.assign(state,{step:1,age:0,spin:0});g.AU.play('leaf');draw();return}
          if(k==='0'){state.step=2;g.AU.play('learn');draw();return}
          options=options.filter(([id])=>id!==Number(k));draw();caption.textContent=little?(farm?'씨를 안 심었어. 풀만 쑥쑥!':'밖에는 넓은 하늘이 보여!'):tale.hint;
        };
      });
    }finally{off?.();E.camLook=before;g.closeModal(m)}
  }
  // 화면에 맞춰 수면과 시선이 만나는 자리에 실제 돌을 세운다.
  // 글자는 확대와 보조 기술을 위해 오버레이 버튼으로 두되 같은 투영점을 쓴다.
  function riverbed(){
    const root=group(world.scene);
    const pads=Array.from({length:7},(_,i)=>{
      const body=group(root);
      batch(body,'sj-step-'+(i%2),q=>{
        disk(q,'#414548',0,.14,0,.89,.89,1.14,9);
        disk(q,'#827360',0,.53,0,1.02,.214,.905,9);
        disk(q,i%2?'#a9906d':'#998368',0,.664,0,.922,.143,1.037,9);
        for(let j=0;j<14;j++){
          const a=j*tau/14,r=.873;
          ball(q,j%2?'#455034':'#717134',r*Math.cos(a),.616,r*Math.sin(a),.213,.134,.152);
        }
      });
      const lit=disk(body,'#f6b748',0,.74,0,.87,.024,.87,24);
      lit.material=M.mat('#efc16a',M.GLOW('#ffc168',.43));
      const ripple=put(body,new T.Mesh(geo('sj-jump-wave',()=>new T.TorusGeometry(1,.026,6,48)),new T.MeshBasicMaterial({color:'#defdec',transparent:true})),[0,.08,0],1,[Math.PI/2,0,0]);
      return {body,lit,ripple};
    });
    const rabbit=A.puppet(root,false);
    root.visible=false;
    return {root,pads,rabbit};
  }
  let bed;
  async function stones(order,body,setup){
    const E=ENGINE.E,g=GAME_API,ov=document.querySelector('#ov');
    const previous=E.camLook;
    bed??=riverbed();
    const {root,pads,rabbit}=bed;
    const page=g.modal(`<div class="lakeFrame sjCrossing" role="dialog" aria-label="호수 징검돌">
      <header><div><small>한자 놀이터　/　호수공원</small>호수 징검돌</div><button data-exit>닫기</button></header>
      ${body}<footer><div class="sjLine" aria-live="polite"></div><b>0 / ${order.length}</b></footer></div>`,'lakeCinema');
    const buttons=[...page.querySelectorAll('[data-step]')],status=page.querySelector('footer b');
    const aim={scene:world.scene,from:[0,5.39,9.3],at:[0,1.05,0],fov:40};
    const floor=new T.Plane(new T.Vector3(0,1,0),-.7);
    const point=new T.Vector3(),ray=new T.Raycaster();
    let width,height,index=6,start=6,elapsed=0,flight=1,done=0,finishTimer;
    const jumpTime=A.reduce?0:.6;
    function layout(){
      width=innerWidth;height=innerHeight;
      const tall=width<height||width<535,cols=tall?Math.ceil(order.length/2):order.length;
      const cam=new T.PerspectiveCamera(aim.fov,width/height,.1,95);
      cam.position.set(...aim.from);cam.lookAt(...aim.at);cam.updateMatrixWorld();
      for(const [i,pad] of pads.entries()){
        const home=i===6;
        pad.body.visible=home||i<order.length;
        if(!pad.body.visible)continue;
        const row=Math.floor(i/cols),len=row?order.length-cols:cols;
        const x=home?.5:.065+.87*((i%cols)+.5)/len;
        const y=home?.335:tall?.49+row*.213:.59+(i%2?.054:-.048);
        ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),cam);
        ray.ray.intersectPlane(floor,point);
        pad.body.position.set(point.x,0,point.z);
        const unit=Math.min(1.29,Math.max(.42,.313*.87*cam.position.distanceTo(point)*width/height/cols));
        pad.body.scale.set(unit,1,unit);
        if(!home){
          buttons[i].style.left=x*100+'%';
          buttons[i].style.top=(y+.051)*100+'%';
        }
      }
      rabbit.scale.setScalar(tall?.42:.729);
    }
    function tick(dt){
      if(width!==innerWidth||height!==innerHeight)layout();
      elapsed+=dt;flight+=dt;
      if(!A.reduce)world.water.u.value=elapsed;
      const f=jumpTime?clamp(flight/jumpTime):1;
      const from=pads[start].body.position,to=pads[index].body.position;
      rabbit.position.lerpVectors(from,to,ease(f));
      rabbit.position.y=.71+4*f*(1-f)*1.86;
      rabbit.position.z-=.086;
      rabbit.rotation.y=Math.sin(f*Math.PI)*Math.sign(to.x-from.x)*1.11;
      rabbit.rotation.x=-.28*Math.sin(tau*f);
      const pulse=clamp((flight-jumpTime)*1.59);
      const current=pads[index];
      current.lit.visible=f===1;
      current.ripple.visible=!A.reduce&&pulse>0&&pulse<1;
      current.ripple.scale.setScalar(1+1.18*pulse);current.ripple.material.opacity=.8*(1-pulse);
    }
    aim.follow=tick;
    function land(which){
      pads[index].ripple.visible=false;pads[index].lit.visible=true;
      start=index;index=which;flight=0;
      status.textContent=++done+' / '+order.length;
    }
    ov.classList.remove('sjWing');cache.get('sjStudy').root.visible=false;root.visible=true;
    for(const {lit,ripple} of pads)lit.visible=ripple.visible=false;
    E.camLook=aim;
    try{
      tick(0);
      return await new Promise(resolve=>{
        page.querySelector('[data-exit]').onclick=()=>resolve(false);
        setup(page,pass=>{
          if(!pass)return resolve(false);
          page.querySelector('.sjLine').textContent='다 건넜어! 돌 위의 글자를 다시 읽어 봐.';
          finishTimer=setTimeout(()=>resolve(true),jumpTime*1000+180);
        },msg=>page.querySelector('.sjLine').textContent=msg,land);
      });
    }finally{
      clearTimeout(finishTimer);g.closeModal(page);root.visible=false;
      cache.get('sjStudy').root.visible=true;ov.classList.add('sjWing');E.camLook=previous;
    }
  }
  window.SJ_SCENES={story,stage,light,park,stones};
})();

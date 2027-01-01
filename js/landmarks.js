// 글월나라의 여섯 길. 기둥은 길 바깥에 두고 길 위 문양은 지나갈 수 있다.
(() => {
  const E=ENGINE.E,M=MODELS,T=THREE,{put,geo}=M;
  const styles={
    fire:['#58232d','#9e3f29','#ff993a','#ffe394',1],
    river:['#174b6e','#14818c','#50efeb','#ffcee7',2],
    forest:['#29334b','#336558','#a6ef83','#fff391',3],
    mountain:['#454050','#716260','#f7b456','#fff2ae',4],
    sky:['#353779','#655eae','#a3f4ff','#fff6c6',5],
    castle:['#2d2046','#5b204d','#de4594','#ffde9c',6],
    grove:['#3d6825','#5a8f39','#d3dd4b','#ffec9d',0]
  };
  const sphere=geo('stone97',()=>new T.SphereGeometry(1,9,7));
  const cube=geo('tile97',()=>new T.BoxGeometry());
  const point=geo('peak97',()=>new T.OctahedronGeometry(1));
  const loop=geo('halo97',()=>new T.TorusGeometry(1,.026,6,48));
  const shape=(g,geo,c,x,y,z,w,h=w,d=w,a=0)=>put(g,new T.Mesh(geo,M.mat(c)),[x,y,z],[w,h,d],[0,0,a]);
  function forestFloor(r){
    const rng=WORLD.rng(386);
    // 정상 전망대의 바닥과 난간, 간격을 두고 자라는 들꽃
    for(let i=0;i<15;i++){
      shape(r,cube,i%2?'#ac713c':'#b87f4b',2.8,.031,-35.6+i*.32,7.6,.082,.302);
      for(const x of [-.72,6.32])shape(r,point,'#674938',x,.089,-35.6+i*.32,.036);
    }
    for(let j=0;j<6;j++){
      const x=-.86+j*1.46;
      shape(r,cube,'#624022',x,.5,-35.46,.14,1.15,.14);
      shape(r,sphere,'#f5ad4d',x,1.09,-35.46,.12);
    }
    for(const h of [.4,.92])shape(r,cube,'#845630',2.8,h,-35.46,7.51,.105,.11);
    for(const [x,z] of [[-6,25.1],[6,18.8],[-6,-28.1],[-15.4,2.7],[5.6,-32.7]]){
      for(let i=0;i<22;i++){
        const a=x+1.35*Math.sin(i*3.7)*rng(),b=z+1.27*Math.cos(i*3.7)*rng(),h=.28+rng()*.29;
        shape(r,point,'#619529',a,h*.43,b,.07,h*.68,.048);
        for(let j=0;j<5;j++)shape(r,point,['#ffffdd','#f1b2c6','#ffaa37'][i%3],a+.118*Math.sin(j*1.257),h+.092*Math.cos(j*1.257),b+.097*Math.cos(j*1.257),.087,.12,.077,-j*1.257);
        shape(r,sphere,'#f4a121',a,h+.027,b+.032,.078);
      }
    }

    // 사면의 가장자리는 겹겹의 침엽수로, 숲 안은 낮은 양치식물로 두어 길을 가리지 않는다.
    const pine=geo('pine97',()=>new T.ConeGeometry(1,1,8));
    function thicket(x,z,h){
      shape(r,cube,'#60382a',x,h*.24,z,.34,h*.65,.32);
      for(let n=0;n<3;n++){
        const w=h*(.34-n*.055);
        shape(r,pine,['#185945','#237452','#52983c'][n],x,h*(.41+.19*n),z,w,h*.59,w);
      }
    }
    for(let i=-10;i<=10;i++){
      for(const side of [-1,1])thicket(side*(26+rng()*1.4),i*4.15,4+rng()*5);
      thicket(i*3.45,-41-rng()*1.8,5+rng()*6);
    }
    for(const [x,z] of [[-17,29],[-2,30],[5,25],[2,14],[-10,10],[17,15],[-4,1],[10,-3],[-21,-9],[-1,-15],[6,-18],[-11,-24],[10,-31],[-13,-33]]){
      for(let i=0;i<4;i++){
        const a=x+Math.sin(i*2.4)*1.03,b=z+Math.cos(i*2.4)*.94;
        shape(r,sphere,i===0?'#7b8268':'#527a30',a,.08,b,1.18,.4+rng()*.47,.88);
        shape(r,sphere,'#78983d',a,.43,b,.98,.38,.75);
        for(let j=-2;j<=2;j++)shape(r,point,j%2?'#387437':'#83b444',a+j*.29,.55,b+.46,.21,.64,.19,-j*.47);
      }
    }
    for(const [x,z] of [[-14,30],[-4,20],[9,15],[-11,-6],[8,-15],[-6,-29],[15,4]]){
      for(let i=0;i<6;i++){
        const a=x+.7*Math.sin(i*3.8),b=z+.6*Math.cos(i*3.8),h=.23+rng()*.39;
        shape(r,cube,'#f3dfb4',a,h*.48,b,.095,h,.095);
        shape(r,sphere,i%2?'#d64422':'#f7872a',a,h,b,.19,.14,.18);
        shape(r,sphere,'#fff5d7',a+.03,h+.112,b+.063,.045);
      }
    }
    for(const [x,z,c] of [[-16,-13,'#b44615'],[-15,16,'#ad651b'],[-7,26,'#a6b626'],[-6,-27,'#f1b221']]){
      for(let i=0;i<62;i++){
        const a=rng()*6.28,d=rng()*1.6;
        shape(r,point,i%3?c:'#e5a342',x+Math.sin(a)*d,.064+rng()*.046,z+Math.cos(a)*d,.121,.043,.27).rotation.y=i*2;
      }
    }
    // 윗길 오른쪽의 쓰러진 통나무와 나이테
    const log=geo('stump97',()=>new T.CylinderGeometry(1,1,1,12));
    shape(r,log,'#754027',18,.38,-4.6,.49,2.9,.49,Math.PI/2);
    for(let j=0;j<4;j++)shape(r,log,j%2?'#d59a56':'#f8c679',16.54-j*.014,.38,-4.6,.41-.1*j,.02,.41-.1*j,Math.PI/2);
    for(let i=0;i<570;i++){
      const x=rng()*51-25.5,z=rng()*74-37;
      const c=['#e1c46a','#db7738','#e9b441','#609735'][i%4];
      if(i<100)shape(r,point,c,x,.048,z,.086,.026,.193).rotation.y=rng()*6;
      if(i%2===0&&i>158)continue;
      if(i%3===0)shape(r,sphere,'#5f9334',x,.007,z,.64,.11,.48);
      for(let j=-1;j<2;j++)shape(r,point,j?'#3f802a':'#92b72c',x+j*.096,.18,z,.066,.28,.079,-j*.5);
      if(i%2)continue;
      const col=['#fff1b0','#ff8163','#ffd321','#ffabd3'][(i/2)%4];
      for(let j=0;j<5;j++)shape(r,point,col,x+Math.sin(j*1.257)*.135,.42+.105*Math.cos(j*1.257),z,.095,.12,.056,-j*1.257);
      shape(r,sphere,'#ffb319',x,.43,z+.054,.084);
    }
    for(const [x,z] of [[11,10.14],[-16,13.14],[-8,-8.86],[10,-21.86],[17,-6.86]]){
      for(let i=0;i<7;i++)shape(r,sphere,'#a18d68',x-1.9+i*.63,.004,z+1.14+Math.sin(i*1.4)*.2,.32,.079,.24);
    }
  }
  // 보스가 기다리는 자리. 여섯 지역에서 글자 잎과 연결되는 서로 다른 구조물을 세운다.
  function shrine(r,id,[dark,mid,gem,light]){
    const cx=38,cz=id==='river'?.49:-5.2;
    const block=(c,x,y,z,w,h,d,a=0)=>shape(r,cube,c,cx+x,y,cz+z,w,h,d,a);
    const jewel=(c,x,y,z,w,h,d,a=0)=>shape(r,point,c,cx+x,y,cz+z,w,h,d,a);
    const orb=(c,x,y,z,w,h,d)=>shape(r,sphere,c,cx+x,y,cz+z,w,h,d);
    for(const k of [-1,1]){
      const x=k*3.73;
      if(id==='river'){
        for(let j=-2;j<=2;j++)jewel(j%2?gem:light,x+.34*j,.56,0,.33,1.12-.1*Math.abs(j),.41,-j*.54);
        for(let j=0;j<3;j++)orb(mid,x-.3*j*k,.06,-.36*j,.83,.22,.86);
      }else if(id==='forest'){
        block('#51322e',x,2.02,-.27,.65,4.8,.67,-k*.15);
        for(let j=0;j<5;j++){
          orb(j%2?mid:'#448766',x-k*.74*j,4.4+.36*Math.sin(j),-.58,1.62,1.04,1.35);
          const n=x-k*.71*j;
          block(dark,n,3.46,0,.043,1.51,.05);
          jewel(j%2?light:gem,n,2.59+.31*Math.sin(j*7),0,.17,.29,.17);
        }
      }else if(id==='sky'){
        for(let j=0;j<7;j++)orb(j%3?'#e4d6fe':'#fff3dd',x+.67*Math.cos(2*j),.19+.61*j,-.22,.84,.7,.78);
        for(let j=-2;j<=2;j++)jewel(light,x+k*(1+j*.3),2.81+j*.46,0,.23,.96,.24,-k*1.26);
      }else{
        const h=id==='castle'?4.5:3.6;
        block(dark,x,h*.5,0,.96,h,.91);
        block(mid,x,h*.5,.46,.74,h,.079);
        for(const y of [.19,.74,h-.31,h])block(y===h?gem:dark,x,y,0,1.36,.23,1.3);
        jewel(gem,x,h*.56,.57,.27,.81,.18);
        if(id==='fire'){
          for(let j=-1;j<=1;j++)jewel(j?gem:light,x+.33*j,h+.48,0,.33,j?.72:1.11,.39,-.42*j);
        }else if(id==='mountain'){
          for(let j=0;j<6;j++)orb(j%2?'#b89c7c':mid,x+k*j*.32,h+.17-j*.48,0,.71,.33,.65);
        }else jewel(mid,x,h+.6,0,1,1.26,.98);
      }
      for(let i=0;i<4;i++)jewel(i%2?gem:mid,k*(4.32+i*.4),.43,.6+.28*i,.33,.72+i*.16,.47,-k*.48);
    }
    for(let j=-5;j<=5;j++){
      const y=3.25+.037*j*j;
      if(id==='castle'||id==='fire'){
        block(dark,j*.642,y+.36,-.42,.69,.25,.95,.063*j);
        block(gem,j*.642,y+.23,-.023,.68,.079,.1,.063*j);
      }
      if(id==='river'||id==='sky')jewel(j%2?light:gem,j*.43,2.86-.082*j*j,0,.136,.18,.18);
    }
    shape(r,loop,gem,cx,2.05,cz,1.15);
    shape(r,loop,light,cx,2.05,cz,1.29);
    block(dark,0,2.05,0,1.49,1.49,.14,Math.PI/4);
  }
  function ruins(r,area,[dark,mid,gem,light]){
    const id=area.id,gap=area.obstacles?.find(o=>o.kind==='gap'),rng=WORLD.rng(71);
    for(let i=-5;i<=5;i++){
      const x=i*8;
      if(['fire','mountain','castle'].includes(id)){
        for(let j=-2;j<=2;j++){
          const n=x+j*1.6,h=2+rng()*4;
          shape(r,point,j%2?mid:dark,n,0,-11.9,2.1,h,2,.22*j);
          shape(r,point,gem,n+.25,h*.38,-10.61,.26,h*.46,.3,.2);
        }
      }
      if(id==='castle'||id==='sky'){
        const a=id==='sky'?rng()*1.3:0;
        for(const k of [-1,1]){
          shape(r,cube,dark,x+k*2.9,2+a,-9.7,.44,4,.58);
          for(const j of [.25,3.2,3.6])shape(r,cube,gem,x+k*2.9,j+a,-9.7,.69,.13,.75);
        }
        for(let j=-2;j<=2;j++){
          const y=3.9+a+j*j*.11;
          shape(r,cube,mid,x+j*1.45,y,-9.7,1.57,.45,1.55,j*.14);
          shape(r,cube,light,x+j*1.45,y-.26,-9.7,1.57,.073,1.62,j*.14);
        }
        shape(r,loop,gem,x,2.5+a,-9.5,1.14);
        shape(r,point,light,x,2.5+a,-9.5,.29,.72,.29);
      }
      if(id==='forest'||id==='river'){
        for(let j=0;j<7;j++){
          const px=x+rng()*8-4,z=-10+rng()*2;
          if(gap&&Math.abs(px-gap.x)<2.48)continue;
          for(let k=-1;k<=1;k++)shape(r,point,mid,px+k*.28,.54,z,.26,1.09,.29,-k*.63);
          for(let k=-2;k<=2;k++)shape(r,sphere,k%2?light:gem,px+.21*k,1.29-.058*k*k,z,.14,.3,.14,-k*.4);
          if(id==='forest'){
            shape(r,cube,dark,px,2.5,z-3,.39,5,.24);
            shape(r,sphere,mid,px,5,z-3,1.28,1.67,1.19);
          }
        }
      }
      for(let n=0;n<5;n++){
        const px=x+n*1.6-3;
        for(const k of [-1,1]){
          const pz=(id==='river'?6:0)+k*(1.95+rng()*.42);
          if(gap&&Math.abs(px-gap.x)<2.4)continue;
          if(id==='river'||id==='forest'||id==='sky')shape(r,point,gem,px,.036,pz,.15,.03,.32).rotation.y=k*1.09;
          else {
            shape(r,cube,dark,px,.02,pz,1.4,.055,.41);
            shape(r,cube,i%2?gem:light,px,.057,pz,.87,.02,.045);
          }
        }
      }
    }
    shrine(r,id,[dark,mid,gem,light]);
    // 보스 문양과 네 모서리의 봉인
    const z=id==='river'?6:0;
    for(const radius of [2.8,3.17,4.07]){
      const band=shape(r,loop,radius===3.17?dark:gem,37,.076,z,radius,radius,.43);
      band.rotation.x=Math.PI/2;
    }
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8;
      shape(r,point,j%2?gem:light,37+3.58*Math.sin(a),.074,z+3.58*Math.cos(a),.24,.04,.39).rotation.y=a;
    }
  }
  const lights={};
  function particles(col){
    if(lights[col])return lights[col];
    const m=new T.PointsMaterial({size:.125,color:col,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending});
    const g=new T.BufferGeometry(),xyz=new Float32Array(3*95);
    g.setAttribute('position',new T.BufferAttribute(xyz,3));const o=new T.Points(g,m);o.frustumCulled=false;
    return lights[col]=o;
  }
  let current=null;
  E.sceneHooks.push((scene,a,s)=>{
    current=null;
    const style=styles[a.id];if(!style)return;
    const garden=a.id==='grove',done=s.flags['c'+style[4]+'done'];
    const palette=done?[style[0],style[1],'#ffda74','#fff8e1']:style;
    const terrain=M.batchDollParts(scene,'trail-'+a.id+!!done,r=>garden?forestFloor(r):ruins(r,a,palette));
    if(!garden){
      const glyph={fire:'火',river:'水',forest:'木',mountain:'山',sky:'風',castle:'光'}[a.id];
      const crest=WORLD.sprite(glyph,{font:'"Noto Serif KR",serif',weight:900,size:177,stroke:11,strokeColor:palette[0],color:palette[3],s:1.84});
      crest.material.depthTest=false;crest.renderOrder=3;
      crest.position.set(38,2.05,a.id==='river'?.65:-5.04);scene.add(crest);
    }
    current=particles(palette[2]);scene.add(current);
    if(garden){
      terrain.matrixAutoUpdate=false;
      terrain.matrix.makeShear(0,0,0,0,0,-a.slope);
      const mat=MODELS.mat('#173b20',{transparent:true,opacity:.16,depthWrite:false});
      for(const [x,z] of [[11,10.14],[-16,13.14],[-8,-8.86],[10,-21.86],[17,-6.86]]){
        for(let i=0;i<29;i++){
          const o=put(scene,new T.Mesh(geo('leafShadow',()=>new T.CircleGeometry(1,9)),mat),[x+2.4*Math.sin(i*5),.046-a.slope*(z+2.39*Math.cos(i*3.3)),z+2.39*Math.cos(i*3.3)],[.39+i%4*.17,.48,1],[-Math.PI/2+Math.atan(a.slope),0,i]);
          o.renderOrder=1;
        }
      }
    }
  });
  E.ticks.push((dt,t)=>{
    if(!current||!E.hero)return;
    const a=current.geometry.attributes.position,p=E.hero.position;
    current.position.set(p.x,p.y,p.z);
    for(let i=0;i<a.count;i++)a.setXYZ(i,(i*3.741+p.x*-1+200)%20-10+.29*Math.sin(t+i),(t*.52+i*.69)%5,(i*9.146-p.z+160)%16-8);
    a.needsUpdate=true;
  });
})();

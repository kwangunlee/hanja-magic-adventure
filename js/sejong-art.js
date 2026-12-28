// 세종 호수공원에서 떠올린 상상 속 축제. 이야기마다 주인공과 무대가 하나씩 있다.
(() => {
  const T=THREE,M=MODELS,{put,geo,mat,BOX,CYL,SPH,batchDollParts:batch}=M;
  const ink='#213354',gold='#ffbe45',sand='#fff1c6',teal='#225e60',red='#9f3929',leaf='#75c85c',wood='#935234';
  const group=(p,x=0,y=0,z=0)=>put(p,new T.Group(),[x,y,z]);
  const box=(p,c,x,y,z,w,h,d,roll=0)=>put(p,BOX(w,h,d,c),[x,y,z],1,[0,0,roll]);
  const ball=(p,c,x,y,z,w,h=w,d=w,roll=0)=>put(p,new T.Mesh(geo('sj-sphere',()=>new T.SphereGeometry(1,16,12)),mat(c)),[x,y,z],[w,h,d],[0,0,roll]);
  const disc=(p,c,x,y,z,r,h,rb=r)=>put(p,CYL(r,rb,h,c,{},32),[x,y,z]);
  const ring=(p,c,x,y,z,r,a)=>put(p,new T.Mesh(geo('sj-arc-'+r+'-'+a,()=>new T.TorusGeometry(r,.095,8,40,a)),mat(c)),[x,y,z]);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function text(p,str,x,y,z,width){
    const q=WORLD.sprite(str,{w:512,h:128,size:65,font:'Jua,sans-serif',weight:400,color:'#fff8de',stroke:13,strokeColor:'#1c334c'});
    put(p,q,[x,y,z],[width,width/4,1]);return q;
  }
  function bus(p,x,z,home){
    const body=group(p,x,0,z);
    batch(body,'sj-express',q=>{
      box(q,teal,0,1,0,4.92,1.54,1.78);
      box(q,sand,0,1.54,0,4.85,.86,1.8);
      box(q,red,0,2,0,4.92,.14,1.85);
      box(q,sand,0,2.13,0,2.84,.16,1.28);
      box(q,gold,0,.91,0,4.93,.13,1.82);
      for(const k of [-1,1]){
        for(let j=0;j<5;j++){
          const xx=-1.88+j*.94;
          box(q,ink,xx,1.53,k*.915,.88,.72,.04);
          box(q,'#427895',xx,1.64,k*.94,.79,.41,.02);
          box(q,'#9bdcdb',xx-.16,1.72,k*.957,.24,.08,.01,-.4);
        }
        for(const j of [-1,1]){
          put(q,CYL(.395,.395,.24,ink),[1.55*j,.405,.85*k],1,[Math.PI/2,0,0]);
          put(q,CYL(.2,.2,.255,sand),[1.55*j,.405,.86*k],1,[Math.PI/2,0,0]);
          ball(q,j===1?'#ffffba':red,j*2.47,.76,k*.58,.052,.13,.16);
        }
        box(q,ink,k*2.441,1.51,0,.04,.74,1.62);
        box(q,sand,0,.61,k*.919,1.75,.35,.028);
      }
      box(q,ink,.95,.69,.931,.8,1.01,.07);
      for(const k of [.76,1.14])box(q,teal,k,.66,.969,.32,.82,.04);
    });
    const name=home?'관평동':'세종시';
    put(body,WORLD.label3d(name,{wd:1.48,ht:.34,size:83,color:ink,bg:sand}),[-.16,.61,.953]);
    body.userData.tall=2.2;body.userData.boxView=[4.84,1.8];ENGINE.E.tall.push(body);
    return body;
  }
  function puppet(p,frog){
    const model=group(p),fur=frog?'#87d35d':'#fff3da';
    batch(model,'sj-'+(frog?'frog':'rabbit'),q=>{
      ball(q,fur,0,.4,0,.42,.47,.34);
      ball(q,sand,0,.39,.14,.32,.35,.24);
      ball(q,fur,0,.93,0,.58,frog?.36:.5,.45);
      for(const d of [-1,1]){
        ball(q,fur,.35*d,.19,.04,.21,.15,.28);
        ball(q,fur,.4*d,.46,.16,.14,.22,.14,d*.38);
        if(frog){
          ball(q,leaf,.29*d,1.2,.08,.23);
          ball(q,'#fff8d2',.29*d,1.22,.2,.19);
        }else{
          ball(q,fur,.24*d,1.52,-.05,.155,.51,.12,-d*.19);
          ball(q,'#ffab98',.24*d,1.51,.008,.09,.4,.083,-d*.19);
        }
        const x=d*(frog?.29:.202),y=frog?1.22:.965,z=frog?.364:.426;
        ball(q,ink,x,y,z,.078,.091,.05);
        ball(q,'#ffffff',x-.02,y+.036,z+.043,.024);
        ball(q,'#ff9682',d*.35,.84,.358,.083,.046,.03);
        ball(q,ink,d*.06,.82,.437,.075,.018,.014,d*.26);
      }
      if(!frog)ball(q,'#bb615c',0,.868,.458,.05,.033,.02);
      ball(q,red,0,.61,.32,.12,.11,.08);
    });
    return model;
  }
  // 같은 그루터기를 광장과 이야기 양쪽에서 볼 수 있다. 나이테와 갈라진 수피를 각각 만든다.
  let rings;
  function endgrain(){
    if(rings)return rings;
    const cv=document.createElement('canvas');cv.width=cv.height=384;
    const c=cv.getContext('2d'),rand=WORLD.rng(186);
    c.fillStyle='#d89a57';c.fillRect(0,0,384,384);c.translate(177,202);
    for(let i=26;i>0;i--){
      const r=i*8;
      c.beginPath();
      for(let j=0;j<200;j++){
        const a=j*Math.PI/100,d=r+Math.sin(a*3+i*.091)*r*.045+Math.sin(a*9)*2+rand();
        c.lineTo(Math.cos(a)*d,Math.sin(a)*d*.968);
      }
      c.closePath();c.fillStyle=i%3?'#deb06f':'#e8ba7b';c.fill();
      c.strokeStyle=i%2?'#a46539':'#c68850';c.lineWidth=i%3?1.7:4;c.stroke();
    }
    c.fillStyle='#743d28';
    for(let i=0;i<10;i++){
      c.rotate(1.71);c.beginPath();c.moveTo(218,4);c.lineTo(111+rand()*71,rand()*14);
      c.lineTo(213,11);c.fill();
    }
    const map=new T.CanvasTexture(cv);map.encoding=T.sRGBEncoding;map.anisotropy=4;
    rings=new T.MeshStandardMaterial({map,roughness:.91});return rings;
  }
  function grove(p){
    const bark=batch(p,'sj-stump',q=>{
      const rand=WORLD.rng(386);
      disc(q,'#4b281f',0,.49,0,.737,.995,.886);
      for(let i=0;i<41;i++){
        const a=i*Math.PI*2/41,s=group(q);
        s.rotation.y=a;
        const width=.063+rand()*.022,c=['#6f3824','#583026','#884426','#653320','#814631'][i%5];
        const flare=.865+(i%5===0?.326:.041)*rand(),end=.721+rand()*.042;
        const seg=M.cut('stump-'+i,[[0,width*1.42,.117,flare],[.23,width*1.13,.097,.837+rand()*.056],[.47,width,.078,.779],[.84,width,.052,.75],[1.008+rand()*.04,width,.051,end],[1.015,0,0,end]]);
        put(s,new T.Mesh(seg,mat(c)));
      }
      disc(q,'#ab652f',0,.997,0,.747,.059,.757);
      for(let i=0;i<5;i++){
        const x=-2.884+(i%3)*.96,z=.257+.84*Math.floor(i/3);
        disc(q,'#db5719',x,.136,z,.108,.238,.046);
        ball(q,'#f68426',x,.247,z,.111,.051,.109);
        for(let k=-1;k<=1;k++)LANDSCAPE.sprig(q,x,.271,z,k*.63,1.27*i+k,1.12);
      }
      for(let j=0;j<3;j++){
        const x=-.65-j*.123,z=.65-.083*j,h=.171+.127*(j%2);
        disc(q,'#f8dfaf',x,h*.46,z,.039,h,.061);
        ball(q,j%2?'#ad3216':'#dc6426',x,h,z,.136,.092,.131);
        for(let k=0;k<4;k++)ball(q,sand,x+.079*Math.sin(k*1.57),h+.072,z+.08*Math.cos(k*1.57),.017);
      }
    });
    LANDSCAPE.surface(bark,'bark');
    put(p,new T.Mesh(geo('sj-rings',()=>new T.CircleGeometry(.733,64)),endgrain()),[0,1.028,0],1,[-Math.PI/2,0,0]);
    const m=puppet(p,false);m.rotation.y=-.28;
    return t=>{
      const a=(t*.55)%1;
      m.position.set(1.58+.46*Math.sin(t*1.73),.16+.53*4*a*(1-a),.12);
      m.rotation.z=.085*Math.sin(t*3.46);
    };
  }
  function well(p){
    batch(p,'sj-well',q=>{
      disc(q,'#315875',0,.71,0,.87,.06);
      for(let j=0;j<3;j++)for(let i=0;i<12;i++){
        const a=(i+j*.5)*Math.PI/6;
        box(q,['#648ba1','#9dabb2','#e0c79a'][(i+j)%3],Math.sin(a)*.94,.19+.338*j,Math.cos(a)*.94,.51,.333,.38).rotation.y=a;
      }
      for(const k of [-1,1]){
        box(q,wood,1.23*k,1.36,-.6,.14,2.72,.16);
        box(q,teal,.78*k,2.84,-.63,1.87,.16,1.25,-k*.35);
        box(q,gold,.78*k,2.76,.036,1.87,.11,.085,-k*.35);
      }
      box(q,wood,0,2.28,-.59,2.93,.15,.17);
    });
    const m=puppet(p,true);
    return t=>{m.position.set(0,.76+.19*(1+Math.sin(t*2.4)),.08);m.rotation.y=Math.sin(t*1.5)*.57};
  }
  function hall(p){
    // 여러 겹의 둥근 지붕과 금빛 늑골로 수상 무대의 조개 모양을 만든다.
    batch(p,'sj-shell',q=>{
      for(let i=0;i<3;i++)disc(q,i===1?teal:sand,0,.1+.19*i,0,5.1-.32*i,.19).scale.z=.69;
      for(let i=0;i<9;i++){
        const a=(i-4)*.32,x=Math.sin(a),y=Math.cos(a);
        ball(q,i%2?'#3e91b4':'#255f87',x*2.54,1+y*2.23,-1.4,.92,2.84,.49,-a);
        ball(q,i%2?'#b9eee4':'#f8e4b6',x*2.49,1+y*2.16,-1.02,.78,2.59,.33,-a);
        ball(q,gold,x*4.98,1+y*4.79,-.93,.13);
        box(q,gold,x*2.42,1+y*2.3,-.65,.065,4.8,.066,-a);
      }
      // 무대 마루에 별무늬 상감과 띠를 두른다.
      for(const [r,y,c] of [[4.455,.582,wood],[4.39,.594,gold],[4.31,.606,'#183e56'],[4.06,.618,gold],[4,.63,'#25546a']]){
        disc(q,c,0,y,0,r,.018).scale.z=.69;
      }
      for(let j=0;j<24;j++){
        const a=j*Math.PI/12,leaf=group(q,3.21*Math.sin(a),.65,2.154*Math.cos(a));
        leaf.rotation.y=a;
        box(leaf,j%2?sand:gold,0,0,0,.118,.019,.118).rotation.y=.785;
      }
      ring(q,red,0,1.12,-.32,2.33,Math.PI);
      ring(q,gold,0,1.12,-.32,2.15,Math.PI);
    });
  }
  function skyline(scene){
    const city=group(scene);
    batch(city,'sj-skyline',q=>{
      const rand=WORLD.rng(187);
      for(let i=0;i<31;i++){
        const a=i*Math.PI*2/31,x=Math.sin(a)*34,z=Math.cos(a)*34,h=5+rand()*12;
        const b=group(q,x,0,z);b.rotation.y=a+Math.PI;
        box(b,['#6094a8','#67809a','#57759b'][i%3],0,h/2,0,5.4,h,5);
        for(let j=0;j<Math.floor(h/1.6);j++){
          box(b,'#dfd4c5',0,1.55+j*1.6,0,5.55,.23,5.13);
          for(let k=-1;k<=1;k++)box(b,rand()<.5?'#ffda8d':'#8abfc7',k*1.57,.86+j*1.6,2.52,1.24,.79,.06);
        }
      }
    });
  }
  // 먹구름 단장. 네 겹의 운문과 갓은 한 묶음, 두 갓끈과 중앙 옥은 따로 움직인다.
  function cloud(){
    const m=M.rig({h:1.9,float:true}),u=m.userData,p=u.body,knots=[];
    const dark='#101833',brass='#e69b3c',rim='#ffdc83',jade='#41d8c1';
    const hd={x:0,y:1.04,z:.115,r:.506};
    batch(p,'sj-cloud-lord',q=>{
      ball(q,'#243455',0,1.06,0,.79,.48,.45);
      for(const k of [-1,1]){
        ball(q,'#323766',k*.57,.95,-.06,.45,.374,.43,k*.25);
        ball(q,'#5864a1',k*.49,1.3,.01,.361,.31,.32);
        ball(q,'#4c6191',k*.77,1.13,.038,.3,.252,.296);
        ball(q,'#22264d',k*.37,.787,.114,.349,.275,.319);
        ball(q,'#374779',k*.605,.993,.246,.293,.276,.253);
        // 구름 양끝에서 안으로 말려 드는 금실
        const curl=[[1.11,1.23,.025],[.997,.958,.175],[.806,.821,.357],[.608,.835,.45],
          [.506,.994,.5],[.584,1.111,.49],[.737,1.077,.47],[.712,.987,.497],[.649,1.003,.508]];
        put(q,M.TUBE('sj-curl-'+k,curl.map(([x,y,z])=>[x*k,y,z]),.024,brass));
        ball(q,rim,.649*k,1.003,.508,.033);
        ball(q,'#658bba',k*.895,1.258,-.111,.27,.104,.156,k*.65);
      }
      ball(q,'#252e59',0,hd.y,hd.z,hd.r);
      // 갓의 안쪽을 붉게 칠하고 챙 끝과 띠에 가는 금테를 두른다.
      put(q,M.LATHE('sj-gat',[[0,0],[.54,.018],[.89,.059],[1.08,.107],[1.082,.138],[.92,.123],[.53,.088],
        [.457,.095],[.359,.538],[.335,.565],[0,.566]],dark),[0,1.506,-.04]);
      disc(q,'#8e3028',0,1.544,-.04,.804,.021,.534);
      put(q,new T.Mesh(geo('sj-gat-rim',()=>new T.TorusGeometry(1.077,.017,6,56)),mat(rim)),[0,1.627,-.04],1,[Math.PI/2,0,0]);
      disc(q,'#a82d31',0,1.698,-.04,.431,.158,.47);
      for(const y of [1.631,1.778,2.046])disc(q,rim,0,y,-.04,y>2?.366:y>1.7?.437:.469,.024);
      for(const [r,y,h,c] of [[.14,2.083,.038,brass],[.093,2.122,.056,rim]])disc(q,c,0,y,-.04,r,h);
      ball(q,jade,0,2.191,-.04,.085,.099,.085);
      for(let i=0;i<16;i++){
        const a=Math.PI*i/8;
        ball(q,brass,.45*Math.sin(a),1.712,.45*Math.cos(a)-.04,.034,.034,.034);
      }
      box(q,brass,0,1.749,.428,.258,.258,.047,Math.PI/4);
      box(q,dark,0,1.749,.456,.205,.205,.027,Math.PI/4);
      for(const k of [-1,1]){
        ball(q,'#be3141',k*.153,.624,.41,.175,.061,.086,k*.31);
        ball(q,rim,k*.168,.605,.46,.156,.023,.047,k*.31);
      }
      ball(q,brass,0,.563,.423,.103);
      ball(q,jade,0,.563,.48,.071);
    });
    const gem=put(p,BOX(.134,.134,.05,jade,M.GLOW('#10aeb9',.75)),[0,1.749,.484],1,[0,0,Math.PI/4]);
    for(const k of [-1,1]){
      const tie=group(p,k*.91,1.612,.374);knots.push(tie);
      batch(tie,'sj-gat-tie',q=>{
        disc(q,'#ba4329',0,-.292,0,.019,.59);
        for(let j=0;j<5;j++)ball(q,[rim,red,jade,red,rim][j],0,-.085-.092*j,0,j===2?.069:.05);
        ball(q,brass,0,-.55,0,.085);
        disc(q,'#bf2937',0,-.722,0,.043,.298,.09);
        disc(q,rim,0,-.625,0,.055,.041);
        for(const d of [-1,1])box(q,'#ff8455',d*.035,-.765,.056,.013,.209,.014,d*.13);
      });
    }
    u.jade=gem;
    u.face=M.face(p,hd,{sp:.173,er:.087,ey:.012,light:true,brow:rim,blush:false,mood:'angry'});
    M.setMood(m,'angry');
    u.animateArt=t=>{
      const wave=reduce?0:Math.sin(2.24*t+u.phase),strike=reduce?0:u.strike||0;
      // 전투에서 옆 구름에 표정이 가리지 않도록 시선을 관객 쪽으로 돌린다.
      if(u.id==='sjCloud'){
        p.rotation.y+=.38-.18*strike;
        // 공통 몬스터의 보라색 구슬 대신 날씨별 광륜을 쓴다.
        if(u.vfx&&!u.sjRim){u.vfx.motes.forEach(o=>o.visible=false);u.sjRim=true}
      }
      knots.forEach((tie,i)=>{
        tie.rotation.z=(i?1:-1)*(.24+strike*.35)+wave*.11;
        tie.rotation.x=.12*wave-.44*strike;
      });
      gem.scale.setScalar(1+.065*wave+.21*strike);
    };
    return m;
  }
  M.B.sjCloud=()=>{
    const m=cloud();
    m.scale.setScalar(.9);
    return m;
  };
  function page(p,i){
    const root=group(p);
    batch(root,'sj-stamp-'+i,q=>{
      const color=['#af4143','#116459','#214e8b'][i];
      box(q,color,0,0,0,.74,.93,.065);
      box(q,sand,0,0,.035,.642,.794,.027);
      for(const k of [-1,1]){
        const roller=disc(q,gold,0,k*.458,0,.043,.798);
        roller.rotation.z=Math.PI/2;
      }
      if(i===0){
        for(const k of [-1,1]){
          ball(q,red,.091*k,.18,.067,.061,.155,.036,-.21*k);
          ball(q,'#f89b71',.091*k,.18,.077,.028,.098,.046,-.21*k);
        }
        ball(q,red,0,-.024,.059,.206,.16,.089);
      }else if(i===1){
        ball(q,teal,0,-.014,.058,.246,.157,.092);
        for(const k of [-1,1])ball(q,teal,.114*k,.104,.072,.098);
      }else{
        box(q,ink,0,.074,.069,.034,.44,.034);
        for(let j=0;j<8;j++)box(q,red,-.034-j*.011,.25-j*.036,.079,.044+j*.022,.041,.025);
        box(q,color,0,-.112,.081,.392,.096,.052);
        for(const k of [-1,1])box(q,color,k*.211,-.074,.081,.132,.096,.052,k*.624);
      }
      if(i!==2)for(const k of [-1,1])ball(q,sand,k*.095,i?.096:-.01,.154,.028);
      box(q,color,0,-.282,.06,.367,.028,.026);
    });
    return root;
  }
  function stall(scene,x,z,nuts){
    const p=group(scene,x,0,z),color=nuts?red:teal;
    p.userData.tall=2.72;p.userData.boxView=[2.95,1.4];ENGINE.E.tall.push(p);
    batch(p,'sj-cart-'+nuts,q=>{
      box(q,wood,0,.41,0,2.78,.76,1.28);
      box(q,sand,0,.83,0,2.94,.16,1.39);
      for(const k of [-1,1]){
        box(q,wood,k*1.28,1.29,-.49,.11,2.5,.1);
        ball(q,gold,k*1.27,2.28,.53,.156,.26,.156);
      }
      for(const k of [-1,1]){
        box(q,teal,k*1.34,.47,.645,.081,.69,.061);
        box(q,gold,k*1.32,.432,.68,.067,.182,.061);
      }
      for(let i=-5;i<=5;i++){
        box(q,color,.23*i,.469,.662,.21,.51,.064);
        box(q,gold,.23*i,.611,.703,.129,.028,.032);
      }
      if(nuts){
        for(const k of [-1,1])ball(q,'#a75631',k*.41,1.67,0,.215);
        ball(q,'#97452a',0,1.27,0,.36);
        ball(q,'#a75631',0,1.67,0,.46,.46,.39);
        for(const k of [-1,1]){
          ball(q,sand,k*.137,1.67,.315,.2,.23,.08);
          ball(q,ink,k*.146,1.69,.39,.041,.053,.032);
          for(let j=0;j<3;j++)ball(q,'#cd7d28',k*(.67+.18*j),1,.34,.11,.134,.116);
        }
        ball(q,ink,0,1.55,.395,.058,.031,.024);
      }else{
        for(let i=-3;i<=3;i++)box(q,[gold,'#526b90',red,teal][(i+3)%4],i*.29,1.22,0,.241,.62,.53,i===3?-.24:0);
      }
    });
  }
  function festival(scene){
    const g=group(scene);
    const colors=['#bc2651','#eb8126','#e87d88','#c53215',sand];
    batch(g,'sj-parade',p=>{
      // 호숫가 표식과 돌 화단. 중앙 보행로와 다리는 비운다.
      const rng=WORLD.rng(57);
      for(const k of [-1,1]){
        for(let j=0;j<3;j++){
          const x=k*[5.6,7.4,12.8][j],z=10.8+Math.sin(j)*.36;
          disc(p,'#9f613a',x,.207,z,.79,.384,.65);
          disc(p,'#f5c884',x,.394,z,.84,.105);
          disc(p,'#5c4537',x,.455,z,.762,.034);
          disc(p,teal,x,.273,z,.782,.112,.747);
          for(let i=0;i<29;i++){
            const a=i*2.4,r=Math.sqrt(i/29)*.707,px=x+r*Math.sin(a),pz=z+r*Math.cos(a);
            const size=1.16+.67*rng()-.6*r;
            for(let k=-1;k<=1;k++)LANDSCAPE.sprig(p,px,.465,pz,k*.79,a+k,size);
            if(i%4!==1)LANDSCAPE.bloom(p,px,.451+.248*size,pz,.746+.294*rng(),colors[(i+j*2)%5],a);
          }
        }
        // 나루에서 본 빨강과 파랑 두 깃발
        const x=k<0?-8.5:-3.3;
        disc(p,wood,x,1.36,-6.02,.043,2.63);
        ball(p,gold,x,2.69,-6.02,.083);
        box(p,k<0?'#f24836':'#2660de',x+.36,2.34,-6.02,.71,.45,.046);
        for(let j=0;j<15;j++){
          const pad=group(p,k*(3.8+rng()*11),.083,-13.5-rng()*2.85);
          disc(pad,j%2?'#427e68':'#7ead5f',0,0,0,.19+rng()*.17,.039);
          if(j%3)continue;
          for(let n=0;n<5;n++){
            const a=n*Math.PI*2/5;
            const petal=ball(pad,'#ffb7cd',Math.sin(a)*.089,.1,Math.cos(a)*.089,.065,.135,.073);
            petal.rotation.set(.68,a,0,'YXZ');
          }
          ball(pad,gold,0,.14,0,.064);
        }
      }
    });
  }
  // 공연장의 뒷막. 그림은 한 번만 만들고, 앞쪽 난간·등불·관객은 실제 무대에 놓는다.
  let curtain;
  function lakeAtDusk(){
    if(curtain)return curtain;
    const paper=document.createElement('canvas'),W=2048,H=448;
    paper.width=W;paper.height=H;
    const q=paper.getContext('2d'),rnd=WORLD.rng(123);
    const rect=(x,y,w,h,c)=>{q.fillStyle=c;q.fillRect(x,y,w,h)};
    const dot=(x,y,r,c)=>{q.fillStyle=c;q.beginPath();q.arc(x,y,r,0,Math.PI*2);q.fill()};
    const grad=(a,b,stops)=>{
      const g=q.createLinearGradient(0,a,0,b);
      stops.forEach(([k,c])=>g.addColorStop(k,c));return g;
    };
    rect(0,0,W,H,grad(0,341,[[0,'#141939'],[.39,'#26376a'],[.67,'#87659a'],[.88,'#f39586'],[1,'#ffd997']]));
    for(let i=0;i<370;i++)dot(W*rnd(),294*rnd(),rnd()*1.45,'#fff4c4ae');
    const moon=934;
    const halo=q.createRadialGradient(moon,245,21,moon,245,108);
    halo.addColorStop(0,'#ffeebd9f');halo.addColorStop(1,'#ffddaa00');
    dot(moon,245,108,halo);dot(moon,245,26,'#ffebb9');dot(moon-2,242,23,'#fffce1');
    for(let i=0;i<58;i++){
      const x=rnd()*W,y=204+rnd()*105;
      rect(x,y,10+rnd()*100,1+rnd()*3,'#ffdbbc55');
    }
    for(let j=0;j<2;j++){
      q.beginPath();q.moveTo(0,351);
      for(let x=0;x<=W;x+=4)q.lineTo(x,292+j*24+Math.sin(x*.023+j)*13+Math.cos(x*.041+j)*8);
      q.lineTo(W,351);q.fillStyle=j?'#3e4776':'#765780';q.fill();
    }
    for(let x=0;x<W;x+=20+rnd()*17){
      const h=(.32+.68*Math.min(1,Math.abs(x-990)/330))*(24+rnd()*89);
      const w=18+rnd()*21;
      rect(x,340-h,w,h,'#263b61');rect(x,340-h,w*.29,h,'#42527c');
      if(h>80)rect(x+w*.5,333-h,2,9,'#ffe288');
      for(let y=345-h;y<334;y+=8)for(let k=3;k<w-4;k+=7){
        if(rnd()<.66)rect(x+k,y,4,3,rnd()>.48?'#ffce87':'#84c6cf');
      }
    }
    rect(0,340,W,108,grad(340,H,[[0,'#cf858f'],[.28,'#5d6693'],[1,'#174363']]));
    for(let i=0;i<1250;i++){
      const x=rnd()*W,y=rnd()*105;
      const gold=Math.abs(x-moon)<15+y*.49&&rnd()<.84;
      rect(x,341+y,3+rnd()*(10+y*.1),rnd()*2+.55,gold?'#ffe4a6':'#add4e844');
    }
    for(let i=0;i<65;i++){
      const y=rnd()*76;
      rect(moon+(rnd()-.5)*(25+y)-10,342+y,rnd()*22+3,1.8,'#fff3c1be');
    }
    // 호수를 비스듬히 건너는 둥근 보행교와 불빛
    for(const k of [-1,1]){
      q.beginPath();q.moveTo(468,340);
      q.bezierCurveTo(690,287+31*k,1360,287+31*k,1570,340);
      q.lineWidth=7;q.strokeStyle='#183754';q.stroke();
      q.lineWidth=2;q.strokeStyle=k<0?'#ffd583':'#79d9c7';q.stroke();
    }
    for(let x=0;x<W;x+=20){
      if(x>554&&x<1500){
        const a=(x-1019)/551,y=340-62*(1-a*a);
        rect(x,y,1,44*(1-a*a),'#ffdca08a');
        dot(x,y,2,'#fff8b4');
        if(x%120===0)rect(x-2,y+44*(1-a*a),5,351-y-44*(1-a*a),'#233b57');
      }
    }
    curtain=new T.CanvasTexture(paper);curtain.encoding=T.sRGBEncoding;
    return curtain;
  }
  // 먹빛 옻칠 마루. 나뭇결, 반사광, 나전 무늬를 한 장에 구워 재대결에도 쓴다.
  let deck;
  function moonDeck(){
    if(deck)return deck;
    const cv=document.createElement('canvas');cv.width=1536;cv.height=896;
    const c=cv.getContext('2d'),rnd=WORLD.rng(383),tau=Math.PI*2;
    const pool=(x,y,r,a,b)=>{
      const fill=c.createRadialGradient(x,y,0,x,y,r);
      fill.addColorStop(0,a);fill.addColorStop(1,b);c.fillStyle=fill;
      c.fillRect(x-r,y-r,r*2,r*2);
    };
    c.fillStyle='#142138';c.fillRect(0,0,1536,896);
    for(let j=0;j<32;j++){
      const y=j*28;
      c.fillStyle=['#21314a','#223550','#283953','#20324b'][Math.floor(rnd()*4)];
      c.fillRect(0,y,1536,27);
      for(let n=0;n<50;n++){
        c.fillStyle=rnd()<.5?'#081c3235':'#6eb5c521';
        c.fillRect(rnd()*1536,y+rnd()*27,10+rnd()*123,.4+rnd()*.67);
      }
    }
    pool(750,229,520,'#7cbdb4aa','#20566300');
    for(let i=-5;i<=5;i++){
      const x=768+i*123;
      pool(x,252,68,'#ffae5669','#ff903300');
      for(let j=0;j<24;j++){
        const y=rnd()*104;
        c.fillStyle='rgba(255,189,95,'+(.32*(1-y/104))+')';
        c.fillRect(x+rnd()*33-24,230+y,rnd()*22+4,.6+rnd()*2.6);
      }
    }
    for(const x of [625,905])pool(x,444,148,'#52c8ce59','#50808600');
    c.translate(768,448);c.scale(1,.785);
    const line=(r,w,col)=>{
      c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=col;c.lineWidth=w;c.stroke();
    };
    line(299,24,'#101f39bb');
    for(const r of [55,61,272,285,312,316])line(r,r===285?3:1.4,r===285?'#dba359':'#ffd58e');
    for(let i=0;i<64;i++){
      c.rotate(tau/64);
      c.fillStyle=i%2?'#78c7b8':'#ffcd78';
      c.beginPath();c.moveTo(-8,298);c.lineTo(0,292);c.lineTo(8,298);c.lineTo(0,304);c.closePath();c.fill();
      if(i%4)continue;
      c.beginPath();c.moveTo(0,64);c.bezierCurveTo(-46,120,-42,188,0,250);
      c.bezierCurveTo(42,188,46,120,0,64);
      c.fillStyle=i%8?'#10243e60':'#57aead44';c.fill();
      c.lineWidth=1.1;c.strokeStyle='#b7fbdb93';c.stroke();
      c.beginPath();c.moveTo(0,77);c.quadraticCurveTo(-38,145,0,213);
      c.quadraticCurveTo(38,145,0,77);c.fillStyle='#14264350';c.fill();
      c.beginPath();c.arc(0,259,3,0,tau);c.fillStyle='#fcd585';c.fill();
    }
    c.beginPath();c.arc(0,0,53,0,tau);c.fillStyle='#122c42';c.fill();
    c.fillStyle='#ffe4a7';c.font='bold 73px "Noto Serif KR",serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText('字',0,0);
    deck=new T.CanvasTexture(cv);deck.encoding=T.sRGBEncoding;deck.anisotropy=4;
    return deck;
  }
  function theater(scene){
    const floor=new T.Mesh(geo('sj-theater-floor',()=>new T.PlaneGeometry(30,17.5)),
      new T.MeshBasicMaterial({map:moonDeck(),toneMapped:false}));
    floor.rotation.x=-Math.PI/2;floor.position.y=.03;scene.add(floor);

    const back=new T.Mesh(geo('sj-curtain',()=>new T.PlaneGeometry(1,1)),
      new T.MeshBasicMaterial({map:lakeAtDusk(),fog:false,toneMapped:false}));
    back.position.z=-5.8;scene.add(back);
    const rail=group(scene,0,0,-4.86);
    batch(rail,'sj-orchestra',q=>{
      for(let i=-12;i<=12;i++){
        const x=i*.96;
        box(q,'#474266',x,.27,0,.118,.54,.133);
        if(i%3!==0)continue;
        const c=i%2?'#fc8564':'#ffc763';
        disc(q,ink,x,.55,0,.135,.13);
        ball(q,c,x,.79,0,.191,.23,.191);
        disc(q,wood,x,1.024,0,.125,.065);
        ball(q,sand,x,.8,.131,.081,.13,.08);
      }
      for(const y of [.17,.49])box(q,wood,0,y,0,24,.094,.1);
      box(q,gold,0,.54,0,24,.025,.11);
    });
    const guests=[puppet(scene,false),puppet(scene,true)];
    guests.forEach((v,i)=>{v.scale.setScalar(.71);v.position.set(i?6.4:-6.5,.05,-3.7);v.rotation.y=i?-.56:.56});
    const light=[];
    const lantern=M.geo('sj-lamp-glass',()=>new T.SphereGeometry(.31,16,10));
    for(const k of [-1,1]){
      const b=group(scene,k*7.44,0,-3.51);
      batch(b,'sj-moonLamp',q=>{
        disc(q,ink,0,1.5,0,.068,3.04);
        disc(q,gold,0,1.81,0,.114,.126);
        for(const y of [2.06,3.15]){
          disc(q,ink,0,y,0,.292,.132);
          disc(q,gold,0,y+.012,0,.301,.038);
        }
        ball(q,'#e04e30',0,2.61,0,.438,.607,.438);
        for(let i=-3;i<=3;i++){
          const y=i*.137;
          disc(q,'#ffba63',0,2.61+y,0,.448*Math.sqrt(1-(y/.607)**2),.024);
        }
        disc(q,ink,0,3.253,0,.088,.146,.373);
        ball(q,gold,0,3.364,0,.084);
      });
      const glass=put(b,new T.Mesh(lantern,mat('#ffbc5b',M.GLOW('#ff8a29',.66))),[0,2.6,.182],[.93,1.38,.86]);
      glass.castShadow=false;
      for(let j=0;j<8;j++){
        const spark=ball(scene,'#ffe6a4',k*(.75+.83*j),.6,-4.47,.033);
        light.push(spark);
      }
    }
    if(!reduce)scene.userData.sjAnimate=t=>{
      guests.forEach((v,i)=>{v.position.y=.05+.25*Math.pow(Math.max(0,Math.sin(3*t+i*2)),2);v.rotation.z=.11*Math.sin(3*t+i*2)});
      light.forEach((o,i)=>{o.position.y=.58+((t*.38+i*1.754)%2.5);o.scale.setScalar(.02+.019*Math.sin(3*t+i))});
    };
    return back;
  }
  window.LAKE_ART={theater,page,festival,puppet,stall,bus,text,group,grove,well,hall,skyline,cloud,reduce};
})();

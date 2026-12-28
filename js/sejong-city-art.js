// 세종 신도심과 금강 · 지형은 sejong-map.js, 축제 건축과 인물은 게임용 창작 모델.
(() => {
  const {group,slab,ball,line}=SJ_PIER,M=MODELS,T=THREE,A=LAKE_ART,E=ENGINE.E;
  const {put,CYL,batchDollParts:batch}=M,D=SJ_MAP,{crew,jobs}=SJ_LETTERS;
  const bronze='#ae7542',ink='#19354a',glass='#387688',cyan='#76bec1',ivory='#ebddbb',gold='#ecae46',wood='#683622',tau=Math.PI*2;
  const drum=(p,c,x,y,z,r,h,b=r,n=20)=>put(p,CYL(r,b,h,c,{},n),[x,y,z]);
  const square=(area,p,col,layer)=>area.ground.push({polys:[p],col,layer});
  const walkways=[
    [[-107,-57],[-93,-37],[-67,-37],[-51,-54],[-23,-47],[-31,-30],[-31,-19],[-20,-19]],
    [[-105,-26],[-93,-37],[-83,-26],[-62,-18],[-31,-19]],
    [[-53,30],[-35,24],[-18,16],[20,12],[39,5],[59,-7],[77,-24],[96,-35]],
    [[-105,-57],[-105,-26],[-87,2],[-66,15],[-53,30],[-65,59],[-39,50],[-27,72]],
    [[-65,59],[-82,76],[-104,97]],[[-39,50],[-5,35],[0,16]],
    [[-27,72],[-5,57],[-5,35],[20,12],[40,27],[54,50]],
    [[59,-7],[60,15],[54,50]],[[19,12],[33,-13],[42,-40],[66,-56],[77,-24]],
    [[-51,-54],[-47,-77],[-94,-79],[-105,-57]],[[82,93],[112,81],[118,56]],
    [[-5,57],[24,56],[54,50]]
  ];
  function expand(area){
    Object.assign(area,{w:D.w,d:D.d,name:'세종시',sub:'여덟 통의 답장',north:[0,-1],ground:[],blocks:D.blocks,ponds:[D.water,D.lake].map(poly=>({poly}))});
    for(const [i,p] of D.parks.entries())square(area,p,i?'#648655':'#90a85e',i+1);
    area.water[0].pts=[[-18,-11.7],[18,-11.7]];
    area.roads.push(...D.ways);
    area.scatter=['#496538','#848838','#ae5429'].map((col,k)=>({type:'tree',col,solid:false,pts:D.trees.filter((p,i)=>i%3===k)}));
    area.paths.push(...walkways.map((pts,i)=>({pts,cityWalk:true,w:3.65,y:.031+i*.0006,col:i%2?'#ceac81':'#e3c8a0'})));
    for(const j of jobs){
      const [x,z]=j.at;
      area.spots.push({id:j.id,x,z,r:2.64,free:false,type:'sjCity',label:j.friend.name+' · '+j.title});
      if(![3,4,10,13].includes(j.i))area.props.push(['sjSolid',x,z-4.79,0,{w:9.9,d:4.3}]);
      const poly=Array.from({length:12},(_,k)=>[x+7.28*Math.cos(k*tau/12),z-1+6*Math.sin(k*tau/12)]);
      square(area,poly,'#bca87b',5);
    }
  }
  function facade(p,i,col){
    const b=group(p);
    batch(b,'sj-building-'+i,q=>{
      const base=(color,w,h,z=0)=>{
        slab(q,color,0,h/2,z,w,h,4.13);
        for(let j=0;j<=9;j++)slab(q,ivory,(j-4.5)*w/10,h*.49,z+2.09,.07,h*.98,.11);
        for(let j=1;j*1.24<h;j++)slab(q,ink,0,j*1.24,z+2.1,w,.087,.11);
        for(const s of [-1,1])slab(q,bronze,s*w/2,h*.5,z,.18,h,4.31);
        slab(q,ivory,0,.12,z,w+.86,.24,4.75);
        slab(q,ink,0,.202,z+2.17,2.75,.17,.76);
        slab(q,cyan,0,1.13,z+2.16,1.77,1.91,.079);
        slab(q,ink,0,1.13,z+2.24,.051,1.91,.052);
        slab(q,col,0,2.16,z+2.29,3,.18,.81);
      };
      if(i===0||i===8){
        base(ink,9.85,3.56);
        // 책장을 넘긴 곡면과 공연장의 금빛 차양
        for(let k=-19;k<=19;k++){
          const x=k*.28,h=3.82+(i===0?.071*x*x-.15*x:.89+.86*Math.sin(x*.84));
          slab(q,k%2?glass:'#376077',x,h*.5,0,.282,h,4.33);
          slab(q,bronze,x,h*.5,2.19,.036,h,.09);
          for(let j=0;j<3;j++)slab(q,[ivory,gold,ivory][j],x,h+j*.112,.29,.302,.109,5.4+j*.21,i===0?.143*x-.15:.71*Math.cos(x*.84));
        }
        for(const x of [-4.4,-3.5,3.5,4.4])drum(q,ivory,x,1.53,2.65,.08,3.06);
      }else if([6,7].includes(i)){
        for(const x of [-3.12,0,3.12]){
          const height=x?2.7:4.18;
          ball(q,x?'#4f9996':'#447b8a',x,.18,0,2.02,height,2.28);
          for(let j=0;j<10;j++){
            const a=j*tau/10;
            line(q,ivory,.047,...Array.from({length:12},(_,k)=>{
              const angle=k*Math.PI/22,r=Math.cos(angle);
              return [x+Math.sin(a)*2.05*r,.18+height*Math.sin(angle),Math.cos(a)*2.31*r];
            }));
          }
          ball(q,gold,x,height+.19,0,.18);
          for(let k=0;k<4;k++)ball(q,k%2?'#527642':'#729940',x+(k-1.5)*.76,.38,2.13,.56,.66,.49);
        }
        slab(q,wood,0,1.08,2.31,1.55,2,.16);
        slab(q,cyan,0,1.08,2.49,1.21,1.73,.06);
      }else if([3,4,10].includes(i)){
        drum(q,ink,0,.239,0,3.48,.429,3.69,40);drum(q,ivory,0,.47,0,3.47,.085,3.55,40);
        drum(q,i===3?cyan:col,0,.54,0,3.26,.083,3.3,40);
        for(let j=0;j<14;j++){
          const a=j*tau/14;
          ball(q,gold,3.4*Math.cos(a),.622,3.4*Math.sin(a),.092);
        }
        if(i===4){
          for(const x of [-2.31,2.31])drum(q,wood,x,1.79,0,.092,2.68);
          for(let j=-6;j<=6;j++)slab(q,j%2?col:ivory,j*.414,3.13,0,.42,.151,2.71).rotation.x=.17;
          for(let j=-3;j<=3;j++)drum(q,wood,j*.49,1.01,.68,.22,.83,.19);
        }
        if(i===10){
          for(const x of [-.96,.96])put(q,new T.Mesh(M.geo('sj-cycle',()=>new T.TorusGeometry(.7,.092,6,32)),M.mat(ink)),[x,1.31,0]);
          line(q,gold,.091,[-.96,1.31,0],[0,1.31,0],[.72,2.11,0],[-.3,2.11,0],[-.96,1.31,0]);
          slab(q,ink,-.3,2.28,0,.61,.19,.17);
          slab(q,col,.86,1.94,0,.12,1.45,.12,.187);
        }
      }else if(i===13||i===14){
        for(let j=0;j<3;j++)slab(q,'#9e8c74',0,.15+j*.27,0,10.6-j*.63,.28,5-j*.28);
        for(const x of [-4,-2,0,2,4])for(const z of [-1.67,1.67]){
          drum(q,'#923a24',x,2.16,z,.138,2.75,.192);
          drum(q,ivory,x,.95,z,.251,.28,.316);
          slab(q,'#206054',x,3.45,z,.67,.47,.53);
        }
        for(let k=-18;k<=18;k++)for(const s of [-1,1]){
          const y=4.23+.0117*k*k/5;
          slab(q,k%2?'#263744':'#364b5c',k*.3,y,1.36*s,.31,.188,3.11).rotation.x=s*.46;
          ball(q,gold,k*.3,y-.67,2.75*s,.085);
        }
        slab(q,wood,0,3.42,0,10.42,.261,4.57);
      }else{
        const h=i===2||i===11?6.39:4.36;
        base([2,11].includes(i)?glass:'#4d6164',10,h);
        for(const k of [-1,1]){
          slab(q,i===5?col:ivory,4.28*k,h*.5,.22,1.5,h+.32,4.64);
          for(let j=0;j<4;j++)slab(q,bronze,k*(3.7+.33*j),h*.5,2.57,.075,h,.13);
        }
        for(let j=0;j<2;j++)slab(q,j?ink:ivory,0,h+.11+j*.29,0,11.1-j*.53,.28,5.3-j*.32);
        if(i===2||i===11){
          for(let j=-5;j<=5;j++)ball(q,j%2?'#476a3c':'#658341',j*.83,h+.74,.61,.57,.64,.59);
        }
        if(i===5)for(let j=0;j<4;j++)slab(q,[gold,col,cyan,'#ef9348'][j],(j-1.5)*1.33,h+1,0,1.29,1.28,1.42,.068*j);
      }
    });
    return b;
  }
  function actor(i){
    const f=crew[i];
    const kid=M.person({young:true,top:f.col,coat:i===2||i===7?f.col:null,bottom:'#23304a',hair:['short','bun','spiky','long','bun','short','spiky','long'][i],hairCol:['#402523','#24181c','#714326','#181826'][i%4],skirt:i===4?'#4c337c':null,collar:1,apron:i===6?'#f6e1a3':null});
    const head=kid.userData.head,body=kid.userData.trim;
    batch(head,'sj-kid-'+i,q=>{
      if(i===0||i===7){
        for(const k of [-1,1])put(q,new T.Mesh(M.geo('sj-frame',()=>new T.TorusGeometry(.112,.016,6,22)),M.mat(ink)),[k*.138,1.207,.43]);
        slab(q,ink,0,1.204,.43,.067,.023,.021);
      }else if(i===5||i===1){
        ball(q,f.col,0,1.5,0,.478,.26,.46);slab(q,ivory,0,1.503,.372,.58,.056,.42);
      }else if(i===2){
        for(const k of [-1,1])ball(q,gold,k*.426,1.21,0,.123,.172,.135);
      }else if(i===6){
        drum(q,ivory,0,1.59,0,.429,.21,.376);
        for(let j=-1;j<=1;j++)ball(q,'#fff3d3',j*.232,1.75,0,.24);
      }else{
        for(let j=0;j<5;j++)ball(q,i===3?'#ffd263':'#dd7597',.31+.094*Math.cos(j*tau/5),1.51+.094*Math.sin(j*tau/5),.28,.066);
      }
    });
    slab(body,bronze,0,.67,-.32,.45,.49,.192);slab(body,ivory,0,.73,-.42,.35,.119,.022);
    return kid;
  }
  function crossing(scene){
    // 이응다리 중심선을 따라 보이는 다리와 이동 판정에 같은 좌표를 쓴다.
    const track=D.ring.concat().reverse(),spur=[[73,81],[76,85],[82,92]];
    track.unshift([54,48]);
    for(const path of [track,spur]){
      for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],[a,b]=path[i],l=Math.ceil(Math.hypot(a-x,b-z)/.81);
        for(let k=0;k<=l;k++){
          const u=x+(a-x)*k/l,v=z+(b-z)*k/l;
          E.bridges.push({x0:u-1.68,x1:u+1.68,z0:v-1.68,z1:v+1.68});
        }
      }
    }
    batch(scene,'sj-ring-bridge',q=>{
      for(const path of [track,spur])for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],[a,b]=path[i],len=Math.hypot(a-x,b-z);
        const g=group(q,(a+x)/2,0,(b+z)/2);g.rotation.y=Math.atan2(a-x,b-z);
        slab(g,'#976441',0,.071,0,4.6,.106,len+.081);
        for(let j=0;j<Math.ceil(len*2);j++)slab(g,'#654530',0,.131,-len*.5+j*.5,4.55,.012,.021);
        for(const k of [-1,1]){
          slab(g,ink,k*2.18,.66,0,.067,.091,len+.58);
          slab(g,gold,k*2.18,.72,0,.092,.023,len+.58);
          for(let j=0;j<len;j+=1.19)slab(g,ink,k*2.18,.38,j-len/2,.064,.59,.06);
          ball(q,'#ffda8e',x,.786,z,.088);
        }
      }
    });
  }
  // 우표 여덟 종류를 모으면 생기는 공원의 우편 기구. 탑승 중에도 저장 위치는 땅에 그대로 둔다.
  function postalBalloon(scene){
    const ship=group(scene);
    batch(ship,'sj-air-post',q=>{
      const profile=[[.37,1.44],[.57,1.78],[.94,2.21],[1.21,2.73],[1.28,3.3],[1.18,3.81],[.9,4.19],[.53,4.38],[0,4.5]];
      const points=profile.map(([x,y])=>new T.Vector2(x,y));
      for(let i=0;i<16;i++){
        const a=tau*i/16,c=['#d95237','#f3c974','#23757c','#fff1c1'][i%4];
        const g=new T.LatheGeometry(points,5,a,tau/16+.001);
        put(q,new T.Mesh(g,M.mat(c)));
        line(q,bronze,.014,...profile.map(([r,y])=>[r*Math.sin(a),y,r*Math.cos(a)]));
      }
      for(const [r,y] of [[.42,1.51],[1.25,2.91],[1.3,3.36],[.35,4.45]])drum(q,gold,0,y,0,r,.064,r,40);
      for(let i=0;i<8;i++){
        const a=i*tau/8;
        ball(q,ivory,1.29*Math.sin(a),3.14,1.29*Math.cos(a),.11);
      }
      drum(q,wood,0,.29,0,.55,.57,.46,12);
      for(let k=0;k<5;k++)drum(q,k===4?gold:bronze,0,.093+k*.12,0,.49+k*.023,.04,.49+k*.023,12);
      drum(q,ink,0,1.42,0,.415,.14,.33,16);
      for(const i of [-1,1])for(const j of [-1,1]){
        line(q,wood,.022,[i*.36,.47,j*.36],[i*.255,1.47,j*.255]);
        ball(q,ivory,i*.44,.36,j*.32,.105,.177,.105);
      }
      slab(q,ivory,0,.3,.534,.48,.294,.061);
      for(const k of [-1,1])slab(q,bronze,.111*k,.316,.574,.268,.03,.03,.55*k);
      ball(q,'#d34a31',0,.27,.598,.044);
    });
    const pilot=M.build('hero');put(ship,pilot,[0,.18,0],.67);
    ship.visible=false;pilot.visible=false;
    const sign=A.text(ship,'별빛 우체국',0,2,1.03,2.35);
    const route=new T.CatmullRomCurve3([
      [-5.6,3.3,12],[-1,6.8,2],[11,10,-6],[34,10,-6],[55,9,1],[66,10,14],[61,11,36],[60,13,57],[59,15,71],[57,17,91],[51,17,107]
    ].map(pt=>new T.Vector3(...pt)));
    return {ship,pilot,sign,route};
  }
  let balloon=null;
  async function fly(){
    const g=GAME_API;
    if(!balloon||SJ_PUZZLES.count(g.S)!==8||E.area.id!=='sejong')return;
    const {ship,pilot,sign,route}=balloon,overlay=document.querySelector('#ov'),before=E.camLook;
    const stop=[0,.13,.35,.91,1],text=['호수공원　·　출발','수상 무대　·　水 물 수','수목원　·　木 나무 목','이응다리　·　橋 다리 교','금강　·　川 내 천'];
    let progress=0,waiting=A.reduce,idx=-1;
    const m=g.modal(`<div class="psTripBar"><span></span><button data-wait></button><button data-skip>다음 풍경</button><button data-land>내리기</button></div>`,'psTrip');
    overlay.classList.add('psAir');
    const q=k=>m.querySelector(k);
    const camera={from:[],at:[],fov:43,follow(dt){
      if(!waiting)progress=Math.min(1,progress+dt/32);
      const p=route.getPointAt(progress);
      ship.position.copy(p);ship.position.y+=waiting?0:.08*Math.sin(progress*34);
      ship.rotation.z=waiting?0:.047*Math.sin(progress*20);
      ship.rotation.y=-.38+.61*Math.sin(progress*6);
      const zoom=(innerWidth<innerHeight?1.38:1)*(1+.35*T.MathUtils.smoothstep(progress,.74,.91));
      const tx=innerWidth<innerHeight?0:1.9;
      this.from=[p.x+tx+3*zoom,p.y+7*zoom,p.z+9*zoom];
      this.at=[p.x+tx,p.y+1.69,p.z];
      const spot=progress>=.96?4:progress>=.83?3:progress>=.25?2:progress>=.07?1:0;
      if(idx!==spot){idx=spot;q('span').textContent=text[idx]}
      if(progress===1)waiting=true;
      const label=progress===1?'한 번 더':waiting?'계속 날기':'멈추기';
      if(q('[data-wait]').textContent!==label)q('[data-wait]').textContent=label;
    }};
    const cast=[E.hero,...E.party].filter(o=>o.visible);
    for(const o of cast)o.visible=false;
    ship.visible=pilot.visible=true;sign.visible=false;
    E.camLook=camera;camera.follow(0);
    try{
      await new Promise(resolve=>{
        q('[data-wait]').onclick=()=>{if(progress===1)progress=0;waiting=!waiting;camera.follow(0)};
        q('[data-skip]').onclick=()=>{progress=stop.find(v=>v>progress+.001)??0;camera.follow(0)};
        q('[data-land]').onclick=()=>resolve();
      });
    }finally{
      for(const o of cast)o.visible=true;
      E.camLook=before;ship.rotation.set(0,0,0);pilot.visible=false;sign.visible=true;
      overlay.classList.remove('psAir');g.closeModal(m);
    }
  }
  let refresh=()=>{};
  function install(scene,s){
    crossing(scene);balloon=null;
    const actors=[],jets=[];
    const byFriend=crew.map((_,i)=>actor(i));
    for(const j of jobs){
      const [x,z]=j.at;
      const en=E.ents.find(e=>e.id===j.id),root=group(scene,x,0,z-4.8);
      facade(root,j.i,j.friend.col);
      root.userData.tall=6;root.userData.boxView=[10.44,4.62];E.tall.push(root);
      const label=A.text(scene,j.place,x,3.68,z-2.18,4.76);
      const token=group(scene,x,.08,z);
      const ring=put(token,new T.Mesh(M.geo('sj-way',()=>new T.RingGeometry(.97,1.071,36)),new T.MeshBasicMaterial({color:gold,side:T.DoubleSide})),[0,0,0],1,[Math.PI/2,0,0]);
      en.tapLabel=label;en.obj=token;
      // MODELS의 관절 참조를 공유하지 않도록 각 장소의 배우는 새로 만든다.
      const kid=j.i%2?actor(j.i>>1):byFriend[j.i>>1];put(scene,kid,[x,0,z-.78],1.18);
      put(root,WORLD.label3d(j.place,{wd:3.74,ht:.74,size:61,color:'#ffecc2',bg:'#19364b'}),[0,[3,4,10,13].includes(j.i)?1.29:2.91,2.693]);
      if(j.i===3)for(let n=0;n<14;n++){
        const a=n*tau/14;
        const jet=ball(root,n%2?'#68d5ea':'#ddfcff',Math.cos(a)*2.1,1,Math.sin(a)*2.1,.079,1,.079);
        jets.push(jet);
      }
      actors.push({j,root,ring,kid,label,token});
    }
    const runner=group(scene),lineup=group(scene,0,.59,-19.77),guests=[];
    for(const k of [-1,1]){
      slab(lineup,ink,3*k,-.345,0,4.91,.55,1.09);
      slab(lineup,gold,3*k,-.067,0,4.93,.082,1.13);
      slab(lineup,wood,3*k,-.018,0,4.95,.046,1.17);
    }
    let buddy=null,buddyId=0;
    const envelope=group(scene);
    batch(envelope,'sj-gold-letter',q=>{
      slab(q,gold,0,0,0,1.15,.82,.13);
      slab(q,ivory,0,0,0,1.04,.71,.16);
      for(const sign of [-1,1])slab(q,bronze,.25*sign,.152,.09,.66,.036,.04,sign*.622);
      ball(q,'#bc422f',0,-.07,.13,.14,.14,.056);
    });
    A.text(envelope,'비밀 편지',0,.83,0,2.26);
    refresh=()=>{
      if(!balloon&&SJ_PUZZLES.count(s)===8)balloon=postalBalloon(scene);
      for(const {j,ring} of actors)ring.material.color.set(s.flags[j.id]?'#81d9a0':'#ffc559');
      crew.forEach((f,i)=>{
        if(guests[i]||!s.flags[jobs[2*i].id]||!s.flags[jobs[2*i+1].id])return;
        const x=[-4.75,-3.18,-2.05,-.96,.96,2.05,3.18,4.75][i];
        const person=guests[i]=actor(i);
        put(lineup,person,[x,0,0],1.05);
        ball(lineup,'#fbc15a',x,2.38,0,.462,.46,.37);
        for(const v of [-1,1])drum(lineup,bronze,x,2.38+v*.421,0,.23,.085);
        put(lineup,WORLD.sprite(f.letter,{w:128,h:128,size:101,s:.764,color:ink,strokeColor:'#fff4ce',stroke:5}),[x,2.38,.4],.764);
      });
    };
    runner.userData.anim=(t,dt)=>{
      const h=E.hero.position;
      if(balloon&&!balloon.pilot.visible){
        const o=balloon.ship;
        o.visible=Math.hypot(h.x+6.7,h.z-9)<33&&!(h.z<9&&Math.abs(h.x+6.7)<2);
        if(o.visible){
          o.position.set(-6.7,1.2+(A.reduce?0:.25*Math.sin(t*1.12)),9);
          o.rotation.y=A.reduce?0:Math.sin(t*.58)*.23;
        }
      }
      lineup.visible=Math.hypot(h.x,h.z+19.8)<24;
      if(lineup.visible)guests.forEach((m,i)=>{
        M.tick(m,t+i,false,{dt,still:true});
        m.userData.arms[1].rotation.z=-1.4+.38*Math.sin(t*3+i);
      });
      const mail=SJ_CITY.post(s);
      SJ_CITY.updatePost(s);
      envelope.visible=!!mail&&Math.hypot(h.x-mail.at[0],h.z-mail.at[1])<22;
      if(envelope.visible){
        envelope.position.set(mail.at[0],1.85+(A.reduce?0:.145*Math.sin(t*2.3)),mail.at[1]);
        envelope.rotation.y=E.view.angle||0;
      }
      const id=guests[s.sjCompanion-1]?s.sjCompanion:0;
      if(buddyId!==id){
        if(buddy)scene.remove(buddy);
        buddyId=id;buddy=id?actor(id-1):null;
        if(buddy)put(scene,buddy,[h.x,0,h.z],1.05);
      }
      if(buddy){
        const k=Math.min(79,5*(E.party.length+1));
        let point=E.trail[k];
        // 버스 도착 직후에는 발자국의 끝이 마지막 동료와 같다.
        const free=([x,z])=>Math.hypot(x-h.x,z-h.z)>.91&&E.party.every(o=>Math.hypot(o.position.x-x,o.position.z-z)>.85);
        if(point&&!free(point)){
          point=[[0,1.78],[-2,.38],[2,.38],[0,-1.71]].map(([x,z])=>[h.x+x,h.z+z]).find(p=>free(p)&&!ENGINE.blocked(...p));
        }
        const near=actors.some(({j})=>j.friend===crew[id-1]&&Math.hypot(h.x-j.at[0],h.z-j.at[1])<4);
        buddy.visible=!!point&&!E.camLook&&!near&&Math.hypot(h.x,h.z+19.8)>7;
        if(point){
          const v=buddy.position,dx=point[0]-v.x,dz=point[1]-v.z,r=Math.hypot(dx,dz);
          if(r>.06)buddy.rotation.y=Math.atan2(dx,dz);
          const a=r>4?1:1-Math.exp(-14*dt);
          v.x+=dx*a;v.z+=dz*a;
          if(Math.hypot(v.x-h.x,v.z-h.z)<.85||E.party.some(o=>Math.hypot(o.position.x-v.x,o.position.z-v.z)<.59))buddy.visible=false;
          if(buddy.visible)M.tick(buddy,t,r>.07,{dt});
        }
      }
      for(const {j,root,kid,label,token} of actors){
        const [x,z]=j.at,r=Math.hypot(x-h.x,z-h.z);
        const inFlight=balloon?.pilot.visible;
        root.visible=inFlight?Math.hypot(x-balloon.ship.position.x,z-balloon.ship.position.z)<58:r<57;
        kid.visible=token.visible=!inFlight&&r<31;label.visible=!inFlight&&r>2.66&&r<17;
        if(!kid.visible)continue;
        const a=A.reduce?1:t+j.i;
        M.tick(kid,a,false,{dt,still:true});
        kid.rotation.y=E.camLook?.from&&r<5?.22:r<5?Math.atan2(h.x-x,h.z-z+.78):Math.cos(a*.64)*.26;
        kid.userData.neck.rotation.z=.053*Math.sin(a);
        if(!s.flags[j.id]&&r<10)kid.userData.arms[1].rotation.z=-1.44+.32*Math.sin(a*4);
      }
      jets.forEach((jet,i)=>{
        const show=s.flags.sjLetter3;
        const h=(show?1.45:.46)*(A.reduce?1:.89+.49*Math.sin(t*2.8+i*.59));
        jet.scale.y=h;jet.position.y=.59+h;
        if(show&&!jet.userData.star){
          jet.userData.star=true;
          jet.material=M.mat(['#ffda74','#61edf0','#ffaf88','#ffe9bd'][i%4]);
        }
      });
    };
    E.tick.push(runner);refresh();runner.userData.anim(0,0);
  }
  window.SJ_CITY_ART={expand,install,fly,refresh:()=>refresh(),actor};
})();

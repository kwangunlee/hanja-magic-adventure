// 장수풍뎅이와 사슴벌레류. 기존 기록의 네 ID는 원래 모습인 수컷에 남겨 둔다.
(() => {
  const T=THREE,M=MODELS,{put,mat,batchDollParts:batch}=M;
  const pairs={
    beetle:['장수풍뎅이','머리뿔 끝은 네 갈래, 가슴뿔 끝은 두 갈래예요.','긴 뿔이 없고 등에는 짧고 고운 털이 나 있어요.'],
    stag:['사슴벌레','머리 뒤가 귀처럼 솟고 큰턱 끝이 두 갈래로 갈라져요.','수컷보다 머리가 작고 큰턱이 짧아요. 다리에 붉은 무늬가 있어요.'],
    flatstag:['넓적사슴벌레','머리가 옆으로 넓고 납작해요. 굵은 큰턱 안쪽에 큰 이가 있어요.','검은 딱지날개를 따라 세로로 가는 홈이 나 있어요.'],
    sawstag:['톱사슴벌레','아래로 휘어진 큰턱 안쪽에 톱니가 줄지어 있어요.','붉은 갈색 몸에 굽은 턱이 짧아요. 수컷과 나란히 비교해 봐요.']
  };
  const ids=[];
  for(const [key,[name,male,female]] of Object.entries(pairs)){
    const rare=key==='beetle'?2:3;
    LIFE_DATA.BUGS[key]={name:name+' 수컷',rare,desc:male};
    LIFE_DATA.BUGS[key+'_f']={name:name+' 암컷',rare,desc:female};
    ids.push(key,key+'_f');
  }
  const v=(...a)=>new T.Vector3(...a);
  const solid=col=>mat(col,{roughness:.29});
  const mesh=(p,g,c)=>put(p,new T.Mesh(g,solid(c)));
  const oval=(p,c,x,y,z,w,h,d)=>put(p,M.SPH(1,c),[x,y,z],[w,h,d]);
  function grid(p,c,rows,n,point){
    const pos=[],ix=[];
    for(let i=0;i<rows;i++)for(let j=0;j<n;j++){
      pos.push(...point(i,j*2*Math.PI/n));
      const k=i*n+j,l=i*n+(j+1)%n;
      if(i)ix.push(k-n,l-n,k,k,l-n,l);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
    return mesh(p,g,c);
  }
  // 딱지날개와 앞가슴, 머리의 가로 단면. 각 줄은 길이 위치, 반폭, 반높이.
  function shield(p,c,rings,power){
    const signed=x=>Math.sign(x)*Math.pow(Math.abs(x),power);
    grid(p,c,rings.length,28,(i,a)=>{
      const [z,w,h]=rings[i];
      return [w*signed(Math.cos(a)),.33+h*signed(Math.sin(a)),z];
    });
  }
  // 곡선의 법선과 종법선 방향으로 반경을 줄여 끝이 뾰족한 턱·뿔·마디를 만든다.
  function spike(p,c,...pts){
    const path=new T.CatmullRomCurve3(pts.map(([x,y,z])=>v(x,y,z)));
    const n=(pts.length-1)*4,{normals,binormals}=path.computeFrenetFrames(n,false);
    const centers=path.getSpacedPoints(n);
    grid(p,c,n+1,9,(i,a)=>{
      const j=Math.min(pts.length-2,Math.floor(i/4)),k=i/4-j;
      const r=pts[j][3]*(1-k)+pts[j+1][3]*k;
      return centers[i].clone().addScaledVector(normals[i],r*Math.cos(a)).addScaledVector(binormals[i],r*Math.sin(a)).toArray();
    });
  }
  function specimen(id){
    const key=id.split('_')[0],female=id.endsWith('_f'),rhino=key==='beetle',flat=key==='flatstag',saw=key==='sawstag',deer=key==='stag';
    const root=new T.Group(),body=put(root,new T.Group()),legs=[],jaws=[];
    const dark=flat?'#120f14':saw?'#431913':'#27140f',wing=flat?'#202126':saw?'#76331e':deer?'#4f3423':female?'#66402d':'#73311e';
    const chest=flat?'#17161b':saw?'#60291c':rhino?'#4c2118':'#463022';
    const w=rhino?.545:flat?.49:.435,h=rhino?.338:flat?.202:.266;
    const face=rhino?.28:female?.322:flat?.541:.444;
    const sheen=mat('#ffffff',{roughness:female&&rhino?.68:deer?.48:.305,vertexColors:true,metalness:.11});
    const shell=batch(body,'oak-shell-'+id,p=>{
      shield(p,wing,[[-1.16,.001,.001],[-1.13,w*.42,h*.45],[-1.02,w*.75,h*.73],[-.86,w*.93,h*.9],[-.58,w,h],
        [-.27,w*.99,h],[-.075,w*.947,h*.93],[-.019,w*.91,h*.87],[.013,w*.67,h*.6],[.028,.001,.001]],.89);
      shield(p,chest,[[-.052,.001,.001],[.003,w*.88,h*.88],[.087,w*.965,h*1.05],[.26,w*.96,h*1.07],
        [.397,w*.86,h*.97],[.458,w*.71,h*.78],[.477,.001,.001]],rhino?.92:.7);
      shield(p,dark,[[.391,.001,.001],[.417,face*.82,h*.59],[.486,face,h*.79],[.664,face*.96,h*.75],
        [.791,face*.76,h*.55],[.825,face*.43,h*.32],[.833,.001,.001]],rhino?.88:.6);
      spike(p,'#1f100e',[0,.36,-1.159,.008],[0,.33+h*.92,-.86,.011],[0,.334+h,-.53,.013],[0,.335+h,-.27,.011],[0,.33+h*.91,-.055,.01]);
      for(const k of [-1,1]){
        const color=flat?'#09090a':'#160f10';
        for(let j=1;j<=(flat&&female?9:5);j++){
          const f=j/(flat&&female?11:7),x=k*w*f,y=h*Math.pow(1-Math.pow(f,2.25),1/2.25);
          const r=flat&&female?.009:.0045;
          spike(p,flat?'#111117':rhino?'#5f2e1d':'#38221a',[x*.66,.327+y*.75,-1,r*.36],[x*.95,.332+y*.96,-.73,r],
            [x,.333+y,-.44,r],[x*.96,.332+y*.948,-.116,r*.67]);
        }
        if(deer||rhino&&female)for(let j=0;j<146;j++){
          const f=.025+(j*73%149)/173,x=w*f*k,z=-.14-(j*31%157)/228;
          const y=.33+h*Math.pow(1-Math.pow(f,2.25),1/2.25)-.042*Math.pow((z+.48)*2.55,4);
          spike(p,deer?'#95663d':'#ac8058',[x,y-.006,z,.004],[x,y+.009,z-.029,.001]);
        }
        if(deer&&!female)spike(p,chest,[k*.27,.43,.56,.141],[k*.405,.51,.43,.113],[k*.459,.578,.364,.035]);
        oval(p,'#0b0b0c',k*face*.985,.361,.662,.052,.061,.079);
        oval(p,'#c2bda6',k*(face+.031),.396,.678,.009,.013,.013);
        // 꺾인 더듬이와 부채처럼 퍼진 끝마디
        const a=face+.148;
        spike(p,dark,[k*face*.83,.312,.733,.021],[k*a,.349,.936,.016],[k*(a+.157),.423,1.025,.019],[k*(a+.178),.46,1.06,.008]);
        for(let j=0;j<3;j++)spike(p,dark,[k*(a+.116+j*.023),.41+j*.014,1.009+j*.011,.014],[k*(a+.09+j*.028),.45+j*.016,1.091+j*.009,.009]);
        if(rhino&&!female){
          spike(p,dark,[0,.972,1.207,.071],[k*.098,1.076,1.27,.067],[k*.208,1.13,1.341,.057]);
          for(const side of [-1,1])spike(p,dark,[k*.189,1.12,1.322,.058],[k*(.21+side*.076),1.193,1.397,.035],[k*(.21+side*.098),1.264,1.415,.004]);
          spike(p,chest,[0,.929,.398,.061],[k*.069,1.02,.46,.041],[k*.107,1.079,.495,.005]);
        }
      }
      if(rhino&&!female){
        spike(p,dark,[0,.426,.706,.16],[0,.542,.91,.137],[0,.714,1.046,.092],[0,.975,1.21,.073],[0,1.01,1.235,.064]);
        spike(p,chest,[0,.552,.19,.193],[0,.762,.251,.126],[0,.938,.405,.066]);
      }else if(rhino){
        for(const k of [-1,0,1])spike(p,dark,[k*.061,.46,.725,.041],[k*.066,.528,.776,.005]);
      }
    });
    shell.material=sheen;
    for(const k of [-1,1]){
      // 다리 세 쌍의 넓적다리, 종아리, 발목과 발톱
      for(let i=0;i<3;i++){
        const leg=put(body,new T.Group(),[k*w*.616,.282,.36-i*.351]);
        legs.push({leg,offset:(k>0?1:0)+i});
        batch(leg,'oak-leg-'+key+k+'/'+i,p=>{
          const z=[.32,-.058,-.393][i],b=[.69,.81,.69][i],r=i===0?.066:.044;
          const bend=[k*.338,.036,z*.49,.047];
          spike(p,dark,[0,0,0,.054],[k*.164,-.024,z*.24,.087],bend);
          if(deer)spike(p,'#a94520',[k*.135,.033,z*.22,.034],[k*.264,.041,z*.41,.031]);
          spike(p,dark,bend,[k*(b-.149),-.148,z*1.58,.041],[k*(b-.109),-.223,z*1.87,r]);
          for(let j=0;j<3;j++)spike(p,dark,[k*(b-.165+j*.017),-.144-j*.038,z*(1.52+j*.17),.027],[k*(b-.083+j*.025),-.131-j*.036,z*(1.62+j*.19),.002]);
          spike(p,dark,[k*(b-.12),-.203,z*1.83,.034],[k*(b-.059),-.246,z*2.12,.023],[k*b,-.249,z*2.36,.012]);
          for(const s of [-1,1])spike(p,dark,[k*b,-.249,z*2.36,.014],[k*(b+.033),-.232,z*2.43+s*.032,.012],[k*(b+.062),-.28,z*2.45+s*.033,.001]);
        }).material=sheen;
      }
      if(!rhino){
        const jaw=put(body,new T.Group(),[k*face*.446,.335,.753]);jaws.push({jaw,k});
        batch(jaw,'oak-jaw-'+id+k,p=>{
          const shape=(...pts)=>spike(p,saw?chest:dark,...pts.map(([x,y,z,r])=>[k*x,y,z,r]));
          if(female){
            shape([0,0,0,.097],[.029,.024,.116,.079],[-.016,.019,.216,.045],[-.106,-.004,.273,.004]);
            shape([.007,.016,.117,.048],[-.092,.012,.156,.002]);
          }else if(flat){
            shape([0,0,0,.158],[.099,.012,.19,.132],[.108,.009,.375,.101],[.056,-.009,.554,.073],[-.132,-.04,.704,.006]);
            shape([.084,.024,.169,.106],[-.022,.033,.245,.082],[-.17,.05,.311,.006]);
            shape([.068,0,.497,.054],[-.038,0,.514,.003]);
          }else if(saw){
            shape([0,0,0,.12],[.087,.148,.19,.1],[.14,.202,.422,.075],[.136,.146,.689,.061],[.055,.017,.88,.047],[-.09,-.106,1.019,.005]);
            for(let i=0;i<8;i++){
              const a=i/7,x=.14-.055*a*a,y=.201-.156*a*a,z=.371+.461*a;
              shape([x,y,z,.037],[x-(i%3===0?.152:.098),y-.009,z+.056,.003]);
            }
            shape([.08,.129,.187,.069],[-.08,.166,.33,.004]);
          }else{
            shape([0,0,0,.113],[.126,.038,.226,.088],[.144,.043,.52,.073],[.08,.026,.742,.062],[-.033,.013,.888,.034],[-.109,.065,.949,.004]);
            shape([.123,.048,.344,.081],[-.097,.064,.492,.007]);
            shape([.01,.02,.833,.046],[-.02,-.017,.956,.005]);
            for(let i=0;i<3;i++)shape([.141-i*.017,.025,.528+i*.069,.034],[.05-i*.014,.021,.573+i*.069,.004]);
          }
        }).material=sheen;
      }
    }
    root.userData.scuttle=t=>{
      body.position.y=.01*Math.cos(t*2);
      for(const {leg,offset} of legs){
        const v=t+Math.PI*offset;leg.rotation.y=.149*Math.sin(v);leg.position.y=.282+.06*Math.max(0,Math.cos(v));
      }
      for(const {jaw,k} of jaws)jaw.rotation.y=k*(.039+.078*Math.sin(t*.44));
    };
    return root;
  }
  for(const id of ids){
    M.B['bug_'+id]=()=>{
      const m=M.rig({h:.45}),o=specimen(id);o.scale.setScalar(.215);m.userData.body.add(o);
      Object.assign(m.userData,{bug:true,scuttle:o.userData.scuttle});return m;
    };
  }
  // 길 가장자리의 수액 자리. 기존 곤충의 추첨 순서와 밤나무산 수첩은 그대로 둔다.
  const perches={
    gp:[['stag',-84.45,-13.3],['flatstag_f',-90.7,-14],['sawstag',-92.4,-21.65]],
    forest:[['flatstag',-32,-2.5],['sawstag_f',-24,2.35],['stag_f',-14,-2.6]]
  };
  function stump(scene,x,z,angle){
    // 나이테, 갈라진 껍질과 수액, 이끼 사이의 버섯을 정적인 메시 하나로 묶는다.
    const {CYL,geo}=M;
    const wood=batch(scene,'stag-oak',p=>{
      const ball=(c,v,s,r)=>put(p,new T.Mesh(geo('oak-leaf',()=>new T.SphereGeometry(1,9,6)),mat(c)),v,s,r);
      put(p,CYL(.82,.98,.58,'#6e3922',{},14),[0,.27,0]);
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9,u=Math.sin(a),v=Math.cos(a);
        put(p,CYL(.093,i%3?.14:.235,.56,['#854321','#a25b32','#65351f'][i%3],{},6),
          [u*.837,.258,v*.837],1,[-v*.18,0,u*.18]);
        if(i%3)ball(i%2?'#659131':'#96b938',[u*.99,.085,v*.99],[.29,.16,.24]);
        if(i%4===0)for(let k=-1;k<=1;k++){
          const b=a+k*.63;
          ball(k?'#659634':'#bdd952',[u*1.07,.19,v*1.07],[.081,.26,.048],[Math.cos(b)*.8,a,-Math.sin(b)*.8]);
        }
      }
      ['#cc8649','#ffda83','#df9f5c','#f5c175','#d4914c','#ffda87','#be783c'].forEach((c,i)=>{
        const r=[.8,.75,.56,.53,.36,.32,.12][i];
        put(p,CYL(r,r,.016,c,{},22),[i*.01,.562+i*.005,0],[1,1,.97]);
      });
      for(const [u,v,h] of [[-.83,.76,.33],[-1.14,.48,.46],[.82,-.78,.36]]){
        put(p,CYL(.04,.06,h,'#ffefd2',{},8),[u,h/2,v]);
        ball('#e86526',[u,h,v],[.155,.114,.155]);
        ball('#fff6c3',[u+.045,h+.098,v+.01],[.038,.014,.032]);
      }
      for(let i=0;i<3;i++){
        const a=.74+i*.14;
        ball('#ffae27',[Math.sin(a)*.86,.52-i*.038,Math.cos(a)*.86],[.092,.11+.035*i,.093]);
      }
    });
    wood.position.set(x,0,z);wood.rotation.y=angle;
  }
  function forager(bug,seed){
    const sparkle=put(bug,new T.Group());
    const gold=mat('#fffccc',M.GLOW('#ffbc22',1.4));
    for(const s of [[.025,.095,.025],[.077,.021,.021]])
      put(sparkle,new T.Mesh(M.geo('sap-spark',()=>new T.OctahedronGeometry(1)),gold),[0,0,0],s);
    return (en,t)=>{
      const d=Math.hypot(ENGINE.E.hero.position.x-en.cx,ENGINE.E.hero.position.z-en.cz);
      bug.visible=d<30;
      if(!bug.visible)return;
      // 잠깐 멈춰 수액을 핥고 큰턱과 다리가 향하는 쪽으로 다시 걷는다.
      const q=t*.87+seed,a=q+.91*Math.sin(q);
      en.x=en.cx+.245*Math.sin(a);en.z=en.cz+.245*Math.cos(a);
      bug.position.set(en.x,.59,en.z);bug.rotation.y=a+Math.PI/2;
      bug.userData.scuttle(6*a+.25*Math.sin(t*2));
      sparkle.visible=d>2.3&&d<12;
      sparkle.position.set(.064,.32+.06*Math.sin(t*2.7),0);
      sparkle.scale.setScalar(.61+.4*Math.cos(t*3.6+seed));
    };
  }
  ENGINE.E.sceneHooks.push((scene,area)=>{
    for(const [id,px,pz] of perches[area.id]||[]){
      const [x,z]=ENGINE.freeSpot(px,pz),seed=x+z;
      stump(scene,x,z,seed);
      // 채집하면 기존 LIFE 처리로 벌레와 반짝임만 사라진다.
      const obj=put(scene,M.build('bug_'+id),[x,.59,z],id.endsWith('_f')?1.98:1.76);
      const data={fly:false,id,forage:forager(obj,seed)};
      const en={kind:'bug',id,obj,x,z,cx:x,cz:z,r:2.15,data};
      ENGINE.E.ents.push(en);data.forage(en,0);
    }
  });
  Object.assign(PLAY,{specimen,beetles:ids});
})();

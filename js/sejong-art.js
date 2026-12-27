// 세종 호수공원에서 떠올린 상상 속 축제. 이야기마다 주인공과 무대가 하나씩 있다.
(() => {
  const T=THREE,M=MODELS,{put,geo,mat,BOX,CYL,SPH,batchDollParts:batch}=M;
  const ink='#213354',gold='#ffbe45',sand='#fff1c6',teal='#138693',red='#ef6444',leaf='#75c85c',wood='#935234';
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
  function grove(p){
    batch(p,'sj-stump',q=>{
      disc(q,wood,0,.5,0,.83,1,1);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        ball(q,'#b67344',Math.cos(a)*.81,.39,Math.sin(a)*.81,.19,.55,.2);
      }
      for(let i=0;i<6;i++)disc(q,i%2?'#d79350':'#ffcf83',0,1.023+i*.009,0,.79-i*.128,.018);
      for(let i=0;i<5;i++){
        const x=-2.6+i*.52;
        disc(q,'#e5722c',x,.2,.71,.115,.29,.04);
        for(const k of [-1,1])ball(q,leaf,x+k*.067,.404,.71,.06,.146,.06,-k*.6);
      }
    });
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
  function ship(p){
    batch(p,'sj-sail',q=>{
      disc(q,'#6e3c32',0,.38,0,.93,.62,.56).scale.x=2.24;
      disc(q,gold,0,.69,0,.965,.095).scale.x=2.25;
      disc(q,'#af6041',0,.76,0,.89,.09).scale.x=2.3;
      disc(q,wood,0,1.96,0,.061,2.64);
      const sail=new T.Shape();
      sail.moveTo(.07,3.14);sail.bezierCurveTo(.65,2.59,1.43,1.9,1.61,1.05);sail.lineTo(.07,1.05);
      for(const k of [1,-1]){
        const a=new T.Mesh(geo('sj-sailcloth',()=>new T.ExtrudeGeometry(sail,{depth:.026,bevelEnabled:false})),mat(k===1?'#fff1cc':'#fa7458'));
        put(q,a,[0,k===1?0:.22,0],[k===1?1:.76,k===1?1:.72,1]);
        if(k<0)a.rotation.y=Math.PI;
        box(q,gold,0,.47,.915,.09,.49,.086,k*.79);
      }
      ball(q,gold,0,3.31,0,.13);
    });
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
  function cloud(){
    const m=M.B.thundercloud(),p=m.userData.body;
    batch(p,'sj-cloud-hat',q=>{
      disc(q,ink,0,1.64,-.04,.93,.058);
      disc(q,ink,0,1.9,-.04,.34,.48,.46);
      disc(q,gold,0,1.74,-.04,.467,.12);
      for(const d of [-1,1]){
        box(q,red,.73*d,1.29,.1,.048,.68,.04);
        for(let i=0;i<3;i++)ball(q,i===1?gold:red,.73*d,.95+i*.13,.11,.073);
      }
    });
    return m;
  }
  M.B.sjCloud=cloud;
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
      for(let i=-4;i<=4;i++){
        const c=i%2?sand:color;
        box(q,c,.33*i,2.64,0,.33,.16,1.59).rotation.x=.16;
        ball(q,c,.33*i,2.45,.75,.166,.16,.084);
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
  // 작은 무대의 장면을 선택 화면에서도 같은 색과 형태로 읽을 수 있게 그린다.
  function illustrate(i){
    const ground='<path fill="#93c983" d="M0 79Q76 40 164 78T360 65V122H0Z"/><path fill="#498c6d" d="M0 98Q97 65 191 97T360 68V122H0Z"/>';
    const water='<path fill="#3b96ab" d="M0 79Q90 68 180 80T360 71V122H0Z"/><path stroke="#abefe3" stroke-width="3" d="M10 92h33m109-3h70m60 13h53m-91-15h39M48 106h60"/>';
    const flag=(x,c)=>`<path stroke="#4b3b49" stroke-width="3" d="M${x} 80V29"/><path fill="${c}" d="M${x} 29l30 9-30 9Z"/>`;
    const vignette=[
      ground+`<g fill="#935335"><path d="M73 99l13-44h49l6 35 18 13H58Z"/><ellipse cx="110" cy="55" rx="25" ry="8" fill="#ffcb79" stroke="#ae6a46" stroke-width="4"/><path d="M98 70l-4 27m21-27 1 20" stroke="#cc8850" stroke-width="4"/></g>
        <g class="sjBunny" fill="#fff7e4"><ellipse cx="207" cy="80" rx="26" ry="19"/><circle cx="234" cy="80" r="9"/><ellipse cx="186" cy="38" rx="8" ry="23" transform="rotate(-25 186 38)"/><ellipse cx="204" cy="40" rx="9" ry="24" transform="rotate(18 204 40)"/><circle cx="192" cy="59" r="22"/><circle cx="184" cy="57" r="3.4" fill="#302638"/><path stroke="#ff9685" stroke-width="5" d="M190 65h8"/></g>
        <path stroke="#fada5d" stroke-width="5" d="M146 31l10 10m-14 9h12m4-30 6 16"/>`,
      ground+`<path d="M95 74a79 25 0 0 0 158 0v35H95Z" fill="#a39282"/><ellipse cx="174" cy="78" rx="85" ry="21" fill="#e4c993"/><ellipse cx="174" cy="78" rx="70" ry="14" fill="#2d5064"/>
        <g class="sjPeek" fill="#8bc84c"><ellipse cx="174" cy="62" rx="37" ry="24"/>${[-1,1].map(d=>`<circle cx="${174+d*19}" cy="42" r="14"/><circle cx="${174+d*19}" cy="42" r="10" fill="#fff"/><circle cx="${174+d*19}" cy="38" r="5" fill="#203045"/>`).join('')}<path d="M157 63q18 14 34 0" stroke-width="3" stroke="#203045" fill="none"/></g>`,
      water+flag(60,'#ed4633')+flag(275,'#2759d7')+`<path d="M65 110l34-14m-29 4 5 12" stroke="#fff7d0" stroke-width="4"/>
        <g class="sjSail"><path d="M-32 62h72l-13 17h-44Z" fill="#7c392d"/><path d="M3 62V12" stroke="#5f4534" stroke-width="3"/><path d="M6 16l27 40H6Z" fill="#fff4d6"/><path d="M0 22l-22 34H0Z" fill="#fb805a"/><path d="M-4 65l10 10m-10 0L6 65" stroke="#fff" stroke-width="3"/></g>`,
      `<path fill="#4488a1" d="M30 99V57h16V37h16v62h10V27h29v72h157V28h21v71h7V42h27v57"/><path fill="#d0efe4" d="M79 38h16v32H79zm184 0h10v29h-10z"/>`+water+`<path d="M97 84q82-137 164 0Z" fill="#166779" stroke="#fff3c3" stroke-width="5"/><path d="M119 84q60-96 120 0Z" fill="#e69658" stroke="#ffe871" stroke-width="6"/><path d="M138 84q41-65 82 0Z" fill="#18354e"/><path d="M63 123l87-37h58l86 37" fill="#a85a45"/><path d="M123 115h113m-93-12h75m-58-9h44" stroke="#e6b072" stroke-width="5"/>`
    ];
    return `<svg class="sjScene" viewBox="0 0 360 120" aria-hidden="true"><rect width="360" height="120" fill="#99d6e2"/><circle cx="294" cy="29" r="20" fill="#fff1aa"/><path fill="#edf9ed" d="M18 37q8-11 18-10 12-23 27 0 17 0 21 10ZM211 18q8-13 16-7 11-14 26 7Z"/>${vignette[i]}</svg>`;
  }
  function festival(scene){
    const g=group(scene);
    const colors=[red,gold,'#7bd7c3','#d94878',sand];
    for(const k of [-1,1])for(const depth of [8.5,-.45]){
      const row=group(scene,k*8.2,0,depth);
      row.userData.tall=3.9;row.userData.boxView=[9,.2];
      ENGINE.E.tall.push(row);
      batch(row,'sj-flags-'+k,p=>{
        const z=0;
        for(const x of [-4.5,4.5]){
          disc(p,wood,k*x,1.91,z,.061,3.82);
          ball(p,gold,k*x,3.86,z,.122);
        }
        for(let j=0;j<16;j++){
          const a=j/16,b=(j+1)/16,arc=x=>3.78-2.84*x*(1-x);
          const x=k*(-4.5+9*(a+b)/2),y=(arc(a)+arc(b))/2;
          box(p,wood,x,y,z,.62,.033,.038,k*Math.atan((arc(b)-arc(a))/.5625));
          if(j%3===0){
            ball(p,colors[j%5],x,y-.23,z,.171,.219,.161);
            disc(p,wood,x,y-.43,z,.089,.061);
            box(p,red,x,y-.54,z,.049,.22,.05);
          }else{
            put(p,CYL(.18,0,.353,colors[j%5],{},4),[x,y-.2,z],[1,1,.18]);
          }
        }
      });
    }
    batch(g,'sj-parade',p=>{
      // 등줄과 오색 깃발, 돌 화단. 중앙 보행로와 다리는 비운다.
      const rng=WORLD.rng(57);
      for(const k of [-1,1]){
        for(let j=0;j<3;j++){
          const x=k*[5.6,7.4,12.8][j],z=10.8+Math.sin(j)*.36;
          disc(p,'#9f613a',x,.207,z,.79,.384,.65);
          disc(p,'#f5c884',x,.394,z,.84,.105);
          ball(p,'#579857',x,.46,z,.81,.37,.82);
          for(let i=0;i<14;i++){
            const a=i*2.4,r=Math.sqrt(rng())*.75;
            ball(p,colors[(j+i)%5],x+r*Math.sin(a),.84-r*.26,z+r*Math.cos(a),.086,.094,.081);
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
  function theater(scene){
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
    for(const k of [-1,1]){
      const b=group(scene,k*7.44,0,-3.51);
      batch(b,'sj-moonLamp',q=>{
        disc(q,ink,0,1.5,0,.077,3.04);
        disc(q,gold,0,2.06,0,.41,.125);
        disc(q,red,0,2.62,0,.44,1.04);
        disc(q,gold,0,3.19,0,.48,.128);
        for(let i=-2;i<=2;i++)disc(q,'#ffad57',0,2.63+.179*i,0,.448,.042);
      });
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
  window.LAKE_ART={theater,festival,illustrate,stall,bus,text,group,grove,well,ship,hall,skyline,cloud,reduce};
})();

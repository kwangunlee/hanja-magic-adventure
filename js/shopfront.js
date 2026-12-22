// 관평동 상점가. 유리 안쪽은 한 장의 조명 지도, 진열품과 입체 차양은 한 번에 그리는 메시다.
(() => {
  const T=THREE,M=MODELS,{put,geo,mat,SBOX,CYL,batchDollParts:batch}=M;
  const cream='#ffebbe',gold='#ffb541',cherry='#de3940',ink='#342439';
  const styles={
    bakery:['#783722','#c03d28','#ffc052'],
    stationery:['#153967','#2064ba','#79c9e8'],
    mart:['#105349','#208864','#a6cf67'],
    snack:['#80213a','#d83251','#ff9057'],
    flower:['#562957','#8a4795','#ffb9cd'],
    academy:['#49241d','#293448','#cf5430'],
    arcade:['#422276','#e83780','#62ddea']
  };
  // 정면에서 보이는 공통 창문. 밤에는 실내만 따뜻한 색으로 남는다.
  let interior,backlight;
  function windows(){
    if(interior)return interior;
    const cv=document.createElement('canvas');cv.width=512;cv.height=256;
    const c=cv.getContext('2d');
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const grad=c.createLinearGradient(0,0,0,256);
    for(const [t,col] of [[0,'#1f2635'],[.3,'#435367'],[.8,'#794736'],[1,'#38222c']])grad.addColorStop(t,col);
    rect(0,0,512,256,grad);
    for(const x of [68,208,304,444]){
      const glow=c.createRadialGradient(x,50,2,x,55,106);
      glow.addColorStop(0,'#fff0b0');glow.addColorStop(.24,'#f8ac5899');glow.addColorStop(1,'#ffb37200');
      rect(x-110,0,220,200,glow);rect(x-1,0,2,42,'#251c25');rect(x-11,42,22,6,'#683d27');
      rect(x-9,48,18,6,'#fff1bd');
    }
    for(const x of [15,166,267,386]){
      const door=x===166||x===267,w=door?78:110;
      for(let i=0;i<4;i++){
        const y=76+i*37;
        rect(x,y,w,4,'#d79c66');rect(x,y+4,w,5,'#442836');
        for(let j=0;j<7;j++){
          const h=13+Math.sin((j+1)*x*.7+i)*6;
          rect(x+j*(w/7)+2,y-h,w/7-4,h,['#96b1a2','#b6774a','#ebae65','#78484a'][(i+j)%4]);
        }
      }
    }
    rect(0,0,512,256,'#2e303950');rect(150,0,212,256,'#2646618a');
    for(const x of [6,97,178,282,410,504]){
      c.fillStyle='#dbffff26';c.beginPath();c.moveTo(x,0);c.lineTo(x+29,0);c.lineTo(x-97,214);c.lineTo(x-126,214);c.fill();
    }
    interior=new T.CanvasTexture(cv);interior.encoding=T.sRGBEncoding;interior.anisotropy=4;
    const lit=document.createElement('canvas');lit.width=512;lit.height=256;
    const light=lit.getContext('2d');
    light.drawImage(cv,0,0);light.globalCompositeOperation='lighter';
    for(const x of [68,208,304,444]){
      const glow=light.createRadialGradient(x,75,4,x,77,113);
      glow.addColorStop(0,'#ffdb89');glow.addColorStop(.42,'#e69f51a0');glow.addColorStop(1,'#ff833900');
      light.fillStyle=glow;light.fillRect(x-112,0,224,204);
    }
    backlight=new T.CanvasTexture(lit);backlight.encoding=T.sRGBEncoding;
    return interior;
  }
  const simple=geo('shop-round',()=>new T.SphereGeometry(1,10,7));
  const sprig=geo('shop-bud',()=>new T.IcosahedronGeometry(1,0));
  function parts(p){
    const box=(x,y,z,w,h,d,c,angle=0)=>put(p,SBOX(w,h,d,c),[x,y,z],1,[0,0,angle]);
    const orb=(x,y,z,w,h,d,c,angle=0,shape=simple)=>put(p,new T.Mesh(shape,mat(c)),[x,y,z],[w,h,d],[0,0,angle]);
    const pot=(x,y,z,r,b,h,c)=>put(p,CYL(r,b,h,c,null,12),[x,y,z]);
    const petals=(x,y,z,r,c)=>{
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        orb(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,z,r*.61,r*.41,r*.36,c,a,sprig);
      }
      orb(x,y,z+r*.21,r*.45,r*.45,r*.32,gold,0,sprig);
    };
    return {box,orb,pot,petals};
  }
  function showcase(p,id,x,y,z,alt){
    const {box,orb,pot,petals}=parts(p);
    if(id==='bakery'){
      for(let i=-1;i<=1;i++){
        const a=x+i*.33;
        if(alt){
          orb(a,y+.14,z,.18,.15,.14,i?gold:'#ac4d20');
          orb(a,y+.22,z,.13,.088,.13,i?'#bf5020':'#ffbc59');
        }else{
          orb(a,y+.27,z,.139,.355,.124,'#cf6922',-.24);
          for(let j=-1;j<=1;j++)orb(a+j*.027,y+.27+j*.11,z+.11,.096,.028,.032,cream,.38,sprig);
        }
      }
      box(x,y+.07,z+.1,1.05,.14,.13,'#a95d2b');
    }else if(id==='stationery'){
      if(alt){
        for(let i=0;i<6;i++){
          const h=.39+Math.sin(i*3.7)*.085;
          box(x-.43+i*.166,y+h/2,z,.145,h,.23,[cherry,'#3483dd',gold][i%3]);
          box(x-.43+i*.166,y+.12,z+.12,.14,.05,.03,cream);
        }
      }else{
        for(let i=-2;i<=2;i++){
          const a=x+i*.171,h=i%2?.41:.5;
          box(a,y+h/2,z,.145,h,.136,[cherry,gold,'#37b079','#2782db','#ab6de2'][i+2]);
          pot(a,y+h+.072,z,.008,.093,.16,cream);
        }
      }
    }else if(id==='mart'){
      for(let i=-1;i<=1;i++){
        const a=x+i*.314;
        if(alt){
          pot(a,y+.184,z,.106,.105,.36,i?gold:'#659fc6');
          pot(a,y+.377,z,.113,.113,.065,cherry);
          pot(a,y+.195,z,.108,.108,.1,cream);
        }else{
          orb(a,y+.15,z,.162,.15,.147,i?cherry:'#94c250');
          orb(a+.05,y+.305,z,.103,.052,.055,'#407441',.51,sprig);
        }
      }
    }else if(id==='snack'){
      for(const k of [-1,1]){
        const a=x+.258*k;
        pot(a,y+.135,z,.237,.118,.23,alt?'#343452':'#ffeecc');
        pot(a,y+.217,z,.24,.239,.046,cherry);
        orb(a,y+.256,z,.199,.085,.164,gold);
        for(const q of [-1,1])box(a+.124,y+.391,z+.044*q,.03,.39,.03,'#803d2a',-.33+q*.09);
      }
    }else if(id==='flower'){
      pot(x,y+.125,z,.32,.227,.26,alt?'#57988e':'#b95539');
      for(let i=-2;i<=2;i++){
        const a=x+i*.19,b=y+.49-.042*Math.abs(i)+.106*(i%2);
        orb(a,b-.098,z,.093,.186,.11,'#519343',-i*.45,sprig);
        petals(a,b+.02,z+.092,.135,[cherry,cream,'#ff698c','#ffee8f'][(i+2+Number(alt))%4]);
      }
    }else if(id==='academy'){
      for(let i=-1;i<=1;i++){
        const a=x+.27*i;
        if(alt){
          const h=i?.44:.574;
          pot(a,y+h/2,z,.097,.097,h,cream);
          pot(a,y+h*.44,z,.105,.105,.066,cherry);
          pot(a,y+h+.035,z,.05,.05,.07,ink);
        }else{
          box(a,y+.36,z,.066,.63,.072,'#dc9547',-.29*i);
          orb(a+.105*i,y+.667,z,.092,.208,.091,ink,-.29*i);
        }
      }
      if(!alt)pot(x,y+.164,z,.311,.271,.328,'#33867b');
    }else{
      // 유리창 안에 앉은 토끼와 곰 인형
      const fur=alt?'#e59251':'#ffebd6';
      orb(x,y+.182,z,.238,.217,.15,fur);
      for(const s of [-1,1])orb(x+s*.17,y+.586,z,.112,alt?.105:.236,.077,fur,-s*.25);
      orb(x,y+.403,z,.296,.252,.164,fur);
      for(const s of [-1,1]){
        orb(x+s*.105,y+.417,z+.16,.031,.04,.031,ink);
        orb(x+s*.17,y+.348,z+.14,.052,.03,.025,'#fc777a');
      }
      orb(x,y+.366,z+.17,.046,.03,.031,ink);
      box(x,y+.19,z+.15,.31,.088,.069,alt?'#3982bd':cherry);
    }
  }
  function trim(p,id,w,h,z){
    const {box,orb,pot,petals}=parts(p),[wood,awning,accent]=styles[id]||styles.bakery;
    const school=id==='academy',arcade=id==='arcade',edge=w/2;
    // 문을 살짝 들이고 양쪽에 작은 진열대를 둔다.
    box(0,1.2,z+.037,w-.09,2.39,.065,wood);
    for(const side of [-1,1]){
      for(const x of [side*.94,side*(edge-.11)]){
        box(x,1.21,z+.17,.144,2.42,.23,wood);
        box(x,.236,z+.197,.198,.435,.26,'#563537');
        box(x,2.15,z+.19,.197,.108,.265,accent);
      }
      box(side*.122,1.07,z+.207,.057,.46,.12,gold);
      box(side*.47,.289,z+.135,.846,.4,.128,wood);
      box(side*.47,.295,z+.21,.639,.236,.046,awning);
      box(side*.47,1.82,z+.14,.878,.08,.13,wood);
      const x=side*(edge+.82)/2;
      box(x,.37,z+.158,1.35,.74,.184,wood);
      box(x,.392,z+.263,1.12,.393,.055,awning);
      for(const y of [.76,1.46]){
        box(x,y,z+.258,1.34,.085,.405,'#a5643d');
        box(x,y,z+.467,1.35,.053,.036,'#efb264');
        showcase(p,id,x,y+.04,z+.275,(side>0)===(y>.8));
      }
      if(!school){
        // 처마와 옥상 테두리
        box(side*(edge-.06),h+.16,0,.17,.296,2*z+.2,wood);
        box(side*(edge-.08),h-.49,z+.129,.193,.93,.27,wood);
      }else{
        box(side*1.83,2.27,z+.775,.035,.61,.035,wood);
        orb(side*1.83,1.963,z+.775,.253,.321,.253,'#f44c26');
        for(const y of [1.675,2.245])pot(side*1.83,y,z+.775,.134,.134,.088,gold);
        pot(side*1.83,1.543,z+.775,.032,.075,.195,cherry);
        const sx=side*1.122;
        box(sx,5.23,z+.05,2,1.58,.1,wood);
        box(sx,5.23,z+.12,1.85,1.416,.052,'#ecbe80');
        for(let i=-3;i<=3;i++)box(sx+i*.25,5.23,z+.194,.048,1.45,.08,wood);
        for(const y of [4.78,5.67])box(sx,y,z+.194,1.9,.061,.069,wood);
      }
    }
    box(0,1.146,z+.148,.072,2.28,.159,wood);
    box(0,.091,z+.392,2.04,.073,.721,'#704335');
    box(0,.134,z+.445,1.78,.021,.48,awning);
    for(const x of [-.782,.782])box(x,.151,z+.445,.043,.012,.481,cream);
    box(0,h+.042,0,w+.12,.119,2*z+.113,'#64534a');
    for(const y of school?[4.047,h]:[h]){
      box(0,y,z+.065,w+.297,.161,.47,wood);
      box(0,y+.096,z+.053,w+.318,.069,.52,school?'#32394d':accent);
    }
    // 줄무늬 차양은 끝을 둥글게 내리고 서예 학원은 양쪽 기와를 들어 올린다.
    box(0,2.578,z+.54,w,.118,1.21,school?'#27283b':wood).rotation.x=.351;
    const n=school?19:11,bw=w/n;
    for(let i=0;i<n;i++){
      const x=(i-(n-1)*.5)*bw;
      if(school){
        const y=2.636+.115*Math.pow(x/edge,4);
        const t=pot(x,y,z+.569,.137,.137,1.354,i%2?'#26314b':'#414966');
        t.rotation.x=Math.PI*.5+.351;
        orb(x,y-.232,z+1.213,.077,.071,.032,'#a29570',0,sprig);
      }else{
        const c=i%2?cream:awning;
        box(x,2.663,z+.563,bw,.082,1.279,c).rotation.x=.351;
        box(x,2.384,z+1.157,bw,.154,.094,c);
        orb(x,2.312,z+1.158,bw*.492,.113,.045,c);
      }
    }
    // 간판 높이는 건물의 층수와 분리해 시작 시점에서도 읽을 수 있게 한다.
    box(0,3.405,z+.106,w-.252,1.074,.227,wood);
    for(const y of [2.945,3.87])box(0,y,z+.24,w-.35,.047,.052,school?gold:accent);
    for(const side of [-1,1]){
      const x=side*(edge-.502);
      if(arcade)for(let j=-2;j<=2;j++)orb(x,3.4+j*.164,z+.238,.068,.068,.06,j%2?cream:accent);
      else if(id==='flower')petals(x,3.407,z+.25,.235,accent);
      else{
        box(x,3.4,z+.243,.217,.217,.066,gold,.785);
        for(const q of [-1,1])box(x,3.4+q*.245,z+.246,.228,.029,.045,accent);
      }
    }
  }
  function front(g,o,w,h,d){
    const id=o.id||'bakery',wood=(styles[id]||styles.bakery)[0],z=d/2;
    const fit=batch(g,'display-'+id+'-'+w+'-'+h,p=>trim(p,id,w,h,z));
    fit.castShadow=fit.receiveShadow=true;
    const glass=windows(),windowMat=new T.MeshStandardMaterial({map:glass,emissiveMap:backlight,emissive:'#ffdeaa',emissiveIntensity:0,roughness:.48});
    const pane=geo('display-glass',()=>new T.PlaneGeometry(1,1));
    put(g,new T.Mesh(pane,windowMat),[0,1.38,z+.081],[w-.37,1.932,1]);
    const signMat=new T.MeshStandardMaterial({emissive:'#ffd890',emissiveIntensity:0,roughness:.78});
    put(g,new T.Mesh(pane,signMat),[0,3.4,z+.228],[w-1.516,.824,1]);
    g.userData.windowMats=[windowMat,signMat];
    g.userData.setSign=erased=>{
      const label=M.textTex(erased?'':o.sign||'',{w:512,h:128,size:89,font:'Jua, sans-serif',weight:400,color:'#fff5d4',bg:erased?'#efe2c6':wood});
      signMat.map=signMat.emissiveMap=label;signMat.needsUpdate=true;
      if(erased&&!g.userData.smear){
        g.userData.smear=batch(g,'ink-sign',p=>{
          const {orb}=parts(p);
          for(const [x,y,r] of [[-.89,.085,.16],[.17,.067,.21],[.98,.11,.122]]){
            orb(x,y,0,r*1.37,r,.043,'#1a1826');
            orb(x+.03,y-.169,0,.051,.22,.036,'#1a1826');
          }
        });
        g.userData.smear.position.set(0,3.4,z+.242);
      }
      if(g.userData.smear)g.userData.smear.visible=!!erased;
    };
    g.userData.setSign(o.erased);
  }
  // 낮은 꽃띠 사이에 남북 골목과 스케이트보드 진입로를 열어 둔다.
  const beds=[[6.1,9.2],[12.7,16.2],[18,21.7],[22.1,24.3],[27.2,32.4],[36.1,40.7],[44.2,46.6],[49.8,53.3]];
  // 빛과 그늘을 같은 좌표에 구워 지면끼리 겹치지 않도록 한다.
  let brickMap,lightMap;
  function pavement(){
    if(brickMap)return;
    const rng=WORLD.rng(848),cv=document.createElement('canvas'),lamps=document.createElement('canvas');
    cv.width=lamps.width=2048;cv.height=lamps.height=384;
    const c=cv.getContext('2d'),l=lamps.getContext('2d');
    for(const ctx of [c,l]){
      ctx.scale(2048/50,384/8.1);ctx.translate(-5,6.4);
      ctx.fillStyle=ctx===c?'#a07c65':'black';ctx.fillRect(5,-6.4,50,8.1);
    }
    function tile(x,z,w,h,color){
      c.fillStyle=color;
      c.fillRect(x+.012,z+.013,w-.024,h-.026);
      c.fillStyle='#fffbdf6a';c.fillRect(x+.019,z+.018,w-.043,.023);
      c.fillStyle='#78403944';c.fillRect(x+.012,z+h-.038,w-.023,.028);
    }
    for(let i=0;i<18;i++){
      const edge=i===0||i===11||i===16;
      const colors=edge?['#bd7956','#b67454','#b46b50']:i>11?['#e4b88a','#deb695','#d3a886']:['#ebc69c','#ebc39a','#dfb88f','#e2bb91'];
      const w=edge?.35:.81;
      for(let x=5-(i%2)*w*.5;x<55;x+=w)tile(x,i*.45-6.4,w,.45,colors[Math.floor(rng()*colors.length)]);
    }
    for(let i=0;i<19000;i++){
      c.fillStyle=i%2?'#ffefc455':'#90462330';
      c.fillRect(5+rng()*50,-6.4+rng()*8,.025+rng()*.048,.024);
    }
    for(const x of [10,17,24,31,38,44.5,51.5]){
      c.save();c.translate(x,-1.225);c.rotate(Math.PI*.25);
      for(const [r,col] of [[.296,'#87503c'],[.26,'#ffdf94'],[.186,'#4b756b'],[.079,'#ffde97']]){
        c.fillStyle=col;c.fillRect(-r,-r,r*2,r*2);
      }
      c.restore();
      c.save();c.shadowBlur=15;c.shadowColor='#482717';c.fillStyle='#6b422c';
      c.globalAlpha=.45;c.fillRect(x-2.49,-7.6,4.98,1.54);c.restore();
      const g=l.createRadialGradient(x,-5.78,.08,x,-5.78,2.78);
      g.addColorStop(0,'#f79b34');g.addColorStop(.53,'#8c4610');g.addColorStop(1,'#000000');
      l.fillStyle=g;l.fillRect(x-2.78,-6.4,5.56,3.5);
    }
    for(const [a,b] of beds){
      c.shadowColor='#70422dcc';c.shadowBlur=12;c.fillStyle='#58392d';
      c.fillRect(a,.945,b-a,.606);
    }
    brickMap=new T.CanvasTexture(cv);lightMap=new T.CanvasTexture(lamps);
    for(const tex of [brickMap,lightMap]){tex.encoding=T.sRGBEncoding;tex.anisotropy=4}
  }
  function square(scene,surface,lit){
    pavement();
    const floor=new T.Mesh(geo('market-pavers',()=>new T.PlaneGeometry(50,8.1).rotateX(-Math.PI/2)),
      new T.MeshStandardMaterial({map:brickMap,emissiveMap:lightMap,emissive:0xffffff,emissiveIntensity:0,roughness:.94,envMapIntensity:.32}));
    floor.position.set(30,.033,-2.35);floor.receiveShadow=true;
    surface(scene,floor,.033);lit.push(floor.material);
    const planting=batch(scene,'market-flowerbed',p=>{
      const {box,orb}=parts(p),rng=WORLD.rng(314);
      for(const [a,b] of beds){
        box((a+b)/2,.082,1.243,b-a,.122,.657,'#794833');
        const n=Math.round((b-a)/.51),w=(b-a)/n;
        for(let i=0;i<n;i++){
          const x=a+w*(i+.5);
          box(x,.143,.933,w-.014,.171,.102,i%2?'#ce8758':'#e1a56a');
          const y=.187+rng()*.09;
          orb(x,y,1.26,w*.866,y,.336,i%2?'#467d3d':'#599844',.16,sprig);
          for(let j=0;j<3;j++){
            const u=x+(rng()-.5)*w,v=1.08+rng()*.33;
            orb(u,y*1.65,v,.121,.162,.121,j?'#94bd48':'#719835',rng()-.5,sprig);
            orb(u,y*1.65+.113,v,.11,.084,.096,['#ffb627','#fa6158','#fff1c6'][Math.floor(rng()*3)],0,sprig);
          }
        }
      }
    });
    planting.receiveShadow=true;
  }
  window.SHOPFRONT={front,square};
})();

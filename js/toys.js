// 인형 전용 원화와 집·오락실에 놓을 작은 봉제 인형. 동료 모델은 바꾸지 않는다.
(() => {
  const M = MODELS, T = THREE;
  const sheet = new Image();
  sheet.src = 'images/mates.webp';
  // 손잡이, 귀, 꼬리까지 들어가도록 원화 각 칸의 여백을 따로 잡는다.
  const parts = {
    butdol:[53,0,283,415,'빨간 매듭에 행운을 한 땀씩 수놓았어요.'],
    bulssi:[451,22,364,395,'꼬리를 안고 자면 꿈까지 따뜻해져요.'],
    iseul:[831,12,391,413,'물방울 머리핀에 냇물 빛이 담겼어요.'],
    kkaebi:[32,415,371,425,'보송보송 귤빛 곱슬머리가 매력이에요.'],
    bau:[435,419,369,420,'꽃이 핀 모자를 쓰고 사진 찍으러 가요.'],
    hwiri:[826,426,415,414,'보랏빛 목도리에 구름을 수놓았어요.'],
    turtle:[39,850,354,399,'동그란 안경 너머로 빙긋 웃어요.'],
    inkblob:[423,841,405,408,'이마에 노란 별이 반짝이는 먹방울이에요.'],
    otter:[855,841,382,408,'꼭 안은 물고기는 수달이의 단짝이에요.']
  };
  const cache = new Map();
  function sprite(id) {
    if (!parts[id] || !sheet.naturalWidth) return null;
    if (!cache.has(id)) {
      const [x,y,w,h]=parts[id], size=Math.max(w,h);
      const cv=document.createElement('canvas');
      cv.width=cv.height=384;
      const s=380/size;
      cv.getContext('2d').drawImage(sheet,x,y,w,h,(384-w*s)/2,(384-h*s)/2,w*s,h*s);
      cache.set(id,{cv});
    }
    return cache.get(id);
  }
  const [library,sewn]=SOFT_TOYS;
  const descriptions={
    starotter:'청록 목도리를 두르고 관평천의 별을 꼭 안았어요.',
    tanuki:'나뭇잎을 모자처럼 쓴 너구리예요. 눈가에 까만 무늬가 있어요.',
    chipmunk:'줄무늬 꼬리를 둥글게 말고 도토리를 꼭 안았어요.',
    peachbun:'길게 늘어진 귀를 흔들며 딸기를 꼭 안았어요.',panda:'볼 옆에 대나무 잎을 간질간질!',
    maple:'꼬리에 따뜻한 가을 줄무늬가 있어요.',calico:'살짝 흔들면 목에 단 방울이 딸랑!',
    snowpeng:'뜨개 모자와 빨강 목도리를 두른 펭귄이에요.',sprout:'작은 새싹이 머리 위로 쏙 올라왔어요.',
    honeybear:'한쪽 귀에 꿀 향기 나는 꽃을 달았어요.',milkseal:'별빛처럼 은은한 보랏빛 털에 꽃 한 송이!'
  };
  // 읽어 온 블렌더 메시를 자세별로 한 번만 합쳐 기계와 선반, 도감에서 공유한다.
  function stuffed(id){
    const toy=new T.Group();toy.name='plush_'+id;
    M.batchDollParts(toy,toy.name,root=>{
      for(const [key,color,m] of sewn[id]){
        const geo=M.geo('fabric-'+key,()=>{
          const [verts,faces]=library[key],g=new T.BufferGeometry();
          g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
          g.setIndex(faces);g.computeVertexNormals();return g;
        });
        const part=new T.Mesh(geo,M.mat('#'+color));
        part.matrix.set(...m,0,0,0,1);part.matrixAutoUpdate=false;root.add(part);
      }
    });
    return toy;
  }
  for(const id in sewn)M.B['plush_'+id]=()=>stuffed(id);
  function icon(id) {
    if(sewn[id])return ENGINE.icon('plush_'+id,{rot:.21});
    const im=sprite(id);
    return im ? (im.url ||= im.cv.toDataURL('image/png')) : ENGINE.icon(id);
  }
  function doll(id) {
    if(sewn[id])return stuffed(id);
    const toy=new T.Group();
    toy.name='plush_'+id;
    const color=({butdol:'#ffcc44',bulssi:'#fb7936',iseul:'#ffe0c5',kkaebi:'#a29bf4',bau:'#b4a39a',hwiri:'#fff5ed',turtle:'#b2d66c',inkblob:'#443370',otter:'#b46842'})[id];
    M.batchDollParts(toy,toy.name,root=>{
      const cream='#ffefd8', blush='#f28286', gold='#feb838', hair='#20365a', cocoa='#341d2b', red='#d73242', purple='#bf96ed';
      function ball(c,x,y,z,w,h=w,d=w,rot=0) {
        const geo=M.geo('stuffed',()=>new T.SphereGeometry(1,16,12));
        M.put(root,new T.Mesh(geo,M.mat(c)),[x,y,z],[w,h,d],[0,0,rot]);
      }
      const point=(c,x,y,z,r,h,a)=>M.put(root,M.CONE(r,h,c),[x,y,z],1,[0,0,a]);
      const body=({iseul:'#92c5ff',turtle:'#91b74c'})[id]||color;
      const trim=({inkblob:purple,butdol:cream,hwiri:gold,iseul:hair})[id]||color;
      ball(body,0,.5,0,.54,.52,.47);
      if (id==='iseul') ball('#93c3fa',0,.32,0,.69,.32,.55);
      if (id==='turtle') ball('#68814a',0,.54,-.29,.63,.58,.39);
      if (['bulssi','otter','turtle'].includes(id)) ball(cream,0,.5,.26,.39,.44,.26);
      ball(color,0,1.12,0,.69,.62,.6);
      if (id==='iseul') {
        ball(hair,0,1.26,-.11,.76,.69,.62);
        ball(hair,-.25,1.57,.39,.5,.2,.23,.5);
        ball(hair,.36,1.58,.39,.34,.17,.23,-.58);
        ball('#3fc8ee',.46,1.68,.57,.12,.17,.09);
      }
      if (id==='butdol') {
        ball(cream,0,1.67,0,.59,.34,.51);
        point(cocoa,.03,1.99,0,.32,.41,-.18);
        M.put(root,M.CYL(.59,.61,.11,'#a5492d'),[0,1.5,0]);
        M.put(root,M.TOR(.18,.044,red),[-.65,1.37,0]);
      }
      if(id==='bau'){
        ball('#93bc41',0,1.59,0,.66,.31,.59);
        for(let i=0;i<5;i++) ball('#ff94ad',.16+.14*Math.sin(i*1.257),1.92+.14*Math.cos(i*1.257),.24,.1);
        ball(gold,.16,1.92,.34,.085);
        M.put(root,M.BOX(.49,.3,.17,'#a05834'),[0,.52,.52]);
        ball(cream,0,.52,.63,.13);ball(hair,0,.52,.68,.1);
      }
      if(id==='hwiri'){ball(red,0,1.67,0,.23,.13,.21);ball(gold,0,1.04,.59,.15,.1,.13);}
      if(id==='inkblob'){point(color,.04,1.75,0,.48,.7,.15);ball(gold,.26,1.59,.45,.13,.14,.06);}
      if(id==='kkaebi'){
        for(let i=-3;i<=3;i++)ball('#fb8633',.56*Math.sin(i*.5),1.1+.57*Math.cos(i*.5),.15,.185);
        point(gold,0,1.92,.21,.145,.4,0);
      }
      if(id==='otter'){
        ball('#8bdff4',0,.56,.51,.34,.19,.13);
        ball('#69b5ef',.31,.4,.55,.15,.08,.06,-.65);
      }
      if(id==='bulssi')ball('#ff9433',.57,.46,-.22,.31,.49,.26,-.6);
      for(const side of [-1,1]){
        const x=side*.25;
        if(id==='bulssi'){
          point(color,side*.48,1.65,0,.26,.63,-side*.37);
          point('#ffcdba',side*.5,1.68,.1,.16,.37,-side*.37);
        }
        if(id==='inkblob'||id==='otter')ball(id==='otter'?color:purple,side*.635,id==='otter'?1.45:1.17,0,.19);
        if(id==='bulssi'||id==='otter')ball(cream,side*.22,.95,.4,.31,.2,.17);
        ball(body,side*.47,.56,.28,.17,.27,.18,-side*.53);
        ball(trim,side*.35,.214,.39,.224,.213,.207);
        if(id!=='hwiri'&&id!=='iseul')ball(id==='inkblob'?'#dbb4f4':cream,side*.35,.21,.565,.116,.119,.045);
        ball(cocoa,x,1.18,.557,.09,.104,.058);
        ball('#fff',x-.02,1.22,.609,.031);
        ball(blush,side*.39,1.05,.495,.1,.048,.025);
        if(id==='turtle') M.put(root,M.TOR(.165,.02,'#c67818'),[x,1.18,.6]);
        if(['butdol','iseul','hwiri','bulssi'].includes(id))ball(id==='hwiri'?purple:id==='iseul'?hair:red,side*.12,.68,.5,.15,.088,.08,side*.3);
      }
      if(id==='turtle')ball('#c67818',0,1.18,.605,.107,.02,.015);
      if(id!=='hwiri') {
        if(['bulssi','otter'].includes(id))ball(cocoa,0,1.105,.6,.07,.045,.03);
        for(let i=-4;i<=4;i++)ball(cocoa,i*.026,1+.003*i*i,.602,.021);
      }
    });
    return toy;
  }
  window.TOYS={icon,sprite,doll,sheet,description:id=>descriptions[id]||parts[id]?.[4]};
})();

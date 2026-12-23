// 글월나라의 길가. 장식은 길찾기와 옛 저장의 채집 좌표에 영향을 주지 않는다.
(() => {
  const T=THREE,M=MODELS,{geo,mat,put,batchDollParts:batch}=M;
  function piece(parent,shape,c,x,y,z,w,h,d,tip=0,spin=0){
    return put(parent,new T.Mesh(shape,mat(c)),[x,y,z],[w,h,d],[0,spin,tip]);
  }
  const rock=geo('landmarkStone',()=>new T.DodecahedronGeometry(1,0));
  const shaft=geo('landmarkStem',()=>new T.CylinderGeometry(.67,1,1,7));
  const shard=geo('landmarkShard',()=>{
    const g=new T.OctahedronGeometry(1);
    g.rotateY(.72);return g;
  });
  // 두 가지 실루엣을 돌려 배치한다. 그늘 쪽 잎, 끝순과 틈새의 가지가 다른 색이다.
  function canopy(g,c,pine){
    const tint=v=>'#'+new T.Color(c).offsetHSL(v*.22,.013,v).getHexString();
    const top=new T.Group();top.position.y=pine?2.42:2.3;g.add(top);
    const crown=batch(top,(pine?'pine-':'oak-')+c,p=>{
      const rng=WORLD.rng(182);
      for(let i=0;i<(pine?3:2);i++){
        const r=pine?1.15-i*.24:.85-i*.26, n=8-i*2;
        const y=i*(pine?.73:.61)-.22;
        for(let j=0;j<n;j++){
          const a=6.283*j/n+i*.67,x=Math.cos(a)*r,z=Math.sin(a)*r;
          const s=.85+.3*rng(),b=y+.22*rng();
          if(pine){
            piece(p,rock,tint(-.085+i*.035+rng()*.08),x*.42,b-.5,z*.42,.45*r,.7,.49*r,.55,a*-1);
            piece(p,shard,tint(i*.046+rng()*.055),x*.47,b-.33,z*.47,.5*r,.55,.45*r,.46,-a);
          }else{
            piece(p,rock,tint(-.135+i*.08+rng()*.1),x*.81,b-.25,z*.81,.72*s,.65*s,.69*s,.25,a);
            piece(p,rock,tint(.012+i*.07+rng()*.075),x*.86,b+.12,z*.86,.62*s,.46*s,.62*s,.45,a);
            piece(p,shard,tint(.115),x*1.38,b+.21,z*1.38,.29,.13,.19,.3,-a);
          }
        }
      }
      piece(p,rock,tint(.125),0,pine?1.05:.88,0,pine?.37:.72,pine?.69:.58,pine?.38:.7);
    });
    crown.position.y=top.position.y;g.add(crown);g.remove(top);
    batch(g,'wood-trunk',p=>{
      piece(p,shaft,'#77513c',0,.99,0,.239,2,.23,-.048);
      for(let j=0;j<5;j++){
        const a=6.283*j/5,x=Math.cos(a),z=Math.sin(a);
        piece(p,shaft,'#624437',x*.27,1.42,z*.27,.126,1,.13,-.74,-a);
        piece(p,rock,'#75573c',x*.21,.1,z*.21,.38,.125,.13,-.3,-a);
      }
    });
    g.userData.r=.6;g.userData.tall=4;g.userData.boxView=[2.7,2.7];
    return g;
  }
  const palette={
    fire:['#604345','#b46542','#ffb639','#fb5627'],
    forest:['#345043','#608044','#faffba','#ff844b'],
    mountain:['#6a6464','#a69271','#f9dd99','#df5737'],
    sky:['#767aa1','#c2d9ea','#f5ffff','#62e7fc'],
    castle:['#342f51','#69446a','#ffcc7e','#ca4799']
  };
  function adorn(s,area,seed){
    const id=area.id,colors=palette[id];
    if(!colors)return;
    const [dark,mid,light,accent]=colors,r=WORLD.rng(seed+id.length),sky=id==='sky',fire=id==='fire',forest=id==='forest',mount=id==='mountain';
    // 미세한 굴곡과 이음매가 있는 돌길. 가운데에는 글자와 인물 그림자를 남겨 둔다.
    if(id==='castle')PALACE.corridor(s);
    const group=new T.Group();s.add(group);
    batch(group,'wayside-'+id,p=>{
      for(let x=-45;x<46;x+=1.64){
        const path=(sky?.91:1.26)*Math.sin(x*.18)+(forest?.61*Math.sin(x*.43):0);
        const floor=sky?'#afbcd9':mount?'#817d74':forest?'#88805b':'#534061';
        const tile=sky?'#bbc4d7':mount?'#908779':forest?'#948c61':'#463553';
        const c=r()<.5?floor:tile;
        if(id==='castle'){r();r();r();r()} // 뒤쪽 장식의 위치는 보존한다.
        else if(!fire){
          const half=.96+r()*.29;
          piece(p,rock,c,x,-.053,path,1.19,.103,half*1.6,0,r()*.29-.15);
          for(let j=0;j<2;j++)piece(p,rock,j?floor:tile,x+.59-j*1.16,-.061,path+(j-.5)*.75,.71,.095,half,0,r()*.21-.1);
        }
        for(let j=0;j<6;j++){
          const z=(fire?0:path)+(j%2?1:-1)*((fire?2.2:1.52)+r()*1.69);
          const k=.043+r()*.135;
          piece(p,rock,j%3?mid:dark,x+r()*1.35,.014,z,k*1.7,k*.42,k,0,r()*3);
        }
      }
      // 길을 따라 한쪽씩 다르게 배치한 흑요석·버섯·돌탑·수정·성벽.
      for(let i=0;i<34;i++){
        const x=-43+i*2.62+r()*1.5,z=(i%3? -1:1)*(4.6+r()*3.1),sc=.68+r()*.63;
        if(Math.abs(x+42)<3.35||Math.abs(x)<2.4||Math.abs(x-37)<5.8)continue;
        const special=[...(area.steles||[]),...(area.npcs||[]),...(area.obstacles||[])];
        if(special.some(pt=>Math.hypot(x-pt.x,z-pt.z)<2.3))continue;
        for(let j=0;j<5;j++){
          const w=(.26+r()*.62)*sc;
          piece(p,rock,j%2?mid:dark,x+(r()-.5)*2.35,.06,z+r()-.5,w,w*.53,w*.86,0,r()*2);
        }
        if(forest){
          for(let j=0;j<4;j++){
            const a=x-.8+r()*1.6,b=z-.8+r(),h=(.34+r()*.68)*sc;
            piece(p,shaft,'#fff4c6',a,h*.51,b,h*.14,h,h*.15);
            piece(p,rock,j%2?accent:'#ffbc48',a,h,b,h*.59,h*.41,h*.61);
            for(let l=0;l<3;l++)piece(p,rock,light,a+Math.cos(l*2)*h*.29,h*1.29,b+Math.sin(l*2)*h*.29,h*.092,h*.064,h*.085);
          }
        }else if(mount){
          let height=.2;
          for(let j=0;j<5;j++){
            const w=(.7-.11*j)*sc;
            height+=w*.39;
            piece(p,rock,j%2?'#7f776a':'#99917d',x+.04*Math.sin(j),height,z,w,w*.44,w*.9,0,r());
            height+=w*.39;
          }
          piece(p,rock,'#ce5843',x,height+.084,z,.14,.11,.11);
        }else if(sky){
          for(let j=-1;j<=1;j++)piece(p,shard,j?accent:light,x+j*.41,.93*sc,z,.34,(j?.66:1.07)*sc,.36,-j*.4);
        }else if(fire){
          for(let j=-1;j<=1;j++){
            const h=sc*(j===0?1.95:1.15);
            piece(p,shaft,dark,x+j*.46,h*.44,z,.46,h,.47,-j*.26);
            piece(p,shaft,j?accent:light,x+j*.54,h*.91,z,.34,.14,.34,-.25*j);
          }
        }else{
          piece(p,shaft,dark,x,.96*sc,z,.52,2*sc,.49);
          piece(p,shaft,mid,x,1.86*sc,z,.65,.3,.65);
          piece(p,shard,accent,x,2.37*sc,z,.38,.76*sc,.39);
        }
      }
    });
  }
  function pool(g,disc,swirl,c){
    // 포털과 복원 표식이 만나는 곳에서도 물결 위로 길 무늬가 비치지 않게 한다.
    const clock={value:0};
    disc.position.y=.114;
    disc.material=new T.ShaderMaterial({
      uniforms:{clock,tint:{value:new T.Color(c)}},
      vertexShader:`varying vec2 st;
        void main(){st=position.xy/1.6;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float clock;
        void main(){
          float r=length(st);
          float a=atan(st.y,st.x)+2.1*r-clock*.53;
          float w=sin(26.*r-2.*clock+.94*sin(3.*a)+.64*sin(5.*a));
          float foam=pow(max(w,0.),5.)*.38;
          float ray=pow(.5+.5*sin(a*7.+r*5.),6.);
          vec3 deep=mix(vec3(.035,.045,.17),tint,.24+.46*r);
          vec3 halo=mix(tint,vec3(1.),.46);
          vec3 col=mix(deep,halo,foam+.11*ray+.25*smoothstep(.75,1.,r));
          col+=vec3(.46,.44,.33)*pow(max(0.,1.-abs(r-.83)*105.),2.);
          col+=vec3(.75,.63,.4)*(1.-smoothstep(.015,.28,r));
          gl_FragColor=vec4(col,1.);
          #include <encodings_fragment>
        }`
    });
    for(const m of swirl.children)m.scale.set(.54,1.36,.54);
    g.userData.anim=t=>{
      clock.value=t;
      for(const [i,k] of swirl.children.entries())k.position.y=.46+.21*Math.sin(1.65*t+i*2.18);
    };
    batch(g,'poolBase-'+c,p=>{
      const band=(radius,y,thick,color)=>put(p,new T.Mesh(geo('pool'+radius,()=>new T.TorusGeometry(radius,thick,6,60)),mat(color)),[0,y,0],1,[Math.PI/2,0,0]);
      band(1.79,.079,.063,'#675455');band(1.74,.15,.034,'#f4bf68');
      for(let j=0;j<16;j++){
        const a=Math.PI*j/8;
        piece(p,shard,j%4?'#fbe3a6':'#fffcf4',1.53*Math.cos(a),.17,1.53*Math.sin(a),j%4?.09:.22,.062,.09,0,-a);
      }
      for(const k of [-1,1]){
        const x=k*1.44,z=-.96;
        piece(p,shaft,'#514453',x,.23,z,.32,.45,.32);
        piece(p,shaft,'#d89e5a',x,.469,z,.255,.08,.25);
        piece(p,shaft,'#87736c',x,.732,z,.145,.5,.147);
        piece(p,shaft,'#514453',x,1.006,z,.316,.105,.319);
        piece(p,shard,c,x,1.29,z,.284,.382,.283);
        piece(p,shard,'#fff1b5',x,1.29,z+.062,.17,.276,.177);
        piece(p,shaft,'#d69d59',x,1.56,z,.155,.083,.155);
      }
    });
  }
  // 대장간. 차가운 화로에도 벽돌과 그을음이 남고, 불씨가 돌아오면 불꽃과 연기를 더한다.
  function forge(warm){
    const g=new T.Group(),soot='#352936',brick='#854c38',oak='#693727',roof='#494457';
    const cube=geo('forgeBlock',()=>new T.BoxGeometry());
    const beam=(p,c,x,y,z,w,h,d,a=0)=>piece(p,cube,c,x,y,z,w,h,d,a);
    batch(g,'hearth-stone',p=>{
      beam(p,'#b78c63',0,1.31,0,3.91,2.58,3.32);
      beam(p,soot,0,.123,0,4.18,.246,3.51);
      for(const side of [-1,1]){
        for(let i=0;i<6;i++){
          const z=-1.36+.55*i;
          beam(p,i%2?'#a56442':'#925036',side*1.975,1.33,z,.074,2.18,.51);
        }
        for(const t of [-1,1]){
          beam(p,oak,side*1.912,1.44,t*1.626,.219,2.47,.22);
          beam(p,soot,side*1.912,.33,t*1.626,.284,.465,.27);
          beam(p,'#bc7950',side*1.912,2.38,t*1.626,.35,.173,.34);
        }
        beam(p,oak,side*1.372,1.52,1.69,.75,.98,.135);
        beam(p,soot,side*1.372,1.52,1.78,.585,.82,.053);
        for(let j=-1;j<=1;j++)beam(p,'#d4965d',side*1.372+j*.15,1.52,1.838,.045,.82,.054);
        for(const t of [-1,1])beam(p,'#d4965d',side*1.372,1.52+t*.178,1.84,.64,.042,.056);
        // 기울어진 서까래 위에 이음새와 용마루를 얹는다.
        for(let j=0;j<4;j++){
          const x=side*(.33+j*.627),y=3.76-j*.322;
          beam(p,j%2?roof:'#555065',x,y,0,.77,.165,4.2,-side*.474);
          for(let k=-6;k<=6;k++){
            const tile=piece(p,shaft,'#363445',x,y+.079,k*.335,.059,.764,.058);
            tile.rotation.z=side*1.097;
          }
          beam(p,'#945235',x,y-.094,2.064,.795,.169,.167,-side*.474);
        }
        beam(p,oak,0,2.545,side*1.701,4.6,.238,.25);
        beam(p,soot,side*2.4,2.66,0,.218,.22,4.36);
      }
      for(let k=0;k<6;k++)beam(p,k%2?'#965338':'#a46743',0,2.741+.184*k,1.611,4.15-.632*k,.177,.154);
      beam(p,soot,0,3.93,0,.325,.273,4.48);
      beam(p,'#d39a55',0,3.907,2.273,.213,.217,.107,.784);
      // 벽돌 연통
      for(let i=0;i<8;i++){
        beam(p,i%2?brick:'#97583e',1.22,3+i*.239,-.727,.744,.23,.762);
        beam(p,'#613c34',1.22+(i%2?.146:-.156),3+i*.239,-.34,.036,.22,.014);
      }
      beam(p,soot,1.22,4.86,-.727,.924,.205,.956);
      beam(p,'#231c29',1.22,4.974,-.727,.612,.04,.632);
      beam(p,soot,0,.92,1.735,1.74,1.552,.144);
      for(let i=0;i<6;i++)for(const side of [-1,1]){
        beam(p,i%2?'#88523e':'#ae6743',side*.827,.349+i*.203,1.883,.305,.189,.459);
      }
      for(let j=-4;j<=4;j++){
        const a=j*.362;
        beam(p,j%2?'#bd7351':'#9c5b43',Math.sin(a)*.836,1.368+.712*Math.cos(a),1.883,.285,.343,.48,-a);
      }
      beam(p,'#523938',0,.233,1.91,2.215,.236,.895);
      for(let j=-5;j<=5;j++)piece(p,rock,j%2?'#44383c':'#312b32',.131*j,.408,1.959+.075*Math.sin(j),.183,.126,.144,j);
      for(let j=0;j<5;j++)piece(p,rock,'#655349',-1.522+(j%3)*.3,.328+.235*Math.floor(j/3),1.888,.169,.158,.412);
    });
    if(warm){
      const flames=[];
      for(let j=-3;j<=3;j++){
        const c=j%2?'#ffd353':'#ff7529';
        const anchor=new T.Group();anchor.position.set(j*.151,.411,1.998);g.add(anchor);
        const f=piece(anchor,shard,c,0,.41,0,.179,.541,.18,.134*j);
        f.material=mat(c,{emissive:c,emissiveIntensity:1.4});
        flames.push(anchor);
      }
      const smoke=[0,1,2].map(()=>piece(g,rock,'#e6caba',1.22,5,-.73,.21,.21,.21));
      g.userData.anim=t=>{
        flames.forEach((m,i)=>{m.scale.y=(1-.142*Math.abs(i-3))*(1+.25*Math.sin(7*t+i*2)+.14*Math.sin(t*10+i));m.rotation.z=.103*Math.sin(t*6+i)});
        smoke.forEach((m,i)=>{
          const a=(t*.345+i/3)%1;
          m.position.set(1.22+a*a*1.24,5+a*2.48,-.74+.134*Math.sin(a*6.28));
          m.scale.setScalar(.293*Math.sin(Math.PI*a));
        });
      };
    }
    g.userData.box=[4,3.4];g.userData.tall=4.91;
    return g;
  }
  // 5단지의 창문에만 불을 켠다. 고정된 살과 커튼 뒤에 빛이 들어가고 문은 자유롭게 움직인다.
  function porch(g){
    const windows=geo('porch-windows',()=>{
      const v=[];
      function pane(x,y,z,w,h){
        const l=x-w/2,r=x+w/2,a=y-h/2,b=y+h/2;
        v.push(l,a,z,r,a,z,r,b,z, l,a,z,r,b,z,l,b,z);
      }
      for(const side of [-1,1]){
        for(const y of [1.62,3.97])pane(side*2.43,y,2.058,1.345,1.347);
        pane(side*.46,3.96,2.046,.688,1.487);
        pane(side*1.18,1.93,2.486,.265,.358);
      }
      const out=new T.BufferGeometry();
      out.setAttribute('position',new T.Float32BufferAttribute(v,3));out.computeVertexNormals();return out;
    });
    const lamp=new T.MeshStandardMaterial({color:0,roughness:1,envMapIntensity:0,emissive:'#ff982c',
      emissiveIntensity:0,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
    const panes=new T.Mesh(windows,lamp);g.add(panes);
    panes.userData.keepVisible=true;
    g.userData.windowMats=[lamp];
    // 현관과 잔디 사이의 디딤돌 아래에 흙과 가장자리 자갈을 이어 놓는다.
    batch(g,'entry-path',p=>{
      const r=WORLD.rng(965);
      for(let i=0;i<8;i++){
        const x=Math.sin(i*.79)*.19,z=4.52+i*.64;
        piece(p,rock,'#957654',x,-.063,z,1.73,.111,.955,.0,.02*r());
        for(const a of [-1,1]){
          for(let j=0;j<7;j++){
            const px=x+a*(1.28+.44*r()),pz=z+r()*.66-.33,w=.055+r()*.12;
            if(j<3)piece(p,rock,j?'#c4a379':'#a88664',px,.035,pz,w,.032+w*.32,w*.8,.0,r()*3);
            else piece(p,shard,j%2?'#659341':'#85ac4a',px,.076,pz,.091,.095+r()*.127,.086,r()-.5,r()*3);
          }
        }
      }
    }).userData.foot=true;
  }
  window.WAYSIDE={canopy,adorn,pool,forge,porch};
})();

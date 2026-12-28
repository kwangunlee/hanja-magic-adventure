// 관평천과 맑은내. 원 지도와 수달이의 물길은 그대로 두고, 흐르는 방향과 물가까지의 거리로 색을 낸다.
(() => {
  const T=THREE,M=MODELS,W=WORLD,pi=Math.PI;
  const materials=new Map(),chunks=new Map();
  let texture;
  // 한 번만 만드는 반복 무늬. 물속 햇빛과 마른 바닥의 균열에 같은 셀 경계를 사용한다.
  function surfaceNoise(){
    if(texture)return texture;
    const N=192,tiles=12,rand=W.rng(734),data=new Uint8Array(N*N*4);
    const cells=Array.from({length:tiles*tiles},()=>[rand()*.86+.07,rand()*.86+.07,rand()]);
    const get=(x,y)=>cells[((x+tiles)%tiles)+((y+tiles)%tiles)*tiles];
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const u=i/N*tiles,v=j/N*tiles,x=Math.floor(u),y=Math.floor(v);
      let a=5,b=5,tint=0;
      for(let m=y-1;m<=y+1;m++)for(let n=x-1;n<=x+1;n++){
        const [dx,dy,c]=get(n,m),d=(n+dx-u)**2+(m+dy-v)**2;
        if(d<a){b=a;a=d;tint=c}else if(d<b)b=d;
      }
      const k=(j*N+i)*4;
      data[k]=255*Math.exp(-10*(Math.sqrt(b)-Math.sqrt(a)));
      data[k+1]=Math.min(255,a*315);
      data[k+2]=tint*255;
      data[k+3]=rand()*255;
    }
    texture=new T.DataTexture(data,N,N,T.RGBAFormat);
    texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;
    texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.needsUpdate=true;
    return texture;
  }
  function water(w,wet,time){
    const key=w+':'+wet;
    if(materials.has(key))return materials.get(key);
    const mat=new T.MeshStandardMaterial({color:'white',roughness:.84,envMapIntensity:.24});
    mat.customProgramCacheKey=()=> 'bank-'+key;
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{riverT:time,bed:{value:surfaceNoise()},halfWidth:{value:w/2}});
      shader.vertexShader='attribute vec2 flow; varying vec2 streamUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstreamUV=flow;');
      shader.fragmentShader='uniform float riverT,halfWidth; uniform sampler2D bed; varying vec2 streamUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float s=streamUV.x, t=riverT;
        float y=(streamUV.y-.5)*(halfWidth*2.+2.46);
        vec2 p=vec2(s,y);
        vec4 soil=texture2D(bed,p*.36);
        float shore=abs(y)-halfWidth+.078*sin(s*2.08+y)+.077*sin(s*4.7-y)+.11*(soil.b-.5);
        float sand=smoothstep(-.095,.05,shore);
        float grass=smoothstep(.11,.48,shore+.14*sin(s*2.3)+.11*soil.b);
        vec3 bank=mix(vec3(.61,.414,.206),vec3(.176,.383,.069),grass);
        bank*=.74+.32*soil.b+.12*soil.a-.15*soil.r+.07*sin(s*1.62);
        #ifdef DRY_BED
          vec4 mud=texture2D(bed,p*.112+soil.g*.007);
          vec3 earth=mix(vec3(.37,.185,.082),vec3(.64,.432,.23),.58*mud.b+.28*soil.a+.14*sin(y*1.46));
          diffuseColor.rgb=mix(earth*(1.-.63*mud.r),bank,sand);
        #else
          float depth=smoothstep(-.05,halfWidth*.82,-shore+.18*sin(s*1.17+y*1.8));
          float u=s-.54*t;
          float sway=.048*sin(u*3.57+y*4.3)+.075*sin(s*1.63-y*2.14-t*1.4);
          vec2 q=vec2(u*.71,y+sway);
          vec4 a=texture2D(bed,q*.126);
          vec4 b=texture2D(bed,vec2(s*.076+t*.022,y*.22+sway*.23));
          vec4 stones=texture2D(bed,p*.43+vec2(sway,.066*a.g)*.073);
          vec3 shallows=mix(vec3(.194,.455,.29),vec3(.154,.597,.509),stones.b);
          shallows*=1.07-.42*stones.r-.20*stones.g;
          vec3 pool=mix(shallows,vec3(.012,.186,.269),depth);
          pool+=vec3(.008,.077,.088)*sin(y*2.3+a.g+s*.74+t*.55);
          pool+=vec3(.054,.182,.161)*(a.r+b.r)*(.85-.45*depth);
          // 흐름을 거슬러 다니는 작은 물고기들. 물결 밝기를 나중에 더해 수면 아래로 보이게 한다.
          float fish=0.;
          float school=floor((s+t*.35)/10.);
          vec2 base=vec2(mod(s+t*.35,10.)-5.,y-.31*sin(t*.84+school*2.1)-.79*cos(school*4.8));
          for(int i=0;i<3;i++){
            float id=float(i);
            vec2 f=base+vec2(.84*sin(id*4.7+school)+.15*sin(t*1.19+id),.46*(id-1.));
            f*=1.+id*.18;
            f.y+=.09*smoothstep(.0,.4,f.x)*sin(t*8.+id*4.8+f.x*4.);
            float body=length(f*vec2(3.35,11.3));
            float tail=max(abs(f.x-.335)*10.,abs(f.y)*10.+(.39-f.x)*5.);
            fish=max(fish,1.-smoothstep(.78,1.17,min(body,tail)));
          }
          pool=mix(pool,vec3(.011,.093,.122),fish*.68);
          float band=sin(16.*y+8.*sway+1.7*sin(y*8.7+u*1.3)+sin(u*3.5+y*7.));
          float shimmer=smoothstep(.85,.993,band)*smoothstep(.52,.91,b.b*.49+a.b*.72+a.g*.24)*.6;
          float fleck=smoothstep(.58,.88,a.r*b.r+.54*shimmer);
          float foam=(1.-smoothstep(.018,.10,abs(shore+.044+.024*sin(t*2.5+s*6.))))*(.33+.6*a.b);
          pool+=vec3(.19,.35,.39)*shimmer+vec3(.94,1.,.99)*(foam+fleck);
          diffuseColor.rgb=mix(pool,bank,sand);
        #endif
      `);
      if(!wet)shader.defines.DRY_BED=1;
    };
    materials.set(key,mat);return mat;
  }
  // 지역을 다시 열 때에도 돌, 풀잎, 꽃을 짧은 구간별로 묶은 메시 그대로 재사용한다.
  const colorCache=new Map();
  function patch(){
    const pos=[],rgb=[],index=[],wind=[];
    function point(x,y,z,col,k=1,sway=0){
      if(!colorCache.has(col))colorCache.set(col,new T.Color(col));
      const c=colorCache.get(col);
      pos.push(x,y,z);rgb.push(c.r*k,c.g*k,c.b*k);wind.push(sway);
      return wind.length-1;
    }
    function rock(x,y,z,w,h,d,c,phase=0,n=7){
      const tip=point(x+w*.07,y+h,z,c,1.14),low=wind.length;
      for(let j=0;j<2;j++)for(let i=0;i<n;i++){
        const a=2*pi*i/n+phase+j*.18,r=(1+.115*Math.sin(i*8.4+phase))*(j?.79:1);
        point(x+w*r*Math.sin(a),y+h*(j?.67+.06*Math.sin(i*3.7):-.29),z+d*r*Math.cos(a),c,j?1:.53);
      }
      for(let i=0;i<n;i++){
        const a=low+i,b=low+(i+1)%n;
        index.push(a,b,a+n,b,b+n,a+n,a+n,b+n,tip);
      }
    }
    function blade(x,y,z,a,h,w,r,col,gust=.056){
      const dx=Math.sin(a),dz=Math.cos(a),px=dz*w,pz=-dx*w;
      const k=point(x-px,y,z-pz,col,.46);
      point(x+px,y,z+pz,col,.53);
      point(x+dx*r*.32-px,y+h*.6,z+dz*r*.32-pz,col,1,gust*.39);
      point(x+dx*r*.32+px,y+h*.6,z+dz*r*.32+pz,col,1.1,gust*.39);
      point(x+dx*r,y+h,z+dz*r,col,1.45,gust);
      index.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
    }
    function bloom(x,y,z,r,c){
      for(let i=0;i<6;i++){
        const a=pi*i/3,dx=Math.cos(a)*r,dz=Math.sin(a)*r,k=point(x,y,z,c,.63);
        point(x+dx*.62+dz*.37,y+.31*r,z+dz*.62-dx*.37,c);
        point(x+dx,y+r*.52,z+dz,c,1.14);
        point(x+dx*.62-dz*.37,y+.31*r,z+dz*.62+dx*.37,c);
        index.push(k,k+1,k+2,k,k+2,k+3);
      }
      rock(x,y+r*.24,z,r*.39,r*.37,r*.39,'#ffb631',0,5);
    }
    function pad(x,z,r,a){
      const k=point(x,.061,z,'#29593e');
      for(let j=0;j<12;j++){
        const phase=a+j*.518;
        point(x+Math.cos(phase)*r,.068+.013*Math.sin(j*1.7),z+Math.sin(phase)*r*.86,'#69ab49',.84+.17*Math.sin(j));
        if(j)index.push(k,k+j+1,k+j);
      }
    }
    function geometry(){
      const g=new T.BufferGeometry();
      for(const [name,data,n] of [['position',pos,3],['color',rgb,3],['sway',wind,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
      g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();return g;
    }
    return {rock,blade,pad,bloom,geometry};
  }
  let leafMat;
  function shoreMat(time){
    if(leafMat)return leafMat;
    leafMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide,envMapIntensity:.36});
    leafMat.onBeforeCompile=sh=>{
      sh.uniforms.uTime=time;
      sh.vertexShader='uniform float uTime; attribute float sway;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.x+=sway*(sin(uTime*1.64+position.z*.71)+.37*sin(uTime*3.2+position.x));
      `);
    };
    return leafMat;
  }
  function banks(wt,area,wet){
    const result=[],rng=W.rng(516),pick=a=>a[Math.floor(rng()*a.length)];
    const grass=wet?['#336e37','#508a38','#96c347','#6aab38','#337351']:['#82703b','#bc963e','#a68a43','#cbaf56'];
    const stone=['#687279','#958973','#8b9588','#696a63','#b7ac90','#86877a'];
    const noPlant=(x,z)=>(area.bridges||[]).some(b=>Math.abs(b.x-x)<(b.rot?b.len:b.w)*.5+.36&&Math.abs(b.z-z)<(b.rot?b.w:b.len)*.5+.36);
    let part=patch(),length=0,next=0;
    for(let j=1;j<wt.pts.length;j++){
      const [x,z]=wt.pts[j-1],[u,v]=wt.pts[j],d=Math.hypot(u-x,v-z);
      const dx=(u-x)/d,dz=(v-z)/d;
      for(;next<length+d;next+=.27+rng()*.32){
        if(next>result.length*17+17){result.push(part.geometry());part=patch()}
        const {blade,rock,pad,bloom}=part;
        for(const k of [-1,1]){
          const s=next-length,edge=(wt.w/2+.11*Math.sin(s*1.7))*k;
          const X=x+s*dx-dz*edge,Z=z+s*dz+dx*edge;
          if(noPlant(X,Z))continue;
          const near=(f)=>[X-dz*f*k,Z+dx*f*k];
          const density=Math.cos(next*1.06+k*2)*.4+Math.sin(next*.57)*.38;
          const [px,pz]=near(.45+rng()*.47);
          const [bx,bz]=near((rng()-.44)*.51);
          if(rng()<.61+density*.52){
            const size=.055+rng()**2*.29;
            rock(bx,.04,bz,size*1.15,size*(.51+rng()*.45),size*.87,pick(stone),rng()*6);
            for(let m=0;m<2;m++){
              const r=.026+rng()*.07;
              rock(bx+rng()*.67-.35,.042,bz+rng()*.5-.32,r*1.25,r*.57,r,pick(stone),m,5);
            }
          }
          const cluster=rng();
          if(cluster>.16-density*.28){
            const tall=cluster>.83&&density>-.24;
            const h=tall?.58+rng()*.38:.16+rng()*.31;
            for(let m=0;m<(tall?15:8);m++)blade(px+rng()*.36-.18,.014,pz+rng()*.35-.17,rng()*6.28,h*(.43+rng()*.73),.028+rng()*.038,.08+rng()*.35,pick(grass),h*.092);
            if(tall)for(let m=0;m<3;m++){
              const x=px+rng()*.37-.18,z=pz+rng()*.32-.16,y=h*(1.15+rng()*.42);
              blade(x,.02,z,0,y,.017,.009,'#648237',0);
              rock(x,y,z,.037,.17,.037,'#8a4022',0,5);
            }
            if(!tall&&wet&&rng()>.6){
              const c=pick(['#fff6cc','#ffbc21','#fffceb','#c394fa','#ffa3aa']);
              for(let i=0;i<4;i++)bloom(px+rng()*.51-.27,.16+rng()*.22,pz+rng()*.41-.26,.079+rng()*.04,c);
            }
          }
          if(wet&&rng()>.893&&wt.w>3&&density>-.21){
            const [xx,zz]=near(-.45-rng()*.3);
            for(let i=0;i<4;i++)pad(xx+.28*Math.sin(i*2.2),zz+.27*Math.cos(i*2.2),.16+.09*rng(),rng()*6.28);
            bloom(xx,.082,zz,.185,'#ff99c5');
          }
          if(!wet&&rng()>.77)rock(X+dz*.92*k,.048,Z-dx*.92*k,.15,.09,.118,pick(stone),0,6);
        }
      }
      length+=d;
    }
    result.push(part.geometry());return result;
  }
  // 흙길과 판석. 같은 색의 길은 engine의 지면 합치기에서 한 번만 그린다.
  function paving(col){
    if(materials.has(col))return materials.get(col);
    const mat=new T.MeshStandardMaterial({color:col,roughness:.96,envMapIntensity:.4});
    const tile=LANDSCAPE.grainMap();
    mat.onBeforeCompile=shader=>{
      shader.uniforms.tileGrain={value:tile};
      shader.vertexShader='varying vec2 pathCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npathCoord=position.xz;');
      shader.fragmentShader='uniform sampler2D tileGrain; varying vec2 pathCoord;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 uv=pathCoord*vec2(1.16,2.24);
        uv.x+=mod(floor(uv.y),2.)*.5;
        float n=texture2D(tileGrain,pathCoord*.21).r-.686;
        float g=texture2D(tileGrain,pathCoord*.97).g-.686;
        vec2 tileEdge=fract(uv+.091*g)-.5;
        vec2 edge=abs(tileEdge);
        float mortar=smoothstep(.445,.504,max(edge.x,edge.y));
        float tint=fract(sin(dot(floor(uv),vec2(42.19,17.74)))*795.2);
        float bevel=smoothstep(.39,.46,max(-tileEdge.y,-tileEdge.x))*(1.-mortar);
        vec3 stain=mix(vec3(.69,.78,.92),vec3(1.12,.92,.71),tint);
        diffuseColor.rgb*=stain*max(.22,.69+.202*tint-.46*mortar+.28*bevel+n*1.41+g*.81);
      `);
    };
    materials.set(col,mat);return mat;
  }
  // 수양버들의 가지와 잎. 나무 아래의 그늘은 조명이 약한 모바일 모드에도 남긴다.
  function willow(scene,x,z,scale,seed,time){
    const key='willow'+seed;
    if(!chunks.has(key)){
      const rng=W.rng(seed),part=patch();
      const {blade,rock}=part;
      const branch=(x0,y0,z0,x1,y1,z1,r)=>{
        for(let i=0;i<7;i++){
          const k=i/7;
          rock(x0+(x1-x0)*k,y0+(y1-y0)*k,z0+(z1-z0)*k,r*(1-.33*k),(y1-y0)*.28,r*(1-.33*k),'#69442c',.21,8);
        }
      };
      branch(0,.01,0,.35,1.92,0,.27);
      for(let j=0;j<5;j++){
        const a=j*2.4,h=2.75+rng()*.73,x=.26+Math.cos(a)*.96,z=Math.sin(a)*.94;
        branch(.27,1.29,0,x,h,z,.116);
        for(let i=0;i<9;i++){
          const a=i*2.4,r=rng()*.76;
          const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;
          rock(u,h+.16-r*.52,v,.69,.86-r*.26,.64,['#478646','#639d39','#7cae3e','#3b8247'][i%4],a,9);
          if(i===0)continue;
          for(let m=0;m<4;m++){
            const f=u+Math.cos(a)*.56+rng()*.34,b=v+Math.sin(a)*.57+rng()*.3;
            const l=.59+rng()*1.55;
            for(let k=0;k<5;k++){
              const t=k*.2;
              blade(f+.09*t,h+.14-l*t,b+.08*t,(k%2?1:-1)*1.3,-l*.42,.05+rng()*.045,.21,
                ['#5ea646','#85bb40','#9fc847','#6bab3e'][(m+j)%4],.19*t);
            }
          }
        }
      }
      chunks.set(key,part.geometry());
    }
    const tree=new T.Mesh(chunks.get(key),shoreMat(time));
    tree.position.set(x,0,z);tree.scale.setScalar(scale);tree.name='willow';
    tree.receiveShadow=true;tree.castShadow=true;scene.add(tree);
    const shade=new T.Mesh(M.geo('willow-shade',()=>new T.CircleGeometry(1,22)),M.mat('#315d34',{transparent:true,opacity:.24,depthWrite:false}));
    shade.rotation.x=-pi/2;shade.position.set(x,.037,z);shade.scale.set(2.1*scale,1.43*scale,1);scene.add(shade);
    // 수관이 화면 중앙을 덮을 때 다른 건물처럼 흐려지게 한다.
    tree.userData.tall=4;
    return tree;
  }
  function add(scene,area,wt,wet,time,tall,surface){
    if(wet&&area.id==='gp'&&wt.w===5){
      for(const [x,z,k,i] of [[103.2,-3.6,.89,71],[90.6,-4.7,.94,43],[98.3,-11.8,.85,71],[93.7,-24,.85,71],[96,15,.89,71],[105,17,1.1,43],[96.1,39,.93,71],[85.2,44,.92,43],[89,-37,1.1,71],[90,-55,.8,43],[82,-66,.94,71]]){
        tall.push(willow(scene,x,z,k,i,time));
      }
    }
    const key=area.id+':'+wet+':'+wt.w+':'+wt.pts[0].join();
    if(!chunks.has(key))chunks.set(key,banks(wt,area,wet));
    for(const geo of chunks.get(key)){
      const land=new T.Mesh(geo,shoreMat(time));
      land.receiveShadow=true;land.name='riverbank';scene.add(land);
    }
    const river=W.ribbon(wt.pts,wt.w+2.46,'#ffffff',.039,{flow:true});
    river.material=water(wt.w,wet,time);river.name=wet?'stream':'dry-stream';surface(scene,river,.039,wt.w);
  }
  window.WATERSIDE={add,paving};
})();

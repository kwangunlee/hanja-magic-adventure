// 장면을 회전해도 같은 자리에 남는 잎, 재질, 그늘. 난수는 장식 전용이다.
(() => {
  const T=THREE,M=MODELS,{geo,put,mat}=M,tau=2*Math.PI;
  const colors=[
    ['#102f38','#266354','#80ab48','#e5e98c'],
    ['#421631','#992e25','#f65c21','#ffbb56'],
    ['#60332a','#bd601d','#f5ab21','#fff496'],
    ['#432545','#a2466d','#ff939f','#fff2dc']
  ];
  const clamp=t=>Math.max(0,Math.min(1,t));
  function palette(c){
    if(Number.isInteger(c))return colors[c].map(v=>new T.Color(v));
    const tint=new T.Color(c),{h,l}=tint.getHSL({});
    if(h>.78&&l>.33)return palette(3);
    if(h<.07||h>.96)return palette(1);
    if(h<.145)return palette(2);
    return [new T.Color('#153343'),tint.clone().multiplyScalar(.57),tint.clone().offsetHSL(-.019,.03,.075),new T.Color('#ebf290')];
  }
  // 나무 한 그루를 한 덩이의 지오메트리로 만든다. 속잎은 낮은 다면체로 채우고,
  // 윤곽에는 접힌 잎을 두어 올려다볼 때도 빈틈과 역광이 보인다.
  function leaves(tint,lod=1){
    return geo('garden-crown-'+tint+'-'+lod,()=>{
      const pos=[],rgb=[],norm=[],ix=[],r=WORLD.rng(853+lod),ramp=palette(tint);
      function vertex(x,y,z,nx,ny,nz,v){
        const w=Math.min(2.999,clamp(v)*3),k=Math.floor(w),t=w-k;
        const l=Math.hypot(nx,ny,nz)||1;
        pos.push(x,y,z);norm.push(nx/l,ny/l,nz/l);
        for(const c of ['r','g','b'])rgb.push(ramp[k][c]*(1-t)+ramp[k+1][c]*t);
        return pos.length/3-1;
      }
      const n=[8,13,16][lod],count=[16,43,92][lod];
      for(let i=0;i<n;i++){
        const a=i*2.39996,layer=i/(n-1),rad=1.08*(1-layer**1.45),x=Math.cos(a)*rad,z=Math.sin(a)*rad;
        const y=-.46+1.29*layer+.29*(r()-.5),w=.57+.215*r(),h=.39+.135*r();
        const base=.31+.32*layer+.15*(r()-.5);
        // 햇빛이 닿는 잎 끝을 밝히고 아래에는 청록빛을 섞는다.
        const sides=lod===0?5:8,start=pos.length/3;
        for(let j=0;j<=4;j++){
          const v=j*Math.PI/4;
          for(let u=0;u<sides;u++){
            const d=tau*u/sides+a,f=Math.sin(v)*(.75+.19*r()),cx=f*Math.cos(d),cz=f*Math.sin(d),cy=-Math.cos(v);
            const b=vertex(x+cx*w,y+h*cy*.84,z+cz*w,cx,.36+cy,cz,base-.126+cy*.23+r()*.1);
            if(j){
              const k=start+(j-1)*sides+(u+1)%sides;
              ix.push(b-sides,b,k,k,b,k+sides);
            }
          }
        }
        for(let j=0;j<count;j++){
          const theta=j*2.39996+a,ny=2*(j+.5)/count-1,f=Math.sqrt(1-ny*ny),nx=f*Math.cos(theta),nz=f*Math.sin(theta);
          const k=.77+.29*r(),xx=x+nx*w*k,yy=y+ny*h*k,zz=z+nz*w*k;
          const len=(.13+r()*.17)*(lod===0?1.39:lod===1?1.16:.91),wide=len*(.36+.26*r());
          const phi=theta+.98*(r()-.5),vx=Math.cos(phi),vz=Math.sin(phi),tip=.89*(r()-.54)+ny*.45;
          const v=base+.21*ny+.09*nx-.066*nz+(r()-.43)*.35;
          const root=vertex(xx-vx*len*.37,yy-.08,zz-vz*len*.37,nx,.65+ny,nz,v-.15);
          vertex(xx+vz*wide,yy,zz-vx*wide,nx+.29,.91+ny,nz,v);
          vertex(xx+vx*len,yy+tip*len,zz+vz*len,nx,.46+ny,nz,v+.115);
          vertex(xx-vz*wide,yy-.026,zz+vx*wide,nx-.27,.92+ny,nz,v-.053);
          ix.push(root,root+2,root+1,root,root+3,root+2);
        }
      }
      const g=new T.BufferGeometry();
      for(const [name,v] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(name,new T.Float32BufferAttribute(v,3));
      g.setIndex(ix);return g;
    });
  }
  const foliage=()=>mat('#ffffff',{vertexColors:true,side:T.DoubleSide,roughness:1,envMapIntensity:.29});
  function crown(p,tint,lod=1){
    const m=put(p,new T.Mesh(leaves(tint,lod),foliage()),[0,2.39,0]);
    m.castShadow=true;
    return m;
  }
  // 미리 구운 난반사 얼룩과 결. 타일 경계를 감추기 위해 가장자리를 건너 그린다.
  let grain;
  function grainMap(){
    if(grain)return grain;
    const cv=document.createElement('canvas');cv.width=cv.height=512;
    const c=cv.getContext('2d'),r=WORLD.rng(725);
    c.fillStyle='#b3b3b3';c.fillRect(0,0,512,512);
    for(const [n,size,alpha] of [[118,79,.17],[930,20,.115],[9600,4,.18],[24000,1.32,.26]]){
      for(let i=0;i<n;i++){
        const x=r()*512,y=r()*512,w=size*(.35+.65*r()),h=w*(.18+.7*r());
        c.fillStyle=r()<.54?'#6f6f6f':'#ffffff';c.globalAlpha=alpha;
        for(const j of (x<w?[0,512]:x>512-w?[0,-512]:[0]))for(const k of (y<w?[0,512]:y>512-w?[0,-512]:[0])){
          c.beginPath();c.ellipse(x+j,y+k,w,h,.22,0,tau);c.fill();
        }
      }
    }
    grain=new T.CanvasTexture(cv);grain.wrapS=grain.wrapT=T.RepeatWrapping;
    return grain;
  }
  const materials=new Map();
  // 나무·흙·석재의 물성을 배경 메시에만 적용한다. 원래의 공유 재질은 바꾸지 않는다.
  function surface(target,kind='soil'){
    if(!materials.has(kind)){
      const m=new T.MeshStandardMaterial({roughness:.95,vertexColors:true,envMapIntensity:.43});
      m.customProgramCacheKey=()=>'surface-'+kind;
      const tex=grainMap();
      m.onBeforeCompile=shader=>{
        shader.uniforms.grains={value:tex};
        shader.vertexShader='varying vec3 artP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nartP=position;');
        shader.fragmentShader='varying vec3 artP;uniform sampler2D grains;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 p=artP.xz+artP.y*vec2(.44,.91);
          vec2 uv=${kind==='wood'?'vec2(artP.x*.24+artP.z*.31,artP.y*1.67+artP.z*.81)':kind==='bark'?'vec2(atan(artP.z,artP.x)*1.27324,artP.y*.17)':'p*.34'};
          float a=texture2D(grains,uv).x-.68,b=texture2D(grains,p*1.84).x-.68;
          diffuseColor.rgb*=max(.25, .94+a*2.33+b*1.09);
          ${kind==='soil'?'diffuseColor.rgb*=mix(vec3(.53,.39,.32),vec3(1.17,1.09,.92),smoothstep(.21,.368,artP.y));':''}
          ${kind==='stone'?'diffuseColor.rgb*=mix(vec3(.26,.41,.55),vec3(1.14,1.04,.91),smoothstep(.2,3.26,artP.y));':''}
        `);
      };
      materials.set(kind,m);
    }
    target.material=materials.get(kind);return target;
  }
  // 풀잎 묶음을 한 번만 그려 길과 맞닿는 넓은 지면에도 사용한다.
  let turf;
  function meadow(){
    if(turf)return turf;
    const cv=document.createElement('canvas');cv.width=cv.height=512;
    const c=cv.getContext('2d'),r=WORLD.rng(1987);
    c.drawImage(grainMap().image,0,0);
    for(let i=0;i<1720;i++){
      const x=r()*512,y=r()*512,h=2+r()*5;
      c.fillStyle=i%3?'rgba(62,89,80,.38)':'rgba(253,255,193,.66)';
      for(let j=-1;j<=1;j++){
        c.beginPath();c.moveTo(x,y);c.lineTo(x+j*h*.77+h*.25,y-h*(.38+.67*r()));c.lineTo(x+1.75,y-.35);c.fill();
      }
    }
    turf=new T.CanvasTexture(cv);turf.wrapS=turf.wrapT=T.RepeatWrapping;turf.anisotropy=2;
    return turf;
  }
  function field(col){
    const key='field-'+col;
    if(materials.has(key))return materials.get(key);
    const m=new T.MeshStandardMaterial({color:col,roughness:1,envMapIntensity:.54});
    const {h,s}=m.color.getHSL({}),grass=h>.14&&h<.45&&s>.1;
    m.customProgramCacheKey=()=>grass?'grass-floor':'sand-floor';
    const tex=grass?meadow():grainMap();
    m.onBeforeCompile=shader=>{
      shader.uniforms.cover={value:tex};
      shader.vertexShader='varying vec2 soilXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsoilXZ=position.xz;');
      shader.fragmentShader='varying vec2 soilXZ;uniform sampler2D cover;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 local=texture2D(cover,soilXZ*.117).rgb;
        float patchValue=texture2D(cover,soilXZ.yx*.035).r-.69;
        diffuseColor.rgb*=max(vec3(.23),vec3(.75)+(local-.69)*2.08+patchValue*2.62);
        ${grass?'diffuseColor.rgb*=mix(vec3(.47,.86,1.06),vec3(1.14,1.,.69),smoothstep(-.08,.09,patchValue));':''}
      `);
    };
    materials.set(key,m);return m;
  }
  // 작은 꽃은 잎마다 별도 드로 콜을 만들지 않고 정적 배치에 합친다.
  function sprig(p,x,y,z,slope,spin,size){
    const m=put(p,new T.Mesh(geo('garden-tip',()=>new T.OctahedronGeometry(1)),mat(Math.sin(spin)>.22?'#597e29':'#285b3c')));
    m.rotation.set(0,spin,slope,'YXZ');m.scale.set(.054*size,.161*size,.042*size);
    m.position.set(x,y,z);m.translateY(.133*size);
  }
  function bloom(p,x,y,z,size,color,angle){
    const leaf=geo('garden-petal',()=>new T.IcosahedronGeometry(1));
    const g=put(p,new T.Group(),[x,y,z],size,[.54*Math.cos(angle),angle,.41*Math.sin(angle)]);
    for(let j=0;j<6;j++){
      const a=j*tau/6;
      const petal=put(g,new T.Mesh(leaf,mat(color)),[.089*Math.sin(a),0,.089*Math.cos(a)],[.055,.033,.093]);
      petal.rotation.set(-.26,a,0,'YXZ');
    }
    put(g,new T.Mesh(leaf,mat('#f09919')),[0,.048,0],[.069,.059,.069]);
  }
  window.LANDSCAPE={sprig,bloom,field,leaves,crown,foliage,grainMap,surface};
})();

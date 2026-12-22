// 비교 화면의 직교 카메라 전용. WebGL이 차단된 브라우저에서도 같은 모델과 관절을 그린다.
function previewRenderer(canvas, forceCanvas = false) {
  const T = THREE;
  if (!forceCanvas && !new URLSearchParams(location.search).has('lite')) {
    const options = { alpha: true, antialias: true };
    const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
    if (context) {
      canvas.addEventListener('webglcontextlost', () => {
        const url = new URL(location.href);
        url.searchParams.set('lite', '1');
        location.replace(url);
      });
      const gl = new T.WebGLRenderer({canvas, context, ...options});
      canvas.dataset.renderer = 'webgl';
      return gl;
    }
  }
  const ctx = canvas.getContext('2d');
  canvas.dataset.renderer = 'canvas';
  const vp = new T.Matrix4(), mvp = new T.Matrix4(), normals = new T.Matrix3();
  const point = new T.Vector3(), normal = new T.Vector3();
  const light = new T.Vector3(-.45,.75,.66).normalize();
  const colors = new Uint8ClampedArray(4096);
  for (let i=0; i<colors.length; i++) colors[i]=255*Math.pow(i/3072,1/2.2);
  let image, depth, pixels, width, height, side, verts = new Float32Array(0);

  // 각 꼭짓점을 화면 좌표로 변환하고, 표면 방향에 따라 밝기를 정한다.
  function drawMesh(mesh) {
    const geometry=mesh.geometry, mat=mesh.material;
    if (mesh.userData.blob || !mat.color) return;
    const {position, normal:n, color}=geometry.attributes;
    if (!position || !n) return;
    mvp.multiplyMatrices(vp,mesh.matrixWorld);
    normals.getNormalMatrix(mesh.matrixWorld);
    if (verts.length<position.count*6) verts=new Float32Array(position.count*6);
    for (let i=0,k=0; i<position.count; i++,k+=6) {
      point.fromBufferAttribute(position,i).applyMatrix4(mvp);
      normal.fromBufferAttribute(n,i).applyNormalMatrix(normals);
      const br=mat.isMeshBasicMaterial ? 1 : .49+.65*Math.max(0,normal.dot(light));
      verts[k]=(point.x+1)*width/2;
      verts[k+1]=(1-point.y)*height/2;
      verts[k+2]=point.z;
      verts[k+3]=br*mat.color.r*(color?color.getX(i):1);
      verts[k+4]=br*mat.color.g*(color?color.getY(i):1);
      verts[k+5]=br*mat.color.b*(color?color.getZ(i):1);
    }
    const ids=geometry.index?.array, count=ids?ids.length:position.count;
    for(let i=0;i<count;i+=3) {
      const a=6*(ids?ids[i]:i), b=6*(ids?ids[i+1]:i+1), c=6*(ids?ids[i+2]:i+2);
      const x=verts[a], y=verts[a+1], dx=verts[b]-x, dy=verts[b+1]-y;
      const ex=verts[c]-x, ey=verts[c+1]-y, area=dx*ey-dy*ex;
      if (area>=-1e-6) continue;
      const left=Math.max(0,Math.ceil(x+Math.min(0,dx,ex)-.5));
      const right=Math.min(width-1,Math.floor(x+Math.max(0,dx,ex)-.5));
      const top=Math.max(0,Math.ceil(y+Math.min(0,dy,ey)-.5));
      const bottom=Math.min(height-1,Math.floor(y+Math.max(0,dy,ey)-.5));
      for(let row=top;row<=bottom;row++) {
        const py=row+.5-y;
        for(let col=left;col<=right;col++){
          const px=col+.5-x, u=(px*ey-py*ex)/area, v=(py*dx-px*dy)/area, w=1-u-v;
          if(u<0||v<0||w<0)continue;
          const z=verts[a+2]*w+verts[b+2]*u+verts[c+2]*v, idx=row*width+col;
          if(z>=depth[idx])continue;
          depth[idx]=z;
          const p=idx*4, opacity=mat.transparent?mat.opacity:1;
          const mix=pixels[p+3]?opacity:1;
          for(let j=0;j<3;j++){
            const ch=3+j, intensity=verts[a+ch]*w+verts[b+ch]*u+verts[c+ch]*v;
            pixels[p+j]=pixels[p+j]*(1-mix)+colors[Math.min(4095,Math.floor(intensity*3072))]*mix;
          }
          pixels[p+3]=Math.max(pixels[p+3],opacity*255);
        }
      }
    }
  }
  function opaque(o){ if(o.isMesh&&!o.material.transparent) drawMesh(o); }
  function translucent(o){ if(o.isMesh&&o.material.transparent) drawMesh(o); }
  return {
    setSize(w,h) {
      const ratio=Math.min(devicePixelRatio,1.5,1080/w,640/h);
      width=Math.max(1,Math.round(w*ratio/2)); height=Math.max(1,Math.round(h*ratio));
      canvas.width=2*width; canvas.height=height;
      image=ctx.createImageData(width,height); pixels=image.data;
      depth=new Float32Array(width*height);
    },
    setPixelRatio(){}, setScissorTest(){}, setScissor(){},
    setViewport(x){ side=x?1:0; },
    render(scene,camera) {
      if(!image)return;
      camera.updateMatrixWorld(); scene.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      pixels.fill(0); depth.fill(Infinity);
      scene.traverseVisible(opaque); scene.traverseVisible(translucent);
      ctx.putImageData(image,side*width,0);
    }
  };
}

// 세 놀이가 렌더러 하나를 재사용한다. 매 판 만든 자원만 반납한다.
(() => {
  const T=THREE;
  let renderer;
  PLAY.habitats=new Image();
  PLAY.habitats.src='images/habitats.webp';
  PLAY.studio=(shell)=>{
    if(!renderer){
      renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance'});
      renderer.outputEncoding=T.sRGBEncoding;
    }
    const cv=renderer.domElement;
    cv.setAttribute('aria-label',shell.getAttribute('aria-label'));
    shell.replaceWith(cv);
    delete cv.dataset.state;
    const w=ENGINE.lowGfx?850:Math.min(ENGINE.iPad?1350:1800,Math.max(1150,Math.round(innerWidth*(devicePixelRatio||1))));
    renderer.setSize(w,Math.round(w*.54),false);
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1000/540,.045,150);
    const owned=new Set(),cache=new Map(),put=MODELS.put;
    const own=o=>{owned.add(o);return o};
    const vec=(...a)=>new T.Vector3(...a);
    const group=(p,...xyz)=>put(p,new T.Group(),xyz.length?xyz:null);
    const material=(color,opt={})=>own(new T.MeshStandardMaterial({color,roughness:.49,...opt}));
    const flat=(color,opt={})=>own(new T.MeshBasicMaterial({color,...opt}));
    const mat=color=>{
      if(color.isMaterial)return color;
      if(!cache.has(color))cache.set(color,material(color));
      return cache.get(color);
    };
    const mesh=(p,g,m,pos,dims,rot)=>put(p,new T.Mesh(g,mat(m)),pos,dims,rot);
    const sphere=own(new T.SphereGeometry(1,22,16)),cube=own(new T.BoxGeometry()),can=own(new T.CylinderGeometry(1,1,1,28));
    const ball=(p,m,x,y,z,w,h=w,d=w)=>mesh(p,sphere,m,[x,y,z],[w,h,d]);
    const box=(p,m,x,y,z,w,h,d)=>mesh(p,cube,m,[x,y,z],[w,h,d]);
    const cylinder=(p,m,x,y,z,r,h)=>mesh(p,can,m,[x,y,z],[r,h,r]);
    const rod=(p,m,a,b,r)=>{
      const v=vec(...a),u=vec(...b),mid=v.clone().lerp(u,.5);
      const o=cylinder(p,m,mid.x,mid.y,mid.z,r,u.distanceTo(v));
      o.quaternion.setFromUnitVectors(vec(0,1,0),u.sub(v).normalize());return o;
    };
    const ring=(p,m,x,y,z,r,t)=>mesh(p,own(new T.TorusGeometry(r,t,8,48)),m,[x,y,z]);
    const tube=(p,m,pts,r)=>mesh(p,own(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>vec(...a))),24,r,8)),m);
    const plane=(p,m,x,y,z,w,h,angle=0)=>mesh(p,own(new T.PlaneGeometry(w,h)),m,[x,y,z],1,[angle,0,0]);
    const texture=(w,h,draw)=>{
      const el=document.createElement('canvas');el.width=w;el.height=h;
      draw(el.getContext('2d'),w,h);
      const map=own(new T.CanvasTexture(el));map.encoding=T.sRGBEncoding;return map;
    };
    const soft=texture(128,128,c=>{
      const gr=c.createRadialGradient(64,64,1,64,64,64);
      gr.addColorStop(0,'white');gr.addColorStop(.52,'#ffffff88');gr.addColorStop(1,'#fff0');
      c.fillStyle=gr;c.fillRect(0,0,128,128);
    });
    const shade=(color,opacity)=>flat(color,{map:soft,transparent:true,depthWrite:false,opacity});
    const shadow=(p,x,y,z,w,d)=>plane(p,shade('#280e39',.56),x,y,z,w,d,-Math.PI/2);
    function sun(hex,power,...xyz){return put(scene,new T.DirectionalLight(hex,power),xyz)}
    function light(sky='#fffaff',floor='#edc7ea'){
      scene.add(new T.HemisphereLight(sky,floor,.91));sun('#fff4dc',1.09,-4,7,5);sun('#b2ebff',.88,4,4,-5);
    }
    function project(p){
      const v=p.clone().project(cam);
      return [(v.x+1)*500,(1-v.y)*270];
    }
    // 놀이판의 1000×540 좌표를 실제 카메라에서 수평면으로 역투영한다.
    function onPlane(x,y,height=0){
      cam.updateMatrixWorld();
      const ray=vec(x/500-1,1-y/270,.5).unproject(cam).sub(cam.position);
      if(ray.y>=-1e-7)return null;
      return cam.position.clone().addScaledVector(ray,(height-cam.position.y)/ray.y);
    }
    function backdrop(parent,river){
      const map=own(new T.Texture(PLAY.habitats));
      map.offset.y=river ? .506:.005;map.repeat.y=.488;map.encoding=T.sRGBEncoding;map.needsUpdate=true;
      const bg=plane(parent,flat('white',{map,depthWrite:false}),0,0,-4,15,7.5);
      bg.renderOrder=-30;
      return bg;
    }
    // 첫 셰이더 컴파일은 건너뛰고, 프레임이 계속 늦을 때만 놀이판의 해상도를 줄인다.
    let frames=0,slow=0;
    function draw(elapsed){
      if(++frames>4&&elapsed>0){
        slow=Math.max(0,slow+(elapsed>.052?1:-1));
        if(slow>=7&&cv.width>610){
          const width=Math.max(610,Math.floor(cv.width*.76));
          renderer.setSize(width,Math.round(width*.54),false);
          slow=0;
        }
      }
      renderer.render(scene,cam);
    }
    function dispose(){
      owned.forEach(o=>o.dispose());owned.clear();renderer.renderLists.dispose();
    }
    return {T,cv,scene,cam,own,vec,put,group,material,flat,mesh,ball,box,cylinder,rod,ring,tube,plane,texture,soft,shade,shadow,sun,light,project,onPlane,draw,backdrop,dispose};
  };
})();

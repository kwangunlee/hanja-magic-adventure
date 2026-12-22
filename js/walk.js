// 플레이어 발밑의 작은 원 하나로 직접 이동과 길 찾기를 판정한다.
// 지도 장식과 수집물의 기존 배치 간격은 engine.js에서 별도로 유지한다.
(() => {
  const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
  const cell=(x,z)=>Math.floor(x/4)+Math.floor(z/4)*4096;
  const stride=.115;
  const passThrough=new Set(['lamp','sign','flowers','reeds','bush']);
  const trunk={tree:.25,pine:.22,blossom:.25,oak97:.68};
  function create(E,inside){
    const tiles=new Map();
    let version=0;
    function add(shape,x0,z0,x1,z1){
      for(let i=Math.floor((x0-.55)/4);i<=Math.floor((x1+.55)/4);i++)
        for(let j=Math.floor((z0-.55)/4);j<=Math.floor((z1+.55)/4);j++){
          const key=i+j*4096;
          if(!tiles.has(key))tiles.set(key,[]);
          tiles.get(key).push(shape);
        }
    }
    function rebuild(){
      tiles.clear();version++;
      for(const a of E.boxes){
        const x=(a.x0+a.x1)/2,z=(a.z0+a.z1)/2;
        add({x,z,hw:a.x1-x,hd:a.z1-z,c:1,s:0,hole:a.hole,gate:a.gate||a.kind==='fence'},a.x0,a.z0,a.x1,a.z1);
      }
      for(const b of E.decor){
        const r=Math.hypot(b.hw,b.hd);
        add(b,b.x-r,b.z-r,b.x+r,b.z+r);
      }
      for(const a of E.cols){
        if(passThrough.has(a.kind))continue;
        const {x,z}=a,r=trunk[a.kind]?(a.scale||1)*trunk[a.kind]:a.r;
        add({x,z,r,gate:a.gate},x-r,z-r,x+r,z+r);
      }
      for(const q of E.polys)add(q,q.x0,q.z0,q.x1,q.z1);
      for(const w of E.water)for(let i=1;i<w.pts.length;i++){
        const [x,z]=w.pts[i-1],[a,b]=w.pts[i],dx=a-x,dz=b-z,rr=w.w/2-.2;
        add({x,z,dx,dz,rr,ll:dx*dx+dz*dz||1},Math.min(x,a)-rr,Math.min(z,b)-rr,Math.max(x,a)+rr,Math.max(z,b)+rr);
      }
    }
    const bridge=(x,z)=>E.bridges.some(q=>x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1);
    // 충돌 법선을 요청할 때만 계산한다. 직사각형 모서리는 플레이어 반경만큼 둥글다.
    function blocked(x,z,normal){
      const hw=E.area.w/2-1,hd=E.area.d/2-1;
      if(Math.abs(x)>hw||Math.abs(z)>hd){
        if(normal){normal.x=clamp(x,-hw,hw)-x;normal.z=clamp(z,-hd,hd)-z}
        return true;
      }
      const list=tiles.get(cell(x,z));if(!list)return false;
      for(const q of list){
        let dx=x-q.x,dz=z-q.z;
        const foot=E.shrink ? .15 : q.gate ? .45 : .225;
        if(q.hw!=null){
          if(q.hole&&E.shrink)continue;
          const a=dx*q.c+dz*q.s,b=dz*q.c-dx*q.s;
          const u=a-clamp(a,-q.hw,q.hw),v=b-clamp(b,-q.hd,q.hd);
          if(u*u+v*v>=foot*foot)continue;
          if(normal){
            normal.x=u*q.c-v*q.s;normal.z=u*q.s+v*q.c;
            // 끝이 가까운 모서리에서만 옆으로 유도한다.
            if(!q.gate&&u&&q.hd-Math.abs(b)<.36)normal.bias=Math.sign(b*u);
            if(!q.gate&&v&&q.hw-Math.abs(a)<.36)normal.bias=-Math.sign(a*v);
          }
        }else if(q.r!=null){
          if(dx*dx+dz*dz>=(q.r+foot)**2)continue;
          if(normal){normal.x=dx;normal.z=dz;normal.round=!q.gate}
        }else if(q.rr!=null){
          const k=clamp((dx*q.dx+dz*q.dz)/q.ll,0,1);
          dx-=k*q.dx;dz-=k*q.dz;
          if(dx*dx+dz*dz>=q.rr*q.rr||bridge(x,z))continue;
          if(normal){normal.x=dx;normal.z=dz}
        }else{
          if(x<q.x0||x>q.x1||z<q.z0||z>q.z1||!inside(x,z,q.p)||bridge(x,z))continue;
          if(normal){
            let min=Infinity;
            for(let i=0,j=q.p.length-1;i<q.p.length;j=i++){
              const [px,pz]=q.p[j],a=q.p[i][0]-px,b=q.p[i][1]-pz;
              const k=clamp(((x-px)*a+(z-pz)*b)/(a*a+b*b||1),0,1);
              const u=px+k*a-x,v=pz+k*b-z;
              if(u*u+v*v<min){min=u*u+v*v;normal.x=u;normal.z=v}
            }
          }
        }
        return true;
      }
      return false;
    }
    // 빠른 탈것이 얇은 울타리를 건너뛰지 않도록 작은 걸음으로 나눠서 이동한다.
    function move(pos,dx,dz){
      const n=Math.ceil(Math.hypot(dx,dz)/stride);
      if(!n)return;
      dx/=n;dz/=n;
      const length=Math.hypot(dx,dz),normal={};
      for(let i=0;i<n;i++){
        const x=pos.x,z=pos.z;
        normal.round=false;normal.bias=0;
        if(!blocked(x+dx,z+dz,normal)){pos.x+=dx;pos.z+=dz;continue}
        const d=Math.hypot(normal.x,normal.z);
        if(d<1e-7)break;
        const nx=normal.x/d,nz=normal.z/d;
        let tangent=dz*nx-dx*nz;
        if(Math.abs(tangent)<length*.045){
          if(!(normal.round||normal.bias))break;
          tangent=(normal.bias||Math.sign(tangent)||1)*length*.74;
        }else if(normal.round||normal.bias)tangent=Math.sign(tangent)*Math.max(Math.abs(tangent),length*.72);
        const tx=x-nz*tangent,tz=z+nx*tangent;
        if(!blocked(tx,tz)){pos.x=tx;pos.z=tz}
        else if(!blocked(x+dx,z))pos.x+=dx;
        else if(!blocked(x,z+dz))pos.z+=dz;
        else break;
      }
    }
    // 小 효과가 풀리거나 지형이 바뀌어 발이 끼었을 때만 가까운 빈 바닥을 찾는다.
    function recover(pos){
      if(!blocked(pos.x,pos.z))return;
      for(let i=1;i<=26;i++)for(let j=0;j<24;j++){
        const angle=j*Math.PI/12,x=pos.x+i*.09*Math.cos(angle),z=pos.z+i*.09*Math.sin(angle);
        if(!blocked(x,z)){pos.x=x;pos.z=z;return}
      }
    }
    function clear(x,z,a,b){
      const count=Math.max(1,Math.ceil(Math.hypot(a-x,b-z)/stride));
      for(let i=1;i<=count;i++)if(blocked(x+(a-x)*i/count,z+(b-z)*i/count))return false;
      return true;
    }
    // 탭했을 때만 A*를 실행한다. 직선으로 갈 수 있으면 경로를 만들지 않는다.
    function plan(x,z,a,b,reach=0,guide=false){
      const direct=clear(x,z,a,b);
      if(direct)return [{x:a,z:b}];
      const distance=Math.hypot(x-a,z-b),targetSolid=blocked(a,b);
      // 건물 벽을 누르면 보이는 쪽 벽 앞에서 멈춘다.
      if(targetSolid&&!reach&&!guide){
        for(let t=stride;t<Math.min(distance,6);t+=stride){
          const u=a+(x-a)*t/distance,v=b+(z-b)*t/distance;
          if(blocked(u,v))continue;
          if(clear(x,z,u,v))return [{x:u,z:v}];
          break;
        }
      }
      const step=guide ? .76 : .46,limit=guide?365:Math.min(86,distance*2.5+18);
      const open=[],visited=new Map(),cache=new Map();
      function push(node){
        let i=open.length;
        while(i>0){
          const j=(i-1)>>1;
          if(open[j].f<=node.f)break;
          open[i]=open[j];i=j;
        }
        open[i]=node;
      }
      function pop(){
        const first=open[0],last=open.pop();
        if(open.length){
          let i=0;
          while(i*2+1<open.length){
            let j=i*2+1;
            if(j+1<open.length&&open[j+1].f<open[j].f)j++;
            if(open[j].f>=last.f)break;
            open[i]=open[j];i=j;
          }
          open[i]=last;
        }
        return first;
      }
      const free=(i,j)=>{
        const k=i+j*4096;
        if(!cache.has(k))cache.set(k,!blocked(x+i*step,z+j*step));
        return cache.get(k);
      };
      const start={i:0,j:0,x,z,g:0,f:0,key:0};
      push(start);visited.set(0,start);
      let best=start,dist=Math.hypot(x-a,z-b);
      for(let budget=guide?26000:4200;open.length&&budget--;){
        const p=pop();
        if(visited.get(p.key)!==p)continue;
        const d=Math.hypot(p.x-a,p.z-b);
        if(d<dist){best=p;dist=d}
        if(d<reach*.78){best=p;break}
        if(!targetSolid&&d<(guide?4:step*1.6)&&clear(p.x,p.z,a,b)){best={x:a,z:b,prev:p};break}
        if(targetSolid&&d<.52)break;
        for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
          if(!di&&!dj)continue;
          const i=p.i+di,j=p.j+dj,key=i+j*4096;
          const g=p.g+step*(di&&dj?Math.SQRT2:1);
          if(g>limit||g>=(visited.get(key)?.g??Infinity)||!free(i,j))continue;
          if(di&&dj&&(!free(i,p.j)||!free(p.i,j)))continue;
          const u=x+i*step,v=z+j*step;
          if(!clear(p.x,p.z,u,v))continue;
          const node={i,j,key,x:u,z:v,prev:p,g,f:g+1.07*Math.hypot(u-a,v-b)};
          visited.set(key,node);push(node);
        }
      }
      const path=[];
      for(let p=best;p.prev;p=p.prev)path.push(p);
      const simplified=[];
      while(path.length){
        let i=0;
        while(i<path.length-1&&!clear(x,z,path[i].x,path[i].z))i++;
        const next=path[i];
        if(!clear(x,z,next.x,next.z))break;
        x=next.x;z=next.z;simplified.push({x,z});path.length=i;
      }
      return simplified;
    }
    function steer(pos,goal,dt){
      const en=goal.ent;
      if(en){goal.x=en.x;goal.z=en.z}
      const {x,z}=goal,r=en?.r||0;
      const d=Math.hypot(pos.x-x,pos.z-z);
      if(d<=(r?r*.69:.14))return {arrived:true};
      goal.cooldown=(goal.cooldown||0)-dt;
      if(!goal.route||goal.version!==version||goal.small!==E.shrink||
          (goal.cooldown<0&&Math.hypot(goal.toX-x,goal.toZ-z)>.55)){
        goal.route=plan(pos.x,pos.z,x,z,r,goal.guide);goal.toX=x;goal.toZ=z;
        goal.cooldown=.3;goal.version=version;goal.small=E.shrink;
      }
      const path=goal.route;
      while(path.length){
        const dx=path[0].x-pos.x,dz=path[0].z-pos.z,len=Math.hypot(dx,dz);
        if(len>(path.length===1 ? .085 : .008))return {dx:dx/len,dz:dz/len,len};
        path.shift();
      }
      if(en&&d>r&&Math.hypot(goal.toX-x,goal.toZ-z)>.2){goal.route=null;return {dx:0,dz:0,len:0}}
      return {arrived:!!en&&d<=r};
    }
    return {blocked,move,plan,rebuild,clear,steer,recover};
  }
  window.WALK={create};
})();

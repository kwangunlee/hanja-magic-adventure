// 작은 생물의 눈높이에서 나무껍질과 다리, 더듬이, 뿔과 큰턱을 관찰한다.
(() => {
  const T=THREE,M=MODELS,{put,mat,geo}=M;
  Object.assign(LIFE_DATA.BUGS,{
    sawstag:{name:'톱사슴벌레',rare:3,desc:'수컷의 큰턱은 안쪽에 톱니가 줄지어 있어요.'},
    flatstag:{name:'넓적사슴벌레',rare:3,desc:'넓고 납작한 몸으로 나무껍질 틈에 숨어요.'}
  });
  const beetles=['beetle','stag','sawstag','flatstag'];
  // 머리는 +Z, 등은 +Y. 발은 세 쌍이 서로 엇갈려 디딘다.
  function specimen(id){
    const stag=id!=='beetle',root=new T.Group(),body=new T.Group(),legs=[],jaws=[];
    root.add(body);
    if(id==='flatstag')body.scale.set(1.24,.76,1);
    const dark='#221524',wing=id==='flatstag'?'#20232e':id==='sawstag'?'#86351f':stag?'#412634':'#823d21',bronze=stag?'#8c5941':'#b8672b';
    const sphere=geo('shell',()=>new T.SphereGeometry(1,24,16));
    function shell(p,col,x,y,z,w,h,d){
      return put(p,new T.Mesh(sphere,mat(col,{roughness:.23,metalness:.14})),[x,y,z],[w,h,d]);
    }
    const link=(p,c,a,b,r,end=r)=>{
      const v=new T.Vector3(...a),w=new T.Vector3(...b);
      const m=put(p,M.CYL(end,r,v.distanceTo(w),c,{roughness:.28}),v.clone().lerp(w,.5).toArray());
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());return m;
    };
    shell(body,dark,0,.32,-.31,.49,.295,.731);
    shell(body,wing,0,.38,.27,.473,.324,.412);
    shell(body,dark,0,.38,.64,stag ? .406:.318,.236,.281);
    for(const side of [-1,1]){
      shell(body,wing,.204*side,.389,-.432,.29,.285,.598);
      shell(body,bronze,.402*side,.431,-.44,.085,.17,.466);
      shell(body,'#141120',side*(stag ? .368:.29),.447,.709,.086,.079,.074);
      shell(body,'#fff8e2',side*(stag ? .411:.338),.49,.73,.021,.024,.019);
      link(body,dark,[.201*side,.38,.735],[.54*side,.403,.962],.023,.016);
      link(body,dark,[.54*side,.403,.962],[.613*side,.51,1.13],.016,.027);
      for(let i=0;i<3;i++){
        const leg=put(body,new T.Group(),[.32*side,.314,.433-i*.4]);
        legs.push({leg,offset:(side>0?1:0)+i});
        const a=(1-i)*.228;
        link(leg,dark,[0,0,0],[.29*side,.034,a],.069,.064);
        link(leg,dark,[.29*side,.034,a],[.464*side,-.25,a*1.81],.056,.034);
        link(leg,dark,[.464*side,-.25,a*1.81],[.583*side,-.288,a*2.18],.034,.014);
      }
      if(stag){
        const jaw=put(body,new T.Group(),[.18*side,.42,.77]);jaws.push({jaw,side});
        const pts=[[0,0,0],[side*.16,.012,.23],[side*.18,.034,.51],[side*.107,.043,.71],[-.061*side,.085,.83]];
        for(let i=1;i<pts.length;i++)link(jaw,wing,pts[i-1],pts[i],.124-.018*i,i===4 ? .012:.099-.013*i);
        if(id==='sawstag'){
          jaw.scale.set(.87,.85,1.32);
          for(let j=0;j<6;j++)link(jaw,bronze,[side*.15,.04,.22+.068*j],[side*.02,.047,.27+.068*j],.038,.004);
        }
        if(id==='flatstag')jaw.scale.set(1.17,1,.78);
        link(jaw,bronze,pts[1],[-.046*side,.024,.39],.08,.01);
        link(jaw,wing,pts[2],[.012*side,.05,.6],.072,.008);
      }else{
        link(body,wing,[0,.976,1.237],[.199*side,1.109,1.32],.086,.052);
        for(const k of [-1,1])link(body,wing,[.199*side,1.109,1.32],[(.22+k*.092)*side,1.235,1.428],.052,.014);
      }
    }
    if(!stag){
      link(body,wing,[0,.49,.763],[0,.727,1.052],.136,.095);
      link(body,wing,[0,.727,1.052],[0,.976,1.237],.101,.075);
      link(body,wing,[0,.565,.34],[0,.912,.67],.129,.047);
    }
    link(body,dark,[0,.657,-.04],[0,.684,-.64],.012);
    root.userData.scuttle=t=>{
      body.position.y=.012*Math.cos(t*2);
      for(const {leg,offset} of legs){const v=t+Math.PI*offset;leg.rotation.y=.18*Math.sin(v);leg.position.y=.314+.063*Math.max(0,Math.cos(v))}
      for(const {jaw,side} of jaws)jaw.rotation.y=side*.13*Math.sin(t*.44);
    };
    return root;
  }
  // 게임 월드와 도감에도 같은 표본을 쓴다.
  for(const id of beetles){
    const original=M.B['bug_'+id]||M.B.bug_stag;
    M.B['bug_'+id]=()=>{
      const m=original(),b=m.userData.body;b.clear();
      const o=specimen(id);o.scale.setScalar(.212);b.add(o);
      m.userData.scuttle=o.userData.scuttle;return m;
    };
  }
  // 표본에서도 날개 무늬를 확인할 수 있게 앞·뒤 날개의 윤곽과 시맥을 따로 그린다.
  const wingMats={};
  function wingMaterial(tiger){
    if(wingMats[tiger])return wingMats[tiger];
    const cv=document.createElement('canvas');cv.width=cv.height=512;
    const c=cv.getContext('2d'),ink='#302b3a';
    const spot=(x,y,w,h,angle,col)=>{
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
    };
    const tail=tiger?'L241 28 Q249 17 256 28 L263 101':'';
    for(const [path,fore] of [[`M18 227 C81 91 116 67 193 87 Q216 92 234 101 ${tail} Q350 90 357 250 Z`,false],
      ['M11 239 C81 331 342 481 444 473 Q505 473 463 351 Q435 270 359 226 Z',true]]){
      const shape=new Path2D(path),fill=c.createLinearGradient(0,250,460,250);
      fill.addColorStop(0,tiger?'#eeac41':'#d3c890');fill.addColorStop(.35,tiger?'#ffdb61':'#fffcee');fill.addColorStop(1,tiger?'#ffe195':'#d7e2ce');
      c.save();c.clip(shape);c.fillStyle=fill;c.fillRect(0,0,512,512);
      c.lineWidth=tiger?40:9;c.strokeStyle=ink;c.stroke(shape);
      for(let i=0;i<8;i++){
        c.beginPath();c.moveTo(20,234);c.quadraticCurveTo(193,fore?300:155,fore?498:420-i*48,fore?224+i*42:35);
        c.lineWidth=tiger?5:2;c.strokeStyle=tiger?ink:'#8b875c70';c.stroke();
      }
      if(tiger){
        for(let i=0;i<5;i++){
          const x=104+61*i;
          spot(x,fore?365+15*i:109,14,fore?92:57,.41,ink);
          if(!fore)spot(x+16,126,13,10,.2,i===1?'#ef6133':'#5bbaf3');
        }
      }else if(fore){
        spot(456,475,81,92,.9,ink);spot(328,345,29,22,-.14,ink);spot(249,275,18,24,.56,ink);
      }else spot(314,191,19,15,0,ink);
      c.restore();
    }
    const map=new T.CanvasTexture(cv);map.encoding=T.sRGBEncoding;
    return wingMats[tiger]=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.45,roughness:.77,color:'#e1e1df'});
  }
  for(const id of ['whitebf','tigerbf','dragonfly','ladybug','cicada']){
    const original=M.B['bug_'+id];
    M.B['bug_'+id]=()=>{
      const o=original(),u=o.userData,b=u.body,fly=!!u.flap,butter=id.endsWith('bf');
      const y=fly?.6:id==='ladybug'?.06:.1;
      if(butter){
        for(const wing of u.flap)b.remove(wing);
        u.flap=[];
      }
      for(const sign of [-1,1]){
        const line=(a,d,r=.005)=>{
          const f=new T.Vector3(...a),to=new T.Vector3(...d);
          const seg=put(b,M.CYL(r,r,f.distanceTo(to),'#29202e'),f.clone().lerp(to,.5).toArray());
          seg.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.sub(f).normalize());
        };
        if(butter){
          const hinge=put(b,new T.Group(),[0,y,0]),k=id==='tigerbf'?1.17:1;
          hinge.userData.side=sign;
          put(hinge,new T.Mesh(geo('veinWing',()=>new T.PlaneGeometry(.56,.6,8,8)),wingMaterial(id==='tigerbf')),[sign*.28*k,0,0],[sign*k,k,1],[-Math.PI/2,0,0]);
          u.flap.push(hinge);
          put(b,M.SPH(.025,'#16121c'),[sign*.035,y+.018,.174]);
          line([sign*.022,y+.02,.18],[sign*.094,y+.108,.29]);
          put(b,M.SPH(.012,'#201b29'),[sign*.094,y+.108,.29]);
        }
        for(let j=-1;j<=1;j++){
          const a=[.02*sign,y,.09+j*.062],k=[sign*.081,y+.016,.097+j*.099],foot=[sign*(fly?.112:.15),y-(fly?.093:y),.072+j*.127];
          line(a,k,.007);line(k,foot,.006);
        }
      }
      return o;
    };
  }
  const notes={
    beetle:'머리 위로 솟은 뿔이 끝에서 갈라져요. 수컷 장수풍뎅이예요.',
    stag:'머리 앞에 큰턱이 한 쌍 있어요. 수컷 사슴벌레예요.'
  };
  async function collect(id,fly,demo=false){
    if(!PLAY.habitats.naturalWidth)await PLAY.habitats.decode();
    const title=LIFE_DATA.BUGS[id].name;
    return PLAY.open({three:true,kind:'woodland',title,sub:demo?'무료 체험':'곤충 채집',cancel:false,action:'살짝 잡기'},({stage,btn,cv,listen,point,message,g,finish})=>{
      const {scene,group,cam,texture,material,flat,ball,cylinder,rod,shadow,ring,vec,project,backdrop,light}=stage;
      light('#ffe7bc','#d5efa9');
      const bg=backdrop(scene,false);bg.position.y=-1.24;bg.scale.set(1.51,1.46,1);
      const bark=texture(1024,512,(c,w,h)=>{
        c.fillStyle='#603623';c.fillRect(0,0,w,h);
        for(let i=0;i<4500;i++){
          const x=i*701%w,y=i*137%h;
          c.strokeStyle=['#26152669','#eca45850','#91462393','#ffaa6b42','#46202476'][i%5];
          c.lineWidth=i%9+1;c.beginPath();c.moveTo(x,y);c.lineTo(x+i%14-5,y+22);c.lineTo(x+i%13-6,y+50+i%107);c.stroke();
        }
      });
      const trunk=cylinder(scene,material('white',{map:bark,bumpMap:bark,bumpScale:.117}),0,-1.68,0,1.17,13);
      trunk.rotation.z=Math.PI/2;
      for(let i=0;i<42;i++){
        const x=i*37%93/10-4.7;
        if(Math.abs(x)<2.42)continue;
        const o=ball(scene,['#40792d','#8db53e','#c6d44d'][i%3],x,-.61,i%7*.24-.9,.156,.25+i%5*.065,.071);
        o.rotation.z=Math.sin(i)*1.18;
      }
      const macro=beetles.includes(id),bug=macro?specimen(id):M.build('bug_'+id,{plain:true});
      scene.add(bug);if(bug.userData.blob)bug.userData.blob.visible=false;
      bug.scale.setScalar(macro ? .94:fly?2.15:3.2);
      const shade=shadow(scene,0,-.498,0,2.3,.74);
      const dust=[];
      for(let i=0;i<29;i++)dust.push(ball(scene,flat('#fff9ae',{transparent:true,opacity:.69}),i*11%9-4,0,i%4-2,.009+i%3*.009));
      const net=group(scene);
      ring(net,'#ffe1a5',0,0,0,1.32,.052);
      rod(net,'#863914',[1,-.86,0],[3.12,-3.1,0],.102);
      const weave=flat('#f0fbff',{transparent:true,opacity:.41,depthWrite:false});
      for(let i=-5;i<=5;i++){
        const x=i*.218,y=Math.sqrt(1.32**2-x*x);
        rod(net,weave,[x,-y,0],[x,y,0],.011);rod(net,weave,[-y,x,0],[y,x,0],.011);
      }
      const {clamp,ease}=PLAY;
      const sap=group(scene);
      const resin=stage.material('#ffa521',{roughness:.13,emissive:'#ad3a00'});
      for(const k of [-1,0,1])ball(sap,resin,k*.149,.03,0,.127,k ? .1:.19,.14);
      const beacon=ring(sap,flat('#ffe982'),0,.06,0,.41,.026);
      beacon.rotation.x=-1.24;
      const rim=ring(scene,flat('#fff5aa',{depthTest:false,transparent:true}),0,0,0,1.12,.029);
      rim.renderOrder=5;
      // 꽃잎 세 장이 차면 그물을 덮는다. 잠깐 놓쳐도 이미 얻은 꽃잎은 남는다.
      cv.insertAdjacentHTML('afterend','<div class="petalMeter" hidden><i></i><i></i><i></i></div>');
      const meter=cv.parentElement.querySelector('.petalMeter');
      const stag=id.endsWith('stag');
      let state=macro?'lure':'track',age=0,px=-1.82,py=-.51,dropX=0,reach=0;
      let active=null,hand=null,lastX=px,progress=0,stars=0,assist=false,walking=0,heading=1;
      const change=s=>{cv.dataset.state=state=s;age=0};
      change(state);
      function instructions(){
        if(state==='lure')message('나무를 톡 눌러 수액을 놓아요.','수액 놓기');
        if(state==='track')message('곤충을 따라 원을 끌어 봐요!','함께 잡기');
      }
      instructions();
      function begin(pos){
        if(state==='lure'){
          dropX=pos?clamp((pos[0]-500)/122,-1.28,1.7):.65;
          lastX=px;reach=.91+Math.abs(dropX-px)*.23;change('sniff');
          message(stag?'더듬이를 쫑긋! 수액을 찾았어요.':'뿔을 들고 성큼성큼 다가와요.','기다려요');
          g.AU.play('water');
        }else if(state==='track'){
          assist=!pos;hand=pos||null;
          if(assist)message('같이 따라가요!','잡는 중',true);
        }
      }
      listen(cv,'pointerdown',e=>{
        if(active!==null)return;
        e.preventDefault();active=e.pointerId;cv.setPointerCapture(active);begin(point(e));
      });
      listen(cv,'pointermove',e=>{if(e.pointerId===active&&state==='track')hand=point(e)});
      const release=()=>{active=null};
      for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(cv,ev,release);
      btn.onclick=()=>begin();
      return {
        reset:release,
        key(k,down){if(down&&['Space','Enter'].includes(k))begin()},
        frame(dt,t){
          age+=dt;
          const prev=px;
          cam.position.set(.86*Math.sin(t*.55),2.61,5.45);cam.lookAt(0,.025,0);cam.updateMatrixWorld();
          if(state==='lure')px=-1.78+.31*Math.sin(t*2.25);
          if(state==='sniff'){
            const k=ease(clamp(age/reach));
            px=lastX+(dropX-lastX)*k;
            if(k===1){change('track');instructions();g.AU.play('buff')}
          }
          if(state==='track'){
            const motion=stag?Math.sin(age*2.13)*.96+Math.sin(age*4.26)*.26:
              macro?Math.sin(age*1.85)*1.46:Math.sin(age*1.64)*1.94;
            px=dropX*Math.exp(-age*.84)+motion;
            py=fly?-.94+.25*Math.sin(age*3):-.514;
          }
          if(Math.abs(px-prev)>.002)heading+=((px>prev?1:-1)-heading)*(1-Math.exp(-dt*6));
          walking+=Math.min(dt*13,Math.abs(px-prev)*9+dt*1.75);
          bug.position.set(px,py,0);
          bug.rotation.y=heading*(stag ? .62:1.19)+.09*Math.sin(t*4);
          bug.rotation.x=macro&&state==='sniff'?-.19*Math.sin(age/reach*Math.PI):0;
          if(macro)bug.userData.scuttle(walking);else M.tick(bug,t,true,{dt});
          shade.position.x=px;
          sap.visible=state==='sniff'||state==='lure';
          sap.position.set(dropX,-.474,.1);sap.scale.setScalar(state==='lure' ? .65+.16*Math.cos(t*4):1);
          sap.children.slice(0,3).forEach(b=>b.visible=state==='sniff');
          beacon.scale.setScalar(1.5+.19*Math.sin(t*5));
          dust.forEach((o,i)=>o.position.y=(t*.34+i*.727)%4-1.2);
          const center=vec(px,fly?py+1.35:py+.38,0);
          rim.visible=state==='track';net.visible=state==='scoop';
          if(state==='track'){
            const [x,y]=project(center);
            meter.hidden=false;
            if(assist)hand=[x,y];
            const [u,v]=hand||[500,281];
            const dist=Math.hypot(u-x,v-y);
            const near=hand&&dist<(window.SKY?.weekday().ch==='木'?194:158);
            // 원근 카메라에서 터치한 지점을 곤충과 같은 깊이에 투영한다.
            const p=vec(u/500-1,1-v/270,center.clone().project(cam).z).unproject(cam);
            rim.position.copy(p);rim.quaternion.copy(cam.quaternion);
            rim.material.color.set(near?'#85ffbf':'#fff4ab');
            if(near)progress+=dt*(assist?1.53:2.17);
            if(Math.floor(progress)>stars){
              stars++;meter.children[stars-1].classList.add('earned');g.AU.play('stroke',stars);
              if(stars===3){
                change('scoop');btn.disabled=true;message('살포시, 잡았다!','성공!');
                g.AU.play('crit');g.FX.burst(innerWidth/2,innerHeight/2,'#ffe26c');
              }
            }
          }
          if(state==='scoop'){
            const k=ease(clamp(age/.42));
            net.position.set(px+4*(1-k),center.y+.27+2*(1-k),1.16);net.rotation.x=-.41*k;
            if(age>.91)finish(true);
          }
        }
      };
    });
  }
  async function inspect(id){
    if(!PLAY.habitats.naturalWidth)await PLAY.habitats.decode();
    const info=LIFE_DATA.BUGS[id];
    return PLAY.open({three:true,kind:'woodland studyBug',title:info.name,sub:'손으로 돌려 관찰해요',action:'위에서'},({stage,btn,cv,listen,message,point})=>{
      const {scene,cam,group,shadow,backdrop,light,cylinder,ring}=stage;
      light('#fff2dc','#c6ede3');
      const bg=backdrop(scene,false);bg.position.y=-1.4;bg.scale.set(1.8,2,1);
      const g=group(scene),macro=beetles.includes(id),bug=macro?specimen(id):M.build('bug_'+id,{plain:true});
      g.add(bug);if(bug.userData.blob)bug.userData.blob.visible=false;
      const box=new T.Box3().setFromObject(bug),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
      const scale=Math.min(3.25/Math.max(size.x,size.z),1.82/size.y);
      bug.position.copy(center).multiplyScalar(-scale);bug.scale.multiplyScalar(scale);
      const y=-size.y*scale/2-.033;
      const stand=group(scene);
      cylinder(stand,'#bf844b',0,y-.2,0,2.12,.34);
      cylinder(stand,'#ffe0a2',0,y-.028,0,2.11,.05);
      for(const r of [1.76,1.9])ring(stand,'#d39452',0,y+.004,0,r,.012).rotation.x=Math.PI/2;
      shadow(stand,0,y+.01,0,3.37,2.71);
      let angle=.78,up=false,tilt=.48,drag=null,speed=.34;
      const prompt=()=>message(notes[id]||info.desc,up?'옆에서':'위에서');
      function flip(){up=!up;prompt()}
      btn.onclick=flip;prompt();
      listen(cv,'pointerdown',e=>{drag={id:e.pointerId,x:point(e)[0],a:angle};cv.setPointerCapture(e.pointerId);speed=0});
      listen(cv,'pointermove',e=>{if(drag?.id===e.pointerId)angle=drag.a+(point(e)[0]-drag.x)*.011});
      const reset=()=>{drag=null};
      for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(cv,ev,reset);
      return {reset,key(k,down){
        if(!down)return;
        if(k==='ArrowLeft'||k==='ArrowRight'){angle+=k==='ArrowRight'?.51:-.51;speed=0}else flip();
      },frame(dt,t){
        angle+=speed*dt;g.rotation.y=angle;
        tilt+=((up?1.33:.48)-tilt)*(1-Math.exp(-dt*6));
        stand.rotation.x=g.rotation.x=tilt-.48;
        cam.position.set(0,2.68,5.21);cam.lookAt(0,0,0);
        if(macro)bug.userData.scuttle(t*1.74);
        else{
          M.tick(bug,t,false,{dt});
          bug.userData.flap?.forEach(wing=>wing.rotation.z=wing.userData.side*(.23+.16*Math.sin(3*t)));
        }
      }};
    });
  }
  PLAY.inspectBug=inspect; PLAY.bug=collect;PLAY.bugNotes=notes;
})();

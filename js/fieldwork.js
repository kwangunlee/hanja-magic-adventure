// 작은 생물의 눈높이에서 나무껍질과 다리, 더듬이, 뿔과 큰턱을 관찰한다.
(() => {
  const T=THREE,M=MODELS,{put,mat,geo}=M;
  const {specimen,beetles}=PLAY;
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
  const notes=Object.fromEntries(beetles.map(id=>[id,LIFE_DATA.BUGS[id].desc]));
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
      const stag=id.includes('stag');
      let state=macro?'lure':'track',age=0,px=-1.82,py=-.51,dropX=0,reach=0;
      let active=null,hand=null,lastX=px,progress=0,stars=0,walking=0,heading=1;
      let centered=false,tapAt=-1,flash=0;
      const species=id.split('_')[0];
      const rhythms={beetle:[1.92,1.52],stag:[2.19,1.6],flatstag:[1.55,1.79],sawstag:[2.36,1.74]};
      const [speed,range]=rhythms[species]||[1.64,1.94];
      const change=s=>{cv.dataset.state=state=s;age=0};
      change(state);
      function instructions(){
        if(state==='lure')message('나무를 톡 눌러 수액을 놓아요.','수액 놓기');
        if(state==='track')message('곤충을 따라 끌거나 초록 원일 때 눌러요.','기다려요');
      }
      instructions();
      function begin(pos){
        if(state==='lure'){
          dropX=pos?clamp((pos[0]-500)/122,-1.28,1.7):.65;
          lastX=px;reach=.91+Math.abs(dropX-px)*.23;change('sniff');
          message(stag||id==='beetle_f'?'더듬이를 쫑긋! 수액을 찾았어요.':'뿔을 들고 성큼성큼 다가와요.','기다려요');
          g.AU.play('water');
        }else if(state==='track'){
          if(pos)hand=pos;
          else if(centered&&age-tapAt>.48){
            tapAt=age;progress=Math.min(3,stars+1);
          }else if(!centered)flash=.6;
        }
      }
      listen(cv,'pointerdown',e=>{
        if(active!==null)return;
        e.preventDefault();active=e.pointerId;cv.setPointerCapture(active);begin(point(e));
      });
      listen(cv,'pointermove',e=>{if(e.pointerId===active&&state==='track')hand=point(e)});
      const release=()=>{active=null;hand=null};
      for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(cv,ev,release);
      btn.onclick=()=>begin();
      return {
        reset:release,
        key(k,down){if(down&&['Space','Enter'].includes(k))begin()},
        frame(dt,t){
          age+=dt;
          const prev=px;
          cam.position.set(.46*Math.sin(t*.55),macro?3.61:2.61,macro?4.98:5.45);cam.lookAt(0,.025,0);cam.updateMatrixWorld();
          if(state==='lure')px=-1.78+.31*Math.sin(t*2.25);
          if(state==='sniff'){
            const k=ease(clamp(age/reach));
            px=lastX+(dropX-lastX)*k;
            if(k===1){change('track');instructions();g.AU.play('buff')}
          }
          if(state==='track'){
            const phase=age*speed*(id.endsWith('_f')?.92:1);
            const motion=Math.sin(phase)*range+(stag?.28*Math.sin(phase*2):.17*Math.sin(phase*3));
            px=dropX*Math.exp(-age*.84)+motion;
            py=fly?-.94+.25*Math.sin(age*3):-.514;
          }
          if(Math.abs(px-prev)>.002)heading+=((px>prev?1:-1)-heading)*(1-Math.exp(-dt*6));
          walking+=Math.min(dt*13,Math.abs(px-prev)*9+dt*1.75);
          bug.position.set(px,py,0);
          bug.rotation.y=heading*(stag ? .99:1.19)+.09*Math.sin(t*4);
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
            const [u,v]=hand||[500,281];
            const dist=Math.hypot(u-x,v-y);
            const radius=(window.SKY?.weekday().ch==='木'?146:g.S.diff==='easy'?124:106);
            centered=dist<radius;
            const near=hand&&centered;
            flash=Math.max(0,flash-dt);
            btn.disabled=age-tapAt<.48;
            if(hand)message(near?'좋아요! 계속 따라가요.':'초록색이 되도록 원을 옮겨요.','따라가기',!!near);
            else if(flash>0&&!centered)message('살짝 빗나갔어요. 원이 초록색이 될 때!','기다려요');
            else if(centered&&!btn.disabled)message('지금! 잎사귀를 모아요.','잡기!',true);
            else message('곤충을 따라 끌거나 초록 원일 때 눌러요.','기다려요');
            // 원근 카메라에서 터치한 지점을 곤충과 같은 깊이에 투영한다.
            const p=vec(u/500-1,1-v/270,center.clone().project(cam).z).unproject(cam);
            rim.position.copy(p);rim.quaternion.copy(cam.quaternion);
            rim.material.color.set(centered?'#4bff9a':'#fff4ab');
            rim.scale.setScalar((radius/135)*(centered?1+.044*Math.sin(t*8):1));
            if(near)progress+=dt*1.72;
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
  async function inspect(first){
    let id=first;
    while(id)id=await inspectOne(id);
  }
  async function inspectOne(id){
    if(!PLAY.habitats.naturalWidth)await PLAY.habitats.decode();
    const info=LIFE_DATA.BUGS[id];
    const other=id.endsWith('_f')?id.slice(0,-2):id+'_f';
    const compare=beetles.includes(id)&&GAME_API.S.flags['oak_'+other];
    const controls=compare?'<button data-pair>'+(other.endsWith('_f')?'암컷':'수컷')+' 보기</button>':'';
    return PLAY.open({three:true,kind:'woodland studyBug',title:info.name,sub:'손으로 돌려 관찰해요',action:'위에서',controls},({stage,btn,cv,listen,message,point,finish,find})=>{
      if(compare)find('[data-pair]').onclick=()=>finish(other);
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
      let angle=.66,up=false,tilt=.74,drag=null,speed=.27;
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
        tilt+=((up?1.53:.73)-tilt)*(1-Math.exp(-dt*6));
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

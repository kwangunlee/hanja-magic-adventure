// 3D 전투 카메라와 매 프레임 같은 좌표로 투영한다. 도감에서도 같은 궤적을 재생한다.
(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const {sin,cos,PI}=Math, tau=PI*2;
  const sat=x=>Math.min(1,Math.max(0,x));
  const ease=x=>sat(x)**2*(3-2*sat(x));
  const rand=i=>{const n=sin(17.218*i+53.7)*4158.67;return n-Math.floor(n)};
  const inks={
    blaze:['#b91b1e','#ff6120','#ffdb4b'],vent:['#772644','#ff4d1c','#ffd64a'],fireline:['#ba2315','#ff8533','#ffef95'],
    wave:['#124eb3','#00bfff','#92fff5'],spring:['#007b91','#28d8bf','#cdffef'],rain:['#2744c6','#57adff','#d9ffff'],
    gale:['#006977','#3edabb','#cbfff0'],feather:['#216692','#80e5e6','#eefff4'],storm:['#5321a9','#b06cff','#fff492'],
    beam:['#d86824','#ffb830','#fffccc'],moon:['#5136b5','#9b9bff','#ccffff'],nova:['#335ec6','#5de2ff','#ffffff'],
    ridge:['#703e42','#d58a4c','#ffcf83'],wall:['#713539','#dd8e36','#ffe783'],crystal:['#7d508e','#ff9e50','#ffe5a7'],
    blades:['#6f3655','#ffc473','#fff9dd'],grove:['#22612e','#50ce64','#ebff80'],blossom:['#b1286b','#ff8baf','#fff4d2'],
    scroll:['#231c49','#68cbd9','#fff7c8'],ring:['#9c3657','#ff9861','#ffee98'],ribbon:['#a02780','#ff739c','#ffffb3'],star:['#5032a2','#a980ff','#fff7bc']
  };
  const basic={火:'blaze',水:'wave',雷:'storm',風:'gale',木:'grove',金:'blades',土:'ridge',日:'beam',白:'nova',光:'nova'};
  function single(ch) {
    const h=DATA.HANJA[ch];return {...h,shape:basic[h.el]||'scroll'};
  }
  function size(cv,w,h){
    const scale=Math.min(2,devicePixelRatio||1,Math.sqrt(1500000/(w*h)));
    if(cv.width!==Math.round(w*scale)||cv.height!==Math.round(h*scale)){
      cv.width=Math.max(1,Math.round(w*scale));cv.height=Math.max(1,Math.round(h*scale));
    }
    const c=cv.getContext('2d');c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);
    return c;
  }
  function render(c,h,ch,from,to,r,k,book){
    const strong=!!h.key,kind=h.shape,[dark,mid,lit]=inks[kind],white='#fffef4';
    const seed=ch.charCodeAt(0)*3+ch.charCodeAt(ch.length-1)*13;
    const v=rand(seed), count='一二三四五六七八九十'.indexOf(ch[0])+1;
    const t=ease((k-.08)/.56),end=sat((k-.64)/.36),life=1-ease((k-.77)/.23);
    const dx=to.x-from.x,dy=to.y-from.y;
    const dist=Math.max(.1,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx);
    const unit=Math.min(r,dist*.39), len=dist/unit;
    if(!(unit>0))return;
    c.save();
    c.translate(from.x,from.y);c.rotate(angle);c.scale(unit,unit);
    const dot=(x,y,w,col,b=w,a=0)=>{
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.abs(w),Math.abs(b),a,0,tau);c.fill();
    };
    const glow=(x,y,w,col)=>{
      if(w<=0)return;
      const g=c.createRadialGradient(x,y,0,x,y,w);
      g.addColorStop(0,col+'ca');g.addColorStop(.4,col+'61');g.addColorStop(1,col+'00');dot(x,y,w,g);
    };
    const stroke=(col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke()};
    const fill=col=>{c.fillStyle=col;c.fill()};
    const poly=(p,col,outline)=>{
      c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();fill(col);if(outline)stroke(outline,.016);
    };
    const line=(p,col,w)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));stroke(col,w)};
    const arc=(x,y,r,a,b,color,w)=>{c.beginPath();c.arc(x,y,r,a,b);stroke(color,w)};
    const sparkle=(x,y,a,col)=>{
      poly([[x-a,y],[x-a*.17,y-a*.17],[x,y-a*1.47],[x+a*.18,y-a*.18],[x+a,y],[x+a*.17,y+a*.17],[x,y+a*1.47],[x-a*.17,y+a*.17]],col);
    };
    const flame=(x,y,w,l,a,phase)=>{
      c.save();c.translate(x,y);c.rotate(a);
      for(let j=0;j<4;j++){
        const s=w*(1-j*.21),b=sin(phase+j*.7)*s,h=l*(1-j*.15);
        c.beginPath();c.moveTo(0,s*.66);
        c.bezierCurveTo(-s*1.3,s*.42,-s,-h*.38,-s*.6,-h*.67);
        c.quadraticCurveTo(-s*.4,-h*.38,-s*.21,-h*.44);
        c.bezierCurveTo(-s*.13,-h*.69,b,-h*.82,b*.7,-h);
        c.bezierCurveTo(b*.1+s*.8,-h*.67,s*.28,-h*.5,s*.61,-h*.33);
        c.lineTo(s*.85,-h*.5);c.quadraticCurveTo(1.23*s,s*.55,0,s*.66);
        fill([dark,mid,lit,white][j]);
      }
      c.restore();
    };
    c.lineJoin='round';c.lineCap='round';
    const scale=strong?.91+.09*v:.61;
    // 첫 붓자리에서 두 글자가 결합하며 인장이 열린다.
    const sigil=(1-ease((k-.32)/.38))*ease(k/.09);
    if(sigil>0){
      c.save();c.globalAlpha=sigil;c.rotate(-angle);
      const radius=(.44+.27*t)*scale;
      glow(0,0,1.45*scale,mid);
      arc(0,0,radius,0,tau,lit,.038);
      for(let i=0;i<8;i++){
        const a=i*tau/8+k*2;
        arc(0,0,radius+.074,a,a+.55,white,.021);
      }
      dot(0,0,radius*.91,dark+'dd');
      c.font='900 '+(strong?.36:.45)+'px "Noto Serif KR",serif';
      c.fillStyle=white;c.textAlign='center';c.textBaseline='middle';c.fillText(ch,0,.022);
      c.restore();
    }
    const x=t*len, arcY=-(.13+.19*v)*sin(t*PI);
    c.save();c.globalAlpha=life*ease(k/.16);c.translate(x,arcY);
    c.scale(scale,scale);const back=Math.min(x/scale,4.4);
    glow(0,0,1.42,mid);
    if(kind==='blaze'){
      // 火는 손바닥 크기 불씨, 火力은 속도에 따라 길어지는 불기둥.
      if(strong){
        for(let j=0;j<3;j++){
          const w=(.62-j*.15)*(1+.23*sin(12*k));
          const track=side=>Array.from({length:38},(_,i)=>{
            const u=i/37;
            return [-u*back,side*w*(1-u)**.68*(.86+.16*sin(u*17-k*26))+.13*u*sin(15*u-24*k+j)];
          });
          poly([...track(1),...track(-1).reverse()],[dark,mid,lit][j]);
        }
        for(let i=0;i<18;i++){
          const u=rand(i+seed),l=.53+rand(i)*.72;
          flame(-back*u,(i%2?1:-1)*(.42+.16*sin(i+k*22))*(1-u),.19*(1-u*.55),l,-1.2-(i%2)*.63,k*35+i);
        }
        for(let j=0;j<3;j++)arc(-.2,0,.76+.11*j,-.83+j*.1,.73-j*.1,[lit,white,mid][j],.04);
      }
      flame(0,0,.66,strong?2.2:1.28,-PI/2,k*23);
      dot(.11,0,.34,white,.25);
    }else if(kind==='wave'&&strong){
      // 파도의 안쪽 빈 공간, 말려 올라가는 흰 물마루와 포말을 분리한다.
      c.save();c.rotate(-angle);c.translate(-.2,.14);
      const swell=.68+.34*sin(PI*t*.92)+end*.36;c.scale(swell,swell);
      const wave=(off,s)=>{
        c.save();c.translate(-off,.13*off);c.scale(s,s);
        const g=c.createLinearGradient(0,-1.6,0,.85);
        [white,lit,mid,dark].forEach((a,i)=>g.addColorStop([0,.25,.58,1][i],a));
        c.beginPath();c.moveTo(-3,.58);c.bezierCurveTo(-1.55,.53,-1.7,-1.16,-.47,-1.48);
        c.bezierCurveTo(.35,-1.7,1.03,-1.16,.82,-.45);
        c.bezierCurveTo(.52,-1.07,-.32,-.67,-.09,-.07);
        c.quadraticCurveTo(.13,.49,1.13,.44);
        c.quadraticCurveTo(-.6,1.03,-3,.58);fill(g);stroke('#bdf9ff',.023);
        for(let j=0;j<6;j++){
          c.beginPath();c.moveTo(-2.58+j*.23,.64);c.bezierCurveTo(-1.24,.39,-1.48+j*.15,-1.2+j*.09,-.41+j*.046,-1.32+j*.081);
          stroke(j%2?'#207ce0':'#adffff',j%2?.027:.042);
        }
        for(let i=0;i<30;i++){
          const a=-2.65+i*.084;
          const X=-.03+.92*cos(a),Y=-.52+.94*sin(a);
          dot(X,Y,.12+.07*sin(i+k*17),i%2?white:'#c6fcff');
          const d=.16+.39*rand(i);
          dot(X+d*cos(a)+k*.14,Y+d*sin(a),.016+rand(i+1)*.035,white);
        }
        for(let j=0;j<15;j++)dot(-1.68+.17*j,.54+.09*sin(j+k*20),.109,white,.053);
        c.restore();
      };
      wave(1.27,.62);wave(0,1);c.restore();
    }else if(['vent','fireline','ridge','wall','crystal'].includes(kind)){
      c.rotate(-angle);
      const lava=kind==='vent'||kind==='fireline';
      for(let i=-3;i<=3;i++){
        const f=ease((k-.19-Math.abs(i)*.064)/.22);
        const height=(.98+.85*rand(i+seed))*(kind==='vent'?1-.19*Math.abs(i):1)*f;
        const u=i*.32,y=.7-height,lean=i*.093;
        if(kind==='fireline'){
          flame(u,.42,.28,height*.86,lean-.22,k*23+i);continue;
        }
        const top=u+lean;
        if(kind==='wall'){
          for(let a=0;a<4;a++) {
            const l=y+height*a/4;
            poly([[u-.17,l],[u+.17,l],[u+.17,l+height*.24],[u-.17,l+height*.24]],a%2?dark:mid,lit);
          }
        }else{
          poly([[u-.34,.66],[top-.14,y+.27],[top,y],[top+.21,y+.21],[u+.27,.66]],dark,lit);
          poly([[u-.34,.66],[top-.14,y+.27],[top,y],[u-.02,.55]],mid);
          poly([[top-.14,y+.27],[top,y],[top+.21,y+.21],[top+.05,y+.34]],lit);
        }
        if(lava)flame(top,y+.09,.17,(.62+rand(i)*.8)*f,lean,k*22+i);
      }
      if(lava)for(let i=0;i<19;i++){
        const age=(rand(i)+k*1.8)%1;
        dot((rand(i+1)-.5)*age*3,-.6-4.3*age*(1-age),.05+rand(i)*.04,lit);
      }
    }else if(kind==='gale'){
      c.rotate(-angle);const H=strong?2.45:1.79;
      for(let i=0;i<10;i++){
        const u=i/9,y=.76-u*H,W=(.19+.97*u)*(.93+.13*sin(k*21+u*4)),a=k*16+i*.84;
        const off=.2*sin(u*4+k*6);
        dot(off,y,W,mid+'33',W*.21);
        c.beginPath();c.ellipse(off,y,W,W*.24,-.17,a,a+4.24);
        stroke(dark,.108);stroke(i%3?lit:white,.066);
        const j=a+2;
        dot(off+W*1.31*cos(j),y-.32*sin(j),.118,i%2?'#e2ff85':white,.041,j);
      }
    }else if(kind==='storm'){
      for(let j=0;j<3;j++){
        const pts=Array.from({length:16},(_,i)=>{
          const u=i/15,q=rand(Math.floor(k*13)*101+i+j*61);
          return [j?(j===1?1:-1)*.92*(1-u)+(.5-q)*.43:-back*(1-u),j?-2.39*(1-u)+(q-.5)*.28:(q-.5)*.6*sin(u*PI)];
        });
        line(pts,dark,.18);line(pts,mid,.108);line(pts,white,.05);
        for(const i of [4,9]){
          const [a,b]=pts[i];line([[a,b],[a+.3,b-.33],[a+.36,b-.21],[a+.72,b-.52]],lit,.024);
        }
      }
      sparkle(0,0,.58,white);
    }else if(kind==='grove'||kind==='blossom'){
      c.rotate(-angle);
      for(let j=-2;j<=2;j++){
        const size=(1.3+rand(j+seed)*.66)*(.64+.36*t),a=j*.39+.13*sin(8*k+j);
        c.save();c.translate(0,.67);c.rotate(a);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.23,-size*.52,0,-size);stroke(dark,.082);stroke(mid,.041);
        for(let i=0;i<6;i++)dot((i%2?1:-1)*.14-.09,-size*(.22+i*.12),.21,i%2?mid:lit,.074,i%2?-.64:.64);
        if(kind==='blossom'){
          for(let i=0;i<5;i++){const r=tau*i/5+k;dot(.16*cos(r),-size+.16*sin(r),.17,i%2?lit:mid,.1,r)}
          dot(0,-size,.084,'#ffd764');
        }
        c.restore();
      }
    }else if(kind==='beam'||kind==='nova'||kind==='moon'||kind==='star'){
      const n=count||Math.floor(6+v*6);
      if(kind==='beam'||kind==='nova'){
        for(const [w,col] of [[.22,mid],[.083,white]])line([[-back,0],[0,0]],col,w);
        for(let i=0;i<12;i++){
          const a=i*PI/6+k*2, l=i%2?.83:1.23;
          poly([[0,0],[l*cos(a),l*sin(a)],[.5*cos(a+.18),.5*sin(a+.18)]],i%2?mid:lit);
        }
        dot(0,0,.44,white);
      }else if(kind==='moon'){
        c.save();c.rotate(k*3);
        c.beginPath();c.arc(0,0,.95,-1.33,1.33,true);
        c.bezierCurveTo(-.74,.63,-.73,-.63,.227,-.923);fill(lit);stroke(white,.04);
        c.restore();
      }
      const points=[];
      for(let i=0;i<n;i++){
        const a=i*tau/n+k*2,v=kind==='star'?.89:1.03;
        const p=[v*cos(a),v*sin(a)];points.push(p);sparkle(...p,.145,white);
      }
      if(kind==='star'){line(points.concat([points[0]]),lit,.028);sparkle(0,0,.63,white)}
    }else if(kind==='blades'||kind==='scroll'){
      for(let i=0;i<(strong?3:1);i++){
        c.save();c.rotate(k*5+i*2.1);
        c.beginPath();c.moveTo(-1.33,.34);c.bezierCurveTo(-1,-.83,.74,-1.67,1.23,-.29);
        c.bezierCurveTo(.47,-.99,-.46,-.4,-1.33,.34);
        fill(i===1?mid:dark);stroke(lit,.055);
        arc(0,0,1.11,-2.84,-.72,white,.034);
        c.restore();
      }
    }else if(kind==='ring'){
      const n=count||5;
      for(let i=0;i<n;i++)arc(0,0,.27+i/n*.92,k*5+i,k*5+i+5.3,i%2?lit:white,.047);
      sparkle(0,0,.46,lit);
    }else{
      for(let i=0;i<(strong?4:2);i++){
        const pts=Array.from({length:27},(_,j)=>[-j*back/26,.49*sin(k*14+j*.21+i*1.8)*sin(j*.11)]);
        line(pts,i%2?lit:mid,.12);line(pts,white,.022);
      }
      if(kind==='feather'){
        for(let i=0;i<9;i++)dot(-i*.21,.38*sin(i+k*13),.29,lit,.068,-.55);
      }else if(kind==='ribbon'){
        for(let j=0;j<2;j++)dot(0,0,.61,j?white:lit,.19,j?.81:-.81);
      }else{
        dot(0,-.12,.4,mid,.58,-.59);dot(.09,-.19,.26,lit,.38,-.59);dot(.15,-.23,.12,white);
      }
    }
    c.restore();
    // 잔광은 낱말마다 고정된 방향으로 흩어지고, 파편은 포물선을 그린다.
    if(k>.14){
      c.globalAlpha=life*ease(k/.23);
      for(let i=0;i<(strong?39:14);i++){
        const u=(k*1.45+rand(seed+i))%1,a=rand(seed-i)*tau;
        const z=(strong?1.38:.83)*u,trail=Math.min(x,3)*u;
        const px=x-trail+cos(a)*z,py=arcY+sin(a)*z+(kind==='blaze'?-1:.3)*u*u;
        const w=(.02+rand(i)*.055)*(1-u);
        if(i%5)dot(px,py,w,i%2?lit:mid,w*1.85,a);
        else sparkle(px,py,w*2,white);
      }
    }
    if(end>0){
      c.translate(len,0);
      c.globalAlpha=1-end;glow(0,0,scale*1.58,lit);
      for(let i=0;i<(strong?30:14);i++){
        const a=tau*rand(seed+i),s=scale*(1.35+rand(i+42))*end;
        const x=cos(a)*s,y=sin(a)*s+end*end*.77;
        line([[x*.83,y*.79],[x,y]],i%2?lit:mid,.047);
        if(i%3===0)sparkle(x,y,.14*(1-end),white);
      }
      arc(0,0,.14+scale*1.69*end,0,tau,lit,.08*(1-end));
    }
    c.restore();
  }
  function preview(canvas,h) {
    let frame=0,start=performance.now();
    const stop=()=>{cancelAnimationFrame(frame);canvas.width=1;canvas.height=1};
    function step(now){
      if(!canvas.isConnected)return;
      const w=canvas.clientWidth,y=canvas.clientHeight;
      if(!w||!y)return;
      const c=size(canvas,w,y),age=(now-start)/1700;
      // 충돌 후 빈 화면이 되면 인장부터 살짝 다시 펼쳐 대표 장면에 멈춘다.
      const t=reduced?.48:age<=1?age:.48*ease((age-1)/.45);
      render(c,h,h.key,{x:w*.12,y:y*.57},{x:w*.81,y:y*.57},Math.min(y*.275,w*.167),t,true);
      if(!reduced&&age<1.45)frame=requestAnimationFrame(step);
    }
    step(start);return stop;
  }
  function play(hero,targets,ch){
    const h=WORDS.words[ch]||single(ch),combo=!!h.key;
    const cue={火:'fire',水:'water',風:'wind',雷:'thunder',木:'leaf',金:'crit',光:'buff'};
    if(combo)AU.play(cue[h.el]||'cast');
    if(reduced)return Promise.resolve();
    const cv=document.createElement('canvas');cv.className='castArt';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);
    const duration=combo?1.15:.81;
    if(combo)BATTLE_ART.weave(hero,targets,h,duration,inks[h.shape]);
    else BATTLE_ART.cast(hero,targets,h.el);
    return new Promise(resolve=>{
      let hit=false;
      ENGINE.tween(duration,k=>{
        const c=size(cv,innerWidth,innerHeight),r=Math.min(108,innerHeight*.138,innerWidth*.128);
        const start=ENGINE.toScreen(hero,.58);
        const pts=targets.map(o=>ENGINE.toScreen(o,.53));
        if(combo){
          c.fillStyle='rgba(12,15,45,'+(.24*sin(k*PI))+')';c.fillRect(0,0,innerWidth,innerHeight);
        }
        // 파도와 소용돌이는 한 덩어리로 밀려오고, 낙뢰는 표적별로 갈라진다.
        const shared=['wave','gale','fireline','vent','wall'].includes(h.shape);
        const goals=shared?[pts.reduce((p,t)=>({x:p.x+t.x/pts.length,y:p.y+t.y/pts.length}),{x:0,y:0})]:pts;
        for(const p of goals)render(c,h,ch,start,p,r*(shared&&pts.length>1?1.25:1),k,false);
        if(!hit&&k>=.64){hit=true;resolve()}
      }).then(()=>{cv.remove();resolve()});
    });
  }
  window.INK_ART={preview,play,color:h=>inks[h.shape][1],supports:ch=>!!WORDS.words[ch]||!!basic[DATA.HANJA[ch]?.el]};
})();

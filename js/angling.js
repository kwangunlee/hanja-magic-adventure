// 낚시터와 도감, 가방에서 같은 물고기를 그린다.
(() => {
  const {open,clamp,ease,ellipse,box,grad,glint,label}=PLAY;
  const pond=new Image();
  pond.src='images/pond.webp';
  const fishColors={
    // 등, 옆구리, 지느러미, 몸 높이
    pirami:['#11486a','#57c6eb','#ff7660',1],
    songsari:['#e8732c','#ffb44e','#ff9848',.86],
    bungeo:['#395768','#93b4b9','#6b8e9a',1.32],
    mikkuraji:['#5a3527','#b6854b','#976035',.66],
    swiri:['#374b58','#97c7b0','#f28239',.95],
    goldcarp:['#e04c0a','#ffbd1f','#ff7016',1.25]
  };
  function path(c,d,fill,line,width=2){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
    return p;
  }
  // 머리를 왼쪽으로 두고 꼬리와 가슴지느러미를 따로 움직인다.
  function swimmer(c,id,x,y,size,beat=0,angle=0,dir=1){
    const [back,side,fin,h]=fishColors[id],loach=id==='mikkuraji';
    const edge='#273b4b';
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size*dir,size*h);
    c.lineCap='round';c.lineJoin='round';
    const tint=grad(c,-22,44,fin,'#ffe9ad',fin);
    c.save();c.translate(38,0);c.rotate(beat*.32);c.scale(1-.14*beat*beat,1);
    path(c,loach?'M0 -5 Q35 -25 28 0 Q35 25 0 5Z':'M0 -6 Q16 -25 31 -23 Q29 -9 21 0 Q29 9 31 23 Q16 25 0 6Z',tint,edge);
    path(c,'M6 -2L22 -13 M6 2L22 13 M6 0H18',null,back+'88',1.4);c.restore();
    path(c,'M-22 -18 Q-1 -44 12 -30 L25 -9 M11 17 L30 23 L25 8',tint,edge);
    path(c,'M-11 -18L1 -29 M-4 -17L8 -27 M4 -15L14 -23',null,back+'99',1.6);
    const body='M-54 1 C-49 -26 -15 -34 15 -19 Q31 -11 43 -6 L43 6 C18 11 10 26 -24 23 Q-48 22 -54 1Z';
    const shape=path(c,body,grad(c,-26,47,back,side,side,'#fff6d7','#fffef1'));
    c.save();c.clip(shape);
    if(id==='swiri'||loach){
      path(c,'M-45 -4Q-9 -10 46 -3',null,'#ffd05b',9);
      path(c,'M-45 0 Q-9 -6 46 1',null,'#262c38',6);
    }
    for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
      const px=-11+i*10+(j?5:0), py=-6+j*9;
      if(loach)ellipse(c,px,py,2,3,'#643525');
      else path(c,'M'+px+' '+py+'q7 4 0 8',null,'#fff6c878',1.8);
    }
    path(c,'M-35 -16Q-18 -24 3 -17',null,'#ffffff85',3);c.restore();
    c.strokeStyle=edge;c.lineWidth=2;c.stroke(shape);
    path(c,'M-24 -9Q-17 3 -26 13 M-53 4Q-48 9 -43 5',null,edge,1.7);
    c.save();c.translate(-17,5);c.rotate(.15*beat);
    path(c,'M0 0Q10 -7 26 6Q15 22 0 0Z',tint,edge,1.6);c.restore();
    if(loach||id==='goldcarp')path(c,'M-51 5Q-65 11 -63 18 M-49 6Q-58 19 -51 23',null,back,2.5);
    c.scale(1,1/h);
    ellipse(c,-36,-3,9,9,'#fffbed');ellipse(c,-37,-3,7,7,'#172439');ellipse(c,-39,-6,2.8,2.8,'white');
    ellipse(c,-35,8,5,2.4,'#ff8a7caa');c.restore();
  }
  const icons={};
  PLAY.fishIcon=id=>{
    if(!icons[id]){
      const cv=document.createElement('canvas');cv.width=cv.height=350;
      const c=cv.getContext('2d');
      swimmer(c,id,165,171,2.4,.35,.18);
      glint(c,245,77,19,'#fff8b5');glint(c,78,232,13,'white');
      icons[id]=cv.toDataURL();
    }
    return icons[id];
  };
  function ripple(c,x,y,k,r){
    c.save();c.globalAlpha*=(1-k);
    c.beginPath();c.ellipse(x,y,r*k+8,r*k*.29+3,0,0,Math.PI*2);
    c.strokeStyle='#efffff';c.lineWidth=3-k;c.stroke();c.restore();
  }
  function splash(c,x,y,k){
    if(k<0||k>=1)return;
    ripple(c,x,y,k,120);
    for(let i=0;i<14;i++){
      const a=(i%2?1:-1)*(18+i*7)*k,b=4*k*(1-k)*(25+(i*17)%60);
      ellipse(c,x+a,y-b,4*(1-k),9*(1-k),'#dcffff',a*.01);
    }
  }
  function stream(c,t,place){
    if(pond.naturalWidth)c.drawImage(pond,0,0,1000,540);
    else {c.fillStyle=grad(c,0,540,'#abdfed','#31b2b6','#06506a');c.fillRect(0,0,1000,540)}
    c.fillStyle=grad(c,165,350,'#17696300','#03658643','#07395298');c.fillRect(0,165,1000,375);
    c.save();c.beginPath();c.moveTo(0,180);c.lineTo(941,163);c.lineTo(865,345);c.lineTo(938,460);c.lineTo(221,460);c.lineTo(0,363);c.clip();
    for(let i=0;i<6;i++){
      const id=['pirami',place==='gp'?'songsari':'swiri','bungeo'][i%3];
      const y=211+i*43+Math.cos(i+t*1.4)*17,dir=i%3===2?-1:1;
      const x=((i*457+100+t*(32+i*6))%1200)-100,px=dir===1?1000-x:x;
      const size=.49+.12*(i%3)+i*.06;
      ellipse(c,px,y+14,size*51,size*15,'#0039494d');
      c.save();c.globalAlpha=.34+.06*i;
      swimmer(c,id,px,y,size,Math.sin(t*6+i),Math.sin(t)*.08,dir);c.restore();
      if(i%2)ripple(c,px-48*size*dir,y-8,(i*.32+t*.63)%1,43);
    }
    c.restore();
    for(let i=0;i<42;i++){
      const k=Math.sin(t*2.3+i*19)**6;
      glint(c,(86+i*319)%976,184+i*379%265,1+k*9,'#f9fff1d6');
    }
  }
  function rod(c,tipX,tipY,pull,spin){
    c.save();c.lineCap='round';
    const pole=(dx,dy,w,color)=>{
      c.beginPath();c.moveTo(60+dx,560+dy);
      c.quadraticCurveTo(238+dx,tipY-35*pull+dy,tipX+dx,tipY+dy);
      c.lineWidth=w;c.strokeStyle=color;c.stroke();
    };
    pole(0,0,11,'#422c24');pole(0,0,7,'#eea13a');pole(-1,-1,2,'#ffef92');
    c.setLineDash([12,57]);pole(0,0,12,'#423346');c.setLineDash([]);
    ellipse(c,tipX,tipY,7,7,'#492f28');ellipse(c,tipX,tipY,4,4,'#ffd264');
    c.translate(60,560);c.rotate(Math.atan2(178,560-tipY+35*pull));
    box(c,-15,-166,30,192,10,'#21223d','#362a35',3);
    for(let i=0;i<6;i++)box(c,-16,-152+i*21,32,17,4,i===0?'#ffcf59':'#9d452d','#502730');
    c.translate(22,-132);
    for(const [r,color] of [[33,'#372a36'],[29,'#eda441'],[24,'#fff2a6'],[19,'#214661'],[9,'#acdcda']])ellipse(c,0,0,r,r,color);
    c.rotate(spin);box(c,-4,-39,9,45,4,'#ffcd51','#442339');
    ellipse(c,0,-37,10,10,'#252038');ellipse(c,-2,-39,5,5,'#bc6060');c.restore();
  }
  function bobber(c,x,y,tilt,gold){
    c.save();c.translate(x,y);c.rotate(tilt);
    box(c,-3,-57,6,63,3,'#fff5b5','#422642');
    ellipse(c,0,-55,6,6,'#f74232');
    ellipse(c,0,-12,13,19,'#342035');
    ellipse(c,0,-12,11,17,grad(c,-29,34,gold?'#fff678':'#ff9874',gold?'#ffb500':'#f01f25','#c1410d'));
    path(c,'M-11 -11Q0 -6 11 -11L9 -4Q0 1 -9 -4Z','#fffcdf');
    ellipse(c,-4,-19,3,5,'#fff9db',.4);c.restore();
  }
  PLAY.fish=(place,choose,demo=false)=>{
    const all=Object.entries(LIFE_DATA.FISH).filter(([,v])=>v.where.includes(place));
    const caught=all.filter(([id])=>GAME_API.S.caught?.['f:'+id]).length;
    const title=(place==='gp'?'관평천':'맑은내')+' 낚시';
    const gold=GAME_API.S.flags.gold_float;
    const sub=demo?'무료 체험':'도감 '+caught+'/'+all.length+(gold?' · 황금 찌':'');
    return open({kind:'angling',title,sub,action:'던지기',cancel:null},({g,c,cv,btn,finish,message,hold})=>{
      let retry=false,state='idle',age=0,fish,x=626,y=305,delay,progress=0,held=false;
      const next=s=>{state=s;age=0;cv.dataset.state=s};
      function hook(){
        next('reel');g.AU.play('crit');
        message('걸렸다! 꾹 누르면 줄이 감겨요.','꾹 감기',true);
      }
      function press(pos){
        held=true;
        if(state==='idle'){
          if(pos){x=clamp(pos[0],440,804);y=clamp(pos[1],245,373)}
          next('cast');fish=choose();g.AU.play('stroke',2);
          delay=(1.65+Math.random())*(window.SKY?.wet()>.5 ? .6 : 1)*(window.SKY?.weekday().ch==='水' ? .7 : 1);
          message('물고기가 다가와요.','기다려요');
        }else if(state==='bite')hook();
        if(state==='reel'){
          progress+=.06;message('조금씩 가까워져요!','감는 중',true);
        }
      }
      function lift(){
        held=false;
        if(state==='reel')message('쉬어도 괜찮아요. 다시 꾹 눌러요.','꾹 감기',true);
      }
      hold(cv,press,lift);hold(btn,()=>press(),lift);
      next('idle');message('물 위를 톡 눌러 찌를 던져요.','던지기');
      return {
        reset:lift,
        key(code,down){if(code==='Space'||code==='Enter')down?press():lift()},
        frame(dt,t){
          age+=dt;
          if(state==='cast'&&age>=.56){next('wait');g.AU.play('water')}
          if(state==='wait'&&age>=delay){
            next('bite');g.AU.play('buff');
            message('입질이 왔어요! 꾹 눌러요.','꾹 감기',true);
            if(held)hook();
          }
          if(state==='bite'&&age>(gold?4.8:3.2)){
            next('wait');retry=true;delay=1.6;message('곧 다시 물 거예요.','기다려요');
          }
          if(state==='reel'&&held)progress+=dt*.43;
          if(progress>=1&&state==='reel'){
            next('jump');progress=1;g.AU.play('water');message('와, 잡았다!','성공!');
          }
          if(state==='jump'&&age>=1.15){finish(fish);return}
          stream(c,t,place);
          const k=state==='cast'?ease(clamp(age/.56)):state==='idle'?0:1;
          const bite=state==='bite',reel=state==='reel',jump=state==='jump';
          const pull=reel?1:jump?1-clamp(age*3):0;
          const bounce=Math.sin(t*5),wiggle=Math.sin(t*14);
          const tx=323+62*k+56*Math.sin(k*Math.PI)-77*pull,ty=121+12*k+67*pull+4*bounce;
          const fx=tx+(x-tx)*k+16*(1-k)-progress*(x-361)+pull*11*wiggle;
          const fy=ty+147+(y-ty-147)*k-126*Math.sin(k*Math.PI)+progress*(381-y)+
            (bite?17+14*wiggle:reel?8*wiggle:3*bounce);
          if(state==='idle'){
            ripple(c,x,y,(t*.8)%1,89);ripple(c,x,y,(t*.8+.5)%1,89);
            glint(c,x,y,19+4*bounce,'#fff8a9');
          }
          if(k===1&&!jump){
            const approach=state!=='wait'?1:retry?1-.25*Math.sin(Math.PI*age/delay):ease(clamp(age/delay));
            const size=1.12+progress*.41;
            const px=fx+54*size+(1-approach)*242,py=fy+20+(1-approach)*35;
            ellipse(c,px,py+19,size*52,17,'#00334b66');
            c.save();c.globalAlpha=.36+.57*approach;
            swimmer(c,fish.id,px,py,size,Math.sin(t*(reel?20:10)),.1+wiggle*.09);c.restore();
            for(let i=0;i<3;i++)ripple(c,fx,fy,(t*(bite?1.55:.74)+i/3)%1,86+38*pull);
            if((state==='wait'&&!retry)||bite)splash(c,x,y,age*1.54);
            if(reel&&held)splash(c,fx+65,fy+12,(age*2)%1);
          }
          c.save();c.lineCap='round';
          c.beginPath();c.moveTo(tx,ty);const tilt=(bite||reel ? .22 : .08)*bounce;
          c.quadraticCurveTo((tx+fx)/2,fy-12-88*pull,fx+55*Math.sin(tilt),fy-55*Math.cos(tilt));
          c.strokeStyle='#18405a77';c.lineWidth=5;c.stroke();c.strokeStyle='#fffdf3';c.lineWidth=2.5;c.stroke();
          c.restore();
          rod(c,tx,ty,pull,progress*32);
          bobber(c,fx,fy,tilt,gold);
          if(bite){
            const cy=fy-105+5*bounce;
            ellipse(c,fx,cy,34,34,'#413044');ellipse(c,fx,cy,30,30,'#ffcf43');
            label(c,'!',fx,cy+18,52,'#ed3c21','#fffddc');
          }
          if(reel){
            box(c,343,85,314,47,22,'#123746e6','#fff3c3',3);
            box(c,357,100,213,17,9,'#0d1e38');
            box(c,357,100,Math.max(17,213*progress),17,9,grad(c,100,17,'#fff6a3','#ffc43a'));
            label(c,Math.round(100*progress)+'%',611,117,24,'white');
          }
          if(jump){
            const a=ease(clamp(age/.72)),jx=413+a*90,jy=383-a*124-88*Math.sin(a*Math.PI);
            splash(c,392,380,age);
            swimmer(c,fish.id,jx,jy,1.55+a*1.27,wiggle,.8-.51*a);
            for(let i=0;i<9;i++)glint(c,jx+Math.cos(i*2.8)*201,jy+Math.sin(i*2.8)*104,10+8*Math.sin(i+t*9),'#fff9aa');
          }
        }
      };
    });
  };
})();

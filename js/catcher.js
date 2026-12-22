// 캐치팡팡 · 손으로 고른 인형의 중앙에 정렬하고, 배출구에 도착해야 결제한다.
(() => {
  const {open,clamp,ease,box,grad,ellipse,glint,label}=PLAY;
  const themes={
    m1:['#61277a','#e46ab4','#ffd1c2','#ff548e','#ffc5dc'],
    m2:['#303777','#5183e1','#90f7ea','#47beef','#b9fbff'],
    m3:['#26174f','#7346ca','#eea9f4','#9969ff','#dec9ff']
  };
  const position=i=>288+i*180;
  function cabinet(id){
    const [top,mid,end,pink,light]=themes[id],cv=document.createElement('canvas');
    cv.width=1500;cv.height=810;
    const c=cv.getContext('2d');c.scale(1.5,1.5);
    c.fillStyle=grad(c,0,430,top,mid,end);c.fillRect(0,0,1000,540);
    // 유리창 너머 밤하늘, 달과 낮은 구름
    for(let j=0;j<88;j++)ellipse(c,(j*139)%980+10,64+(j*73)%262,1+j%2,1+j%2,'#fffafca6');
    c.save();c.translate(799,163);c.rotate(-.4);
    ellipse(c,0,0,49,49,grad(c,-48,96,'#fffab3','#ffa863'));
    c.beginPath();c.ellipse(0,0,79,15,0,0,Math.PI);c.lineWidth=8;c.strokeStyle='#fffac2';c.stroke();c.restore();
    for(let i=0;i<20;i++) {
      ellipse(c,62*i,312+Math.cos(i*7)*18,74,49+(i*7)%43,'#ffffff40');
      ellipse(c,62*i,363+Math.sin(i*5)*19,75,76,'#fffbee55');
    }
    c.beginPath();c.moveTo(23,69);c.quadraticCurveTo(164,235,352,70);c.strokeStyle='#ffe4cc';c.lineWidth=3;c.stroke();
    for(let j=1;j<=7;j++){
      const k=j/8;
      const x=23+282*k+47*k*k,y=69+330*k*(1-k);
      c.save();c.translate(x,y);c.rotate(.75-1.5*k);
      c.fillStyle=['#fdcf63','#ff85b3','#78eee5'][j%3];c.beginPath();c.moveTo(-15,-2);c.lineTo(15,-2);c.lineTo(0,28);c.fill();c.restore();
    }
    for(const side of [0,974]){
      box(c,side,0,26,460,4,pink);
      for(let j=0;j<12;j++)ellipse(c,side+13,65+31*j,5,7,'#fff8ba');
    }
    box(c,0,0,1000,85,0,grad(c,0,85,top,mid,pink));
    box(c,0,69,1000,12,3,grad(c,69,12,'#fff','#b6c3f3','#694781'));
    box(c,0,81,1000,7,2,'#442056');
    for(let x=34;x<1000;x+=38)ellipse(c,x,63,5,3,'#ffe7a7');
    // 볼풀과 받침대
    for(let i=0;i<41;i++){
      const x=34+i*24,y=367+10*Math.cos(i*7);
      ellipse(c,x,y,19,19,grad(c,y-19,38,'#fffbd5',[pink,'#56dce9','#ef94f9','#ffb422'][i%4]));
      ellipse(c,x-5,y-8,5,3,'#fffc');
    }
    box(c,0,378,1000,72,0,grad(c,378,72,light,pink,top));
    box(c,0,379,1000,6,2,'#fff6db');
    for(let i=0;i<4;i++){
      const x=position(i);
      ellipse(c,x,371,79,13,'#47245377');
      box(c,x-74,361,148,14,7,light,top,2);
      ellipse(c,x,361,73,11,'#fff6ec');
      ellipse(c,x,361,63,7,'#90477677');
    }
    box(c,45,301,150,128,22,light,'#592055',5);
    box(c,56,312,128,104,16,grad(c,312,104,'#241540','#583367'),'#fff5d6',4);
    label(c,'선물 받는 곳',120,397,20,'#fff4c0');
    for(const dy of [0,14]){
      c.strokeStyle='#ffda58';c.lineWidth=7;c.lineJoin='round';c.beginPath();
      c.moveTo(98,333+dy);c.lineTo(120,345+dy);c.lineTo(142,333+dy);c.stroke();
    }
    return cv;
  }
  function drawToy(c,id,x,y,size,angle=0) {
    const pic=TOYS.sprite(id);
    if(!pic)return;
    c.save();c.translate(x,y);c.rotate(angle);c.drawImage(pic.cv,-size/2,-size/2,size,size);c.restore();
  }
  function gripper(c,x,y,closed,theme,held,rotation){
    const [,,,,light]=theme;
    c.save();c.translate(x,0);
    box(c,-9,73,18,y-70,6,'#452147');
    box(c,-4,73,7,y-70,2,'#b4b9e5');
    for(let y0=85;y0<y-10;y0+=10)box(c,-11,y0,22,5,2,'#614565');
    box(c,-52,63,104,26,10,grad(c,63,26,'#fff','#bebddd','#737096'),'#492953',3);
    for(const dx of [-36,36])ellipse(c,dx,76,6,6,'#713d76');
    c.translate(0,y);
    if(held)drawToy(c,held,0,78,149,rotation);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const elbow=87-closed*17,tip=72-closed*36;
      const steel=grad(c,5,115,'#fdf5ff','#a9b6dd','#effdff','#7f78be');
      c.beginPath();c.moveTo(22,6);c.lineTo(elbow,53);c.lineTo(elbow-3,91);c.lineTo(tip,109);
      c.lineCap='round';c.lineJoin='round';
      for(const [col,w] of [['#493052',19],[steel,12]]){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
      ellipse(c,elbow,53,12,12,'#402547');ellipse(c,elbow,53,8,8,'#ffcf65');ellipse(c,elbow-2,51,3,3,'#fff');
      ellipse(c,tip,109,9,10,theme[3]);c.restore();
    }
    box(c,-43,-17,86,42,18,grad(c,-17,42,'#fff6f2',light,theme[3]),'#452449',4);
    box(c,-26,-9,52,24,11,'#452449');
    for(const dx of [-10,10])ellipse(c,dx,2,3,5,'#ffe766');
    c.restore();
  }
  async function play(mid,demo=false){
    const data=LIFE_DATA.MACHINES[mid],s=GAME_API.S;
    if(!TOYS.sheet.naturalWidth){try{await TOYS.sheet.decode()}catch{await GAME_API.banner('인형을 불러오지 못했어요','다시 열어 봐요');return null}}
    const list=data.set;
    return open({kind:'machine',title:data.name,sub:demo?'무료 체험':'동전 <b>'+s.coins+'</b>개 · 성공하면 '+data.cost+'개',action:'뽑기!',cancel:null,
      controls:'<button type="button" data-dir="-1" aria-label="왼쪽">◀</button><button type="button" data-dir="1" aria-label="오른쪽">▶</button>'},
    ({g,c,cv,find,btn,finish,listen,message,point})=>{
      const bg=cabinet(mid), theme=themes[mid],arrows=[find('[data-dir="-1"]'),find('[data-dir="1"]')];
      let selected=0,x=position(0),state='aim',elapsed=0,from=x;
      const title=()=>LIFE_DATA.PLUSH[list[selected]].replace(' 인형','');
      function hint(){
        if(!demo&&s.coins<data.cost){message('동전이 부족해요. 반짝이 잎을 모아 와요.','동전 부족');btn.disabled=true}
        else message('인형을 톡 눌러 골라요.','뽑기!');
      }
      hint();
      function select(i){
        if(state!=='aim')return;
        selected=(i+list.length)%list.length;g.AU.play('stroke',selected);
        if(!btn.disabled)message(title()+' 선택! 집게가 가운데로 맞춰져요.','뽑기!');
      }
      function drop(){
        if(state!=='aim'||(!demo&&(s.coins<data.cost||s.bag.length>=LIFE.BAG_MAX)))return;
        g.AU.play('click');state='align';elapsed=0;from=x;
        arrows.forEach(b=>b.disabled=true);btn.disabled=true;
        message('집게가 '+title()+' 쪽으로 가요!','두근두근');
      }
      arrows.forEach(el=>el.onclick=()=>select(selected+Number(el.dataset.dir)));
      btn.onclick=drop;
      listen(cv,'pointerdown',e=>{const [px,py]=point(e);if(px>190&&py>137&&py<442)select(clamp(Math.round((px-288)/180),0,list.length-1))});
      const next=name=>{elapsed=0;state=name};
      return {
        key(code,down){
          if(!down)return;
          if(code==='ArrowLeft')select(selected-1);
          else if(code==='ArrowRight')select(selected+1);
          else if(arrows.includes(document.activeElement)&&code!=='ArrowDown')document.activeElement.click();
          else drop();
        },
        frame(dt,t){
          elapsed+=dt;
          const dest=position(selected),item=list[selected];
          let y=117,closed=0,carrying=false,fall=false,tilt=0;
          switch(state){
            case 'aim': x+=(dest-x)*(1-Math.exp(-13*dt));break;
            case 'align':
              x=from+(dest-from)*ease(clamp(elapsed/.33));
              if(elapsed>=.33){next('down');g.AU.play('stroke',1)}break;
            case 'down':
              y+=94*ease(clamp(elapsed/.55));
              if(elapsed>=.55)next('hug');break;
            case 'hug':
              y=211;closed=ease(clamp(elapsed/.32));
              if(elapsed>=.32){next('lift');g.AU.play('buff');message('포근하게 꼭 안았어요!','올라가요')}break;
            case 'lift':
              closed=1;carrying=true;y=211-94*ease(clamp(elapsed/.52));
              if(elapsed>=.52)next('carry');break;
            case 'carry': {
              const k=clamp(elapsed/(.48+(dest-120)/1080));
              closed=1;carrying=true;x=dest+(120-dest)*ease(k);tilt=-.14*Math.sin(k*2*Math.PI);
              if(k>=1)next('release');break;
            }
            case 'release':
              closed=1-clamp(elapsed/.24);fall=true;
              if(elapsed>=.62){g.AU.play('win');finish(item);return}
          }
          cv.dataset.state=state;
          c.drawImage(bg,0,0,1000,540);
          for(let j=0;j<20;j++)glint(c,31+(j*131)%938,112+(j*71)%214,7+5*Math.sin(t*3+j),'#fff2c5');
          for(let i=0;i<list.length;i++){
            const px=position(i),is=i===selected,active=is&&['aim','align'].includes(state);
            if(active){
              c.save();c.shadowBlur=17;c.shadowColor='#fffbb0';
              ellipse(c,px,287,86,86,'#fff8a75c');c.strokeStyle='#fff995';c.lineWidth=3;c.setLineDash([10,6]);c.lineDashOffset=-20*t;c.stroke();c.restore();
            }
            if(!is||(!carrying&&!fall))drawToy(c,list[i],px,289,149,active ? .045*Math.sin(t*3):0);
            box(c,px-65,390,130,40,20,active?'#ffdf62':'#4c285c',active?'#fffade':theme[4],2.5);
            label(c,LIFE_DATA.PLUSH[list[i]].replace(' 인형',''),px,418,25,active?'#56204d':'#fff5f3');
          }
          if(fall){
            c.save();c.beginPath();c.rect(0,0,230,415);c.clip();
            drawToy(c,item,x,195+340*elapsed*elapsed*2.4,149*(1-.5*elapsed),.45*elapsed);
            c.restore();
          }
          gripper(c,x,y,closed,theme,carrying?item:null,tilt);
        }
      };
    });
  }
  PLAY.claw=play;
})();

// 두 놀이의 터치·키보드 입력과 애니메이션 수명을 한 창에 묶는다.
(() => {
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const ease=t=>t*t*(3-2*t);
  function ellipse(c,x,y,rx,ry,fill,a=0){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);c.fill();
  }
  function box(c,x,y,w,h,r,fill,line,width=2){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
  }
  function grad(c,y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
  }
  function glint(c,x,y,r,color){
    c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=color;
    c.beginPath();c.moveTo(0,-1);
    for(let i=0;i<4;i++){c.quadraticCurveTo(.09,-.09,.72,0);c.rotate(Math.PI/2)}
    c.fill();c.restore();
  }
  function label(c,text,x,y,size,fill,stroke){
    c.font=size+'px Jua,sans-serif';c.textAlign='center';c.lineJoin='round';
    if(stroke){c.strokeStyle=stroke;c.lineWidth=size*.2;c.strokeText(text,x,y)}
    c.fillStyle=fill;c.fillText(text,x,y);
  }
  function open({kind,title,sub,controls,action,cancel,three=false},setup){
    const g=GAME_API;
    return new Promise((resolve,reject)=>{
      const m=g.modal(`<section class="playStage ${kind}" role="dialog" aria-label="${title}" aria-modal="true">
        <header><strong>${title}</strong><span>${sub}</span><button type="button" data-x>나가기</button></header>
        <canvas width="1500" height="810" aria-label="${title} 놀이판"></canvas>
        <footer>${controls || ''}<span class="playPrompt" role="status"></span><button type="button" class="playAction" data-b>${action}</button></footer>
      </section>`, 'playOverlay');
      const find=q=>m.querySelector(q);
      if(kind==='machine'){
        const frame=document.createElement('div'), board=find('canvas');
        frame.className='cabinetView';board.replaceWith(frame);frame.append(board);
      }
      let stage;
      try{if(three)stage=PLAY.studio(find('canvas'))}
      catch(error){g.closeModal(m);reject(error);return}
      const cv=stage?.cv||find('canvas'),c=three?null:cv.getContext('2d');
      const msg=find('.playPrompt'),btn=find('[data-b]'),out=find('[data-x]');
      const controller=new AbortController(), listen=(el,ev,fn)=>el.addEventListener(ev,fn,{signal:controller.signal});
      const previous=document.activeElement;
      g.E.playingMini=true;
      let ended=false,raf=0,clock=0,last=0;
      function finish(value,error){
        if(ended)return;
        ended=true;g.E.playingMini=false;cancelAnimationFrame(raf);controller.abort();stage?.dispose();g.closeModal(m);
        previous?.focus?.({preventScroll:true});
        if(error)reject(error);else resolve(value);
      }
      const message=(text,button,hot=false)=>{
        if(msg.textContent!==text)msg.textContent=text;
        if(button&&btn.textContent!==button)btn.textContent=button;
        btn.classList.toggle('hot',hot);
      };
      const point=e=>{
        const a=cv.getBoundingClientRect();
        return [(e.clientX-a.left)*1000/a.width,(e.clientY-a.top)*540/a.height];
      };
      function hold(el,press,lift) {
        let pointer=null;
        listen(el,'pointerdown',e=>{
          if(pointer!==null||e.button!==0)return;
          e.preventDefault();pointer=e.pointerId;el.setPointerCapture(pointer);
          press(point(e));
        });
        const up=e=>{if(e.pointerId===pointer){pointer=null;lift?.()}};
        for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(el,name,up);
        listen(el,'click',e=>{if(e.detail===0 && !el.disabled){press();lift?.()}});
      }
      try{
        const play=setup({g,c,cv,stage,find,btn,finish,message,hold,listen,point});
        const quit=()=>{if(!out.disabled)finish(cancel)};
        // 느린 장치에서도 손을 떼기 전에 들어온 취소를 보상보다 먼저 처리한다.
        // 터치에서는 touchstart를 취소한 뒤 닫아야 손을 뗄 때 아래 미니맵이 눌리지 않는다.
        listen(out,'pointerdown',e=>{
          if(e.button!==0||out.disabled)return;
          e.preventDefault();
          if(e.pointerType!=='touch'){quit();return}
          // 포인터만 보내는 기기도 다음 놀이 프레임(보상)보다 먼저 취소한다.
          cancelAnimationFrame(raf);
          raf=requestAnimationFrame(quit);
        });
        out.addEventListener('touchstart',e=>{
          if(!out.disabled){e.preventDefault();quit()}
        },{passive:false,signal:controller.signal});
        out.onclick=quit;
        const key=e=>{
          if(e.code==='Escape'){e.preventDefault();quit();return}
          if(e.target===out && ['Space','Enter'].includes(e.code))return;
          if(!['Space','Enter','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.code))return;
          e.preventDefault();if(!e.repeat)play.key?.(e.code,e.type==='keydown');
        };
        listen(window,'keydown',key);listen(window,'keyup',key);
        listen(window,'blur',()=>play.reset?.());
        listen(document,'visibilitychange',()=>{last=0;play.reset?.()});
        function frame(time){
          if(ended)return;
          const elapsed=last?clamp((time-last)/1000,0,.36):0;
          const steps=Math.max(1,Math.ceil(elapsed/.055)),dt=elapsed/steps;
          last=time;
          try{
            if(c){c.setTransform(1.5,0,0,1.5,0,0);c.save();}
            for(let n=0;n<steps&&!ended;n++){clock+=dt;play.frame(dt,clock)}
            c?.restore();
            if(!ended)stage?.draw(elapsed);
            if(!ended)raf=requestAnimationFrame(frame);
          }catch(error){finish(null,error)}
        }
        btn.focus({preventScroll:true});raf=requestAnimationFrame(frame);
      }catch(error){finish(null,error)}
    });
  }
  window.PLAY={open,clamp,ease,ellipse,box,grad,glint,label};
})();

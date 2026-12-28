// 세종시 기본 놀이. 전체 게임의 전투 난이도나 기존 문제의 답안은 바꾸지 않는다.
(() => {
  const params=new URLSearchParams(location.search);
  const classicTrial=window.ADVENTURE_PREVIEW&&params.get('story')==='sejong'&&params.get('lesson')==='classic';
  const on=(s=GAME_API.S)=>!(s.sjClassic??classicTrial);
  const {icon}=SJ_PAPER,{mix}=SJ_PLAY;
  const draw=k=>`<span class="skPic${!SJ_PAPER.has(k)&&k.length>1?' skWide':''}">${icon(k)}</span>`;
  const toggle=s=>on(s)?'그림 놀이 중':'도전 놀이 중';
  function switchMode(s){
    s.sjClassic=on(s);GAME_API.save();
  }
  // 한국어 음성이 설치된 경우에만 사용. 자동 재생하지 않는다.
  let utterance;
  const voice=()=>window.speechSynthesis?.getVoices().find(v=>v.localService&&/^ko(?:-|$)/i.test(v.lang));
  function stop(){
    if(utterance){speechSynthesis.cancel();utterance=null}
  }
  function listen(node,read){
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
    const b=document.createElement('button');b.type='button';b.className='skListen';b.textContent='듣기';
    const refresh=()=>{b.hidden=!voice()};
    refresh();node.prepend(b);speechSynthesis.addEventListener?.('voiceschanged',refresh);
    b.onclick=e=>{
      e.stopPropagation();stop();
      const v=voice();if(!v)return;
      const u=utterance=new SpeechSynthesisUtterance(read());u.lang='ko-KR';u.voice=v;u.rate=.87;
      u.onend=u.onerror=()=>{if(utterance===u)utterance=null};
      speechSynthesis.speak(u);
    };
    return ()=>{speechSynthesis.removeEventListener?.('voiceschanged',refresh);stop()};
  }
  const rolling=a=>a[Math.floor(Math.random()*a.length)];
  const names=['그림자 찾기','잠자는 등불','둥딱 메아리','나비의 꽃밭','달과 별 기차','개구리 폴짝','약과 가게','동물 우체국'];
  const labels={꺼진등:'꺼진 등',오르막:'비탈길'};
  const label=x=>labels[x]||x;
  const symbol=(k,text=label(k))=>draw(k)+(text&&(text!==k||SJ_PAPER.has(k))?`<span>${text}</span>`:'');
  function page(title,body,buttons=[],theme=''){
    return new Promise(resolve=>{
      const g=GAME_API;
      const m=g.modal(`<section class="sjKid ${theme}" role="dialog" aria-label="${title}">
        <header><h2>${title}</h2><div><button data-sk="close">닫기</button></div></header>
        <div class="skBody">${typeof body==='function'?'':body}</div><div class="skTip" role="status"></div>
        <footer>${buttons.map(([id,txt])=>`<button data-sk="${id}" ${buttons.level===id?'aria-pressed="true"':''}>${txt}</button>`).join('')}</footer></section>`,'skModal');
      const q=t=>m.querySelector(t),tip=q('.skTip'),box=q('.skBody');
      const unbind=listen(q('header div'),()=>[title,box.innerText,tip.textContent].join('. '));
      let timer,wait=false,closed=false;
      const end=v=>{if(closed)return;closed=true;unbind?.();clearTimeout(timer);g.closeModal(m);resolve(v)};
      function cue(){
        const target=q('[data-right="1"]');
        if(target)target.classList.add('skCue');
      }
      const hint=msg=>{tip.textContent=msg;cue()};
      function refresh(){
        clearTimeout(timer);
        tip.textContent='';
        if(typeof body==='function')box.innerHTML=body();
        if(q('[data-right="1"]'))timer=setTimeout(cue,5200);
      }
      if(typeof body==='function')refresh();
      m.onclick=e=>{
        const b=e.target.closest('button');if(!b||!m.contains(b)||b.disabled)return;
        const {sk,right}=b.dataset;
        if(sk!=null){g.AU.play('click');end(sk);return}
        if(wait||right==null)return;
        stop();
        if(right!=='1'){g.AU.play('click');hint(b.dataset.why||'반짝이는 곳을 눌러 봐.');return}
        clearTimeout(timer);
        b.classList.add('skWon');wait=true;
        g.AU.play(b.dataset.sound||'leaf');
        const after=body.hit(b);
        timer=setTimeout(()=>{
          if(after!=null)return end(after);
          wait=false;refresh();
        },330);
      };
    });
  }
  // 2가지 중 고르기. 보기의 순서는 섞지만 틀렸을 때는 제자리에 둔다.
  const tile=(k,txt,correct,why='',sound='',extra='')=>`<button type="button" class="skTile" data-right="${+correct}" data-why="${why}" data-sound="${sound}" ${extra}>${k?symbol(k,txt):txt}</button>`;
  function ask(title,pic,line,yes,no,hint,buttons=[],sub='',progress=null){
    const opts=mix([true,false]);
    const content=()=>`<div class="skLine">${pic?draw(pic):''}<div>${sub?`<small>${sub}</small>`:''}${line}</div></div><div class="skRow skAnswers">${opts.map(ok=>tile('',ok?yes:no,ok,hint)).join('')}</div>`;
    content.hit=b=>{if(progress)progress.solo=!b.classList.contains('skCue');return 'yes'};
    return page(title,content,buttons);
  }
  const tale=t=>SJ_LITTLE.get(t);
  function ribbon(t){
    return `<div class="skRibbon">${draw(tale(t).pic)}<div><strong>${t.name}</strong> <b>${t.word}</b><p>${tale(t).meaning}</p></div></div>`;
  }
  async function use(t,review=false){
    const a=tale(t);
    const go=await page(t.name,ribbon(t)+`<p>${a.end}</p><details><summary>네 글자 보기</summary>${[...t.word].map((c,i)=>c+' '+t.read[i]).join('　')}</details>`,[['try','나도 해 볼래!']]);
    if(go!=='try')return false;
    const correct=await ask(t.name,a.pic,a.question,a.yes,a.no,a.meaning,[],a.meaning);
    if(correct!=='yes')return false;
    if(review)await page('맞았어!',ribbon(t),[['ok','돌아가기']]);
    return true;
  }
  // 그림 속 물건을 직접 눌러 바꾸거나 모은다. 자리와 모양을 모두 단서로 쓴다.
  function field(title,items,target,change,action,{mixIt=true,buttons=[],night=false,sound,actor,step=false}={}){
    const cells=mixIt?mix(items):items.slice(),done=new Set();
    const goal=cells.filter(v=>v===target).length;
    const render=()=>{
      const next=cells.findIndex((v,i)=>v===target&&!done.has(i));
      const slots=cells.map((v,i)=>{
        const picked=done.has(i),name=picked?change:v;
        if(picked||step&&i!==next)return `<span class="skStill ${picked?'lit':''}">${draw(name)}</span>`;
        return tile(name,'',v===target,action,sound,`data-i="${i}" aria-label="${label(name)} ${i+1}"`);
      }).join('');
      return `<div class="skGoal">${draw(target)}<strong>${action}</strong><b>${done.size} / ${goal}</b></div>
      <div class="skYard ${night?'skNight':''} ${step?'skTrail':''}" style="--n:${cells.length>5?3:cells.length}">${slots}</div>
      <div class="skTrack">${actor?draw(actor):''}${Array.from({length:goal},(_,i)=>`<i class="${i<done.size?'lit':''}"></i>`).join('')}</div>`;
    };
    render.hit=b=>{
      done.add(+b.dataset.i);
      if(done.size===goal){
        // 마지막 풍경까지 보여 준 다음 넘어간다.
        const el=b.closest('.skBody');el.innerHTML=render();
        return 'win';
      }
    };
    return page(title,render,buttons,'skField');
  }
  // 매 장면이 [주인공 그림, 할 일, 맞는 물건, 다른 물건, (더 볼 물건)]이다.
  function sequence(title,frames,buttons=[],trail=false){
    let pos=0;
    const render=()=>{
      const [pic,line,yes,no,more]=frames[pos],choices=mix([yes,no,...(more?[more]:[])]);
      return `<div class="skLine">${draw(pic)}<div><small>${pos+1} / ${frames.length}</small>${line}</div></div>
        <div class="skRow">${choices.map(k=>tile(k,label(k),k===yes,'‘'+label(yes)+'’ 쪽을 눌러 봐.',k==='북'?'buff':k==='물'?'water':'leaf')).join('')}</div>
        ${trail?`<div class="skTrack">${frames.map((f,i)=>i<pos?draw(f[2]):'<i></i>').join('')}</div>`:''}`;
    };
    render.hit=()=>++pos===frames.length?'win':null;
    return page(title,render,buttons);
  }
  // 젖은 길, 빈 접시, 빗물 등은 한 번 누를 때마다 실제로 남은 양이 달라진다.
  function share(title,object,container,n,action,buttons=[]){
    let left=n;
    const row=k=>Array.from({length:k},()=>draw(object)).join('');
    const render=()=>`<div class="skGoal">${draw(object)}${action}<b>${n-left} / ${n}</b></div>
     <div class="skLoad"><div>${row(left)}</div>${tile(object,'하나 옮기기',true,'','water')}<div>${row(n-left)}${draw(container)}</div></div>`;
    render.hit=b=>{
      if(--left===0){b.closest('.skBody').innerHTML=render();return 'win'}
    };
    return page(title,render,buttons);
  }
  function repeat(title,pool,count,buttons=[],beat=false){
    const notes=Array.from({length:count},()=>rolling(pool));
    if(notes.every(k=>k===notes[0]))notes[1]=pool.find(k=>k!==notes[0]);
    let i=0;
    const render=()=>`<div class="skGoal">${beat?'노란 칸과 같은 악기를 눌러 봐!':'노란 칸과 같은 그림을 눌러 봐.'}<b>${i} / ${count}</b></div>
      <div class="skTrack skNotes">${notes.map((k,j)=>`<span class="${i===j?'now':i>j?'past':''}">${draw(k)}</span>`).join('')}</div>
      <div class="skRow">${pool.map(k=>tile(k,label(k),k===notes[i],label(notes[i])+' 그림을 눌러 봐.',k==='북'?'buff':'water')).join('')}</div>`;
    render.hit=()=>++i===notes.length?'win':null;
    return page(title,render,buttons,beat?'skBeat':'');
  }
  function city(j){
    const t=tale(j).title;
    switch(j.i){
      case 0:return sequence(t,[['지도','옛 지도에서 배를 찾아 줘.','배','집'],['배','이제 걸어서 건너자!','다리','돌']],[],true);
      case 1:return sequence(t,[['곰','바퀴가 덜컹! 매끈한 길은?','오르막','계단'],['신발','개울은 어디로 건널까?','다리','물']]);
      case 2:return sequence(t,[['비','비를 막아 줘!','우산','꽃'],['달','깜깜해! 불을 켜 줘.','등불','사탕']]);
      case 3:return field(t,['물','달','물','구름','물','구름'],'물','별','물방울을 눌러 별을 만들자!',{night:true,sound:'water'});
      case 4:return share(t,'숟갈','밥',3,'한 명씩 한 숟갈만 보태 줘.');
      case 5:return repeat(t,['북','종'],3,[],true);
      case 6:return field(t,['돌','새싹','돌','돌','새싹','돌'],'돌','물','돌을 눌러 물길을 열자!',{sound:'water'});
      case 7:return sequence(t,[['씨앗','씨앗이 목말라!','물','돌'],['새싹','따뜻한 빛이 필요해.','해','달'],['꽃','꽃에 놀러 올 친구는?','나비','가방']],[],true);
      case 8:return repeat(t,['신발','별','하트'],3);
      case 9:return field(t,['북','북','북'],'북','하트','같이 북을 하나씩 들자!',{actor:'곰',step:true,sound:'buff'});
      case 10:return sequence(t,[['토끼','난 빨리 달릴래. 뭘 신지?','신발','우산'],['곰','난 꽃을 보러 갈래. 어디야?','꽃','돌']]);
      case 11:return sequence(t,[['가방','가방에 초대장을 넣어 줘.','편지','나무'],['편지','가방을 할머니 집에 보내 줘.','집','배']],[],true);
      case 12:return share(t,'꿀','약과',2,'약과에 꿀을 두 번 톡톡!');
      case 13:return field(t,['찻잔','찻잔','찻잔'],'찻잔','하트','차를 차례로 나눠 주자!',{step:true,actor:'곰'});
      case 14:return field(t,['책','편지','가방','편지','책','편지'],'편지','하트','편지가 남았나? 찾아서 눌러 봐.');
      case 15:return sequence(t,[['구름','혼자 남은 단장님. 어떤 마음일까?','비','해'],['비','같이 놀자! 뭘 보내 드릴까?','편지','돌']],[],true);
    }
  }
  const many=(k,n)=>Array(n).fill(k);
  // 왼쪽·오른쪽으로 뛰기. 직전 발판은 아래로 흘러가고 다음 칸만 고를 수 있다.
  function hop(title,n,buttons){
    let i=0;
    const pads=Array.from({length:n},()=>mix(['돌','물']));
    const render=()=>`<div class="skGoal">돌을 눌러 폴짝!<b>${i} / ${n}</b></div>
      <div class="skRiver"><div class="skRow">${pads[i].map(k=>tile(k,k,k==='돌','돌 위로 뛰어 보자.','water')).join('')}</div>
      <div class="skFrog" style="--pad:${i?pads[i-1].indexOf('돌')?75:25:50}%">${draw('개구리')}</div></div>`;
    render.hit=b=>{
      b.innerHTML=draw('개구리');
      return ++i===n?'win':null;
    };
    return page(title,render,buttons);
  }
  function snack(title,d,buttons){
    const order=mix([1,2,3,4].slice(0,d+2));
    let i=0;
    const render=()=>{
      const n=order[i],other=order[(i+1)%order.length];
      const plate=v=>`<span class="skPlate">${draw('약과').repeat(v)}</span>`;
      return `<div class="skLine">${draw('곰')}<div>약과 ${n}개를 주세요!<div class="skDots">${'● '.repeat(n)}</div></div></div>
        <div class="skRow">${mix([n,other]).map(v=>tile('',plate(v),v===n,'점과 같은 수를 찾아 봐.','leaf',`aria-label="약과 ${v}개"`)).join('')}</div>`;
    };
    render.hit=()=>++i===order.length?'win':null;
    return page(title,render,buttons);
  }
  function shadows(title,d,buttons){
    const shapes=mix(['토끼','나비','나무','별','우산','새','배','꽃']);
    let i=0;
    const render=()=>{
      const row=mix(shapes.slice(i,i+(d===2?3:2)));
      return `<div class="skLine"><span class="skShadow">${draw(shapes[i])}</span>이 그림자는 누구 걸까?</div>
      <div class="skRow">${row.map(k=>tile(k,k,k===shapes[i],shapes[i]+' 그림을 눌러 봐.')).join('')}</div>`;
    };
    render.hit=()=>++i===d+2?'win':null;
    return page(title,render,buttons);
  }
  function stars(title,d,buttons){
    const pair=mix(['별','달','해']).slice(0,2),pat=d===2?[0,0,1]:[0,1];
    const row=[...pat,...pat].map(i=>pair[i]);
    let n=0;
    const render=()=>{
      const at=n+(d===0?0:1),next=row[at%pat.length];
      const show=Array.from({length:row.length},(_,i)=>row[(i+at)%pat.length]);
      return `<div class="skGoal">다음 그림은 뭘까?</div>
        <div class="skSky">${show.map(draw).join('')}<b>?</b></div>
        <div class="skRow">${mix(pair).map(k=>tile(k,k,k===next,'처음 그림이 또 나와.')).join('')}</div>`;
    };
    render.hit=()=>++n===d+1?'win':null;
    return page(title,render,buttons);
  }
  function puzzle(id,d,buttons){
    buttons.level=String(d);
    const t=names[id],n=2+d;
    switch(id){
      case 0:return shadows(t,d,buttons);
      case 1:return field(t,[...many('꺼진등',n),...many('등불',2)],'꺼진등','등불','어두운 등을 켜 줘.',{night:true,buttons});
      case 2:return repeat(t,['북','종'],n+1,buttons,true);
      case 3:return field(t,[...many('꽃',n),...mix(['새싹','나무','씨앗']).slice(0,2)],'꽃','나비','나비가 앉을 꽃을 눌러 줘.',{actor:'나비',buttons});
      case 4:return stars(t,d,buttons);
      case 5:return hop(t,n+1,buttons);
      case 6:return snack(t,d,buttons);
      case 7:return sequence(t,mix(['고양이','토끼','곰','새']).slice(0,n).map(k=>{
        const other=mix(['고양이','토끼','곰','새'].filter(v=>v!==k));
        return [k,k+'에게 편지를 줘.',k,other[0],d===2?other[1]:null];
      }),buttons);
    }
  }
  window.SJ_FIRST={on,listen,toggle,switchMode,draw,tile,ask,page,tale,ribbon,use,city,names,puzzle,sequence};
})();

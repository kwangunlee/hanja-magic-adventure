// 놀이마당 진행과 보상. 일반 모험에서는 현재 칸에, 체험 링크에서는 전용 기록에만 쓴다.
(() => {
  const G=()=>window.GAME_API,Y=()=>G().S.night.yard;
  const {names,skills,titles,labels,detail,make}=MOON_PUZZLES;
  const {symbol,colors}=FESTIVAL;
  const key='kkaebi-festival-v2';
  const ids=names.map((_,i)=>i);
  const num=v=>Number.isSafeInteger(v)&&v>0?v:0;
  let demo=false,warning=false;
  function read(trial,raw){
    demo=trial;warning=false;
    if(trial)try{raw=JSON.parse(localStorage.getItem(key))||raw}catch{warning=true}
    const arr=k=>ids.map(i=>num(raw?.[k]?.[i]));
    const best=arr('best').map((v,i)=>Math.min(v,labels(i).length)),won=arr('won');
    const rank=arr('rank').map((v,i)=>won[i]?Math.min(3,v||1):0);
    const favorite=rank[raw?.favorite]?+raw.favorite:rank.findIndex(Boolean);
    const history={};
    for(const i of ids)labels(i).forEach((v,l)=>{
      const k=i+'-'+l,old=raw?.history?.[k];
      if(Array.isArray(old))history[k]=old.filter(x=>typeof x==='string'&&x.length<180).slice(0,6);
    });
    return {won,best,rank,favorite,history,dust:num(raw?.dust),clean:arr('clean'),
      level:arr('level').map((v,i)=>Math.min(labels(i).length-1,v)),day:raw?.day,marks:num(raw?.marks)&255};
  }
  function save(){
    if(demo)try{localStorage.setItem(key,JSON.stringify(Y()));warning=false}catch{warning=true}
    G().save();
  }
  function festival(){
    const y=Y(),d=new Date(),day=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
    if(y.day!==day){y.day=day;y.marks=0}
    const seed=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
    return [seed%8,(seed+3)%8,(seed+5)%8];
  }
  const base=(id,l)=>3+(id===4?l:2*l);
  const earned=id=>Y().won[id]>0;
  function award(id,l,helped,misses,story){
    const y=Y(),today=festival(),finished=()=>today.every(i=>y.marks&(1<<i));
    const was=finished(),first=!earned(id),clear=!helped&&!misses;
    y.marks|=1<<id;
    const daily=!was&&finished()?12:0;
    const clean=clear?2:0,amount=base(id,l)+daily+clean;
    y.won[id]++;y.best[id]=Math.max(y.best[id],l+1);y.dust+=amount;
    if(clear)y.clean[id]++;
    if(first){y.rank[id]=1;if(y.favorite===-1)y.favorite=id}
    // 성공 연출 중에 탭이 닫혀도 진행과 보상이 항상 같은 판을 가리켜야 한다.
    if(story){
      const r=G().S.night;
      if(id===5)r.step=7;
      else r.bridge=id+1;
    }
    save();
    return {amount,first,clean,daily};
  }
  const style=i=>'style="--gem:'+colors[i]+'"';
  const grade=n=>'★'.repeat(n)+'☆'.repeat(3-n);
  const emblem=i=>`<i class="mfStamp" ${style(i)}>${symbol(i)}</i>`;
  const dust=()=>`<span class="mfDust">✦ 별가루　${Y().dust}</span>`;
  // 목록/이야기로 한 단계 돌아가는 것과 외전 전체를 떠나는 동작을 구분한다.
  function leaveButton(direct=false){
    return `<button type="button" data-k="leave" class="mfLeave${direct?' knBack':''}">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 4H4v16h8M10 12h11m-5-5 5 5-5 5"/></svg>나가기</button>`;
  }
  function screen(html,cls='',review,direct=false){
    return new Promise(resolve=>{
      const g=G(),m=g.modal(`<div class="mfShell ${cls}">${html}${leaveButton(direct)}</div>`,'mfScene');
      if(review){
        const panel=m.querySelector('.mfResult');
        SideHanja.line(panel,review,panel.querySelector('.mfActions'));
      }
      m.querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>{g.closeModal(m);resolve(b.dataset.k)});
    });
  }
  const btn=(k,label,attr='')=>`<button data-k="${k}" ${attr}>${label}</button>`;
  function menu(direct){
    FESTIVAL.reset(-1);
    const y=Y(),today=festival(),missing=today.filter(i=>!(y.marks&(1<<i)));
    return screen(`<div class="mfWelcome">
      <small>친구 이야기　/　깨비</small><h1>달빛 <em>놀이마당</em></h1>
      <div class="mfDaily"><b>오늘의 세 등불　${3-missing.length} / 3</b>
        <p>${missing.length?'표시된 놀이 세 가지를 마치면 별가루 12개를 더 받아.':'세 등불을 다 켰어! 내일은 다른 놀이가 열려.'}</p></div>
      ${btn('album',emblem(y.favorite<0?0:y.favorite)+'내 등불　'+y.rank.filter(Boolean).length+'/8','class="mfAlbumLink"')}
      <small class="mfSave">${warning?'기기에 저장할 공간이 부족해.':demo?'체험 기록은 이 브라우저에 따로 저장해.':'내 모험 기록에 함께 저장해.'}</small></div>
      <div class="mfGames"><div class="mfLine">${dust()}${direct?'':btn('exit','깨비 이야기','class="knBack"')}</div>
        <div class="mfList">${ids.map(i=>btn(i,emblem(i)+`<span><small>${skills[i]}</small><b>${names[i]}</b>
          <i>${earned(i)?grade(y.rank[i])+'　'+y.won[i]+'승':'첫 성공 · '+titles[i]+'등'}</i></span>`+
          (today.includes(i)?'<strong class="'+(missing.includes(i)?'':'done')+'">'+(missing.includes(i)?'오늘':'✓')+'</strong>':''),
          'data-play="'+i+'" '+style(i))).join('')}</div></div>`,'mfHub',null,direct);
  }
  async function album(start){
    const y=Y();let id=start>=0?start:0;
    for(;;){
      const r=y.rank[id],cost=r===1?12:30;
      const cmd=await screen(`<section class="mfPaper mfAlbum" ${style(id)}>
        <header>내 등불　${y.rank.filter(Boolean).length} / 8　${dust()}${btn('back','닫기')}</header>
        <div class="mfDisplay"><div class="mfCase">${ids.map(i=>btn(i,emblem(i)+'<small>'+titles[i]+'등</small><b>'+grade(y.rank[i])+'</b>',
          'data-lamp="'+i+'" class="'+(earned(i)?'':'dim ')+(i===id?'selected':'')+'"')).join('')}</div>
        <div class="mfItem">${emblem(id)}<h2>${titles[id]}등</h2>
        <p>${names[id]}　·　${y.won[id]}승<br>${r?'최고 '+labels(id)[y.best[id]-1]+'　·　혼자 완벽하게 '+y.clean[id]+'번':'이 놀이에서 처음 이기면 받아.'}</p>
        <div class="mfActions">${r?btn('equip',y.favorite===id?'동행 중':'데려가기',y.favorite===id?'disabled':'')+ (r<3?btn('up','꾸미기 ✦ '+cost,y.dust<cost?'disabled':''):'<b>최고 등급</b>'):btn('game','도전하기')}</div>
        <small>${r===3?'금빛 고리가 생겼어.':r?'별가루를 써서 '+(r===1?'비단 술을 달아 줘.':'금빛 고리를 더해 줘.'):'등불을 고르면 깨비와 함께 다녀.'}</small></div></div></section>`,'mfCenter');
      if(cmd==='leave')return cmd;
      if(cmd==='back')return;
      if(cmd==='game')return id;
      if(cmd==='up'&&r&&r<3&&y.dust>=cost){y.dust-=cost;y.rank[id]++;save()}
      if(cmd==='equip'&&r){y.favorite=id;save()}
      if(ids.includes(+cmd))id=+cmd;
    }
  }
  function level(id,midGame=false){
    const y=Y();
    return screen(`<section class="mfPaper mfLevels" ${style(id)}><header>${emblem(id)}<h2>${names[id]}</h2>${btn('back',midGame?'계속 풀기':'목록','data-kn="back"')}</header>
      <p>${midGame?'다른 단계를 고르면 새 문제로 바뀌어.':earned(id)?'최고 기록　'+labels(id)[y.best[id]-1]+'　·　'+y.won[id]+'승':'처음 이기면 '+titles[id]+'등을 받아.'}</p>
      <div class="mfChoices">${labels(id).map((v,i)=>btn(i,`<b>${v}</b><small>${detail[id][i]}</small><i>✦ ${base(id,i)}</i>`,
      'data-kn="'+i+'" class="'+(i===y.level[id]?'selected':'')+'"')).join('')}</div>
      <small>힌트와 실수 없이 풀면 별가루 2개 더!</small></section>`,'mfCenter');
  }
  const prompt=['조각을 고르고, 첫 블록에 찍힌 점을 놓을 칸을 눌러 봐.','계산식의 빈칸을 왼쪽부터 채워 줘.','돌을 돌려 파란 샘물을 별까지 보내 줘.','같은 그림 두 개를 찾아 등을 켜 줘.','','','숨은 규칙을 찾고 빈칸을 차례대로 채워 봐.','같아 보이는 부적에서 다른 무늬를 모두 찾아 줘.'];
  function play(id,l,story){
    const g=G(),y=Y(),q=make(id,l,y.history);
    y.level[id]=l;save();
    FESTIVAL.reset(id);
    return new Promise(resolve=>{
      const m=g.modal(`<section class="mfShell mfPlay" ${style(id)}>
        <div class="mfTalk"><div class="mfKicker">${story?(id===5?'달빛 장터':'돌다리　'+(id+1)+' / 3'):skills[id]}${btn('level',labels(id)[l]+' ▾','class="mfSwitch"')}</div>
          <h2>${names[id]}</h2><p role="status">${prompt[id]}</p>
          <div class="mfMeter"><i></i></div>
          <div class="mfTools"><button class="mfHelp">힌트</button><button class="mfUndo" hidden>한 수 뒤로</button><button class="mfExit">${story?'나중에':'목록'}</button></div>
        </div><div class="mfFrame"><div class="mfBoard game${id}"></div></div>${leaveButton()}
      </section>`,'mfScene');
      const $=s=>m.querySelector(s),board=$('.mfBoard'),help=$('.mfHelp');
      let hints=0,misses=0,done=false,asking=false,dispose=()=>{};
      function close(result){if(!m.isConnected)return;done=true;dispose();g.closeModal(m);resolve(result)}
      $('.mfLeave').onclick=()=>close('leave');
      $('.mfExit').onclick=()=>close('back');
      let pause=()=>{},resume=()=>{};
      $('.mfSwitch').onclick=async()=>{
        if(done||m.hidden)return;
        pause();m.hidden=true;
        const selection=await level(id,true);
        if(selection==='leave')close('leave');
        else if(selection==='back'||+selection===l){m.hidden=false;resume()}
        else close({switchTo:+selection});
      };
      const say=t=>$('p').textContent=t;
      function progress(v){
        $('.mfMeter i').style.width=100*Math.min(1,v)+'%';
        FESTIVAL.advance(v);
        asking=false;help.textContent='힌트';
      }
      const context={board,say,progress,story,
        onPause:(stop,start)=>{pause=stop;resume=start},active:()=>m.isConnected&&!done,
        miss:t=>{misses++;say(t);board.classList.remove('oops');void board.offsetWidth;board.classList.add('oops')},
        undo:(f,title='한 수 뒤로')=>{const b=$('.mfUndo');b.hidden=false;b.textContent=title;b.onclick=f},
        tip:(explain,assist)=>{
          help.onclick=()=>{
            if(done)return;
            hints++;
            if(!asking){
              say(typeof explain==='function'?explain():explain);asking=true;help.textContent='한 수 도움';
            }else{
              asking=false;help.textContent='힌트';assist();
            }
          };
        },
        win:async()=>{
          if(done)return;
          done=true;
          const result=award(id,l,hints,misses,story);
          progress(1);m.classList.add('mfWin');
          m.querySelectorAll('button:not(.mfLeave)').forEach(b=>b.disabled=true);
          say(result.first?titles[id]+'등을 얻었어!　✦ +'+result.amount:'깨비가 건넜어!　별가루 +'+result.amount);
          await g.wait(matchMedia('(prefers-reduced-motion: reduce)').matches?700:2110);
          if(m.isConnected)close(result);
        }};
      dispose=MOON_BOARDS[id](context,q,l)||dispose;
    });
  }
  function result(id,l,r){
    const higher=l+1<labels(id).length;
    return screen(`<section class="mfPaper mfResult" ${style(id)}>
      ${emblem(id)}<small>${names[id]}　·　${labels(id)[l]}　·　${Y().won[id]}승</small>
      <h2>${r.first?titles[id]+'등을 얻었어!':r.clean?'한 번에 해냈어!':'다리를 건넜어!'}</h2>
      <b>✦ 별가루 +${r.amount}</b>
      <p>기본 ${base(id,l)}${r.clean?'　·　완벽 +2':''}${r.daily?'　·　오늘의 세 등불 +12':''}　/　보유 ${Y().dust}</p>
      <div class="mfActions">${btn('again','새 문제','data-kn="again"')}${higher?btn('up','한 단계 위'):''}${btn('level','난이도')}${btn('album','내 등불')}${btn('back','목록','data-kn="back"')}</div>
      </section>`,'mfCenter',Y().won[id]%3===1?'木一水友光力中心'[id]:null);
  }
  async function yard(direct=false){
    FESTIVAL.begin();
    try{
      outer:for(;;){
        let id=await menu(direct);
        if(id==='exit')return;
        if(id==='album'){id=await album(Y().favorite);if(id==null)continue}
        if(id==='leave')return id;
        id=+id;
        let l,action='level';
        for(;;){
          if(action==='level'){
            const input=await level(id,false);
            if(input==='leave')return input;
            if(input==='back')continue outer;
            l=+input;
          }
          const r=await play(id,l,false);
          if(r==='leave')return r;
          if(r==='back')continue outer;
          if(r.switchTo!=null){l=r.switchTo;action='again';continue}
          action=await result(id,l,r);
          if(action==='leave')return action;
          if(action==='up')l++;
          if(action==='back')continue outer;
          if(action==='album'){
            const next=await album(id);if(next==null)continue outer;
            if(next==='leave')return next;
            id=next;action='level';
          }
        }
      }
    }finally{FESTIVAL.end();NIGHT_ART.dress()}
  }
  async function storyGame(id){
    let l=Y().level[id];
    for(;;){
      const result=await play(id,l,true);
      if(result==='leave')return result;
      if(result==='back')return false;
      if(result.switchTo==null)return true;
      l=result.switchTo;
    }
  }
  async function cross(){
    FESTIVAL.begin();
    try{
      const r=G().S.night;
      while(r.bridge<3){
        const result=await storyGame(r.bridge);
        if(result!==true)return result;
      }
      return true;
    }finally{FESTIVAL.end();NIGHT_ART.dress()}
  }
  async function drum(){
    FESTIVAL.begin();
    try{return await storyGame(5)}finally{FESTIVAL.end();NIGHT_ART.dress()}
  }
  window.NIGHT_YARD={read,yard,cross,drum,leaveButton};
})();

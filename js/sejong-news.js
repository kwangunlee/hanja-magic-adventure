// 누리의 세종신문. 이야기에서 이미 만난 말로 기사를 편집한다.
// 한 성어당 두 편의 발행·첫 시도 기록과 미완성 원고 한 편만 저장한다.
(() => {
  const data=SJ_ARTICLES,{mix}=SJ_PLAY,empty=()=>({turn:0,byId:{}});
  let all,byName;
  function init(park){
    all=[...park,...SJ_LETTERS.jobs];
    byName=Object.fromEntries(all.map(t=>[t.name,t]));
  }
  const db=s=>s.sjNews?.byId&&Number.isSafeInteger(s.sjNews.turn)?s.sjNews:empty();
  const known=(s,sample)=>all.filter(t=>sample||s.flags[t.id]);
  const sum=v=>(v&1)+((v>>1)&1);
  function stats(s,sample=false){
    const rows=known(s,sample).map(t=>db(s).byId[t.id]||{});
    return {seen:rows.length,printed:rows.reduce((v,r)=>v+sum(r.issues),0),
      solo:rows.filter(r=>r.solo).length,spaced:rows.filter(r=>r.spaced).length,
      repeat:rows.filter(r=>r.again).length};
  }
  function gloss(t){
    return `<details class="sjGloss"><summary>글자끼리 이어 읽기</summary><p>${data[t.name].gloss}</p></details>`;
  }
  const spaced=(s,r)=>r&&((s.day||1)>r.day||db(s).turn-r.last>=2);
  // 중간에 다른 기사 두 편을 다루거나 게임 속 다음 날이 되면 다시 꺼낸다.
  function choose(s,pool){
    const store=db(s);
    const rank=t=>{
      const r=store.byId[t.id];
      if(!r)return 1;
      if(spaced(s,r))return r.issues===3?3:r.again?0:2;
      return r.last===store.turn?6:5;
    };
    return mix(pool).sort((a,b)=>rank(a)-rank(b)||(store.byId[a.id]?.last||0)-(store.byId[b.id]?.last||0))[0];
  }
  function start(s,pool){
    const store=s.sjNews=db(s),p=store.draft;
    if(p&&pool.some(t=>t.id===p.id)&&[0,1].includes(p.issue)&&[0,1,2].includes(p.extra)&&
      Array.isArray(p.opts)&&p.opts.includes(p.id)&&p.opts.every(id=>all.some(x=>x.id===id))&&Array.isArray(p.marked))return p;
    const t=choose(s,pool),r=store.byId[t.id];
    const alt=byName[data[t.name].compare];
    const opts=[t.id,alt.id];
    // 어려움에서도 세 번째 말은 이미 배운, 이 장면과 겹치지 않는 뜻을 고른다.
    const third=['조삼모사','반신반의','청출어람','수주대토'].map(n=>byName[n]).find(x=>!opts.includes(x.id)&&pool.includes(x));
    if(s.diff==='hard'&&third)opts.push(third.id);
    return store.draft={id:t.id,issue:r?1-r.issue:0,extra:Math.floor(Math.random()*3),opts:mix(opts),marked:[],help:false,head:false};
  }
  function publish(s){
    const store=db(s),p=store.draft,old=store.byId[p.id],mask=1<<p.issue;
    // 같은 문장을 외워서 맞힌 것과 다른 문맥에서 다시 판단한 것을 구별한다.
    const delayed=!p.help&&spaced(s,old)&&!!(old.issues&(3^mask));
    store.byId[p.id]={issues:(old?.issues||0)|mask,solo:(old?.solo||0)|(p.help?0:mask),
      spaced:!!old?.spaced||!!delayed,again:p.help,day:s.day||1,issue:p.issue,last:++store.turn};
    delete store.draft;
    return delayed;
  }
  const mast=`<svg class="snMark" viewBox="0 0 98 56" aria-hidden="true"><circle cx="73" cy="15" r="12" fill="#eead46"/><path d="M3 33Q25 7 51 32T95 30V41H3" fill="#86b4a7"/><path d="M5 44H93M8 44Q47 -1 90 44M21 33V44M36 26V44M61 26V44M76 33V44" fill="none" stroke="#204b50" stroke-width="3"/><path d="M17 49H67M33 53H81" stroke="#2c8580" stroke-width="2"/></svg>`;
  const nib=`<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 20L21 5Q24 2 27 5T27 11L12 26L3 29Z" fill="#ffca64" stroke="#193d40" stroke-width="2"/><path d="M17 9L23 15M6 20L12 26M4 29L7 26" stroke="#193d40" stroke-width="2"/></svg>`;
  const reports=(p,article)=>{
    const lines=[article.a,article.b];lines.splice(p.extra,0,article.detail);return lines;
  };
  const label=(s,sample)=>{
    const r=stats(s,sample);
    return '발행 '+r.printed+' / '+r.seen*2+'편';
  };
  // 그림 신문은 기존 원고를 덮지 않고 별도로 모은다.
  const pictureCount=(s,sample=false)=>known(s,sample).reduce((n,t)=>n+sum(s.sjPictureNews?.[t.id]||0),0);
  async function pictures(s,pool,sample){
    const F=SJ_FIRST,memo=sample?{}:(s.sjPictureNews??={});
    const printed=()=>pool.reduce((n,t)=>n+sum(memo[t.id]||0),0);
    let last;
    for(;;){
      const t=mix(pool).sort((x,y)=>score(x)-score(y))[0];
      function score(t){return 3*sum(memo[t.id]||0)+(t===last?1:0)}
      const a=F.tale(t),n=memo[t.id]===1?1:memo[t.id]===2?0:Math.floor(Math.random()*2);
      const other=all.find(u=>u.name===data[t.name].compare);
      const label=x=>x.name+'<small>'+F.tale(x).meaning+'</small>';
      const go=await F.ask('그림 신문　'+printed()+' / '+(2*pool.length),a.pic,a.news[n],label(t),label(other),a.meaning,[['shelf','내 그림 신문']],'어울리는 말을 골라 봐.');
      if(go==='close')return;
      if(go==='shelf'){
        const rows=pool.flatMap(x=>F.tale(x).news.map((line,i)=>memo[x.id]&(1<<i)?`<details><summary>${x.name} · ${line}</summary>${F.tale(x).meaning}</details>`:''));
        if(await F.page('내 그림 신문',rows.join('')||'<p>제목을 고르면 여기에 모여.</p>',[['next','신문 만들기']])==='close')return;
        continue;
      }
      memo[t.id]=(memo[t.id]||0)|(1<<n);last=t;
      if(!sample)GAME_API.save();
      if(await F.page('신문 완성!　'+printed()+' / '+(2*pool.length),F.ribbon(t)+'<p>'+a.news[n]+'</p>',[['next','한 편 더'],['close','그만하기']])!=='next')return;
    }
  }
  async function open(sample=false){
    const g=GAME_API,s=g.S,pool=known(s,sample);
    if(!pool.length)return;
    if(SJ_FIRST.on(s))return pictures(s,pool,sample);
    const lookup=id=>all.find(x=>x.id===id);
    const save=()=>{if(!sample)g.save()};
    const m=g.modal('','snWrap');
    return new Promise(resolve=>{
      let state,from;
      const frame=(title,body,tools='')=>{
        m.innerHTML=`<section class="snPage" role="dialog" aria-label="누리의 세종신문">
          <header>${mast}<strong>세종신문</strong><small>${sample?'체험 · 저장 안 됨':label(s,sample)}</small>
          ${tools}<button data-news="close">닫기</button></header>
          <div class="snDesk"><h2 tabindex="-1">${title}</h2>${body}</div></section>`;
        m.querySelector('h2').focus({preventScroll:true});
      };
      function library(){
        state='library';
        const r=stats(s,sample),turn=db(s).turn;
        const copies=pool.filter(t=>db(s).byId[t.id]).sort((a,b)=>db(s).byId[b.id].last-db(s).byId[a.id].last);
        frame('누리의 편집 수첩',`<div class="snProgress">
          <div><b>${r.seen}개</b>이야기에서 만남</div><div><b>${r.solo}개</b>도움 없이 발행</div><div><b>${r.spaced}개</b>나중에 다른 기사도 성공</div></div>
          <p>같은 말을 여러 번 맞혀도 한 개로 세어. 다른 기사 두 편을 내거나 게임에서 하루가 지나면 다시 만날 수 있어.</p>
          ${turn?'':'<p>아직 발행한 기사가 없어. 제목을 고르고 근거 두 줄에 밑줄을 그어 봐.</p>'}
          <div class="snArchive">${copies.map(t=>{
            const rec=db(s).byId[t.id];
            return [0,1].filter(i=>rec.issues&(1<<i)).map(i=>`<button data-copy="${t.id}" data-issue="${i}"><small>${data[t.name].stories[i].title}</small><b>${t.name}</b>${rec.solo&(1<<i)?'혼자 발행한 적 있어':'도움받아 발행'}</button>`).join('');
          }).join('')}</div>`,'<button class="snGo" data-news="edit">편집하기</button>');
      }
      function print(t,issue,help,delayed){
        state='print';
        const d=data[t.name],a=d.stories[issue];
        frame(a.title,`<div class="snSpread"><article><div class="snWord">${[...t.word].map((x,i)=>`<div><b>${x}</b>${t.name[i]}</div>`).join('')}</div>
          <p>${d.gloss}</p><p class="snInk">${t.meaning}</p></article>
          <aside><b class="snSeal">${from?'다시 읽기':help?'함께 발행':delayed?'다시 해냈어':'발행 완료'}</b>
          <p>${a.a} ${a.b}</p><p class="snReason">${a.reason}</p></aside></div>
          <footer><span>${from?'발행한 기사야.':help?'다음에는 다른 장면에서 만나자.':delayed?'시간이 지난 뒤 다른 기사에서도 찾아냈어!':'제목과 근거를 스스로 골랐어!'}</span>
          <button data-news="library">신문철</button>${from?'':'<button class="snGo" data-news="edit">다음 기사</button>'}</footer>`);
      }
      const feedback=text=>{m.querySelector('.snHint').textContent=text};
      function practice(){
        state='edit';from=false;
        const p=start(s,pool),t=lookup(p.id),d=data[t.name],a=d.stories[p.issue];
        const action=p.head?'② 제목을 뒷받침하는 두 줄을 눌러 봐.':'① 누리의 메모에 가장 잘 맞는 제목은?';
        frame(a.title,`<div class="snSpread"><article><div class="snNotes">${reports(p,a).map((x,i)=>`<button data-line="${i}" aria-pressed="${p.marked.includes(i)}" ${p.head?'':'disabled'}><span>${i+1}</span><u>${x}</u></button>`).join('')}</div></article>
          <aside><p class="snAsk">${nib}${action}</p>
          <div class="snTypes">${p.head?`<strong>${t.name}</strong><button data-news="check" class="snGo">발행하기</button>`:p.opts.map(id=>`<button data-title="${id}">${lookup(id).name}</button>`).join('')}</div>
          <div class="snHint" role="status">${p.help?d.ask:p.head?'설명에 꼭 필요한 문장 두 개만 표시해.':'제목을 고르면 중요한 문장에 밑줄을 그을 수 있어.'}</div>
          <button class="snHelp" data-news="help">누리의 힌트</button></aside></div>`,
          '<button data-news="library">신문철</button>');
        save();
      }
      m.onclick=e=>{
        const btn=e.target.closest('button');if(!btn||btn.disabled||!m.contains(btn))return;
        const {news,title,line,copy,issue}=btn.dataset;
        if(news==='close'){g.closeModal(m);resolve();return}
        g.AU.play('click');
        if(news==='library')return library();
        if(news==='edit')return practice();
        if(state==='library'&&copy){from=true;return print(lookup(copy),+issue)}
        if(state!=='edit')return;
        const p=db(s).draft,t=lookup(p.id),d=data[t.name];
        if(news==='help'){
          p.help=true;
          feedback(p.head?d.ask+' 장소나 색깔 같은 곁가지는 빼도 뜻이 통할까?':p.opts.map(id=>lookup(id).name+' · '+lookup(id).meaning).join(' '));
        }else if(title&&!p.head){
          if(title===t.id){p.head=true;return practice()}
          p.help=true;feedback(lookup(title).name+' · '+lookup(title).meaning+' '+d.ask);
        }else if(p.head&&line!==undefined){
          const i=+line;
          if(p.marked.includes(i))p.marked=p.marked.filter(k=>k!==i);
          else if(p.marked.length===2)return feedback('표시를 지우고 싶은 줄을 다시 눌러 봐.');
          else p.marked.push(i);
          btn.setAttribute('aria-pressed',String(p.marked.includes(i)));
          feedback(p.marked.length===2?'두 줄을 골랐어. 발행하기를 눌러 봐.':p.marked.length+' / 2줄을 골랐어.');
        }else if(p.head&&news==='check'){
          if(p.marked.length!==2)return feedback('중요한 문장 두 줄을 골라 줘.');
          if(!p.marked.includes(p.extra)){
            const delayed=publish(s);save();g.AU.play('learn');return print(t,p.issue,p.help,delayed);
          }
          p.help=true;feedback((p.extra+1)+'번을 빼고도 뜻이 통해. '+d.ask);
        }
        save();
      };
      practice();
    });
  }
  window.SJ_NEWS={init,stats,gloss,open,pictureCount};
})();

// 내 정보와 전투 주머니가 같은 아이템 수량과 효과를 표시한다.
(() => {
  const kit = window.GEAR;
  const game = () => window.GAME_API;
  const symbols = {
    ink:'<path fill="#cc8951" d="M17 4h14v9H17z"/><path fill="#58bfc5" d="M15 11h18v6l6 8v13l-5 5H14l-5-5V25l6-8z"/><path fill="#22375f" d="M12 27q5-4 12-1t12-1v12l-4 3H16l-4-3z"/><path fill="#ffdf80" d="M13 11h22v5H13z"/><path stroke="#fff" d="M17 23l-2 3v6"/>',
    peach:'<path fill="#66a85a" d="M24 17Q19 3 5 6q5 13 19 11Q33 3 43 6q-2 12-19 11"/><path fill="#fb8677" d="M24 15C7 5-4 33 24 43c28-10 17-38 0-28Z"/><path fill="none" d="M24 15q7 7 3 16"/><path stroke="#ffeac3" stroke-width="4" d="M12 26q0-5 5-6"/>',
    rice:'<path fill="#fff8dc" d="M6 33 17 10q7-9 14 0l11 23q3 9-8 9H14Q3 42 6 33Z"/><path fill="#295452" d="M16 27h16v15H16z"/><path stroke="#c19959" d="m20 18 2 1m4-5 2 2m2 6 2-1m-19 8 1-2"/>'
  };
  function icon(id) {
    const w=kit.brushes[id];
    const drawing=w ? `<g transform="rotate(38 24 24)"><rect x="20" y="3" width="8" height="28" rx="3" fill="${w.color}"/><path fill="#ffd35b" d="M19 6h10v4H19zm0 19h10v5H19z"/><path fill="#fff4cc" d="M20 30h8q4 8-8 16c2-6-6-8 0-16Z"/><path fill="#2b293f" d="M19 39q6-1 9-4l-8 11Z"/></g>` : symbols[id];
    return `<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#4e3028" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
  }
  const tabs = {status:'능력치',weapons:'무기',pocket:'주머니'};
  function pocket(s,b) {
    const k=kit.ensure(s);
    const list=Object.entries(kit.items).map(([id,item])=>{
      const a=kit.action(s,id,b);
      return `<div class="kitRow">${icon(id)}<div><b>${item.name} × ${k.stock[id]}</b><small>${item.text}</small></div>
        <button type="button" class="btn sm" data-use="${id}" ${a.amount?'':'disabled'}>${a.reason || '사용하기'}</button></div>`;
    }).join('');
    const help=b ? '한 턴에 하나씩 쓸 수 있어요. 사용 후에도 주문을 고를 수 있어요.' :
      '복주머니를 줍거나 전투에서 이겨요. 9개가 차면 동전 1개로 받아요.' +
      (s.flags.got_bag ? '' : '<br>생물과 인형을 담을 가방은 5단지 우리 집에서 엄마께 받아요.');
    return list+'<p class="kitHint">'+help+'</p>';
  }
  function weapons(s) {
    return Object.entries(kit.brushes).map(([id,w])=>{
      const current=kit.weapon(s)===id, owned=kit.owns(s,id);
      const detail=owned ? w.text : w.hint+' · '+w.text;
      return `<div class="kitRow${current?' worn':''}${owned?'':' locked'}">${icon(id)}<div><b>${w.name}</b><small>${detail}</small></div>
        <button type="button" class="btn sm" data-equip="${id}" ${owned&&!current?'':'disabled'}>${current?'장착 중':owned?'장착':'잠김'}</button></div>`;
    }).join('');
  }
  function status(s) {
    const stats=kit.stats(s), k=kit.ensure(s);
    const rows=[
      ['다음 전투 체력',stats.startHp+' / '+stats.hp],['공격 주문',Math.round(stats.attack*100)+'%'],
      ['기운',Math.round(s.energy)+' / 100'],['다음 전투 먹물',stats.ink+' / 10'],
      ['배운 한자',s.learned.length+' / '+DATA.ORDER.length],['복주머니',Object.keys(k.found).length+'개']
    ];
    const levels={easy:'쉬움',normal:'보통',hard:'어려움'};
    return '<dl class="kitStats">'+rows.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+
      `</dl><div class="kitDiff" role="group" aria-label="난이도">난이도 ${Object.entries(levels).map(([k,name])=>
        `<button type="button" data-level="${k}" aria-pressed="${s.diff===k}">${name}</button>`).join('')}</div>
      <p class="kitHint">${s.diff==='easy'?'따라 쓰기 · 힌트 많이':s.diff==='hard'?'안 보고 쓰기':'따라 쓰기'} · 기본 먹물 ${stats.baseInk}칸, 다음 턴마다 +${stats.regen}.<br>먹물이 모자라면 一을 써서 1칸을 채워요.</p>`;
  }
  function open(tab='status', b=null, afterUse=null) {
    const g=game(), s=window.LIFE.ensure(), e=g.E;
    if (!document.getElementById('ov').hidden || (!b && (g.depth || g.EN.mode!=='explore'))) return;
    const wasFrozen=e.frozen, origin=document.activeElement;
    if(!b) { e.frozen=true; e.target=null; e.vx=e.vz=0; e.keys={}; }
    const m=g.modal(`<section class="profile${b?' inFight':''}" role="dialog" aria-modal="true" aria-label="${b?'전투 주머니':'내 정보'}">
      <header><h2>${b?'전투 주머니':'내 정보'}</h2><span>동전 ${s.coins || 0}개</span><button class="btn sm" type="button" data-close>닫기</button></header>
      <div class="profileBody"><aside></aside><div class="kitMain"><nav></nav><div class="kitContent"></div><div class="kitNotice" role="status"></div></div></div>
      </section>`,'profileModal');
    const find=selector=>m.querySelector(selector);
    if(!b) {
      const pic=g.EN.icon(s.gender==='girl'?'heroGirl':'heroBoy');
      const next=g.nextLevel(s.lv);
      find('aside').innerHTML=`<div class="heroView"><div class="heroSun"></div>${pic ? `<img alt="" src="${pic}">` : '<b style="position:relative;color:#64442b">모험가</b>'}</div>
        <h3><span>Lv ${s.lv}</span> <b></b></h3>
        <progress max="${next}" value="${s.xp}"></progress><small>경험치 ${s.xp} / ${next}</small>
        <button type="button" class="equipped" data-tab="weapons"></button>`;
      find('h3 b').textContent=s.name;
      find('nav').innerHTML=Object.entries(tabs).map(([key,label])=>`<button type="button" data-tab="${key}">${label}</button>`).join('');
    }
    function draw(message='') {
      if(!b){
        const id=kit.weapon(s);
        find('.equipped').innerHTML=icon(id)+kit.brushes[id].name;
        m.querySelectorAll('nav button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.tab===tab)));
      }
      find('.kitContent').innerHTML=tab==='status'?status(s):tab==='weapons'?weapons(s):pocket(s,b);
      find('.kitNotice').textContent=message;
    }
    function close(){
      document.removeEventListener('keydown',key,true);
      g.closeModal(m);
      if(!b) e.frozen=wasFrozen || g.depth>0;
      origin?.focus?.({preventScroll:true});
    }
    function key(event) {
      if(event.key==='Escape'){ event.preventDefault(); close(); }
      if(event.key==='Tab'){
        const focusable=[...m.querySelectorAll('button:enabled')];
        const first=focusable[0],last=focusable[focusable.length-1];
        if (event.shiftKey && document.activeElement===first) {event.preventDefault();last.focus();}
        else if (!event.shiftKey && document.activeElement===last) {event.preventDefault();first.focus();}
      }
    }
    m.onclick=event=>{
      const btn=event.target.closest('button');
      if(!btn||btn.disabled)return;
      const d=btn.dataset;
      g.AU.play('click');
      if(btn.hasAttribute('data-close')) return close();
      if(d.tab) {tab=d.tab; draw();return;}
      if(!b && d.level && ['easy','normal','hard'].includes(d.level)){
        if(s.diff===d.level)return;
        s.diff=d.level;
        g.save();
        draw(document.getElementById('saveWarning').hidden ? s.name+' · '+btn.textContent+' 적용' : '저장 공간을 확인해 주세요.');
        find('[data-level="'+s.diff+'"]').focus({preventScroll:true});
        return;
      }
      if(d.equip && kit.equip(s,d.equip)){
        g.save();draw(kit.brushes[d.equip].name+' 장착 · '+kit.brushes[d.equip].text);
        find('nav [data-tab="weapons"]').focus({preventScroll:true});
      }
      if(d.use){
        const n=kit.use(s,d.use,b);
        if(!n)return;
        const text=kit.items[d.use].name+' · '+kit.items[d.use].text.split('+')[0]+'+'+Math.round(n);
        g.AU.play('heal');g.save();g.updateHud();
        if(b){close();afterUse(text);return;}
        draw(text);find('nav [data-tab="pocket"]').focus({preventScroll:true});
      }
    };
    document.addEventListener('keydown',key,true);
    draw();find('[data-close]').focus({preventScroll:true});
  }
  window.PROFILE={open};
})();

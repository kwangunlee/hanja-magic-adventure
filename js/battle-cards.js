// 같은 분류표를 선택창과 교체 도감, 행동 판정에서 함께 쓴다.
(() => {
  const D = window.DATA;
  const groups = [
    ['공격', '#ff9976', 'atk ult banish king assist1', 'M4 16 15 5l6-2-2 6L8 20M4 12l8 8M3 21l5-5'],
    ['강화', '#ffd16b', 'big power', 'm4 12 8-8 8 8M4 20l8-8 8 8'],
    ['상태', '#d3b1ff', 'stop weak', 'M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2Z'],
    ['회복', '#8aefc1', 'heal', 'M12 20C-9 7 8 0 12 8C16 0 33 7 12 20ZM12 10v6M9 13h6'],
    ['방어', '#8fdcff', 'shield first', 'M12 2 4 5v7q0 6 8 10 8-4 8-10V5ZM12 6v12'],
    ['특수', '#fdbeda', 'study ink reset', 'M4 18h16M7 15l-3-9 5 4 3-7 3 7 5-4-3 9Z']
  ].map(([name,color,kinds,path]) => ({name,color,kinds:kinds.split(' '),
    icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'}));
  const group = c => groups.find(g => g.kinds.includes(D.HANJA[c].k));
  const attack = c => c === '水力' || group(c) === groups[0];
  const surge = {k:'atk',el:'水',name:'수력',cost:4,pow:38,all:1,desc:'흐르는 물의 힘으로 모든 적을 치고, 다음 한 번의 피해를 줄여요. 두 글자를 다 쓰면 먹물이 들어요.'};
  const spell = c => c === '水力' ? surge : D.HANJA[c];
  function explain(ch,b,target,element) {
    const h=spell(ch), hit=attack(ch);
    const notes=[ch==='水力'?'두 글자 공격':group(ch).name, '먹물 '+h.cost];
    if (h.pow) notes.push('기본 위력 '+h.pow+(h.hits?' × '+h.hits:''));
    if (h.k==='heal') notes.push('최대 체력의 '+Math.round(h.pct*100)+'%');
    if (h.k==='atk' && !h.all && target) {
      const m=element(h.el,target.el);
      if (target.veilKey && !target.veilOff && !h.pierce) notes.push('장막이 막아요');
      else if (m!==1) notes.push(target.el+' 상대 '+m+'배');
    }
    if (hit && (b.big>1 || b.power)) notes.push('강화 '+b.big*(b.power?1.5:1)+'배');
    const extra=hit?'':(b.hp===b.max && h.k==='heal'?'지금은 체력이 가득 찼어요.':'뒤이어 공격할 수 있어요.');
    return {summary:notes.join(' · '),desc:h.desc.split('탐험')[0].trim(),extra};
  }
  function shelves(list,card) {
    return groups.map(g => {
      const cards = list.filter(c => group(c) === g);
      if (!cards.length) return '';
      return `<section class="spellRack" aria-label="${g.name}" style="--tint:${g.color}">
        <div class="rackName">${g.icon}${g.name}</div><div class="rackRow">${cards.map(card).join('')}</div></section>`;
    }).join('');
  }
  function bind(node,select,exchange) {
    let hold, blockClick = false;
    const cancel = () => { if (hold) { clearTimeout(hold.timer); hold.button.classList.remove('holding'); hold = null; } };
    node.onpointerdown = e => {
      cancel();
      const button = e.target.closest('button[data-c]');
      if (!button || e.button !== 0 || !e.isPrimary) return;
      blockClick = false;
      const ch = button.dataset.c;
      button.classList.add('holding');
      button.setPointerCapture(e.pointerId);
      hold = {button,x:e.clientX,y:e.clientY,timer:setTimeout(() => {
        cancel();
        blockClick = true;
        if (button.isConnected) exchange(ch);
      },520)};
    };
    node.onpointermove = e => {
      if (hold && Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>9) { blockClick=true; cancel(); }
    };
    node.onpointerup = node.onpointercancel = node.onlostpointercapture = cancel;
    node.addEventListener('scroll',cancel,{passive:true});
    node.oncontextmenu = e => e.preventDefault();
    node.onkeydown = e => {
      if (e.shiftKey && e.key==='Enter' && e.target.dataset.c) { e.preventDefault(); exchange(e.target.dataset.c); }
    };
    node.onclick = e => {
      const button = e.target.closest('button[data-c]');
      if (!button || (blockClick && e.detail)) return;
      select(button.dataset.c,button.getAttribute('aria-disabled')==='true');
    };
  }
  // 새 카드를 한 번 더 확인한 뒤 선택. 배우지 않았거나 이미 붓통에 있는 글자는 제외한다.
  function book({ch,owned,deck,modal,closeModal,change,esc}) {
    const available = D.ORDER.filter(c => owned.includes(c) && !deck.includes(c));
    const options = groups.filter(g => available.some(c => group(c)===g));
    const m = modal(`<section role="dialog" aria-modal="true" aria-label="한자 도감" class="mcard swapBook">
      <header><h2>한자 도감 <small>${ch} 교체</small></h2><button class="btn sm" id="keepCard">닫기</button></header>
      <nav><button aria-pressed="true">전체</button>${options.map(g=>'<button aria-pressed="false">'+g.name+'</button>').join('')}</nav>
      <div class="swapGrid"></div><footer><div aria-live="polite"></div><button class="btn gold sm" id="swapCard" disabled>교체</button></footer>
      </section>`);
    const grid=m.querySelector('.swapGrid'),confirm=m.querySelector('#swapCard');
    const close=()=>closeModal(m);
    const info=c=>{
      const h=D.HANJA[c];
      m.querySelector('footer div').innerHTML=`<strong>${c} · ${esc(h.hun)} ${esc(h.eum)} · 먹물 ${h.cost}</strong> ${esc(h.desc)}`;
      confirm.disabled=c===ch;
      confirm.textContent=c===ch?'교체':ch+' → '+c;
      confirm.onclick=()=>{close();change(c)};
    };
    const view=g=>{
      info(ch);
      grid.innerHTML=available.filter(c=>!g||group(c)===g).map(c=>{
        const h=D.HANJA[c];
        return `<button data-pick="${c}" style="--tint:${group(c).color}" aria-pressed="false"><b>${c}</b><span>${esc(h.hun)} ${esc(h.eum)}</span><small>${group(c).name} · ${h.cost}</small></button>`;
      }).join('')||'<p>배운 한자가 모두 붓통에 있어요. 새 글자를 배우면 여기서 바꿀 수 있어요.</p>';
      grid.scrollTop=0;
    };
    grid.onclick=e=>{
      const b=e.target.closest('button'); if(!b)return;
      grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      b.setAttribute('aria-pressed','true'); info(b.dataset.pick);
    };
    m.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{
      m.querySelector('nav [aria-pressed=true]').setAttribute('aria-pressed','false');
      b.setAttribute('aria-pressed','true');view(options[i-1]);
    });
    m.querySelector('#keepCard').onclick=close;
    m.onkeydown=e=>{if(e.key==='Escape')close()};
    view();m.querySelector('#keepCard').focus({preventScroll:true});
  }
  window.SPELLS={shelves,attack,bind,book,spell,group,explain};
})();

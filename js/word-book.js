// 도감과 전투가 같은 조합기를 사용한다. 글자 선택은 무료이고 실제 주문만 먹물을 쓴다.
(() => {
  const {words,all,known,discover,lock}=WORDS;
  const H=DATA.HANJA;
  function open({s,b,modal,closeModal,save,cast,after,trial,lead,library}) {
    const found=()=>known(s);
    const letters=Array.from(new Set([...s.deck,...s.learned])).filter(c=>H[c]&&s.learned.includes(c));
    const possible=all.filter(h=>[...h.key].every(c=>letters.includes(c)));
    const m=modal(`<section class="codex" role="dialog" aria-label="단어마법" aria-modal="true">
      <header><button data-tab="mix">조합하기</button><button data-tab="list">마법도감 <span></span></button>
      <small></small><button id="wordClose" aria-label="닫기">닫기</button></header>
      <div class="cabinet"><div class="wordTools"></div><div class="tiles"></div></div>
      <article><div class="theatre"><canvas aria-hidden="true"></canvas><div class="formula"></div></div>
        <div class="inscription" aria-live="polite"></div><div class="wordActions"></div></article>
    </section>`,'codexModal');
    const $=sel=>m.querySelector(sel), grid=$('.tiles'), tools=$('.wordTools');
    const tip=$('.inscription'), slots=$('.formula'), buttons=$('.wordActions');
    let selection='',active=null,tab='mix',clue='',filter='all',stop=()=>{};
    const close=()=>{stop();closeModal(m);after?.()};
    function free(){
      const owned=new Set(found());
      return possible.filter(h=>!owned.has(h.key));
    }
    const button=(id,name,disabled=false)=>'<button id="'+id+'"'+(disabled?' disabled':'')+'>'+name+'</button>';
    function header(){
      for (const t of m.querySelectorAll('[data-tab]'))t.setAttribute('aria-pressed',t.dataset.tab===tab);
      $('header span').textContent=found().length+'/'+all.length;
      $('header small').textContent=trial?'연습 · 저장 안 됨':('지금 발견 가능 '+free().length+'개');
    }
    function tile(c){
      const h=H[c];
      return `<button data-letter="${c}" aria-pressed="${selection.includes(c)}"><b>${c}</b>${h.hun} ${h.eum}</button>`;
    }
    function showList(){
      const keys=found();
      const filtered=keys.filter(k=>filter==='all'||(filter==='ready'?!WORDS.unavailable(b,k):words[k].all));
      grid.classList.toggle('catalog',tab==='list');
      if(tab==='list'){
        tools.innerHTML=[['all','전체'],['area','전체 공격'],...(b?[['ready','지금 사용']]:[])].map(([v,n])=>
          `<button data-sort="${v}" aria-pressed="${filter===v}">${n}</button>`).join('');
        grid.innerHTML=filtered.map(k=>`<button data-word="${k}" aria-pressed="${active?.key===k}" style="--hue:${INK_ART.color(words[k])}">
          <b>${k}</b>${s.pinnedSpell===k?'★ ':''}${words[k].name}<small>먹물 ${words[k].cost}</small></button>`).join('')||
          '<p>'+(keys.length?'여기에 맞는 주문이 없어요.':'발견한 마법이 없어요. 조합하기에서 글자를 둘 골라 보세요.')+'</p>';
      }else{
        tools.innerHTML='<span>배운 한자 '+letters.length+'자</span>'+button('clue','힌트',!free().length)+button('erase','다시');
        grid.innerHTML=letters.map(tile).join('')||'<p>한자를 배우면 여기에서 조합할 수 있어요.</p>';
      }
    }
    function writeResult(newWord){
      const h=active,k=h.key, blocked=lock(s,b,k);
      const link=WORD_LINKS.note(b,k),power=h.pow+WORD_LINKS.teamBonus(k,s.party.length);
      slots.innerHTML=`<button id="replay" aria-label="연출 다시 보기">${newWord?'✦ 새 마법 발견':'▶ 다시 보기'}</button>`;
      tip.innerHTML=`<h3><b>${k}</b> ${h.name} <small>먹물 ${h.cost} · 위력 ${power}${h.hits?'×'+h.hits:''}</small></h3>
        <p>${h.meaning}</p><p class="benefits">${h.motif} · ${h.desc}</p>
        ${link?'<p class="chainNote">↗ '+link+'</p>':''}`;
      buttons.innerHTML=button('pinWord',s.pinnedSpell===k?'★ 고정됨':'☆ 고정')+
        (b?button('castWord',blocked||'두 글자 쓰기',!!blocked):button('mixMore','더 조합하기'));
      $('#pinWord').onclick=()=>{
        s.pinnedSpell=s.pinnedSpell===k?null:k;save();AU.play('click');
        $('#pinWord').textContent=s.pinnedSpell===k?'★ 고정됨':'☆ 고정';
        if(tab==='list')showList();
      };
      if(b)$('#castWord').onclick=()=>{
        if(lock(s,b,k))return;
        close();cast(k);
      };
      else $('#mixMore').onclick=()=>reset('mix');
      const replay=()=>{stop();stop=INK_ART.preview($('canvas'),h)};
      $('#replay').onclick=replay;
      replay();
    }
    function display(message='',fresh=false){
      stop();header();
      for(const btn of grid.querySelectorAll('button'))btn.setAttribute('aria-pressed',btn.dataset.word?active?.key===btn.dataset.word:selection.includes(btn.dataset.letter));
      if(active){writeResult(fresh);return}
      if(tab==='list'){
        slots.replaceChildren();
        tip.innerHTML='<h3>'+(found().length?'다른 목록도 살펴봐요':'첫 마법을 찾아볼까요?')+'</h3><p>글자 두 개를 골라 합치면 이곳에 기록돼요.</p>';
        buttons.innerHTML=button('mixMore','조합하러 가기');
        $('#mixMore').onclick=()=>reset('mix');
        return;
      }
      const empty=selection.length===0;
      slots.innerHTML=[0,1].map(i=>`<button data-slot="${i}" aria-label="${i+1}번째 글자 비우기">${selection[i]||'?'}</button>`).join('<span>＋</span>');
      const pair=selection.length===2;
      const readings=[...selection].map(c=>H[c].hun+' '+H[c].eum).join(' ＋ ');
      tip.innerHTML='<h3>'+(readings||'어떤 마법이 될까?')+'</h3><p>'+
        (message||clue||(pair?'합치기를 눌러 낱말을 확인해요.':empty?'글자 두 개를 순서대로 골라요. 같은 글자도 두 번 고를 수 있어요.':'다음 글자를 골라 보세요.'))+'</p>'+
        '<p class="benefits">'+(trial?'연습에서 찾은 마법은 모험에 저장되지 않아요.':!possible.length?'한자를 더 배워서 돌아와요.':'발견은 무료예요. 전투에서 두 글자를 다 쓰면 먹물이 들어요.')+'</p>';
      buttons.innerHTML=button('reverseWord','순서 바꾸기',!pair)+button('compose','합치기',!pair);
      $('#reverseWord').onclick=()=>{selection=[...selection].reverse().join('');clue='';display()};
      $('#compose').onclick=()=>{
        if(!words[selection]){
          AU.play('click');display('아직 이 조합에는 주문이 없어요. 다른 짝이나 반대 순서로 해 봐요.');return;
        }
        const fresh=discover(s,selection);
        if(fresh)save();
        active=words[selection];
        AU.play(fresh?'learn':'click');display('',fresh);
      };
    }
    function reset(mode){
      tab=mode;selection='';clue='';filter='all';active=mode==='list'?words[found()[0]]:null;
      showList();grid.scrollTop=0;display();
    }
    grid.onclick=e=>{
      const t=e.target.closest('button');if(!t)return;
      if(t.dataset.letter){
        if(active){selection='';clue=''}
        active=null;selection=selection.length===2?selection[0]+t.dataset.letter:selection+t.dataset.letter;
        AU.play('stroke',selection.length);
      }else{active=words[t.dataset.word];AU.play('click')}
      display();
    };
    tools.onclick=e=>{
      const t=e.target.closest('button');if(!t)return;
      if(t.dataset.sort){filter=t.dataset.sort;showList();grid.scrollTop=0;active=words[grid.querySelector('[data-word]')?.dataset.word];display();return}
      if(t.id==='erase'){selection='';active=null;clue='';display();return}
      if(t.id==='clue'){
        const left=free();
        const matches=left.filter(h=>h.key[0]===selection[0]&&h.key!==active?.key);
        const pool=matches.length?matches:left;
        if(!pool.length)return;
        const h=pool[Math.floor(Math.random()*pool.length)];
        selection=h.key[0];active=null;clue='힌트 · '+h.meaning+' (둘째 글자는 ‘'+H[h.key[1]].eum+'’)';display();
      }
    };
    slots.onclick=e=>{
      const t=e.target.closest('[data-slot]');if(!t)return;
      selection=[...selection].filter((_,i)=>i!==+t.dataset.slot).join('');clue='';display();
    };
    for(const t of m.querySelectorAll('[data-tab]'))t.onclick=()=>reset(t.dataset.tab);
    $('#wordClose').onclick=close;m.onkeydown=e=>{if(e.key==='Escape')close()};
    reset(library||lead?.found?'list':'mix');
    if(lead){
      const k=lead.key;
      if(lead.found)active=words[k];
      else{
        selection=k[0];
        clue=lead.rule.name+' 힌트 · '+words[k].meaning+' (둘째 글자는 ‘'+H[k[1]].eum+'’)';
      }
      display();
    }
    $('#wordClose').focus({preventScroll:true});
  }
  window.WORD_BOOK={open};
})();

// 곁가지에서는 이미 있는 결과나 단서를 뒤집어 본다. 습득·마법 발견·보상은 바꾸지 않는다.
(() => {
  const examples={
    水:'水中',木:'山木',光:'月光',風:'風力',山:'山中',大:'大木',上:'水上',月:'月光',
    友:'心友',火:'火力',心:'一心',中:'中心',力:'人力',一:'一心',日:'日光',生:'水生'
  };
  const glyph=h=>'<span class="sideGlyph">'+h+'</span>';
  function reading(h){
    const entry=DATA.HANJA[h];
    return glyph(h)+' '+entry.hun+' '+entry.eum;
  }
  function example(h){
    const w=WORDS.words[examples[h]];
    return glyph(w.key)+' '+w.name+' · '+w.meaning;
  }
  // 새 창이나 추가 확인 없이 카드 한 줄만 바꾼다.
  function line(parent,h,before){
    if(!parent||!examples[h])return;
    const b=document.createElement('button');
    b.type='button';b.className='sideWord';
    function show(back){
      b.setAttribute('aria-pressed',String(back));
      b.innerHTML=(back?example(h):reading(h)+'　<span>낱말 보기</span>')+' ↺';
    }
    show(false);
    b.onclick=e=>{e.stopPropagation();show(b.getAttribute('aria-pressed')!=='true')};
    parent.insertBefore(b,before||null);
  }
  window.SideHanja={line,reading,example};
})();

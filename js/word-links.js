// 연계 표식은 이번 전투의 적 하나에 속한다. 선택, 필기, 취소는 상태를 소비하지 않는다.
(() => {
  const rules=[
    {tag:'젖음',name:'감전',factor:1.5,clue:'번개',color:'#7feaff',
      start:['水力','大水','山水','水門','水中'],finish:['雷光','風雷','雷火']},
    {tag:'불씨',name:'불바람',factor:1.35,clue:'바람',color:'#ffb375',
      start:['火力','火山','山火','大火','火光','心火','雷火'],finish:['大風','風力','東風','西風','山風']},
    {tag:'휘청',name:'내려찍기',factor:1.4,clue:'강한 한 방',color:'#95ffcd',
      start:['大風','風力','北風','山風'],finish:['大王','白金','大山']},
    {tag:'빈틈',name:'협공',factor:1.4,clue:'군대나 임금',color:'#ffdfa0',
      start:['一心','中止','兄弟','友軍'],finish:['大王','國軍','大軍']}
  ];
  const practice=['水力','雷光','火山','大風','大王','大水','白金','中止','山水','一心'];
  const origin=k=>rules.find(rule=>rule.start.includes(k));
  function current(enemy,turn){
    const m=enemy?.mark;
    return m && enemy.hp>0 && !enemy.gone && m.turn<turn && turn<=m.turn+2 ? m.rule : null;
  }
  function match(enemy,key,turn){
    const rule=current(enemy,turn);
    return rule?.finish.includes(key)?rule:null;
  }
  function landed(enemy,key,turn){
    const rule=origin(key);
    if(enemy.hp<=0||enemy.gone)enemy.mark=null;
    else if(rule)enemy.mark={rule,turn};
    else if(match(enemy,key,turn))enemy.mark=null;
  }
  function targets(b,key){
    const alive=b.en.filter(e=>e.hp>0&&!e.gone);
    return WORDS.words[key].all?alive:[alive.find(e=>e===b.en[b.tgt])||alive[0]].filter(Boolean);
  }
  function note(b,key){
    const rule=origin(key);
    if(b){
      const e=targets(b,key).find(e=>match(e,key,b.turn));
      if(e){
        const r=current(e,b.turn);
        return r.name+' ×'+r.factor+' · '+r.tag+' 상태인 적';
      }
      if(key==='中止'&&targets(b,key)[0]?.charging)return '지금 쓰면 필살 공격 취소!';
    }
    if(rule)return rule.tag+' 2턴 → '+rule.clue+' 주문';
    return rules.filter(r=>r.finish.includes(key)).map(r=>r.tag+' 적 ×'+r.factor).join(' · ');
  }
  // 배운 한자 안에서만 안내한다. 모험에서는 미발견 주문을 자동으로 등록하지 않는다.
  function suggest(b,s){
    if(b.support)return null;
    const known=WORDS.known(s);
    const choices=[];
    for(const e of b.en){
      const r=current(e,b.turn);
      if(!r)continue;
      for(const key of r.finish){
        if(!targets(b,key).includes(e)||![...key].every(c=>s.learned.includes(c)))continue;
        const found=known.includes(key);
        const blocked=WORDS.unavailable(b,key);
        const rank=(blocked?4:0)+(found?0:2)+(s.pinnedSpell===key?0:1);
        choices.push({key,found,rule:r,blocked,rank,left:e.mark.turn+3-b.turn});
      }
    }
    return choices.sort((a,b)=>a.rank-b.rank||a.left-b.left)[0]||null;
  }
  const teamBonus=(key,n)=>key==='一心'?4*Math.min(4,n+1):0;
  window.WORD_LINKS={rules,practice,origin,current,match,landed,note,suggest,teamBonus};
})();

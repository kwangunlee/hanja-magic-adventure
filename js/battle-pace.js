// 전투 안에서만 쓰는 수치. 원본 도감, 플레이어 장비와 저장 데이터는 그대로 둔다.
(() => {
  function prepare(b,s,retry){
    if(b.def.tutorial || b.def.id==='p1' || s.night || b.def.id==='lanternShadow')return;
    b.reviewEnabled=true;
    const level=Math.max(0,Math.min(18,s.lv-1));
    const relief=Math.max(.65,1-retry*.15);
    for(const e of b.en){
      const base=e.max;
      const wanted=e.boss?
        Math.max(base*1.12,base+level*10):
        Math.max(base*1.25,42+level*6+s.party.length*3);
      e.hp=e.max=Math.round(base+(wanted-base)*relief);
      if(e.boss&&!retry)e.guardFloor=Math.ceil(e.max*.35);
      if(e.id==='sjCloud'&&!retry)e.stageFloors=[0,Math.ceil(e.max*.62),Math.ceil(e.max*.26)];
    }
  }
  function damage(e,turn,amount,pending){
    const floor=e.stageFloors?.[turn] || (turn===1&&e.guardFloor) || 0;
    const after=Math.max(floor,pending?1:0,e.hp-amount);
    // 큰 주문으로 첫 방패를 부수면 대장이 한 차례 공격을 쉰다.
    const broke=!!floor&&after===floor&&e.hp>floor;
    if(broke)e.stun=Math.max(1,e.stun);
    const dealt=e.hp-after;
    e.hp=after;
    return {dealt,broke};
  }
  function review(b,list,usable){
    const choices=list.filter(c=>DATA.HANJA[c].k==='atk'&&usable(c));
    if(!b.reviewEnabled||!choices.length)return '';
    if(!choices.includes(b.review)){
      const pool=choices.filter(c=>c!==b.lastReview);
      b.review=pool.length?pool[Math.floor(Math.random()*pool.length)]:choices[0];
    }
    return b.review;
  }
  function reward(b,ch){
    if(!b.review||!ch.includes(b.review)||b.ink>=10)return false;
    b.ink++;return true;
  }
  window.BATTLE_PACE={prepare,damage,review,reward};
})();

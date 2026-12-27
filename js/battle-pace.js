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
      if(e.id==='sjCloud'&&!retry){
        const hard=s.diff==='hard',easy=s.diff==='easy';
        const steps=easy?[.62,.26]:hard?[.82,.62,.42,.21]:[.76,.51,.25];
        if(!easy){
          // 불꽃골 직후와 다섯 동료가 합류한 뒤의 역량 차이를 완만히 반영한다.
          e.max=e.hp=Math.round(e.max*(hard?1.45:1.22)+Math.min(5,s.party.length)*6);
          e.atk=(hard?14:10)+Math.min(8,Math.floor(level*.84));
          e.weather=hard?'hard':'normal';
        }
        e.stageFloors=[0,...steps.map(x=>Math.ceil(e.max*x))];
      }
    }
  }
  const sky=[
    ['水','물보라','土','흙 토','#45deff'],
    ['火','불꽃비','水','물 수','#ff7347'],
    ['土','돌개바람','木','나무 목','#ffcd65'],
    ['金','칼날비','火','불 화','#c5a3ff']
  ];
  function forecast(e,turn){
    if(!e.weather)return;
    const idx=(turn-1)%sky.length;
    const [el,name,weak,read,tint]=sky[idx];
    e.el=el;
    e.charging=turn%(e.weather==='hard'?2:3)===0;
    e.forecast={name,weak,read,tint,idx,next:sky[(idx+1)%sky.length][0],strong:e.charging};
    e.dispelled=false;
  }
  function counter(e,element){
    if(!e.forecast||element!==e.forecast.weak||e.dispelled)return false;
    e.charging=false;
    e.dispelled=true;
    return true;
  }
  function damage(e,turn,amount,pending){
    const floor=e.stageFloors?.[turn] || (turn===1&&e.guardFloor) || 0;
    const after=Math.max(floor,pending?1:0,e.hp-amount);
    // 큰 주문으로 첫 방패를 부수면 대장이 한 차례 공격을 쉰다.
    const broke=!!floor&&after===floor&&e.hp>floor;
    // 보통·어려움의 단장은 방패가 깨져도 반격한다. 止로 멈추거나 약점으로 기세를 꺾는다.
    if(broke&&!e.weather)e.stun=Math.max(1,e.stun);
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
  window.BATTLE_PACE={prepare,damage,review,reward,forecast,counter};
})();

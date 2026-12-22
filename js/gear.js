// 전투용 주머니는 물고기·곤충·인형 가방과 따로 저장한다.
(() => {
  const brushes = {
    bamboo: { name:'대나무 붓', color:'#ad6134', text:'처음 받은 기본 무기' },
    spring: { name:'여울 붓', color:'#138895', text:'시작 먹물 +1', hint:'복주머니 3개 줍기', ink:1 },
    flame: { name:'불꽃 붓', color:'#d84629', text:'공격 주문 위력 +10%', hint:'불꽃골 대장 이기기', attack:1.1 },
    stone: { name:'바위 붓', color:'#695193', text:'최대 체력 +12', hint:'바위산 대장 이기기', hp:12 }
  };
  const items = {
    ink: { name:'먹물병', text:'먹물 +3', field:'ink', amount:3, limit:10 },
    peach: { name:'복숭아', text:'체력 +20', field:'hp', amount:20 },
    rice: { name:'주먹밥', text:'기운 +25', field:'energy', amount:25, limit:100 }
  };
  const ranks = {easy:5, normal:4, hard:3};
  const drops = ['ink','peach','rice'];
  const limit = 9;
  function ensure(s) {
    if (!s.gear) s.gear = { weapon:'bamboo', stock:{ink:0,peach:0,rice:0}, found:{}, wins:0, awards:{} };
    return s.gear;
  }
  function owns(s, id) {
    const kit = ensure(s);
    return id === 'bamboo' || (id === 'spring' && Object.keys(kit.found).length >= 3)
      || (id === 'flame' && !!(s.flags.c1done || kit.awards.flame))
      || (id === 'stone' && !!(s.flags.c4done || kit.awards.stone));
  }
  function equip(s, id) {
    if (!owns(s, id)) return false;
    ensure(s).weapon = id;
    return true;
  }
  function weapon(s) {
    const id = ensure(s).weapon;
    return owns(s, id) ? id : 'bamboo';
  }
  function stats(s, retry = 0) {
    const w = brushes[weapon(s)], has = id => s.party.includes(id);
    const baseInk = ranks[s.diff] ?? 4;
    const retryBonus = s.diff === 'hard' ? 0 : Math.min(retry, 2);
    const power = 1 + (s.lv - 1) * .1;
    const well = s.cond?.well > 0;
    let hp = 60 + (s.lv - 1) * 8 + s.gifts.length * 10 + (w.hp || 0);
    if (well) hp = Math.round(hp * 1.15);
    if (s.cond?.full > 0) hp = Math.round(hp * 1.1);
    const stamina = Math.max(0, Math.min(100, s.energy ?? 100));
    const bonus = (has('kkaebi') ? 2 : 0) + (w.ink || 0) + (s.flags.otter_cheer ? 1 : 0) + (well ? 2 : 0);
    const start = s.inkBoost > 0 ? 10 : Math.min(10, baseInk + bonus);
    return {
      hp, startHp:Math.max(1, Math.round(hp * (0.7 + 0.3 * stamina / 100))),
      attack:power * (w.attack || 1),
      baseInk, ink:Math.min(10, start + retryBonus), retryInk:Math.min(10 - start, retryBonus),
      regen:2 + (has('hwiri') ? 1 : 0)
    };
  }
  function grant(s,id) {
    const stock = ensure(s).stock;
    if (stock[id] >= limit) {
      s.coins = (s.coins || 0) + 1;
      return items[id].name + ' 가득 · 동전 +1';
    }
    stock[id]++;
    return items[id].name + ' +1';
  }
  function collect(s,key,id) {
    const kit = ensure(s);
    if (kit.found[key]) return null;
    kit.found[key] = true;
    const prize = grant(s,id);
    return Object.keys(kit.found).length === 3 ? prize + ' · 여울 붓 획득!' : prize;
  }
  function win(s,def) {
    const kit = ensure(s);
    const rewards = [grant(s,drops[kit.wins++ % drops.length])];
    if (def.boss) rewards.push(grant(s,drops[(kit.wins+1)%drops.length]));
    const id = {c1boss:'flame', c4boss:'stone'}[def.id];
    if (id && !owns(s,id)) {
      kit.awards[id] = true;
      rewards.push(brushes[id].name + ' 획득!');
    }
    return rewards;
  }
  // 표시와 실제 사용이 같은 규칙을 따른다. 전투에서는 카드를 고르는 동안에만 열린다.
  function action(s,id,battle) {
    const item = items[id], stock = ensure(s).stock;
    if (!item || !stock[id]) return {reason:'없음'};
    if (id === 'rice' && battle) return {reason:'탐험 중 사용'};
    if (id !== 'rice' && !battle) return {reason:'전투 중 사용'};
    if (battle && battle.itemTurn === battle.turn) return {reason:'다음 턴에'};
    const target = battle || s;
    const room = (item.limit || battle.max) - target[item.field];
    return room > 0 ? {amount:Math.min(room,item.amount)} : {reason:'가득 참'};
  }
  function use(s,id,battle) {
    const {amount} = action(s,id,battle);
    if (!amount) return 0;
    (battle || s)[items[id].field] += amount;
    ensure(s).stock[id]--;
    if (battle) battle.itemTurn = battle.turn;
    return amount;
  }
  window.GEAR = {brushes,items,ensure,owns,equip,weapon,stats,collect,win,action,use,limit};
})();

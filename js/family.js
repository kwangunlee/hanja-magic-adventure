/* 한자 마법 대모험 — 식구와 동네 사람들의 하루
   집 안 시계, 일과표(밥 짓기·텔레비전·빨래·낮잠·잠), 상황 반응(잔소리·다툼·막내 울음·밥 먹자),
   말풍선, 이야깃거리 고르기, 가위바위보, 친밀도, 소파·침대 쉬기, 동네 사람 돌아다니기,
   (아티팩트 안에서) Claude와 자유 대화. game.js 의 window.GAME_API 를 쓴다. */
(function () {
  const G = () => window.GAME_API, AUTO = /autotest/.test(location.search);
  const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
  const PI = Math.PI;

  // ---------- 시계 ----------
  const MIN_PER_SEC = 2;   // 실제 1초 = 게임 2분 (하루 12분)
  function ensure() {
    const s = G().S;
    if (typeof s.time !== 'number') s.time = 9 * 60; if (!s.day) s.day = 1;
    s.fam = s.fam || {}; s.cond = s.cond || {}; s.today = s.today || {}; if (s.aiChat === undefined) s.aiChat = true;
    return s;
  }
  const hour = s => (s.time || 0) / 60;
  function clockText(s, precise = false) { const h = Math.floor(hour(s)), m = precise ? Math.floor(s.time % 60) : Math.floor((s.time % 60) / 10) * 10; return `${h < 12 ? '오전' : '오후'} ${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`; }
  function daylight(s) { const h = hour(s); if (h < 5) return 0.04; if (h < 7) return 0.04 + (h - 5) / 2 * 0.96; if (h < 17.5) return 1; if (h < 20) return 1 - (h - 17.5) / 2.5 * 0.85; if (h < 22) return 0.15 - (h - 20) / 2 * 0.11; return 0.04; }
  const isNight = s => { const h = hour(s); return h >= 20.5 || h < 5.5; };
  function newDay(s) { s.day++; s.today = {}; }

  // ---------- 집 안 길목과 자리 ----------
  const NODES = { ent: [0, 7.2], hall: [0, 3.4], liv: [-5.5, 3.4], kit: [9.0, 1.8], dine: [8.0, 5.2], myD: [-10, -1.6], my: [-10, -5.4], parD: [0, -1.6], par: [0, -5.0], sibD: [10, -1.6], sib: [10, -5.0] };
  const EDGES = [['ent', 'hall'], ['hall', 'liv'], ['hall', 'kit'], ['kit', 'dine'], ['hall', 'dine'], ['liv', 'myD'], ['myD', 'my'], ['hall', 'parD'], ['liv', 'parD'], ['parD', 'par'], ['kit', 'sibD'], ['sibD', 'sib']];
  const ADJ = {}; EDGES.forEach(([a, b]) => { (ADJ[a] = ADJ[a] || []).push(b); (ADJ[b] = ADJ[b] || []).push(a); });
  // [x, z, 바라보는 방향, 길목]
  const SPOT = {
    stove: [13.25, 4.3, PI / 2, 'kit'], sink: [13.25, 2.1, PI / 2, 'kit'], fridge: [13.0, -1.8, PI / 2, 'kit'],
    sofaA: [-8.75, 2.75, -PI / 2, 'liv'], sofaB: [-8.75, 4.25, -PI / 2, 'liv'], sofaC: [-8.75, 3.5, -PI / 2, 'liv'],
    chair1: [9.3, 4.2, 0, 'dine'], chair2: [10.3, 4.2, 0, 'dine'], chair3: [9.3, 6.2, PI, 'dine'], chair4: [10.3, 6.2, PI, 'dine'], chair5: [11.3, 5.2, -PI / 2, 'dine'],
    plant: [-13.4, 8.0, -0.75, 'liv'], wardrobe: [3.6, -8.6, PI, 'par'], tankView: [-3.4, -1.0, PI, 'liv'], boxView: [3.3, -1.0, PI, 'hall'],
    toys: [8.4, -8.0, PI, 'sib'], mydesk: [-7.2, -8.3, PI, 'my'], rug: [-11.4, 5.6, PI, 'liv'], tvFloor: [-11.8, 1.9, -PI / 2, 'liv'],
    bedMom: [-0.45, -6.5, 0, 'par'], bedDad: [0.45, -6.5, 0, 'par'], bedBaby: [0, -6.9, 0, 'par'], bunk: [13.6, -6.5, 0, 'sib'], myBed: [-13.2, -6.3, 0, 'my']
  };
  const WANDER = [[-5, 6.2, 'liv'], [-3, 1.2, 'liv'], [-6.5, 0.4, 'liv'], [-2, 5.6, 'liv'], [-11.5, 7.6, 'liv'], [4, 6, 'hall'], [6.5, 2.5, 'kit']];
  // 활동: 자리, 자세, 시간(게임 분), 혼잣말
  const ACT = {
    cook: { spot: 'stove', pose: 'cook', dur: [30, 50], barks: ['보글보글~', '음~ 간이 딱 맞네!', '오늘 반찬은 뭘로 할까?', '칼질은 조심조심!'] },
    sink: { spot: 'sink', pose: 'cook', dur: [12, 25], barks: ['설거지는 아빠 담당!', '뽀득뽀득~', '물 아껴 써야지.'] },
    fridge: { spot: 'fridge', pose: null, dur: [5, 10], barks: ['우유가 어디 갔지?', '아이스크림이… 줄었네?', '냉장고 정리 좀 해야겠다.'] },
    sofa_read: { spot: 'sofaA', pose: 'read', opt: { seatY: 0.14 }, dur: [30, 60], barks: ['이 책 재미있네.', '음, 그렇구나…', '조용히 책 읽기 좋은 시간이야.'] },
    tv: { spot: 'sofaB', pose: 'tv', opt: { seatY: 0.14 }, dur: [30, 60], tv: 1, barks: ['어머, 저 장면 봐!', '하하하!', '다음 편 언제 하지?', '소리 좀 줄일까?'] },
    tvkid: { spot: 'tvFloor', pose: 'play', dur: [25, 50], tv: 1, barks: ['만화 시작한다!', '우와, 변신했다!', '조금만 더 볼래!'] },
    paper: { spot: 'chair1', pose: 'read', opt: { seatY: 0.06 }, dur: [20, 40], barks: ['오늘 날씨 맑음이래.', '흠흠, 관평동 소식이 실렸네.', '신문 냄새 좋다.'] },
    plants: { spot: 'plant', pose: 'water', dur: [8, 16], barks: ['쑥쑥 자라라~', '화분에 물 줄 시간!', '새 잎이 났네!'] },
    laundry: { spot: 'wardrobe', pose: 'sweep', dur: [15, 30], barks: ['빨래 개는 중~', '양말 한 짝이 또 없어졌네?', '뽀송뽀송하다.'] },
    tidy: { spot: 'W', pose: 'sweep', dur: [10, 20], barks: ['장난감은 제자리에!', '쓱싹쓱싹~', '먼지가 한가득이네.'] },
    tank: { spot: 'tankView', pose: null, dur: [8, 16], barks: ['물고기들 밥 줄 시간이다.', '어항이 반짝반짝하네.', '저 녀석 오늘 기분 좋아 보이는데?'] },
    bugs: { spot: 'boxView', pose: null, dur: [8, 16], barks: ['꼬물꼬물 귀여워!', '얘 이름 지어 줄까?', '곤충 박사가 될 테야!'] },
    toys: { spot: 'toys', pose: 'play', dur: [25, 50], barks: ['부릉부릉~ 슝!', '로봇 출동!', '이 블록 어디 갔지?', '혼자 놀기 심심해…'] },
    mydesk: { spot: 'mydesk', pose: 'read', opt: { seatY: 0.06 }, dur: [12, 25], barks: ['{N} 책상에서 그림 그리기~', '쉿, 비밀이야!', '이 붓 멋지다…'] },
    stretch: { spot: 'W', pose: 'cheer', dur: [4, 8], barks: ['으쌰!', '하나, 둘! 하나, 둘!', '몸이 찌뿌둥하네.'] },
    babyplay: { spot: 'rug', pose: 'play', dur: [20, 40], barks: ['까르르!', '빠빠!', '부부부~', '이거! 이거!'] },
    crawl: { spot: 'W', pose: 'play', dur: [8, 16], crawl: 1, barks: ['어부바!', '뽀로롱~', '헤헤!'] },
    nap: { spot: 'bedBaby', pose: 'lie', opt: { lieY: 0.74, sleep: true }, dur: [90, 130], barks: ['쌔근쌔근…', 'Zzz…'] },
    sleep: { pose: 'lie', opt: { lieY: 0.72, sleep: true }, dur: [600, 600], barks: ['드르렁…', 'Zzz…', '쿨쿨…', '음냐음냐…'] },
    meal: { pose: 'eat', opt: { seatY: 0.06 }, dur: [30, 35], barks: ['냠냠!', '맛있다!', '꼭꼭 씹어 먹자.'] },
    follow: { follow: 1, dur: [30, 60], barks: ['나도 데려가!', '어디 가? 같이 가!', '따라쟁이 할 거야!'] },
    babycare: { care: 1, dur: [20, 30], barks: ['우리 막내 뭐 하니?', '아이고 예뻐라~'] },
    followmom: { followId: 'mom', dur: [20, 40], crawl: 1, barks: ['엄마!', '엄마 어디?'] }
  };
  const SLEEP_SPOT = { mom: 'bedMom', dad: 'bedDad', sib: 'bunk', baby: 'bedBaby' };
  const MEAL_SEAT = { mom: 'chair3', dad: 'chair4', sib: 'chair2', baby: 'chair1' };
  const SPEED = { mom: 2.4, dad: 2.4, sib: 2.7, baby: 1.1 };
  // 일과표: [시작, 끝, 고를 활동]. 6시 전은 24를 더해 센다
  const SCHED = {
    mom: [[6.5, 7.5, ['cook']], [7.5, 8.2, ['meal']], [8.2, 11.6, ['sofa_read', 'plants', 'laundry', 'tidy', 'tank', 'babycare']], [11.6, 12.2, ['cook']], [12.2, 12.8, ['meal']], [12.8, 17.4, ['sofa_read', 'tv', 'laundry', 'plants', 'tidy', 'babycare']], [17.4, 18.4, ['cook']], [18.4, 19.0, ['meal']], [19.0, 22.3, ['tv', 'tidy', 'sofa_read', 'babycare']], [22.3, 30.5, ['sleep']]],
    dad: [[6.5, 7.5, ['paper', 'stretch']], [7.5, 8.2, ['meal']], [8.2, 11.6, ['tank', 'paper', 'tv', 'fridge', 'stretch']], [11.6, 12.2, ['sink', 'paper']], [12.2, 12.8, ['meal']], [12.8, 17.4, ['tv', 'tank', 'paper', 'bugs', 'stretch', 'fridge']], [17.4, 18.4, ['sink', 'cook']], [18.4, 19.0, ['meal']], [19.0, 22.6, ['tv', 'paper', 'tank', 'sink']], [22.6, 30.5, ['sleep']]],
    sib: [[7.0, 7.5, ['toys']], [7.5, 8.2, ['meal']], [8.2, 12.2, ['toys', 'tvkid', 'bugs', 'mydesk', 'follow', 'tank']], [12.2, 12.8, ['meal']], [12.8, 18.4, ['toys', 'tvkid', 'bugs', 'mydesk', 'follow', 'tank']], [18.4, 19.0, ['meal']], [19.0, 21.2, ['tvkid', 'toys', 'follow']], [21.2, 31.0, ['sleep']]],
    baby: [[7.3, 7.5, ['babyplay']], [7.5, 8.2, ['meal']], [8.2, 12.2, ['babyplay', 'crawl', 'followmom']], [12.2, 12.8, ['meal']], [12.8, 14.8, ['nap']], [14.8, 18.4, ['babyplay', 'crawl', 'followmom']], [18.4, 19.0, ['meal']], [19.0, 20.5, ['babyplay', 'crawl']], [20.5, 31.3, ['sleep']]]
  };
  const MEALS = [[7.5, 8.2, '아침'], [12.2, 12.8, '점심'], [18.4, 19.0, '저녁']];
  const MENU = { 아침: ['따끈한 미역국', '달걀말이', '고소한 누룽지', '김에 싼 밥'], 점심: ['짜장면', '김치볶음밥', '잔치국수', '유부초밥'], 저녁: ['된장찌개', '불고기', '카레라이스', '생선구이'] };

  // ---------- 말풍선 ----------
  const bubbles = new Map(), recentBarks=new Map();
  let quietUntil=0;
  addEventListener('pointerdown',clearBubbles,true);
  function bark(en, text, ms = 2600) {
    if (!en || !text || AUTO || G().depth || G().E.frozen) return;
    const now=performance.now();
    if(now<quietUntil || now<(recentBarks.get(text)||0))return;
    recentBarks.set(text,now+120000);quietUntil=now+5500;
    let b = bubbles.get(en);
    if (!b) { b = document.createElement('div'); b.className = 'bark'; document.body.appendChild(b); bubbles.set(en, b); }
    b.textContent = G().fmt ? G().fmt(text) : text; b.style.opacity = 1; b.dataset.until = performance.now() + ms; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }
  function heroBark(text, ms) { bark(G().E.heroEnt || (G().E.heroEnt = { obj: G().E.hero, hero: 1 }), text, ms); }
  function updateBubbles() {
    const g = G(), now = performance.now();
    bubbles.forEach((b, en) => {
      const obj = en.hero ? g.E.hero : en.obj, gone = !obj || !obj.parent || g.EN.mode !== 'explore' || now > +b.dataset.until;
      if (gone) { b.style.opacity = 0; if (now > +b.dataset.until + 400 || !obj || !obj.parent) { b.remove(); bubbles.delete(en); } return; }
      const p = g.EN.toScreen(obj, 1.25); b.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`;
    });
  }
  function clearBubbles() { bubbles.forEach(b => b.remove()); bubbles.clear(); }

  // ---------- 길 찾기 ----------
  function nearestNode(x, z) { let best = 'hall', bd = 1e9; for (const [k, [nx, nz]] of Object.entries(NODES)) { const d = Math.hypot(nx - x, nz - z); if (d < bd) { bd = d; best = k; } } return best; }
  function route(from, to) { if (from === to) return [from]; const prev = { [from]: null }, q = [from]; while (q.length) { const n = q.shift(); for (const m of ADJ[n] || []) if (!(m in prev)) { prev[m] = n; if (m === to) { const out = [m]; let c = n; while (c) { out.unshift(c); c = prev[c]; } return out; } q.push(m); } } return [from, to]; }
  function pathTo(x, z, tx, tz, tnode) { const a = nearestNode(x, z), b = tnode || nearestNode(tx, tz); const pts = route(a, b).map(k => NODES[k]); pts.push([tx, tz]); if (pts.length > 1 && Math.hypot(pts[0][0] - x, pts[0][1] - z) < 1.2) pts.shift(); return pts; }

  // ---------- 식구 한 사람의 하루 ----------
  const fam = {};   // id → { en, act, phase, path, until, ... }
  let homeReady = false, lastArea = '', lastK = -1, lastLamps = null, sitT = 0, nagAt = 0, chkAt = 0, mealEnt = null, tvObj = null;
  function scheduleFor(id, s) { let h = hour(s); if (h < 6.5) h += 24; const sc = SCHED[id] || []; for (const [a, b, acts] of sc) if (h >= a && h < b) return acts; return sc.length ? sc[sc.length - 1][2] : ['tidy']; }
  function spotFor(id, actId) {
    const A = ACT[actId]; if (actId === 'sleep') return SPOT[SLEEP_SPOT[id]]; if (actId === 'meal') return SPOT[MEAL_SEAT[id]];
    if (!A || A.spot === 'W') { const w = pick(WANDER); return [w[0] + rnd(-0.8, 0.8), w[1] + rnd(-0.8, 0.8), rnd(-PI, PI), w[2]]; }
    return SPOT[A.spot];
  }
  function startAct(p, actId, s, instant) {
    const A = ACT[actId] || ACT.tidy, sp = (A.follow || A.care || A.followId) ? null : spotFor(p.id, actId);
    p.act = actId; p.A = A; p.until = s.time + rnd(A.dur[0], A.dur[1]); p.spot = sp; p.en.ai.pose = null; p.en.ai.opt = null;
    if (sp) { if (instant) { place(p, sp); arrive(p); } else { p.path = pathTo(p.en.x, p.en.z, sp[0], sp[1], sp[3]); p.phase = 'walk'; } }
    else { p.phase = 'chase'; p.path = null; p.rep = 0; }
    if (!instant && Math.random() < 0.35) p.barkNext = performance.now() + rnd(1500, 4000);
  }
  function place(p, sp) { p.en.x = sp[0]; p.en.z = sp[1]; p.en.obj.position.set(sp[0], 0, sp[1]); p.en.obj.rotation.y = sp[2] + (p.en.obj.userData.turn || 0); }
  function arrive(p) { p.phase = 'do'; p.en.ai.moving = false; if (p.spot) { place(p, p.spot); } p.en.ai.pose = p.A.pose; p.en.ai.opt = p.A.opt || null; if (p.A.crawl && p.id === 'baby') p.en.ai.pose = 'play'; }
  function walkStep(p, dt, tgt) {
    const en = p.en; let [tx, tz] = tgt; const dx = tx - en.x, dz = tz - en.z, d = Math.hypot(dx, dz), sp = SPEED[p.id] || 2.3;
    if (d < 0.08) return true;
    const st = Math.min(d, sp * dt); en.x += dx / d * st; en.z += dz / d * st; en.obj.position.set(en.x, 0, en.z);
    const want = Math.atan2(dx, dz) + (en.obj.userData.turn || 0); let a = want - en.obj.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); en.obj.rotation.y += a * Math.min(1, dt * 9);
    en.ai.moving = true; en.ai.speed = sp / 7; en.ai.pose = (p.A && p.A.crawl) || p.id === 'baby' ? 'crawl' : null; en.ai.opt = null;
    return false;
  }
  function personTick(p, dt, s, now) {
    const g = G(), h = g.E.hero.position;
    // 사건이 먼저
    if (p.evt) { evtTick(p, dt, s, now); return; }
    const acts = scheduleFor(p.id, s);
    if (!p.act || s.time > p.until || (!acts.includes(p.act) && !['meal'].includes(p.act)) || (acts.includes('sleep') && p.act !== 'sleep') || (acts.includes('meal') && p.act !== 'meal')) startAct(p, pick(acts), s);
    if (p.phase === 'walk') { const tgt = p.path[0]; if (walkStep(p, dt, tgt)) { p.path.shift(); if (!p.path.length) arrive(p); } }
    else if (p.phase === 'chase') {
      const target = p.A.follow ? [h.x, h.z] : p.A.care ? (fam.baby ? [fam.baby.en.x, fam.baby.en.z] : [h.x, h.z]) : fam[p.A.followId] ? [fam[p.A.followId].en.x, fam[p.A.followId].en.z] : [h.x, h.z];
      const d = Math.hypot(target[0] - p.en.x, target[1] - p.en.z);
      if (d > 1.6) { if (!p.path || (p.rep -= dt) < 0) { p.path = pathTo(p.en.x, p.en.z, target[0] - Math.sign(target[0] - p.en.x) * 1.0, target[1] - Math.sign(target[1] - p.en.z) * 1.0); p.rep = 1.2; } if (p.path.length && walkStep(p, dt, p.path[0])) p.path.shift(); }
      else { p.en.ai.moving = false; p.en.ai.pose = p.id === 'baby' ? 'play' : null; const want = Math.atan2(target[0] - p.en.x, target[1] - p.en.z) + (p.en.obj.userData.turn || 0); p.en.obj.rotation.y += (Math.atan2(Math.sin(want - p.en.obj.rotation.y), Math.cos(want - p.en.obj.rotation.y))) * Math.min(1, dt * 5); }
    }
    // 혼잣말
    const nearHero = Math.hypot(h.x - p.en.x, h.z - p.en.z) < 11;
    if (nearHero && (p.barkNext ? now > p.barkNext : now > (p.barkAt || 0))) { p.barkNext = 0; p.barkAt = now + rnd(14000, 30000); if (p.A && p.A.barks && !(p.act === 'sleep' && Math.random() < 0.4)) bark(p.en, pick(p.A.barks)); }
  }

  // ---------- 상황 사건: 다툼, 울음, 잔소리, 밥 ----------
  function evtTick(p, dt, s, now) {
    const g = G(), h = g.E.hero.position, ev = p.evt;
    if (ev.k === 'fight') { // 동생이 다가와서 따진다
      const d = Math.hypot(h.x - p.en.x, h.z - p.en.z);
      if (d > 1.5 && now < ev.giveUp) { if (!p.path || (p.rep -= dt) < 0) { p.path = pathTo(p.en.x, p.en.z, h.x + 0.9, h.z + 0.6); p.rep = 1; } if (p.path.length && walkStep(p, dt, p.path[0])) p.path.shift(); }
      else { p.en.ai.moving = false; p.en.ai.pose = 'angry'; p.evt = null; if (now < ev.giveUp && !g.depth) fightScene(p); }
    } else if (ev.k === 'cry') {
      p.en.ai.moving = false; p.en.ai.pose = 'cry'; if (now > (ev.barkAt || 0)) { ev.barkAt = now + 3500; bark(p.en, pick(['으앙~!', '엥엥…', '흐아앙!'])); }
      if (s.time > ev.until) { p.evt = null; p.act = null; }
    } else if (ev.k === 'soothe') { // 어른이 막내에게 간다
      const b = fam.baby; if (!b || !b.evt) { p.evt = null; p.act = null; return; }
      const d = Math.hypot(b.en.x - p.en.x, b.en.z - p.en.z);
      if (d > 1.3) { if (!p.path || (p.rep -= dt) < 0) { p.path = pathTo(p.en.x, p.en.z, b.en.x + 0.8, b.en.z + 0.5); p.rep = 1; } if (p.path.length && walkStep(p, dt, p.path[0])) p.path.shift(); }
      else { p.en.ai.moving = false; bark(p.en, pick(['아이고 우리 막내~ 왜 울어?', '쉬쉬~ 괜찮아, 괜찮아.', '배고팠구나? 우쭈쭈~'])); b.evt = null; b.act = null; setTimeout(() => bark(b.en, pick(['헤헤!', '까르르!', '엄마 좋아!'])), 1200); p.evt = null; p.act = null; p.en.ai.wave = true; }
    }
  }
  async function fightScene(p) {
    const g = G(), s = ensure(); s.fightAt = s.time + s.day * 1440; fam.sib && (fam.sib.lastFight = s.day);
    const why = pick([['아까 내 로봇 만졌지!', '나 안 만졌는데?'], ['내 과자 먹었지?!', '하나만 먹었어…'], ['{N}만 맨날 밖에 나가고! 나도 갈래!', '위험해서 그래…'], ['리모컨 내 거야!', '나도 보고 싶은 거 있어!']]);
    await g.run([['focus', p.en.x, p.en.z], ['say', 'sib', why[0], 'angry'], ['say', 'hero', why[1]]]);
    const v = await g.ask(`<p>동생이 잔뜩 토라졌어요. 어떻게 할까요?</p>`, [{ t: '양보할게', v: 'give', c: 'red' }, { t: '가위바위보로 정하자', v: 'rps' }, { t: '싫어!', v: 'no' }]);
    if (v === 'give') { fav('sib', 2); await g.run([['say', 'sib', '…정말? 히히, 고마워! 역시 {N} 최고야!', 'happy'], ['narr', '양보하니 마음이 따뜻해졌어요.']]); }
    else if (v === 'rps') { const r = await rps('동생'); fav('sib', 1); await g.run([['say', 'sib', r > 0 ? '칫, 이번엔 졌다! 다음엔 안 질 거야!' : r < 0 ? '야호! 내가 이겼다! 약속은 약속이야~' : '비겼네? 그럼 사이좋게 반반!', r < 0 ? 'happy' : 'sad']]); }
    else {
      await g.run([['say', 'sib', '으아앙! 엄마아~! {N가} 나한테 싫대!', 'sad']]);
      const mom = fam.mom; if (mom && mom.act !== 'sleep') { mom.en.x = p.en.x + 1.2; mom.en.z = p.en.z + 1.2; mom.en.obj.position.set(mom.en.x, 0, mom.en.z); }
      await g.run([['say', 'mom', '둘 다 그만! 사이좋게 지내야지. 서로 미안하다고 하자.', 'angry'], ['say', 'hero', '…미안해.'], ['say', 'sib', '나도 미안해… 헤헤.', 'happy'], ['say', 'mom', '그래, 그래야 우리 착한 아이들이지!', 'happy']]);
    }
    if (fam.sib) { fam.sib.act = null; fam.sib.evt = null; }
  }

  // ---------- 집 안 매 장면 ----------
  function setupHome(s) {
    const g = G(), E = g.E; clearBubbles(); Object.keys(fam).forEach(k => delete fam[k]); mealEnt = null; sitT = 0;
    tvObj = E.tick.find(o => o.userData.tvScreen) || null;
    E.ents.filter(e => e.kind === 'npc' && e.data.ai).forEach(en => { en.ai = { moving: false, pose: null }; const p = fam[en.id] = { id: en.id, en, act: null, barkAt: performance.now() + rnd(3000, 9000) }; if (!AUTO) startAct(p, pick(scheduleFor(en.id, s)), s, true); });
    lastK = -1; lastLamps = null; homeReady = true;
    // 반갑게 맞기
    const greeter = ['mom', 'dad'].map(k => fam[k]).find(p => p && p.act !== 'sleep');
    if (greeter && !AUTO) setTimeout(() => { bark(greeter.en, pick(isNight(s) ? ['이 밤에 어디 갔다 왔니?', '늦었다! 얼른 씻고 자렴.'] : ['왔니? 어서 와!', '우리 모험가 왔구나!', '배고프지? 손 씻고 와~'])); greeter.en.ai.wave = true; }, 900);
  }
  function lights(s) {
    const g = G(), asleep = g.E.heroPose === 'lie' && g.E.heroPoseOpt.sleep;
    const k = asleep ? Math.min(daylight(s), 0.45) : daylight(s), lamps = k < 0.6 && !asleep;
    if (Math.abs(k - lastK) > 0.02 || lamps !== lastLamps) { g.EN.setDaylight(k, lamps); lastK = k; lastLamps = lamps; }
    const tvOn = Object.values(fam).some(p => p.phase === 'do' && p.A && p.A.tv) || (g.E.heroPose && sitT > 0);
    if (tvObj) tvObj.userData.on = tvOn;
  }
  function mealTick(s) {
    const g = G(), E = g.E, h = hour(s), mi = MEALS.findIndex(([a, b]) => h >= a && h < b);
    const want = mi >= 0 && !s.today['meal' + mi];
    if (want && !mealEnt) { const sp = SPOT.chair5; mealEnt = { kind: 'spot', id: 'meal', x: sp[0] + 0.9, z: sp[1], r: 1.9, data: { type: 'meal', label: `${MEALS[mi][2]} 먹기`, meal: mi } }; E.ents.push(mealEnt); const cook = fam.mom && fam.mom.act !== 'sleep' ? fam.mom : fam.dad; if (cook) bark(cook.en, pick([`${MEALS[mi][2]} 먹자~!`, '밥 다 됐다! 얼른 와!', '맛있는 냄새 나지? 식탁으로 모여~']), 3200); }
    if ((!want || mi < 0) && mealEnt) { const i = E.ents.indexOf(mealEnt); if (i >= 0) E.ents.splice(i, 1); mealEnt = null; }
    if (mealEnt && h > MEALS[mi][0] + 0.35 && !s.today['mealnag' + mi] && fam.mom) { s.today['mealnag' + mi] = 1; bark(fam.mom.en, '밥 식는다~! 얼른 와서 먹어!', 3000); }
  }
  function reactTick(s, now) {
    const g = G(), E = g.E, h = E.hero.position;
    if (now < chkAt) return; chkAt = now + 4000;
    // 잔소리
    if (now > nagAt) {
      const adult = ['mom', 'dad'].map(k => fam[k]).find(p => p && p.act !== 'sleep' && !p.evt && Math.hypot(h.x - p.en.x, h.z - p.en.z) < 4.5);
      if (adult) {
        const hh = hour(s), lines = [];
        if ((hh >= 21.5 || hh < 5) && !E.heroPose) lines.push('벌써 밤이 깊었어! 얼른 씻고 자야지~', '내일 또 모험하려면 일찍 자야 해!');
        if (s.energy < 40) lines.push('얼굴이 반쪽이 됐네. 소파에서 좀 쉬렴.', '많이 지쳐 보인다. 좀 누워 있을래?');
        if ((s.bag || []).length >= 11) lines.push('가방이 터지겠다! 어항이랑 채집통에 정리 좀 해.');
        if (E.running) lines.push('집 안에서 뛰면 아래층에서 올라오신다~!', '살살 걸어 다니렴!');
        if (!s.today.practiced && hh >= 15 && hh < 21) lines.push('오늘 한자 연습은 했니? 책상에서 딱 다섯 글자만 써 보자.', '숙제는 다 했어? 한자 한 글자라도 써 보렴.');
        if (lines.length) { nagAt = now + rnd(40000, 70000); bark(adult.en, pick(lines), 3400); }
      }
    }
    // 동생이 와서 따지기 (가끔)
    const sib = fam.sib, abs = s.time + s.day * 1440;
    if (sib && !sib.evt && sib.act !== 'sleep' && sib.act !== 'meal' && !E.heroPose && abs > (s.fightAt || 0) + 240 && Math.hypot(h.x - sib.en.x, h.z - sib.en.z) < 7 && Math.random() < 0.12) { sib.evt = { k: 'fight', giveUp: now + 12000 }; bark(sib.en, pick(['야! 잠깐만!', '{N}! 할 말 있어!', '흥! 나 화났어!'])); }
    // 막내가 울기
    const baby = fam.baby;
    if (baby && !baby.evt && baby.act !== 'sleep' && baby.act !== 'nap' && baby.act !== 'meal' && abs > (s.cryAt || 0) + 200 && Math.random() < 0.08) {
      s.cryAt = abs; baby.evt = { k: 'cry', until: s.time + 40 };
      const helper = ['mom', 'dad'].map(k => fam[k]).filter(p => p && p.act !== 'sleep' && !p.evt).sort((a, b) => Math.hypot(a.en.x - baby.en.x, a.en.z - baby.en.z) - Math.hypot(b.en.x - baby.en.x, b.en.z - baby.en.z))[0];
      if (helper) setTimeout(() => { if (baby.evt) helper.evt = { k: 'soothe' }; }, 6000);
    }
  }
  function homeTick(dt, t, s) {
    const g = G(), now = performance.now();
    if (!homeReady) setupHome(s);
    lights(s);
    if (g.depth || g.E.frozen) { Object.values(fam).forEach(p => { p.en.ai.moving = false; }); return; }
    if (!AUTO) { Object.values(fam).forEach(p => personTick(p, dt, s, now)); reactTick(s, now); }
    mealTick(s);
    heroRestTick(dt, s);
  }

  // ---------- 쉬기: 소파에 앉기, 침대에 눕기 ----------
  function stand(pos) { const g = G(), E = g.E; E.heroPose = null; E.heroPoseOpt = null; E.onStand = null; if (pos) { E.hero.position.set(pos[0], 0, pos[1]); E.trail.forEach(tr => { tr[0] = pos[0]; tr[1] = pos[1]; }); } sitT = 0; }
  function sit() {
    const g = G(), E = g.E, sp = SPOT.sofaC; E.target = null; E.vx = E.vz = 0;
    E.hero.position.set(sp[0], 0, sp[1]); E.hero.rotation.y = sp[2]; E.heroPose = 'tv'; E.heroPoseOpt = { seatY: 0.14 }; sitT = 0.001; E.sitBoost = false;
    E.onStand = () => stand([sp[0] + 1.3, sp[1] + 0.4]);
    heroBark(pick(['아~ 포근하다.', '잠깐 쉬어 갈까?', '소파 최고!']));
    if (fam.sib && !fam.sib.evt && fam.sib.act !== 'sleep' && Math.random() < 0.5) { startAct(fam.sib, 'tvkid', ensure()); bark(fam.sib.en, '나도 같이 볼래!'); }
    return Promise.resolve();
  }
  // 침대 위에서 저장된 예전 기록도 걸을 수 있는 침대 옆에서 이어간다.
  const bedside = [-11.9, -6.2];
  function homePosition(pos) {
    return pos[0] === SPOT.myBed[0] && pos[1] === SPOT.myBed[1] ? bedside.slice() : pos;
  }
  function lie() {
    const g = G(), E = g.E, s = ensure();
    if (E.heroPose === 'lie') { E.onStand(); return Promise.resolve(); }
    const sp = SPOT.myBed;
    E.target = null; E.vx = E.vz = 0;
    E.hero.position.set(sp[0], 0, sp[1]); E.hero.rotation.y = 0;
    E.heroPose = 'lie';
    // 밤잠이 새벽을 지나도 잠든 시점의 목표 시각과 회복량을 유지한다.
    const night = isNight(s);
    const total = night ? (7 * 60 - s.time + 1440) % 1440 : 90;
    E.heroPoseOpt = {
      lieY: 0.68, sleep: false, night, total, slept: 0,
      startTime: s.time, startEnergy: s.energy, last: performance.now() + 600
    };
    E.onStand = () => {
      stand(bedside);
      // 일어나는 순간의 두 번째 탭이 새 잠을 시작하지 않도록 한다.
      E.bedReadyAt = performance.now() + 650;
      g.save(); g.updateHud(); lights(s);
    };
    return Promise.resolve();
  }
  // 다른 탭을 보는 동안 잠들거나 복귀할 때 시간이 건너뛰지 않게 한다.
  document.addEventListener('visibilitychange', () => {
    const E = G()?.E;
    if (document.hidden && E?.heroPose === 'lie') E.onStand();
  });
  function heroRestTick(dt, s) {
    const g = G(), E = g.E;
    if (E.heroPose === 'tv' && sitT > 0) {
      sitT += dt; s.energy = Math.min(100, (s.energy || 0) + dt * 3.5);
      if (sitT > 5 && !E.sitBoost) { E.sitBoost = true; s.inkBoost = Math.max(s.inkBoost || 0, 3); g.save(); g.updateHud(); heroBark('기운이 솟는다! (다음 전투 3번 먹물 가득)', 3000); }
      if ((Math.floor(sitT) % 2) === 0) g.updateHud();
    }
    if (E.heroPose !== 'lie') return;
    if (document.hidden || !document.getElementById('ov').hidden || !document.getElementById('rotate').hidden ||
        E.stick || E.target ||
        E.keys.l || E.keys.r || E.keys.u || E.keys.d) {
      E.onStand();
      return;
    }
    const rest = E.heroPoseOpt, now = performance.now();
    if (now <= rest.last) return;
    rest.sleep = true;
    // 낮잠은 1초에 6분, 밤잠은 12분. 느린 프레임이나 화면 복귀 때 큰 도약은 막는다.
    const seconds = Math.min(0.5, (now - rest.last) / 1000);
    rest.last = now;
    const before = rest.startTime + rest.slept;
    rest.slept = Math.min(rest.total, rest.slept + seconds * (rest.night ? 12 : 6));
    const time = rest.startTime + rest.slept;
    if (before < 1440 && time >= 1440) newDay(s);
    s.time = time % 1440;
    const gain = rest.night ? 100 - rest.startEnergy : 55;
    s.energy = Math.min(100, rest.startEnergy + gain * (rest.slept / rest.total));
    if (rest.slept < rest.total) return;

    // 중간에 일어나면 지난 시간과 그만큼 회복한 기운만 남고 완주 효과는 붙지 않는다.
    if (rest.night) { s.time = 7 * 60; s.cond.well = 5; }
    s.inkBoost = Math.max(s.inkBoost || 0, rest.night ? 5 : 2);
    E.onStand();
    if (rest.night) {
      Object.values(fam).forEach(p => { p.evt = null; startAct(p, pick(scheduleFor(p.id, s)), s, true); });
      if (fam.mom) bark(fam.mom.en, pick(['잘 잤니? 아침 먹자~', '일어났어? 오늘도 힘내자!', '푹 잤구나! 얼굴이 반짝반짝하네.']), 3200);
      g.banner('아침 7시, 잘 잤어요!', '다음 전투 5번은 체력이 늘고 먹물을 가득 채우고 시작해요', 2600);
    } else {
      g.banner('90분 낮잠 끝!', `기운 ${Math.round(s.energy)} · 다음 전투 2번 먹물 가득`, 2000);
    }
  }
  async function eat(en) {
    const g = G(), s = ensure(), mi = en.data.meal, food = pick(MENU[MEALS[mi][2]]);
    s.today['meal' + mi] = 1; g.E.frozen = true; await g.fade(true);
    const sp = SPOT.chair5; g.E.hero.position.set(sp[0], 0, sp[1]); g.E.hero.rotation.y = sp[2]; g.E.heroPose = 'eat'; g.E.heroPoseOpt = { seatY: 0.06 }; g.E.onStand = () => stand([sp[0] + 1.2, sp[1]]);
    await g.fade(false); g.E.frozen = g.depth > 0;
    s.energy = Math.min(100, s.energy + 40); s.cond.full = 3; ['mom', 'dad', 'sib', 'baby'].forEach(k => fav(k, 0.5)); g.save(); g.updateHud();
    await g.run([['say', 'mom', `오늘 ${MEALS[mi][2]}은 ${food}야. 많이 먹으렴!`, 'happy'], ['say', 'hero', pick(['잘 먹겠습니다!', '우와, 맛있겠다!', '냠냠! 엄마 최고!'])], ['say', fam.dad ? 'dad' : 'mom', pick(['꼭꼭 씹어 먹어야 키가 쑥쑥 큰단다.', '편식하지 말고 골고루!', '오늘 모험 이야기 좀 들려 줄래?']), 'happy']]);
    await g.banner('든든하다!', '기운 +40 · 다음 전투 3번 체력이 조금 늘어요', 1800);
  }

  // ---------- 친밀도 ----------
  function fav(id, n) { const s = ensure(); s.fam[id] = Math.min(20, (s.fam[id] || 0) + n); }
  async function favGifts(id) {
    const g = G(), s = ensure(), v = s.fam[id] || 0;
    if (id === 'mom' && v >= 6 && !s.flags.gift_momletter) { s.flags.gift_momletter = 1; await g.run([['say', 'mom', '이거 엄마가 쓴 응원 편지야. 힘들 때 꺼내 읽으렴. 사랑해!', 'happy'], ['gift', 'momletter', 10]]); }
    if (id === 'dad' && v >= 6 && !s.flags.gold_float) { s.flags.gold_float = 1; await g.run([['say', 'dad', '아빠의 비밀 무기, 황금 찌를 줄게! 이걸 쓰면 물고기가 물었을 때 시간이 넉넉해진단다.', 'happy'], ['life', 'gotItem', '황금 찌를']]); }
    if (id === 'sib' && v >= 6 && !s.flags.sib_drawing) { s.flags.sib_drawing = 1; s.coins = (s.coins || 0) + 5; await g.run([['say', 'sib', '이거 내가 그린 그림이야. {N과} 붓돌이! …그리고 내 용돈 동전 다섯 개도 줄게!', 'happy']]); }
    if (id === 'baby' && v >= 5 && !s.flags.baby_kiss) { s.flags.baby_kiss = 1; s.energy = 100; s.cond.well = Math.max(s.cond.well || 0, 3); await g.run([['say', 'baby', '{N}… 쪽!', 'happy'], ['narr', '막내의 뽀뽀에 기운이 가득 찼어요!']]); }
  }

  // ---------- 이야기 나누기 ----------
  const L = {
    mom: {
      day: s => [s.flags.done ? '동네 사람들이 다 네 이야기를 하더라. 엄마 어깨가 으쓱했지 뭐야!' : null, s.flags.c2done ? '관평천에 물이 다시 흐르니까 동네가 환해졌어. 오리들도 돌아왔대!' : null, s.flags.caught_fish ? '아빠가 네가 잡은 물고기 자랑을 얼마나 하던지!' : null, s.flags.won_plush ? '오락실에서 인형을 뽑았다며? 솜씨 좋네!' : null, '오늘은 어디까지 다녀왔니? 다친 데는 없고?', '밖에서 먹물 괴물을 만나면 무리하지 말고 꼭 쉬었다 가렴.', '엄마는 오늘 화분 분갈이를 했어. 새싹이 귀엽게 올라왔단다.'].filter(Boolean),
      chat: ['어릴 때 엄마도 한자를 배웠는데, 사람 인(人) 자가 서로 기댄 모양이라는 말이 참 좋더라.', '오늘 저녁엔 뭐 먹고 싶어? 미리 말해 주면 엄마가 생각해 볼게.', '막내가 오늘 처음으로 "붓돌이"라고 했어! 정말이야!', '동생이랑 사이좋게 지내 줘서 고마워. 동생이 너를 많이 따라 하더라.', '엄마는 네가 모험하는 것도 좋지만, 일찍 자는 것도 좋아해. 히히.', '빵집 사장님이 너 오면 갓 구운 빵 하나 주신대.', '물은 자주 마시고 있지? 모험가도 물을 마셔야 힘이 나.', '엄마도 오늘 한 글자 배웠어. 큰 대(大)! 팔 벌린 사람 같지 않니?']
    },
    dad: {
      fish: s => [!s.flags.caught_fish ? '물결이 동그랗게 퍼지는 곳이 낚시터야. 느낌표가 뜨면 꾹 누르렴. 빨간불이 켜지면 손을 떼렴.' : null, s.flags.caught_fish && !(s.caught || {})['f:goldcarp'] ? '관평천 어딘가에 황금 잉어가 산대. 아빠도 딱 한 번 봤어!' : null, (s.caught || {})['f:goldcarp'] ? '황금 잉어를 잡다니! 아빠 평생소원을 네가 이뤘구나!' : null, s.flags.c2done ? '맑은내에는 쉬리가 산대. 아주 맑은 물에만 사는 귀한 물고기야.' : null, '물고기는 잡고 나서 놓아주는 것도 멋진 낚시꾼이야.'].filter(Boolean),
      joke: ['왕이 넘어지면 뭐게? …킹콩! 하하하!', '세상에서 제일 뜨거운 과일은? 천도복숭아! 천 도나 되거든!', '바나나가 웃으면? 바나나킥! 큭큭.', '자동차를 톡 치면? 카톡! …어, 왜 안 웃어?', '세상에서 가장 쉬운 숫자는? 십구만! 쉽구만~!', '오리가 얼면? 언덕! …언 덕(duck)! 하하하!', '도둑이 제일 싫어하는 아이스크림은? 누가바! 누가 봐!', '소가 웃으면? 우하하! 소 우(牛) 자 알지?'],
      chat: ['아빠는 어릴 때 이 동네 관평천에서 송사리를 잡으며 놀았단다.', '어항 물은 일주일에 한 번 갈아 줘야 물고기들이 건강해.', '오늘 회사에서… 아니 집에서 신문을 세 번이나 읽었어. 하하.', '네 붓돌이 친구, 아빠랑 바둑 한 판 두자고 전해 줄래?', '먹물 괴물이 무섭지 않니? 무서울 땐 무섭다고 말해도 괜찮아.', '아빠가 만든 볶음밥은 엄마도 인정한 맛이야. 비밀 재료는 사랑!']
    },
    sib: {
      chat: s => ['{N}, 오늘 무슨 괴물 만났어? 나도 데려가 주면 안 돼?', '나 커서 곤충 박사 될 거야! 아니면 낚시왕!', (s.home || {}).bugs && s.home.bugs.length ? `채집통에 곤충이 ${s.home.bugs.length}마리나 있어! 매일 밥 줄게!` : '공원에 나비 많대! 잡아 오면 나 보여 줘!', s.flags.won_plush ? '오락실 인형 진짜 귀엽더라… 나도 하나만…' : '캐치팡팡 오락실 가 봤어? 인형뽑기 엄청 어렵대!', '막내가 내 블록 탑을 또 무너뜨렸어! 으으!', '붓돌이 진짜 말하는 거지? 나한테도 말 좀 걸어 보라고 해!', '나 오늘 엄마한테 칭찬받았다~ 장난감 정리했거든!']
    },
    baby: { chat: s => ['까꿍!', '붓돌이! 붓돌이!', '{N} 최고!', '빠방! 빠방!', '이거 줘~', '맘마!', '헤헤헤!', (s.home || {}).fish && s.home.fish.length ? '물꼬기! 물꼬기!' : '응애?'] }
  };
  const recent = {};
  function fresh(id, list) { const r = recent[id] = recent[id] || []; const c = list.filter(x => !r.includes(x)); const v = pick(c.length ? c : list); r.push(v); if (r.length > Math.min(5, list.length - 1)) r.shift(); return v; }
  async function talk(id) {
    const g = G(), s = ensure(), p = fam[id];
    if (!s.today['talk_' + id]) { s.today['talk_' + id] = 1; fav(id, 1); }
    if (p) { p.en.ai.moving = false; }
    if (id === 'baby' && p && p.evt && p.evt.k === 'cry') { p.evt = null; p.act = null; fav('baby', 1.5); await g.run([['say', 'hero', '까꿍! 울지 마~'], ['say', 'baby', '…헤헤! 까르르!', 'happy'], ['narr', '막내가 울음을 뚝 그쳤어요!']]); return favGifts(id); }
    if (p && p.act === 'sleep') { await g.run([['say', id, pick(['드르렁… 쿨…', '음냐… 오 분만 더…', 'Zzz…'])], ['narr', '쉿! 곤히 자고 있어요.']]); return; }
    // 동생은 가방 속 곤충이나 인형을 보면 먼저 알아챈다
    if (id === 'sib' && (((s.bag || []).some(i => i.k === 'bug') && !s.flags.show_bug) || ((s.bag || []).some(i => i.k === 'plush') && !s.flags.gift_sib))) { await window.LIFE.step('sibTalk'); return favGifts(id); }
    const ai = await aiAvailable();
    const menus = {
      mom: [['day', '오늘 있었던 일'], ['hungry', '배고파요'], ['study', '한자 숙제'], ['chat', '그냥 수다']],
      dad: [['fish', '낚시 이야기'], ['joke', '재밌는 얘기 해 주세요'], ['play', '같이 놀아요'], ['chat', '그냥 수다']],
      sib: [['rps', '가위바위보 하자'], ['show', '보여 줄 게 있어'], ['chat', '무슨 얘기 해 줄까?']],
      baby: [['peek', '까꿍 하기'], ['hug', '안아 주기'], ['chat', '말 걸어 보기']]
    };
    const opts = (menus[id] || [['chat', '이야기하기']]).map(([v, t]) => ({ t, v }));
    if (ai) opts.push({ t: '하고 싶은 말 하기', v: 'free', c: 'gold' });
    opts.push({ t: '그만', v: 'bye' });
    const hello = { mom: hour(s) < 10 ? '잘 잤니? 무슨 일이야?' : hour(s) > 19 ? '오늘 하루 어땠어?' : '응, 왜 그러니?', dad: pick(['오, 우리 모험가!', '무슨 일이니?', '아빠랑 놀까?']), sib: pick(['왜? 뭐?', '{N}! 놀자!', '응? 나 바빠! …농담이야.']), baby: pick(['아빠빠?', '헤헤!', '응?']) }[id] || '응?';
    const v = await g.ask(`<p><b>${g.nameOf(id)}</b>: ${hello}</p>`, opts);
    if (v === 'bye') return;
    if (v === 'free') return freeTalk(id);
    if (id === 'mom') {
      if (v === 'day') await g.run([['say', 'mom', fresh('mom_day', L.mom.day(s))]]);
      else if (v === 'hungry') { if (!s.today.snack && s.energy < 100) { s.today.snack = 1; s.energy = Math.min(100, s.energy + 30); g.save(); g.updateHud(); await g.run([['say', 'mom', pick(['배고프지? 엄마표 주먹밥 먹고 가렴!', '사과 깎아 줄게. 아~', '따뜻한 우유 한 잔 마시렴.']), 'happy']]); g.banner('기운 +30', '', 1100); } else await g.run([['say', 'mom', pick(['방금 먹었잖니~ 조금 있다 밥 먹자.', '군것질은 하루에 한 번만!', '곧 밥때니까 조금만 참으렴.'])]]); }
      else if (v === 'study') {
        if (s.today.practiced) await g.run([['say', 'mom', pick(['오늘 한자 연습 했구나! 엄마가 봤지~ 정말 잘했어!', '벌써 했어? 우리 {N} 최고!']), 'happy']]);
        else { const go = await g.ask('<p><b>엄마</b>: 오늘은 아직 안 했구나. 지금 같이 한 글자 써 볼까?</p>', [{ t: '네, 써 볼래요!', v: 1, c: 'red' }, { t: '이따가 할게요', v: 0 }]); if (go) { const ch = pick(s.learned.length ? s.learned : ['一']); await g.practice(ch); s.today.practiced = 1; fav('mom', 1); await g.run([['say', 'mom', `${ch} 자 멋지게 썼네! 내일도 한 글자씩 하자.`, 'happy']]); } else await g.run([['say', 'mom', '약속이다? 자기 전에 꼭 하자!']]); }
      }
      else await g.run([['say', 'mom', fresh('mom_chat', L.mom.chat)]]);
    } else if (id === 'dad') {
      if (v === 'fish') await g.run([['say', 'dad', fresh('dad_fish', L.dad.fish(s))]]);
      else if (v === 'joke') { await g.run([['say', 'dad', fresh('dad_joke', L.dad.joke), 'happy']]); if (fam.sib && Math.random() < 0.5) bark(fam.sib.en, pick(['아빠 또 그런다~', '하나도 안 웃겨! …큭.'])); }
      else if (v === 'play') { fav('dad', 1); if (p) p.en.ai.pose = 'cheer'; await g.run([['say', 'dad', '좋아! 비행기 태워 줄까? 슈웅~!', 'happy'], ['narr', '아빠가 번쩍 들어 올려 빙글빙글 돌려 주었어요!'], ['say', 'hero', '우와아! 한 번 더!']]); }
      else await g.run([['say', 'dad', fresh('dad_chat', L.dad.chat)]]);
    } else if (id === 'sib') {
      if (v === 'rps') { const r = await rps('동생'); fav('sib', 1); await g.run([['say', 'sib', r > 0 ? '으아, 또 졌어! 한 판만 더 해!' : r < 0 ? '내가 이겼다! {N}도 별거 아니네~' : '비겼다! 우리 둘 다 천재인가 봐!', r < 0 ? 'happy' : r > 0 ? 'sad' : 'happy']]); }
      else if (v === 'show') await window.LIFE.step('sibTalk');
      else await g.run([['say', 'sib', fresh('sib_chat', L.sib.chat(s))]]);
    } else if (id === 'baby') {
      if (v === 'peek') { fav('baby', 1); if (p) { p.en.ai.pose = 'cheer'; setTimeout(() => { if (p.en.ai.pose === 'cheer') p.en.ai.pose = null; }, 1500); } await g.run([['say', 'hero', '까~꿍!'], ['say', 'baby', '꺄르르르!', 'happy']]); }
      else if (v === 'hug') { fav('baby', 1); await g.run([['narr', '막내를 꼬옥 안아 주었어요. 따뜻하고 말랑말랑해요.'], ['say', 'baby', '{N} 좋아!', 'happy']]); }
      else await g.run([['say', 'baby', fresh('baby_chat', L.baby.chat(s)), 'happy']]);
    }
    await favGifts(id);
  }

  // ---------- 가위바위보 ----------
  function rps(who) {
    const g = G();
    return new Promise(done => {
      const H = ['가위', '바위', '보'], m = g.modal(`<div class="mcard mini" role="dialog" aria-label="가위바위보" style="width:min(460px,calc(100vw - 24px))"><h2>${who}와 가위바위보!</h2><p class="mmsg" aria-live="polite">무엇을 낼까요?</p><div class="rpsrow">${H.map((t, i) => `<button class="btn big" type="button" data-h="${i}">${t}</button>`).join('')}</div></div>`);
      m.querySelectorAll('[data-h]').forEach(b => b.onclick = async () => {
        const me = +b.dataset.h, you = Math.floor(Math.random() * 3), r = me === you ? 0 : (me - you + 3) % 3 === 1 ? 1 : -1; g.AU.play('click');
        m.querySelectorAll('[data-h]').forEach(x => x.disabled = true); m.querySelector('.mmsg').textContent = `나: ${H[me]} · ${who}: ${H[you]} → ${r > 0 ? '내가 이겼다!' : r < 0 ? '졌다…' : '비겼다!'}`;
        g.AU.play(r > 0 ? 'win' : r < 0 ? 'miss' : 'leaf'); await g.wait(1300); g.closeModal(m); done(r);
      });
      if (AUTO) { const r = 0; g.closeModal(m); done(r); }
    });
  }

  // ---------- Claude와 자유 대화 (아티팩트 안에서만) ----------
  let samp = null, sampTried = false;
  async function aiAvailable() { const s = ensure(); if (!s.aiChat || AUTO) return false; if (!sampTried) { sampTried = true; try { samp = window.claude && window.claude.use ? await Promise.race([window.claude.use('sample'), new Promise(r => setTimeout(() => r(null), 4000))]) : null; } catch (e) { samp = null; } } return !!samp; }
  const PERSONA = {
    mom: '주인공의 엄마. 다정하고 따뜻하지만 건강과 공부는 꼼꼼히 챙기며 가끔 귀여운 잔소리를 한다.',
    dad: '주인공의 아빠. 장난스럽고 아재 개그를 좋아하며 낚시를 사랑한다. 아이를 늘 응원한다.',
    sib: '주인공의 동생(초등 저학년). 장난꾸러기이고 곤충과 인형을 좋아하며 주인공을 따라 하고 싶어 한다. 가끔 투정을 부린다.',
    baby: '주인공의 막내 동생(두세 살). 두세 단어로만 옹알이하듯 말한다.',
    baker: '관평동 빵집 사장님. 밝고 넉넉하며 빵 이야기를 좋아한다.', grandma: '문방구 할머니. 느긋하고 정이 많으며 옛날이야기를 들려준다.', guard: '아파트 경비 아저씨. 성실하고 동네 안전을 챙긴다.', coach: '초등학교 체육 선생님. 활기차고 운동을 권한다.', scientist: '테크노밸리 연구원 누나. 호기심 많고 과학 이야기를 쉽게 해 준다.', kong: '놀이터에서 노는 친구 콩이. 수다스럽고 숫자 놀이를 좋아한다.', elder: '서예 학원 백운 선생님. 차분하고 지혜롭다.', owner: '캐치팡팡 오락실 사장님. 유쾌하고 인형뽑기 비결을 알려 준다.'
  };
  const hist = {};
  async function freeTalk(id) {
    const g = G(), s = ensure();
    for (let turn = 0; turn < 6; turn++) {
      const text = await askText(`${g.nameOf(id)}에게 하고 싶은 말`);
      if (!text) return;
      const h = hist[id] = (hist[id] || []).slice(-8); h.push(['나', text]);
      g.E.frozen = true; const wait = bark(fam[id] && fam[id].en, '음…', 8000); void wait;
      const reply = await aiLine(id, h);
      g.E.frozen = g.depth > 0;
      const out = reply || fresh(id + '_fb', (L[id] && (typeof L[id].chat === 'function' ? L[id].chat(s) : L[id].chat)) || ['그렇구나!']);
      h.push([g.nameOf(id), out]);
      await g.run([['say', id, out]]);
      if (!reply) return;
    }
  }
  function askText(title) {
    const g = G();
    return new Promise(done => {
      const m = g.modal(`<div class="mcard" role="dialog" aria-label="${title}" style="width:min(520px,calc(100vw - 24px))"><h2>${title}</h2><input type="text" class="saytext" maxlength="80" placeholder="예: 오늘 물고기 잡았어요!" autocomplete="off"><div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-x>그만</button><button class="btn red" type="button" data-ok>말하기</button></div><p class="note">Claude가 대답을 지어 줘요. 처음 한 번은 허락을 물어볼 수 있어요.</p></div>`);
      const inp = m.querySelector('input'); setTimeout(() => inp.focus(), 50);
      const fin = v => { g.closeModal(m); done(v); };
      m.querySelector('[data-ok]').onclick = () => fin(inp.value.trim().slice(0, 80)); m.querySelector('[data-x]').onclick = () => fin('');
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fin(inp.value.trim().slice(0, 80)); } });
    });
  }
  async function aiLine(id, h) {
    const g = G(), s = ensure(); if (!(await aiAvailable())) return null;
    const learned = (s.learned || []).slice(-12).map(c => `${c}(${(window.DATA.HANJA[c] || {}).hun || ''} ${(window.DATA.HANJA[c] || {}).eum || ''})`).join(', ');
    const prog = s.flags.done ? '먹물 비 사건을 모두 해결함' : s.flags.c4done ? '글월나라 네 지역을 구함' : s.flags.c1done ? '불꽃골을 구함' : '모험을 막 시작함';
    const where = (g.PK.areas[s.area] || {}).name || '관평동';
    const prompt = `너는 어린이 한자 학습 게임 '한자 마법 대모험' 속 등장인물 "${g.nameOf(id)}"야. 성격: ${PERSONA[id] || '친절한 동네 사람'}
지금 상황: 장소 ${where}, 시각 ${clockText(s)}, 주인공(${s.name}) 기운 ${Math.round(s.energy)}/100, 이야기 진행: ${prog}, 집 어항 물고기 ${(s.home.fish || []).length}마리, 채집통 곤충 ${(s.home.bugs || []).length}마리, 주인공이 배운 한자 일부: ${learned || '아직 없음'}.
규칙: 반드시 한국어로, 어린이에게 말하듯 다정하고 쉽게, 한두 문장(60자 안팎)으로 대사만 말해. 이름표·따옴표·괄호 설명 없이. 무섭거나 폭력적이거나 어른스러운 이야기는 하지 마. 실제 주소·학교·전화번호 같은 개인 정보를 묻지 마. 게임 밖 실제 장소에 혼자 가라고 하지 마. 한자의 뜻과 소리는 위 목록에 있는 것만 말하고, 모르는 한자는 '한자 도감에서 같이 찾아보자'고 해. 아이가 슬프거나 걱정되는 말을 하면 다정하게 위로하고 진짜 가족(어른)에게 꼭 이야기하라고 권해.
지금까지 대화:
${h.map(([w, t]) => `${w}: ${t}`).join('\n')}
${g.nameOf(id)}의 다음 대사:`;
    try {
      const r = await Promise.race([samp(prompt, { modelTier: 'default', cache: false }), new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), 15000))]);
      let t = String((r && r.text) || '').replace(/^["“'‘\s]+|["”'’\s]+$/g, '').replace(/^[^:]{1,8}:\s*/, '').replace(/\s+/g, ' ').trim();
      if (!t) return null; if (t.length > 140) t = t.slice(0, 138) + '…'; return t;
    } catch (e) { if (e && e.code === 'not_granted') { s.aiChat = false; g.save(); } return null; }
  }

  // ---------- 동네 사람: 돌아다니기와 말 ----------
  const TOWN = {
    baker: { roam: 1.6, work: 'sweep', bark: ['갓 구운 빵 나왔어요~!', '오늘 소보로빵이 특히 맛있단다.', '빵 냄새 맡고 왔구나?'], chat: s => ['우리 빵집 단팥빵은 할머니 비법이란다.', s.flags.c1done ? '화덕에 불이 다시 붙어서 얼마나 기쁜지 몰라! 다 네 덕분이야.' : '화덕 불만 붙으면 빵을 마음껏 구울 텐데…', '빵은 기다림이야. 반죽이 부풀 때까지 꾹 참아야 하거든.', '아침마다 다섯 시에 일어나서 빵을 굽는단다. 부지런하지?'] },
    grandma: { roam: 1.2, work: 'water', bark: ['아이고, 우리 꼬마 모험가 왔네.', '공책 필요하면 말하렴~', '천천히 다니거라.'], chat: s => ['할머니 어릴 땐 연필 한 자루를 아껴서 몽당연필이 될 때까지 썼단다.', '글씨는 마음을 비추는 거울이란다. 또박또박 쓰렴.', s.flags.q_gm2 ? '네가 찾아 준 숫자 덕분에 공책 장사가 잘된단다.' : '요즘 공책에 숫자가 자꾸 사라져서 걱정이야.', '저기 화분 좀 보렴. 할머니가 십 년 키운 꽃이야.'] },
    guard: { roam: 4, bark: ['안전 제일!', '차 조심하거라!', '오늘도 이상 무!'], chat: s => ['밤에도 아저씨가 아파트를 지키고 있으니 걱정 말거라.', '자전거 탈 때는 꼭 앞을 잘 보고 다니렴.', s.flags.q_guard ? '주차장 생쥐들은 그 뒤로 한 마리도 안 보인단다!' : '주차장에 먹물 생쥐가 자꾸 나와서 큰일이야.', '택배 상자가 산더미야. 오늘은 무슨 날인가?'] },
    coach: { roam: 5, fast: 1, bark: ['하나, 둘! 하나, 둘!', '같이 뛰자!', '물 마시고 뛰어라~'], chat: s => ['운동하면 머리도 맑아져서 한자도 더 잘 외워진단다!', '달리기는 팔을 힘차게 흔드는 게 비결이야.', s.flags.q_coach ? '운동장이 깨끗해져서 아이들이 신나게 뛰어논단다. 고맙다!' : '운동장에 먹물 괴물이 있어서 체육 시간을 못 하고 있어.', '선생님은 하루에 운동장 열 바퀴를 뛴단다!'] },
    scientist: { roam: 2, work: 'clip', bark: ['흠, 이 숫자가 맞나…', '실험은 기록이 생명!', '오, 꼬마 연구원 왔구나!'], chat: s => ['바람개비가 도는 건 바람이 밀어 주기 때문이야. 바람 풍(風) 자를 배웠다면서?', '구름은 아주 작은 물방울들이 모인 거야. 신기하지?', s.flags.c5done ? '구름봉에 바람이 돌아와서 연구소 전기도 다시 잘 들어와!' : '연구소 바람개비가 멈춰서 연구가 안 돼…', '궁금한 건 꼭 질문하렴. 질문이 과학의 시작이야!'] },
    kong: { roam: 2.5, work: 'jump', bark: ['하나, 둘, 셋! 줄넘기 백 번 도전!', '야호~!', '같이 놀자!'], chat: s => ['나 오늘 줄넘기 쉰 번 했다! 대단하지?', '하나, 둘, 셋… 숫자 한자로 세면 一, 二, 三이지!', s.flags.q_kong ? '그네 다시 탈 수 있어서 너무 좋아! 고마워!' : '그네에 먹방울들이 앉아 있어서 못 타겠어!', '너 오락실 가 봤어? 나 인형 하나도 못 뽑았어…'] },
    kid1: { roam: 4, fast: 1, bark: ['우와, 붓이 둥둥 떠다녀!', '잡기 놀이 할래?', '헤헤!'], chat: s => ['공원 새싹 봤어? 엄청 커졌어!', '나도 한자 배우고 싶어! 사람 인(人)은 쓸 줄 알아!', '동화울수변공원에 오리가 있어!'] },
    elder: { roam: 1, work: 'write', bark: ['붓끝에 마음을 담거라.', '천천히, 또박또박.', '오늘도 한 획 한 획.'], chat: s => ['글자 하나에도 옛사람들의 생각이 담겨 있단다.', '획순을 지키면 글씨가 바르고 아름다워지지.', `벌써 ${(s.learned || []).length}글자를 배웠구나. 대견하다.`, '어제 배운 글자를 오늘 다시 써 보는 것, 그것이 진짜 공부란다.'] },
    smith: { roam: 1.5, work: 'hammer', bark: ['땅! 땅! 땅!', '쇠는 뜨거울 때 두드려야지!', '불꽃이 튄다, 조심!'], chat: s => ['불이 있어야 쇠를 다룰 수 있지. 불 화(火) 자를 잊지 말거라!', '대장간 일은 힘(力)도 필요하지만 끈기가 제일이란다.'] },
    owner: { chat: s => ['화면을 끌어 집게를 옮겨 봐. 인형 한가운데를 노려!', '먹방울 인형이 생각보다 인기가 많아.', (s.coins || 0) < 2 ? '동전이 모자라는구나. 반짝이 잎을 모아 오렴!' : '오늘 운이 좋아 보이는데? 한 판 해 볼래?', '아저씨도 어릴 땐 하루 종일 오락실에서 살았단다. 숙제는 하고!'] }
  };
  const townState = new Map();
  // 때와 날씨에 맞는 인사
  function moodBarks(s) {
    const SK = window.SKY; if (!SK) return null; const w = SK.weather(), h = hour(s);
    if (w === 'rain') return ['비 온다~ 우산 챙겼니?', '빗소리 좋구나.', '비 오는 날엔 물고기가 잘 문단다.', '미끄러우니 천천히 다니렴!'];
    if (w === 'rainbow') return ['우와, 저기 무지개 좀 봐!', '비 그치고 무지개가 떴네!', '무지개 끝에 보물이 있대~'];
    if (h >= 20 || h < 5) return ['밤이 늦었구나. 집에 가야지~', '밤하늘 별이 참 많네.', '어두우니 조심해서 다니렴.', '쉿, 귀뚜라미 소리 들리니?'];
    if (h < 8) return ['일찍 일어났구나! 좋은 아침~', '아침 공기가 상쾌하지?', '새들이 노래하네.'];
    if (h >= 17) return ['노을이 참 곱다~', '저녁 먹을 시간이네!', '해가 지고 있어.'];
    return null;
  }
  function townTick(dt, t, s) {
    const g = G(), E = g.E, h = E.hero.position, now = performance.now();
    if (AUTO || g.depth || E.frozen) { E.ents.forEach(en => { if (en.ai) en.ai.moving = false; }); return; }
    for (const en of E.ents) {
      if (en.kind !== 'npc' || !en.data.roam) continue;
      if (!en.ai) { en.ai = { moving: false, pose: null }; townState.set(en, { home: [en.x, en.z], tgt: null, wait: rnd(1, 4) }); }
      const st = townState.get(en) || { home: [en.x, en.z], tgt: null, wait: 1 }; townState.set(en, st);
      const T = TOWN[en.id] || {}, dh = Math.hypot(h.x - en.x, h.z - en.z);
      if (dh < 3.2) { // 주인공이 다가오면 멈추고 돌아본다
        en.ai.moving = false; en.ai.pose = null; const want = Math.atan2(h.x - en.x, h.z - en.z) + (en.obj.userData.turn || 0); en.obj.rotation.y += Math.atan2(Math.sin(want - en.obj.rotation.y), Math.cos(want - en.obj.rotation.y)) * Math.min(1, dt * 5);
        if (!st.waved) { st.waved = true; en.ai.wave = true; } if (T.bark && now > (st.barkAt || 0)) { st.barkAt = now + rnd(25000, 45000); const sk = moodBarks(s); bark(en, pick(sk && Math.random() < 0.6 ? sk : T.bark)); }
        continue;
      }
      if (dh > 9) st.waved = false;
      if (!st.tgt) { st.wait -= dt; en.ai.moving = false; en.ai.pose = T.work || null; if (st.wait <= 0) { for (let i = 0; i < 6; i++) { const a = rnd(0, 6.28), r = rnd(0.5, en.data.roam), x = st.home[0] + Math.cos(a) * r, z = st.home[1] + Math.sin(a) * r; if (!g.EN.blocked(x, z)) { st.tgt = [x, z]; break; } } st.wait = rnd(2, 6); } }
      else { const dx = st.tgt[0] - en.x, dz = st.tgt[1] - en.z, d = Math.hypot(dx, dz), sp = T.fast ? 3.2 : 1.5; if (d < 0.1) { st.tgt = null; continue; } const stp = Math.min(d, sp * dt); en.x += dx / d * stp; en.z += dz / d * stp; en.obj.position.set(en.x, 0, en.z); const want = Math.atan2(dx, dz) + (en.obj.userData.turn || 0); en.obj.rotation.y += Math.atan2(Math.sin(want - en.obj.rotation.y), Math.cos(want - en.obj.rotation.y)) * Math.min(1, dt * 8); en.ai.moving = true; en.ai.speed = sp / 7; en.ai.pose = null; }
    }
  }
  // 동네 사람과 이야기: 정해진 대사(이야기 진행)와 수다를 번갈아
  async function chat(en, defScript) {
    const g = G(), s = ensure(), T = TOWN[en.id]; if (!T || !T.chat) return false;
    const seen = s.today['seen_' + en.id] || 0; s.today['seen_' + en.id] = seen + 1;
    if (seen === 0 && defScript) return false;          // 처음엔 원래 대사
    const ai = Math.random() < 0.5 && await aiAvailable();
    if (ai) { const line = await aiLine(en.id, [['나', '(인사하며 다가간다)']]); if (line) { await g.run([['focus', en.x, en.z], ['say', en.id, line]]); return true; } }
    if (defScript && Math.random() < 0.3) return false;
    await g.run([['focus', en.x, en.z], ['say', en.id, fresh('town_' + en.id, T.chat(s))]]);
    return true;
  }

  // ---------- 매 장면 ----------
  let hudT = 0;
  function onTick(dt, t) {
    const g = G(); if (!g || !g.E.hero) return; const s = ensure();
    if (g.E.area && g.E.area.id !== lastArea) { lastArea = g.E.area.id; homeReady = false; clearBubbles(); townState.clear(); }
    if (s.night) return; // 별책에는 별도의 밤이 계속된다.
    if (!g.depth && !g.E.frozen && g.E.heroPose !== 'lie') { s.time += dt * (window.SKY ? window.SKY.rate(s.time) : MIN_PER_SEC); if (s.time >= 1440) { s.time -= 1440; newDay(s); } }
    if (s.area === 'home') homeTick(dt, t, s); else townTick(dt, t, s);
    updateBubbles();
    if ((hudT -= dt) < 0) { hudT = 2; g.updateHud(); }
  }
  function hook() { const g = G(); if (g && g.E && !g.E.onTick) g.E.onTick = onTick; }
  setInterval(hook, 500);

  // 시험용: 식구 상태 보기, 사건 일으키기
  const dbg = () => Object.fromEntries(Object.values(fam).map(p => [p.id, { act: p.act, phase: p.phase, evt: p.evt && p.evt.k, x: +p.en.x.toFixed(1), z: +p.en.z.toFixed(1), pose: p.en.ai.pose }]));
  const force = k => { const now = performance.now(), s = ensure(); if (k === 'fight' && fam.sib) fam.sib.evt = { k: 'fight', giveUp: now + 15000 }; if (k === 'cry' && fam.baby) { fam.baby.evt = { k: 'cry', until: s.time + 40 }; const h = fam.mom || fam.dad; if (h) setTimeout(() => { if (fam.baby.evt) h.evt = { k: 'soothe' }; }, 3000); } };
  // 시간 건너뛰기 (벤치에서 기다리기 등): 지정한 시각까지
  function advanceTo(min) { const s = ensure(); let add = min - s.time; if (add <= 0) add += 1440; s.time += add; while (s.time >= 1440) { s.time -= 1440; newDay(s); } return add; }
  window.FAM = { barkAt: (en, text) => bark(en, text), ensure, clockText, homePosition, sit, lie, eat, talk, chat, isNight, hour, dbg, force, advanceTo, onPractice: () => { ensure().today.practiced = 1; } };
})();

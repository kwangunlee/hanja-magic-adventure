/* 한자 마법 대모험 2 — 게임 진행 (탐험, 이야기, 전투, 화면) */
{
  const D = window.DATA, EN = window.ENGINE, M = window.MODELS, AU = window.AU, WR = window.WRITER;
  const VERSION = '2.1.0';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // ?autotest: 자동 시험용 빠른 모드 (애니메이션 생략, 글씨는 명필로 처리, 대사는 기록)
  const AUTO = /autotest/.test(location.search), LOG = []; window.__log = LOG;
  const wait = ms => new Promise(r => setTimeout(r, AUTO ? ms * 0.03 : ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KIND_COL = { big: '#d6302f', power: '#d6302f', heal: '#e0567a', shield: '#8a6a44', stop: '#6b5a8a', ult: '#e0a21a', weak: '#6b8a3a', study: '#3a7ab0', ink: '#3a3a5a', first: '#d6302f', assist1: '#3aa0a0', king: '#c99a00', reset: '#6b5a8a', banish: '#5a5a6a' };
  const DIFF = { easy: { hint: 1, auto: 3, dmg: 0.7, outline: true, len: 1.6 }, normal: { hint: 2, auto: 5, dmg: 1, outline: true, len: 1.25 }, hard: { hint: 3, auto: false, dmg: 1.15, outline: false, len: 1.1 } };
  const NUM_READ = ['일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십'];

  // ---------- 콘텐츠 팩 합치기 ----------
  const PK = { areas: {}, scripts: {}, quests: [], interludes: {}, lines: {}, themes: {}, packs: [] };
  (window.GAME_PACKS || []).forEach(p => { PK.packs.push(p.id + '@' + p.version); Object.assign(PK.areas, p.areas || {}); Object.assign(PK.scripts, p.scripts || {}); PK.quests.push(...(p.quests || [])); Object.assign(PK.interludes, p.interludes || {}); Object.assign(PK.lines, p.lines || {}); Object.assign(PK.themes, p.themes || {}); Object.assign(window.WORLD.P, p.props || {}); });
  // 다른 팩이 이미 있는 지역에 더하기: 배열은 잇고, 함수는 합치고, '$이름'은 바꾸는 함수
  const valf = (f, s) => typeof f === 'function' ? f(s) : f;
  (window.GAME_PACKS || []).forEach(p => Object.entries(p.extend || {}).forEach(([id, ex]) => { const A = PK.areas[id]; if (!A) return; Object.entries(ex).forEach(([k, v]) => {
    if (k[0] === '$') { A[k.slice(1)] = v(A[k.slice(1)]); return; }
    const cur = A[k];
    if (cur === undefined) A[k] = v;
    else if (typeof cur === 'function' || typeof v === 'function') A[k] = s => [...(valf(cur, s) || []), ...(valf(v, s) || [])];
    else if (Array.isArray(cur)) A[k] = cur.concat(v);
    else if (typeof cur === 'object') Object.assign(cur, v);
    else A[k] = v;
  }); }));
  // 승리 후 이어지는 대사 (주민 부탁)
  const FOE_WIN = { gp_park: 'guard_win', gp_play: 'kong_win', gp_field: 'coach_win' };

  // ---------- 상태와 저장 ----------
  // 플레이어 세 칸. 1번 칸은 예전 저장 자리를 그대로 쓴다
  // 프리뷰 전용. 저장 칸에 들어가지 않고 기존 전투와 같은 쓰기·방어·아이템 처리를 사용한다.
  const drills = [
    { id:'battle', label:'먹방울', area:'gp', enemies:['inkblob'], deck:['一','大','火'], lv:1 },
    { id:'pair', label:'두 마리', area:'gp', enemies:['ashbat','dryreed'], deck:['一','水','火','止','心'], lv:2 },
    { id:'hanbal', label:'한발', area:'river', enemies:['hanbal'], boss:1, deck:['一','水','大','力','心','止'], lv:3 },
    { id:'chain', label:'연계', area:'gp', enemies:['ashbat','dryreed'], deck:['一','水','力','雷','光','火'], lv:3 }
  ];
  const drillId = window.ADVENTURE_PREVIEW && new URLSearchParams(location.search).get('practice');
  const drill = drills.find(d=>d.id===drillId);
  function drillUrl(id) {
    const url = new URL(location.href);
    if(id) url.searchParams.set('practice',id);
    else url.searchParams.delete('practice');
    return url.href;
  }
  // 세종시 검토는 URL로만 들어가는 메모리 전용 체험이다. 슬롯 키를 선택하지 않는다.
  const sejongTest=!!window.ADVENTURE_PREVIEW && new URLSearchParams(location.search).get('story')==='sejong';
  function leaveSejongTest(){
    const url=new URL(location.href);
    for(const k of ['story','stage','practice','play','autotest'])url.searchParams.delete(k);
    location.replace(url.href);
  }
  const BASEKEY = sejongTest ? 'hanja-sejong-trial' : window.ADVENTURE_PREVIEW ? 'hanja-preview-95' : 'hanja-adventure-2', SLOTS = 3;
  const bakeryTest = !!window.ADVENTURE_PREVIEW && new URLSearchParams(location.search).get('story')==='bulssi';
  const nightTest = !!window.ADVENTURE_PREVIEW && new URLSearchParams(location.search).get('story')==='kkaebi';
  let nightBase=null;
  let slot = 1; if (!sejongTest && !drill && !nightTest && !bakeryTest) try { slot = Math.min(SLOTS, Math.max(1, +(localStorage.getItem(BASEKEY + ':cur') || 1) || 1)); } catch (e) { }
  const keyOf = n => n === 1 ? BASEKEY : BASEKEY + ':p' + n, docOf = n => n === 1 ? 'save2' : 'save2_p' + n;
  let KEY = keyOf(slot), dbApi = null, userId = null;
  const fresh = () => ({ v: 2, ver: VERSION, name: '하람', diff: 'easy', travelPace: 'quick', bgm: true, sfx: true, voice: false, flags: {}, learned: [], party: [], lv: 1, xp: 0, gifts: [], met: [], foes: [], diary: [], deck: [], area: 'gp', pos: null, saved: 0, best: 0, packs: [], rides: [], ride: null, bag: [], coins: 0, energy: 100, inkBoost: 0, caught: {}, home: { fish: [], bugs: [], plush: [], slots: {}, wall: 'cream', floor: 'oak' }, time: 540, day: 1, fam: {}, cond: {}, today: {}, aiChat: true });
  let S = fresh(), dbDoc = null;
  const pendingWrites = new Map();
  function readSlot(n) { try { return migrate(JSON.parse(localStorage.getItem(keyOf(n)) || 'null')); } catch (e) { return null; } }
  function applyGender() { M.setHeroGender && M.setHeroGender(S.gender || 'boy'); EN.clearPortrait && EN.clearPortrait('hero'); }
  async function useSlot(n) {
    const keep = { bgm: S.bgm, sfx: S.sfx, voice: S.voice };
    slot = n; KEY = keyOf(n); try { localStorage.setItem(BASEKEY + ':cur', n); } catch (e) { }
    S = readSlot(n) || Object.assign(fresh(), keep); dbDoc = dbApi && userId ? dbApi.doc('data/users/' + userId + '/' + docOf(n)) : null;
    if (dbDoc) try { const sn = await dbDoc.get(); if (sn.exists) { const r = migrate(sn.data()); if (r && (r.saved || 0) > (S.saved || 0)) { S = r; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } } } } catch (e) { }
    applyGender(); AU.setOn('bgm', S.bgm); AU.setOn('sfx', S.sfx);
  }
  function migrate(d) {
    if (!d || typeof d !== 'object' || d.v !== 2) return null;
    const r = Object.assign(fresh(), d, { flags: Object.assign({}, d.flags) });
    (r.party || []).forEach(id => { r.flags['join_' + id] = 1; });           // 예전 저장: 합류 표시가 없던 버그 보정
    if (r.flags['tr:sprout1'] && !r.flags.sprout1) r.flags.sprout1 = 1;      // 예전 저장: 새싹 완료 표시가 없던 버그 보정
    return r;
  }
  function savedPosition(area, pos) {
    return area === 'home' && pos && window.FAM ? FAM.homePosition(pos) : pos;
  }
  function save() {
    if (sejongTest || drill || bakeryTest) return;
    if(nightTest){ if(S.night)NIGHT.remember(S.night); return; }
    // 꿈속에서 얻은 임시 장비, 레벨과 좌표는 모험 저장에 넣지 않는다.
    if(nightBase){
      nightBase.kkaebiNight=S.night;
      nightBase.saved=Date.now();
      persist(nightBase);
      return;
    }
    S.saved = Date.now(); S.ver = VERSION; S.packs = PK.packs;
    if (EN.mode === 'explore' && EN.E.hero) S.pos = savedPosition(S.area, [EN.E.hero.position.x, EN.E.hero.position.z]);
    persist(S);
  }
  function persist(player) {
    const serialized = JSON.stringify(player);
    try {
      localStorage.setItem(KEY, serialized);
      $('#saveWarning').hidden = true;
    } catch (e) { $('#saveWarning').hidden = false; }
    // 저장 예약 뒤 플레이어를 바꿔도 처음 선택한 문서에만 쓴다.
    const destination = dbDoc;
    if (destination) {
      const n = slot;
      clearTimeout(pendingWrites.get(n));
      pendingWrites.set(n, setTimeout(async () => {
        pendingWrites.delete(n);
        try { await destination.set(JSON.parse(serialized)); } catch (e) { }
      }, 1500));
    }
  }
  const hasSave = () => S.learned.length > 0 || Object.keys(S.flags).length > 0;
  function reqOk(r) { return EN.reqOk(r, S); }

  // 조사 처리
  function batchim(w) { const c = w.charCodeAt(w.length - 1); if (c < 0xAC00 || c > 0xD7A3) return false; return (c - 0xAC00) % 28 !== 0; }
  const PAIRS = { '이': ['이', '가'], '가': ['이', '가'], '은': ['은', '는'], '는': ['은', '는'], '을': ['을', '를'], '를': ['을', '를'], '아': ['아', '야'], '야': ['아', '야'], '과': ['과', '와'], '와': ['과', '와'] };
  const jo = (w, p) => w + (batchim(w) ? PAIRS[p][0] : PAIRS[p][1]);
  function fmt(t) {
    return String(t).replace(/연구원 누나/g, S.gender === 'girl' ? '연구원 언니' : '연구원 누나').replace(/\{N(이|가|은|는|을|를|아|야|과|와)?\}/g, (m, p) => p ? jo(S.name, p) : S.name)
      .replace(/\{(\w+)\}/g, (m, k) => k === 'hint' ? hintText() : PK.lines[k] ? PK.lines[k](S) : m);
  }
  const NAMES = {
    hero: ['{N}', 'hero'], butdol: ['붓돌이'], elder: ['백운 선생님'], kong: ['콩이'], baker: ['빵집 사장님'], grandma: ['문방구 할머니'], guard: ['경비 아저씨'], coach: ['체육 선생님'], scientist: ['연구원 누나'], kid1: ['공원 어린이', 'kid'],
    smith: ['무쇠 아저씨'], bulssi: ['불씨'], bulssiCold: ['불씨'], turtle: ['느릿 할배'], iseul: ['이슬'], jar: ['항아리 속 목소리'], sinmok: ['서낭나무'], kkaebi: ['깨비'], bau: ['바우'], bauSad: ['바우'], hwiri: ['휘리'], hwiriSad: ['휘리'],
    mukwang: ['묵왕'], mugi: ['묵이'], clouddragon: ['흑운룡'], clouddragonWhite: ['구름용'], inkblob: ['먹방울'], toadgen: ['먹두꺼비 장군'], hanbal: ['한발'], inktree: ['먹나무'], eraser: ['지우개 거인'], inkknight: ['먹물 기사']
  };
  (window.GAME_PACKS || []).forEach(p => Object.assign(NAMES, p.names || {}));
  const nameOf = w => fmt((NAMES[w] || [w])[0]);
  const modelOf = w => (NAMES[w] && NAMES[w][1]) || w;
  const meet = id => { const b = { bulssiCold: 'bulssi', bauSad: 'bau', hwiriSad: 'hwiri', clouddragon: 'clouddragonWhite' }[id] || id; if (D.PEOPLE[b] && !S.met.includes(b)) S.met.push(b); };

  // ---------- 화면 공통 ----------
  const show = (id, on = true) => { const e = $('#' + id); if (e) e.hidden = !on; };
  async function fade(on) { const f = $('#fade'); f.style.opacity = on ? 1 : 0; await wait(reduced || AUTO ? 0 : 320); }
  const FX = (() => {
    const cv = $('#fx'), c = cv.getContext('2d'); let P = [], L = [], W = 0, H = 0, run = false;
    function size() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); }
    addEventListener('resize', size); size();
    const N = n => reduced ? Math.ceil(n / 4) : n;
    let lastT = 0;
    function loop(ts) {
      // 시간 기준으로 늙게 한다: 화면이 느린 기기에서도 효과가 같은 시간만큼만 남는다 (1 = 1/60초)
      const f = lastT ? Math.min(4, Math.max(0.25, (ts - lastT) / 16.67)) : 1; lastT = ts;
      c.clearRect(0, 0, W, H);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.t += f; if (p.t > p.life) { P.splice(i, 1); continue; }
        const dr = Math.pow(p.dr || 1, f); p.vx *= dr; p.vy = p.vy * dr + (p.g || 0) * f; p.x += p.vx * f; p.y += p.vy * f;
        const k = 1 - p.t / p.life; c.globalAlpha = Math.max(0, Math.min(1, k * 1.6)); c.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; c.fillStyle = p.col; c.strokeStyle = p.col;
        const r = p.r * (p.grow ? 1 + (1 - k) * p.grow : (p.shrink ? k : 1));
        c.save(); c.translate(p.x, p.y); c.rotate((p.rot || 0) + (p.vr || 0) * p.t);
        switch (p.sh) {
          case 'drop': c.beginPath(); c.moveTo(0, -r * 1.6); c.quadraticCurveTo(r, 0, 0, r); c.quadraticCurveTo(-r, 0, 0, -r * 1.6); c.fill(); break;
          case 'leaf': c.beginPath(); c.ellipse(0, 0, r * 1.6, r * 0.7, 0, 0, 7); c.fill(); break;
          case 'rock': c.beginPath(); c.moveTo(-r, -r * 0.6); c.lineTo(r * 0.4, -r); c.lineTo(r, r * 0.2); c.lineTo(0, r); c.lineTo(-r * 0.8, r * 0.6); c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = '#2b1d16'; c.stroke(); break;
          case 'shard': c.lineWidth = 3; c.beginPath(); c.moveTo(-r * 2, 0); c.lineTo(r * 2, 0); c.stroke(); break;
          case 'heart': c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.6, -r * 1.4, 0, -r * 0.4); c.bezierCurveTo(r * 0.6, -r * 1.4, r * 1.6, -r * 0.2, 0, r * 0.9); c.fill(); break;
          case 'ring': c.lineWidth = Math.max(1, 6 * k); c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); break;
          case 'arc': c.lineWidth = 5 * k + 1; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 1.2); c.stroke(); break;
          case 'star': c.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, rr = j % 2 ? r * 0.35 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); break;
          default: c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
        }
        c.restore();
      }
      for (let i = L.length - 1; i >= 0; i--) {
        const l = L[i]; l.t += f; if (l.t > l.life) { L.splice(i, 1); continue; }
        const k = 1 - l.t / l.life; c.globalCompositeOperation = 'lighter'; c.globalAlpha = k; c.lineCap = 'round'; c.lineJoin = 'round';
        [[l.w * 3, l.glow], [l.w, l.col]].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w * (0.5 + k * 0.5); c.beginPath(); l.pts.forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); });
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      if (P.length || L.length) requestAnimationFrame(loop); else { run = false; lastT = 0; c.clearRect(0, 0, W, H); }
    }
    const go = () => { if (!run) { run = true; requestAnimationFrame(loop); } };
    const add = p => { P.push(Object.assign({ t: 0 }, p)); go(); };
    return {
      fire(x, y, s = 1) { for (let i = 0; i < N(60); i++) add({ x: x + rnd(-40, 40) * s, y: y + rnd(-10, 40) * s, vx: rnd(-1.5, 1.5), vy: rnd(-5, -1.5), dr: 0.97, r: rnd(6, 16) * s, shrink: 1, col: pick(['#ffdf6a', '#ff8a2a', '#ff4a1a', '#fff1a0']), add: 1, life: rnd(26, 46) }); },
      water(x, y, s = 1) { for (let i = 0; i < N(46); i++) { const a = rnd(0, 6.28), v = rnd(3, 9); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, g: 0.35, r: rnd(4, 9) * s, sh: 'drop', col: pick(['#8fe0ff', '#2f8fdc', '#e6fbff']), life: rnd(30, 50) }); } add({ x, y, r: 30, grow: 3, sh: 'ring', col: '#bff0ff', life: 30 }); },
      leaves(x, y, s = 1) { for (let i = 0; i < N(40); i++) { const a = rnd(0, 6.28), v = rnd(2, 7); add({ x: x + Math.cos(a) * 60, y: y + Math.sin(a) * 60, vx: -Math.sin(a) * v, vy: Math.cos(a) * v, dr: 0.95, r: rnd(5, 10) * s, sh: 'leaf', rot: a, vr: 0.1, col: pick(['#7cc25e', '#3f9a4a', '#b6e07a']), life: rnd(30, 50) }); } },
      rocks(x, y, s = 1) { for (let i = 0; i < N(24); i++) add({ x: x + rnd(-80, 80), y: y - rnd(160, 320), vx: rnd(-1, 1), vy: rnd(4, 8), g: 0.5, r: rnd(8, 18) * s, sh: 'rock', rot: rnd(0, 6), vr: 0.1, col: pick(['#a8743f', '#8a5a36', '#c49a68']), life: 46 }); },
      shards(x, y) { for (let i = 0; i < 3; i++) { const a = -0.6 + i * 0.6; L.push({ t: 0, life: 18, w: 6, col: '#ffffff', glow: 'rgba(200,220,255,.5)', pts: [[x - Math.cos(a) * 140, y - Math.sin(a) * 140], [x + Math.cos(a) * 140, y + Math.sin(a) * 140]] }); } for (let i = 0; i < N(30); i++) { const a = rnd(0, 6.28), v = rnd(4, 10); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dr: 0.9, r: rnd(4, 8), sh: 'shard', rot: a, col: pick(['#eef1f4', '#c9d2dc', '#fff']), add: 1, life: 26 }); } go(); },
      slash(x, y) { L.push({ t: 0, life: 16, w: 7, col: '#fff', glow: 'rgba(255,240,200,.5)', pts: [[x - 120, y - 60], [x - 40, y - 15], [x + 40, y + 15], [x + 120, y + 60]] }); for (let i = 0; i < N(16); i++) add({ x: x + rnd(-80, 80), y: y + rnd(-40, 40), vx: rnd(-2, 2), vy: rnd(-2, 2), r: rnd(2, 5), col: '#fff', add: 1, life: 24 }); go(); },
      wind(xs, y) { xs.forEach(x => { for (let i = 0; i < N(14); i++) add({ x: x + rnd(-30, 30), y: y + rnd(-60, 60), vx: rnd(-3, 3), vy: rnd(-3, 1), r: rnd(20, 50), sh: 'arc', rot: rnd(0, 6), vr: 0.25, col: pick(['#e8fff9', '#a9eee3', '#ffffff']), life: rnd(26, 40) }); }); },
      bolt(x, y) { const pts = [[x + rnd(-60, 60), 0]]; let cx = pts[0][0], cy = 0; while (cy < y) { cy += rnd(30, 60); cx += rnd(-40, 40) + (x - cx) * 0.25; pts.push([cx, Math.min(cy, y)]); } L.push({ t: 0, life: 22, w: 7, col: '#fffbe0', glow: 'rgba(255,220,80,.6)', pts }); for (let i = 0; i < N(30); i++) { const a = rnd(0, 6.28), v = rnd(3, 9); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dr: 0.92, r: rnd(2, 5), col: '#ffe04a', add: 1, life: 30 }); } go(); },
      rays(x, y, col = '#ffe58a') { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; L.push({ t: 0, life: 30, w: 8, col: '#fffbe6', glow: 'rgba(255,210,90,.45)', pts: [[x + Math.cos(a) * 40, y + Math.sin(a) * 40], [x + Math.cos(a) * 420, y + Math.sin(a) * 420]] }); } for (let i = 0; i < N(40); i++) add({ x: x + rnd(-200, 200), y: y + rnd(-160, 160), vx: 0, vy: rnd(-1.5, -0.3), r: rnd(4, 10), sh: 'star', col, add: 1, life: rnd(30, 60) }); go(); },
      sparkle(x, y, col = '#ffe58a', n = 18) { for (let i = 0; i < N(n); i++) { const a = rnd(0, 6.28), v = rnd(1, 4); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, dr: 0.95, r: rnd(4, 9), sh: 'star', col, add: 1, life: rnd(26, 46) }); } },
      hearts(x, y) { for (let i = 0; i < N(18); i++) add({ x: x + rnd(-50, 50), y: y + rnd(-10, 50), vx: rnd(-0.6, 0.6), vy: rnd(-3, -1.2), r: rnd(7, 13), sh: 'heart', col: pick(['#ff7aa8', '#ffb3c8', '#9bff8a']), life: rnd(40, 60) }); },
      ink(x, y, s = 1) { for (let i = 0; i < N(26); i++) { const a = rnd(0, 6.28), v = rnd(2, 8); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 0.3, r: rnd(5, 13) * s, col: pick(['#141220', '#2b2836', '#3d3a52']), life: rnd(26, 40) }); } },
      ring(x, y, col = '#fff', r = 40) { add({ x, y, r, grow: 2.5, sh: 'ring', col, life: 28 }); },
      burst(x, y, col) { for (let i = 0; i < N(20); i++) { const a = rnd(0, 6.28), v = rnd(2, 7); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dr: 0.92, r: rnd(3, 7), col, add: 1, life: 24 }); } }
    };
  })();
  function flash(col = '#fff', ms = 260) { const f = $('#flash'); f.style.background = col; f.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: ms }); }
  function floatText(x, y, text, cls = '') {
    const d = document.createElement('div');
    d.className = 'flt ' + cls;
    d.textContent = text;
    document.body.appendChild(d);
    const dx = (Math.random() - .5) * 40;
    const damage = /^-\d+$/.test(text);
    const frame = (side, lift, scale, opacity, offset) => ({
      transform: `translate(${x + dx * side}px,${y - lift}px) translate(-50%,-50%) scale(${scale})`,
      opacity, offset
    });
    d.animate(reduced ? [frame(0,34,1,1,0),frame(0,34,1,1,.7),frame(0,34,1,0,1)] : [
      damage ? frame(0,12,.86,1,0) : frame(0,0,.3,0,0),
      frame(.4,46,1.4,1,.16),frame(.6,38,.92,1,.3),
      frame(.8,52,1.05,1,.62),frame(1,92,.9,0,1)
    ], { duration: 1250, easing: 'ease-out' }).onfinish = () => d.remove();
  }
  function glyphFly(ch, from, to) { if (AUTO) return Promise.resolve(); return new Promise(res => { const g = document.createElement('div'); g.className = 'glyph'; g.textContent = ch; document.body.appendChild(g); const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 110 }; g.animate([{ transform: `translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(1.5)`, opacity: 1 }, { transform: `translate(${mid.x}px,${mid.y}px) translate(-50%,-50%) scale(1.15) rotate(-12deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${to.x}px,${to.y}px) translate(-50%,-50%) scale(.55) rotate(8deg)`, opacity: 0.85 }], { duration: reduced ? 150 : 560, easing: 'cubic-bezier(.45,0,.6,1)' }).onfinish = () => { g.remove(); res(); }; }); }
  function banner(text, sub, ms = 1700) { if (AUTO) { LOG.push('[알림] ' + text + (sub ? ' / ' + sub : '')); return Promise.resolve(); } if(!ov.hidden)return Promise.resolve(); document.querySelector('.banner')?.finish?.(); const b = document.createElement('div'); b.className = 'banner'; b.innerHTML = `<div>${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>`; document.body.appendChild(b); const anim=b.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.12 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); return new Promise(resolve=>{ b.finish=anim.onfinish=()=>{ b.remove();resolve(); }; }); }

  const ov = $('#ov');
  function modal(html, cls = '') { document.querySelector('.banner')?.finish?.(); const m = document.createElement('div'); m.className = 'modal ' + cls; m.innerHTML = html; ov.appendChild(m); ov.hidden = false; return m; }
  function closeModal(m) { m.remove(); if (!ov.children.length) ov.hidden = true; }
  function ask(html, btns, cls = '') { if (AUTO) { LOG.push('[창] ' + html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()); return Promise.resolve(btns[0].v); } return new Promise(res => { const m = modal(`<div class="mcard ${cls}">${html}<div class="row" style="justify-content:center">${btns.map((b, i) => `<button class="btn ${b.c || ''}" type="button" data-i="${i}">${esc(b.t)}</button>`).join('')}</div></div>`); $$('button[data-i]', m).forEach(b => b.onclick = () => { AU.play('click'); closeModal(m); res(btns[+b.dataset.i].v); }); setTimeout(() => $('button[data-i]', m)?.focus(), 50); }); }

  // ---------- 읽어 주기 ----------
  let tts = null;
  const VOICE = { hero: 'airy', butdol: 'glassy', elder: 'rounded', kong: 'airy', iseul: 'airy', mukwang: 'rounded', narr: 'buttery' };
  function speak(who, text) { if (!S.voice || !tts) return; try { tts.stop(); } catch (e) { } tts.speak(text, { voice: VOICE[who] || 'buttery', language: 'ko', rate: 1.05 }).catch(() => { }); }
  function hush() { if (tts) try { tts.stop(); } catch (e) { } }

  // ---------- 대화 ----------
  const dlg = $('#dlg'); let dlgClick = null;
  // 상호작용을 시작한 클릭이 새 대사까지 넘기지 않도록 캡처 단계에서 처리한다.
  const recentSpeech=new WeakMap(),battleHints=new Set();
  addEventListener('click',e=>{
    if(!ov.hidden||!$('#rotate').hidden)return;
    if(dlgClick){e.preventDefault();e.stopPropagation();dlgClick()}
    else document.querySelector('.banner')?.finish?.();
  },true);
  function speakerObj(who) {
    const m = modelOf(who);
    if (EN.mode === 'battle') { const all = [...EN.BT.party, ...EN.BT.foes]; return all.find(o => o.userData.id === m || o.userData.id === who); }
    if (who === 'hero') return EN.E.hero;
    const en = EN.E.ents.find(e => e.kind === 'npc' && (e.id === who || e.id.startsWith(who))); if (en) return en.obj;
    return EN.E.party.find(o => o.userData.id === m);
  }
  let lastObj = null;
  function say(who, text, mood) {
    text = fmt(text); const narr = who === 'narr';
    if (AUTO) { LOG.push((narr ? '[해설] ' : nameOf(who) + ': ') + text); return Promise.resolve(); }
    let recent=recentSpeech.get(S);
    if(!recent){recent=new Map();recentSpeech.set(S,recent)}
    const line=who+' '+text,now=performance.now();
    if(now-(recent.get(line)??-Infinity)<45000 && !narr && EN.mode==='explore')return Promise.resolve();
    recent.set(line,now);
    dlg.hidden = false; dlg.classList.toggle('narr', narr);
    if (lastObj) { M.setMood(lastObj, null); lastObj = null; }
    if (!narr) {
      { const dn = $('#dname'); if (dn.textContent !== nameOf(who)) { dn.textContent = nameOf(who); dn.style.animation = 'none'; void dn.offsetWidth; dn.style.animation = ''; } }
      const url = EN.portrait(modelOf(who), mood);
      $('#dpt').innerHTML = url ? `<img src="${url}" alt="">` : '';
      const o = speakerObj(who); if (o) { if (mood) M.setMood(o, mood); EN.act.hop(o, 0.25); lastObj = o; }
      meet(who);
    }
    $('#dtext').textContent=text;
    speak(narr ? 'narr' : who,text);
    return new Promise(resolve=>{
      let left=Math.max(3100,1200+[...text].length*(S.voice?255:160)),last=performance.now();
      const duration=left,bar=document.createElement('i');
      bar.className='readTime';
      if(S.autoLines!==false)dlg.querySelector('.dbox').appendChild(bar);
      const tick=()=>{
        const now=performance.now();
        if(!document.hidden&&ov.hidden&&$('#rotate').hidden)left-=Math.min(300,now-last);
        last=now;bar.style.transform='scaleX('+Math.max(0,left/duration)+')';
        if(left<=0)finish(false);
      };
      const timer=S.autoLines!==false?setInterval(tick,80):null;
      function finish(manual=true){
        clearInterval(timer);bar.remove();dlgClick=null;
        if(manual)AU.play('click');
        hush();resolve();
      }
      dlgClick=finish;dlg.focus({preventScroll:true});
    });
  }
  function hideDlg() { dlg.hidden = true; if (lastObj) { M.setMood(lastObj, null); lastObj = null; } }

  // ---------- 쓰기 판 ----------
  const strokesOf = ch => (window.HANJA_STROKES[ch]?.strokes || []).length;
  const padSize = (f = 0.56) => Math.round(Math.max(200, Math.min(innerWidth * 0.5, innerHeight * f, 380)));
  function writeSession(w, ch, ui) {
    return new Promise(resolve => {
      const d = DIFF[S.diff] || DIFF.easy; let total = 0, hinted = false, over = false; const n = strokesOf(ch);
      let playing = false;
      const step = i => { if (d.outline) w.step?.(i); };
      const start = () => {
        step(0);
        w.quiz({ leniency:d.len, showHintAfterMisses:d.hint, markStrokeCorrectAfterMisses:d.auto,
          onMistake:()=>{ total++; ui.miss?.(total); },
          onCorrectStroke:x=>{ step(x.strokeNum+1); ui.ok?.(x.strokeNum+1,n); },
          onComplete:()=>{
            if (over) return;
            over=true; window.LeafBook.record(S,ch,total,hinted); save(); resolve({mistakes:total,hinted});
          }
        });
      };
      ui.hint = () => {
        if (over || playing) return;
        hinted=playing=true; step(n); w.cancelQuiz();
        w.animateCharacter({onComplete:()=>setTimeout(()=>{
          if (over) return;
          playing=false; w.hideCharacter(); ui.ok?.(0,n); start();
        },350)});
      };
      ui.cancel = () => { if (over) return; over = true; step(n); w.cancelQuiz(); resolve({ cancel: true }); };
      ui.ok?.(0, n); start();
    });
  }
  function grade(ch, m, hinted) {
    const n = strokesOf(ch) || 3; let g;
    if (m === 0 && !hinted) g = { t: '명필!', m: 1.5, gold: 1 };
    else if (m <= Math.max(1, Math.floor(n / 4))) g = { t: '잘 썼어요!', m: 1.25 };
    else if (m <= Math.ceil(n / 2) + 1) g = { t: '좋아요!', m: 1 };
    else g = { t: '삐뚤빼뚤…', m: 0.8 };
    if (S.diff === 'hard' && g.m >= 1.5) g.m = 1.8;
    return g;
  }
  const hunEum = ch => { const h = D.HANJA[ch]; return h ? `${h.hun} ${h.eum}` : ''; };
  const freeNote = ch => D.HANJA[ch]?.free ? '<p class="wnote">이 글자는 획순을 책마다 조금씩 다르게 가르치기도 해서, 순서는 자유롭게 써도 돼요. (보이는 순서는 참고용)</p>' : '';
  function spellInfo(preview) {
    if (!preview) return '';
    const {summary,desc,extra}=preview;
    return `<div class="spellInfo"><b>${esc(summary)}</b>${esc(desc)}${extra ? '<em>'+esc(extra)+'</em>' : ''}</div>`;
  }
  async function writePad(ch, opt = {}) {
    if (AUTO) { LOG.push('[쓰기] ' + ch); return { mistakes: 0, hinted: false, g: { t: '명필!', m: 1.5, gold: 1 }, from: { x: innerWidth / 2, y: innerHeight / 2 } }; }
    if (D.HANJA[ch]?.readOnly) return readQuiz(ch, opt);
    const h = D.HANJA[ch], size = padSize(opt.big ? 0.62 : 0.56);
    const m = modal(`<div class="wcard${opt.preview ? ' spellPad' : ''}"><div class="whead"><span class="hz">${ch}</span><span>${esc(hunEum(ch))}</span><small>${esc(opt.title || h?.name || '')}</small></div>
${spellInfo(opt.preview)}<div class="padw" style="width:${size + 8}px;height:${size + 8}px"><div class="pad" id="pad"></div><span class="wcount" id="wcount"></span></div>
<p class="wmsg" id="wmsg">${esc(opt.prompt || '획순대로 따라 써 보세요!')}</p>${freeNote(ch)}
<div class="wbtns"><button class="btn sm" type="button" id="wHint">${h?.free ? '참고 획순' : '획순 보기'}</button>${opt.noCancel ? '' : `<button class="btn sm" type="button" id="wCancel">${opt.cancelText || '다른 글자'}</button>`}</div></div>`);
    const w = WR.makeWriter($('#pad', m), ch, size, (DIFF[S.diff] || DIFF.easy).outline || !!opt.outline);
    const msg = $('#wmsg', m), cnt = $('#wcount', m), padw = $('.padw', m);
    let t0 = 0, t1 = 0;
    const ui = { ok: (k, n) => { cnt.textContent = `${k}/${n}획`; if (k === 1) t0 = performance.now(); if (k === n) t1 = performance.now(); if (k > 0) { AU.play('stroke', k - 1); msg.textContent = k < n ? pick(['좋아요!', '그렇지!', '멋져요!', '잘한다!']) : '완성!'; FX.sparkle(padw.getBoundingClientRect().left + padw.offsetWidth * (0.3 + Math.random() * 0.4), padw.getBoundingClientRect().top + padw.offsetHeight * (0.3 + Math.random() * 0.4), '#ffd23f', 6); } }, miss: () => { AU.play('miss'); padw.classList.remove('shk'); void padw.offsetWidth; padw.classList.add('shk'); msg.textContent = h?.free ? '어라? 획의 모양과 방향을 다시 봐요.' : '어라? 획의 순서와 방향을 다시 봐요.'; } };
    const p = writeSession(w, ch, ui);
    $('#wHint', m).onclick = () => { AU.play('click'); msg.textContent = '잘 보세요…'; ui.hint(); };
    if (!opt.noCancel) $('#wCancel', m).onclick = () => { AU.play('click'); ui.cancel(); };
    const r = await p;
    if (r.cancel) { closeModal(m); return r; }
    const g = grade(ch, r.mistakes, r.hinted), n = strokesOf(ch);
    if (n >= 2 && t1 > t0 && !r.mistakes && (t1 - t0) / (n - 1) < 950) { g.t += ' 번개 붓!'; g.m *= 1.15; g.fast = 1; }
    const st = document.createElement('div'); st.className = 'stamp' + (g.gold ? ' g' : ''); st.textContent = g.t; padw.appendChild(st);
    AU.play(g.gold ? 'crit' : 'learn');
    const rect = padw.getBoundingClientRect(); if (g.gold) FX.sparkle(rect.left + rect.width / 2, rect.top + rect.height / 2, '#ffe58a', 26);
    await wait(opt.stampMs || 750); closeModal(m);
    return Object.assign(r, { g, from: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } });
  }
  // 읽기 카드: 훈음 고르기
  function choicesFor(ch, n = 3) { const pool = D.ORDER.filter(c => c !== ch); const others = shuffle(pool).slice(0, n - 1).map(c => hunEum(c)); return shuffle([hunEum(ch), ...others]); }
  async function readQuiz(ch, opt = {}) {
    const ops = choicesFor(ch, 4);
    const m = modal(`<div class="wcard${opt.preview?' readSpell':''}"><div class="whead"><small>${esc(opt.title || '읽기 카드')}</small></div>
      <div class="bigglyph">${ch}</div>${spellInfo(opt.preview)}<p class="wmsg">이 한자의 훈(뜻)과 음(소리)은?</p>
      <div class="qopts">${ops.map((o, i) => `<button class="btn" type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      ${opt.preview ? '<button class="btn sm" id="wCancel">다른 글자</button>' : ''}</div>`);
    let miss = 0;
    const chosen = await new Promise(res => {
      if (opt.preview) $('#wCancel',m).onclick=()=>res(false);
      $$('[data-i]', m).forEach(b => b.onclick = () => {
        if (ops[+b.dataset.i] === hunEum(ch)) {
          AU.play('learn'); b.classList.add('gold');
          $$('button',m).forEach(btn=>btn.disabled=true); res(true);
        } else { miss++; AU.play('miss'); b.disabled = true; }
      });
    });
    if (!chosen) { closeModal(m); return {cancel:true}; }
    window.LeafBook.record(S, ch, miss); save();
    const g = miss ? { t: '좋아요!', m: 1 } : { t: '척척박사!', m: 1.3, gold: 1 };
    const rect = $('.bigglyph', m).getBoundingClientRect(); await wait(500); closeModal(m);
    return { mistakes: miss, g, from: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } };
  }

  // 새 글자 배우기
  async function lesson(ch) {
    const h = D.HANJA[ch]; if (!h) return;
    if (AUTO) { LOG.push('[배움] ' + ch + ' ' + hunEum(ch)); if (!S.learned.includes(ch)) { S.learned.push(ch); addDeck(ch); } return; }
    const gr = D.GRADE[ch], isNew = !S.learned.includes(ch);
    if (h.readOnly) {
      const m = modal(`<div class="lcard"><div class="lleft"><span class="ltag">새 글자 · 읽기 카드</span><div class="bigglyph big">${ch}</div></div>
<div class="lright"><p class="lhun"><span class="hz">${ch}</span>${esc(h.hun)} <b>${esc(h.eum)}</b>${gr ? `<span class="grade">${gr}</span>` : ''}</p><p class="lorg">${esc(h.origin)}</p><div class="lwords">${h.words.map(w => `<span>${esc(w)}</span>`).join('')}</div>
<div class="lspell"><b>읽기 카드 · ${esc(h.name)}</b><br>${esc(h.desc)}</div><p class="wnote">이 글자는 한국에서 쓰는 모양의 획순 자료가 없어서, 쓰기 대신 읽기로 배워요. 8급 시험은 읽기만 봐요.</p>
<div class="wbtns"><button class="btn red" type="button" id="lOk">알았어요!</button></div></div></div>`);
      AU.play('learn'); await new Promise(res => { $('#lOk', m).onclick = () => { AU.play('click'); res(); }; }); closeModal(m);
      await readQuiz(ch, { title: '배운 글자 확인' });
    } else {
      const size = Math.round(Math.max(190, Math.min(innerWidth * 0.36, innerHeight * 0.5, 330))), n = strokesOf(ch);
      const m = modal(`<div class="lcard"><div class="lleft"><span class="ltag">${isNew ? '새 글자를 배워요' : '복습해요'}</span><div class="padw" style="width:${size + 8}px;height:${size + 8}px"><div class="pad" id="lpad"></div><span class="wcount" id="lcount">${n}획</span></div><p class="wmsg" id="lmsg">${h.free ? '참고 획순을 보세요' : '획순을 잘 보세요'}</p></div>
<div class="lright"><p class="lhun"><span class="hz">${ch}</span>${esc(h.hun)} <b>${esc(h.eum)}</b>${gr ? `<span class="grade">${gr}</span>` : ''}</p><p class="lorg">${esc(h.origin)}</p><div class="lwords">${h.words.map(w => `<span>${esc(w)}</span>`).join('')}</div>
<div class="lspell"><b>주문 · ${esc(h.name)}</b><br>${esc(h.desc)}${h.cost ? ` (먹물 ${h.cost})` : ''}</div>${freeNote(ch)}
<div class="wbtns" id="lbtns"><button class="btn sm" type="button" id="lAgain">다시 보기</button><button class="btn red" type="button" id="lGo">따라 쓰기</button></div></div></div>`);
      const w = WR.makeWriter($('#lpad', m), ch, size, true);
      const msg = $('#lmsg', m), cnt = $('#lcount', m), padw = $('.padw', m);
      AU.play('learn');
      let lessonTimer;
      const play = () => { clearTimeout(lessonTimer); msg.textContent = h.free ? '참고 획순을 보세요' : '획순을 잘 보세요'; w.cancelQuiz(); w.hideCharacter(); lessonTimer=setTimeout(() => w.animateCharacter({ onComplete: () => { msg.textContent = '이제 직접 써 볼까요?'; } }), 300); };
      play(); $('#lAgain', m).onclick = () => { AU.play('click'); play(); };
      await new Promise(res => { $('#lGo', m).onclick = () => { AU.play('click'); res(); }; });
      clearTimeout(lessonTimer);
      $('#lbtns', m).innerHTML = `<button class="btn sm" type="button" id="lHint">${h.free ? '참고 획순' : '획순 보기'}</button>`;
      w.hideCharacter(); msg.textContent = '회색 글자 위로 따라 쓰세요!';
      const ui = { ok: (k, nn) => { cnt.textContent = `${k}/${nn}획`; if (k > 0) { AU.play('stroke', k - 1); msg.textContent = k < nn ? pick(['좋아요!', '그렇지!', '잘한다!']) : '완성!'; } }, miss: () => { AU.play('miss'); padw.classList.remove('shk'); void padw.offsetWidth; padw.classList.add('shk'); msg.textContent = '획을 다시 봐요.'; } };
      const p = writeSession(w, ch, ui); $('#lHint', m).onclick = () => { AU.play('click'); ui.hint(); };
      const r = await p; const g = grade(ch, r.mistakes, r.hinted);
      const st = document.createElement('div'); st.className = 'stamp g'; st.textContent = g.gold ? '명필!' : '배웠다!'; padw.appendChild(st);
      AU.play('level'); const rect = padw.getBoundingClientRect(); FX.sparkle(rect.left + rect.width / 2, rect.top + rect.height / 2, '#ffe58a', 30);
      msg.textContent = isNew ? `새 주문 「${h.name}」 획득!` : '잘 기억하고 있네요!';
      clearTimeout(lessonTimer);
      $('#lbtns', m).innerHTML = `<button class="btn red" type="button" id="lOk">좋아요!</button>`; $('#lOk', m).focus();
      await new Promise(res => { $('#lOk', m).onclick = () => { AU.play('click'); res(); }; }); closeModal(m);
    }
    if (isNew) { S.learned.push(ch); addDeck(ch); save(); updateHud(); notify('hBook'); }
  }
  const DECK_MAX = 10;
  function addDeck(ch) { if (S.deck.includes(ch) || (S.deckEdited && S.deck.length >= DECK_MAX)) return; S.deck.push(ch); while (S.deck.length > DECK_MAX) { const i = S.deck.findIndex(c => c !== '一' && c !== ch); S.deck.splice(i >= 0 ? i : 0, 1); } }

  // ---------- 이야기 진행 ----------
  let depth = 0;
  async function run(steps, ctx = {}) {
    if (!steps) return;
    depth++; EN.E.frozen = true; $('#act').hidden = true;
    try { for (const s of steps) { if (await step(s, ctx) === 'stop') break; } }
    finally { depth--; if (!depth) { hideDlg(); EN.E.focus = null; if (EN.mode === 'explore') EN.E.frozen = false; updateQuest(); save(); } }
  }
  async function step(s, ctx) {
    const [t, a, b, c] = s;
    switch (t) {
      case 'narr': await say('narr', a); break;
      case 'say': await say(a, b, c); break;
      case 'learn': hideDlg(); if (ctx.retry && S.learned.includes(a)) break; await lesson(a); break;
      case 'write': hideDlg(); await writePad(a, { prompt: b, title: '글자 마법', noCancel: true, outline: true }); break;
      case 'battle': hideDlg(); await battle(a); break;
      case 'join': await join(a, ctx); break;
      case 'flag': S.flags[a] = 1; save(); break;
      case 'unflag': delete S.flags[a]; break;
      case 'refresh': if (EN.mode === 'explore') refreshArea(); break;
      case 'life': if (window.LIFE) await window.LIFE.step(a, b, ctx); break;
      case 'leaf': hideDlg(); await leaf(a); break;
      case 'gift': if (!S.gifts.includes(a)) { S.gifts.push(a); save(); AU.play('level'); await banner('최대 체력 +' + b + '!', '몸이 튼튼해졌어요'); } break;
      case 'diary': hideDlg(); await diary(a); break;
      case 'fx': await sceneFx(a); break;
      case 'shake': $('#app').classList.remove('shake'); void $('#app').offsetWidth; $('#app').classList.add('shake'); AU.play('thunder'); await wait(500); break;
      case 'music': AU.music(a); break;
      case 'focus': EN.E.focus = a == null ? null : { x: a, z: b, near: true }; break;
      case 'interlude': hideDlg(); await interlude(a); break;
      case 'go': hideDlg(); await enterArea(a, b); break;
      case 'friendship': hideDlg(); await friendship(); break;
      case 'credits': hideDlg(); await credits(); break;
    }
  }
  async function join(id, ctx) {
    if (S.party.includes(id)) return;
    S.party.push(id); S.flags['join_' + id] = 1; meet(id); save(); AU.play('leaf'); notify('hPeople');
    if (ctx.battle) battleJoin(id);
    await banner(`${jo(D.PEOPLE[id]?.name || id, '이')} 친구가 되었다!`, D.FRIENDS[id]?.passive, 1900);
  }
  async function leaf(ch) {
    if (AUTO) { LOG.push('[잎] ' + ch); return; }
    const g = document.createElement('div'); g.className = 'glyph'; g.textContent = ch; document.body.appendChild(g);
    const W = innerWidth, H = innerHeight; AU.play('leaf'); FX.sparkle(W / 2, H * 0.5, '#ffe58a', 30);
    await g.animate([{ transform: `translate(${W / 2}px,${H * 0.55}px) translate(-50%,-50%) scale(.3)`, opacity: 0 }, { transform: `translate(${W / 2}px,${H * 0.45}px) translate(-50%,-50%) scale(1.3)`, opacity: 1, offset: 0.35 }, { transform: `translate(${W / 2}px,${H * 0.4}px) translate(-50%,-50%) scale(1.3)`, opacity: 1, offset: 0.6 }, { transform: `translate(${W * 0.55}px,-80px) translate(-50%,-50%) scale(.4)`, opacity: 0 }], { duration: reduced ? 400 : 2200, easing: 'ease-in-out' }).finished.catch(() => { });
    g.remove(); await banner(`${ch} 잎을 되찾았다!`, '천자목이 조금 더 밝아졌어요', 1600);
  }
  async function sceneFx(k) {
    const x = innerWidth * 0.6, y = innerHeight * 0.5;
    if (k === 'splash') { AU.play('water'); FX.water(x, y, 1.4); flash('#bff0ff'); }
    if (k === 'flash') { AU.play('buff'); flash('#fff', 500); FX.ring(innerWidth / 2, y, '#fff', 60); }
    if (k === 'wind') { AU.play('wind'); FX.wind([innerWidth * 0.3, innerWidth * 0.5, innerWidth * 0.7], y); }
    await wait(700);
  }
  async function diary(n) {
    if (!S.diary.includes(n)) { S.diary.push(n); save(); }
    if (AUTO) { LOG.push('[일기 ' + n + '] ' + D.DIARY[n - 1].replace(/\n/g, ' ')); return; }
    await say('narr', '어디선가 찢어진 일기장 한 장이 팔랑팔랑 날아왔어요.'); hideDlg();
    await new Promise(res => { const m = modal(`<div class="diary" role="dialog" aria-label="찢어진 일기장"><h3>누군가의 찢어진 일기장 · ${n}쪽</h3><p>${esc(D.DIARY[n - 1])}</p><div class="row"><button class="btn sm" type="button">덮기</button></div></div>`); const bt = $('button', m); bt.focus(); bt.onclick = () => { AU.play('click'); closeModal(m); res(); }; });
  }
  async function interlude(k) {
    const it = PK.interludes[k]; if (!it) return;
    await fade(true);
    EN.loadBattle(PK.themes.throne(S), [], it.cast, { seed: 9 });
    EN.BT.foes.forEach((o, i) => { o.position.set(i === 0 ? 0.4 : (i % 2 ? 3 : -2.2), 0, i === 0 ? -1 : 0.6); o.rotation.y = i === 0 ? 0 : (i % 2 ? -0.5 : 0.5); });
    show('hud', false); AU.music('danger');
    await fade(false);
    for (const l of it.lines) await step(l, {});
    hideDlg(); await fade(true); EN.resumeExplore(); show('hud', true); AU.music(PK.areas[S.area].music || 'village'); await fade(false);
  }
  async function credits() {
    AU.play('win'); if (AUTO) { LOG.push('[끝]'); return; }
    await new Promise(res => { const m = modal(`<div class="mcard credits"><h2>끝</h2><p><b>${esc(S.name)}</b>의 모험을 끝까지 함께해 줘서 고마워요!</p><p>배운 한자 ${S.learned.length}개 · 친구 ${S.party.length + 1}명 · 레벨 ${S.lv}</p>
<p style="font-size:15px">이 이야기와 등장인물은 모두 새로 지어낸 것이에요. 관평동 지도는 실제 거리를 단순하게 꾸민 거예요.<br>한자 획순 자료: Make Me a Hanzi (Arphic Public License) · 쓰기 판: Hanzi Writer (MIT) · 3D: three.js (MIT)</p>
<p>아직 못 찾은 글자 비석이 있다면 동네를 더 돌아다녀 보세요! 한자 도감의 <b>모의 8급 시험</b>도 있어요.</p><div class="row" style="justify-content:center"><button class="btn red" type="button">계속 탐험하기</button></div></div>`); const bt = $('button', m); bt.focus(); bt.onclick = () => { AU.play('click'); closeModal(m); res(); }; });
  }

  // ---------- 탐험 ----------
  const E = EN.E;
  let enterCooldown = 0;
  async function enterArea(id, spawn, pos) {
    if(sejongTest&&id!=='sejong')return leaveSejongTest();
    const A = PK.areas[id]; if (!A) return;
    await fade(true);
    // 일회성 시작 지점을 이미 지나간 저장도 마지막 학습 지점에서 복구한다.
    const resume = id === 'gp' && S.flags['tr:intro'] && !S.flags.p_done && !depth;
    S.area = id;
    EN.loadArea(A, S, spawn || 'start');
    pos = savedPosition(id, pos);
    if(pos && E.house && EN.blocked(pos[0],pos[1])){
      const {x,z}=E.house.position,[w,d]=E.house.userData.box;
      if(Math.abs(pos[0]-x)<w/2+.25&&Math.abs(pos[1]-z)<d/2+.25)pos=E.area.spawns.home;
    }
    if (pos && !EN.blocked(pos[0], pos[1])) { E.hero.position.set(pos[0], 0, pos[1]); EN.placeParty(); }
    // 글월나라 입구 수업은 첫 프레임 전에 예약한다. 로딩 중 걸어 나가도 수업을 놓치지 않는다.
    const entry=!depth&&A.group==='glwol'&&A.triggers?.find(tr=>tr.once&&tr.id.endsWith('_in')&&reqOk(tr.req));
    const lesson=entry&&PK.scripts[entry.s];
    const first=lesson&&lesson.find(([kind])=>kind==='learn');
    const missing=first&&!S.learned.includes(first[1]);
    const startLesson=lesson&&(!S.flags['tr:'+entry.id]||(pos&&missing));
    if(startLesson){
      const marker=E.ents.find(en=>en.kind==='trigger'&&en.id===entry.id);
      if(marker)EN.removeEnt(marker);
    }
    const waitingToy=id==='arcade'&&window.LIFE?.ticket(S);
    E.frozen=!!(depth||resume||startLesson||waitingToy);
    bindExplore();
    show('title', false); show('hud', true);
    $('#hExit').hidden=!E.exitSpot||E.frozen;
    AU.music(A.music || 'village');
    $('#areaName').textContent = A.name;
    updateQuest(); updateHud(); save();
    enterCooldown = performance.now() + 1500;
    await fade(false);
    if(waitingToy){
      await LIFE.claw(waitingToy.mid);
      E.frozen=depth>0;
    }
    if (resume) {
      const steps = PK.scripts.prologue;
      const checkpoint = S.learned.includes('大') ? ['learn', '大'] :
        S.flags.p_win ? ['battle', 'p1'] : S.flags.p_rain ? ['refresh'] :
        S.learned.includes('一') ? ['learn', '一'] : null;
      const last = checkpoint ? steps.findIndex(([type, arg]) =>
        type === checkpoint[0] && (arg?.id || arg) === checkpoint[1]) : -1;
      await run(steps.slice(last + 1), { retry: true });
      return;
    }
    if(startLesson){
      S.flags['tr:'+entry.id]=1;
      await run(lesson);
    }
    if (!pos) banner(A.name, A.sub || (A.group === 'home' ? '대전 유성구 관평동' : '글월나라'), 1500);
    for (const oe of A.onEnter || []) { if (S.flags['en:' + oe.id] || !reqOk(oe.req)) continue; S.flags['en:' + oe.id] = 1; await wait(400); await run(PK.scripts[oe.s]); break; }
  }
  function refreshArea() {
    const p = [E.hero.position.x, E.hero.position.z], r = E.hero.rotation.y, foc = E.focus, savedView={...E.view};
    EN.loadArea(PK.areas[S.area], S, 'start'); E.hero.position.set(p[0], 0, p[1]); E.hero.rotation.y = r; EN.placeParty(); Object.assign(E.view,savedView);
    E.focus=foc; E.frozen=depth>0; bindExplore(); updateQuest();
  }
  // 잎을 모으면 새 붓 색이 생긴다
  const BRUSHES = [{ id: 'ink', name: '먹빛', col: '#1d1714', need: 0 }, { id: 'blue', name: '쪽빛', col: '#2a5fc4', need: 15 }, { id: 'red', name: '주홍빛', col: '#d6402a', need: 35 }, { id: 'green', name: '풀빛', col: '#25904a', need: 60 }, { id: 'gold', name: '금빛', col: '#b8860b', need: 100 }];
  const leafTotal = () => Object.values(S.leaves || {}).reduce((a, b) => a + b.length, 0);
  function applyBrush() { }
  Object.defineProperty(window, 'BRUSH_COL', { configurable: true, get: () => (BRUSHES.find(x => x.id === (S && S.brush)) || BRUSHES[0]).col });
  function onLeaf(lf) {
    S.leaves = S.leaves || {}; (S.leaves[S.area] = S.leaves[S.area] || []).push(lf.key); S.coins = (S.coins || 0) + 1;
    AU.play('stroke', Math.floor(Math.random() * 5) + 3); S.xp += 2;
    const p = EN.worldToScreen(lf.x, 1.2, lf.z); floatText(p.x, p.y, '+1 잎', 'lbl'); FX.sparkle(p.x, p.y, '#ffe58a', 8);
    const total = leafTotal(), nb = BRUSHES.find(b => b.need === total);
    if (nb) { AU.play('learn'); banner(`새 붓: ${nb.name}!`, '설정에서 붓 색을 바꿀 수 있어요', 2000); notify('hSet'); }
    else if (total % 10 === 0) banner(`반짝이 잎 ${total}개!`, '경험치를 듬뿍 얻었어요', 1300);
    while (S.xp >= need(S.lv)) { S.xp -= need(S.lv); S.lv++; AU.play('level'); banner('레벨 업! Lv ' + S.lv, '최대 체력과 주문의 힘이 올랐어요', 1500); }
    updateHud();
  }
  function bindExplore() {
    E.onLeaf = onLeaf;
    E.onEncounter = en => { if (depth || performance.now() < enterCooldown) return; foeBattle(en); };
    E.onTrigger = tr => { if (depth) return; S.flags['tr:' + tr.id] = 1; EN.removeEnt(tr); run(PK.scripts[tr.data.s]); };
    E.onArrive = en => { if (!depth) interact(en); };
  }
  addEventListener('keydown', e => {
    if (!ov.hidden) return;
    if (e.repeat && dlgClick)return;
    if ((e.key === 'Enter' || e.key === ' ') && !dlg.hidden) { e.preventDefault(); dlgClick && dlgClick(); return; }
    if (EN.mode !== 'explore' || depth || E.camLook || e.target.closest?.('input')) return;
    if (e.target.closest?.('#quest summary,#groveNote,#cleanupRoutes button,.postInvite') && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === ' ' || e.key === 'Enter' || e.code === 'KeyE') {
      if (E.heroPose === 'lie' || EN.nearest()) {
        e.preventDefault();
        useAction(e);
      }
    }
    if(S.night)return;
    if (e.code === 'KeyI' && !e.repeat) $('#hSelf').click();
    if (e.code === 'KeyC' && !e.repeat) $('#hZoom').click();
    if (e.code === 'KeyM') openMap();
    if (e.code === 'KeyB') openBook();
  });
  function nearbyAction() {
    const n = EN.nearest();
    return n?.data?.type === 'sleep' && performance.now() < E.bedReadyAt ? null : n;
  }
  function useAction(e) {
    if (depth || E.frozen || !ov.hidden || EN.mode !== 'explore') return;
    if (E.heroPose === 'lie') { if (!e.repeat) E.onStand(); return; }
    const n = nearbyAction();
    if (n && !(e.repeat && n.data?.type === 'sleep')) interact(n);
  }
  $('#act').onclick = useAction;

  // 현관 매트, 근처 행동 버튼, 상단 나가기는 동일한 귀환 경로를 사용한다.
  let crossingDoor=false;
  $('#hExit').onclick=()=>{
    if(!E.exitSpot||EN.mode!=='explore'||E.frozen||E.focus||E.camLook||!ov.hidden||depth||crossingDoor)return;
    setMenu(false,true);
    interact(E.exitSpot);
  };
  async function interact(en) {
    if (depth||crossingDoor) return;
    if(en.kind==='spot'&&(en.data.type==='enter'||en.data.type==='exit')){
      if (E.heroPose === 'lie') E.onStand();
      crossingDoor=true;
      E.target=null;E.vx=E.vz=0;
      try{await LIFE.interact(en)}
      finally{crossingDoor=false}
      return;
    }
    E.target = null;
    if (en.obj && en.kind === 'npc') { const h = E.hero.position; en.obj.rotation.y = Math.atan2(h.x - en.x, h.z - en.z); E.hero.rotation.y = Math.atan2(en.x - h.x, en.z - h.z); }
    if(en.kind==='npc'&&en.id==='kong'&&S.flags.oak_invite&&await GROVE.offer())return;
    if (en.kind === 'npc') { const tl = en.data.talk || [], t = tl.find(x => reqOk(x.req)); if (window.TOWN_REQ && await window.TOWN_REQ.deliverTo(en)) { updateHud(); updateQuest(); return; }
      if (!AUTO && en.id==='baker' && BAKERY.unlocked(S) && S.area==='gp' && !E.heroPose && !E.frozen) {
        const bake=await ask('<p>불씨와 달빛 배달을 떠나거나 마법 빵집을 열 수 있어요.</p>',
          [{t:'달빛 배달과 마법 빵집',v:true,c:'gold'},{t:'사장님과 대화',v:false}]);
        if(bake){BAKERY.open();return}
      }
      const crit = t && (t.q || (PK.scripts[t.s] || []).some(op => !['say', 'narr', 'focus'].includes(op[0]))); if (!crit && window.TOWN_REQ && await window.TOWN_REQ.talk(en)) { updateHud(); updateQuest(); return; } if (t && !t.q && t === tl[tl.length - 1] && window.FAM && await window.FAM.chat(en, t.s)) return; if (t) await run([['focus', en.x, en.z], ...(PK.scripts[t.s] || [['say', en.id, '…']])]); return; }
    if (en.kind === 'portal') { const p = en.data; AU.play('leaf'); await enterArea(p.to, p.to === 'gp' ? S.area : 'start'); return; }
    { const h = window.LIFE && window.LIFE.interact(en); if (h) { await h; updateHud(); updateQuest(); return; } }
    if (en.kind === 'stele') {
      const st = en.data;
      if (S.learned.includes(st.ch)) { await run([['narr', `${st.ch} ${hunEum(st.ch)} — 이미 배운 글자예요. ${st.lore || ''}`]]); return; }
      await run([['focus', en.x, en.z], ['narr', `글자 비석을 발견했다! ${st.lore || ''}`], ['learn', st.ch], ['refresh']]);
      const left = steleLeft(); banner('글자 비석 발견!', left > 0 ? `아직 ${left}개가 숨어 있어요` : '비석을 모두 찾았어요!', 1600); return;
    }
    if (en.kind === 'dir') {
      const d = en.data; if (en.lit) { await run([['narr', `${d.ch} ${hunEum(d.ch)}의 방위석이 환하게 빛나고 있어요.`]]); return; }
      if (!S.flags.dirs_q) { await run([['narr', '오래된 돌기둥이에요. 꼭대기에 흐릿한 구슬이 박혀 있어요.']]); return; }
      const guard = E.ents.find(x => x.kind === 'foe' && Math.hypot(x.x - d.x, x.z - d.z) < 9);
      if (guard) { await run([['say', 'butdol', '먹물 괴물이 방위석을 지키고 있어! 먼저 물리치자!']]); return; }
      await run([['focus', d.x, d.z], ['narr', '방위석이 깨어나며 글자 하나가 떠올랐어요!'], ['learn', d.ch], ['flag', 'dir:' + d.ch], ['refresh']]);
      const left = ['東', '西', '南', '北'].filter(c => !S.flags['dir:' + c]);
      if (!left.length) await run([['flag', 'dirs_done'], ['refresh'], ['say', 'butdol', '네 방위석이 모두 깨어났어! 공원 새싹으로 가자!', 'happy']]);
      else await run([['say', 'butdol', `방위석 ${4 - left.length}개 깨움! 남은 건 ${left.join(', ')}이야.`]]);
      return;
    }
    if (en.kind === 'obstacle') {
      const ob = en.data;
      if (!S.learned.includes(ob.need)) {
        // 수업 도중 나간 뒤 다른 지역을 거쳐 돌아온 저장도 막히지 않게 한다.
        const intro=E.area.triggers?.find(tr=>tr.id.endsWith('_in'));
        const steps=intro&&PK.scripts[intro.s];
        if(!ob.teach&&steps?.some(([kind,ch])=>kind==='learn'&&ch===ob.need)){
          await run(steps);
          return;
        }
        if (ob.teach) { await run(PK.scripts[ob.teach]); await clearObstacle(en); return; }
        await run([['narr', ob.hint || '무언가 길을 막고 있어요.'], ['say', 'butdol', `${ob.need} 자를 배우면 지나갈 수 있을 거야. 아직 모르는 글자야!`]]); return;
      }
      depth++; E.frozen = true;
      const r = await writePad(ob.need, { title: `탐험 마법 · ${D.FIELD[D.HANJA[ob.need].field] || ''}`, prompt: `${ob.need} 자를 써서 길을 열어요!`, cancelText: '그만두기', outline: true });
      depth--; E.frozen = false;
      if (r.cancel) return;
      await clearObstacle(en, r);
    }
  }
  async function clearObstacle(en, r) {
    const ob = en.data, o = en.obj, kind = ob.kind;
    if (!E.ents.includes(en)) return;
    const point = EN.interactionPoint(en), sc = EN.worldToScreen(point.x, 1.5, point.z);
    const scene = E.scene, frozen = E.frozen;
    depth++; E.frozen = true;
    try {
      if (r && r.from) await glyphFly(ob.need, r.from, sc);
      if (scene !== E.scene) return;
      if (kind === 'hole') { AU.play('buff'); FX.sparkle(sc.x, sc.y, '#cfe8ff'); E.shrink = true; banner('작아졌다!', '20초 동안 작은 구멍을 지날 수 있어요', 1500); clearTimeout(clearObstacle.t); clearObstacle.t = setTimeout(() => { E.shrink = false; }, 20000); return; }
      if (PASSAGE.handles(kind)) await PASSAGE.open(en, point);
      else {
        if (kind === 'elevator') { AU.play('level'); FX.sparkle(sc.x, sc.y, '#bfe6ff', 30); S.flags.elev = 1; }
        await EN.tween(.5, k => { o.scale.setScalar(Math.max(.01, 1 - k)); });
      }
      if (scene !== E.scene || !E.ents.includes(en)) return;
      S.flags['ob:' + ob.id] = 1; EN.removeEnt(en); save();
    } finally {
      depth--;
      if (scene === E.scene) E.frozen = frozen;
    }
    if (kind === 'gap') await banner(ob.need === '木' ? '덩굴 다리가 생겼다!' : '흙길이 생겼다!', '', 1200);
    if (kind === 'elevator') await run([['narr', '엘리베이터가 위이잉 움직이기 시작했어요! 탑 앞에 구름봉으로 가는 웅덩이가 열렸어요.'], ['refresh']]);
    updateQuest();
  }
  function steleLeft() { const all = []; Object.values(PK.areas).forEach(a => (a.steles || []).forEach(s => all.push(s.ch))); return all.filter(c => !S.learned.includes(c)).length; }

  // ---------- 퀘스트 ----------
  function mainStep() { const q = PK.quests.find(x => x.main); return q.steps.find(s => !S.flags[s.done] && (!s.req || reqOk(s.req))); }
  function hintText() { const s = mainStep(); return s ? `지금 할 일: ${s.t}` : '동네를 자유롭게 돌아다니며 글자 비석을 찾아보거라.'; }
  let showKong=false;
  $('#quest').addEventListener('toggle', e => {
    const quest = e.currentTarget, routes = $('#cleanupRoutes');
    if (quest.open) quest.querySelector('summary').after(routes);
    else quest.after(routes);
  });
  $('#groveNote').onclick=()=>{
    showKong=!showKong;$('#quest').open=false;updateQuest();
  };
  function updateQuest() {
    $('#sjAtlas').hidden=S.area!=='sejong';
    if(S.area!=='sejong')$('#sjPost').hidden=true;
    window.TOWN_REQ?.routes();
    if(S.night){NIGHT.status();return}
    const s = S.area==='sejong'?SEJONG.objective(S):S.area==='grove'?GROVE.objective(S):mainStep(); const el = $('#quest'); if (!el) return;
    let txt = s ? s.t : '자유 탐험';
    let at = s && s.at ? s.at[S.area] : null;
    if (at === 'dir') { const d = (PK.areas.gp.dirs || []).find(x => !S.flags['dir:' + x.ch]); at = d ? [d.x, d.z] : null; }
    if (!at && s && S.area !== 'gp' && s.at && s.at.gp) { const h = E.ents.find(e => (e.kind === 'portal' || e.kind === 'spot') && e.data.to === 'gp'); if (h) at = [h.x, h.z]; txt += ' (먼저 관평동으로)'; }
    if(E.area?.group==='glwol'){
      const intro=E.ents.find(e=>e.kind==='trigger'&&e.data.s.endsWith('_intro'));
      if(intro){
        at=[intro.x,intro.z];txt=E.area.name+' 입구를 살펴보자';
      }else if(at&&at[0]>0){
        const before=E.ents.filter(e=>e.kind==='obstacle'&&e.x<at[0]&&!S.flags['ob:'+e.id]).sort((a,b)=>a.x-b.x)[0];
        if(before){
          const task={boulder:'바위를 깨자',gap:'길을 잇자',gate:'문을 열자',firewall:'불길을 끄자',dark:'어둠을 걷자',fog:'안개를 걷자',thorn:'가시를 치우자'};
          at=[before.x,before.z];txt=before.data.need+' · '+(task[before.data.kind]||'앞길을 열자');
        }else if(S.area==='fire')txt='동굴에서 火 잎을 되찾자';
        else if(S.area==='castle')txt='성 안에서 묵왕을 만나자';
      }
    }
    const note=$('#groveNote');
    note.hidden=!(S.area==='gp'&&S.flags.oak_invite&&!S.flags.oak_done);
    if(note.hidden)showKong=false;
    note.textContent=showKong?'원래 이야기 길 안내로 돌아가기':'밤나무산 채집 · 콩이에게 길 안내';
    if(showKong){
      const kong=E.ents.find(e=>e.kind==='npc'&&e.id==='kong');
      if(kong){at=[kong.x,kong.z];txt='놀이터에서 콩이를 만나자'}
    }
    el.querySelector('b').textContent=(sejongTest?'체험 · 저장 안 됨  /  ':'')+fmt(txt);
    if (EN.mode === 'explore' && E.marker) EN.setMarker(at ? at[0] : null, at ? at[1] : null);
  }
  function updateHud() { const n = $('#hudStats'); if (n) n.textContent = `Lv ${S.lv} · 한자 ${S.learned.length}/${D.ORDER.length} · 잎 ${Object.values(S.leaves || {}).reduce((a, b) => a + b.length, 0)} · 기운 ${typeof S.energy === 'number' ? Math.round(S.energy) : 100}${S.cond && S.cond.well > 0 ? ' · 컨디션 최고' : S.cond && S.cond.full > 0 ? ' · 든든' : ''}${window.FAM && S.flags.p_done ? ' · ' + (window.SKY ? window.SKY.weekday().ch + '요일 ' : '') + (window.SKY && S.area !== 'home' && S.area !== 'arcade' ? window.SKY.icon() + ' ' : '') + window.FAM.clockText(S) : ''}`; }
  const actBtn = $('#act'), sleepClock = $('#sleepClock');
  EN.onOverlay(() => {
    if (EN.mode === 'explore') {
      const ready = !depth && !E.frozen;
      const waking = ready && E.heroPose === 'lie';
      const n = ready && !waking ? nearbyAction() : null;
      actBtn.toggleAttribute('data-bed', waking || n?.data?.type === 'sleep');
      actBtn.toggleAttribute('data-waking', waking);
      if (waking) {
        const rest = E.heroPoseOpt;
        actBtn.style.setProperty('--remaining', 1 - rest.slept / rest.total);
        const info = FAM.clockText(S, true) + ' · 기운 ' + Math.round(S.energy);
        if (sleepClock.textContent !== info) sleepClock.textContent = info;
      }
      if (n || waking) {
        const lbl = waking ? '일어나기' : n.kind === 'npc' ? `${nameOf(n.id)}에게 말 걸기` : n.kind === 'portal' ? (n.data.to === 'gp' ? '관평동으로 돌아가기' : `${n.data.label}(으)로 들어가기`) : n.kind === 'stele' ? (S.learned.includes(n.data.ch) ? '비석 읽기' : '글자 비석 조사하기') : n.kind === 'dir' ? '방위석 조사하기' : n.kind === 'obstacle' ? (S.learned.includes(n.data.need) ? `${n.data.need} 자 쓰기` : '살펴보기') : (window.LIFE && window.LIFE.label(n)) || '';
        if (actBtn.dataset.l !== lbl) { actBtn.dataset.l = lbl; actBtn.querySelector('span').textContent = lbl; }
        actBtn.hidden = false;
      } else actBtn.hidden = true;
      $('#shrinkTag').hidden = !E.shrink;
    } else actBtn.hidden = true;
    if (EN.mode === 'battle' && B) for (const e of B.en) {
      if (!e.bar) continue;
      if (e.hp <= 0 || e.gone) { e.bar.hidden = true; continue; }
      const p = EN.toScreen(e.obj, 1.08);
      const dx = B.en.length===2 ? Math.max(0,53-innerWidth*.08)*(e.i?1:-1) : 0;
      const y=Math.max(e.bar.offsetHeight+5,p.y);
      const x=Math.max(50,Math.min(innerWidth-50,p.x+dx));
      e.bar.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
  });
  setInterval(() => { if (EN.mode === 'explore' && !depth) save(); }, 8000);

  // ---------- 전투 ----------
  let B = null;
  const powMul = () => 1 + (S.lv - 1) * 0.1;
  const has = id => S.party.includes(id);
  const alive = () => B.en.filter(e => e.hp > 0 && !e.gone);
  const need = lv => 20 + lv * 15;
  function elMult(a, d) { if (!a) return 1; if (a === '光') return d === '墨' ? 2.5 : 1; if (a === '白') return d === '墨' ? 3 : 1; if (a === '日') return d === '墨' ? 2 : 1; if (D.BEATS[a] === d) return 2; if (a === d) return 0.5; return 1; }
  function weakTo(el) { if (el === '墨') return '光'; return Object.keys(D.BEATS).find(k => D.BEATS[k] === el); }
  const pos = (o, fy = 0.5) => EN.toScreen(o, fy);

  async function foeBattle(en) {
    depth++; E.frozen = true;
    await battle({ id: en.id, enemies: en.data.set });
    depth--;
    if (en.data.once) S.flags['foe:' + en.id] = 1;
    EN.removeEnt(en);
    enterCooldown = performance.now() + 1800;
    if (FOE_WIN[en.id]) await run(PK.scripts[FOE_WIN[en.id]]); else { E.frozen = false; save(); updateQuest(); }
  }
  async function battle(def) {
    show('hud', false); await fade(true);
    let retry = 0; while (true) { const r = await fight(def, retry); if (r === 'win') break; retry++; }
    await fade(true); $('#bui').hidden = true; $('#ehps').innerHTML = ''; B = null;
    EN.resumeExplore(); show('hud', true); updateHud(); AU.music(PK.areas[S.area]?.music || 'village'); await fade(false);
  }
  function mkEnemy(id, i) { const e = D.ENEMIES[id]; return { id, i, name: e.name, el: e.el, hp: e.hp, max: e.hp, atk: e.atk, xp: e.xp, boss: !!e.boss, fly: !!e.fly, lines: e.lines, veilKey: e.veil || null, veilOff: 0, stun: 0, burn: 0, weak: 0, tick: 0, charging: false }; }
  function battleJoin(id) { const m = M.build(id); m.position.set(-4.6, 0, 1.8); m.rotation.y = 1.0 + (m.userData.turn || 0); m.scale.multiplyScalar(0.85); EN.scene().add(m); EN.BT.party.push(m); EN.act.hop(m, 0.8); }
  async function fight(def, retry) {
    const th = PK.themes[S.area === 'gp' ? 'town' : S.area](S);
    EN.loadBattle(th, ['hero', 'butdol', ...S.party], def.enemies, { boss: !!def.boss, seed: def.enemies.length + (def.id || '').length });
    if(def.id==='lanternShadow')NIGHT_ART.arena(EN.BT.scene);
    const stats = GEAR.stats(S, retry);
    B = { def, friends:S.party.length, en: def.enemies.map(mkEnemy), max: stats.hp, attack: stats.attack, ink: stats.ink, big: 1, power: 0, shield: 0, block: 0, counter: 0, regen: 0, regenAmt: 0, cds: {}, used: new Set(), tgt: 0, turn: 0, evDone: {}, forceWin: false, xpMul: 1, support: '' };
    if(!drill) BATTLE_PACE.prepare(B,S,retry);
    if(def.id==='lanternShadow')B.ink=10;
    if(drill?.id==='chain'){
      // 연습 전용 수치로 첫 공격 뒤에도 두 적 모두 살아 있도록 한다.
      B.ink=10; stats.regen=5;
      for(const e of B.en){e.hp=e.max=520;e.atk=3}
      B.en[0].boss=true;
    }
    B.hp = stats.startHp;
    syncPocket();
    if (window.LIFE && !def.rematch) window.LIFE.battleStart();
    $('#ehps').innerHTML = '';
    B.en.forEach((e, i) => { e.obj = EN.BT.foes[i]; if (!S.foes.includes(e.id)) S.foes.push(e.id); const bar = document.createElement('div'); bar.className = e.id==='sjCloud'?'ehp sjCloudHp':'ehp'; bar.innerHTML = `<div class="nm">${esc(e.name)} <span class="el" style="background:${D.EL_COL[e.el]}">${e.el}</span></div><div class="bar"><i></i></div><div class="sts"></div>`; bar.onclick = () => pickTarget(i); $('#ehps').appendChild(bar); e.bar = bar; });
    $('#bui').hidden = false; $('#cards').innerHTML = '';
    AU.music(def.id === 'c6boss' ? 'final' : def.boss ? 'boss' : 'battle');
    await fade(false);
    bmsg(stats.retryInk ? '다시 도전! 시작 먹물 +' + stats.retryInk : `${[...new Set(B.en.map(e => e.name))].join(', ')} 나타났다!`); updateUI(); await wait(900);
    if (def.tutorial && !retry) {
      $('#bui').hidden = true;
      await say('butdol', '一 카드를 누르고 회색 선을 따라 써 봐. 한 일(一)은 먹물도 한 칸 채워 줘!');
      hideDlg(); $('#bui').hidden = false;
    } else if (!retry) {
      const tips = [...new Set(B.en.map(e => e.el))].map(el => { const w = weakTo(el), nm = B.en.find(e => e.el === el).name; return w && S.learned.includes(w) ? `${nm}: ${D.EL_NAME[el]}(${el}) 속성 → ${w}에 약해!` : `${nm}: ${D.EL_NAME[el]}(${el}) 속성`; });
      const fresh=tips.filter(t=>!battleHints.has(t));
      if(fresh.length){fresh.forEach(t=>battleHints.add(t));bmsg(fresh.join(' / '));await wait(850)}
    }
    while (true) {
      B.turn++;
      for(const foe of B.en)if(foe.weather){
        BATTLE_PACE.forecast(foe,B.turn);
        SEJONG.forecast(foe,S);
      }
      B.lastReview=B.review; B.review='';
      if (B.turn > 1) B.ink = Math.min(10, B.ink + stats.regen);
      for (const k in B.cds) if (B.cds[k] > 0) B.cds[k]--;
      if (B.regen > 0 && B.turn > 1) { healHero(B.max * B.regenAmt); B.regen--; }
      updateUI();
      B.support = '';
      while (true) {
        const ch = await chooseCard();
        $('#cards').replaceChildren(); $('#turnPlan').hidden = true;
        if (!ch) break;
        const r = await writeSpell(ch);
        if (r.cancel) continue;
        await castSpell(ch, r);
        await runEvents(retry); if (B.forceWin || !alive().length) return victory();
        if (SPELLS.attack(ch)) break;
        B.support = ch;
      }
      if (S.party.length && Math.random() < 0.5) { await assist(); await runEvents(retry); if (B.forceWin || !alive().length) return victory(); }
      for (const e of alive()) { await enemyAct(e); if (B.hp <= 0) break; }
      if (B.hp <= 0) { await defeat(); return 'lose'; }
      for (const e of alive()) { if (e.weak) e.weak--; if (e.burn) { e.burn--; const c = pos(e.obj, 0.5); FX.fire(c.x, c.y + 30, 0.5); hurtEnemy(e, Math.max(1, Math.round(6 * powMul())), '화상'); await wait(300); } }
      await runEvents(retry); if (B.forceWin || !alive().length) return victory();
    }
  }
  function bmsg(t) { $('#bmsg').textContent = fmt(t); }
  function target() { const al = alive(); const t = B.en[B.tgt]; return t && t.hp > 0 && !t.gone ? t : al[0]; }
  function pickTarget(i) { if (!B) return; const e = B.en[i]; if (e && e.hp > 0) { B.tgt = i; updateUI(); if (cardRes) renderCards(); AU.play('click'); } }
  $('#gl').addEventListener('pointerdown', e => { if (EN.mode !== 'battle' || !B) return; let bi = -1, bd = 110; B.en.forEach((en, i) => { if (en.hp <= 0) return; const p = pos(en.obj, 0.5); const d = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) pickTarget(bi); });
  function updateUI() {
    const hp = Math.max(0, Math.round(B.hp));
    $('#hpf').style.width = (hp / B.max * 100) + '%'; $('#hpt').textContent = `${hp}/${B.max}`; $('#hpbox').classList.toggle('low', hp / B.max < 0.3);
    $('#inkCount').textContent = B.ink + '/10';
    $('#inkd').innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${i < B.ink ? '' : 'e'}"></i>`).join('');
    $('#bufs').innerHTML = (B.big > 1 ? `<b>${B.big === 3 ? '萬 3배' : '大 2배'}</b>` : '') + (B.power ? `<b>力 ×${B.power}</b>` : '') + (B.shield ? `<b>방패 ${B.shield}</b>` : '') + (B.block ? `<b>門 막기</b>` : '') + (B.regen ? `<b>회복 ${B.regen}</b>` : '') + (B.xpMul > 1 ? '<b>學 경험치 2배</b>' : '');
    if (B.evade === B.turn) $('#bufs').insertAdjacentHTML('beforeend','<b>先 회피</b>');
    const t = target();
    if (drill) $('#drillHP').textContent = t ? t.name + ' · ' + Math.ceil(t.hp) + '/' + t.max : '남은 적 없음';
    B.en.forEach(e => {
      if (!e.bar) return;
      $('.bar>i', e.bar).style.width = (Math.max(0, e.hp) / e.max * 100) + '%';
      if(e.weather)SEJONG.refreshForecast(e);
      $('.sts', e.bar).innerHTML = (e.stun ? '<b>멈춤</b>' : '') + (e.burn ? '<b>화상</b>' : '') +
        (e.weak ? '<b>약화</b>' : '') + (e.charging&&!e.weather ? '<b>힘 모으는 중!</b>' : '') +
        (e.veilKey && !e.veilOff ? '<b>장막</b>' : '') +
        (e.stageFloors ? (e.hp>e.stageFloors[B.turn]?'<b>이야기 방패 · '+(e.stageFloors.length-B.turn)+'</b>':'') : e.guardFloor && B.turn<=1 && e.hp>e.guardFloor ? '<b>첫 턴 방패 · 깨면 멈춤</b>' : '');
      const mark=WORD_LINKS.current(e,B.turn);
      if(mark){
        const badge=document.createElement('b');
        badge.className='linkStatus';badge.style.setProperty('--tint',mark.color);
        badge.textContent=mark.tag+' '+(e.mark.turn+3-B.turn);
        $('.sts',e.bar).appendChild(badge);
      }
      e.bar.classList.toggle('tgt', e === t && alive().length > 1);
    });
  }
  let cardRes = null;
  const pocketButton = $('#battlePocket');
  function syncPocket() {
    const stock = GEAR.ensure(S).stock;
    const used = B.itemTurn === B.turn;
    if(B.def.rematch){pocketButton.disabled=true;pocketButton.textContent='재대결';return}
    pocketButton.disabled = !cardRes || used;
    pocketButton.textContent = used ? '사용 완료' : '주머니 ' + (stock.ink + stock.peach);
  }
  pocketButton.onclick = () => {
    if (!B || B.def.rematch || !cardRes || B.itemTurn === B.turn) return;
    PROFILE.open('pocket', B, text => {
      renderCards(); updateUI(); syncPocket(); $('#turnHint').textContent = text;
    });
  };
  function openWords(inBattle=false,lead=null) {
    if (inBattle && (!cardRes || !ov.hidden)) return;
    AU.play('click');
    WORD_BOOK.open({s:S,b:inBattle?B:null,modal,closeModal,save,trial:!!drill||!!S.night,lead,library:drill?.id==='chain'||!!S.night,
      after:()=>{ if (inBattle) { if (cardRes) renderCards(); } else openBook(); },
      cast:key=>chooseSpell(key,false)});
  }
  async function writeSpell(ch) {
    const preview=SPELLS.explain(ch,B,target(),elMult);
    const h=WORDS.words[ch];
    if (!h) return writePad(ch,{preview});
    const results=[];
    for (const [i,c] of [...ch].entries()) {
      const title=ch+' '+h.name+' · '+(i+1)+'/2';
      const prompt=i?'마지막 글자를 완성하면 발동해요.':'먼저 '+c+'부터 써 보세요.';
      const r=await writePad(c,{preview,title,prompt});
      if (r.cancel) return r;
      results.push(r);
    }
    const [a,b]=results, gold=a.g.gold && b.g.gold;
    return {from:b.from,g:{gold,m:(a.g.m+b.g.m)/2,t:gold?'두 글자 명필!':h.name+' 완성!'}};
  }
  function chooseSpell(ch,locked) {
    if (!cardRes || !ov.hidden) return;
    if (WORDS.words[ch]) {
      const reason=WORDS.lock(S,B,ch);
      if (reason) { $('#turnHint').textContent=reason; return; }
    }
    if (locked) {
      const h = SPELLS.spell(ch);
      const reason = B.support && !SPELLS.attack(ch) ? '이미 보조 주문을 썼어요' :
        B.used.has(ch) ? '이번 전투에 이미 썼어요' : B.cds[ch] ? B.cds[ch]+'턴 뒤에 쓸 수 있어요' :
        '먹물 '+h.cost+'칸이 필요해요';
      $('#turnHint').textContent = reason;
      return;
    }
    const resolve = cardRes;
    cardRes = null; syncPocket(); AU.play('click'); resolve(ch);
  }
  SPELLS.bind($('#cards'), chooseSpell, ch => {
    if (!cardRes || !ov.hidden) return;
    const at = S.deck.indexOf(ch);
    if (at < 0) { $('#turnHint').textContent='빌린 글자는 교체할 수 없어요'; return; }
    AU.play('click');
    SPELLS.book({ch,owned:S.learned,deck:S.deck,modal,closeModal,esc,change:c=>{
      if (!cardRes || S.deck[at]!==ch || S.deck.includes(c) || !S.learned.includes(c)) return;
      S.deck[at]=c; S.deckEdited=true; save();
      AU.play('learn'); renderCards();
      const button=$('#cards [data-c="'+c+'"]');
      button.scrollIntoView({block:'nearest',inline:'nearest'});
      if (!reduced) button.animate([{transform:'scale(.84)',filter:'brightness(1.8)'},{transform:'none',filter:'none'}],360);
    }});
  });
  function turnPlan(list,usable) {
    const plan=$('#turnPlan');
    const found=WORDS.known(S);
    const quick=found.includes(S.pinnedSpell)?S.pinnedSpell:found[0];
    const offer=WORD_LINKS.suggest(B,S);
    const first=drill?.id==='chain' && B.turn===1 && !B.support;
    const review=offer||(B.def.id==='sjFinal'&&B.turn<=3)?'':BATTLE_PACE.review(B,list,usable);
    const hint=S.night&&!B.support&&B.turn===1?'一心으로 약하게 · 友人으로 회복':offer ? (offer.blocked ? offer.blocked + (B.ink<WORDS.words[offer.key].cost?' · 一로 충전':'') :
      offer.rule.tag+' '+offer.left+'턴 · '+offer.rule.name+' ×'+offer.rule.factor) :
      first?'水力 다음에 雷光을 써 봐요':review?'‘'+hunEum(review)+'’ 공격 · 먹물 +1':B.support ? B.support+' 완료 · 공격을 골라요' :
      (list.some(c=>!SPELLS.attack(c)) ? '보조 1회 → 공격 1회' : '공격할 글자를 눌러요');
    let action='<button id="endTurn">턴 마치기</button>';
    if (!B.support) {
      action='<button id="wordMix" aria-label="단어 조합과 마법도감">'+(drill?.id==='chain'?'마법도감':'단어 조합')+'</button>';
      if (offer) {
        const label=offer.found?offer.key+' · '+WORDS.words[offer.key].cost:offer.rule.clue+' 힌트';
        action+='<button id="linkCast" style="--tint:'+offer.rule.color+'">↗ '+label+'</button>';
      } else if (quick) {
        const h=WORDS.words[quick];
        action+='<button id="surge" aria-label="'+h.name+' 먹물 '+h.cost+'" aria-disabled="'+!!WORDS.lock(S,B,quick)+'">'+quick+' · '+h.cost+'</button>';
      }
    }
    plan.innerHTML='<strong>'+B.turn+'턴</strong><span id="turnHint" aria-live="polite">'+hint+'</span>'+
      (offer||first?'':'<small>꾹 눌러 교체</small>')+action;
    if (B.support) $('#endTurn').onclick=()=>chooseSpell(null,false);
    else {
      $('#wordMix').onclick=()=>openWords(true);
      if (offer) $('#linkCast').onclick=()=>{
        if (!offer.found || offer.blocked) openWords(true,offer);
        else chooseSpell(offer.key,false);
      };
      else if (quick) $('#surge').onclick=()=>chooseSpell(quick,false);
    }
    SEJONG.battle(B,plan,()=>{renderCards();updateUI()});
    plan.hidden=false;
    bmsg('');
  }
  function renderCards() {
    const t = target();
    const list = D.ORDER.filter(c => S.deck.includes(c) && S.learned.includes(c));
    // 선택한 붓통은 보존하고 이 턴에 필요한 기본 주문만 빌려 준다.
    const usable = c => {
      const h = SPELLS.spell(c);
      if (B.support && !SPELLS.attack(c)) return false;
      return h.cost <= B.ink && !B.cds[c] && !(h.once && B.used.has(c));
    };
    if (t?.veilKey && !t.veilOff && S.learned.includes(t.veilKey) && !list.includes(t.veilKey)) list.push(t.veilKey);
    if (!list.some(c => usable(c) && D.HANJA[c].k === 'atk') && !list.includes('一')) list.unshift('一');
    turnPlan(list,usable);
    $('#cards').classList.toggle('fullDeck',list.length>=9);
    $('#cards').innerHTML = SPELLS.shelves(list, c => {
      const h = D.HANJA[c], cd = B.cds[c] || 0, col = h.el ? D.EL_COL[h.el] : KIND_COL[h.k] || '#6b4426';
      const off = !usable(c);
      const weak = !!t && ((t.veilKey && !t.veilOff) ? (c === t.veilKey || !!h.pierce) : (h.k === 'atk' && !!h.el && elMult(h.el, t.el) > 1));
      return `<button class="card${weak ? ' weak' : ''}${h.readOnly ? ' read' : ''}" type="button" data-c="${c}" style="--c:${col}" aria-disabled="${off}" title="${esc(h.desc)}" aria-label="${esc(h.hun + ' ' + h.eum + ', ' + h.name + ', 먹물 ' + h.cost + (weak ? ', 약점' : ''))}"><span class="top"></span><span class="hz">${c}</span><span class="hn">${esc(h.hun)} ${esc(h.eum)}</span><span class="cost">${weak ? '<b>약점 · '+h.cost+'</b>' : Array.from({ length: Math.min(h.cost, 10) }, () => '<i></i>').join('')}</span>${cd > 0 ? `<span class="cd">${cd}</span>` : ''}</button>`;
    });
  }
  function chooseCard() {
    renderCards(); updateUI();
    if (AUTO) { const cs = [...$$('#cards .card[aria-disabled=false]')]; const w = cs.find(x => x.classList.contains('weak')); const pref = ['友', '雷', '光', '金', '東', '西', '南', '北', '中', '十', '九', '風', '火', '水', '土', '木', '五', '三', '二', '一']; const c = w ? w.dataset.c : (pref.find(k => cs.some(x => x.dataset.c === k)) || cs[0].dataset.c); LOG.push('[카드] ' + c); return Promise.resolve(c); }
    return new Promise(res => {
      cardRes = res;
      syncPocket();
      if (!S.deck.includes('一') && $('#cards [data-c="一"]')) $('#turnHint').textContent='一 빌리기 · 먹물 +1';
    });
  }
  function hurtEnemy(e, dmg, label) {
    const pend = (B.def.events || []).some((ev, k) => !B.evDone[k]) && e.boss;
    const {dealt,broke}=BATTLE_PACE.damage(e,B.turn,dmg,pend);
    if(!dealt)return;
    dmg=dealt;
    if(broke){
      label=e.weather?'이야기 방패 파괴!':'방패 파괴! 한 턴 멈춤';
      if(e.id==='sjCloud')SEJONG.shatter(e);
    }
    const c = pos(e.obj, 0.55); floatText(c.x + rnd(-20, 20), c.y, '-' + dmg, label === 'crit' ? 'crit' : '');
    if (label && label !== 'crit') floatText(c.x, c.y - 50, label, 'lbl');
    M.setMood(e.obj, 'hurt'); BATTLE_ART.react(e.obj);
    setTimeout(() => { if (e.hp > 0) M.setMood(e.obj, null); }, 700);
    if (e.hp <= 0) EN.act.ko(e.obj);
    updateUI();
  }
  function healHero(n) { if (!B) return; const h = EN.BT.party[0]; n = Math.round(n * (has('iseul') ? 1.5 : 1)); n = Math.min(n, B.max - B.hp); B.hp += n; const c = pos(h, 0.5); floatText(c.x, c.y, '+' + n, 'heal'); FX.hearts(c.x, c.y); updateUI(); }
  function spellFx(ch, el, x, y) {
    if (el === '火') { AU.play('fire'); FX.fire(x, y, 1.2); } else if (el === '水') { AU.play('water'); FX.water(x, y, 1.2); } else if (el === '木') { AU.play('hit'); FX.leaves(x, y, 1.2); } else if (el === '土') { AU.play('hit'); FX.rocks(x, y, 1.1); } else if (el === '金') { AU.play('crit'); FX.shards(x, y); } else if (el === '雷') { AU.play('thunder'); if (!reduced) FX.bolt(x, y); } else if (el === '光' || el === '白' || el === '日') { AU.play('crit'); FX.sparkle(x, y, '#fff4b8', 20); } else if (el === '風') AU.play('wind'); else { AU.play('hit'); FX.slash(x, y); }
  }
  function enemyFx(el, x, y) { if (el === '火') { AU.play('fire'); FX.fire(x, y, 0.9); } else if (el === '水') { AU.play('water'); FX.water(x, y, 0.9); } else if (el === '木') { AU.play('hit'); FX.leaves(x, y, 0.9); } else if (el === '金') { AU.play('hit'); FX.shards(x, y); } else if (el === '土') { AU.play('hit'); FX.rocks(x, y, 0.8); } else { AU.play('ink'); FX.ink(x, y); } }
  async function castSpell(ch, r) {
    const h = SPELLS.spell(ch), hero = EN.BT.party[0];
    B.ink -= h.cost; if (h.inkGain) B.ink = Math.min(10, B.ink + h.inkGain);
    if (h.cd) B.cds[ch] = h.cd + 1; if (h.once) B.used.add(ch);
    const attack = SPELLS.attack(ch);
    const usedBig = attack && B.big > 1;
    let mult = r.g.m * (usedBig ? B.big : 1);
    if (attack) {
      if (B.power > 0) { mult *= 1.5; B.power--; }
      if (B.sjPower===B.turn) mult *= 1.3;
      B.combo = r.g.gold ? (B.combo || 0) + 1 : 0;
      if (B.combo >= 2) { mult *= 1 + Math.min(5, B.combo - 1) * 0.08; const c = pos(hero, 1.2); floatText(c.x, c.y - 20, `명필 콤보 ${B.combo}!`, 'crit'); }
    } else {
      const targets = h.k === 'stop' ? alive().map(e=>e.obj) : h.k === 'weak' ? [target().obj] : [hero];
      for (const obj of targets) BATTLE_ART.rune(obj,h.k);
    }
    hero.userData.gesture?.("cast"); EN.act.hop(hero, .17); const hc = pos(hero, 0.55);
    switch (h.k) {
      case 'atk': {
        mult *= B.attack; if (h.el === '火' && has('bulssi')) mult *= 1.5;
        const ts = h.all ? alive() : [target()];
        const to = h.all ? EN.worldToScreen(3, 1.2, 0.3) : pos(ts[0].obj, 0.55);
        const actors=ts.map(e=>e.obj);
        const links=ts.map(e=>WORD_LINKS.match(e,ch,B.turn));
        const joined=links.find(Boolean);
        const team=WORD_LINKS.teamBonus(ch,S.party.length);
        const cancelCharge=ch==='中止' && ts[0].charging;
        let impacts;
        if(team)for(const f of EN.BT.party.slice(1))EN.act.hop(f,.26);
        if(S.night && (ch==='一心'||ch==='友人'))NIGHT.echo(ch,ts[0].obj);
        EN.camPush(.72,h.key?1:.8);
        if (INK_ART.supports(ch)) {
          if (!AUTO) impacts=await INK_ART.play(hero,actors,ch,links);
        } else {
          BATTLE_ART.cast(hero,actors,h.el);
          await glyphFly(ch,r.from,to);
          if (!AUTO) window.LeafBook.seal(ch,to);
        }
        if (h.shield) {
          B.shield+=h.shield;
          BATTLE_ART.rune(hero,'shield');floatText(hc.x,hc.y-44,'방패 +'+h.shield,'lbl');
        }
        if (h.pow * mult > 40 || h.all) EN.camShake(h.el === '雷' ? 0.5 : 0.25);
        // 단어는 이미 표적을 따라가는 그림과 명중 파편이 있다. 전체 화면 섬광을 겹치지 않는다.
        if (!h.key && !reduced) {
          if (h.el === '光' || h.el === '日' || h.el === '白') FX.rays(to.x, to.y);
          if (h.el === '風') FX.wind(ts.map(t => pos(t.obj).x), to.y);
        }
        if (h.beast) floatText(to.x, to.y - 90, h.beast + '!', 'crit');
        const hits = h.hits || 1;
        for (let k = 0; k < hits; k++) {
          const tl = h.all ? ts.filter(e=>e.hp>0&&!e.gone) : [ts[0].hp > 0 && !ts[0].gone ? ts[0] : target()].filter(Boolean);
          for (const [index,t] of tl.entries()) {
            if(impacts&&index>0)await impacts[index];
            const link=links[ts.indexOf(t)];
            const c = pos(t.obj, 0.55);
            if (!h.key) spellFx(ch, h.el, c.x, c.y);
            BATTLE_ART.impact(t.obj,h.el);
            let em = elMult(h.el, t.el), label = em >= 2.5 ? '먹물이 녹는다!' : em >= 2 ? '효과 만점!' : em < 1 ? '효과가 별로…' : '';
            if (t.veilKey && !t.veilOff && !h.pierce) { if (ch === t.veilKey) { t.veilOff = 2; label = t.veilKey === '風' ? '먹구름 장막을 걷어 냈다!' : '망각의 장막이 깨졌다!'; } else { em *= 0.25; label = '장막에 막혔다!'; } }
            if (h.flyBonus && t.fly) { em *= h.flyBonus; label = '땅으로 쿵!'; }
            if(link){em*=link.factor;label=link.name+' ×'+link.factor}
            if(t.weather&&BATTLE_PACE.counter(t,h.el)){
              label=t.forecast.strong?'큰 공격 해제!':'기세 꺾기!';
              SEJONG.parry(t);
            }
            if(cancelCharge){t.charging=false;label='필살기 취소!'}
            const dmg = Math.max(1, Math.round((h.pow+team) * mult * em * rnd(0.92, 1.08)));
            hurtEnemy(t, dmg, hits > 1 ? '' : (label || (r.g.gold ? 'crit' : '')));
            if (hits > 1) floatText(c.x + 40, c.y - 60, NUM_READ[k] + '!', 'lbl');
            if(!k && h.key) WORD_LINKS.landed(t,ch,B.turn);
            if (h.burn && t.hp > 0) t.burn = 2;
            if (h.weak && t.hp > 0) t.weak=Math.max(h.weak,t.weak);
            if (h.stun && t.hp > 0 && Math.random() < h.stun) { t.stun = 1; if(!cancelCharge)setTimeout(() => { const cc = pos(t.obj, 0.95); floatText(cc.x, cc.y, ch === '上' ? '붕 떴다!' : '기절!', 'lbl'); }, 300); }
            if (h.drain) healHero(dmg * h.drain);
          }
          if (!alive().length) break;
          await wait(hits > 1 ? 170 : (h.all ? 160 : 0));
        }
        if (h.pct) { healHero(B.max * h.pct); if (h.key) BATTLE_ART.rune(hero,'heal'); }
        const extra=cancelCharge?'필살기를 끊었어요!':joined?joined.name+' 연계 ×'+joined.factor:team?'함께 모은 힘 +'+team:r.g.t;
        bmsg(`${ch} ${h.name}! ${extra}`); break;
      }
      case 'big': B.big = h.mult; AU.play('buff'); FX.ring(hc.x, hc.y, '#ff8a6a', 50); FX.sparkle(hc.x, hc.y, '#ffb36a'); floatText(hc.x, hc.y - 40, `${ch}! 다음 공격 ${h.mult}배`, 'lbl'); bmsg(`${hunEum(ch)}(${ch})! 다음 공격의 힘이 ${h.mult}배!`); break;
      case 'power': B.power = 3; if (h.n) B.shield += h.n; AU.play('buff'); FX.ring(hc.x, hc.y, '#ffd23f', 50); FX.sparkle(hc.x, hc.y, '#ffd23f'); floatText(hc.x, hc.y - 40, ch + '! 힘이 불끈', 'lbl'); bmsg(`${hunEum(ch)}(${ch})! 다음 세 번의 공격이 1.5배!`); break;
      case 'heal': AU.play('heal'); healHero(B.max * h.pct * mult); if (h.regen) { B.regen = 3; B.regenAmt = h.regen; } if (h.shield) B.shield += h.shield; bmsg(`${hunEum(ch)}(${ch})! 기운이 난다.`); break;
      case 'shield': if (h.block) B.block += 1; else B.shield += h.n + (has('bau') ? 1 : 0); if (h.counter) B.counter = h.counter; if (h.pct) healHero(B.max * h.pct); AU.play('shield'); FX.ring(hc.x, hc.y, '#d9b27a', 70); floatText(hc.x, hc.y - 40, ch + ' 방패!', 'lbl'); bmsg(`${hunEum(ch)}(${ch})! 든든한 방패가 생겼다.`); break;
      case 'stop': AU.play('buff'); for (const e of alive()) { e.stun = 1; e.charging = false; const c = pos(e.obj, 0.6); FX.ring(c.x, c.y, '#c9b8ff', 40); floatText(c.x, c.y - 30, '止', 'crit'); } bmsg('그칠 지(止)! 모든 적이 멈췄다!'); break;
      case 'weak': { const t = target(); t.weak = 3; AU.play('buff'); const c = pos(t.obj, 0.6); FX.ring(c.x, c.y, '#b6e07a', 50); floatText(c.x, c.y - 30, '작아져라!', 'lbl'); bmsg(`작을 소(小)! ${jo(t.name, '이')} 작아져서 공격이 약해졌다.`); break; }
      case 'study': B.xpMul = 2; AU.play('learn'); FX.sparkle(hc.x, hc.y, '#9fd8ff', 24); bmsg('배울 학(學)! 이번 전투 경험치 2배!'); break;
      case 'ink': AU.play('buff'); FX.sparkle(hc.x, hc.y, '#ffd23f', 24); floatText(hc.x, hc.y - 40, '먹물 +' + h.inkGain, 'lbl'); bmsg('백성 민(民)! 동네 사람들이 응원해 준다!'); break;
      case 'first': B.evade = B.turn; AU.play('buff'); floatText(hc.x, hc.y - 40, '먼저!', 'crit'); bmsg('먼저 선(先)! 이번 턴은 모두 피해요!'); break;
      case 'assist1': await assist(true,null,mult); break;
      case 'king': AU.play('level'); bmsg('임금 왕(王)! 친구들아, 모여라!'); if (S.party.length) { for (const id of S.party) await assist(true, id,mult); } else await assist(true,null,mult); break;
      case 'reset': B.cds = {}; AU.play('buff'); FX.ring(hc.x, hc.y, '#c9b8ff', 60); bmsg('해 년(年)! 쉬던 주문을 모두 다시 쓸 수 있어!'); break;
      case 'banish': { const t = target(); const c = pos(t.obj, 0.55); await glyphFly(ch, r.from, c); if (!t.boss && t.hp / t.max <= 0.45) { AU.play('wind'); FX.wind([c.x], c.y); floatText(c.x, c.y - 40, '밖으로!', 'crit'); t.gone = true; t.hp = 0; EN.act.ko(t.obj); bmsg(`바깥 외(外)! ${jo(t.name, '이')} 전투 밖으로 쫓겨났다!`); } else { spellFx(ch, null, c.x, c.y); hurtEnemy(t, Math.round(h.pow * mult * B.attack), t.boss ? '큰 적은 못 쫓아내!' : '아직 기운이 남았다!'); } break; }
      case 'ult': await ultimate(r, mult); break;
    }
    if (attack && BATTLE_PACE.reward(B,ch)) {
      floatText(hc.x,hc.y-38,B.review+' '+hunEum(B.review)+' · 먹물 +1','heal');
    }
    if (usedBig) B.big = 1;
    updateUI(); await wait(600);
  }
  async function ultimate(r, mult) {
    await glyphFly('友', r.from, { x: innerWidth * 0.55, y: innerHeight * 0.4 });
    AU.play('leaf'); flash('#fff4c8', 500); FX.rays(innerWidth * 0.55, innerHeight * 0.4, '#ffb3c8');
    for (const o of EN.BT.party) { EN.act.lunge(o, 1, 1.2); await wait(110); }
    for (const e of alive()) { const c = pos(e.obj, 0.55); FX.sparkle(c.x, c.y, '#fff'); hurtEnemy(e, Math.round((60 + 30 * S.party.length) * B.attack * mult), '우정의 힘!'); }
    bmsg('벗 우(友)! 모두의 마음이 하나로!');
  }
  async function assist(force, who, mult=1) {
    if (!alive().length) return;
    const id = who || (S.party.length ? pick(S.party) : null);
    const f = id ? D.FRIENDS[id] : { name: '붓돌이', assist: { name: '붓 찌르기', pow: 8 }, lines: ['내가 간다!'] };
    const o = EN.BT.party.find(m => m.userData.id === (id || 'butdol')); if (!o) return;
    await EN.act.lunge(o, 1, 1.4);
    const c0 = pos(o, 1.0); floatText(c0.x, c0.y - 10, pick(f.lines), 'lbl');
    if (f.assist.heal) { AU.play('heal'); healHero(f.assist.heal * powMul()); bmsg(`${f.name}의 ${f.assist.name}!`); }
    else { const ts = f.assist.all ? alive() : [target()]; for (const t of ts) { const c = pos(t.obj, 0.55); enemyFx(f.assist.el || 'x', c.x, c.y); if (!f.assist.el) FX.burst(c.x, c.y, '#fff'); const dmg = Math.round(f.assist.pow * mult * powMul() * elMult(f.assist.el, t.el) * (t.veilKey && !t.veilOff ? 0.25 : 1)); hurtEnemy(t, Math.max(1, dmg)); } bmsg(`${f.name}의 ${f.assist.name}!`); }
    await wait(force ? 400 : 600);
  }
  async function enemyAct(e) {
    if (e.hp <= 0 || e.gone) return;
    const hero = EN.BT.party[0];
    if (e.stun) { e.stun = 0; updateUI(); bmsg(`${jo(e.name, '은')} 움직일 수 없다!`); await wait(650); return; }
    if (e.boss && !e.charging && !e.weather) { e.tick++; if (e.tick % 3 === 0) { e.charging = true; updateUI(); AU.play('buff'); bmsg(`${jo(e.name, '이')} 큰 힘을 모으고 있다! 방패(山·門)나 止를 써 봐!`); EN.act.squash(e.obj); await wait(900); return; } }
    const big = e.charging; e.charging = false;
    if (B.evade !== B.turn && !B.guardTip) { B.guardTip = 1; bmsg('적이 공격해요! 동그라미가 작아져서 딱 맞을 때 화면을 눌러 막아요!'); }
    e.obj.userData.strike=-.52;
    const gd = B.evade === B.turn ? 'evade' : await guardPrompt(big);
    EN.camPush(-1.0, 0.6);
    if(e.id==='sjCloud'&&!AUTO)await SEJONG.squall(e,hero,big);
    else await BATTLE_ART.strike(e.obj,hero,big);
    if (Math.random() < 0.35 || big) { const c = pos(e.obj, 1.0); floatText(c.x, c.y - 10, pick(e.lines), 'lbl'); }
    let dmg = Math.max(1, Math.round(e.atk * rnd(0.85, 1.15) * (DIFF[S.diff] || DIFF.easy).dmg * (big ? (e.weather?1.88:2.2) : 1) * (e.dispelled?.55:1) * (e.weak ? 0.6 : 1)));
    const hc = pos(hero, 0.55); let note = '';
    if (gd === 'perfect') { dmg = 0; note = '완벽하게 막았다!'; FX.ring(hc.x, hc.y, '#ffe58a', 80); FX.sparkle(hc.x, hc.y, '#ffe58a', 20); AU.play('crit'); }
    else if (gd === 'good') { dmg = Math.max(1, Math.round(dmg * 0.5)); note = '막았다!'; FX.ring(hc.x, hc.y, '#bfe6ff', 60); AU.play('shield'); }
    if (gd === 'perfect') { }
    else if (gd === 'evade') { dmg=0; note='先! 피했다!'; EN.act.hop(hero,.45); AU.play('wind'); }
    else if (B.block > 0) { dmg = 0; B.block--; note = '門! 완벽하게 막았다!'; FX.ring(hc.x, hc.y, '#d9b27a', 70); AU.play('shield'); }
    else if (B.shield > 0) { dmg = Math.max(1, Math.round(dmg * 0.3)); B.shield--; note = '방패가 막았다!'; FX.ring(hc.x, hc.y, '#d9b27a', 60); AU.play('shield'); if (B.counter) { const c = pos(e.obj, 0.55); hurtEnemy(e, Math.round(B.counter * powMul()), '되받아치기!'); FX.slash(c.x, c.y); B.counter = 0; } }
    else if (has('bau') && Math.random() < 0.15) { dmg = 0; note = '바우가 막아 줬다!'; const ba = EN.BT.party.find(m => m.userData.id === 'bau'); if (ba) EN.act.hop(ba); }
    BATTLE_ART.react(hero,!!note);
    BATTLE_ART.impact(hero,'ink',!!note);
    if(!note)enemyFx(e.el,hc.x,hc.y);
    if (dmg > 0) { B.hp -= dmg; if (dmg > B.max * 0.15) EN.camShake(0.35); M.setMood(hero, 'hurt'); setTimeout(() => M.setMood(hero, null), 700); floatText(hc.x + rnd(-20, 20), hc.y, '-' + dmg, 'bad'); }
    if (note) floatText(hc.x, hc.y - 50, note, 'lbl');
    bmsg(e.forecast ? e.forecast.name+(e.dispelled?' · 위력을 줄였어!':big?' · 강타!':'!') : big ? `${e.name}의 필살 공격!` : `${e.name}의 공격!`);
    if (big && !reduced && !note) { $('#app').classList.remove('shake'); void $('#app').offsetWidth; $('#app').classList.add('shake'); }
    updateUI();
    if (e.veilKey && e.veilOff > 0) { e.veilOff--; if (!e.veilOff) { await wait(400); bmsg(e.veilKey === '風' ? '먹구름 장막이 다시 생겼다!' : '망각의 장막이 다시 생겼다!'); updateUI(); } }
    // 반격이 마지막 적을 쓰러뜨리면 그 턴에서 끝낸다. 새 턴에 피해를 넘기지 않는다.
    if (gd === 'perfect') {
      await wait(250);
      if (e.hp > 0 && !e.gone) hurtEnemy(e, Math.round(6 * powMul()), '되받아치기!');
      await wait(250);
    } else await wait(500);
  }
  // 적 공격 막기: 줄어드는 동그라미가 가운데 동그라미와 겹칠 때 누른다
  function guardPrompt(big) {
    if (AUTO) return Promise.resolve(pick(['perfect', 'good', 'miss']));
    return new Promise(res => {
      const p = pos(EN.BT.party[0], 0.55), el = document.createElement('div'); el.className = 'guard' + (big ? ' big' : '');
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; el.innerHTML = '<i class="tgt"></i><i class="ring"></i><b>막기!</b>'; document.body.appendChild(el);
      const T0 = performance.now(), Dur = big ? 1000 : 950; let done = false;
      const judge=ts=>BATTLE_ART.guardGrade(((ts||performance.now())-T0)/Dur);
      const cue=BATTLE_ART.guardCue(el,Dur);
      const mark=()=>{
        if(done)return;
        const grade=judge();
        el.classList.toggle('ready',grade==='perfect');
        el.querySelector('b').textContent=grade==='perfect'?'지금!':'막기!';
        requestAnimationFrame(mark);
      };
      requestAnimationFrame(mark);
      const finish = r => { if (done) return; done = true; cue.cancel(); el.querySelector('.ring').hidden=true; el.classList.remove('ready'); removeEventListener('pointerdown', onP, true); removeEventListener('keydown', onK, true); el.classList.add(r); el.querySelector('b').textContent = r === 'perfect' ? '완벽!' : r === 'good' ? '좋아!' : '앗!'; setTimeout(() => el.remove(), 420); res(r); };
      const onP = e => { if(e.button!==0)return; e.preventDefault(); e.stopPropagation(); finish(judge(e.timeStamp)); };
      const onK = e => { if(e.repeat)return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); finish(judge(e.timeStamp)); } };
      addEventListener('pointerdown', onP, true); addEventListener('keydown', onK, true);
      setTimeout(() => finish('miss'), Dur * 1.2);
    });
  }
  async function runEvents(retry) {
    const evs = B.def.events || [];
    for (let k = 0; k < evs.length; k++) {
      if (B.evDone[k]) continue;
      const boss = B.en.find(e => e.boss) || B.en[0]; if (boss.hp / boss.max > evs[k].at) continue;
      B.evDone[k] = true; const key = B.def.id + ':' + k, seen = !!S.flags['ev:' + key];
      $('#bui').hidden = true;
      for (const s of evs[k].steps) { if (seen && s[0] !== 'friendship' && s[0] !== 'join') continue; await step(s, { battle: true, retry }); }
      if (!seen) { S.flags['ev:' + key] = 1; save(); }
      hideDlg(); $('#bui').hidden = false; updateUI();
      if (B.forceWin) return;
    }
  }
  async function friendship() {
    for (const o of EN.BT.party) { EN.act.hop(o, 0.6); const c = pos(o, 0.6); FX.sparkle(c.x, c.y, '#ffd6e6', 10); await wait(110); }
    const r = await writePad('友', { title: '모두의 마음을 담아!', prompt: '친구들의 마음을 모아, 벗 우(友)!', noCancel: true, outline: true, big: true, stampMs: 900 });
    const boss = B.en.find(e => e.boss);
    await ultimate(r, 3);
    if (boss) { boss.hp = 0; EN.act.ko(boss.obj); }
    await wait(600); B.forceWin = true;
  }
  async function victory() {
    await wait(500); AU.play('win');
    if (drill || B.def.id==='lanternShadow' || B.def.rematch) return 'win';
    const beforeCoins = S.coins || 0;
    if (window.LIFE) window.LIFE.victory(B);
    const coins = S.coins - beforeCoins;
    const rewards = GEAR.win(S, B.def);
    notify('hSelf');
    for (let i = 0; i < 5; i++) FX.burst(innerWidth * (0.2 + i * 0.15), innerHeight * 0.35, ['#ff7a6a', '#ffd23f', '#7cc25e', '#5fb8ff', '#ff7ab8'][i]);
    const xp = Math.round(B.en.reduce((s, e) => s + e.xp, 0) * B.xpMul);
    const lv0 = S.lv; S.xp += xp; while (S.xp >= need(S.lv)) { S.xp -= need(S.lv); S.lv++; }
    if (B.def.id === 'p1') S.flags.p_win = 1;
    save(); EN.BT.party.forEach(o => { M.setMood(o, 'happy'); EN.act.hop(o, 0.5); });
    const up = S.lv > lv0;
    await ask(`<div class="result"><div class="big">승리!</div><div class="kitPrize">${rewards.join(" · ")}<small>메뉴 → 내 정보에서 확인해요</small></div><ul><li>동전 +${coins} · 경험치 +${xp}${B.xpMul > 1 ? ' (學 2배!)' : ''}</li>${up ? `<li><b>레벨 업! Lv ${S.lv}</b> · 최대 체력과 주문의 힘이 올랐어요</li>` : `<li>다음 레벨까지 ${need(S.lv) - S.xp}</li>`}</ul></div>`, [{ t: '계속하기', v: 1, c: 'red' }]);
    if (up) AU.play('level');
    return 'win';
  }
  async function defeat() {
    AU.play('lose'); M.setMood(EN.BT.party[0], 'hurt');
    if (drill) return;
    await ask(`<div class="result"><div class="big" style="color:#5a3a22">앗, 쓰러졌어요…</div><p>붓돌이: “괜찮아! 글자는 틀려도 다시 쓰면 돼. 한 번 더 해 보자!”</p><p style="font-size:15px">팁: 적이 힘을 모을 때는 山·門 방패, 체력이 낮을 땐 心·人·母를 써 보세요.</p></div>`, [{ t: '다시 도전!', v: 1, c: 'red' }]);
    await fade(true);
  }

  // ---------- 책 / 지도 / 설정 ----------
  function wheelSVG() {
    const els = ['水', '火', '金', '木', '土'], R = 80, cx = 110, cy = 105, col = D.EL_COL;
    const pts = els.map((e, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; });
    const arrows = pts.map((p, i) => { const q = pts[(i + 1) % 5]; const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L; return `<path d="M${p[0] + ux * 26},${p[1] + uy * 26} L${q[0] - ux * 30},${q[1] - uy * 30}" stroke="#d6302f" stroke-width="4" marker-end="url(#ah)"/>`; }).join('');
    return `<svg viewBox="0 0 220 210" role="img" aria-label="오행 상성표"><defs><marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="#d6302f"/></marker></defs>${arrows}${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="24" fill="${col[els[i]]}" stroke="#1d1714" stroke-width="3"/><text x="${p[0]}" y="${p[1] + 9}" text-anchor="middle" font-size="26" font-weight="900" fill="#fff" font-family="'Noto Serif KR',serif">${els[i]}</text>`).join('')}</svg>`;
  }
  function openBook() {
    const m = modal(`<div class="mcard" role="dialog" aria-label="한자 도감"><button class="btn sm mclose" type="button" id="bkX">닫기</button><h2>한자 도감 <small>${S.learned.length}/${D.ORDER.length}</small></h2>
<div class="row" style="justify-content:flex-start;margin:0 0 10px"><button class="btn sm" id="bkWords" type="button">마법도감 · ${WORDS.known(S).length}/${WORDS.all.length}</button><button class="btn sm gold" type="button" id="bkTest">모의 8급 시험</button>${window.EXAM ? `<button class="btn sm red" type="button" id="bkExam">실전 모의고사 50문항${S.examBest ? ` · 최고 ${S.examBest}점` : ''}</button>${S.flags.exam_pass ? '<button class="btn sm" type="button" id="bkCert">합격증</button>' : ''}` : ''}<span class="note">★ 글자가 전투 붓통에 들어가요 (최대 ${DECK_MAX}개). 글자를 누르면 연습, 별을 누르면 넣고 빼기.</span></div>
${window.LeafBook.strip(S)}
<div class="hgrid">${D.ORDER.map(c => { const l = S.learned.includes(c), h = D.HANJA[c], g = D.GRADE[c]; return `<div class="hcell ${l ? '' : 'no'}"><button class="hmain" type="button" data-c="${c}" ${l ? '' : 'disabled'}><span class="hz">${l ? c : '?'}</span><span class="hn">${l ? esc(h.hun + ' ' + h.eum) : '???'}</span>${g ? `<span class="gr">${g}</span>` : ''}</button>${l ? `<button class="star ${S.deck.includes(c) ? 'on' : ''}" type="button" data-s="${c}" aria-label="${c} 붓통에 넣기">★</button>` : ''}</div>`; }).join('')}</div>
<div class="wheel">${wheelSVG()}<p><b>오행 상성</b> — 화살표 방향으로 이겨요. 물(水)은 불(火)을, 불은 쇠(金)를, 쇠는 나무(木)를, 나무는 흙(土)을, 흙은 물을 이겨요. 빛(光)·흰빛(白)·햇빛(日)은 먹물(墨) 괴물에게 강해요. 방위 글자도 오행을 따라요: 東=木, 西=金, 南=火, 北=水, 中=土.</p></div>
<p class="note">급수는 한국어문회 전국한자능력검정시험 배정 급수예요. 山(메 산)은 ‘뫼 산’, 長(긴 장)은 ‘길 장’이라고도 해요. 마법도감에서 배운 글자 두 개를 골라 단어마법을 발견해 보세요.</p></div>`);
    $('#bkX', m).onclick = () => { AU.play('click'); closeModal(m); };
    $('#bkWords',m).onclick=()=>{closeModal(m);openWords()};
    $('#bkTest', m).onclick = () => { AU.play('click'); closeModal(m); mockTest(); };
    if ($('#bkExam', m)) $('#bkExam', m).onclick = async () => { AU.play('click'); closeModal(m); await window.EXAM.run(); updateHud(); };
    if ($('#bkCert', m)) $('#bkCert', m).onclick = () => { AU.play('click'); closeModal(m); window.EXAM.cert(S.certScore); };
    $$('[data-review]', m).forEach(b => b.onclick = () => { AU.play('click'); closeModal(m); practice(b.dataset.review); });
    $$('.hmain:not([disabled])', m).forEach(b => b.onclick = () => { AU.play('click'); closeModal(m); practice(b.dataset.c); });
    $$('.star', m).forEach(b => b.onclick = () => { const c = b.dataset.s; if (S.deck.includes(c)) { if (S.deck.length <= 1) return; S.deck = S.deck.filter(x => x !== c); b.classList.remove('on'); } else { if (S.deck.length >= DECK_MAX) { b.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 300); return; } S.deck.push(c); b.classList.add('on'); } S.deckEdited = true; AU.play('click'); save(); });
  }
  async function practice(ch, po = {}) {
    const h = D.HANJA[ch]; let done; const fin = new Promise(r => { done = r; });
    if (h.readOnly) { await readQuiz(ch, { title: '읽기 연습' }); window.FAM && window.FAM.onPractice(); if (!po.noBook) openBook(); return; }
    const size = Math.round(Math.max(190, Math.min(innerWidth * 0.36, innerHeight * 0.5, 330)));
    const m = modal(`<div class="lcard"><div class="lleft"><span class="ltag">한자 연습</span><div class="padw" style="width:${size + 8}px;height:${size + 8}px"><div class="pad" id="ppad"></div><span class="wcount" id="pcount"></span></div><p class="wmsg" id="pmsg"></p></div>
<div class="lright"><p class="lhun"><span class="hz">${ch}</span>${esc(h.hun)} <b>${esc(h.eum)}</b>${D.GRADE[ch] ? `<span class="grade">${D.GRADE[ch]}</span>` : ''}</p><p class="lorg">${esc(h.origin)}</p><div class="lwords">${h.words.map(w => `<span>${esc(w)}</span>`).join('')}</div><div class="lspell"><b>주문 · ${esc(h.name)}</b><br>${esc(h.desc)}${h.cost ? ` (먹물 ${h.cost})` : ''}</div>${freeNote(ch)}
<div class="wbtns"><button class="btn sm" type="button" id="pAnim">${h.free ? '참고 획순' : '획순 보기'}</button><button class="btn red sm" type="button" id="pWrite">써 보기</button><button class="btn sm" type="button" id="pX">도감으로</button></div></div></div>`);
    const w = WR.makeWriter($('#ppad', m), ch, size, true), msg = $('#pmsg', m), cnt = $('#pcount', m), padw = $('.padw', m); let ui = null;
    let demoTimer;
    const anim1 = () => { clearTimeout(demoTimer); ui?.cancel?.(); $('.stamp', m)?.remove(); w.hideCharacter(); msg.textContent = '잘 보세요'; demoTimer = setTimeout(() => w.animateCharacter(), 200); };
    anim1(); $('#pAnim', m).onclick = () => { AU.play('click'); anim1(); };
    $('#pWrite', m).onclick = async () => { clearTimeout(demoTimer); ui?.cancel?.(); AU.play('click'); window.FAM && window.FAM.onPractice(); $('.stamp', m)?.remove(); w.hideCharacter(); msg.textContent = '따라 써 보세요!'; ui = { ok: (k, n) => { cnt.textContent = `${k}/${n}획`; if (k > 0) AU.play('stroke', k - 1); }, miss: () => { AU.play('miss'); padw.classList.remove('shk'); void padw.offsetWidth; padw.classList.add('shk'); } }; const r = await writeSession(w, ch, ui); if (r.cancel) return; const g = grade(ch, r.mistakes, r.hinted); const st = document.createElement('div'); st.className = 'stamp' + (g.gold ? ' g' : ''); st.textContent = g.t; padw.appendChild(st); AU.play(g.gold ? 'crit' : 'learn'); msg.textContent = `틀린 횟수 ${r.mistakes}번`; };
    $('#pX', m).onclick = () => { clearTimeout(demoTimer); AU.play('click'); ui?.cancel?.(); closeModal(m); if (!po.noBook) openBook(); done(); };
    return fin;
  }
  // 모의 8급 시험: 훈음 · 독음 · 한자 찾기 · 필순
  function makeTest() {
    const pool = S.learned.filter(c => D.GRADE[c] === '8급'), qs = [];
    const hq = ch => ({ ch, q: '다음 한자의 훈(뜻)과 음(소리)은?', big: ch, a: hunEum(ch), ops: choicesFor(ch, 4) });
    for (let i = 0; i < 10; i++) {
      const ch = pick(pool), h = D.HANJA[ch], type = i === 9 ? 'order' : pick(['hun', 'hun', 'read', 'find']);
      if (type === 'hun') qs.push(hq(ch));
      else if (type === 'find') qs.push({ ch, q: `‘${hunEum(ch)}’에 알맞은 한자는?`, a: ch, ops: shuffle([ch, ...shuffle(D.ORDER.filter(c => c !== ch)).slice(0, 3)]), glyph: 1 });
      else if (type === 'read') {
        const mm = pick(h.words).match(/^(.+)\((.+)\)$/);
        if (mm && /^[\u4e00-\u9fff]+$/.test(mm[2])) { const others = [...new Set(shuffle(D.ORDER.filter(c => c !== ch).flatMap(c => D.HANJA[c].words.map(x => x.replace(/\(.+\)/, '')))).filter(x => x !== mm[1] && x.length === mm[1].length))].slice(0, 3); qs.push({ ch, q: '다음 한자어를 바르게 읽은 것은?', big: mm[2], a: mm[1], ops: shuffle([mm[1], ...others]) }); } else qs.push(hq(ch));
      } else {
        const cands = pool.filter(c => !D.HANJA[c].free && !D.HANJA[c].readOnly && strokesOf(c) >= 3), c2 = cands.length ? pick(cands) : null, d = c2 && window.HANJA_STROKES[c2];
        if (!d) { qs.push(hq(ch)); continue; }
        const n = d.strokes.length, k = Math.floor(Math.random() * n);
        const svg = `<svg viewBox="0 0 1024 1024" class="ordsvg" aria-hidden="true"><g transform="translate(0,900) scale(1,-1)">${d.strokes.map((s, j) => `<path d="${s}" fill="${j === k ? '#d6302f' : '#c9bfa8'}"/>`).join('')}</g></svg>`;
        const opts = new Set([k + 1]); while (opts.size < Math.min(4, n)) opts.add(1 + Math.floor(Math.random() * n));
        qs.push({ ch: c2, q: `${c2}(${hunEum(c2)})에서 빨간 획은 몇 번째로 쓸까요?`, svg, a: (k + 1) + '번째', ops: shuffle([...opts].map(x => x + '번째')) });
      }
    }
    return qs;
  }
  async function mockTest() {
    const pool = S.learned.filter(c => D.GRADE[c] === '8급');
    if (pool.length < 6) { await ask(`<p>8급 한자를 6개 이상 배우면 모의 시험을 볼 수 있어요. 지금 ${pool.length}개!</p>`, [{ t: '알았어요', v: 1 }]); openBook(); return; }
    const qs = makeTest(); let score = 0;
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      const ok = await new Promise(res => { const m = modal(`<div class="mcard test"><p class="tnum">모의 8급 시험 · ${i + 1}/10</p><p class="tq">${esc(q.q)}</p>${q.big ? `<div class="bigglyph">${esc(q.big)}</div>` : ''}${q.svg || ''}<div class="qopts">${q.ops.map((o, j) => `<button class="btn ${q.glyph ? 'glyphbtn' : ''}" type="button" data-j="${j}">${esc(o)}</button>`).join('')}</div></div>`); $$('[data-j]', m).forEach(b => b.onclick = async () => { const right = q.ops[+b.dataset.j] === q.a; AU.play(right ? 'learn' : 'miss'); b.classList.add(right ? 'gold' : 'wrong'); if (!right) { const rb = $$('[data-j]', m).find(x => q.ops[+x.dataset.j] === q.a); rb && rb.classList.add('gold'); } $$('[data-j]', m).forEach(x => x.disabled = true); await wait(right ? 600 : 1300); closeModal(m); res(right); }); });
      if (ok) score++; else window.LeafBook.exam(S, [q]);
    }
    S.best = Math.max(S.best || 0, score); save();
    const pass = score >= 7;
    await ask(`<div class="result"><div class="big" style="color:${pass ? '#d6302f' : '#5a3a22'}">${score}/10</div><p>${pass ? '합격 점수예요! 실제 8급 시험도 50문제 중 35문제(70%) 이상 맞히면 합격이래요.' : '조금만 더! 실제 8급 시험은 50문제 중 35문제(70%) 이상 맞히면 합격이에요. 도감에서 연습해 봐요.'}</p><p class="note">최고 점수 ${S.best}/10</p></div>`, [{ t: '도감으로', v: 1, c: 'red' }]);
    openBook();
  }
  async function openPeople(tab = 'friends') {
    const ids = Object.keys(D.PEOPLE), foes = Object.keys(D.ENEMIES).filter(id=>id!=='nightShade');
    const m = modal(`<div class="mcard" role="dialog" aria-label="친구 도감"><button class="btn sm mclose" type="button" id="ppX">닫기</button><h2>친구 도감</h2>
<div class="tabs"><button class="btn sm" type="button" data-t="friends" aria-pressed="${tab === 'friends'}">만난 사람 (${S.met.length})</button><button class="btn sm" type="button" data-t="foes" aria-pressed="${tab === 'foes'}">만난 괴물 (${S.foes.length})</button></div><div class="pgrid" id="pgrid">그리는 중…</div></div>`);
    if(tab==='friends' && NIGHT.unlocked(S) && EN.mode==='explore'){
      NIGHT.invite(m,S,direct=>{closeModal(m);startNight(false,direct)});
    }
    if(tab==='friends' && EN.mode==='explore'){
      BAKERY.invite(m,S,()=>{closeModal(m);BAKERY.open()});
    }
    $('#ppX', m).onclick = () => { AU.play('click'); closeModal(m); };
    $$('[data-t]', m).forEach(b => b.onclick = () => { AU.play('click'); closeModal(m); openPeople(b.dataset.t); });
    await wait(30);
    $('#pgrid', m).innerHTML = tab === 'friends' ? ids.map(id => { const p = D.PEOPLE[id], k = S.met.includes(id) || id === 'hero'; return `<div class="pcell ${k ? '' : 'no'}"><div class="pp">${k ? `<img src="${EN.portrait(id, 'happy')}" alt="">` : '?'}</div><b>${k ? esc(id === 'hero' ? S.name : p.name) : '???'}</b><small>${k ? esc(p.tag) : '아직 못 만났어요'}</small>${k ? `<p>${esc(p.desc)}</p>` : ''}</div>`; }).join('')
      : foes.map(id => { const e = D.ENEMIES[id], k = S.foes.includes(id); return `<div class="pcell ${k ? '' : 'no'}"><div class="pp">${k ? `<img src="${EN.portrait(id, 'angry')}" alt="">` : '?'}</div><b>${k ? esc(e.name) : '???'}</b><small>${k ? `${D.EL_NAME[e.el]}(${e.el}) 속성${weakTo(e.el) ? ' · ' + weakTo(e.el) + '에 약함' : ''}` : '아직 못 만났어요'}</small></div>`; }).join('');
  }
  function openQuests() {
    const rows = PK.quests.filter(q => q.main || reqOk(q.req)).map(q => { const cur = q.steps.find(s => !S.flags[s.done] && (!s.req || reqOk(s.req))); const doneAll = q.steps.every(s => S.flags[s.done] || s.done === 'never'); return `<div class="qrow ${doneAll ? 'done' : ''}"><b>${q.main ? '이야기 · ' : ''}${esc(q.title)}</b>${q.giver ? ` <small>${esc(q.giver)}</small>` : ''}<p>${doneAll ? '완료!' : esc(cur ? cur.t : '조건을 만족하면 이어져요')}</p></div>`; }).join('');
    const m = modal(`<div class="mcard" role="dialog" aria-label="퀘스트 수첩"><button class="btn sm mclose" type="button" id="qX">닫기</button><h2>퀘스트 수첩</h2>${window.LeafBook.journal(S)}${Byways.record(S)}${rows}${window.TOWN_REQ ? window.TOWN_REQ.questRows() : ''}<p class="note">남은 글자 비석: ${steleLeft()}개 · 찢어진 일기장: ${S.diary.length}/${D.DIARY.length}쪽</p></div>`);
    window.LeafBook.bind(m);
    NIGHT.journal(m,S);
    SEJONG.journal(m,S);
    $('#qX', m).onclick = () => { AU.play('click'); closeModal(m); };
  }
  function guideHome(){
    const home=E.ents.find(e=>e.id==='home_in');
    if(!home||E.frozen||depth||EN.mode!=='explore')return;
    E.target={x:home.x,z:home.z+.65,guide:true};
  }
  $('#hDoor').onclick=()=>{
    AU.play('click');
    if(E.target?.guide){E.target=null;E.vx=E.vz=0}
    else guideHome();
  };
  function openMap() {
    if (EN.mode !== 'explore') return;
    if(S.area==='sejong')return SEJONG.atlas();
    const A = PK.areas[S.area], dpr = Math.min(2, devicePixelRatio || 1);
    const px = Math.min(2600, Math.round(Math.min(innerWidth * 0.94, 1180) * dpr * 1.7));
    const bm = EN.bigMap(A, S, px, id => nameOf(id).replace(S.name, '나'));
    const m = modal(`<div class="mcard mapcard" role="dialog" aria-label="지도"><button class="btn sm mclose" type="button" id="mX">닫기</button><h2>${esc(A.name)} 지도</h2>
      <div class="mapwrap" id="mWrap"></div>
      <div class="row maprow"><button class="btn sm gold" type="button" id="mZoom">확대해서 보기</button>${S.area !== 'gp' ? '<button class="btn red sm" type="button" id="mHome">관평동으로 돌아가기</button>' : '<button class="btn red sm" type="button" id="mDoor">우리 집 앞까지 걷기</button>'}
      <span class="note">노란 점 사람 · ? 글자 비석 · 보라 웅덩이 · 하늘색 방위석 · 검은 점 먹물 괴물 · 빨간 별 지금 할 일</span></div></div>`);
    const wrap = $('#mWrap', m), cv = bm.canvas; cv.className = 'bigmap'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', A.name + ' 지도'); wrap.appendChild(cv);
    MoonPost.attachMap(m,wrap,cv);
    let zoom = false;
    $('#mZoom', m).onclick = () => { AU.play('click'); zoom = !zoom; wrap.classList.toggle('zoom', zoom); $('#mZoom', m).textContent = zoom ? '전체 보기' : '확대해서 보기'; if (zoom) requestAnimationFrame(() => { wrap.scrollLeft = cv.clientWidth * bm.hero[0] - wrap.clientWidth / 2; wrap.scrollTop = cv.clientHeight * bm.hero[1] - wrap.clientHeight / 2; }); };
    // 손가락이나 마우스로 끌어서 움직이기
    let drag = null; wrap.addEventListener('pointerdown', e => { if (!zoom) return; drag = { x: e.clientX, y: e.clientY, l: wrap.scrollLeft, t: wrap.scrollTop }; wrap.setPointerCapture(e.pointerId); });
    wrap.addEventListener('pointermove', e => { if (!drag) return; wrap.scrollLeft = drag.l - (e.clientX - drag.x); wrap.scrollTop = drag.t - (e.clientY - drag.y); });
    ['pointerup', 'pointercancel'].forEach(ev => wrap.addEventListener(ev, () => { drag = null; }));
    $('#mX', m).onclick = () => { AU.play('click'); closeModal(m); };
    const doorBtn=$('#mDoor',m);
    if(doorBtn)doorBtn.onclick=()=>{
      AU.play('click');closeModal(m);guideHome();
    };
    const hm = $('#mHome', m); if (hm) hm.onclick = () => { AU.play('click'); closeModal(m); enterArea('gp', S.area); };
  }
  function openSettings() {
    const m = modal(`<div class="mcard" role="dialog" aria-label="설정" style="width:min(560px,100%)"><button class="btn sm mclose" type="button" id="stX">닫기</button><h2>설정</h2>
<label class="field"><span>주인공 이름</span><input type="text" id="setName" maxlength="8" value="${esc(S.name)}" autocomplete="off"></label>
<div class="field"><span>난이도</span><div class="seg">${[['easy', '쉬움', '따라 쓰기 · 힌트 많이'], ['normal', '보통', '따라 쓰기'], ['hard', '어려움', '안 보고 쓰기']].map(([v, t, s]) => `<label><input type="radio" name="sdf" id="sdf-${v}" value="${v}" ${S.diff === v ? 'checked' : ''}><span>${t}<small>${s}</small></span></label>`).join('')}</div></div>
<div class="field"><span>이동 속도</span><div class="seg" role="radiogroup" aria-label="이동 속도">
<label><input type="radio" name="travelPace" value="classic" ${S.travelPace==='classic'?'checked':''}><span>기존<small>천천히 가속해요</small></span></label>
<label><input type="radio" name="travelPace" value="quick" ${S.travelPace!=='classic'?'checked':''}><span>빠르게<small>금방 달려요</small></span></label>
</div></div>
<div class="field"><span>이야기</span><div class="seg"><label><input type="checkbox" id="sRead" ${S.autoLines!==false?'checked':''}><span>자동 넘김<small>언제든 화면을 눌러 넘길 수 있어요</small></span></label></div></div>
<div class="field"><span>소리</span><div class="seg"><label><input type="checkbox" id="sBgm" ${S.bgm ? 'checked' : ''}><span>배경 음악</span></label><label><input type="checkbox" id="sSfx" ${S.sfx ? 'checked' : ''}><span>효과음</span></label>${tts ? `<label><input type="checkbox" id="sVoice" ${S.voice ? 'checked' : ''}><span>대사 읽어 주기</span></label>` : ''}</div></div>
<div class="field"><span>붓 색 <small style="font-family:Jua;color:#8a6a3a">반짝이 잎 ${leafTotal()}개</small></span><div class="seg brushes">${BRUSHES.map(b => { const ok = leafTotal() >= b.need; return `<label${ok ? '' : ' class="lock"'}><input type="radio" name="sbr" value="${b.id}" ${(S.brush || 'ink') === b.id ? 'checked' : ''} ${ok ? '' : 'disabled'}><span><b style="color:${b.col}">筆</b> ${b.name}<small>${ok ? '사용 가능' : '잎 ' + b.need + '개'}</small></span></label>`; }).join('')}</div></div>
${window.claude && window.claude.use ? `<div class="field"><span>대화</span><div class="seg"><label><input type="checkbox" id="sAi" ${S.aiChat !== false ? 'checked' : ''}><span>Claude와 자유 대화<small>식구·동네 사람이 상황에 맞게 대답해요 (Claude 사용량을 써요)</small></span></label></div></div>` : ''}
<div class="field"><span>그래픽</span><div class="seg"><label><input type="checkbox" id="sLow" ${EN.lowGfx ? 'checked' : ''}><span>그래픽 낮춤<small>느린 태블릿용 · 그림자 끄기 (다시 불러옴)</small></span></label></div></div>
<div class="row" style="justify-content:space-between"><button class="btn sm" type="button" id="stTitle">처음 화면으로</button><button class="btn sm gold" type="button" id="stPlayers">플레이어 바꾸기</button><button class="btn red" type="button" id="stOk">확인</button></div>
<p class="note">버전 ${VERSION} · 콘텐츠 ${esc(PK.packs.join(', '))}</p></div>`);
    // 그래픽 설정으로 창을 다시 불러오는 경우에도 이동 속도를 함께 저장한다.
    const setPace = () => { S.travelPace = $('input[name=travelPace]:checked', m).value; };
    $('#sLow', m).onchange = e => { setPace(); try { localStorage.setItem('hanja-gfx', e.target.checked ? 'low' : 'high'); } catch (er) { } save(); setTimeout(() => location.reload(), 200); };
    const apply = () => { setPace(); S.autoLines=$('#sRead',m).checked; if ($('#sAi', m)) S.aiChat = $('#sAi', m).checked; const br = $('input[name=sbr]:checked', m); if (br) { S.brush = br.value; applyBrush(); } const nm = $('#setName', m).value.trim(); if (nm) S.name = nm.slice(0, 8); S.diff = ($('input[name=sdf]:checked', m) || {}).value || S.diff; S.bgm = $('#sBgm', m).checked; S.sfx = $('#sSfx', m).checked; if ($('#sVoice', m)) S.voice = $('#sVoice', m).checked; AU.setOn('bgm', S.bgm); AU.setOn('sfx', S.sfx); if (!S.voice) hush(); save(); updateQuest(); };
    $('#stX', m).onclick = () => { apply(); AU.play('click'); closeModal(m); };
    $('#stOk', m).onclick = () => { apply(); AU.play('click'); closeModal(m); };
    if(sejongTest){
      $('#stTitle',m).textContent='체험 끝내기';
      $('#stTitle',m).onclick=leaveSejongTest;
      $('#stPlayers',m).hidden=true;
      return;
    }
    $('#stTitle', m).onclick = () => { apply(); AU.play('click'); closeModal(m); save(); location.reload(); };
    $('#stPlayers', m).onclick = () => { apply(); AU.play('click'); closeModal(m); save(); try { localStorage.setItem(BASEKEY + ':players', '1'); } catch (e) { } location.reload(); };
  }
  // 오른쪽 위 메뉴: 접었다 폈다 (마지막 상태를 기억)
  const menuBtn = $('#hMenu'), menuBox = $('#hbtns');
  function setMenu(open, quiet) {
    if (open && E.heroPose === 'lie') E.onStand();
    menuBox.classList.toggle('closed', !open); menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); menuBtn.querySelector('span').textContent = open ? '닫기' : '메뉴'; if (open) menuBtn.classList.remove('has-dot'); if(!sejongTest)try { localStorage.setItem('hanja-menu', open ? '1' : '0'); } catch (e) { } if (!quiet) AU.play('click'); }
  menuBtn.onclick = () => setMenu(menuBox.classList.contains('closed'));
  try { setMenu(!sejongTest && localStorage.getItem('hanja-menu') === '1', true); } catch (e) { setMenu(false, true); }
  addEventListener('keydown', e => { if (!S.night && e.code === 'KeyQ' && EN.mode === 'explore' && !E.camLook && !depth && !e.target.closest?.('input,textarea') && ov.hidden) setMenu(menuBox.classList.contains('closed')); });
  // 새 소식 표시: 메뉴가 접혀 있으면 메뉴 단추에도 빨간 점
  function notify(id) { const b = $('#' + id); if (b) b.classList.add('has-dot'); if (menuBox.classList.contains('closed')) menuBtn.classList.add('has-dot'); }
  ['hSelf', 'hBook', 'hBag', 'hQuest', 'hPeople', 'hMap', 'hSet'].forEach(id => $('#' + id).addEventListener('click', () => $('#' + id).classList.remove('has-dot')));
  $('#hSelf').onclick = () => { AU.play('click'); PROFILE.open(); };
  $('#hBook').onclick = () => { AU.play('click'); openBook(); };
  $('#hBag').onclick = () => { AU.play('click'); window.LIFE && window.LIFE.openBag(); };
  $('#hRide').onclick = () => { window.LIFE && window.LIFE.cycleRide(); };
  window.GAME_API = { interact, startNight, get S() { return S; }, get depth() { return depth; }, PK, E, EN, AU, FX, nextLevel:need, run, say, modal, closeModal, ask, banner, save, wait, fade, enterArea, refreshArea, updateHud, updateQuest, notify, openBook, nameOf, floatText, practice: (ch) => practice(ch, { noBook: true }), fmt };
  $('#hPeople').onclick = () => { AU.play('click'); openPeople(); };
  $('#hQuest').onclick = () => { AU.play('click'); openQuests(); };
  $('#hMap').onclick = () => { AU.play('click'); openMap(); };
  $('#hSet').onclick = () => { AU.play('click'); openSettings(); };
  $('#sjAtlas').onclick = openMap;
  $('#mini').onclick = () => { AU.play('click'); openMap(); };

  // ---------- 타이틀 ----------
  function openTitle() {
    EN.setMode('cover');
    show('hud', false); show('title', true); AU.music('title'); fade(false);
    $('#bCont').hidden = !hasSave(); $('#bNew').textContent = hasSave() ? '새로 시작' : '모험 시작';
    const who = $('#tWho'); if (who) who.textContent = hasSave() ? `${slot}번 플레이어 · ${S.name}` : `${slot}번 플레이어`;
  }
  // 플레이어 고르기: 세 칸 (이어서 하기 · 새 주인공 · 지우기)
  function slotInfo(n) { const d = n === slot ? S : readSlot(n); if (!d || !(d.learned.length || Object.keys(d.flags).length)) return null; return d; }
  function openPlayers(imported = 0) {
    const cards = [1, 2, 3].map(n => { const d = slotInfo(n); const pic = d ? EN.portrait(d.gender === 'girl' ? 'heroGirl' : 'heroBoy') : '';
      return d ? `<div class="pslot${n === slot ? ' cur' : ''}"><button class="pmain" type="button" data-go="${n}"><img src="${pic}" alt=""><b>${esc(d.name)}</b><small>${d.gender === 'girl' ? '여자아이' : '남자아이'} · Lv ${d.lv} · 한자 ${d.learned.length}자</small><small>${esc((PK.areas[d.area] || {}).name || '관평동')}</small></button><button class="btn sm pdel" type="button" data-del="${n}">지우기</button></div>`
        : `<div class="pslot empty"><button class="pmain" type="button" data-new="${n}"><span class="plus">+</span><b>${n}번 자리</b><small>새 주인공 만들기</small></button></div>`; }).join('');
    const m = modal(`<div class="mcard players" role="dialog" aria-label="플레이어 고르기" style="width:min(760px,calc(100vw - 24px))"><button class="btn sm mclose" type="button" data-x>닫기</button><h2>누가 모험할까요?</h2><p class="note">플레이어마다 이름, 진행, 가방, 우리 집 꾸미기가 따로 저장돼요.</p><div class="pslots">${cards}</div></div>`);
    m.querySelector('[data-x]').onclick = () => { AU.play('click'); closeModal(m); };
    if (window.ADVENTURE_PREVIEW && !sejongTest && !drill && !nightTest && !bakeryTest) {
      const copy = document.createElement('button');
      copy.className = 'btn sm gold transfer'; copy.textContent = '기록 옮기기';
      m.querySelector('.note').replaceWith(copy);
      if (imported) m.querySelector('h2').textContent = imported + '번에 기록을 가져왔어요!';
      copy.onclick = () => {
        m.hidden = true;
        window.openSaveCopy({ modal, closeModal, keyOf, areas: PK.areas, back: () => { m.hidden = false; },
          done: async n => { closeModal(m); await useSlot(n); openTitle(); openPlayers(n); } });
      };
    }
    m.querySelectorAll('[data-go]').forEach(b => b.onclick = async () => { AU.start(); AU.play('click'); closeModal(m); const n = +b.dataset.go; if (n !== slot) { if(hasSave()) save(); await useSlot(n); } enterArea(S.area || 'gp', 'start', S.pos); });
    m.querySelectorAll('[data-new]').forEach(b => b.onclick = async () => { AU.start(); AU.play('click'); closeModal(m); if (+b.dataset.new !== slot) { save(); await useSlot(+b.dataset.new); } openTitle(); openNewForm(false); });
    m.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { const n = +b.dataset.del, d = slotInfo(n); const v = await ask(`<p><b>${esc(d.name)}</b>의 모험 기록을 지울까요? 지운 기록은 되돌릴 수 없어요.</p>`, [{ t: '그대로 두기', v: 0 }, { t: '지우기', v: 1, c: 'red' }]); if (v !== 1) return; clearTimeout(pendingWrites.get(n)); pendingWrites.delete(n); try { localStorage.removeItem(keyOf(n)); } catch (e) { } if (dbApi && userId) try { await dbApi.doc('data/users/' + userId + '/' + docOf(n)).set({ deleted: Date.now() }); } catch (e) { } if (n === slot) { S = Object.assign(fresh(), { bgm: S.bgm, sfx: S.sfx }); applyGender(); } closeModal(m); openTitle(); openPlayers(); });
  }
  function openNewForm(warn) {
    $('#newWarn').hidden = !warn; $('#newForm').hidden = false; $('#nm').value = hasSave() ? S.name : '하람';
    const gi = $(`input[name=ng][value=${S.gender === 'girl' ? 'girl' : 'boy'}]`); if (gi) gi.checked = true;
    setTimeout(() => $('#nm').focus(), 50);
  }
  $('#bNew').onclick = async () => { AU.start(); AU.play('click');
    if (hasSave()) { const e = [1, 2, 3].find(n => !slotInfo(n)); if (e) { save(); await useSlot(e); openTitle(); openNewForm(false); return; } }
    openNewForm(hasSave()); };
  $('#bPlayers').onclick = () => { AU.start(); AU.play('click'); openPlayers(); };
  $('#nfCancel').onclick = () => { AU.play('click'); $('#newForm').hidden = true; };
  $('#newForm').addEventListener('submit', e => {
    e.preventDefault(); AU.start(); AU.play('click');
    const keep = { bgm: S.bgm, sfx: S.sfx, voice: S.voice };
    S = Object.assign(fresh(), keep, { name: ($('#nm').value.trim() || '하람').slice(0, 8), diff: ($('input[name=df]:checked') || {}).value || 'easy', gender: ($('input[name=ng]:checked') || {}).value === 'girl' ? 'girl' : 'boy' });
    applyGender(); save(); $('#newForm').hidden = true; enterArea('gp', 'start');
  });
  $('#bCont').onclick = () => { AU.start(); AU.play('click'); enterArea(S.area || 'gp', 'start', S.pos); };
  addEventListener('pointerdown', () => AU.start(), { once: true });
  addEventListener('keydown', () => AU.start(), { once: true });

  // 가로 화면 안내
  let rotOk = false;
  function checkRotate() { $('#rotate').hidden = rotOk || bakeryTest || window.BAKERY?.active || !(innerHeight > innerWidth * 1.05); }
  $('#rotOk').onclick = () => { rotOk = true; checkRotate(); };
  addEventListener('resize', checkRotate);

  // ---------- 시작 ----------
  async function startNight(trial,direct=false) {
    if(S.night||depth||B)return;
    const parent=S;
    if(!trial){
      if(!['gp','home'].includes(parent.area)||E.heroPose||E.frozen||parent.otter?.follow)return;
      setMenu(false,true);save();nightBase=parent;
    }
    const record=trial?NIGHT.recall():parent.kkaebiNight;
    S=Object.assign(fresh(),NIGHT.player(record,parent,trial));
    applyGender();$('#loading').hidden=true;checkRotate();
    await NIGHT.start(trial,async()=>{
      if(trial){
        const url=new URL(location.href);url.searchParams.delete('story');url.searchParams.delete('play');url.searchParams.delete('practice');
        location.replace(url.href);return;
      }
      save();
      S=nightBase;nightBase=null;applyGender();
      await enterArea(S.area,'start',S.pos);
    },direct);
  }

  async function startDrill() {
    const {id,label,area,lv,deck,enemies,boss}=drill;
    Object.assign(S,{name:'하람',area,lv,learned:D.ORDER.slice(),deck:deck.slice(),diff:'normal'});
    if(id==='chain')S.spellbook=WORD_LINKS.practice.slice();
    Object.assign(GEAR.ensure(S).stock,{ink:1,peach:1});
    applyGender();
    E.frozen=true;
    E.area=PK.areas[area];
    $('#loading').hidden=true;
    checkRotate();
    document.title=label+' 연습 · 한자 마법 대모험';
    const nav=document.createElement('nav');
    nav.id='drillNav';
    nav.setAttribute('aria-label','전투 연습');
    nav.innerHTML='<span>연습 · 저장 안 됨</span>';
    for(const d of drills){
      const link=document.createElement('a');
      link.href=drillUrl(d.id);
      link.textContent=d.label;
      if(d===drill)link.setAttribute('aria-current','page');
      nav.appendChild(link);
    }
    const exit=document.createElement('a');
    exit.href=drillUrl();
    exit.textContent='나가기';
    nav.appendChild(exit);
    const hp=document.createElement('div');
    hp.id='drillHP';
    nav.appendChild(hp);
    document.body.appendChild(nav);
    const result=await fight({id,enemies,boss},0);
    $('#bui').hidden=true;
    $('#ehps').replaceChildren();
    const next=drills[(drills.indexOf(drill)+1)%drills.length];
    const action=await ask(`<div class="result"><div class="big">${result==='win'?'승리!':'다시 도전해 볼까?'}</div>
      <p>${label} 연습 · ${B.turn}턴 · 체력 ${Math.max(0,B.hp)}/${B.max} · 먹물 ${B.ink}/10</p>
      <p>연습 결과는 모험에 저장되지 않아요.</p></div>`,
      [{t:'한 번 더',v:id,c:'gold'},{t:next.label+' 연습',v:next.id},{t:'시작 화면',v:null}]);
    location.replace(drillUrl(action));
  }

  async function boot(hot) {
    if (!window.HANJA_STROKES) {
      try { const r = await fetch('chars.json'); window.HANJA_STROKES = await r.json(); } catch (e) { window.HANJA_STROKES = {}; }
    }
    if (D.ORDER.some(ch => !D.HANJA[ch].readOnly && !window.HANJA_STROKES[ch]?.strokes?.length)) {
      $('#loading').textContent = '획순 자료를 열지 못했어요. 한 파일로 만든 모험판이나 게임 주소를 열어 주세요.';
      return;
    }
    if(sejongTest){
      const stage=new URLSearchParams(location.search).get('stage'),final=stage==='final';
      const flags={p_done:1,'tr:intro':1,c1done:1,join_bulssi:1};
      if(final)Object.assign(flags,{sjStump:1,sjWell:1,sjBoat:1});
      Object.assign(S,{name:'하람',area:'sejong',lv:5,day:1,time:1030,diff:'normal',flags,
        party:['bulssi'],learned:[...'一大火力水心止木山土'],deck:[...'一大火力水心止木山土']});
      Object.assign(GEAR.ensure(S).stock,{ink:2,peach:2});
      applyGender();LIFE.ensure();
      document.title='세종시 체험 · 한자 마법 대모험';
      const exit=$('#hExit');
      exit.title='체험을 끝내고 처음 화면으로';exit.setAttribute('aria-label',exit.title);
      exit.querySelector('span').textContent='체험 끝';
      $('#loading').hidden=true;checkRotate();
      const spot=SEJONG.trial(stage);
      await enterArea('sejong','start',spot?.at||null);
      if(stage==='signs')SEJONG.signs();
      else if(stage==='press')SEJONG.press();
      else if(stage==='puzzles')SEJONG.puzzles();
      else if(/^puzzle[1-8]$/.test(stage))SEJONG.puzzles(Number(stage.slice(-1))-1);
      else if(stage==='city')SEJONG.atlas();
      else if(spot&&stage!=='final')interact(E.ents.find(e=>e.id===spot.id));
      if(E.exitSpot)E.exitSpot.data.label='체험 끝내기';
      return;
    }
    if (bakeryTest) { $('#loading').hidden=true; BAKERY.open(true); return; }
    if (nightTest) return startNight(true);
    if (drill) return startDrill();
    if (window.ADVENTURE_PREVIEW) {
      const button=document.createElement('button');
      button.type='button'; button.className='btn'; button.id='bDrill'; button.textContent='전투 연습';
      button.onclick=()=>location.assign(drillUrl('battle'));
      $('.tmenu').appendChild(button);
    }
    let local = null; try { local = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    const h = migrate(hot && hot.v ? hot : null), l = migrate(local);
    S = h || l || fresh(); applyGender();
    AU.setOn('bgm', S.bgm); AU.setOn('sfx', S.sfx);
    if (!window.ADVENTURE_PREVIEW) window.claude?.hot?.snapshot?.(() => { if(nightBase)return nightBase; if (EN.mode === 'explore' && E.hero) S.pos = [E.hero.position.x, E.hero.position.z]; return S; });
    $('#loading').hidden = true; checkRotate();
    let wantPlayers = false; try { wantPlayers = localStorage.getItem(BASEKEY + ':players') === '1'; localStorage.removeItem(BASEKEY + ':players'); } catch (e) { }
    if (h && hasSave() && !wantPlayers) enterArea(S.area || 'gp', 'start', S.pos); else {
      openTitle();
      // 예전 기록 이전 주소로 다시 접속해도 옮기기 창은 직접 선택할 때만 연다.
      if (wantPlayers) openPlayers();
    }
    (async () => {
      try {
        if (window.ADVENTURE_PREVIEW || !window.claude?.use) return;
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
        const id = await user.id(); if (!id) return;
        dbApi = db; userId = id; dbDoc = db.doc('data/users/' + id + '/' + docOf(slot));
        for (let n = 1; n <= SLOTS; n++) if (n !== slot) { try { const sn = await db.doc('data/users/' + id + '/' + docOf(n)).get(); const r = sn.exists ? migrate(sn.data()) : null, lo = readSlot(n); if (r && (r.saved || 0) > ((lo && lo.saved) || 0)) localStorage.setItem(keyOf(n), JSON.stringify(r)); } catch (e) { } }
        const snap = await dbDoc.get();
        if (snap.exists) { const r = migrate(snap.data()); if (r && (r.saved || 0) > (S.saved || 0) && !$('#title').hidden) { S = r; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } applyGender(); openTitle(); } }
        else if (hasSave()) save();
      } catch (e) { }
    })();
    (async () => { try { tts = await window.claude?.use?.('tts'); } catch (e) { tts = null; } })();
  }
  // 자동 시험용 창구
  window.__game = { get S() { return S; }, interact, enterArea, run, get depth() { return depth; }, PK, refreshArea, mainStep, makeTest, lesson, writePad, mockTest, openBook, practice };
  try { const hot = !window.ADVENTURE_PREVIEW && window.claude?.hot; if (hot?.ready) hot.ready(d => boot(d || {})); else boot(hot?.data ?? {}); } catch (e) { boot({}); }
}

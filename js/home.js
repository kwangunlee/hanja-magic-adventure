/* 한자 마법 대모험 — 생활 팩: 5단지 우리 집, 캐치팡팡 오락실, 낚시·곤충 채집, 탈것
   기본 팩(content.js) 위에 얹는 콘텐츠 팩. extend 로 관평동·맑은내·도깨비숲에 자리를 더한다. */
(function () {
  const T = THREE, M = window.MODELS, W = window.WORLD;
  const { mat, BOX, SBOX, CYL, CONE, SPH, put, GLOW, textTex } = M;

  // ---------- 모으는 것들 ----------
  const FISH = {
    pirami: { name: '피라미', where: ['gp', 'river'], rare: 1, cm: [8, 15], desc: '맑은 냇물에서 떼 지어 헤엄쳐요. 짝짓기 철 수컷은 몸빛이 고와져요.' },
    songsari: { name: '송사리', where: ['gp'], rare: 1, cm: [2, 4], desc: '아주 작은 물고기. 물 위쪽에서 놀기를 좋아해요.' },
    bungeo: { name: '붕어', where: ['gp', 'river'], rare: 1, cm: [10, 25], desc: '몸이 높고 등지느러미가 길어요. 잉어와 달리 입가에 수염이 없어요.' },
    mikkuraji: { name: '미꾸라지', where: ['gp'], rare: 2, cm: [10, 18], desc: '진흙 속에 숨어 살아요. 입가에 수염이 있어요.' },
    swiri: { name: '쉬리', where: ['river'], rare: 2, cm: [8, 12], desc: '아주 맑은 물에만 사는 우리나라 물고기예요.' },
    minnow: { name: '버들치', where: ['gp','river'], rare: 1, cm: [7,15], desc: '맑은 계곡의 물살이 약한 곳에서 살아요. 몸 옆에 작은 갈색 반점이 있어요.' },
    catfish: { name: '메기', where: ['gp','river'], rare: 2, cm: [22,53], desc: '넓적한 머리와 기다란 수염이 있어요. 비늘이 없고 뒷지느러미가 길어요.' },
    goldcarp: { name: '황금 잉어', where: ['gp', 'river'], rare: 3, cm: [40, 60], desc: '전설의 황금빛 잉어! 보기만 해도 행운이 온대요.' }
  };
  const BUGS = {
    whitebf: { name: '배추흰나비', rare: 1, desc: '하얀 날개에 까만 점. 배추밭과 꽃밭을 좋아해요.' },
    tigerbf: { name: '호랑나비', rare: 2, desc: '노란 바탕에 검은 줄무늬가 멋진 큰 나비예요.' },
    dragonfly: { name: '고추잠자리', rare: 1, desc: '가을이 되면 고추처럼 빨개지는 잠자리예요.' },
    ladybug: { name: '칠성무당벌레', rare: 1, desc: '빨간 등에 까만 점이 일곱 개! 진딧물을 먹어요.' },
    cicada: { name: '참매미', rare: 2, desc: '여름이면 나무에서 맴맴 울어요.' },
    beetle: { name: '장수풍뎅이', rare: 2, desc: '수컷 머리에 멋진 뿔이 있는 힘센 풍뎅이예요.' },
    stag: { name: '사슴벌레', rare: 3, desc: '사슴뿔처럼 생긴 큰 턱을 가졌어요.' },
    firefly: { name: '반딧불이', rare: 2, desc: '꽁무니에서 반짝반짝 빛이 나요. 맑은 곳에만 살아요.' }
  };
  const PLUSH = { butdol: '붓돌이 인형', bulssi: '불씨 인형', iseul: '이슬이 인형', kkaebi: '깨비 인형', bau: '바우 인형', hwiri: '휘리 인형', turtle: '느릿 할배 인형', inkblob: '먹방울 인형' };
  Object.assign(PLUSH,{peachbun:'딸기 토끼 인형',panda:'대나무 판다 인형',maple:'단풍 레서판다 인형',calico:'방울 삼색이 인형',
    snowpeng:'목도리 펭귄 인형',sprout:'새싹 개구리 인형',honeybear:'꿀꽃 곰 인형',milkseal:'보라 물범 인형'});
  Object.assign(PLUSH,{starotter:'별빛 수달이 인형',tanuki:'잎새 너구리 인형',chipmunk:'도토리 다람쥐 인형'});
  const MACHINES = {
    forest:{name:'숲속 봉제 공방',cost:2,set:['peachbun','panda','maple','calico'],col:'#64bba0'},
    polar:{name:'포근한 친구들',cost:2,set:['snowpeng','sprout','honeybear','milkseal'],col:'#729cf3'},
    m1: { name: '친구 인형 뽑기', cost: 2, set: ['butdol', 'bulssi', 'iseul', 'kkaebi'], col: '#ff5a8a' },
    m2: { name: '친구 인형 뽑기 2', cost: 2, set: ['bau', 'hwiri', 'turtle', 'butdol'], col: '#3fa8ff' },
    m3: { name: '먹방울 인형 뽑기', cost: 3, set: ['inkblob', 'butdol', 'kkaebi', 'bulssi'], col: '#9a5cff' },
    star: { name:'별빛 인형뽑기', cost:0, set:['starotter','tanuki','chipmunk'], col:'#de8928', rare:true }
  };
  // 획득한 횟수로 계산하면 이전 저장, 선물, 장식, 버리기 이후에도 뽑기권 수가 일치한다.
  const normalIds=[...new Set(Object.values(MACHINES).filter(m=>!m.rare).flatMap(m=>m.set))];
  function starPass(s){
    const total=ids=>ids.reduce((n,id)=>n+(s.caught?.['p:'+id]||0),0);
    const wins=total(normalIds), used=total(MACHINES.star.set);
    return {passes:Math.max(0,Math.floor(wins/3)-used),stars:wins%3};
  }
  const WALLS = { cream: ['크림', '#f4ecd8'], mint: ['민트', '#d8f0e4'], sky: ['하늘', '#d8e8f8'], peach: ['복숭아', '#f8dcd0'], lilac: ['라일락', '#e6dcf4'] };
  const FLOORS = { oak: ['참나무', '#d9b48a'], maple: ['단풍나무', '#e8cfa0'], walnut: ['호두나무', '#a8805a'], tile: ['하얀 타일', '#e8e4dc'] };
  // 인형을 놓을 수 있는 자리 (집 안)
  const SLOTS = { s1: ['내 방 선반 1', -12.2, -9.2, 1.05], s2: ['내 방 선반 2', -10.6, -9.2, 1.05], s3: ['내 방 선반 3', -9.0, -9.2, 1.05], s4: ['소파 옆', -9.5, 6.4, 0], s5: ['텔레비전 옆', -14.0, 0.4, 0], s6: ['동생 방', 8.0, -9.3, 0.58] };
  window.LIFE_DATA = { FISH, BUGS, PLUSH, MACHINES, WALLS, FLOORS, SLOTS, starPass };

  // ---------- 집과 오락실 소품 ----------
  const P = {};
  // 글씨 판 (캔버스 그림은 재질 캐시를 거치지 않고 바로 만든다)
  function texMesh(g, w, h, tex, pos, emis = 0) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: emis, emissiveMap: emis ? tex : null })); m.position.set(pos[0], pos[1], pos[2]); g.add(m); return m; }
  const woodTex = (() => { const cache = {}; return col => { if (cache[col]) return cache[col]; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); const base = new T.Color(col); c.fillStyle = '#' + base.getHexString(); c.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { const k = base.clone().multiplyScalar(0.9 + (i % 3) * 0.06); c.fillStyle = '#' + k.getHexString(); c.fillRect(0, i * 32, 256, 30); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, i * 32 + 30, 256, 2); c.fillRect(((i * 97) % 200) + 20, i * 32, 2, 30); } const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6, 4); return (cache[col] = t); }; })();
  P.hfloor = (o = {}) => { const g = new T.Group(); const m = new T.Mesh(new T.PlaneGeometry(o.w || 30, o.d || 20), new T.MeshStandardMaterial({ map: o.tile ? null : woodTex(o.col || '#d9b48a'), color: o.tile ? o.col : '#ffffff', roughness: 0.7 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.receiveShadow = true; g.add(m); g.userData.walk = true; return g; };
  P.hwall = (o = {}) => { const g = new T.Group(), L = o.len || 4, h = o.h || 1.35, col = o.col || '#f4ecd8'; put(g, SBOX(L, h, 0.3, col), [0, h / 2, 0]); put(g, SBOX(L + 0.02, 0.16, 0.34, '#8a6a4a'), [0, 0.08, 0]); put(g, SBOX(L + 0.04, 0.08, 0.36, '#fffaf0'), [0, h, 0]); g.userData.box = [L, 0.3]; return g; };
  P.hwindow = (o = {}) => { const g = new T.Group(); const gl = put(g, SBOX(2.2, 0.9, 0.06, '#bfe6ff', { emissive: '#bfe6ff', emissiveIntensity: 0.35 }), [0, 0.95, 0.17]); gl.userData.win = 1; put(g, SBOX(2.3, 0.08, 0.1, '#ffffff'), [0, 1.42, 0.17]); put(g, SBOX(0.06, 0.9, 0.08, '#ffffff'), [0, 0.95, 0.19]); put(g, SBOX(2.3, 0.1, 0.18, '#ffffff'), [0, 0.48, 0.2]); g.userData.walk = true; return g; };
  // 천장 전등: 밤에 켜진다 (빛의 세기는 엔진이 낮밤에 맞춰 바꾼다)
  P.hlamp = (o = {}) => { const g = new T.Group(); put(g, CYL(0.01, 0.01, 0.6, '#3a3a3a'), [0, 2.75, 0]); put(g, CONE(0.32, 0.26, o.col || '#fff2c8', null, 18), [0, 2.38, 0]);
    const bulb = new T.Mesh(new T.SphereGeometry(0.1, 12, 8), new T.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffe8a8', emissiveIntensity: 0.05 })); bulb.position.y = 2.25; bulb.userData.lampMesh = 1; g.add(bulb);
    const L = new T.PointLight('#ffd9a0', 0, o.dist || 9, 1.6); L.position.y = 2.1; L.userData.lamp = o.power || 1.3; g.add(L); g.userData.walk = true; return g; };
  P.rug = (o = {}) => { const g = new T.Group(); const m = new T.Mesh(new T.CircleGeometry(1, 40), mat(o.col || '#e88a7a', { roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.scale.set(o.w || 2.4, o.d || 1.6, 1); m.receiveShadow = true; g.add(m); const r2 = new T.Mesh(new T.RingGeometry(0.86, 0.92, 40), mat('#ffffff', { roughness: 1 })); r2.rotation.x = -Math.PI / 2; r2.position.y = 0.035; r2.scale.set(o.w || 2.4, o.d || 1.6, 1); g.add(r2); g.userData.walk = true; return g; };
  P.sofa = (o = {}) => { const g = new T.Group(), c = o.col || '#7a9ad0'; put(g, BOX(1.0, 0.42, 2.6, c), [0, 0.3, 0]); put(g, BOX(0.32, 0.6, 2.6, c), [0.38, 0.62, 0]); [-1, 1].forEach(s => put(g, BOX(1.0, 0.55, 0.28, c), [0, 0.42, s * 1.3])); [-0.6, 0.6].forEach(z => put(g, BOX(0.7, 0.14, 1.1, '#9ab4e0'), [-0.05, 0.56, z])); put(g, BOX(0.5, 0.42, 0.42, '#ffd23f'), [0.15, 0.78, -0.75], 1, [0, 0, 0.3]); g.userData.box = [1.0, 2.6]; return g; };
  P.tv = () => { const g = new T.Group(); put(g, BOX(0.6, 0.5, 2.4, '#8a6a4a'), [0, 0.25, 0]); put(g, BOX(0.08, 0.95, 1.8, '#1d1a22'), [0.05, 1.05, 0]);
    const scr = new T.Mesh(new T.BoxGeometry(0.02, 0.8, 1.6), new T.MeshStandardMaterial({ color: '#1a1a22', emissive: '#4a8ad0', emissiveIntensity: 0.05, roughness: 0.3 })); scr.position.set(0.1, 1.05, 0); g.add(scr);
    const cols = ['#4a8ad0', '#ff8a5a', '#7cc25e', '#ffd23f', '#c07aff']; let ci = 0, next = 0;
    g.userData.tvScreen = scr; g.userData.anim = t => { const on = !!g.userData.on; scr.material.emissiveIntensity = on ? 0.9 + Math.sin(t * 13) * 0.12 : 0.05; if (on && t > next) { next = t + 0.8 + Math.random() * 1.4; ci = (ci + 1) % cols.length; scr.material.emissive.set(cols[ci]); } };
    g.userData.box = [0.6, 2.4]; return g; };
  P.ctable = () => { const g = new T.Group(); put(g, CYL(0.55, 0.55, 0.08, '#c8945a', null, 32), [0, 0.42, 0]); put(g, CYL(0.08, 0.12, 0.4, '#8a6a4a'), [0, 0.2, 0]); put(g, CYL(0.12, 0.1, 0.12, '#ffffff'), [0.15, 0.52, 0.1]); put(g, SPH(0.12, '#ff7a6a'), [-0.18, 0.54, -0.1]); g.userData.r = 0.6; return g; };
  P.bed = (o = {}) => { const g = new T.Group(), w = o.w || 1.6, L = o.len || 2.4, c = o.col || '#ffd0d8'; put(g, BOX(w, 0.4, L, '#a8805a'), [0, 0.2, 0]); put(g, BOX(w - 0.1, 0.22, L - 0.2, '#ffffff'), [0, 0.5, 0.05]); put(g, BOX(w - 0.06, 0.12, L * 0.62, c), [0, 0.64, L * 0.17]); put(g, BOX(w, 0.9, 0.14, '#a8805a'), [0, 0.45, -L / 2]); (w > 1.5 ? [-0.38, 0.38] : [0]).forEach(x => put(g, BOX(0.5, 0.14, 0.34, '#f6f4ee'), [x, 0.68, -L / 2 + 0.35])); g.userData.box = [w, L]; return g; };
  P.bunk = () => { const g = new T.Group(); [0, 1.05].forEach(y => { put(g, BOX(1.2, 0.18, 2.2, '#c89a6a'), [0, 0.3 + y, 0]); put(g, BOX(1.1, 0.14, 2.0, y ? '#a8d8ff' : '#ffe08a'), [0, 0.44 + y, 0]); }); [[-0.55, -1.05], [0.55, -1.05], [-0.55, 1.05], [0.55, 1.05]].forEach(([x, z]) => put(g, BOX(0.1, 1.9, 0.1, '#a8805a'), [x, 0.95, z])); for (let i = 0; i < 4; i++) put(g, BOX(0.06, 0.06, 0.5, '#a8805a'), [0.6, 0.35 + i * 0.35, 0.75]); g.userData.box = [1.2, 2.2]; return g; };
  P.desk = () => { const g = new T.Group(); put(g, BOX(1.6, 0.08, 0.8, '#c8945a'), [0, 0.78, 0]); [[-0.72, -0.32], [0.72, -0.32], [-0.72, 0.32], [0.72, 0.32]].forEach(([x, z]) => put(g, BOX(0.08, 0.78, 0.08, '#a8805a'), [x, 0.39, z])); put(g, BOX(0.6, 0.02, 0.42, '#fffaf0'), [-0.2, 0.83, 0.05]); put(g, SPH(0.14, '#1d1714'), [0.3, 0.86, -0.1], [0.4, 0.35, 0.4]); put(g, CYL(0.02, 0.02, 0.4, '#a86f35'), [0.32, 1.0, -0.1], 1, [0.3, 0, 0]); put(g, CYL(0.05, 0.08, 0.04, '#ffd23f'), [0.6, 0.84, -0.25]); put(g, CYL(0.015, 0.015, 0.45, '#3a3a3a'), [0.6, 1.06, -0.25]); put(g, CONE(0.14, 0.16, '#ffd23f', GLOW('#fff0a0', 0.6)), [0.6, 1.3, -0.25], 1, [Math.PI, 0, 0]); g.userData.box = [1.6, 0.8]; return g; };
  P.chair = (o = {}) => { const g = new T.Group(); put(g, BOX(0.5, 0.06, 0.5, o.col || '#e88a5a'), [0, 0.46, 0]); put(g, BOX(0.5, 0.5, 0.06, o.col || '#e88a5a'), [0, 0.72, -0.22]); [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([x, z]) => put(g, BOX(0.05, 0.46, 0.05, '#a8805a'), [x, 0.23, z])); g.userData.r = 0.35; return g; };
  P.shelf = (o = {}) => { const g = new T.Group(), L = o.len || 4.6; put(g, BOX(L, 0.08, 0.5, '#c8945a'), [0, 1.0, 0]); put(g, BOX(L, 0.08, 0.5, '#c8945a'), [0, 0.45, 0]); [-L / 2 + 0.05, L / 2 - 0.05].forEach(x => put(g, BOX(0.08, 1.04, 0.5, '#a8805a'), [x, 0.52, 0])); for (let i = 0; i < 5; i++) put(g, BOX(0.12, 0.34, 0.3, ['#e8452b', '#3f8cff', '#4cc26a', '#ffd23f', '#9a6ad0'][i]), [-L / 2 + 0.4 + i * 0.16, 0.66, 0]); g.userData.box = [L, 0.5]; return g; };
  P.wardrobe = () => { const g = new T.Group(); put(g, BOX(1.8, 1.9, 0.6, '#d8b890'), [0, 0.95, 0]); put(g, BOX(0.02, 1.7, 0.02, '#8a6a4a'), [0, 0.95, 0.31]); [-0.12, 0.12].forEach(x => put(g, SPH(0.04, '#8a6a4a'), [x, 1.0, 0.32])); g.userData.box = [1.8, 0.6]; g.userData.tall = 2.2; return g; };
  P.fridge = () => { const g = new T.Group(); put(g, BOX(0.9, 2.0, 0.8, '#f4f6f8', { roughness: 0.3 }), [0, 1.0, 0]); put(g, SBOX(0.02, 0.02, 0.02, '#ffffff'), [0, 1.3, 0.41]); put(g, BOX(0.05, 0.5, 0.05, '#c8ccd6'), [0.32, 1.3, 0.42]); put(g, BOX(0.05, 0.3, 0.05, '#c8ccd6'), [0.32, 0.6, 0.42]); put(g, SBOX(0.88, 0.02, 0.02, '#c8ccd6'), [0, 0.85, 0.41]); [['#ff7a6a', -0.2, 1.6], ['#ffd23f', 0.05, 1.7], ['#7cc25e', -0.1, 1.45]].forEach(([c, x, y]) => put(g, CYL(0.05, 0.05, 0.02, c), [x, y, 0.41], 1, [Math.PI / 2, 0, 0])); g.userData.box = [0.9, 0.8]; g.userData.tall = 2.2; return g; };
  P.counter = (o = {}) => { const g = new T.Group(), L = o.len || 4; put(g, BOX(0.8, 0.9, L, '#e8e0d0'), [0, 0.45, 0]); put(g, BOX(0.86, 0.08, L + 0.06, '#8a9aa8', { roughness: 0.3 }), [0, 0.92, 0]); put(g, BOX(0.5, 0.05, 0.7, '#c8ccd6', { metalness: 0.5, roughness: 0.2 }), [0, 0.97, -L * 0.25]); put(g, CYL(0.25, 0.22, 0.18, '#3a3a3a'), [0, 1.05, L * 0.25]); put(g, CYL(0.27, 0.27, 0.03, '#2a2a2a'), [0, 1.15, L * 0.25]); g.userData.box = [0.8, L]; return g; };
  P.dtable = () => { const g = new T.Group(); put(g, BOX(1.8, 0.08, 1.1, '#c8945a'), [0, 0.78, 0]); [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]].forEach(([x, z]) => put(g, BOX(0.08, 0.78, 0.08, '#a8805a'), [x, 0.39, z])); put(g, CYL(0.2, 0.15, 0.08, '#ffffff'), [-0.4, 0.86, 0]); put(g, SPH(0.13, '#ffffff'), [-0.4, 0.94, 0], [1, 0.6, 1]); put(g, CYL(0.18, 0.13, 0.08, '#ffffff'), [0.4, 0.86, 0.1]); put(g, SPH(0.1, '#e8452b'), [0.4, 0.92, 0.1], [1, 0.4, 1]); g.userData.box = [1.8, 1.1]; return g; };
  P.plant = (o = {}) => { const g = new T.Group(); put(g, CYL(0.25, 0.2, 0.4, o.pot || '#e88a5a'), [0, 0.2, 0]); for (let i = 0; i < 6; i++) put(g, SPH(0.2, '#5aa84a'), [Math.cos(i) * 0.16, 0.6 + (i % 3) * 0.15, Math.sin(i) * 0.16], [0.7, 1.3, 0.7], [0.3 * Math.cos(i), 0, 0.3 * Math.sin(i)]); g.userData.r = 0.3; return g; };
  P.frame = (o = {}) => { const g = new T.Group(); put(g, SBOX(1.0, 0.75, 0.05, '#c8945a'), [0, 1.0, 0.17]); texMesh(g, 0.86, 0.6, textTex(o.text || '우리 가족', { w: 256, h: 160, size: 40, font: 'Jua, sans-serif', weight: 400, color: '#5a3a26', bg: '#fff6e2' }), [0, 1.0, 0.205]); g.userData.walk = true; return g; };
  P.toybox = () => { const g = new T.Group(); put(g, BOX(1.0, 0.55, 0.65, '#3fa8ff'), [0, 0.28, 0]); put(g, SPH(0.14, '#ffd23f'), [-0.2, 0.62, 0]); put(g, BOX(0.22, 0.22, 0.22, '#e8452b'), [0.18, 0.62, 0.05], 1, [0.3, 0.5, 0]); g.userData.box = [1.0, 0.65]; return g; };
  P.hdoorIn = () => {
    const g=new T.Group();
    put(g,SBOX(2.4,.04,1.2,'#854721'),[0,.03,-.36]);
    put(g,SBOX(2.24,.03,1.04,'#ffbc49'),[0,.06,-.36]);
    for(const z of [-.64,-.26])for(const k of [-1,1])
      put(g,BOX(.66,.02,.115,'#58301f'),[k*.265,.09,z],1,[0,k*.49,0]);
    g.userData.walk=true;
    return g;
  };
  // 어항: 잡은 물고기가 헤엄친다
  P.aquarium = (o = {}) => {
    const g = new T.Group(); put(g, BOX(2.6, 0.7, 0.9, '#8a6a4a'), [0, 0.35, 0]);
    const glass = new T.Mesh(new T.BoxGeometry(2.5, 1.0, 0.8), new T.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false })); glass.position.y = 1.22; g.add(glass);
    const water = new T.Mesh(new T.BoxGeometry(2.42, 0.86, 0.72), new T.MeshStandardMaterial({ color: '#5ab8e8', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false })); water.position.y = 1.17; g.add(water);
    for (let i = 0; i < 14; i++) put(g, SPH(0.07, ['#e8d8b0', '#c8b890', '#f4ecd8'][i % 3]), [-1.1 + i * 0.17, 0.78, (i % 3 - 1) * 0.2], [1, 0.6, 1]);
    [-0.9, 0.7].forEach(x => { for (let i = 0; i < 3; i++) put(g, CONE(0.06, 0.5 + i * 0.1, '#3a9a5a'), [x + i * 0.08, 1.0 + i * 0.04, -0.15], 1, [0, 0, (i - 1) * 0.2]); });
    const fish = (o.fish || []).slice(-8).map((id, i) => { const f = M.build('fish_' + id, { plain: true }); if (f.userData.blob) f.userData.blob.visible = false; f.scale.setScalar(0.75 * ((window.LIFE_DATA.FISH[id] || {}).rare === 3 ? 1.25 : 1)); g.add(f); return { f, ph: i * 1.7 + 0.3, sp: 0.5 + (i % 3) * 0.15 }; });
    g.userData.anim = t => fish.forEach(q => { const a = t * q.sp + q.ph; q.f.position.set(Math.sin(a) * 0.8, 0.88 + Math.sin(a * 1.7) * 0.14, Math.cos(a * 0.8) * 0.14); q.f.rotation.y = Math.cos(a) > 0 ? Math.PI / 2 : -Math.PI / 2; M.tick(q.f, t, true, { dt: 0.016 }); });
    g.userData.box = [2.6, 0.9]; return g;
  };
  // 곤충 채집통: 잡은 곤충이 산다
  P.bugbox = (o = {}) => {
    const g = new T.Group(); put(g, BOX(2.2, 0.6, 0.9, '#a8805a'), [0, 0.3, 0]);
    const glass = new T.Mesh(new T.BoxGeometry(2.1, 0.9, 0.8), new T.MeshStandardMaterial({ color: '#e8fff0', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false })); glass.position.y = 1.06; g.add(glass);
    put(g, BOX(2.06, 0.16, 0.76, '#6a4a2a', { roughness: 1 }), [0, 0.68, 0]); put(g, CYL(0.04, 0.05, 0.9, '#8a5a3a'), [0.3, 0.95, 0], 1, [0, 0, 1.0]); for (let i = 0; i < 5; i++) put(g, SPH(0.12, '#5aa84a'), [-0.7 + i * 0.32, 0.8, (i % 2 - 0.5) * 0.3], [1, 0.4, 1]);
    put(g, SBOX(2.14, 0.04, 0.84, '#4cc26a'), [0, 1.52, 0]);
    const bugs = (o.bugs || []).slice(-8).map((id, i) => { const b = M.build('bug_' + id, { plain: true }); if (b.userData.blob) b.userData.blob.visible = false; b.scale.setScalar(0.9); g.add(b); return { b, ph: i * 1.3, fly: !!b.userData.flap }; });
    g.userData.anim = t => bugs.forEach(q => { const a = t * 0.6 + q.ph; q.b.position.set(Math.sin(a) * 0.75, q.fly ? 0.9 + Math.sin(a * 2.3) * 0.15 : 0.77, Math.cos(a * 1.3) * 0.22); q.b.rotation.y = a + Math.PI / 2; M.tick(q.b, t, true, { dt: 0.016 }); });
    g.userData.box = [2.2, 0.9]; return g;
  };
  // 장식 인형
  P.plushie = (o = {}) => { const g = new T.Group(); if (o.base) put(g, CYL(0.32, 0.36, 0.1, '#fff6e2'), [0, 0.05, 0]); const m = TOYS.doll(o.id || 'butdol'); if (m.userData.blob) m.userData.blob.visible = false; m.scale.setScalar(o.s || 0.4); m.position.y = (o.y || 0) + (o.base ? 0.1 : 0); m.rotation.y = o.rot || 0; g.add(m); m.rotation.x = -0.15; g.userData.walk = true; return g; };
  // 오락실
  P.clawm = (o = {}) => {
    const g = new T.Group(), c = o.col || '#ff5a8a';
    put(g, BOX(1.7, 1.0, 1.5, c), [0, 0.5, 0]); put(g, SBOX(1.2, 0.3, 0.05, '#1d1a22'), [0, 0.75, 0.76]); put(g, SPH(0.08, '#ff3b3b', GLOW('#ff3b3b', 1.2)), [0.35, 1.02, 0.55]); put(g, CYL(0.025, 0.025, 0.2, '#1d1714'), [-0.3, 1.1, 0.55]); put(g, SPH(0.07, '#ffd23f'), [-0.3, 1.22, 0.55]);
    const glass = new T.Mesh(new T.BoxGeometry(1.6, 1.4, 1.4), new T.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false })); glass.position.y = 1.72; g.add(glass);
    [[-0.8, -0.7], [0.8, -0.7], [-0.8, 0.7], [0.8, 0.7]].forEach(([x, z]) => put(g, SBOX(0.06, 1.4, 0.06, c), [x, 1.72, z]));
    put(g, BOX(1.75, 0.45, 1.55, c), [0, 2.62, 0]); texMesh(g, 1.4, 0.32, textTex(o.label || '인형뽑기', { w: 256, h: 64, size: 40, font: 'Jua, sans-serif', weight: 400, color: '#ffffff', bg: c }), [0, 2.62, 0.785], 0.35);
    for (let i = 0; i < 8; i++) put(g, SPH(0.05, ['#ffd23f', '#ffffff', '#7cf0ff'][i % 3], GLOW(['#ffd23f', '#ffffff', '#7cf0ff'][i % 3], 1.5)), [-0.75 + i * 0.21, 2.88, 0.79]);
    (o.set || []).forEach((id, i) => { const m = TOYS.doll(id); m.scale.setScalar(0.34); m.position.set(i%2 ? 0.35 : -0.35, i<2 ? 1.05 : 1.29, i<2 ? 0.28 : -0.32); m.rotation.set(-0.18, i%2 ? -0.24 : 0.24, 0); g.add(m); });
    const claw = new T.Group(); claw.position.set(0.2, 2.25, 0); g.add(claw); put(claw, CYL(0.01, 0.01, 0.4, '#c8ccd6'), [0, 0.2, 0]); put(claw, SPH(0.08, '#c8ccd6', { metalness: 0.6, roughness: 0.25 }), [0, 0, 0]); [0, 2.1, 4.2].forEach(a => put(claw, CYL(0.015, 0.01, 0.22, '#c8ccd6', { metalness: 0.6 }), [Math.cos(a) * 0.08, -0.1, Math.sin(a) * 0.08], 1, [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]));
    g.userData.anim = t => { claw.position.x = Math.sin(t * 0.7 + (o.ph || 0)) * 0.5; claw.position.z = Math.cos(t * 0.5 + (o.ph || 0)) * 0.4; };
    g.userData.box = [1.7, 1.5]; g.userData.tall = 3.0; return g;
  };
  P.arcadecab = (o = {}) => { const g = new T.Group(), c = o.col || '#3fa8ff'; put(g, BOX(1.0, 1.8, 0.9, c), [0, 0.9, 0]); put(g, SBOX(0.8, 0.6, 0.04, '#1d1a22'), [0, 1.35, 0.46], 1, [-0.2, 0, 0]); put(g, SBOX(0.7, 0.5, 0.02, '#7cf0ff', { emissive: o.scr || '#7cf0ff', emissiveIntensity: 0.9 }), [0, 1.35, 0.48], 1, [-0.2, 0, 0]); put(g, BOX(0.9, 0.12, 0.4, '#1d1a22'), [0, 0.95, 0.55]); put(g, SPH(0.06, '#ff3b3b'), [-0.2, 1.04, 0.6]); put(g, SPH(0.06, '#ffd23f'), [0.15, 1.04, 0.6]); texMesh(g, 1.0, 0.25, textTex(o.label || 'GAME', { w: 256, h: 64, size: 40, font: 'Jua, sans-serif', weight: 400, color: '#ffffff', bg: c }), [0, 1.85, 0.465], 0.4); g.userData.box = [1.0, 0.9]; g.userData.tall = 2.2; return g; };
  P.neonfloor = (o = {}) => { const g = new T.Group(); const cols = ['#3a2a6a', '#2a3a6a', '#4a2a5a']; for (let x = 0; x < (o.nx || 10); x++) for (let z = 0; z < (o.nz || 7); z++) { const m = new T.Mesh(M.geo('tile2', () => new T.PlaneGeometry(1.96, 1.96)), mat(cols[(x + z) % 3], { roughness: 0.4, metalness: 0.2 })); m.rotation.x = -Math.PI / 2; m.position.set(-(o.nx || 10) + 1 + x * 2, 0.015, -(o.nz || 7) + 1 + z * 2); m.receiveShadow = true; g.add(m); } const glow = []; for (let i = 0; i < 6; i++) { const s2 = new T.Mesh(M.geo('tile2', () => new T.PlaneGeometry(1.96, 1.96)), new T.MeshBasicMaterial({ color: ['#ff5a8a', '#3fa8ff', '#ffd23f'][i % 3], transparent: true, opacity: 0.35, toneMapped: false })); s2.rotation.x = -Math.PI / 2; s2.position.set(-8 + i * 3, 0.02, -2 + (i % 2) * 4); g.add(s2); glow.push(s2); } g.userData.anim = t => glow.forEach((s2, i) => { s2.material.opacity = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(t * 3 + i)); }); g.userData.walk = true; return g; };
  P.neonsign = (o = {}) => { const g = new T.Group(); const l = W.label3d(o.text || '캐치팡팡', { wd: o.wd || 5, ht: o.ht || 1.1, bg: '#2a1a40', color: '#ffd23f' }); l.position.set(0, o.y || 2.4, 0.18); g.add(l); g.userData.walk = true; return g; };
  P.coinbox = () => { const g = new T.Group(); put(g, BOX(0.8, 1.4, 0.6, '#ffd23f'), [0, 0.7, 0]); put(g, SBOX(0.5, 0.3, 0.04, '#1d1a22'), [0, 1.05, 0.31]); put(g, CYL(0.12, 0.12, 0.04, '#e8a21a', GLOW('#ffd23f', 0.6)), [0, 1.05, 0.33], 1, [Math.PI / 2, 0, 0]); put(g, SBOX(0.4, 0.08, 0.04, '#1d1a22'), [0, 0.5, 0.31]); g.userData.box = [0.8, 0.6]; return g; };
  // 바깥: 5단지 현관, 오락실 문
  // 5단지 현관은 상가에서 내려오는 길과 산책로 사이에 있다. 문 앞 보도는 항상 비워 둔다.
  P.aptdoor = () => {
    const g=new T.Group(), wall='#ffe1aa', trim='#fff4d5', dark='#603d39', teal='#21746b';
    const box=(p,x,y,z,w,h,d,c,r)=>put(p,SBOX(w,h,d,c),[x,y,z],1,r);
    const depth=1.85;
    M.batchDollParts(g,'home-front',p=>{
      const block=(...args)=>box(p,...args);
      const leaf=(x,y,z,r,c,h)=>put(p,new T.Mesh(M.geo('homeLeaf',()=>new T.IcosahedronGeometry(1,1)),mat(c)),[x,y,z],[r,h||r,r]);
      block(0,2.52,0,7.2,5.04,3.7,wall);
      block(0,.24,0,7.26,.48,3.78,'#c48155');
      block(0,2.84,0,7.32,.16,3.88,trim);
      block(0,5,0,7.48,.25,3.96,dark);
      for(const side of [-1,1]){
        // 붉은 기와, 용마루와 처마
        for(let i=0;i<6;i++)block(0,5.84-i*.156,side*(.19+i*.36),7.75,.16,.49,i%2?'#ae3b2e':'#c64332',[side*.41,0,0]);
        block(side*3.54,2.54,1.86,.18,4.98,.17,trim);
        for(const y of [1.62,3.97]){
          const x=side*2.43;
          block(x,y,1.89,1.54,1.56,.15,dark);
          block(x,y,1.98,1.36,1.38,.08,'#56899b');
          block(x,y+.4,2.03,1.36,.54,.04,'#9ed3d9');
          for(const k of [-1,1]){
            block(x+k*.58,y-.11,2.05,.18,1.08,.071,'#ffbd60');
            block(x+k*.85,y,1.96,.23,1.47,.13,teal);
          }
          block(x,y,2.07,.073,1.4,.08,trim);
          block(x,y+.16,2.07,1.38,.07,.08,trim);
          block(x,y-.74,2.02,1.78,.12,.44,trim);
          block(x,y-.72,2.23,1.46,.31,.28,'#b45b3d');
          for(let i=0;i<7;i++){
            const u=x-.61+i*.2;
            leaf(u,y-.51,2.23,.164,i%2?'#438337':'#76aa44');
            leaf(u,y-.401,2.31,.088,i%2?'#fff5a6':'#ed4768');
          }
        }
        // 돌계단, 기둥, 전등, 베란다 난간
        block(side*1.18,1.3,2.22,.22,2.6,.24,trim);
        block(side*1.18,.29,2.22,.34,.58,.36,'#b97951');
        block(side*1.18,1.93,2.39,.29,.39,.18,'#ffce6c');
        for(const y of [1.71,2.15])block(side*1.18,y,2.39,.34,.085,.23,dark);
        block(side*.46,3.95,1.92,.84,1.69,.16,teal);
        block(side*.46,3.96,2.01,.7,1.5,.06,'#ffd986');
        block(side*.46,4.28,2.06,.7,.07,.08,trim);
        for(let i=0;i<5;i++)block(side*(.14+i*.258),3.38,2.74,.061,.69,.065,teal);
        block(side*2.5,.2,2.28,1.95,.35,.67,'#a8543b');
        for(let i=-2;i<=2;i++)leaf(side*(2.55+i*.33),.53,2.28,.32,i%2?'#347750':'#649837',i===2?.76:.29);
      }
      block(0,5.99,0,7.85,.19,.27,'#953734');
      block(0,1.26,1.9,2.25,2.54,.12,dark);
      block(0,1.21,1.98,1.97,2.3,.08,'#ffc068');
      block(0,.06,2.41,2.97,.12,1.11,'#e8c594');
      block(0,.13,2.45,1.98,.042,.84,'#bb3d32');
      block(0,2.79,2.38,2.99,.39,1.21,teal);
      block(0,3.02,2.38,3.13,.14,1.28,trim);
      block(0,3.76,2.74,2.53,.101,.11,teal);
    });
    // 현관 앞은 통행 가능한 작은 정원으로 열어 둔다.
    WAYSIDE.porch(g);
    M.batchDollParts(g,'garden',p=>{
      const rng=W.rng(5332);
      const petal=(x,y,z,r,c,h)=>put(p,new T.Mesh(M.geo('gardenPetal',()=>new T.IcosahedronGeometry(1,0)),mat(c)),[x,y,z],[r,h||r,r]);
      for(let j=0;j<8;j++){
        const z=4.52+j*.64;
        for(let i=-1;i<=1;i++){
          const x=i*.76+Math.sin(j*.79)*.19;
          put(p,CYL(.408,.43,.084,['#c9ac89','#debf93','#bc9f80'][(j+1+i)%3],null,8),[x,.027,z],[1,1,.75],[0,rng()*.31,0]);
        }
      }
      for(const side of [-1,1])for(let j=0;j<7;j++){
        const x=side*(1.87+.74*rng()),z=5.16+j*.57;
        const tint=['#ff6477','#fff4af','#ba98ff','#ffb631'][Math.floor(rng()*4)];
        for(let i=0;i<6;i++){
          const u=x+(rng()-.5)*.78,v=z+(rng()-.5)*.59;
          petal(u,.11,v,.18,i%2?'#358045':'#659d32',.12+rng()*.18);
          if(i%3)continue;
          for(let a=0;a<5;a++)petal(u+.084*Math.sin(a*1.257),.32,v+.084*Math.cos(a*1.257),.069,tint,.06);
          petal(u,.37,v,.061,'#ffac1b');
        }
      }
    }).userData.foot=true;
    const doors=[-1,1].map(side=>{
      const door=new T.Group();g.add(door);
      M.batchDollParts(door,'door'+side,p=>{
        box(p,0,1.23,2.07,.97,2.23,.085,teal);
        box(p,0,1.64,2.14,.76,1.03,.07,'#87c1c6');
        box(p,0,.56,2.13,.72,.59,.09,'#18504a');
        box(p,0,1.64,2.19,.06,1.03,.05,trim);
        box(p,-side*.32,.98,2.2,.095,.35,.11,'#ffc144');
      });
      door.position.x=side*.5;return door;
    });
    const label=W.label3d('5단지',{wd:1.75,ht:.42,size:106,color:trim,bg:teal});
    label.position.set(0,2.8,3.01);g.add(label);
    const badge=W.sprite('우리 집',{w:512,h:144,size:98,font:'Jua, sans-serif',weight:400,stroke:18,strokeColor:'#702332',color:'#fff4bf'});
    badge.position.set(0,4.58,2.83);badge.scale.set(4.13,1.16,1);badge.material.depthTest=false;badge.renderOrder=8;g.add(badge);
    const light=new T.Mesh(M.geo('entry-aura',()=>new T.RingGeometry(.89,1,44)),new T.MeshBasicMaterial({color:'#ffe56a',transparent:true,opacity:.9,depthWrite:false,toneMapped:false}));
    light.userData.keepVisible=true;light.rotation.x=-Math.PI/2;light.position.set(0,.167,2.84);g.add(light);
    const arrow=put(g,CONE(.233,.35,'#ffc533',GLOW('#ff9921',.75),4),[0,4.22,2.95],1,[Math.PI,0,0]);
    let open=0;
    g.userData.anim=(t,dt)=>{
      const h=ENGINE.E.hero.position,dist=Math.hypot(h.x-g.position.x,h.z-g.position.z-2.6);
      const near=dist<2.5&&h.z>g.position.z+depth;
      open+=((near?1:0)-open)*Math.min(1,dt*8);
      doors.forEach((m,i)=>m.position.x=(i?1:-1)*(.5+open*.79));
      light.material.opacity=.68+.28*Math.sin(t*3.8);
      light.scale.setScalar(.93+.08*Math.sin(t*2.8));
      arrow.position.y=3.85+.105*Math.sin(t*3);
      arrow.visible=!near;
      badge.visible=dist<17;
    };
    g.userData.tall=6;g.userData.box=[7.2,3.7];g.userData.walk=true;
    g.userData.entry={badge,doors,light};
    return g;
  };


  // ---------- 우리 집 (방 3개 아파트) ----------
  const wallCol = S => (WALLS[(S.home || {}).wall] || WALLS.cream)[1], floorCol = S => (FLOORS[(S.home || {}).floor] || FLOORS.oak)[1];
  const HOME_WALLS = [[0, -10, 30, 0], [-15, 0, 20, Math.PI / 2], [15, 0, 20, Math.PI / 2], [-8.1, 10, 13.8, 0], [8.1, 10, 13.8, 0], [-13.1, -3, 3.8, 0], [-5, -3, 7.6, 0], [5, -3, 7.6, 0], [13.1, -3, 3.8, 0], [-5, -6.5, 7, Math.PI / 2], [5, -6.5, 7, Math.PI / 2]];
  const home = {
    id: 'home', name: '5단지 우리 집', sub: '관평동', group: 'house', w: 30, d: 20, edge: false, leafCount: 0, noRide: true, music: 'village',
    indoor: true,
    theme: { sky: '#3a302a', fog: '#3a302a', fogNear: 80, fogFar: 160, ground: '#4a3e36', sun: 0.95, hemi: 1.05, skyLight: '#fff4e0', groundLight: '#8a6a4a', tufts: false, flowers: false, clouds: false, arena: '#e8cfa0', deco: ['plant'] },
    spawns: { start: [0, 7.2, Math.PI] },
    props: S => {
      const L = [['hfloor', 0, 0, 0, { col: floorCol(S), tile: S.home && S.home.floor === 'tile' }]];
      HOME_WALLS.forEach(([x, z, len, r]) => L.push(['hwall', x, z, r, { len, col: wallCol(S) }]));
      L.push(['hwindow', -10, -10.2, 0], ['hwindow', 0, -10.2, 0], ['hwindow', 10, -10.2, 0], ['hdoorIn', 0, 9.4, 0]);
      // 거실
      L.push(['rug', -11.5, 3.5, 0, { col: '#f2a07a', w: 2.6, d: 1.9 }], ['tv', -14.3, 3.5, 0], ['sofa', -8.6, 3.5, 0], ['ctable', -11.4, 3.5, 0], ['plant', -14.2, 8.8, 0], ['plant', -1.8, 8.9, 0, { pot: '#7a9ad0' }]);
      L.push(['aquarium', -3.4, -2.25, 0, { fish: (S.home || {}).fish || [] }], ['bugbox', 3.3, -2.25, 0, { bugs: (S.home || {}).bugs || [] }]);
      L.push(['frame', -12.5, -2.85, 0, { text: '우리 가족' }]);
      L.push(['hlamp', -7.5, 3.6, 0, { power: 1.5 }], ['hlamp', 10.5, 3.6, 0, { col: '#ffe0b0' }], ['hlamp', -10, -6.6, 0, { power: 1.0 }]);
      // 부엌
      L.push(['counter', 14.3, 3.2, 0, { len: 4.4 }], ['fridge', 14.2, -1.8, -Math.PI / 2], ['dtable', 9.8, 5.2, 0], ['chair', 9.3, 6.2, Math.PI], ['chair', 10.3, 6.2, Math.PI], ['chair', 9.3, 4.2, 0], ['chair', 10.3, 4.2, 0], ['chair', 11.3, 5.2, -Math.PI / 2, { col: '#3fa8ff' }]);
      // 내 방, 엄마 아빠 방, 동생 방
      L.push(['bed', -13.2, -7.2, 0, { w: 1.2, len: 2.2, col: '#a8d8ff' }], ['desk', -7.2, -9.2, 0], ['chair', -7.2, -8.3, Math.PI, { col: '#3fa8ff' }], ['shelf', -10.6, -9.55, 0, { len: 4.6 }]);
      L.push(['bed', 0, -7.6, 0, { w: 2.0, len: 2.4, col: '#ffd0d8' }], ['wardrobe', 3.6, -9.5, 0], ['plant', -3.8, -9.3, 0]);
      L.push(['bunk', 13.6, -7.4, 0], ['toybox', 8.0, -9.3, 0], ['rug', 10, -6, 0, { col: '#a8e07a', w: 1.6, d: 1.2 }]);
      // 장식 인형
      Object.entries((S.home || {}).slots || {}).forEach(([k, id]) => { const sl = SLOTS[k]; if (sl && id) L.push(['plushie', sl[1], sl[2], 0, { id, y: sl[3], s: sl[3] ? 0.42 : 0.55, base: !sl[3] }]); });
      return L;
    },
    npcs: [
      { id: 'mom', model: 'mom', ai: true, x: -7.2, z: 7.2, rot: 2.6, talk: [{ req: '!got_bag', s: 'mom_bag', q: 1 }, { s: 'mom_talk' }] },
      { id: 'dad', model: 'dad', ai: true, x: 12.6, z: 2.6, rot: -1.2, talk: [{ req: '!got_rod', s: 'dad_rod', q: 1 }, { s: 'dad_talk' }] },
      { id: 'sib', model: 'sib', ai: true, x: 10.6, z: -6.2, rot: 0.4, talk: [{ req: '!got_net', s: 'sib_net', q: 1 }, { s: 'sib_talk' }] },
      { id: 'baby', model: 'baby', ai: true, x: -11.4, z: 5.9, rot: 0.2, talk: [{ s: 'baby_talk' }] }
    ],
    spots: [
      { id: 'exit', type: 'exit', to: 'gp', spawn: 'home', x: 0, z: 9.0, r: 2.45, free: false, label: '밖으로 나가기' },
      { id: 'sofa', type: 'rest', x: -8.0, z: 5.4, r: 1.9, free: false, label: '소파에 앉아 쉬기' },
      { id: 'bed', type: 'sleep', x: -11.9, z: -6.4, r: 1.5, free: false, label: '침대에 누워 자기' },
      { id: 'tank', type: 'tank', x: -3.4, z: -1.2, r: 1.7, free: false, label: '어항 살펴보기' },
      { id: 'bugbox', type: 'bugbox', x: 3.3, z: -1.2, r: 1.7, free: false, label: '곤충 채집통 살펴보기' },
      { id: 'deco', type: 'deco', x: -10.6, z: -8.4, r: 1.8, free: false, label: '내 방 꾸미기' },
      { id: 'desk', type: 'desk', x: -7.2, z: -7.6, r: 1.4, free: false, label: '책상에서 한자 연습' }
    ],
    onEnter: [{ id: 'home_first', s: 'home_first' }]
  };

  // ---------- 캐치팡팡 오락실 ----------
  const AR_WALLS = [[0, -7, 20, 0], [-10, 0, 14, Math.PI / 2], [10, 0, 14, Math.PI / 2], [-5.6, 7, 8.8, 0], [5.6, 7, 8.8, 0]];
  const arcade = {
    id: 'arcade', name: '캐치팡팡 오락실', sub: '관평동 상가 거리', group: 'house', w: 20, d: 14, edge: false, leafCount: 0, noRide: true, music: 'title',
    indoor: true,
    theme: { sky: '#1a1030', fog: '#1a1030', fogNear: 60, fogFar: 140, ground: '#2a1a40', sun: 0.6, hemi: 1.1, skyLight: '#d8c8ff', groundLight: '#3a2a5a', tufts: false, flowers: false, clouds: false, arena: '#3a2a6a', deco: ['plant'] },
    spawns: { start: [0, 4.6, Math.PI] },
    props: () => {
      const L = [['neonfloor', 0, 0, 0, { nx: 10, nz: 7 }]];
      AR_WALLS.forEach(([x, z, len, r]) => L.push(['hwall', x, z, r, { len, col: '#3a2a6a', h: 1.6 }]));
      L.push(['neonsign', 0, -7.1, 0, { text: '캐치팡팡', y: 2.6 }]);
      L.push(['clawm', -5, -5.4, 0, { col: MACHINES.m1.col, label: '친구 인형', set: MACHINES.m1.set, ph: 0 }], ['clawm', -1.6, -5.4, 0, { col: MACHINES.m2.col, label: '친구 인형 2', set: MACHINES.m2.set, ph: 1.7 }], ['clawm', 1.8, -5.4, 0, { col: MACHINES.m3.col, label: '먹방울 인형', set: MACHINES.m3.set, ph: 3.1 }]);
      for(const [id,x] of [['forest',-7.9],['polar',4.25],['star',6.9]]){
        const mc=MACHINES[id];L.push(['clawm',x,-5.4,0,{col:mc.col,label:mc.name,set:mc.set,ph:1.1}]);
      }
      L.push(['arcadecab', 8.8, -5.6, 0, { col: '#ff7a3a', label: '두더지', scr: '#ffd23f' }], ['coinbox', -8.6, -1.5, Math.PI / 2], ['plant', 8.8, 5.6, 0, { pot: '#ff5a8a' }]);
      return L;
    },
    npcs: [{ id: 'owner', model: 'arcade', x: 6.0, z: 1.2, rot: -0.6, talk: [{ s: 'owner_talk' }] }],
    spots: [
      { id: 'exit', type: 'exit', to: 'gp', spawn: 'arcade', x: 0, z: 6.6, r: 1.8, free: false, label: '밖으로 나가기' },
      ...[['forest',-7.9],['polar',4.25]].map(([machine,x])=>({id:machine,type:'claw',machine,x,z:-3.9,r:1.5,free:false,label:MACHINES[machine].name+' (동전 2)'})),
      { id: 'm1', type: 'claw', machine: 'm1', x: -5, z: -3.9, r: 1.5, free: false, label: '친구 인형 뽑기 (동전 2)' },
      { id: 'm2', type: 'claw', machine: 'm2', x: -1.6, z: -3.9, r: 1.5, free: false, label: '친구 인형 뽑기 2 (동전 2)' },
      { id: 'm3', type: 'claw', machine: 'm3', x: 1.8, z: -3.9, r: 1.5, free: false, label: '먹방울 인형 뽑기 (동전 3)' },
      { id: 'star', type: 'claw', machine: 'star', x: 6.9, z: -3.9, r: 1.5, free: false, label: '★ 별빛 인형뽑기' }
    ],
    onEnter: [{ id: 'arcade_first', s: 'arcade_first' }]
  };

  // ---------- 관평동·글월나라에 더하기 ----------
  const dry = S => S.flags.c1done && !S.flags.c2done;
  const inR = (b, r) => b[1] > r[0] && b[1] < r[2] && b[2] > r[1] && b[2] < r[3];
  const ARCADE_RECT = [46.5, -14, 56.5, -4.4];
  const ROAM = { baker: 1.6, grandma: 1.2, guard: 4, coach: 5, scientist: 2, kong: 2.5, kid1: 4, elder: 1, smith: 1.5 };
  const roamer = list => (list || []).map(n => ROAM[n.id] ? Object.assign({}, n, { roam: ROAM[n.id] }) : n);
  const extend = {
    fire: { $npcs: roamer },
    gp: {
      $npcs: roamer,
      spawns: { home: [36.5, 21.6, 0], arcade: [51, -3.6, 0] },
      $blocks: list => (list || []).filter(b => !inR(b, ARCADE_RECT)),
      props: S => [['aptdoor', 36.5, 16, 0], ['shop', 51.5, -8.7, 0, { id: 'arcade', sign: '캐치팡팡', signCol: '#7a4ad0', awning: '#ff5a8a', col: '#f4e8ff' }]],
      spots: S => [
        { id: 'home_in', type: 'enter', to: 'home', x: 36.5, z: 18.6, r: 2.45, free: false, label: '우리 집에 들어가기', home: 1 },
        { id: 'arcade_in', type: 'enter', to: 'arcade', x: 51.5, z: -5.0, r: 1.9, free: false, label: '캐치팡팡 오락실에 들어가기' },
        ...(dry(S) ? [] : [
          { id: 'fish_g1', type: 'fish', place: 'gp', x: 95.6, z: 0.5, wx: 99.3, wz: 0, label: '관평천에서 낚시하기' },
          { id: 'fish_g2', type: 'fish', place: 'gp', x: 86.2, z: 41.0, wx: 90.0, wz: 42.4, label: '관평천에서 낚시하기' },
          { id: 'fish_g3', type: 'fish', place: 'gp', x: 81.0, z: -38.0, wx: 84.7, wz: -38.2, label: '관평천에서 낚시하기' }])
      ],
      bugs: S => [
        { x: 60, z: -48, r: 10, n: 4, set: [['whitebf', 3], ['tigerbf', 1], ['ladybug', 2], ['dragonfly', 1.5]] },
        { x: 34.8, z: 14.5, r: 6, n: 2, set: [['whitebf', 2], ['ladybug', 2]] },
        { x: 92, z: 18, r: 8, n: 2, set: [['dragonfly', 3], ['whitebf', 1]] },
        { x: -88, z: -14, r: 9, n: 3, set: [['cicada', 2], ['beetle', 2], ['tigerbf', 1], ['stag', 0.6]] }
      ],
      rides: [{ id: 'skate', x: 34.5, z: -1.2, req: 'p_done' }, { id: 'kick', x: -44, z: 38.5, req: 'p_done' }, { id: 'bike', x: -50, z: 21.5, req: 'p_done' }]
    },
    river: {
      spots: S => S.flags.c2done ? [{ id: 'fish_r1', type: 'fish', place: 'river', x: -30, z: 2.2, wx: -30, wz: -3.4, label: '맑은내에서 낚시하기' }, { id: 'fish_r2', type: 'fish', place: 'river', x: 22, z: 1.8, wx: 22, wz: -4.2, label: '맑은내에서 낚시하기' }] : [],
      bugs: S => S.flags.c2done ? [{ x: 0, z: 6, r: 14, n: 3, set: [['dragonfly', 3], ['whitebf', 1]] }] : []
    },
    forest: {
      bugs: S => [{ x: -10, z: 0, r: 20, n: 4, set: [['beetle', 2], ['stag', 1], ['cicada', 2], ['tigerbf', 1]] }, ...(S.flags.c3done ? [{ x: 20, z: 0, r: 16, n: 3, set: [['firefly', 3], ['stag', 0.5]] }] : [])]
    }
  };

  // ---------- 대사 ----------
  const SC = {
    home_first: [
      ['narr', '5단지 우리 집. 현관문을 열자 맛있는 냄새가 솔솔 났어요.'],
      ['say', 'mom', '{N아}! 밖에 먹물 비가 내린다길래 얼마나 걱정했는지 몰라!', 'surprised'],
      ['say', 'butdol', '안녕하세요! 저는 천 년 묵은 신비한 붓, 붓돌이예요!', 'happy'],
      ['say', 'baby', '우와! 붓이 말을 해!', 'happy'],
      ['say', 'sib', '진짜? 진짜 말하는 붓이야?! 나도 한 번만 만져 볼래!', 'surprised'],
      ['say', 'dad', '허허, 신기한 친구를 데려왔구나. 우리 집 식구들한테 인사부터 하렴.', 'happy'],
      ['flag', 'home_visit']
    ],
    mom_bag: [
      ['say', 'mom', '이건 엄마가 쓰던 튼튼한 가방이야. 동네에서 찾은 것들을 넣어 다니렴.', 'happy'],
      ['flag', 'got_bag'], ['life', 'gotItem', '가방을'],
      ['say', 'mom', '돌아다니다 지치면 언제든 집에 와서 소파에서 쉬어. 쉬고 나면 기운이 불끈 날 거야.'],
      ['say', 'butdol', '가방은 화면 오른쪽 위 메뉴에 있어. 가방이 꽉 차면 집에 두고 오면 돼!']
    ],
    mom_talk: [['life', 'talk', 'mom']],
    dad_rod: [
      ['say', 'dad', '오, 우리 모험가 왔구나! 이건 아빠가 어릴 때 쓰던 낚싯대란다.', 'happy'],
      ['flag', 'got_rod'], ['life', 'gotItem', '낚싯대를'],
      ['say', 'dad', '관평천 물가에서 물결이 동글동글 퍼지는 곳을 찾아 봐. 느낌표가 뜨면 꾹 누르고, 줄이 빨개지면 잠시 손을 떼렴.'],
      ['say', 'dad', '잡은 물고기는 거실 어항에 넣어 주마. 어항이 텅 비어서 쓸쓸하거든.']
    ],
    dad_talk: [['life', 'talk', 'dad']],
    sib_net: [
      ['say', 'sib', '이거 내 잠자리채인데… 특별히 빌려줄게!', 'happy'],
      ['flag', 'got_net'], ['life', 'gotItem', '잠자리채를'],
      ['say', 'sib', '대신 곤충 잡으면 꼭 보여 줘야 해! 공원에 나비가 많대. 도깨비숲에는 반짝이는 벌레도 있대!']
    ],
    sib_talk: [['life', 'talk', 'sib']],
    baby_talk: [['life', 'talk', 'baby']],
    arcade_first: [
      ['flag', 'arcade_visit'],
      ['say', 'owner', '어서 와! 여기는 캐치팡팡 오락실이야. 인형뽑기 성공하면 동전 두 개, 먹방울 기계는 세 개야!', 'happy'],
      ['say', 'owner', '손잡이나 화면을 끌어서 집게를 옮겨 봐. 위에서 보면 앞뒤 거리도 보여. 실패하면 동전은 그대로야!'],
      ['say', 'butdol', '인형을 세 번 뽑으면 오른쪽 금빛 기계에서 희귀 인형에 도전할 수 있대!', 'happy']
    ],
    owner_talk: [['say', 'owner', '{ownerline}']]
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const lines = {
    momline: S => S.energy < 60 ? '얼굴이 피곤해 보이네. 소파에서 좀 쉬었다 가렴.' : S.flags.done ? `우리 ${S.name} 덕분에 동네가 다 밝아졌대. 엄마는 네가 정말 자랑스러워.` : S.flags.c4done ? '요즘 동네 간판 글씨가 하나씩 돌아온대. 혹시 너희가 한 일이니?' : S.flags.c2done ? '관평천에 물이 다시 흐른대! 동네 사람들이 다들 좋아하더라.' : S.flags.c1done ? '빵집 화덕에 불이 다시 붙었대. 이따 빵 사 올까?' : pick(['다치지 말고 조심히 다녀오렴.', '배고프면 언제든 들어와.', '붓돌이도 밥을 먹니?']),
    dadline: S => { const n = ((S.home || {}).fish || []).length; return !S.flags.caught_fish ? '느낌표가 뜨면 꾹 눌러 봐. 줄이 팽팽해지면 잠깐 놓아 줘.' : n === 0 ? '물고기를 잡았구나! 거실 어항 앞에서 넣어 주렴.' : n < 4 ? `어항에 물고기가 ${n}마리! 조금 더 북적북적하면 좋겠다.` : `어항에 물고기가 ${n}마리나 있네. 아빠 어릴 때보다 낚시를 더 잘하는구나!`; },
    babyline: S => pick(['까꿍!', '붓돌이 또 말해 봐!', '아빠, 물고기!', '나도 갈래, 나도!', '헤헤, 인형 좋아!', S.name + ' 최고!']),
    ownerline: S => starPass(S).passes ? '별빛권이 '+starPass(S).passes+'장 있어! 오른쪽 금빛 기계에서 수달이, 너구리, 다람쥐를 뽑아 봐.' : (S.coins || 0) < 2 ? '동전이 모자라는구나. 반짝이 잎을 모으거나 먹물 괴물을 물리치고 와!' : pick(['위에서 보면 집게랑 인형의 중심을 맞추기 좋아.', '먹방울 인형은 동전 세 개지만 엄청 귀엽단다.', '오늘 운이 좋아 보이는데?'])
  };

  // ---------- 곁가지 이야기 ----------
  const quests = [
    { id: 'home', title: '우리 집', giver: '엄마', req: 'p_done', steps: [{ t: '5단지 우리 집에 가 보자', done: 'home_visit', at: { gp: [36.5, 18.6] } }, { t: '엄마께 인사드리자', done: 'got_bag', at: { home: [-7.2, 7.2] } }, { t: '부엌의 아빠께 인사드리자', done: 'got_rod', at: { home: [12.6, 2.6] } }, { t: '동생 방에 가 보자', done: 'got_net', at: { home: [10.6, -6.2] } }] },
    { id: 'fishing', title: '관평천 낚시', giver: '아빠', req: 'got_rod', steps: [{ t: '관평천 물가에서 물고기를 낚자', done: 'caught_fish', at: { gp: [95.6, 0.5] } }, { t: '잡은 물고기를 집 어항에 넣자', done: 'tank_fish', at: { home: [-3.4, -1.2] } }] },
    { id: 'bugs', title: '곤충 채집', giver: '동생', req: 'got_net', steps: [{ t: '공원에서 곤충을 잡자', done: 'caught_bug', at: { gp: [60, -48] } }, { t: '동생에게 곤충을 보여 주자', done: 'show_bug', at: { home: [10.6, -6.2] } }] },
    { id: 'arcade', title: '캐치팡팡 오락실', giver: '붓돌이', req: 'got_bag', steps: [{ t: '상가 거리 끝 오락실에 가 보자', done: 'arcade_visit', at: { gp: [51.5, -5.0] } }, { t: '인형뽑기에 성공하자', done: 'won_plush', at: { arcade: [-5, -3.9] } }, { t: '뽑은 인형으로 내 방을 꾸미자', done: 'deco_done', at: { home: [-10.6, -8.4] } }] },
    { id: 'rides', title: '동네 탈것', giver: '붓돌이', req: 'p_done', steps: [{ t: '상가 거리에서 스케이트보드를 찾자', done: 'ride_skate', at: { gp: [34.5, -1.2] } }, { t: '놀이터에서 씽씽카를 찾자', done: 'ride_kick', at: { gp: [-44, 38.5] } }, { t: '아파트 주차장에서 자전거를 찾자', done: 'ride_bike', at: { gp: [-50, 21.5] } }] }
  ];
  const names = { mom: ['엄마'], dad: ['아빠'], sib: ['동생'], baby: ['막내'], owner: ['오락실 사장님', 'arcade'] };

  window.GAME_PACKS = window.GAME_PACKS || [];
  window.GAME_PACKS.push({ id: 'life', version: 1, areas: { home, arcade }, extend, scripts: SC, lines, quests, names, props: P });
})();

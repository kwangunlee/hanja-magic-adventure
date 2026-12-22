/* 한자 마법 대모험 2 — 기본 콘텐츠 팩 (관평동 + 글월나라 여섯 지역)
   ─ 확장(패치) 방법 ─
   새 지역·퀘스트·대사는 이 파일과 같은 모양의 파일을 하나 더 만들어 GAME_PACKS.push({...})로 등록하면 된다.
   · areas: 지역 id → 지역 데이터 (portals의 to로 서로 연결)
   · scripts: 대사·사건 id → 단계 목록
   · quests: 퀘스트 목록 (main: 1 이면 줄거리)
   · interludes: 막간극
   저장은 모두 id(깃발 flags, 배운 한자, 친구)로 하므로 새 팩을 더해도 기존 저장이 그대로 이어진다. */
(function () {
  const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const done = S => ['c1done', 'c2done', 'c3done', 'c4done', 'c5done', 'c6done'].filter(f => S.flags[f]).length;
  const P = ['butdol'];

  // ---------- 분위기(테마) ----------
  const TH = {
    town: S => { const k = S.flags.p_rain && !S.flags.p_done ? 0 : Math.min(1, 0.35 + done(S) * 0.13); return { sky: mix('#4e5062', '#9fd8ff', k), fog: mix('#4e5062', '#d8ecff', k), ground: mix('#6f7f5a', '#8cc46a', k), sun: 0.6 + k * 0.75, hemi: 0.55 + k * 0.3, fogNear: 60, fogFar: 160, arena: '#d6ceb6', deco: ['tree', 'lamp', 'bush'], edgeTree: 'tree' }; },
    fire: S => S.flags.c1done ? { sky: '#ffb27a', fog: '#ffc89a', ground: '#9a6a52', sunCol: '#ffd0a0', sun: 1.3, edgeTree: 'pine', edgeCol: '#5a7a4a', arena: '#b88a6a', deco: ['rock', 'pine', 'anvil'] } : { sky: '#9aa6b6', fog: '#b8bec8', ground: '#7d7068', sun: 0.9, hemi: 0.7, edgeTree: 'deadtree', arena: '#8a7a70', deco: ['rock', 'deadtree', 'anvil'] },
    river: S => S.flags.c2done ? { sky: '#9fd8ff', fog: '#d8f0ff', ground: '#8cc46a', edgeTree: 'tree', arena: '#d9cfa8', deco: ['reeds', 'tree', 'rock'] } : { sky: '#c9d8e0', fog: '#e8e0c8', ground: '#b8b070', sun: 1.4, edgeTree: 'deadtree', arena: '#cfae7e', deco: ['reeds', 'deadtree', 'rock'] },
    forest: S => S.flags.c3done ? { sky: '#8ccfb0', fog: '#bfe6cc', ground: '#5f9c45', edgeTree: 'pine', edgeCol: '#3f7a4a', arena: '#7a6a4a', deco: ['pine', 'mushroom', 'bush'] } : { sky: '#1e3a40', fog: '#1e3a40', ground: '#2e5040', sun: 0.55, hemi: 0.5, fogNear: 22, fogFar: 70, edgeTree: 'pine', edgeCol: '#24443a', arena: '#3a4a3a', deco: ['pine', 'mushroom', 'wisp'] },
    mountain: S => ({ sky: '#c4dcee', fog: '#e6eef4', ground: S.flags.c4done ? '#8faa6a' : '#8f8a7a', edgeTree: 'pine', arena: '#a89a86', deco: ['rock', 'pine', 'stack'] }),
    sky: S => S.flags.c5done ? { tuftKind: 'puff', sky: '#6ab8ff', fog: '#e8f4ff', ground: '#f4f8ff', sun: 1.3, edgeTree: 'cloud', arena: '#e4ecf8', deco: ['cloud', 'island'] } : { tuftKind: 'puff', sky: '#4e5268', fog: '#5e6278', ground: '#c8cdd8', sun: 0.7, hemi: 0.55, edgeTree: 'cloud', edgeCol: '#7a7e92', arena: '#a8adbc', deco: ['cloud'], decoCol: '#6a6e82' },
    castle: S => S.flags.c6done ? { sky: '#ffe4b0', fog: '#fff0d0', ground: '#d9b878', sunCol: '#fff2c8', edgeTree: 'pillar', arena: '#e8d29a', deco: ['pillar'] } : { sky: '#1a1220', fog: '#2a1620', ground: '#26202e', sun: 0.55, sunCol: '#ff9a8a', hemi: 0.45, fogNear: 25, fogFar: 80, edgeTree: 'pillar', arena: '#3a1a24', deco: ['pillar', 'rock'] },
    throne: () => ({ sky: '#140e18', fog: '#1e1420', ground: '#221a28', sun: 0.6, sunCol: '#ff8a7a', hemi: 0.45, arena: '#3a1a24', deco: ['pillar'], backdrop: [['castle', 0, -26, 1]] })
  };

  // ---------- 관평동 (중심 지역) ----------
  const SHOPS = [['bakery', 6, '빵집', '#e8952b', '#d0573f'], ['stationery', 13, '문방구', '#3f8cff', '#2a6ad0'], ['mart', 20, '편의점', '#4cc26a', '#3a9a5a'], ['snack', 27, '분식집', '#ff7ab8', '#d9466f'], ['flower', 34, '꽃집', '#9a6ad0', '#7a4ab0']];
  const GPM = window.GP_MAP;   // 실제 관평동 지도 (tools/gen_gpmap.py)
  const gp = {
    id: 'gp', name: '관평동', group: 'home', w: GPM.w, d: GPM.d, theme: TH.town, music: 'village', north: [-0.454, -0.891],
    spawns: { start: [41, -3.2, Math.PI], fire: [13.5, -11.2], river: [91.5, 8], forest: [56, -44], mountain: [-94, -23], sky: [15, -45], castle: [61, -35], ending: [61, -36] },
    roads: GPM.roads, paths: GPM.paths, bridges: GPM.bridges, ponds: GPM.ponds, blocks: GPM.blocks,
    water: S => GPM.water.map(w => Object.assign({}, w, { col: S.flags.c1done && !S.flags.c2done ? '#b8a072' : '#4aa8e0', bank: '#6f9a55' })),
    ground: S => GPM.ground.map(g => g.kind === 'park' && S.flags.c2done && !S.flags.c3done ? Object.assign({}, g, { col: '#a8a86a' }) : g),
    // 게임 장소는 실제 자리에: 상가 거리 = 큰길 북쪽 상가 골목, 관평초·행정복지센터 = 실제 위치,
    // 아파트 = 8단지·10단지·3단지, 공원 = 동화울수변공원, 테크노밸리 = 북쪽 연구단지, 뒷산 = 서쪽 숲
    zones: S => [
      { x: -49.5, z: 24.4, w: 25, d: 4.8, col: '#9a9ca4' }, { x: -49.5, z: 40, w: 22, d: 9.6, col: '#e8d29a' },
      { x: -19.5, z: 18, w: 17, d: 12, col: '#d8b98a' }, { x: -1.4, z: 35, w: 8, d: 7, col: '#d9d2c2' }
    ],
    paths: GPM.paths.concat([{ pts: [[-80, -8], [-86, -12], [-92, -18], [-97, -26]], w: 2, col: '#c9b48a' }]),
    props: S => {
      const erased = S.flags.p_rain && !S.flags.eraser_done, dead = S.flags.c2done && !S.flags.c3done;
      const L = [];
      SHOPS.forEach(([id, x, sign, col, aw]) => L.push(['shop', x + 4, -8.7, 0, { id, sign, signCol: col, awning: aw, erased }]));
      L.push(['shop', 44.5, -8.7, 0, { id: 'academy', sign: '서예 학원', signCol: '#2b1d16', awning: '#2b1d16', h: 6.5, erased, col: '#f4ecd8' }]);
      [[-57.15, 30.4, '801동', 10], [-44.4, 30.4, '802동', 9], [-57.15, 49.6, '803동', 9], [-44.4, 49.6, '804동', 10], [48, 27, '1001동', 9], [63, 27, '1002동', 10], [48, 45, '1003동', 10], [63, 45, '1004동', 8], [-20, 71, '301동', 9], [0, 71, '302동', 10]].forEach(([x, z, l, f]) => L.push(['apt', x, z, 0, { label: l, floors: f, w: 10 }]));
      L.push(['school', -24, 5, 0, { label: '관평초등학교' }]);
      L.push(['center', -1.4, 26, 0, { w: 8 }]);
      L.push(['lab', 33, -51, 0, { label: '연구소 1동' }], ['lab', 50, -51, 0, { label: '연구소 2동' }], ['lab', -24, -51, 0, { label: '테크노밸리', w: 12, h: 10 }]);
      L.push(['tower', 15, -54, 0, { windy: !!S.flags.c5done }]);
      L.push(['slide', -52.9, 40], ['swing', -44.4, 40], ['sandbox', -48.65, 44], ['windmill', -40.15, 43.2], ['bench', -54.6, 44.8], ['bench', 63, -36], ['bench', 66, -55]);
      [[-59.5, 24.8], [-54.4, 24.8], [-44.2, 24.8], [-40.8, 24.8]].forEach(([x, z], i) => L.push(['car', x, z, Math.PI / 2, { col: ['#e8452b', '#3f8cff', '#f2f2f2', '#2a2a32'][i] }]));
      [13.5, 20.5, 27.5, 34.5].forEach(x => L.push(['lamp', x, -5.6]));
      L.push(['lamp', -6, 31], ['lamp', 3.2, 31], ['lamp', -12, 7], ['lamp', -35, 7], ['lamp', 56, -42], ['lamp', 66, -40], ['lamp', -60, 36], ['lamp', -38, 46]);
      L.push(['sign', 82, -5, 0, { text: '관평천 →' }], ['sign', 6, -5, 0, { text: '상가 거리' }], ['sign', 55, -27, 0, { text: '동화울수변공원' }], ['sign', 7.5, -39.8, 0, { text: '테크노밸리 ↑' }], ['sign', -82, -8, 0, { text: '뒷산 등산로' }]);
      // 가족 정원 울타리 (小로 작아져서 들어간다)
      L.push(['fence', -63.1, 45.6, Math.PI / 2, { len: 14.4 }], ['fence', -65.3, 33.3, 0, { len: 4.8 }], ['fence', -65.3, 53.1, 0, { len: 4.8 }], ['fence', -67.6, 43.2, Math.PI / 2, { len: 19.8 }]);
      // 학교 꽃밭 (門으로 연다)
      L.push(['fence', -31, 29.5, 0, { len: 6 }], ['fence', -34, 26.5, Math.PI / 2, { len: 6 }], ['fence', -28, 26.5, Math.PI / 2, { len: 6 }]);
      // 공원 구석 (火로 가시덤불을 태운다)
      L.push(['fence', 63, -63, 0, { len: 6 }], ['fence', 60, -60.5, Math.PI / 2, { len: 5 }], ['fence', 66, -60.5, Math.PI / 2, { len: 5 }]);
      L.push(['sprout', 61, -46, 0, { size: 1 + done(S) * 0.25, glow: !!S.flags.mid_done, glyphs: ['火', '水', '木', '山', '土', '金', '風', '雷', '光'].filter((c, i) => S.flags[['c1done', 'c2done', 'c3done', 'c4done', 'c4done', 'c4done', 'c5done', 'c5done', 'c6done'][i]]) }]);
      L.push(['flowers', -19, 10.3, 0, { w: 4, seed: 2 }], ['flowers', -1.4, 40, 0, { w: 5, seed: 5 }]);
      if (dead) L.push(['deadtree', 66, -53], ['deadtree', 57, -38]);
      return L;
    },
    scatter: [
      { type: 'tree', pts: GPM.trees.filter(t => t[0] === 'tree').map(t => [t[1], t[2], t[3]]), seed: 3 },
      { type: 'pine', pts: GPM.trees.filter(t => t[0] === 'pine').map(t => [t[1], t[2], t[3]]), seed: 5 }
    ],
    npcs: [
      { id: 'elder', x: 44.5, z: -4.3, rot: 0, talk: [{ req: '!p_done', s: 'elder_wait' }, { req: ['c4done', '!dirs_q'], s: 'elder_dirs', q: 1 }, { req: '!teach_kyo', s: 'elder_kyo', q: 1 }, { s: 'elder_hint' }] },
      { id: 'kong', x: -49.3, z: 37.6, rot: 0.4, req: 'p_done', talk: [{ req: '!kong_t', s: 'kong_q', q: 1 }, { req: '!q_kong', s: 'kong_wait' }, { s: 'kong_after' }] },
      { id: 'grandma', model: 'grandma', x: 17, z: -4.7, rot: 0, req: 'p_done', talk: [{ req: '!q_gm1', s: 'gm_1', q: 1 }, { req: ['c1done', '!q_gm2'], s: 'gm_2', q: 1 }, { req: '!q_gm2', s: 'gm_wait' }, { s: 'gm_after' }] },
      { id: 'baker', model: 'baker', x: 10, z: -4.7, rot: 0, req: 'p_done', talk: [{ req: '!sprout1', s: 'baker_0' }, { req: '!portal_fire', s: 'baker_1', q: 1 }, { req: '!c1done', s: 'baker_2' }, { s: 'baker_3' }] },
      { id: 'guard', model: 'guard', x: -36.3, z: 26.4, rot: -0.6, req: 'p_done', talk: [{ req: '!q_guard1', s: 'guard_1', q: 1 }, { req: '!q_guard', s: 'guard_2' }, { s: 'guard_after' }] },
      { id: 'coach', model: 'coach', x: -18, z: 15, rot: 0, req: 'p_done', talk: [{ req: '!c1done', s: 'coach_wait' }, { req: '!coach_t', s: 'coach_q', q: 1 }, { req: '!q_coach', s: 'coach_wait2' }, { s: 'coach_after' }] },
      { id: 'scientist', model: 'scientist', x: 9, z: -47, rot: 0, req: 'p_done', talk: [{ req: '!eraser_done', s: 'sci_wait' }, { req: '!q_sci', s: 'sci_q', q: 1 }, { s: 'sci_after' }] },
      { id: 'kid1', model: S => 'kid', x: 64, z: -34, rot: 0.3, req: 'p_done', talk: [{ s: 'kid_park' }] }
    ],
    steles: [
      { ch: '人', x: -38.45, z: 36, lore: '아파트 입구 비석에 새겨진 글자. “사람이 모여 사는 곳.”' },
      { ch: '兄', x: -55.45, z: 36.4, lore: '놀이터 비석. “형은 동생 손을 잡고.”' }, { ch: '弟', x: -41.85, z: 36.4, lore: '놀이터 비석. “동생은 형을 따라.”' },
      { ch: '父', x: -65.4, z: 38.4 }, { ch: '母', x: -65.4, z: 43.2 }, { ch: '女', x: -65.4, z: 48 },
      { ch: '學', x: -13, z: 10.5, lore: '학교 정문 옆 비석. “배움은 즐거움.”' }, { ch: '校', x: -34, z: 10.5 }, { ch: '室', x: -29, z: 10.5 },
      { ch: '年', x: -31, z: 26.8, lore: '꽃밭 비석. “한 해 한 해 자라는 꽃처럼.”' },
      { ch: '日', x: 66, z: -31, lore: '해시계 옆 비석.' }, { ch: '月', x: 67, z: -45, lore: '연못가 비석. 밤마다 달이 비친대요.' }, { ch: '白', x: 63, z: -61, lore: '공원 구석 비석. 하얀 백로가 쉬어 가는 곳.' },
      { ch: '國', x: -4.8, z: 36, lore: '행정복지센터 마당 비석.' }, { ch: '民', x: -1.4, z: 37.3 }, { ch: '韓', x: 2, z: 36 }
    ],
    // 방위석은 실제 방위에: 지도를 27° 돌렸기 때문에 북쪽은 화면 왼쪽 위
    dirs: [{ ch: '東', x: 104, z: -53, col: '#3fae5a' }, { ch: '西', x: -104, z: 53, col: '#e8e8e8' }, { ch: '南', x: 38.7, z: 76, col: '#e8452b' }, { ch: '北', x: -38.7, z: -76, col: '#3a3a5a' }],
    obstacles: [
      { id: 'gp_hole', kind: 'hole', need: '小', x: -63.1, z: 36.4, rot: Math.PI / 2, hint: '구멍이 너무 작아요. 몸이 작아지면 들어갈 수 있을 텐데…' },
      { id: 'gp_gate', kind: 'gate', need: '門', x: -31, z: 23.6, hint: '꽃밭 문이 잠겨 있어요. 문(門)을 여는 글자가 필요해요.' },
      { id: 'gp_thorn', kind: 'thorn', need: '火', x: 63, z: -58, opts: { span: 6 }, hint: '가시덤불이 길을 막고 있어요. 불로 태울 수 있을까요?' },
      { id: 'gp_elev', kind: 'elevator', need: '上', x: 15, z: -51.3, req: 'q_sci', hint: '엘리베이터 단추에 ‘上 · 下’라고 쓰여 있어요.' }
    ],
    portals: [
      { id: 'pt_fire', x: 13.5, z: -14.1, to: 'fire', label: '불꽃골', col: '#ff7a3a', req: 'portal_fire' },
      { id: 'pt_river', x: 95, z: 8, to: 'river', label: '맑은내', col: '#3fa8ff', req: 'c1done' },
      { id: 'pt_forest', x: 52, z: -47, to: 'forest', label: '도깨비숲', col: '#3fd07a', req: 'c2done' },
      { id: 'pt_mountain', x: -97, z: -26, to: 'mountain', label: '바위산', col: '#c9a46a', req: 'c3done' },
      { id: 'pt_sky', x: 15, z: -47.5, to: 'sky', label: '구름봉', col: '#bfe6ff', req: 'elev' },
      { id: 'pt_castle', x: 61, z: -39, to: 'castle', label: '묵왕성', col: '#ff3b5a', req: 'c5done' }
    ],
    foes: [
      { id: 'gp_park', set: ['inkrat', 'inkrat', 'inkrat'], x: -49.5, z: 24.8, roam: 3, once: 1, still: 1, req: 'q_guard1' },
      { id: 'gp_play', set: ['inkblob', 'inkblob', 'inkblob'], x: -49.3, z: 41.6, roam: 3, once: 1, still: 1, req: ['kong_t', '!q_kong'] },
      { id: 'gp_field', set: ['inkrat', 'inkblob'], x: -24, z: 21, roam: 4, once: 1, still: 1, req: ['coach_t', '!q_coach'] },
      { id: 'gp_d1', set: ['inkrat', 'inkrat', 'inkblob'], x: 97, z: -50, roam: 3, once: 1, req: 'dirs_q' },
      { id: 'gp_d2', set: ['shadowwolf', 'inkblob'], x: -97, z: 50, roam: 3, once: 1, req: 'dirs_q' },
      { id: 'gp_d3', set: ['inkrat', 'inkcrow'], x: 35, z: 69, roam: 3, once: 1, req: 'dirs_q' },
      { id: 'gp_d4', set: ['mudmole', 'inkblob', 'inkrat'], x: -35, z: -70, roam: 3, once: 1, req: 'dirs_q' },
      { id: 'gp_r1', set: ['inkblob', 'inkrat'], x: 63, z: 0, roam: 6, req: 'p_done' },
      { id: 'gp_r2', set: ['inkrat', 'inkrat'], x: -39, z: -20, roam: 6, req: 'p_done' },
      { id: 'gp_r3', set: ['inkblob', 'inkblob', 'inkrat'], x: 25, z: -36, roam: 6, req: 'c1done' },
      { id: 'gp_r4', set: ['shadowwolf', 'inkrat'], x: -90, z: -13, roam: 5, req: 'c3done' }
    ],
    triggers: [
      { id: 'intro', x: 41, z: -3.2, r: 3, once: 1, s: 'prologue' },
      { id: 'sprout1', x: 61, z: -42, r: 5, once: 1, req: 'p_done', s: 'sprout_1' },
      { id: 'sprout_mid', x: 61, z: -42, r: 5, once: 1, req: 'dirs_done', s: 'sprout_mid' },
      { id: 'eraser', x: 26, z: -3.2, r: 5, once: 1, req: 'mid_done', s: 'eraser' }
    ],
    onEnter: [
      { id: 'back_c1', req: 'c1done', s: 'back_c1' }, { id: 'back_c2', req: 'c2done', s: 'back_c2' }, { id: 'back_c3', req: 'c3done', s: 'back_c3' },
      { id: 'back_c4', req: 'c4done', s: 'back_c4' }, { id: 'back_c5', req: 'c5done', s: 'back_c5' }, { id: 'back_c6', req: 'c6done', s: 'ending' }
    ],
    labels: [{ text: '관평천', x: 99, z: 30, y: 3 }, { text: '동화울수변공원', x: 70, z: -66, y: 7 }, { text: '관평초등학교', x: -24, z: 0, y: 10 }]
  };

  // ---------- 글월나라 지역 (긴 골짜기 모양: 서쪽에서 들어와 동쪽 끝에 우두머리) ----------
  const back = (col) => ({ id: 'pt_home', x: -42, z: -6, to: 'gp', label: '관평동', col: col || '#8a6aff' });
  const fire = {
    id: 'fire', name: '불꽃골', group: 'glwol', w: 92, d: 22, theme: TH.fire, music: 'travel',
    spawns: { start: [-38, 0, Math.PI / 2] },
    props: S => [['forge', -30, -6, 0, { warm: !!S.flags.c1done }], ['forge', -14, -7, 0, { warm: !!S.flags.c1done }], ['anvil', -24, 3], ['volcano', 0, -40, 0, { warm: !!S.flags.c1done }], ['rock', 10, 8, 0, { s: 1.2 }], ['rock', 22, -8, 0, { s: 1 }], ['cave', 44, 0, 0, {}]],
    scatter: [{ type: 'rock', rect: [-46, -20, 46, -12], n: 30, seed: 2, solid: false }, { type: 'rock', rect: [-46, 12, 46, 20], n: 30, seed: 3, solid: false }],
    paths: [{ pts: [[-46, 0], [46, 0]], w: 3, col: '#a8907a' }],
    npcs: [
      { id: 'smith', model: 'smith', x: -26, z: -1.5, rot: 0.3, talk: [{ req: '!c1done', s: 'smith_wait' }, { s: 'smith_after' }] },
      { id: 'bulssiCold', x: -24, z: 1.8, rot: -0.5, hide: 'join_bulssi', talk: [{ s: 'bulssi_cold', q: 1 }] }
    ],
    steles: [{ ch: '小', x: 20, z: 7.5, lore: '작은 화로 옆 비석. “작은 불씨가 큰 불을 일으킨다.”' }],
    obstacles: [{ id: 'f_boulder', kind: 'boulder', need: '力', x: 0, z: 0, rot: Math.PI / 2, opts: { span: 22 }, hint: '큰 바위가 길을 막았어요. 힘(力)으로 밀어 볼까요?' }],
    portals: [back('#ff7a3a')],
    foes: [{ id: 'f1', set: ['ashbat', 'inkblob'], x: 12, z: -4, roam: 5 }, { id: 'f2', set: ['ashbat', 'inkblob', 'ashbat'], x: 28, z: 3, roam: 4 }],
    triggers: [{ id: 'fire_in', x: -38, z: 0, r: 4, once: 1, s: 'fire_intro' }, { id: 'fire_boss', x: 37, z: 0, r: 4, once: 1, req: '!c1done', s: 'fire_boss' }]
  };
  const river = {
    id: 'river', name: '맑은내', group: 'glwol', w: 92, d: 26, theme: TH.river, music: 'travel',
    spawns: { start: [-38, 7, Math.PI / 2] },
    water: S => [{ pts: [[-50, -4], [-20, -3], [10, -5], [50, -3]], w: 8, col: S.flags.c2done ? '#4aa8e0' : '#c9a97a', bank: S.flags.c2done ? '#6f9a55' : '#a8986a', block: true }],
    props: S => [['reeds', -30, 2], ['reeds', 6, 2.5], ['reeds', 28, 2], ['tree', -10, 11, 0, { col: S.flags.c2done ? '#5fae4e' : '#a8a46a' }], ['tree', 16, 11, 0, { col: S.flags.c2done ? '#5fae4e' : '#a8a46a' }], ['rock', 40, 9, 0, { s: 1.6 }], ['falls', 46, -4, 0, { wet: !!S.flags.c2done }]],
    scatter: [{ type: 'reeds', rect: [-46, 9, 46, 12], n: 20, seed: 4, solid: false }],
    npcs: [
      { id: 'turtle', x: -30, z: 6, rot: 0.4, talk: [{ req: '!c2done', s: 'turtle_wait' }, { s: 'turtle_after' }] },
      { id: 'jar', x: 12, z: 6, rot: 0, hide: 'join_iseul', talk: [{ s: 'jar', q: 1 }] }
    ],
    steles: [{ ch: '靑', x: 26, z: 10, lore: '강가 비석. “푸른 물이 흐르면 푸른 풀이 자란다.”' }],
    obstacles: [{ id: 'r_fire', kind: 'firewall', need: '水', x: 0, z: 5, rot: Math.PI / 2, opts: { span: 14 }, hint: '불길이 길을 막고 있어요! 물(水)로 끌 수 있을 거예요.' }],
    portals: [Object.assign(back('#3fa8ff'), { z: 8 })],
    foes: [{ id: 'r1', set: ['dryreed', 'inkblob'], x: -14, z: 7, roam: 5 }, { id: 'r2', set: ['dryreed', 'ashbat', 'dryreed'], x: 22, z: 6, roam: 4 }],
    triggers: [{ id: 'river_in', x: -38, z: 7, r: 4, once: 1, s: 'river_intro' }, { id: 'river_boss', x: 38, z: 6, r: 4, once: 1, req: ['!c2done', 'join_iseul'], s: 'river_boss' }]
  };
  const forest = {
    id: 'forest', name: '도깨비숲', group: 'glwol', w: 92, d: 22, theme: TH.forest, music: 'mystery',
    spawns: { start: [-38, 0, Math.PI / 2] },
    props: S => { const L = [['stack', -30, 7], ['mushroom', -20, -7, 0, { s: 1.4 }], ['mushroom', 4, 7], ['mushroom', 30, -7, 0, { s: 1.2 }]]; if (!S.flags.c3done) L.push(['wisp', -12, 6], ['wisp', 10, -6], ['wisp', 26, 6], ['wisp', -26, -6]); return L; },
    scatter: [{ type: 'pine', rect: [-46, -20, 46, -12], n: 40, seed: 5, solid: false, col: S => S.flags.c3done ? '#3f7a4a' : '#24443a' }, { type: 'pine', rect: [-46, 12, 46, 20], n: 40, seed: 6, solid: false, col: S => S.flags.c3done ? '#3f7a4a' : '#24443a' }],
    npcs: [
      { id: 'kkaebi', x: -18, z: 0, rot: -1.2, req: 'stop_learned', hide: 'kk_fled', talk: [{ s: 'kkaebi_taunt', q: 1 }] },
      { id: 'sinmok', x: 8, z: -8, rot: 0.2, talk: [{ req: '!sin_done', s: 'sinmok', q: 1 }, { s: 'sinmok_after' }] }
    ],
    steles: [{ ch: '生', x: 30, z: 8.5, lore: '이끼 낀 비석. “새싹은 어디서든 돋아난다.”' }],
    obstacles: [{ id: 'fo_gap', kind: 'gap', need: '木', x: 18, z: 0, rot: Math.PI / 2, opts: { span: 22 }, hint: '깊은 골짜기예요. 나무(木) 덩굴로 다리를 놓을 수 있을까요?' }],
    portals: [back('#3fd07a')],
    foes: [{ id: 'fo1', set: ['shadowwolf', 'mudmole'], x: -4, z: 4, roam: 5, req: 'kk_fled' }, { id: 'fo2', set: ['mudmole', 'shadowwolf', 'mudmole'], x: 30, z: -3, roam: 4 }],
    triggers: [{ id: 'forest_in', x: -38, z: 0, r: 4, once: 1, s: 'forest_intro' }, { id: 'forest_boss', x: 38, z: 0, r: 4, once: 1, req: '!c3done', s: 'forest_boss' }]
  };
  const mountain = {
    id: 'mountain', name: '바위산', group: 'glwol', w: 92, d: 22, theme: TH.mountain, music: 'travel',
    spawns: { start: [-38, 0, Math.PI / 2] },
    props: S => [['peaks', 0, -36, 0, {}], ['stack', -34, 7], ['ruin', 24, -8, 0, {}], ['crystal', 30, 8.5, 0, { lit: !S.flags.kum_done }]],
    scatter: [{ type: 'pine', rect: [-46, -20, 46, -12], n: 26, seed: 7, solid: false }, { type: 'rock', rect: [-46, 12, 46, 20], n: 34, seed: 8, solid: false, s: 1.3 }],
    npcs: [{ id: 'bauSad', model: 'bauSad', x: -28, z: 3, rot: -0.4, hide: 'join_bau', talk: [{ s: 'bau_sad', q: 1 }] }],
    steles: [{ ch: '長', x: -6, z: 8.5, lore: '긴 계단 옆 비석. “산길은 길어도 한 걸음씩.”' }, { ch: '軍', x: 22, z: -8, lore: '옛 성터 비석. 오래전 군사들이 이 산을 지켰대요.' }],
    obstacles: [
      { id: 'm_gap', kind: 'gap', need: '土', x: -12, z: 0, rot: Math.PI / 2, opts: { span: 22 }, teach: 'mt_gap', hint: '길이 뚝 끊겼어요. 흙(土)으로 메울 수 있을 텐데…' },
      { id: 'm_boulder', kind: 'boulder', need: '力', x: 10, z: 0, rot: Math.PI / 2, opts: { span: 22 }, hint: '바위가 굴러떨어져 길을 막았어요. 힘(力)으로 밀어요!' }
    ],
    portals: [back('#c9a46a')],
    foes: [{ id: 'm1', set: ['rollrock', 'ironpede'], x: -24, z: -4, roam: 4, req: 'join_bau' }, { id: 'm2', set: ['ironpede', 'inkblob', 'rollrock'], x: 20, z: 2, roam: 4 }],
    triggers: [{ id: 'mtn_in', x: -38, z: 0, r: 4, once: 1, s: 'mtn_intro' }, { id: 'mtn_kum', x: 29, z: 6, r: 3.5, once: 1, s: 'mtn_kum' }, { id: 'mtn_boss', x: 38, z: 0, r: 4, once: 1, req: ['!c4done', 'kum_done'], s: 'mtn_boss' }]
  };
  const sky = {
    id: 'sky', name: '구름봉', group: 'glwol', w: 92, d: 22, theme: TH.sky, music: 'travel',
    spawns: { start: [-38, 0, Math.PI / 2] },
    props: S => [['island', -20, -16], ['island', 14, 16], ['island', 34, -17], ['cloud', -30, -10, 0, { col: S.flags.c5done ? '#ffffff' : '#7a7e92' }], ['cloud', 4, 10], ['cloud', 26, -10]],
    scatter: [{ type: 'cloud', rect: [-46, -20, 46, -12], n: 22, seed: 9, solid: false, col: S => S.flags.c5done ? '#ffffff' : '#8a8ea2' }, { type: 'cloud', rect: [-46, 12, 46, 20], n: 22, seed: 10, solid: false, col: S => S.flags.c5done ? '#ffffff' : '#8a8ea2' }],
    npcs: [{ id: 'hwiriSad', model: 'hwiriSad', x: -28, z: 2, rot: 0, hide: 'join_hwiri', talk: [{ s: 'hwiri_sad', q: 1 }] }],
    steles: [{ ch: '萬', x: 20, z: 8.5, lore: '구름 위 비석. “구름은 만 갈래로 흩어졌다가도 다시 모인다.”' }],
    obstacles: [{ id: 's_fog1', kind: 'fog', need: '風', x: -6, z: 0, rot: Math.PI / 2, opts: { span: 22 }, hint: '짙은 먹구름 안개예요. 바람(風)이 필요해요!' }, { id: 's_fog2', kind: 'fog', need: '風', x: 24, z: 0, rot: Math.PI / 2, opts: { span: 22 }, hint: '또 안개예요! 바람(風)으로 날려요.' }],
    portals: [back('#bfe6ff')],
    foes: [{ id: 's1', set: ['inkcrow', 'inkcrow'], x: 6, z: 3, roam: 5 }, { id: 's2', set: ['thundercloud', 'inkcrow', 'thundercloud'], x: 32, z: -3, roam: 3 }],
    triggers: [{ id: 'sky_in', x: -38, z: 0, r: 4, once: 1, s: 'sky_intro' }, { id: 'sky_boss', x: 38, z: 0, r: 4, once: 1, req: '!c5done', s: 'sky_boss' }]
  };
  const castle = {
    id: 'castle', name: '묵왕성', group: 'glwol', w: 92, d: 22, theme: TH.castle, music: 'danger',
    spawns: { start: [-38, 0, Math.PI / 2] },
    props: S => [['castle', 20, -34, 0, {}], ['pillar', -32, -8], ['pillar', -22, -9], ['pillar', 0, -8], ['pillar', 8, -9], ['pillar', 30, -8], ['pillar', 40, -9]],
    scatter: [{ type: 'rock', rect: [-46, -20, 46, -12], n: 26, seed: 11, solid: false, col: '#3a3444' }, { type: 'rock', rect: [-46, 12, 46, 20], n: 26, seed: 12, solid: false, col: '#3a3444' }],
    steles: [{ ch: '外', x: 6, z: 8.5, lore: '검은 기둥 사이 비석. “바깥으로 나가는 길은 언제나 있다.”' }],
    obstacles: [{ id: 'c_dark', kind: 'dark', need: '光', x: -14, z: 0, rot: Math.PI / 2, opts: { span: 22 }, hint: '칠흑 같은 어둠이에요. 빛(光)이 필요해요!' }, { id: 'c_gate', kind: 'gate', need: '門', x: 16, z: 0, rot: Math.PI / 2, opts: { span: 22 }, teach: 'c_gate_teach', hint: '거대한 성문이에요. 문(門) 자를 쓰면 열릴까요?' }],
    portals: [back('#ff3b5a')],
    foes: [{ id: 'c1', set: ['inkknight', 'inkblob', 'inkknight'], x: -2, z: 3, roam: 4 }, { id: 'c2', set: ['inkknight', 'inkcrow', 'inkknight'], x: 28, z: -3, roam: 3 }],
    triggers: [{ id: 'castle_in', x: -38, z: 0, r: 4, once: 1, s: 'castle_intro' }, { id: 'castle_boss', x: 38, z: 0, r: 4, once: 1, req: '!c6done', s: 'castle_boss' }]
  };

  // ---------- 대사와 사건 ----------
  const SC = {
    kong_wait: [['say', 'kong', '그네 쪽이야! 먹방울 셋! 하나, 둘, 셋!', 'surprised']],
    coach_wait2: [['say', 'coach', '운동장 한가운데야! 먹물 괴물을 쫓아내 줘!', 'angry']],
    bau_sad: [['say', 'bauSad', '…산이… 아파… 바우도… 아파…', 'sad']],
    hwiri_sad: [['say', 'hwiriSad', '바람이… 바람이 없어요…', 'sad']],
    c_gate_teach: [
      ['say', 'butdol', '거대한 성문이야! 문을 여는 글자가 필요해. 양쪽으로 여닫는 문의 모양, 문 문(門)!'],
      ['learn', '門'],
      ['write', '門', '門 자를 써서 성문을 열어요!']
    ],
    // 프롤로그
    prologue: [
      ['music', 'village'], ['focus', 44.5, -6.7],
      ['narr', '여기는 관평동. 관평천이 흐르고, 아파트와 학교와 연구소가 모여 있는 동네예요.'],
      ['narr', '서예 학원 수업이 막 끝난 오후였어요.'],
      ['say', 'elder', '{N아}, 가기 전에 오늘 배운 글자를 한 번 더 써 보거라. 한 일(一) 자다.'],
      ['learn', '一'],
      ['say', 'elder', '획은 조금 삐뚤어도 마음을 담아 썼구나. 글자는 손이 아니라 마음으로 쓰는 것이란다.', 'happy'],
      ['say', 'hero', '마음으로 쓰는 글자… 헤헤, 잘은 모르겠지만 멋있어요!', 'happy'],
      ['flag', 'p_rain'], ['refresh'], ['shake'], ['music', 'danger'],
      ['narr', '그때였어요. 쿠르릉! 맑던 하늘이 먹물을 엎지른 듯 새까매지더니, 검은 비가 쏟아지기 시작했어요.'],
      ['say', 'hero', '어? 간판 글씨가… 녹아내려!', 'surprised'],
      ['narr', '상가 거리 간판의 글씨들이 먹물에 녹아 하나둘 사라졌어요. 빵집도, 문방구도, 서예 학원 간판도요.'],
      ['say', 'elder', '이럴 수가… 망각의 먹물이로구나. 전설 속의 묵왕이 깨어난 게야!', 'surprised'],
      ['say', 'inkblob', '먹! 먹! 글자는 전부 지워 버리자, 먹!', 'angry'],
      ['narr', '그 순간, 학원 붓통 속 먼지 쌓인 낡은 붓 하나가 반짝 빛났어요.'],
      ['say', 'butdol', '에, 에취! 이봐, 먼지 좀 털고 살자고! …어라? 너! 거기 너! 얼른 나를 잡아!', 'surprised'],
      ['say', 'hero', '부, 붓이 말을 해?!', 'surprised'],
      ['say', 'butdol', '나는 천 년 묵은 신비한 붓, 붓돌이님이시다! 설명은 나중에! 아까 그 一 자, 한 번 더 써!', 'angry'],
      ['battle', { id: 'p1', enemies: ['inkblob', 'inkblob'], tutorial: 1 }],
      ['music', 'village'],
      ['say', 'butdol', '오오! 한 획으로 먹방울을 날려 버리다니! 제법인데?', 'happy'],
      ['say', 'elder', '신비한 붓이 너를 골랐구나, {N아}. 잘 듣거라.'],
      ['say', 'elder', '이 세상 아주 깊은 곳에는 ‘글월나라’가 있단다. 그 한가운데에는 천 개의 글자 잎이 달린 ‘천자목’이 서 있지.'],
      ['say', 'elder', '그런데 우리 동네 공원의 커다란 새싹이… 사실은 그 천자목과 뿌리가 이어져 있단다.'],
      ['say', 'elder', '묵왕이 천자목의 잎을 흩어 버리면, 잎을 잃은 글자는 우리 동네에서도 사라지게 될 게다.', 'sad'],
      ['say', 'hero', '그럼 잎을 되찾으면 되잖아요!', 'angry'],
      ['say', 'butdol', '바로 그거야! 자, 출발 선물이다. 작은 힘도 크게 만드는 글자, 큰 대(大)!'],
      ['learn', '大'],
      ['say', 'butdol', '大 다음에 쓰는 주문은 힘이 두 배! 아껴 뒀다가 크게 한 방 먹이라고!'],
      ['say', 'elder', '먼저 공원의 새싹에 가 보거라. 지도는 화면 구석에 있단다. 빨간 별이 가야 할 곳이야.'],
      ['flag', 'p_done'], ['refresh']
    ],
    elder_wait: [['say', 'elder', '어서 가 보거라.']],
    elder_kyo: [
      ['say', 'elder', '{N아}, 하나 더 알려 주마. 선생님이 하는 일을 나타내는 글자, 가르칠 교(敎)란다.'],
      ['learn', '敎'],
      ['say', 'elder', '이 글자는 모양이 어려워서, 지금은 읽기만 잘해도 충분하단다. 8급 시험도 읽기 시험이거든.', 'happy'],
      ['flag', 'teach_kyo']
    ],
    elder_hint: [['say', 'elder', '{hint}']],
    elder_dirs: [
      ['say', 'elder', '{N아}, 큰일이구나. 새싹이 흔들리고 있어. 땅의 기운이 사방으로 흩어진 게야.', 'sad'],
      ['say', 'elder', '우리 동네 네 귀퉁이에는 오래된 방위석이 있단다. 동쪽, 서쪽, 남쪽, 북쪽 끝이지.'],
      ['say', 'elder', '방위석마다 그 방향의 글자가 잠들어 있어. 넷을 모두 깨우면 새싹이 다시 튼튼해질 게다.'],
      ['say', 'butdol', '동서남북이라… 해 뜨는 쪽이 동쪽, 해 지는 쪽이 서쪽! 지도에서 오른쪽이 동쪽이야!'],
      ['flag', 'dirs_q'], ['refresh']
    ],
    sprout_1: [
      ['focus', 61, -46], ['music', 'mystery'],
      ['narr', '공원 한가운데 커다란 새싹이 희미하게 떨리고 있었어요. 잎사귀 곳곳이 먹물에 얼룩져 있었지요.'],
      ['say', 'butdol', '역시! 이건 천자목의 새싹이야. 글월나라와 관평동을 잇는 나무지.'],
      ['say', 'butdol', '잎이 사라진 글자는 우리 동네에서도 힘을 잃어. 火 잎이 사라지면 불이 꺼지고, 水 잎이 사라지면 물이 마르는 식이지.'],
      ['say', 'hero', '그럼… 동네에 이상한 일이 생기는 곳에 잎이 사라진 거네?', 'surprised'],
      ['say', 'butdol', '똑똑한데? 이상한 일이 있는 곳엔 먹물 웅덩이가 생겨. 그게 글월나라로 가는 문이야!'],
      ['say', 'kid1', '저기… 빵집 아저씨가 화덕이 안 켜진다고 울상이던데요?'],
      ['say', 'butdol', '바로 그거다! 상가 거리 빵집으로 가자!'],
      ['music', 'village'], ['flag', 'q_bakery'], ['flag', 'sprout1']
    ],
    baker_0: [['say', 'baker', '오늘은 손님이 없구나… 간판 글씨가 다 지워져서 그런가.', 'sad']],
    baker_1: [
      ['say', 'baker', '얘야, 큰일이다! 화덕 불이 안 붙어! 부싯돌을 백 번을 쳐도 불씨 하나 안 튀어.', 'sad'],
      ['say', 'baker', '그런데 화덕 뒤쪽에 시커먼 웅덩이가 생겼더구나. 무서워서 가까이도 못 가겠어.'],
      ['say', 'butdol', '火 잎이 사라진 거야! 빵집 뒤 웅덩이로 들어가면 불꽃골이 나올 거야.'],
      ['flag', 'portal_fire'], ['refresh']
    ],
    baker_2: [['say', 'baker', '빵집 뒤 웅덩이… 조심해야 한다.']],
    baker_3: [['say', 'baker', '불이 다시 활활! 고맙다, 꼬마 영웅. 단팥빵 하나 먹고 가렴!', 'happy']],
    kong_q: [
      ['say', 'kong', '{N아}! 큰일이야! 먹방울들이 놀이터 그네를 차지했어!', 'surprised'],
      ['say', 'kong', '하나, 둘, 셋… 세 마리야! 숫자 놀이처럼 하나씩 물리쳐 줘!'],
      ['flag', 'kong_t'], ['refresh']
    ],
    kong_win: [
      ['say', 'kong', '와아, 다 물리쳤다! 숫자 놀이 상으로 두 개 알려 줄게. 막대기 두 개는 두 이(二)!', 'happy'],
      ['learn', '二'],
      ['say', 'kong', '막대기 세 개는 석 삼(三)! 숫자를 셀 때마다 여러 번 공격할 수 있대!', 'happy'],
      ['learn', '三'], ['flag', 'q_kong']
    ],
    kong_after: [['say', 'kong', '{kongline}', 'happy']],
    gm_1: [
      ['say', 'grandma', '아이고, 너 서예 학원 다니는 아이구나. 내 부탁 좀 들어주련?'],
      ['say', 'grandma', '먹물 비에 공책 표지 숫자가 다 지워졌단다. 넉 사(四)와 다섯 오(五)를 다시 써 주겠니?'],
      ['learn', '四'], ['learn', '五'],
      ['say', 'grandma', '고맙구나! 숫자 한자는 막대기에서 시작해서 모양이 점점 바뀌었단다. 재미있지?', 'happy'],
      ['flag', 'q_gm1']
    ],
    gm_wait: [['say', 'grandma', '나머지 공책도 있는데… 동네가 좀 조용해지면 다시 오렴.']],
    gm_2: [
      ['say', 'grandma', '또 왔구나! 남은 공책은 여섯 륙(六)이란다. 낱말 맨 앞에서는 ‘육’으로 읽지.'],
      ['learn', '六'],
      ['say', 'grandma', '그리고 이건 내 선물. 손가락 한 마디만큼의 길이, 마디 촌(寸)이란다. 삼촌, 사촌 할 때 그 촌이야.', 'happy'],
      ['learn', '寸'], ['flag', 'q_gm2']
    ],
    gm_after: [['say', 'grandma', '한자 공책은 언제든 사러 오렴. 허허.', 'happy']],
    guard_1: [
      ['say', 'guard', '어이, 꼬마! 주차장 쪽은 가지 마라. 먹물 생쥐들이 차 번호판 숫자를 갉아 먹고 있어!', 'angry'],
      ['say', 'butdol', '번호판 숫자를? 우리가 혼내 주자!'],
      ['flag', 'q_guard1'], ['refresh']
    ],
    guard_2: [['say', 'guard', '주차장의 먹물 생쥐들을 쫓아내 줄 수 있겠니?']],
    guard_win: [
      ['say', 'guard', '허허, 네가 다 물리쳤구나! 번호판 숫자도 돌아왔어. 고맙다!', 'happy'],
      ['say', 'guard', '아저씨가 경비 서면서 외운 글자가 있지. 일곱 칠(七)과 여덟 팔(八)!'],
      ['learn', '七'], ['learn', '八'],
      ['say', 'guard', '그리고 아파트 문을 지키는 사람으로서 이 글자는 꼭 알려 주고 싶구나. 문 문(門)!'],
      ['learn', '門'],
      ['say', 'butdol', '門은 잠긴 문을 열 수도 있어. 학교 꽃밭 문이 잠겨 있던데?'],
      ['flag', 'q_guard']
    ],
    guard_after: [['say', 'guard', '오늘도 우리 아파트는 이상 무!', 'happy']],
    coach_wait: [['say', 'coach', '먹물 비 때문에 체육 수업을 못 하겠구나. 하늘이 맑아지면 다시 오렴.']],
    coach_q: [
      ['say', 'coach', '삐익! 운동장 한가운데 먹물 괴물들이 있어! 수업을 할 수가 없잖아!', 'angry'],
      ['flag', 'coach_t'], ['refresh']
    ],
    coach_win: [
      ['say', 'coach', '좋았어! 운동의 기본은 숫자 세기! 아홉 구(九), 열 십(十)!', 'happy'],
      ['learn', '九'], ['learn', '十'],
      ['say', 'coach', '그리고 달리기의 비결! 남보다 먼저, 먼저 선(先)!'],
      ['learn', '先'], ['flag', 'q_coach']
    ],
    coach_after: [['say', 'coach', '하나, 둘, 셋, 넷! 오늘도 힘차게!', 'happy']],
    sci_wait: [['say', 'scientist', '이상하네… 바람 측정기가 계속 0이야. 바람이 한 점도 없어.', 'sad']],
    sci_q: [
      ['say', 'scientist', '아, 네가 동네를 지킨다는 그 아이구나! 마침 잘 왔어.'],
      ['say', 'scientist', '바람이 멈춘 원인을 찾았어. 이 탑 꼭대기 하늘 위에 먹구름이 고여 있어. 그런데 엘리베이터가 먹물로 멈춰 버렸지.', 'sad'],
      ['say', 'scientist', '엘리베이터 단추에는 윗 상(上), 아래 하(下)가 쓰여 있어. 기준선 위에 점을 찍으면 위, 아래에 찍으면 아래래!'],
      ['learn', '上'], ['learn', '下'],
      ['say', 'butdol', '上 자를 써서 엘리베이터를 위로 올리자!'],
      ['flag', 'q_sci'], ['refresh']
    ],
    sci_after: [['say', 'scientist', '바람 측정기가 다시 돌아가! 고마워!', 'happy']],
    kid_park: [['say', 'kid1', '{kidline}']],
    sprout_mid: [
      ['focus', 61, -46], ['music', 'ending'],
      ['narr', '동서남북 네 방위석이 빛나자, 그 빛이 땅 밑으로 흘러 새싹으로 모여들었어요.'],
      ['say', 'butdol', '사방의 기운이 모였어! 이제 한가운데를 나타내는 글자, 가운데 중(中)!'],
      ['learn', '中'],
      ['say', 'butdol', '동쪽은 청룡, 서쪽은 백호, 남쪽은 주작, 북쪽은 현무, 그리고 가운데는 황룡이 지킨대. 옛사람들의 이야기야.'],
      ['say', 'elder', '장하구나. 사방과 가운데를 모두 다스리는 사람을 뭐라 부르는지 아느냐? 임금 왕(王)이란다.', 'happy'],
      ['learn', '王'],
      ['say', 'elder', '王은 친구들을 한꺼번에 불러 모으는 힘이 있지. 그런데… 상가 쪽이 시끄럽구나?', 'surprised'],
      ['flag', 'mid_done'], ['refresh']
    ],
    eraser: [
      ['focus', 28, -6.7], ['music', 'boss'],
      ['say', 'eraser', '지워라~ 지워라~ 간판 글씨는 전부 지워라~ 깨끗하게 싹싹~', 'angry'],
      ['say', 'hero', '지우개 거인이 우리 동네 간판을 지우고 있어!', 'angry'],
      ['say', 'eraser', '묵왕님 명령이다~ 이 동네부터 글자를 싹 지워 주마~'],
      ['battle', { id: 'eraser', enemies: ['eraser'], boss: 1 }],
      ['music', 'village'],
      ['narr', '지우개 거인이 데굴데굴 굴러 사라지자, 지워졌던 간판 글씨가 하나둘 돌아왔어요.'],
      ['flag', 'eraser_done'], ['refresh'],
      ['say', 'baker', '간판이 돌아왔다! 빵집, 문방구, 서예 학원!', 'happy'],
      ['say', 'butdol', '이제 남은 건 하늘이야. 바람이 멈췄다는 얘기 들었지? 테크노밸리 연구소로 가 보자!']
    ],
    // 돌아올 때마다 나오는 장면
    back_c1: [['interlude', 1], ['narr', '관평동으로 돌아오자 빵집 화덕에 다시 불이 붙었어요. 그런데…'], ['say', 'kong', '{N아}! 관평천이 바싹 말라 버렸어! 물고기들이 숨을 못 쉰대!', 'surprised'], ['say', 'butdol', '이번엔 水 잎이군. 마른 관평천 가에 웅덩이가 생겼을 거야!'], ['refresh']],
    back_c2: [['interlude', 2], ['narr', '관평천이 다시 졸졸 흐르기 시작했어요. 그런데 공원 쪽 나무들이 하나둘 시들고 있었어요.'], ['say', 'kid1', '공원 나무가 갑자기 다 말라 가요. 숲속에서 웃음소리도 들려요!'], ['say', 'butdol', '木 잎이 사라졌구나. 공원 숲 웅덩이로 가 보자!'], ['refresh']],
    back_c3: [['interlude', 3], ['narr', '공원 나무에 다시 초록 잎이 돋았어요. 그때, 북쪽 뒷산에서 우르르 쾅! 바위가 굴러떨어졌어요.'], ['say', 'kkaebi', '뒷산이 무너지고 있어! 이번엔 산이 아픈가 봐!', 'surprised'], ['refresh']],
    back_c4: [['interlude', 4], ['narr', '뒷산이 다시 튼튼해졌어요. 하지만 공원의 새싹은 여전히 힘없이 흔들리고 있었지요.'], ['say', 'butdol', '서예 학원 백운 선생님께 여쭤보자. 뭔가 알고 계실 거야.'], ['refresh']],
    back_c5: [['interlude', 5], ['narr', '바람이 돌아왔어요. 연구소 꼭대기 바람개비가 씽씽 돌았지요. 그리고 공원 새싹 위 하늘에… 붉은 웅덩이가 열렸어요.'], ['say', 'butdol', '…묵왕성으로 가는 문이야. 마지막 여행이야, {N}.', 'sad'], ['refresh']],

    // 불꽃골
    fire_intro: [
      ['focus', -24, 0], ['music', 'travel'],
      ['narr', '불꽃골. 언제나 망치 소리와 불꽃이 가득하던 대장간 골짜기예요. 그런데 지금은 화로마다 불이 꺼져 얼음처럼 차가웠어요.'],
      ['say', 'smith', '에잇! 안 붙어! 부싯돌을 백 번 쳐도 불씨 하나 안 튀는구먼!', 'angry'],
      ['say', 'hero', '안녕하세요! 저는 관평동에서 왔어요. 우리 동네 빵집 화덕도 꺼졌어요!'],
      ['say', 'smith', '그쪽도냐? 하늘에서 火 잎이 떨어졌는데, 쇠 갑옷을 두른 먹두꺼비 장군이 꿀꺽 삼켜 버렸지 뭐냐!', 'angry'],
      ['say', 'bulssiCold', '추, 추워… 내 꼬리 불꽃이… 꺼져 버렸어…', 'sad'],
      ['say', 'smith', '불여우 불씨란다. 火 잎을 잃고 나서 저렇게 기운이 없어.', 'sad'],
      ['say', 'bulssiCold', '너… 너도 먹물 괴물이야? 무, 무섭지 않거든!', 'angry'],
      ['say', 'hero', '아니야, 난 {N}. 네 불꽃도 꼭 찾아 줄게.', 'happy'],
      ['say', 'bulssiCold', '…정말? 그럼 나도 같이 가! 내 불꽃은 내가 되찾을 거야!', 'surprised'],
      ['say', 'smith', '용감한 녀석들이구먼. 동굴로 가는 길은 바위가 막고 있다. 망치질의 비밀을 알려 주마. 팔에 불끈! 힘 력(力)!', 'happy'],
      ['learn', '力'],
      ['say', 'butdol', '力은 탐험 중에 큰 바위를 밀 때도 써! 바위 앞에서 말을 걸듯이 눌러 봐.'],
      ['flag', 'fire_go']
    ],
    smith_wait: [['say', 'smith', '동굴은 골짜기 동쪽 끝이다. 조심하거라!']],
    smith_after: [['say', 'smith', '불이다, 불이야! 고맙다, 꼬마 영웅!', 'happy']],
    bulssi_cold: [['say', 'bulssiCold', '빨리 동굴로 가자… 추워…', 'sad']],
    fire_boss: [
      ['focus', 40, 0], ['music', 'boss'],
      ['say', 'toadgen', '개굴개굴! 누가 감히 이 몸의 낮잠을 방해하느냐!', 'angry'],
      ['say', 'hero', '火 잎을 돌려줘! 우리 동네 빵집도, 불꽃골도 다 추워하고 있어!', 'angry'],
      ['say', 'toadgen', '싫다! 묵왕님께서 잎을 모아 오면 내 연못을 먹물로 가득 채워 주신댔다! 게다가 이 무쇠 갑옷은 웬만한 공격엔 끄떡없다, 개굴!'],
      ['say', 'butdol', '쇠 갑옷이라… {N}, 대장간에서 쇠를 녹일 땐 뭘 쓰더라?'],
      ['say', 'hero', '불! 그런데 우리한텐 불이 없잖아!', 'sad'],
      ['say', 'butdol', '그러니까 일단 버텨! 녀석 배 속의 火 잎부터 꺼내는 거야!'],
      ['battle', { id: 'c1boss', enemies: ['toadgen'], boss: 1, events: [{ at: 0.6, steps: [
        ['say', 'toadgen', '개, 개굴… 꺽! 딸꾹! 딸꾹!', 'hurt'],
        ['narr', '먹두꺼비 장군이 딸꾹질을 하자, 입에서 빨간 잎 하나가 퐁! 튀어나왔어요.'],
        ['say', 'bulssiCold', '내 불꽃 냄새야! {N아}, 그 잎을 잡아!', 'surprised'],
        ['learn', '火'], ['join', 'bulssi'],
        ['say', 'bulssi', '우와아! 꼬리가 다시 뜨거워! 이제 내 차례다!', 'happy'],
        ['say', 'butdol', '지금이야! 쇠에는 불! 火로 공격해!']] }] }],
      ['flag', 'c1done'], ['refresh'], ['music', 'village'],
      ['say', 'toadgen', '개, 개굴… 갑옷이 흐물흐물… 다시는 안 그럴게!', 'hurt'],
      ['leaf', '火'],
      ['narr', '火 잎이 하늘 높이 날아올랐어요. 불꽃골의 화로마다 화르륵! 불이 되살아났지요.'],
      ['say', 'smith', '하하하! 불이다! 이건 감사 선물이다. 몸을 튼튼하게 해 주는 대장간 생강차란다.', 'happy'],
      ['gift', 'c1', 10],
      ['say', 'bulssi', '{N} 너랑 계속 같이 갈래! 추운 밤은 내가 책임질게!', 'happy'],
      ['diary', 1],
      ['say', 'butdol', '…이 글씨체. 어디서 본 것 같은데…', 'sad'],
      ['say', 'butdol', '자, 관평동으로 돌아가자! 서쪽 끝 웅덩이야.']
    ],
    // 맑은내
    river_intro: [
      ['focus', -30, 6],
      ['narr', '노래하듯 흐르던 맑은내 강. 그런데 강물은 온데간데없고, 쩍쩍 갈라진 바닥만 드러나 있었어요.'],
      ['say', 'turtle', '어이구… 삼백 년을 살았지만 강이 마른 건 처음이구먼.', 'sad'],
      ['say', 'hero', '할아버지, 우리 동네 관평천도 말라 버렸어요!'],
      ['say', 'turtle', '가뭄 귀신 한발 짓이지. 水 잎을 삼키고 강물까지 몽땅 마셔 버렸어. 물의 요정 이슬이도 항아리에 가둬 버렸단다.'],
      ['say', 'bulssi', '나쁜 녀석! 내가 혼내 줄 거야!', 'angry'],
      ['say', 'turtle', '허허, 불여우야. 불덩이 한발은 불로는 못 이긴단다. 불을 이기는 건 물이지. 물 수(水)!'],
      ['learn', '水'],
      ['say', 'turtle', '가운데 갈고리는 큰 물줄기, 양옆은 튀어 오르는 물방울이란다. 저 앞 불길도 水로 끌 수 있을 게야.', 'happy'],
      ['say', 'turtle', '항아리는 불길 너머 강가에 있단다. 이슬이를 꼭 꺼내 주거라.'],
      ['flag', 'river_in_done']
    ],
    turtle_wait: [['say', 'turtle', '항아리는 불길 너머에 있단다.']],
    turtle_after: [['say', 'turtle', '허허허! 강이 다시 웃는구나.', 'happy']],
    jar: [
      ['say', 'jar', '…거기 누구 있어요? 여기… 너무 메말라서… 숨이 막혀요…'],
      ['say', 'butdol', '항아리에 水 자를 써서 물을 채워 줘!'],
      ['write', '水', '항아리에 水 자를 써서 이슬을 구해 주세요!'],
      ['fx', 'splash'],
      ['say', 'iseul', '하아… 살았다! 고마워요. 저는 맑은내의 물 요정, 이슬이에요.', 'happy'],
      ['say', 'iseul', '불여우 친구가 지쳐 보이네요. 물은 아픈 곳을 어루만지고 마음을 적셔 줘요. 마음 심(心)!'],
      ['learn', '心'],
      ['join', 'iseul'], ['refresh'],
      ['say', 'iseul', '한발은 강 동쪽 끝 마른 폭포에 있어요. 제 강은 제가 되찾고 싶어요!']
    ],
    river_boss: [
      ['focus', 42, 2], ['music', 'boss'],
      ['say', 'hanbal', '크하하하! 물은 전부 내 배 속에 있다! 한 방울도 못 돌려준다!', 'angry'],
      ['say', 'iseul', '강은 누구의 것도 아니에요! 모두가 함께 마시는 물이라고요!', 'angry'],
      ['say', 'butdol', '녀석은 불 속성이야! 水로 공격해!'],
      ['battle', { id: 'c2boss', enemies: ['hanbal'], boss: 1 }],
      ['flag', 'c2done'], ['refresh'], ['music', 'village'],
      ['narr', '펑! 한발의 배가 터지자, 삼켰던 강물이 콸콸콸 쏟아져 나왔어요.'],
      ['leaf', '水'],
      ['say', 'turtle', '선물이다. 거북이가 삼백 년 동안 튼튼했던 비결, 맑은내 약수란다.', 'happy'],
      ['gift', 'c2', 10],
      ['diary', 2],
      ['say', 'iseul', '이 일기… 글씨가 너무 쓸쓸해 보여요.', 'sad']
    ],
    // 도깨비숲
    forest_intro: [
      ['focus', -30, 0],
      ['narr', '도깨비숲. 木 잎이 사라져 나무들이 시들었고, 그 사이로 파란 도깨비불이 둥실둥실 떠다녔어요.'],
      ['say', 'bulssi', '파, 파란 불은 내 친구 아니야! 무섭지 않아! 진짜야!', 'surprised'],
      ['say', 'kkaebi', '히히히! 길을 잃었구나, 길을 잃었어~', 'happy'],
      ['narr', '아무리 걸어도 아까 그 돌탑이 또 나오고, 또 나오고, 또 나와요!'],
      ['say', 'butdol', '도깨비 장난이다! 장난을 딱 멈추게 하는 글자, 그칠 지(止)!'],
      ['learn', '止'], ['fx', 'flash'], ['flag', 'stop_learned'], ['refresh'],
      ['say', 'kkaebi', '앗, 들켰다! 내 뱅글뱅글 장난을 풀다니!', 'surprised'],
      ['say', 'kkaebi', '나는 이 숲의 주인 깨비님이다! 묵왕님이 약속했어. 글자를 다 지우면 사람들이 다시 도깨비를 기억해 줄 거라고!', 'angry'],
      ['say', 'butdol', '숲 깊은 곳에 오래된 서낭나무가 있대. 먼저 찾아가 보자!'],
      ['flag', 'forest_in_done']
    ],
    kkaebi_taunt: [
      ['say', 'kkaebi', '덤벼라, 얘들아! 뚝딱!', 'angry'],
      ['battle', { id: 'c3a', enemies: ['shadowwolf', 'mudmole'] }],
      ['say', 'kkaebi', '흥! 제법이네! 숲 끝에서 기다리마! 뚝딱!', 'angry'],
      ['flag', 'kk_fled'], ['refresh']
    ],
    sinmok: [
      ['narr', '오색 천을 두른 늙은 서낭나무가 힘겹게 눈을 떴어요.'],
      ['say', 'sinmok', '아이야… 도깨비는 흙의 힘을 쓴단다. 흙을 이기는 건, 흙을 뚫고 뿌리를 뻗는 나무지…'],
      ['say', 'sinmok', '내 마지막 남은 힘으로 가르쳐 주마. 나무 목(木)…'],
      ['learn', '木'],
      ['say', 'sinmok', '木은 적을 치면서 힘을 조금 빨아들여 너를 낫게 한단다. 골짜기 앞에서 쓰면 덩굴 다리도 놓아 주지…'],
      ['flag', 'sin_done']
    ],
    sinmok_after: [['say', 'sinmok', '숲이… 고맙구나…', 'happy']],
    forest_boss: [
      ['focus', 40, 0], ['music', 'boss'],
      ['say', 'kkaebi', '이제 진짜 화났다! 금 나와라 뚝딱? 아니지! 혼쭐 나와라 뚝딱!!', 'angry'],
      ['battle', { id: 'c3boss', enemies: ['kkaebi'], boss: 1 }],
      ['music', 'sad'],
      ['say', 'kkaebi', '흐아앙… 나는 그냥 잊히기 싫었을 뿐이야. 옛날엔 아이들이 밤마다 도깨비 이야기를 들으며 잠들었는데…', 'sad'],
      ['say', 'hero', '나는 도깨비 이야기 엄청 좋아하는데? 혹부리 영감 이야기! 금 나와라 뚝딱, 은 나와라 뚝딱!', 'happy'],
      ['say', 'kkaebi', '…정말? 너, 그 이야기 알아?', 'surprised'],
      ['say', 'hero', '그럼! 그리고 이제 진짜 도깨비 친구도 생겼는걸.', 'happy'],
      ['say', 'kkaebi', '치, 친구…? 헤헤, 좋아! 그 대신 메밀묵 사 줘야 해! 도깨비는 메밀묵을 제일 좋아하거든!', 'happy'],
      ['flag', 'c3done'], ['refresh'], ['music', 'village'],
      ['leaf', '木'], ['join', 'kkaebi'],
      ['diary', 3],
      ['say', 'kkaebi', '묵왕님… 사실 엄청 슬퍼 보였어. 나랑 똑같은 눈이었거든.', 'sad']
    ],
    // 바위산
    mtn_intro: [
      ['focus', -28, 3], ['shake'],
      ['narr', '하늘을 찌를 듯한 바위산이 우르르 쾅쾅, 조금씩 무너져 내리고 있었어요.'],
      ['say', 'bauSad', '…산이… 아파… 바우도… 아파…', 'sad'],
      ['say', 'hero', '바위가 운다…? 괜찮아?', 'surprised'],
      ['say', 'bauSad', '산꼭대기에… 먹나무가 자라서… 뿌리로 산을… 꽉꽉 조여… 山 잎이랑… 土 잎이랑… 金 잎도… 먹었어…', 'sad'],
      ['say', 'bauSad', '바우가… 산의 글자… 알려 줄게… 메 산(山)… 뫼 산이라고도 해… 산처럼… 든든하게…'],
      ['learn', '山'], ['join', 'bau'], ['refresh'],
      ['say', 'bau', '바우도… 같이 가. 산은… 바우가… 지켜.', 'happy'],
      ['flag', 'mtn_in_done']
    ],
    mt_gap: [
      ['say', 'bau', '흙… 흙이 필요해… 흙 토(土)… 흙으로… 길을 메워…'],
      ['learn', '土'],
      ['write', '土', '흙 토(土)를 써서 끊어진 길을 메워 주세요!']
    ],
    mtn_kum: [
      ['narr', '바위 틈에서 무언가 금빛으로 반짝반짝 빛나고 있었어요.'],
      ['say', 'bulssi', '금빛 잎이야! 먹나무가 떨어뜨렸나 봐!', 'surprised'],
      ['say', 'butdol', '쇠 금(金)! 땅속 깊이 묻힌 반짝이는 쇠붙이를 본뜬 글자지. 쇠는 나무를 이겨! 도끼처럼!'],
      ['learn', '金'], ['flag', 'kum_done'], ['refresh']
    ],
    mtn_boss: [
      ['focus', 40, 0], ['music', 'boss'],
      ['say', 'inktree', '쿠워어어… 작은 것들이… 감히… 내 뿌리를… 밟는구나…', 'angry'],
      ['say', 'bau', '이 산은… 모두의 산… 네 것… 아니야!', 'angry'],
      ['say', 'butdol', '녀석은 나무 속성! 金으로 공격해!'],
      ['battle', { id: 'c4boss', enemies: ['inktree'], boss: 1 }],
      ['flag', 'c4done'], ['refresh'], ['music', 'village'],
      ['leaf', '山'],
      ['say', 'bau', '그리고… 바우… 비밀 있어. 바우는… 원래… 산꼭대기 큰 벼룻돌에서… 태어났어.'],
      ['say', 'butdol', '벼루라고?! 먹을 가는 그 벼루? 이거 참 반가운걸!', 'surprised'],
      ['gift', 'c4', 10], ['diary', 4],
      ['say', 'kkaebi', '‘깨비 녀석도 나와 같다고’… 이거 나잖아. 묵왕님이 내 얘기를 썼어…', 'sad']
    ],
    // 구름봉
    sky_intro: [
      ['focus', -28, 2],
      ['narr', '구름 위로 솟은 구름봉. 바람 한 점 없이 시커먼 먹구름만 고여 있었어요.'],
      ['say', 'hwiriSad', '바람이… 바람이 없어요. 저는 종이학이라 바람이 없으면 날 수가 없어요…', 'sad'],
      ['say', 'hero', '괜찮아? 우리가 도와줄게. 이름이 뭐야?'],
      ['say', 'hwiriSad', '휘리예요. 천 년 전 어느 선비님이 한지를 접어 저를 만들어 주셨대요. 흑운룡이 風 잎을 삼켜서 바람이 멈췄어요.'],
      ['say', 'hwiriSad', '바람의 글자는 제가 알아요. 하지만 손이 없어요… 대신 써 주실래요? 바람 풍(風)!'],
      ['learn', '風'], ['fx', 'wind'], ['join', 'hwiri'], ['refresh'],
      ['say', 'hwiri', '와아… 날 수 있어요! 風으로 저 먹구름 안개도 걷어 낼 수 있어요!', 'happy']
    ],
    sky_boss: [
      ['focus', 40, 0], ['music', 'boss'],
      ['say', 'hwiri', '붓, 벼루, 종이… 우리 모두 글 쓰는 방의 물건들이에요.'],
      ['say', 'butdol', '문방사우… 글방의 네 친구. 붓, 벼루, 종이… 그리고… 먹.', 'sad'],
      ['say', 'clouddragon', '크르르르… 바람을 되찾았다고 기뻐하긴 이르다. 나는 먹구름 장막에 싸여 있다!', 'angry'],
      ['say', 'hwiri', '{N}님! 風으로 장막부터 걷어 내야 해요!'],
      ['battle', { id: 'c5boss', enemies: ['clouddragon'], boss: 1, events: [{ at: 0.55, steps: [
        ['say', 'clouddragon', '크아아아! 하늘이여, 우르릉 울어라!', 'angry'],
        ['narr', '먹구름 속에서 번쩍! 번개가 내리치자, 그 빛 속에서 노란 잎 하나가 팔랑팔랑 떨어졌어요.'],
        ['say', 'hwiri', '번개의 잎이에요! 비(雨) 아래 밭(田)처럼 생긴 글자, 우레 뢰(雷)!', 'surprised'],
        ['learn', '雷'],
        ['say', 'butdol', '雷는 엄청 강하지만 먹물을 많이 써. 타이밍을 노려!']] }] }],
      ['flag', 'c5done'], ['refresh'], ['music', 'village'],
      ['narr', '흑운룡을 감싸던 먹구름이 흩어지자, 새하얀 구름용이 나타났어요.'],
      ['say', 'clouddragonWhite', '고맙구나, 아이야. 묵왕의 먹물에 마음이 가려져 있었다.', 'happy'],
      ['leaf', '風'], ['diary', 5],
      ['say', 'hero', '붓돌아, 왜 그래? 아까부터 표정이 안 좋아.'],
      ['say', 'butdol', '아니야. 그냥… 오래전 친구 생각이 나서.', 'sad']
    ],
    // 묵왕성
    castle_intro: [
      ['focus', -30, 0],
      ['narr', '먹물 바다 한가운데 우뚝 솟은 검은 성. 하늘에는 붉은 달이 떠 있었어요.'],
      ['say', 'iseul', '먹물이 너무 짙어요… 앞이 하나도 안 보여요.', 'sad'],
      ['say', 'hero', '다들 봐! 우리가 되찾은 잎들이… 빛나고 있어!', 'surprised'],
      ['narr', '천자목에 다시 달린 火, 水, 木, 山, 土, 金, 風, 雷의 잎들이 멀리서 반짝이며 길을 비춰 주었어요.'],
      ['say', 'butdol', '그 빛을 붓끝에 모아! 사람 머리 위에 불이 환하게 빛나는 글자, 빛 광(光)!'],
      ['learn', '光'],
      ['say', 'butdol', '光은 먹물 괴물에게 아주 강해. 저 어둠도, 묵왕의 장막도 光으로 걷어 낼 수 있어!']
    ],
    castle_boss: [
      ['focus', 40, 0], ['music', 'final'],
      ['diary', 6],
      ['say', 'mukwang', '잘 왔다, 붓을 든 아이여. 글자를 되찾아서 무엇을 하려느냐? 어차피 사람들은 또 잊는다. 글자를 쓰게 해 준 먹을 잊었듯이.'],
      ['say', 'butdol', '…역시 너였구나. 묵이야.', 'sad'],
      ['say', 'hero', '묵이? 붓돌아, 아는 사이야?', 'surprised'],
      ['say', 'butdol', '천 년 전, 사람이 처음 붓을 들었을 때… 나는 붓이었고, 쟤는 먹이었어. 우리 둘이서 첫 글자, 一을 썼지.', 'sad'],
      ['say', 'mukwang', '그 이름은 오래전에 지워졌다, 붓돌아. 너도 붓통 속에서 잠만 잤지. 나를 한 번도 찾지 않고!', 'angry'],
      ['say', 'butdol', '…미안해. 나도 잊히는 게 무서워서… 그냥 잠들어 버렸어.', 'sad'],
      ['say', 'mukwang', '모든 글자를 지워 주마. 그러면 모두가 나처럼 될 테니… 그러면 아무도 외롭지 않겠지!', 'angry'],
      ['say', 'hero', '그건 틀렸어! 그러면 모두가 외로워지는 거잖아!', 'angry'],
      ['battle', { id: 'c6boss', enemies: ['mukwang'], boss: 1, events: [{ at: 0.3, steps: [
        ['say', 'mukwang', '어째서… 어째서 쓰러지지 않는 거냐! 혼자인 주제에!', 'angry'],
        ['say', 'hero', '나는 혼자가 아니야!', 'angry'],
        ['say', 'bulssi', '{N은} 꺼진 내 불꽃을 찾아 줬어!', 'angry'],
        ['say', 'iseul', '항아리에 갇힌 저를 꺼내 줬어요!'],
        ['say', 'kkaebi', '묵왕님! 나도 잊히는 게 무서웠어. 그런데 {N은} 나를 기억해 줬어!'],
        ['say', 'bau', '바우… 혼자… 울 때… 와 줬어.'],
        ['say', 'hwiri', '바람이 없을 때, 대신 글자를 써 줬어요!'],
        ['say', 'butdol', '묵이야. 너도 혼자가 아니야. 우린 처음부터 친구였잖아.'],
        ['say', 'mukwang', '……친구?', 'surprised'],
        ['say', 'butdol', '{N아}, 마지막 글자를 쓰자. 우리 모두의 마음을 담아서. 두 손을 맞잡은 모양, 벗 우(友)!'],
        ['learn', '友'], ['friendship']] }] }],
      ['music', 'ending'],
      ['narr', '友 자가 눈부시게 빛나며 성 전체를 감쌌어요. 묵왕의 가면에 쩍, 금이 갔지요.'],
      ['say', 'mugi', '…나, 정말… 친구가 될 수 있어? 그렇게 나쁜 짓을 했는데…', 'sad'],
      ['say', 'butdol', '붓은 먹이 없으면 한 글자도 못 써. 우린 처음부터 짝꿍이었어, 묵이야.', 'happy'],
      ['say', 'hwiri', '종이도요!', 'happy'],
      ['say', 'bau', '벼루도… 먹이… 있어야 해.', 'happy'],
      ['say', 'mugi', '흐아아앙…! 미안해… 미안해, 모두들…', 'sad'],
      ['say', 'hero', '이제 넷이 다시 모였네. 붓, 먹, 종이, 벼루! 문방사우!', 'happy'],
      ['flag', 'c6done'], ['go', 'gp', 'ending']
    ],
    ending: [
      ['focus', 61, -46], ['music', 'ending'],
      ['narr', '관평동 공원의 새싹이 눈부시게 자라 금빛 나무가 되었어요. 묵이가 흘린 눈물이 맑은 먹물이 되어 천자목에 스며든 거예요.'],
      ['say', 'elder', '장하다, {N아}. 네가 쓴 글자들이 글월나라도, 우리 관평동도 구했구나.', 'happy'],
      ['say', 'kong', '{N아}! 너 진짜 영웅이 됐구나! …그럼 이제 숙제는 영웅 거 보고 베끼면 되겠다!', 'happy'],
      ['say', 'hero', '헤헤… 숙제는 직접 해야지, 콩아!', 'happy'],
      ['narr', '그날 이후 관평동 사람들은 글자를 쓸 때마다 이렇게 속삭였대요. “고마워, 붓아. 고마워, 먹아.”'],
      ['narr', '{N}의 이야기는 여기서 끝… 이 아니에요. 아직 못 찾은 글자 비석들이 동네 곳곳에서 기다리고 있으니까요!'],
      ['flag', 'done'], ['credits']
    ]
  };
  // 막간극: 그 무렵 묵왕성에서는…
  const INTERLUDES = {
    1: { cast: ['mukwang', 'toadgen'], lines: [['narr', '그 무렵, 먹물 바다 한가운데 묵왕성에서는…'], ['say', 'toadgen', '무, 묵왕님… 개굴… 붓을 든 꼬마한테 지고 말았습니다…', 'sad'], ['say', 'mukwang', '불씨 하나 되찾았다고 달라질 건 없다. 어차피 모두 잊어버릴 테니까.'], ['say', 'mukwang', '…그런데 그 붓. 낯익은 냄새가 나는군.']] },
    2: { cast: ['mukwang', 'inkknight'], lines: [['narr', '그 무렵, 묵왕성에서는…'], ['say', 'mukwang', '한발까지 졌다고?'], ['narr', '묵왕은 낡은 일기장을 조용히 덮었어요. 찢겨 나간 자리가 몇 군데 보였지요.'], ['say', 'mukwang', '…바람에 날아간 쪽이 몇 장 있었지. 상관없다. 아무도 읽지 않을 테니.']] },
    3: { cast: ['mukwang', 'inkknight'], lines: [['narr', '그 무렵, 묵왕성에서는…'], ['say', 'mukwang', '깨비까지 그 아이 곁에 붙었단 말이냐.', 'angry'], ['say', 'mukwang', '잊힌 것들끼리… 친구라니. 우습구나.'], ['narr', '그런데 그 목소리는 조금 떨리고 있었어요.']] },
    4: { cast: ['mukwang', 'eraser'], lines: [['narr', '그 무렵, 묵왕성에서는…'], ['say', 'eraser', '묵왕님~ 그 아이가 사는 동네 간판을 싹싹 지워 버릴까요~?'], ['say', 'mukwang', '…가라. 관평동이라 했지. 그 동네부터 지워라.', 'angry']] },
    5: { cast: ['mukwang'], lines: [['narr', '그 무렵, 묵왕성에서는…'], ['say', 'mukwang', '흑운룡마저…'], ['say', 'mukwang', '좋다. 직접 오너라, 붓을 든 아이여. 그리고… 붓돌아.']] }
  };

  // ---------- 퀘스트 ----------
  const QUESTS = [
    { id: 'main', main: 1, title: '사라진 글자 잎', steps: [
      { t: '서예 학원 앞에서 이야기를 듣자', done: 'p_done', at: { gp: [41, -3.2] } },
      { t: '공원 한가운데 커다란 새싹을 찾아가자', done: 'sprout1', at: { gp: [61, -42] } },
      { t: '상가 거리 빵집 사장님께 가 보자', done: 'portal_fire', at: { gp: [10, -4.7] } },
      { t: '빵집 뒤 웅덩이로 불꽃골에 가서 火 잎을 되찾자', done: 'c1done', at: { gp: [13.5, -14.1], fire: [38, 0] } },
      { t: '마른 관평천 가 웅덩이로 맑은내에 가자', done: 'river_in_done', at: { gp: [95, 8] } },
      { t: '불길 너머 연꽃 항아리를 찾자', done: 'join_iseul', at: { gp: [95, 8], river: [12, 6] } },
      { t: '마른 폭포의 가뭄 귀신 한발을 물리치자', done: 'c2done', at: { gp: [95, 8], river: [38, 6] } },
      { t: '공원 숲 웅덩이로 도깨비숲에 가자', done: 'forest_in_done', at: { gp: [52, -47] } },
      { t: '숲속 서낭나무를 찾아가자', done: 'sin_done', at: { gp: [52, -47], forest: [8, -8] } },
      { t: '숲 끝에서 기다리는 깨비를 만나자', done: 'c3done', at: { gp: [52, -47], forest: [38, 0] } },
      { t: '뒷산 웅덩이로 바위산에 가자', done: 'mtn_in_done', at: { gp: [-97, -26] } },
      { t: '산꼭대기 바위 틈의 금빛을 살펴보자', done: 'kum_done', at: { gp: [-97, -26], mountain: [29, 6] } },
      { t: '산꼭대기의 먹나무를 물리치자', done: 'c4done', at: { gp: [-97, -26], mountain: [38, 0] } },
      { t: '서예 학원 백운 선생님께 가 보자', done: 'dirs_q', at: { gp: [44.5, -4.3] } },
      { t: '동네 네 귀퉁이의 방위석(東西南北)을 깨우자', done: 'dirs_done', at: { gp: 'dir' } },
      { t: '공원 새싹으로 가자', done: 'mid_done', at: { gp: [61, -42] } },
      { t: '상가 거리에 나타난 지우개 거인을 막자!', done: 'eraser_done', at: { gp: [26, -3.2] } },
      { t: '테크노밸리 연구원 누나를 만나자', done: 'q_sci', at: { gp: [9, -47] } },
      { t: '엘리베이터 앞에서 上을 써서 옥상으로!', done: 'elev', at: { gp: [15, -51.3] } },
      { t: '구름봉의 흑운룡을 물리치자', done: 'c5done', at: { gp: [15, -47.5], sky: [38, 0] } },
      { t: '새싹 위 붉은 웅덩이로 묵왕성에 가자', done: 'c6done', at: { gp: [61, -39], castle: [38, 0] } },
      { t: '관평동 곳곳의 글자 비석을 모두 찾아보자', done: 'never', at: {} }
    ] },
    { id: 'kong', title: '놀이터 숫자 놀이', giver: '콩이', req: 'p_done', steps: [{ t: '놀이터의 콩이에게 말을 걸자', done: 'kong_t', at: { gp: [-49.3, 37.6] } }, { t: '그네를 차지한 먹방울 셋을 물리치자', done: 'q_kong', at: { gp: [-49.3, 41.6] } }] },
    { id: 'gm', title: '문방구 공책 숫자', giver: '문방구 할머니', req: 'p_done', steps: [{ t: '문방구 할머니를 돕자', done: 'q_gm1', at: { gp: [17, -4.7] } }, { t: '불꽃골에 다녀온 뒤 다시 찾아가자', done: 'q_gm2', at: { gp: [17, -4.7] }, req: 'c1done' }] },
    { id: 'guard', title: '주차장의 먹물 생쥐', giver: '경비 아저씨', req: 'p_done', steps: [{ t: '아파트 경비 아저씨께 가 보자', done: 'q_guard1', at: { gp: [-36.3, 26.4] } }, { t: '주차장의 먹물 생쥐를 물리치자', done: 'q_guard', at: { gp: [-49.5, 24.8] } }] },
    { id: 'coach', title: '운동장을 되찾아라', giver: '체육 선생님', req: 'c1done', steps: [{ t: '학교 운동장의 체육 선생님께 가자', done: 'coach_t', at: { gp: [-18, 15] } }, { t: '운동장의 먹물 괴물을 물리치자', done: 'q_coach', at: { gp: [-24, 21] } }] }
  ];

  // 동네 아이·친구의 바뀌는 대사
  const LINES = {
    kongline: S => S.flags.done ? '다음엔 나도 한자 시험 볼 거야! 8급부터!' : S.flags.c3done ? '깨비가 놀이터에서 그네 타는 거 봤어! 도깨비도 그네를 좋아하나 봐!' : '숫자 한자 외우기 내기 할래? 일, 이, 삼, 사, 오!',
    kidline: S => S.flags.done ? '새싹이 금빛 나무가 됐어요! 우와!' : S.flags.c2done && !S.flags.c3done ? '공원 숲에서 히히히 웃음소리가 들려요…' : '새싹이 가끔 반짝반짝 빛나요. 신기하죠?'
  };

  // 장면에 쓰이는 추가 소품 (콘텐츠 팩이 소품도 더할 수 있다)
  const PROPS = {
    cave: () => { const W = window.WORLD, M = window.MODELS, g = new THREE.Group(); for (let i = 0; i < 7; i++) M.put(g, M.ROCK(2.2, '#6a5e56'), [0, 1 + Math.sin(i / 6 * Math.PI) * 4, -9 + i * 3]); M.put(g, M.SPH(3, '#0a0808'), [-0.5, 1, 0], [0.4, 1, 1]); void W; g.userData.box = [3, 22]; return g; },
    falls: o => { const M = window.MODELS, g = new THREE.Group(); M.put(g, M.BOX(4, 8, 12, '#8a8070', { roughness: 0.95 }), [2, 4, 0]); const f = M.put(g, M.BOX(0.4, 7.6, 4, o.wet ? '#bfefff' : '#6a5e50', o.wet ? { emissive: '#7fd8ff', emissiveIntensity: 0.3 } : null), [-0.1, 3.8, 0]); void f; g.userData.box = [4, 12]; return g; },
    peaks: () => { const M = window.MODELS, g = new THREE.Group(); [[-20, 14, 16], [0, 20, 22], [22, 15, 17], [40, 12, 14], [-40, 12, 13]].forEach(([x, h, r]) => M.put(g, M.CONE(r * 0.6, h, '#9aa4ae', { flatShading: true }, 7), [x, h / 2, 0])); return g; },
    ruin: () => { const M = window.MODELS, g = new THREE.Group(); for (let i = 0; i < 5; i++) M.put(g, M.BOX(1.6, 1.2 + (i % 3) * 0.5, 1.2, '#9a958a', { roughness: 0.95 }), [-4 + i * 2, 0.6, 0]); g.userData.box = [10, 1.4]; return g; },
    crystal: o => { const M = window.MODELS, g = new THREE.Group(); M.put(g, M.ROCK(1.2, '#7a746b'), [0, 0.8, 0]); if (o.lit) { const c = M.put(g, M.CONE(0.35, 1.2, '#ffd84a', M.GLOW('#ffb020', 1.6), 6), [0.3, 1.9, 0]); c.castShadow = false; } g.userData.r = 1.2; return g; }
  };

  window.GAME_PACKS = window.GAME_PACKS || [];
  window.GAME_PACKS.push({ id: 'base', version: 1, areas: { gp, fire, river, forest, mountain, sky, castle }, themes: TH, scripts: SC, interludes: INTERLUDES, quests: QUESTS, lines: LINES, props: PROPS });
})();

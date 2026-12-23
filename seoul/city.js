/* 2부 후보 도시 서울 — 장소 자료와 모형. 화면은 jagae/scene.js가 그린다. */
(function () {
  if (!window.CRAFT) return;
  const { T, mat, put, gold, box, cyl, hanok, PEARL, STONE, TILE, RED, GLOW } = window.CRAFT;
  const PLACES = [
    { id: 'station', side: 'left', no: '一', name: '서울역', at: 'station', lift: 7, view: [27, 0.35, 0.95], text: '댕— 종소리와 함께 시계가 거꾸로 돌아요. 대전에서 온 기차가 뒤로 가기 시작했어요!', word: '時間', read: ['때 시 · 사이 간', '시간'] },
    { id: 'gate', no: '二', name: '광화문 · 경복궁', at: 'gate', lift: 6.5, view: [31, 0.4, 0.92], text: '문패가 뒤집혀 커다란 문이 열리지 않아요. 수문장은 틀린 말을 하고 얼굴이 빨개졌어요.', word: '正直', read: ['바를 정 · 곧을 직', '정직'] },
    { id: 'memorial', no: '三', name: '용산 전쟁기념관', at: 'memorial', lift: 5.5, view: [26, 0.25, 0.92], text: '꼭 붙어 있던 兄과 弟가 남쪽과 북쪽으로 멀리 떨어졌어요. 다시 만나게 해 주세요.', word: '平安', read: ['평평할 평 · 편안 안', '평안'] },
    { id: 'han', no: '四', name: '한강', at: 'bridge', lift: 5, view: [30, 0.75, 1.0], text: '강물이 멈추고 다리가 끊겼어요. 다리를 이으면 무지개 분수가 켜지고, 라면도 보글보글!', word: '漢江', read: ['한수 한 · 강 강', '한강'] },
    { id: 'park', no: '五', name: '잠실 놀이공원', at: 'park', lift: 8.5, view: [32, -0.3, 0.98], text: '뒤죽이가 놀이기구를 몽땅 섞어 놓았어요. 틀려도 괜찮아요, 다시 고치면 되니까요!', word: '自力', read: ['스스로 자 · 힘 력', '자력 (스스로의 힘)'] },
    { id: 'namsan', name: '남산타워', at: 'namsan', lift: 8.2, view: [30, 0.3, 1.02], text: '기차 창밖으로 보이던 바로 그 산이에요. 글자 하나가 바뀌면 산도 바뀐대요.', word: '南山', read: ['남녘 남 · 메 산', '남산'], swap: { name: '앗, 남산이 화산으로!', text: '南이 火로 바뀌자 산꼭대기에서 연기가 퐁퐁 솟아나요. 글자를 고쳐서 산을 되돌려 주세요!', word: '火山', read: ['불 화 · 메 산', '화산'], go: '南을 火로 바꿔 보기', back: '南으로 고치기' } },
    { id: 'stadium', side: 'left', name: '잠실야구장', at: 'stadium', lift: 4.5, view: [24, 0.1, 0.9], text: '왼쪽과 오른쪽이 바뀌면 주자는 어디로 뛸까요? 다음에 열릴 곳이에요.', word: '左右', read: ['왼 좌 · 오른 우', '좌우'] }
  ];
  const L = {
    station() {   // 옛 서울역: 붉은 벽돌, 흰 띠, 푸른 돔
      const g = new T.Group(), B = '#a4513c';
      put(g, box(9.4, 0.25, 4.2), STONE, 0, 0.12); put(g, box(7.6, 1.5, 2.5), B, 0, 1); put(g, box(7.8, 0.14, 2.7), PEARL, 0, 1.0); put(g, box(7.8, 0.16, 2.7), PEARL, 0, 1.8);
      [-3, 3].forEach(x => { put(g, box(1.7, 2.1, 2.9), B, x, 1.3); put(g, box(1.85, 0.16, 3.05), PEARL, x, 2.4); put(g, new T.ConeGeometry(1.25, 0.7, 4), '#4f7f78', x, 2.83).rotation.y = Math.PI / 4; });
      put(g, box(2.6, 2.9, 3), B, 0, 1.6); put(g, box(2.8, 0.18, 3.2), PEARL, 0, 3.1);
      const arch = put(g, cyl(0.82, 0.82, 0.12, 32), mat('#ffcf80', GLOW), 0, 2.0, 1.5); arch.rotation.x = Math.PI / 2; put(g, box(1.64, 0.9, 0.12), mat('#ffcf80', GLOW), 0, 1.5, 1.5);
      put(g, cyl(1.05, 1.15, 0.5, 8), PEARL, 0, 3.4); put(g, new T.SphereGeometry(1.12, 32, 16, 0, 7, 0, Math.PI / 2), mat('#4f8f86', { roughness: 0.35, metalness: 0.3 }), 0, 3.62); put(g, cyl(0.12, 0.16, 0.5, 8), PEARL, 0, 4.9); put(g, new T.ConeGeometry(0.1, 0.6, 8), gold(), 0, 5.4);
      const clock = put(g, cyl(0.36, 0.36, 0.1, 32), mat('#fffbe9', { emissive: '#fff1c4', emissiveIntensity: 0.6 }), 0, 2.72, 1.56); clock.rotation.x = Math.PI / 2; [[0, 0.22], [2.1, 0.16]].forEach(([a, l]) => { const h = put(g, box(0.05, l, 0.03), '#17292b', Math.sin(a) * l / 2, 2.72 + Math.cos(a) * l / 2, 1.64); h.rotation.z = -a; });
      for (let i = 0; i < 4; i++) [-1, 1].forEach(s => put(g, box(0.24, 0.5, 0.06), mat('#ffcf80', GLOW), s * (1.55 + (i % 2) * 0.42), 0.68 + (i > 1 ? 0.72 : 0), 1.27));
      return g;
    },
    gate() {   // 광화문: 돌 축대, 무지개문 셋, 두 층 지붕 + 뒤쪽 근정전
      const g = new T.Group(); put(g, box(7.2, 0.15, 13), '#4f6a62', 0, 0.07, -4.5);
      const s = new T.Shape(); s.moveTo(-3.1, 0); s.lineTo(-2.95, 1.75); s.lineTo(2.95, 1.75); s.lineTo(3.1, 0); [[0, 0.46, 0.85], [-1.6, 0.36, 0.7], [1.6, 0.36, 0.7]].forEach(([x, r, h]) => { const p = new T.Path(); p.moveTo(x - r, 0.01); p.lineTo(x - r, h); p.absarc(x, h, r, Math.PI, 0, true); p.lineTo(x + r, 0.01); s.holes.push(p); });
      put(g, new T.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: false, curveSegments: 16 }), STONE, 0, 0.15, -0.95); put(g, box(6.1, 0.18, 2.05), PEARL, 0, 1.98);
      hanok(g, 4.7, 1.35, 2.07, 0.62, 0.62); hanok(g, 3.7, 1.0, 2.95, 0.5, 0.95);
      [-1, 1].forEach(k => { put(g, box(2.2, 0.75, 0.3), STONE, k * 4.1, 0.5); const w = put(g, new T.CylinderGeometry(0.01, 0.34, 0.22, 4), TILE, k * 4.1, 0.98); w.scale.set(4.5, 1, 0.9); w.rotation.y = 0; });
      put(g, box(4.4, 0.3, 3.2), STONE, 0, 0.3, -8); put(g, box(3.7, 0.3, 2.6), PEARL, 0, 0.6, -8); hanok(g, 3.1, 1.7, 0.75, 0.75, 0.6, -8); hanok(g, 2.4, 1.2, 1.7, 0.45, 1, -8);
      return g;
    },
    memorial() {   // 전쟁기념관: 긴 기둥 회랑과 '형제의 상'
      const g = new T.Group(); put(g, box(9.6, 0.25, 6.4), '#5d766d', 0, 0.12, 0.6); put(g, box(9, 0.25, 2.8), STONE, 0, 0.37, -1.1);
      put(g, box(3.6, 1.9, 2.2), PEARL, 0, 1.4, -1.2); put(g, box(4.1, 0.28, 2.7), STONE, 0, 2.45, -1.2); put(g, cyl(0.95, 1.15, 0.3, 32), PEARL, 0, 2.72, -1.2); put(g, new T.SphereGeometry(0.95, 32, 12, 0, 7, 0, Math.PI / 2), mat('#7fa39b', { metalness: 0.35, roughness: 0.35 }), 0, 2.86, -1.2).scale.y = 0.55;
      for (let i = 0; i < 6; i++) put(g, cyl(0.12, 0.14, 1.8, 12), PEARL, -1.5 + i * 0.6, 1.4, 0.05);
      [-1, 1].forEach(k => { put(g, box(2.5, 1.1, 1.7), PEARL, k * 3.1, 1.0, -1.3); put(g, box(2.7, 0.18, 2.1), STONE, k * 3.1, 1.62, -1.25); for (let i = 0; i < 5; i++) put(g, cyl(0.08, 0.08, 1.05, 10), PEARL, k * (2.1 + i * 0.5), 1.0, -0.3); });
      const dome = put(g, new T.SphereGeometry(0.85, 32, 16, 0, 7, 0, Math.PI / 2), mat('#8c9a90', { roughness: 0.8 }), 2.6, 0.22, 2.4); dome.scale.y = 0.75;
      [[-0.17, '#5c6f5a', 0.12, 1], [0.17, '#77694f', -0.16, 0.86]].forEach(([x, c, r, s]) => { const p = new T.Group(); put(p, new T.CapsuleGeometry(0.17, 0.42, 6, 12), c, 0, 0.42); put(p, new T.SphereGeometry(0.16, 16, 12), '#e9c6a2', 0, 0.92); put(p, new T.SphereGeometry(0.17, 16, 8, 0, 7, 0, 1.4), c, 0, 0.97); const a = put(p, new T.CapsuleGeometry(0.06, 0.34, 4, 8), c, -Math.sign(x) * 0.2, 0.62, 0.14); a.rotation.z = Math.PI / 2; p.position.set(2.6 + x, 0.84, 2.4); p.rotation.z = -r; p.scale.setScalar(s); g.add(p); });
      return g;
    },
    bridge(a, b) {   // 두 층 다리와 무지개 분수 (a, b: 다리 두 끝)
      const g = new T.Group(), len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      put(g, box(len, 0.14, 0.95), PEARL, 0, 1.25); put(g, box(len, 0.1, 0.6), STONE, 0, 0.42); [-0.5, 0.5].forEach(z => put(g, box(len, 0.06, 0.05), gold(), 0, 1.4, z));
      for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * len * 0.94; put(g, box(0.16, 1.2, 0.7), STONE, x, 0.6); }
      g.rotation.y = -ang; const jets = new T.Group(); g.add(jets); const n = 44;
      for (let i = 0; i < n; i++) [-1, 1].forEach(s => { const x = (i / (n - 1) - 0.5) * len * 0.72, c = new T.QuadraticBezierCurve3(new T.Vector3(x, 1.3, s * 0.5), new T.Vector3(x, 1.95, s * 1.5), new T.Vector3(x, 0.05, s * 2.2)); const m = new T.Mesh(new T.TubeGeometry(c, 12, 0.045, 5), new T.MeshBasicMaterial({ color: new T.Color().setHSL(i / n * 0.86, 0.75, 0.68), transparent: true, opacity: 0.75, toneMapped: false })); m.userData.i = i; jets.add(m); });
      g.userData.jets = jets; return g;
    },
    park() {   // 놀이공원: 뾰족 성, 관람차, 열기구
      const g = new T.Group(), W = '#f3e6e4', cone = '#4f7fa8', pink = '#c98aa0';
      put(g, cyl(5, 5.2, 0.35, 48), '#5f8a78', 0, 0.17); put(g, box(3.4, 1.4, 2.2), W, 0, 1.05); put(g, box(3.6, 0.14, 2.4), PEARL, 0, 1.8);
      [[-1.7, 1.1, 2.4, 0.45], [1.7, 1.1, 2.4, 0.45], [-1.1, -0.9, 3.2, 0.42], [1.1, -0.9, 3.2, 0.42], [0, -0.2, 4.3, 0.62], [-0.7, 0.5, 2.9, 0.3], [0.7, 0.5, 2.9, 0.3]].forEach(([x, z, h, r], i) => { put(g, cyl(r, r * 1.05, h, 20), W, x, 0.35 + h / 2, z); put(g, cyl(r * 1.18, r * 1.02, 0.18, 20), gold(), x, 0.35 + h, z); put(g, new T.ConeGeometry(r * 1.2, r * 3, 20), i % 2 ? cone : pink, x, 0.44 + h + r * 1.5, z); put(g, new T.SphereGeometry(0.07, 8, 8), gold(), x, 0.5 + h + r * 3, z); put(g, box(0.16, 0.34, 0.05), mat('#ffcf80', GLOW), x, h * 0.75, z + r * 1.03); });
      const door = put(g, cyl(0.45, 0.45, 0.1, 24), mat('#ffcf80', GLOW), 0, 1.0, 1.12); door.rotation.x = Math.PI / 2; put(g, box(0.9, 0.7, 0.1), mat('#ffcf80', GLOW), 0, 0.7, 1.12);
      const wheel = new T.Group(); wheel.position.set(3.4, 2.4, -1.6); g.add(wheel); [1.75, 1.45].forEach(r => put(wheel, new T.TorusGeometry(r, 0.05, 8, 48), gold())); const cabs = [];
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; const s = put(wheel, cyl(0.025, 0.025, 1.75, 6), PEARL, Math.cos(a) * 0.87, Math.sin(a) * 0.87); s.rotation.z = a - Math.PI / 2; cabs.push(put(wheel, new T.SphereGeometry(0.2, 12, 10), ['#c8372d', '#e0b455', '#6fae9c', '#5f8fbf'][i % 4], Math.cos(a) * 1.75, Math.sin(a) * 1.75)); }
      [-0.7, 0.7].forEach(x => { const l = put(g, cyl(0.07, 0.07, 2.6, 8), PEARL, 3.4 + x / 2, 1.3, -1.75); l.rotation.z = x * 0.36; });
      const bal = new T.Group(); [[-3.4, 4.6, 0.6, '#c8372d'], [-2.6, 6.2, -1.4, '#e0b455']].forEach(([x, y, z, c]) => { const b = put(bal, new T.SphereGeometry(0.6, 24, 16), c, x, y, z); b.scale.y = 1.15; put(bal, new T.TorusGeometry(0.6, 0.04, 6, 32), PEARL, x, y, z); put(bal, box(0.24, 0.2, 0.24), '#8a6a44', x, y - 1.05, z); }); g.add(bal);
      g.userData = { wheel, bal }; return g;
    },
    tower() { const g = new T.Group(), pts = [[0.95, 0], [1.0, 1.6], [0.88, 4.5], [0.62, 7.4], [0.3, 9.4], [0.12, 9.9]].map(p => new T.Vector2(...p)); put(g, new T.LatheGeometry(new T.SplineCurve(pts).getPoints(24), 28), mat('#a9cbd0', { metalness: 0.6, roughness: 0.22, side: T.DoubleSide })); for (let i = 1; i < 9; i++) { const r = new T.SplineCurve(pts).getPoint(i / 10); put(g, new T.TorusGeometry(r.x + 0.01, 0.025, 6, 32), mat('#ffcf80', GLOW), 0, r.y).rotation.x = Math.PI / 2; } return g; },
    stadium() { const g = new T.Group(); put(g, cyl(3.1, 2.8, 1.3, 48, 1), PEARL, 0, 0.65); const top = put(g, new T.TorusGeometry(2.85, 0.28, 10, 56), '#7fa39b', 0, 1.35); top.rotation.x = Math.PI / 2; put(g, cyl(2.4, 2.4, 0.06, 48), '#5d9a63', 0, 1.33); const d = put(g, new T.CircleGeometry(1.5, 24, Math.PI / 4, Math.PI / 2), mat('#b98a5c'), 0, 1.37, 1.5); d.rotation.x = -Math.PI / 2; [0.8, 2.3, 3.9, 5.5].forEach(a => { put(g, cyl(0.06, 0.06, 2.9, 8), STONE, Math.cos(a) * 3.1, 1.5, Math.sin(a) * 3.1); put(g, box(0.75, 0.38, 0.1), mat('#fff6da', { emissive: '#fff1c4', emissiveIntensity: 1.2 }), Math.cos(a) * 3.05, 3.05, Math.sin(a) * 3.05).lookAt(0, 1.2, 0); }); return g; },
    namsan() { const g = new T.Group(); put(g, cyl(0.85, 0.95, 0.35, 24), STONE, 0, 0.17); put(g, cyl(0.2, 0.32, 3.4, 20), PEARL, 0, 2); put(g, cyl(0.85, 0.5, 0.4, 28), '#5d7d80', 0, 3.5); put(g, cyl(0.87, 0.87, 0.24, 28), mat('#ffcf80', GLOW), 0, 3.8); put(g, cyl(0.6, 0.85, 0.3, 28), PEARL, 0, 4.06); put(g, cyl(0.62, 0.62, 0.16, 28), mat('#ffcf80', GLOW), 0, 4.28); put(g, cyl(0.3, 0.6, 0.25, 24), PEARL, 0, 4.48); put(g, cyl(0.07, 0.13, 1.5, 10), RED, 0, 5.3); put(g, cyl(0.025, 0.06, 1.3, 8), PEARL, 0, 6.7); return g; }
  };
  let jets, park;
  window.CITY = {
    map: 'seoul/map.json', places: PLACES, ex: 0.084, bh: [0.017, 0.15],
    flat: { station: 9, gate: 12, memorial: 9, stadium: 6, park: 9 }, clear: { station: 6, gate: 8, hall: 6, memorial: 6.5, stadium: 4, park: 6, tower: 2.5, namsan: 3 }, big: 0.75,
    home: wide => wide < 1 ? { x: 34, z: 14, y: 0, d: Math.min(400, 195 / wide), a: 0.72, e: 1.0 } : { x: 38, z: 13, y: 0, d: wide < 1.4 ? 275 : 214, a: 0.1, e: 0.98 },
    build(add, D) {
      const jam = D.places.jamsugyo, mid = b => [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2], dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      const banpo = D.bridges.slice().sort((a, b) => dist(mid(a), jam) - dist(mid(b), jam))[0]; D.places.bridge = mid(banpo); D.bridges = D.bridges.filter(b => b !== banpo);
      add('station', L.station()).rotation.y = 0.35; add('gate', L.gate()); add('memorial', L.memorial()).rotation.y = 0.15; add('namsan', L.namsan()); add('stadium', L.stadium()); park = add('park', L.park(), 0.05).userData; add('tower', L.tower()); jets = add('bridge', L.bridge(...banpo), 0, true).userData.jets;
    },
    tick(t) { park.wheel.rotation.z = t * 0.25; park.bal.position.y = Math.sin(t * 0.7) * 0.25; jets.children.forEach(m => { m.scale.y = 0.9 + 0.12 * Math.sin(t * 2 + m.userData.i * 0.35); }); }
  };
})();

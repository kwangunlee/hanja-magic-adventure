/* 한자 마법 대모험 2 — 3D 지형과 소품 (지역 데이터로 장면을 만든다) */
(function () {
  const T = THREE, M = window.MODELS;
  const { mat, BOX, CYL, CONE, SPH, ROCK, TOR, put, GLOW, textTex, geo } = M;
  const rng = seed => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  function mesh(g, m, shadow = true) { const x = new T.Mesh(g, m); x.castShadow = shadow; x.receiveShadow = true; return x; }

  // 선(폴리라인)을 따라 띠 모양 바닥 만들기: 도로, 하천, 산책로
  function ribbon(pts, w, color, y = 0.02, o = {}) {
    const pos = [], idx = [], flow = []; let run = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      if (i) run += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      pos.push(p[0] - dz * w / 2, y, p[1] + dx * w / 2, p[0] + dz * w / 2, y, p[1] - dx * w / 2); flow.push(run, 0, run, 1);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    // 삼각형이 늘 위를 보게 감는 방향을 맞춘다 (선의 방향에 따라 뒤집혀 안 보이는 일이 없게)
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3; const up = (pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) > 0; if (!up) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    if (o.flow) g.setAttribute('flow', new T.Float32BufferAttribute(flow, 2));
    const mo = Object.assign({ roughness: 0.9 }, o); delete mo.flow;
    const m = new T.Mesh(g, mat(color, mo)); m.receiveShadow = true; return m;
  }
  // 창문 무늬 텍스처
  const winCache = {};
  function winTex(wall, win, cols, rows) {
    const k = wall + win + cols + rows; if (winCache[k]) return winCache[k];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d');
    c.fillStyle = wall; c.fillRect(0, 0, 256, 256);
    const cw = 256 / cols, rh = 256 / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { c.fillStyle = win; c.fillRect(i * cw + cw * 0.2, j * rh + rh * 0.22, cw * 0.6, rh * 0.5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(i * cw + cw * 0.22, j * rh + rh * 0.24, cw * 0.18, rh * 0.46); }
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; winCache[k] = t; return t;
  }
  function label3d(text, o = {}) {
    const t = textTex(text, Object.assign({ w: 512, h: 128, size: 70, font: 'Jua, sans-serif', weight: 400, color: '#1d1714', bg: o.bg || '#fff6e2' }, o));
    const m = new T.Mesh(geo('lbl' + (o.wd || 2.4) + (o.ht || 0.6), () => new T.PlaneGeometry(o.wd || 2.4, o.ht || 0.6)), new T.MeshStandardMaterial({ map: t, roughness: 0.7 }));
    return m;
  }
  function sprite(text, o = {}) {
    const t = textTex(text, Object.assign({ w: 256, h: 256, size: 170, color: '#fff', stroke: 14, strokeColor: '#2b1d16' }, o));
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    s.scale.setScalar(o.s || 1.2); return s;
  }

  // ---------- 소품 ----------
  const P = {};
  P.tree = (o = {}) => { const g = new T.Group(); put(g, CYL(0.18, 0.26, 1.6, '#7a5236'), [0, 0.8, 0]); const c = o.col || '#5fae4e'; put(g, SPH(1.1, c, { roughness: 0.85 }), [0, 2.2, 0]); put(g, SPH(0.8, c, { roughness: 0.85 }), [0.6, 2.7, 0.2]); put(g, SPH(0.75, c, { roughness: 0.85 }), [-0.5, 2.8, -0.2]); g.userData.r = 0.6; return g; };
  P.blossom = () => P.tree({ col: '#ffb8cf' });
  P.deadtree = () => { const g = new T.Group(); put(g, CYL(0.15, 0.24, 2.2, '#5a4636'), [0, 1.1, 0]); [[0.6, 1.8, -0.7], [-0.5, 2.0, 0.8], [0.2, 2.4, -0.3]].forEach(([x, y, r]) => put(g, CYL(0.05, 0.09, 1.2, '#5a4636'), [x * 0.5, y, 0], 1, [0, 0, r])); g.userData.r = 0.5; return g; };
  P.pine = (o = {}) => { const g = new T.Group(); put(g, CYL(0.15, 0.22, 1.2, '#6a4030'), [0, 0.6, 0]); const c = o.col || '#3f7a4a'; put(g, CONE(1.1, 1.6, c, { roughness: 0.85 }), [0, 1.7, 0]); put(g, CONE(0.85, 1.4, c, { roughness: 0.85 }), [0, 2.5, 0]); put(g, CONE(0.55, 1.1, c, { roughness: 0.85 }), [0, 3.2, 0]); g.userData.r = 0.6; return g; };
  P.bush = (o = {}) => { const g = new T.Group(); const c = o.col || '#4f9a45'; put(g, SPH(0.6, c, { roughness: 0.9 }), [0, 0.45, 0]); put(g, SPH(0.45, c, { roughness: 0.9 }), [0.5, 0.35, 0.1]); put(g, SPH(0.4, c, { roughness: 0.9 }), [-0.45, 0.3, -0.1]); g.userData.r = 0.7; return g; };
  P.rock = (o = {}) => { const g = new T.Group(); put(g, ROCK(o.s || 0.8, o.col || '#9a958a'), [0, (o.s || 0.8) * 0.6, 0], [1, 0.75, 1]); g.userData.r = (o.s || 0.8); return g; };
  P.bench = () => { const g = new T.Group(); put(g, BOX(1.8, 0.1, 0.5, '#b07a4a'), [0, 0.5, 0]); put(g, BOX(1.8, 0.4, 0.08, '#b07a4a'), [0, 0.8, -0.22]); [-0.75, 0.75].forEach(x => put(g, BOX(0.08, 0.5, 0.45, '#3a3a40'), [x, 0.25, 0])); g.userData.r = 0.8; return g; };
  P.lamp = (o={}) => {
    const g=new T.Group(),x=o.wall?1.13:0,z=o.wall?-.48:0;
    const brass='#dfa44f',iron='#24404a';
    M.batchDollParts(g,'lamp-'+!!o.wall,p=>{
      if(o.wall){
        put(p,M.SBOX(.13,.17,.88,iron),[x,2.89,z-.38]);
        put(p,M.SBOX(.15,.54,.18,brass),[x,2.7,z-.72]);
      }else{
        put(p,CYL(.055,.085,2.67,iron),[x,1.33,z]);
        put(p,CYL(.131,.193,.45,iron),[x,.225,z]);
        for(const y of [.47,2.59])put(p,CYL(.136,.136,.08,brass),[x,y,z]);
      }
      put(p,CYL(.203,.136,.11,iron),[x,2.62,z]);
      put(p,CYL(.136,.248,.14,iron),[x,3.11,z]);
      put(p,CONE(.089,.164,brass),[x,3.23,z]);
      for(const k of [-1,1])put(p,CYL(.02,.018,.47,iron),[x+k*.153,2.84,z]);
    });
    const bulb=put(g,CYL(.167,.136,.42,'#fff2bf',GLOW('#ffe09b',.69),8),[x,2.86,z]);
    bulb.material=bulb.material.clone();g.userData.streetLamp=bulb;g.userData.r=.25;
    return g;
  };
  P.fence = (o = {}) => { const g = new T.Group(), L = o.len || 6; put(g, BOX(L, 0.08, 0.08, '#e9e2d0'), [0, 0.8, 0]); put(g, BOX(L, 0.08, 0.08, '#e9e2d0'), [0, 0.45, 0]); for (let i = 0; i <= L; i += 1) put(g, BOX(0.1, 1.0, 0.1, '#e9e2d0'), [-L / 2 + i, 0.5, 0]); g.userData.box = [L, 0.4]; return g; };
  P.slide = () => { const g = new T.Group(); put(g, BOX(1.2, 2.2, 1.2, '#ff7a5a'), [0, 1.1, 0]); put(g, BOX(1.0, 0.12, 3.4, '#ffd23f'), [0, 1.05, 1.9], 1, [-0.55, 0, 0]); put(g, BOX(1.0, 0.08, 1.5, '#4cc26a'), [0, 1.2, -1.2], 1, [0.9, 0, 0]); g.userData.r = 1.4; return g; };
  P.swing = () => { const g = new T.Group(); [-1.4, 1.4].forEach(x => { put(g, CYL(0.07, 0.07, 2.8, '#3f8cff'), [x, 1.3, 0.5], 1, [0.3, 0, 0]); put(g, CYL(0.07, 0.07, 2.8, '#3f8cff'), [x, 1.3, -0.5], 1, [-0.3, 0, 0]); }); put(g, CYL(0.07, 0.07, 3, '#3f8cff'), [0, 2.6, 0], 1, [0, 0, Math.PI / 2]); [-0.6, 0.6].forEach(x => { put(g, CYL(0.015, 0.015, 1.8, '#9aa4ae'), [x - 0.2, 1.7, 0]); put(g, CYL(0.015, 0.015, 1.8, '#9aa4ae'), [x + 0.2, 1.7, 0]); put(g, BOX(0.5, 0.06, 0.25, '#ff7a5a'), [x, 0.8, 0]); }); g.userData.box = [3.2, 1.4]; return g; };
  P.sandbox = () => { const g = new T.Group(); put(g, BOX(4, 0.25, 4, '#e8d29a', { roughness: 1 }), [0, 0.12, 0]); put(g, BOX(4.2, 0.3, 0.2, '#b07a4a'), [0, 0.15, 2.1]); put(g, BOX(4.2, 0.3, 0.2, '#b07a4a'), [0, 0.15, -2.1]); return g; };
  P.windmill = () => { const g = new T.Group(); put(g, CYL(0.06, 0.06, 2.2, '#e9e2d0'), [0, 1.1, 0]); const r = new T.Group(); r.position.set(0, 2.2, 0.08); g.add(r); ['#ff5a5a', '#ffd23f', '#4cc26a', '#3f8cff'].forEach((c, i) => put(r, BOX(0.18, 0.7, 0.02, c), [Math.sin(i * Math.PI / 2) * 0.35, Math.cos(i * Math.PI / 2) * 0.35, 0], 1, [0, 0, -i * Math.PI / 2])); g.userData.spin = r; g.userData.r = 0.3; return g; };
  P.car = (o = {}) => { const g = new T.Group(), c = o.col || '#e8452b'; put(g, BOX(3.6, 0.8, 1.7, c, { metalness: 0.3, roughness: 0.35 }), [0, 0.7, 0]); put(g, BOX(2.0, 0.7, 1.55, '#bfe6ff', { metalness: 0.2, roughness: 0.15 }), [-0.2, 1.4, 0]); [[-1.1, 0.85], [1.1, 0.85], [-1.1, -0.85], [1.1, -0.85]].forEach(([x, z]) => put(g, CYL(0.35, 0.35, 0.25, '#222'), [x, 0.35, z], 1, [Math.PI / 2, 0, 0])); g.userData.box = [3.6, 1.8]; return g; };
  P.flowers = (o = {}) => { const g = new T.Group(); put(g, BOX(o.w || 3, 0.3, o.d || 1.2, '#8a5a36'), [0, 0.15, 0]); const r = rng(o.seed || 3); for (let i = 0; i < 14; i++) put(g, SPH(0.13, ['#ff7ab8', '#ffd23f', '#ff5a5a', '#ffffff'][i % 4]), [(r() - 0.5) * (o.w || 3) * 0.9, 0.42, (r() - 0.5) * (o.d || 1.2) * 0.8]); g.userData.box = [o.w || 3, o.d || 1.2]; return g; };
  P.sign = (o={}) => {
    const g=new T.Group(),shop=o.text==='상가 거리',z=shop?-1.31:0,wood='#704634';
    M.batchDollParts(g,'waypost-'+shop,p=>{
      put(p,CYL(.072,.109,2.75,wood),[-.94,1.38,z]);
      put(p,CYL(.165,.195,.32,'#4d5a59'),[-.94,.16,z]);
      put(p,BOX(2.57,.13,.16,wood),[0,2.72,z]);
      for(const x of [-.76,.76])put(p,CYL(.024,.024,.31,'#b98539'),[x,2.57,z]);
      put(p,BOX(2.42,.71,.12,'#c88a36'),[0,2.17,z]);
      put(p,CONE(.178,.2,'#e6a844'),[-.94,2.89,z]);
    });
    const l=label3d(o.text||'',{wd:2.28,ht:.59,size:87,color:'#fff2cf',bg:'#1c625a'});
    l.position.set(0,2.17,z+.081);g.add(l);g.userData.r=.3;return g;
  };
  P.reeds = () => { const g = new T.Group(); for (let i = 0; i < 6; i++) { put(g, CYL(0.025, 0.03, 1.4, '#8aa850'), [(i - 2.5) * 0.15, 0.7, (i % 2) * 0.1], 1, [0, 0, (i - 2.5) * 0.06]); put(g, CAPS(0.06, 0.2, '#8a5a36'), [(i - 2.5) * 0.15 + (i - 2.5) * 0.05, 1.45, (i % 2) * 0.1]); } return g; };
  function CAPS(r, h, c) { return M.CAP(r, h, c); }
  P.mushroom = (o = {}) => { const g = new T.Group(), s = o.s || 1; put(g, CYL(0.12 * s, 0.16 * s, 0.5 * s, '#f4ecd8'), [0, 0.25 * s, 0]); put(g, M.CAPSPH(0.42 * s, 0.5, o.col || '#e04848'), [0, 0.45 * s, 0]); for (let i = 0; i < 4; i++) put(g, SPH(0.06 * s, '#fff'), [Math.cos(i * 1.6) * 0.25 * s, 0.75 * s, Math.sin(i * 1.6) * 0.25 * s]); g.userData.r = 0.4 * s; return g; };
  P.wisp = () => { const g = new T.Group(); const s = put(g, SPH(0.25, '#9fe6ff', GLOW('#40c0ff', 2)), [0, 1.8, 0]); s.castShadow = false; const l = new T.PointLight('#60d0ff', 0.8, 6); l.position.set(0, 1.8, 0); g.add(l); g.userData.bob = s; return g; };
  P.stack = () => { const g = new T.Group(); [0.7, 0.55, 0.42, 0.3].forEach((r, i) => put(g, SPH(r, '#9a958a', { roughness: 1 }), [0, 0.25 + i * 0.42, 0], [1, 0.55, 1])); g.userData.r = 0.7; return g; };
  P.hanok = (o = {}) => { const g = new T.Group(); put(g, BOX(6, 0.4, 4.4, '#cfc6b4'), [0, 0.2, 0]); put(g, BOX(5.2, 2.2, 3.6, '#f6efe0'), [0, 1.5, 0]); [-2.5, -0.8, 0.8, 2.5].forEach(x => put(g, BOX(0.22, 2.3, 0.22, '#8a5a36'), [x, 1.5, 1.82])); put(g, BOX(1.2, 1.4, 0.05, '#f3e3bd'), [-1.6, 1.4, 1.82]); put(g, BOX(1.2, 1.4, 0.05, '#f3e3bd'), [1.6, 1.4, 1.82]); const roof = new T.Mesh(geo('hroof', () => { const s = new T.Shape(); s.moveTo(-3.6, 0); s.quadraticCurveTo(-3.2, 0.5, -2.4, 0.9); s.lineTo(2.4, 0.9); s.quadraticCurveTo(3.2, 0.5, 3.6, 0); s.lineTo(3.0, 0.2); s.lineTo(0, 1.9); s.lineTo(-3.0, 0.2); s.closePath(); return new T.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false }); }), mat(o.dark ? '#24262e' : '#4d5662', { roughness: 0.7 })); roof.position.set(0, 2.5, -2.5); roof.castShadow = true; g.add(roof); g.userData.box = [6, 4.4]; return g; };
  P.forge = (o = {}) => { const g = new T.Group(); put(g, BOX(4, 2.6, 3.4, '#9a8a80'), [0, 1.3, 0]); put(g, CONE(3.2, 1.4, '#5a4038', null, 4), [0, 3.3, 0], 1, [0, Math.PI / 4, 0]); put(g, BOX(0.8, 3, 0.8, '#7a6a60'), [1.2, 3.2, -0.8]); const f = put(g, BOX(1.4, 1.4, 0.1, o.warm ? '#ffb43a' : '#2a2422', o.warm ? GLOW('#ff7a1a', 1.5) : null), [0, 0.9, 1.72]); if (o.warm) { const l = new T.PointLight('#ff8a3a', 1.4, 8); l.position.set(0, 1.2, 2.4); g.add(l); } void f; g.userData.box = [4, 3.4]; g.userData.tall = 4; return g; };
  P.anvil = () => { const g = new T.Group(); put(g, BOX(0.5, 0.6, 0.5, '#5a5a60', { metalness: 0.6 }), [0, 0.3, 0]); put(g, BOX(1.2, 0.3, 0.5, '#7a828c', { metalness: 0.7, roughness: 0.3 }), [0, 0.75, 0]); g.userData.r = 0.6; return g; };
  P.volcano = (o = {}) => { const g = new T.Group(); put(g, CONE(14, 12, o.warm ? '#8a4a36' : '#6c6466', null, 12), [0, 6, 0]); put(g, CYL(2.2, 2.5, 0.6, o.warm ? '#ff8a3a' : '#4a4446', o.warm ? GLOW('#ff5a1a', 1.2) : null, 12), [0, 11.9, 0]); return g; };
  P.cloud = (o = {}) => { const g = new T.Group(), c = o.col || '#ffffff'; [[0, 0, 1.6], [1.6, -0.2, 1.2], [-1.5, -0.3, 1.1], [0.6, 0.8, 1.0]].forEach(([x, y, r]) => { const s = put(g, SPH(r, c, { roughness: 1, transparent: o.op < 1, opacity: o.op || 1 }), [x, y, 0]); s.castShadow = false; }); return g; };
  P.island = () => { const g = new T.Group(); put(g, CONE(3, 4, '#8a7a68', { flatShading: true }, 7), [0, -2, 0], 1, [Math.PI, 0, 0]); put(g, CYL(3, 3, 0.4, '#7cc25e', null, 7), [0, 0.2, 0]); g.add(Object.assign(P.pine(), {})); return g; };
  P.pillar = (o = {}) => { const g = new T.Group(); put(g, CYL(0.5, 0.6, 6, o.col || '#2a222e'), [0, 3, 0]); put(g, BOX(1.4, 0.4, 1.4, '#a22737'), [0, 6.1, 0]); g.userData.r = 0.7; g.userData.tall = 6.3; g.userData.box = [1.4, 1.4]; return g; };
  P.castle = () => { const g = new T.Group(); const k = '#14121c'; put(g, BOX(16, 6, 10, k), [0, 3, 0]); put(g, BOX(11, 4, 7, k), [0, 8, 0]); put(g, BOX(6, 3, 4, k), [0, 11.5, 0]); [[0, 6.2, 19, 12], [0, 10.2, 14, 9], [0, 13.2, 8, 6]].forEach(([x, y, w, d]) => put(g, BOX(w, 0.5, d, '#0a0910'), [x, y, 0])); for (let i = 0; i < 6; i++) put(g, BOX(0.8, 1.2, 0.1, '#ff4a4a', GLOW('#ff2a2a', 1.4)), [-5 + i * 2, 3.5, 5.06]); return g; };

  // 큰 건물
  P.apt = (o = {}) => {
    const g = new T.Group(), fl = o.floors || 9, h = fl * 0.95, w = o.w || 9, d = o.d || 5;
    const side = new T.MeshStandardMaterial({ map: winTex(o.col || '#f2ede4', '#7aa6c8', 5, 6), roughness: 0.8 });
    side.map.wrapS = side.map.wrapT = T.RepeatWrapping; side.map.repeat.set(w / 9 * 1.6, fl / 6);
    const b = mesh(geo('apt' + w + '_' + h + '_' + d, () => new T.BoxGeometry(w, h, d)), side); b.position.y = h / 2; g.add(b);
    put(g, BOX(w + 0.3, 0.4, d + 0.3, o.roof || '#d0573f'), [0, h + 0.2, 0]);
    put(g, BOX(w * 0.25, 0.6, 0.05, o.stripe || '#3f8cff'), [w * 0.3, h - 1.5, d / 2 + 0.03]);
    if (o.label) { const l = label3d(o.label, { wd: 2.6, ht: 0.8, bg: '#ffffff', color: '#2a4a8a' }); l.position.set(-w * 0.28, h - 1.3, d / 2 + 0.04); g.add(l); }
    put(g, BOX(1.6, 1.8, 0.2, '#6a4a34'), [0, 0.9, d / 2 + 0.05]);
    g.userData.box = [w, d]; g.userData.tall = h; return g;
  };
  P.school = (o = {}) => {
    const g = new T.Group(), w = 24, d = 6, h = 7.5;
    const side = new T.MeshStandardMaterial({ map: winTex('#f4e6c8', '#6a9ac0', 8, 3), roughness: 0.85 }); side.map.wrapS = T.RepeatWrapping; side.map.repeat.set(3, 1);
    const b = mesh(geo('school', () => new T.BoxGeometry(w, h, d)), side); b.position.y = h / 2; g.add(b);
    put(g, BOX(w + 0.4, 0.5, d + 0.4, '#8a5a36'), [0, h + 0.25, 0]);
    put(g, BOX(4, h + 2, d + 0.6, '#efd9ae'), [0, (h + 2) / 2, 0]);
    const clock = new T.Mesh(geo('clock', () => new T.CircleGeometry(1.1, 32)), new T.MeshStandardMaterial({ map: textTex('12', { w: 256, h: 256, size: 60, color: '#1d1714', bg: '#ffffff', dy: -70 }) })); clock.position.set(0, h + 0.6, d / 2 + 0.32); g.add(clock);
    put(g, BOX(0.06, 0.8, 0.05, '#1d1714'), [0, h + 0.85, d / 2 + 0.36]); put(g, BOX(0.5, 0.06, 0.05, '#1d1714'), [0.22, h + 0.6, d / 2 + 0.36]);
    const l = label3d(o.label || '초등학교', { wd: 5, ht: 1, bg: '#ffffff', color: '#2a4a2a' }); l.position.set(-7, h - 1, d / 2 + 0.05); g.add(l);
    put(g, BOX(3, 2.6, 0.2, '#6a4a34'), [0, 1.3, d / 2 + 0.31]);
    g.userData.box = [w, d + 0.6]; g.userData.tall = h; return g;
  };
  P.shop = (o = {}) => {
    const g = new T.Group(), w = o.w || 5, h = o.h || 4, d = 5;
    const side = new T.MeshStandardMaterial({ map: winTex(o.col || '#efe4d2', '#9ac4e0', 2, o.h > 5 ? 2 : 1), roughness: 0.85 });
    const b = mesh(geo('shop' + w + '_' + h, () => new T.BoxGeometry(w, h, d)), side); b.position.y = h / 2; g.add(b);
    put(g, BOX(w + 0.2, 0.3, d + 0.2, '#6a5a50'), [0, h + 0.15, 0]);
    put(g, BOX(w, 0.15, 1.4, o.awning || '#e8452b'), [0, 2.6, d / 2 + 0.6], 1, [0.25, 0, 0]);
    put(g, BOX(w * 0.5, 2.2, 0.08, '#bfe6ff', { roughness: 0.1, metalness: 0.2 }), [0, 1.1, d / 2 + 0.04]);
    // 창틀·손잡이·등롱은 한 묶음으로 그려 상가 거리의 그리기 횟수를 줄인다.
    const academy = o.id === 'academy', wood = academy ? '#693521' : '#86573c';
    M.batchDollParts(g, 'shop-' + w + '-' + (academy ? 'school' : 'street'), p => {
      const z = d / 2;
      for (const side of [-1, 1]) {
        put(p, BOX(.12,2.4,.15,wood), [side*w*.253,1.2,z+.12]);
        put(p, BOX(.07,.48,.09,'#c48637'), [side*.16,1.05,z+.19]);
        put(p, BOX(.16,2.5,.21,wood), [side*(w/2-.14),1.25,z+.13]);
        const x = side*(w/2-.62);
        if(!academy){
          put(p,M.SBOX(.92,.38,.32,'#99483b'),[x,.42,z+.224]);
          put(p,M.SBOX(.98,.09,.35,'#d18954'),[x,.61,z+.23]);
          put(p,M.SBOX(.92,.074,.24,'#a0704f'),[x,1.86,z+.22]);
          for(let i=0;i<5;i++){
            const sprig=(y,r,c)=>put(p,new T.Mesh(geo('pot-leaf',()=>new T.IcosahedronGeometry(1,1)),mat(c)),[x+(i-2)*.157,y,z+.255],r);
            sprig(.72,.15,i%2?'#76a541':'#357548');sprig(.832,.074,i%2?'#ff5d5b':'#ffe972');
          }
        }
        if (academy) {
          put(p, CYL(.024,.024,.42,wood), [x,2.3,z+.82]);
          put(p, SPH(.27,'#ff7040'), [x,1.96,z+.82], [1,1.22,1]);
          for (const y of [1.66,2.26]) put(p, CYL(.155,.155,.08,'#ffbc44'), [x,y,z+.82]);
          put(p, CYL(.028,.06,.21,'#b31d28'), [x,1.51,z+.82]);
        }
      }
      put(p,M.SBOX(w*.49,.04,.61,'#78513e'),[0,.058,z+.37]);
      for(const k of [-1,1])put(p,M.SBOX(.76,.058,.025,'#ffebba'),[k*.742,1.36,z+.1],1,[0,0,.71]);
      put(p, BOX(.075,2.2,.11,wood), [0,1.1,z+.13]);
      put(p, BOX(w*.5, .11,.13,wood), [0,1.8,z+.14]);
      put(p, BOX(w,.055,.09,'#e4ac58'), [0,2.39,z+1.29]);
      for(let j=-4;j<=4;j++) {
        const x=j*w/9;
        if(academy) put(p, CYL(.075,.075,1.42,'#454151'),[x,2.7,z+.61],1,[Math.PI/2+.25,0,0]);
        else if(j%2===0) put(p,BOX(w/9,.032,1.4,'#ffefcb'),[x,2.69,z+.62],1,[.25,0,0]);
      }
    });
    const signMat = new T.MeshStandardMaterial({ roughness: 0.7 });
    const sign = new T.Mesh(geo('sgn' + w, () => new T.PlaneGeometry(w * 0.9, 0.9)), signMat); sign.position.set(0, h - 0.6, d / 2 + 0.06); g.add(sign);
    g.userData.setSign = (erased) => { signMat.map = erased ? textTex('', { w: 512, h: 96, bg: '#f4efe4' }) : textTex(o.sign || '', { w: 512, h: 96, size: 62, font: 'Jua, sans-serif', weight: 400, color: '#fff', bg: o.signCol || '#2a6ad0' }); signMat.needsUpdate = true; if (erased) { if (!g.userData.smear) { const sm = new T.Group(); [[-0.8, 0.1, 0.16], [0.3, 0.05, 0.2], [1.1, 0.12, 0.13]].forEach(([x, y, r]) => { put(sm, SPH(r, '#1a1826', { roughness: 0.15 }), [x, y, 0], [1.3, 1, 0.3]); put(sm, M.LATHE('sdrip', [[0, 0], [0.05, 0.06], [0.03, 0.16], [0, 0.22]], '#1a1826', { roughness: 0.15 }), [x, y - 0.05, 0], [1, -1.2, 0.5]); }); sm.position.set(0, h - 0.6, d / 2 + 0.07); g.add(sm); g.userData.smear = sm; } g.userData.smear.visible = true; } else if (g.userData.smear) g.userData.smear.visible = false; };
    g.userData.setSign(!!o.erased);
    g.userData.box = [w, d]; g.userData.tall = h; return g;
  };
  P.lab = (o = {}) => {
    const g = new T.Group(), w = o.w || 10, h = o.h || 8, d = 8;
    const side = new T.MeshStandardMaterial({ map: winTex('#c8d8e4', '#4a7aa8', 6, 4), roughness: 0.3, metalness: 0.2 });
    const b = mesh(geo('lab' + w + '_' + h, () => new T.BoxGeometry(w, h, d)), side); b.position.y = h / 2; g.add(b);
    put(g, BOX(w + 0.2, 0.3, d + 0.2, '#5a6a7a'), [0, h + 0.15, 0]);
    if (o.label) { const l = label3d(o.label, { wd: 4.2, ht: 0.8, bg: '#2a3a5a', color: '#ffffff' }); l.position.set(0, h - 1, d / 2 + 0.05); g.add(l); }
    g.userData.box = [w, d]; g.userData.tall = h; return g;
  };
  P.tower = (o = {}) => {
    const g = new T.Group(), h = 15;
    const side = new T.MeshStandardMaterial({ map: winTex('#b8cce0', '#3a6a98', 3, 8), roughness: 0.3, metalness: 0.25 });
    const b = mesh(geo('tower', () => new T.BoxGeometry(5, h, 5)), side); b.position.y = h / 2; g.add(b);
    put(g, CYL(0.08, 0.08, 3, '#9aa4ae'), [0, h + 1.5, 0]);
    const r = new T.Group(); r.position.set(0, h + 3, 0.2); g.add(r);
    for (let i = 0; i < 3; i++) put(r, BOX(0.3, 2.4, 0.06, '#f4f4f4'), [Math.sin(i * 2.094) * 1.2, Math.cos(i * 2.094) * 1.2, 0], 1, [0, 0, -i * 2.094]);
    g.userData.spin = r; g.userData.spinOn = !!o.windy;
    put(g, BOX(1.6, 2.4, 0.1, '#9ab0c0', { metalness: 0.5, roughness: 0.2 }), [0, 1.2, 2.53]);
    const l = label3d('엘리베이터', { wd: 2, ht: 0.45, bg: '#2a3a5a', color: '#fff' }); l.position.set(0, 2.7, 2.56); g.add(l);
    g.userData.box = [5, 5]; g.userData.tall = h; return g;
  };
  P.center = (o = {}) => {
    const g = new T.Group(), w = o.w || 12; put(g, BOX(w, 5, 7, '#e9e2d0'), [0, 2.5, 0]); put(g, BOX(w + 0.4, 0.4, 7.4, '#5a6a7a'), [0, 5.2, 0]);
    put(g, BOX(4, 3, 0.1, '#bfe6ff', { roughness: 0.1 }), [0, 1.5, 3.52]);
    const l = label3d(o.label || '행정복지센터', { wd: Math.min(6, w - 1), ht: 0.9, bg: '#ffffff', color: '#2a3a5a' }); l.position.set(0, 4.2, 3.56); g.add(l);
    g.userData.box = [w, 7]; g.userData.tall = 5; return g;
  };
  // 낮은 나무다리. 양끝은 보행로와 평평하고 난간 폭은 이동 가능한 폭에 맞춘다.
  P.bridge=({len:L=12,w=4})=>{
    const group=new T.Group();
    M.batchDollParts(group,'boardwalk-'+L+'-'+w,p=>{
      const box=(x,y,z,b,h,d,c)=>put(p,BOX(b,h,d,c),[x,y,z]);
      const wood=['#ad6538','#bd7246','#c7844b','#ba713c','#cb854f'];
      const n=Math.round(L/.39),steps=Math.ceil(L/1.9);
      box(0,.032,0,w,.047,L,'#583b33');
      for(let j=0;j<n;j++){
        const z=(j+.5)*L/n-L/2;
        box(0,.065,z,w,.046,L/n-.023,wood[j%5]);
        if(j%2===1)for(const k of [-1,1])box(k*(w/2-.31),.092,z,.063,.014,.063,'#6e4933');
      }
      for(const k of [-1,1]){
        const x=k*(w/2-.121);
        box(x,.176,0,.183,.18,L,'#704333');
        box(x,.824,0,.15,.119,L,'#9f5332');
        box(x,.891,0,.167,.033,L,'#f4ba63');
        box(x,.476,0,.085,.084,L,'#694032');
        for(let j=0;j<=steps;j++){
          const z=(L-.25)*(j/steps-.5);
          box(x,.55,z,.19,1.02,.201,'#73412d');
          box(x,.96,z,.208,.092,.22,'#e99a43');
          box(x,1.101,z,.251,.125,.24,'#344951');
          if(j===0||j===steps){
            put(p,CYL(.112,.128,.3,'#ffe5a0'),[x,1.31,z]);
            box(x,1.475,z,.3,.072,.3,'#283d4c');
            put(p,M.CONE(.241,.15,'#435560',null,4),[x,1.58,z],1,[0,Math.PI/4,0]);
          }
        }
      }
    });
    return group;
  };

  // 천자목 새싹 (관평동 공원)
  P.sprout = (o = {}) => {
    const g = new T.Group(), s = o.size || 1;
    put(g, CYL(0.35 * s, 0.55 * s, 3 * s, '#7a5236'), [0, 1.5 * s, 0]);
    const leaf = o.glow ? '#ffd45a' : '#7fbf55';
    [[0, 3.6, 1.6], [1.2, 3.1, 1.1], [-1.2, 3.2, 1.1], [0.4, 4.4, 1.0]].forEach(([x, y, r]) => put(g, SPH(r * s, leaf, o.glow ? GLOW('#ffb020', 0.35) : { roughness: 0.8 }), [x * s, y * s, 0]));
    const ring = put(g, TOR(2.4 * s, 0.06, '#ffe58a', Math.PI * 2, GLOW('#ffd23f', 1.2)), [0, 0.08, 0], 1, [Math.PI / 2, 0, 0]); ring.castShadow = false;
    // 되찾은 글자 잎이 새싹 둘레를 돈다
    if (o.glyphs && o.glyphs.length) { const orb = new T.Group(); g.add(orb); o.glyphs.forEach((c, i) => { const sp = sprite(c, { color: '#fff6c8', strokeColor: '#a87408', s: 0.9 }); const a = i / o.glyphs.length * Math.PI * 2; sp.position.set(Math.cos(a) * 2.8 * s, 0, Math.sin(a) * 2.8 * s); sp.userData.y0 = (3 + (i % 3) * 0.6) * s; orb.add(sp); }); g.userData.orbit = orb; const l = new T.PointLight('#ffd86a', 0.8 + o.glyphs.length * 0.1, 10); l.position.set(0, 4 * s, 0); g.add(l); }
    g.userData.r = 1.4 * s;
    return g;
  };
  // 글자 비석
  P.stele = (o = {}) => {
    const g = new T.Group();
    put(g, BOX(1.2, 1.7, 0.4, '#8f8a80', { roughness: 0.9 }), [0, 0.85, 0]);
    put(g, BOX(1.4, 0.25, 0.6, '#6f6a60'), [0, 0.12, 0]);
    const face = new T.Mesh(geo('stf', () => new T.PlaneGeometry(0.9, 0.9)), new T.MeshStandardMaterial({ map: textTex(o.found ? o.ch : '?', { color: '#3a3630', size: 170 }), transparent: true, roughness: 0.9 }));
    face.position.set(0, 1.0, 0.21); g.add(face);
    const sp = sprite(o.found ? o.ch : '?', { color: o.found ? '#fff6c8' : '#ffffff', s: 1.0 }); sp.position.set(0, 2.5, 0); g.add(sp);
    const glow = put(g, TOR(0.9, 0.05, '#ffe58a', Math.PI * 2, GLOW('#ffd23f', 1.4)), [0, 0.05, 0], 1, [Math.PI / 2, 0, 0]); glow.castShadow = false;
    g.userData.bob = sp; g.userData.r = 0.8; g.userData.glow = glow;
    return g;
  };
  // 방위석 (동서남북)
  P.dirstone = (o = {}) => {
    const g = new T.Group(), c = o.col || '#3f8cff';
    put(g, CYL(0.8, 1.0, 0.4, '#6f6a60'), [0, 0.2, 0]);
    put(g, BOX(0.9, 2.6, 0.9, '#9a958a', { roughness: 0.9 }), [0, 1.5, 0]);
    const orb = put(g, SPH(0.35, c, GLOW(c, o.lit ? 1.6 : 0.2)), [0, 3.15, 0]); g.userData.orb = orb;
    const face = new T.Mesh(geo('dsf', () => new T.PlaneGeometry(0.8, 0.8)), new T.MeshStandardMaterial({ map: textTex(o.lit ? o.ch : '?', { color: '#2a2620' }), transparent: true })); face.position.set(0, 1.9, 0.46); g.add(face);
    g.userData.r = 0.9; return g;
  };
  // 먹물 웅덩이 (다른 세계로 가는 문)
  P.portal = (o = {}) => {
    const g = new T.Group();
    const disc = new T.Mesh(geo('pdisc', () => new T.CircleGeometry(1.6, 40)), new T.MeshStandardMaterial({ color: '#16132a', roughness: 0.05, metalness: 0.3, emissive: o.col || '#5a3aff', emissiveIntensity: 0.35 }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.04; disc.receiveShadow = true; g.add(disc);
    const ring = put(g, TOR(1.65, 0.12, o.col || '#8a6aff', Math.PI * 2, GLOW(o.col || '#8a6aff', 1.6)), [0, 0.08, 0], 1, [Math.PI / 2, 0, 0]); ring.castShadow = false;
    const swirl = new T.Group(); g.add(swirl);
    for (let i = 0; i < 6; i++) { const s = put(swirl, SPH(0.1, '#cbbcff', GLOW('#a890ff', 2)), [Math.cos(i * 1.05) * 1.1, 0.4 + (i % 3) * 0.3, Math.sin(i * 1.05) * 1.1]); s.castShadow = false; }
    if (o.label) { const sp = sprite(o.label, { w: 512, h: 128, size: 64, font: 'Jua, sans-serif', weight: 400, s: 1, stroke: 10 }); sp.scale.set(3.2, 0.8, 1); sp.position.set(0, 2.6, 0); g.add(sp); }
    g.userData.spin = swirl; g.userData.r = 1.4; g.userData.walk = 1;
    return g;
  };
  // 장애물
  // 장애물: span 은 가로막는 폭 (로컬 x축). rot π/2 로 놓으면 남북으로 길을 막는다
  P.thorn = (o = {}) => { const g = new T.Group(), sp = o.span || 6, r = rng(7); for (let x = -sp / 2 + 0.6; x <= sp / 2; x += 1.1) { put(g, SPH(0.62, '#2f5a32', { roughness: 0.9 }), [x, 0.55 + r() * 0.4, (r() - 0.5) * 0.8]); for (let k = 0; k < 3; k++) put(g, CONE(0.07, 0.5, '#5a3a22'), [x + (r() - 0.5), 0.5 + r() * 0.8, (r() - 0.5) * 1.2], 1, [r() * 3, r() * 3, r() * 3]); } g.userData.box = [sp, 1.6]; return g; };
  P.boulder = (o = {}) => { const g = new T.Group(), sp = o.span || 3.4, r = rng(3); put(g, ROCK(1.6, '#8f8a80'), [0, 1.4, 0]); put(g, SPH(0.3, '#1a1826', { roughness: 0.15 }), [0.5, 1.7, 1.3], [1.6, 0.6, 0.3]); for (let x = -sp / 2 + 0.8; x <= sp / 2; x += 1.7) if (Math.abs(x) > 1.8) put(g, ROCK(0.7 + r() * 0.6, '#8a857a'), [x, 0.6, (r() - 0.5) * 1.2]); g.userData.box = [sp, 3]; return g; };
  P.firewall = (o = {}) => { const g = new T.Group(), sp = o.span || 5.6; let i = 0; for (let x = -sp / 2 + 0.4; x <= sp / 2; x += 0.8, i++) { const f = put(g, CONE(0.42, 1.6 + (i % 3) * 0.45, i % 2 ? '#ffd84a' : '#ff6a1a', GLOW(i % 2 ? '#ffb02e' : '#ff4a1a', 1.6)), [x, 0.9, (i % 2) * 0.3]); f.castShadow = false; } const l = new T.PointLight('#ff7a2a', 1.6, 10); l.position.set(0, 1.5, 0.8); g.add(l); g.userData.flicker = 1; g.userData.box = [sp, 1.4]; return g; };
  P.gap = (o = {}) => { const g = new T.Group(), sp = o.span || 5, d = 3.2; const pit = new T.Mesh(geo('gap' + sp, () => new T.PlaneGeometry(sp, d)), mat('#0a0808')); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.05; g.add(pit); put(g, BOX(sp, 0.3, 0.3, '#6a5a4a'), [0, 0.1, d / 2]); put(g, BOX(sp, 0.3, 0.3, '#6a5a4a'), [0, 0.1, -d / 2]); for (let x = -sp / 2 + 1; x < sp / 2; x += 3) put(g, BOX(0.5, 0.12, 1.2, '#7a5a3a'), [x, 0.12, d / 2 - 0.5], 1, [0, 0.3, 0.2]); g.userData.box = [sp, d]; return g; };
  P.fog = (o = {}) => { const g = new T.Group(), sp = o.span || 7; let i = 0; for (let x = -sp / 2 + 0.6; x <= sp / 2; x += 1.0, i++) { const s = put(g, SPH(1.3, '#d8dce8', { transparent: true, opacity: 0.88, roughness: 1 }), [x, 1 + (i % 3) * 0.6, (i % 2) * 0.8 - 0.4]); s.castShadow = false; } g.userData.box = [sp, 2.4]; return g; };
  P.dark = (o = {}) => { const g = new T.Group(), sp = o.span || 6.4; for (let x = -sp / 2 + 1.5; x <= sp / 2; x += 2.6) { const s = put(g, SPH(2.2, '#05040a', { transparent: true, opacity: 0.94 }), [x, 1.2, 0], [1, 1, 0.8]); s.castShadow = false; } g.userData.box = [sp, 3.2]; return g; };
  P.gate = (o = {}) => { const g = new T.Group(), sp = o.span || 5.2; put(g, BOX(0.8, 3.6, 0.8, '#3a3644'), [-sp / 2 + 0.4, 1.8, 0]); put(g, BOX(0.8, 3.6, 0.8, '#3a3644'), [sp / 2 - 0.4, 1.8, 0]); for (let x = -sp / 2 + 1.1; x < sp / 2 - 0.7; x += 0.5) put(g, CYL(0.06, 0.06, 3.2, '#22202a', { metalness: 0.6 }), [x, 1.6, 0]); put(g, BOX(sp, 0.4, 0.5, '#22202a'), [0, 3.4, 0]); const l = label3d('門', { wd: 0.8, ht: 0.8, bg: '#a22737', color: '#fff', font: "'Noto Serif KR', serif", weight: 900, size: 80 }); l.position.set(0, 3.4, 0.27); g.add(l); g.userData.box = [sp, 0.9]; return g; };
  P.hole = () => { const g = new T.Group(); put(g, BOX(6, 2.2, 0.3, '#c9c2b5'), [0, 1.1, 0]); const h = new T.Mesh(geo('holec', () => new T.CircleGeometry(0.35, 24)), mat('#1a1414')); h.position.set(0, 0.4, 0.16); g.add(h); g.userData.box = [6, 0.5]; return g; };
  P.elevator = () => { const g = new T.Group(); put(g, BOX(1.8, 2.6, 0.3, '#9ab0c0', { metalness: 0.5, roughness: 0.2 }), [0, 1.3, 0]); const l = label3d('上 · 下', { wd: 1.4, ht: 0.45, bg: '#2a3a5a', color: '#fff' }); l.position.set(0, 2.85, 0.17); g.add(l); g.userData.box = [1.8, 0.6]; return g; };

  function build(kind, o) { const f = P[kind]; if (!f) { console.warn('no prop', kind); return new T.Group(); } return f(o || {}); }

  window.WORLD = { build, ribbon, label3d, sprite, rng, P };
})();

/* 한자 마법 대모험 2 — 3D 엔진: 렌더러, 탐험(이동·충돌·상호작용), 전투 무대, 초상화 */
(function () {
  const T = THREE, M = window.MODELS, W = window.WORLD;
  const canvas = document.getElementById('gl');
  // 데스크톱 웹사이트를 요청하는 iPadOS도 MacIntel로 표시된다.
  const iPad = /iPad/i.test(navigator.userAgent) || (/^Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const lowEnd = iPad || /Mobi|Android|iPhone/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4;
  let lowGfx = /lowgfx/.test(location.search); try { lowGfx = lowGfx || localStorage.getItem('hanja-gfx') === 'low'; } catch (e) { }
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  T.ColorManagement.legacyMode = false;
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = !lowGfx; R.shadowMap.type = iPad ? T.PCFSoftShadowMap : T.VSMShadowMap;
  const cam = new T.PerspectiveCamera(40, 1, 0.28, 500);
  let lastWidth, lastHeight, lastRatio;
  function resize() {
    const w = innerWidth, h = innerHeight;
    if (!w || !h) return;
    // 3D 버퍼만 제한한다. HUD와 글쓰기 판은 CSS 크기와 해상도를 유지한다.
    const cap = iPad ? Math.min(1.25, Math.sqrt(1350000 / (w * h))) : lowEnd ? 1.5 : 2;
    const ratio = Math.min(lowGfx ? 1 : devicePixelRatio || 1, cap);
    if (w === lastWidth && h === lastHeight && ratio === lastRatio) return;
    if (R.setDrawingBufferSize) R.setDrawingBufferSize(w, h, ratio);
    else { R.setPixelRatio(ratio); R.setSize(w, h, false); }
    lastWidth = w; lastHeight = h; lastRatio = ratio;
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  const val = (f, S) => typeof f === 'function' ? f(S) : f;
  const UT = { value: 0 };
  // 초당 이동 거리와 가속·제동 응답률. 입력 기기나 화면 주사율에 관계없이 같은 속도를 쓴다.
  // 발걸음만 바꾼다. 탈것과 대화, 전투 및 시간의 흐름은 그대로다.
  const CLASSIC_PACE = { delay: 1, ramp: .6, speed: 5.6, brake: 19 };
  const QUICK_PACE = { delay: .15, ramp: .35, speed: 6.4, brake: 22 };
  const smoothStep = n => n * n * (3 - 2 * n);
  const RIDE_MOTION = {
    kick:  { speed: 6.6, accel: 8,   brake: 16, turn: 11 },
    skate: { speed: 7.6, accel: 4.3, brake: 9,  turn: 8 },
    bike:  { speed: 9,   accel: 3,   brake: 13, turn: 7 }
  };
  const RIDE_NAME = { bike: '자전거', kick: '씽씽카', skate: '스케이트보드' };
  // 반짝이는 물: 물결 무늬가 천천히 흐르며 햇빛 조각이 반짝인다
  // (땅 다각형보다 위에 그려지도록 깊이를 크게 당긴다: 지도에서는 하천이 숲·공원 땅 아래에 놓여 있다)
  const waterCache = {};
  function waterMat(col, flow) {
    const key = col + (flow ? ':f' : '');
    if (waterCache[key]) return waterCache[key];
    const m = new T.MeshStandardMaterial({ color: col, roughness: 0.12, metalness: 0.15 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uT = UT;
      sh.vertexShader = (flow ? 'attribute vec2 flow;\nvarying vec2 vFlow;\n' : '') + 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;' + (flow ? ' vFlow = flow;' : ''));
      sh.fragmentShader = (flow ? 'varying vec2 vFlow;\n' : '') + 'uniform float uT;\nvarying vec3 vWP;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { vec2 p = vWP.xz; float w = sin(p.x * 1.7 + uT * 1.6) * sin(p.y * 1.3 - uT * 1.2) + sin((p.x + p.y) * 0.9 + uT * 0.9) * 0.6; float sp = smoothstep(1.2, 1.55, w); totalEmissiveRadiance += vec3(0.9, 0.97, 1.0) * sp * 0.7 + vec3(0.04, 0.1, 0.16) * (0.5 + 0.5 * sin(p.x * 0.35 + p.y * 0.25 + uT * 0.7));' +
        (flow ? ' float u = vFlow.x, v = vFlow.y, edge = 1.0 - smoothstep(0.0, 0.16, min(v, 1.0 - v)); float st = sin(u * 1.1 - uT * 3.2 + sin(v * 9.0 + u * 0.35) * 1.6) * sin(u * 0.43 - uT * 1.7 + v * 4.0); totalEmissiveRadiance += vec3(0.75, 0.9, 1.0) * smoothstep(0.55, 0.95, st) * 0.45 + vec3(0.95) * edge * (0.45 + 0.25 * sin(u * 2.0 - uT * 3.0)); diffuseColor.rgb *= 0.88 + 0.12 * edge;' : '') + ' }');
    };
    m.customProgramCacheKey = () => 'water' + (flow ? 'f' : '');
    return (waterCache[key] = m);
  }
  // 같은 평면 위의 지도 색은 먼 거리에서 깊이 값이 같아진다. 먼저 겹침 순서를
  // 확정해 하늘 다음, 3D 물체 이전에 그린다. 마지막 지면의 깊이는 그대로 남긴다.
  const groundLayers=new WeakMap();
  function surface(scene,mesh,height,priority=0){
    const src=mesh.material;
    let m=groundLayers.get(src);
    if(!m){
      m=src.clone();m.onBeforeCompile=src.onBeforeCompile;
      m.customProgramCacheKey=()=>src.customProgramCacheKey();
      m.depthTest=true;m.depthWrite=true;m.depthFunc=T.AlwaysDepth;
      m.polygonOffset=false;groundLayers.set(src,m);
    }
    mesh.material=m;mesh.renderOrder=-9+Math.min(7,height*165)+priority*.001;
    mesh.userData.floorLayer=height;
    scene.add(mesh);
  }
  const isWaterCol = c => { const h = {}; new T.Color(c).getHSL(h); return h.h > 0.45 && h.h < 0.7 && h.s > 0.35; };
  // 나뭇잎이 바람에 살랑: 묶어 그린 나무의 윗부분만 흔든다
  const swayCache = new Map();
  function swayMat(m) {
    if (swayCache.has(m)) return swayCache.get(m);
    const c = m.clone();
    c.onBeforeCompile = sh => {
      sh.uniforms.uT = UT;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <project_vertex>', ['vec4 mvPosition = vec4( transformed, 1.0 );', '#ifdef USE_INSTANCING', 'mvPosition = instanceMatrix * mvPosition;', '{ vec3 ip = instanceMatrix[3].xyz; float hh = max(0.0, mvPosition.y - 1.0); float ph = uT * 1.3 + ip.x * 0.31 + ip.z * 0.23; mvPosition.xz += vec2(sin(ph), cos(ph * 0.83)) * 0.03 * hh; }', '#endif', 'mvPosition = modelViewMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition;'].join('\n'));
    };
    c.customProgramCacheKey = () => 'sway';
    swayCache.set(m, c); return c;
  }
  // 건물 발치의 부드러운 그림자 (사각형 가장자리가 번진다)
  let rectShadowTex = null, rectShadowM = null, shadowPlaneG = null;
  function rectShadowMat() {
    if (!rectShadowTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.shadowColor = 'rgba(0,0,0,1)'; c.shadowBlur = 16; c.shadowOffsetX = 512; c.fillStyle = '#000'; c.fillRect(-512 + 26, 26, 76, 76); rectShadowTex = new T.CanvasTexture(cv); }
    return rectShadowM || (rectShadowM = new T.MeshBasicMaterial({ map: rectShadowTex, color: '#1a1420', transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false }));
  }
  const shadowPlane = () => shadowPlaneG || (shadowPlaneG = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  // 박공 지붕 (용마루가 x축을 따라간다)
  let gableGeo = null;
  function gable() {
    if (gableGeo) return gableGeo;
    const v = [-.5, 0, .5, .5, 0, .5, .5, 1, 0, -.5, 0, .5, .5, 1, 0, -.5, 1, 0, .5, 0, -.5, -.5, 0, -.5, -.5, 1, 0, .5, 0, -.5, -.5, 1, 0, .5, 1, 0, -.5, 0, -.5, -.5, 0, .5, -.5, 1, 0, .5, 0, .5, .5, 0, -.5, .5, 1, 0];
    const uv=[];
    for(let i=0;i<v.length;i+=3){
      // 양쪽 지붕은 용마루에서 끝난다. 삼각 벽에는 수평 줄눈만 넣는다.
      uv.push(.5+(i<36?v[i]:v[i+2]),v[i+1]*(i<36?1:.52));
    }
    gableGeo=new T.BufferGeometry();
    gableGeo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    gableGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    gableGeo.computeVertexNormals();return gableGeo;
  }
  let tileMat;
  function tileRoof(){
    if(tileMat)return tileMat;
    const cv=document.createElement('canvas');cv.width=256;cv.height=128;
    const c=cv.getContext('2d'),rng=W.rng(779);
    c.fillStyle='#a89997';c.fillRect(0,0,256,128);
    for(let row=0;row<5;row++){
      const y=13+row*23;
      for(let j=-1;j<9;j++){
        const x=j*32+(row%2)*16,col=214+Math.floor(rng()*34);
        c.fillStyle='rgb('+col+','+col+','+col+')';c.fillRect(x+1,y,30,20);
        c.fillStyle='#ffffff5c';c.fillRect(x+1,y+2,5,17);
        c.fillStyle='#51293725';c.fillRect(x+25,y+1,6,18);
      }
    }
    c.fillStyle='#fbf7ed';c.fillRect(0,0,256,9);
    c.fillStyle='#6e5752';c.fillRect(0,123,256,5);
    const map=new T.CanvasTexture(cv);map.encoding=T.sRGBEncoding;map.anisotropy=4;
    tileMat=new T.MeshStandardMaterial({map,roughness:.9});return tileMat;
  }
  const CAM_Y = 9.6, CAM_Z = 11.2;
  const tweens = [];
  function tween(dur, fn, ease = k => k) { return new Promise(res => tweens.push({ t: 0, dur: Math.max(0.001, dur), fn, ease, res })); }
  const easeOut = k => 1 - (1 - k) * (1 - k), easeIO = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  // 부드러운 빛: 하늘과 땅 색으로 만든 환경 빛을 모든 표면에 비춘다
  const envCache = new Map();
  function envFor(th) {
    if (lowGfx) return null;
    const key = (th.sky || '') + (th.ground || '') + (th.sunCol || '');
    if (envCache.has(key)) return envCache.get(key);
    const pm = new T.PMREMGenerator(R), sc = new T.Scene();
    const geo = new T.SphereGeometry(50, 32, 16), pos = geo.attributes.position, cols = [];
    const top = new T.Color(th.sky || '#9fd8ff').lerp(new T.Color('#ffffff'), 0.35), mid = new T.Color(th.fog || th.sky || '#dfefff'), bot = new T.Color(th.ground || '#8cc46a').multiplyScalar(0.8);
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 50, c = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(bot, Math.min(1, -y * 2)); cols.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    sc.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const sun = new T.Mesh(new T.SphereGeometry(7, 16, 8), new T.MeshBasicMaterial({ color: new T.Color(th.sunCol || '#fff2da').multiplyScalar(3) })); sun.position.set(22, 30, 25); sc.add(sun);
    // 현재 Three.js의 반사광 필터 상한은 20개다. 0.05 라디안은 25개를 요청해 양끝이 잘린다.
    const tex = pm.fromScene(sc, .038).texture;
    pm.dispose();
    for(const part of sc.children){part.geometry.dispose();part.material.dispose()}
    envCache.set(key, tex); return tex;
  }
  // 바닥 무늬 (풀밭·흙의 부드러운 얼룩)
  const groundCache = new Map();
  function groundTex(col) {
    if (groundCache.has(col)) return groundCache.get(col);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
    const base = new T.Color(col); c.fillStyle = '#' + base.getHexString(); c.fillRect(0, 0, 256, 256);
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 140; i++) { const k = r() < 0.5 ? 1.08 : 0.92, cc = base.clone().multiplyScalar(k); c.fillStyle = '#' + cc.getHexString(); c.globalAlpha = 0.35; c.beginPath(); const x = r() * 256, y = r() * 256, rr = 6 + r() * 26; c.ellipse(x, y, rr, rr * 0.7, r() * 3, 0, 7); c.fill(); }
    c.globalAlpha = 0.5; for (let i = 0; i < 260; i++) { const cc = base.clone().multiplyScalar(r() < 0.5 ? 1.15 : 0.85); c.fillStyle = '#' + cc.getHexString(); c.fillRect(r() * 256, r() * 256, 2, 3); }
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; groundCache.set(col, t); return t;
  }
  function groundMat(col, rep) { const t = groundTex(col).clone(); t.needsUpdate = true; t.repeat.set(rep, rep); return new T.MeshStandardMaterial({ map: t, roughness: 1, color: '#ffffff' }); }
  // 하늘: 위는 짙고 지평선은 안개색으로 번지는 둥근 하늘과 뭉게구름
  function skyDome(th) {
    const g = new T.Group(), hz = new T.Color(th.fog || th.sky || '#cfe8ff'), sky = new T.Color(th.sky || '#9fd8ff');
    const top = th.skyTop ? new T.Color(th.skyTop) : sky.clone().offsetHSL(0.01, 0.08, -0.14);
    const geo = new T.SphereGeometry(300, 32, 18), pos = geo.attributes.position, cols = [];
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 300, k = Math.pow(Math.max(0, y), 0.55), c = hz.clone().lerp(sky, Math.min(1, k * 1.6)).lerp(top, Math.max(0, k - 0.35)); cols.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    const dome = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; g.add(dome);
    if (th.clouds !== false) {
      const cc = sky.clone().lerp(new T.Color('#ffffff'), 0.78), cm = new T.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 0.45, roughness: 1, fog: false });
      const sg = new T.SphereGeometry(1, 16, 12), r = W.rng(th.ground ? th.ground.length * 13 : 5);
      const clouds = new T.Group();
      for (let i = 0; i < 14; i++) {
        const cl = new T.Group(), a = i / 14 * Math.PI * 2 + r() * 0.3, d = 170 + r() * 90, n = 4 + Math.floor(r() * 4), sz = 7 + r() * 8;
        for (let j = 0; j < n; j++) { const m = new T.Mesh(sg, cm); const k = j / (n - 1) - 0.5; m.position.set(k * sz * 2.2, (1 - Math.abs(k) * 1.6) * sz * 0.35 + r() * sz * 0.2, r() * sz * 0.4); m.scale.set(sz * (0.7 + r() * 0.5), sz * (0.5 + r() * 0.3) * (1 - Math.abs(k) * 0.6), sz * 0.7); cl.add(m); }
        cl.position.set(Math.cos(a) * d, 18 + r() * 45, Math.sin(a) * d); cl.lookAt(0, cl.position.y, 0); clouds.add(cl);
      }
      g.add(clouds); g.userData.clouds = clouds;
    }
    return g;
  }
  // 골짜기와 완성된 다리 위에는 풀이나 조약돌을 놓지 않는다. 잎과 곤충의 저장 좌표는 유지한다.
  function overGap(area, x) {
    return area.group === 'glwol' && area.obstacles?.some(ob => ob.kind === 'gap' && Math.abs(x - ob.x) <= 1.7);
  }

  // 풀밭에 흩어진 풀포기 (길과 물은 피한다)
  function tufts(s, area, th, blocked) {
    if (th.tufts === false) return;
    const gh = {}; new T.Color(th.ground || '#8fc96a').getHSL(gh);
    const grassy = th.tuftKind ? th.tuftKind === 'grass' : gh.h > 0.15 && gh.h < 0.45 && gh.s > 0.18;
    if (!grassy) return pebbles(s, area, th, blocked, th.tuftKind || 'pebble');
    const n = Math.round(area.w * area.d / (lowGfx ? 32 : 16)), bad = paveMask(area);
    const blade = new T.ConeGeometry(0.075, 0.36, 5); blade.translate(0, 0.18, 0);
    const parts = [[0, 0, 0, 0], [0.09, 0.02, 0.35, 0.9], [-0.08, 0.04, -0.4, -0.7], [0.02, -0.08, 0.15, 2.1]].map(([x, z, tilt, ry]) => { const g = blade.clone(); g.rotateZ(tilt); g.rotateY(ry); g.translate(x, 0, z); return g; });
    const merged = mergeGeos(parts); const col = new T.Color(th.tuftCol || th.ground || '#8fc96a').offsetHSL(0.01, 0.06, gh.l < 0.3 ? 0.1 : -0.1);
    const im = new T.InstancedMesh(merged, new T.MeshStandardMaterial({ color: col, roughness: 1 }), n); im.receiveShadow = true;
    const r = W.rng(area.id.length * 7 + 3), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), p = new T.Vector3(); let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) { const x = (r() - 0.5) * (area.w + 20), z = (r() - 0.5) * (area.d + 20); if (blocked(x, z) || bad(x, z)) continue; e.set(0, r() * 6.3, 0); q.setFromEuler(e); const ss = 0.75 + r() * 0.55; sc.set(ss, ss * (0.8 + r() * 0.4), ss); p.set(x, 0, z); m4.compose(p, q, sc); im.setMatrixAt(k++, m4); }
    im.count = k; s.add(im);
    // 꽃무리: 풀빛 땅에만
    if (th.flowers === false || gh.l < 0.25) return;
    const fn = Math.round(n * 0.22), head = new T.SphereGeometry(0.11, 7, 5); head.translate(0, 0.34, 0);
    const stem = new T.CylinderGeometry(0.018, 0.018, 0.34, 4); stem.translate(0, 0.17, 0);
    const fgeo = mergeGeos([head, ...[[0.16, 0.05], [-0.12, 0.13], [0.03, -0.15]].map(([x, z]) => { const h2 = head.clone(); h2.scale(0.85, 0.85, 0.85); h2.translate(x, 0, z); return h2; })]);
    const fl = new T.InstancedMesh(fgeo, new T.MeshStandardMaterial({ roughness: 0.7, emissive: '#221a10', emissiveIntensity: 0.15 }), fn);
    const pal = ['#ffffff', '#ffe066', '#ff9ec7', '#c7a6ff', '#ffb36b'].map(c => new T.Color(c)); k = 0;
    for (let i = 0; i < fn * 4 && k < fn; i++) { const x = (r() - 0.5) * (area.w + 10), z = (r() - 0.5) * (area.d + 10); if (blocked(x, z) || bad(x, z)) continue; e.set(0, r() * 6.3, 0); q.setFromEuler(e); const ss = 0.9 + r() * 0.6; sc.set(ss, ss, ss); p.set(x, 0, z); m4.compose(p, q, sc); fl.setMatrixAt(k, m4); fl.setColorAt(k, pal[Math.floor(r() * pal.length)]); k++; }
    fl.count = k; s.add(fl);
  }
  // 길·포장된 땅 표시 (풀과 꽃을 피해서 심으려고): 1칸 격자에 한 번만 그려 둔다
  function paveMask(area) {
    const W0 = Math.ceil(area.w + 24), D0 = Math.ceil(area.d + 24), ox = W0 / 2, oz = D0 / 2, m = new Uint8Array(W0 * D0);
    const mark = (x, z) => { const i = Math.floor(x + ox), k = Math.floor(z + oz); if (i >= 0 && k >= 0 && i < W0 && k < D0) m[k * W0 + i] = 1; };
    [...(area.roads || []), ...(area.paths || [])].forEach(l => { const hw = (l.w || 6) / 2 + 1; for (let i = 0; i < l.pts.length - 1; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1]; const x0 = Math.max(-ox, Math.floor(Math.min(ax, bx) - hw)), x1 = Math.min(ox, Math.ceil(Math.max(ax, bx) + hw)), z0 = Math.max(-oz, Math.floor(Math.min(az, bz) - hw)), z1 = Math.min(oz, Math.ceil(Math.max(az, bz) + hw)); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (segDist(x + 0.5, z + 0.5, ax, az, bx, bz) < hw) mark(x + 0.5, z + 0.5); } });
    (val(area.ground, E.S) || []).filter(g => /paved|playground|pitch|school/.test(g.kind || '')).forEach(g => g.polys.forEach(p => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); for (let x = Math.floor(Math.max(x0, -ox)); x <= Math.min(x1, ox); x++) for (let z = Math.floor(Math.max(z0, -oz)); z <= Math.min(z1, oz); z++) if (inPoly(x + 0.5, z + 0.5, p)) mark(x + 0.5, z + 0.5); }));
    (val(area.zones, E.S) || []).forEach(zn => { for (let x = Math.floor(zn.x - zn.w / 2); x <= zn.x + zn.w / 2; x++) for (let z = Math.floor(zn.z - zn.d / 2); z <= zn.z + zn.d / 2; z++) mark(x + 0.5, z + 0.5); });
    return (x, z) => { const i = Math.floor(x + ox), k = Math.floor(z + oz); return i >= 0 && k >= 0 && i < W0 && k < D0 && m[k * W0 + i] === 1; };
  }
  // 풀이 없는 땅: 둥근 조약돌, 구름 위에서는 작은 구름 뭉치
  function pebbles(s, area, th, blocked, kind) {
    const puff = kind === 'puff', n = Math.round(area.w * area.d / (puff ? 40 : 30) / (lowGfx ? 2 : 1)), r = W.rng(area.id.length * 5 + 1);
    const base = new T.Color(th.pebbleCol || th.ground || '#a89a88');
    const geo = new T.SphereGeometry(puff ? 0.45 : 0.22, 12, 8);
    const im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: puff ? 1 : 0.85, emissive: puff ? '#ffffff' : '#000000', emissiveIntensity: puff ? 0.25 : 0 }), n); im.receiveShadow = true;
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), p = new T.Vector3(); let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) { const x = (r() - 0.5) * (area.w + 10), z = (r() - 0.5) * (area.d + 10); if (blocked(x, z)) continue; e.set(0, r() * 6.3, 0); q.setFromEuler(e); const ss = 0.6 + r() * 1.1; sc.set(ss * (1 + r() * 0.6), ss * (puff ? 0.55 : 0.45), ss); p.set(x, puff ? 0.08 : 0.02, z); m4.compose(p, q, sc); im.setMatrixAt(k, m4);
      const c = puff ? new T.Color('#ffffff').lerp(base, r() * 0.3) : base.clone().offsetHSL(0, -0.05, (r() - 0.5) * 0.18 + (base.getHSL({}).l < 0.25 ? 0.08 : -0.04)); im.setColorAt(k, c); k++; }
    im.count = k; s.add(im);
  }
  function mergeGeos(list) { const pos = [], nor = []; list.forEach(g => { const gi = g.index ? g.toNonIndexed() : g; pos.push(...gi.attributes.position.array); nor.push(...gi.attributes.normal.array); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g; }
  // 땅 색에 넓은 얼룩을 주어 단조로움을 없앤다
  function tintGround(geo, seed) { const pos = geo.attributes.position, cols = []; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), v = 1 + 0.06 * Math.sin(x * 0.07 + seed) * Math.cos(y * 0.09 - seed) + 0.04 * Math.sin((x + y) * 0.21 + seed * 2); cols.push(v, v * (1 + 0.02 * Math.sin(x * 0.05)), v * 0.98); } geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); return geo; }
  function makeScene(th) {
    const s = new T.Scene();
    s.background = new T.Color(th.sky || '#9fd8ff');
    s.fog = new T.Fog(th.fog || th.sky || '#9fd8ff', th.fogNear ?? 45, th.fogFar ?? 130);
    try { s.environment = envFor(th); } catch (e) { }
    const hemiL = new T.HemisphereLight(th.skyLight || '#e4f3ff', th.groundLight || '#6a5a40', (th.hemi ?? 0.8) * (lowGfx ? 1.55 : 0.45)); s.add(hemiL); s.userData.hemi = hemiL;
    const sun = new T.DirectionalLight(th.sunCol || '#fff2da', (th.sun ?? 1.3) * 0.85);
    sun.castShadow = true; const ms = lowEnd ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms);
    const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 100;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 7; sun.shadow.blurSamples = 14;
    s.add(sun); s.add(sun.target); s.userData.sun = sun;
    // 등 뒤에서 비추는 빛: 인물 테두리가 은은하게 빛나 배경에서 또렷하게 떠오른다
    const rim = new T.DirectionalLight(th.rim || '#fff1dc', th.rimI ?? 0.6); rim.position.set(-9, 11, -18); s.add(rim);
    const sky = skyDome(th); s.add(sky); s.userData.sky = sky;
    if (th.fill) { const f = new T.DirectionalLight(th.fill, 0.35); f.position.set(-20, 10, -10); s.add(f); }
    return s;
  }
  // 같은 그룹을 여러 번 그릴 때 InstancedMesh로 묶는다
  function instanceGroup(scene, proto, list) {
    if (E.area.group === 'glwol') list = list.filter(p => !overGap(E.area, p.x));
    proto.updateMatrixWorld(true);
    const meshes = []; proto.traverse(o => { if (o.isMesh) meshes.push(o); });
    const tmp = new T.Object3D(), m = new T.Matrix4();
    const batches=[];
    meshes.forEach(src => {
      const canopy = !lowGfx && src.matrixWorld.elements[13] > 1.3;
      const im = new T.InstancedMesh(src.geometry, canopy ? swayMat(src.material) : src.material, list.length); im.castShadow = true; im.receiveShadow = true;
      list.forEach((p, i) => { tmp.position.set(p.x, 0, p.z); tmp.rotation.set(0, p.ry || 0, 0); tmp.scale.setScalar(p.s || 1); tmp.updateMatrix(); m.multiplyMatrices(tmp.matrix, src.matrixWorld); im.setMatrixAt(i, m); });
      scene.add(im);
      if(list.length>20||proto.userData.tall)batches.push({mesh:im,base:im.instanceMatrix.array.slice()});
    });
    if(batches.length)(scene.userData.plantSets??=[]).push({list,batches,drawn:[],height:proto.userData.tall||0});
  }
  // 구형 Three.js의 InstancedMesh는 화면 밖 나무까지 모두 그린다.
  // 원본 배열을 보존하고 화면에 걸치는 나무 목록이 바뀌면 행렬을 갱신한다.
  const viewFrustum=new T.Frustum(),viewMatrix=new T.Matrix4(),sphere=new T.Sphere();
  function cullScatter(s){
    const sets=s.userData.plantSets;
    if(!sets)return;
    cam.updateMatrixWorld();
    viewMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    viewFrustum.setFromProjectionMatrix(viewMatrix);
    const h=E.hero.position,line=sightline(h.x,h.z);
    for(const set of sets){
      let cursor=0,dirty=false;
      for(const [i,p] of set.list.entries()){
        sphere.center.set(p.x,2,p.z);
        sphere.radius=5*(p.s||1)+2;
        if(!viewFrustum.intersectsSphere(sphere))continue;
        if(set.height){
          const x=p.x-h.x,z=p.z-h.z,k=(p.s||1);
          const along=line.sin*x+line.cos*z;
          const across=Math.abs(x*line.cos-z*line.sin);
          const height=(cam.position.y-h.y-1)/Math.max(.1,Math.hypot(cam.position.x-h.x,cam.position.z-h.z));
          if(along>0&&along<line.reach(set.height*k)&&1+height*along<set.height*k+1.05&&across<1.58*k+.5)continue;
        }
        if(set.drawn[cursor]!==i){
          set.drawn[cursor]=i;dirty=true;
          for(const {mesh,base} of set.batches)mesh.instanceMatrix.array.set(base.subarray(i*16,i*16+16),cursor*16);
        }
        cursor++;
      }
      for(const {mesh} of set.batches){
        mesh.count=cursor;
        mesh.visible=cursor>0;
        if(dirty)mesh.instanceMatrix.needsUpdate=true;
      }
    }
  }


  // ---------- 탐험 ----------
  // ---------- 실제 지도 도우미: 땅 다각형 · 장식 건물 · 리본 합치기 ----------
  // 같은 재질의 메시를 하나로 합쳐 그리기 횟수를 줄인다 (도로·길·물길 리본이 수백 개라서)
  function mergeInto(scene, meshes) {
    const groups = new Map();
    meshes.forEach(m => { if (!groups.has(m.material)) groups.set(m.material, []); groups.get(m.material).push(m); });
    let priority=0;
    groups.forEach((list, mt) => {
      const pos = [], nor = [], idx = []; let base = 0;
      list.forEach(m => { const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index;
        for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N ? N.getX(i) : 0, N ? N.getY(i) : 1, N ? N.getZ(i) : 0); }
        if (I) for (let i = 0; i + 2 < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2);   // 위를 보도록 감기 방향을 맞춘다
          const up = (P.getZ(b) - P.getZ(a)) * (P.getX(c) - P.getX(a)) - (P.getX(b) - P.getX(a)) * (P.getZ(c) - P.getZ(a)) > 0;
          idx.push(a + base, (up ? b : c) + base, (up ? c : b) + base); }
        for (let i = nor.length - P.count * 3; i < nor.length; i += 3) { nor[i] = 0; nor[i + 1] = 1; nor[i + 2] = 0; }
        base += P.count; g.dispose(); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
      const m = new T.Mesh(g, mt); m.receiveShadow = true; surface(scene,m,list[0].userData.floorY??pos[1],priority++);
    });
  }
  // 다각형(x,z 목록)을 위를 향한 삼각형으로
  function polyGeo(list, y) {
    const pos = [], idx = [];
    list.forEach(p => { if (p.length < 3) return; const v = p.map(([x, z]) => new T.Vector2(x, z)); const tri = T.ShapeUtils.triangulateShape(v, []); const b = pos.length / 3;
      v.forEach(q => pos.push(q.x, y, q.y));
      tri.forEach(([a, c, d]) => { const A = v[a], B = v[c], C = v[d]; if ((B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y) > 0) idx.push(b + a, b + c, b + d); else idx.push(b + a, b + d, b + c); }); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g;
  }
  function inPoly(x, z, p) { let a = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) a = !a; } return a; }
  function buildGround(scene, list, ponds) {
    list.forEach((gd,i)=>{
      const y=.004+gd.layer*.0005;
      const m=new T.Mesh(polyGeo(gd.polys,y),LANDSCAPE.field(gd.col));
      m.receiveShadow=true;surface(scene,m,y,i);
    });
    if (ponds && ponds.length) {
      const pl = ponds.map(p => p.poly);
      const bank = new T.Mesh(polyGeo(pl, 0.011), M.mat('#6f9a55', { roughness: 1 })); surface(scene,bank,.011);
      const w = new T.Mesh(polyGeo(pl, 0.03), waterMat('#4aa8e0')); w.receiveShadow = true; surface(scene,w,.029);
      pl.forEach(p => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); E.polys.push({ p, x0, x1, z0, z1 }); });
    }
  }
  // 장식 건물: [모양, x, z, 가로, 세로, 높이, 각도, 색번호]. 모양마다 InstancedMesh 하나 + 지붕 하나
  const BSTY = {
    apt: { wall: ['#f2ede4', '#ece4d6', '#f6f1ea', '#e6e2da'], win: '#7aa6c8', cell: [1.7, 0.95], roof: ['#d0573f', '#4f7a9a', '#6a8a5a', '#c9844a'] },
    shop: { wall: ['#efe4d2', '#f2dcc8', '#e6e0d6', '#f4e8d0'], win: '#9ac4e0', cell: [1.5, 1.2], roof: ['#6a5a50', '#7a6a5a', '#5a5a60', '#8a6a50'] },
    villa: { wall: ['#eadcc6', '#f0e2d2', '#dccdb6', '#e8d8c8'], win: '#8ab4d0', cell: [1.1, 0.95], roof: ['#b0573f', '#7a5a4a', '#5a6a7a', '#9a6a4a'] },
    lab: { wall: ['#c8d8e4', '#d0dce6', '#c0d0dc', '#d6e0e8'], win: '#4a7aa8', cell: [1.4, 1.1], roof: ['#5a6a7a', '#6a7a8a', '#5a6a7a', '#4a5a6a'] },
    school: { wall: ['#f4e6c8', '#f0dcc0', '#f4e6c8', '#ecdcc0'], win: '#6a9ac0', cell: [1.5, 1.25], roof: ['#8a5a36', '#7a4a2e', '#8a5a36', '#9a6a40'] },
    civic: { wall: ['#e9e2d0', '#e4dccc', '#e9e2d0', '#e4dccc'], win: '#7a9ac0', cell: [1.5, 1.2], roof: ['#5a6a7a', '#5a6a7a', '#4a5a6a', '#5a6a7a'] }
  };
  const winTexCache = {};
  function decorTex(win) {
    if (winTexCache[win]) return winTexCache[win];
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
    c.fillStyle='#fff';c.fillRect(0,0,64,64);
    c.fillStyle='#f2ece0';c.fillRect(0,0,64,2);c.fillRect(10,15,44,37);
    c.fillStyle='#72695e';c.fillRect(12,13,40,35);
    const glass=c.createLinearGradient(0,16,0,46);
    glass.addColorStop(0,'#344964');glass.addColorStop(1,win);
    c.fillStyle=glass;c.fillRect(14,16,36,30);
    c.fillStyle='#fffbf25c';c.fillRect(16,18,5,26);c.fillRect(44,18,4,26);
    c.fillStyle='#fbf1d5';c.fillRect(30,16,3,30);c.fillRect(14,24,36,2);
    c.fillStyle='#b5a796';c.fillRect(10,47,44,4);
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return (winTexCache[win] = t);
  }
  let winGlow = null;
  function winGlowTex() {
    if(winGlow)return winGlow;
    const cv=document.createElement('canvas');cv.width=cv.height=64;
    const c=cv.getContext('2d');
    c.fillStyle='#000';c.fillRect(0,0,64,64);c.fillStyle='#fff';
    for(const x of [14,33]){c.fillRect(x,16,16,8);c.fillRect(x,26,16,20)}
    winGlow=new T.CanvasTexture(cv);winGlow.wrapS=winGlow.wrapT=T.RepeatWrapping;
    return winGlow;
  }
  function buildDecor(scene, rows) {
    const bySty = {}; rows.forEach(r => (bySty[r[0]] = bySty[r[0]] || []).push(r));
    const box = new T.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const tmp = new T.Object3D(), col = new T.Color();
    E.decor = [];
    Object.entries(bySty).forEach(([k, list]) => {
      const st = BSTY[k] || BSTY.villa;
      const mt = new T.MeshStandardMaterial({ map: decorTex(st.win), roughness: 0.85, emissiveMap: winGlowTex(), emissive: '#ffc878', emissiveIntensity: 0 }); E.decorMats.push(mt);
      // 보간 오차로 한 창문 안에서 불이 점처럼 깨지지 않게 건물 번호를 정수로 복원한다.
      mt.onBeforeCompile = sh => { sh.uniforms.uCell = { value: new T.Vector2(st.cell[0], st.cell[1]) }; sh.fragmentShader = 'varying float vSeed;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#ifdef USE_EMISSIVEMAP\n  { vec4 ec = texture2D(emissiveMap, vUv); float lit = step(0.45, fract(sin(dot(floor(vUv), vec2(12.9898, 78.233)) + floor(vSeed + 0.5) * 91.7) * 43758.5453)); totalEmissiveRadiance *= ec.rgb * lit; }\n#endif'); sh.vertexShader = 'uniform vec2 uCell;\nvarying float vSeed;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vSeed = floor(fract(sin(instanceMatrix[3].x * 12.9898 + instanceMatrix[3].z * 78.233) * 43758.5453) * 128.0);\n  { vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vec2 rep = abs(normal.z) > 0.5 ? sc.xy : abs(normal.x) > 0.5 ? sc.zy : vec2(0.0); vUv = uv * max(floor(rep / uCell + 0.5), vec2(rep.x > 0.0 ? 1.0 : 0.0)); }'); };
      mt.customProgramCacheKey = () => 'decor';
      const pitched = k === 'villa';
      const body = new T.InstancedMesh(box, mt, list.length), roof = new T.InstancedMesh(pitched ? gable() : box, pitched ? tileRoof() : M.mat('#ffffff', { roughness: 0.8 }), list.length);
      const foot = new T.InstancedMesh(shadowPlane(), rectShadowMat(), list.length); foot.renderOrder = 1;
      body.castShadow = body.receiveShadow = roof.castShadow = roof.receiveShadow = true;
      list.forEach((r, i) => {
        const [, x, z, w, d, h, a, ci] = r;
        tmp.position.set(x, 0, z); tmp.rotation.set(0, -a, 0); tmp.scale.set(w, h, d); tmp.updateMatrix(); body.setMatrixAt(i, tmp.matrix);
        body.setColorAt(i, col.set(st.wall[ci % st.wall.length]));
        const along = w >= d, rh = pitched ? Math.min(2.2, Math.min(w, d) * 0.34) : 0.35, rx = pitched ? 0.6 : 0.25;
        const rsx = (along ? w : d) + rx, rsz = (along ? d : w) + rx, rrot = along ? 0 : Math.PI / 2;
        tmp.position.set(x, h, z); tmp.rotation.set(0, -a + rrot, 0); tmp.scale.set(rsx, rh, rsz); tmp.updateMatrix(); roof.setMatrixAt(i, tmp.matrix);
        roof.setColorAt(i, col.set(st.roof[ci % st.roof.length]));
        tmp.position.set(x, 0.036, z); tmp.rotation.set(0, -a, 0); tmp.scale.set(w * 1.25 + 2.2, 1, d * 1.25 + 2.2); tmp.updateMatrix(); foot.setMatrixAt(i, tmp.matrix);
        const c = Math.cos(a), s = Math.sin(a), ob = { x, z, c, s, hw: w / 2, hd: d / 2, h, body, roof, i, low: false, rh, rsx, rsz, rrot };
        // 현관 정원과 상가 보행로를 가리는 배경 주택은 뺀다.
        // 수집물 배치용 obbGrid에는 그대로 남겨 예전 저장의 잎·곤충 번호를 지킨다.
        const market=k==='villa'&&x>=5&&x<=54&&z>=0&&z<1.8;
        if(E.area.id==='gp'&&(market||(x===33.4&&z===24.2))){
          const below=new T.Matrix4().makeTranslation(0,-30,0);
          for(const m of [body,roof,foot])m.setMatrixAt(i,below);
        }else E.decor.push(ob);
        const R = Math.hypot(w, d) / 2 + 1;
        for (let gx = Math.floor((x - R) / 8); gx <= Math.floor((x + R) / 8); gx++) for (let gz = Math.floor((z - R) / 8); gz <= Math.floor((z + R) / 8); gz++) { const key = gx + ',' + gz; (E.obbGrid[key] = E.obbGrid[key] || []).push(ob); }
      });
      scene.add(body, roof, foot);
    });
  }
  function hitDecor(x, z, pr) {
    const l = E.obbGrid[Math.floor(x / 8) + ',' + Math.floor(z / 8)]; if (!l) return false;
    for (const b of l) { const dx = x - b.x, dz = z - b.z, lx = dx * b.c + dz * b.s, lz = -dx * b.s + dz * b.c; if (Math.abs(lx) < b.hw + pr && Math.abs(lz) < b.hd + pr) return true; }
    return false;
  }
  // 주인공 앞을 가리는 장식 건물은 낮춰서 보여 준다
  const dTmp = new T.Object3D();
  function sightline(x,z){
    const dx=cam.position.x-x,dz=cam.position.z-z,len=Math.hypot(dx,dz)||1;
    const slope=len/Math.max(1,cam.position.y-groundY(z)-.9);
    return {sin:dx/len,cos:dz/len,reach:h=>Math.min(len,h*slope+1.6)};
  }
  function squashDecor(hx, hz) {
    const touched = new Set();
    const {sin,cos,reach}=sightline(hx,hz);
    for(const b of E.decor){
      // 건물 자체의 방향도 반영해 시선에 투영한 가로·세로 반경을 구한다.
      const dx=b.x-hx,dz=b.z-hz,along=dx*sin+dz*cos;
      const x=Math.abs(cos*b.c-sin*b.s),z=Math.abs(sin*b.c+cos*b.s);
      const wide=x*b.hw+z*b.hd,deep=z*b.hw+x*b.hd,H=b.h+(b.rh||.35);
      const low=H>1.6 && along> -deep-.2 && along<reach(H)+deep && Math.abs(dx*cos-dz*sin)<wide+1.15;
      if(low===b.low)continue;
      b.low=low;
      const h=low ? .3 : b.h;
      dTmp.position.set(b.x, 0, b.z); dTmp.rotation.set(0, -Math.atan2(b.s, b.c), 0); dTmp.scale.set(b.hw * 2, h, b.hd * 2); dTmp.updateMatrix(); b.body.setMatrixAt(b.i, dTmp.matrix);
      dTmp.position.set(b.x, h, b.z); dTmp.rotation.set(0, -Math.atan2(b.s, b.c) + b.rrot, 0); dTmp.scale.set(b.rsx, low ? 0.12 : b.rh, b.rsz); dTmp.updateMatrix(); b.roof.setMatrixAt(b.i, dTmp.matrix); touched.add(b.body); touched.add(b.roof); }
    touched.forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }

  // ---------- 탐험 ----------
  const E = { ticks: [], sceneHooks: [], decorMats: [], sunOff: [16, 30, 12], scene: null, area: null, hero: null, party: [], ents: [], cols: [], boxes: [], water: [], bridges: [], polys: [], decor: [], obbGrid: {}, tall: [], tick: [], trail: [], target: null, keys: {}, frozen: false, onEncounter: null, onTrigger: null, focus: null, marker: null, mini: null, shrink: false, speed: 3.5, walkTime: 0, running: false };
  // 글월나라의 장애물은 길의 폭 전체에 걸쳐 있다. 원본 좌표는 퀘스트와 저장을 위해 그대로 둔다.
  const wallZ = (box, z) => Math.max(box.z0, Math.min(box.z1, z));
  function interactionPoint(en, from = E.hero?.position) {
    const box = en.wall;
    if (!box || !from) return en;
    return { x: Math.max(box.x0, Math.min(box.x1, from.x)), z: wallZ(box, from.z) };
  }
  const walk = WALK.create(E, inPoly), steerPath = walk.steer;
  walk.steer = (pos, goal, dt) => {
    const en = goal.ent;
    if (!en?.wall) return steerPath(pos, goal, dt);
    // 양쪽 어느 길가에서 눌러도 같은 쪽으로 접근한다. 마법은 원래 엔티티에 적용한다.
    const side = goal.approach ??= { ent: { x: en.x, r: en.r }, guide: goal.guide };
    side.ent.z = goal.z = wallZ(en.wall, pos.z);
    side.route = goal.route;
    const move = steerPath(pos, side, dt);
    goal.route = side.route;
    return move;
  };
  const keyMap = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  addEventListener('keydown', e => { if (keyMap[e.code] && mode === 'explore' && !E.frozen && !e.target.closest?.('input,textarea')) { E.keys[keyMap[e.code]] = 1; E.target = null; e.preventDefault(); } });
  addEventListener('keyup', e => { if (keyMap[e.code]) E.keys[keyMap[e.code]] = 0; });
  addEventListener('blur', () => { E.keys = {}; });

  // 막히지 않은 가까운 자리 찾기 (실제 지도 위에 물건을 놓을 때)
  function freeSpot(x, z) { if (!blocked(x, z)) return [x, z]; for (let r = 1; r < 14; r += 0.7) for (let a = 0; a < 6.28; a += 0.5) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!blocked(px, pz) && !blocked(px + 0.6, pz) && !blocked(px - 0.6, pz)) return [px, pz]; } return [x, z]; }
  // 집 안 낮밤: k = 1 낮, 0 깊은 밤. 전등은 lamps 가 참일 때 켠다
  function setDaylight(k, lamps) {
    const s = E.scene; if (!s) return; const u = s.userData;
    if (u.sun) { u.sunBase = u.sunBase ?? u.sun.intensity; u.sun.intensity = u.sunBase * (0.08 + 0.92 * k); }
    if (u.hemi) { u.hemiBase = u.hemiBase ?? u.hemi.intensity; u.hemi.intensity = u.hemiBase * (0.22 + 0.78 * k); }
    R.toneMappingExposure = 0.45 + 0.55 * Math.max(k, lamps ? 0.32 : 0);
    if (!u.envDay) u.envDay = s.environment; if (!u.envNight) { try { u.envNight = envFor({ sky: '#141c38', fog: '#10162a', ground: '#2a2630', sunCol: '#3a4468' }); } catch (e) { u.envNight = u.envDay; } }
    s.environment = k < 0.4 ? u.envNight : u.envDay;
    (E.lamps || []).forEach(o => { if (o.isLight) o.intensity = lamps ? o.userData.lamp : 0; else if (o.material) { o.material.emissiveIntensity = lamps ? 1.6 : 0.05; } });
    (E.wins || []).forEach(o => { o.material.color.set(k > 0.5 ? '#bfe6ff' : k > 0.2 ? '#f0b080' : '#2a3a6a'); o.material.emissive.set(k > 0.5 ? '#bfe6ff' : k > 0.2 ? '#f0a060' : '#1a2a5a'); o.material.emissiveIntensity = 0.15 + k * 0.25; });
  }
  function setRide(kind) {
    E.ride = Object.prototype.hasOwnProperty.call(RIDE_MOTION, kind) ? kind : null;
    E.walkTime = 0; E.running = false;
    E.vx = E.vz = 0;
    if (E.rideObj) { E.rideObj.parent && E.rideObj.parent.remove(E.rideObj); E.rideObj = null; }
    if (E.ride && E.hero) { E.rideObj = M.buildRide(E.ride); E.hero.add(E.rideObj); }
  }
  function addCollider(x, z, o, rot) {
    if (o.box) { let [w, d] = o.box; if (Math.abs(Math.sin(rot || 0)) > 0.7) [w, d] = [d, w]; const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; E.boxes.push(b); return b; }
    if (o.r) { const c = { x, z, r: o.r }; E.cols.push(c); return c; }
    return null;
  }
  function place(kind, x, z, rot, opts, solid = true) {
    const obj = W.build(kind, opts); obj.position.set(x, groundY(z), z); obj.rotation.y = rot || 0;
    if (obj.userData.box && obj.userData.tall) { const [bw, bd] = obj.userData.box, f = new T.Mesh(shadowPlane(), rectShadowMat()); f.scale.set(bw * 1.25 + 2.2, 1, bd * 1.25 + 2.2); f.position.y = 0.036; f.renderOrder = 1; f.userData.foot = 1; obj.add(f); }
    E.scene.add(obj);
    obj.userData.col = (solid && !obj.userData.walk) ? addCollider(x, z, obj.userData, rot) : null;
    if (obj.userData.col) obj.userData.col.kind=kind;
    if (obj.userData.windowMats) E.decorMats.push(...obj.userData.windowMats);
    // 길을 가로지르는 소품은 회전한 뒤의 실제 크기로 시야를 검사한다.
    if (E.area.group === 'glwol' && (obj.userData.box || kind === 'cloud' || kind === 'island')) {
      const bounds = new T.Box3().setFromObject(obj);
      if (bounds.max.y > 1) obj.userData.coverBox = bounds.expandByScalar(.18);
    }
    if (obj.userData.tall || obj.userData.coverBox) E.tall.push(obj);
    if (obj.userData.spin || obj.userData.bob || obj.userData.flicker || obj.userData.orbit || obj.userData.anim) E.tick.push(obj);
    return obj;
  }
  function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; let t = ((px - ax) * dx + (pz - az) * dz) / L; t = Math.max(0, Math.min(1, t)); const x = ax + t * dx, z = az + t * dz; return Math.hypot(px - x, pz - z); }
  // 기존 지도 생성용 여백. 이 값을 유지해야 예전 세이브에서 주운 잎과 곤충의 좌표가 보존된다.
  function blocked(x, z) {
    const A = E.area, hw = A.w / 2 - 1, hd = A.d / 2 - 1;
    if (x < -hw || x > hw || z < -hd || z > hd) return true;
    for (const b of E.bridges) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return false;
    for (const w of E.water) for (let i = 1; i < w.pts.length; i++) if (segDist(x, z, w.pts[i - 1][0], w.pts[i - 1][1], w.pts[i][0], w.pts[i][1]) < w.w / 2 - 0.2) return true;
    for (const q of E.polys) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && inPoly(x, z, q.p)) return true;
    const pr = E.shrink ? 0.15 : 0.45;
    if (E.decor.length && hitDecor(x, z, pr)) return true;
    for (const b of E.boxes) if (x > b.x0 - pr && x < b.x1 + pr && z > b.z0 - pr && z < b.z1 + pr) return !(E.shrink && b.hole);
    for (const c of E.cols) if (Math.hypot(x - c.x, z - c.z) < c.r + pr) return true;
    return false;
  }

  // 첫 걸음 전에도 동료들이 서로 겹치지 않게 이동 기록을 채운다.
  const view=E.view={yaw:0,pitch:0,zoom:1,angle:0,tilt:0,distance:1,x:0,z:0};
  function placeParty() {
    const { x, z } = E.hero.position;
    if(E.area.slope)E.hero.position.y=groundY(z);
    // 이어하기 시 시작 지점에서 저장 위치까지 카메라가 건물 사이를 가로지르지 않는다.
    if(Math.hypot(view.x-x,view.z-z)>4){
      view.x=x;view.z=z;
      cam.position.set(x,CAM_Y+groundY(z),z+CAM_Z);
      cam.lookAt(x,1+groundY(z),z);
    }
    const points = [[x, z]];
    E.party.forEach((m, i) => {
      let point = points[i];
      for (let j = 0; j < 36; j++) {
        const a = (i % 2 ? 1 : -1) * (1.05 + (j % 12) * Math.PI / 6);
        const r = 1.45 + Math.floor(j / 12) * 1.2;
        const px = x + r * Math.sin(a), pz = z + r * Math.cos(a);
        if (walk.blocked(px, pz) || (E.area.group === 'glwol' && !walk.clear(x, z, px, pz)) || points.some(([u,v]) => Math.hypot(px-u, pz-v) < 1.15)) continue;
        point = [px, pz]; break;
      }
      points.push(point);
      m.position.set(point[0], groundY(point[1]), point[1]);
    });
    E.trail = Array.from({length: 80}, (_, i) => {
      const k = Math.min(i / 5, points.length - 1), t = k % 1;
      return points[Math.floor(k)].map((v, j) => v + t * (points[Math.ceil(k)][j] - v));
    });
  }

  // 기울어진 길은 지면, 카메라, 터치 광선에 모두 같은 식을 쓴다.
  const groundY=z=>-(E.area?.slope||0)*z;
  // 탐험용 동료의 작은 구체만 가볍게 그린다. 원본과 전투·얼굴 그림용 모델에는 손대지 않는다.
  function follower(id) {
    const model=M.build(id);
    if(id==='butdol')return model;
    model.traverse(part=>{
      const p=part.geometry?.parameters;
      if(!part.isMesh || part.geometry.type!=='SphereGeometry' || p.widthSegments!==28 ||
         p.heightSegments!==20 || p.phiLength!==Math.PI*2 || p.thetaLength!==Math.PI)return;
      const n=p.radius<.12?12:18;
      part.geometry=M.geo('trail-sphere-'+p.radius,()=>new T.SphereGeometry(p.radius,n,n*2/3));
    });
    return model;
  }
  function loadArea(area, S, spawnKey) {
    E.sneak=false;
    mode = 'explore'; E.area = area; E.S = S; E.decorMats = []; E.sunOff = [16, 30, 12]; E.ents = []; E.cols = []; E.boxes = []; E.water = []; E.bridges = []; E.polys = []; E.decor = []; E.obbGrid = {}; E.tall = []; E.tick = []; E.trail = []; E.target = null; E.focus = null; E.shrink = false;
    const th = val(area.theme, S);
    const s = makeScene(th); E.scene = s;
    const gm = groundMat(th.ground || '#8fc96a', (area.w + 120) / 9); gm.vertexColors = true;
    const g = new T.Mesh(tintGround(new T.PlaneGeometry(area.w + 120, area.d + 120, 60, 46), area.id.length), gm); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; g.renderOrder=-9.5; s.add(g);
    (val(area.zones, S) || []).forEach((zn,i) => { const m = new T.Mesh(new T.PlaneGeometry(zn.w, zn.d), M.mat(zn.col, { roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(zn.x, 0.012 + (zn.y || 0), zn.z); m.receiveShadow = true; surface(s,m,m.position.y,i); });
    if (area.ground) buildGround(s, val(area.ground, S), val(area.ponds, S));
    const rb = [];
    for(const p of area.paths||[]){
      const col=p.col||'#d9c9a0',road=W.ribbon(p.pts,p.w,col,p.y??.02);
      if(area.id==='gp'||area.id==='sejong')road.material=WATERSIDE.paving(col);
      road.userData.floorY=p.y??.02;rb.push(road);
    }
    if(area.id==='gp')SHOPFRONT.square(s,surface,E.decorMats);
    (area.roads || []).forEach(p => { rb.push(W.ribbon(p.pts, p.w + 1.6, '#cfc9bd', 0.018)); rb.push(W.ribbon(p.pts, p.w, '#5e6270', 0.024)); if (p.line !== false) rb.push(W.ribbon(p.pts, 0.18, '#f2d24a', 0.03)); });

    for(const wt of val(area.water,S)||[]){
      const col=wt.col||'#4aa8e0',wet=isWaterCol(col);
      if(area.id==='gp'||area.id==='river'||area.id==='sejong')WATERSIDE.add(s,area,wt,wet,UT,E.tall,surface);
      else{
        rb.push(W.ribbon(wt.pts,wt.w+3,wt.bank||'#6f9a55',.014));
        const wm=W.ribbon(wt.pts,wt.w,col,.028,{roughness:wet?.15:.95,metalness:.1,flow:wet});
        if(wet){
          if(area.slope)wm.geometry.applyMatrix4(new T.Matrix4().makeShear(0,0,0,0,0,-area.slope));
          wm.material=waterMat(col,true);surface(s,wm,.028);
        }else rb.push(wm);
      }
      if(!wt.dry||wt.block)E.water.push(wt);
    }
    if(area.slope){
      g.rotation.x+=Math.atan(area.slope);
      for(const m of rb){
        const pos=m.geometry.attributes.position;
        m.userData.floorY=pos.getY(0);
        for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+groundY(pos.getZ(i)));
        m.geometry.computeVertexNormals();
      }
    }
    mergeInto(s, rb);
    WAYSIDE.adorn(s,area,387);
    (area.bridges || []).forEach(b => { const o = place('bridge', b.x, b.z, b.rot || 0, { len: b.len, w: b.w }, false); void o; const L = b.len || 12, Wd = b.oldWidth || b.w || 4; const rot = Math.abs(Math.sin(b.rot || 0)) > 0.7; E.bridges.push(rot ? { x0: b.x - L / 2, x1: b.x + L / 2, z0: b.z - Wd / 2 + 0.4, z1: b.z + Wd / 2 - 0.4 } : { x0: b.x - Wd / 2 + 0.4, x1: b.x + Wd / 2 - 0.4, z0: b.z - L / 2, z1: b.z + L / 2 }); });
    (val(area.props, S) || []).forEach(([k, x, z, r, o]) => { const ob = place(k, x, z, r, o); if (o && o.id) ob.userData.pid = o.id; });
    if (area.blocks) buildDecor(s, val(area.blocks, S));
    (area.scatter || []).forEach(sc => { const r = W.rng(sc.seed || 1), list = sc.pts ? sc.pts.map(([x, z, k]) => ({ x, z, ry: r() * 6, s: (sc.s || 1) * (k || 1) })) : []; let tries = 0; while (!sc.pts && list.length < sc.n && tries++ < sc.n * 8) { const x = sc.rect[0] + r() * (sc.rect[2] - sc.rect[0]), z = sc.rect[1] + r() * (sc.rect[3] - sc.rect[1]); if (sc.keepOut && sc.keepOut.some(k => x > k[0] && x < k[2] && z > k[1] && z < k[3])) continue; list.push({ x, z, ry: r() * 6, s: (sc.s || 1) * (0.8 + r() * 0.45) }); } const proto = W.build(sc.type, { col: val(sc.col, S) }); instanceGroup(s, proto, list); if (sc.solid !== false) list.forEach(p => E.cols.push({ x: p.x, z: p.z, kind: sc.type, scale: p.s, r: (proto.userData.r || 0.6) * p.s })); });
    // 할 수 있는 자리: 낚시터, 쉬는 소파, 인형뽑기 기계, 꾸미기 상자 …
    E.exitSpot=null;
    (val(area.spots, S) || []).forEach(sp => {
      if (sp.req && !reqOk(sp.req, S)) return;
      const [x, z] = sp.free === false ? [sp.x, sp.z] : freeSpot(sp.x, sp.z); let mk = null;
      if (sp.type === 'fish') { mk = new T.Mesh(M.geo('ripple', () => new T.TorusGeometry(0.7, 0.05, 6, 32)), new T.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false })); mk.rotation.x = -Math.PI / 2; mk.position.set(sp.wx ?? x, 0.06, sp.wz ?? z); mk.renderOrder = 3; s.add(mk); }
      const spot={kind:'spot',id:sp.id,x,z,r:sp.r||2.2,data:sp,mk};
      E.ents.push(spot);
      if(area.indoor&&sp.type==='exit'&&sp.to==='gp')E.exitSpot=spot;
    });
    // 날아다니는(기어 다니는) 곤충
    (val(area.bugs, S) || []).forEach((bz, zi) => {
      if (bz.req && !reqOk(bz.req, S)) return;
      const r = W.rng(zi * 31 + area.id.length * 7 + 5);
      for (let i = 0; i < (bz.n || 2); i++) {
        const tot = bz.set.reduce((a, q) => a + (q[1] || 1), 0); let pick = r() * tot, id = bz.set[0][0]; for (const q of bz.set) { pick -= q[1] || 1; if (pick <= 0) { id = q[0]; break; } }
        const o = M.build('bug_' + id); o.scale.setScalar(1.3); s.add(o);
        const fly = !!o.userData.flap, [cx, cz] = freeSpot(bz.x + (r() - 0.5) * bz.r, bz.z + (r() - 0.5) * bz.r);
        E.ents.push({ kind: 'bug', id, x: cx, z: cz, r: 1.9, obj: o, data: { zone: bz, id, fly }, cx, cz, ph: r() * 6.28, R: Math.min(3.5, bz.r * 0.3 + 1) });
      }
    });
    // 전등·창문 (집 안 낮밤용)
    E.lamps = []; E.wins = []; s.traverse(o => { if (o.userData.lamp !== undefined || o.userData.lampMesh) E.lamps.push(o); if (o.userData.win) { o.material = o.material.clone(); E.wins.push(o); } });
    // 주울 수 있는 탈것 (아직 얻지 않은 것만)
    (val(area.rides, S) || []).forEach(rd => {
      if ((S.rides || []).includes(rd.id) || (rd.req && !reqOk(rd.req, S))) return;
      const [x, z] = freeSpot(rd.x, rd.z), o = M.buildRide(rd.id); o.position.set(x, 0, z); o.rotation.y = rd.rot || 0.6; s.add(o);
      const ring = new T.Mesh(M.geo('rideRing', () => new T.TorusGeometry(0.95, 0.06, 8, 40)), new T.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.05, z); s.add(ring);
      const tag = W.label3d(RIDE_NAME[rd.id] || rd.id, { wd: 2.2, ht: 0.55, bg: '#ffd23f', color: '#1d1714' }); tag.position.set(x, 1.7, z); tag.material=new T.MeshBasicMaterial({map:tag.material.map,toneMapped:false}); s.add(tag);
      E.ents.push({ kind: 'ride', id: rd.id, x, z, r: 2.2, obj: o, data: rd, ring, tag });
    });
    // 가장자리 언덕과 나무로 둘러싸기
    if (area.edge !== false) { const r = W.rng(99), list = []; for (let i = 0; i < 70; i++) { const t = i / 70, side = i % 4; const x = side < 2 ? -area.w / 2 + t * area.w * 1.0 : (side === 2 ? -area.w / 2 - 2 : area.w / 2 + 2); const z = side === 0 ? -area.d / 2 - 2 : side === 1 ? area.d / 2 + 2 : -area.d / 2 + ((i * 37) % 70) / 70 * area.d; list.push({ x: x + (r() - 0.5) * 3, z: z + (r() - 0.5) * 3, ry: r() * 6, s: 1.3 + r() * 0.8 }); } instanceGroup(s, W.build(th.edgeTree || 'tree', { col: th.edgeCol }), list); }
    tufts(s, area, th, area.group === 'glwol' ? (x, z) => overGap(area, x) || blocked(x, z) : blocked);
    // 모으는 반짝이 잎
    E.leaves = [];
    {
      const got=new Set(S.leaves?.[area.id]||[]),n=area.leafCount??(area.id==='gp'?40:14);
      const r=W.rng(area.id.length*31+7),seen=new Set();
      // 주운 자리를 건너뛰기 전에 반짝임의 난수도 소비한다. 그래야 뒤의 좌표가 밀리지 않는다.
      // 과거에 달라진 자리에서 주운 잎도 총량에 포함하고 저장된 기록·보상은 그대로 둔다.
      for(let tries=0;E.leaves.length<n-got.size&&tries<n*60;tries++){
        const x=Math.round((r()-.5)*(area.w-8)),z=Math.round((r()-.5)*(area.d-6));
        if(blocked(x,z)||blocked(x+.8,z)||blocked(x-.8,z))continue;
        const key=x+','+z,ph=r()*6;
        if(got.has(key)||seen.has(key))continue;
        seen.add(key);
        const lf=new T.Group();
        const leaf=M.put(lf,M.SPH(.28,'#ffd23f',M.GLOW('#ffb020',.9)),[0,0,0],[.55,.12,1]);
        leaf.castShadow=false;
        M.put(lf,M.CYL(.02,.02,.25,'#b8860b'),[0,0,-.32],1,[Math.PI/2,0,0]);
        lf.position.set(x,.9,z);lf.rotation.x=-.5;s.add(lf);
        E.leaves.push({x,z,key,obj:lf,ph});
      }
    }
    // 다리 위로 지나는 길
    R.toneMappingExposure = 1.0;
    E.hero = M.build('hero'); s.add(E.hero); E.heroPose = null; E.heroPoseOpt = null; E.vx = E.vz = 0; E.turn = 0; E.rideObj = null; setRide(S.ride || null);
    const sp = (area.spawns || {})[spawnKey || 'start'] || area.spawns?.start || [0, 0];
    E.hero.position.set(sp[0], groundY(sp[1]), sp[1]); E.hero.rotation.y = sp[2] ?? 0;
    E.party = [];
    ['butdol', ...(S.party || [])].forEach((id, i) => { const m = follower(id); m.position.set(sp[0] - 1 - i * 0.8, 0, sp[1] + 1 + i * 0.3); if (id === 'bau') m.scale.multiplyScalar(0.8); s.add(m); E.party.push(m); });

    // 상호작용하는 것들
    const flags = S.flags || {};
    (area.npcs || []).forEach(n => { if (n.req && !reqOk(n.req, S)) return; if (n.hide && reqOk(n.hide, S)) return; const m = M.build(val(n.model, S) || n.id); m.position.set(n.x, 0, n.z); m.rotation.y = n.rot || 0; if (n.scale) m.scale.multiplyScalar(n.scale); s.add(m); if (!n.ai && !n.roam) addCollider(n.x, n.z, { r: 0.55 }); const first = (n.talk || []).find(x => reqOk(x.req, S)); let bang = null; if (first && first.q) { bang = W.sprite('!', { color: '#ffffff', strokeColor: '#d6302f', stroke: 26, size: 190, s: 1.0, font: 'Jua, sans-serif', weight: 400 }); bang.position.set(n.x, (m.userData.h || 1.7) * m.scale.y + 1.0, n.z); s.add(bang); } E.ents.push({ kind: 'npc', id: n.id, x: n.x, z: n.z, obj: m, data: n, r: 2.4, bang }); });
    (area.steles || []).forEach(st => { if (st.req && !reqOk(st.req, S)) return; const found = (S.learned || []).includes(st.ch); const o = place('stele', st.x, st.z, st.rot || 0, { ch: st.ch, found }); E.ents.push({ kind: 'stele', id: 'st:' + st.ch, x: st.x, z: st.z, obj: o, data: st, r: 2.4, found }); });
    (area.dirs || []).forEach(d => { const lit = !!flags['dir:' + d.ch]; const o = place('dirstone', d.x, d.z, d.rot || 0, { ch: d.ch, col: d.col, lit }); E.ents.push({ kind: 'dir', id: 'dir:' + d.ch, x: d.x, z: d.z, obj: o, data: d, r: 2.6, lit }); });
    (area.obstacles || []).forEach(ob => {
      if (flags['ob:' + ob.id] || (ob.req && !reqOk(ob.req, S))) return;
      const opts = ob.kind === 'gap' ? { ...ob.opts, need: ob.need } : ob.opts;
      const o = place(ob.kind, ob.x, ob.z, ob.rot || 0, opts), col = o.userData.col;
      if (col) { col.gate = true; col.hole = ob.kind === 'hole'; }
      const en = { kind: 'obstacle', id: ob.id, x: ob.x, z: ob.z, obj: o, data: ob, r: ob.reach || 3.2 };
      if (area.group === 'glwol' && col?.z1 > col?.z0) {
        en.wall = col;
        const cover = o.userData.coverBox;
        // 바위 그림자처럼 바닥에 붙은 넓은 장식은 시야를 가리는 벽에 포함하지 않는다.
        if (cover) {
          cover.min.x = Math.max(cover.min.x, col.x0 - .28);
          cover.max.x = Math.min(cover.max.x, col.x1 + .28);
        }
        const top = cover?.max.y || .45;
        en.tapBox = new T.Box3(new T.Vector3(col.x0 - .12, 0, col.z0), new T.Vector3(col.x1 + .12, top, col.z1));
        // 예전 저장의 잎 좌표를 옮기지 않고, 장애물을 치우면 그 자리에 드러낸다.
        for (const leaf of E.leaves) {
          if (leaf.x < col.x0 || leaf.x > col.x1 || leaf.z < col.z0 || leaf.z > col.z1) continue;
          leaf.cover = en;
          leaf.obj.visible = false;
        }
      }
      E.ents.push(en);
    });
    (area.portals || []).forEach(p => { if (p.req && !reqOk(p.req, S)) return; const o = place('portal', p.x, p.z, 0, { label: p.label, col: p.col }, false); E.ents.push({ kind: 'portal', id: p.id, x: p.x, z: p.z, obj: o, data: p, r: 2.2 }); });
    (area.foes || []).forEach(f => { if (f.req && !reqOk(f.req, S)) return; if (f.once && flags['foe:' + f.id]) return; const m = M.build(f.set[0]); m.position.set(f.x, 0, f.z); m.rotation.y = Math.PI; s.add(m); E.ents.push({ kind: 'foe', id: f.id, x: f.x, z: f.z, home: [f.x, f.z], obj: m, data: f, r: 1.3, t: Math.random() * 5, dir: Math.random() * 6 }); });
    (area.triggers || []).forEach(t => { if (t.once && flags['tr:' + t.id]) return; E.ents.push({ kind: 'trigger', id: t.id, x: t.x, z: t.z, r: t.r || 3, data: t }); });
    (area.labels || []).forEach(l => { const sp2 = W.sprite(l.text, { w: 512, h: 128, size: 60, font: 'Jua, sans-serif', weight: 400, stroke: 10, s: 1 }); sp2.scale.set(5, 1.25, 1); sp2.position.set(l.x, l.y || 6, l.z); s.add(sp2); });
    // 목표 표시
    E.puffs = [];
    E.marker = new T.Group(); const mk = M.put(E.marker, M.CONE(0.35, 0.7, '#ff3b3b', M.GLOW('#ff2020', 0.8)), [0, 0, 0], 1, [Math.PI, 0, 0]); mk.castShadow = false; E.marker.visible = false; s.add(E.marker);
    E.tapRing = new T.Mesh(new T.RingGeometry(0.4, 0.55, 24), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); E.tapRing.rotation.x = -Math.PI / 2; E.tapRing.position.y = 0.05; s.add(E.tapRing);
    Object.assign(view,{yaw:0,pitch:0,zoom:1,angle:0,tilt:0,distance:1,x:E.hero.position.x,z:E.hero.position.z});
    scene = s; cam.position.set(E.hero.position.x, CAM_Y+groundY(sp[1]), E.hero.position.z + CAM_Z); cam.lookAt(E.hero.position.x, 1+groundY(sp[1]), E.hero.position.z);
    // 지도 위 수집물이 같은 순서로 만들어진 뒤에만 새 지형의 통행 폭을 적용한다.
    (area.bridges||[]).forEach((b,i)=>{
      if(!b.oldWidth)return;
      const q=E.bridges[i],extra=(b.w-b.oldWidth)/2,axis=Math.abs(Math.sin(b.rot||0))>.7?'z':'x';
      q[axis+'0']-=extra;q[axis+'1']+=extra;
    });
    E.guideDots=null;
    E.house=E.tall.find(o=>o.userData.entry);
    if(E.house){
      const {x,z}=E.house.position,[w,d]=E.house.userData.box;
      E.boxes.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,kind:'aptdoor'});
    }
    walk.rebuild();E.blockedTime=0;
    walk.recover(E.hero.position);
    placeParty();
    buildMini(area, S);
    (E.sceneHooks || []).forEach(f => { try { f(s, area, S); } catch (e) { console.warn(e); } });
    return E;
  }
  function reqOk(req, S) { if (!req) return true; const f = S.flags || {}; return (Array.isArray(req) ? req : [req]).every(r => r[0] === '!' ? !f[r.slice(1)] : !!f[r]); }

  // 탭 / 클릭으로 이동
  const ray = new T.Raycaster(), ndc = new T.Vector2(), groundPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function tapGround(e) {
    if (mode !== 'explore' || E.frozen || E.stick) return;
    const rect = canvas.getBoundingClientRect();
    ndc.set((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2); ray.setFromCamera(ndc, cam);
    let best = null, bd = 1e9;
    for (const en of E.ents) {
      if (!en.obj || en.hidden || en.kind === 'foe' || en.kind === 'trigger') continue;
      if (en.tapBox) {
        // 얕은 골짜기는 바닥, 높은 성문은 윗부분까지 누를 수 있다.
        if (ray.ray.intersectsBox(en.tapBox) && (!best?.wall || Math.abs(E.hero.position.x - en.x) < Math.abs(E.hero.position.x - best.x))) {
          best = en; bd = 0;
        }
        continue;
      }
      if (en.data?.type === 'trace' && !en.obj.visible) continue;
      const p = new T.Vector3(en.x, 1 + groundY(en.z), en.z), d = ray.ray.distanceToPoint(p);
      if (d < 1.6 && d < bd) { bd = d; best = en; }
    }
    // 이야기 간판은 바닥의 상호작용 위치보다 높다. 간판을 직접 누른 경우 그 장소로 안내한다.
    for(const en of E.ents)if(en.tapLabel?.visible&&ray.ray.origin.distanceTo(en.tapLabel.position)<40){
      en.tapLabel.updateWorldMatrix(true,false);
      if(ray.intersectObject(en.tapLabel,false).length){best=en;break}
    }
    groundPlane.normal.set(0,1,E.area.slope||0).normalize();
    const hit=ray.ray.intersectPlane(groundPlane,new T.Vector3());
    // 현관은 바닥의 spot이라 기존 obj 전용 선택 검사에서 빠졌다.
    if(E.house){
      const door=E.ents.find(en=>en.id==='home_in');
      E.house.updateMatrixWorld(true);
      const {badge,doors,light}=E.house.userData.entry;
      if(door && (ray.intersectObjects(badge.visible?[badge,light,...doors]:[light,...doors],true).length ||
          hit && Math.hypot(hit.x-door.x,hit.z-door.z)<1.18))best=door;
    }
    // 실내 현관은 별도 obj가 없는 바닥 지점이다. 탭한 경우에만 걸어가서 나간다.
    const exit=E.exitSpot;
    if(exit&&hit&&Math.abs(hit.x-exit.x)<=1.32&&Math.abs(hit.z-exit.z)<=.94)best=exit;
    if (best) {
      const at = interactionPoint(best);
      E.target = { x: at.x, z: at.z, ent: best };
    }
    else if (hit) E.target = { x: hit.x, z: hit.z };
    if (E.target) { E.tapRing.position.set(E.target.x, 0.05+groundY(E.target.z), E.target.z); E.tapRing.rotation.x=-Math.PI/2+Math.atan(E.area.slope||0); E.tapRing.material.opacity = 0.9; E.tapRing.scale.setScalar(1); }
  }

  function nearest() {
    const h = E.hero.position, exit=E.exitSpot;
    // 현관 매트에서는 지나가는 가족이 행동 버튼을 가로채지 않도록 한다.
    if(exit&&!exit.hidden&&Math.abs(h.x-exit.x)<=1.32&&Math.hypot(h.x-exit.x,h.z-exit.z)<exit.r)return exit;
    let best = null, bd = Infinity, bug = null;
    for (const en of E.ents) {
      if (en.kind === 'foe' || en.kind === 'trigger' || en.hidden) continue;
      // 중앙에서의 기존 시전 거리는 유지하고 봉인을 따라 옆으로도 같은 거리를 적용한다.
      const d = Math.hypot(h.x - en.x, h.z - (en.wall ? wallZ(en.wall, h.z) : en.z));
      if (!(d < en.r)) continue;
      // 길을 열거나 대화하는 중에 지나가는 곤충이 행동 버튼을 가로채지 않는다.
      if (E.area.group === 'glwol' && en.kind === 'bug') {
        if (!bug || d < bug.distance) bug = { en, distance: d };
      } else if (d < bd) { bd = d; best = en; }
    }
    return best || bug?.en || null;
  }


  // 옆에 서면 눈이 먼저 따라가고 고개가 뒤따른다. 등 뒤를 지날 때는 정면으로 돌아온다.
  function attend(m, target, dt, weight) {
    const u=m.userData;
    let yaw=0, pitch=0;
    if (target && weight>0) {
      const dx=target.position.x-m.position.x, dz=target.position.z-m.position.z;
      const d=Math.hypot(dx,dz);
      const a=Math.atan2(dx,dz)+(u.turn||0)-m.rotation.y;
      const front=Math.max(0,Math.min(1,(Math.cos(a)+.42)*2.2));
      const amount=front*weight*Math.min(1,d*2);
      yaw=Math.max(-.52,Math.min(.52,Math.atan2(Math.sin(a),Math.cos(a))*.74))*amount;
      const height=o=>o.position.y+(o.userData.h||1.7)*o.scale.y*.69;
      pitch=Math.max(-.18,Math.min(.24,Math.atan2(height(m)-height(target),d)))*amount;
    }
    const mix=1-Math.exp(-dt*7.4);
    u.gaze=(u.gaze||0)+(yaw-(u.gaze||0))*mix;
    u.pitchTo=(u.pitchTo||0)+(pitch-(u.pitchTo||0))*mix;
    return {look:u.gaze,pitch:u.pitchTo};
  }
  function nearbyActor(h) {
    let closest=null, best=3.9;
    for (const en of E.ents) {
      if(en.kind!=='npc'||en.hidden||!en.obj?.visible)continue;
      const dx=en.x-h.position.x,dz=en.z-h.position.z;
      const d=Math.hypot(dx,dz);
      const forward=dx*Math.sin(h.rotation.y)+dz*Math.cos(h.rotation.y);
      if(d<best&&forward>-.32*d){closest=en.obj;best=d}
    }
    return closest;
  }
  function moveParty(h,dt,t) {
    let mx = 0, mz = 0, steering=null;
    const stick=!E.frozen && E.stick;
    if (stick) {
      mx=stick.x*stick.power; mz=stick.z*stick.power;
    } else if (!E.frozen) {
      mx = (E.keys.r || 0) - (E.keys.l || 0); mz = (E.keys.d || 0) - (E.keys.u || 0);
      // 잠수하거나 이미 수집한 대상을 추적하지 않는다.
      const follow=E.target?.ent;
      if(follow&&(follow.hidden||!E.ents.includes(follow)))E.target=null;
      if (!mx && !mz && E.target) {
        steering=walk.steer(h.position,E.target,dt);
        if(steering.arrived!=null){
          const en=E.target.ent;
          E.target=null;E.vx=E.vz=0;
          if(steering.arrived&&en&&E.onArrive)E.onArrive(en);
        }else{mx=steering.dx;mz=steering.dz}
      }
    }
    // 방향키와 조이스틱만 카메라 기준이다. 길찾기는 처음부터 월드 좌표다.
    if(!steering&&(mx||mz)){
      const c=Math.cos(view.angle),s=Math.sin(view.angle);
      [mx,mz]=[mx*c+mz*s,mz*c-mx*s];
    }
    const L = Math.hypot(mx, mz), wantMove0 = L > 0.01, ride = (E.shrink || (E.area && E.area.noRide) || E.heroPose) ? null : E.ride;
    if (E.heroPose && wantMove0 && E.onStand) E.onStand();
    const wantMove = wantMove0 && !E.heroPose;
    if (E.rideObj) E.rideObj.visible = !!ride;
    // 끝까지 밀지 않아도 자연스럽게 달린다. 약한 밀기와 좁은 실내는 원래처럼 걷는다.
    const mount = RIDE_MOTION[ride], power = stick ? stick.power : 1;
    const quick = E.S?.travelPace !== 'classic' && !E.area.indoor && !mount && !E.shrink && !E.sneak;
    const profile = quick ? QUICK_PACE : CLASSIC_PACE;
    const intent = quick
      ? smoothStep(Math.max(0, Math.min(1, (power - .55) / .2)))
      : (power >= .8 ? 1 : 0);
    const canRun = wantMove && !mount && !E.sneak && !E.shrink && intent > 0;
    E.walkTime = canRun ? Math.min(profile.delay + profile.ramp, E.walkTime + dt) : 0;
    const ramp = canRun && E.keys.run ? 1 : Math.max(0, (E.walkTime - profile.delay) / profile.ramp);
    const pace = E.speed + (profile.speed - E.speed) * smoothStep(ramp) * intent;
    E.running = ramp > 0 && (!quick || power * pace > E.speed);
    const top = power * (E.shrink ? 0.7 : 1) * (mount ? mount.speed : pace);
    const tvx = wantMove ? mx / L * top : 0, tvz = wantMove ? mz / L * top : 0;
    // 반대로 꺾을 때도 먼저 제동해 좁은 골목에서 관성으로 지나치지 않게 한다.
    const braking = !wantMove || E.vx * mx + E.vz * mz < 0;
    const response = braking ? (mount?.brake ?? profile.brake) : (mount?.accel ?? 12);
    const blend = E.frozen || E.heroPose ? 1 : 1 - Math.exp(-dt * response);
    E.vx += (tvx - E.vx) * blend; E.vz += (tvz - E.vz) * blend;
    if(steering?.len!=null&&dt>0){
      // 코너에서 이전 방향의 관성 때문에 벽으로 되돌아가는 것을 막는다.
      const speed=Math.min(steering.len/dt,top,Math.max(top*.34,Math.hypot(E.vx,E.vz)));
      E.vx=mx*speed;E.vz=mz*speed;
    }
    let vel = Math.hypot(E.vx, E.vz); if (vel < 0.05 && !wantMove) { E.vx = E.vz = 0; vel = 0; }
    if(vel>0)walk.recover(h.position);
    const x0 = h.position.x, z0 = h.position.z;
    if (vel > 0) {
      walk.move(h.position,E.vx*dt,E.vz*dt);
      if(dt>0){E.vx=(h.position.x-x0)/dt;E.vz=(h.position.z-z0)/dt}
      vel=Math.hypot(E.vx,E.vz);
    }
    const moving = Math.hypot(h.position.x-x0,h.position.z-z0)>dt*.2;
    if (!moving) { E.walkTime = 0; E.running = false; }
    E.blockedTime=E.target&&wantMove&&!moving?(E.blockedTime||0)+dt:0;
    if(E.blockedTime>.19){
      E.blockedTime=0;
      if(E.target.retried){E.target=null;E.vx=E.vz=0}
      else {E.target.route=null;E.target.retried=true}
    }
    let turn = 0;
    if (moving) {
      const want = Math.atan2(E.vx, E.vz); let d = want - h.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); const step = d * Math.min(1, dt * (mount?.turn ?? 12)); h.rotation.y += step; turn = step / Math.max(dt, 1e-3);
      const last = E.trail[0]; if (Math.hypot(last[0] - h.position.x, last[1] - h.position.z) > 0.25) { E.trail.unshift([h.position.x, h.position.z]); E.trail.length = 80; }
    }
    E.turn = (E.turn || 0) + (turn - (E.turn || 0)) * Math.min(1, dt * 8);
    if(E.area.slope)h.position.y=groundY(h.position.z);
    const moved = Math.hypot(h.position.x - x0, h.position.z - z0);
    const neighbor=(!moving&&!ride&&!E.heroPose)?nearbyActor(h):null;
    const gaze=attend(h,neighbor,dt,.82);
    M.tick(h,t,moving,{dt,speed:vel/E.speed,turn:E.turn,ride,distance:moved,pose:E.heroPose,...gaze,...E.heroPoseOpt});
    if (ride && E.rideObj) {
      const ru = E.rideObj.userData, bank = Math.max(-3, Math.min(3, E.turn));
      for (const w of ru.wheels) w.rotation.x += moved / ru.wr;
      if (ru.crank) {
        ru.crank.rotation.x = h.userData.gait || 0;
        for (const pedal of ru.pedals) pedal.rotation.x = -ru.crank.rotation.x;
      }
      if (ru.deck) ru.deck.rotation.z = -bank * 0.045;
      else E.rideObj.rotation.z = -bank * 0.038;
    }
    // 발밑 먼지: 걸을 때는 발걸음마다 살짝, 달리거나 탈것을 타면 더 자주
    const stepN = Math.floor((h.userData.gait || 0) / Math.PI);
    if (moving && stepN !== E.stepN) { E.stepN = stepN; if (E.running || ride || (stepN % 2 === 0)) puff(h.position.x - Math.sin(h.rotation.y) * 0.35, h.position.z - Math.cos(h.rotation.y) * 0.35, ride ? '#e9e2d4' : '#f4ecdc', ride || E.running ? 0.9 : 0.55); }
    // 잎 모으기
    for (let i = E.leaves.length - 1; i >= 0; i--) { const lf = E.leaves[i]; if (lf.cover) continue; lf.obj.rotation.y = t * 2 + lf.ph; lf.obj.position.y = groundY(lf.z)+0.9 + Math.sin(t * 2.5 + lf.ph) * 0.15; if (Math.hypot(lf.x - h.position.x, lf.z - h.position.z) < 1.3) { E.scene.remove(lf.obj); E.leaves.splice(i, 1); puff(lf.x, lf.z, '#ffe58a'); if (E.onLeaf) E.onLeaf(lf); } }
    for (let i = E.puffs.length - 1; i >= 0; i--) { const p = E.puffs[i]; p.t += dt; const k = p.t / 0.55; if (k >= 1) { E.scene.remove(p.m); E.puffs.splice(i, 1); continue; } p.m.scale.setScalar((0.25 + k * 0.6) * (p.m.userData.sz || 1)); p.m.position.y = groundY(p.m.position.z)+0.15 + k * 0.4; p.m.material.opacity = 0.55 * (1 - k); }
    h.scale.setScalar(E.shrink ? 0.45 : 1);
    // 따라오는 친구들
    E.party.forEach((m, i) => {
      const k = Math.min(E.trail.length - 1, 5 + i * 5), p = E.trail[k];
      const dx = p[0] - m.position.x, dz = p[1] - m.position.z, d = Math.hypot(dx, dz), mv = d > 0.3;
      let fsp = 0, ft = 0;
      if (mv) { const cap = Math.max(E.speed * 1.05, vel * 1.08) * (d > 3 ? 1.35 : 1); const sp = Math.min(d, cap * dt); fsp = sp / Math.max(dt, 1e-3); m.position.x += dx / d * sp; m.position.z += dz / d * sp; const want = Math.atan2(dx, dz) + (m.userData.turn || 0); let a = want - m.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); const st = a * Math.min(1, dt * 8); m.rotation.y += st; ft = st / Math.max(dt, 1e-3); }
      if(E.area.slope)m.position.y=groundY(m.position.z);
      // 움직일 때는 앞을 보고, 멈추면 함께 이야기하는 주민 또는 주인공 쪽으로 몸을 기울인다.
      const watch=attend(m,neighbor||h,dt,mv?0:.83);
      M.tick(m,t,mv&&fsp>.3,{dt,speed:fsp/E.speed,turn:ft,...watch});
    });
  }
  const coverRay = new T.Ray(), coverHit = new T.Vector3();
  function updateExplore(dt, t, motionTime=dt) {
    const h = E.hero; if (!h) return;
    if (E.onTick) { try { E.onTick(dt, t); } catch (e) { console.warn(e); } }
    for (const f of E.ticks) { try { f(dt, t); } catch (e) { console.warn(e); } }
    // 느린 기기에서도 달린 실시간만큼 이동한다. 충돌과 꺾기는 50ms 이하로 나눈다.
    // 동물·시계·퀘스트·장면 이벤트는 한 프레임에 한 번만 처리한다.
    const steps=Math.max(1,Math.ceil(motionTime/.05));
    for(let i=0;i<steps;i++){
      moveParty(h,motionTime/steps,t);
      if(E.frozen || h!==E.hero || mode!=='explore')break;
    }
    if(h!==E.hero || mode!=='explore')return;
    // 적은 돌아다니다가 가까우면 쫓아온다
    for (const en of E.ents) {
      if (en.kind === 'foe') {
        const dh = Math.hypot(h.position.x - en.x, h.position.z - en.z);
        let vx = 0, vz = 0;
        if (dh>1e-6 && dh < 7 && !E.frozen && !en.data.still) { vx = (h.position.x - en.x) / dh; vz = (h.position.z - en.z) / dh; }
        else if (!en.data.still) { en.t -= dt; if (en.t < 0) { en.t = 1.5 + Math.random() * 2.5; en.dir = Math.random() * 6.28; en.idle = Math.random() < 0.4; } if (!en.idle) { vx = Math.sin(en.dir); vz = Math.cos(en.dir); } const hd = Math.hypot(en.x - en.home[0], en.z - en.home[1]); if (hd > (en.data.roam || 5)) { vx = (en.home[0] - en.x) / hd; vz = (en.home[1] - en.z) / hd; } }
        const sp = (dh < 7 ? 3.6 : 1.6) * dt;
        const nx = en.x + vx * sp, nz = en.z + vz * sp;
        let fm = false; if ((vx || vz) && !blocked(nx, nz)) { en.x = nx; en.z = nz; fm = true; const want = Math.atan2(vx, vz); let a = want - en.obj.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); en.obj.rotation.y += a * Math.min(1, dt * 10); }
        en.obj.position.set(en.x, 0, en.z); M.tick(en.obj, t, fm, { dt, speed: dh < 7 ? 1.6 : 0.8 });
        if (dh < 1.5 && !E.frozen && E.onEncounter) { E.onEncounter(en); break; }
      } else if (en.kind === 'trigger') {
        if (!E.frozen && Math.hypot(h.position.x - en.x, h.position.z - en.z) < en.r && E.onTrigger && reqOk(en.data.req, E.S)) { E.onTrigger(en); break; }
      } else if (en.kind === 'bug') {
        if (en.hidden) { en.obj.visible = false; continue; } en.obj.visible = true;
        if(en.data.forage){en.data.forage(en,t);continue}
        en.obj.userData.scuttle?.(t*6);
        const q = t * (en.data.fly ? 0.55 : 0.25) + en.ph, nx = en.cx + Math.cos(q) * en.R + Math.sin(q * 2.3) * en.R * 0.35, nz = en.cz + Math.sin(q * 1.3) * en.R * 0.8;
        if (!blocked(nx, nz)) { const dxb = nx - en.x, dzb = nz - en.z; if (dxb || dzb) en.obj.rotation.y = Math.atan2(dxb, dzb); en.x = nx; en.z = nz; }
        en.obj.position.set(en.x, en.data.fly ? 0.5 + Math.sin(t * 2.1 + en.ph) * 0.35 : 0, en.z); M.tick(en.obj, t, true, { dt });
      } else if (en.kind === 'spot') { if (en.mk) { const k = (t * 0.6 + en.x) % 1; en.mk.scale.setScalar(0.6 + k * 0.9); en.mk.material.opacity = 0.8 * (1 - k); }
      } else if (en.kind === 'ride') { en.ring.rotation.z = t; en.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06); en.tag.position.y = 1.7 + Math.sin(t * 2.5) * 0.12; en.obj.rotation.y = (en.data.rot || 0.6) + Math.sin(t * 0.8) * 0.15;
      } else if (en.kind === 'npc' && en.ai) {
        const a=en.ai, d=Math.hypot(en.x-h.position.x,en.z-h.position.z);
        const look=attend(en.obj,h,dt,a.pose||a.moving?0:Math.max(0,Math.min(1,4.9-d)));
        M.tick(en.obj,t,!!a.moving,{dt,speed:a.speed||.8,wave:a.wave,still:E.frozen||!!a.pose,...look,...a.opt,pose:a.pose});
        a.wave=false;
        if (en.bang) en.bang.position.set(en.x, (en.obj.userData.h || 1.7) * en.obj.scale.y + 1.0 + Math.sin(t * 4) * 0.15, en.z);
      } else if (en.kind === 'npc') {
        const dxh = h.position.x - en.x, dzh = h.position.z - en.z, dn = Math.hypot(dxh, dzh), base = en.data.rot || 0, want = dn < 5.5 ? Math.atan2(dxh, dzh) + (en.obj.userData.turn || 0) : base;
        let a = want - en.obj.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); if(!E.frozen)en.obj.rotation.y+=a*(1-Math.exp(-dt*3.25));
        const watch=attend(en.obj,h,dt,Math.max(0,Math.min(1,5.5-dn)));
        const wave = dn < 4.5 && !en.waved; if (wave) en.waved = true; if (dn > 9) en.waved = false;
        M.tick(en.obj,t,false,{dt,wave,...watch,still:E.frozen}); if (en.bang) en.bang.position.y = (en.obj.userData.h || 1.7) * en.obj.scale.y + 1.0 + Math.sin(t * 4) * 0.15; }
    }
    // 소품 움직임
    for (const o of E.tick) { const u = o.userData; if (u.anim) u.anim(t, dt); if (u.spin) { if (u.walk) u.spin.rotation.y += dt * 1.2; else if (u.spinOn !== false) u.spin.rotation.z += dt * 2.5; } if (u.bob) u.bob.position.y = 2.5 + Math.sin(t * 2) * 0.15; if (u.orbit) { u.orbit.rotation.y = t * 0.35; u.orbit.children.forEach((c, i) => { c.position.y = c.userData.y0 + Math.sin(t * 1.5 + i) * 0.25; }); } if (u.flicker) o.children.forEach((c, i) => { if (c.isMesh) c.scale.y = 1 + Math.sin(t * 9 + i) * 0.15; }); }
    // 카메라
    const opening = E.area.id === 'gp' && E.frozen && E.S.flags['tr:intro'] && !E.S.flags.p_done;
    const fx = opening ? h.position.x+1.05 : E.focus ? E.focus.x : h.position.x;
    // 집 앞에서는 시선을 처마 쪽으로 조금 올려 작은 화면에도 집 이름과 현관이 함께 들어온다.
    // 좌우로 긴 글월나라에서 달리는 중에도 세로 화면 안에 주인공과 앞길이 함께 보인다.
    const narrow = E.area.group === 'glwol' && cam.aspect < .82;
    const v=view, follow=1-Math.exp(-dt*(narrow ? 10 : 3.6)),rotateRate=1-Math.exp(-dt*14);
    const locked=opening||E.focus;
    // 360도를 여러 번 돌아도 가장 짧은 쪽으로 복귀한다.
    const diff=(locked?0:v.yaw)-v.angle;
    v.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*rotateRate;
    v.tilt+=((locked?0:v.pitch)-v.tilt)*rotateRate;
    v.distance+=((locked?1:v.zoom)-v.distance)*rotateRate;
    const porch=E.house&&!locked?Math.max(0,Math.min(1,(9-Math.hypot(h.position.x-E.house.position.x,h.position.z-E.house.position.z-5))/4))*Math.max(0,Math.cos(v.angle))*Math.min(1,v.distance):0;
    const fz = E.focus&&!opening ? E.focus.z : h.position.z-porch*2.15;
    const tilt=Math.atan2(CAM_Y-.9,CAM_Z)+v.tilt;
    // 세로 화면에서 지나치게 멀어지면 실제로 달려도 느리게 보인다.
    const framing = narrow && !locked ? Math.min(1.9, Math.max(1, .75 / cam.aspect)) : 1;
    const radius=Math.hypot(CAM_Y-.9,CAM_Z)*v.distance*framing;
    const range = opening ? Math.max(7, 10 / cam.aspect) : E.focus?.near ? CAM_Z*.78 : radius*Math.cos(tilt);
    const height = opening ? 3.15 : E.focus?.near ? CAM_Y*.78 : .9+radius*Math.sin(tilt);
    if (opening) {
      // 서예 선생님과 아이의 얼굴이 함께 보이는 방향으로 몸을 돌린다.
      const teacher = E.ents.find(e=>e.id==='elder');
      if (teacher) teacher.obj.rotation.y=-.52;
      h.rotation.y=.86;
      E.party[0].rotation.y=.55;
    }
    // 인물의 초점을 따라간 다음 원호 위에 놓아 회전 중 건물을 가로지르지 않는다.
    v.x+=(fx-v.x)*follow;
    v.z+=(fz+(E.focus?.near&&!opening?3.2:0)-v.z)*follow;
    const base=groundY(v.z);
    cam.position.set(v.x+Math.sin(v.angle)*range,base+height,v.z+Math.cos(v.angle)*range);
    cam.lookAt(v.x,base+(opening ? .47 : .9),v.z);
    if (E.camOverride) { const o = E.camOverride, hp = h.position; cam.position.set(hp.x + o[0], o[1], hp.z + o[2]); cam.lookAt(hp.x, 0.8, hp.z); }   // 시험용 가까이 보기
    if (E.camLook) { const c = E.camLook; c.follow?.(dt); cam.position.set(c.from[0], c.from[1], c.from[2]); cam.lookAt(c.at[0], c.at[1], c.at[2]); const f = c.fov || 40; if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } } else if (cam.fov !== 40) { cam.fov = 40; cam.updateProjectionMatrix(); }   // 사진기로 보기
    const sun = E.scene.userData.sun, so = E.sunOff; sun.position.set(h.position.x + so[0], so[1]+groundY(h.position.z), h.position.z + so[2]); sun.target.position.set(h.position.x, groundY(h.position.z), h.position.z);
    // 가리는 건물은 흐리게
    // 탈것 안내판은 카메라가 돌아가도 글자의 앞면을 보인다.
    for(const e of E.ents)if(e.kind==='ride')e.tag.quaternion.copy(cam.quaternion);
    if (E.decor.length) squashDecor(h.position.x, h.position.z);
    const sight=sightline(h.position.x,h.position.z);
    if (E.area.group === 'glwol') {
      coverRay.origin.copy(h.position).y += .78;
      coverRay.direction.subVectors(cam.position, coverRay.origin).normalize();
    }
    for(const b of E.tall){
      const x=b.position.x-h.position.x,z=b.position.z-h.position.z;
      const dz=x*sight.sin+z*sight.cos,dx=Math.abs(x*sight.cos-z*sight.sin);
      const [w,d]=b.userData.boxView||b.userData.box||[5,5],c=Math.abs(sight.cos),s=Math.abs(sight.sin);
      const bounds = b.userData.coverBox;
      const hide = bounds
        ? !!coverRay.intersectBox(bounds, coverHit) && coverHit.distanceToSquared(coverRay.origin) < cam.position.distanceToSquared(coverRay.origin)
        : dz>(b.userData.entry?-1.84:0)&&dz<sight.reach(b.userData.tall||6)+(w*s+d*c)/2&&dx<(w*c+d*s)/2+1.5;
      if(b.userData.hid===hide)continue;
      b.userData.hid=hide;
      b.traverse(o=>{
        if(!o.isMesh||o.userData.foot||o.userData.keepVisible)return;
        if(!o.userData.originalMat) {
          o.userData.originalMat=o.material;
          if(bounds)o.userData.originalShadow=o.castShadow;
        }
        if(hide&&!o.userData.fadedMat){
          o.userData.fadedMat=o.material.clone();
          o.userData.fadedMat.transparent=true;
          o.userData.fadedMat.opacity=bounds?Math.min(.12,o.material.opacity):b.name==='willow'?.052:.24;
          if (bounds) o.userData.fadedMat.depthWrite=false;
        }
        o.material=hide?o.userData.fadedMat:o.userData.originalMat;
        o.castShadow=!hide && (!bounds || o.userData.originalShadow);
      });
    }
    // 목표 화살표
    if (E.mark) {
      // 가장자리에 이미 도착했다면 길 한가운데까지 더 걸으라는 표시를 남기지 않는다.
      if (E.marker.userData.wall) E.mark[1] = E.marker.position.z = wallZ(E.marker.userData.wall, h.position.z);
      const near = E.target?.guide || Math.hypot(E.mark[0] - h.position.x, E.mark[1] - h.position.z) < 4;
      E.marker.visible = !near && !E.frozen;
      E.marker.position.y = groundY(E.mark[1]) + 3.6 + Math.sin(t * 3) * 0.25;
    }
    if (E.tapRing.material.opacity > 0) { E.tapRing.material.opacity = Math.max(0, E.tapRing.material.opacity - dt * 1.5); E.tapRing.scale.multiplyScalar(1 + dt * 0.8); }
    showRoute(t);
    drawMini();
  }
  // 길 안내 중에만 캐릭터 앞쪽 바닥에 짧은 발자국을 남긴다.
  function showRoute(t){
    const route=E.target?.guide&&E.target.route;
    if(!route?.length||E.frozen){if(E.guideDots)E.guideDots.visible=false;return}
    if(!E.guideDots){
      const geo=M.geo('waymark',()=>new T.CircleGeometry(1,10).rotateX(-Math.PI/2));
      E.guideDots=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:'#ffde57',toneMapped:false}),14);
      E.scene.add(E.guideDots);
    }
    const mesh=E.guideDots;
    mesh.visible=true;
    let {x,z}=E.hero.position,next=.65+t*.96%.48,k=0;
    for(const goal of route){
      const dx=goal.x-x,dz=goal.z-z,d=Math.hypot(dx,dz);
      while(next<d&&k<14){
        const r=.072+(14-k)*.004;
        viewMatrix.makeScale(r,1,r).setPosition(x+dx*next/d,.11,z+dz*next/d);
        mesh.setMatrixAt(k++,viewMatrix);
        next+=.48;
      }
      if(k===14)break;
      next-=d;x=goal.x;z=goal.z;
    }
    mesh.count=k;mesh.instanceMatrix.needsUpdate=true;
  }
  function removeEnt(en) {
    if (!en) return;
    if (en.obj) { E.scene.remove(en.obj); const c = en.obj.userData.col; if (c) { E.cols = E.cols.filter(x => x !== c); E.boxes = E.boxes.filter(x => x !== c); walk.rebuild(); } }
    if (en.wall) {
      for (const leaf of E.leaves) if (leaf.cover === en) {
        leaf.cover = null;
        leaf.obj.visible = true;
      }
      E.tall = E.tall.filter(o => o !== en.obj);
      E.tick = E.tick.filter(o => o !== en.obj);
    }
    E.ents = E.ents.filter(x => x !== en);
  }
  function setMarker(x, z) {
    if (x == null) { E.marker.visible = false; E.mark = null; return; }
    if (E.area.group === 'glwol') {
      const gate = E.ents.find(en => en.wall && en.x === x && en.z === z);
      E.marker.userData.wall = gate?.wall;
      if (gate) z = interactionPoint(gate).z;
    }
    E.marker.visible = true; E.marker.position.set(x, 3.6, z); E.mark = [x, z];
  }

  // ---------- 미니맵 ----------
  const mini = document.getElementById('mini');
  let miniBase = null;
  // 지도 바탕 그리기: px = 긴 쪽 픽셀 수 (작은 지도 200, 크게 보기는 화면 해상도에 맞춰)
  function renderBase(area, S, px, big) {
    const c = document.createElement('canvas'); const sc = px / Math.max(area.w, area.d); c.width = Math.round(area.w * sc); c.height = Math.round(area.d * sc); const g = c.getContext('2d');
    const X = x => (x + area.w / 2) * sc, Z = z => (z + area.d / 2) * sc;
    const th = val(area.theme, S);
    g.fillStyle = th.ground || '#8fc96a'; g.fillRect(0, 0, c.width, c.height);
    const fillPoly = (p, col) => { g.fillStyle = col; g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.closePath(); g.fill(); };
    (val(area.ground, S) || []).forEach(gd => gd.polys.forEach(p => fillPoly(p, gd.col)));
    (val(area.zones, S) || []).forEach(z => { g.fillStyle = z.col; g.fillRect(X(z.x - z.w / 2), Z(z.z - z.d / 2), z.w * sc, z.d * sc); });
    (val(area.ponds, S) || []).forEach(p => fillPoly(p.poly, '#4aa8e0'));
    const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = Math.max(1, w * sc); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); };
    if (big) (area.roads || []).forEach(r => line(r.pts, r.w + 1.4, '#cfc9bd'));
    (area.roads || []).forEach(r => line(r.pts, r.w, '#6a6e7a'));
    if (big) (area.roads || []).forEach(r => { if (r.line !== false && r.w > 3) { g.setLineDash([sc * 1.2, sc * 1.2]); line(r.pts, 0.15, '#f2d24a'); g.setLineDash([]); } });
    (area.paths || []).forEach(r => line(r.pts, r.w, '#d9c9a0'));
    (val(area.water, S) || []).forEach(w => { if (big) line(w.pts, w.w + 2.4, w.bank || '#6f9a55'); line(w.pts, w.w, w.col || '#4aa8e0'); });
    (area.bridges || []).forEach(b => { g.fillStyle = '#c8b89a'; const L = b.len || 12, Wd = b.w || 4, r = Math.abs(Math.sin(b.rot || 0)) > 0.7; g.fillRect(X(b.x - (r ? L : Wd) / 2), Z(b.z - (r ? Wd : L) / 2), (r ? L : Wd) * sc, (r ? Wd : L) * sc); });
    E.decor.forEach(b => { const cx = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [b.x + u * b.hw * b.c - v * b.hd * b.s, b.z + u * b.hw * b.s + v * b.hd * b.c]); fillPoly(cx, big ? 'rgba(120,110,130,.75)' : 'rgba(70,70,90,.45)'); if (big) { g.strokeStyle = 'rgba(40,36,50,.55)'; g.lineWidth = Math.max(1, sc * 0.15); g.stroke(); } });
    E.boxes.forEach(b => { g.fillStyle = big ? 'rgba(90,80,110,.85)' : 'rgba(40,40,60,.55)'; g.fillRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * sc, (b.z1 - b.z0) * sc); });
    if (area.north) { // 실제 북쪽 (지도를 돌린 지역)
      const R0 = big ? Math.max(16, px / 70) : 12, [nx, nz] = area.north, cx = c.width - R0 - 4, cy = R0 + 4; g.save(); g.translate(cx, cy); g.rotate(Math.atan2(nx, -nz));
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(0, 0, R0, 0, 7); g.fill(); if (big) { g.strokeStyle = '#1d1714'; g.lineWidth = 2; g.stroke(); }
      g.fillStyle = '#d6302f'; g.beginPath(); g.moveTo(0, -R0 * 0.85); g.lineTo(R0 * 0.42, R0 * 0.25); g.lineTo(-R0 * 0.42, R0 * 0.25); g.closePath(); g.fill();
      g.fillStyle = '#1d1714'; g.font = `bold ${Math.round(R0 * 0.75)}px sans-serif`; g.textAlign = 'center'; g.fillText('北', 0, R0 * 0.92); g.restore();
    }
    return { c, sc, X, Z };
  }
  function buildMini(area, S) {
    miniBase = renderBase(area, S, 200, false);
    mini.width = miniBase.c.width; mini.height = miniBase.c.height;
  }
  function cleanupPin(g,x,y,r,kind) {
    const col = kind === 'trash' ? '#ffda32' : '#53f7ff';
    g.fillStyle = col; g.strokeStyle = '#143637'; g.lineWidth = Math.max(1.6,r*.23);
    g.beginPath(); g.moveTo(x,y-r); g.lineTo(x+r*.8,y); g.lineTo(x,y+r);
    g.lineTo(x-r*.8,y); g.closePath(); g.fill(); g.stroke();
    return col;
  }
  // 크게 보기: 화면 해상도에 맞춰 새로 그리고, 이름표를 단다
  function bigMap(area, S, px, nameOf) {
    const B = renderBase(area, S, px, true), g = B.c.getContext('2d'), { X, Z } = B, u = Math.max(10, px / 95), placed = [];
    // 이름표가 겹치면 위·아래로 비켜 놓는다
    const chip = (x, y0, text, bg = '#fffaf0', fg = '#1d1714', fs = u * 0.95) => { g.font = `${Math.round(fs)}px Jua, sans-serif`; const w = g.measureText(text).width + fs * 0.8, h = fs * 1.45;
      const hit = yy => placed.some(r => Math.abs(r.x - x) < (r.w + w) / 2 + 2 && Math.abs(r.y - yy) < (r.h + h) / 2 + 1);
      let y = y0; for (const dy of [0, -(h + 2), h + 2, -2 * (h + 2), 2 * (h + 2), -3 * (h + 2)]) { if (!hit(y0 + dy)) { y = y0 + dy; break; } }
      placed.push({ x, y, w, h }); g.fillStyle = bg; g.strokeStyle = '#1d1714'; g.lineWidth = Math.max(1.5, fs / 9); g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else g.rect(x - w / 2, y - h / 2, w, h); g.fill(); g.stroke(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + fs * 0.05); };
    const dot = (x, y, r, col) => { g.fillStyle = col; g.strokeStyle = '#1d1714'; g.lineWidth = Math.max(1.5, r / 4); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); };
    // 산책로의 수집 표시를 가리지 않게 먼저 자리를 잡고, 이름표는 부탁마다 하나만 붙인다.
    const named = new Set(), cleaning = E.ents.some(e => e.kind === 'trash');
    for (const en of E.ents) {
      if (en.kind === 'trash' || en.kind === 'otrash') placed.push({x:X(en.x), y:Z(en.z), w:u, h:u*1.2});
    }
    (area.labels || []).forEach(l => chip(X(l.x), Z(l.z), l.text, 'rgba(255,255,255,.88)', '#2a3a5a', u * 1.05));
    for (const en of E.ents) {
      if(en.data?.type==='bulssiPost')continue; // 확대·축소되는 지도에 별도 길 안내 버튼을 붙인다.
      if(en.data?.type==='trace'&&(en.hidden||!en.data.discovered))continue;
      const x = X(en.x), y = Z(en.z);
      if (en.kind === 'npc') {
        dot(x, y, u * 0.42, '#ffd23f');
        const labelX = cleaning && en.id === 'ranger' ? x - u*3.2 : x;
        if (nameOf) chip(labelX, y - u * 1.15, nameOf(en.id), '#fff6c8', '#1d1714', u * 0.78);
      }
      else if (en.kind === 'portal') { dot(x, y, u * 0.6, '#8a6aff'); chip(x, y - u * 1.3, en.data.label || '웅덩이', '#e6dcff'); }
      else if (en.kind === 'spot') { const home = en.data.home, fish = en.data.type === 'fish'; dot(x, y, u * 0.5, home ? '#ff5a3a' : fish ? '#3fa8ff' : '#ff9a3a'); if (!fish || en.id.endsWith('1')) chip(x, y - u * 1.2, home ? '우리 집' : fish ? '낚시터' : (en.data.label || '').replace(/에 들어가기|하기$/g, ''), home ? '#ffd8cc' : fish ? '#d8f0ff' : '#ffe6c8'); }
      else if (en.kind === 'ride') { dot(x, y, u * 0.45, '#ff5aa8'); chip(x, y - u * 1.1, RIDE_NAME[en.id] || '탈것', '#ffd8ec', '#1d1714', u * 0.75); }
      else if (en.kind === 'stele') { dot(x, y, u * 0.42, en.found ? '#bbbbbb' : '#ffffff'); g.fillStyle = '#1d1714'; g.font = `bold ${Math.round(u * 0.6)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(en.found ? '✓' : '?', x, y + 1); }
      else if (en.kind === 'dir') { dot(x, y, u * 0.55, '#3fd0ff'); g.fillStyle = '#1d1714'; g.font = `${Math.round(u * 0.75)}px 'Noto Serif KR', serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(en.data.ch, x, y + 1); }
      else if (en.kind === 'trash' || en.kind === 'otrash') {
        const col = cleanupPin(g,x,y,u*.6,en.kind), key = en.req || en.kind;
        if (!named.has(key)) {
          named.add(key);
          chip(Math.min(x+u*3.6,B.c.width-u*2.7),y,en.kind === 'trash' ? '쓰레기' : '윗물 쓰레기',col,'#1d1714',u*.78);
        }
      }
      else if (en.kind === 'foe') dot(x, y, u * 0.38, '#1a1826');
    }
    if (E.mark) { const x = X(E.mark[0]), y = Z(E.mark[1]), r = u * 0.95; g.fillStyle = '#ff3b3b'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); chip(x, y + u * 1.5, '지금 할 일', '#ff3b3b', '#ffffff', u * 0.8); }
    const h = E.hero.position, hx = X(h.x), hy = Z(h.z); g.save(); g.translate(hx, hy); g.rotate(-E.hero.rotation.y + Math.PI); g.fillStyle = '#ffffff'; g.strokeStyle = '#d6302f'; g.lineWidth = Math.max(2, u / 5); g.beginPath(); g.moveTo(0, -u * 0.9); g.lineTo(u * 0.7, u * 0.7); g.lineTo(-u * 0.7, u * 0.7); g.closePath(); g.fill(); g.stroke(); g.restore(); chip(hx, hy + u * 1.4, '나', '#d6302f', '#ffffff', u * 0.85);
    return { canvas: B.c, hero: [hx / B.c.width, hy / B.c.height] };
  }
  let miniT = 0;
  function drawMini() {
    if (!miniBase || !mini.offsetParent) return;
    if ((miniT = (miniT + 1) % 3)) return;
    const g = mini.getContext('2d'), { c, X, Z } = miniBase;
    g.drawImage(c, 0, 0);
    for (const en of E.ents) {
      if(en.data?.type==='trace'&&(en.hidden||!en.data.discovered))continue;
      const col = en.kind === 'spot' ? (en.data.type === 'fish' ? '#3fa8ff' : '#ff9a3a') : en.kind === 'ride' ? '#ff5aa8' : en.kind === 'bug' ? null : en.kind === 'portal' ? (en.data.home ? '#ff5a3a' : '#8a6aff') : en.kind === 'npc' ? '#ffd23f' : en.kind === 'stele' ? (en.found ? '#bbbbbb' : '#ffffff') : en.kind === 'foe' ? '#1a1826' : en.kind === 'dir' ? '#3fd0ff' : null;
      if (!col) continue; g.fillStyle = col; g.strokeStyle = '#1d1714'; g.lineWidth = 1; g.beginPath(); g.arc(X(en.x), Z(en.z), en.kind === 'portal' ? 4 : 3, 0, 7); g.fill(); g.stroke();
    }
    for (const en of E.ents) {
      if (en.kind !== 'trash' && en.kind !== 'otrash') continue;
      cleanupPin(g,X(en.x),Z(en.z),5,en.kind);
    }
    if (E.mark) { g.fillStyle = '#ff3b3b'; g.beginPath(); const x = X(E.mark[0]), y = Z(E.mark[1]); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 3 : 7; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); g.strokeStyle = '#fff'; g.stroke(); }
    const home=E.ents.find(en=>en.id==='home_in');
    if(home){
      g.save();g.translate(X(home.x),Z(home.z));
      g.fillStyle='#a32e35';g.strokeStyle='white';g.lineWidth=2;g.lineJoin='round';
      g.beginPath();g.moveTo(-8,-1);g.lineTo(0,-8);g.lineTo(8,-1);g.lineTo(6,-1);g.lineTo(6,6);g.lineTo(-6,6);g.lineTo(-6,-1);g.closePath();g.fill();g.stroke();
      g.fillStyle='#fff0a8';g.fillRect(-2,0,4,6);g.restore();
    }
    window.MoonPost?.mini(g,X,Z);
    const h = E.hero.position; g.save(); g.translate(X(h.x), Z(h.z)); g.rotate(-E.hero.rotation.y + Math.PI); g.fillStyle = '#ffffff'; g.strokeStyle = '#d6302f'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -6); g.lineTo(5, 5); g.lineTo(-5, 5); g.closePath(); g.fill(); g.stroke(); g.restore();
  }

  // ---------- 전투 무대 ----------
  const BT = { scene: null, party: [], foes: [] };
  let softEdge = null;
  function loadBattle(th, partyIds, foeIds, opts = {}) {
    mode = 'battle';
    const town = E.area?.id === 'gp';
    const s = makeScene(Object.assign({}, th, { fogNear: 18, fogFar: 60 })); BT.scene = s;
    if (town) th = Object.assign({}, th, {ground: '#b5bd58', arena:'#d6b581'});
    const gm = groundMat(th.ground || '#8fc96a', 7); gm.vertexColors = true;
    const g = new T.Mesh(tintGround(new T.CircleGeometry(30, 64), 3), gm); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; s.add(g);
    // 무대 둘레의 낮은 언덕과 풀포기
    { const r = W.rng(11), hc = new T.Color(th.ground || '#8fc96a').offsetHSL(0, 0.03, -0.05); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.95 + i * 0.14) + r() * 0.1, d = 22 + r() * 6; const h = new T.Mesh(M.geo('hill', () => new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), new T.MeshStandardMaterial({ color: hc, roughness: 1 })); h.scale.set(7 + r() * 6, 2 + r() * 2.5, 5 + r() * 3); h.position.set(Math.cos(a) * d * 1.3, 0, Math.sin(a) * d - 6); s.add(h); } }
    tufts(s, { id: 'battle', w: 40, d: 26 }, th, (x, z) => Math.abs(x) < 7 && z > -3 && z < 5);
    // 싸움 마당: 가장자리가 풀밭으로 스르르 번진다
    if (!softEdge) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); const gr = c.createRadialGradient(64, 64, 20, 64, 64, 63); gr.addColorStop(0, '#fff'); gr.addColorStop(0.62, '#fff'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); softEdge = new T.CanvasTexture(cv); }
    const pm = new T.MeshStandardMaterial({ color: th.arena || th.path || '#d9c9a0', roughness: 1, alphaMap: softEdge, transparent: true, depthWrite: false });
    const pad = new T.Mesh(new T.PlaneGeometry(19, 19), pm); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.012; pad.scale.set(1.45, town ? .63 : .8, 1); pad.receiveShadow = true; s.add(pad);
    const r = W.rng(opts.seed || 5), deco = th.deco || ['tree', 'bush', 'rock'];
    for (let i = 0; i < 16; i++) { const a = Math.PI * (0.95 + r() * 1.1), d = 12 + r() * 8; const o = W.build(deco[i % deco.length], { col: th.decoCol }); o.position.set(Math.cos(a) * d * 1.3, 0, Math.sin(a) * d * 0.7 - 4); o.scale.multiplyScalar(1 + r() * 0.6); s.add(o); }
    (th.backdrop || []).forEach(([k, x, z, sc, o]) => { const b = W.build(k, o); b.position.set(x, 0, z); b.scale.setScalar(sc || 1); s.add(b); });
    pad.renderOrder = -2;
    BT.backdrop=window.dressArena(s, town, E.S?.flags.p_rain && !E.S.flags.p_done);
    if(foeIds.includes('sjCloud'))BT.backdrop=LAKE_ART.theater(s);
    if(partyIds.length)PALACE.battle(s,E.area?.id);
    BT.party = []; BT.foes = [];
    const ppos = [[-2.8, 0.8], [-4.55, -0.45], [-4.0, 1.65], [-5.72, -0.7], [-3.4, -2.0], [-5.0, 1.3], [-5.1, -2.4]];
    partyIds.forEach((id, i) => { const m = M.build(id); const [x, z] = ppos[i] || [-6, 0]; m.position.set(x, 0, z); m.rotation.y = 1.0 + (m.userData.turn || 0); if (i > 1) m.scale.multiplyScalar(0.85); if (id === 'bau') m.scale.multiplyScalar(0.8); s.add(m); m.userData.home = [x, z]; BT.party.push(m); });
    const n = foeIds.length;
    const fpos = n === 1 ? [[2.8, 0]] : n === 2 ? [[1.95, 1.05], [4.14, -0.65]] : [[1.35, 1.1], [3.28, -.86], [4.78, 1.1]];
    foeIds.forEach((id, i) => { const m = M.build(id); const [x, z] = fpos[i]; m.position.set(x, 0, z); m.rotation.y = -1.0; const big = opts.boss ? 1.45 : 1; m.scale.multiplyScalar(big); s.add(m); m.userData.home = [x, z]; BT.foes.push(m); });
    scene = s;
    BT.look = new T.Vector3();
    BT.camBase = new T.Vector3(.4,4.2,0);
    BT.shot={push:0,pan:0,hit:0,dx:0,sx:0,sy:0};
    applyBattleCamera();
    s.userData.sun.position.set(6, 16, 10); s.userData.sun.target.position.set(0, 0, 0);
    return BT;
  }
  function updateBattle(dt, t) {
    BT.scene.userData.sjAnimate?.(t);
    for(const m of BT.party){M.tick(m,t,false,{dt,still:true});BATTLE_ART.pose(m,dt,t,false)}
    for(const m of BT.foes){M.tick(m,t,false,{dt,still:true});BATTLE_ART.pose(m,dt,t,true)}
    applyBattleCamera();
  }

  // ---------- 타이틀 무대 ----------
  const TT = { cast: [] };
  function loadTitle(th) {
    mode = 'title';
    const s = makeScene(th); scene = s;
    const g = new T.Mesh(new T.CircleGeometry(60, 48), M.mat(th.ground, { roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; s.add(g);
    const tree = W.build('sprout', { size: 2.2, glow: 1 }); tree.position.set(0, 0, -12); s.add(tree);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const o = W.build(i % 3 ? 'tree' : 'blossom'); o.position.set(Math.cos(a) * 24, 0, Math.sin(a) * 16 - 6); o.scale.setScalar(1.3); s.add(o); }
    const ids = ['bulssi', 'iseul', 'butdol', 'hero', 'kkaebi', 'bau', 'hwiri'];
    TT.cast = ids.map((id, i) => { const m = M.build(id); m.position.set((i - 3) * 1.75, 0, 1.6 - Math.abs(i - 3) * 0.3); m.rotation.y = -((i - 3) * 0.12) + (m.userData.turn || 0); if (id === 'bau') m.scale.multiplyScalar(0.8); s.add(m); M.setMood(m, 'happy'); return m; });
    const glyphs = '一火水木山日月人大中'.split('');
    TT.glyphs = glyphs.map((c, i) => { const sp = W.sprite(c, { color: '#fff6c8', strokeColor: '#a87408', s: 1.0 }); sp.position.set((i - 4.5) * 2.1, 2.9 + (i % 3) * 0.75, -7 - (i % 2) * 2); s.add(sp); return sp; });
    s.userData.sun.position.set(10, 20, 14);
    return TT;
  }
  function updateTitle(dt, t) {
    TT.cast.forEach(m => M.tick(m, t, false, { dt }));
    TT.glyphs.forEach((g, i) => { g.position.y = 2.9 + (i % 3) * 0.75 + Math.sin(t * 0.8 + i) * 0.3; });
    const a = Math.sin(t * 0.15) * 0.2, asp = innerWidth / innerHeight, d = asp < 1.4 ? 13.5 : 10.5;
    cam.position.set(Math.sin(a) * d, 2.6, Math.cos(a) * d + 1.6); cam.lookAt(0, 1.9, -1);
  }

  // ---------- 초상화 (대화창 얼굴) ----------
  const PR = { r: null, s: null, cam: null, cache: new Map(), models: new Map() };
  const ICON = new Map();
  function icon(id, opt = {}) {
    const key = id + (opt.plain ? ':p' : '');
    if (ICON.has(key)) return ICON.get(key);
    try {
      portrait('hero'); // 그리기 준비 (PR 렌더러)
      const m = M.build(id, { plain: true });
      PR.s.children.filter(c => c.userData && c.userData.id).forEach(c => PR.s.remove(c));
      if (m.userData.blob) m.remove(m.userData.blob);
      m.rotation.y = opt.rot ?? (m.userData.swim ? 1.2 : m.userData.bug ? 0.5 : 0.35); PR.s.add(m); M.tick(m, 0.4, false, { dt: 0.016, still: true });
      // 도감에서는 날개가 접히는 임의의 한 프레임 대신 무늬가 보이는 자세를 쓴다.
      const butterfly=id==='bug_whitebf'||id==='bug_tigerbf';
      if(butterfly){
        m.rotation.y=3.28;
        for(const wing of m.userData.flap)wing.rotation.z=.14*wing.userData.side;
      }
      const box = new T.Box3().setFromObject(m), c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3()), r = Math.max(sz.x, sz.y, sz.z);
      if(butterfly)PR.cam.position.set(c.x,c.y+r*1.87,c.z+r*.51);
      else PR.cam.position.set(c.x, c.y + r * (m.userData.bug ? 1.2 : 0.25), c.z + r * 2.1);
      PR.cam.lookAt(c);
      PR.r.render(PR.s, PR.cam);
      const url = PR.r.domElement.toDataURL('image/png'); PR.s.remove(m); ICON.set(key, url); return url;
    } catch (e) { return ''; }
  }
  function clearPortrait(id) { [...PR.cache.keys()].forEach(k => { if (k.startsWith(id + ':')) PR.cache.delete(k); }); if (PR.models) { const m = PR.models.get(id); if (m && m.parent) m.parent.remove(m); PR.models.delete(id); } }
  function portrait(id, mood) {
    const key = id + ':' + (mood || 'normal');
    if (PR.cache.has(key)) return PR.cache.get(key);
    try {
      if (!PR.r) {
        PR.r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); PR.r.setSize(256, 256); PR.r.outputEncoding = T.sRGBEncoding; PR.r.toneMapping = T.ACESFilmicToneMapping;
        PR.s = new T.Scene(); PR.s.add(new T.HemisphereLight('#ffffff', '#8a7a60', 1.0)); const d = new T.DirectionalLight('#fff4e0', 1.1); d.position.set(2, 4, 5); PR.s.add(d);
        PR.cam = new T.PerspectiveCamera(30, 1, 0.1, 50);
      }
      let m = PR.models.get(id); if (!m) { m = M.build(id); PR.models.set(id, m); }
      PR.s.children.filter(c => c.userData && c.userData.id).forEach(c => PR.s.remove(c));
      PR.s.add(m); m.rotation.y = (m.userData.turn || 0) * 0.6; m.position.set(0, 0, 0);
      M.setMood(m, mood || m.userData.face?.base || 'normal');
      if (m.userData.body) m.userData.body.position.y = 0;
      const box = new T.Box3().setFromObject(m), size = box.getSize(new T.Vector3());
      const h = size.y, ty = box.max.y - h * 0.3, dist = Math.max(1.4, Math.min(h, 2.6) * 1.55);
      PR.cam.position.set(0, ty + h * 0.03, dist); PR.cam.lookAt(0, ty, 0);
      PR.r.render(PR.s, PR.cam);
      const url = PR.r.domElement.toDataURL('image/png');
      PR.cache.set(key, url); return url;
    } catch (e) { return ''; }
  }

  function puff(x, z, col = '#f4ecdc', sz = 1) { if (!E.scene || E.puffs.length > 40) return; const m = new T.Mesh(M.geo('puff', () => new T.SphereGeometry(0.5, 10, 8)), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false })); m.position.set(x, groundY(z)+0.15, z); m.userData.sz = sz; E.scene.add(m); E.puffs.push({ m, t: 0 }); }
  // 확대와 흔들림이 동시에 카메라 위치를 덮어쓰지 않게 한 번만 적용한다.
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function camShake(a=.25,dur=.35){
    const shot=BT.shot;
    if(reducedMotion||mode!=='battle'||!shot)return Promise.resolve();
    const key=++shot.hit;
    return tween(dur,k=>{
      if(shot.hit!==key)return;
      shot.sx=a*.44*Math.sin(24*k)*(1-k);
      shot.sy=a*.27*Math.sin(33*k)*(1-k);
    });
  }
  function camPush(dx,dur=.55){
    const shot=BT.shot;
    if(reducedMotion||mode!=='battle'||!shot)return Promise.resolve();
    const key=++shot.pan;
    return tween(dur,k=>{
      if(shot.pan!==key)return;
      shot.push=Math.sin(k*Math.PI)**2;
      shot.dx=dx*shot.push;
    });
  }
  function applyBattleCamera(){
    const {shot,camBase:b,look}=BT;
    if(!shot)return;
    // 전투를 연 뒤 태블릿을 돌려도 동료와 적 모두 화면 안에 둔다.
    b.z=Math.max(10.5,16.5/cam.aspect);
    // 세로 화면에서 카메라가 뒤로 빠져도 강가 그림의 위쪽 끝이 보이지 않게 한다.
    if(BT.backdrop){
      const height=Math.max(6.2,.4*b.z+2);
      BT.backdrop.scale.set(29*height/6.2,height,1);
      BT.backdrop.position.y=height/2-.55;
    }
    look.y=innerHeight<500 ? -.18 : .36;
    // 세로 방향으로 멀어진 카메라 때문에 무대 전체가 안개 속에 잠기지 않게 한다.
    const retreat=Math.max(0,b.z-16.5);
    if (BT.scene.fog) { BT.scene.fog.near=18+retreat; BT.scene.fog.far=60+retreat; }
    const {push,dx,sx,sy}=shot;
    cam.position.set(b.x+dx+sx,b.y-.28*push+sy,b.z-1.04*push);
    cam.lookAt(look.x+dx*.54,look.y,look.z);
  }

  addEventListener('keydown', e => { if (e.key === 'Shift') E.keys.run = 1; });
  addEventListener('keyup', e => { if (e.key === 'Shift') E.keys.run = 0; });

  // ---------- 화면 좌표 ----------
  const pv = new T.Vector3();
  function toScreen(obj, fy = 0.5, x = 0, z = 0) {
    const h = (obj.userData.h || 1.6) * obj.scale.y;
    pv.set(obj.position.x + x, obj.position.y + h * fy, obj.position.z + z); pv.project(cam);
    return { x: (pv.x + 1) / 2 * innerWidth, y: (1 - pv.y) / 2 * innerHeight };
  }
  function worldToScreen(x, y, z) { pv.set(x, y, z); pv.project(cam); return { x: (pv.x + 1) / 2 * innerWidth, y: (1 - pv.y) / 2 * innerHeight }; }

  // ---------- 동작 ----------
  const act = {
    async lunge(m, dir = 1, dist = 1.4) { m.userData.gesture?.("attack"); const x0 = m.position.x; await tween(0.16, k => { m.position.x = x0 + dir * dist * easeOut(k); m.position.y = Math.sin(k * Math.PI) * 0.3; }); await tween(0.24, k => { m.position.x = x0 + dir * dist * (1 - easeIO(k)); m.position.y = 0; }); },
    async hop(m, hgt = 0.6) { const y0 = m.position.y; await tween(0.35, k => { m.position.y = y0 + Math.sin(k * Math.PI) * hgt; }); },
    async shake(m) { const x0 = m.position.x; await tween(0.4, k => { m.position.x = x0 + Math.sin(k * 40) * 0.12 * (1 - k); }); },
    async ko(m) { const s0 = m.scale.y, y0 = m.position.y; await tween(0.5, k => { m.rotation.z = (m.rotation.y > 0 ? 1 : -1) * k * 1.4; m.position.y = y0 - k * 0.3; }); m.visible = false; void s0; },
    async spin(m) { const r0 = m.rotation.y; await tween(0.5, k => { m.rotation.y = r0 + easeIO(k) * Math.PI * 2; }); m.rotation.y = r0; },
    async squash(m) { await tween(0.3, k => { const s = 1 + Math.sin(k * Math.PI) * 0.2; m.userData.body.scale.set(s, 2 - s, s); }); m.userData.body.scale.set(1, 1, 1); }
  };

  // ---------- 후처리: 위아래가 살짝 흐린 미니어처 느낌 + 은은한 빛 번짐 + 색감 ----------
  // (r149에서는 장면을 렌더 타깃에 그릴 때도 톤 매핑이 이미 적용되므로, 마지막 단계에서는 sRGB 변환만 한다)
  const POST = { on: !iPad && !lowGfx && R.capabilities.isWebGL2 && !/nopost/.test(location.search), w: 0, h: 0 };
  if (POST.on) {
    try {
      const mk = (o = {}) => new T.WebGLRenderTarget(2, 2, Object.assign({ type: T.HalfFloatType, depthBuffer: false }, o));
      POST.main = mk({ depthBuffer: true, samples: lowEnd ? 2 : 4 }); POST.a = mk(); POST.b = mk();
      POST.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); POST.scene = new T.Scene();
      const vs = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
      const sm = (u, fs, tm = false) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: tm });
      POST.down = sm({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 px; varying vec2 vUv;\nvoid main() { vec3 c = texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(c * 0.25, 1.0); }');
      POST.blur = sm({ t: { value: null }, dir: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;\nvoid main() { vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + dir * 1.385).rgb + texture2D(t, vUv - dir * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + dir * 3.231).rgb + texture2D(t, vUv - dir * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }');
      POST.fin = sm({ t: { value: null }, bl: { value: null }, tilt: { value: 0 }, fy: { value: 0.5 }, bloom: { value: 0.3 }, sat: { value: 1.08 } },
        'uniform sampler2D t; uniform sampler2D bl; uniform float tilt; uniform float fy; uniform float bloom; uniform float sat; varying vec2 vUv;\nvoid main() {\n  vec3 c = texture2D(t, vUv).rgb; vec3 b = texture2D(bl, vUv).rgb;\n  float k = smoothstep(0.2, 0.62, abs(vUv.y - fy)) * tilt; c = mix(c, b, k);\n  c += max(b - vec3(0.8), vec3(0.0)) * bloom;\n  float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, sat);\n  gl_FragColor = vec4(c, 1.0);\n  #include <tonemapping_fragment>\n  #include <encodings_fragment>\n}');
      POST.quad = new T.Mesh(new T.PlaneGeometry(2, 2), POST.down); POST.quad.frustumCulled = false; POST.scene.add(POST.quad);
    } catch (e) { POST.on = false; }
  }
  const dbs = new T.Vector2();
  // 미리보기와 사진에 같은 보조광을 쓴다. 초상화나 다른 장면에 조명이 남지 않는다.
  function drawActors(world,camera) {
    M.lantern.value=mode==='explore'&&world===E.scene ? window.SKY?.night()||0 : 0;
    try { R.render(world,camera); } finally { M.lantern.value=0; }
  }
  function renderFrame() {
    if (E.playingMini) return;
    if (E.camLook?.scene) { R.render(E.camLook.scene, cam); return; }
    cullScatter(scene);
    if (!POST.on) { drawActors(scene,cam); return; }
    R.getDrawingBufferSize(dbs);
    if (POST.w !== dbs.x || POST.h !== dbs.y) { POST.w = dbs.x; POST.h = dbs.y; POST.main.setSize(dbs.x, dbs.y); POST.qw = Math.max(1, dbs.x >> 2); POST.qh = Math.max(1, dbs.y >> 2); POST.a.setSize(POST.qw, POST.qh); POST.b.setSize(POST.qw, POST.qh); }
    const q = POST.quad, pass = (m, to) => { q.material = m; R.setRenderTarget(to); R.render(POST.scene, POST.cam); };
    R.setRenderTarget(POST.main); drawActors(scene,cam);
    POST.down.uniforms.t.value = POST.main.texture; POST.down.uniforms.px.value.set(1 / dbs.x, 1 / dbs.y); pass(POST.down, POST.a);
    for (let i = 1; i <= 2; i++) { const bu = POST.blur.uniforms; bu.t.value = POST.a.texture; bu.dir.value.set(i / POST.qw, 0); pass(POST.blur, POST.b); bu.t.value = POST.b.texture; bu.dir.value.set(0, i / POST.qh); pass(POST.blur, POST.a); }
    const u = POST.fin.uniforms, want = mode === 'explore' ? (E.focus && E.focus.near ? 0.45 : 0.65) : mode === 'title' ? 0.5 : 0.3;
    u.t.value = POST.main.texture; u.bl.value = POST.a.texture; u.tilt.value += (want - u.tilt.value) * 0.08; u.fy.value = mode === 'explore' ? 0.5 : 0.48;
    pass(POST.fin, null);
  }

  // ---------- 루프 ----------
  let mode = 'none', scene = null, last = performance.now(), clock = 0, overlayCb = null;
  function loop(now) {
    // 작업대가 열려 있으면 본편의 이동, 시계, 3D 그리기를 모두 멈춘다.
    if (window.BAKERY?.active) { last = now; requestAnimationFrame(loop); return; }
    const elapsed = Math.max(0,(now-last)/1000);
    const dt = Math.min(.05,elapsed); last=now; clock+=dt;
    // 다른 앱에서 돌아오거나 긴 로딩이 끝났을 때 밀린 거리를 한꺼번에 이동하지 않는다.
    const motionTime = document.hidden ? 0 : elapsed>.25 ? dt : Math.min(.125,elapsed);
    for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; tw.t += dt; const k = Math.min(1, tw.t / tw.dur); tw.fn(tw.ease(k)); if (k >= 1) { tweens.splice(i, 1); tw.res(); } }
    if (mode === 'explore') updateExplore(dt, clock, motionTime);
    else if (mode === 'battle') updateBattle(dt, clock);
    else if (mode === 'title') updateTitle(dt, clock);
    const sk = scene && scene.userData.sky; if (sk && sk.userData.clouds) sk.userData.clouds.rotation.y += dt * 0.006;
    UT.value = clock;
    if (scene && !document.hidden) renderFrame();
    if (overlayCb) overlayCb(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.ENGINE = {
    E, BT, TT, cam, R, tapGround, removeEnt, placeParty, loadArea, camShake, camPush, puff, setRide, RIDE_NAME, icon, freeSpot, setDaylight, bigMap, clearPortrait, envFor, loadBattle, loadTitle, portrait, toScreen, worldToScreen, tween, act, setMarker, nearest, interactionPoint, reqOk, val, blocked:walk.blocked, walk,
    drawActors, get mode() { return mode; }, lowGfx, setMode(m) { mode = m; }, onOverlay(f) { overlayCb = f; }, lowEnd, iPad,
    clear() { scene = null; mode = 'none'; },
    resumeExplore() { if (E.scene) { scene = E.scene; mode = 'explore'; E.keys = {}; } },
    scene() { return scene; }
  };
})();

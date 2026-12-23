"""경주 지도 자료 만들기 → gyeongju/map.json (생성된 파일이니 손으로 고치지 말 것)
원본: Overture Maps (대부분 © OpenStreetMap contributors, ODbL), 높이: AWS Terrain Tiles (Mapzen terrarium)
쓰는 법: pip install pyarrow shapely numpy pillow && python tools/gen_gyeongjumap.py [받은 자료를 둘 폴더]

관광 안내도처럼 시내를 크게 편 지도: 첨성대 둘레는 1 km가 약 47칸, 바다 쪽은 약 2칸.
가운데에서의 방향은 실제 그대로이고 거리만 f(r)로 줄인다. x = 동쪽, y = 남쪽 (화면의 z)"""
import base64, heapq, json, math, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, shapely
from shapely.ops import linemerge
import mapkit

W, S, E, N = 128.98, 35.57, 129.74, 36.02
LON0, LAT0 = 129.2205, 35.8345
KX, KY = 111.32 * math.cos(math.radians(LAT0)), 110.99
X0, Y0, X1, Y1 = -92, -60, 136, 84
OUT = os.path.join(os.path.dirname(__file__), '..', 'gyeongju', 'map.json')
CACHE = sys.argv[1] if len(sys.argv) > 1 else '.gyeongjumap-cache'
os.makedirs(CACHE, exist_ok=True); os.makedirs(os.path.dirname(OUT), exist_ok=True)

f = lambda r: 28 * np.log1p(r / 0.6) + 0.6 * r
def warp(a):
    p = np.column_stack([(a[:, 0] - LON0) * KX, (LAT0 - a[:, 1]) * KY]); r = np.maximum(np.hypot(*p.T), 1e-9)
    return p * (f(r) / r)[:, None]
local = lambda r: np.sqrt((28 / (0.6 + r) + 0.6) * f(np.maximum(r, 1e-3)) / np.maximum(r, 1e-3))   # 그 자리의 크기 배율
GEO = shapely.box(W, S, E, N); BOX = shapely.box(X0, Y0, X1, Y1); R = lambda v: round(float(v), 2)
def proj(g, step=0.001): return shapely.transform(shapely.segmentize(g, step), warp)
xy = lambda lon, lat: warp(np.array([[lon, lat]]))[0]
def rings(g, tol, least):
    o = []
    for p in getattr(g.intersection(BOX).simplify(tol), 'geoms', [g.intersection(BOX).simplify(tol)]):
        if p.geom_type == 'Polygon' and p.area > least: o.append([[[R(x), R(y)] for x, y in r.coords] for r in [p.exterior, *p.interiors] if shapely.Polygon(r).area > 0.15])
    return o

JOBS = [('base', 'water', ['subtype', 'class', 'names']), ('transportation', 'segment', ['subtype', 'class', 'names', 'road_flags']), ('buildings', 'building', ['height', 'num_floors', 'names', 'class'])]
with ThreadPoolExecutor(3) as ex: WATER, SEG, BLD = ex.map(lambda j: mapkit.fetch(CACHE, (W, S, E, N), *j, lambda g: g), JOBS)

# 장소 (첨성대·월지·대왕신종·자하문·금오봉은 자료의 이름으로 찾은 자리. 문무대왕릉은 봉길 바닷가 앞 바위섬이라 바닷가에서 조금 나간 자리)
P = {'star': (129.2190, 35.8347), 'tomb': (129.2105, 35.8386), 'pond': (129.2268, 35.8348), 'bell': (129.2273, 35.8299), 'temple': (129.3321, 35.7899), 'sea': (129.4900, 35.7385), 'namsan': (129.2228, 35.7888), 'ktx': (129.1390, 35.7985)}
PX = np.array([xy(*p) for p in P.values()])

# 물: 바다, 강, 호수
sea, wet, lakes = [], [], []
for r in WATER:
    if 'Polygon' not in r['g'].geom_type or r['class'] in ('sea', 'bay', 'wastewater', 'swimming_pool'): continue
    g = shapely.make_valid(r['g']).intersection(GEO)
    if g.is_empty: continue
    g = shapely.make_valid(proj(g)); (sea if r['class'] == 'ocean' else wet).append(g)
    if r['class'] not in ('ocean', 'river', 'stream') and g.area > 0.6: lakes.append(g)
sea = shapely.union_all(sea).buffer(0.02); allwet = shapely.union_all([sea, *wet]).buffer(0.03)

# 길, 기찻길
RANK = {'motorway': 3, 'trunk': 3, 'primary': 2, 'secondary': 2, 'tertiary': 1}
RAIL = ('standard_gauge',)
def lines(rows, tol, least):
    g = linemerge(shapely.union_all([proj(r['g']) for r in rows]).intersection(BOX)); o = []
    for l in getattr(g, 'geoms', [g]):
        l = l.simplify(tol)
        if l.length > least: o.append([[R(x), R(y)] for x, y in l.coords])
    return o
near = lambda g: np.hypot((g.centroid.x - LON0) * KX, (g.centroid.y - LAT0) * KY) < 2.2
roads = [[k, l] for k in (3, 2, 1) for l in lines([r for r in SEG if RANK.get(r['class'], 1 if r['class'] in ('unclassified', 'residential', 'living_street') and near(r['g']) else 0) == k], 0.06, 0.8)]
rail = lines([r for r in SEG if r['class'] in RAIL], 0.08, 2)

# 대전에서 오는 길: 실제 선로와 도로를 이어 가장 빠른 길을 찾는다
def graph(cost):
    G = {}
    for r in SEG:
        c = cost(r['class'])
        if not c or r['g'].geom_type != 'LineString': continue
        q = [(round(x, 6), round(y, 6)) for x, y in r['g'].coords]
        for a, b in zip(q, q[1:]): d = c * math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY); G.setdefault(a, []).append((b, d)); G.setdefault(b, []).append((a, d))
    return G
def closest(G, p): return min(G, key=lambda a: math.hypot((a[0] - p[0]) * KX, (a[1] - p[1]) * KY))
def way(G, a, b):
    a, b = closest(G, a), closest(G, b); D, prev, Q = {a: 0}, {}, [(0, a)]
    while Q:
        d, u = heapq.heappop(Q)
        if u == b: break
        if d > D[u]: continue
        for v, c in G[u]:
            if d + c < D.get(v, 1e9): D[v] = d + c; prev[v] = u; heapq.heappush(Q, (d + c, v))
    if b not in D: raise SystemExit(f'길이 이어지지 않음: {a} → {b}')
    q = [b]
    while q[-1] != a: q.append(prev[q[-1]])
    l = shapely.LineString(shapely.transform(shapely.segmentize(shapely.LineString(q[::-1]), 0.001), warp).coords).simplify(0.05)
    k = [c for c in l.coords if BOX.buffer(-0.3).contains(shapely.Point(c))]
    return [[R(x), R(y)] for x, y in k]
GR, GC = graph(lambda c: 1 if c in RAIL else 0), graph(lambda c: {'motorway': 1, 'trunk': 1.3, 'primary': 1.8, 'secondary': 2.1, 'tertiary': 2.6, 'unclassified': 4, 'residential': 5, 'living_street': 6}.get(c, 0))
hw = [q for r in SEG if r['class'] == 'motorway' for q in r['g'].coords]; west = min(hw, key=lambda q: q[0])
hs = [q for r in SEG if r['class'] in RAIL for q in r['g'].coords if q[0] < W + 0.05]
print('고속도로 서쪽 끝', west, '/ 기찻길 서쪽 끝 후보', sorted({(round(x, 2), round(y, 2)) for x, y in hs})[:8])
def rail_start():   # 서쪽 끝 선로 가운데 경주역까지 가장 곧게 오는 것 = 고속선
    best = None
    for q in sorted(set(hs))[::15]:
        try: l = way(GR, q, P['ktx'])
        except SystemExit: continue
        n = shapely.LineString(l).length / max(1e-6, math.dist(l[0], l[-1]))
        if math.dist(l[0], l[-1]) > 15 and (best is None or n < best[0]): best = (n, l)
    return best[1]
routes = {'train': rail_start(), 'bus': way(GC, P['ktx'], P['star']), 'car': way(GC, west, P['star'])}

# 건물: 화면에서 덩치가 큰 것부터, 이야기 장소 둘레는 더 촘촘히
cen = shapely.centroid([r['g'] for r in BLD]); rr = np.hypot((shapely.get_x(cen) - LON0) * KX, (shapely.get_y(cen) - LAT0) * KY); sc = local(rr); bl = []
for r, s in zip(BLD, sc):
    m = shapely.transform(r['g'], warp); ar = m.area
    if ar < 0.004 or not BOX.contains(m.centroid): continue
    q = m.minimum_rotated_rectangle
    if q.geom_type != 'Polygon': continue
    c = np.array(q.exterior.coords); e1, e2 = c[1] - c[0], c[2] - c[1]; w, d = np.linalg.norm(e1), np.linalg.norm(e2); k = math.sqrt(ar / max(w * d, 1e-6)); hm = min(90, r['height'] or (r['num_floors'] or 0) * 3.2 or (40 if r['class'] == 'apartments' else 6)); z = hm * (s / 47) ** 0.6
    x, y = q.centroid.x, q.centroid.y; close = math.exp(-(np.min(np.hypot(*(PX - [x, y]).T)) / 14) ** 2)
    bl.append((ar ** 0.7 * z * (1 + 6 * close), [R(x), R(y), R(max(w * k, .06)), R(max(d * k, .06)), round(math.atan2(e1[1], e1[0]), 2), round(z, 1)]))
bl = [b for _, b in sorted(bl, key=lambda t: -t[0])[:15000]]; pts = shapely.contains_xy(allwet, [b[0] for b in bl], [b[1] for b in bl]); bl = [b for b, p in zip(bl, pts) if not p]

# 산: 4 m 단위 한 바이트. 바다 = 0, 호수는 평평하게
GW, GH = 288, 182
X, Y = np.meshgrid(np.linspace(X0, X1, GW), np.linspace(Y0, Y1, GH)); q = np.hypot(X, Y); tr = np.linspace(0, 90, 40000); r = np.interp(q, f(tr), tr); k = r / np.maximum(q, 1e-9)
h = np.maximum(mapkit.heights(CACHE, (W, S, E, N), np.clip(LON0 + X * k / KX, W, E), np.clip(LAT0 - Y * k / KY, S, N)), 4)
for g in lakes:
    m = shapely.contains_xy(g.buffer(0.9), X, Y)
    if m.any(): h[m] = np.percentile(h[m], 15)
h[shapely.contains_xy(sea.buffer(0.3), X, Y)] = 0
hb = base64.b64encode(np.clip(np.round(h / 4), 0, 255).astype(np.uint8).tobytes()).decode()

water = rings(sea, 0.08, 0.5) + rings(shapely.union_all(wet), 0.05, 0.16)
out = {'credit': '© OpenStreetMap contributors (ODbL), Overture Maps, Mapzen Terrain Tiles', 'box': [X0, Y0, X1, Y1], 'grid': [GW, GH], 'h4': hb, 'water': water, 'roads': roads, 'rail': rail, 'bridges': [], 'routes': routes, 'places': {k: [R(v) for v in xy(*p)] for k, p in P.items()}, 'buildings': bl}
json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print('kB', os.path.getsize(OUT) // 1024, {k: len(v) for k, v in out.items() if isinstance(v, list)}, 'max h', h.max(), out['places']); print({k: (len(v), v[0], v[-1]) for k, v in routes.items()}, '바다 위인가:', shapely.contains_xy(sea, *xy(*P['sea'])))

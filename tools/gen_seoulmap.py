"""서울 지도 자료 만들기 → seoul/map.json (생성된 파일이니 손으로 고치지 말 것)
원본: Overture Maps (대부분 © OpenStreetMap contributors, ODbL), 높이: AWS Terrain Tiles (Mapzen terrarium)
쓰는 법: pip install pyarrow shapely numpy pillow && python tools/gen_seoulmap.py [받은 자료를 둘 폴더]
좌표: 1칸 = 100 m, x = 동쪽, y = 남쪽 (화면의 z), 가운데 = 경도 126.985 위도 37.553"""
import base64, concurrent.futures as cf, io, json, math, os, sys, urllib.request
import numpy as np, pyarrow as pa, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq, shapely
from PIL import Image
from shapely import affinity
from shapely.ops import linemerge, split

REL = '2026-12-16.0'
W, S, E, N = 126.85, 37.465, 127.135, 37.665
LON0, LAT0 = 126.985, 37.553
KX, KY = 111320 * math.cos(math.radians(LAT0)) / 100, 110990 / 100
OUT = os.path.join(os.path.dirname(__file__), '..', 'seoul', 'map.json')
CACHE = sys.argv[1] if len(sys.argv) > 1 else '.seoulmap-cache'
os.makedirs(CACHE, exist_ok=True)
xy = lambda lon, lat: ((lon - LON0) * KX, (LAT0 - lat) * KY)
proj = lambda g: shapely.transform(g, lambda a: np.column_stack([(a[:, 0] - LON0) * KX, (LAT0 - a[:, 1]) * KY]))

def fetch(theme, typ, cols):
    path = os.path.join(CACHE, typ + '.parquet')
    if not os.path.exists(path):
        kw = {'proxy_options': os.environ['HTTPS_PROXY']} if os.environ.get('HTTPS_PROXY') else {}
        s = fs.S3FileSystem(anonymous=True, region='us-west-2', **kw)
        files = [f.path for f in s.get_file_info(fs.FileSelector(f'overturemaps-us-west-2/release/{REL}/theme={theme}/type={typ}/')) if f.size]
        def hits(p):
            md = pq.ParquetFile(s.open_input_file(p)).metadata; ix = {md.schema.column(i).path: i for i in range(md.num_columns)}; o = []
            for g in range(md.num_row_groups):
                st = lambda k: md.row_group(g).column(ix['bbox.' + k]).statistics
                if st('xmin').min <= E and st('xmax').max >= W and st('ymin').min <= N and st('ymax').max >= S: o.append((p, g))
            return o
        def read(a):
            b = pq.ParquetFile(s.open_input_file(a[0])).read_row_group(a[1], columns=cols + ['bbox', 'geometry']); x = b['bbox'].combine_chunks(); q = lambda k: pc.struct_field(x, k)
            return b.filter(pc.and_(pc.and_(pc.less_equal(q('xmin'), E), pc.greater_equal(q('xmax'), W)), pc.and_(pc.less_equal(q('ymin'), N), pc.greater_equal(q('ymax'), S))))
        with cf.ThreadPoolExecutor(24) as ex:
            pq.write_table(pa.concat_tables(list(ex.map(read, [h for l in ex.map(hits, files) for h in l])), promote_options='default'), path)
    rows = pq.read_table(path).to_pylist()
    for r in rows: r['g'] = proj(shapely.from_wkb(r.pop('geometry'))); r['n'] = (r.get('names') or {}).get('primary') or ''
    return rows

(x0, y0), (x1, y1) = xy(W, N), xy(E, S)
BOX = shapely.box(x0, y0, x1, y1)
R = lambda v: round(float(v), 2)
def rings(g, tol):
    g = g.intersection(BOX).simplify(tol); o = []
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type == 'Polygon' and p.area > 0.4: o.append([[[R(x), R(y)] for x, y in r.coords] for r in [p.exterior, *p.interiors] if shapely.Polygon(r).area > 0.3])
    return o

# 물: 한강과 큰 냇물, 석촌호수
water = [r for r in fetch('base', 'water', ['subtype', 'class', 'names']) if 'Polygon' in r['g'].geom_type and (r['class'] == 'river' or r['n'] == '석촌호수')]
wet = shapely.union_all([shapely.make_valid(r['g']) for r in water]).intersection(BOX)
han = shapely.union_all([shapely.make_valid(r['g']) for r in water if r['n'] == '한강']).buffer(0.01).intersection(BOX)
han = max(getattr(han, 'geoms', [han]), key=lambda p: p.area)

# 길과 다리
seg = fetch('transportation', 'segment', ['subtype', 'class', 'names', 'road_flags'])
RANK = {'motorway': 3, 'trunk': 3, 'primary': 2, 'secondary': 1}
roads = []
for k in (3, 2, 1):
    g = linemerge(shapely.union_all([r['g'] for r in seg if RANK.get(r['class']) == k]).intersection(BOX))
    for l in getattr(g, 'geoms', [g]):
        l = l.simplify(0.12)
        if l.length > 0.8: roads.append([k, [[R(x), R(y)] for x, y in l.coords]])
rail = linemerge(shapely.union_all([r['g'] for r in seg if r['class'] == 'standard_gauge']).intersection(BOX))
rail = [[[R(x), R(y)] for x, y in l.simplify(0.15).coords] for l in getattr(rail, 'geoms', [rail]) if l.length > 3]
bridges = []
allr = shapely.union_all([r['g'] for r in seg if RANK.get(r['class']) or r['class'] in ('standard_gauge', 'subway', 'tertiary')]).intersection(han.buffer(0.6))
cand = linemerge(allr)
for l in sorted(getattr(cand, 'geoms', [cand]), key=lambda l: -l.length):
    a, b = np.array(l.coords[0]), np.array(l.coords[-1]); d = np.linalg.norm(b - a)
    if d < 4 or l.length > d * 1.15: continue
    u = (b - a) / d; ln = shapely.LineString([a - u * 1.5, b + u * 1.5]); parts = sorted([p.area for p in split(han, ln).geoms], reverse=True)
    if len(parts) < 2 or parts[1] < 60: continue   # 강변도로처럼 물가를 따라가는 길은 뺀다
    if any(shapely.LineString(q).distance(l.centroid) < 0.7 for q in bridges): continue
    bridges.append([[R(v) for v in a], [R(v) for v in b]])

# 장소 (자료에서 확인한 경도, 위도)
P = {'station': (126.9718, 37.5560), 'namsan': (126.9882, 37.5512), 'gate': (126.9768, 37.5759), 'hall': (126.9770, 37.5785), 'memorial': (126.9771, 37.5366), 'jamsugyo': (126.9963, 37.5150), 'stadium': (127.0719, 37.5123), 'park': (127.1001, 37.5088), 'tower': (127.1025, 37.5126)}

# 건물: 덩치가 큰 것부터, 이야기 장소 둘레는 더 촘촘히
PX = np.array([xy(*q) for q in P.values()])
bl = []
for r in fetch('buildings', 'building', ['height', 'num_floors', 'names', 'class']):
    g = r['g']; ar = g.area
    if ar < 0.03: continue
    h = r['height'] or (r['num_floors'] or 0) * 3.2 or (12 if ar < 0.15 else 18); m = g.minimum_rotated_rectangle
    if m.geom_type != 'Polygon': continue
    c = np.array(m.exterior.coords); e1, e2 = c[1] - c[0], c[2] - c[1]; w, d = np.linalg.norm(e1), np.linalg.norm(e2); f = math.sqrt(ar / max(w * d, 1e-6))
    if BOX.contains(m.centroid) and not wet.contains(m.centroid): bl.append((ar * h * (1 + 9 * math.exp(-(np.min(np.hypot(*(PX - [m.centroid.x, m.centroid.y]).T)) / 16) ** 2)), [R(m.centroid.x), R(m.centroid.y), R(w * f), R(d * f), round(math.atan2(e1[1], e1[0]), 2), int(min(h, 260))]))
bl = [b for _, b in sorted(bl, key=lambda t: -t[0])[:17000]]

# 산: 물은 0으로 두고 4 m 단위 한 바이트
Z, GW, GH = 12, 270, 238
def px(lon, lat): n = 2 ** Z * 256; return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
(ax, ay), (bx, by) = px(W, N), px(E, S); tx0, ty0, tx1, ty1 = int(ax // 256), int(ay // 256), int(bx // 256), int(by // 256)
im = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
for ty in range(ty0, ty1 + 1):
    for tx in range(tx0, tx1 + 1):
        p = os.path.join(CACHE, f't{tx}_{ty}.png')
        if not os.path.exists(p): open(p, 'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png').read())
        t = np.array(Image.open(p).convert('RGB')).astype(float); im[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
gx, gy = np.meshgrid(np.linspace(W, E, GW), np.linspace(N, S, GH)); qx, qy = np.vectorize(px)(gx, gy); qx, qy = qx - tx0 * 256, qy - ty0 * 256
ix, iy = np.clip(qx.astype(int), 0, im.shape[1] - 2), np.clip(qy.astype(int), 0, im.shape[0] - 2); fx, fy = qx - ix, qy - iy
h = im[iy, ix] * (1 - fx) * (1 - fy) + im[iy, ix + 1] * fx * (1 - fy) + im[iy + 1, ix] * (1 - fx) * fy + im[iy + 1, ix + 1] * fx * fy
h = np.clip(h - 12, 0, None); X, Y = np.meshgrid(np.linspace(x0, x1, GW), np.linspace(y0, y1, GH)); h[shapely.contains_xy(wet.buffer(0.8), X, Y)] = 0
hb = base64.b64encode(np.clip(np.round(h / 4), 0, 255).astype(np.uint8).tobytes()).decode()

out = {'credit': '© OpenStreetMap contributors (ODbL), Overture Maps, Mapzen Terrain Tiles', 'unit_m': 100, 'box': [R(x0), R(y0), R(x1), R(y1)], 'grid': [GW, GH], 'h4': hb, 'water': rings(wet, 0.12), 'roads': roads, 'rail': rail, 'bridges': bridges, 'places': {k: [R(v) for v in xy(*p)] for k, p in P.items()}, 'buildings': bl}
json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print('kB', os.path.getsize(OUT) // 1024, {k: len(v) for k, v in out.items() if isinstance(v, list)}, 'max h', h.max(), 'box', out['box'], out['places'])

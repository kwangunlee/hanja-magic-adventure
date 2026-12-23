"""지도 만들기 공통 도구: Overture Maps 받기, 높이 받기 (gen_seoulmap.py · gen_gyeongjumap.py가 함께 쓴다)"""
import concurrent.futures as cf, math, os, urllib.request
import numpy as np, pyarrow as pa, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq, shapely
from PIL import Image

REL = '2026-12-16.0'

def fetch(cache, box, theme, typ, cols, proj):
    W, S, E, N = box; path = os.path.join(cache, typ + '.parquet')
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

def heights(cache, box, lon, lat, Z=12):
    """경도·위도 배열의 높이(m)"""
    W, S, E, N = box
    def px(lo, la): n = 2 ** Z * 256; return (lo + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n
    (ax, ay), (bx, by) = px(W, N), px(E, S); tx0, ty0, tx1, ty1 = int(ax // 256), int(ay // 256), int(bx // 256), int(by // 256)
    im = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            p = os.path.join(cache, f't{tx}_{ty}.png')
            if not os.path.exists(p): open(p, 'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png').read())
            t = np.array(Image.open(p).convert('RGB')).astype(float); im[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
    qx, qy = np.vectorize(px)(lon, lat); qx, qy = qx - tx0 * 256, qy - ty0 * 256
    ix, iy = np.clip(qx.astype(int), 0, im.shape[1] - 2), np.clip(qy.astype(int), 0, im.shape[0] - 2); fx, fy = np.clip(qx - ix, 0, 1), np.clip(qy - iy, 0, 1)
    return im[iy, ix] * (1 - fx) * (1 - fy) + im[iy, ix + 1] * fx * (1 - fy) + im[iy + 1, ix] * (1 - fx) * fy + im[iy + 1, ix + 1] * fx * fy

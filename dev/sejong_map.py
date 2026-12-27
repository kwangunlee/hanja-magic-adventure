"""Generate js/sejong-map.js from © OpenStreetMap contributors under ODbL 1.0.
Run python3 dev/sejong_map.py DIR with three Overpass exports, or use --fetch.
Geometry is a local approximation for play. The old festival grounds are reserved.
"""
import json, math, sys, pathlib, urllib.request, urllib.parse, random
root=pathlib.Path(__file__).resolve().parents[1]
folder=pathlib.Path(sys.argv[1])
queries={
 'city':'''[out:json][timeout:45];(way["highway"~"^(primary|secondary|tertiary|trunk|pedestrian)$"](36.475,127.242,36.51,127.302);way["natural"="water"](36.475,127.242,36.51,127.302);way["leisure"="park"](36.475,127.242,36.51,127.302);nwr["name"~"국립세종|정부세종|이응다리|금강보행교|세종호수공원|세종중앙공원"](36.475,127.242,36.51,127.302););out geom;''',
 'water':'''[out:json][timeout:50];(way["waterway"="river"](36.470,127.245,36.5,127.306);relation["natural"="water"](36.475,127.252,36.503,127.297);way["name"~"세종호수|호수공원|금강교|학나래교|한두리|세종시청|세종예술의전당|세종중앙공원|국립어린이박물관|사계절전시온실|세종중앙도서관|세종대왕|세종시교육청|세종예술고|나성초등학교|새롬초등학교|한글빛|세종예술|세종문화예술|방축천|제천$"](36.47,127.246,36.51,127.301);way["highway"="footway"]["bridge"](36.477,127.26,36.505,127.296););out geom(36.466,127.238,36.513,127.31);''',
 'homes':'''[out:json][timeout:60];(way["building"](36.478,127.25,36.51,127.3);nwr["name"~"시청|국립어린이|금강보행|이응다리|나성동행정|세종예술|음악분수|한글|도시상징|국립세종수목원|청소년|세종중앙공원|전시온실|세종시교육청|어진동|어진중|세종소방|방축천|다솜|세종호수|역사공원|세종컨벤션|한솔동|야외무대"](36.478,127.25,36.51,127.30););out center;'''
}
def read(key):
    p=folder/(key+'.json')
    if '--fetch' in sys.argv:
        folder.mkdir(exist_ok=True,parents=True)
        url='https://overpass-api.de/api/interpreter?'+urllib.parse.urlencode({'data':queries[key]})
        request=urllib.request.Request(url,headers={'User-Agent':'HanjaAdventureMapDev/1.0'})
        with urllib.request.urlopen(request,timeout=90) as r:
            p.write_bytes(r.read())
    return json.loads(p.read_bytes())['elements']
city,water,homes=map(read,queries)
def xy(q):
    return [round((q['lon']-127.274)*5500,1),round((36.494-q['lat'])*6700,1)]
def geo(e):
    return [xy(q) for q in e['geometry'] if q]
def dist(q,a,b):
    x,z=q[0]-a[0],q[1]-a[1]
    dx,dz=b[0]-a[0],b[1]-a[1]
    k=max(0,min(1,(x*dx+z*dz)/(dx*dx+dz*dz or 1)))
    return math.hypot(x-k*dx,z-k*dz)
def reduce(p,tol):
    if len(p)<=2:return p
    d,i=max((dist(v,p[0],p[-1]),i) for i,v in enumerate(p))
    if d<=tol:return [p[0],p[-1]]
    return reduce(p[:i+1],tol)[:-1]+reduce(p[i:],tol)
def poly(i):
    e=next(e for e in city+water if e['id']==i)
    pts=geo(e['members'][0] if 'members' in e else e)
    return reduce(pts,.92)
def clip(pts,axis,value,positive):
    out=[]
    for a,b in zip(pts[-1:]+pts,pts):
        x,y=(a[axis]-value)*positive,(b[axis]-value)*positive
        if (x<0)!=(y<0):out.append([round(k+(l-k)*x/(x-y),1) for k,l in zip(a,b)])
        if y>=0:out.append(b)
    return out
river=poly(154048)
for axis,limit,k in [(0,138,-1),(1,121,-1)]:river=clip(river,axis,limit,k)
lake=clip(poly(6232253),1,-25,-1)
# 도서관 옆 호안은 한 걸음보다 좁은 돌출부를 잘라 산책로를 확보한다.
lake=clip(lake,0,-17.8,1)
parks=[poly(799013763),poly(799013764)]
# In-game plazas at or close to the OSM locations. Keep space for interactive objects.
hubs=[[-31,-30],[-23,-47],[-51,-54],[-93,-37],[20,12],[-5,35],[59,-7],[77,-24],[-39,50],[-65,59],[54,50],[82,93],[-53,30],[-27,72],[-105,-57],[-105,-26]]
def inpark(p):
    return abs(p[0])<24 and abs(p[1])<25
roads=[]
for e in city:
    t=e['tags']
    if e['type']!='way' or t.get('highway') not in ('primary','trunk','secondary','tertiary') or 'bridge' in t:continue
    pts=reduce(geo(e),.67)
    for a,b in zip(pts,pts[1:]):
        mid=[(x+y)*.5 for x,y in zip(a,b)]
        if math.dist(a,b)<.36 or abs(mid[0])>133 or abs(mid[1])>116 or inpark(mid):continue
        if any(dist(mid,u,v)<1.96 and dist(a,u,v)<3.5 and dist(b,u,v)<3.5 for u,v,w in roads):continue
        roads.append([a,b,3.45 if t['highway']=='tertiary' else 4.41])
# Combine neighbouring segments for a continuous ribbon.
ways=[]
for a,b,w in roads:
    for way in ways:
        if way['w']==w and way['pts'][-1]==a:
            way['pts'].append(b)
            break
    else:ways.append(dict(pts=[a,b],w=w,line=False))
def inside(p,polygon):
    x,z=p
    return sum((a[1]>z)!=(b[1]>z) and x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0] for a,b in zip(polygon[-1:]+polygon,polygon))%2
def clear(p):
    return not(inpark(p) or inside(p,river) or inside(p,lake) or any(math.dist(p,q)<10 for q in hubs))
blocks=[]
for e in homes:
    kind=e['tags'].get('building')
    if kind not in ('apartments','commercial','office','yes','school','house','public'):continue
    x,z=p=xy(e.get('center',e))
    if abs(x)>128 or abs(z)>109 or not clear(p):continue
    if x>14 and z<52 or abs(x-65)<21 and abs(z-69)<23:continue
    if any(math.dist(p,b[1:3])<7.55 for b in blocks):continue
    if any(dist(p,u,v)<w/2+2.72 for u,v,w in roads):continue
    style={'apartments':'apt','commercial':'shop','school':'school','office':'lab','public':'civic'}.get(kind,'villa')
    height=8+e['id']%6 if style=='apt' else 3+e['id']%4
    blocks.append([style,x,z,4.55,3.94,height,0,e['id']%3])
rng=random.Random(736)
trees=[]
for i in range(1370):
    x,z=p=[round(rng.uniform(-128,128),1),round(rng.uniform(-109,109),1)]
    if not clear(p) or any(math.dist(p,b[1:3])<4 for b in blocks):continue
    if any(dist(p,u,v)<w/2+1.6 for u,v,w in roads):continue
    if abs(x-65)<22 and abs(z-69)<22:continue
    if x<0 and rng.random()<.61:continue
    trees.append([x,z,round(rng.uniform(.71,1.44),2)])
ring=reduce(geo(next(e for e in city if e['id']==1159682640)),.27)
data=dict(w=260,d=224,water=river,lake=lake,parks=parks,hubs=hubs,ways=ways,blocks=blocks,trees=trees,ring=ring)
print({k:len(v) for k,v in data.items() if isinstance(v,list)})
(root/'js/sejong-map.js').write_text('// © OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright · dev/sejong_map.py\nwindow.SJ_MAP='+json.dumps(data,separators=(',',':'))+';\n')

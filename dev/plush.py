"""Blender 4.3: blender -b --factory-startup -t 3 -P dev/plush.py
Keep the editable meshes, object transforms and materials. Export shared geometry once for mobile.
"""
import bpy,math,json
from mathutils import Matrix,Vector,Euler
from pathlib import Path
from math import pi,sin,cos
root=Path(__file__).resolve().parents[1]
scene=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
colors={}
meshes={}
models={}
# Artist coordinates: x right, y up, z toward us.
basis=Matrix.Rotation(pi/2,4,'X')
milk='fff2df';coal='322336';rose='ef8389';honey='ffb936';red='da3557';green='54af77'
def pigment(c):
    if c not in colors:
        m=bpy.data.materials.new('Thread '+c)
        rgb=[int(c[j:j+2],16)/255 for j in (0,2,4)]
        m.diffuse_color=(*[(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4) for v in rgb],1)
        m.roughness=.25 if c==coal else .94
        colors[c]=m
    return colors[c]
def signed(x,q):
    return math.copysign(abs(x)**q,x)
def geometry(kind):
    if kind in meshes:return meshes[kind]
    n,k,q,t={'pillow':(24,16,.82,-.08),'drop':(16,12,1,.29),'felt':(16,10,.93,0),'tiny':(8,6,1,0),'tip':(16,10,.8,-.68),'thread':(6,4,.7,0)}[kind]
    v=[(0,-1,0)];faces=[]
    for i in range(1,k):
        a=pi*i/k-pi/2;y=signed(sin(a),q);r=cos(a)**q*(1+y*t)
        for j in range(n):
            b=2*pi*j/n
            v.append((r*signed(cos(b),q),y,r*signed(sin(b),q)))
    top=len(v);v.append((0,1,0))
    for j in range(n):
        left=j+1;right=1+(j+1)%n
        faces.append((0,left,right))
        for i in range(k-2):
            faces.append((left,left+n,right+n,right));left+=n;right+=n
        faces.append((left,top,right))
    mesh=bpy.data.meshes.new(kind)
    mesh.from_pydata(v,[],faces);mesh.update()
    mesh.materials.append(pigment(milk))
    for p in mesh.polygons:p.use_smooth=True
    mesh.calc_loop_triangles()
    meshes[kind]=mesh
    return mesh
def part(label,c,pos,dims,rot=0,kind='felt'):
    ob=bpy.data.objects.new(label,geometry(kind))
    col.objects.link(ob)
    ob.parent=holder
    r=rot if isinstance(rot,Matrix) else Matrix.Rotation(rot,4,'Z')
    ob.matrix_local=basis@Matrix.Translation(pos)@r@Matrix.Diagonal((*dims,1))
    ob.material_slots[0].link='OBJECT';ob.material_slots[0].material=pigment(c)
    return ob
def link(label,c,a,b,w):
    p,u=Vector(a),Vector(b);d=u-p
    return part(label,c,(p+u)*.5,(w,d.length*.62,w),Vector((0,1,0)).rotation_difference(d).to_matrix().to_4x4(),'thread')
def bead(c,x,y,z,r,label='Bead'):
    part(label,c,(x,y,z),(r,r,r),0,'tiny')
def blossom(x,y,z,c):
    for j in range(5):
        a=j*2*pi/5
        part('Petal',c,(x+.095*sin(a),y+.095*cos(a),z),(.063,.10,.048),-a,'felt')
    bead(honey,x,y,z+.048,.082)
def seam(c,curve,n):
    for i in range(n):
        link('Topstitch',c,curve((i+.1)/n),curve((i+.69)/n),.009)
ids=['peachbun','panda','maple','calico','snowpeng','sprout','honeybear','milkseal',
     'starotter','tanuki','chipmunk']
for idx,name in enumerate(ids):
    col=bpy.data.collections.new(name);scene.collection.children.link(col)
    holder=bpy.data.objects.new(name,None);col.objects.link(holder)
    holder.location=((idx%4-1.5)*2.36,idx//4*2.8,0)
    bunny,panda,maple,cat,peng,frog,bear,seal=[idx==k for k in range(8)]
    otter,tanuki,chip=[name==v for v in ('starotter','tanuki','chipmunk')]
    fur=['ffb7bc','fffbec','be4825','fff4df','304265','89cb69','d28a43','eae9ff','ab6a45','cd9059','de782e'][idx]
    dark=['ca5874','392f42','63302e','503445','23355b','387c62','8b4d2a','a7a3ce','713d31','583638','7c3523'][idx]
    accent=['eb546c','6cbe66','237a6d','cf3254','46b7bc','ff9f45','ffbc3e','8499ef','249ead','37885a','ffcc77'][idx]
    paws=dark if panda or maple or tanuki or otter else fur
    part('Body',paws if panda else fur,(0,.554,0),(.545,.533,.468),0,'pillow')
    part('Plastron',milk,(0,.46,.32),(.39,.39,.185))
    part('Head',fur,(0,1.197,0),(.707,.569,.568),0,'pillow')
    # Sloping crown seam follows the cross section of the cloth panels.
    def crown(t):
        a=(t-.5)*2.26
        return (0,1.197+.571*signed(cos(a),.82),.575*signed(sin(a),.82)*(1-.08*signed(cos(a),.82)))
    seam(dark,crown,17)
    if otter:
        part('Cream throat','ffdbac',(0,1.008,.403),(.538,.289,.186))
        part('Lagoon scarf',accent,(0,.769,.034),(.566,.13,.492))
        part('Scarf tail','1c7786',(.324,.605,.465),(.09,.212,.081),.37)
        part('Tapered tail',fur,(.49,.246,-.287),(.202,.459,.203),-.92,'tip')
        for j in range(5):
            a=j*2*pi/5
            part('Starfish arm','ffbd32',(.108*sin(a),.545+.108*cos(a),.56),(.097,.174,.08),-a,'tip')
        bead('ffcf4d',0,.545,.609,.136,'Starfish')
        for s in (-1,1):bead(dark,s*.05,.556,.745,.012,'Starfish eye')
    if tanuki:
        # Raccoon dog: two separate cheek masks and a plain brush with a dark tip.
        part('Brush',fur,(.535,.386,-.337),(.264,.482,.238),-.86)
        part('Tail tip',dark,(.814,.633,-.344),(.221,.243,.191),-.85,'tip')
        part('Hood','207053',(0,.75,.012),(.563,.112,.51))
        part('Kerchief',accent,(0,.589,.478),(.28,.202,.079),pi,'tip')
        bead(honey,0,.622,.566,.062,'Brass snap')
        part('Leaf',accent,(-.173,1.779,.066),(.127,.259,.075),.95,'tip')
        link('Vein','c7de61',(-.361,1.894,.144),(.091,1.598,.12),.017)
    if chip:
        # Brush curls behind the shoulder. Stripes run along its length.
        for i in range(8):
            a=-1.16+i*.36
            x,y=.54+.39*cos(a),.731+.548*sin(a)
            r=.168+.055*sin(i*.46)
            part('Curled tail',fur,(x,y,-.393),(r,.229,r),a)
            part('Tail stripe','ffd289',(x,y,-.393+r*.87),(.072,.18,.052),a)
        for j in (-1,0,1):
            part('Crown stripe',dark,(j*.194,1.611,.286),(.059,.183,.227),-.23*j)
        part('Acorn','dd9543',(0,.464,.548),(.201,.201,.169),.16,'drop')
        part('Acorn cap',dark,(-.026,.597,.548),(.226,.094,.183),.16)
        link('Stalk',dark,(-.036,.65,.579),(-.073,.742,.594),.03)
        for j in range(5):bead('c87f4a',j*.061-.145,.574+j*.01,.726,.015,'Cap stitch')
    if peng:
        part('Cap',accent,(0,1.675,-.04),(.565,.26,.45),-.1)
        part('Ribbing','98dfde',(0,1.617,.003),(.627,.104,.49),-.1)
        bead(milk,-.07,1.955,-.02,.138,'Pom')
        part('Scarf',red,(0,.779,.03),(.573,.138,.489))
        part('Scarf end',red,(.261,.571,.492),(.115,.243,.049),.26)
    if cat:
        part('Ginger patch','f09443',(-.355,1.511,.332),(.284,.217,.144),-.51)
        part('Cocoa patch',dark,(.42,1.52,.268),(.21,.226,.155),.45)
        part('Collar',red,(0,.76,.03),(.561,.107,.484))
        bead(honey,0,.67,.525,.097,'Bell')
    if maple:
        for i in range(8):
            part('Ring tail',fur if i%2 else dark,(.36+.09*i,.31+.014*i*i,-.27),(.22,.19,.216),.55)
    for s in (-1,1):
        if otter:
            part('Round ear',fur,(s*.636,1.414,.009),(.145,.145,.104))
            part('Ear lining','ecab86',(s*.661,1.413,.083),(.079,.082,.048))
            for j in range(3):
                link('Silk whisker',dark,(s*.212,1.05-.04*j,.599),(s*.547,1.089-.095*j,.534),.009)
        if tanuki:
            part('Ear',dark,(s*.505,1.669,-.049),(.197,.244,.146),-.43*s,'tip')
            part('Ear lining','e5a479',(s*.522,1.698,.054),(.096,.137,.062),-.43*s,'tip')
            part('Cheek ruff','ffe2b6',(s*.377,1.07,.274),(.363,.251,.198),-s*.22,'tip')
            part('Mask',dark,(s*.351,1.198,.451),(.263,.176,.11),.37*s)
            part('Brow',milk,(s*.254,1.42,.504),(.089,.031,.037),-.28*s)
        if chip:
            part('Ear',fur,(s*.483,1.679,-.015),(.178,.239,.143),-.24*s)
            part('Ear lining','ffc590',(s*.48,1.698,.077),(.106,.157,.065),-.24*s)
            part('Cheek',milk,(s*.366,1.025,.382),(.315,.21,.145),s*.15)
            part('Eye stripe',dark,(s*.427,1.243,.398),(.223,.048,.107),s*.24)
            part('Brow',milk,(s*.366,1.349,.456),(.217,.067,.066),s*.22)
        if bunny:
            part('Lop ear',fur,(s*.649,1.29,.17),(.218,.56,.232),.22*s,'drop')
            part('Ear lining','ea8497',(s*.709,1.27,.337),(.118,.38,.074),s*.22)
        if panda or bear:
            part('Ear',dark if panda else fur,(s*.502,1.641,-.04),(.241,.233,.158))
            part('Ear lining','916763' if bear else '635269',(s*.505,1.64,.068),(.144,.14,.061))
        if cat or maple:
            part('Ear',(dark if s>0 else 'ea8b45') if cat else milk,(s*.48,1.642,0),(.193,.273,.18),-.23*s,'tip')
            part('Ear lining',rose if cat else dark,(s*.493,1.643,.113),(.11,.178,.098),-.23*s,'tip')
        if frog:bead(fur,s*.37,1.581,.07,.257,'Eye cushion')
        if peng:part('Mask',milk,(s*.224,1.115,.437),(.373,.406,.152),-.15*s)
        if maple:
            part('Mask',milk,(s*.39,1.085,.426),(.264,.196,.139),s*.28)
            part('Brow',milk,(s*.284,1.395,.489),(.13,.044,.05),-.3*s)
        if panda:part('Eye patch',dark,(s*.286,1.211,.499),(.18,.208,.072),s*.45)
        if not (frog or peng):
            part('Muzzle',milk,(s*.098,1.049,.555),(.167,.144,.08))
        x=s*(.374 if frog else .26);y=1.605 if frog else 1.194;z=.31 if frog else (.595 if peng else .567)
        if tanuki:part('Eye piping','dd9158',(x,y,z-.017),(.092,.105,.042))
        part('Glass eye',coal,(x,y,z),(.082,.094,.049))
        bead('fffefa',x-.022,y+.039,z+.045,.025,'Catchlight')
        bead('f4ccb2',x+.024,y-.033,z+.045,.012,'Catchlight')
        part('Rosy cheek',rose,(s*.429,1.054,.529 if maple or peng or chip or otter or tanuki else .47),(.102,.054,.037),s*.1)
        if seal or cat:
            for j in (0,1):
                link('Whisker',dark,(s*.41,1.049+j*.065,.54),(s*.68,1.01+j*.125,.46),.012)
        if not peng:
            def smile(a):return (s*.134*a,1.048-.059*sin(pi*a),.638-.008*a)
            for j in range(6):link('Embroidered smile',coal,smile(j/6),smile((j+1)/6),.012)
        if otter or chip:
            part('Hug',paws,(s*.337,.509,.456),(.127,.251,.137),-.97*s,'drop')
            part('Paw',paws,(s*.22,.464,.597),(.109,.109,.10))
        else:part('Arm',paws,(s*.484,.526,.262),(.163,.286,.179),-.56*s,'drop')
        part('Toe',paws,(s*.304,.222,.311),(.231,.217,.264),-.23*s,'pillow')
        part('Pad',rose if bunny or seal or cat else milk,(s*.304,.19,.56),(.108,.08,.028))
        for j in (-1,0,1):
            bead(rose if bunny or seal or cat else milk,s*.304+.083*j,.318-.02*abs(j),.56-.019*abs(j),.031,'Toe bean')
    if not frog:
        part('Beak' if peng else 'Felt nose',honey if peng else coal,(0,1.107,.638),(.129,.074,.113) if peng else (.077,.05,.039),0,'drop')
        if not peng:link('Stitch',coal,(0,1.1,.641),(0,1.038,.641),.012)
    if bunny or bear:
        blossom(-.455,1.589,.421,milk if bunny else 'fff5b1')
    if bunny:
        part('Berry',red,(0,.496,.55),(.198,.238,.146),0,'drop')
        for j in range(5):
            bead('ffe5a2',.112*sin(j*1.257),.499+.109*cos(j*1.257),.677,.016)
        for j in (-1,0,1):part('Leaf',green,(.077*j,.696,.578),(.059,.115,.058),-j*.89)
    if panda:
        link('Bamboo','669542',(-.166,.271,.55),(.215,.868,.527),.049)
        for s in (-1,1):part('Leaf',accent,(.126+s*.109,.692,.586),(.067,.153,.049),-s*1.06)
    if bear or maple:
        for s in (-1,1):part('Bow',accent,(s*.143,.704,.505),(.141,.11,.074),-.29*s)
        bead('ffd65b',0,.695,.57,.079,'Button')
    if frog:
        for s in (-1,1):part('Sprout','499157',(s*.096,1.827,0),(.059,.152,.043),-s*.87)
        blossom(.087,.494,.525,milk)
    if seal:blossom(.461,1.524,.375,accent)
    models[name]=col
bpy.context.view_layer.update()
def compact(arr):return [round(x,5) for x in arr]
# The exported matrices come from the evaluated Blender objects. The display grid is excluded.
assets={name:[[obj.data.name,obj.material_slots[0].material.name[7:],compact(x for row in (basis.inverted()@obj.matrix_local)[:3] for x in row)] for obj in c.objects if obj.type=='MESH'] for name,c in models.items()}
lib={k:[compact(a for v in m.vertices for a in v.co),[a for tri in m.loop_triangles for a in tri.vertices]] for k,m in meshes.items()}
(root/'js/plush-assets.js').write_text('// Generated by dev/plush.py in Blender.\nwindow.SOFT_TOYS='+json.dumps([lib,assets],separators=(',',':'))+';\n')
scene.render.engine='CYCLES'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/forest-friends.blend'),compress=True)
print('EXPORTED',[(k,len(v)) for k,v in assets.items()])

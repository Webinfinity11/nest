import bpy, math, sys, json, random
from mathutils import Matrix, Vector
args=sys.argv[sys.argv.index('--')+1:]
MODE=args[0]; FR=[int(x) for x in args[1].split(',')] if len(args)>1 else []
SAMPLES=int(args[2]) if len(args)>2 else 48; PCT=int(args[3]) if len(args)>3 else 100
S=0.4; CX,CY=78.84,82.0; FH=3.7; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene

# ---------- materials ----------
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(name,col,rough=.5,metal=0,noise=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; b=n['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if noise:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=.35; t.inputs['Detail'].default_value=9
        g=n.new('ShaderNodeNewGeometry'); r=n.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=1-noise; r.inputs['To Max'].default_value=1+noise
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs['Factor'].default_value=1
        l=m.node_tree.links; l.new(g.outputs['Position'],t.inputs['Vector']); l.new(t.outputs[0],r.inputs['Value'])
        x.inputs[6].default_value=lin(col); l.new(r.outputs[0],x.inputs[7]); l.new(x.outputs[2],b.inputs['Base Color'])
    return m
M=dict(stone=mat('stone','d9d6cf',.75,0,.10), metal=mat('metal','2b3450',.35,.8), fin=mat('fin','c9ccd4',.35,.6),
       roof=mat('roof','1c2444',.9,0,.15), coping=mat('coping','222b50',.45,.4), hvac=mat('hvac','5d6684',.55,.4,.1), core=mat('core','8c8a86',.9))
# glass: fresnel reflection over tinted see-through
g=bpy.data.materials.new('glass'); g.use_nodes=True; N=g.node_tree.nodes; L=g.node_tree.links; N.clear()
o=N.new('ShaderNodeOutputMaterial'); mx=N.new('ShaderNodeMixShader'); tr=N.new('ShaderNodeBsdfTransparent'); gl=N.new('ShaderNodeBsdfGlossy'); fr=N.new('ShaderNodeFresnel')
tr.inputs[0].default_value=(.55,.66,.74,1); gl.inputs['Roughness'].default_value=.015; gl.inputs['Color'].default_value=(.92,.96,1,1); fr.inputs[0].default_value=1.9
bp=N.new('ShaderNodeBump'); tx=N.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value=.25; bp.inputs['Strength'].default_value=.06; ge=N.new('ShaderNodeNewGeometry')
L.new(ge.outputs['Position'],tx.inputs['Vector']); L.new(tx.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],gl.inputs['Normal']); L.new(bp.outputs[0],fr.inputs['Normal'])
L.new(fr.outputs[0],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(gl.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0]); M['glass']=g
# rooms: every bay of every floor picks its own random number; it lights up once `lit` passes it
r=bpy.data.materials.new('room'); r.use_nodes=True; N=r.node_tree.nodes; L=r.node_tree.links; b=N['Principled BSDF']
at=N.new('ShaderNodeAttribute'); at.attribute_name='bay'; oi=N.new('ShaderNodeObjectInfo'); wn=N.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions='2D'; cb=N.new('ShaderNodeCombineXYZ')
L.new(at.outputs['Fac'],cb.inputs[0]); L.new(oi.outputs['Random'],cb.inputs[1]); L.new(cb.outputs[0],wn.inputs['Vector'])
lt=N.new('ShaderNodeValue'); lt.name='lit'; cmpn=N.new('ShaderNodeMath'); cmpn.operation='LESS_THAN'; L.new(wn.outputs['Value'],cmpn.inputs[0]); L.new(lt.outputs[0],cmpn.inputs[1])
var=N.new('ShaderNodeMapRange'); var.inputs['To Min'].default_value=.5; var.inputs['To Max'].default_value=3.0; L.new(wn.outputs['Color'],var.inputs['Value'])
mul=N.new('ShaderNodeMath'); mul.operation='MULTIPLY'; L.new(cmpn.outputs[0],mul.inputs[0]); L.new(var.outputs[0],mul.inputs[1])
b.inputs['Base Color'].default_value=(.32,.30,.28,1); b.inputs['Emission Color'].default_value=(1,.60,.27,1); L.new(mul.outputs[0],b.inputs['Emission Strength']); M['room']=r
pv=mat('pv','141c3a',.12,.3); M['pv']=pv

# ---------- plan ----------
def bez(n=14):
    q=lambda t,a,b,c,d:(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d
    return [(q(i/n,157.68,157.68,136.156,109.605),q(i/n,48.074,21.523,0,0)) for i in range(n+1)]
RAW=[(bez()+[(0,0),(0,78.961),(48.074,112.609),(48.074,48.398),(109.605,48.098),(109.605,91.586),(157.68,57.934)],18),
     ([(98.07,157.68),(0,157.68),(0,115.68),(98.07,115.68)],7),
     ([(157.68,71.516),(109.605,105.168),(109.605,157.68),(157.68,157.68)],12)]
def ccw(p):
    a=sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p))); return p if a>0 else p[::-1]
def inset(p,d):
    n=len(p); out=[]
    for i in range(n):
        a,b,c=Vector(p[i-1]),Vector(p[i]),Vector(p[(i+1)%n]); e1=(b-a).normalized(); e2=(c-b).normalized()
        n1=Vector((-e1.y,e1.x)); n2=Vector((-e2.y,e2.x)); k=1+n1.dot(n2); out.append(tuple(b+(n1+n2)*(d/max(k,.35))))
    return out
class Mesh:
    def __init__(s): s.v=[];s.f=[];s.m=[];s.b=[]
    def quad(s,pts,m,b=0): i=len(s.v); s.v+=pts; s.f.append(tuple(range(i,i+len(pts)))); s.m.append(m); s.b.append(b)
    def prism(s,p,z0,z1,m,top=True,bottom=True):
        n=len(p)
        for i in range(n):
            a,b=p[i],p[(i+1)%n]; s.quad([(*a,z0),(*b,z0),(*b,z1),(*a,z1)],m)
        if top: s.quad([(*q,z1) for q in p],m)
        if bottom: s.quad([(*q,z0) for q in p[::-1]],m)
    def box(s,c,ux,uy,w,d,z0,z1,m):
        c=Vector(c); P=[tuple(c+ux*(x*w/2)+uy*(y*d/2)) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]; s.prism(ccw(P),z0,z1,m)
    def make(s,name):
        me=bpy.data.meshes.new(name); me.from_pydata(s.v,[],s.f); ms=sorted(set(s.m)); [me.materials.append(M[k]) for k in ms]
        me.polygons.foreach_set('material_index',[ms.index(k) for k in s.m]); a=me.attributes.new('bay','FLOAT','FACE'); a.data.foreach_set('value',[float(x) for x in s.b]); me.update(); return me
def walls(p,step):
    for i in range(len(p)):
        a,b=Vector(p[i]),Vector(p[(i+1)%len(p)]); l=(b-a).length
        if l<.05: continue
        n=max(1,round(l/step)); e=(b-a)/l; yield a,e,Vector((e.y,-e.x)),l,n
STYLE=[dict(step=1.55,fin=(.09,.55),fm='fin',slab='stone',sp=.62),dict(step=3.1,fin=(.95,.5),fm='stone',slab='stone',sp=.9),dict(step=1.55,fin=(.07,.22),fm='metal',slab='metal',sp=.7)]
pieces=[]; bay=0
for pi,(raw,nf) in enumerate(RAW):
    P=ccw([((x-CX)*S,-(y-CY)*S) for x,y in raw]); st=STYLE[pi]
    # one storey: slab edge, glass skin, rooms behind it, fins
    f=Mesh(); ins=inset(P,.45); f.prism(P,FH-st['sp'],FH,st['slab']); deep=inset(P,3.2)
    for a,e,nrm,l,n in walls(ins,st['step']*2):
        for k in range(n):
            p0=a+e*(l*k/n); p1=a+e*(l*(k+1)/n); f.quad([(*p0,0),(*p1,0),(*p1,FH-st['sp']),(*p0,FH-st['sp'])],'glass')
    for a,e,nrm,l,n in walls(deep,3.4):
        for k in range(n):
            bay+=1; p0=a+e*(l*k/n); p1=a+e*(l*(k+1)/n); z=FH-st['sp']; o_=-nrm*-1
            f.quad([(*p0,0),(*p1,0),(*p1,z),(*p0,z)],'room',bay*.37)
            q0=p0+nrm*2.5; f.quad([(*p0,0),(*q0,0),(*q0,z),(*p0,z)],'core')
    for a,e,nrm,l,n in walls(P,st['step']):
        w,d=st['fin']
        for k in range(n):
            c=a+e*(l*(k+(.5 if pi==1 else 0))/n)-nrm*(d/2-(.12 if pi==0 else 0)); 
            if pi==1: c=a+e*(l*k/n)-nrm*(d/2); 
            f.box(c,e,nrm,min(w,l*.6),d,0,FH-st['sp'],st['fm'])
    me=f.make(f'floor{pi}')
    t=Mesh(); t.prism(P,0,.5,'coping',top=False); inn=inset(P,.55); t.quad([(*q,.12) for q in inn],'roof')
    t.quad([(*q,.5) for q in P],'coping') if False else None
    for i in range(len(P)):
        a,b,c,d=P[i],P[(i+1)%len(P)],inn[(i+1)%len(P)],inn[i]; t.quad([(*a,.5),(*b,.5),(*c,.5),(*d,.5)],'coping'); t.quad([(*d,.5),(*c,.5),(*c,.12),(*d,.12)],'coping')
    def inside(x,y,m=2.6):
        q=inset(P,m); r=False
        for i in range(len(q)):
            (x1,y1),(x2,y2)=q[i],q[i-1]
            if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: r=not r
        return r
    xs=[q[0] for q in P]; ys=[q[1] for q in P]; X=Vector((1,0)); Y=Vector((0,1)); y=min(ys)+2
    while y<max(ys):
        x=min(xs)+2
        while x<max(xs):
            if all(inside(x+i,y+j) for i in(-1,1) for j in(-.9,.9)):
                h=random.random()
                if pi==0 and x<-8 and y>4 or pi==1:   # solar rows
                    t.quad([(x-.98,y-.75,.45),(x+.98,y-.75,.45),(x+.98,y+.75,1.0),(x-.98,y+.75,1.0)],'pv')
                elif h<.10: t.box((x,y),X,Y,2.0,1.7,.12,1.0+.5*random.random(),'hvac')
            x+=2.1
        y+=2.3
    rm=t.make(f'roof{pi}'); R=bpy.data.objects.new(f'roof{pi}',rm); sc.collection.objects.link(R); F=[]
    for k in range(nf):
        ob=bpy.data.objects.new(f'f{pi}_{k}',me); sc.collection.objects.link(ob); F.append(ob)
    pieces.append((R,F,nf))

# ---------- trees ----------
with bpy.data.libraries.load('/tmp/nest-render/models/jacaranda_tree/jacaranda_tree.blend') as (a,b_): b_.objects=[o for o in a.objects]
src=[o for o in b_.objects if o and o.type=='MESH']; print('TREE',[(o.name,[round(d,1) for d in o.dimensions],len(o.data.polygons),[m.name for m in o.data.materials]) for o in src])
TC=bpy.data.collections.new('tree'); [TC.objects.link(o) for o in src if o.name=='jacaranda_tree_LOD1']; print('TLOC',[tuple(o.location) for o in TC.objects]); [setattr(o,'location',(0,0,0)) for o in TC.objects]
TREES=[]
for (x,y,s_) in [(-12,20,.5),(-13,48,.58),(-11,74,.46),(-12,128,.5),(-13,150,.42),(20,171,.5),(48,172,.44),(78,171,.54),(122,171,.48),(149,172,.42),(171,150,.52),(172,122,.45),(171,92,.5),(171,36,.48),(60,-13,.5),(22,-12,.45),(-30,100,.5),(-33,140,.56),(60,192,.48),(100,190,.55),(190,108,.5)]:
    e=bpy.data.objects.new('t',None); e.instance_type='COLLECTION'; e.instance_collection=TC; e.location=((x-CX)*S,-(y-CY)*S,0); e.rotation_euler[2]=random.random()*6.28; sc.collection.objects.link(e); TREES.append((e,s_*(.9+.2*random.random()),random.random()*.5))

# ---------- ground, light ----------
bpy.ops.mesh.primitive_plane_add(size=1200); G=bpy.context.object; SH=MODE.startswith('sh')
G.is_shadow_catcher=SH
if not SH:
    G.visible_camera=False; G.data.materials.append(mat('ground','c9ccd6',.9))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; N=w.node_tree.nodes; L=w.node_tree.links
en=N.new('ShaderNodeTexEnvironment'); en.image=bpy.data.images.load('/tmp/nest-render/hdri/sky.hdr'); mp=N.new('ShaderNodeMapping'); tc=N.new('ShaderNodeTexCoord')
L.new(tc.outputs['Generated'],mp.inputs[0]); L.new(mp.outputs[0],en.inputs[0]); L.new(en.outputs[0],N['Background'].inputs[0]); N['Background'].inputs[1].default_value=.85
import numpy as np
im=en.image; W_,H_=im.size; px=np.empty(W_*H_*4,np.float32); im.pixels.foreach_get(px); lum=px.reshape(H_,W_,4)[:,:,:3].sum(2); iy,ix=np.unravel_index(lum.argmax(),lum.shape)
az=-(ix/W_-.5)*2*math.pi  # direction of the sun in blender's equirect (u=.5 is +X... measured below)
sun=(math.pi-(ix/W_)*2*math.pi); print('SUN az',math.degrees(sun),'el',(iy/H_-.5)*180,'max',lum.max())
WANT=math.radians(float(__import__('os').environ.get('SUN','-95')))   # light comes from the left front
mp.inputs['Rotation'].default_value[2]=sun-WANT

# ---------- timeline (mirrors the storyboard) ----------
FPS=30; END=round(5.0*FPS)
def io(t,p=3): t=min(1,max(0,t)); return (2*t)**p/2 if t<.5 else 1-(2-2*t)**p/2
def out(t,p=3): t=min(1,max(0,t)); return 1-(1-t)**p
def seg(t,a,d): return (t-a)/d
def state(t):
    s={}; up=io(seg(t,0,1.7),3); back=io(seg(t,2.75,1.15),3)
    s['pitch']=90-(90-24)*up+(90-24)*back; s['yaw']=(34+16*io(seg(t,1.2,1.7),2))*up*(1-back); s['lift']=70*up*(1-back)
    fall=io(seg(t,3.35,1.6),2); near=up*(1-back)
    s['dist']=700*(1-.30*near)*(22/700)**fall
    s['h']=[out(seg(t,.55,1.75)),out(seg(t,.3,1.1)),out(seg(t,.42,1.45))]
    s['lit']=.72*min(1,max(0,seg(t,1.3,1.5))); s['fall']=fall
    return s
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
PORT=__import__('os').environ.get('PORT')
W,H,MK=(864,1728,.20) if PORT else (1728,1080,.36); cam.data.sensor_fit='VERTICAL'; cam.data.sensor_height=24; cam.data.lens=24*(MK/157.68*700); cam.data.clip_end=5000; cam.data.clip_start=.05; cam.data.shift_y=3.16*MK/157.68
path=[]
for fr in range(END+1):
    t=fr/FPS; s=state(t); ph,th=math.radians(s['pitch']),math.radians(s['yaw']); D=s['dist']*S
    back=Vector((math.sin(th)*math.cos(ph),-math.cos(th)*math.cos(ph),math.sin(ph))); right=Vector((math.cos(th),math.sin(th),0)); up=back.cross(right)
    pos=back*D+Vector((0,0,s['lift']*S)); m=Matrix((right,up,back)).transposed().to_4x4(); m.translation=pos
    cam.matrix_world=m; cam.rotation_mode='QUATERNION'; cam.rotation_quaternion=m.to_quaternion(); cam.location=pos
    cam.keyframe_insert('location',frame=fr); cam.keyframe_insert('rotation_quaternion',frame=fr)
    lt.outputs[0].default_value=s['lit']; lt.outputs[0].keyframe_insert('default_value',frame=fr)
    for (R,F,nf),h in zip(pieces,s['h']):
        top=h*nf*FH; R.location.z=top-.1; R.keyframe_insert('location',index=2,frame=fr)
        for k,ob in enumerate(F):            # k = 0 is the top storey; new ones come out of the ground
            z=top-(k+1)*FH; vis=z>-FH+.02; sz=1 if z>=0 else (FH+z)/FH
            ob.location.z=max(z,0); ob.scale.z=max(sz,.01); ob.hide_render=not vis
            ob.keyframe_insert('location',index=2,frame=fr); ob.keyframe_insert('scale',index=2,frame=fr); ob.keyframe_insert('hide_render',frame=fr)
    for e,s_,d_ in TREES:
        k=max(.001,out(seg(t,.75+d_,.9))); e.scale=(s_*k,)*3; e.keyframe_insert('scale',frame=fr); e.hide_render=k<.01; e.keyframe_insert('hide_render',frame=fr)
    path.append([round(s['dist'],2),round(s['fall'],4)])
json.dump(path,open('/tmp/nest-render/path.json','w'))

# ---------- render ----------
if SH:
    for o in sc.objects:
        if o.type in('MESH','EMPTY') and o is not G: o.visible_camera=False
    for o in TC.objects: o.visible_camera=False
sc.render.engine='CYCLES'; cp=bpy.context.preferences.addons['cycles'].preferences; cp.compute_device_type='METAL'; cp.metalrt='OFF'; cp.get_devices(); [setattr(d,'use',d.type=='METAL') for d in cp.devices]
c=sc.cycles; c.device='GPU'; c.samples=SAMPLES; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_use_gpu=True
c.max_bounces=8; c.transparent_max_bounces=16; c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False
sc.render.film_transparent=True; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=PCT; sc.render.use_persistent_data=True
sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=.32; sc.render.fps=FPS; sc.frame_start=0; sc.frame_end=END
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.4
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
TAG='s' if SH else 't'
if MODE.endswith('test'):
    for f_ in FR:
        sc.frame_set(f_); sc.render.filepath=f'/tmp/nest-render/out/{TAG}{f_:03d}.png'; bpy.ops.render.render(write_still=True)
else:
    sc.frame_start,sc.frame_end=FR; sc.render.filepath=f"/tmp/nest-render/frames/{'p' if PORT else 'l'}{TAG}"; sc.render.use_overwrite=False; bpy.ops.render.render(animation=True)

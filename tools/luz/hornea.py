# GR GROUP · Luz de los recorridos 3D, paso 2: calcula cielo, sol y rebotes con Cycles (procesador).
# Uso:  blender -b --factory-startup -P tools/luz/hornea.py -- PREFIJO MUESTRAS_CIELO MUESTRAS_SOL [RES] [HILOS] [0] [MUESTRAS_SOMBRA] [MUESTRAS_CASA_VACIA] [v = solo la casa vacía]
import bpy,sys,json,math,time
import numpy as np
a=sys.argv[sys.argv.index('--')+1:];P=a[0];N1=int(a[1]);N2=int(a[2])
J=json.load(open(P+'.json'));RES=int(a[3]) if len(a)>3 else J['res'];nA=J['nA'];t0=time.time();PORT=int(a[5]) if len(a)>5 else 0
rd=lambda e,t:np.fromfile(P+e,t)
V=rd('.solid',np.float32).reshape(-1,11);UV=rd('.uv',np.uint16).reshape(-1,2)
KV=rd('.kv',np.float32).reshape(-1,11);KI=rd('.ki',np.uint32)
S=bpy.context.scene
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
def mesh(name,v,uv,alb):
    n=len(v)//3;p=v[:,:3].reshape(-1,3,3).copy();nn=v[:,3:6].reshape(-1,3,3).mean(1)
    g=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);ar=np.linalg.norm(g,axis=1);fl=(g*nn).sum(1)<0
    idx=np.arange(n*3).reshape(-1,3);idx[fl]=idx[fl][:,::-1];idx=idx[ar>1e-9].reshape(-1)
    q=v[idx];co=np.stack([q[:,0],-q[:,2],q[:,1]],1)
    m=bpy.data.meshes.new(name);k=len(q)
    m.vertices.add(k);m.vertices.foreach_set('co',co.astype(np.float32).ravel())
    m.loops.add(k);m.loops.foreach_set('vertex_index',np.arange(k,dtype=np.int32))
    m.polygons.add(k//3);m.polygons.foreach_set('loop_start',np.arange(0,k,3,dtype=np.int32));m.polygons.foreach_set('loop_total',np.full(k//3,3,dtype=np.int32))
    m.update()
    if uv is not None:
        l=m.uv_layers.new(name='lm');u=uv[idx].astype(np.float32)/65535;u[:,1]=1-u[:,1];l.data.foreach_set('uv',u.ravel())
    c=m.color_attributes.new('col','FLOAT_COLOR','POINT');cc=np.ones((k,4),np.float32);cc[:,:3]=alb[idx];c.data.foreach_set('color',cc.ravel())
    m.validate();o=bpy.data.objects.new(name,m);S.collection.objects.link(o)
    mt=bpy.data.materials.new(name);mt.use_nodes=True;nt=mt.node_tree;nt.nodes.clear()
    d=nt.nodes.new('ShaderNodeBsdfDiffuse');at=nt.nodes.new('ShaderNodeVertexColor');at.layer_name='col';ou=nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(at.outputs[0],d.inputs[0]);nt.links.new(d.outputs[0],ou.inputs[0]);m.materials.append(mt)
    return o,mt
def alb(v):
    c=np.clip(v[:,6:9],0,1);l=(c*[.3,.59,.11]).sum(1)[:,None];c=l+(c-l)*.78
    return np.clip(c**2.2,0,.86)
def hunde(V,n):   # caras encimadas en el mismo plano (piso sobre losa): la que se dibuja después no se ve; se hunde 3 mm para que no tape la luz
    p=V[:,:3].reshape(-1,3,3);nn=V[:,3:6].reshape(-1,3,3)[:,0];ax=np.abs(nn).argmax(1);ej=np.abs(nn).max(1)>.999
    ar=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)/2;i=np.arange(len(p));lo=p.min(1);hi=p.max(1);d=lo[i,ax];g={}
    for k in np.flatnonzero(ej&(ar>.02)):g.setdefault((ax[k],nn[k,ax[k]]>0,round(float(d[k])*500)),[]).append(k)
    c=0
    for (x,sg,_),L in g.items():
        L=np.array(L);o=[q for q in range(3) if q!=x]
        for j,k in enumerate(L[1:],1):
            m=L[:j];w=(np.minimum(hi[m][:,o],hi[k][o])-np.maximum(lo[m][:,o],lo[k][o])).clip(0).prod(1)
            w=w*((np.abs(p[m][:,:,None]-p[k][None,None]).max(-1)<1e-4).any(2).sum(1)<2)   # los dos triángulos de una misma cara no cuentan
            if w.max()>.02:V[k*3:k*3+3,:3]-=nn[k]*.003;c+=1
    return c
HU=hunde(V,nA);print('hundidas',HU)
A=V[:nA];mp=(UV[:nA,0]!=65535)|(UV[:nA,1]!=65535);tm=mp.reshape(-1,3).all(1)
low=(A[:,1].reshape(-1,3).max(1)<.13)&(~tm)          # zoclo
al=alb(A);T=np.repeat(tm,3);L=np.repeat(~tm&~low,3)
arch,mt=mesh('arch',A[T],UV[:nA][T],al[T])
if L.any():mesh('resto',A[L],None,al[L])
F=V[nA:]
if len(F):mesh('muebles',F,None,alb(F))
if len(KI):
    K=KV[KI];kc=alb(K);tx=K[:,9:11];tex=K[:,10]<-9.5
    kc[tex]=np.clip(np.clip(K[tex,6:9],0,2.4)*.5,0,.95)**2.2
    mesh('kit',K,None,kc)
for i,q in enumerate(J['cei']):     # losa: nada de cielo por arriba del plafón
    bpy.ops.mesh.primitive_cube_add(size=1,location=((q[0]+q[2])/2,-(q[1]+q[3])/2,q[4]+.13));bpy.context.object.scale=(abs(q[2]-q[0])+.08,abs(q[3]-q[1])+.08,.25)
bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,min(-.35,float(V[:nA,1].min())-.05)));pl=bpy.context.object
pm=bpy.data.materials.new('p');pm.use_nodes=True;pm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.16,.15,.12,1);pl.data.materials.append(pm)
s=np.array(J['sun'],float);s/=np.linalg.norm(s);el=math.asin(s[1])
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;nt=W.node_tree
sk=nt.nodes.new('ShaderNodeTexSky');sk.sky_type='NISHITA';sk.sun_disc=False;sk.sun_elevation=max(el,.35);sk.sun_rotation=math.atan2(s[0],-s[2]);sk.air_density=1;sk.dust_density=2.2
nt.links.new(sk.outputs[0],nt.nodes['Background'].inputs[0]);nt.nodes['Background'].inputs[1].default_value=.12
W.cycles.sampling_method='MANUAL';W.cycles.sample_map_resolution=512
R=S.render;R.engine='CYCLES';C=S.cycles;C.device='CPU';C.use_adaptive_sampling=False;C.max_bounces=7;C.diffuse_bounces=7;C.sample_clamp_indirect=6;C.use_denoising=False;C.caustics_reflective=False;C.caustics_refractive=False
R.threads_mode='FIXED';R.threads=int(a[4]) if len(a)>4 else 4
im=bpy.data.images.new('lm',RES,RES,float_buffer=True,is_data=True)
tn=mt.node_tree.nodes.new('ShaderNodeTexImage');tn.image=im;mt.node_tree.nodes.active=tn
for o in bpy.data.objects:o.select_set(False)
arch.select_set(True);bpy.context.view_layer.objects.active=arch
R.bake.margin=0;R.bake.use_clear=True
# portales: por dónde entra el cielo (vidrios verticales de muros, mirando hacia adentro)
G=rd('.glass',np.float32).reshape(-1,11);np_=0
isin=lambda x,z:any(q[0]<x<q[2] and q[1]<z<q[3] for q in J['ind'])
if PORT:
    from mathutils import Matrix,Vector as Ve
    for i in range(0,len(G)-35,36):
        b=G[i:i+36,:3];lo,hi=b.min(0),b.max(0);d=hi-lo
        k=0 if d[0]<.06 else 2 if d[2]<.06 else -1
        if k<0:continue
        w=d[2-k];h=d[1]
        if w*h<.12:continue
        c=(lo+hi)/2;n=np.zeros(3);n[k]=1;A_=isin(*(c+n*.35)[[0,2]]);B_=isin(*(c-n*.35)[[0,2]])
        if A_==B_:continue
        if B_:n=-n
        l=bpy.data.lights.new('p','AREA');l.shape='RECTANGLE';l.size=float(w);l.size_y=float(h);l.cycles.is_portal=True
        o=bpy.data.objects.new('p',l);S.collection.objects.link(o)
        N=Ve((n[0],-n[2],n[1]));Y=Ve((0,0,1));Z=-N;X=Y.cross(Z)
        o.matrix_world=Matrix.Translation(Ve((c[0],-c[2],c[1]))+N*.05)@Matrix((X,Y,Z)).transposed().to_4x4();np_+=1
print('portales',np_)
def bk(f,n):
    C.samples=n;t=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter=f);x=np.empty(RES*RES*4,np.float32);im.pixels.foreach_get(x);print('HORNO',f,n,round(time.time()-t,1),flush=True);return x.reshape(RES,RES,4)[::-1]
SOLOV=len(a)>8 and a[8]=='v'
cie=bk({'DIRECT','INDIRECT'},1 if SOLOV else N1)
sol=np.zeros_like(cie)
if N2:
    nt.nodes['Background'].inputs[1].default_value=0
    ld=bpy.data.lights.new('s','SUN');ld.energy=4.2;ld.angle=.02;ld.color=(1,.92,.79);lo=bpy.data.objects.new('s',ld);S.collection.objects.link(lo)
    from mathutils import Vector
    lo.rotation_euler=Vector((s[0],-s[2],s[1])).to_track_quat('Z','Y').to_euler()
    if not SOLOV:sol=bk({'INDIRECT'},N2)
N3=1 if SOLOV else int(a[6]) if len(a)>6 else 32
S.world.light_settings.distance=1.6;C.samples=N3;t=time.time();bpy.ops.object.bake(type='AO');x=np.empty(RES*RES*4,np.float32);im.pixels.foreach_get(x);print('HORNO AO',N3,round(time.time()-t,1),flush=True);ao=x.reshape(RES,RES,4)[::-1][...,0]
C.samples=1;bpy.ops.object.bake(type='POSITION');x=np.empty(RES*RES*4,np.float32);im.pixels.foreach_get(x);pos=x.reshape(RES,RES,4)[::-1][...,:3].copy()
bpy.ops.object.bake(type='NORMAL',normal_space='OBJECT');im.pixels.foreach_get(x);nor=x.reshape(RES,RES,4)[::-1][...,:3]*2-1
if not SOLOV:np.savez_compressed(P+'.npz',cie=cie[...,:3].astype(np.float16),sol=sol[...,:3].astype(np.float16),ao=ao.astype(np.float16),pos=pos,nor=np.round(nor*127).astype(np.int8),m=(cie[...,3]>0))
print('TOTAL',round(time.time()-t0,1))
if len(a)>7 and int(a[7]):      # segunda pasada: la casa vacía (para cuando alguien mueva un mueble)
    for o in bpy.data.objects:
        if o.name in('muebles','kit'):o.hide_render=True
    if N2:lo.hide_render=True;nt.nodes['Background'].inputs[1].default_value=.12
    cie=bk({'DIRECT','INDIRECT'},int(a[7]));sol=np.zeros_like(cie)
    if N2:nt.nodes['Background'].inputs[1].default_value=0;lo.hide_render=False;sol=bk({'INDIRECT'},max(4,int(a[7])//2))
    C.samples=24;bpy.ops.object.bake(type='AO');im.pixels.foreach_get(x);ao=x.reshape(RES,RES,4)[::-1][...,0].copy()
    np.savez_compressed(P+'v.npz',cie=cie[...,:3].astype(np.float16),sol=sol[...,:3].astype(np.float16),ao=ao.astype(np.float16),pos=pos,nor=np.round(nor*127).astype(np.int8),m=(cie[...,3]>0))
    print('TOTAL VACIA',round(time.time()-t0,1))

# GR GROUP · Edredón, doblez de sábana y manta para las camas, con simulación de tela de Blender.
# Uso:  blender -b -P tools/blender/edredon.py -- <carpeta de salida>   -> edredon.bin y manta.bin (GRK1, tela que toma el color de cada casa)
# Colchón de referencia: x de -0.81 a 0.81, pie en z = 1.10, tapa en y = 0. El visor lo escala a cada cama.
import bpy, bmesh, math, struct, json, sys, os, random
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.gravity = (0, 0, -9.8)
# Blender: X, Y = z del visor, Z = arriba
def link(me, n): o = bpy.data.objects.new(n, me); S.collection.objects.link(o); return o
def body():
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(1.62, 2.3, .5), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, -.05, -.25), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.055, segments=5, affect='EDGES', profile=.5)
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); o = link(me, 'c'); o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .012; o.collision.cloth_friction = 25; return o
def sheet(x0, x1, y0, y1, z, st, seed, amp):
    nx, ny = round((x1 - x0) / st), round((y1 - y0) / st); bm = bmesh.new(); V = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx; y = y0 + (y1 - y0) * j / ny
            V.append(bm.verts.new((x, y, z + amp * noise.noise(Vector((x * 2.3 + seed, y * 2.3, seed))) + amp * .5 * noise.noise(Vector((x * 6 + seed, y * 6, 3))))))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; bm.faces.new((V[a], V[a + 1], V[a + nx + 2], V[a + nx + 1]))
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); return link(me, 't')
def sim(o, th, stiff, mass, frames, grow=0.0):
    m = o.modifiers.new('cl', 'CLOTH'); q = m.settings; q.quality = 8; q.mass = mass; q.air_damping = 2.5; q.tension_stiffness = 12; q.compression_stiffness = 10; q.shear_stiffness = 4; q.bending_stiffness = stiff; q.shrink_min = -grow
    c = m.collision_settings; c.collision_quality = 4; c.distance_min = th; c.use_self_collision = True; c.self_distance_min = th; c.self_friction = 8
    m.point_cache.frame_end = frames
    for f in range(1, frames + 1): S.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    for v in me.vertices: v.co = v.co.copy()
    S.frame_set(1); return o
def solid(o, t, sub):
    a = o.modifiers.new('s', 'SOLIDIFY'); a.thickness = t; a.offset = 1
    b = o.modifiers.new('u', 'SUBSURF'); b.levels = sub
    d = o.modifiers.new('d', 'SMOOTH'); d.iterations = 1; d.factor = .3
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
c = body()
d = sim(sheet(-1.05, 1.05, -.42, 1.36, .06, .035, 1.7, .03), .014, 3.0, .5, 55, .035); solid(d, .022, 0)
cd = d.copy(); cd.data = d.data.copy(); S.collection.objects.link(cd); cd.modifiers.new('c', 'COLLISION'); cd.collision.thickness_outer = .008; cd.collision.cloth_friction = 30
f = sim(sheet(-1.04, 1.04, -.44, -.14, .10, .035, 9.1, .012), .01, 2.0, .4, 45, .02); solid(f, .016, 0)
t = sim(sheet(-1.10, 1.12, .52, 1.02, .12, .03, 4.4, .03), .008, .6, .35, 50, .05); solid(t, .009, 0)
print('sim ok')
def export(name, parts, ratio):
    P = []; N = []; F = []; K = []
    for o, slot in parts:
        if ratio < 1:
            m = o.modifiers.new('x', 'DECIMATE'); m.ratio = ratio; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
        me = o.data; me.calc_loop_triangles(); b0 = len(P)
        for v in me.vertices: P.append(v.co.copy()); N.append(v.normal.copy()); K.append(slot)
        F += [tuple(b0 + i for i in t.vertices) for t in me.loop_triangles]
    bv = BVHTree.FromPolygons(P + [c.matrix_world @ v.co for v in c.data.vertices], F + [tuple(len(P) + i for i in p.vertices) for p in c.data.polygons])
    random.seed(1); R = []
    while len(R) < 64:
        v = Vector([random.uniform(-1, 1) for _ in range(3)])
        if .05 < v.length < 1: R.append(v.normalized())
    A = []
    for p, n in zip(P, N):
        s = h = 0
        for r in R:
            w = r.dot(n)
            if w <= .05: continue
            s += w; q = bv.ray_cast(p + n * .004, r, .25)
            if q[0] is None: h += w
            else: h += w * min(1, q[3] / .25) ** .7
        A.append(h / s)
    keep = [i for i in range(len(P))]
    V = bytearray()
    for i in keep:
        p, n = P[i], N[i]; q = (p.x, p.z, p.y); m = (n.x, n.z, n.y)
        V += struct.pack('<3h3b2Bx', *[round(a * 4096) for a in q], *[max(-127, min(127, round(a * 127))) for a in m], round(255 * max(0, min(1, A[i]))), K[i])
    I = b''.join(struct.pack('<3H', a, e, b) for a, b, e in F)   # se voltea por el cambio de ejes
    lo = [min(p[k] for p in P) for k in (0, 2, 1)]; hi = [max(p[k] for p in P) for k in (0, 2, 1)]
    X = {'mats': [{'k': 7, 'c': 'main'}, {'k': 7, 'c': 'sec'}], 'models': {name: {'v': 0, 'nv': len(P), 'i': 0, 'ni': len(F) * 3, 'lo': [round(a, 3) for a in lo], 'hi': [round(a, 3) for a in hi]}}}
    j = json.dumps(X, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); I += b'\0' * (-len(I) % 4)
    open(f'{OUT}/{name}.bin', 'wb').write(struct.pack('<4sIII', b'GRK1', len(j), len(V), len(I)) + j + bytes(V) + I); print(name, len(P), len(F), lo, hi)
export('edredon', [(d, 0), (f, 1)], .5)
export('manta', [(t, 0)], .6)

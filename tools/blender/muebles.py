# GR GROUP · Kit de muebles para los recorridos 3D, modelado en Blender.
# Uso:  blender -b -P tools/blender/muebles.py -- tools/blender/fuente/kit.bin   (luego python3 tools/blender/partir.py)
# Modela cada mueble con modificadores de Blender (bisel, subdivisión, solidificar), hornea la oclusión
# ambiental con Cycles en los vértices y exporta un binario compacto que lee recorrido/visor.js.
# Coordenadas como en el visor: metros, Y hacia arriba, frente del mueble hacia +Z.
# Nombre de cada material: "tipo|color|etiqueta"; color = #hex fijo o un papel (main, sec, acc, cab, manta…)
# que el visor cambia por el color que pide el plano de cada casa.
import bpy, bmesh, math, struct, json, sys
from mathutils import Vector, Matrix

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/kit.bin'
KIND = {'liso': 0, 'madera': 6, 'tela': 7, 'granito': 8, 'luz': 9, 'acero': 16, 'marmol': 18,
        'pintura': -1, 'cromo': -2, 'negro': -3, 'plastico': -4, 'hule': -5, 'hoja': -6}   # los negativos: materiales de auto

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = 48
    s.cycles.device = 'CPU'
    if not s.world:
        s.world = bpy.data.worlds.new('w')
    s.world.light_settings.distance = 0.22
    s.render.bake.target = 'VERTEX_COLORS'

MATS = {}
def M(name):
    if name not in MATS:
        m = bpy.data.materials.new(name); m.use_nodes = True; MATS[name] = m
    return MATS[name]

PARTS = []
def obj_from_bm(bm, mat, mods=()):
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(40)
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(M(mat))
    for kind, kw in mods:
        md = ob.modifiers.new(kind, kind)
        for k, v in kw.items(): setattr(md, k, v)
    PARTS.append(ob)
    return ob

def bevel(w, seg=3, angle=50):
    return ('BEVEL', dict(width=w, segments=seg, limit_method='ANGLE', angle_limit=math.radians(angle), harden_normals=False, miter_outer='MITER_ARC'))
def subsurf(l=2):
    return ('SUBSURF', dict(levels=l, render_levels=l))

def box(x0, y0, z0, x1, y1, z1, mat, bev=0.0, seg=3, sub=0, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    sx, sy, sz = abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if rot: bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(rot[1], 3, rot[0]), verts=bm.verts)
    bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), verts=bm.verts)
    mods = []
    if bev: mods.append(bevel(bev, seg))
    if sub: mods.append(subsurf(sub))
    return obj_from_bm(bm, mat, mods)

def lathe(cx, cz, prof, mat, seg=32, y0=0.0, mods=()):
    """prof: [(r, y)] de abajo hacia arriba, gira en torno al eje Y."""
    bm = bmesh.new(); vs = [bm.verts.new((r, y + y0, 0)) for r, y in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 1, 0), angle=2 * math.pi, steps=seg, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.translate(bm, vec=(cx, 0, cz), verts=bm.verts)
    return obj_from_bm(bm, mat, mods)

def cyl(cx, cz, y0, y1, r0, r1, mat, seg=16, bev=0.0):
    return lathe(cx, cz, [(0, y0), (r0, y0), (r1, y1), (0, y1)], mat, seg, mods=[bevel(bev, 2, 30)] if bev else [])

def puff(cx, cy, cz, w, h, d, mat, edge=0.2, p=3.0, nu=12, nv=10, tilt=0.0, yaw=0.0, roll=0.0, sag=0.0):
    """Cojín: superficie cerrada con el centro inflado y la costura delgada.
    edge = grosor en la costura (fracción de h). p = qué tan cuadrado es el contorno."""
    bm = bmesh.new()
    def f(u, v):
        a = max(0.0, 1 - abs(u) ** p); b = max(0.0, 1 - abs(v) ** p)
        return edge + (1 - edge) * (a * b) ** 0.45
    def P(u, v, s):
        x = u * w / 2 * (1 - 0.04 * (1 - abs(v) ** 2) * (abs(u) > .99))
        z = v * d / 2
        y = s * h / 2 * f(u, v) - sag * (1 - u * u) * (1 - v * v) * h
        return Vector((x, y, z))
    top, bot = {}, {}
    for j in range(nv + 1):
        for i in range(nu + 1):
            u = -1 + 2 * i / nu; v = -1 + 2 * j / nv
            u = math.copysign(abs(u) ** 0.8, u); v = math.copysign(abs(v) ** 0.8, v)
            top[i, j] = bm.verts.new(P(u, v, 1))
            edge_pt = i in (0, nu) or j in (0, nv)
            bot[i, j] = top[i, j] if edge_pt else bm.verts.new(P(u, v, -1))
    for j in range(nv):
        for i in range(nu):
            bm.faces.new((top[i, j], top[i, j + 1], top[i + 1, j + 1], top[i + 1, j]))
            bm.faces.new((bot[i, j], bot[i + 1, j], bot[i + 1, j + 1], bot[i, j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    R = Matrix.Rotation(yaw, 4, 'Y') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Rotation(roll, 4, 'Z')
    bmesh.ops.transform(bm, matrix=R, verts=bm.verts)
    bmesh.ops.translate(bm, vec=(cx, cy, cz), verts=bm.verts)
    ob = obj_from_bm(bm, mat, [subsurf(1)])
    ob.data.auto_smooth_angle = math.radians(80)
    return ob

def drape(x0, x1, z0, z1, ytop, ybot, mat, r=0.08, head_drop=False, nu=40, nv=40, thick=0.025, wrinkle=0.006, seed=1):
    """Tela que cubre un rectángulo y cae por los lados (y por el pie). Sección redondeada de radio r."""
    W = (x1 - x0) / 2; cx = (x0 + x1) / 2; H = ytop - ybot
    def prof(t, half):  # t en [0,1] del centro al borde -> (desplazamiento horizontal, altura relativa)
        flat = max(0.0, half - r); total = flat + math.pi * r / 2 + max(0.0, H - r)
        s = t * total
        if s <= flat: return s, 0.0
        s -= flat
        arc = math.pi * r / 2
        if s <= arc:
            a = s / r; return flat + r * math.sin(a), r * (1 - math.cos(a))
        s -= arc; return flat + r, r + s
    bm = bmesh.new(); V = {}
    import random; rnd = random.Random(seed)
    ph = [rnd.uniform(0, 6.28) for _ in range(6)]
    for j in range(nv + 1):
        tz = j / nv
        for i in range(nu + 1):
            u = -1 + 2 * i / nu
            dx, dyx = prof(abs(u), W)
            x = cx + math.copysign(dx, u)
            # a lo largo: de la cabecera (z0) al pie (z1), cae al final
            L = z1 - z0
            dz, dyz = prof(tz, L) if True else (tz * L, 0)
            z = z0 + dz if dz <= L else z0 + L
            dy = max(dyx, dyz) + min(dyx, dyz) * 0.35
            y = ytop - min(H, dy)
            hang = min(1.0, dy / max(H, 1e-3))
            if hang > 0.2:
                x += hang * wrinkle * math.sin(z * 23 + ph[0]) * (1 if u > 0 else -1) + hang * wrinkle * 0.6 * math.sin(z * 51 + ph[1])
                z += hang * wrinkle * math.sin(x * 29 + ph[2]) * (1 if dyz > dyx else 0)
            else:
                y += 0.004 * math.sin(x * 9 + ph[3]) * math.sin(z * 7 + ph[4])
            V[i, j] = bm.verts.new((x, y, z))
    for j in range(nv):
        for i in range(nu):
            bm.faces.new((V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]))
    for fc in bm.faces:
        if fc.normal.y < -0.01: fc.normal_flip()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(fc.normal.y for fc in bm.faces) < 0:
        for fc in bm.faces: fc.normal_flip()
    ob = obj_from_bm(bm, mat, [('SOLIDIFY', dict(thickness=thick, offset=-1.0, use_rim=True, use_even_offset=False)), subsurf(1)])
    ob.data.auto_smooth_angle = math.radians(70)
    return ob

# ---------------------------------------------------------------- muebles
def sofa(w, n):
    hw = w / 2
    for sx in (-1, 1):
        for sz in (-1, 1):
            cyl(sx * (hw - 0.1), sz * 0.36, 0, 0.13, 0.024, 0.014, 'madera|#33271f', seg=12)
    box(-hw, 0.12, -0.45, hw, 0.34, 0.44, 'tela|main', bev=0.035, seg=4)
    box(-hw + 0.02, 0.3, -0.45, hw - 0.02, 0.82, -0.28, 'tela|main', bev=0.06, seg=5)
    for s in (-1, 1):
        a0, a1 = (-hw, -hw + 0.17) if s < 0 else (hw - 0.17, hw)
        box(a0, 0.12, -0.45, a1, 0.63, 0.45, 'tela|main', bev=0.07, seg=6)
    cw = (w - 0.34) / n
    for i in range(n):
        x0 = -hw + 0.17 + cw * i
        puff(x0 + cw / 2, 0.405, 0.075, cw - 0.012, 0.15, 0.71, 'tela|sec', edge=0.62, p=6, nu=16, nv=14)
        puff(x0 + cw / 2, 0.66, -0.235, cw - 0.02, 0.2, 0.46, 'tela|sec', edge=0.45, p=5, nu=16, nv=16, tilt=math.radians(80))
    puff(-hw + 0.36, 0.64, -0.1, 0.42, 0.13, 0.42, 'tela|acc', edge=0.12, p=2.4, tilt=math.radians(72), yaw=math.radians(12))
    puff(-hw + 0.62, 0.6, -0.06, 0.36, 0.12, 0.36, 'tela|#ece6da', edge=0.12, p=2.4, tilt=math.radians(68), yaw=math.radians(-8))
    puff(hw - 0.37, 0.64, -0.1, 0.42, 0.13, 0.42, 'tela|#ece6da', edge=0.12, p=2.4, tilt=math.radians(72), yaw=math.radians(-12))

def cama_base(w, l):
    hw, hl = w / 2, l / 2
    for sx in (-1, 1):
        for sz in (-1, 1):
            cyl(sx * (hw - 0.06), sz * (hl - 0.06), 0, 0.07, 0.024, 0.02, 'madera|#2a2522', seg=10)
    box(-hw - 0.02, 0.06, -hl, hw + 0.02, 0.31, hl + 0.02, 'tela|base', bev=0.035, seg=4)
    box(-hw - 0.07, 0.1, -hl - 0.1, hw + 0.07, 1.12, -hl - 0.05, 'tela|cab', bev=0.012, seg=2)
    n = max(4, round((w + 0.14) / 0.2))
    cw = (w + 0.14) / n
    for i in range(n):
        x0 = -hw - 0.07 + cw * i
        box(x0 + 0.004, 0.12, -hl - 0.075, x0 + cw - 0.004, 1.17, -hl + 0.015, 'tela|cab', bev=0.04, seg=5)
    box(-hw + 0.01, 0.29, -hl + 0.01, hw - 0.01, 0.51, hl - 0.01, 'tela|#f6f4ef', bev=0.05, seg=5)
    drape(-hw - 0.01, hw + 0.01, -hl + 0.52, hl + 0.01, 0.57, 0.33, 'tela|main', r=0.06, nu=30, nv=26, seed=3)
    puff(0, 0.55, -hl + 0.64, w + 0.06, 0.1, 0.24, 'tela|#f8f6f1', edge=0.55, p=8, nu=24, nv=8)
    drape(-hw - 0.03, hw + 0.03, hl - 0.6, hl + 0.03, 0.6, 0.38, 'tela|manta|manta', r=0.05, nu=30, nv=12, thick=0.012, seed=5)

def _grid(x0, x1, z0, z1, y, nx, nz, seed=1, jit=0.004):
    import random; rnd = random.Random(seed)
    bm = bmesh.new(); V = {}
    for j in range(nz + 1):
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx; z = z0 + (z1 - z0) * j / nz
            V[i, j] = bm.verts.new((x, y + rnd.uniform(-jit, jit), z))
    for j in range(nz):
        for i in range(nx):
            bm.faces.new((V[i, j], V[i, j + 1], V[i + 1, j + 1], V[i + 1, j]))
    me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('cloth', me); bpy.context.scene.collection.objects.link(ob)
    return ob

def _simulate(ob, frames=70, mass=0.35, bend=0.25, shrink=0.0, selfc=True, pin=None):
    sc = bpy.context.scene
    if pin:   # sujeta una franja de la tela para que no resbale de la cama
        vg = ob.vertex_groups.new(name='pin')
        vg.add([v.index for v in ob.data.vertices if pin(v.co)], 1.0, 'REPLACE')
    sc.gravity = (0, -9.81, 0)
    md = ob.modifiers.new('cloth', 'CLOTH'); st = md.settings
    st.quality = 7; st.mass = mass; st.air_damping = 2.0
    st.tension_stiffness = 14; st.compression_stiffness = 14; st.shear_stiffness = 6; st.bending_stiffness = bend
    st.shrink_min = shrink
    cs = md.collision_settings; cs.use_collision = True; cs.distance_min = 0.006; cs.collision_quality = 4
    cs.use_self_collision = selfc; cs.self_distance_min = 0.004
    if pin: st.vertex_group_mass = 'pin'
    cs.friction = 60
    md.point_cache.frame_start = 1; md.point_cache.frame_end = frames
    sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    sc.frame_set(1)
    return me

def _cloth_part(me, mat, thick, seed, box=None, maxe=0.12):
    bm = bmesh.new(); bm.from_mesh(me)
    # quita lo que la simulación haya roto: aristas estiradas y puntos fuera de la cama
    bad = [e for e in bm.edges if e.calc_length() > maxe]
    if box:
        x0, y0, z0, x1, y1, z1 = box
        bad += [e for e in bm.edges if any(not (x0 <= v.co.x <= x1 and y0 <= v.co.y <= y1 and z0 <= v.co.z <= z1) for v in e.verts)]
    if bad: bmesh.ops.delete(bm, geom=list({f for e in bad for f in e.link_faces}), context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    # sólo la pieza más grande
    seen = set(); best = []
    for f0 in bm.faces:
        if f0 in seen: continue
        comp = []; st_ = [f0]; seen.add(f0)
        while st_:
            f = st_.pop(); comp.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g not in seen: seen.add(g); st_.append(g)
        if len(comp) > len(best): best = comp
    keep = set(best)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(fc.normal.y * fc.calc_area() for fc in bm.faces) < 0:
        for fc in bm.faces: fc.normal_flip()
    return obj_from_bm(bm, mat, [('SOLIDIFY', dict(thickness=thick, offset=-1.0, use_rim=True, use_even_offset=False)), subsurf(1)])

def _collider(ob, outer=0.008):
    ob.modifiers.new('col', 'COLLISION')
    ob.collision.thickness_outer = outer; ob.collision.cloth_friction = 10; ob.collision.damping = 1.0

def cama_sim(w, l):
    """Cama con edredón y cobija simulados con tela de Blender: caen sobre el colchón y forman pliegues reales."""
    hw, hl = w / 2, l / 2
    for sx in (-1, 1):
        for sz in (-1, 1):
            cyl(sx * (hw - 0.06), sz * (hl - 0.06), 0, 0.07, 0.024, 0.02, 'madera|#2a2522', seg=10)
    base = box(-hw - 0.02, 0.06, -hl, hw + 0.02, 0.31, hl + 0.02, 'tela|base', bev=0.035, seg=4)
    box(-hw - 0.07, 0.1, -hl - 0.1, hw + 0.07, 1.12, -hl - 0.05, 'tela|cab', bev=0.012, seg=2)
    n = max(4, round((w + 0.14) / 0.2)); cw = (w + 0.14) / n
    for i in range(n):
        x0 = -hw - 0.07 + cw * i
        box(x0 + 0.004, 0.12, -hl - 0.075, x0 + cw - 0.004, 1.17, -hl + 0.015, 'tela|cab', bev=0.04, seg=5)
    col = box(-hw + 0.01, 0.29, -hl + 0.01, hw - 0.01, 0.53, hl - 0.01, 'tela|#f6f4ef', bev=0.06, seg=6)
    # sábana: costura alrededor del colchón
    box(-hw + 0.005, 0.455, -hl + 0.005, hw - 0.005, 0.465, hl - 0.005, 'tela|#ece8e0', bev=0.004, seg=1)
    _collider(base, 0.01); _collider(col, 0.012)
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=3)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(-90), 3, 'X'), verts=bm.verts)
    fme = bpy.data.meshes.new('piso'); bm.to_mesh(fme); bm.free()
    piso = bpy.data.objects.new('piso', fme); bpy.context.scene.collection.objects.link(piso); _collider(piso, 0.01)
    # edredón: cubre de la almohada al pie y cae por los lados casi hasta la base
    nx = max(36, round((w + 0.7) / 0.035)); nz = 46
    g = _grid(-hw - 0.32, hw + 0.32, -hl + 0.44, hl + 0.3, 0.62, nx, nz, seed=3, jit=0.006)
    z0d = -hl + 0.44
    me = _simulate(g, frames=45, mass=0.45, bend=0.6, pin=lambda c: c.z < z0d + 0.01 and abs(c.x) < hw - 0.05)
    BX = (-hw - 0.45, 0.02, -hl - 0.05, hw + 0.45, 0.9, hl + 0.45)
    duv = _cloth_part(me, 'tela|main', 0.045, 3, BX)
    # doblez del edredón a la altura de las almohadas
    _collider(duv, 0.012)
    g2 = _grid(-hw - 0.3, hw + 0.3, -hl + 0.46, -hl + 0.8, 0.72, nx, 10, seed=7, jit=0.004)
    fold = _cloth_part(_simulate(g2, frames=40, mass=0.3, bend=0.5, selfc=False, pin=lambda c: c.z < -hl + 0.47 and abs(c.x) < hw - 0.05), 'tela|main', 0.035, 7, BX)
    # cobija de pie
    _collider(fold, 0.01)
    g3 = _grid(-hw - 0.26, hw + 0.26, hl - 0.66, hl + 0.06, 0.8, nx, 18, seed=11, jit=0.005)
    _cloth_part(_simulate(g3, frames=45, mass=0.25, bend=0.15, selfc=False, pin=lambda c: abs(c.z - (hl - 0.3)) < 0.03 and abs(c.x) < hw - 0.1), 'tela|manta|manta', 0.016, 11, BX)
    bpy.data.objects.remove(piso)
    for ob in (base, col, duv, fold):
        for md in [m for m in ob.modifiers if m.type == 'COLLISION']: ob.modifiers.remove(md)

def almohadas(pw):
    puff(0, 0.7, -0.04, pw, 0.17, 0.5, 'tela|#fbfaf7', edge=0.1, p=3.2, tilt=math.radians(62), nu=20, nv=16)
    puff(0, 0.62, 0.17, pw - 0.04, 0.15, 0.46, 'tela|#f1eee8', edge=0.1, p=3.2, tilt=math.radians(18), nu=20, nv=16)

def cojin_cama():
    puff(0, 0.7, 0.0, 0.44, 0.18, 0.3, 'tela|cojin', edge=0.12, p=2.6, tilt=math.radians(55))

def buro():
    box(-0.22, 0.07, -0.2, 0.22, 0.52, 0.2, 'madera|#b3895c', bev=0.008, seg=2)
    for y0, y1 in ((0.1, 0.29), (0.31, 0.49)):
        box(-0.205, y0, 0.19, 0.205, y1, 0.212, 'madera|#8a6744', bev=0.004, seg=2)
        box(-0.05, (y0 + y1) / 2 - 0.007, 0.212, 0.05, (y0 + y1) / 2 + 0.007, 0.23, 'acero|#c2c6c9', bev=0.004, seg=2)
    for sx in (-1, 1):
        for sz in (-1, 1):
            cyl(sx * 0.18, sz * 0.16, 0, 0.07, 0.016, 0.012, 'madera|#2a2a2c', seg=10)
    lathe(0, -0.04, [(0, 0), (0.075, 0), (0.08, 0.012), (0.06, 0.03), (0.035, 0.07), (0.05, 0.15), (0.05, 0.19), (0.016, 0.22), (0.01, 0.23), (0, 0.23)], 'liso|#d8cfbf|lamp', seg=28, y0=0.52)
    cyl(0, -0.04, 0.74, 0.8, 0.008, 0.008, 'acero|#b9a77a|lamp', seg=8)
    lathe(0, -0.04, [(0.13, 0.0), (0.122, 0.002), (0.088, 0.2), (0.084, 0.198), (0.124, 0.0)], 'luz|#fff3d6|lamp', seg=36, y0=0.72)

def mesa(w, d):
    hw, hd = w / 2, d / 2
    box(-hw, 0.725, -hd, hw, 0.762, hd, 'madera|main', bev=0.01, seg=3)
    box(-hw + 0.07, 0.65, -hd + 0.07, hw - 0.07, 0.725, hd - 0.07, 'madera|main', bev=0.004, seg=1)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (hw - 0.09), sz * (hd - 0.09)
            bm = bmesh.new()
            for y, r in ((0, 0.018), (0.725, 0.03)):
                pass
            lathe(x, z, [(0, 0), (0.018, 0), (0.03, 0.725), (0, 0.725)], 'madera|main', seg=4, mods=[bevel(0.004, 1, 30)]).rotation_euler = (0, 0, 0)

def mesa_deco():
    lathe(0, 0, [(0, 0), (0.07, 0), (0.08, 0.008), (0.15, 0.055), (0.145, 0.058), (0.072, 0.012), (0, 0.012)], 'liso|#e9e5dc', seg=40, y0=0.762)
    import random; rnd = random.Random(7)
    for (x, z, r, c) in ((-0.04, -0.03, 0.045, '#d9793b'), (0.05, 0.03, 0.043, '#c94f3a'), (0.03, -0.07, 0.04, '#d8c25a'), (-0.05, 0.06, 0.038, '#9fbf4a')):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=r)
        bmesh.ops.translate(bm, vec=(x, 0.79 + r * 0.6, z), verts=bm.verts)
        obj_from_bm(bm, 'liso|' + c)

def silla():
    for sx in (-1, 1):
        for sz in (-1, 1):
            lathe(sx * 0.18, sz * 0.18, [(0, 0), (0.012, 0), (0.02, 0.43), (0, 0.43)], 'madera|patas', seg=12)
    box(-0.215, 0.41, -0.2, 0.215, 0.47, 0.225, 'tela|main', bev=0.02, seg=3)
    puff(0, 0.485, 0.015, 0.425, 0.06, 0.42, 'tela|main', edge=0.6, p=6, nu=14, nv=14)
    box(-0.21, 0.47, -0.24, 0.21, 0.98, -0.17, 'tela|main', bev=0.03, seg=4, rot=('X', math.radians(-6)))

def mesa_centro(w, d):
    hw, hd = w / 2, d / 2
    box(-hw, 0.37, -hd, hw, 0.41, hd, 'madera|main', bev=0.012, seg=3)
    box(-hw + 0.05, 0.11, -hd + 0.05, hw - 0.05, 0.13, hd - 0.05, 'madera|main', bev=0.004, seg=2)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box(sx * (hw - 0.06) - 0.012, 0, sz * (hd - 0.06) - 0.012, sx * (hw - 0.06) + 0.012, 0.37, sz * (hd - 0.06) + 0.012, 'acero|#232323', bev=0.003, seg=1)

def mc_deco():
    box(-0.25, 0.41, -0.12, 0.01, 0.435, 0.08, 'liso|#2d3b45', bev=0.003, seg=1)
    box(-0.235, 0.435, -0.105, -0.005, 0.455, 0.07, 'liso|#e9e2d2', bev=0.003, seg=1)
    lathe(0.2, 0.02, [(0, 0), (0.08, 0), (0.12, 0.02), (0.115, 0.022), (0.075, 0.004), (0, 0.004)], 'liso|#d9d4cb', seg=36, y0=0.41)
    lathe(0.2, 0.02, [(0, 0), (0.035, 0), (0.042, 0.04), (0.025, 0.08), (0.014, 0.1), (0.016, 0.11), (0, 0.11)], 'liso|#c9a36a', seg=24, y0=0.414)

def tv_mueble(w):
    hw = w / 2
    box(-hw, 0.2, 0, hw, 0.55, 0.4, 'madera|main', bev=0.006, seg=2)
    for k in range(1, 3):
        xs = -hw + w * k / 3
        box(xs - 0.003, 0.22, 0.399, xs + 0.003, 0.53, 0.404, 'liso|#7d776d')
    box(-hw + 0.01, 0.2, 0.392, hw - 0.01, 0.205, 0.404, 'liso|#7d776d')
    lathe(-hw + 0.22, 0.2, [(0, 0), (0.05, 0), (0.08, 0.06), (0.07, 0.16), (0.035, 0.22), (0.04, 0.25), (0, 0.25)], 'liso|#cfc8bb', seg=28, y0=0.55)
    box(hw - 0.45, 0.55, 0.1, hw - 0.17, 0.58, 0.3, 'liso|#3a4650', bev=0.003, seg=1)
    box(hw - 0.43, 0.58, 0.12, hw - 0.19, 0.6, 0.28, 'liso|#ddd6c8', bev=0.003, seg=1)

def tv_pantalla():
    box(-0.56, 1.06, 0.02, 0.56, 1.7, 0.05, 'acero|#121315', bev=0.006, seg=2)
    box(-0.55, 1.07, 0.05, 0.55, 1.69, 0.052, 'acero|#1b1f25')

def wc():
    W = 'liso|#f7f7f5'
    box(-0.19, 0.42, 0.01, 0.19, 0.79, 0.19, W, bev=0.04, seg=4)
    box(-0.2, 0.79, 0.0, 0.2, 0.83, 0.2, W, bev=0.015, seg=3)
    box(-0.03, 0.83, 0.07, 0.03, 0.845, 0.13, 'acero|#c2c6c9', bev=0.005, seg=2)
    # taza: torno elíptico, más larga que ancha
    ob = lathe(0, 0, [(0, 0), (0.1, 0), (0.11, 0.03), (0.1, 0.12), (0.12, 0.24), (0.17, 0.36), (0.18, 0.39), (0.175, 0.4), (0.13, 0.39), (0.09, 0.3), (0, 0.27)], W, seg=40)
    ob.scale = (1.0, 1.0, 1.4); ob.location = (0, 0, 0.42)
    seat = lathe(0, 0, [(0.12, 0), (0.175, 0), (0.182, 0.01), (0.178, 0.02), (0.125, 0.02), (0.12, 0.01)], 'liso|#ffffff', seg=40, y0=0.4)
    seat.scale = (1.0, 1.0, 1.4); seat.location = (0, 0, 0.42)
    box(-0.12, 0.4, 0.17, 0.12, 0.43, 0.2, 'liso|#ffffff', bev=0.008, seg=2)

def lavabo():
    W = 'liso|#f7f7f4'
    lathe(0, 0.2, [(0, 0), (0.12, 0), (0.1, 0.02), (0.075, 0.3), (0.07, 0.6), (0.09, 0.72), (0, 0.72)], W, seg=28)
    ob = lathe(0, 0, [(0, 0.0), (0.1, 0.0), (0.2, 0.1), (0.25, 0.17), (0.25, 0.185), (0.235, 0.19), (0.18, 0.16), (0.1, 0.08), (0, 0.075)], W, seg=40)
    ob.scale = (1.0, 1.0, 0.88); ob.location = (0, 0.68, 0.23)
    box(-0.24, 0.84, 0.0, 0.24, 0.87, 0.06, W, bev=0.01, seg=2)
    cyl(0, 0.04, 0.87, 0.98, 0.014, 0.012, 'acero|#c2c6c9', seg=12)
    box(-0.01, 0.96, 0.03, 0.01, 0.98, 0.16, 'acero|#c2c6c9', bev=0.006, seg=2)
    box(-0.26, 1.13, 0.0, 0.26, 1.77, 0.012, 'liso|#e9e9e6', bev=0.004, seg=2)
    box(-0.24, 1.15, 0.012, 0.24, 1.75, 0.016, 'acero|#cfe0e6')


# ---------------------------------------------------------------- plantas (maceta + follaje, altura base 1.2 m)
import random
def leaf2(bm_mats, p0, d, length, width, mats, seed, fold=0.25, droop=0.35, nu=5, twist=0.0, shape='oval'):
    """Hoja con nervio central doblado en V y caída hacia la punta, de dos caras.
    p0: base; d: dirección inicial; mats: (haz, envés)."""
    d = Vector(d).normalized(); side = Vector((0, 1, 0)).cross(d)
    if side.length < 1e-4: side = Vector((1, 0, 0))
    side.normalize(); up = d.cross(side).normalized()
    if up.y < 0: up = -up; side = -side
    rows = []
    for i in range(nu + 1):
        u = i / nu
        if shape == 'oval': w = math.sin(math.pi * min(1.0, u * 1.0) ** 0.75) * width / 2
        elif shape == 'espada': w = width / 2 * (1 - u ** 3) * (0.7 + 0.3 * math.sin(math.pi * min(1, u * 2.5)))
        else: w = width / 2 * math.sin(math.pi * u) ** 0.6
        a = math.radians(twist) * u
        sd = side * math.cos(a) + up * math.sin(a); upd = up * math.cos(a) - side * math.sin(a)
        c = Vector(p0) + d * (u * length) - Vector((0, 1, 0)) * (droop * u * u * length)
        rows.append([c + sd * (w * v) + upd * (abs(v) * w * fold) for v in (-1.0, 0.0, 1.0)])
    for k, mat in enumerate(mats):
        bm = bmesh.new(); vv = [[bm.verts.new(x) for x in r] for r in rows]
        for i in range(nu):
            for j in range(2):
                f = (vv[i][j], vv[i][j + 1], vv[i + 1][j + 1], vv[i + 1][j])
                bm.faces.new(f if k == 0 else tuple(reversed(f)))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
        if k == 1:
            for v in bm.verts: v.co -= up * 0.0015
        ob = obj_from_bm(bm, mat); ob.data.auto_smooth_angle = math.radians(60)

GREENS = ['hoja|#3f6e36', 'hoja|#4f7f40', 'hoja|#5d8f49', 'hoja|#36602f']
def maceta():
    P = 'liso|maceta'
    lathe(0, 0, [(0, 0), (0.12, 0), (0.128, 0.012), (0.15, 0.18), (0.168, 0.33), (0.172, 0.35), (0.182, 0.36), (0.184, 0.39), (0.17, 0.395), (0.158, 0.36), (0.15, 0.3)], P, seg=32)
    lathe(0, 0, [(0, 0.345), (0.157, 0.345), (0.158, 0.35)], 'tela|#3b2f24', seg=24)
    rnd = random.Random(4)
    for k in range(7):   # piedritas de decoración
        a = rnd.random() * 6.28; r = 0.03 + rnd.random() * 0.1
        ob = lathe(0, 0, [(0, 0), (0.018, 0.006), (0.016, 0.014), (0, 0.018)], 'liso|#cfc8bb', seg=8, y0=0.343)
        ob.location = (math.cos(a) * r, 0, math.sin(a) * r); ob.scale = (1, 0.8, 0.75)

def planta_ficus():
    """Árbol de hule / ficus: tallos de madera que se abren y racimos de hojas ovaladas brillantes."""
    rnd = random.Random(11)
    for k in range(5):
        a = k * 2.4 + rnd.random() * 0.5; lean = 0.12 + rnd.random() * 0.12
        top = 0.75 + rnd.random() * 0.4
        base = Vector((math.cos(a) * 0.03, 0.34, math.sin(a) * 0.03))
        tip = Vector((math.cos(a) * lean * 0.6, top + 0.0, math.sin(a) * lean * 0.6))
        dd = tip - base; L = dd.length
        ob = lathe(0, 0, [(0, 0), (0.012, 0), (0.007, L), (0, L)], 'madera|#5a4632', seg=6)
        ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = Vector((0, 1, 0)).rotation_difference(dd.normalized())
        ob.location = base
        n = 15 + rnd.randint(0, 5)
        for j in range(n):
            t = 0.3 + 0.7 * j / n; p = base + dd * t
            b = a + j * 2.39 + rnd.random() * 0.6
            out = Vector((math.cos(b), 0.35 + rnd.random() * 0.6, math.sin(b)))
            ln = 0.19 + rnd.random() * 0.09
            g = GREENS[rnd.randint(0, 3)]
            leaf2(None, p, out, ln, ln * 0.55, (g, 'hoja|#6f8f5a'), j, fold=0.18, droop=0.3, nu=4, twist=rnd.uniform(-25, 25))

def planta_palma():
    """Palma areca: frondas arqueadas con hojuelas angostas a los lados."""
    rnd = random.Random(5)
    for k in range(9):
        a = k * 2.4 + rnd.random() * 0.4; rise = 1.7 + rnd.random() * 0.9
        base = Vector((math.cos(a) * 0.04, 0.34, math.sin(a) * 0.04))
        L = 0.85 + rnd.random() * 0.3
        dirv = Vector((math.cos(a) * 0.45, rise, math.sin(a) * 0.45)).normalized()
        pts = []
        for i in range(9):
            u = i / 8
            pts.append(base + dirv * (u * L) + Vector((math.cos(a), 0, math.sin(a))) * (0.2 * u * u * L) - Vector((0, 1, 0)) * (0.22 * u ** 2.2 * L))
        for i in range(8):     # raquis (tallo de la fronda)
            dd = pts[i + 1] - pts[i]
            ob = lathe(0, 0, [(0, 0), (0.006 * (1 - i / 9) + 0.002, 0), (0.005 * (1 - i / 9) + 0.002, dd.length), (0, dd.length)], 'liso|#7d8a3e', seg=5)
            ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = Vector((0, 1, 0)).rotation_difference(dd.normalized()); ob.location = pts[i]
        side = Vector((0, 1, 0)).cross(dirv).normalized()
        for i in range(2, 17):
            u = i / 16; ii = (i + 1) // 2; p = pts[ii - 1].lerp(pts[ii], 0.5 if i % 2 else 0.95); fwd = (pts[ii] - pts[ii - 1]).normalized()
            for sg in (1, -1):
                dl = (side * sg * 0.8 + fwd * 0.55 + Vector((0, 0.1, 0))).normalized()
                ln = 0.22 * math.sin(math.pi * (0.15 + 0.85 * u)) + 0.06
                leaf2(None, p, dl, ln, 0.05, (GREENS[(i + k) % 4], 'hoja|#5f7f45'), i, fold=0.5, droop=0.6, nu=3, shape='lanza')

def planta_sans():
    """Lengua de suegra (sansevieria): hojas en espada, rectas, con borde amarillo."""
    rnd = random.Random(3)
    for k in range(16):
        a = k * 2.4 + rnd.random() * 0.4; r = 0.02 + 0.07 * rnd.random()
        base = Vector((math.cos(a) * r, 0.34, math.sin(a) * r))
        dl = Vector((math.cos(a) * (0.08 + 0.12 * rnd.random()), 1, math.sin(a) * (0.08 + 0.12 * rnd.random())))
        L = 0.55 + rnd.random() * 0.45
        leaf2(None, base, dl, L, 0.07 + rnd.random() * 0.02, (['hoja|#2f5a2c', 'hoja|#3c6a33'][k % 2], 'hoja|#4f7a3e'), k, fold=0.35, droop=0.03, nu=5, twist=rnd.uniform(-40, 40), shape='espada')

# ---------------------------------------------------------------- refrigerador (dos puertas abajo, una arriba) y lavadora
def refri():
    S, D = 'acero|#c3c7ca', 'liso|#2c2e30'
    box(-0.34, 0.03, 0.0, 0.34, 1.8, 0.62, S, bev=0.02, seg=3)                        # gabinete
    box(-0.335, 0.075, 0.6, -0.003, 1.155, 0.665, S, bev=0.012, seg=3)               # puertas inferiores
    box(0.003, 0.075, 0.6, 0.335, 1.155, 0.665, S, bev=0.012, seg=3)
    box(-0.335, 1.168, 0.6, 0.335, 1.79, 0.665, S, bev=0.012, seg=3)                 # puerta superior
    box(-0.33, 0.03, 0.58, 0.33, 0.072, 0.64, D, bev=0.004, seg=2)                   # zoclo
    for i in range(10): box(-0.3 + i * 0.065, 0.04, 0.64, -0.27 + i * 0.065, 0.062, 0.645, 'liso|#111213')
    box(-0.26, 0.72, 0.664, -0.08, 0.98, 0.672, 'negro|#101214', bev=0.01, seg=2)    # dispensador
    box(-0.2, 0.86, 0.668, -0.14, 0.875, 0.675, 'luz|#bfe3ff')
    for x, y0, y1 in ((-0.05, 0.3, 1.08), (0.05, 0.3, 1.08), (0.25, 1.24, 1.68)):
        cyl(x, 0.715, y0, y1, 0.011, 0.011, 'acero|#dde0e2', seg=10)
        for y in (y0 + 0.03, y1 - 0.03):
            box(x - 0.008, y - 0.01, 0.665, x + 0.008, y + 0.01, 0.712, 'acero|#dde0e2', bev=0.004, seg=1)
    box(-0.2, 1.8, 0.45, 0.2, 1.806, 0.6, 'liso|#d0d3d5', bev=0.003, seg=1)

def lavadora():
    W = 'liso|#f2f2ef'
    box(-0.3, 0.0, 0.0, 0.3, 0.86, 0.6, W, bev=0.03, seg=3)
    box(-0.29, 0.73, 0.598, 0.29, 0.85, 0.606, 'liso|#e3e5e6', bev=0.006, seg=2)     # tablero
    box(-0.26, 0.765, 0.604, -0.06, 0.815, 0.609, 'negro|#1c2228', bev=0.003, seg=1)
    box(-0.2, 0.78, 0.608, -0.12, 0.8, 0.61, 'luz|#7fd3ff')
    ob = lathe(0, 0, [(0, -0.006), (0.15, -0.006), (0.15, 0.0)], 'negro|#2f3a44', seg=32)        # cristal
    ob.rotation_euler = (math.pi / 2, 0, 0); ob.location = (0, 0.42, 0.625)
    ob = lathe(0, 0, [(0.15, -0.01), (0.2, -0.012), (0.205, 0.0), (0.2, 0.012), (0.15, 0.01)], 'acero|#c9ccce', seg=32)  # aro
    ob.rotation_euler = (math.pi / 2, 0, 0); ob.location = (0, 0.42, 0.615)
    ob = lathe(0, 0, [(0, 0.0), (0.028, 0.0), (0.026, 0.022), (0, 0.024)], 'acero|#a6abb0', seg=16)   # perilla
    ob.rotation_euler = (math.pi / 2, 0, 0); ob.location = (0.18, 0.79, 0.603)
    box(-0.26, 0.015, 0.598, 0.26, 0.06, 0.603, 'liso|#dadbd8', bev=0.004, seg=1)

# ---------------------------------------------------------------- exportar
BUDGET = {'plantaFicus': 3000, 'plantaPalma': 3600, 'plantaSans': 1400, 'refri': 2600, 'lavadora': 2400, 'maceta': 900, 'sofa2': 5000, 'sofa3': 6500, 'cama': 14000, 'cama1': 11000, 'almohada': 1400, 'almohada1': 1400, 'silla': 1200, 'buro': 1800, 'mesa': 900, 'wc': 2200, 'lavabo': 2000}
def finish(name):
    """Aplica modificadores, une, hornea AO en los vértices y devuelve la malla lista para exportar."""
    global PARTS
    dg = bpy.context.evaluated_depsgraph_get()
    obs = []
    for ob in PARTS:
        ev = ob.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev)
        me.transform(ob.matrix_world)
        me.use_auto_smooth = True; me.auto_smooth_angle = ob.data.auto_smooth_angle
        o2 = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o2)
        obs.append(o2)
    for ob in PARTS: bpy.data.objects.remove(ob)
    PARTS = []
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
    nt = len(ob.data.polygons); tgt = BUDGET.get(name, 2500)
    if nt > tgt:
        md = ob.modifiers.new('dec', 'DECIMATE'); md.ratio = tgt / nt; md.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier='dec')
    ca = ob.data.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER')
    ob.data.color_attributes.active_color = ca
    bpy.ops.object.bake(type='AO')
    ob.hide_render = True
    return ob

def export(models, path):
    names = []
    for m in MATS: names.append(m)
    head = {'mats': [], 'models': {}}
    for n in names:
        kind, col, *tag = n.split('|')
        head['mats'].append({'k': KIND[kind], 'c': col, 't': tag[0] if tag else ''})
    vbuf = bytearray(); ibuf = bytearray()
    for name, ob in models:
        me = ob.data; me.calc_normals_split()
        ao = me.color_attributes['ao'].data
        slotmap = [names.index(s.material.name) for s in ob.material_slots]
        verts = {}; idx = []
        lo = [1e9] * 3; hi = [-1e9] * 3
        for p in me.polygons:
            for li in p.loop_indices:
                lp = me.loops[li]; co = me.vertices[lp.vertex_index].co; n = lp.normal
                a = ao[li].color[0]
                key = (round(co.x * 4096), round(co.y * 4096), round(co.z * 4096), round(n.x * 127), round(n.y * 127), round(n.z * 127), min(255, round(a * 255)), slotmap[p.material_index])
                if key not in verts: verts[key] = len(verts)
                idx.append(verts[key])
                for k in range(3): lo[k] = min(lo[k], co[k]); hi[k] = max(hi[k], co[k])
        v0 = len(vbuf) // 12; i0 = len(ibuf) // 2
        for key in verts:
            if max(abs(c) for c in key[:3])>32767: print('BIG',name,key); continue
            vbuf += struct.pack('<3h3bBB', *key[:3], *key[3:6], key[6], key[7]) + b'\0'
        for k in range(0, len(idx), 3):
            ibuf += struct.pack('<3H', *(idx[k + j] for j in range(3)))
        head['models'][name] = {'v': v0, 'nv': len(verts), 'i': i0, 'ni': len(idx), 'lo': [round(x, 3) for x in lo], 'hi': [round(x, 3) for x in hi]}
        print(name, "verts", len(verts), "tris", len(idx) // 3, lo, hi)
    hj = json.dumps(head, separators=(',', ':')).encode()
    hj += b' ' * ((4 - len(hj) % 4) % 4)
    with open(path, 'wb') as f:
        f.write(b'GRK1' + struct.pack('<III', len(hj), len(vbuf), len(ibuf)) + hj + vbuf + ibuf)
    print('kit', path, 16 + len(hj) + len(vbuf) + len(ibuf), 'bytes')

RECIPES = [
    ('sofa2', lambda: sofa(1.6, 2)), ('sofa3', lambda: sofa(2.1, 3)),
    ('cama', lambda: cama_sim(1.4, 1.9)), ('cama1', lambda: cama_sim(0.95, 1.9)),
    ('almohada', lambda: almohadas(0.62)), ('almohada1', lambda: almohadas(0.72)), ('cojinCama', cojin_cama),
    ('buro', buro), ('mesa', lambda: mesa(1.6, 0.9)), ('mesaDeco', mesa_deco), ('silla', silla),
    ('mesaCentro', lambda: mesa_centro(0.95, 0.55)), ('mcDeco', mc_deco),
    ('tvMueble', lambda: tv_mueble(1.6)), ('tvPantalla', tv_pantalla), ('wc', wc), ('lavabo', lavabo),
    ('maceta', maceta), ('plantaFicus', planta_ficus), ('plantaPalma', planta_palma), ('plantaSans', planta_sans),
    ('refri', refri), ('lavadora', lavadora),
]
if __name__ == '__main__':
  reset()
  only = [a for a in sys.argv[sys.argv.index('--') + 2:]] if '--' in sys.argv else []
  done = []
  for name, fn in RECIPES:
    if only and name not in only: continue
    fn(); done.append((name, finish(name)))
  export(done, OUT)

# GR GROUP · Cuatro autos para las cocheras de los recorridos 3D (sedán, hatchback, SUV y pickup), modelados en Blender.
# Uso:  blender -b -P tools/blender/autos.py -- tools/blender/fuente/autos.bin   (luego python3 tools/blender/partir.py)
# Cada carrocería es un "loft": secciones transversales a lo largo del auto que siguen el perfil lateral
# (piso, línea de cintura y techo) y la planta (esquinas redondeadas). Faros, parrilla, placas, manijas y
# juntas de puertas se proyectan sobre la carrocería con rayos, así siguen su curva.
# Mismas coordenadas que el visor: metros, Y arriba, frente del auto hacia +Z. Color de pintura = papel "main".
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import muebles as K

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/autos.bin'

PAINT, GLASS, PILLAR, UNDER, CLAD = 'pintura|main', 'negro|#07090b', 'negro|#0b0c0e', 'plastico|#121314', 'plastico|#1b1c1e'

def pchip(pts):
    """Interpolación cúbica monótona (no se pasa de los puntos de control)."""
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; n = len(pts)
    d = [(ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) for i in range(n - 1)]
    m = [0.0] * n
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, n - 1):
        if d[i - 1] * d[i] <= 0: m[i] = 0.0
        else:
            w1 = 2 * (xs[i + 1] - xs[i]) + (xs[i] - xs[i - 1]); w2 = (xs[i + 1] - xs[i]) + 2 * (xs[i] - xs[i - 1])
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    def f(x):
        if x <= xs[0]: return ys[0]
        if x >= xs[-1]: return ys[-1]
        i = max(k for k in range(n - 1) if xs[k] <= x)
        h = xs[i + 1] - xs[i]; t = (x - xs[i]) / h
        return (2 * t ** 3 - 3 * t ** 2 + 1) * ys[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (-2 * t ** 3 + 3 * t ** 2) * ys[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1]
    return f

def within(z, rngs): return any(a < z < b for a, b in rngs)

def body(c):
    L2 = c['L'] / 2; hw = c['hw']
    Bot0, B, T = pchip(c['bot']), pchip(c['belt']), pchip(c['top'])
    R, archR = c['R'], c['R'] + c.get('gap', 0.05)
    def bot(z):
        y = Bot0(z)
        for zw in (c['zf'], c['zr']):
            d = abs(z - zw)
            if d < archR: y = max(y, c['R'] + math.sqrt(archR * archR - d * d) * c.get('archK', 1.0))
        return y
    def W(z):
        rf, rr = c['rf'], c['rr']
        d = max(0.0, z - (L2 - rf)) / rf if z > 0 else max(0.0, (-L2 + rr) - z) / rr
        r = rf if z > 0 else rr
        return hw - r + r * math.sqrt(max(0.0, 1 - d * d)) ** 0.9
    # estaciones repartidas por longitud de arco: más densas donde el perfil cambia (parabrisas, arcos)
    N0 = 2400; zz = [-L2 + 2 * L2 * i / N0 for i in range(N0 + 1)]; acc = [0.0]
    for i in range(1, N0 + 1):
        a, b = zz[i - 1], zz[i]
        acc.append(acc[-1] + math.sqrt((b - a) ** 2 + 2.2 * (T(b) - T(a)) ** 2 + (bot(b) - bot(a)) ** 2 + 1.5 * (W(b) - W(a)) ** 2 + (B(b) - B(a)) ** 2))
    NS = c.get('ns', 86); st = []; j = 0
    for k in range(NS + 1):
        s = acc[-1] * k / NS
        while j < N0 and acc[j + 1] < s: j += 1
        st.append(zz[j])
    st[0], st[-1] = -L2, L2
    def section(z):
        bo, be, to, w = bot(z), B(z), T(z), W(z)
        be = min(be, to - 0.012); g = max(0.0, min(1.0, (to - be - 0.05) / 0.35))
        wr = w - (c.get('tmb0', 0.09) + (c['tmb'] - c.get('tmb0', 0.09)) * g)
        cr = c.get('crown', 0.025) * (0.5 + 0.5 * g)
        def lerp(a, b, t): return a + (b - a) * t
        hs = be - bo
        return [(0, bo), (w * 0.72, bo), (w * 0.94, bo + 0.012), (w * 0.99, bo + 0.05),
                (w * 1.0, bo + hs * 0.33), (w * 1.012, bo + hs * 0.66), (w * 0.998, be - 0.035), (w * 0.975, be - 0.006), (w * 0.955, be),
                (lerp(w * 0.955, wr, 0.34), lerp(be, to - 0.035, 0.34)), (lerp(w * 0.955, wr, 0.68), lerp(be, to - 0.035, 0.68)),
                (wr, to - 0.035), (wr * 0.94, to - 0.006), (wr * 0.62, to + cr * 0.75), (wr * 0.25, to + cr * 0.97), (0, to + cr)]
    nh = len(section(0))
    mats = [PAINT, GLASS, PILLAR, UNDER, CLAD, c.get('bed', CLAD)]
    bm = bmesh.new(); rows = []
    # las puntas se cierran con anillos que se angostan hasta el centro (sin tapas planas de muchos lados)
    sl = (0.9, 0.7, 0.42, 0.0); bul = c.get('bulge', 0.028)
    zs = [(-L2 - bul * (1 - q * q), q, st[0]) for q in reversed(sl)] + [(z, 1.0, z) for z in st] + [(L2 + bul * (1 - q * q), q, st[-1]) for q in sl]
    for z, q, zsec in zs:
        S = section(zsec); yc = (S[0][1] + S[-1][1]) / 2
        S = [(x * q, yc + (y - yc) * (0.35 + 0.65 * q)) for x, y in S]
        loop = [Vector((x, y, z)) for x, y in S] + [Vector((-x, y, z)) for x, y in reversed(S[1:-1])]
        rows.append([bm.verts.new(v) for v in loop])
    st = [z for z, _, _ in zs]
    nl = len(rows[0])
    def seg_mat(i, z, y):
        k = i if i < nh - 1 else (nl - 1 - i)          # índice de segmento del lado derecho (simetría)
        if k <= 2: return 3
        if k <= c.get('clad', 2) and y < bot(z) + 0.16: return 4
        if 8 <= k <= 10:
            if within(z, c['side']):
                if within(z, c.get('pil', [])): return 2
                return 1
            return 0
        if k >= 12:
            if within(z, c['glassTop']): return 1
            if within(z, c.get('bedZ', [])): return 5
        return 0
    for j in range(len(rows) - 1):
        zc = (st[j] + st[j + 1]) / 2
        for i in range(nl):
            a, b = rows[j][i], rows[j][(i + 1) % nl]; a2, b2 = rows[j + 1][i], rows[j + 1][(i + 1) % nl]
            if len({a, b, b2, a2}) < 3: continue
            try: f = bm.faces.new((a, b, b2, a2))
            except ValueError: continue
            f.material_index = seg_mat(i, zc, (a.co.y + b.co.y) / 2)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bvh = BVHTree.FromBMesh(bm)
    me = bpy.data.meshes.new('car'); bm.to_mesh(me); bm.free()
    me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(52)
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new('car', me); bpy.context.scene.collection.objects.link(ob)
    for m in mats: ob.data.materials.append(K.M(m))
    K.PARTS.append(ob)
    return bvh, {'B': B, 'T': T, 'W': W, 'bot': bot}

def decal(bvh, dirn, quad, mat, off=0.004, thick=0.006, nu=6, nv=3, sym=False):
    """Calcomanía con volumen proyectada sobre la carrocería. quad: 4 esquinas (a, b) en orden BL, BR, TR, TL.
    dirn: '+z' frente, '-z' atrás, '+x' costado derecho, '+y' techo. sym: también del otro lado (espejo en X)."""
    for sg in ((1, -1) if sym else (1,)):
        bm = bmesh.new(); grid = {}
        ok = True
        for j in range(nv + 1):
            for i in range(nu + 1):
                u, v = i / nu, j / nv
                a = (1 - u) * (1 - v) * quad[0][0] + u * (1 - v) * quad[1][0] + u * v * quad[2][0] + (1 - u) * v * quad[3][0]
                b = (1 - u) * (1 - v) * quad[0][1] + u * (1 - v) * quad[1][1] + u * v * quad[2][1] + (1 - u) * v * quad[3][1]
                if dirn == '+z': o, d = Vector((a * sg, b, 9)), Vector((0, 0, -1))
                elif dirn == '-z': o, d = Vector((a * sg, b, -9)), Vector((0, 0, 1))
                elif dirn == '+x': o, d = Vector((9 * sg, b, a)), Vector((-sg, 0, 0))
                else: o, d = Vector((a * sg, 9, b)), Vector((0, -1, 0))
                loc, n, _, _ = bvh.ray_cast(o, d)
                if loc is None: ok = False; break
                if n.dot(d) > 0: n = -n
                grid[i, j] = bm.verts.new(loc + n * off)
            if not ok: break
        if not ok: bm.free(); print('decal sin superficie', mat, quad); continue
        for j in range(nv):
            for i in range(nu):
                bm.faces.new((grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces:
            if f.normal.dot(-d) < 0: f.normal_flip()
        ob = K.obj_from_bm(bm, mat, [('SOLIDIFY', dict(thickness=thick, offset=-1.0, use_even_offset=True))])
        ob.data.auto_smooth_angle = math.radians(35)

def blk(c, sz, mat, pre=(0, 0, 0), rx=0.0, ry=0.0, bev=0.0, mirror=False, seg=2):
    """Bloque de tamaño sz centrado en pre, girado (rx sobre X, ry sobre Y) y llevado a c."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=sz, verts=bm.verts)
    bmesh.ops.translate(bm, vec=pre, verts=bm.verts)
    if rx: bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(rx, 3, 'X'), verts=bm.verts)
    if ry: bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(ry, 3, 'Y'), verts=bm.verts)
    if mirror: bmesh.ops.scale(bm, vec=(-1, 1, 1), verts=bm.verts); bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bmesh.ops.translate(bm, vec=c, verts=bm.verts)
    return K.obj_from_bm(bm, mat, [K.bevel(bev, seg, 40)] if bev else [])

def axle_lathe(prof, mat, ctr, side, seg=36):
    """Torno alrededor del eje X. prof: [(r, a)], a hacia afuera del auto."""
    bm = bmesh.new(); vs = [bm.verts.new((r, a, 0)) for r, a in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 1, 0), angle=2 * math.pi, steps=seg, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(-math.pi / 2, 3, 'Z'), verts=bm.verts)
    if side < 0: bmesh.ops.scale(bm, vec=(-1, 1, 1), verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.translate(bm, vec=ctr, verts=bm.verts)
    return K.obj_from_bm(bm, mat)

def wheel(x, z, c, side):
    R, tw, Rr = c['R'], c.get('tw', 0.215), c['R'] * c.get('rimK', 0.66)
    aw = tw / 2; ctr = (x, R, z); rim = c.get('rim', 'cromo|#c4c8cc')
    axle_lathe([(Rr + 0.004, aw - 0.012), (R - 0.04, aw + 0.004), (R - 0.012, aw - 0.014), (R, aw - 0.05), (R, -aw + 0.05), (R - 0.012, -aw + 0.014), (R - 0.04, -aw), (Rr + 0.004, -aw + 0.01)],
               'hule|#1d1d1e', ctr, side, seg=30)
    axle_lathe([(Rr - 0.004, -aw + 0.02), (Rr - 0.004, aw - 0.03), (Rr + 0.006, aw - 0.012), (Rr - 0.018, aw - 0.004), (Rr - 0.024, aw - 0.03)], rim, ctr, side, seg=30)   # barril y ceja del rin
    axle_lathe([(0, aw - 0.075), (Rr - 0.02, aw - 0.075)], 'negro|#18191b', ctr, side, seg=16)                                                     # fondo oscuro tras los rayos
    axle_lathe([(0, aw + 0.006), (0.045, aw + 0.004), (0.07, aw - 0.012), (0.075, aw - 0.03)], rim, ctr, side, seg=16)                             # maza
    n = c.get('spokes', 5)
    for k in range(n):
        th = 2 * math.pi * k / n
        for dd in ((-0.012, 0.0), (0.012, 0.0)) if c.get('twin') else ((0.0, 0.0),):
            ob = blk((0, 0, 0), (0.028, Rr - 0.07, c.get('sw', 0.05)), rim, pre=(0, 0.035 + (Rr - 0.07) / 2, dd[0] * 3), bev=0.008, seg=1)
            ob.rotation_euler = (th, 0, 0)
            ob.location = (x + side * (aw - 0.03), R, z)
    # disco y caliper de freno detrás del rin
    axle_lathe([(0.06, aw - 0.1), (R * 0.52, aw - 0.1)], 'cromo|#6f7276', ctr, side, seg=16)

def car(c):
    bvh, P = body(c)
    hw, L2 = c['hw'], c['L'] / 2
    for z in (c['zf'], c['zr']):
        for s in (1, -1): wheel(s * (hw - 0.1325), z, c, s)
    Bz = P['B']
    # frente: faros, parrilla, toma inferior, placa
    fy, fh = c['hl']
    decal(bvh, '+z', [(hw * 0.46, fy), (hw * 0.86, fy + c.get('hlS', 0.03)), (hw * 0.84, fy + fh), (hw * 0.4, fy + fh * 0.88)], 'cromo|#dfe3e7', off=0.005, nu=16, nv=4, sym=True)
    decal(bvh, '+z', [(hw * 0.5, fy + fh * 0.62), (hw * 0.82, fy + fh * 0.68 + c.get('hlS', 0.03)), (hw * 0.81, fy + fh * 0.82), (hw * 0.47, fy + fh * 0.75)], 'luz|#f2f6ff', off=0.009, thick=0.004, nu=16, nv=2, sym=True)
    gy, gh, gw = c['grille']
    decal(bvh, '+z', [(-gw, gy), (gw, gy), (gw * 0.92, gy + gh), (-gw * 0.92, gy + gh)], c.get('gmat', 'negro|#0d0e0f'), off=0.005, nu=8)
    for k in range(c.get('gbars', 3)):
        yy = gy + gh * (k + 1) / (c.get('gbars', 3) + 1)
        decal(bvh, '+z', [(-gw * 0.9, yy - 0.006), (gw * 0.9, yy - 0.006), (gw * 0.9, yy + 0.006), (-gw * 0.9, yy + 0.006)], c.get('gbar', 'cromo|#b9bdc1'), off=0.009, thick=0.004, nu=8, nv=1)
    iy = c['intake']
    decal(bvh, '+z', [(-hw * 0.55, iy), (hw * 0.55, iy), (hw * 0.6, iy + 0.1), (-hw * 0.6, iy + 0.1)], CLAD, off=0.005, nu=24, nv=2)
    decal(bvh, '+z', [(-0.26, iy + 0.12), (0.26, iy + 0.12), (0.26, iy + 0.23), (-0.26, iy + 0.23)], 'liso|#f1f1ee', off=0.008, nu=6, nv=2)
    # atrás: calaveras, placa, defensa
    ty, th = c['tl']
    decal(bvh, '-z', [(hw * 0.5, ty), (hw * 0.93, ty), (hw * 0.92, ty + th), (hw * 0.56, ty + th)], 'negro|#86101a', off=0.005, nu=12, nv=4, sym=True)
    decal(bvh, '-z', [(hw * 0.6, ty + th * 0.35), (hw * 0.88, ty + th * 0.35), (hw * 0.88, ty + th * 0.55), (hw * 0.6, ty + th * 0.55)], 'luz|#ff4a3d', off=0.009, thick=0.003, nu=12, nv=2, sym=True)
    py = c['plateR']
    decal(bvh, '-z', [(-0.26, py), (0.26, py), (0.26, py + 0.12), (-0.26, py + 0.12)], 'liso|#f1f1ee', off=0.008, nu=6, nv=2)
    decal(bvh, '-z', [(-hw * 0.8, c['bumpR']), (hw * 0.8, c['bumpR']), (hw * 0.82, c['bumpR'] + 0.07), (-hw * 0.82, c['bumpR'] + 0.07)], CLAD, off=0.005, nu=24, nv=2)
    if c.get('reflector'):
        decal(bvh, '-z', [(hw * 0.55, c['bumpR'] + 0.02), (hw * 0.75, c['bumpR'] + 0.02), (hw * 0.75, c['bumpR'] + 0.05), (hw * 0.55, c['bumpR'] + 0.05)], 'negro|#7a0f16', off=0.007, thick=0.003, sym=True)
    # costados: juntas de puertas y manijas
    for zd in c['doors']:
        zb = zd; y0, y1 = P['bot'](zb) + 0.06, Bz(zb) - 0.005
        decal(bvh, '+x', [(zb - 0.0025, y0), (zb + 0.0025, y0), (zb + 0.0025, y1), (zb - 0.0025, y1)], 'negro|#0c0c0d', off=0.0012, thick=0.002, nu=1, nv=10, sym=True)
    for zh in c['handles']:
        y = Bz(zh) - 0.085
        decal(bvh, '+x', [(zh - 0.085, y - 0.012), (zh + 0.085, y - 0.012), (zh + 0.085, y + 0.012), (zh - 0.085, y + 0.012)], c.get('hmat', PAINT), off=0.009, thick=0.01, nu=4, nv=1, sym=True)
        decal(bvh, '+x', [(zh - 0.07, y - 0.022), (zh + 0.07, y - 0.022), (zh + 0.07, y + 0.022), (zh - 0.07, y + 0.022)], 'negro|#101112', off=0.002, thick=0.003, nu=4, nv=1, sym=True)
    # cromo o negro bajo la ventana lateral
    if c.get('beltTrim'):
        z0, z1 = c['side'][0]
        decal(bvh, '+x', [(z0 + 0.02, Bz(z0) - 0.01), (z1 - 0.02, Bz(z1) - 0.01), (z1 - 0.02, Bz(z1) + 0.006), (z0 + 0.02, Bz(z0) + 0.006)], c['beltTrim'], off=0.003, thick=0.004, nu=14, nv=1, sym=True)
    # espejos
    zm = c['mirror']; ym = Bz(zm) + 0.07; xm = P['W'](zm) * 0.955 + 0.075
    for s in (1, -1):
        blk((s * xm, ym, zm), (0.15, 0.11, 0.2), PAINT, bev=0.035)
        blk((s * (xm - 0.07), ym - 0.035, zm + 0.02), (0.07, 0.04, 0.09), 'negro|#0d0e0f', bev=0.01)
        blk((s * (xm + 0.002), ym, zm - 0.1), (0.13, 0.085, 0.01), 'cromo|#9fb3c2', bev=0.003)
    # barras de techo
    if c.get('rails'):
        r0, r1 = c['rails']
        for s in (1, -1):
            xr = (P['W'](0) - c['tmb']) * 0.8
            decal(bvh, '+y', [(xr - 0.022, r0), (xr + 0.022, r0), (xr + 0.022, r1), (xr - 0.022, r1)], c.get('railMat', 'negro|#141516'), off=0.03, thick=0.03, nu=1, nv=24, sym=False) if s > 0 else \
            decal(bvh, '+y', [(-xr - 0.022, r0), (-xr + 0.022, r0), (-xr + 0.022, r1), (-xr - 0.022, r1)], c.get('railMat', 'negro|#141516'), off=0.03, thick=0.03, nu=1, nv=14)
    # aleta de tiburón / antena
    blk((0, P['T'](c.get('ant', -0.9)) + 0.035, c.get('ant', -0.9)), (0.05, 0.06, 0.16), 'negro|#101112', bev=0.022)
    if c.get('bedRails'):
        z0, z1 = c['bedZ'][0]
        for s in (1, -1):
            blk((s * (hw - 0.07), P['T'](-1.2) + 0.012, (z0 + z1) / 2), (0.06, 0.03, z1 - z0 - 0.06), CLAD, bev=0.01)

CARS = {
    'autoSedan': dict(L=4.32, hw=0.885, R=0.322, zf=1.33, zr=-1.32, rf=0.36, rr=0.3, tmb=0.175, crown=0.03,
        bot=[(-2.16, .38), (-1.98, .25), (-1.72, .175), (1.75, .175), (2.0, .26), (2.16, .36)],
        belt=[(-2.16, .74), (-2.06, .88), (-1.85, .955), (-1.0, .95), (0, .925), (1.0, .895), (1.75, .83), (2.04, .73), (2.16, .6)],
        top=[(-2.16, .76), (-2.09, .93), (-1.92, 1.0), (-1.4, 1.035), (-0.52, 1.405), (-0.1, 1.44), (0.3, 1.43), (1.05, 1.0), (1.7, .885), (2.04, .78), (2.16, .63)],
        side=[(-1.18, 0.93)], pil=[(-0.17, -0.07)], glassTop=[(-1.33, -0.57), (0.36, 1.0)],
        hl=(0.7, 0.1), hlS=0.03, grille=(0.46, 0.16, 0.36), gbars=2, intake=0.24, tl=(0.82, 0.1), plateR=0.6, bumpR=0.3,
        doors=[0.96, -0.12, -1.13], handles=[0.18, -0.55], mirror=0.9, beltTrim='cromo|#c7cbcf', rim='cromo|#c6cacf', spokes=5, twin=True, ant=-0.95, reflector=True),
    'autoHatch': dict(L=3.98, hw=0.865, R=0.312, zf=1.27, zr=-1.24, rf=0.34, rr=0.22, tmb=0.165, crown=0.025,
        bot=[(-1.99, .38), (-1.82, .24), (-1.58, .168), (1.6, .168), (1.85, .25), (1.99, .34)],
        belt=[(-1.99, .74), (-1.92, .9), (-1.65, .985), (-0.5, .95), (0.5, .91), (1.6, .8), (1.88, .7), (1.99, .56)],
        top=[(-1.99, .76), (-1.97, .98), (-1.9, 1.15), (-1.74, 1.34), (-1.46, 1.445), (-0.6, 1.47), (0.25, 1.46), (1.02, 1.0), (1.6, .875), (1.88, .76), (1.99, .6)],
        side=[(-1.56, 0.92)], pil=[(-0.32, -0.22), (-1.3, -1.2)], glassTop=[(-1.88, -1.5), (0.3, 0.96)],
        hl=(0.68, 0.09), hlS=0.04, grille=(0.45, 0.12, 0.32), gbars=1, intake=0.22, tl=(0.92, 0.14), plateR=0.62, bumpR=0.3,
        doors=[0.92, -0.27, -1.2], handles=[0.12, -0.72], mirror=0.86, rim='cromo|#2c2e31', spokes=10, sw=0.032, ant=-1.4, gmat='negro|#111214'),
    'autoSuv': dict(L=4.34, hw=0.915, R=0.355, zf=1.33, zr=-1.31, rf=0.36, rr=0.22, tmb=0.16, crown=0.03, gap=0.06, clad=4, archK=1.0,
        bot=[(-2.17, .44), (-1.96, .31), (-1.7, .225), (1.75, .225), (2.0, .32), (2.17, .44)],
        belt=[(-2.17, .86), (-2.1, 1.0), (-1.9, 1.07), (-0.5, 1.035), (0.6, 1.0), (1.6, .955), (2.0, .87), (2.17, .74)],
        top=[(-2.17, .88), (-2.145, 1.12), (-2.09, 1.4), (-1.98, 1.6), (-1.75, 1.665), (0, 1.685), (0.5, 1.665), (1.25, 1.12), (1.8, 1.03), (2.04, .95), (2.17, .78)],
        side=[(-1.92, 1.16)], pil=[(-0.2, -0.1), (-1.42, -1.3)], glassTop=[(-2.11, -1.79), (0.56, 1.2)],
        hl=(0.84, 0.09), hlS=0.02, grille=(0.5, 0.22, 0.4), gbars=3, intake=0.28, tl=(1.02, 0.12), plateR=0.66, bumpR=0.36,
        doors=[1.12, -0.15, -1.36], handles=[0.3, -0.7], mirror=1.1, rails=(-1.7, 0.3), rim='cromo|#bfc3c7', spokes=6, ant=-1.6, reflector=True),
    'autoPickup': dict(L=4.34, hw=0.905, R=0.35, zf=1.4, zr=-1.36, rf=0.32, rr=0.1, tmb=0.15, crown=0.022, gap=0.06, clad=3, ns=100,
        bot=[(-2.17, .48), (-2.05, .34), (-1.75, .225), (1.78, .225), (2.02, .32), (2.17, .44)],
        belt=[(-2.17, .99), (-2.1, 1.03), (-0.7, 1.045), (0, 1.025), (1.0, 1.0), (1.78, .96), (2.04, .88), (2.17, .74)],
        top=[(-2.17, 1.0), (-2.11, 1.065), (-0.68, 1.07), (-0.62, 1.4), (-0.56, 1.66), (-0.45, 1.69), (0.45, 1.7), (1.18, 1.12), (1.82, 1.03), (2.06, .93), (2.17, .78)],
        side=[(-0.5, 1.12)], pil=[(0.24, 0.34)], glassTop=[(-0.6, -0.54), (0.5, 1.14)], bedZ=[(-2.1, -0.66)], bed='plastico|#161718', bedRails=True,
        hl=(0.82, 0.1), hlS=0.0, grille=(0.48, 0.26, 0.46), gbars=4, gbar='cromo|#c9cdd1', intake=0.26, tl=(0.72, 0.22), plateR=0.6, bumpR=0.4,
        doors=[1.16, 0.3, -0.52], handles=[0.62, -0.18], mirror=1.12, rim='cromo|#cfd3d7', spokes=6, twin=True, ant=-0.3, hmat='cromo|#c9cdd1'),
}

def soften_ao(ob):
    """La sombra horneada por vértice deja manchas en la pintura junto a faros y calaveras (vértices grandes
    junto a piezas pequeñas). En la pintura se usa una sombra suave por altura, salvo dentro de los arcos."""
    me = ob.data; ao = me.color_attributes['ao'].data
    paint = {i for i, s in enumerate(ob.material_slots) if s.material.name.startswith('pintura')}
    for p in me.polygons:
        if p.material_index not in paint: continue
        for li in p.loop_indices:
            y = me.vertices[me.loops[li].vertex_index].co.y
            t = max(0.0, min(1.0, (y - 0.3) / 0.6)); soft = 0.8 + 0.2 * t * t * (3 - 2 * t)
            a = ao[li].color[0]; v = max(a, soft) if y > 0.42 else max(a, soft - 0.1)
            ao[li].color = (v, v, v, 1.0)

if __name__ == '__main__':
    K.reset()
    only = sys.argv[sys.argv.index('--') + 2:] if '--' in sys.argv else []
    done = []
    for name, c in CARS.items():
        if only and name not in only: continue
        K.BUDGET[name] = int(os.environ.get("CARB", 14000))
        car(c); ob = K.finish(name); soften_ao(ob); done.append((name, ob))
    K.export(done, OUT)

"""GR GROUP · convierte un auto descargado (.glb o .gltf) al formato ligero de los recorridos 3D (GRK1).

  blender -b --factory-startup -P tools/blender/autosreales.py -- autoSuv modelo.glb salida.bin [triángulos]

Qué hace: lee el modelo sin ejecutar nada de lo que trae, lo pone de frente a +Z, sobre el piso, centrado y a su medida real;
reparte cada triángulo en pintura (la que cambia de color), vidrio, plástico, cromo, llanta o luz con las reglas de RECETAS;
quita placas, textos y todo lo que no se ve desde afuera (los vidrios quedan oscuros), aligera, calcula sombras de contacto y escribe el .bin.
Para un auto nuevo: agrega su receta (medida real, hacia dónde mira y qué material es cada cosa) y corre lo de arriba."""
import bpy, bmesh, sys, os, json, struct, math, random
import numpy as np
from multiprocessing import get_context
from mathutils import Vector
from mathutils.bvhtree import BVHTree

# ---------- lectura de glTF ----------
def lee(f):
    b = open(f, 'rb').read(); d = os.path.dirname(f)
    if b[:4] == b'glTF':
        n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bufs = [b[28 + n:]]
    else:
        j = json.loads(b); bufs = [open(os.path.join(d, os.path.basename(x['uri'])), 'rb').read() for x in j['buffers']]
    NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}; DT = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); nc = NC[a['type']]; dt = np.dtype(DT[a['componentType']]); st = v.get('byteStride') or nc * dt.itemsize
        B = bufs[v['buffer']]
        if st == nc * dt.itemsize: return np.frombuffer(B, dt, a['count'] * nc, o).reshape(-1, nc)
        return np.ndarray((a['count'], nc), dt, B, o, (st, dt.itemsize)).copy()
    def mat(n):
        if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
        x, y, z, w = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1]); M = np.eye(4)
        M[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(s)
        M[:3, 3] = n.get('translation', [0, 0, 0]); return M
    P = []; N = []; U = []; T = []; MT = []; OB = []; names = []; base = 0
    def anda(i, M):
        nonlocal base, MT, OB
        n = j['nodes'][i]; M = M @ mat(n)
        if 'mesh' in n:
            names.append(n.get('name') or j['meshes'][n['mesh']].get('name', ''))
            for p in j['meshes'][n['mesh']]['primitives']:
                A = p['attributes']; v = acc(A['POSITION']).astype(float); nn = acc(A['NORMAL']).astype(float) if 'NORMAL' in A else np.zeros_like(v)
                u = acc(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else np.zeros((len(v), 2)); I = acc(p['indices']).astype(np.int64).reshape(-1, 3)
                R = M[:3, :3]; P.append(v @ R.T + M[:3, 3]); q = nn @ np.linalg.inv(R); N.append(q / np.maximum(1e-9, np.linalg.norm(q, axis=1))[:, None]); U.append(u)
                T.append((I[:, ::-1] if np.linalg.det(R) < 0 else I) + base); MT += [p.get('material', 0)] * len(I); OB += [len(names) - 1] * len(I); base += len(v)
        for c in n.get('children', []): anda(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: anda(r, np.eye(4))
    def imagen(i):
        im = j['images'][i]
        if 'uri' in im: raw = open(os.path.join(d, 'textures', os.path.basename(im['uri'])), 'rb').read()
        else: v = j['bufferViews'][im['bufferView']]; raw = bufs[v['buffer']][v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        t = os.path.join(bpy.app.tempdir, f'im{i}'); open(t, 'wb').write(raw); x = bpy.data.images.load(t); w, h = x.size; x.alpha_mode = 'CHANNEL_PACKED'
        a = np.empty(w * h * 4, np.float32); x.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1]; bpy.data.images.remove(x)
        while a.shape[0] > 512 and a.shape[0] % 2 == 0: a = (a[::2] + a[1::2]) / 2
        while a.shape[1] > 512 and a.shape[1] % 2 == 0: a = (a[:, ::2] + a[:, 1::2]) / 2
        return a
    cache = {}
    def tex(t):
        if t is None: return None
        i = j['textures'][t['index']].get('source', 0)
        if i not in cache: cache[i] = imagen(i)
        return cache[i]
    s = lambda x: x * 12.92 if x < .0031308 else 1.055 * x ** (1 / 2.4) - .055
    mats = []
    for m in j['materials']:
        p = m.get('pbrMetallicRoughness', {}); c = p.get('baseColorFactor', [1, 1, 1, 1])
        mats.append({'n': m.get('name', ''), 'c': [s(x) for x in c[:3]] + [c[3]], 'T': tex(p.get('baseColorTexture')), 'MR': tex(p.get('metallicRoughnessTexture')), 'M': p.get('metallicFactor', 1), 'R': p.get('roughnessFactor', 1)})
    return np.concatenate(P), np.concatenate(N), np.concatenate(U), np.concatenate(T), np.array(MT), np.array(OB), names, mats

def muestra(a, uv):
    u = uv % 1; return a[np.minimum((u[:, 1] * a.shape[0]).astype(int), a.shape[0] - 1), np.minimum((u[:, 0] * a.shape[1]).astype(int), a.shape[1] - 1)]
def color(m, uv):
    c = np.tile(np.array(m['c'], float), (len(uv), 1))
    return c * muestra(m['T'], uv) if m['T'] is not None else c

# ---------- recetas ----------
PINT, VID, NEG, PLA, HULE, CROMO, LUZ, FIJO, TEX = 'pintura', 'vidrio', 'negro', 'plastico', 'hule', 'cromo', 'luz', 'fijo', 'foto'
K = {PINT: -1, VID: -3, NEG: -3, PLA: -4, HULE: -5, CROMO: -2, LUZ: 9, FIJO: 0, TEX: -3}
lum = lambda c: .3 * c[..., 0] + .59 * c[..., 1] + .11 * c[..., 2]
# cada regla recibe los triángulos del material (centro, color, metal, aspereza, nombre del objeto) y devuelve [(máscara, clase, color o None)]
def mazda(m, i, S):
    c, L, x, y, z = S['c'], lum(S['c']), S['x'], S['y'], S['z']
    if i == 3: return [(L > -1, PINT, None)]
    if i == 4: return []                                                       # placa
    rj = (c[:, 0] > .4) & (c[:, 2] < .15) & (c[:, 1] < .1); am = (c[:, 0] > .4) & (c[:, 2] < .15) & ~rj
    if i == 1: return [(L < .1, VID, '#07090b'), (rj, NEG, '#86101a'), (am & (z < 0), NEG, '#86101a'), (am, NEG, '#b9803a')]
    if i == 2: return [(am & (z < 0), NEG, '#86101a')]
    w = S['r'] < .385; os = L < .22; tir = w & (L < .45) & (S['M'] > .55) & (S['r'] > .235)
    return [(S['a'] < .3, NEG, '#0b0c0e'), (tir, HULE, '#1d1d1e'), (w & os, NEG, '#0d0e0f'), (w & (L > .8), CROMO, '#c6cacf'), (w, CROMO, '#a4a8ad'),
            (os & (S['R'] > .5), PLA, '#1b1c1e'), (os, NEG, '#0c0d0e'), (L > .8, CROMO, '#dfe3e7'), (L >= .22, CROMO, '#9a9ea3')]
def sentra(m, i, S):
    n, a, L = m['n'], S['o'], lum(S['c']); t = L > -9
    if any(q in a for q in ('polySurface973_Material', 'text_houbeixiang')): return []          # placas
    if any(q in a for q in ('epower', 'e_power', 'ep3', 'ep4', 'e_n2', 'e_num', '300n')) or 'polySurface966' in a: return []   # letreros de otra versión
    if n == 'orange14': return [(t, PINT, None)]
    if n == 'phong1': return [(t, PINT, None)] if 'cheding' in a or 'houshijing' in a else [(t, NEG, '#0b0c0e')]   # techo y espejos, del color del auto
    if n == 'car_window': return [] if a.startswith(('front_glass', 'glass_v')) else [(t, VID, '#07090b')]
    if n == 'tire': return [(t, HULE, '#1d1d1e')]
    if n == 'light_texmat': return [(t, TEX, None)]
    if n == 'jingping_black': return [(t, PINT, None)]
    if n in ('silver', 'sliver2'): return [(t, CROMO, '#c6cacf' if S['w'] else '#dfe3e7')]
    if n == 'Material_2036': return [(t, CROMO, '#d5d9dd')]
    if n == 'inner_tex': return [(t & S['w1'], CROMO, '#8d9196'), (t, PLA, '#141516')]
    if n in ('blackplasic_ref2', 'black_matte'): return [(t, PLA, '#1b1c1e')]
    if n == 'golden' or n == 'Material_2282': return []
    return [(t, NEG, '#0c0d0e')]
def sienna(m, i, S):
    c, L = S['c'], lum(S['c']); t = L > -9
    if i <= 7: return [(t, PINT, None)]
    if i in (13, 8): return []                                                 # placa
    atr = S['z'] < -2; letras = atr & (S['y'] < 1.02) & (S['y'] > .85) & (np.abs(S['x']) < .72) & (np.abs(S['x']) > .13)
    if i in (12, 14, 15, 33, 34, 26, 27) and atr.any() and (letras | (atr & (S['y'] < .8) & (S['y'] > .45))).mean() > 0: t = t & ~letras & ~((i in (12, 15, 33, 34)) & atr & (S['y'] < .8))   # letreros de atrás
    if i in (14, 15): return [(t & (S['y'] > 1.4), VID, '#07090b'), (t & atr & (c[:, 0] > c[:, 2] * 1.8) & (c[:, 0] > .05), NEG, '#86101a'), (t & atr, NEG, '#1a0c0e')]   # el quemacocos viene en la 15
    if i in (49, 50, 51): return [(~((S['y'] < 1.16) & (np.abs(S['z']) > 1.9)), VID, '#07090b')]   # sin la mica de los faros, para que se vean
    if i in (10, 11, 12): return [(t, TEX, None)]
    if 52 <= i <= 67 or i == 9:
        return [(t & (L < .2) & (S['r'] > .235), HULE, '#1d1d1e'), (L < .1, NEG, '#0d0e0f'), (t, CROMO, '#8d9196')]
    if L.mean() > .3: return [(t, CROMO, '#c6cacf')]
    if L.mean() > .08: return [(t, PLA, '#1b1c1e')]
    return [(t, NEG, '#0c0d0e')]
def raptor(m, i, S):
    n = m['n'].split('.')[0]; c, L = S['c'], lum(S['c']); t = L > -9
    if n in ('Coban_tex', 'MAATE_WhelenDominator', 'magnetic_mic', 'console', 'genesis', 'symbols', 'symbol3', 'keyhole', 'stitch', 'pedals', '665', 'for_badge', 'goma', 'leathers', 'carpet'): return []
    if 'PAINT_1' in n: return [(t, PINT, None)]
    if n == 'glass': return [] if S['o'] == 'Object_384' else [(t, VID, '#07090b')]
    if n.startswith('vehicle_generic_tyrewallblack') and 'PAINT_2' not in n: return [(t & (S['r'] > .27), HULE, '#1d1d1e'), (t, CROMO, '#6d7075')]
    if n in ('vehiclelights', 'lasluces', 'vehiclelights128', 'deng'): return [(t, TEX, None)]
    if n == 'red': return []
    if n in ('crome', 'chrome'): return [(t, CROMO, '#2c2e31')]
    if n == 'vehicle_generic_smallspecmap': return [(t, CROMO, '#c6cacf')]
    if n in ('b55', 'teker', 'dinghyblack', '11BLACK', 'leathersw', 'undercarriage', 'Matte_Black', 'vehicle_generic_detail2'): return [(t, PLA, '#1b1c1e')]
    return [(t, NEG, '#0c0d0e')]
RECETAS = {   # largo real en metros, giro (el frente queda en +Z), regla, centro de las ruedas (se calcula) y triángulos finales
    'autoSuv': dict(regla=mazda, largo=4.55, giro=0, tris=22000),
    'autoSedan': dict(regla=sentra, largo=4.64, giro=0, mica=True, tris=22000),
    'autoHatch': dict(regla=sienna, largo=5.17, giro=180, tris=22000),
    'autoPickup': dict(regla=raptor, largo=5.89, giro=180, tris=22000, rin=.235, fondo=[((-.71, .871, -2.68), (0, 0, 1.68), (1.42, 0, 0)), ((-.71, .86, -1.035), (0, .5, 0), (1.42, 0, 0))], dirige=('Object_42', 'Object_47', 'Object_49', 'Object_328'),
        fuera=lambda P: ((P[:, 2] < -3.12) & (np.abs(P[:, 0]) < .16) & (P[:, 1] < .62)) | ((np.abs(P[:, 0]) > .72) & (P[:, 2] > 1.255) & (P[:, 1] > 1.52)))   # tirón y antena,
}
RUEDAS = {'autoSuv': (.365, .80), 'autoSedan': (.352, .84), 'autoHatch': (.367, .87), 'autoPickup': (.477, .91)}   # radio de la llanta, |x|

# ---------- rayos en paralelo ----------
G = {}
def esfera(n):
    a = np.arange(n) + .5; y = 1 - 2 * a / n; r = np.sqrt(1 - y * y); t = math.pi * (1 + 5 ** .5) * a; return np.stack([np.cos(t) * r, y, np.sin(t) * r], 1)
def _ve(rng):
    P, T, F, bv, D = G['P'], G['T'], G['F'], G['bv'], G['D']; out = []
    W = [(1/3, 1/3, 1/3), (.7, .15, .15), (.15, .7, .15), (.15, .15, .7)]
    for k in range(*rng):
        a, b, c = P[T[k]]; n = Vector(F[k]); s = [0, 0]
        for q, w in enumerate(W):
            if q and sum(s): break
            p = Vector(a * w[0] + b * w[1] + c * w[2])
            for d in D:
                e = d.dot(n)
                if abs(e) < .05: continue
                if bv.ray_cast(p + n * (.0006 if e > 0 else -.0006) + d * .0002, d)[0] is None: s[0 if e > 0 else 1] += 1
        out.append(s)
    return out
def _ao(rng):
    P, N, bv, D = G['P'], G['N'], G['bv'], G['D']; out = []
    for k in range(*rng):
        p, n = Vector(P[k]), Vector(N[k]); p = p + n * .006; s = h = 0
        for d in D:
            w = d.dot(n)
            if w <= .05: continue
            s += w; R = .7; q = bv.ray_cast(p, d, R)[3]
            if d.y < 0: f = p.y / -d.y; q = min(q, f) if q is not None else (f if f < R else None)
            h += w * (1 if q is None else min(1, max(0, q) / R) ** .8)
        out.append(h / max(s, 1e-6))
    return out
def paralelo(fn, n):
    st = max(1, n // 64); r = [(a, min(n, a + st)) for a in range(0, n, st)]
    with get_context('fork').Pool(4) as p: return [x for q in p.map(fn, r, 1) for x in q]

def main(nombre, src, out, budget=None):
    R = RECETAS[nombre]; P, N, U, T, MT, OB, names, mats = lee(src)
    if R['giro']: P = P * [-1, 1, -1]; N = N * [-1, 1, -1]
    if 'fuera' in R: ok = ~R['fuera'](P[T].mean(1)); T, MT, OB = T[ok], MT[ok], OB[ok]
    rad, wx = RUEDAS[nombre]
    # reglas con medidas provisionales: el piso es lo más bajo; las ruedas se buscan por las llantas
    uso = np.unique(T); lo, hi = P[uso].min(0), P[uso].max(0); s = R['largo'] / (hi[2] - lo[2]); s = 1 if abs(s - 1) < .012 else s
    P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s; print('escala', round(s, 4), 'medidas', ((hi - lo) * s).round(3))
    Q = P[uso]; bj = [Q[Q[:, 2] * sg > .5] for sg in (1, -1)]; bj = [q[q[:, 1].argmin()] for q in bj]   # si viene inclinado, se asienta en las cuatro ruedas
    P = P.copy(); P[:, 1] -= bj[1][1] + (P[:, 2] - bj[1][2]) * (bj[0][1] - bj[1][1]) / (bj[0][2] - bj[1][2]); print('asiento', round(bj[0][1], 3), round(bj[1][1], 3))
    if 'dirige' in R:   # ruedas de adelante giradas: se enderezan
        fr = np.isin(OB, [k for k, o in enumerate(names) if o in R['dirige']]); N = N.copy()
        for sg in (1, -1):
            v = np.unique(T[fr & (P[T].mean(1)[:, 0] * sg > 0)]); q = P[v]; c0 = (q.min(0) + q.max(0)) / 2
            an = min(np.radians(np.arange(-45, 45.1, .5)), key=lambda a: np.ptp(np.cos(a) * (q[:, 0] - c0[0]) + np.sin(a) * (q[:, 2] - c0[2]))); co, si = np.cos(an), np.sin(an); M = np.array([[co, 0, si], [0, 1, 0], [-si, 0, co]])
            P[v] = (q - c0) @ M.T + c0; N[v] = N[v] @ M.T; print('endereza', sg, round(np.degrees(an), 1), np.ptp(P[v], axis=0).round(3), (P[v].min(0) + P[v].max(0)).round(3) / 2)
    C = P[T].mean(1); F = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ar = np.linalg.norm(F, axis=1); ok = ar > 1e-12; T, MT, OB, C, F, ar = T[ok], MT[ok], OB[ok], C[ok], F[ok], ar[ok]; F /= ar[:, None]
    ej = []
    for sg in (1, -1):   # centro de cada eje: lo que toca el piso
        q = (P[uso][:, 1] < .012) & (P[uso][:, 2] * sg > .5); zz = P[uso][q][:, 2]; ej.append((zz.min() + zz.max()) / 2)
    print('ejes', np.round(ej, 3)); rr = np.minimum(*[np.hypot(C[:, 1] - rad, C[:, 2] - e) for e in ej]); rr[np.abs(C[:, 0]) < wx * .74] = 9
    uv = U[T].mean(1); sl = np.full(len(T), -1); slots = []; sid = {}
    def slot(cl, col, mt=None):
        k = (cl, col, mt if cl == TEX else None)
        if k not in sid: sid[k] = len(slots); slots.append(k)
        return sid[k]
    for i, m in enumerate(mats):
        for o in np.unique(OB[MT == i]):
            q = np.where((MT == i) & (OB == o))[0]; c = color(m, uv[q]); mr = muestra(m['MR'], uv[q]) if m['MR'] is not None else np.ones((len(q), 4))
            S = dict(c=c[:, :3], a=c[:, 3], M=mr[:, 2] * m['M'], R=mr[:, 1] * m['R'], x=C[q, 0], y=C[q, 1], z=C[q, 2], r=rr[q], w1=rr[q] < rad, w=(rr[q] < rad).mean() > .5, o=names[o])
            libre = np.ones(len(q), bool)
            for ms, cl, col in R['regla'](m, i, S):
                e = ms & libre; libre &= ~e
                if e.any(): sl[q[e]] = slot(cl, col, i)
    k = sl >= 0; T, MT, C, F, sl = T[k], MT[k], C[k], F[k], sl[k]; print('con regla', len(T))
    # qué se ve desde afuera
    G.update(P=P, T=T, F=F, bv=BVHTree.FromPolygons([tuple(p) for p in P], [tuple(int(a) for a in t) for t in T]), D=[Vector(d) for d in esfera(110) if d[1] > -.12])
    ca = os.environ.get('AUTOS_CACHE'); ca = ca and os.path.join(ca, nombre + '.npy')   # para probar cupos sin volver a lanzar los rayos
    v = np.load(ca) if ca and os.path.exists(ca) else np.array(paralelo(_ve, len(T))); assert len(v) == len(T)
    if ca: np.save(ca, v)
    ve = v.sum(1) > 0; vol = (v[:, 1] > v[:, 0])
    vi = np.array([z[0] == VID for z in slots])[sl]; vol[vi] = ((F[vi] * (C[vi] * [1, 1, .35] - [0, .9, 0])).sum(1) < 0)   # los vidrios siempre miran hacia afuera
    T = T.copy(); T[vol] = T[vol][:, ::-1]; print('visibles', ve.sum(), 'volteados', (vol & ve).sum())
    T, sl = T[ve], sl[ve]
    # el hule se tornea de nuevo con las medidas del original: el dibujo de la llanta pesa mucho y aligerado se ve roto
    hu = np.array([slots[z][0] == HULE for z in range(len(slots))])[sl]; ruedas = []
    for sg in (1, -1):
        for e in ej:
            q = hu & (P[T].mean(1)[:, 0] * sg > 0) & (np.abs(P[T].mean(1)[:, 2] - e) < rad * 1.3); vx_ = P[T[q]].mean(1); rv = np.hypot(vx_[:, 1] - rad, vx_[:, 2] - e); ax = np.abs(vx_[:, 0])
            x1 = np.percentile(ax, 99.5); x0 = max(np.percentile(ax, 2), x1 - .27); re = min(rad, np.percentile(rv, 99) + .004); ri = R.get('rin', .255); ruedas.append((sg, e, x0, x1, re, ri))
    print('ruedas', [[round(float(a), 3) for a in r] for r in ruedas]); T, sl = T[~hu], sl[~hu]
    # normales originales, por cara, para no perder lo liso de la lámina
    Fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); Fn /= np.maximum(1e-12, np.linalg.norm(Fn, axis=1))[:, None]
    NC = N[T]; NC = NC * np.where((NC * Fn[:, None]).sum(2) < 0, -1, 1)[:, :, None]
    # grupos para aligerar: cada pieza conserva sus orillas
    fam = {PINT: 'p', VID: 'v', PLA: 'a', NEG: 'a', FIJO: 'a', CROMO: 'b', LUZ: 'b', TEX: 'c', HULE: 'd'}; g = np.array([fam[slots[x][0]] for x in range(len(slots))])[sl]
    cen = P[T].mean(1); rq = np.minimum(*[np.hypot(cen[:, 1] - rad, cen[:, 2] - e) for e in ej]); g[(rq < rad * 1.02) & (np.abs(cen[:, 0]) > wx * .74) & (g != 'd')] = 'w'
    B = budget or R['tris']; part = {'v': .07, 'p': .40, 'a': .25, 'b': .07, 'c': .08, 'w': .13}   # la pintura lleva lo suyo aparte: si comparte con los plásticos se arruga en las uniones, como la tapa de la gasolina
    tot = {q: int((g == q).sum()) for q in part}; print('grupos', tot)
    cupo = {q: min(tot[q], int(B * part[q])) for q in part}; sobra = B - sum(cupo.values())
    cupo['p'] = min(tot['p'], cupo['p'] + max(0, sobra)); print('cupos', cupo)
    OP = []; ON = []; OS = []; OT = []; nb = 0; tri = 0
    for q in part:
        x = np.where(g == q)[0]
        if not len(x): continue
        bm = bmesh.new(); lu = bm.loops.layers.uv.new('u'); vd = {}
        for t in x:
            vs = []
            for a in T[t]:
                p = P[a]; key = (sl[t], *np.round(p / .0004).astype(int).tolist())
                if key not in vd: vd[key] = bm.verts.new(p)
                vs.append(vd[key])
            if len(set(vs)) < 3: continue
            try: f = bm.faces.new(vs)
            except ValueError: continue
            f.material_index = int(sl[t]); f.smooth = True
            for l, a in zip(f.loops, T[t]): l[lu].uv = U[a]
        for z in np.unique(sl[x]): bmesh.ops.remove_doubles(bm, verts=list({v for f in bm.faces if f.material_index == z for v in f.verts}), dist=.0006)
        if q == 'c':   # las luces con foto: triángulos chicos para que el dibujo se note
            bme = bpy.data.meshes.new('x'); bm.to_mesh(bme); obx = bpy.data.objects.new('x', bme); bpy.context.collection.objects.link(obx)
            if len(bm.faces) > cupo[q] * .4: md = obx.modifiers.new('d', 'DECIMATE'); md.ratio = cupo[q] * .4 / len(bm.faces); md.use_collapse_triangulate = True
            bm.clear(); bm.from_mesh(obx.evaluated_get(bpy.context.evaluated_depsgraph_get()).data); bpy.data.objects.remove(obx)
            for _ in range(6):
                e = sorted(bm.edges, key=lambda e: -e.calc_length()); e = [w for w in e[:max(1, int((cupo[q] - len(bm.faces)) / 3))] if w.calc_length() > .016]
                if not e or len(bm.faces) > cupo[q] * .95: break
                bmesh.ops.subdivide_edges(bm, edges=e, cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces)
        me = bpy.data.meshes.new(q); 
        for z in range(len(slots)): me.materials.append(bpy.data.materials.get(f's{z}') or bpy.data.materials.new(f's{z}'))
        bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(q, me); bpy.context.collection.objects.link(ob); n0 = len(me.polygons)
        if n0 > cupo[q] and q != 'c': md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = cupo[q] / n0; md.use_collapse_triangulate = True
        me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; me.calc_loop_triangles(); print('grupo', q, n0, '->', len(me.loop_triangles))
        # normales: se toman del modelo original, en la cara de la misma pieza más cercana
        sls = np.array([p.material_index for p in me.polygons]); ul = me.uv_layers[0].data; V = np.array([v.co for v in me.vertices]); bvs = {}
        for z in np.unique(sl[x]):
            y = x[sl[x] == z]; bvs[z] = (y, BVHTree.FromPolygons([tuple(p) for p in P[T[y]].reshape(-1, 3)], [(3 * a, 3 * a + 1, 3 * a + 2) for a in range(len(y))]))
        for lt in me.loop_triangles:
            z = int(sls[lt.polygon_index]); pv = V[list(lt.vertices)]; fn = np.cross(pv[1] - pv[0], pv[2] - pv[0]); l = np.linalg.norm(fn)
            if l < 1e-11: continue
            fn = fn / l; ct = pv.mean(0); y, bv = bvs[z]
            for a in range(3):
                p = pv[a] * .93 + ct * .07; h = [w for w in bv.find_nearest_range(Vector(p), .03)] ; best = None
                h.sort(key=lambda w: w[3])
                for w in h[:12]:
                    f0 = y[w[2]]
                    if Fn[f0] @ fn > .9: best = (f0, np.array(w[0])); break
                    if best is None and Fn[f0] @ fn > .55: best = (f0, np.array(w[0]))
                n = fn
                if best:
                    A, Bb, Cc = P[T[best[0]]]; v0, v1, v2 = Bb - A, Cc - A, best[1] - A; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; de = d00 * d11 - d01 * d01
                    if de > 1e-20:
                        b1 = (d11 * d20 - d01 * d21) / de; b2 = (d00 * d21 - d01 * d20) / de; n = NC[best[0]][0] * (1 - b1 - b2) + NC[best[0]][1] * b1 + NC[best[0]][2] * b2; ln = np.linalg.norm(n); n = n / ln if ln > 1e-6 else fn
                        if n @ fn < .35: n = fn
                OP.append(pv[a]); ON.append(n); OS.append(z)
                OT.append(tuple(ul[lt.loops[a]].uv) if slots[z][0] == TEX else None)
        tri += len(me.loop_triangles)
    zh = sid[(HULE, '#1d1d1e', None)]
    for sg, e, x0, x1, re, ri in ruedas:
        w = x1 - x0; pf = [(x1 - .022, ri - .012), (x1 - .006, ri + .012), (x1, (ri + re) / 2), (x1 - .008, re - .03), (x1 - .026, re - .006), (x1 - .05, re), (x0 + .05, re), (x0 + .02, re - .012), (x0, (ri + re) / 2), (x0 + .02, ri)]
        n = 44; pf = np.array(pf); tg = np.gradient(pf, axis=0); nr = np.stack([-tg[:, 1], tg[:, 0]], 1); nr /= np.linalg.norm(nr, axis=1)[:, None]; nr *= np.where(((pf - [(x0 + x1) / 2, ri]) * nr).sum(1) < 0, -1, 1)[:, None]
        def pt(a, b): t = 2 * math.pi * b / n; return np.array([sg * pf[a][0], rad + pf[a][1] * math.cos(t), e + pf[a][1] * math.sin(t)]), np.array([sg * nr[a][0], nr[a][1] * math.cos(t), nr[a][1] * math.sin(t)])
        for a in range(len(pf) - 1):
            for b in range(n):
                q = [pt(a, b), pt(a, b + 1), pt(a + 1, b + 1), pt(a + 1, b)]
                for t in ((0, 1, 2), (0, 2, 3)):
                    y = [q[k] for k in t]
                    if np.cross(y[1][0] - y[0][0], y[2][0] - y[0][0]) @ y[0][1] < 0: y = y[::-1]
                    for a_, b_ in y: OP.append(a_); ON.append(b_); OS.append(zh); OT.append(None)
    for o_, du, dv in R.get('fondo', []):   # el piso acanalado de la caja se abre al aligerar: lleva láminas lisas detrás de los canales (esquina, lado, lado)
        zp = sid[(PLA, '#1b1c1e', None)]; o_, du, dv = (np.array(q, float) for q in (o_, du, dv)); nn = np.cross(du, dv); nn /= np.linalg.norm(nn)
        for a in range(5):
            for b in range(5):
                q = [o_ + du * (a + i) / 5 + dv * (b + k_) / 5 for i, k_ in ((0, 0), (1, 0), (1, 1), (0, 1))]
                for t in ((0, 1, 2), (0, 2, 3)):
                    for k_ in t: OP.append(q[k_]); ON.append(nn); OS.append(zp); OT.append(None)
    OP, ON = np.array(OP), np.array(ON); lo, hi = OP.min(0), OP.max(0); OP -= [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
    # una sola normal por vértice donde la lámina es lisa (se parte solo en los filos de más de 32°)
    gr = {}; pq = np.round(OP * 4096).astype(int)
    for a, (p, z) in enumerate(zip(pq.tolist(), OS)): gr.setdefault((*p, z), []).append(a)
    ref = np.arange(len(OP))
    for l in gr.values():
        cl = []
        for a in l:
            for q in cl:
                if ON[a] @ q[0] / np.linalg.norm(q[0]) > .85: q[0] = q[0] + ON[a]; q[1].append(a); break
            else: cl.append([ON[a].copy(), [a]])
        for q in cl: ON[q[1]] = q[0] / np.linalg.norm(q[0]); ref[q[1]] = q[1][0]
    # sombras de contacto y material final
    G.update(P=OP + (np.repeat(OP.reshape(-1, 3, 3).mean(1), 3, 0) - OP) * .06, N=ON, bv=BVHTree.FromPolygons([tuple(p) for p in OP], [(a, a + 1, a + 2) for a in range(0, len(OP), 3)]), D=[Vector(d) for d in esfera(120)])
    ao = np.array(paralelo(_ao, len(OP)))
    ao = (np.bincount(ref, ao, len(ref)) / np.maximum(1, np.bincount(ref, minlength=len(ref))))[ref]
    fin = []; fid = {}
    def mat(k, c):
        if (k, c) not in fid: fid[(k, c)] = len(fin); fin.append({'k': k, 'c': c, 't': ''})
        return fid[(k, c)]
    hx = lambda c: '#%02x%02x%02x' % tuple(int(max(0, min(255, round(x * 255)))) for x in c)
    ms = []
    for z, t, pt_ in zip(OS, OT, OP):
        cl, c, mt = slots[z]
        if cl == TEX:
            q = color(mats[mt], np.array([t]))[0][:3]
            if R.get('mica') and pt_[2] < 0: q = np.array([.2 + .38 * q.max(), .03 + .05 * q.max(), .04 + .05 * q.max()])   # calaveras: mica roja
            q = np.clip(np.round(q * 1.08 * 12) / 12, 0, 1); ms.append((K[NEG], hx(np.maximum(q, .045))))
        else: ms.append((K[cl], 'main' if cl == PINT else c))
    ids = [mat(*m) for m in ms]; assert len(fin) < 256, len(fin)
    # el visor dibuja el plano con la x al revés: el auto se guarda en espejo para que sus letreros se lean derechos
    OP, ON, ao, ids = OP * [-1, 1, 1], ON * [-1, 1, 1], np.asarray(ao), np.asarray(ids); al = np.arange(len(OP)).reshape(-1, 3)[:, ::-1].ravel(); OP, ON, ao, ids = OP[al], ON[al], ao[al], ids[al].tolist()
    vx = {}; I = []
    for p, n, a, s_ in zip(OP, ON, ao, ids):
        key = (*np.round(p * 4096).astype(int).tolist(), *np.round(n * 127).astype(int).tolist(), int(round(255 * max(0, min(1, a))) // 6 * 6), s_)
        if key not in vx: vx[key] = len(vx)
        I.append(vx[key])
    assert len(vx) < 65536
    V = b''.join(struct.pack('<3h3b2Bx', *k) for k in vx); IB = struct.pack(f'<{len(I)}H', *I); IB += b'\0' * (-len(IB) % 4); lo, hi = OP.min(0), OP.max(0)
    X = {'mats': fin, 'models': {nombre: {'v': 0, 'nv': len(vx), 'i': 0, 'ni': len(I), 'lo': [round(float(a), 3) for a in lo], 'hi': [round(float(a), 3) for a in hi]}}}
    j = json.dumps(X, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(out, 'wb').write(struct.pack('<4sIII', b'GRK1', len(j), len(V), len(IB)) + j + V + IB)
    print('LISTO', nombre, 'vertices', len(vx), 'triangulos', len(I) // 3, 'materiales', len(fin), 'KB', (16 + len(j) + len(V) + len(IB)) // 1024, X['models'][nombre]['lo'], X['models'][nombre]['hi'])

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True); main(a[0], a[1], a[2], int(a[3]) if len(a) > 3 else None)

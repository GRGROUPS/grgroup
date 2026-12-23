# Convierte un modelo GLB de Amazon Berkeley Objects (CC BY 4.0) a muebles/ab/<nombre>.bin (GRK3):
# malla ligera con UV + textura de color y de relieve/brillo.   blender -b --factory-startup -P abo.py -- modelo.glb salida.bin '{"tri":3000,"s":1024,"leg":0.15}'
import bpy, sys, os, json, struct, io, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
f, out, cfg = sys.argv[-3], sys.argv[-2], json.loads(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f)
obs = [o for o in bpy.data.objects if o.type == 'MESH']
for o in bpy.data.objects: o.select_set(o in obs)
bpy.context.view_layer.objects.active = obs[0]
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
if len(obs) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = ob.data
# texturas
nt = me.materials[0].node_tree
def src(sock):
    l = [l for l in nt.links if l.to_socket == sock]
    if not l: return None
    n = l[0].from_node
    return n.image if n.type == 'TEX_IMAGE' else src(n.inputs[1] if n.type == 'NORMAL_MAP' else n.inputs[0])
bs = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]
def px(im):
    w, h = im.size; a = np.empty(w * h * 4, 'f'); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1, :, :3]
alb, mr, nor = [px(src(bs.inputs[k])) for k in ('Base Color', 'Roughness', 'Normal')]
def down(a, s):
    k = a.shape[0] // s
    return a[:s * k, :s * k].reshape(s, k, s, k, 3).mean((1, 3)) if k > 1 else a
S = cfg['s']; alb = down(alb, S)
if cfg.get('gris'):   # tela azul que se quiere poder pintar de cualquier color: se deja en gris con su misma trama
    lu = alb @ np.array([.3, .59, .11]); mk = np.clip((alb[..., 2] - alb[..., 0] - .01) / .04, 0, 1)[..., None]; g1 = np.clip(lu * cfg['gris'] / max(float((lu * mk[..., 0]).sum() / mk.sum()), 1e-3), 0, .95)[..., None]; alb = alb * (1 - mk) + g1 * mk
mrs = down(mr, S // 2); nrs = down(nor, S // 2)
# malla
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=0.0004); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
if me.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
nt0 = len(me.polygons)
if nt0 > cfg['tri']:
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = cfg['tri'] / nt0; m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='d')
me = ob.data
me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(cfg.get('ang', 42)); me.calc_normals_split()
nl = len(me.loops); P = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
vi = np.empty(nl, 'i'); me.loops.foreach_get('vertex_index', vi); N = np.empty(nl * 3, 'f'); me.loops.foreach_get('normal', N); N = N.reshape(-1, 3)
U = np.empty(nl * 2, 'f'); me.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2) % 1.0001
r = cfg.get('rot', 0)
def tr(a):
    b = np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    if r: c, s = round(math.cos(math.radians(r))), round(math.sin(math.radians(r))); b = np.stack([b[:, 0] * c + b[:, 2] * s, b[:, 1], -b[:, 0] * s + b[:, 2] * c], 1)
    return b
P = tr(P); N = tr(N); lo, hi = P.min(0), P.max(0)
P -= [(lo[0] + hi[0]) / 2, lo[1] if not cfg.get('muro') else (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2 if not cfg.get('muro') else lo[2]]
if cfg.get('k'): P *= cfg['k']
lo, hi = P.min(0), P.max(0)
# oclusión propia y contra el piso
F = vi.reshape(-1, 3); T = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(int(x) for x in t) for t in F])
D = []; g = math.pi * (3 - 5 ** .5)
for i in range(40): y = 1 - 2 * (i + .5) / 40; q = math.sqrt(1 - y * y); D.append((q * math.cos(g * i), y, q * math.sin(g * i)))
VN = np.zeros_like(P); np.add.at(VN, vi, N); VN /= np.maximum(np.linalg.norm(VN, axis=1, keepdims=True), 1e-6); AO = np.ones(len(P)); R = 0.45
if not cfg.get('noao'):
    for k in range(len(P)):
        n = Vector(VN[k]); p = Vector(P[k]) + n * .006; a = w = 0
        for d in D:
            c = n.x * d[0] + n.y * d[1] + n.z * d[2]
            if c <= .05: continue
            w += c; h = T.ray_cast(p, Vector(d), R)[3]
            if h is None and d[1] < 0 and not cfg.get('muro'): h = p.y / -d[1] if p.y / -d[1] < R else None
            a += c * (1 if h is None else max(0, min(1, h / R)) ** .7)
        AO[k] = a / max(w, 1e-6)
# piezas: 0 fija, 1 tela o madera que se pinta con el color del plano, 2 metal
def at(im, uv): s = im.shape[0]; return im[np.clip(((1 - uv[:, 1]) * s).astype(int), 0, s - 1), np.clip((uv[:, 0] * s).astype(int), 0, s - 1)]
uf = U.reshape(-1, 3, 2).mean(1); cf = at(alb, uf); mf = at(mrs, uf)[:, 2]; yf = P[F][:, :, 1].mean(1)
A3 = P[F]; ar = np.linalg.norm(np.cross(A3[:, 1] - A3[:, 0], A3[:, 2] - A3[:, 0]), axis=1)
def wmed(c, w): return np.array([c[np.argsort(c[:, j]), j][min(len(c) - 1, np.searchsorted(np.cumsum(w[np.argsort(c[:, j])]), w.sum() / 2))] for j in range(3)])
up = (yf > cfg.get('leg', 0)) & (yf < cfg.get('top', 9)); ref = wmed(cf[up], ar[up]); near = np.abs(cf - ref).max(1) < cfg.get('tol', .3)
sl = np.where(mf > .5, 2, np.where(up & near & (not cfg.get('fijo')), 1, 0)); mean = [float(x) for x in (cf[sl == 1] * ar[sl == 1][:, None]).sum(0) / max(ar[sl == 1].sum(), 1e-9)] if (sl == 1).any() else [float(x) for x in ref]
SL = np.repeat(sl, 3)
V = np.zeros(nl, dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('a', 'u1'), ('u', '<u2', 2), ('s', 'u1'), ('z', 'u1')])
V['p'] = np.round(P[vi] * 4096); V['n'] = np.round(N * 127); V['a'] = np.round(np.clip(AO[vi], 0, 1) * 255); V['u'] = np.round(np.stack([U[:, 0], 1 - U[:, 1]], 1).clip(0, 1) * 65535); V['s'] = SL
VU, inv = np.unique(V, return_inverse=True); inv = inv.reshape(-1); assert len(VU) < 65536
# orden de vértices por aparición (se comprime mejor y usa mejor la memoria del equipo)
seen = {}; order = []; idx = np.empty(nl, '<u2')
for i, k in enumerate(inv.tolist()):
    if k not in seen: seen[k] = len(order); order.append(k)
    idx[i] = seen[k]
VU = VU[order]
def jpg(a, q, ss): b = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(b, 'JPEG', quality=q, subsampling=ss, optimize=True, progressive=False); return b.getvalue()
j1 = jpg(alb, cfg.get('q', 80), 2); j2 = jpg(np.stack([nrs[..., 0], nrs[..., 1], mrs[..., 1]], 2), 74, 0)
hd = {'nv': len(VU), 'ni': nl, 'lo': [round(float(x), 4) for x in lo], 'hi': [round(float(x), 4) for x in hi], 'mean': [round(x, 4) for x in mean], 's': S, 'j': [len(j1), len(j2)]}
h = json.dumps(hd, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
pad = b'\0' * (-(nl * 2) % 4)
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'wb').write(struct.pack('<4sIII', b'GRK3', len(h), len(VU) * 16, nl * 2 + len(pad)) + h + VU.tobytes() + idx.tobytes() + pad + j1 + j2)
print('OK', os.path.basename(out), nt0, '->', nl // 3, 'v', len(VU), 'slots', [round(float(ar[sl == i].sum() / ar.sum()), 2) for i in range(3)], 'mean', hd['mean'], 'dim', [round(float(x), 2) for x in hi - lo], 'KB', os.path.getsize(out) // 1024, 'jpg', len(j1) // 1024, len(j2) // 1024)

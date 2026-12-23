# GR GROUP · Muebles de Poly Haven (licencia CC0) para los recorridos 3D.
# Uso:  blender -b -P tools/blender/polyhaven.py -- tools/blender/fuente/ph.bin <carpeta con los .glb/.gltf>   (luego python3 tools/blender/partir.py)
# Importa cada modelo, lo reduce a un número de triángulos ligero para celular, hornea en los vértices su color
# (de la textura original), si es metal y la oclusión ambiental, y exporta un binario GRK2 que lee recorrido/visor.js.
# Coordenadas como en el visor: metros, Y hacia arriba, frente del mueble hacia +Z, apoyado en y = 0 y centrado.
import bpy, bmesh, math, struct, json, sys, os
from mathutils import Matrix, Vector

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else '/tmp/ph.bin'
SRC = ARGS[1] if len(ARGS) > 1 else '/tmp/ph'
ONLY = ARGS[2:]

# nombre en el visor: (archivo, objeto raíz, triángulos, tipo de material, giro en grados sobre Y, materiales que se quitan)
# tipo: 0 liso, 6 madera, 7 tela; lo que la textura marca como metal pasa a 16 (acero)
MODELS = {
    'phSofa3':   ('p1.glb', 'sofa_03', 4200, 7, 0, ('fringe',)),
    'phSofa2':   ('sofa_02_1k.gltf', None, 2800, 7, 0, ()),
    'phMesa':    ('p1.glb', 'dining_table', 1200, 6, 0, ()),
    'phSilla':   ('p1.glb', 'dining_chair_02', 1600, 7, 0, ()),
    'phCentro':  ('p1.glb', 'modern_coffee_table_01', 1200, 6, 90, ()),
    'phBuro':    ('p2.glb', 'ClassicNightstand_01', 1000, 6, 0, ()),
    'phBuro2':   ('p2.glb', 'painted_wooden_nightstand', 600, 6, 0, ()),
    'phEstufa':  ('p3.glb', 'electric_stove', 2000, 0, 0, ()),
    'phMaceta':  ('p2.glb', 'potted_plant_04', 1000, 0, 0, ()),
    'phComoda':  ('modern_wooden_cabinet/modern_wooden_cabinet_1k.gltf', None, 1400, 6, 0, ()),
    'phLateral': ('side_table_01/side_table_01_1k.gltf', None, 700, 6, 0, ()),
    'phCentro2': ('coffee_table_round_01/coffee_table_round_01_1k.gltf', None, 900, 6, 0, ()),
    'phPlanta1': ('potted_plant_01/potted_plant_01_1k.gltf', None, 1800, 0, 0, ()),
    'phPlanta2': ('potted_plant_02/potted_plant_02_1k.gltf', None, 1800, 0, 0, ()),
}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.light_settings.distance = 0.22
    s.render.bake.target = 'VERTEX_COLORS'

def gather(root_name):
    if root_name is None: roots = [o for o in bpy.data.objects if o.parent is None]
    else: roots = [bpy.data.objects[root_name]]
    obs = []
    for r in roots: obs += [o for o in [r] + list(r.children_recursive) if o.type == 'MESH']
    return obs

def to_one(obs, name, drop):
    dg = bpy.context.evaluated_depsgraph_get(); parts = []
    for ob in obs:
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.transform(ob.matrix_world)
        o2 = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o2)
        parts.append(o2)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    for o in obs: bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    if drop:   # quita piezas con transparencia (flecos, etc.)
        bad = {i for i, s in enumerate(ob.material_slots) if s.material and any(d in s.material.name for d in drop)}
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in bad], context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    return ob

def place(ob, yaw):
    # Blender (Z arriba) -> visor (Y arriba): (x, y, z) = (xb, zb, -yb); luego giro sobre Y y se apoya en el piso, centrado
    M = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
    ob.data.transform(Matrix.Rotation(math.radians(yaw), 4, 'Y') @ M)
    vs = [v.co for v in ob.data.vertices]
    lo = [min(v[k] for v in vs) for k in range(3)]; hi = [max(v[k] for v in vs) for k in range(3)]
    ob.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2)))
    ob.data.update()

def src_socket(nt, sock):
    return sock.links[0].from_socket if sock.is_linked else None

def bake_emit(ob, attr, which):
    """Hornea en los vértices el color base ('col') o el metal ('met') de cada material, con un shader de emisión."""
    saved = []
    for slot in ob.material_slots:
        m = slot.material
        if not m or not m.use_nodes: continue
        nt = m.node_tree
        out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        old = src_socket(nt, out.inputs['Surface'])
        em = nt.nodes.new('ShaderNodeEmission')
        if bsdf:
            inp = bsdf.inputs['Base Color' if which == 'col' else 'Metallic']
            s = src_socket(nt, inp)
            if s: nt.links.new(s, em.inputs['Color'])
            elif which == 'col': em.inputs['Color'].default_value = inp.default_value
            else: v = inp.default_value; em.inputs['Color'].default_value = (v, v, v, 1)
        nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
        saved.append((nt, out, old, em))
    ca = ob.data.color_attributes.new(attr, 'BYTE_COLOR', 'CORNER')
    ob.data.color_attributes.active_color = ca
    bpy.context.scene.cycles.samples = 4
    bpy.ops.object.bake(type='EMIT')
    for nt, out, old, em in saved:
        nt.nodes.remove(em)
        if old: nt.links.new(old, out.inputs['Surface'])

def finish(name, budget):
    ob = bpy.context.view_layer.objects.active
    nt = len(ob.data.polygons)
    if nt > budget:
        md = ob.modifiers.new('dec', 'DECIMATE'); md.ratio = budget / nt; md.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier='dec')
    me = ob.data
    me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(45)
    for p in me.polygons: p.use_smooth = True
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bake_emit(ob, 'col', 'col'); bake_emit(ob, 'met', 'met')
    ca = me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = ca
    bpy.context.scene.cycles.samples = 64
    bpy.ops.object.bake(type='AO')
    return ob

KINDS = [0, 6, 7, 16]
def pack(name, ob, kind):
    me = ob.data; me.calc_normals_split()
    col = me.color_attributes['col'].data; met = me.color_attributes['met'].data; ao = me.color_attributes['ao'].data
    glass = {i for i, s in enumerate(ob.material_slots) if s.material and 'glass' in s.material.name}
    verts = {}; idx = []; lo = [1e9] * 3; hi = [-1e9] * 3
    for p in me.polygons:
        for li in p.loop_indices:
            lp = me.loops[li]; co = me.vertices[lp.vertex_index].co; n = lp.normal
            c = col[li].color_srgb
            k = 16 if met[li].color[0] > 0.5 else kind
            if p.material_index in glass: c = (0.05, 0.055, 0.06); k = 16
            key = (round(co.x * 4096), round(co.y * 4096), round(co.z * 4096), round(n.x * 127), round(n.y * 127), round(n.z * 127),
                   min(255, round(ao[li].color[0] * 255)), KINDS.index(k), *(min(255, round(c[j] * 255)) for j in range(3)))
            if key not in verts: verts[key] = len(verts)
            idx.append(verts[key])
            for j in range(3): lo[j] = min(lo[j], co[j]); hi[j] = max(hi[j], co[j])
    print('MODEL', name, 'verts', len(verts), 'tris', len(idx) // 3, [round(x, 3) for x in lo], [round(x, 3) for x in hi])
    return name, list(verts), idx, lo, hi

def export(packs, path):
    head = {'mats': [{'k': k, 'c': '#ffffff', 't': ''} for k in KINDS], 'models': {}}
    vbuf = bytearray(); ibuf = bytearray()
    for name, verts, idx, lo, hi in packs:
        v0 = len(vbuf) // 16; i0 = len(ibuf) // 2
        for key in verts: vbuf += struct.pack('<3h3bBB3Bxx', *key)
        for k in range(0, len(idx), 3): ibuf += struct.pack('<3H', *(idx[k + j] for j in range(3)))
        head['models'][name] = {'v': v0, 'nv': len(verts), 'i': i0, 'ni': len(idx), 'lo': [round(x, 3) for x in lo], 'hi': [round(x, 3) for x in hi]}
    hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * ((4 - len(hj) % 4) % 4)
    with open(path, 'wb') as f:
        f.write(b'GRK2' + struct.pack('<III', len(hj), len(vbuf), len(ibuf)) + hj + vbuf + ibuf)
    print('PH', path, 16 + len(hj) + len(vbuf) + len(ibuf), 'bytes')

if __name__ == '__main__':
    packs = []
    for name, (fn, root, budget, kind, yaw, drop) in MODELS.items():
        if ONLY and name not in ONLY: continue
        reset()
        bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, fn))
        ob = to_one(gather(root), name, drop)
        for o in [o for o in bpy.data.objects if o is not ob]: bpy.data.objects.remove(o)
        place(ob, yaw)
        packs.append(pack(name, finish(name, budget), kind))
    export(packs, OUT)

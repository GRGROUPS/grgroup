#!/usr/bin/env python3
"""GR GROUP · deja cada mueble de los recorridos 3D en su propio archivo (recorrido/muebles/m/<nombre>.bin).

El recorrido baja solo los muebles que usa la casa. Uso, desde la raíz del repo:
  python3 tools/blender/partir.py [carpeta con los .bin de abo.py, edredon.py y autosreales.py]
Parte fuente/kit.bin y ph.bin (los que hacen muebles.py y polyhaven.py), copia los de abo.py, edredon.py y autosreales.py, y actualiza la lista IDX de recorrido/visor.js: nombre -> [caja del modelo, KB]. Al cambiar un modelo, sube KITV en visor.js."""
import json, struct, os, sys, re, shutil
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F = os.path.join(R, 'tools/blender/fuente'); O = os.path.join(R, 'recorrido/muebles/m'); os.makedirs(O, exist_ok=True)
idx = {}
def r3(a): return [round(x, 3) for x in a]
for f in ('kit', 'ph'):   # los autos ya no salen de autos.bin: son los de autosreales.py
    b = open(f'{F}/{f}.bin', 'rb').read(); mg, h, v, i = struct.unpack('<4sIII', b[:16]); hd = json.loads(b[16:16 + h]); st = 16 if mg == b'GRK2' else 12
    v0 = 16 + h; i0 = v0 + v
    for n, m in hd['models'].items():
        V = bytearray(b[v0 + m['v'] * st: v0 + (m['v'] + m['nv']) * st]); I = b[i0 + m['i'] * 2: i0 + (m['i'] + m['ni']) * 2]
        us = sorted({V[k * st + 10] for k in range(m['nv'])}); mp = {a: j for j, a in enumerate(us)}
        for k in range(m['nv']): V[k * st + 10] = mp[V[k * st + 10]]
        x = {'mats': [hd['mats'][a] for a in us], 'models': {n: {**m, 'v': 0, 'i': 0}}}
        j = json.dumps(x, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        d = struct.pack('<4sIII', mg, len(j), len(V), len(I)) + j + bytes(V) + I
        open(f'{O}/{n}.bin', 'wb').write(d); idx[n] = r3(m['lo']) + r3(m['hi']) + [len(d) // 1024 + 1]
if len(sys.argv) > 1:
    for f in os.listdir(sys.argv[1]):
        if f.endswith('.bin'): shutil.copy(os.path.join(sys.argv[1], f), O)
for f in sorted(os.listdir(O)):
    b = open(f'{O}/{f}', 'rb').read()
    hd = json.loads(b[16:16 + struct.unpack('<I', b[4:8])[0]])
    if b[:4] != b'GRK3': m = hd['models'][f[:-4]]; idx[f[:-4]] = r3(m['lo']) + r3(m['hi']) + [len(b) // 1024 + 1]
    else: idx[f[:-4]] = r3(hd['lo']) + r3(hd['hi']) + [len(b) // 1024 + 1, hd['s']]
p = os.path.join(R, 'recorrido/visor.js'); s = open(p, encoding='utf8').read()
s2 = re.sub(r'var IDX = \{.*?\};', lambda _: 'var IDX = ' + json.dumps(idx, separators=(',', ':')) + ';', s, flags=re.S)
if s2 == s: print('IDX sin cambios')
open(p, 'w', encoding='utf8').write(s2); print(len(idx), 'modelos', sum(x[6] for x in idx.values()), 'KB')

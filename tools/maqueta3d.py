#!/usr/bin/env python3
"""Imagen de la maqueta 3D que sale en la tarjeta de cada casa con recorrido: media/maqueta/GR-xxx.webp y la chica en media/maqueta/t/.

Se hace sola, por código, a partir del plano publicado (recorrido/GR-xxx/plan.js): tools/render3d/maqueta.js lo dibuja y aquí se recorta y se guarda.
Cuándo: siempre en la primera versión de una casa (o si le falta la imagen) y después solo si al publicar se marcó "¿Cambiaste partes del plano?".
sync_recorridos.py anota lo que toca en portal/maquetas.json y portal-catalogo.yml corre esto antes de subir los cambios.

  python3 tools/maqueta3d.py --hay        contesta 1 si hay imágenes por hacer, 0 si no
  python3 tools/maqueta3d.py              hace las que tocan y actualiza la lista de index.html
  python3 tools/maqueta3d.py GR-058 ...   rehace esas casas
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
MAQ = os.path.join(ROOT, "media", "maqueta")
LISTA = os.path.join(ROOT, "portal", "maquetas.json")   # {"GR-058": {"v": "R-0009", "intentos": 0}}
REC = os.path.join(ROOT, "recorrido")
CODE = re.compile(r"^GR-\d{3,4}$")
INTENTOS = 3
LADO, CHICA = 720, 180
GRANDE = {"GR-027": 1240}   # también se usa grande, en la portada
SIN = {"GR-004", "GR-037"}  # su primera vista es un edificio y una oficina con terraza, no una casa vista desde arriba (el editor también las tiene en SINMAQ)


def lee():
    try:
        d = json.load(open(LISTA, encoding="utf-8"))
        return {c: x for c, x in d.items() if CODE.match(c) and isinstance(x, dict)}
    except (OSError, ValueError, AttributeError):
        return {}


def guarda(d):
    with open(LISTA, "w", encoding="utf-8") as f:
        f.write(json.dumps(d, ensure_ascii=False, indent=1, sort_keys=True) + "\n")


def pide(code, v):
    """La versión v de esa casa necesita imagen nueva."""
    if code in SIN:
        return
    d = lee()
    d[code] = {"v": v, "intentos": 0}
    guarda(d)


def quita(code):
    d = lee()
    if d.pop(code, None) is not None:
        guarda(d)


def rutas(code):
    return os.path.join(MAQ, code + ".webp"), os.path.join(MAQ, "t", code + ".webp")


def tocan():
    d = lee()
    src = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    web = json.loads(re.search(r"var R3D = (\[[^\]]*\]);", src).group(1))   # las que están en la web con su recorrido
    con = [c for c in sorted(set(web) | set(d)) if c not in SIN and os.path.exists(os.path.join(REC, c, "plan.js"))]
    faltan = [c for c in con if c in d or not all(os.path.exists(p) for p in rutas(c))]
    return [c for c in faltan if d.get(c, {}).get("intentos", 0) < INTENTOS]


def pon_lista(src):
    """var MAQ de index.html: las casas con imagen y una huella de cada una, para que el navegador no muestre la anterior."""
    m = {}
    for f in sorted(os.listdir(MAQ)):
        c, ext = os.path.splitext(f)
        if ext == ".webp" and CODE.match(c) and os.path.exists(rutas(c)[1]):
            m[c] = hashlib.sha1(open(os.path.join(MAQ, f), "rb").read()).hexdigest()[:6]
    return re.sub(r"var MAQ = [\[{][^\]}]*[\]}];", lambda _: "var MAQ = " + json.dumps(m) + ";", src, count=1)


def haz(code):
    from PIL import Image
    with tempfile.TemporaryDirectory() as t:
        png = os.path.join(t, "m.png")
        r = subprocess.run(["xvfb-run", "-a", "node", os.path.join(ROOT, "tools", "render3d", "maqueta.js"), ROOT, png, code],
                           capture_output=True, text=True, timeout=120)
        if r.returncode or not os.path.exists(png):
            raise RuntimeError(" ".join((r.stderr or r.stdout).split())[-300:] or f"salida {r.returncode}")
        im = Image.open(png).convert("RGBA")
        im = im.crop(im.getchannel("A").getbbox())
        os.makedirs(os.path.join(MAQ, "t"), exist_ok=True)
        for p, lado in zip(rutas(code), (GRANDE.get(code, LADO), CHICA)):
            x = im.copy()
            x.thumbnail((lado, lado), Image.LANCZOS)
            x.save(p, "WEBP", quality=82, method=6)


def main(codes):
    d, bien = lee(), 0
    for c in codes or tocan():
        try:
            haz(c)
            d.pop(c, None)
            bien += 1
            print(f"{c}: imagen de la maqueta lista")
        except (RuntimeError, OSError, subprocess.SubprocessError) as e:   # una que falle no detiene a las demás; se intenta otra vez en la siguiente vuelta
            x = d.setdefault(c, {"v": ""})
            x["intentos"] = x.get("intentos", 0) + 1
            print(f"::warning::{c}: no se pudo hacer la imagen de la maqueta ({e})")
    if d != lee():
        guarda(d)
    ip = os.path.join(ROOT, "index.html")
    src = open(ip, encoding="utf-8").read()
    nuevo = pon_lista(src)
    if nuevo != src:
        with open(ip, "w", encoding="utf-8") as f:
            f.write(nuevo)
    return bien


if __name__ == "__main__":
    if "--hay" in sys.argv:
        print(1 if tocan() else 0)
    else:
        main([c for c in sys.argv[1:] if CODE.match(c)])

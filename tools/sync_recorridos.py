#!/usr/bin/env python3
"""Trae del portal los recorridos 3D publicados desde el editor (portal/editor/) y los deja en recorrido/GR-xxx/.

El portal guarda cada publicación como un renglón R-xxxx (nunca se borran). Aquí se toma la última de cada casa, se revisa que
tenga la forma de un recorrido y se escribe:
  plan.js           el recorrido que ven los clientes
  plan.original.js  como estaba antes de usar el editor (se guarda una sola vez)
  edicion.json      qué versión está en línea ({"v": "R-0007"})
El botón "Generar Recorrido 3D" del portal guarda por el mismo camino un pedido ({"pide": 1}) de una casa que aún no tiene recorrido:
aquí solo se anota en portal/pedidos.json; el plano lo arma Claude con tools/GENERAR-RECORRIDO.md y llega como borrador (tools/borradores3d.py).
Lo corre sync_portal.py; también se puede correr solo: python3 tools/sync_recorridos.py [--archivo respuesta.json]
"""
import base64
import datetime
import json
import math
import os
import re
import shutil
import sys
import zlib

import maqueta3d

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
REC = os.path.join(ROOT, "recorrido")
ESTADO = os.path.join(ROOT, "portal", "sync.json")
PEDIDOS = os.path.join(ROOT, "portal", "pedidos.json")
BORRADORES = os.path.join(ROOT, "portal", "borradores")
NUEVAS = []   # casas que estrenan recorrido en esta corrida: hay que volver a generar las páginas
CODE = re.compile(r"^GR-\d{3,4}$")
VERSION = re.compile(r"^R-(\d{4,7})$")
CLAVE = re.compile(r"^[A-Za-z][A-Za-z0-9]{0,23}$")
COLOR = re.compile(r"^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$")
TIPOS = set("""camioneta tv tapete sofa mesaCentro cama buro closet regadera wc lavabo barra refri mesa silla tinaco lavadero boiler
plafon escalera arbol planta tocadorF lavadora hueco closetM pergola tocador vestidor luz""".split())
MAX = 4_000_000   # caracteres del recorrido ya descomprimido


class Malo(ValueError):
    pass


def exige(ok, que):
    if not ok:
        raise Malo(que)


def num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and abs(x) <= 1e12


def medida(x):
    return num(x) and abs(x) <= 2000


def generico(o, donde, nivel=0):
    """Solo datos simples: números, textos cortos sin etiquetas HTML, listas y objetos con nombres normales."""
    exige(nivel <= 12, f"{donde}: demasiado anidado")
    if o is None or isinstance(o, bool):
        return
    if isinstance(o, str):
        exige(len(o) <= 600 and not re.search(r"[<>\x00-\x08\x0b-\x1f]", o), f"{donde}: texto no válido")
    elif isinstance(o, list):
        exige(len(o) <= 3000, f"{donde}: lista muy larga")
        for x in o:
            generico(x, donde, nivel + 1)
    elif isinstance(o, dict):
        exige(len(o) <= 60, f"{donde}: demasiados datos")
        for k, v in o.items():
            exige(CLAVE.match(k) and k not in ("constructor", "prototype", "toString", "valueOf", "hasOwnProperty"), f"{donde}: dato desconocido")
            generico(v, donde + "." + k, nivel + 1)
    else:
        exige(num(o), f"{donde}: número no válido")


VEC = {"t": ("d", "c", "r", "a"), "arcos": (0, 1), "punto": ("centro", "norte", "sur", "oriente", "poniente")}


def revisa_vec(v):
    """La ciudad de alrededor: solo las tres opciones del portal y del editor, con los valores que entiende vecindario.js."""
    exige(isinstance(v, dict) and set(v) <= set(VEC), "vecindario")
    for k, x in v.items():
        exige(type(x) is type(VEC[k][0]) and x in VEC[k], "vecindario: " + k)
    return v


def revisa(t):
    """Revisa un recorrido completo. Lanza Malo si algo no cuadra; así nunca se publica un recorrido roto."""
    exige(isinstance(t, dict) and set(t) <= {"levels", "stops", "luz", "vec"}, "no es un recorrido")
    niveles, paradas = t.get("levels"), t.get("stops")
    exige(isinstance(niveles, list) and 1 <= len(niveles) <= 8, "niveles")
    exige(isinstance(paradas, list) and 1 <= len(paradas) <= 80, "paradas")
    for i, n in enumerate(niveles):
        d = f"nivel {i + 1}"
        exige(isinstance(n, dict) and isinstance(n.get("plan"), dict), d)
        plan = dict(n["plan"])
        luz = plan.pop("lmap", None)   # la luz calculada va en texto largo; se revisa aparte
        if luz is not None:
            exige(isinstance(luz, dict) and set(luz) == {"k", "h", "s", "x"}, d + ": luz")
            exige(all(isinstance(luz[k], str) and re.match(r"^[\d:-]{1,60}$", luz[k]) for k in ("k", "h")), d + ": luz")
            exige(isinstance(luz["s"], list) and len(luz["s"]) <= 40000 and all(num(x) for x in luz["s"]), d + ": luz")
            exige(isinstance(luz["x"], str) and re.match(r"^[A-Za-z0-9+/]*={0,2}$", luz["x"]), d + ": luz")
        generico({k: v for k, v in n.items() if k != "plan"}, d)
        generico(plan, d)
        for k in ("floors", "ceilings", "walls", "boxes", "items", "ground"):
            exige(isinstance(plan.get(k, []), list), f"{d}: {k}")
        for w in plan.get("walls") or []:
            exige(isinstance(w, dict) and w.get("ax") in ("x", "z") and all(medida(w.get(k)) for k in ("c", "from", "to")), d + ": muro")
            exige(isinstance(w.get("open", []), list), d + ": muro")
            for a in w.get("open") or []:
                exige(isinstance(a, dict) and medida(a.get("from")) and medida(a.get("to")), d + ": puerta o ventana")
        for it in plan.get("items") or []:
            exige(isinstance(it, list) and len(it) >= 3 and it[0] in TIPOS and medida(it[1]) and medida(it[2]), d + ": mueble")
        for b in plan.get("boxes") or []:
            exige(isinstance(b, list) and len(b) >= 6 and all(medida(x) for x in b[:6]), d + ": bloque")
    for i, s in enumerate(paradas):
        d = f"parada {i + 1}"
        exige(isinstance(s, dict), d)
        generico(s, d)
        exige(isinstance(s.get("n"), str) and s["n"].strip(), d + ": nombre")
        exige(isinstance(s.get("t"), list) and len(s["t"]) == 3 and all(medida(x) for x in s["t"]), d + ": lugar")
        exige(all(medida(s.get(k)) for k in ("yaw", "pitch", "dist")), d + ": vista")
        v = s.get("lvl", 0)
        exige(isinstance(v, int) and 0 <= v < len(niveles), d + ": nivel")
    if "vec" in t:
        revisa_vec(t["vec"])
    if t.get("luz") is not None:
        exige(isinstance(t["luz"], dict), "luz")
        generico(t["luz"], "luz")
        sol = t["luz"].get("d", [0, 1, 0])
        exige(isinstance(sol, list) and len(sol) == 3 and all(num(x) for x in sol), "luz")
        exige(all(num(v) or COLOR.match(str(v)) for k, v in t["luz"].items() if k != "d"), "luz")


def abre(datos):
    exige(isinstance(datos, str) and len(datos) <= 1_000_000, "datos")
    z = zlib.decompressobj(31)
    txt = z.decompress(base64.b64decode(datos, validate=True), MAX)
    exige(not z.unconsumed_tail and z.eof, "demasiado grande o incompleto")
    return json.loads(txt.decode("utf-8"), parse_constant=lambda c: exige(False, "número no válido"))


def num_r(v):
    m = VERSION.match(str(v or ""))
    return int(m.group(1)) if m else 0


def en_linea(code):
    try:
        return json.load(open(os.path.join(REC, code, "edicion.json"), encoding="utf-8")).get("v", "")
    except (OSError, ValueError, AttributeError):
        return ""


def ahora():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def lee_pedidos():
    try:
        d = json.load(open(PEDIDOS, encoding="utf-8"))
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def guarda_pedidos(d):
    with open(PEDIDOS, "w", encoding="utf-8") as f:
        f.write(json.dumps(d, ensure_ascii=False, indent=1, sort_keys=True) + "\n")


def casas():
    """Las casas de la web con sus fotos: {code: {...}}."""
    src = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    return {h["code"]: h for h in json.loads(re.search(r"var DATA\s*=\s*(\[.*?\]);\n", src, re.S).group(1))}


def es_pedido(datos):
    """El botón del portal manda {"pide": 1, "vec": {…}}; es muy corto, así que ni se intenta con un recorrido completo.
    Regresa None si no es un pedido; si lo es, las opciones de vecindario que se eligieron ({} si no trae o no se entienden)."""
    if not isinstance(datos, str) or len(datos) > 400:
        return None
    try:
        t = abre(datos)
    except (ValueError, OSError, zlib.error):
        return None
    if not isinstance(t, dict) or "pide" not in t or not set(t) <= {"pide", "vec"}:
        return None
    try:
        return revisa_vec(t.get("vec", {}))
    except Malo:
        return {}


def anota_pedido(code, v, vec=None):
    if os.path.exists(os.path.join(REC, code, "plan.js")):
        raise Malo("esa casa ya tiene recorrido")
    h, p = casas().get(code), lee_pedidos()
    if h and h.get("fotos"):
        p[code] = {"v": v, "estado": "pedido", "fecha": ahora()}
    else:
        p[code] = {"v": v, "estado": "error", "fecha": ahora(), "nota": "La casa todavía no tiene fotos en la web."}
    if vec:
        p[code]["vec"] = vec   # lo elegido en el portal; se le pone al borrador cuando llega
    guarda_pedidos(p)


def pon_version(code, v):
    """La página pide el plano con su versión, para que el navegador no use una copia vieja."""
    p = os.path.join(REC, code, "index.html")
    if os.path.exists(p):
        src = open(p, encoding="utf-8").read()
        nuevo = re.sub(r'src="plan\.js\?v=[\w-]+"', f'src="plan.js?v={v}"', src)
        if nuevo != src:
            open(p, "w", encoding="utf-8").write(nuevo)


def aplica(code, v, datos):
    d = os.path.join(REC, code)
    plan, orig = os.path.join(d, "plan.js"), os.path.join(d, "plan.original.js")
    nueva = not os.path.exists(plan)
    exige(not nueva or code in casas(), "esa casa no está en la web")
    t = abre(datos)
    # "¿Cambiaste partes del plano?" viaja como un dato más del recorrido; aquí se aparta y no llega al plano publicado
    cambio = isinstance(t, dict) and t.pop("maq", 0) == 1
    revisa(t)
    txt = json.dumps(t, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029").replace("</", "<\\/")
    borrador = os.path.join(BORRADORES, code + ".json")
    if nueva:   # primera vez: el original es el borrador que armó Claude desde las fotos
        os.makedirs(d, exist_ok=True)
        base = json.load(open(borrador, encoding="utf-8")) if os.path.exists(borrador) else t
        with open(orig, "w", encoding="utf-8") as f:
            f.write("/* Plano armado desde las fotos de la casa; medidas aproximadas. */\nwindow.TOUR=" + json.dumps(base, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";\n")
        NUEVAS.append(code)
    elif not os.path.exists(orig):
        shutil.copyfile(plan, orig)
    with open(plan, "w", encoding="utf-8") as f:
        f.write(f"/* Editado en el portal, versión {v}. Para cambiarlo usa el editor (grgroups.mx/portal/editor/); el plano original está en plan.original.js */\nwindow.TOUR={txt};\n")
    json.dump({"v": v}, open(os.path.join(d, "edicion.json"), "w", encoding="utf-8"))
    pon_version(code, v)
    if nueva or cambio:   # la imagen de la tarjeta la hace tools/maqueta3d.py
        maqueta3d.pide(code, v)
    if os.path.exists(borrador):
        os.remove(borrador)
    p = lee_pedidos()
    if p.pop(code, None) is not None:
        guarda_pedidos(p)


def main(pedir=None, archivo=None):
    estado = {}
    if os.path.exists(ESTADO):
        estado = json.load(open(ESTADO, encoding="utf-8"))
    desde = estado.get("recorrido", "R-0000")
    r = json.load(open(archivo, encoding="utf-8")) if archivo else pedir({"accion": "recorridosWeb", "desde": desde})
    if not isinstance(r.get("recorridos"), list):   # el portal todavía no tiene el guardado de recorridos
        print("Recorridos: el portal aún no los guarda.")
        return []
    hechas, ultimo = [], num_r(desde)
    for x in sorted(r["recorridos"], key=lambda x: num_r(x.get("v"))):
        v, code = str(x.get("v")), str(x.get("code"))
        if not num_r(v) or not CODE.match(code):
            continue
        ultimo = max(ultimo, num_r(v))
        if num_r(en_linea(code)) >= num_r(v):
            continue
        try:
            vec = es_pedido(x.get("datos"))
            if vec is not None:
                anota_pedido(code, v, vec)
                print(f"{v}: pidieron el recorrido de {code}")
                continue
            aplica(code, v, x.get("datos"))
            hechas.append(code)
            print(f"{v}: recorrido de {code} actualizado")
        except (ValueError, OSError, zlib.error) as e:   # uno malo no detiene a los demás ni toca lo que ya está en línea
            print(f"::warning::{v}: el recorrido de {code} no se publicó ({e})")
    if not r["recorridos"]:
        print("Recorridos: el portal ya los guarda; no hay cambios nuevos.")
    if ultimo > num_r(desde):
        estado["recorrido"] = "R-%04d" % ultimo
        json.dump(estado, open(ESTADO, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    return hechas


if __name__ == "__main__":
    if "--archivo" in sys.argv:
        main(archivo=sys.argv[sys.argv.index("--archivo") + 1])
    else:
        import sync_portal
        main(sync_portal.pedir)

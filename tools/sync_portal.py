#!/usr/bin/env python3
"""Publica en el catálogo web lo que se cambió desde el portal del equipo (grgroups.mx/portal).

El portal anota cada cambio en la pestaña "Catálogo web" de la hoja de registros (W-0001, W-0002…):
datos públicos de la casa, sus fotos y el orden de las fotos. Este script toma los cambios nuevos,
actualiza var DATA de index.html, baja las fotos nuevas a fotos/GR-xxx/ y corre tools/build.py.

Lo corre GitHub Actions cada 10 minutos (.github/workflows/portal-catalogo.yml); a mano:

    python3 tools/sync_portal.py            # aplica los cambios nuevos
    python3 tools/sync_portal.py --ver      # solo muestra qué haría

Solo lee datos públicos (los mismos que ya se ven en la web). Lo que ya se aplicó queda en portal/sync.json.
"""
import base64
import datetime
import io
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.parse
import urllib.request

from PIL import Image, ImageOps

sys.dont_write_bytecode = True  # que no quede tools/__pycache__ en el repositorio
import marca  # noqa: E402  (tools/marca.py: marca de agua de GR GROUP en las fotos)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ESTADO = os.path.join(ROOT, "portal", "sync.json")
CODE = re.compile(r"^GR-\d{3,4}$")
CAMPOS = {"name": str, "corto": str, "zona": str, "op": str, "precio": "num", "precioNota": str, "rec": str, "banos": "num",
          "constr": "num", "terr": "num", "credito": str, "creditos": list, "destacados": list, "status": str, "tipo": str}
VALORES = {"op": ("Venta", "Renta"), "status": ("Disponible", "Apartada", "Vendida"), "tipo": ("Casa", "Departamento", "Oficina", "Terreno", "Local")}
ORDEN = ["code", "name", "zona", "op", "precio", "precioNota", "rec", "recN", "banos", "constr", "terr", "credito", "creditos", "destacados",
         "estatus", "agregada", "orden", "video", "fotos", "status", "corto", "portada", "tipo"]


def api_url():
    src = open(os.path.join(ROOT, "portal", "index.html"), encoding="utf-8").read()
    m = re.search(r'PORTAL_API\s*=\s*"(https://script\.google\.com/macros/s/[\w-]+/exec)"', src)
    if not m:
        sys.exit("No encontré PORTAL_API en portal/index.html")
    return m.group(1)


def pedir(params, intentos=3):
    url = api_url() + "?" + urllib.parse.urlencode(params)
    err = None
    for _ in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "grgroup-sync"}), timeout=120) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # red o Apps Script ocupado: se reintenta
            err = e
    raise RuntimeError(f"No pude leer el portal: {err}")


def num_w(i):
    m = re.match(r"^W-(\d+)$", str(i or ""))
    return int(m.group(1)) if m else 0


def leer_data():
    src = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    m = re.search(r"var DATA\s*=\s*(\[.*?\]);\n", src, re.S)
    return src, m, json.loads(m.group(1))


def limpio(k, v):
    t = CAMPOS[k]
    if v is None:
        return None
    if t == "num":
        try:
            n = float(v)
        except (TypeError, ValueError):
            return None
        return int(n) if n == int(n) else n
    if t is list:
        return [x for x in (re.sub(r"[<>]", "", str(x)).strip()[:160] for x in (v if isinstance(v, list) else [])) if x][:12]
    v = re.sub(r"[<>]", "", str(v)).strip()[:300]
    if k in VALORES and v not in VALORES[k]:
        return None
    return v


def rec_n(rec):
    m = re.match(r"\s*(\d+)", str(rec or ""))
    return int(m.group(1)) if m else 0


def nueva(code, data):
    hoy = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-6))).date().isoformat()
    return {"code": code, "name": "", "zona": "", "op": "Venta", "precio": 0, "precioNota": None, "rec": "", "recN": 0, "banos": None,
            "constr": None, "terr": None, "credito": "", "creditos": [], "destacados": [], "estatus": "Disponible", "agregada": hoy,
            "orden": max([h.get("orden") or 0 for h in data] + [0]) + 1, "video": None, "fotos": [], "status": "Disponible", "corto": "",
            "portada": 1, "tipo": "Casa"}


def foto_drive(fid, code):
    r = pedir({"accion": "fotoWeb", "id": fid})
    if not r.get("ok") or str(r.get("code", "")).upper() != code:
        raise ValueError(f"la foto {fid} no está disponible para {code}")
    im = Image.open(io.BytesIO(base64.b64decode(r["b64"])))
    ajena = marca.NOTA_AJENA in marca.nota(im)          # casilla "Ya trae otra marca" del portal: no lleva la de GR GROUP
    im = ImageOps.exif_transpose(im).convert("RGB")      # sin datos del teléfono (ubicación, etc.)
    im.thumbnail((1600, 1600), Image.LANCZOS)
    out = io.BytesIO()
    im.save(out, "JPEG", quality=82, optimize=True, progressive=True, comment=marca.NOTA_AJENA.encode() if ajena else b"")
    return out.getvalue()


def aplicar_fotos(h, refs, estado, solo_ver):
    code = h["code"]
    carpeta = os.path.join(ROOT, "fotos", code)
    previas = list(h.get("fotos") or [])
    nuevas = []
    for ref in refs:
        if ref.startswith("drive:"):
            fid = ref[6:]
            ya = estado["drive"].get(fid)
            if ya and os.path.exists(os.path.join(ROOT, ya)):
                nuevas.append(ya)
                continue
            if solo_ver:
                nuevas.append(f"fotos/{code}/(nueva {fid[:6]})")
                continue
            try:
                jpg = foto_drive(fid, code)
            except Exception as e:   # foto borrada de Drive, de otra casa o dañada: se salta y sigue lo demás
                print(f"  {code}: {e}; la salto")
                continue
            os.makedirs(carpeta, exist_ok=True)
            usados = [int(m.group(1)) for f in os.listdir(carpeta) for m in [re.match(r"^(\d+)\.jpg$", f)] if m]
            ruta = f"fotos/{code}/{max(usados + [(estado.get('numeros') or {}).get(code, 0)]) + 1}.jpg"
            open(os.path.join(ROOT, ruta), "wb").write(jpg)
            estado["drive"][fid] = ruta
            nuevas.append(ruta)
        elif re.match(rf"^fotos/{code}/[\w.-]+\.(jpe?g|png|webp)$", ref, re.I) and os.path.exists(os.path.join(ROOT, ref)):
            nuevas.append(ref)
        else:
            print(f"  {code}: no encontré la foto {ref}; la salto")
    quitadas = [f for f in previas if f not in nuevas and f.startswith(f"fotos/{code}/")]
    if not solo_ver:
        # el número de una foto quitada no se vuelve a usar: las paradas del recorrido 3D guardan sus fotos por número
        nums = [int(m.group(1)) for f in quitadas for m in [re.match(r".*/(\d+)\.jpg$", f)] if m]
        if nums:
            tope = estado.setdefault("numeros", {})
            tope[code] = max(nums + [tope.get(code, 0)])
        for f in quitadas:
            p = os.path.join(ROOT, f)
            if os.path.exists(p):
                os.remove(p)                                   # queda en el historial de git
        estado["drive"] = {k: v for k, v in estado["drive"].items() if v not in quitadas}
    h["fotos"] = nuevas
    h["portada"] = 1
    return len(nuevas), len(quitadas)


def fijar_version_3d():
    """build.py versiona el recorrido 3D con la fecha de sus archivos; en GitHub esa fecha cambia en cada copia.
    Se deja la versión que ya está publicada para no tocar los recorridos sin necesidad."""
    d = os.path.join(ROOT, "recorrido")
    for code in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        p = os.path.join(d, code, "index.html")
        if os.path.exists(p):
            m = re.search(r"tour\.js\?v=(\d+)", open(p, encoding="utf-8").read())
            if m:
                v = int(m.group(1))
                for f in ("visor.js", "tour.js", "tour.css"):
                    if os.path.exists(os.path.join(d, f)):
                        os.utime(os.path.join(d, f), (v, v))
                return


def limpia_3d(code):
    """Una casa que se quita ya no espera su plano: se van su pedido, su borrador y su imagen pendiente."""
    import maqueta3d
    import sync_recorridos as SR
    maqueta3d.quita(code)
    p = SR.lee_pedidos()
    if p.pop(code, None) is not None:
        SR.guarda_pedidos(p)
    b = os.path.join(SR.BORRADORES, code + ".json")
    if os.path.exists(b):
        os.remove(b)


def main():
    solo_ver, estrenan = "--ver" in sys.argv, []
    if not solo_ver:   # recorridos 3D publicados desde el editor; si algo falla ahí, el catálogo sigue igual
        try:
            import sync_recorridos
            estrenan = sync_recorridos.NUEVAS   # casas con su primer recorrido: aunque no cambie nada más, hay que generar su página
            sync_recorridos.main(pedir)
        except Exception as e:
            print(f"::warning::No se pudieron traer los recorridos del editor: {e}")
    estado = {"ultimo": "W-0000", "drive": {}}
    if os.path.exists(ESTADO):
        estado.update(json.load(open(ESTADO, encoding="utf-8")))
    r = pedir({"accion": "catalogoWeb", "desde": estado["ultimo"]})
    if not r.get("ok"):
        sys.exit(f"El portal respondió: {r.get('error')}")
    cambios = sorted([c for c in r.get("cambios") or [] if num_w(c.get("id")) > num_w(estado["ultimo"])], key=lambda c: num_w(c["id"]))
    if not cambios:
        print("Sin cambios nuevos del portal.")
        if estrenan:
            fijar_version_3d()
            subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build.py")], check=True, cwd=ROOT)
            print("Recorrido nuevo en la web:", ", ".join(estrenan))
        return
    src, m, data = leer_data()
    por_code = {h["code"]: h for h in data}
    tocadas, nuevas_fotos, quitadas = [], set(), []
    for c in cambios:
        code = str(c.get("code", "")).upper()
        if not CODE.match(code):
            print(f"{c['id']}: código no válido, lo salto")
            continue
        h = por_code.get(code)
        if (c.get("cambios") or {}).get("quitar"):   # casa borrada del inventario desde el portal
            if h:
                data.remove(h)
                del por_code[code]
                if code in tocadas:
                    tocadas.remove(code)
                quitadas.append(code)
                if not solo_ver:
                    shutil.rmtree(os.path.join(ROOT, "fotos", code), ignore_errors=True)   # queda en el historial de git
                    estado["drive"] = {k: v for k, v in estado["drive"].items() if not v.startswith(f"fotos/{code}/")}
                    limpia_3d(code)
                print(f"{c['id']}: {code} quitada de la web")
            else:
                print(f"{c['id']}: {code} se borró del inventario y no estaba en la web")
            estado["ultimo"] = c["id"]
            continue
        if not h:
            if not c.get("publicar"):
                print(f"{c['id']}: {code} no está en la web y no se pidió publicarla; lo salto")
                continue
            h = nueva(code, data)
            data.append(h)
            por_code[code] = h
            print(f"{c['id']}: {code} nueva en la web")
        for k, v in (c.get("cambios") or {}).items():
            if k in CAMPOS:
                h[k] = limpio(k, v)
        if h.get("status") not in VALORES["status"]:
            h["status"] = "Disponible"
        h["estatus"] = h["status"]
        h["recN"] = rec_n(h.get("rec"))
        h["creditos"] = [x for x in h.get("creditos") or [] if x in ("infonavit", "fovissste", "banco")]
        if not h.get("corto"):
            h["corto"] = re.sub(r"^(casa|departamento|depto\.?)\s+(nueva\s+)?(en\s+)?", "", h.get("name") or "", flags=re.I) or code
        if not h.get("name"):
            h["name"] = ("Departamento" if h.get("tipo") == "Departamento" else "Casa") + " en " + h["corto"]
        if isinstance(c.get("fotos"), list):
            n, q = aplicar_fotos(h, [str(x) for x in c["fotos"]], estado, solo_ver)
            nuevas_fotos.add(code)
            print(f"{c['id']}: {code} con {n} fotos" + (f" ({q} quitadas)" if q else ""))
        if code not in tocadas:
            tocadas.append(code)
        estado["ultimo"] = c["id"]
    if solo_ver:
        print("Casas que cambiarían:", ", ".join(tocadas) or "ninguna", "| que se quitarían:", ", ".join(quitadas) or "ninguna")
        return
    for code in tocadas:   # mismo orden de llaves que las demás casas; las que no se tocaron quedan igual
        h = por_code[code]
        orden = {k: h[k] for k in ORDEN if k in h}
        orden.update({k: v for k, v in h.items() if k not in orden})
        h.clear()
        h.update(orden)
    data_txt = json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")   # nada de lo escrito en el portal puede cerrar la etiqueta <script>
    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(src[:m.start(1)] + data_txt + src[m.end(1):])
    estado["fecha"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    os.makedirs(os.path.dirname(ESTADO), exist_ok=True)
    json.dump(estado, open(ESTADO, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    fijar_version_3d()
    subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build.py"), "--og"] + sorted(c for c in nuevas_fotos if c in por_code), check=True, cwd=ROOT)
    print("Publicadas:", ", ".join(tocadas) or "ninguna", "| Quitadas:", ", ".join(quitadas) or "ninguna")


if __name__ == "__main__":
    main()

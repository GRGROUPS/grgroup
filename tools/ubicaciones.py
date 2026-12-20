#!/usr/bin/env python3
"""Ubicación de cada casa para el mapa del sitio (ubicaciones.json).

Por ahora cada casa va en el centro de su colonia o fraccionamiento ("tipo": "zona"), buscado en
OpenStreetMap (Nominatim) a partir del campo zona de var DATA. Así el mapa nunca enseña el domicilio.

Para poner la ubicación exacta de una casa, escribe a mano en ubicaciones.json:
    "GR-052": {"lat": 20.5512, "lon": -100.4321, "tipo": "exacta"}
Las de tipo "exacta" o "aprox" (puestas a mano) nunca se cambian. Si cambia la zona de una casa,
su ubicación de tipo "zona" se vuelve a buscar.

Lo corre GitHub Actions junto con la sincronización del portal (solo busca las que faltan, 1 por segundo):
    python3 tools/ubicaciones.py
"""
import json
import os
import re
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "ubicaciones.json")
UA = "grgroups.mx catalogo (https://grgroups.mx)"
# zona metropolitana de Querétaro: lo que caiga fuera se descarta
CAJA = (20.30, 20.95, -100.75, -100.05)
REINTENTO_DIAS = 7


def datos():
    src = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    return json.loads(re.search(r"var DATA\s*=\s*(\[.*?\]);\n", src, re.S).group(1))


def limpia(seg):
    seg = re.sub(r"\(.*?\)", "", seg)
    seg = re.sub(r"^\s*(fracc(ionamiento)?\.?|col(onia)?\.?|privada|coto|condominio)\s+", "", seg, flags=re.I)
    return seg.strip(" .")


def intentos(zona):
    partes = [limpia(p) for p in re.sub(r"\(.*?\)|\(.*$", "", zona or "").split(",")]
    # fuera frases como "a 10 min de…", "cerca del…", "sobre…", "por…"
    partes = [p for p in partes if p and not re.match(r"^(a \d|a minutos|cerca|sobre|por |junto|frente|entre|dentro)", p, re.I)]
    if not partes:
        z = re.sub(r"^\s*(por|cerca de|a un lado de)\s+", "", zona or "", flags=re.I).strip()
        return [z + ", Querétaro"] if z else []
    ciudad = partes[-1] if re.search(r"quer[eé]taro|corregidora|marqu[eé]s|huimilpan", partes[-1], re.I) else "Querétaro"
    out = []
    for q in (", ".join(partes), partes[0] + ", " + ciudad, partes[0] + ", Querétaro", (partes[1] + ", " + ciudad) if len(partes) > 2 else ""):
        if q and q not in out:
            out.append(q)
    return out


def busca(q):
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({"format": "json", "limit": 1, "countrycodes": "mx", "q": q})
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "es"})
    with urllib.request.urlopen(req, timeout=20) as r:
        res = json.load(r)
    time.sleep(1.1)
    if not res:
        return None
    la, lo = float(res[0]["lat"]), float(res[0]["lon"])
    if CAJA[0] < la < CAJA[1] and CAJA[2] < lo < CAJA[3]:
        return round(la, 5), round(lo, 5), res[0].get("display_name", "")
    return None


def main():
    try:
        ub = json.load(open(OUT, encoding="utf-8"))
    except Exception:
        ub = {}
    casas = datos()
    vivos = {h["code"] for h in casas}
    cambios = 0
    for k in [k for k in ub if k not in vivos]:
        del ub[k]
        cambios += 1
    hoy = time.time()
    buscadas = 0
    for h in casas:
        code, zona = h["code"], h.get("zona") or ""
        u = ub.get(code)
        if u and u.get("tipo") in ("exacta", "aprox"):
            continue
        if u and u.get("zona") == zona and (u.get("lat") is not None or hoy - u.get("intento", 0) < REINTENTO_DIAS * 86400):
            continue
        if buscadas >= 60:
            break
        nuevo = {"tipo": "zona", "zona": zona, "lat": None, "lon": None, "intento": int(hoy)}
        for q in intentos(zona):
            try:
                r = busca(q)
            except Exception as e:
                print("Nominatim no respondió:", e)
                r = None
            buscadas += 1
            if r:
                nuevo["lat"], nuevo["lon"], nuevo["q"], nuevo["osm"] = r[0], r[1], q, r[2][:160]
                break
        ub[code] = nuevo
        cambios += 1
        print(code, "→", (nuevo["lat"], nuevo["lon"]) if nuevo["lat"] is not None else "sin ubicación", "|", zona)
    if cambios:
        with open(OUT, "w", encoding="utf-8") as f:
            json.dump(dict(sorted(ub.items())), f, ensure_ascii=False, indent=1)
            f.write("\n")
    print(cambios, "cambios en ubicaciones.json")


if __name__ == "__main__":
    main()

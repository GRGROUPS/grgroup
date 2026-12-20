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
import unicodedata
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "ubicaciones.json")
UA = "grgroups.mx catalogo (https://grgroups.mx)"
# zona metropolitana de Querétaro: lo que caiga fuera se descarta
CAJA = (20.30, 20.95, -100.75, -100.05)
REINTENTO_DIAS = 7
VERSION = 3   # al subirla se vuelven a buscar todas las de tipo "zona"


def datos():
    src = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    return json.loads(re.search(r"var DATA\s*=\s*(\[.*?\]);\n", src, re.S).group(1))


def limpia(seg):
    seg = re.sub(r"\(.*?\)", "", seg)
    seg = re.sub(r"^\s*(fracc(ionamiento)?\.?|col(onia)?\.?|privada|coto|condominio|residencial)\s+", "", seg, flags=re.I)
    return seg.strip(" .")


def norm(t):
    t = unicodedata.normalize("NFD", (t or "").lower())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")


def municipio(zona):
    """Municipio que la zona dice expresamente (Corregidora, El Marqués, Huimilpan) o None."""
    z = norm(zona)
    for m in ("corregidora", "marques", "huimilpan"):
        if m in z:
            return m
    return None


def intentos(zona):
    """Lista de (búsqueda, palabras que el resultado debe mencionar)."""
    partes = [limpia(p) for p in re.sub(r"\(.*?\)|\(.*$", "", zona or "").split(",")]
    # fuera frases como "a 10 min de…", "cerca del…", "sobre…", "por…"
    partes = [p for p in partes if p and not re.match(r"^(a \d|a minutos|cerca|sobre|por |junto|frente|entre|dentro)", p, re.I)]
    if not partes:
        z = re.sub(r"^\s*(por|cerca de|a un lado de)\s+", "", zona or "", flags=re.I).strip()
        return [(z + ", Querétaro", [])] if z else []
    ciudad = partes[-1] if re.search(r"quer[eé]taro|corregidora|marqu[eé]s|huimilpan", partes[-1], re.I) else "Querétaro"
    # si la búsqueda deja fuera la colonia de en medio (p. ej. "Ciprés" sin "San Isidro Juriquilla"),
    # el resultado tiene que mencionarla; así no cae en otro "Ciprés" de otro municipio
    medio = [norm(partes[1]).split()[-1]] if len(partes) > 2 else []
    out, vistos = [], set()
    cands = [(", ".join(partes), []), (partes[0] + ", " + ciudad, medio), (partes[0] + ", Querétaro", medio),
             ((partes[1] + ", " + ciudad) if len(partes) > 2 else "", [])]
    # "Torre Momentum Milenio III" → "Milenio III": el edificio no está en el mapa, la colonia sí
    sin_edif = re.sub(r"^(torre|edificio|plaza|corporativo)\s+\S+\s+", "", partes[0], flags=re.I)
    if sin_edif != partes[0]:
        cands.append((sin_edif + ", " + ciudad, []))
    for q, req in cands:
        if q and q not in vistos:
            vistos.add(q)
            out.append((q, req))
    return out


def pista(zona):
    """Lo que dice "por X" o "cerca de X" en la zona (p. ej. "por San José El Alto"), para comprobar el resultado."""
    for seg in re.sub(r"\(.*?\)", "", zona or "").split(","):
        m = re.match(r"^\s*(por|cerca de(l)?|junto a(l)?|a un lado de(l)?)\s+(.+)$", seg.strip(), re.I)
        if m and not re.match(r"^(av|avenida|calle|carretera|libramiento|blvd|boulevard)\b", m.group(5), re.I):
            return m.group(5).strip(" .")
    return None


def km(a, b):
    import math
    dy = (a[0] - b[0]) * 111.0
    dx = (a[1] - b[1]) * 111.0 * math.cos(math.radians(a[0]))
    return (dx * dx + dy * dy) ** 0.5


def busca(q, req, mun):
    """Primer resultado dentro de la zona metropolitana que mencione lo requerido y el municipio que
    dice la zona. Si la zona solo dice "Querétaro", se prefiere uno del municipio de Querétaro."""
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({"format": "json", "limit": 6, "countrycodes": "mx", "q": q})
    rq = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "es"})
    with urllib.request.urlopen(rq, timeout=20) as r:
        res = json.load(r)
    time.sleep(1.1)
    ok = []
    for x in res or []:
        la, lo, dn = float(x["lat"]), float(x["lon"]), x.get("display_name", "")
        n = norm(dn)
        if not (CAJA[0] < la < CAJA[1] and CAJA[2] < lo < CAJA[3]):
            continue
        if any(w not in n for w in req) or (mun and mun not in n):
            continue
        ok.append((round(la, 5), round(lo, 5), dn))
    if not mun:
        ok.sort(key=lambda r: 0 if "municipio de queretaro" in norm(r[2]) else 1)
    return ok[0] if ok else None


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
        if u and u.get("zona") == zona and u.get("v", 1) >= VERSION and (u.get("lat") is not None or hoy - u.get("intento", 0) < REINTENTO_DIAS * 86400):
            continue
        if buscadas >= 150:
            break
        nuevo = {"tipo": "zona", "zona": zona, "lat": None, "lon": None, "intento": int(hoy), "v": VERSION}
        for q, req in intentos(zona):
            try:
                r = busca(q, req, municipio(zona))
            except Exception as e:
                print("Nominatim no respondió:", e)
                r = None
            buscadas += 1
            if r:
                nuevo["lat"], nuevo["lon"], nuevo["q"], nuevo["osm"] = r[0], r[1], q, r[2][:160]
                break
        p = pista(zona)
        if p and nuevo["lat"] is not None:
            try:
                rp = busca(p + ", Querétaro", [], municipio(zona))
                buscadas += 1
            except Exception:
                rp = None
            # si la colonia encontrada queda lejos de la referencia ("por San José El Alto"), es otra colonia
            # con el mismo nombre: mejor marcar la zona de referencia
            if rp and km((nuevo["lat"], nuevo["lon"]), rp[:2]) > 4:
                nuevo["lat"], nuevo["lon"], nuevo["q"], nuevo["osm"] = rp[0], rp[1], p + ", Querétaro", rp[2][:160]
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

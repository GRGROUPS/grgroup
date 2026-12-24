#!/usr/bin/env python3
"""Crea, actualiza y quita las páginas con tarjeta del equipo según el portal.

Pide al portal la lista pública (acción "tarjetas": solo lo que va impreso en cada tarjeta), la deja en
tarjeta/equipo.json y vuelve a generar las páginas con tools/tarjeta.py. Lo corre GitHub Actions junto con el
catálogo (.github/workflows/portal-catalogo.yml). Si el Apps Script todavía no tiene esa acción, no hace nada.
"""
import json
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tarjeta                      # noqa: E402
from sync_portal import pedir      # noqa: E402

SLUG = re.compile(r"^([a-z0-9]+(-[a-z0-9]+)*)?$")
CORREO = re.compile(r"^[^@\s<>\"']+@[^@\s<>\"']+\.[^@\s<>\"']+$")
CAMPOS = ("slug", "nombre", "puesto", "tel", "correo", "dir", "fb", "anti")


def limpia(lista):
    out = []
    for d in lista:
        x = {k: " ".join(re.sub(r"[<>]", "", str(d.get(k) or "")).split())[:80] for k in CAMPOS}
        if SLUG.match(x["slug"]) and x["slug"] != "wallet" and x["nombre"] and CORREO.match(x["correo"]):
            out.append(x)
    return sorted(out, key=lambda x: x["slug"])


def aplicar(lista):
    """Deja equipo.json y las páginas como la lista. Devuelve False si la lista no es de fiar."""
    nueva = limpia(lista)
    if not any(x["slug"] == "" for x in nueva):
        print("La lista no trae la tarjeta principal; no se toca nada.")
        return False
    antes = {}
    if os.path.exists(tarjeta.EQUIPO):
        with open(tarjeta.EQUIPO, encoding="utf-8") as f:
            antes = {x["slug"]: x for x in json.load(f)}
    ahora = {x["slug"] for x in nueva}
    for slug in antes:
        carpeta = os.path.join(tarjeta.ROOT, "tarjeta", slug)
        if slug and slug not in ahora and SLUG.match(slug) and os.path.exists(os.path.join(carpeta, "index.html")):
            shutil.rmtree(carpeta)
            print("quitada:", slug)
    with open(tarjeta.EQUIPO, "w", encoding="utf-8") as f:
        json.dump(nueva, f, ensure_ascii=False, indent=1)
        f.write("\n")
    tarjeta.main({x["slug"] for x in nueva if x["slug"] in antes
                  and (x["nombre"], x["puesto"]) != (antes[x["slug"]]["nombre"], antes[x["slug"]]["puesto"])})
    return True


def main():
    r = pedir({"accion": "tarjetas"})
    if not (r.get("ok") and isinstance(r.get("tarjetas"), list)):
        print("El portal todavía no da la lista de tarjetas.")
        return
    aplicar(r["tarjetas"])


if __name__ == "__main__":
    main()

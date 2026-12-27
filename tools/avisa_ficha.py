#!/usr/bin/env python3
"""Despierta a Claude cuando alguien sube una ficha técnica en el portal (Inventario > Agregar con ficha).

Igual que avisa_claude.py: una publicación (release) por cada ficha que falta leer, y borra las que ya se atendieron. Este repositorio es
público, así que el aviso solo lleva el folio (F-0001): la ficha, quién comparte y la comisión se quedan en el Drive del equipo.
"""
import re

import avisa_claude as A
import sync_portal as S

PRE = "pedido-ficha-"


def main():
    r = S.pedir({"accion": "fichasWeb"})
    if not isinstance(r, dict) or not r.get("ok") or not isinstance(r.get("fichas"), list):
        return print("El portal todavía no manda fichas.")
    faltan = {f"{PRE}{f['id']}-{int(f['vez'])}": f["id"] for f in r["fichas"] if re.fullmatch(r"F-\d{4,6}", str(f.get("id")))}
    hay = {x["tag_name"]: x["id"] for x in A.gh(f"repos/{A.REPO}/releases?per_page=100") if x["tag_name"].startswith(PRE)}
    for tag, folio in faltan.items():
        if tag not in hay:
            A.gh("-X", "POST", f"repos/{A.REPO}/releases", "-f", "tag_name=" + tag, "-f", "target_commitish=main", "-f", "name=Ficha por leer · " + folio,
                 "-f", "body=Pedido desde el portal del equipo. Se borra solo cuando la ficha queda leída.", "-F", "prerelease=true", "-f", "make_latest=false")
            print("Aviso a Claude:", folio)
    for tag, i in hay.items():
        if tag not in faltan:
            A.gh("-X", "DELETE", f"repos/{A.REPO}/releases/{i}")
            A.gh("-X", "DELETE", f"repos/{A.REPO}/git/refs/tags/{tag}")


if __name__ == "__main__":
    main()

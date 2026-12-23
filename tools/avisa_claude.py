#!/usr/bin/env python3
"""Despierta a Claude cuando alguien pide un recorrido 3D: crea una publicación (release) de GitHub por cada pedido y borra las que ya se atendieron.

La tarea programada de Claude que arma los planos está conectada a "Release created" de este repositorio. No se usan issues porque el
repositorio es público y cualquiera podría abrir uno; una publicación solo la crea quien puede escribir aquí. Usa el GH_TOKEN de Actions.
"""
import json
import os
import subprocess

import sync_recorridos as R

REPO, PRE = os.environ["GITHUB_REPOSITORY"], "pedido-3d-"


def gh(*a):
    r = subprocess.run(["gh", "api", *a], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr.strip()[:300])
    return json.loads(r.stdout) if r.stdout.strip() else None


def main():
    faltan = {PRE + c + "-" + p["v"]: c for c, p in R.lee_pedidos().items() if p.get("estado") == "pedido"}
    hay = {x["tag_name"]: x["id"] for x in gh(f"repos/{REPO}/releases?per_page=100") if x["tag_name"].startswith(PRE)}
    for tag, code in faltan.items():
        if tag not in hay:
            gh("-X", "POST", f"repos/{REPO}/releases", "-f", "tag_name=" + tag, "-f", "target_commitish=main", "-f", "name=Pedido de recorrido 3D · " + code,
               "-f", "body=Pedido desde el portal del equipo. Se borra solo cuando el plano queda listo.", "-F", "prerelease=true", "-f", "make_latest=false")
            print("Aviso a Claude:", code)
    for tag, i in hay.items():
        if tag not in faltan:
            gh("-X", "DELETE", f"repos/{REPO}/releases/{i}")
            gh("-X", "DELETE", f"repos/{REPO}/git/refs/tags/{tag}")


if __name__ == "__main__":
    main()

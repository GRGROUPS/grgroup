#!/usr/bin/env python3
"""Borradores de recorridos 3D armados desde las fotos (botón "Generar Recorrido 3D" del portal).

  python3 tools/borradores3d.py pendientes              casas que esperan su plano, con sus datos y fotos
  python3 tools/borradores3d.py revisa GR-058 a.json    revisa un borrador antes de mandarlo (forma, puertas, muebles, medidas)
  python3 tools/borradores3d.py plano a.json salida.png dibuja cada planta vista de arriba, para revisarla a ojo
  python3 tools/borradores3d.py recibe origin/claude/x  (GitHub Actions) toma los borradores de una rama y los deja en el portal

Un borrador es portal/borradores/GR-xxx.json: {"levels": [...], "stops": [...]}, puro JSON.
Si de plano no se puede armar, en su lugar va {"error": "motivo corto"}.
"""
import json
import os
import subprocess
import sys

import sync_recorridos as R

ROOT = R.ROOT
DIR = "portal/borradores/"
MAX = 1_500_000


def lee_texto(txt):
    R.exige(len(txt) <= MAX, "es demasiado grande")
    return json.loads(txt, parse_constant=lambda c: R.exige(False, "número no válido"))


def revisa(code, t, casa):
    """La forma la revisa sync_recorridos; aquí, además, lo que haría que la casa se viera mal. Regresa los avisos."""
    R.revisa(t)
    avisos, fotos = [], len(casa.get("fotos") or [])
    for i, s in enumerate(t["stops"]):
        for f in s.get("f") or []:
            R.exige(isinstance(f, int) and 1 <= f <= fotos, f"parada {i + 1}: la foto {f} no existe")
        R.exige("dist" in s and "fov" in s, f"parada {i + 1}: falta dist o fov")
    area = 0
    for i, n in enumerate(t["levels"]):
        p, d = n["plan"], f"nivel {i + 1}"
        R.exige(p.get("floors") and p.get("walls") and isinstance(p.get("center"), list), d + ": faltan pisos, muros o center")
        R.exige(all(isinstance(r, list) and len(r) == 3 for r in n.get("rooms") or []), d + ": letreros")
        xs = [w["c"] for w in p["walls"] if w["ax"] == "z"] + [v for w in p["walls"] if w["ax"] == "x" for v in (w["from"], w["to"])]
        zs = [w["c"] for w in p["walls"] if w["ax"] == "x"] + [v for w in p["walls"] if w["ax"] == "z" for v in (w["from"], w["to"])]
        R.exige(max(xs) - min(xs) <= 60 and max(zs) - min(zs) <= 80, d + ": medidas fuera de lugar")
        area += sum(abs((f[2] - f[0]) * (f[3] - f[1])) for f in p["floors"])
        for w in p["walls"]:
            R.exige(w["to"] > w["from"], d + ": un muro está al revés")
            prev = None
            for a in sorted(w.get("open") or [], key=lambda a: a["from"]):
                R.exige(w["from"] - .01 <= a["from"] < a["to"] <= w["to"] + .01, f"{d}: una puerta o ventana se sale de su muro ({w['ax']}={w['c']})")
                R.exige(prev is None or a["from"] >= prev - .01, f"{d}: dos huecos encimados en el muro {w['ax']}={w['c']}")
                R.exige(a.get("kind") in ("window", "door", "gap", "glassdoor"), d + ": tipo de hueco")
                R.exige(a.get("head", 2.1) <= w.get("h", 2.5) + .01, f"{d}: un hueco es más alto que su muro ({w['ax']}={w['c']})")
                prev = a["to"]
        for it in p.get("items") or []:
            if it[0] == "camioneta":
                continue
            if not (min(xs) - .3 <= it[1] <= max(xs) + .3 and min(zs) - 8 <= it[2] <= max(zs) + 8):
                avisos.append(f"{d}: {it[0]} en ({it[1]}, {it[2]}) queda fuera de la casa")
            for w in p["walls"]:   # el centro de un mueble grande no puede caer en un muro
                c, u = (it[1], it[2]) if w["ax"] == "z" else (it[2], it[1])
                if it[0] in ("mesa", "mesaCentro") and abs(c - w["c"]) < .15 and w["from"] < u < w["to"]:
                    avisos.append(f"{d}: {it[0]} en ({it[1]}, {it[2]}) está sobre un muro")
        if not p.get("hq"):
            avisos.append(d + ": falta hq: true")
    try:
        m2 = float(casa.get("constr") or 0)
        if m2 and not .75 <= area / m2 <= 1.3:
            avisos.append(f"los pisos suman {area:.0f} m² y la casa tiene {m2:.0f} m² de construcción")
    except (TypeError, ValueError):
        pass
    return avisos


def plano(t, salida):
    from PIL import Image, ImageDraw, ImageFont
    K, M, hojas = 70, 60, []
    letra = ImageFont.load_default(15)
    for n in t["levels"]:
        p = n["plan"]
        pts = [(w["c"], v) if w["ax"] == "z" else (v, w["c"]) for w in p["walls"] for v in (w["from"], w["to"])]
        x0, z0, x1, z1 = min(a for a, _ in pts), min(b for _, b in pts), max(a for a, _ in pts), max(b for _, b in pts)
        im = Image.new("RGB", (int((x1 - x0) * K) + 2 * M, int((z1 - z0) * K) + 2 * M + 20), "white")
        g = ImageDraw.Draw(im)
        P = lambda x, z: (M + (x - x0) * K, M + (z1 - z) * K)   # la calle queda abajo
        for f in p["floors"]:
            a, b = P(f[0], f[3]), P(f[2], f[1])
            g.rectangle([a, b], fill="#efe9dc")
        for k in range(int(x0), int(x1) + 1):
            g.line([P(k, z0), P(k, z1)], fill="#ded8ca")
            g.text((P(k, z0)[0], im.height - 40), str(k), fill="#999", font=letra)
        for k in range(int(z0), int(z1) + 1):
            g.line([P(x0, k), P(x1, k)], fill="#ded8ca")
            g.text((8, P(x0, k)[1] - 8), str(k), fill="#999", font=letra)
        for w in p["walls"]:
            q = lambda v: P(w["c"], v) if w["ax"] == "z" else P(v, w["c"])
            g.line([q(w["from"]), q(w["to"])], fill="#222", width=8)
            for a in w.get("open") or []:
                g.line([q(a["from"]), q(a["to"])], fill={"window": "#3b8edb", "glassdoor": "#35b3c9", "door": "#c0392b", "gap": "#efe9dc"}[a["kind"]], width=8)
        for it in p.get("items") or []:
            if it[0] in ("plafon", "tapete"):
                continue
            x, z = P(it[1], it[2])
            g.ellipse([x - 4, z - 4, x + 4, z + 4], fill="#8e44ad")
            g.text((x + 6, z - 8), it[0], fill="#8e44ad", font=letra)
        for r in n.get("rooms") or []:
            x, z = P(r[1], r[2])
            g.text((x - 20, z + 8), r[0], fill="#0a5c2b", font=letra)
        g.text((M, 20), n.get("n") or "Planta", fill="#000", font=letra)
        hojas.append(im)
    tot = Image.new("RGB", (sum(h.width for h in hojas), max(h.height for h in hojas)), "white")
    x = 0
    for h in hojas:
        tot.paste(h, (x, 0))
        x += h.width
    tot.save(salida)


def pendientes():
    casas, out = R.casas(), []
    for code, p in sorted(R.lee_pedidos().items(), key=lambda kv: kv[1].get("fecha", "")):
        h = casas.get(code)
        if p.get("estado") != "pedido" or not h:
            continue
        out.append(dict({k: h.get(k) for k in ("code", "name", "zona", "tipo", "rec", "banos", "constr", "terr", "destacados")}, pedido=p["v"],
                        fotos=[f"{i + 1}: {f}" for i, f in enumerate(h.get("fotos") or [])]))
    return out


def git(*a):
    return subprocess.run(["git", *a], cwd=ROOT, check=True, capture_output=True, text=True).stdout


def recibe(rama):
    """Solo toma los borradores que se pidieron, y solo como datos: de la rama no se corre ni se copia nada más."""
    cambios = [x for x in git("diff", "--name-only", "--diff-filter=AM", "HEAD..." + rama).splitlines() if x]
    casas, pedidos, hechas = R.casas(), R.lee_pedidos(), []
    for f in cambios:
        code = f[len(DIR):-5] if f.startswith(DIR) and f.endswith(".json") else ""
        if not R.CODE.match(code):
            print(f"{f}: no es un borrador, no se toma")
            continue
        p = pedidos.get(code)
        if not p or p.get("estado") != "pedido" or code not in casas:
            print(f"{code}: nadie lo está esperando, no se toma")
            continue
        p.pop("nota", None)
        try:
            t = lee_texto(git("show", f"{rama}:{f}"))
            if isinstance(t, dict) and set(t) == {"error"}:
                p.update(estado="error", nota=str(t["error"])[:200].replace("<", "").replace(">", ""))
            else:
                if isinstance(t, dict):
                    t.pop("vec", None)   # la ciudad de alrededor es la que se eligió en el portal, no la decide quien arma el plano
                for a in revisa(code, t, casas[code]):
                    print(f"::warning::{code}: {a}")
                if p.get("vec"):
                    t["vec"] = R.revisa_vec(p["vec"])
                os.makedirs(R.BORRADORES, exist_ok=True)
                with open(os.path.join(R.BORRADORES, code + ".json"), "w", encoding="utf-8") as o:
                    o.write(json.dumps(t, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n")
                p["estado"] = "listo"
        except (ValueError, KeyError, TypeError, IndexError, subprocess.CalledProcessError) as e:
            print(f"::warning::{code}: el borrador no sirve ({e})")
            p.update(estado="error", nota="El plano llegó con errores.")
        p["fecha"] = R.ahora()
        hechas.append(code)
        print(f"{code}: {p['estado']}")
    if hechas:
        R.guarda_pedidos(pedidos)
    return hechas


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["pendientes"]:
        print(json.dumps(pendientes(), ensure_ascii=False, indent=1))
    elif a[:1] == ["revisa"] and len(a) == 3:
        try:
            av = revisa(a[1], lee_texto(open(a[2], encoding="utf-8").read()), R.casas()[a[1]])
        except (ValueError, KeyError, TypeError, IndexError) as e:
            sys.exit(f"No pasa: {e}")
        print("\n".join(["Pasa la revisión."] + ["Aviso: " + x for x in av]))
    elif a[:1] == ["plano"] and len(a) == 3:
        plano(lee_texto(open(a[1], encoding="utf-8").read()), a[2])
    elif a[:1] == ["recibe"] and len(a) == 2:
        recibe(a[1])
    else:
        sys.exit(__doc__)

"""Páginas de búsqueda para Google (casas con Infonavit, por zona, por precio, departamentos).

Cada página junta las casas disponibles que cumplen un filtro, con un título y una descripción
pensados para lo que la gente escribe en Google ("casas en venta en Juriquilla", "casas con
Infonavit en Querétaro"...). Las genera tools/build.py junto con las fichas; no se editan a mano.
Una página con menos de MIN casas no se publica (se borra si ya existía), para no dejar páginas casi vacías.
"""
import json
import os
import re

MIN = 3


def js_(x):
    """JSON para poner dentro de <script>: sin "<", para que ningún texto del portal pueda cerrar la etiqueta."""
    return json.dumps(x, ensure_ascii=False).replace("<", "\\u003c")


def _venta(h):
    return h["op"] == "Venta"


def _cred(h, c):
    return c in (h.get("creditos") or [])


# slug, h1 (el de la pantalla), título para Google, descripción (la de la vista previa al compartir), filtro, frase de la entrada.
# google: descripción para Google, si es distinta de desc; tema: de qué trata la página, para los datos estructurados.
# Cada página busca una sola cosa en Google: que dos no repitan el mismo título ni la misma descripción.
GUIAS = [
    dict(slug="casas-con-infonavit-queretaro",
         h1="Casas en venta en Querétaro con crédito Infonavit",
         title="Casas Infonavit en venta en Querétaro, desde {min} | GR GROUP",
         google="Venta de casas Infonavit en Querétaro: {n} casas y departamentos que aceptan tu crédito, desde {min}. Te asesoramos de la precalificación a la escritura.",
         tema="Crédito Infonavit",
         desc="{n} casas y departamentos en venta en Querétaro que aceptan crédito Infonavit, desde {min}. Fotos, precios, recorridos 3D y asesoría en tu trámite.",
         filtro=lambda h: _venta(h) and _cred(h, "infonavit"),
         entrada="Todas aceptan crédito Infonavit. Te asesoramos con tu crédito desde la precalificación hasta la escritura.",
         corto="Con Infonavit"),
    dict(slug="casas-con-fovissste-queretaro",
         h1="Casas en venta en Querétaro con crédito Fovissste",
         title="Casas Fovissste en venta en Querétaro, desde {min} | GR GROUP",
         tema="Crédito Fovissste",
         desc="{n} casas y departamentos en venta en Querétaro que aceptan crédito Fovissste, desde {min}. Mira fotos y precios y agenda tu visita.",
         filtro=lambda h: _venta(h) and _cred(h, "fovissste"),
         entrada="Todas aceptan crédito Fovissste.",
         corto="Con Fovissste"),
    dict(slug="casas-economicas-queretaro",
         h1="Casas en venta en Querétaro de hasta $1,500,000",
         title="Casas en venta en Querétaro de hasta 1.5 millones | GR GROUP",
         google="{n} casas y departamentos económicos en venta en Querétaro, de {min} a $1,500,000 MXN, del más barato al más caro. Fotos, precios y visitas por WhatsApp.",
         tema="Casas económicas de hasta 1.5 millones de pesos",
         desc="{n} casas y departamentos en venta en Querétaro de hasta $1,500,000 MXN, desde {min}. Muchas aceptan Infonavit. Fotos, precios y visitas por WhatsApp.",
         filtro=lambda h: _venta(h) and h["precio"] <= 1500000,
         entrada="Casas y departamentos de hasta $1,500,000 MXN, del más barato al más caro.",
         corto="Hasta $1,500,000"),
    dict(slug="casas-en-venta-juriquilla",
         h1="Casas en venta en Juriquilla, Querétaro",
         title="Casas en venta en Juriquilla, Querétaro · desde {min} | GR GROUP",
         desc="{n} casas en venta en Juriquilla y San Isidro Juriquilla, Querétaro, desde {min}. Fotos, precios, recorridos 3D y visitas por WhatsApp.",
         filtro=lambda h: _venta(h) and re.search(r"Juriquilla,", h["zona"]),
         entrada="Casas en Juriquilla y San Isidro Juriquilla, al norte de Querétaro.",
         corto="Juriquilla"),
    dict(slug="casas-en-venta-corregidora",
         h1="Casas en venta en Corregidora, Querétaro",
         title="Casas en venta en Corregidora, Querétaro · desde {min} | GR GROUP",
         desc="{n} casas en venta en Corregidora, Querétaro, desde {min}. Fotos, precios, recorridos 3D y visitas por WhatsApp.",
         filtro=lambda h: _venta(h) and "Corregidora" in h["zona"],
         entrada="Casas en el municipio de Corregidora, al sur de la ciudad de Querétaro.",
         corto="Corregidora"),
    dict(slug="casas-en-venta-el-marques",
         h1="Casas en venta en El Marqués, Querétaro",
         title="Casas en venta en El Marqués, Querétaro · desde {min} | GR GROUP",
         desc="{n} casas en venta en El Marqués, Querétaro (Zákia, Real Solare, Capital Sur), desde {min}. Fotos, precios y visitas por WhatsApp.",
         filtro=lambda h: _venta(h) and "Marqués" in h["zona"],
         entrada="Casas en el municipio de El Marqués, al oriente de la ciudad de Querétaro.",
         corto="El Marqués"),
    dict(slug="departamentos-en-venta-queretaro",
         h1="Departamentos en venta en Querétaro",
         title="Departamentos en venta en Querétaro · desde {min} | GR GROUP",
         desc="{n} departamentos en venta en Querétaro, desde {min}. Fotos, precios, créditos que aceptan y visitas por WhatsApp.",
         filtro=lambda h: _venta(h) and (h.get("tipo") or "") == "Departamento",
         entrada="Departamentos en venta en la ciudad de Querétaro.",
         corto="Departamentos"),
]

CSS_EXTRA = """
.intro{color:var(--mut);max-width:700px;margin:0 0 6px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:22px 18px;margin:22px 0 8px}
.card{display:block;text-decoration:none}.card img{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:var(--r);background:var(--bg);display:block}
.card .cp{display:block;margin-top:10px;font-size:20px;font-weight:800;color:var(--marino);font-variant-numeric:tabular-nums}
.card b{display:block;font-weight:700;color:var(--marino);margin-top:2px}.card span{display:block;color:var(--mut);font-size:15px}
.card:hover b{text-decoration:underline}
.mas{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}.mas a{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border:1.5px solid var(--line2);border-radius:var(--r);text-decoration:none;font-weight:600;color:var(--marino)}
.mas a:hover{border-color:var(--marino)}
"""


def lista(casas):
    """[(guía, casas que le tocan)] de las guías que se publican."""
    out = []
    for g in GUIAS:
        cs = sorted((h for h in casas if g["filtro"](h)), key=lambda h: h["precio"])
        if len(cs) >= MIN:
            out.append((g, cs))
    return out


def guia_de(h, publicadas):
    """La primera guía de zona o tipo (no de crédito ni precio) donde sale la casa, para las migas de pan."""
    for g, cs in publicadas:
        if g["slug"].startswith(("casas-en-venta-", "departamentos-")) and any(o["code"] == h["code"] for o in cs):
            return g
    return None


def enlaces(publicadas, pre):
    return "".join(f'<a href="{pre}{g["slug"]}/">{g["corto"]}</a>' for g, _ in publicadas)


def _thumb(f):
    d, n = os.path.split(f)
    return d + "/t/" + os.path.splitext(n)[0] + ".jpg"


def page(g, cs, publicadas, k):
    """k: funciones y constantes de build.py (esc, money, num, price_txt, cover, CSS, BASE, ROOT)."""
    esc, money, num, price_txt, cover, BASE = k["esc"], k["money"], k["num"], k["price_txt"], k["cover"], k["BASE"]
    url = BASE + g["slug"] + "/"
    mn = money(min(h["precio"] for h in cs))
    title = g["title"].format(n=len(cs), min=mn)
    desc = g["desc"].format(n=len(cs), min=mn)
    desc_g = g.get("google", g["desc"]).format(n=len(cs), min=mn)
    cards = ""
    for h in cs:
        f = cover(h)
        t = _thumb(f) if f and os.path.exists(os.path.join(k["ROOT"], _thumb(f))) else f
        bits = []
        r = (h.get("rec") or "").split(" ")[0] if h.get("rec") else ""
        if r:
            bits.append(f"{r} rec.")
        if h.get("banos") is not None:
            bits.append(f"{num(h['banos'])} {'baño' if float(h['banos']) == 1 else 'baños'}")
        if h.get("constr"):
            bits.append(f"{num(h['constr'])} m²")
        cred = h.get("credito") or ""
        cred = "" if re.search(r"confirmar|no aplica", cred, re.I) else cred
        cards += (f'<a class="card" href="../casa/{h["code"]}/">'
                  + (f'<img src="../{t}" alt="{esc(h["name"])}, en venta" loading="lazy" width="720" height="540">' if t else "")
                  + f'<span class="cp">{price_txt(h)}</span><b>{esc(h["name"])}</b>'
                  + f'<span>{esc(" · ".join(bits))}</span><span>{esc(h["zona"])}</span>'
                  + (f'<span>{esc(cred)}</span>' if cred else "") + "</a>")
    otras = [(o, ocs) for o, ocs in publicadas if o["slug"] != g["slug"]]
    ld = [
        {"@context": "https://schema.org", "@type": "CollectionPage", "name": g["h1"], "url": url, "description": desc_g,
         "inLanguage": "es-MX", "isPartOf": {"@type": "WebSite", "name": "GR GROUP", "url": BASE},
         "mainEntity": {"@type": "ItemList", "numberOfItems": len(cs), "itemListElement": [
             {"@type": "ListItem", "position": i + 1, "url": BASE + "casa/" + h["code"] + "/", "name": h["name"]} for i, h in enumerate(cs)]}},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Inicio", "item": BASE},
            {"@type": "ListItem", "position": 2, "name": g["h1"], "item": url}]},
    ]
    if g.get("tema"):
        ld[0]["about"] = {"@type": "Thing", "name": g["tema"]}
    og = BASE + _thumb(cover(cs[0])) if cover(cs[0]) else BASE + "og.jpg"
    return f"""<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc_g)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="GR GROUP · Tu hogar ahora"><meta property="og:locale" content="es_MX">
<meta property="og:title" content="{esc(g['h1'])} | GR GROUP">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{og}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="../icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&amp;display=swap">
{"".join(f'<script type="application/ld+json">{js_(x)}</script>' for x in ld)}
<style>{k["CSS"]}{CSS_EXTRA}</style></head>
<body>
<header><div class="w"><a href="../"><img src="../logo-w.png" width="346" height="120" alt="GR GROUP, inicio"></a><nav aria-label="Principal"><a href="../#casas">Casas</a><a class="op" href="../#venta">Venta</a><a class="op" href="../#renta">Renta</a><a class="ag" href="../#registro">Agendar visita</a></nav></div></header>
<main class="w" style="max-width:1200px">
<p class="eb"><a href="../">Inicio</a> › {esc(g["corto"])}</p>
<h1>{esc(g["h1"])}</h1>
<p class="intro">{len(cs)} {"opciones" if len(cs) != 1 else "opción"} desde {mn} MXN. {esc(g["entrada"])} Mira las fotos, los precios y los recorridos 3D, y agenda tu visita por WhatsApp.</p>
<div class="grid">{cards}</div>
{f'<h2>Otras búsquedas</h2><nav class="mas" aria-label="Otras búsquedas">{"".join(f"""<a href="../{o["slug"]}/">{esc(o["h1"].replace(", Querétaro", "").replace(" en Querétaro", ""))}</a>""" for o, _ in otras)}<a href="../">Todas las casas</a></nav>' if otras else ''}
</main>
<footer><div class="w"><div class="fcols">
<div><img src="../logo-w.png" width="346" height="120" alt="GR GROUP"></div>
<div><b>Casas</b><a href="../#casas">Todas las casas</a><a href="../#venta">En venta</a><a href="../#renta">En renta</a></div>
<div><b>Contacto</b><span>Iñaki Guerra</span><a href="tel:+524421035902">442 103 5902</a><a href="mailto:contacto@grgroups.mx">contacto@grgroups.mx</a><span>Oficinas en Central Park, Querétaro</span></div>
</div>
<p class="legal">Precios en pesos mexicanos. Pueden cambiar mientras no los acordemos contigo: te confirmamos precio y disponibilidad antes de apartar. No incluyen gastos de escrituración, impuestos ni avalúo. El crédito está sujeto a aprobación y, en operaciones con crédito, el precio total se determinará en función de los montos variables de los conceptos de crédito y de los gastos notariales. Las fotos y la información son de referencia. Algunas casas se comercializan en colaboración con otros asesores y desarrolladores. <a href="../privacidad/">Aviso de privacidad</a> · <a href="../terminos/">Términos y condiciones</a></p>
<p class="copy">Copyright © 2026 GR GROUP<br>Tu hogar ahora. Todos los derechos reservados.</p></div></footer>
<script src="../campana.js?v=1" defer></script>
</body></html>
"""


def escribir(casas, k):
    """Escribe las guías publicadas, borra las que ya no tienen casas suficientes y regresa la lista."""
    publicadas = lista(casas)
    vivas = {g["slug"] for g, _ in publicadas}
    for g in GUIAS:
        d = os.path.join(k["ROOT"], g["slug"])
        if g["slug"] not in vivas and os.path.exists(os.path.join(d, "index.html")):
            os.remove(os.path.join(d, "index.html"))
            if not os.listdir(d):
                os.rmdir(d)
    for g, cs in publicadas:
        d = os.path.join(k["ROOT"], g["slug"])
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(page(g, cs, publicadas, k))
    return publicadas

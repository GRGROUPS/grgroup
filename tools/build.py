#!/usr/bin/env python3
"""Genera las páginas por casa (casa/GR-xxx/index.html), sus vistas previas (og.jpg)
y el sitemap.xml a partir de los datos (var DATA) de index.html.

Uso, desde la raíz del repositorio, cada vez que se agregue, cambie o quite una casa:

    python3 tools/build.py                 # páginas + sitemap; og.jpg si falta o si cambió precio, datos o portada
    python3 tools/build.py --og GR-007     # además rehace la vista previa de esas casas

Las páginas por casa son páginas reales (sin redirección) para que Google las indexe
y para que el enlace compartido por WhatsApp abra rápido.
"""
import datetime
import hashlib
import html
import json
import os
import re
import shutil
import sys

from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True  # que no quede tools/__pycache__ en el repositorio
import marca  # noqa: E402  (tools/marca.py: marca de agua de GR GROUP en las fotos)
import guias  # noqa: E402  (tools/guias.py: páginas de búsqueda para Google)
import inicio  # noqa: E402  (tools/inicio.py: el inicio escrito en el HTML para Google)
import maqueta3d  # noqa: E402  (tools/maqueta3d.py: imagen de la maqueta en las tarjetas)
PUBLICADAS = []  # guías que se publican; las llena main() antes de escribir las fichas
BASE = "https://grgroups.mx/"


# versión de los archivos del recorrido 3D: cambia cuando cambian, para que el navegador no use una copia vieja
VER = str(int(max(os.path.getmtime(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "recorrido", f))
                  for f in ("visor.js", "tour.js", "tour.css", "llegada.js", "../mapa3d.js"))))


def js_(x):
    """JSON para poner dentro de <script>: sin "<", para que ningún texto del portal pueda cerrar la etiqueta."""
    return json.dumps(x, ensure_ascii=False).replace("<", "\\u003c")


def esc(s):
    return html.escape(str(s), quote=True)


def money(n):
    return "$" + f"{round(n):,}"


def num(n):
    s = str(n)
    return re.sub(r"\.0+$", "", s)


def _ic(p):
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'


IC_BED = _ic('<path d="M3 18V7M21 18v-5a3 3 0 0 0-3-3H9v4M3 13h18M3 18h18"/><circle cx="6.5" cy="10.5" r="1.5"/>')
IC_BATH = _ic('<path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3zM6 12V6a2 2 0 0 1 3.5-1.3M7 19l-1 2M17 19l1 2"/>')
IC_AREA = _ic('<path d="M4 4h16v16H4zM4 9h5M15 20v-5M9 4v5M20 15h-5"/>')
CHK_SVG = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg> '


def load():
    src = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    data = json.loads(re.search(r"var DATA\s*=\s*(\[.*?\]);\n", src, re.S).group(1))
    wa = re.search(r'var WA = "(\d+)"', src).group(1)
    return [h for h in data if h.get("status") == "Disponible"], wa


def cover(h):
    f = h.get("fotos") or []
    return f[min(h.get("portada") or 1, len(f)) - 1] if f else ""


def price_txt(h):
    if h["op"] == "Renta":
        return money(h["precio"]) + " MXN al mes"
    desde = "desde " if re.search("desde", h.get("precioNota") or "", re.I) else ""
    return desde + money(h["precio"]) + " MXN"


def nota(h):
    n = h.get("precioNota") or ""
    return "" if re.match(r"^precio desde$", n, re.I) else n


def pago(h):
    return "Se confirma al agendar" if re.search("confirmar", h.get("credito") or "", re.I) else h.get("credito") or ""


def wa_url(wa, text):
    from urllib.parse import quote
    return "https://wa.me/" + wa + "?text=" + quote(text)


FONT = os.path.join(ROOT, "tools", "fonts", "Archivo.ttf")


def _font(size, peso, ancho=100):
    from PIL import ImageFont
    try:
        f = ImageFont.truetype(FONT, size)
        try:
            f.set_variation_by_axes([peso, ancho])
        except Exception:
            pass
        return f
    except Exception:
        for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
        return ImageFont.load_default()


def og_lineas(h):
    """Lo que se lee en la vista previa al compartir: operación, precio y recámaras/baños/zona."""
    precio = money(h["precio"]) + " MXN" + (" al mes" if h["op"] == "Renta" else "")
    if h["op"] != "Renta" and re.search("desde", h.get("precioNota") or "", re.I):
        precio = "Desde " + precio
    det = []
    if h.get("recN"):
        det.append(f'{h["recN"]} rec.')
    if h.get("banos"):
        det.append(f'{num(h["banos"])} {"baño" if float(h["banos"]) == 1 else "baños"}')
    zona = re.sub(r"\s*\(.*?\)", "", h.get("zona") or "").strip()
    partes = [x.strip() for x in zona.split(",") if x.strip()]
    if len(partes) > 2:
        zona = ", ".join(partes[:2])
    tipo = (h.get("tipo") or "Casa").upper()
    return f'{tipo} EN {h["op"].upper()}', precio, det, zona


def og_firma(h):
    return "og2|" + cover(h) + "|" + "|".join(str(x) for x in og_lineas(h))


def og_version(h):
    import hashlib
    return hashlib.sha1(og_firma(h).encode("utf-8")).hexdigest()[:8]


def og_fondo(h):
    return os.path.join(ROOT, "casa", h["code"], "og-fondo.jpg")


def og_recorte(im, marcada=False):
    """Recorte de 1200x630 para la vista previa."""
    w, hh = im.size
    scale = max(1200 / w, 630 / hh)
    im = im.resize((round(w * scale), round(hh * scale)), Image.LANCZOS)
    w, hh = im.size
    left, top = (w - 1200) // 2, round((hh - 630) * 0.35)
    if marcada:
        top = max(0, min(hh - 630, round(hh / 2) - 240))
    return im.crop((left, top, left + 1200, top + 630))


def make_og_fondo(h):
    """Antes de marcar una portada nueva se guarda su recorte para la vista previa, con la marca arriba de donde va el precio
    (al centro la taparía el texto). Así la vista previa se puede rehacer cuando cambie el precio."""
    c = cover(h)
    p = os.path.join(ROOT, c) if c else ""
    if not p or not os.path.exists(p):
        return
    im = Image.open(p)
    if not marca.le_toca(c):
        return
    im = marca.poner(og_recorte(ImageOps.exif_transpose(im).convert("RGB")), ancho=430, cy=222)
    os.makedirs(os.path.dirname(og_fondo(h)), exist_ok=True)
    im.save(og_fondo(h), "JPEG", quality=84, optimize=True, progressive=True, comment=c.encode("utf-8"))


def make_og(h, force):
    """Vista previa para WhatsApp y Facebook (1200x630): la foto de portada con operación, precio,
    recámaras, baños y zona. El texto va centrado para que se lea también si WhatsApp la recorta en cuadro.
    Se rehace sola cuando cambia la portada, el precio o los datos (la firma va en el comentario del JPEG)."""
    from PIL import ImageDraw
    out = os.path.join(ROOT, "casa", h["code"], "og.jpg")
    firma = og_firma(h)
    if os.path.exists(out) and not force:
        try:
            if Image.open(out).info.get("comment", b"").decode("utf-8", "ignore") == firma:
                return
        except Exception:
            pass
    c = cover(h)
    if not c or not os.path.exists(os.path.join(ROOT, c)):
        return
    im = Image.open(os.path.join(ROOT, c))
    if marca.nota(im) == marca.NOTA:
        fondo = Image.open(og_fondo(h)) if os.path.exists(og_fondo(h)) else None
        if fondo and marca.nota(fondo) == c:
            im = fondo.convert("RGB")       # el mismo encuadre de siempre, con la marca arriba del precio
        else:                               # portada que ya estaba marcada: el recorte deja su marca completa, arriba del precio
            im = og_recorte(im.convert("RGB"), marcada=True)
    else:
        im = og_recorte(im.convert("RGB"))  # trae la marca de otro sitio: sale tal cual
    # degradado oscuro abajo para que el texto se lea sobre cualquier foto
    capa = Image.new("RGBA", (1200, 630), (0, 0, 0, 0))
    px = capa.load()
    for y in range(250, 630):
        a = round(225 * ((y - 250) / 380) ** 1.35)
        for x in range(1200):
            px[x, y] = (24, 27, 46, a)
    im = Image.alpha_composite(im.convert("RGBA"), capa)
    d = ImageDraw.Draw(im)
    etq, precio, det, zona = og_lineas(h)

    def centro(y, txt, f, fill, maxw=1120):
        while d.textlength(txt, font=f) > maxw and len(txt) > 4:
            txt = txt[:-2].rstrip(" ,·") + "…"
        d.text(((1200 - d.textlength(txt, font=f)) / 2, y), txt, font=f, fill=fill)

    # etiqueta naranja (como en el sitio)
    fe = _font(26, 750, 100)
    tw = d.textlength(etq, font=fe)
    x0 = (1200 - tw) / 2 - 16
    d.rounded_rectangle((x0, 392, x0 + tw + 32, 434), radius=6, fill=(253, 102, 23))
    d.text((x0 + 16, 398), etq, font=fe, fill=(24, 27, 46))
    centro(444, precio, _font(78, 800, 82), (255, 255, 255))
    linea = "  ·  ".join(det + ([zona] if zona else []))
    centro(548, linea, _font(34, 500, 100), (236, 238, 245))
    im.convert("RGB").save(out, quality=80, optimize=True, progressive=True, comment=firma.encode("utf-8"))


CSS = """
:root{--ink:#14172B;--mut:#545A6D;--bg:#F3F4F8;--line:#DADDE6;--line2:#C3C8D4;--marino:#181B2E;--naranja:#FD6617;--nar-tx:#AD3E05;--wa:#0B7F40;--r:6px;--out:cubic-bezier(.23,1,.32,1)}
*{box-sizing:border-box}body{margin:0;font-family:Archivo,Arial,sans-serif;color:var(--ink);background:#fff;font-size:17px;line-height:1.5;padding-bottom:84px}
a{color:inherit}.w{max-width:820px;margin:0 auto;padding:0 16px}:focus-visible{outline:3px solid var(--naranja);outline-offset:2px}
header{background:var(--marino);position:sticky;top:0;z-index:20}header .w{display:flex;align-items:center;justify-content:space-between;height:60px;max-width:1200px}
header img{height:34px;width:auto;display:block}header nav{display:flex;align-items:center;gap:4px}
header nav a{font-size:15px;font-weight:600;color:#fff;text-decoration:none;display:inline-flex;align-items:center;min-height:44px;padding:0 10px;border-radius:var(--r);transition:background-color .2s ease}
header nav a:hover{background:rgba(255,255,255,.1)}header nav a.ag{background:var(--naranja);color:var(--marino);font-weight:700;margin-left:6px;transition:transform .16s var(--out)}header nav a.ag:active{transform:scale(.97)}
@media(max-width:699px){header nav a.op{display:none}}
.eb{display:flex;gap:8px;align-items:center;font-size:14px;font-weight:700;color:var(--mut);margin:20px 0 8px}
.tag{font-size:13px;line-height:1;font-weight:700;padding:7px 9px;border-radius:6px;background:var(--marino);color:#fff}.tag.renta{background:var(--naranja);color:var(--marino)}
h1{font-size:32px;line-height:1.05;margin:0 0 8px;font-weight:700;font-stretch:82%;letter-spacing:-.01em;color:var(--marino)}
h2{font-size:24px;line-height:1.1;margin:28px 0 12px;font-weight:700;font-stretch:82%;letter-spacing:-.01em;color:var(--marino)}
.pr{font-size:28px;font-weight:800;margin:0;color:var(--marino);font-variant-numeric:tabular-nums;letter-spacing:-.02em}.pr small{font-size:15px;color:var(--mut);font-weight:500;margin-left:6px;letter-spacing:0}
.zn{color:var(--mut);margin:6px 0 14px;display:flex;gap:6px;align-items:flex-start}.ic{width:1.05em;height:1.05em;display:inline-block;vertical-align:-.17em;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}.zn .ic{margin-top:.28em}
.gal{display:flex;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;margin:0 -16px;padding:0 16px 6px;scroll-padding-left:16px}
.gal img{height:66vw;max-height:440px;width:auto;margin-right:8px;scroll-snap-align:start;border-radius:var(--r);background:var(--bg);flex:none}
.gal::-webkit-scrollbar{display:none}
.hint{font-size:14px;color:var(--mut);margin:6px 0 0}
.spec{list-style:none;margin:14px 0 0;padding:14px 0 0;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:8px 20px;font-size:18px}.spec li{display:flex;align-items:center;gap:7px;white-space:nowrap}.spec .ic{width:20px;height:20px;color:var(--mut)}.spec b{font-weight:800}
.facts{display:flex;flex-wrap:wrap;margin:18px -5px 0;padding:0;list-style:none}
.facts li{flex:1 1 40%;margin:0 5px 10px;background:var(--bg);border-radius:var(--r);padding:10px 14px}
.facts b{display:block;font-size:13px;color:var(--mut);font-weight:500}.facts span{font-size:18px;font-weight:700;color:var(--marino)}
ul.dst{margin:0;padding-left:22px}ul.dst li{margin-bottom:6px}ul.dst li::marker{color:var(--naranja)}
.btn{display:flex;align-items:center;justify-content:center;min-height:50px;text-align:center;text-decoration:none;border-radius:var(--r);padding:12px;font-size:16px;font-weight:700;margin:0 0 10px;transition:transform .16s var(--out),background-color .2s ease}
.btn:active{transform:scale(.97)}
.wa{background:var(--wa);color:#fff;border:1.5px solid var(--wa)}.vis{background:var(--naranja);color:var(--marino);border:1.5px solid var(--naranja)}.trust{font-size:14px;color:var(--mut);text-align:center;margin:2px 0 0}.dk{background:var(--marino);color:#fff;border:1.5px solid var(--marino)}.ol{border:1.5px solid var(--marino);color:var(--marino)}.t3{background:#fff;color:var(--marino);border:1.5px solid var(--marino);margin:16px 0 4px}
.cta{margin-top:26px}
.sim{display:flex;overflow-x:auto;margin:0 -16px;padding:0 16px 6px}.sim a{flex:none;width:200px;margin-right:14px;text-decoration:none}
.sim img{width:200px;height:140px;object-fit:cover;border-radius:var(--r);display:block;background:var(--bg)}.sim b{display:block;margin-top:8px;font-weight:700;color:var(--marino)}.sim span{color:var(--mut);font-size:15px}
footer{margin-top:48px;padding:36px 0 24px;background:var(--marino);font-size:15px;color:#D9DCEA}footer .w{max-width:1200px}footer a{color:#E7E4EE;text-decoration:none}footer a:hover{color:#fff;text-decoration:underline}
.fcols{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:24px}.fcols img{height:44px;width:auto;max-width:calc(100% - 20px);background:#fff;padding:6px 10px;border-radius:2px;box-sizing:content-box}
.fcols b{display:block;color:#fff;font-size:15px;margin-bottom:8px}.fcols a,.fcols span{display:flex;align-items:center;min-height:32px}
.legal{font-size:13px;color:#B9BDCF;margin:28px 0 0;padding-top:16px;border-top:1px solid rgba(255,255,255,.14)}.copy{font-size:13px;color:#B9BDCF;margin:10px 0 0}
.bar{position:fixed;left:0;right:0;bottom:0;display:flex;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid var(--line)}
.bar a{flex:1;margin:0 4px}.bar a.vis{flex:1.5}.bar .btn{margin-bottom:0}
@media(min-width:700px){h1{font-size:46px}.gal img{height:420px}}
@media(min-width:900px){.bar{display:none}body{padding-bottom:0}}
@media(prefers-reduced-motion:reduce){.btn{transition:none}}
"""


EMO = re.compile("[\U0001F000-\U0001FAFF\u2190-\u21FF\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]")
SOLO_DATO = re.compile(r"^\d+(\.\d+)?\s*(rec[aá]maras?|ba[nñ]os?( completos?)?|medios? ba[nñ]os?)\.?$", re.I)


def limpia_dst(arr):
    """Lo más destacado sin emojis y sin repetir recámaras o baños (ya salen en los datos)."""
    out = []
    for x in arr or []:
        t = re.sub(r"\s{2,}", " ", EMO.sub("", str(x))).strip(" -*•.,:")
        if not t or SOLO_DATO.match(t):
            continue
        out.append(t[0].upper() + t[1:])
    return out


def municipio_de(h):
    return "Corregidora" if "Corregidora" in h["zona"] else ("El Marqués" if "Marqués" in h["zona"] else "Querétaro")


def titulo_google(h):
    """Título de la ficha para Google, corto y con lo que la gente busca al principio: "Casa en venta en La Pradera, Querétaro · $1,800,000".
    No es el de la pantalla (ese es el <h1>, con el nombre tal cual) ni el de la vista previa al compartir (og:title)."""
    op, n, mun = "renta" if h["op"] == "Renta" else "venta", h["name"], municipio_de(h)
    if not re.search(r"\ben (pre)?(venta|renta)\b", n, re.I):
        n, k = re.subn(r"^((?:Casa|Departamento|Oficina)(?: nueva| nuevo| remodelada| remodelado)?)(?= (?:en|cerca) )", rf"\1 en {op}", n, count=1, flags=re.I)
        if not k:
            n += f" en {op}"
    precio = money(h["precio"]) + (" al mes" if h["op"] == "Renta" else "")
    lugar = "" if mun.lower() in n.lower() else ", " + mun
    opciones = [f"{n}{lugar} · {precio} | GR GROUP", f"{n}{lugar} · {precio}", f"{n}{lugar} | GR GROUP", f"{n}{lugar}", n]
    return next((t for t in opciones if len(t) <= 65), n)


def desc_google(h):
    """Descripción de la ficha para Google: hasta 158 letras, lo más importante primero, para que no salga cortada."""
    op = "renta" if h["op"] == "Renta" else "venta"
    zona = re.sub(r"\bQro\b\.?", "Querétaro", re.sub(r"\s*\(.*?\)", "", h["zona"])).strip()
    if "querétaro" not in zona.lower():
        zona += ", Querétaro"
    en = "" if re.match(r"por ", zona, re.I) else "en "
    rec = str(h.get("rec") or "").split(" ")[0]
    datos = [f"{rec} {'recámara' if rec == '1' else 'recámaras'}"] if rec else []
    if h.get("banos") is not None:
        datos.append(f"{num(h['banos'])} {'baño' if float(h['banos']) == 1 else 'baños'}")
    if h.get("constr"):
        datos.append(f"{num(h['constr'])} m²")
    pt = price_txt(h)
    t = f"{h.get('tipo') or 'Casa'} en {op} {en}{zona[0].lower() + zona[1:] if not en else zona}" + (": " + ", ".join(datos) if datos else "") + f". {pt[0].upper() + pt[1:]}."
    cred = "" if h["op"] != "Venta" or re.search(r"confirmar|no aplica", h.get("credito") or "", re.I) else (h.get("credito") or "").rstrip(". ")
    for extra in (cred and cred + ".", "Fotos y recorrido 3D." if tiene_recorrido(h["code"]) else "Mira las fotos.", "Agenda tu visita por WhatsApp."):
        if extra and len(t) + 1 + len(extra) <= 158:
            t += " " + extra
    return t


def page(h, todas, wa):
    code, name = h["code"], h["name"]
    url = BASE + "casa/" + code + "/"
    tipo = h.get("tipo") or "Casa"
    op = "renta" if h["op"] == "Renta" else "venta"
    municipio = municipio_de(h)
    _en_op = "" if re.search(r"\ben (pre)?(venta|renta)\b", name, re.I) else f" en {op}"
    title, desc_g = titulo_google(h), desc_google(h)
    bits = [f"{h['rec']} {'recámara' if str(h['rec']) == '1' else 'recámaras'}"] if h.get("rec") else []
    if h.get("banos") is not None:
        bits.append(f"{num(h['banos'])} {'baño' if float(h['banos']) == 1 else 'baños'}")
    if h.get("constr"):
        bits.append(f"{num(h['constr'])} m² de construcción")
    _pt = price_txt(h)
    _cr = "" if re.search(r"confirmar|no aplica", h.get("credito") or "", re.I) or h["op"] != "Venta" else (h.get("credito") or "").rstrip(".") + ". "
    # la descripción larga sale en la vista previa al compartir (og:description); la de Google es desc_g
    desc = (f"{tipo} en {op} en {h['zona']}: " + ", ".join(bits) + f". {_pt[0].upper() + _pt[1:]}. {_cr}"
            + ("Recorrido 3D, fotos y " if tiene_recorrido(code) else "Mira las fotos y ") + "agenda tu visita con GR GROUP.")
    fotos = list(h.get("fotos") or [])
    if cover(h) in fotos:  # la portada va primero
        fotos.remove(cover(h))
        fotos.insert(0, cover(h))
    imgs = ""
    for k, f in enumerate(fotos):
        w, hh = Image.open(os.path.join(ROOT, f)).size
        imgs += (f'<img src="../../{f}" width="{w}" height="{hh}" alt="{esc(name)}{esc(_en_op)}, {esc(municipio)}: foto {k + 1} de {len(fotos)}"'
                 + ('' if k == 0 else ' loading="lazy"') + ">")
    facts = [("Tipo", tipo)]  # recámaras, baños y construcción ya salen en la línea de arriba
    if h.get("terr"):
        facts.append(("Terreno", num(h["terr"]) + " m²"))
    if h["op"] == "Venta" and pago(h):
        facts.append(("Forma de pago", pago(h)))
    _r = (h.get("rec") or "").split(" ")[0] if h.get("rec") else ""
    _sp = []
    if _r:
        _sp.append(f'<li>{IC_BED}<b>{esc(_r)}</b> {"recámara" if _r == "1" else "recámaras"}</li>')
    if h.get("banos") is not None:
        _sp.append(f'<li>{IC_BATH}<b>{num(h["banos"])}</b> {"baño" if h["banos"] == 1 else "baños"}</li>')
    if h.get("constr"):
        _sp.append(f'<li>{IC_AREA}<b>{num(h["constr"])}</b> m²</li>')
    spec_html = f'<ul class="spec">{"".join(_sp)}</ul>' if _sp else ""
    facts_html = "".join(f"<li><b>{esc(a)}</b><span>{esc(b)}</span></li>" for a, b in facts)
    dst = "".join(f"<li>{esc(x)}</li>" for x in limpia_dst(h.get("destacados")))
    wa_link = wa_url(wa, f"Hola, me interesa la casa {code}, {name} ({money(h['precio'])}). ¿Cuándo la puedo visitar?")
    _nom = lambda o: o.get("corto") or o["name"]
    _rep = {n for n in map(_nom, todas) if [_nom(o) for o in todas].count(n) > 1}
    otros = sorted((o for o in todas if o["code"] != code and o["op"] == h["op"]),
                   key=lambda o: abs(o["precio"] - h["precio"]) / h["precio"] - (0.3 if o["zona"] == h["zona"] else 0))[:5]
    sim = "".join(
        f'<a href="../{o["code"]}/"><img src="../../{cover(o)}" alt="{esc(o["name"])}" loading="lazy" width="200" height="140">'
        f'<b>{esc(_nom(o) + (" · " + o["code"] if _nom(o) in _rep else ""))}</b><span>{price_txt(o)}{" · " + esc(o["rec"]) + " rec." if o.get("rec") else ""}</span></a>' for o in otros)
    ld = {
        "@context": "https://schema.org", "@type": "RealEstateListing", "name": name, "url": url,
        "description": desc_g, "image": [BASE + f for f in fotos[:6]],
        "offers": {"@type": "Offer", "price": h["precio"], "priceCurrency": "MXN", "availability": "https://schema.org/InStock"},
        "provider": {"@type": "RealEstateAgent", "name": "GR GROUP", "telephone": "+" + wa, "email": "contacto@grgroups.mx", "address": {"@type": "PostalAddress", "streetAddress": "Central Park", "addressLocality": "Querétaro", "addressRegion": "Qro.", "addressCountry": "MX"}, "url": BASE},
    }
    _tipos = {"Casa": "SingleFamilyResidence", "Departamento": "Apartment", "Oficina": "Place"}
    _viv = {"@type": _tipos.get(tipo, "Accommodation"), "name": name,
            "address": {"@type": "PostalAddress", "addressLocality": municipio, "addressRegion": "Querétaro", "addressCountry": "MX"}}
    _rn = re.match(r"\d+", str(h.get("rec") or ""))
    if _rn and tipo != "Oficina":
        _viv["numberOfRooms"] = int(_rn.group(0))
    if h.get("banos") is not None and tipo != "Oficina":
        _viv["numberOfBathroomsTotal"] = h["banos"]
    if h.get("constr"):
        _viv["floorSize"] = {"@type": "QuantitativeValue", "value": h["constr"], "unitCode": "MTK"}
    ld["about"] = _viv
    ld["inLanguage"] = "es-MX"
    if h.get("agregada"):
        ld["datePosted"] = h["agregada"]
    _g = guias.guia_de(h, PUBLICADAS)
    _migas = [{"@type": "ListItem", "position": 1, "name": "Inicio", "item": BASE}]
    if _g:
        _migas.append({"@type": "ListItem", "position": 2, "name": _g["h1"], "item": BASE + _g["slug"] + "/"})
    _migas.append({"@type": "ListItem", "position": len(_migas) + 1, "name": name, "item": url})
    ld_migas = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": _migas}
    n = nota(h)
    return f"""<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc_g)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="GR GROUP · Tu hogar ahora"><meta property="og:locale" content="es_MX">
<meta property="og:title" content="{esc(h.get('corto') or name)} · {price_txt(h)} | GR GROUP">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{url}og.jpg?v={og_version(h)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="../../icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&amp;display=swap">
<script type="application/ld+json">{js_(ld)}</script>
<script type="application/ld+json">{js_(ld_migas)}</script>
<style>{CSS}</style></head>
<body>
<header><div class="w"><a href="../../"><img src="../../logo-w.png" width="346" height="120" alt="GR GROUP, inicio"></a><nav aria-label="Principal"><a href="../../#casas">Casas</a><a class="op" href="../../#venta">Venta</a><a class="op" href="../../#renta">Renta</a><a class="ag" href="../../#visita-{code}">Agendar visita</a></nav></div></header>
<main class="w">
<p class="eb"><span class="tag{" renta" if h["op"] == "Renta" else ""}">{"En renta" if h["op"] == "Renta" else "En venta"}</span> {esc(tipo)} · {esc(code)}</p>
<h1>{esc(name)}</h1>
<p class="pr">{price_txt(h)}{f"<small>{esc(n)}</small>" if n else ""}</p>
<p class="zn"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg> {esc(h["zona"])}</p>
<div class="gal">{imgs}</div>
{f'<p class="hint">Desliza para ver las {len(fotos)} fotos.</p>' if len(fotos) > 1 else ''}
{spec_html}
{f'<a class="btn t3" href="../../recorrido/{code}/" data-v3d="Recorrido 3D: {esc(name)}">Recorrer {"la oficina" if h.get("tipo") == "Oficina" else "la casa"} en 3D</a>' if tiene_recorrido(code) else ''}
<ul class="facts">{facts_html}</ul>
{f'<h2>Lo más destacado</h2><ul class="dst">{dst}</ul>' if dst else ''}
<div class="cta">
<a class="btn vis" href="../../#visita-{code}">Agendar visita</a>
<a class="btn wa" href="{esc(wa_link)}">WhatsApp por esta casa</a>
<a class="btn ol" href="../../#casa-{code}">{"Calcular mensualidad y ver el mapa" if h["op"] == "Venta" and h.get("creditos") else "Ver el mapa de la zona"}</a>
</div>
{f'<h2>Otras casas en {op} en Querétaro</h2><div class="sim">{sim}</div>' if sim else ''}
</main>
<footer><div class="w"><div class="fcols">
<div><img src="../../logo-w.png" width="346" height="120" alt="GR GROUP"></div>
<div><b>Casas</b><a href="../../#casas">Todas las casas</a><a href="../../#venta">En venta</a><a href="../../#renta">En renta</a></div>
{f'<div><b>Buscar por</b>{guias.enlaces(PUBLICADAS, "../../")}</div>' if PUBLICADAS else ''}
<div><b>Contacto</b><span>Iñaki Guerra</span><a href="tel:+524421035902">442 103 5902</a><a href="mailto:contacto@grgroups.mx">contacto@grgroups.mx</a><span>Oficinas en Central Park, Querétaro</span></div>
</div>
<p class="legal">Precio en pesos mexicanos. Puede cambiar mientras no lo acordemos contigo: te confirmamos precio y disponibilidad antes de apartar. No incluye gastos de escrituración, impuestos ni avalúo. El crédito está sujeto a aprobación y, en operaciones con crédito, el precio total se determinará en función de los montos variables de los conceptos de crédito y de los gastos notariales. Las fotos y la información son de referencia. Los muebles no están incluidos, salvo que se indique. La ubicación exacta se da al agendar la visita. Algunas casas se comercializan en colaboración con otros asesores y desarrolladores. <a href="../../privacidad/">Aviso de privacidad</a> · <a href="../../terminos/">Términos y condiciones</a></p>
<p class="copy">Copyright © 2026 GR GROUP<br>Tu hogar ahora. Todos los derechos reservados.</p></div></footer>
<div class="bar"><a class="btn vis" href="../../#visita-{code}">Agendar visita</a><a class="btn wa" href="{esc(wa_link)}">WhatsApp</a></div>
<script>window.GR_INV={js_(dict(code=code, nombre=h.get("corto") or name, r3d=(f"../../recorrido/{code}/" if tiene_recorrido(code) else ""), waAyuda=wa_url(wa, "Hola, estoy viendo casas en su página y me gustaría que me ayudaran a escoger. Busco: "), wa=wa_url(wa, f"Hola, estoy viendo la casa {code}, {name} ({money(h['precio'])}) y me gustaría agendar una visita. ¿Qué días tienen disponibles?")))};</script>
<script src="../../invita.js?v=5" defer></script>
<script src="../../campana.js?v=1" defer></script>
<script src="../../ver3d.js?v=2" defer></script>
</body></html>
"""


def tiene_recorrido(code):
    return os.path.exists(os.path.join(ROOT, "recorrido", code, "plan.js"))


def plan_ver(code):
    """Versión del plano: la del editor del portal si ya se editó ahí (tools/sync_recorridos.py); si no, la de los archivos del 3D."""
    try:
        return re.sub(r"[^\w-]", "", json.load(open(os.path.join(ROOT, "recorrido", code, "edicion.json"), encoding="utf-8"))["v"])
    except (OSError, ValueError, KeyError, TypeError):
        return VER


def recorrido_page(h, wa):
    """Página del recorrido 3D. El plano vive en recorrido/<código>/plan.js; lo demás sale del catálogo.
    Para Google la página principal de la casa es su ficha (canonical); así el recorrido no compite con ella."""
    code, name = h["code"], h["name"]
    corto = h.get("corto") or name
    url = BASE + "recorrido/" + code + "/"
    precio = price_txt(h)
    la = "la oficina" if h.get("tipo") == "Oficina" else "la casa"
    bits = [f"{h['rec']} recámaras"] if h.get("rec") else [h.get("tipo") or "Inmueble"]
    if h.get("banos") is not None:
        bits.append(f"{num(h['banos'])} {'baño' if float(h['banos']) == 1 else 'baños'}")
    if h.get("constr"):
        bits.append(f"{num(h['constr'])} m²")
    desc = f"Recorre en 3D desde tu celular: {name}, {h['zona']}. " + ", ".join(bits) + ". Representación ilustrativa."
    wa_link = wa_url(wa, f"Hola, vi el recorrido 3D de {la} {code}, {name} ({money(h['precio'])}). ¿Cuándo la puedo visitar?")
    meta = {"code": code, "name": name, "precio": precio, "url": url, "fotos": f"../../fotos/{code}/"}
    cr = set(h.get("creditos") or []); ctx = (h.get("credito") or "").lower()
    if {"infonavit", "fovissste"} <= cr: cred = "Infonavit y Fovissste"
    elif "fovissste" in cr: cred = "Fovissste"
    elif "infonavit" in cr: cred = "Infonavit"
    elif "contado" in ctx: cred = "Solo de contado"
    elif "crédito" in ctx: cred = "Acepta créditos"
    else: cred = ""
    cred_html = (f'<p class="cr">{"" if "contado" in cred else CHK_SVG}{esc(cred)}</p>') if cred and h["op"] == "Venta" else ""
    return f"""<!doctype html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Recorrido 3D: {esc(name)} | GR GROUP</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{BASE}casa/{code}/">
<meta property="og:title" content="Recorrido 3D: {esc(corto)} · {precio} | GR GROUP">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{BASE}casa/{code}/og.jpg?v={og_version(h)}">
<link rel="icon" type="image/png" href="../../icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&amp;display=swap">
<link rel="stylesheet" href="../tour.css?v={VER}">
<script>if (window.top !== window.self) {{ document.documentElement.className += " emb"; document.write('<base target="_top">'); }}</script>
<style>.emb .top .ficha{{display:none}}
#lleg{{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:#0f1d33;color:#fff;font-family:Archivo,system-ui,sans-serif;transition:opacity .45s ease;cursor:pointer;-webkit-tap-highlight-color:transparent}}
#lleg.fin{{opacity:0;pointer-events:none}}
#lleg .lmap{{position:relative;width:min(78vw,340px);height:min(78vw,340px);max-height:46vh;max-width:46vh;border-radius:24px;overflow:hidden;background:#e9e5dc;box-shadow:0 24px 60px rgba(0,0,0,.45);opacity:0;transform:scale(.96);transition:opacity .3s ease,transform .3s ease}}
#lleg.vuela .lmap{{opacity:1;transform:none}}
#lleg .lcapa{{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform,opacity}}
#lleg .lcapa img{{position:absolute;width:256px;height:256px;max-width:none;user-select:none}}
#lleg .lpin{{position:absolute;left:0;top:0;width:0;height:0;opacity:0}}
#lleg .lpin.exacta::before{{content:"";position:absolute;left:-13px;top:-34px;width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#f26b1d;border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.35)}}
#lleg .lpin.zona::before{{content:"";position:absolute;left:-34px;top:-34px;width:68px;height:68px;border-radius:50%;background:rgba(242,107,29,.22);border:2px solid #f26b1d}}
#lleg.llego .lpin::before{{animation:llpop .35s ease-out}}
@keyframes llpop{{from{{transform:scale(.6) rotate(-45deg)}}}}
#lleg .lpin.zona::before{{animation-name:llpop2}}
@keyframes llpop2{{from{{transform:scale(.6)}}}}
#lleg .ltx{{text-align:center;line-height:1.25;opacity:.92}}
#lleg .ltx b{{display:block;font-size:19px;font-weight:700;font-stretch:90%}}
#lleg .ltx span{{font-size:14px;opacity:.75}}
#lleg .lsk{{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(16px,env(safe-area-inset-top));border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font:600 14px Archivo,system-ui,sans-serif;padding:9px 16px;border-radius:999px;cursor:pointer}}
#lleg .lcr{{position:absolute;right:6px;bottom:4px;font-size:9px;color:#555;background:rgba(255,255,255,.7);padding:0 4px;border-radius:4px;z-index:3}}
#lleg .lmap .l3d{{position:absolute;left:0;top:0;width:100%;height:100%}}
#lleg.tres .lmap{{width:min(90vw,460px);height:min(90vw,460px);max-height:56vh;max-width:56vh}}
#lleg.tres .lmap>.lpin{{display:none}}
#lleg .l3d .lpin{{position:absolute;opacity:1}}
@media (prefers-reduced-motion:reduce){{#lleg{{display:none}}}}
</style>
</head>
<body>
<div id="lleg" data-code="{code}" role="dialog" aria-label="Ubicación de {la}"><button class="lsk" type="button">Saltar</button><div class="lmap"><div class="lpin"></div><span class="lcr">© OpenStreetMap</span></div><div class="ltx"><b>{esc(corto)}</b><span>{esc(og_lineas(h)[3])}</span></div></div>
<link rel="preconnect" href="https://tiles.openfreemap.org" crossorigin><link rel="preconnect" href="https://s3.amazonaws.com" crossorigin><script src="../../mapa3d.js?v={VER}"></script><script src="../llegada.js?v={VER}"></script>
<canvas id="c" aria-label="Maqueta 3D de {la}. Arrastra para girar."></canvas>

<div class="top">
  <div class="id">
    <a href="../../"><img src="../../logo.png" width="528" height="189" alt="GR GROUP, Tu hogar ahora"></a>
    <div><h1>{esc(corto)}</h1><p><i>Recorrido 3D · </i>{precio}</p>{cred_html}</div>
  </div>
  <a class="ficha" href="../../casa/{code}/">Ver ficha y fotos</a>
</div>

<div id="labels" aria-hidden="true"></div>

<div class="side">
  <button id="furn" type="button" aria-pressed="true" title="Mostrar u ocultar muebles sugeridos" aria-label="Muebles sugeridos">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4H3z"/><path d="M6 17v2M18 17v2"/></svg>
  </button>
  <button id="share" type="button" title="Compartir este recorrido" aria-label="Compartir este recorrido">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>
  </button>
  <button class="zm" id="zin" type="button" aria-label="Acercar">+</button>
  <button class="zm" id="zout" type="button" aria-label="Alejar">−</button>
</div>

<div class="hint" id="hint">Arrastra para girar {la}</div>

<div class="bottom">
  <div class="row">
    <div class="foto" id="foto" hidden><b>Así se ve en la foto real</b><div class="th" id="th"></div><i id="fn"></i></div>
    <span></span>
    <a class="wa ag" href="../../#visita-{code}">Agendar visita</a>
  </div>
  <div class="dock">
    <div class="cap"><div aria-live="polite"><strong id="capT"></strong><em class="badge" id="capB" hidden></em><span id="capD"></span></div><div class="vel" id="vel" role="group" aria-label="Velocidad del recorrido"><button type="button" id="vmenos" aria-label="Más lento">−</button><span id="vtxt" aria-live="polite">1×</span><button type="button" id="vmas" aria-label="Más rápido">+</button></div><button class="auto" id="auto" type="button" aria-pressed="false"><svg class="ic icf" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg> Empezar recorrido</button></div>
    <div class="stops" id="stops" role="group" aria-label="Espacios de {la}"></div>
    <p class="nota"><span class="lg">Representación ilustrativa hecha a partir de las fotos y planos. La distribución, las medidas y los muebles son aproximados.</span><span class="sm">Recorrido ilustrativo: medidas y muebles aproximados.</span> <a href="../creditos.html">Créditos</a></p>
  </div>
</div>

<div class="toast" id="toast" role="status"></div>

<dialog id="dlg"><img id="dimg" alt=""><form method="dialog"><span id="dcap"></span><span class="db"><button type="button" id="dnext" hidden>Siguiente ›</button><button>Cerrar</button></span></form></dialog>

<div class="fail" id="fail" hidden><p>Tu navegador no pudo mostrar el recorrido 3D.<br><a href="../../casa/{code}/">Ver las fotos de {la}</a></p></div>

<script>window.TOUR_META={js_(meta)};</script>
<script src="../visor.js?v={VER}"></script>
<script src="plan.js?v={plan_ver(code)}"></script>
<script src="../tour.js?v={VER}"></script>
<script>window.GR_INV={js_(dict(code=code, ms=120000, tour=True, arriba=True, titulo="¿Te gustó? Conócela en persona", texto="Elige día y hora, y te confirmamos al momento por WhatsApp. Visitas todos los días desde las 12 pm.", agenda=f"../../#visita-{code}", wa=wa_url(wa, f"Hola, vi el recorrido 3D de {la} {code}, {name} ({money(h['precio'])}) y me gustaría agendar una visita. ¿Qué días tienen disponibles?")))};</script>
<script src="../../invita.js?v=5" defer></script>
<script src="../../campana.js?v=1" defer></script>
</body>
</html>
"""


def make_thumbs():
    """Miniaturas para las tarjetas del catálogo (fotos/GR-xxx/t/N.jpg, 720 px por lado, más ligeras).
    Se rehacen solo cuando la foto original cambia y se borran las que ya no tienen original."""
    hechas = 0
    for d in sorted(os.listdir(os.path.join(ROOT, "fotos"))):
        carpeta = os.path.join(ROOT, "fotos", d)
        if not os.path.isdir(carpeta):
            continue
        tdir = os.path.join(carpeta, "t")
        originales = [f for f in os.listdir(carpeta) if re.match(r"^[\w.-]+\.(jpe?g|png|webp)$", f, re.I) and os.path.isfile(os.path.join(carpeta, f))]
        if os.path.isdir(tdir):
            for f in os.listdir(tdir):
                if os.path.splitext(f)[0] not in {os.path.splitext(o)[0] for o in originales}:
                    os.remove(os.path.join(tdir, f))
        for f in originales:
            src = os.path.join(carpeta, f)
            out = os.path.join(tdir, os.path.splitext(f)[0] + ".jpg")
            firma = hashlib.sha1(open(src, "rb").read()).hexdigest()[:12]
            if os.path.exists(out):
                try:
                    if Image.open(out).info.get("comment", b"").decode("utf-8", "ignore") == firma:
                        continue
                except Exception:
                    pass
            os.makedirs(tdir, exist_ok=True)
            im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
            im.thumbnail((720, 720), Image.LANCZOS)
            im.save(out, "JPEG", quality=72, optimize=True, progressive=True, comment=firma.encode())
            hechas += 1
    if hechas:
        print(hechas, "miniaturas nuevas")


RETIRADAS = os.path.join(ROOT, "tools", "retiradas.json")


def parecida(r, casas):
    """La casa disponible que más se parece a una que ya no está: misma operación y, si se puede, tipo y zona; luego el precio."""
    mismas = [h for h in casas if h["op"] == r["op"]]
    if not mismas:
        return None
    zona = lambda x: inicio.norm(x["zona"])
    colonia = lambda x: re.sub(r"^(fraccionamiento|fracc\.?|coto|colonia|col\.?|por|residencial)\s+", "", zona(x).split(",")[0].strip())

    def lejos(h):
        d = abs(h["precio"] - r["precio"]) / max(r["precio"], 1)
        d += 0 if (h.get("tipo") or "Casa") == (r.get("tipo") or "Casa") else 1
        if colonia(h) == colonia(r) or colonia(r) in zona(h):
            d -= 0.6
        elif municipio_de(h) == municipio_de(r) != "Querétaro":
            d -= 0.4
        return d, h["code"]
    return min(mismas, key=lejos)


def retiradas(todas, casas):
    """Las casas vendidas, apartadas o quitadas conservan su dirección: casa/GR-xxx/ manda a una casa parecida en vez de dar error.
    tools/retiradas.json guarda zona, tipo, operación y precio de cada casa que ha estado en el sitio, para saber a dónde mandar
    cuando ya no esté en DATA. Regresa las que tienen página de aviso."""
    try:
        memoria = json.load(open(RETIRADAS, encoding="utf-8"))
    except (OSError, ValueError):
        memoria = {}
    antes = json.dumps(memoria, sort_keys=True)
    for h in todas:
        memoria[h["code"]] = {k: h.get(k) for k in ("op", "tipo", "zona", "precio")}
    if json.dumps(memoria, sort_keys=True) != antes:
        txt = ",\n".join(f" {json.dumps(k)}: {json.dumps(memoria[k], ensure_ascii=False)}" for k in sorted(memoria))
        open(RETIRADAS, "w", encoding="utf-8").write("{\n" + txt + "\n}\n")
    vivos, hechas = {h["code"] for h in casas}, set()
    for code, r in sorted(memoria.items()):
        h = parecida(r, casas) if code not in vivos and r.get("zona") and r.get("precio") else None
        if not h:
            continue
        d = os.path.join(ROOT, "casa", code)
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d)
        a, url = f"../{h['code']}/", f"{BASE}casa/{h['code']}/"
        open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(f"""<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(titulo_google(h))}</title>
<link rel="canonical" href="{url}">
<script>location.replace({js_(a)} + location.search);</script>
<meta http-equiv="refresh" content="0; url={a}">
</head><body><p>Esta casa ya no está disponible. <a href="{a}">Ver una parecida: {esc(h["name"])}</a></p></body></html>
""")
        hechas.add(code)
    return hechas


def fechas(rutas):
    """[(ruta, fecha)]: la fecha de la última vez que cambió el contenido de cada página."""
    fp = os.path.join(ROOT, "tools", "sitemap-fechas.json")
    try:
        prev = json.load(open(fp, encoding="utf-8"))
    except Exception:
        prev = {}
    hoy, out, nuevo = datetime.date.today().isoformat(), [], {}
    for r in rutas:
        try:
            t = open(os.path.join(ROOT, r, "index.html"), encoding="utf-8").read()
        except OSError:
            t = ""
        # lo que cambia en cada copia sin cambiar la página (versiones de archivos) no cuenta
        t = re.sub(r"\?v=[\w.]+", "", t)
        firma = hashlib.sha1(t.encode("utf-8")).hexdigest()[:16]
        f = prev[r][1] if r in prev and prev[r][0] == firma else hoy
        nuevo[r] = [firma, f]
        out.append((r, f))
    if nuevo != prev:
        open(fp, "w", encoding="utf-8").write(json.dumps(nuevo, ensure_ascii=False, indent=0, sort_keys=True) + "\n")
    return out


def main():
    force = set(sys.argv[sys.argv.index("--og") + 1:]) if "--og" in sys.argv else set()
    casas, wa = load()
    vivos = {h["code"] for h in casas}
    cdir = os.path.join(ROOT, "casa")
    os.makedirs(cdir, exist_ok=True)
    todas = json.loads(re.search(r"var DATA\s*=\s*(\[.*?\]);\n", open(os.path.join(ROOT, "index.html"), encoding="utf-8").read(), re.S).group(1))
    avisos = retiradas(todas, casas)
    for d in os.listdir(cdir):
        if d not in vivos and d not in avisos:
            shutil.rmtree(os.path.join(cdir, d))
    for h in casas:
        make_og_fondo(h)
    marca.main()     # antes de las miniaturas: así también la llevan
    make_thumbs()
    global PUBLICADAS
    PUBLICADAS = guias.lista(casas)
    for h in casas:
        os.makedirs(os.path.join(cdir, h["code"]), exist_ok=True)
        open(os.path.join(cdir, h["code"], "index.html"), "w", encoding="utf-8").write(page(h, casas, wa))
        make_og(h, h["code"] in force)
        if tiene_recorrido(h["code"]):
            open(os.path.join(ROOT, "recorrido", h["code"], "index.html"), "w", encoding="utf-8").write(recorrido_page(h, wa))
    # lista de casas con recorrido 3D para la portada, el catálogo y la ficha emergente de index.html
    r3d = [h["code"] for h in casas if tiene_recorrido(h["code"])]
    ip = os.path.join(ROOT, "index.html")
    src = open(ip, encoding="utf-8").read()
    nuevo = re.sub(r"var R3D = \[[^\]]*\];", "var R3D = " + json.dumps(r3d) + ";", src, count=1)
    nuevo = maqueta3d.pon_lista(nuevo)   # las que ya tienen la imagen de su maqueta en media/maqueta/
    # enlaces estáticos a cada ficha en el pie de index.html (para que Google las encuentre)
    nombres = [h.get("corto") or h["name"] for h in casas]
    rep = {n for n in nombres if nombres.count(n) > 1}  # nombres repetidos: se les agrega el código (La Pradera · GR-036)
    links = "".join(
        f'<li><a href="casa/{h["code"]}/">{esc(n + (" · " + h["code"] if n in rep else ""))}</a></li>'
        for h, n in zip(casas, nombres))
    PUBLICADAS = guias.escribir(casas, dict(esc=esc, money=money, num=num, price_txt=price_txt, cover=cover, CSS=CSS, BASE=BASE, ROOT=ROOT))
    busq = "".join(f'<li><a href="{g["slug"]}/">{esc(g["h1"])}</a></li>' for g, _ in PUBLICADAS)
    nuevo = re.sub(r"<!--CASAS-->.*?<!--/CASAS-->", lambda m: '<!--CASAS-->Casas en venta:<ul class="fcasas">' + links + "</ul>"
                   + ('Buscar por:<ul class="fcasas">' + busq + "</ul>" if busq else "") + "<!--/CASAS-->", nuevo, count=1, flags=re.S)
    try:   # el inicio escrito en el HTML para Google; si algo cambió en index.html y no cuadra, el sitio se publica igual
        nuevo = inicio.escribe(nuevo, todas, r3d, wa)
    except Exception as e:
        print(f"::warning::No se pudo escribir el inicio para Google: {e}")
    if nuevo != src:
        open(ip, "w", encoding="utf-8").write(nuevo)
    # catálogo público (todas las casas, también vendidas) para el portal del equipo
    # también lleva los datos que se editan desde el portal (Inventario > Editar) para llenar el formulario
    web = ("tipo", "precioNota", "rec", "banos", "constr", "terr", "credito", "creditos", "destacados", "fotos", "orden")
    cat = [dict({"code": h["code"], "corto": h.get("corto") or h["name"], "name": h["name"], "op": h.get("op"), "precio": h.get("precio"),
                 "zona": h.get("zona"), "status": h.get("status"), "tour": tiene_recorrido(h["code"])},
                **{k: h.get(k) for k in web}) for h in todas]
    os.makedirs(os.path.join(ROOT, "portal"), exist_ok=True)
    open(os.path.join(ROOT, "portal", "catalogo.json"), "w", encoding="utf-8").write(json.dumps(cat, ensure_ascii=False, separators=(",", ":")) + "\n")
    # sitemap: lastmod cambia solo cuando la página cambia (Google le hace caso a esa fecha si es confiable);
    # las huellas se guardan en tools/sitemap-fechas.json. Los recorridos 3D no van: su página principal es la ficha
    rutas = [""] + [f"casa/{h['code']}/" for h in casas] + [g["slug"] + "/" for g, _ in PUBLICADAS]
    if os.path.exists(os.path.join(ROOT, "tarjeta", "index.html")):  # tarjetas de presentación (tools/tarjeta.py)
        rutas.append("tarjeta/")
    rutas += [r for r in ("privacidad/", "terminos/") if os.path.exists(os.path.join(ROOT, r, "index.html"))]  # tools/legal.py
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{BASE}{r}</loc><lastmod>{f}</lastmod></url>" for r, f in fechas(rutas)]
    sm.append("</urlset>")
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(sm) + "\n")
    print(len(casas), "páginas de casa y sitemap generados")


if __name__ == "__main__":
    main()

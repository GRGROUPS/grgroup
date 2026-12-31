"""Deja escrito en index.html lo primero que se ve en el inicio, para que Google lo lea sin esperar al JavaScript.

El inicio se arma en el navegador (renderHome y pcard, en index.html). Aquí se escribe exactamente lo mismo en el HTML:
el título con su frase, los botones de búsqueda, la casa de la portada, las casas recién agregadas y sus botones.
Al cargar, renderHome lo vuelve a pintar igual, así que quien visita el sitio no ve ningún cambio.
Si se cambia renderHome o pcard en index.html, hay que cambiarlo aquí también (tools/LEEME.md, "Lo que lee Google").
Lo corre tools/build.py; no se edita a mano.
"""
import math
import re
import unicodedata
from urllib.parse import quote

PREFERIDAS = ("GR-023", "GR-010", "GR-015", "GR-007")   # las mismas de renderHome para la foto de la portada
RECIENTES = 6
CRED = {"infonavit": "Infonavit", "fovissste": "Fovissste", "banco": "Crédito bancario"}


def esc(s):
    return ("" if s is None else str(s)).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def redondea(n):
    return math.floor(n + 0.5)   # como Math.round


def money(n):
    return "$" + f"{redondea(n):,}"


def num(n):
    return re.sub(r"\.0+$", "", str(n))


def norm(s):
    s = "".join(c for c in unicodedata.normalize("NFD", str(s).lower()) if not unicodedata.combining(c))
    return s


def encode(t):
    return quote(t, safe="!'()*-._~")   # como encodeURIComponent


class Inicio:
    def __init__(self, src, casas, r3d, maq, wa):
        self.casas, self.r3d, self.maq, self.wa = casas, set(r3d), maq, wa
        self.ic_ = dict(re.findall(r"^  (\w+): '(<.*?)',?$", re.search(r"var ICP = \{\n(.*?)\n\};", src, re.S).group(1), re.M))
        m = re.search(r"var MENS = \{ eng: ([\d.]+), anios: (\d+), tasa: ([\d.]+) \}", src)
        self.eng, self.anios, self.tasa = float(m.group(1)), int(m.group(2)), float(m.group(3))
        self.nombres = [h.get("corto") or h["name"] for h in casas["todas"]]

    def ic(self, n):
        return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + self.ic_[n] + "</svg>"

    def cover(self, h):
        f = h.get("fotos") or []
        return f[min(h.get("portada") or 1, len(f)) - 1] if f else ""

    def chica(self, u):
        return re.sub(r"/([\w.-]+)\.\w+$", r"/t/\1.jpg", u) if re.match(r"^fotos/[\w.-]+/[\w.-]+\.(jpe?g|png|webp)$", u, re.I) else u

    def nombre(self, h):
        n = h.get("corto") or h["name"]
        return n + " · " + h["code"] if self.nombres.count(n) > 1 else n

    def precio(self, h):
        p = money(h["precio"]) + '<span class="mxn"> MXN</span>'
        if h["op"] == "Renta":
            return p + " al mes"
        return ('<small class="dsd">desde</small> ' if re.search("desde", h.get("precioNota") or "", re.I) else "") + p

    def mens(self, h):
        if h["op"] != "Venta" or not h.get("creditos") or not h["precio"] > 0:
            return 0
        i, n, p = self.tasa / 100 / 12, self.anios * 12, h["precio"] * (1 - self.eng)
        return p * i / (1 - (1 + i) ** -n)

    def tarjeta(self, h, pronto):
        code, corto = h["code"], h.get("corto") or h["name"]
        abre = f"openDetail('{code}');return false"
        c, chica = self.cover(h), self.chica(self.cover(h))
        nf = ""
        if code in self.r3d:
            nf += (f'<div class="r3m"><img src="media/maqueta/t/{code}.webp?v={self.maq[code]}" alt="" width="180" height="172" loading="lazy" decoding="async"><span>Recorrido 3D</span></div>'
                   if self.maq.get(code) else '<div class="r3b">Recorrido 3D</div>')
        if len(h.get("fotos") or []) > 1:
            nf += f'<div class="nf">{len(h["fotos"])} fotos</div>'
        m = self.mens(h)
        contado = not h.get("creditos") and re.search("contado", h.get("credito") or "", re.I)
        pm = f'<div class="pmens">≈ {money(m)} al mes*</div>' if m else ('<div class="pmens">Solo de contado</div>' if contado else "")
        zona = re.sub(r"^(fraccionamiento|fracc\.?|coto|colonia|col\.?|por|residencial|privada|priv\.?)\s+", "", h["zona"].split(",")[0].strip(), flags=re.I)
        pz = "" if norm(zona) in norm(corto) else f'<div class="pz">{self.ic("pin")} <span>{esc(",".join(h["zona"].split(",")[:2]))}</span></div>'
        r, sp = (h.get("rec") or "").split(" ")[0], []
        if r:
            sp.append(esc(r) + (" recámara" if r == "1" else " recámaras"))
        if h.get("banos") is not None:
            sp.append(num(h["banos"]) + (" baño" if h["banos"] == 1 else " baños"))
        if h.get("constr"):
            sp.append(num(h["constr"]) + " m²")
        cr = [CRED[x] for x in h.get("creditos") or [] if x in CRED]
        wa = "https://wa.me/" + self.wa + "?text=" + encode(
            f"Hola, me interesa la casa {code}, {h['name']} ({money(h['precio'])}). ¿Cuándo la puedo visitar?\n\n(Lo vi en grgroups.mx)")
        foto = ""
        if c:
            foto = (f'<img src="{chica}"' + (f" onerror=\"this.onerror=null;this.src='{c}'\"" if chica != c else "")
                    + f' alt="{esc(corto + ", " + h["zona"])}" width="800" height="600"' + ("" if pronto else ' loading="lazy"') + ' decoding="async">')
        return (f'<article class="pcard"><a class="pimg" href="casa/{code}/" onclick="{abre}" aria-label="Ver {esc(h["name"])}">{foto}'
                f'<div class="tags"></div>{nf}</a>'   # "Nueva" y los avisos de temporada dependen del día: los pone el navegador
                f'<button class="heart" type="button" data-c="{code}" onclick="toggleFav(\'{code}\')" aria-label="Guardar {esc(corto)}">{self.ic("heart")}</button>'
                f'<div class="pb"><div class="ppr"><div class="pp">{self.precio(h)}</div>{pm}</div>'
                f'<h3 class="pn"><a href="casa/{code}/" onclick="{abre}">{esc(self.nombre(h))}</a></h3>{pz}'
                + (f'<p class="spx">{", ".join(sp)}</p>' if sp else "") + (f'<div class="pcr">Acepta {", ".join(cr)}</div>' if cr else "")
                + f'<button class="pnx" type="button" data-c="{code}" hidden=""></button>'
                f'<div class="pa"><button class="btn vis" type="button" data-vis="" onclick="pedirVisita(\'{code}\')">Agendar visita</button>'
                f'<a class="btn wa" target="_blank" rel="noopener" href="{wa}">WhatsApp</a></div></div></article>')

    def partes(self):
        venta = [h for h in self.casas["vivas"] if h["op"] == "Venta"]
        renta = [h for h in self.casas["vivas"] if h["op"] != "Venta"]
        inf = sum("infonavit" in (h.get("creditos") or []) for h in venta)
        hh, menor = None, 0
        for h in venta:
            if not menor or h["precio"] < menor:
                menor = h["precio"]
                if self.cover(h):
                    hh = h
        hh = next((h for p in PREFERIDAS for h in venta if h["code"] == p and self.cover(h)), hh)
        o = {}
        o["hero"] = ("<h1>Casas en venta y renta en Querétaro</h1>"
                     f'<p class="hs">{len(venta)} casas en venta' + (f" y {len(renta)} en renta" if renta else "")
                     + ", con fotos, precio y atención directa por WhatsApp.</p>")
        o["heroQ"] = (f"<button type=\"button\" onclick=\"goCasas({{cred:'infonavit'}})\">Aceptan Infonavit ({inf})</button>"
                      "<button type=\"button\" onclick=\"goCasas({op:'Venta',max:1500000})\">Hasta $1.5 millones</button>"
                      "<button type=\"button\" onclick=\"goCasas({op:'Venta',solo3d:true})\">Con recorrido 3D</button>")
        o["heroF"] = ""
        if hh:
            corto = hh.get("corto") or hh["name"]
            o["heroF"] = (f'<img src="{self.cover(hh)}" alt="{esc(corto + ", " + hh["zona"])}" width="800" height="600" decoding="async">'
                          f'<span class="hx2fc"><b>{esc(corto)}<i>, {esc(hh["zona"].split(",")[0])}</i></b><span class="hx2fp">{self.precio(hh)}</span></span>')
        rec = sorted((h for h in venta if h is not hh), key=lambda h: (h.get("agregada") or "", h.get("orden") or 0), reverse=True)[:RECIENTES]
        o["fam"] = "".join(self.tarjeta(h, i < 2) for i, h in enumerate(rec))
        o["famMore"] = f"<button class=\"pill\" type=\"button\" onclick=\"goCasas({{op:'Venta'}})\">Ver las {len(venta)} casas en venta</button>"
        if renta:
            o["famMore"] += (" <button class=\"pill ol\" type=\"button\" onclick=\"goCasas({op:'Renta'})\">Ver "
                             + ("la casa" if len(renta) == 1 else f"las {len(renta)} casas") + " en renta</button>")
        return o, hh


# (id, etiqueta) de cada hueco de index.html que se llena
HUECOS = (("hero", "div"), ("heroQ", "div"), ("heroF", "a"), ("fam", "div"), ("famMore", "div"))


def escribe(src, todas, r3d, wa):
    """Regresa index.html con el inicio ya escrito. Los huecos llevan marcas <!--INICIO--> para poder rehacerlos."""
    maq = re.search(r"var MAQ = (\{.*?\});", src)
    maq = dict(re.findall(r'"(GR-\d+)": "(\w+)"', maq.group(1))) if maq else {}
    vivas = [h for h in todas if h.get("status") == "Disponible"]
    partes, hh = Inicio(src, dict(todas=todas, vivas=vivas), r3d, maq, wa).partes()
    for i, t in HUECOS:
        pat = re.compile(r'(<%s class="\w+" id="%s")[^>]*>(?:<!--INICIO-->.*?<!--/INICIO-->)?</%s>' % (t, i, t), re.S)
        attrs = ""
        if i == "heroF":
            attrs = f' href="casa/{hh["code"]}/"' if hh else ' href="#" style="display:none"'
        src, n = pat.subn(lambda m: m.group(1) + attrs + ">" + (f"<!--INICIO-->{partes[i]}<!--/INICIO-->" if partes[i] else "") + f"</{t}>", src, count=1)
        if n != 1:
            raise ValueError("no encontré el hueco " + i + " en index.html")
    return src

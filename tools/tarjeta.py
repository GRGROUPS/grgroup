#!/usr/bin/env python3
"""Tarjeta de presentación digital de GR GROUP (para NFC, QR o enlace).

Genera, por cada asesor de ASESORES:
  tarjeta/<slug>/index.html   la tarjeta (el primero va directo en tarjeta/)
  tarjeta/<slug>/<archivo>.vcf  el contacto para "Guardar contacto"
  tarjeta/<slug>/og.jpg        la vista previa al compartir el enlace (solo si falta)

Uso, desde la raíz del repositorio:
    python3 tools/tarjeta.py            # páginas, vCard y QR; og.jpg solo si falta
    python3 tools/tarjeta.py --og       # rehace también las og.jpg

Requiere segno (QR) y Pillow (og.jpg): pip install segno pillow
Para agregar a otro asesor: copia el bloque de Iñaki en ASESORES, cambia los datos y
ponle un slug corto (ej. "ana" -> grgroups.mx/tarjeta/ana/). Luego corre este script.
"""
import html
import json
import os
import sys
import urllib.parse

import segno

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://grgroups.mx/"
CLIENTES_API = "https://script.google.com/macros/s/AKfycbxMPpjlvYw_fkRcjy-5wEeUligW3lZCChsWCgkMeNs6on_s4SVxhe5B7AjddUkEHp6Y/exec"

ASESORES = [
    {
        "slug": "",                      # "" = grgroups.mx/tarjeta/
        "nombre": "Iñaki Guerra",
        "nombre_vcard": ("Guerra", "Iñaki"),   # apellidos, nombres
        "iniciales": "IG",
        "puesto": "Director Comercial",
        "area": "Bienes raíces · GR GROUP",
        "tel": "524921121116",           # con 52, sin espacios
        "tel_txt": "492 112 1116",
        "correo": "inaki.guerra@grgroups.mx",
        "archivo": "inaki-guerra",
        "foto_api": True,                # la foto sale del perfil del portal (misma que "Tu asesor" del catálogo)
        # Pases de WalletWallet; vacío = sin ese botón.
        # "wallet" baja el pase de Apple (logo GR GROUP arriba, fondo y foto redonda) directo como .pkpass;
        # "wallet_google" abre el pase hecho para Google (foto redonda arriba, banda con el logo abajo).
        "wallet": "https://api.walletwallet.dev/p/ed1abbf9-db36-44f0-bc4a-1d85b9c0548e/apple.pkpass",
        "wallet_google": "https://api.walletwallet.dev/api/passes/d2621772-0a4d-4ce0-bd8e-59d1de181426/google",
    },
]

OFICINA = "Con oficinas en Central Park, Querétaro"
ZONAS = "Casas en venta y renta en Querétaro y Jalisco"


def e(s):
    return html.escape(str(s), quote=True)


def wa(tel, texto):
    return f"https://wa.me/{tel}?text=" + urllib.parse.quote(texto, safe="")


def url_de(a):
    return BASE + "tarjeta/" + (a["slug"] + "/" if a["slug"] else "")


def carpeta(a):
    return os.path.join(ROOT, "tarjeta", a["slug"]) if a["slug"] else os.path.join(ROOT, "tarjeta")


def vcard(a):
    ap, nom = a["nombre_vcard"]
    lineas = [
        "BEGIN:VCARD", "VERSION:3.0",
        f"N:{ap};{nom};;;", f"FN:{a['nombre']}",
        "ORG:GR GROUP", f"TITLE:{a['puesto']}",
        f"TEL;TYPE=CELL,VOICE:+{a['tel']}",
        f"EMAIL;TYPE=INTERNET,WORK:{a['correo']}",
        f"URL;TYPE=WORK:{BASE}",
        "ADR;TYPE=WORK:;;Central Park;Querétaro;Qro.;;México",
        "NOTE:GR GROUP · Tu hogar ahora. " + ZONAS + ". Tarjeta: " + url_de(a),
        "END:VCARD",
    ]
    return "\r\n".join(lineas) + "\r\n"


def qr_svg(url):
    q = segno.make(url, error="m")
    return q.svg_inline(dark="#181B2E", light="#ffffff", border=2, omitsize=True)


IC = {
    "tel": '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    "casa": '<path d="M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6"/>',
    "llave": '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>',
    "manos": '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3a6.5 6.5 0 0 1 3.5 5.7"/>',
    "user": '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    "save": '<circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 12-5M19 14v6M16 17h6"/>',
    "share": '<path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    "qr": '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M17 20h4v-3M14 20v.01"/>',
    "pin": '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    "go": '<path d="m9 6 6 6-6 6"/>',
    "wallet": '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M6 6l9-3 2 3M16 15h2"/>',
}
WA_IC = ('<svg class="ic f" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>')


def ic(n):
    return f'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">{IC[n]}</svg>'


CSS = """
:root{--ink:#14172B;--mut:#545A6D;--bg:#F3F4F8;--line:#DADDE6;--marino:#181B2E;--marino2:#22263F;--naranja:#FD6617;--nar-tx:#AD3E05;--wa:#0B7F40;--r:14px;--out:cubic-bezier(.23,1,.32,1)}
*{box-sizing:border-box}html{background:var(--marino)}
body{margin:0;font-family:Archivo,Arial,sans-serif;color:var(--ink);font-size:17px;line-height:1.45;background:var(--marino);-webkit-font-smoothing:antialiased;min-height:100vh}
a{color:inherit}:focus-visible{outline:3px solid var(--naranja);outline-offset:3px}
.pg{max-width:460px;margin:0 auto;padding:max(18px,env(safe-area-inset-top)) 14px 0}
.ic{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.ic.f{fill:currentColor;stroke:none}
/* la tarjeta */
.card{position:relative;overflow:hidden;border-radius:22px;padding:22px 22px 20px;color:#fff;
 background:radial-gradient(120% 90% at 100% 0%,rgba(253,102,23,.30) 0%,rgba(253,102,23,0) 55%),linear-gradient(160deg,#2A2E4A 0%,var(--marino) 62%);
 border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 60px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.14)}
.card:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.07) 48%,rgba(255,255,255,0) 62%)}
.card .lg{height:46px;width:auto;display:block}
.who{display:flex;align-items:center;gap:16px;margin-top:26px}
.avt{width:76px;height:76px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;overflow:hidden;
 background:var(--naranja);color:var(--marino);font-size:28px;font-weight:800;letter-spacing:-.02em;box-shadow:0 0 0 3px rgba(255,255,255,.9)}
.avt img{width:100%;height:100%;object-fit:cover;display:block}
h1{margin:0;font-size:29px;line-height:1.08;font-weight:800;letter-spacing:-.02em}
.rol{margin:5px 0 0;font-size:16px;font-weight:700;color:#FF9A5C}
.area{margin:2px 0 0;font-size:14px;color:#C9CCDB}
.loc{display:flex;gap:8px;align-items:flex-start;margin:22px 0 0;padding-top:14px;border-top:1px solid rgba(255,255,255,.14);font-size:14px;color:#D9DCEA}
.loc .ic{width:18px;height:18px;margin-top:1px;color:#FF9A5C}
.loc b{display:block;color:#fff;font-weight:700}
/* lo de abajo */
.sheet{background:#fff;border-radius:22px 22px 0 0;margin:18px -14px 0;padding:22px 16px calc(28px + env(safe-area-inset-bottom))}
@media(min-width:489px){.sheet{margin:18px 0 28px;border-radius:22px}}
.btn{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;width:100%;border:0;border-radius:var(--r);padding:12px 16px;
 font:inherit;font-size:17px;font-weight:800;text-decoration:none;cursor:pointer;transition:transform .16s var(--out),background-color .2s ease;-webkit-tap-highlight-color:transparent}
.btn:active{transform:scale(.97)}
.save{background:var(--naranja);color:var(--marino)}
.quick{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0 0}
.quick a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:76px;border-radius:var(--r);text-decoration:none;
 font-size:14px;font-weight:700;background:var(--bg);color:var(--marino);transition:transform .16s var(--out)}
.quick a:active{transform:scale(.96)}.quick a.w{background:var(--wa);color:#fff}
.quick .ic{width:24px;height:24px}
h2{margin:28px 2px 10px;font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.opts{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.opts li+li{border-top:1px solid var(--line)}
.opts a{display:flex;align-items:center;gap:14px;padding:14px 14px;min-height:64px;text-decoration:none;color:var(--marino);transition:background-color .15s ease}
.opts a:active{background:var(--bg)}
.opts .bx{width:40px;height:40px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:#FFF0E7;color:var(--nar-tx);flex:none}
.opts b{display:block;font-size:16px;line-height:1.25}.opts small{display:block;font-size:14px;color:var(--mut);line-height:1.3;margin-top:2px}
.opts .go{margin-left:auto;color:#9AA0B2;width:20px;height:20px}
.cat{margin-top:12px;background:var(--marino);color:#fff}
.sh{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sh .btn{background:var(--bg);color:var(--marino);font-size:16px}
.wals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:400px;margin:14px auto 0;container-type:inline-size}
.wals a{display:flex;border-radius:14px;border-radius:4cqi;transition:transform .16s var(--out);-webkit-tap-highlight-color:transparent}
.wals a:active{transform:scale(.96)}
.wals.solo{grid-template-columns:minmax(0,1fr);max-width:240px}
.wals img{display:block;width:100%;height:auto}
.wals .apl{aspect-ratio:199/55;align-items:center;justify-content:center;gap:7px;gap:2cqi;padding:0 9px;padding:0 2.4cqi;background:#000;color:#fff;line-height:1.1;
 text-decoration:none;font-size:11px;font-size:3cqi;font-weight:600}
.wals .apl b{display:block;font-size:15px;font-size:4.3cqi;font-weight:700}.wals .apl .ic{flex:none;width:22px;height:22px;width:6.5cqi;height:6.5cqi}
.qr{display:none;margin:14px auto 0;max-width:300px;text-align:center}
.qr.on{display:block}
.qr svg{width:100%;height:auto;display:block;border-radius:12px;border:1px solid var(--line)}
.qr p{margin:8px 0 0;font-size:14px;color:var(--mut)}
.msg{min-height:20px;margin:8px 0 0;text-align:center;font-size:14px;font-weight:700;color:var(--wa)}
.pie{margin:26px 0 0;text-align:center;font-size:13px;color:var(--mut)}.pie a{color:var(--marino);font-weight:700}
@media(prefers-reduced-motion:reduce){.btn,.quick a{transition:none}}
"""

JS = """
(function(){
  var URL_T=%(url)s, TIT=%(tit)s, API=%(api)s;
  var m=document.getElementById("msg");
  function aviso(t){m.textContent=t;clearTimeout(aviso.t);aviso.t=setTimeout(function(){m.textContent="";},3500);}
  document.getElementById("bSh").addEventListener("click",function(){
    if(navigator.share){navigator.share({title:TIT,text:TIT+" · GR GROUP",url:URL_T}).catch(function(){});return;}
    if(navigator.clipboard){navigator.clipboard.writeText(URL_T).then(function(){aviso("Enlace copiado");},function(){aviso(URL_T);});}else{aviso(URL_T);}
  });
  var bq=document.getElementById("bQr"), q=document.getElementById("qr");
  bq.addEventListener("click",function(){var on=q.classList.toggle("on");bq.setAttribute("aria-expanded",on?"true":"false");bq.lastChild.textContent=on?" Ocultar QR":" Mostrar QR";if(on){q.scrollIntoView({behavior:"smooth",block:"center"});}});
  if(!API){return;}
  /* foto del perfil del portal: la misma que "Tu asesor" del catálogo (se guarda una hora en el navegador) */
  var K="grg_asef", av=document.getElementById("avt");
  function ok(f){return typeof f==="string"&&/^data:image\\/(jpeg|png|webp);base64,[A-Za-z0-9+\\/=]+$/.test(f)&&f.length<=60000;}
  function pon(f){if(ok(f)){var i=new Image();i.alt="Foto de "+TIT;i.onload=function(){av.textContent="";av.appendChild(i);};i.src=f;}}
  try{var g=JSON.parse(localStorage.getItem(K)||"null");if(g&&g.t>Date.now()-3600000){pon(g.foto);return;}}catch(e){}
  try{var x=new XMLHttpRequest();x.open("POST",API,true);x.timeout=20000;x.setRequestHeader("Content-Type","text/plain;charset=utf-8");
    x.onload=function(){try{var r=JSON.parse(x.responseText);if(r&&r.ok){var v={foto:ok(r.foto)?r.foto:"",t:Date.now()};try{localStorage.setItem(K,JSON.stringify(v));}catch(e){}pon(v.foto);}}catch(e){}};
    x.send(JSON.stringify({accion:"asesor"}));}catch(e){}
})();
"""


def pagina(a, rel):
    url = url_de(a)
    nom = a["nombre"]
    pila = "Hola " + nom.split()[0] + ", vi tu tarjeta de GR GROUP."
    w_gen = wa(a["tel"], pila)
    opciones = [
        ("casa", "Busco casa", "Para comprar o rentar en Querétaro", wa(a["tel"], pila + " Busco casa para comprar o rentar.")),
        ("manos", "Soy asesor inmobiliario", "Compartimos propiedades y comisión", wa(a["tel"], pila + " Soy asesor inmobiliario y me gustaría trabajar en alianza.")),
        ("llave", "Quiero vender o rentar mi casa", "Te ayudo a publicarla y a encontrar cliente", wa(a["tel"], pila + " Quiero vender o rentar mi casa.")),
        ("user", "Ya soy cliente", "Revisa cómo va tu trámite", rel + "#cliente"),
    ]
    filas = "".join(
        f'<li><a href="{e(h)}"{"" if h.startswith(rel) else " target=\"_blank\" rel=\"noopener\""}><span class="bx">{ic(i)}</span>'
        f'<span><b>{e(t)}</b><small>{e(s)}</small></span>{ic("go").replace("class=\"ic\"", "class=\"ic go\"")}</a></li>'
        for i, t, s, h in opciones)
    desc = f"{nom} · {a['puesto']} en GR GROUP. Guarda su contacto, escríbele por WhatsApp o mira las casas en venta y renta en Querétaro."
    ld = {"@context": "https://schema.org", "@type": "Person", "name": nom, "jobTitle": a["puesto"],
          "telephone": "+" + a["tel"], "email": a["correo"], "url": url,
          "worksFor": {"@type": "RealEstateAgent", "name": "GR GROUP", "url": BASE,
                       "address": {"@type": "PostalAddress", "streetAddress": "Central Park", "addressLocality": "Querétaro",
                                   "addressRegion": "Qro.", "addressCountry": "MX"}}}
    # Botones oficiales de Wallet (insignias en tarjeta/wallet/). Si falta la insignia de Apple, sale un botón negro con texto.
    wal = ""
    w_ap, w_go = a.get("wallet", ""), a.get("wallet_google", "")
    if w_ap.startswith("https://"):
        if os.path.exists(os.path.join(ROOT, "tarjeta", "wallet", "badge-apple-wallet.svg")):
            wal += f'<a class="w-ap" href="{e(w_ap)}"><img src="{rel}tarjeta/wallet/badge-apple-wallet.svg" alt="Añadir a Cartera de Apple" width="150" height="50"></a>'
        else:
            wal += f'<a class="apl w-ap" href="{e(w_ap)}">{ic("wallet")}<span>Añadir a<b>Cartera de Apple</b></span></a>'
    if w_go.startswith("https://"):
        wal += (f'<a class="w-go" href="{e(w_go)}" target="_blank" rel="noopener"><img src="{rel}tarjeta/wallet/badge-google-wallet.svg" '
                f'alt="Añadir a Google Wallet" width="181" height="50"></a>')
    if wal:
        # En iPhone/iPad sale solo el de Apple y en Android solo el de Google; en computadora, los dos.
        wal = (f'<div class="wals" id="wals">{wal}</div>'
               '<script>(function(){var u=navigator.userAgent,w=document.getElementById("wals"),'
               'ios=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1),and=/Android/i.test(u);'
               'if(!w||!(ios||and))return;var q=w.querySelector(ios?".w-go":".w-ap");if(q)q.remove();w.classList.add("solo");})();</script>')
    js = JS % {"url": json.dumps(url), "tit": json.dumps(nom, ensure_ascii=False),
               "api": json.dumps(CLIENTES_API if a.get("foto_api") else "")}
    return f"""<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#181B2E">
<title>{e(nom)} · {e(a['puesto'])} | GR GROUP</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{e(url)}">
<meta property="og:type" content="profile"><meta property="og:site_name" content="GR GROUP · Tu hogar ahora">
<meta property="og:title" content="{e(nom)} · {e(a['puesto'])} | GR GROUP">
<meta property="og:description" content="Guarda mi contacto, escríbeme por WhatsApp o mira las casas en venta y renta.">
<meta property="og:url" content="{e(url)}"><meta property="og:image" content="{e(url)}og.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="{rel}icon.png"><link rel="apple-touch-icon" href="{rel}icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&amp;display=swap">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>{CSS.strip()}</style></head>
<body>
<main class="pg">
<section class="card" aria-label="Tarjeta de presentación">
<a href="{rel}" aria-label="GR GROUP, ir al inicio"><img class="lg" src="{rel}logo-w.png" width="346" height="120" alt="GR GROUP · Tu hogar ahora"></a>
<div class="who"><span class="avt" id="avt" aria-hidden="true">{e(a['iniciales'])}</span>
<div><h1>{e(nom)}</h1><p class="rol">{e(a['puesto'])}</p><p class="area">{e(a['area'])}</p></div></div>
<p class="loc">{ic('pin')}<span><b>{e(OFICINA)}</b>{e(ZONAS)}</span></p>
</section>
<div class="sheet">
<a class="btn save" href="{e(a['archivo'])}.vcf">{ic('save')} Guardar contacto</a>
<div class="quick">
<a href="tel:+{a['tel']}">{ic('tel')}Llamar</a>
<a class="w" href="{e(w_gen)}" target="_blank" rel="noopener">{WA_IC}WhatsApp</a>
<a href="mailto:{e(a['correo'])}">{ic('mail')}Correo</a>
</div>
<h2>¿En qué te ayudo?</h2>
<ul class="opts">{filas}</ul>
<a class="btn cat" href="{rel}#casas">{ic('casa')} Ver casas en venta y renta</a>
<h2>Comparte esta tarjeta</h2>
<div class="sh">
<button class="btn" id="bSh" type="button">{ic('share')} Compartir</button>
<button class="btn" id="bQr" type="button" aria-expanded="false" aria-controls="qr">{ic('qr')}<span> Mostrar QR</span></button>
</div>
{wal}<p class="msg" id="msg" role="status" aria-live="polite"></p>
<div class="qr" id="qr">{qr_svg(url)}<p>Escanéalo con la cámara · {e(url.replace('https://', ''))}</p></div>
<p class="pie">{e(a['tel_txt'])} · <a href="mailto:{e(a['correo'])}">{e(a['correo'])}</a><br><a href="{rel}">grgroups.mx</a> · Tu hogar ahora</p>
</div>
</main>
<script>{JS_MIN(js)}</script>
</body></html>
"""


def JS_MIN(s):
    return "\n".join(l.strip() for l in s.strip().splitlines())


def make_og(a, force):
    out = os.path.join(carpeta(a), "og.jpg")
    if os.path.exists(out) and not force:
        return
    from PIL import Image, ImageDraw, ImageFont
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), (24, 27, 46))
    # brillo naranja arriba a la derecha
    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    for r in range(520, 0, -8):
        gd.ellipse((W - r, -r, W + r, r), fill=int(70 * (1 - r / 520)))
    im.paste(Image.new("RGB", (W, H), (253, 102, 23)), (0, 0), glow)
    d = ImageDraw.Draw(im)

    def font(peso, t):
        for p in (f"/usr/share/fonts/opentype/inter/Inter-{peso}.otf", f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if peso != 'Regular' else ''}.ttf"):
            if os.path.exists(p):
                return ImageFont.truetype(p, t)
        return ImageFont.load_default()
    logo = Image.open(os.path.join(ROOT, "logo.png")).convert("RGBA")  # 528x189, en recuadro blanco como og.jpg del sitio
    caja = Image.new("RGBA", (logo.width + 56, logo.height + 40), (0, 0, 0, 0))
    ImageDraw.Draw(caja).rounded_rectangle((0, 0, caja.width - 1, caja.height - 1), radius=26, fill=(255, 255, 255, 255))
    caja.alpha_composite(logo, (28, 20))
    caja = caja.resize((int(caja.width * .72), int(caja.height * .72)), Image.LANCZOS)
    im.paste(caja, (64, 52), caja)
    # círculo con iniciales
    cx, cy, rr = 150, 384, 86
    d.ellipse((cx - rr - 6, cy - rr - 6, cx + rr + 6, cy + rr + 6), fill=(255, 255, 255))
    d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=(253, 102, 23))
    f = font("ExtraBold", 74)
    d.text((cx, cy), a["iniciales"], font=f, fill=(24, 27, 46), anchor="mm")
    d.text((276, 330), a["nombre"], font=font("ExtraBold", 76), fill=(255, 255, 255), anchor="ls")
    d.text((278, 394), a["puesto"] + " · GR GROUP", font=font("SemiBold", 38), fill=(255, 154, 92), anchor="ls")
    d.text((278, 444), OFICINA, font=font("Regular", 30), fill=(217, 220, 234), anchor="ls")
    d.line((64, 520, W - 64, 520), fill=(70, 74, 100), width=2)
    d.text((64, 572), "Guarda mi contacto · WhatsApp · Casas en venta y renta", font=font("Medium", 30), fill=(217, 220, 234), anchor="ls")
    im.save(out, quality=86, optimize=True)


def main():
    force = "--og" in sys.argv
    for a in ASESORES:
        c = carpeta(a)
        os.makedirs(c, exist_ok=True)
        rel = "../" if not a["slug"] else "../../"
        open(os.path.join(c, "index.html"), "w", encoding="utf-8").write(pagina(a, rel))
        open(os.path.join(c, a["archivo"] + ".vcf"), "w", encoding="utf-8", newline="").write(vcard(a))
        make_og(a, force)
        print("tarjeta:", url_de(a))


if __name__ == "__main__":
    main()

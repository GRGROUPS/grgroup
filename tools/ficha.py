#!/usr/bin/env python3
"""Herramienta para leer la ficha técnica de una casa, o sus fotos con descripción (instrucciones: tools/ALTA-DESDE-FICHA.md).

  python3 tools/ficha.py hojas DIR ARCHIVO...   Guarda en DIR lo que entregó Google Drive (hojas y datos), con su nombre correcto.
  python3 tools/ficha.py mira DIR               Dibuja cada hoja con cuadrícula y con los recuadros que parecen fotos, numerados.
  python3 tools/ficha.py cortes DIR             Revisa resultado.json y dibuja cómo quedaría cada foto. Contesta SI, NO o AVISO.

No usa internet ni guarda nada en el repositorio. Todo se queda en DIR."""
import base64, binascii, json, os, re, sys

try:
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont, ImageOps
except ImportError:
    sys.exit("Faltan numpy y pillow. Corre: python3 -m pip install numpy pillow   y repite el comando.")

LADO = 1100          # tamaño con el que se analizan y se dibujan las hojas
CRED = {"infonavit", "fovissste", "banco"}
NOTAS = {"Precio desde", "Precio negociable", "Más gastos de escrituración", "Incluye mantenimiento"}
CREDITO = {"Cualquier crédito o recurso propio", "Infonavit, bancarios y Cofinavit", "Infonavit y bancarios", "Solo Infonavit", "Solo créditos bancarios",
           "Infonavit, Fovissste y bancarios", "Infonavit y Fovissste", "Fovissste y bancarios", "Solo Fovissste", "Solo de contado", "Por confirmar", "No aplica"}
TIPOS = {"Casa", "Departamento", "Oficina", "Terreno", "Local"}
MUNIS = {"Querétaro", "El Marqués", "Corregidora", "Huimilpan", "San Juan del Río", "Tequisquiapan", "Pedro Escobedo", "Colón", "Ezequiel Montes", "Cadereyta"}
CAMPOS = ["id", "estado", "nota", "op", "tipo", "precio", "precioNota", "fracc", "zona", "municipio", "rec", "banos", "constr", "terr", "niveles", "estac",
          "credito", "creditos", "destacados", "direccion", "contacto", "faltan", "fotos"]


def letra(z):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(f, z)
        except OSError:
            pass
    return ImageFont.load_default(z)


# ---------------------------------------------------------------- hojas
def bytes_de(ruta):
    """El archivo tal cual, o lo que venga en base64 dentro de la respuesta guardada del conector."""
    b = open(ruta, "rb").read()
    if b[:2] == b"\xff\xd8":
        return b, ""
    t = b.decode("utf-8", "replace")
    if '"hojas"' in t and '"clave"' in t:
        return b, ""
    n = re.search(r"F-\d+-(?:hoja-\d\d\.jpg|datos\.json)", t)
    m = max(re.findall(r"[A-Za-z0-9+/=\\n]{40,}", t), key=len, default="").replace("\\n", "")
    try:
        return base64.b64decode(m + "=" * (-len(m) % 4)), n.group(0) if n else ""
    except (binascii.Error, ValueError):
        return b"", ""


def sueltas(dat):
    """Botón "Agregar con fotos": la descripción y dónde quedó cada foto en su hoja, {n: (p, x, y, w, h)}. None si es una ficha."""
    ts = dat.get("textos") or []
    if not ts or not str(ts[0]).startswith("GRG-FOTOS\n"):
        return None
    desc = ""; pos = {}
    for p, t in enumerate(ts, 1):
        t, _, resto = str(t).partition("\nDESCRIPCION\n")   # lo que sigue lo escribió una persona: no se busca ahí ninguna posición
        if p == 1: desc = resto
        for m in re.finditer(r"^foto (\d+): (\d+) (\d+) (\d+) (\d+)$", t, re.M):
            pos[int(m.group(1))] = (p,) + tuple(int(m.group(k)) for k in range(2, 6))
    return desc.strip(), pos


def hojas(d, rutas):
    os.makedirs(d, exist_ok=True)
    malas = 0
    for r in rutas:
        nombre = ""
        if "=" in r and not os.path.exists(r):
            nombre, r = r.split("=", 1)
        b, n = bytes_de(r)
        nombre = nombre or n
        if b[:2] == b"\xff\xd8":
            m = re.search(r"hoja-?(\d+)", nombre)
            if not m:
                print("NO   %s: di qué hoja es, así: hoja-01=%s" % (r, r)); malas += 1; continue
            s = "hoja-%02d.jpg" % int(m.group(1))
            open(os.path.join(d, s), "wb").write(b)
            print("SI   %s: %d × %d" % ((s,) + Image.open(os.path.join(d, s)).size))
            continue
        try:
            j = json.loads(b.decode("utf-8-sig"))
            assert re.fullmatch(r"F-\d+", j["id"]) and re.fullmatch(r"[a-f0-9]{16}", j["clave"]) and int(j["vez"]) and int(j["hojas"])
        except Exception:
            print("NO   %s: no es una hoja ni los datos de la ficha" % r); malas += 1; continue
        json.dump(j, open(os.path.join(d, "datos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("SI   datos.json: ficha %s, %d hojas, el resultado se llamará %s-resultado-%s-%d.json" % (j["id"], j["hojas"], j["id"], j["clave"], j["vez"]))
    p = os.path.join(d, "datos.json")
    if os.path.exists(p):
        j = json.load(open(p, encoding="utf-8"))
        f = [i for i in range(1, j["hojas"] + 1) if not os.path.exists(os.path.join(d, "hoja-%02d.jpg" % i))]
        print("RESULTADO: " + ("faltan las hojas %s" % f if f else "COMPLETA"))
        su = sueltas(j)
        if su:
            open(os.path.join(d, "descripcion.txt"), "w", encoding="utf-8").write(su[0])
            print("FORMA: FOTOS Y DESCRIPCIÓN (%d fotos; la descripción está en descripcion.txt)" % len(su[1]))
        else:
            print("FORMA: FICHA")
        for i, t in enumerate([] if su else j.get("textos") or []):
            if t.strip():
                open(os.path.join(d, "texto-%02d.txt" % (i + 1)), "w", encoding="utf-8").write(t)
    else:
        print("RESULTADO: falta el archivo de datos")
    return malas


# ---------------------------------------------------------------- mira
def textura(a):
    """0 a 1: qué tanto parece foto (muchos tonos distintos) y no texto, color liso, mapa o plano."""
    if a.shape[0] < 8 or a.shape[1] < 8:
        return 0
    q = (a[::2, ::2] // 16).astype(int)
    k = q[..., 0] * 256 + q[..., 1] * 16 + q[..., 2]
    n = np.bincount(k.ravel()); n = np.sort(n[n > 0])[::-1] / k.size
    return float(1 - n[:6].sum())


def corta(a, x0, y0, x1, y1, out, prof=0):
    r = a[y0:y1, x0:x1]; h, w = r.shape[:2]
    if h < 60 or w < 60 or prof > 14:
        return
    f = r.astype(np.int16)
    # 1. canales lisos (márgenes y espacios entre fotos)
    lisa = [f.std(axis=1).max(axis=1) < 7, f.std(axis=0).max(axis=1) < 7]
    mejor = None
    for eje in (0, 1):
        v = lisa[eje]; n = len(v)
        i = 0
        while i < n and v[i]: i += 1
        j = n
        while j > i and v[j - 1]: j -= 1
        if i or j < n:
            return corta(a, x0, y0 + i, x1, y0 + j, out, prof + 1) if eje == 0 else corta(a, x0 + i, y0, x0 + j, y1, out, prof + 1)
        i = 0
        while i < n:
            if v[i]:
                j = i
                while j < n and v[j]: j += 1
                if mejor is None or j - i > mejor[2] - mejor[1]: mejor = (eje, i, j)
                i = j
            i += 1
    if mejor:
        e, i, j = mejor
        for p in ((0, i), (j, (h, w)[e])):
            corta(a, x0, y0 + p[0], x1, y0 + p[1], out, prof + 1) if e == 0 else corta(a, x0 + p[0], y0, x0 + p[1], y1, out, prof + 1)
        return
    # 2. fotos pegadas: una raya recta de lado a lado
    mejor = None
    for eje in (0, 1):
        g = np.abs(np.diff(f, axis=eje)).max(axis=2); n = g.shape[eje]
        p = (g > 14).mean(axis=1 - eje); med = np.convolve(p, np.ones(9) / 9, "same")
        for k in range(50, n - 50):
            s = p[k] - med[k]
            if p[k] > .72 and s > .28 and (mejor is None or s > mejor[2]): mejor = (eje, k + 1, s)
    if mejor:
        e, k = mejor[:2]
        for p in ((0, k), (k, (h, w)[e])):
            corta(a, x0, y0 + p[0], x1, y0 + p[1], out, prof + 1) if e == 0 else corta(a, x0 + p[0], y0, x0 + p[1], y1, out, prof + 1)
        return
    if textura(r) > .45:
        out.append((x0, y0, x1, y1))


def recuadros(im):
    s = im.copy(); s.thumbnail((LADO, LADO)); a = np.asarray(s.convert("RGB")); out = []
    corta(a, 0, 0, a.shape[1], a.shape[0], out)
    W, H = s.size
    return [dict(x=round(x0 * 1000 / W), y=round(y0 * 1000 / H), w=round((x1 - x0) * 1000 / W), h=round((y1 - y0) * 1000 / H)) for x0, y0, x1, y1 in sorted(out, key=lambda b: (b[1] // 40, b[0]))]


def lista_hojas(d):
    return [(int(f[5:7]), os.path.join(d, f)) for f in sorted(os.listdir(d)) if re.fullmatch(r"hoja-\d\d\.jpg", f)]


def cuadricula(im, cajas=()):
    s = im.copy(); s.thumbnail((LADO, LADO)); W, H = s.size
    m = 34; g = Image.new("RGB", (W + m + 22, H + m + 12), "white"); g.paste(s, (m, m)); d = ImageDraw.Draw(g, "RGBA"); f = letra(13)
    for k in range(0, 1001, 50):
        x, y = m + W * k / 1000, m + H * k / 1000; f10 = k % 100 == 0
        d.line((x, m, x, m + H), fill=(255, 0, 200, 130 if f10 else 50)); d.line((m, y, m + W, y), fill=(255, 0, 200, 130 if f10 else 50))
        if f10: d.text((x - 10, 10), str(k), font=f, fill="black"); d.text((2, y - 7), str(k), font=f, fill="black")
    for n, c in cajas:
        x0, y0, x1, y1 = m + c["x"] * W / 1000, m + c["y"] * H / 1000, m + (c["x"] + c["w"]) * W / 1000, m + (c["y"] + c["h"]) * H / 1000
        d.rectangle((x0, y0, x1, y1), outline=(0, 90, 255, 255), width=4); d.rectangle((x0, y0, x0 + 46, y0 + 32), fill=(0, 90, 255, 255)); d.text((x0 + 7, y0 + 3), str(n), font=letra(22), fill="white")
    return g


def mira(d):
    n = 0; su = sueltas(json.load(open(os.path.join(d, "datos.json"), encoding="utf-8")))
    if su: print("Son fotos sueltas: cada recuadro azul es una foto completa. Copia sus números tal cual.")
    for p, ruta in lista_hojas(d):
        im = Image.open(ruta).convert("RGB"); cs = []
        if su:
            cs = [(k, dict(zip("xywh", c[1:]))) for k, c in sorted(su[1].items()) if c[0] == p]
        for c in [] if su else recuadros(im):
            n += 1; cs.append((n, c))
        cuadricula(im, cs).save(os.path.join(d, "ver-%02d.png" % p))
        print("Hoja %d (%d × %d): abre ver-%02d.png" % (p, im.width, im.height, p))
        for k, c in cs:
            print(('  foto' if su else '  recuadro') + ' %d: "p":%d,"x":%d,"y":%d,"w":%d,"h":%d' % (k, p, c["x"], c["y"], c["w"], c["h"]))
        if not cs: print("  sin recuadros: mide tú las fotos con la cuadrícula")


# ---------------------------------------------------------------- cortes
def cortes(d):
    mal = []; av = []
    def no(t): mal.append(t); print("NO     " + t)
    def aviso(t): av.append(t); print("AVISO  " + t)
    dat = json.load(open(os.path.join(d, "datos.json"), encoding="utf-8"))
    try:
        r = json.load(open(os.path.join(d, "resultado.json"), encoding="utf-8"))
    except Exception as e:
        print("NO     resultado.json no se puede leer: %s" % e); return 1
    if r.get("id") != dat["id"]: no("id debe ser %s" % dat["id"])
    if r.get("estado") == "error":
        if not isinstance(r.get("nota"), str) or not 10 <= len(r["nota"]) <= 200: no("con estado error, nota dice en una frase qué pasó (10 a 200 letras)")
        print("RESULTADO: " + ("PASA" if not mal else "FALTA")); return len(mal)
    if r.get("estado") != "listo": no('estado es "listo" o "error"')
    for k in CAMPOS:
        if k not in r: no("falta el campo %s (si la ficha no lo dice, null)" % k)
    for k in r:
        if k not in CAMPOS: no("el campo %s no existe" % k)
    g = r.get
    def num(k, mn, mx, medio=False):
        v = g(k)
        if v is None: return
        if isinstance(v, bool) or not isinstance(v, (int, float)): no("%s es un número sin comillas o null" % k); return
        if not mn <= v <= mx: no("%s = %s no es creíble (de %s a %s)" % (k, v, mn, mx))
        if medio and v * 2 != int(v * 2): no("%s va de medio en medio (2, 2.5, 3)" % k)
    for k, ops in (("op", {"Venta", "Renta"}), ("tipo", TIPOS), ("precioNota", NOTAS), ("credito", CREDITO)):
        if g(k) is not None and g(k) not in ops: no("%s solo puede ser: %s o null" % (k, ", ".join(sorted(ops))))
    renta = g("op") == "Renta"
    num("precio", 1500 if renta else 150000, 400000 if renta else 150000000); num("rec", 0, 15); num("banos", 0, 15, True); num("constr", 15, 5000); num("terr", 15, 500000); num("niveles", 1, 30); num("estac", 0, 30)
    if g("municipio") is not None and g("municipio") not in MUNIS: aviso("municipio %s no está en la lista; revisa que esté bien escrito" % g("municipio"))
    for k, n in (("fracc", 80), ("zona", 160), ("municipio", 60), ("direccion", 200), ("contacto", 200), ("nota", 200)):
        v = g(k)
        if v is not None and (not isinstance(v, str) or not v.strip() or len(v) > n or re.search(r"[<>{}]|https?:|www\.", v)): no("%s es texto de hasta %d letras, sin enlaces, o null" % (k, n))
    cr = g("creditos")
    if not isinstance(cr, list) or any(c not in CRED for c in cr): no("creditos es una lista con infonavit, fovissste o banco (o vacía)")
    elif renta and cr: no("en renta creditos va vacía")
    if renta and g("credito") != "No aplica": no("en renta credito es No aplica")
    ds = g("destacados")
    if not isinstance(ds, list) or len(ds) > 12 or any(not isinstance(x, str) or not 3 <= len(x) <= 90 for x in ds): no("destacados es una lista de hasta 12 frases de 3 a 90 letras")
    else:
        for x in ds:
            if re.search(r"rec[aá]mara|ba[nñ]o|\$|cr[eé]dito|infonavit|fovissste|comisi[oó]n|asesor", x, re.I) and not re.search(r"en planta baja|principal|vestidor", x, re.I): no('destacados: quita "%s" (recámaras, baños, precio, crédito y comisión no van aquí)' % x)
            if re.search(r"\d{7,}|(\d[ -]?){10}|@|https?:|www\.|[<>]", x): no('destacados: quita "%s" (sin teléfonos, correos ni enlaces)' % x)
            if g("direccion") and len(g("direccion")) > 8 and g("direccion").lower()[:18] in x.lower(): no("destacados no lleva la dirección exacta")
    fa = [k for k in ("op", "precio", "fracc", "municipio", "rec", "banos", "constr", "terr") if g(k) is None and not (g("tipo") in ("Terreno", "Local", "Oficina") and k in ("rec", "banos", "constr"))]
    if g("credito") in (None, "Por confirmar") and not renta: fa.append("credito")
    if not isinstance(g("faltan"), list) or set(g("faltan")) != set(fa): no("faltan debe ser exactamente %s" % json.dumps(fa))
    # texto de la ficha: el precio tiene que venir en ella
    su = sueltas(dat); mx = 40 if su else 30
    tx = re.sub(r"[ ,.\u00a0']", "", su[0] if su else "".join(dat.get("textos") or []))
    if len(tx) > 80 and g("precio") and str(int(g("precio"))) not in tx: aviso("el precio %s no aparece tal cual en el texto de la ficha; vuelve a verlo en la hoja" % g("precio"))
    fs = g("fotos"); hs = dict(lista_hojas(d)); hechas = []; ims = {}
    if not isinstance(fs, list) or len(fs) > mx: no("fotos es una lista de hasta %d" % mx); fs = []
    if not fs: aviso("no hay ninguna foto; solo está bien si de verdad no hay fotos de la casa")
    if su and len(fs) < len(su[1]): aviso("dejaste fuera %d de %d fotos; la nota debe decir cuántas y por qué" % (len(su[1]) - len(fs), len(su[1])))
    for i, f in enumerate(fs, 1):
        try:
            p, x, y, w, h = (int(f[k]) for k in "pxywh"); aj = f["ajena"]; q = str(f["que"])
            assert isinstance(aj, bool) and 3 <= len(q) <= 60
        except Exception:
            no('foto %d: lleva "p","x","y","w","h" (números), "ajena" (true o false) y "que" (texto corto)' % i); continue
        if p not in hs: no("foto %d: no existe la hoja %d" % (i, p)); continue
        if x < 0 or y < 0 or w < 40 or h < 25 or x + w > 1001 or y + h > 1001: no("foto %d: el recuadro se sale de la hoja o es muy chico" % i); continue
        if su and (p, x, y, w, h) not in su[1].values(): no("foto %d: sus números no son los de ninguna foto. Cópialos tal cual del comando mira" % i); continue
        im = ims.setdefault(p, Image.open(hs[p]).convert("RGB")); W, H = im.size
        c = im.crop((round(x * W / 1000), round(y * H / 1000), round((x + w) * W / 1000), round((y + h) * H / 1000)))
        if min(c.size) < 250 and not su: no("foto %d: queda muy chica (%d × %d). Quítala" % (i, c.width, c.height)); continue
        if textura(np.asarray(c)) < .35: aviso("foto %d: parece texto, mapa, plano o logotipo. Mírala" % i)
        a = np.asarray(c.resize((200, 200))).astype(int)
        for lado, b in () if su else (("arriba", a[:3]), ("abajo", a[-3:]), ("izquierda", a[:, :3]), ("derecha", a[:, -3:])):
            if b.reshape(-1, 3).std(axis=0).max() < 5: aviso("foto %d: le sobra una orilla lisa %s" % (i, lado))
        for j, (p2, x2, y2, w2, h2, _) in enumerate(hechas, 1):
            if p2 == p:
                ix = max(0, min(x + w, x2 + w2) - max(x, x2)) * max(0, min(y + h, y2 + h2) - max(y, y2))
                if ix > .15 * min(w * h, w2 * h2): no("foto %d se encima con la foto %d" % (i, j))
        hechas.append((p, x, y, w, h, c))
    for v in range(0, len(hechas), 6):
        g2 = Image.new("RGB", (1200, 900), "#333"); dr = ImageDraw.Draw(g2)
        for k, x in enumerate(hechas[v:v + 6]):
            c = x[5].copy(); c.thumbnail((380, 390)); px, py = 10 + k % 3 * 398, 45 + k // 3 * 450; g2.paste(c, (px, py)); dr.text((px, py - 34), "foto %d" % (v + k + 1), font=letra(22), fill="white")
        s = "cortes-%d.png" % (v // 6 + 1); g2.save(os.path.join(d, s)); print("Abre %s (fotos %d a %d)" % (s, v + 1, min(v + 6, len(hechas))))
    print("RESULTADO: " + ("PASA" if not mal else "FALTA") + " (%d por corregir, %d avisos)" % (len(mal), len(av)))
    return len(mal)


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) >= 3 and a[0] == "hojas": sys.exit(1 if hojas(a[1], a[2:]) else 0)
    if len(a) == 2 and a[0] == "mira": sys.exit(mira(a[1]))
    if len(a) == 2 and a[0] == "cortes": sys.exit(1 if cortes(a[1]) else 0)
    sys.exit(__doc__)

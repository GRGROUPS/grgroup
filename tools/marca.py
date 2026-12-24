#!/usr/bin/env python3
"""Marca de agua de GR GROUP en las fotos de las casas (fotos/GR-xxx/N.jpg).

La pone tools/build.py antes de hacer las miniaturas, así que toda foto nueva (del portal o subida a mano)
sale con la marca sin hacer nada más. Es el logo en blanco, semitransparente y al centro, con un contorno
suave que se nota más donde la foto es clara.

- Nunca se pone dos veces: la foto ya marcada lleva una nota en su comentario JPEG; si la nota se perdió
  (por ejemplo, se bajó del sitio y se volvió a subir), se reconoce el dibujo de la marca.
- Las que ya traen la marca de otro sitio no llevan la nuestra: están en tools/marca-ajenas.json con la huella
  del archivo. Las del portal llegan con la casilla "Ya trae marca de otro sitio" (nota GRG-AJENA en el JPEG).

Uso:
  python3 tools/marca.py                      marca las que falten
  python3 tools/marca.py --ver                dice cuáles faltan, sin tocar nada
  python3 tools/marca.py --ajena fotos/GR-xxx/N.jpg [...]   apunta que ya traen marca de otro sitio
                                              (tiene que ser la foto sin nuestra marca)
"""
import hashlib
import json
import os
import re
import sys

from PIL import Image, ImageChops, ImageFilter, ImageOps, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AJENAS = os.path.join(ROOT, "tools", "marca-ajenas.json")
NOTA = "Marca de agua GR GROUP v1"       # comentario JPEG de las fotos ya marcadas
NOTA_AJENA = "GRG-AJENA"                 # comentario que pone el portal en las que ya traen marca de otro sitio
UMBRAL = 0.15                            # parecido mínimo con el dibujo para darla por ya marcada (limpias: hasta 0.05; marcadas: desde 0.26)
_mascara = None


def mascara():
    global _mascara
    if _mascara is None:
        _mascara = Image.open(os.path.join(ROOT, "tools", "marca-agua.png")).convert("L")
    return _mascara


def lugar(w, h, ancho=None, cy=None):
    """(caja, dibujo): dónde va la marca en una foto de w x h y su máscara a ese tamaño, con margen para el contorno.
    Sin ancho ni altura (cy), al centro y del tamaño que toca a la foto."""
    m = mascara()
    ancho = ancho or max(24, round(min(0.52 * w, 0.46 * (w * h) ** 0.5)))
    alto = max(8, round(ancho * m.height / m.width))
    p = max(4, round(ancho * 0.05))
    dibujo = Image.new("L", (ancho + 2 * p, alto + 2 * p))
    dibujo.paste(m.resize((ancho, alto), Image.LANCZOS), (p, p))
    x, y = (w - ancho) // 2 - p, round((h / 2 if cy is None else cy) - alto / 2) - p
    return (x, y, x + dibujo.width, y + dibujo.height), dibujo


def poner(im, **donde):
    """Pone la marca sobre la imagen (RGB), en su lugar."""
    caja, dibujo = lugar(*im.size, **donde)
    ancho = dibujo.width
    r = im.crop(caja)
    luz = r.convert("L").filter(ImageFilter.GaussianBlur(max(2, ancho * 0.055)))
    # contorno oscuro y suave: casi no se nota en fotos oscuras y da forma al blanco en paredes claras
    halo = dibujo.filter(ImageFilter.GaussianBlur(max(1.6, ancho * 0.008))).point(lambda v: min(255, int(v * 1.5)))
    halo = ImageChops.subtract(halo, dibujo)
    fuerza = luz.point(lambda v: int(255 * (0.22 + 0.36 * max(0, v - 80) / 175)))
    r = Image.composite(Image.new("RGB", r.size, (12, 14, 28)), r, ImageChops.multiply(halo, fuerza))
    fuerza = luz.point(lambda v: int(255 * (0.42 + 0.22 * max(0, v - 110) / 145)))
    r = Image.composite(Image.new("RGB", r.size, (255, 255, 255)), r, ImageChops.multiply(dibujo, fuerza))
    im.paste(r, caja[:2])
    return im


def _relieve(im):
    """Lo que cambia a trazo fino, sin la luz general ni los bordes fuertes de la foto."""
    a = ImageChops.subtract(im, im.filter(ImageFilter.GaussianBlur(3)), 1, 128)
    return a.point(lambda v: max(104, min(152, v)))


def parecido(im):
    """Qué tanto se ve ya nuestra marca en su lugar (0 = nada, 1 = idéntica)."""
    caja, dibujo = lugar(*im.size)
    esc = 360 / dibujo.width
    tam = (360, max(8, round(dibujo.height * esc)))
    a = _relieve(im.convert("L").crop(caja).resize(tam, Image.LANCZOS))
    b = _relieve(dibujo.resize(tam, Image.LANCZOS))
    ma, mb = ImageStat.Stat(a), ImageStat.Stat(b)
    if ma.stddev[0] < 0.5:
        return 0.0
    da, db = a.tobytes(), b.tobytes()
    cov = sum((x - ma.mean[0]) * (y - mb.mean[0]) for x, y in zip(da, db)) / len(da)
    return cov / (ma.stddev[0] * mb.stddev[0])


def nota(ruta_o_im):
    im = ruta_o_im if isinstance(ruta_o_im, Image.Image) else Image.open(ruta_o_im)
    c = im.info.get("comment", b"")
    return c.decode("utf-8", "ignore") if isinstance(c, bytes) else str(c)


def huella(ruta):
    return hashlib.sha1(open(ruta, "rb").read()).hexdigest()[:16]


def lee_ajenas():
    try:
        return json.load(open(AJENAS, encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def guarda_ajenas(d):
    orden = dict(sorted(d.items(), key=lambda kv: [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", kv[0])]))
    open(AJENAS, "w", encoding="utf-8").write(json.dumps(orden, ensure_ascii=False, indent=1) + "\n")


def apunta_ajena(ruta, motivo="ya trae marca de otro sitio"):
    d = lee_ajenas()
    d[ruta] = {"huella": huella(os.path.join(ROOT, ruta)), "motivo": motivo}
    guarda_ajenas(d)


def le_toca(ruta):
    """True si a esa foto le falta la marca: ni la tiene ya ni trae la de otro sitio."""
    p = os.path.join(ROOT, ruta)
    im = Image.open(p)
    c, a = nota(im), lee_ajenas().get(ruta)
    if c == NOTA or NOTA_AJENA in c or (a and a["huella"] == huella(p)):
        return False
    return parecido(ImageOps.exif_transpose(im)) < UMBRAL


def fotos():
    base = os.path.join(ROOT, "fotos")
    for d in sorted(os.listdir(base)):
        carpeta = os.path.join(base, d)
        if os.path.isdir(carpeta):
            for f in sorted(os.listdir(carpeta)):
                if re.match(r"^[\w.-]+\.(jpe?g|png|webp)$", f, re.I) and os.path.isfile(os.path.join(carpeta, f)):
                    yield f"fotos/{d}/{f}"


def marcar(ruta):
    """Marca el archivo. Regresa 'marcada' o 'ya' (ya tenía la nuestra)."""
    p = os.path.join(ROOT, ruta)
    im = Image.open(p)
    if nota(im) == NOTA:
        return "ya"
    girada = ImageOps.exif_transpose(im)
    es_jpg = im.format == "JPEG"
    if parecido(girada) >= UMBRAL:       # ya la trae, aunque perdió la nota: no se vuelve a poner
        return "ya"
    icc = im.info.get("icc_profile")
    tabla, sub = (im.quantization, "keep") if es_jpg and im.mode == "RGB" else (None, None)
    res = poner(girada.convert("RGB"))
    tmp = p + ".tmp"
    if es_jpg:
        from PIL import JpegImagePlugin
        muestreo = JpegImagePlugin.get_sampling(im)
        kw = dict(qtables=tabla, subsampling=muestreo if muestreo >= 0 else 2) if tabla else dict(quality=88)
        res.save(tmp, "JPEG", optimize=True, progressive=True, comment=NOTA.encode(), icc_profile=icc, **kw)
    elif im.format == "PNG":
        res.save(tmp, "PNG", optimize=True, icc_profile=icc)
    else:
        res.save(tmp, im.format, quality=88, icc_profile=icc)
    os.replace(tmp, p)
    return "marcada"


def main(solo_ver=False):
    ajenas, cambio = lee_ajenas(), False
    n = {"marcada": 0, "ya": 0, "ajena": 0}
    todas = list(fotos())
    for k in [k for k in ajenas if k not in todas]:      # foto que se quitó
        del ajenas[k]
        cambio = True
    for r in todas:
        p = os.path.join(ROOT, r)
        try:
            c = nota(p)
            if c == NOTA:
                n["ya"] += 1
                continue
            if r in ajenas and ajenas[r]["huella"] == huella(p):
                n["ajena"] += 1
                continue
            if NOTA_AJENA in c:
                ajenas[r] = {"huella": huella(p), "motivo": "ya trae marca de otro sitio (indicado en el portal)"}
                cambio = True
                n["ajena"] += 1
                continue
            if solo_ver:
                print("  falta", r)
                n["marcada"] += 1
            else:
                n[marcar(r)] += 1
        except Exception as e:                           # una foto dañada no detiene la publicación de lo demás
            print(f"  {r}: no pude revisar la marca ({e})")
    if cambio and not solo_ver:
        guarda_ajenas(ajenas)
    if n["marcada"]:
        print(n["marcada"], "fotos por marcar" if solo_ver else "fotos con marca nueva")
    return n


if __name__ == "__main__":
    if "--ajena" in sys.argv:
        for r in sys.argv[sys.argv.index("--ajena") + 1:]:
            if nota(os.path.join(ROOT, r)) == NOTA:
                sys.exit(f"{r} ya tiene la marca de GR GROUP: pon primero la foto original")
            apunta_ajena(r)
            print("apuntada", r)
    else:
        print(main("--ver" in sys.argv))

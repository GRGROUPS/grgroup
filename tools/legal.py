#!/usr/bin/env python3
"""Páginas legales de grgroups.mx: privacidad/ (aviso de privacidad integral) y terminos/ (términos y condiciones).

Los textos viven aquí, en un solo lugar. Para cambiarlos:
    python3 tools/legal.py          # escribe privacidad/index.html y terminos/index.html
    python3 tools/legal.py --md     # imprime los textos en Markdown (para revisarlos en un documento)

DATOS son los del negocio. Lo que está en None no se publica: se llena cuando exista el dato real, nunca antes.
Marcas del texto: **negritas**, [texto](enlace), "- " al inicio de un renglón para listas.
El aviso corto que sale bajo los formularios está en index.html (privHtml) y debe decir lo mismo que este.
"""
import html
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://grgroups.mx/"

DATOS = dict(
    responsable="Carlos Guerra Medina",
    comercial="GR Groups",
    marca="GR GROUP",
    oficinas="Central Park, Querétaro, Querétaro, México",
    domicilio="Av. Los Fresnos #201, Rancho San Pedro, C.P. 76113, Querétaro, Querétaro",
    horario="de lunes a viernes, de 7 a. m. a 5 p. m.",
    licencia=None,          # número de licencia estatal de agente o empresa inmobiliaria (Querétaro)
    contrato_profeco=None,  # número y fecha de registro del contrato de adhesión ante Profeco
    tel="442 103 5902", tel_l="+524421035902", wa="524421035902",
    correo="contacto@grgroups.mx",
)
FECHA = "enero de 2027"
D = DATOS
WA = f"https://wa.me/{D['wa']}"
CONTACTO = f"WhatsApp o teléfono [{D['tel']}](tel:{D['tel_l']}) o el correo [{D['correo']}](mailto:{D['correo']})"
DOM = f", con domicilio para notificaciones en {D['domicilio']}, y oficinas en {D['oficinas']}" if D["domicilio"] else f", con oficinas en {D['oficinas']}"


def si(k, t):
    """Renglón que solo sale cuando el dato ya existe."""
    return [t.format(**D)] if D[k] else []


PRIVACIDAD = dict(
    slug="privacidad", h1="Aviso de privacidad",
    title="Aviso de privacidad | GR GROUP",
    desc="Qué datos personales usa GR GROUP, para qué, con quién se comparten y cómo pedir que se corrijan o se borren.",
    resumen=[
        "- Usamos tus datos para atenderte, agendar tu visita y acompañarte en tu compra o renta.",
        "- No los vendemos.",
        "- Puedes pedir que los corrijamos, los borremos o dejemos de usarlos, sin costo.",
    ],
    secciones=[
        ("Quién es responsable de tus datos", [
            f"{D['responsable']}, que opera con el nombre comercial {D['comercial']} y la marca {D['marca']}{DOM}, es responsable de tus datos personales conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares.",
            f"Para cualquier tema de privacidad puedes usar {CONTACTO}.",
        ]),
        ("Qué datos usamos", [
            "Solo usamos lo que tú nos das y lo que hace falta para que el sitio funcione.",
            "- **Si agendas una visita o nos dejas tus datos:** nombre, WhatsApp o teléfono, la casa, el día y la hora. Si quieres, también correo, zona, recámaras, fecha en que buscas, comentarios y las casas que guardaste como favoritas.",
            "- **Si nos cuentas de tu presupuesto o crédito:** presupuesto, forma de pago, si ya tienes precalificación y monto aproximado de crédito. Si pides por WhatsApp que calculemos tu crédito, también tu salario aproximado. Son datos financieros o patrimoniales y darlos es opcional.",
            "- **Si quieres vender o rentar tu casa:** tus datos de contacto, los del inmueble, sus fotos y los documentos que muestren que puedes ofrecerlo.",
            "- **Si ya compraste o rentaste con nosotros (sección “Ya soy cliente”):** datos de contacto, dirección y precio del inmueble, forma de pago, institución y monto del crédito, enganche, renta, depósito, fechas, notaría, avances del trámite y, si la hay, el nombre de la persona que compra contigo. Tu código de acceso no se guarda en texto legible.",
            "- **Si avanzas a una compraventa o renta:** los datos y documentos que pidan el contrato, el crédito, la notaría o la ley, como identificación oficial, CURP, RFC, comprobante de domicilio y ocupación.",
            "- **Si eres asesor o parte del equipo:** nombre, correo, teléfono, foto, citas y comisiones que se registran en el portal del equipo.",
            "- **Datos técnicos:** al agendar consultamos la dirección IP de tu conexión con el servicio ipify para detectar citas falsas. En nuestro registro no queda la IP, solo una clave calculada a partir de ella y de tu teléfono, que dura 48 horas.",
            "No pedimos datos sensibles, como salud, religión u origen étnico, ni números de tarjeta, cuentas o contraseñas. Te pedimos no escribirlos en los comentarios. Si nos das datos de otra persona, hazlo con su permiso. El sitio no está dirigido a menores de edad.",
        ]),
        ("Para qué los usamos", [
            "**Son necesarios para darte el servicio:**",
            "- Contestarte, agendar, confirmar y recordarte tu visita.",
            "- Buscar casas que se ajusten a lo que necesitas y orientarte sobre tu forma de pago.",
            "- Dar seguimiento a tu compra, venta o renta y mostrarte sus avances en “Ya soy cliente”.",
            "- Preparar contratos y trámites que tú pidas.",
            "- Cumplir obligaciones legales, atender quejas y evitar citas falsas.",
            "**Son opcionales y puedes decir que no:**",
            "- Avisarte de casas nuevas parecidas a la que buscas.",
            "- Publicar tu opinión, tu nombre o tu foto. Esto solo lo hacemos si nos das permiso aparte.",
            f"Para decir que no a los avisos, escríbenos “No quiero avisos” por [WhatsApp]({WA}) o correo, desde el primer contacto o cuando quieras. Eso no afecta tu visita ni tu trámite.",
        ]),
        ("Tu consentimiento", [
            "Al enviar un formulario después de tener este aviso a la vista, aceptas que usemos tus datos para lo que se explica aquí. Para tus datos financieros o patrimoniales la ley pide tu consentimiento expreso: nos lo das al marcar la casilla de autorización del formulario.",
            "Puedes retirar tu consentimiento en cualquier momento por los medios de la sección “Tus derechos”. Conservaremos solo lo que la ley nos obligue a guardar.",
        ]),
        ("Con quién los compartimos", [
            "No vendemos ni rentamos tus datos. Los compartimos solo en estos casos y solo lo necesario:",
            "- **Propietario, desarrollador o asesor que tiene la casa:** tu nombre, tu contacto y la hora de la visita, para poder mostrártela.",
            "- **Infonavit, Fovissste, banco, valuador o notaría:** lo que pida el trámite, cuando tú decides iniciarlo.",
            "- **Autoridades:** cuando una ley o una orden nos obligue.",
            "Si no quieres que compartamos tus datos con alguien de los dos primeros grupos, dínoslo antes de la visita o del trámite. Es posible que entonces no podamos agendar esa casa o continuar ese trámite.",
            "También usamos proveedores que guardan o procesan información por nosotros: Google para formularios, hojas de cálculo, calendario y correo, y GitHub para alojar el sitio. Sus servidores pueden estar fuera de México. Si nos escribes por WhatsApp, Meta trata esa conversación con sus propias reglas.",
        ]),
        ("Qué se guarda en tu navegador", [
            "No usamos cookies de publicidad. El sitio guarda en tu propio navegador información para funcionar:",
            "- Tus casas favoritas.",
            "- Una copia de las solicitudes que enviaste, con los datos que escribiste.",
            "- Tu sesión de “Ya soy cliente”, que se cierra a las 2 horas.",
            "- Ajustes del sitio, como los avisos que ya cerraste, y el anuncio por el que llegaste, durante 7 días.",
            "Contamos las visitas y los pasos para agendar sin guardar tu nombre. Puedes borrar todo desde la configuración de tu navegador, en los datos del sitio grgroups.mx. Hazlo si usas un equipo compartido.",
            "Los mapas, las letras y otros servicios del sitio, como Google, OpenStreetMap, OpenFreeMap, Esri, Komoot y Amazon, reciben la dirección IP de tu conexión para poder mostrarte su contenido. Lo que escribes en la calculadora se queda en tu navegador, salvo que toques “Quiero esta casa” y envíes el formulario.",
        ]),
        ("Cuánto tiempo los conservamos", [
            "Conservamos tus datos mientras te atendemos y, después, solo el tiempo necesario para cumplir obligaciones legales o responder reclamaciones. Luego los bloqueamos y los borramos.",
            "Cuando la ley contra el lavado de dinero aplica a una operación, los documentos de identificación se guardan al menos 10 años.",
        ]),
        ("Tus derechos", [
            "Puedes pedir acceso a tus datos, corregirlos, cancelarlos u oponerte a su uso (derechos ARCO), retirar tu consentimiento o limitar cómo los usamos. Escríbenos a "
            f"[{D['correo']}](mailto:{D['correo']}?subject=Derechos%20ARCO) o por [WhatsApp]({WA}) con:",
            "- Tu nombre y un medio para contestarte.",
            "- Un documento que confirme tu identidad o, si alguien te representa, la representación. Lo usamos solo para tu solicitud.",
            "- Qué pides y sobre qué datos. Si es una corrección, el dato correcto y su comprobante.",
            f"{D['responsable']} atiende estas solicitudes. Te contestamos en un máximo de 20 días hábiles y, si procede, lo hacemos efectivo dentro de los 15 días hábiles siguientes. Estos plazos pueden ampliarse una sola vez por un periodo igual si el caso lo justifica, y te avisaremos. Es gratis; solo podrían cobrarse envío o copias.",
            "Si no te contestamos o no estás de acuerdo con la respuesta, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno dentro de los 15 días hábiles siguientes. Para no recibir publicidad también puedes inscribir tu número en el Registro Público para Evitar Publicidad de Profeco.",
        ]),
        ("Cómo los cuidamos", [
            "El sitio usa conexión cifrada. El portal del equipo y la sección “Ya soy cliente” piden un código personal, y cada persona del equipo ve solo lo que corresponde a su función. Si una falla de seguridad afectara de forma importante tus derechos, te avisaremos.",
        ]),
        ("Cambios a este aviso", [
            "Publicaremos cualquier cambio en esta página con su fecha. Si queremos usar tus datos para algo distinto, te lo diremos antes y te pediremos permiso cuando la ley lo requiera.",
        ]),
    ])

TERMINOS = dict(
    slug="terminos", h1="Términos y condiciones",
    title="Términos y condiciones | GR GROUP",
    desc="Precios, créditos, visitas, recorridos 3D, pagos y quejas: las reglas para usar grgroups.mx y los servicios de GR GROUP.",
    resumen=[
        "- Somos asesores inmobiliarios: te ayudamos a encontrar, visitar y comprar o rentar una casa.",
        "- Ver casas y agendar en este sitio no te compromete a comprar ni a rentar, y aquí no se cobra nada.",
        "- El precio y las condiciones que valen son los que se acuerdan contigo por escrito.",
    ],
    secciones=[
        ("Quiénes somos", [
            f"El responsable legal de este sitio y de los servicios que anuncia es {D['responsable']}, que opera con el nombre comercial {D['comercial']} y la marca {D['marca']}{DOM}. Atendemos por {CONTACTO}.",
            *si("licencia", "Licencia estatal de servicios inmobiliarios de Querétaro: {licencia}."),
            "Somos intermediarios. Salvo que te lo digamos por escrito, no somos dueños de las casas, ni banco, ni notaría. Algunas casas se ofrecen en colaboración con otros asesores y desarrolladores.",
        ]),
        ("Precios y disponibilidad", [
            "- Los precios están en pesos mexicanos. En renta, el precio es por mes.",
            "- “Desde” es el precio de la versión más económica y puede variar según el modelo.",
            "- El precio no incluye gastos de escrituración, impuestos, avalúo ni costos del crédito, salvo que se indique.",
            "- Una casa puede venderse, rentarse o cambiar de precio. Por eso confirmamos contigo el precio y la disponibilidad antes de cualquier apartado. Lo que acordemos por escrito se respeta.",
            "- Si encuentras un error en un anuncio, avísanos y lo corregimos.",
        ]),
        ("Créditos, Infonavit y calculadora", [
            "- El monto, la tasa, el plazo y la aprobación los decide la institución que te presta. En operaciones con crédito, el precio total se determina en función de los montos variables de los conceptos de crédito y de los gastos notariales.",
            "- La calculadora y las mensualidades de ejemplo son estimaciones. No son una oferta de crédito ni una precalificación.",
            "- Cada casa indica qué formas de pago acepta. Confírmalo con nosotros antes de iniciar un trámite.",
            "- Puedes tramitar tu crédito Infonavit directamente, sin intermediarios. Nuestra orientación es gratuita y opcional.",
            "- Infonavit, Fovissste y los bancos son instituciones independientes. No patrocinan este sitio y sus nombres se usan solo para decir qué créditos acepta cada casa.",
        ]),
        ("Fotos, recorridos 3D y mapas", [
            "- Las fotos muestran la casa o el modelo en la fecha en que se tomaron. Los muebles, los carros y la decoración no están incluidos, salvo que se indique.",
            "- Los recorridos 3D son ilustrativos: se hacen a partir de fotos y planos, y la distribución, las medidas, los acabados y el vecindario son aproximados.",
            "- La ubicación en el mapa es la de la zona. La exacta se da al agendar.",
            "- Lo que cuenta es lo que ves en la visita y lo que dicen los documentos, el contrato y la escritura.",
        ]),
        ("Visitas", [
            "Agendar no tiene costo ni te obliga a comprar o rentar. La cita queda firme cuando te la confirmamos por WhatsApp. Si no puedes ir, avísanos y buscamos otra hora. También podemos mover una visita si la casa deja de estar disponible o el propietario lo pide.",
        ]),
        ("Apartados, pagos y contratos", [
            "- En este sitio no se cobra ni se aparta ninguna casa.",
            "- No entregues dinero sin un contrato o recibo por escrito que diga quién recibe, cuánto, por qué y en qué casos se devuelve.",
            "- Si alguien te pide un depósito a nombre de GR GROUP, confírmalo primero en el 442 103 5902.",
            "- La ley prohíbe pagar en efectivo la compra de un inmueble que valga 8,025 UMA o más, que en 2026 son unos $941,400 pesos.",
            "- La ley también puede obligarnos a identificarte y a informar la operación a la autoridad. Si no se entregan esos documentos, no podemos continuar.",
            *si("contrato_profeco", "- Nuestro contrato de adhesión está registrado ante la Procuraduría Federal del Consumidor con el número {contrato_profeco}."),
        ]),
        ("Qué puedes pedirnos antes de comprar", [
            "Antes de firmar tienes derecho a información clara y comprobable. Pídenos lo que aplique a la casa que te interesa:",
            "- Quién es el propietario y el documento que lo acredita.",
            "- Si tiene hipoteca u otro gravamen y cómo se cancelaría.",
            "- Superficie, características, servicios, accesos, estacionamiento y áreas comunes.",
            "- Planos, permisos y condiciones de la construcción, si es nueva.",
            "- Estado de los pagos de predial, agua y mantenimiento.",
            "- Precio total, formas de pago, gastos adicionales y garantías.",
            "- El contrato completo, con tiempo para leerlo o consultarlo con alguien de tu confianza.",
            "Atendemos sin discriminar por género, nacionalidad, origen étnico, preferencia sexual, religión, discapacidad ni ninguna otra razón.",
        ]),
        ("Si quieres vender o rentar tu casa", [
            "Para anunciar tu inmueble necesitamos tu autorización por escrito, que puedas acreditar que te pertenece o que tienes facultad para ofrecerlo, y que los datos y las fotos sean correctos y puedan publicarse. La comisión y las demás condiciones se acuerdan en un contrato aparte.",
            "Si eres propietario o asesor y ves aquí un inmueble, una foto o un dato que no debería estar, escríbenos y lo revisamos.",
        ]),
        ("“Ya soy cliente”", [
            "Esta sección te informa cómo va tu trámite. No sustituye tu contrato, tu escritura ni los documentos de tu crédito. Tu código es personal: no lo compartas y avísanos si crees que alguien más lo tiene.",
        ]),
        ("Opiniones de clientes", [
            "Las opiniones cuentan la experiencia de quien las da. No prometen el mismo resultado, tiempo o crédito para otra persona. Si eres autor de una y quieres corregirla o quitarla, pídenoslo.",
        ]),
        ("Contenido y marcas", [
            "Los textos, el diseño, el logotipo y los recorridos 3D propios son de GR GROUP. Puedes compartir los enlaces y las fichas para uso personal. Para otro uso, pide permiso. Las fotos, marcas y modelos 3D de terceros son de sus dueños; los de los recorridos están en [sus créditos](../recorrido/creditos.html).",
            "El sitio enlaza a servicios de otros, como mapas, WhatsApp o Infonavit, que tienen sus propias reglas. Cuidamos que el sitio funcione y esté al día, pero puede tener interrupciones.",
        ]),
        ("Privacidad", [
            "El uso de tus datos se explica en el [aviso de privacidad](../privacidad/).",
        ]),
        ("Quejas y ley aplicable", [
            f"Si algo no salió bien, dínoslo por {CONTACTO}. También puedes acudir a la Procuraduría Federal del Consumidor (Profeco) cuando quieras, sin hablar antes con nosotros: 55 5568 8722 o 800 468 8722.",
            *si("horario", "Horario para quejas y aclaraciones: {horario}"),
            "Aplican las leyes de México. Nada en esta página reduce los derechos que te da la ley ni cambia lo que diga un contrato que te favorezca.",
        ]),
        ("Cambios", [
            "Podemos actualizar estos términos y publicaremos aquí la fecha. Los cambios no afectan lo que ya hayamos acordado contigo.",
        ]),
    ])

PAGINAS = [PRIVACIDAD, TERMINOS]

CSS_LEGAL = """
main.lg{max-width:760px}.lg h1{margin-bottom:4px}.lg .fe{color:var(--mut);margin:0 0 20px;font-size:15px}
.lg p,.lg li{max-width:68ch}.lg p{margin:0 0 12px}.lg ul{margin:0 0 14px;padding-left:22px}.lg li{margin-bottom:7px}.lg li::marker{color:var(--naranja)}
.lg h2{scroll-margin-top:76px}.lg main a,.lg p a,.lg li a{color:var(--nar-tx);font-weight:600}
.lg .rs{background:var(--bg);border-radius:var(--r);padding:16px 18px 10px;margin:0 0 8px}.lg .rs b{display:block;color:var(--marino);margin-bottom:6px}.lg .rs ul{margin-bottom:4px}
.lg .ot{margin-top:32px;padding-top:16px;border-top:1px solid var(--line)}
@media print{header,footer{display:none}}
"""


def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    return re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", lambda m: f'<a href="{m[2]}">{m[1]}</a>', t)


def bloques(rs):
    out, lista = "", []
    for r in rs + [None]:
        if r is not None and r.startswith("- "):
            lista.append(r[2:])
            continue
        if lista:
            out += "<ul>" + "".join(f"<li>{inline(x)}</li>" for x in lista) + "</ul>\n"
            lista = []
        if r is not None:
            out += f"<p>{inline(r)}</p>\n"
    return out


def pagina(p, css):
    url = BASE + p["slug"] + "/"
    cuerpo = "".join(f"<h2>{i}. {html.escape(h)}</h2>\n{bloques(rs)}" for i, (h, rs) in enumerate(p["secciones"], 1))
    otra = next(o for o in PAGINAS if o is not p)
    return f"""<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{p['title']}</title>
<meta name="description" content="{html.escape(p['desc'])}">
<link rel="canonical" href="{url}">
<link rel="icon" type="image/png" href="../icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&amp;display=swap">
<style>{css}{CSS_LEGAL}</style></head>
<body style="padding-bottom:0">
<header><div class="w"><a href="../"><img src="../logo-w.png" width="346" height="120" alt="GR GROUP, inicio"></a><nav aria-label="Principal"><a href="../#casas">Casas</a><a class="op" href="../#venta">Venta</a><a class="op" href="../#renta">Renta</a><a class="ag" href="../#registro">Agendar visita</a></nav></div></header>
<main class="w lg">
<p class="eb"><a href="../">Inicio</a> › {p['h1']}</p>
<h1>{p['h1']}</h1>
<p class="fe">Última actualización: {FECHA}</p>
<div class="rs"><b>En pocas palabras</b>{bloques(p['resumen'])}</div>
{cuerpo}<p class="ot">Lee también: <a href="../{otra['slug']}/">{otra['h1']}</a></p>
</main>
<footer><div class="w"><div class="fcols">
<div><img src="../logo-w.png" width="346" height="120" alt="GR GROUP"></div>
<div><b>Casas</b><a href="../#casas">Todas las casas</a><a href="../#venta">En venta</a><a href="../#renta">En renta</a></div>
<div><b>Contacto</b><a href="tel:{D['tel_l']}">{D['tel']}</a><a href="mailto:{D['correo']}">{D['correo']}</a><span>Oficinas en Central Park, Querétaro</span></div>
</div>
<p class="copy">GR GROUP<br>Tu hogar ahora.</p></div></footer>
</body></html>
"""


def md(p):
    out = []
    for i, (h, rs) in enumerate(p["secciones"], 1):
        out.append(f"### {i}. {h}\n")
        prev = False
        for r in rs:
            li = r.startswith("- ")
            out.append(("" if li and prev else "\n") + r)
            prev = li
        out.append("")
    t = "\n".join(out).replace("](../recorrido/", f"]({BASE}recorrido/").replace("](../privacidad/)", "](https://grgroups.mx/privacidad/)")
    return re.sub(r"\n{3,}", "\n\n", t)


def main():
    import build
    for p in PAGINAS:
        d = os.path.join(ROOT, p["slug"])
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(pagina(p, build.CSS))
        print(p["slug"] + "/index.html")


if __name__ == "__main__":
    if "--md" in sys.argv:
        for p in PAGINAS:
            print(f"## {p['h1']}\n\n" + md(p))
    else:
        main()

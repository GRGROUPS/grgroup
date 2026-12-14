/**
 * GR GROUP · Portal del equipo (asesores y empleados)
 *
 * Proyecto de Apps Script INDEPENDIENTE (no toca el de registros ni el de clientes).
 * Página: https://grgroups.mx/portal/
 *
 * Quién entra: solo correos @grgroups.mx o de Gmail que estén en la pestaña "Equipo" de la hoja
 * "Registros GR GROUP" con Activo = Sí. Se entra con un código de 6 dígitos que llega
 * a ese correo o, si configuras GOOGLE_CLIENT_ID, con el botón "Acceder con Google".
 *
 * Lee (todo se queda privado en tu Google):
 *   - "Hoja 1"       registros y citas que llegan del sitio
 *   - "Seguimiento"  asesor, estado de la cita, etapa y notas de cada prospecto
 *   - "Clientes"     operaciones cerradas (las mismas de "Ya soy cliente")
 *   - "Comisiones"   cierres y lo que le toca a cada asesor
 *   - "Vistas"       fichas y recorridos 3D vistos en el sitio, por día
 *   - inventario-gr-group.xlsx (tu Excel en Drive): estatus, quién comparte y % de comisión
 *
 * Roles (columna "Rol" de "Equipo"):
 *   Dirección  ve y edita todo, incluidas comisiones e importes del inventario.
 *   Empleado   ve y edita todas las citas y prospectos; no ve comisiones.
 *   Asesor     ve los prospectos que tiene asignados y los que nadie ha tomado; ve sus comisiones.
 *
 * Pasos (una sola vez):
 *   1. Pega este archivo en un proyecto nuevo de script.google.com y guarda.
 *   2. Ejecuta la función "configurar" y autoriza con tu cuenta.
 *   3. Implementar > Nueva implementación > Aplicación web
 *        Ejecutar como: Yo   ·   Quién tiene acceso: Cualquier usuario
 *   4. Copia la URL que termina en /exec y pásala para ponerla en el sitio.
 */

var HOJA_ID = "141KeDeJJBZG_1INAys3-HQOS7kODSNApPHHuKeL86KI";
var INVENTARIO_ID = "1bu-jXjJAcPT0Az1R8JxedOs0e1ceQ5kb";
var INVENTARIO_NOMBRE = "inventario-gr-group.xlsx";
var DOMINIO = "grgroups.mx";
// Dominios aceptados además del de la empresa (siempre y cuando el correo esté en "Equipo").
var OTROS_DOMINIOS = ["gmail.com", "googlemail.com"];
var GOOGLE_CLIENT_ID = "";          // opcional: ID de cliente OAuth (termina en .apps.googleusercontent.com)
var ZONA = "America/Mexico_City";
var SESION_SEG = 6 * 60 * 60;       // la sesión dura 6 horas
var CODIGO_SEG = 10 * 60;           // el código del correo vale 10 minutos
var MAX_FALLOS = 5;
var MAX_VISTAS_DIA = 3000;          // tope por casa y por día (evita que alguien infle los números)

var T_REG = "Hoja 1", T_CLI = "Clientes", T_EQ = "Equipo", T_SEG = "Seguimiento", T_COM = "Comisiones", T_VIS = "Vistas";

var ENC = {};
ENC[T_EQ] = ["Correo", "Nombre", "Rol", "Activo", "Teléfono", "% comisión del asesor"];
ENC[T_SEG] = ["Clave", "Fecha de registro", "Nombre", "Teléfono", "Correo", "Busca", "Casa de interés", "Origen",
  "Asesor", "Fecha y hora de la cita", "Estado de la cita", "Etapa", "Notas de la visita", "Próximo paso",
  "Fecha del próximo paso", "Actualizado por", "Actualizado"];
ENC[T_COM] = ["Fecha de cierre", "Código GR", "Casa", "Cliente", "Operación", "Asesor (correo)", "Precio de cierre",
  "Comisión total GR GROUP", "% para el asesor", "Comisión del asesor", "Pagada", "Fecha de pago", "Notas"];
ENC[T_VIS] = ["Fecha", "Código GR", "Fichas vistas", "Recorridos 3D abiertos"];

var ROLES = ["Dirección", "Asesor", "Empleado"];
var ESTADOS = ["Por confirmar", "Confirmada", "Realizada", "No llegó", "Reagendar", "Cancelada"];
var ETAPAS = ["Nuevo", "Contactado", "Cita agendada", "Visitó", "Negociando", "Apartado", "Cerrado", "Perdido"];
var ORIGENES = ["Sitio web", "Marketplace", "WhatsApp", "Recomendación", "Aliado", "Otro"];
var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/* ======================= Configuración ======================= */

function configurar() {
  var ss = SpreadsheetApp.openById(HOJA_ID);
  [T_EQ, T_SEG, T_COM, T_VIS].forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (!sh) {
      sh = ss.insertSheet(n);
      sh.getRange(1, 1, 1, ENC[n].length).setValues([ENC[n]]).setFontWeight("bold");
      sh.setFrozenRows(1);
    }
  });
  lista_(ss.getSheetByName(T_EQ), "Rol", ROLES);
  lista_(ss.getSheetByName(T_EQ), "Activo", ["Sí", "No"]);
  lista_(ss.getSheetByName(T_SEG), "Estado de la cita", ESTADOS);
  lista_(ss.getSheetByName(T_SEG), "Etapa", ETAPAS);
  lista_(ss.getSheetByName(T_COM), "Pagada", ["Sí", "No"]);
  secreto_();
  inventario_(true);                       // prueba que el Excel se lee (y pide permiso de Drive)
  MailApp.getRemainingDailyQuota();        // pide permiso de correo
  UrlFetchApp.fetch("https://www.google.com/generate_204", { muteHttpExceptions: true }); // pide permiso de conexión
  Logger.log("Listo. Ahora implementa el proyecto como Aplicación web.");
}

function lista_(sh, titulo, valores) {
  var c = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf(titulo);
  if (c < 0) { return; }
  var regla = SpreadsheetApp.newDataValidation().requireValueInList(valores, true).setAllowInvalid(true).build();
  sh.getRange(2, c + 1, Math.max(sh.getMaxRows() - 1, 1), 1).setDataValidation(regla);
}

function secreto_() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty("secreto");
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty("secreto", s); }
  return s;
}

/* ======================= Entrada web ======================= */

function doGet() { return json_({ ok: true, servicio: "GR GROUP portal" }); }

function doPost(e) {
  var p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (err) { return json_({ ok: false, error: "Solicitud no válida." }); }
  try {
    switch (p.accion) {
      case "vista": return json_(vista_(p.code, p.tipo));
      case "codigo": return json_(pedirCodigo_(p.correo));
      case "entrar": return json_(entrarCodigo_(p.correo, p.codigo));
      case "google": return json_(entrarGoogle_(p.credential));
      case "salir": if (p.s) { CacheService.getScriptCache().remove("s:" + String(p.s)); } return json_({ ok: true });
      case "datos": return json_(conSesion_(p.s, datos_));
      case "guardar": return json_(conSesion_(p.s, function (u) { return guardar_(u, p.clave, p.campos || {}); }));
      case "nuevo": return json_(conSesion_(p.s, function (u) { return nuevo_(u, p.campos || {}); }));
      case "comision": return json_(conSesion_(p.s, function (u) { return comision_(u, p.campos || {}); }));
      case "pagada": return json_(conSesion_(p.s, function (u) { return pagada_(u, p.fila, p.valor); }));
      case "miembro": return json_(conSesion_(p.s, function (u) { return miembro_(u, p.campos || {}); }));
    }
  } catch (err2) {
    console.error(err2);
    return json_({ ok: false, error: "No pudimos cargar el portal. Intenta en unos minutos." });
  }
  return json_({ ok: false, error: "Solicitud no válida." });
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ======================= Acceso ======================= */

/** Minúsculas y sin espacios. En Gmail los puntos y lo que va después de "+" no cuentan: juan.perez+gr@gmail.com = juanperez@gmail.com. */
function normCorreo_(c) {
  c = String(c || "").replace(/^\s+|\s+$/g, "").toLowerCase();
  var m = c.match(/^([^@\s]+)@(gmail\.com|googlemail\.com)$/);
  if (m) { c = m[1].split("+")[0].replace(/\./g, "") + "@gmail.com"; }
  return c;
}
function delDominio_(c) {
  if (!/^[^@\s]+@[^@\s]+$/.test(c)) { return false; }
  var d = c.split("@")[1];
  return d === DOMINIO || OTROS_DOMINIOS.indexOf(d) >= 0;
}

/** Equipo activo: { correo: {correo, nombre, rol, tel, pct} } */
function equipo_() {
  var sh = SpreadsheetApp.openById(HOJA_ID).getSheetByName(T_EQ), out = {};
  if (!sh || sh.getLastRow() < 2) { return out; }
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues(), m = mapa_(v[0]), i, c, act, rol;
  for (i = 1; i < v.length; i++) {
    c = normCorreo_(v[i][m["correo"]]);
    act = String(v[i][m["activo"]] || "").toLowerCase();
    if (!c || !delDominio_(c) || !(act === "sí" || act === "si")) { continue; }
    rol = String(v[i][m["rol"]] || "Asesor");
    if (ROLES.indexOf(rol) < 0) { rol = /direc|admin|due/i.test(rol) ? "Dirección" : (/emple|ofic/i.test(rol) ? "Empleado" : "Asesor"); }
    out[c] = { correo: c, nombre: String(v[i][m["nombre"]] || c.split("@")[0]), rol: rol, tel: String(v[i][m["teléfono"]] || ""),
      pct: num_(v[i][m["% comisión del asesor"]]) };
  }
  return out;
}

function sesion_(correo) {
  var t = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  CacheService.getScriptCache().put("s:" + t, correo, SESION_SEG);
  return t;
}

function conSesion_(s, fn) {
  var c = s ? CacheService.getScriptCache().get("s:" + String(s)) : null;
  if (!c) { return { ok: false, salir: true, error: "Tu sesión terminó. Vuelve a entrar." }; }
  var eq = equipo_(), u = eq[c];
  if (!u) { CacheService.getScriptCache().remove("s:" + String(s)); return { ok: false, salir: true, error: "Tu acceso al portal no está activo." }; }
  u.equipo = eq;
  return fn(u);
}

function hash_(txt) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, txt + "|" + secreto_(), Utilities.Charset.UTF_8);
  return b.map(function (x) { return ("0" + (x & 255).toString(16)).slice(-2); }).join("");
}

function pedirCodigo_(correo) {
  correo = normCorreo_(correo);
  var generico = { ok: true, msg: "Si tu correo está dado de alta en el portal, te llegó un código. Revisa también spam." };
  if (!delDominio_(correo)) { return { ok: false, error: "Usa tu correo @" + DOMINIO + " o de Gmail." }; }
  var cache = CacheService.getScriptCache();
  if (cache.get("cr:" + correo)) { return { ok: false, error: "Ya te mandamos un código. Espera un minuto para pedir otro." }; }
  cache.put("cr:" + correo, "1", 60);
  if (!equipo_()[correo]) { return generico; }
  var cod = String(Math.floor(100000 + Math.random() * 900000));
  cache.put("c:" + correo, JSON.stringify({ h: hash_(correo + "|" + cod), f: 0 }), CODIGO_SEG);
  MailApp.sendEmail({
    to: correo, name: "GR GROUP",
    subject: "Tu código para el portal de GR GROUP: " + cod,
    body: "Tu código para entrar al portal del equipo de GR GROUP es:\n\n" + cod +
      "\n\nVale 10 minutos. Si no lo pediste, ignora este correo.\n\nhttps://grgroups.mx/portal/"
  });
  return generico;
}

function entrarCodigo_(correo, codigo) {
  correo = normCorreo_(correo); codigo = String(codigo || "").replace(/\D/g, "");
  var cache = CacheService.getScriptCache(), raw = cache.get("c:" + correo), o;
  if (!raw) { return { ok: false, error: "El código venció o no existe. Pide uno nuevo." }; }
  o = JSON.parse(raw);
  if (o.f >= MAX_FALLOS) { cache.remove("c:" + correo); return { ok: false, error: "Demasiados intentos. Pide un código nuevo." }; }
  if (hash_(correo + "|" + codigo) !== o.h) {
    o.f++; cache.put("c:" + correo, JSON.stringify(o), CODIGO_SEG);
    return { ok: false, error: "El código no coincide." };
  }
  cache.remove("c:" + correo);
  var u = equipo_()[correo];
  if (!u) { return { ok: false, error: "Tu acceso al portal no está activo." }; }
  return { ok: true, s: sesion_(correo), nombre: u.nombre, rol: u.rol };
}

function entrarGoogle_(cred) {
  if (!GOOGLE_CLIENT_ID) { return { ok: false, error: "El acceso con Google aún no está activado. Entra con el código por correo." }; }
  var r = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(String(cred || "")), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) { return { ok: false, error: "Google no confirmó tu cuenta. Intenta de nuevo." }; }
  var t = JSON.parse(r.getContentText()), correo = normCorreo_(t.email);
  if (t.aud !== GOOGLE_CLIENT_ID || (t.iss !== "accounts.google.com" && t.iss !== "https://accounts.google.com") ||
      String(t.email_verified) !== "true" || Number(t.exp) * 1000 < Date.now()) {
    return { ok: false, error: "Google no confirmó tu cuenta. Intenta de nuevo." };
  }
  if (!delDominio_(correo)) { return { ok: false, error: "Entra con tu cuenta @" + DOMINIO + " o de Gmail." }; }
  var u = equipo_()[correo];
  if (!u) { return { ok: false, error: "Tu correo no está dado de alta en el portal. Pídele acceso a Dirección." }; }
  return { ok: true, s: sesion_(correo), nombre: u.nombre, rol: u.rol };
}

/* ======================= Utilidades de hoja ======================= */

function mapa_(fila) {
  var m = {}, i;
  for (i = 0; i < fila.length; i++) { m[String(fila[i]).replace(/^\s+|\s+$/g, "").toLowerCase()] = i; }
  return m;
}
function hoja_(n) { return SpreadsheetApp.openById(HOJA_ID).getSheetByName(n); }
function valores_(n) {
  var sh = hoja_(n);
  if (!sh || sh.getLastRow() < 1) { return { sh: sh, v: [], m: {} }; }
  var v = sh.getRange(1, 1, sh.getLastRow(), Math.max(sh.getLastColumn(), 1)).getValues();
  return { sh: sh, v: v, m: mapa_(v[0]) };
}
function celda_(fila, m, nombre) { var i = m[nombre.toLowerCase()]; return i === undefined ? "" : fila[i]; }
function num_(x) {
  if (typeof x === "number") { return x; }
  var s = String(x || "").replace(/[^\d.,-]/g, "");
  if (!s) { return null; }
  if (/,\d{3}(\D|$)/.test(s) || /\.\d{3}\./.test(s)) { s = s.replace(/[.,](?=\d{3}(\D|$))/g, ""); }
  s = s.replace(",", ".");
  var n = parseFloat(s);
  return isNaN(n) ? null : n;
}
function fecha_(x) {
  if (x instanceof Date) { return x; }
  var s = String(x || ""), d;
  var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) {
    d = Utilities.parseDate(m[3] + "-" + m[2] + "-" + m[1] + " " + (m[4] || "12") + ":" + (m[5] || "00"), ZONA, "yyyy-M-d H:mm");
    return d;
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (m) { return Utilities.parseDate(m[1] + "-" + m[2] + "-" + m[3] + " " + (m[4] || "12") + ":" + (m[5] || "00"), ZONA, "yyyy-MM-dd HH:mm"); }
  return null;
}
function iso_(d) { return d ? Utilities.formatDate(d, ZONA, "yyyy-MM-dd'T'HH:mm") : ""; }
function texto_(x) { return x instanceof Date ? Utilities.formatDate(x, ZONA, "dd/MM/yyyy HH:mm") : String(x === null || x === undefined ? "" : x); }

/** "miércoles 16 de diciembre a las 6:00 pm" -> Date (año tomado de la fecha de registro) */
function fechaVisita_(txt, reg) {
  var s = String(txt || "").toLowerCase(), m = s.match(/(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/);
  if (!m) { return null; }
  var mes = MESES.indexOf(m[2]), dia = +m[1], base = reg || new Date();
  var anio = +Utilities.formatDate(base, ZONA, "yyyy"), mesReg = +Utilities.formatDate(base, ZONA, "M") - 1;
  if (mes < mesReg - 1) { anio++; }
  var h = 12, mi = 0, hm = s.match(/a las (\d{1,2}):(\d{2})\s*(am|pm)?/);
  if (hm) { h = +hm[1]; mi = +hm[2]; if (hm[3] === "pm" && h < 12) { h += 12; } if (hm[3] === "am" && h === 12) { h = 0; } }
  return Utilities.parseDate(anio + "-" + (mes + 1) + "-" + dia + " " + h + ":" + (mi < 10 ? "0" : "") + mi, ZONA, "yyyy-M-d H:mm");
}

/* ======================= Prospectos y citas ======================= */

function prospectos_() {
  var reg = valores_(T_REG), seg = valores_(T_SEG), porClave = {}, out = [], i, f, it, clave, s, com, vis, fr;
  for (i = 1; i < seg.v.length; i++) {
    clave = String(celda_(seg.v[i], seg.m, "Clave"));
    if (clave) { porClave[clave] = { fila: i + 1, v: seg.v[i] }; }
  }
  function aplicar(it, s) {
    if (!s) { return it; }
    var v = s.v, cita = celda_(v, seg.m, "Fecha y hora de la cita"), prox = celda_(v, seg.m, "Fecha del próximo paso");
    it.asesor = normCorreo_(celda_(v, seg.m, "Asesor"));
    if (cita) { it.cita = iso_(fecha_(cita)); it.citaManual = true; }
    it.estado = String(celda_(v, seg.m, "Estado de la cita") || it.estado);
    it.etapa = String(celda_(v, seg.m, "Etapa") || it.etapa);
    it.notas = String(celda_(v, seg.m, "Notas de la visita") || "");
    it.proximo = String(celda_(v, seg.m, "Próximo paso") || "");
    it.proximoFecha = prox ? iso_(fecha_(prox)).slice(0, 10) : "";
    it.actPor = String(celda_(v, seg.m, "Actualizado por") || "");
    it.act = texto_(celda_(v, seg.m, "Actualizado"));
    return it;
  }
  for (i = 1; i < reg.v.length; i++) {
    f = reg.v[i];
    if (!String(celda_(f, reg.m, "Nombre")) && !String(celda_(f, reg.m, "Teléfono"))) { continue; }
    fr = fecha_(celda_(f, reg.m, "Fecha"));
    clave = "W|" + texto_(celda_(f, reg.m, "Fecha")) + "|" + String(celda_(f, reg.m, "Teléfono"));
    com = String(celda_(f, reg.m, "Comentarios") || "");
    vis = (com.match(/Visita:\s*([^|]+)/) || [])[1] || "";
    vis = vis.replace(/\s+$/, "");
    it = {
      clave: clave, web: true, registro: iso_(fr), nombre: String(celda_(f, reg.m, "Nombre")), tel: String(celda_(f, reg.m, "Teléfono")),
      correo: String(celda_(f, reg.m, "Correo") || ""), busca: String(celda_(f, reg.m, "Busca") || ""), casa: String(celda_(f, reg.m, "Casa de interés") || ""),
      pres: String(celda_(f, reg.m, "Presupuesto") || ""), rec: String(celda_(f, reg.m, "Recámaras") || ""), cuando: String(celda_(f, reg.m, "Para cuándo") || ""),
      pago: String(celda_(f, reg.m, "Forma de pago") || ""), zona: String(celda_(f, reg.m, "Zona") || ""), coment: com, origen: "Sitio web",
      visita: vis, cita: iso_(vis ? fechaVisita_(vis, fr) : null), horaPorAcordar: /otro horario/i.test(vis),
      estado: vis ? "Por confirmar" : "", etapa: vis ? "Cita agendada" : "Nuevo", asesor: ""
    };
    out.push(aplicar(it, porClave[clave]));
    delete porClave[clave];
  }
  for (clave in porClave) {
    if (!porClave.hasOwnProperty(clave) || clave.indexOf("M-") !== 0) { continue; }
    s = porClave[clave].v;
    it = {
      clave: clave, web: false, registro: iso_(fecha_(celda_(s, seg.m, "Fecha de registro"))), nombre: String(celda_(s, seg.m, "Nombre")),
      tel: String(celda_(s, seg.m, "Teléfono")), correo: String(celda_(s, seg.m, "Correo") || ""), busca: String(celda_(s, seg.m, "Busca") || ""),
      casa: String(celda_(s, seg.m, "Casa de interés") || ""), origen: String(celda_(s, seg.m, "Origen") || "Otro"),
      coment: "", visita: "", cita: "", estado: "", etapa: "Nuevo", asesor: ""
    };
    out.push(aplicar(it, porClave[clave]));
  }
  out.sort(function (a, b) { return a.registro < b.registro ? 1 : -1; });
  return out;
}

function puedeVer_(u, it) { return u.rol !== "Asesor" || !it.asesor || it.asesor === u.correo; }

function guardar_(u, clave, c) {
  clave = String(clave || "");
  if (!clave) { return { ok: false, error: "Falta el prospecto." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var lista = prospectos_(), it = null, i;
    for (i = 0; i < lista.length; i++) { if (lista[i].clave === clave) { it = lista[i]; } }
    if (!it) { return { ok: false, error: "Ese prospecto ya no existe." }; }
    if (!puedeVer_(u, it)) { return { ok: false, error: "Este prospecto lo lleva otro asesor." }; }
    if (c.asesor !== undefined) {
      var a = normCorreo_(c.asesor);
      if (a && !u.equipo[a]) { return { ok: false, error: "Ese asesor no está activo en el portal." }; }
      if (u.rol === "Asesor" && a !== u.correo && !(a === "" && it.asesor === u.correo)) { return { ok: false, error: "Solo puedes tomar prospectos para ti." }; }
      it.asesor = a;
    }
    if (c.estado !== undefined) { if (c.estado && ESTADOS.indexOf(c.estado) < 0) { return { ok: false, error: "Estado no válido." }; } it.estado = c.estado; }
    if (c.etapa !== undefined) { if (ETAPAS.indexOf(c.etapa) < 0) { return { ok: false, error: "Etapa no válida." }; } it.etapa = c.etapa; }
    if (c.cita !== undefined) { it.cita = String(c.cita || ""); it.citaManual = !!c.cita; }
    if (c.notas !== undefined) { it.notas = String(c.notas).slice(0, 2000); }
    if (c.proximo !== undefined) { it.proximo = String(c.proximo).slice(0, 300); }
    if (c.proximoFecha !== undefined) { it.proximoFecha = String(c.proximoFecha || "").slice(0, 10); }
    escribirSeg_(it, u);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

function escribirSeg_(it, u) {
  var seg = valores_(T_SEG), sh = seg.sh, fila = -1, i, row, m = seg.m;
  for (i = 1; i < seg.v.length; i++) { if (String(celda_(seg.v[i], m, "Clave")) === it.clave) { fila = i + 1; } }
  row = fila > 0 ? seg.v[fila - 1].slice() : ENC[T_SEG].map(function () { return ""; });
  function pon(n, val) { var k = m[n.toLowerCase()]; if (k !== undefined) { row[k] = val; } }
  pon("Clave", it.clave);
  pon("Fecha de registro", fecha_(it.registro) || new Date());
  pon("Nombre", it.nombre); pon("Teléfono", "'" + String(it.tel).replace(/^'/, "")); pon("Correo", it.correo || "");
  pon("Busca", it.busca || ""); pon("Casa de interés", it.casa || ""); pon("Origen", it.origen || "");
  pon("Asesor", it.asesor || "");
  pon("Fecha y hora de la cita", it.citaManual && it.cita ? fecha_(it.cita) : "");
  pon("Estado de la cita", it.estado || ""); pon("Etapa", it.etapa || "");
  pon("Notas de la visita", it.notas || ""); pon("Próximo paso", it.proximo || "");
  pon("Fecha del próximo paso", it.proximoFecha ? fecha_(it.proximoFecha) : "");
  pon("Actualizado por", u.nombre); pon("Actualizado", new Date());
  if (fila > 0) { sh.getRange(fila, 1, 1, row.length).setValues([row]); } else { sh.appendRow(row); }
}

function nuevo_(u, c) {
  var nombre = String(c.nombre || "").replace(/^\s+|\s+$/g, ""), tel = String(c.tel || "").replace(/\D/g, "");
  if (nombre.length < 2) { return { ok: false, error: "Escribe el nombre." }; }
  if (tel.length < 10) { return { ok: false, error: "Escribe el teléfono a 10 dígitos." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var it = {
      clave: "M-" + Date.now(), registro: iso_(new Date()), nombre: nombre.slice(0, 120), tel: tel.slice(-10),
      correo: String(c.correo || "").slice(0, 120), busca: String(c.busca || "").slice(0, 60), casa: String(c.casa || "").slice(0, 160),
      origen: ORIGENES.indexOf(c.origen) >= 0 ? c.origen : "Otro", asesor: u.rol === "Asesor" ? u.correo : normCorreo_(c.asesor || u.correo),
      cita: String(c.cita || ""), citaManual: !!c.cita, estado: c.cita ? "Por confirmar" : "", etapa: c.cita ? "Cita agendada" : "Nuevo",
      notas: String(c.notas || "").slice(0, 2000), proximo: "", proximoFecha: ""
    };
    if (it.asesor && !u.equipo[it.asesor]) { it.asesor = u.correo; }
    escribirSeg_(it, u);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/* ======================= Comisiones ======================= */

function comisiones_() {
  var c = valores_(T_COM), out = [], i, f, total, pct, ase;
  for (i = 1; i < c.v.length; i++) {
    f = c.v[i];
    if (!String(celda_(f, c.m, "Código GR")) && !String(celda_(f, c.m, "Cliente")) && !celda_(f, c.m, "Comisión total GR GROUP")) { continue; }
    total = num_(celda_(f, c.m, "Comisión total GR GROUP"));
    pct = num_(celda_(f, c.m, "% para el asesor"));
    if (pct !== null && pct > 1) { pct = pct / 100; }
    ase = num_(celda_(f, c.m, "Comisión del asesor"));
    if (ase === null && total !== null && pct !== null) { ase = Math.round(total * pct * 100) / 100; }
    out.push({
      fila: i + 1, fecha: iso_(fecha_(celda_(f, c.m, "Fecha de cierre"))).slice(0, 10), code: String(celda_(f, c.m, "Código GR")),
      casa: String(celda_(f, c.m, "Casa")), cliente: String(celda_(f, c.m, "Cliente")), op: String(celda_(f, c.m, "Operación")),
      asesor: normCorreo_(celda_(f, c.m, "Asesor (correo)")), precio: num_(celda_(f, c.m, "Precio de cierre")), total: total, pct: pct, monto: ase,
      pagada: /^s[ií]/i.test(String(celda_(f, c.m, "Pagada"))), fechaPago: iso_(fecha_(celda_(f, c.m, "Fecha de pago"))).slice(0, 10),
      notas: String(celda_(f, c.m, "Notas"))
    });
  }
  out.sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
  return out;
}

function comision_(u, c) {
  if (u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección registra cierres." }; }
  var a = normCorreo_(c.asesor), total = num_(c.total), pct = num_(c.pct), precio = num_(c.precio);
  if (!c.fecha || !/^\d{4}-\d{2}-\d{2}$/.test(c.fecha)) { return { ok: false, error: "Elige la fecha de cierre." }; }
  if (a && !u.equipo[a]) { return { ok: false, error: "Ese asesor no está activo en el portal." }; }
  if (pct === null && a && u.equipo[a].pct !== null) { pct = u.equipo[a].pct; }
  if (pct !== null && pct > 1) { pct = pct / 100; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(T_COM), m = mapa_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]), row = ENC[T_COM].map(function () { return ""; }), n = sh.getLastColumn();
    row = []; for (var k = 0; k < n; k++) { row.push(""); }
    function pon(nm, val) { var i = m[nm.toLowerCase()]; if (i !== undefined) { row[i] = val; } }
    pon("Fecha de cierre", fecha_(c.fecha)); pon("Código GR", String(c.code || "").slice(0, 12)); pon("Casa", String(c.casa || "").slice(0, 160));
    pon("Cliente", String(c.cliente || "").slice(0, 160)); pon("Operación", c.op === "Renta" ? "Renta" : "Venta"); pon("Asesor (correo)", a);
    pon("Precio de cierre", precio === null ? "" : precio); pon("Comisión total GR GROUP", total === null ? "" : total);
    pon("% para el asesor", pct === null ? "" : pct);
    pon("Comisión del asesor", total !== null && pct !== null ? Math.round(total * pct * 100) / 100 : "");
    pon("Pagada", "No"); pon("Notas", String(c.notas || "").slice(0, 500));
    sh.appendRow(row);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

function pagada_(u, fila, valor) {
  if (u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección marca pagos." }; }
  fila = parseInt(fila, 10);
  var sh = hoja_(T_COM);
  if (!(fila >= 2 && fila <= sh.getLastRow())) { return { ok: false, error: "Ese cierre ya no existe." }; }
  var m = mapa_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]);
  sh.getRange(fila, m["pagada"] + 1).setValue(valor ? "Sí" : "No");
  if (m["fecha de pago"] !== undefined) { sh.getRange(fila, m["fecha de pago"] + 1).setValue(valor ? new Date() : ""); }
  return { ok: true };
}

/* ======================= Equipo (alta desde el portal) ======================= */

/** Todas las filas de "Equipo", activas o no (solo para Dirección). */
function miembros_() {
  var t = valores_(T_EQ), out = [], i, c;
  for (i = 1; i < t.v.length; i++) {
    c = normCorreo_(celda_(t.v[i], t.m, "Correo"));
    if (!c) { continue; }
    var act = String(celda_(t.v[i], t.m, "Activo") || "").toLowerCase();
    out.push({ correo: c, nombre: String(celda_(t.v[i], t.m, "Nombre") || ""), rol: String(celda_(t.v[i], t.m, "Rol") || "Asesor"),
      activo: act === "sí" || act === "si", tel: String(celda_(t.v[i], t.m, "Teléfono") || ""), pct: num_(celda_(t.v[i], t.m, "% comisión del asesor")) });
  }
  out.sort(function (a, b) { return (b.activo - a.activo) || (a.nombre.toLowerCase() < b.nombre.toLowerCase() ? -1 : 1); });
  return out;
}

/** Alta o cambio de una persona en "Equipo". Solo Dirección. */
function miembro_(u, c) {
  if (u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección da de alta al equipo." }; }
  var correo = normCorreo_(c.correo), nombre = String(c.nombre || "").replace(/^\s+|\s+$/g, "").slice(0, 80);
  var rol = ROLES.indexOf(c.rol) >= 0 ? c.rol : "", activo = c.activo !== false;
  var tel = String(c.tel || "").replace(/[^\d+ ]/g, "").slice(0, 20), pct = num_(c.pct);
  if (!delDominio_(correo)) { return { ok: false, error: "El correo tiene que ser @" + DOMINIO + " o de Gmail." }; }
  if (!nombre) { return { ok: false, error: "Escribe el nombre." }; }
  if (!rol) { return { ok: false, error: "Elige el rol." }; }
  if (pct !== null && pct > 1) { pct = pct / 100; }
  if (pct !== null && (pct < 0 || pct > 1)) { return { ok: false, error: "El % de comisión va de 0 a 100." }; }
  if (correo === u.correo && (!activo || rol !== "Dirección")) { return { ok: false, error: "No puedes quitarte el acceso ni el rol de Dirección a ti mismo." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(T_EQ), n = sh.getLastColumn(), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), n).getValues(), m = mapa_(v[0]), fila = 0, i;
    for (i = 1; i < v.length; i++) { if (normCorreo_(v[i][m["correo"]]) === correo) { fila = i + 1; break; } }
    var row = fila ? v[fila - 1].slice() : v[0].map(function () { return ""; });
    function pon(nm, val) { var k = m[nm.toLowerCase()]; if (k !== undefined) { row[k] = val; } }
    pon("Correo", fila ? row[m["correo"]] : correo); pon("Nombre", nombre); pon("Rol", rol); pon("Activo", activo ? "Sí" : "No");
    pon("Teléfono", tel ? "'" + tel : ""); pon("% comisión del asesor", pct === null ? "" : pct);
    if (fila) { sh.getRange(fila, 1, 1, n).setValues([row]); } else { sh.appendRow(row); }
    return { ok: true, nuevo: !fila };
  } finally { lock.releaseLock(); }
}

/* ======================= Vistas del sitio ======================= */

function vista_(code, tipo) {
  code = String(code || "");
  if (!/^GR-\d{3}$/.test(code)) { return { ok: false }; }
  var es3d = tipo === "3d", hoy = Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd");
  var cache = CacheService.getScriptCache(), k = "v:" + hoy + ":" + code + ":" + (es3d ? 3 : 1), n = +(cache.get(k) || 0);
  if (n >= MAX_VISTAS_DIA) { return { ok: true }; }
  cache.put(k, String(n + 1), 86400);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) { return { ok: true }; }
  try {
    var sh = hoja_(T_VIS), last = sh.getLastRow(), desde = Math.max(2, last - 400), v, i, fila = -1;
    if (last >= 2) {
      v = sh.getRange(desde, 1, last - desde + 1, 4).getValues();
      for (i = v.length - 1; i >= 0; i--) {
        if ((v[i][0] instanceof Date ? Utilities.formatDate(v[i][0], ZONA, "yyyy-MM-dd") : String(v[i][0])) === hoy && String(v[i][1]) === code) { fila = desde + i; break; }
      }
    }
    if (fila < 0) { sh.appendRow([hoy, code, es3d ? 0 : 1, es3d ? 1 : 0]); }
    else { var c = sh.getRange(fila, es3d ? 4 : 3); c.setValue((+c.getValue() || 0) + 1); }
  } finally { lock.releaseLock(); }
  return { ok: true };
}

function vistas_(dias) {
  var x = valores_(T_VIS), corte = Utilities.formatDate(new Date(Date.now() - dias * 86400000), ZONA, "yyyy-MM-dd"), por = {}, i, f, d, c, fic = 0, t3 = 0, porDia = {};
  for (i = 1; i < x.v.length; i++) {
    f = x.v[i]; d = f[0] instanceof Date ? Utilities.formatDate(f[0], ZONA, "yyyy-MM-dd") : String(f[0]);
    if (d < corte) { continue; }
    c = String(f[1]);
    if (!por[c]) { por[c] = { code: c, fichas: 0, tours: 0 }; }
    por[c].fichas += +f[2] || 0; por[c].tours += +f[3] || 0;
    fic += +f[2] || 0; t3 += +f[3] || 0;
    porDia[d] = (porDia[d] || 0) + (+f[2] || 0) + (+f[3] || 0);
  }
  var lista = Object.keys(por).map(function (k) { return por[k]; });
  lista.sort(function (a, b) { return (b.fichas + b.tours) - (a.fichas + a.tours); });
  return { top: lista.slice(0, 10), fichas: fic, tours: t3 };
}

/* ======================= Inventario (Excel en Drive) ======================= */

function inventario_(sinCache) {
  var cache = CacheService.getScriptCache(), n = +(cache.get("inv:n") || 0), i, partes = [];
  if (!sinCache && n) {
    var got = cache.getAll(Array.apply(null, Array(n)).map(function (_, j) { return "inv:" + j; }));
    for (i = 0; i < n; i++) { if (!got["inv:" + i]) { partes = null; break; } partes.push(got["inv:" + i]); }
    if (partes) { return JSON.parse(partes.join("")); }
  }
  var file;
  try { file = DriveApp.getFileById(INVENTARIO_ID); } catch (e) {
    var it = DriveApp.getFilesByName(INVENTARIO_NOMBRE);
    if (!it.hasNext()) { return { error: "No encontré " + INVENTARIO_NOMBRE + " en tu Drive.", casas: [] }; }
    file = it.next();
  }
  var res = leerXlsx_(file.getBlob());
  res.actualizado = Utilities.formatDate(file.getLastUpdated(), ZONA, "dd/MM/yyyy HH:mm");
  var s = JSON.stringify(res), trozos = {}, k = 0;
  for (i = 0; i < s.length; i += 90000) { trozos["inv:" + k] = s.slice(i, i + 90000); k++; }
  trozos["inv:n"] = String(k);
  try { cache.putAll(trozos, 600); } catch (e2) {}
  return res;
}

function leerXlsx_(blob) {
  blob.setContentType("application/zip");
  var archivos = {}, ns = XmlService.getNamespace("http://schemas.openxmlformats.org/spreadsheetml/2006/main");
  Utilities.unzip(blob).forEach(function (b) { archivos[b.getName()] = b; });
  var compartidos = [];
  if (archivos["xl/sharedStrings.xml"]) {
    XmlService.parse(archivos["xl/sharedStrings.xml"].getDataAsString("UTF-8")).getRootElement().getChildren("si", ns).forEach(function (si) {
      var t = si.getChild("t", ns);
      if (t) { compartidos.push(t.getText()); return; }
      compartidos.push(si.getChildren("r", ns).map(function (r) { var x = r.getChild("t", ns); return x ? x.getText() : ""; }).join(""));
    });
  }
  // la hoja cuyo nombre dice "Inventario" (si no, la primera)
  var wb = XmlService.parse(archivos["xl/workbook.xml"].getDataAsString("UTF-8")).getRootElement();
  var nsR = XmlService.getNamespace("http://schemas.openxmlformats.org/officeDocument/2006/relationships");
  var hojas = wb.getChild("sheets", ns).getChildren("sheet", ns), elegida = hojas[0], i;
  for (i = 0; i < hojas.length; i++) { if (/inventario/i.test(hojas[i].getAttribute("name").getValue())) { elegida = hojas[i]; break; } }
  var rid = elegida.getAttribute("id", nsR).getValue(), destino = "xl/worksheets/sheet1.xml";
  var rels = XmlService.parse(archivos["xl/_rels/workbook.xml.rels"].getDataAsString("UTF-8")).getRootElement().getChildren();
  for (i = 0; i < rels.length; i++) {
    if (rels[i].getAttribute("Id").getValue() === rid) {
      destino = rels[i].getAttribute("Target").getValue().replace(/^\/?(xl\/)?/, "xl/");
    }
  }
  var filas = [], datos = XmlService.parse(archivos[destino].getDataAsString("UTF-8")).getRootElement().getChild("sheetData", ns).getChildren("row", ns);
  datos.forEach(function (row) {
    var f = [];
    row.getChildren("c", ns).forEach(function (c) {
      var ref = c.getAttribute("r").getValue().replace(/\d+/g, ""), col = 0, j, t = c.getAttribute("t"), v = c.getChild("v", ns), val = "";
      for (j = 0; j < ref.length; j++) { col = col * 26 + (ref.charCodeAt(j) - 64); }
      t = t ? t.getValue() : "";
      if (t === "s" && v) { val = compartidos[+v.getText()] || ""; }
      else if (t === "inlineStr") { var is = c.getChild("is", ns), tt = is ? is.getChild("t", ns) : null; val = tt ? tt.getText() : ""; }
      else if (v) { val = t === "str" || t === "b" ? v.getText() : (isNaN(+v.getText()) ? v.getText() : +v.getText()); }
      f[col - 1] = val;
    });
    filas.push(f);
  });
  var h = -1;
  for (i = 0; i < filas.length && h < 0; i++) { if (filas[i].some(function (x) { return String(x).replace(/\s+/g, "") === "Código"; })) { h = i; } }
  if (h < 0) { return { error: "No encontré la fila de encabezados (Código, Casa, ...).", casas: [] }; }
  var m = {};
  filas[h].forEach(function (x, j) { m[String(x || "").replace(/^\s+|\s+$/g, "").toLowerCase()] = j; });
  function g(f, n) { var j = m[n]; return j === undefined || f[j] === undefined ? "" : f[j]; }
  var casas = [];
  for (i = h + 1; i < filas.length; i++) {
    var f = filas[i], code = String(g(f, "código") || "");
    if (!/^GR-\d+/.test(code)) { continue; }
    casas.push({
      code: code, casa: String(g(f, "casa")), zona: String(g(f, "zona")), op: String(g(f, "operación")), precio: num_(g(f, "precio (mxn)")),
      rec: String(g(f, "recámaras")), banos: String(g(f, "baños")), constr: String(g(f, "construcción m²")), terr: String(g(f, "terreno m²")),
      credito: String(g(f, "crédito")), comparte: String(g(f, "quién la comparte")), pct: num_(g(f, "% comisión iñaki")),
      fijo: num_(g(f, "monto fijo comisión")), comision: num_(g(f, "comisión estimada")), estatus: String(g(f, "estatus") || ""),
      notas: String(g(f, "notas")), ficha: String(g(f, "ficha para clientes")), descripcion: String(g(f, "descripción para publicar"))
    });
  }
  return { casas: casas };
}

/* ======================= Datos para la página ======================= */

function datos_(u) {
  var todos = prospectos_(), vis = todos.filter(function (it) { return puedeVer_(u, it); }), ahora = new Date();
  var hoyIso = iso_(ahora).slice(0, 10);
  var eq = [], k;
  for (k in u.equipo) { if (u.equipo.hasOwnProperty(k)) { eq.push({ correo: k, nombre: u.equipo[k].nombre, rol: u.equipo[k].rol }); } }
  eq.sort(function (a, b) { return a.nombre < b.nombre ? -1 : 1; });

  // métricas del equipo (conteos, sin datos personales)
  var semanas = [], lunes = new Date(fecha_(hoyIso).getTime()), dow = (+Utilities.formatDate(ahora, ZONA, "u")) - 1, s, i;
  lunes = new Date(lunes.getTime() - dow * 86400000);
  for (i = 7; i >= 0; i--) {
    s = new Date(lunes.getTime() - i * 7 * 86400000);
    semanas.push({ desde: iso_(s).slice(0, 10), etiqueta: Utilities.formatDate(s, ZONA, "d") + " " + MESES[+Utilities.formatDate(s, ZONA, "M") - 1].slice(0, 3), registros: 0, citas: 0 });
  }
  var porEtapa = {}, porEstado = {}, pedidas = {}, proximas = 0, en7 = iso_(new Date(ahora.getTime() + 7 * 86400000));
  todos.forEach(function (it) {
    var d = (it.registro || "").slice(0, 10), j;
    for (j = semanas.length - 1; j >= 0; j--) { if (d >= semanas[j].desde) { semanas[j].registros++; if (it.cita || it.visita) { semanas[j].citas++; } break; } }
    porEtapa[it.etapa] = (porEtapa[it.etapa] || 0) + 1;
    if (it.estado) { porEstado[it.estado] = (porEstado[it.estado] || 0) + 1; }
    var cm = (it.casa.match(/GR-\d{3}/) || [])[0];
    if (cm) { pedidas[cm] = (pedidas[cm] || 0) + 1; }
    if (it.cita && it.cita >= iso_(ahora) && it.cita <= en7 && it.estado !== "Cancelada") { proximas++; }
  });
  if (semanas[0] && semanas[0].registros === 0) {
    // semanas antes del primer registro no cuentan como "0"
  }
  var cli = valores_(T_CLI), cerr = 0, cerrMes = 0, mesIso = hoyIso.slice(0, 7);
  for (i = 1; i < cli.v.length; i++) {
    var usr = normCorreo_(celda_(cli.v[i], cli.m, "Usuario (correo o teléfono)"));
    if (!usr || usr === "prueba@grgroups.mx" || /can/i.test(String(celda_(cli.v[i], cli.m, "Estatus del trámite")))) { continue; }
    cerr++;
    var fc = fecha_(celda_(cli.v[i], cli.m, "Fecha de compra")) || fecha_(celda_(cli.v[i], cli.m, "Fecha de apartado"));
    if (fc && iso_(fc).slice(0, 7) === mesIso) { cerrMes++; }
  }
  var com = u.rol === "Empleado" ? [] : comisiones_().filter(function (c) { return u.rol === "Dirección" || c.asesor === u.correo; });
  var cm = { mes: 0, mesAsesores: 0, porPagar: 0 };
  com.forEach(function (c) {
    if (c.fecha.slice(0, 7) === mesIso) { cm.mes += c.total || 0; cm.mesAsesores += c.monto || 0; }
    if (!c.pagada) { cm.porPagar += c.monto || 0; }
  });
  var inv = inventario_(false), vistas = vistas_(30);
  if (u.rol !== "Dirección") {
    inv = { casas: inv.casas.map(function (c) { var o = JSON.parse(JSON.stringify(c)); o.pct = null; o.fijo = null; o.comision = null; return o; }), actualizado: inv.actualizado, error: inv.error };
  }
  return {
    ok: true, yo: { correo: u.correo, nombre: u.nombre, rol: u.rol }, equipo: eq, hoy: hoyIso,
    listas: { estados: ESTADOS, etapas: ETAPAS, origenes: ORIGENES },
    prospectos: vis,
    metricas: { semanas: semanas, porEtapa: porEtapa, porEstado: porEstado, pedidas: pedidas, proximas: proximas, total: todos.length,
      sinAsesor: todos.filter(function (it) { return !it.asesor && it.etapa !== "Perdido" && it.etapa !== "Cerrado"; }).length,
      cerrados: cerr, cerradosMes: cerrMes, vistas: vistas, comisiones: u.rol === "Empleado" ? null : cm },
    inventario: inv,
    comisiones: com,
    miembros: u.rol === "Dirección" ? miembros_() : null
  };
}

/**
 * GR GROUP · Acceso "Ya soy cliente"
 *
 * Proyecto de Apps Script INDEPENDIENTE (no es el de los registros de visitas).
 * Lee la pestaña "Clientes" de la hoja "Registros GR GROUP" y le regresa a cada
 * cliente solo SU fila, después de revisar su usuario y su código de acceso.
 *
 * La hoja se queda privada. Los códigos se guardan como hash con sal: en cuanto
 * escribes un código en la columna "Código de acceso", el script lo cambia por
 * su hash (empieza con "h1$"). Nadie, ni tú, puede volver a leer el código.
 *
 * Pasos (una sola vez):
 *   1. Pega este archivo en un proyecto nuevo de script.google.com.
 *   2. Ejecuta la función "configurar" y autoriza con tu cuenta.
 *   3. Implementar > Nueva implementación > Aplicación web
 *        Ejecutar como: Yo   ·   Quién tiene acceso: Cualquier usuario
 *   4. Copia la URL que termina en /exec y pásala para ponerla en el sitio.
 */

var HOJA_ID = "PEGA_AQUI_EL_ID_DE_LA_HOJA";   // el ID va en la copia privada, no en el repo público
var PESTANA = "Clientes";
var ITERACIONES = 1000;          // vueltas del hash (más = más lento de adivinar)
var MAX_FALLOS = 5;              // intentos fallidos antes de bloquear un usuario
var BLOQUEO_SEG = 15 * 60;       // 15 minutos de bloqueo
var SESION_SEG = 2 * 60 * 60;    // la sesión dura 2 horas
var MIN_CODIGO = 8;

// Columnas que nunca se le mandan al cliente.
var INTERNAS = ["usuario", "código de acceso", "codigo de acceso", "activo", "notas internas"];

var ESTATUS = ["Apartado", "Integrando expediente", "Crédito en trámite", "Crédito aprobado", "Firma de escrituras", "Entregada"];

var ENCABEZADOS = [
  "Usuario (correo o teléfono)", "Código de acceso", "Activo", "Nombre del cliente",
  "Casa (código GR)", "Casa", "Dirección", "Precio de compra", "Fecha de compra",
  "Forma de pago", "Institución de crédito", "Monto del crédito", "Enganche",
  "Estatus del trámite", "Notaría", "Fecha de escrituración", "Fecha de entrega",
  "Asesor", "Mensaje para el cliente", "Notas internas"
];

/* ======================= Configuración ======================= */

function configurar() {
  var ss = SpreadsheetApp.openById(HOJA_ID);
  var sh = ss.getSheetByName(PESTANA);
  if (!sh) {
    sh = ss.insertSheet(PESTANA);
    sh.getRange(1, 1, 1, ENCABEZADOS.length).setValues([ENCABEZADOS]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "alEditar") { ScriptApp.deleteTrigger(t); }
  });
  ScriptApp.newTrigger("alEditar").forSpreadsheet(ss).onEdit().create();
  protegerCodigos();
  Logger.log("Listo. Ahora implementa el proyecto como Aplicación web.");
}

/** Se dispara al editar la hoja: cambia cualquier código escrito por su hash. */
function alEditar(e) {
  try {
    if (!e || !e.range || e.range.getSheet().getName() !== PESTANA) { return; }
    protegerCodigos();
  } catch (err) {}
}

/** Recorre la columna de códigos y guarda como hash los que estén en texto. */
function protegerCodigos() {
  var sh = SpreadsheetApp.openById(HOJA_ID).getSheetByName(PESTANA);
  if (!sh || sh.getLastRow() < 2) { return; }
  var col = columnas_(sh).codigo;
  if (col < 0) { return; }
  var rng = sh.getRange(2, col + 1, sh.getLastRow() - 1, 1), vals = rng.getValues(), notas = rng.getNotes(), cambio = false;
  for (var i = 0; i < vals.length; i++) {
    var v = String(vals[i][0] || "").trim();
    if (!v || v.indexOf("h1$") === 0) { continue; }
    var c = normCodigo_(v);
    if (c.length < MIN_CODIGO) {
      vals[i][0] = ""; notas[i][0] = "Ese código era muy corto: usa " + MIN_CODIGO + " caracteres o más. Escríbelo de nuevo.";
    } else {
      vals[i][0] = hashNuevo_(c); notas[i][0] = "Código guardado de forma segura el " + fecha_(new Date()) + ".";
    }
    cambio = true;
  }
  if (cambio) { rng.setValues(vals); rng.setNotes(notas); }
}

/* ======================= Aplicación web ======================= */

function doGet() { return json_({ ok: true, servicio: "GR GROUP clientes" }); }

function doPost(e) {
  var p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (err) { return json_({ ok: false, error: "Solicitud no válida." }); }
  try {
    if (p.accion === "entrar") { return json_(entrar_(p.usuario, p.codigo)); }
    if (p.accion === "datos") { return json_(datos_(p.token)); }
    if (p.accion === "salir") { if (p.token) { CacheService.getScriptCache().remove("t:" + String(p.token)); } return json_({ ok: true }); }
  } catch (err2) {
    return json_({ ok: false, error: "No pudimos revisar tus datos. Intenta en unos minutos." });
  }
  return json_({ ok: false, error: "Solicitud no válida." });
}

function entrar_(usuario, codigo) {
  var u = normUsuario_(usuario), c = normCodigo_(codigo), cache = CacheService.getScriptCache();
  var NO = { ok: false, error: "El usuario o el código no coinciden. Revísalos o escríbenos por WhatsApp." };
  if (!u || !c || u.length > 120 || c.length > 80) { return NO; }
  var kf = "f:" + u, fallos = parseInt(cache.get(kf) || "0", 10);
  if (fallos >= MAX_FALLOS) { return { ok: false, error: "Por seguridad bloqueamos este usuario unos minutos. Intenta en 15 minutos o escríbenos por WhatsApp." }; }
  var fila = buscar_(u), bien = false;
  if (fila && fila.activo) { bien = verifica_(c, fila.hash); }
  else { hashCon_(c, "relleno"); }   // tarda lo mismo exista o no el usuario
  if (!bien) { cache.put(kf, String(fallos + 1), BLOQUEO_SEG); return NO; }
  cache.remove(kf);
  var token = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  cache.put("t:" + token, u, SESION_SEG);
  return { ok: true, token: token, cliente: fila.cliente };
}

function datos_(token) {
  token = String(token || "");
  if (!/^[a-f0-9]{64}$/.test(token)) { return { ok: false, salir: true, error: "Tu sesión terminó. Vuelve a entrar." }; }
  var u = CacheService.getScriptCache().get("t:" + token);
  var fila = u ? buscar_(u) : null;
  if (!fila || !fila.activo) { return { ok: false, salir: true, error: "Tu sesión terminó. Vuelve a entrar." }; }
  return { ok: true, cliente: fila.cliente };
}

/* ======================= Hoja ======================= */

function columnas_(sh) {
  var enc = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], r = { enc: enc, usuario: -1, codigo: -1, activo: -1 };
  for (var i = 0; i < enc.length; i++) {
    var n = baja_(enc[i]);
    if (n.indexOf("usuario") === 0) { r.usuario = i; }
    else if (n.indexOf("codigo de acceso") === 0) { r.codigo = i; }
    else if (n === "activo") { r.activo = i; }
  }
  return r;
}

function buscar_(u) {
  var sh = SpreadsheetApp.openById(HOJA_ID).getSheetByName(PESTANA);
  if (!sh || sh.getLastRow() < 2) { return null; }
  var col = columnas_(sh);
  if (col.usuario < 0 || col.codigo < 0) { return null; }
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, col.enc.length).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (normUsuario_(vals[i][col.usuario]) !== u) { continue; }
    var activo = col.activo < 0 || !/^\s*no\s*$/i.test(String(vals[i][col.activo]));
    return { activo: activo, hash: String(vals[i][col.codigo] || ""), cliente: cliente_(col.enc, vals[i]) };
  }
  return null;
}

function cliente_(enc, fila) {
  var campos = [], out = { nombre: "", casa: "", casaNombre: "", estatus: "", estatusLista: ESTATUS, mensaje: "", campos: campos };
  for (var i = 0; i < enc.length; i++) {
    var et = String(enc[i] || "").trim(), n = baja_(et), v = fila[i];
    if (!et || v === "" || v === null) { continue; }
    var interna = false;
    for (var k = 0; k < INTERNAS.length; k++) { if (n.indexOf(baja_(INTERNAS[k])) === 0) { interna = true; } }
    if (interna) { continue; }
    var txt = valor_(n, v);
    if (n.indexOf("nombre") === 0) { out.nombre = txt; continue; }
    if (n.indexOf("casa (codigo") === 0) { out.casa = txt.toUpperCase(); continue; }
    if (n === "casa") { out.casaNombre = txt; }
    if (n.indexOf("estatus") === 0) { out.estatus = txt; }
    if (n.indexOf("mensaje") === 0) { out.mensaje = txt; continue; }
    campos.push([et.replace(/\s*\(.*\)\s*$/, ""), txt]);
  }
  return out;
}

function valor_(n, v) {
  if (Object.prototype.toString.call(v) === "[object Date]") { return fecha_(v); }
  if (typeof v === "number" && /precio|monto|enganche|pago|apartado|saldo|mensualidad/.test(n)) {
    return "$" + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + " MXN";
  }
  return String(v).trim();
}

/* ======================= Utilidades ======================= */

var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function fecha_(d) {
  var s = Utilities.formatDate(d, "America/Mexico_City", "d/M/yyyy").split("/");
  return s[0] + " de " + MESES[parseInt(s[1], 10) - 1] + " de " + s[2];
}
function baja_(s) {
  return String(s || "").trim().toLowerCase().replace(/[áä]/g, "a").replace(/[éë]/g, "e").replace(/[íï]/g, "i").replace(/[óö]/g, "o").replace(/[úü]/g, "u");
}
function normUsuario_(s) {
  s = String(s === null || s === undefined ? "" : s).trim().toLowerCase();
  if (!s) { return ""; }
  if (s.indexOf("@") < 0) {
    var d = s.replace(/\D/g, "");
    return d.length >= 10 ? d.slice(-10) : "";
  }
  return s.replace(/\s+/g, "");
}
function normCodigo_(s) { return String(s === null || s === undefined ? "" : s).replace(/\s+/g, "").toUpperCase(); }
function hex_(bytes) {
  var h = "";
  for (var i = 0; i < bytes.length; i++) { var b = (bytes[i] + 256) % 256; h += (b < 16 ? "0" : "") + b.toString(16); }
  return h;
}
function sha_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function hashCon_(codigo, sal) {
  var x = sal + ":" + codigo;
  for (var i = 0; i < ITERACIONES; i++) { x = sha_(x + ":" + sal); }
  return x;
}
function hashNuevo_(codigo) {
  var sal = Utilities.getUuid().replace(/-/g, "").slice(0, 16);
  return "h1$" + sal + "$" + hashCon_(codigo, sal);
}
function verifica_(codigo, guardado) {
  var p = String(guardado || "").split("$");
  if (p.length !== 3 || p[0] !== "h1") { return false; }
  var a = hashCon_(codigo, p[1]), b = p[2], dif = a.length ^ b.length;
  for (var i = 0; i < a.length && i < b.length; i++) { dif |= a.charCodeAt(i) ^ b.charCodeAt(i); }
  return dif === 0;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

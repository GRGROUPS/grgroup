/**
 * GR GROUP · Acceso "Ya soy cliente"
 *
 * Proyecto de Apps Script INDEPENDIENTE (no es el de los registros de visitas).
 * Lee la pestaña "Clientes" de la hoja "Registros GR GROUP" y le regresa a cada
 * cliente solo SUS filas, después de revisar su usuario y su código de acceso.
 *
 * Un cliente puede tener varias operaciones (compras o rentas): una fila por
 * operación, todas con el mismo usuario. El código basta escribirlo en una de
 * sus filas activas. Las filas con Activo = "No" no se muestran.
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

var HOJA_ID = "141KeDeJJBZG_1INAys3-HQOS7kODSNApPHHuKeL86KI";
var PESTANA = "Clientes";
var ITERACIONES = 1000;          // vueltas del hash (más = más lento de adivinar)
var MAX_FALLOS = 5;              // intentos fallidos antes de bloquear un usuario
var BLOQUEO_SEG = 15 * 60;       // 15 minutos de bloqueo
var SESION_SEG = 2 * 60 * 60;    // la sesión dura 2 horas
var MIN_CODIGO = 8;

// Fotos de perfil del equipo (las sube cada quien en el portal, pestaña "Fotos").
// Al cliente solo se le manda el nombre y la foto del asesor de su operación.
// En el catálogo solo se muestra la foto del asesor de abajo.
var T_EQUIPO = "Equipo", T_FOTOS = "Fotos";
var ASESOR_CATALOGO = "inaki.guerra@grgroups.mx";

// Columnas que nunca se le mandan al cliente.
var INTERNAS = ["usuario", "código de acceso", "codigo de acceso", "activo", "notas internas"];
var MAX_OPERACIONES = 30;

var ESTATUS = ["Apartado", "En espera de pago de firma de contrato", "Integrando expediente", "Crédito en trámite", "Crédito aprobado", "Firma de escrituras", "Entregada"];

var ENCABEZADOS = [
  "Usuario (correo o teléfono)", "Código de acceso", "Activo", "Operación", "Nombre del cliente", "Comprador adicional",
  "Casa (código GR)", "Casa", "Dirección", "Precio de compra", "Fecha de compra",
  "Fecha de apartado", "Fecha de pago del contrato",
  "Forma de pago", "Institución de crédito", "Monto del crédito", "Enganche",
  "Estatus del trámite", "Notaría", "Fecha de escrituración", "Fecha de entrega",
  "Renta mensual", "Depósito en garantía", "Inicio del contrato de renta", "Fin del contrato de renta",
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
    if (p.accion === "asesor") { return json_(asesorCatalogo_()); }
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
  var filas = buscar_(u), bien = false, probado = false;
  for (var i = 0; i < filas.length && !bien; i++) {
    if (filas[i].activo && filas[i].hash) { probado = true; bien = verifica_(c, filas[i].hash); }
  }
  if (!probado) { hashCon_(c, "relleno"); }   // tarda lo mismo exista o no el usuario
  if (!bien) { cache.put(kf, String(fallos + 1), BLOQUEO_SEG); return NO; }
  cache.remove(kf);
  var token = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  cache.put("t:" + token, u, SESION_SEG);
  return respuesta_(filas, { ok: true, token: token });
}

function datos_(token) {
  token = String(token || "");
  if (!/^[a-f0-9]{64}$/.test(token)) { return { ok: false, salir: true, error: "Tu sesión terminó. Vuelve a entrar." }; }
  var u = CacheService.getScriptCache().get("t:" + token);
  var r = respuesta_(u ? buscar_(u) : [], { ok: true });
  if (!r.operaciones.length) { return { ok: false, salir: true, error: "Tu sesión terminó. Vuelve a entrar." }; }
  return r;
}

/** Junta las operaciones activas del cliente. "cliente" es la primera, para la versión anterior de la página. */
function respuesta_(filas, r) {
  var ops = [];
  for (var i = 0; i < filas.length && ops.length < MAX_OPERACIONES; i++) { if (filas[i].activo) { ops.push(filas[i].cliente); } }
  try { conAsesor_(ops); } catch (e) {}   // si falla, el cliente igual ve su trámite
  r.operaciones = ops;
  r.cliente = ops[0] || null;
  r.nombre = "";
  for (var k = 0; k < ops.length && !r.nombre; k++) { r.nombre = ops[k].nombre; }
  return r;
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

/** Todas las filas de ese usuario, en el orden de la hoja. */
function buscar_(u) {
  var sh = SpreadsheetApp.openById(HOJA_ID).getSheetByName(PESTANA), out = [];
  if (!u || !sh || sh.getLastRow() < 2) { return out; }
  var col = columnas_(sh);
  if (col.usuario < 0 || col.codigo < 0) { return out; }
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, col.enc.length).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (normUsuario_(vals[i][col.usuario]) !== u) { continue; }
    var activo = col.activo < 0 || !/^\s*no\s*$/i.test(String(vals[i][col.activo]));
    var h = String(vals[i][col.codigo] || "").trim();
    out.push({ activo: activo, hash: h.indexOf("h1$") === 0 ? h : "", cliente: cliente_(col.enc, vals[i]) });
  }
  return out;
}

function cliente_(enc, fila) {
  var campos = [], fechas = [], out = { operacion: "Compra", nombre: "", casa: "", casaNombre: "", estatus: "", estatusLista: ESTATUS, mensaje: "", campos: campos, fechas: fechas };
  for (var i = 0; i < enc.length; i++) {
    var et = String(enc[i] || "").trim(), n = baja_(et), v = fila[i];
    if (!et || v === "" || v === null) { continue; }
    var interna = false;
    for (var k = 0; k < INTERNAS.length; k++) { if (n.indexOf(baja_(INTERNAS[k])) === 0) { interna = true; } }
    if (interna) { continue; }
    var txt = valor_(n, v);
    if (n.indexOf("operacion") === 0) { out.operacion = /renta/i.test(txt) ? "Renta" : "Compra"; continue; }
    if (n.indexOf("nombre") === 0) { out.nombre = txt; continue; }
    if (Object.prototype.toString.call(v) === "[object Date]") { fechas.push([et.replace(/\s*\(.*\)\s*$/, ""), Utilities.formatDate(v, "America/Mexico_City", "yyyy-MM-dd")]); }
    if (n.indexOf("casa (codigo") === 0) { out.casa = txt.toUpperCase(); continue; }
    if (n === "casa") { out.casaNombre = txt; }
    if (n.indexOf("estatus") === 0) { out.estatus = txt; }
    if (n.indexOf("mensaje") === 0) { out.mensaje = txt; continue; }
    if (n === "asesor") { out.asesor = txt; }
    campos.push([et.replace(/\s*\(.*\)\s*$/, ""), txt]);
  }
  return out;
}

function valor_(n, v) {
  if (Object.prototype.toString.call(v) === "[object Date]") { return fecha_(v); }
  if (typeof v === "number" && /precio|monto|enganche|pago|apartado|saldo|mensualidad|renta|deposito/.test(n)) {
    return "$" + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + " MXN";
  }
  return String(v).trim();
}

/* ======================= Asesor y su foto ======================= */

/** Equipo activo: correo -> nombre, y nombre (sin acentos) -> correo. */
function equipo_() {
  var sh = SpreadsheetApp.openById(HOJA_ID).getSheetByName(T_EQUIPO), out = { nombre: {}, correo: {} };
  if (!sh || sh.getLastRow() < 2) { return out; }
  var v = sh.getDataRange().getValues(), m = {}, i;
  for (i = 0; i < v[0].length; i++) { m[baja_(v[0][i])] = i; }
  if (m["correo"] === undefined) { return out; }
  for (i = 1; i < v.length; i++) {
    var c = String(v[i][m["correo"]] || "").trim().toLowerCase(), nm = m["nombre"] === undefined ? "" : String(v[i][m["nombre"]] || "").trim();
    if (!c || (m["activo"] !== undefined && /^\s*no\s*$/i.test(String(v[i][m["activo"]])))) { continue; }
    out.nombre[c] = nm || c;
    if (nm) { out.correo[baja_(nm)] = c; }
  }
  return out;
}

/** Foto de perfil de un correo, solo si es una imagen válida. */
function fotoDe_(correo) {
  var sh = SpreadsheetApp.openById(HOJA_ID).getSheetByName(T_FOTOS);
  if (!sh || sh.getLastRow() < 2) { return ""; }
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0] || "").trim().toLowerCase() === correo) {
      var f = String(v[i][1] || "");
      return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(f) && f.length <= 60000 ? f : "";
    }
  }
  return "";
}

/** A cada operación le agrega asesorInfo = { nombre, foto } del asesor que la lleva. */
function conAsesor_(ops) {
  var eq = null, fotos = {};
  for (var i = 0; i < ops.length; i++) {
    var a = String(ops[i].asesor || "").trim();
    delete ops[i].asesor;
    if (!a) { continue; }
    eq = eq || equipo_();
    var c = a.indexOf("@") > 0 ? a.toLowerCase() : eq.correo[baja_(a)];
    if (!c || !eq.nombre[c]) { continue; }
    if (fotos[c] === undefined) { fotos[c] = fotoDe_(c); }
    ops[i].asesorInfo = { nombre: eq.nombre[c], foto: fotos[c] };
  }
}

/** Foto del asesor que aparece en el catálogo (pública). */
function asesorCatalogo_() {
  var cache = CacheService.getScriptCache(), k = "asecat", g = cache.get(k);
  if (g) { return JSON.parse(g); }
  var eq = equipo_(), c = ASESOR_CATALOGO, r = eq.nombre[c] ? { ok: true, nombre: eq.nombre[c], foto: fotoDe_(c) } : { ok: true, nombre: "", foto: "" };
  try { cache.put(k, JSON.stringify(r), 600); } catch (e) {}
  return r;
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

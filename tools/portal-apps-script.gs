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
 *   - "Agenda del sitio"  cuántos entran a agendar y hasta qué paso llegan, por día (se crea sola con la primera visita)
 *   - "Pizarrón"     tareas, misiones con puntos y metas (se crea sola con la primera tarjeta)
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
var SESION_SEG = 6 * 60 * 60;       // la sesión dura 6 horas (o 30 días si se marca "Recordar este dispositivo")
var RECORDAR_DIAS = 30;             // días sin pedir código en un dispositivo recordado (se renueva con cada uso)
var CODIGO_SEG = 10 * 60;           // el código del correo vale 10 minutos
var MAX_FALLOS = 5;
var MAX_VISTAS_DIA = 3000;          // tope por casa y por día (evita que alguien infle los números); también por paso de la agenda

var T_REG = "Hoja 1", T_CLI = "Clientes", T_EQ = "Equipo", T_SEG = "Seguimiento", T_COM = "Comisiones", T_VIS = "Vistas", T_CIT = "Citas", T_FOT = "Fotos", T_BUS = "Búsquedas", T_PIZ = "Pizarrón", T_PAS = "Agenda del sitio";

var ENC = {};
ENC[T_EQ] = ["Correo", "Nombre", "Rol", "Activo", "Teléfono", "% comisión del asesor", "Puesto", "Fecha de ingreso", "Sobre mí"];
ENC[T_FOT] = ["Correo", "Foto", "Actualizada"];   // fotos de perfil (JPEG chico en texto); la hoja es privada
ENC[T_SEG] = ["Clave", "Fecha de registro", "Nombre", "Teléfono", "Correo", "Busca", "Casa de interés", "Origen",
  "Asesor", "Fecha y hora de la cita", "Estado de la cita", "Etapa", "Notas de la visita", "Próximo paso",
  "Fecha del próximo paso", "Actualizado por", "Actualizado", "Asesor compartido"];
ENC[T_COM] = ["Fecha de cierre", "Código GR", "Casa", "Cliente", "Operación", "Asesor (correo)", "Precio de cierre",
  "Comisión total GR GROUP", "% para el asesor", "Comisión del asesor", "Pagada", "Fecha de pago", "Notas", "Reparto entre asesores"];
// Un cierre puede ser de varios asesores: "Asesor (correo)" lleva los correos separados por coma
// y "Reparto entre asesores" la parte de cada uno ("50% / 50%"). Vacío = un solo asesor con el 100%.
ENC[T_VIS] = ["Fecha", "Código GR", "Fichas vistas", "Recorridos 3D abiertos"];
// Pasos de la agenda del sitio, en orden: la clave que manda la página y su columna.
var PASOS_AG = [["abre", "Entraron a agendar"], ["dia", "Eligieron día"], ["hora", "Eligieron hora"], ["datos", "Escribieron sus datos"], ["termina", "Terminaron la cita"], ["whatsapp", "Abrieron WhatsApp"]];
ENC[T_PAS] = ["Fecha"].concat(PASOS_AG.map(function (x) { return x[1]; }));
ENC[T_CIT] = ["Clave", "Fecha y hora", "Tipo", "Cliente", "Teléfono", "Casa (código GR)", "Asesor", "Lugar", "Estado", "Notas", "Creada por", "Actualizado"];
// Citas de proceso (las visitas siguen en Hoja 1 / Seguimiento).
ENC[T_BUS] = ["Folio", "Fecha", "Cliente", "Teléfono", "Correo", "Operación", "Zona", "Presupuesto", "Recámaras", "Crédito",
  "Qué busca", "Asesor", "Estado", "Casas enviadas", "Notas", "Prospecto", "Creado por", "Actualizado por", "Actualizado"];
// Búsquedas ("tickets"): clientes que no encajan con ninguna casa del inventario. Cada uno lleva un folio (B-0001)
// y sigue abierto hasta que se le encuentra casa o se cierra.
var ESTADOS_BUS = ["Abierto", "Buscando", "Opciones enviadas", "Encontró casa", "Cerrado sin casa"];
ENC[T_PIZ] = ["ID", "Tipo", "Título", "Detalle", "Asignado", "Estado", "Fecha límite", "Métrica", "Periodo", "Objetivo", "Avance",
  "Puntos", "Completado por", "Completado", "Creado por", "Actualizado por", "Actualizado", "Prospecto", "Marcado por"];
// "Completado por" es quien la realizó: un correo o "Todos" (lo hizo todo el equipo: los puntos van a cada quien).
// "Marcado por" es quien la marcó como hecha.
// Pizarrón: tareas (cada quien las suyas), misiones con puntos y metas del equipo o de una persona (las ponen Dirección).
// El "Próximo paso" de cada prospecto sale solo como tarea de seguimiento con su fecha; se guarda como fila (con la
// clave en "Prospecto") hasta que alguien la mueve. Si el paso o su fecha cambian, sale una tarjeta nueva y la vieja
// sin terminar se oculta; nunca se borra nada.
var TIPOS_PIZ = ["Tarea", "Misión", "Meta"];
var ESTADOS_PIZ = ["Por hacer", "En curso", "Hecho"];
var METRICAS_PIZ = { "": "Avance a mano", registros: "Prospectos registrados", citas: "Citas agendadas", cierres: "Cierres registrados",
  comision: "Comisión cerrada", busquedas: "Búsquedas resueltas" };
var TIPOS_CITA = ["Expediente", "Firma de contrato", "Cierre", "Escrituración", "Entrega", "Otro"];

var ROLES = ["Dirección", "Asesor", "Empleado"];
var ESTADOS = ["Por confirmar", "Confirmada", "Realizada", "No llegó", "Reagendar", "Cancelada"];
var ETAPAS = ["Nuevo", "Contactado", "Cita agendada", "Visitó", "Negociando", "Apartado", "Cerrado", "Perdido"];
var ORIGENES = ["Sitio web", "Marketplace", "WhatsApp", "Recomendación", "Aliado", "Otro"];
var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/* ======================= Configuración ======================= */

// La hoja se abre una sola vez por llamada (abrirla es de lo más lento en Apps Script).
var SS_ = null;
function ss_() { return SS_ || (SS_ = SpreadsheetApp.openById(HOJA_ID)); }

function configurar() {
  var ss = ss_();
  [T_EQ, T_SEG, T_COM, T_VIS, T_CIT].forEach(function (n) {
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
  lista_(ss.getSheetByName(T_CIT), "Tipo", TIPOS_CITA);
  lista_(ss.getSheetByName(T_CIT), "Estado", ESTADOS);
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

/** Córrela una vez desde el editor (Ejecutar) si Google pide permisos nuevos: no cambia nada, solo deja autorizado el acceso a Drive. */
function autorizar() {
  // Si a la autorización le falta un permiso (p. ej. editar en Drive), Google abre aquí la ventana para darlo.
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  var f = archivoInventario_();
  if (!f) { Logger.log("No encontré el Excel del inventario."); return; }
  f.getParents(); DriveApp.getRootFolder().getName();
  // Prueba real de escritura sin cambiar nada: un ajuste vacío al Excel (no toca su contenido).
  try {
    if (typeof Drive !== "undefined" && Drive.Files && Drive.Files.update) { Drive.Files.update({}, f.getId(), null, { supportsAllDrives: true, fields: "id" }); }
  } catch (e) {
    Logger.log("FALTA PERMISO: Google todavía no deja editar en Drive (" + e.message + "). Quita el acceso de este proyecto en tu Cuenta de Google → Seguridad → Apps de terceros con acceso, y vuelve a ejecutar autorizar marcando TODAS las casillas.");
    throw e;
  }
  Logger.log("Listo: el portal ya puede leer y guardar " + f.getName() + " y las fotos de las casas.");
  // Esta línea nunca corre, pero hace que Google pida permiso completo de Drive (ver, editar y crear).
  if (f === "nunca") { DriveApp.createFile("x", "x"); }
}

function doGet(e) {
  // Lectura pública para el sitio: cambios del catálogo web y fotos de casas subidas desde el portal (nada privado).
  try { return json_(webGet_((e && e.parameter) || {})); } catch (err) { console.error(err); return json_({ ok: false, error: "No disponible." }); }
}

function doPost(e) {
  var p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (err) { return json_({ ok: false, error: "Solicitud no válida." }); }
  try {
    switch (p.accion) {
      case "vista": return json_(vista_(p.code, p.tipo));
      case "paso": return json_(paso_(p.paso));
      case "codigo": return json_(pedirCodigo_(p.correo));
      case "entrar": return json_(entrarCodigo_(p.correo, p.codigo, !!p.recordar));
      case "google": return json_(entrarGoogle_(p.credential, !!p.recordar));
      case "salir": cerrarSesion_(p.s); return json_({ ok: true });
      case "preferencias": return json_(conSesion_(p.s, function (u) { return preferencias_(u, p.campos || {}); }));
      case "pushToken": return json_(conSesion_(p.s, function (u) { return pushGuardar_(u, p.token, p.disp); }));
      case "pushQuitar": return json_(conSesion_(p.s, function (u) { return pushQuitar_(u, p.token); }));
      case "pushProbar": return json_(conSesion_(p.s, function (u) { return pushProbar_(u); }));
      case "cerrarSesiones": return json_(conSesion_(p.s, function (u) { return cerrarSesiones_(u, p.correo); }));
      case "datos": return json_(conSesion_(p.s, datos_));
      case "vistas": return json_(conSesion_(p.s, function () { return { ok: true, vistas: vistasRango_(p.desde, p.hasta) }; }));
      case "inventario": return json_(conSesion_(p.s, function (u) { return { ok: true, inventario: invPara_(u, inventario_(false)) }; }));
      case "guardar": return json_(conSesion_(p.s, function (u) { return guardar_(u, p.clave, p.campos || {}); }));
      case "operacion": return json_(conSesion_(p.s, function (u) { return operacion_(u, p.campos || {}); }));
      case "nuevo": return json_(conSesion_(p.s, function (u) { return nuevo_(u, p.campos || {}); }));
      case "comision": return json_(conSesion_(p.s, function (u) { return comision_(u, p.campos || {}); }));
      case "pagada": return json_(conSesion_(p.s, function (u) { return pagada_(u, p.fila, p.valor); }));
      case "borrarCliente": return json_(conSesion_(p.s, function (u) { return borrarCliente_(u, p.fila, p.firma || {}); }));
      case "restaurarCliente": return json_(conSesion_(p.s, function (u) { return restaurarCliente_(u, p.key); }));
      case "borrarCierre": return json_(conSesion_(p.s, function (u) { return borrarCierre_(u, p.fila, p.firma || {}); }));
      case "borrarCita": return json_(conSesion_(p.s, function (u) { return borrarCita_(u, p.campos || {}); }));
      case "restaurarCita": return json_(conSesion_(p.s, function (u) { return restaurarCita_(u, p.key); }));
      case "borrarProspecto": return json_(conSesion_(p.s, function (u) { return borrarProspecto_(u, p.campos || {}); }));
      case "restaurarProspecto": return json_(conSesion_(p.s, function (u) { return restaurarProspecto_(u, p.key); }));
      case "miembro": return json_(conSesion_(p.s, function (u) { return miembro_(u, p.campos || {}); }));
      case "cita": return json_(conSesion_(p.s, function (u) { return cita_(u, p.campos || {}); }));
      case "tarjeta": return json_(conSesion_(p.s, function (u) { return tarjetaLeer_(u, p.correo); }));
      case "tarjetaGuardar": return json_(conSesion_(p.s, function (u) { return tarjetaGuardar_(u, p.correo, p.campos || {}); }));
      case "perfil": return json_(conSesion_(p.s, function (u) { return perfil_(u, p.campos || {}); }));
      case "cliente": return json_(conSesion_(p.s, function (u) { return cliente_(u, p.campos || {}); }));
      case "busqueda": return json_(conSesion_(p.s, function (u) { return busqueda_(u, p.campos || {}); }));
      case "borrarBusqueda": return json_(conSesion_(p.s, function (u) { return borrarBusqueda_(u, p.folio); }));
      case "pizarron": return json_(conSesion_(p.s, function (u) { return pizarron_(u, p.campos || {}); }));
      case "casa": return json_(conSesion_(p.s, function (u) { return casa_(u, { code: p.code, seccion: p.seccion, campos: p.campos || {} }); }));
      case "asesoresCasa": return json_(conSesion_(p.s, function (u) { return asesoresCasa_(u, p.campos || {}); }));
      case "casaWeb": return json_(conSesion_(p.s, function (u) { return casaWeb_(u, p.campos || {}); }));
      case "fotoCasa": return json_(conSesion_(p.s, function (u) { return fotoCasa_(u, p.campos || {}); }));
      case "casaDetalle": return json_(conSesion_(p.s, function (u) { return casaDetalle_(u, p.code); }));
      case "fotosCasa": return json_(conSesion_(p.s, function (u) { return fotosCarpeta_(u, p.code); }));
      case "borrarCasa": return json_(conSesion_(p.s, function (u) { return borrarCasa_(u, p.code, p.confirma, !!p.fotos); }));
      case "fotoBytes": return json_(conSesion_(p.s, function (u) { return fotoBytes_(u, p.id); }));
      case "borrarPizarron": return json_(conSesion_(p.s, function (u) { return borrarPizarron_(u, p.id); }));
      case "recorridoGuardar": return json_(conSesion_(p.s, function (u) { return recorridoGuardar_(u, p); }));
      case "recorridoVersiones": return json_(conSesion_(p.s, function (u) { return recorridoVersiones_(u, p.code); }));
      case "recorridoVersion": return json_(conSesion_(p.s, function (u) { return recorridoVersion_(u, p.code, p.v); }));
    }
  } catch (err2) {
    console.error(err2);
    if (/^(casa|casaWeb|fotoCasa|casaDetalle)$/.test(String(p.accion))) {   // en casas se dice qué pasó, para poder arreglarlo
      var msg = String((err2 && err2.message) || err2).slice(0, 300);
      var permiso = /permiso|permission|authoriz|autoriza|insufficient|scope|403/i.test(msg);
      return json_({ ok: false, permiso: permiso, error: "Google no pudo guardar: " + msg });
    }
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
  var sh = ss_().getSheetByName(T_EQ), out = {};
  if (!sh || sh.getLastRow() < 2) { return out; }
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues(), m = mapa_(v[0]), i, c, act, rol;
  for (i = 1; i < v.length; i++) {
    c = normCorreo_(v[i][m["correo"]]);
    act = String(v[i][m["activo"]] || "").toLowerCase();
    if (!c || !delDominio_(c) || !(act === "sí" || act === "si")) { continue; }
    rol = String(v[i][m["rol"]] || "Asesor");
    if (ROLES.indexOf(rol) < 0) { rol = /direc|admin|due/i.test(rol) ? "Dirección" : (/emple|ofic/i.test(rol) ? "Empleado" : "Asesor"); }
    out[c] = { correo: c, nombre: String(v[i][m["nombre"]] || c.split("@")[0]), rol: rol, tel: String(v[i][m["teléfono"]] || "").replace(/^'/, ""),
      pct: num_(v[i][m["% comisión del asesor"]]), puesto: m["puesto"] === undefined ? "" : String(v[i][m["puesto"]] || ""),
      ingreso: m["fecha de ingreso"] === undefined ? "" : iso_(fecha_(v[i][m["fecha de ingreso"]])).slice(0, 10),
      sobre: m["sobre mí"] === undefined ? "" : String(v[i][m["sobre mí"]] || "") };
  }
  return out;
}

/* Sesiones: la llave que guarda el navegador nunca se guarda tal cual, solo su huella (SHA-256).
 * Caché de 6 horas para ir rápido; si la persona marcó "Recordar este dispositivo", la huella también queda
 * en las propiedades del script por RECORDAR_DIAS días y se renueva cada vez que entra. */
function huella_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8)
    .map(function (x) { return ("0" + (x & 255).toString(16)).slice(-2); }).join("");
}

function sesion_(correo, recordar) {
  var t = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, ""), h = huella_(t);
  CacheService.getScriptCache().put("s:" + h, correo, SESION_SEG);
  // Toda sesión queda anotada (la normal por unas horas, la recordada por RECORDAR_DIAS) para poder cerrarlas todas desde Equipo.
  limpiarSesiones_(null);
  PropertiesService.getScriptProperties().setProperty("ses:" + h, JSON.stringify({ c: correo, e: Date.now() + (recordar ? RECORDAR_DIAS * 86400000 : SESION_SEG * 1000), r: recordar ? 1 : 0, a: iso_(new Date()) }));
  return t;
}

function correoDeSesion_(s) {
  if (!s) { return null; }
  s = String(s);
  var cache = CacheService.getScriptCache(), c = cache.get("s:" + s), h, props, raw, o;
  if (c) { return c; }                                     // sesiones abiertas antes de este cambio
  h = huella_(s); c = cache.get("s:" + h);
  if (c) { return c; }
  props = PropertiesService.getScriptProperties(); raw = props.getProperty("ses:" + h);
  if (!raw) { return null; }
  try { o = JSON.parse(raw); } catch (e) { o = null; }
  if (!o || !o.c || !(o.e > Date.now())) { props.deleteProperty("ses:" + h); return null; }
  if (o.r === 0) { cache.put("s:" + h, o.c, Math.max(1, Math.min(SESION_SEG, Math.floor((o.e - Date.now()) / 1000)))); return o.c; }
  o.e = Date.now() + RECORDAR_DIAS * 86400000; o.a = iso_(new Date());
  props.setProperty("ses:" + h, JSON.stringify(o));
  cache.put("s:" + h, o.c, SESION_SEG);
  return o.c;
}

function cerrarSesion_(s) {
  if (!s) { return; }
  s = String(s);
  var h = huella_(s), cache = CacheService.getScriptCache();
  cache.removeAll(["s:" + s, "s:" + h]);
  PropertiesService.getScriptProperties().deleteProperty("ses:" + h);
}

/** Borra las sesiones anotadas vencidas y, si se da un correo, todos los de esa persona. Devuelve cuántos quitó de esa persona. */
function limpiarSesiones_(correo) {
  var props = PropertiesService.getScriptProperties(), todo = props.getProperties(), k, o, n = 0, quitar = [];
  for (k in todo) {
    if (!todo.hasOwnProperty(k) || k.indexOf("ses:") !== 0) { continue; }
    try { o = JSON.parse(todo[k]); } catch (e) { o = null; }
    if (!o || !(o.e > Date.now())) { props.deleteProperty(k); continue; }
    if (correo && o.c === correo) { props.deleteProperty(k); quitar.push("s:" + k.slice(4)); n++; }
  }
  if (quitar.length) { CacheService.getScriptCache().removeAll(quitar); }
  return n;
}

/** "Cerrar sesión en todos los dispositivos": cada quien la suya; Dirección también la de cualquiera (p. ej. si alguien pierde el teléfono). */
function cerrarSesiones_(u, correo) {
  correo = normCorreo_(correo || u.correo);
  if (correo !== u.correo && u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección cierra las sesiones de otra persona." }; }
  return { ok: true, cerradas: limpiarSesiones_(correo), yo: correo === u.correo };
}

function conSesion_(s, fn) {
  var c = correoDeSesion_(s);
  if (!c) { return { ok: false, salir: true, error: "Tu sesión terminó. Vuelve a entrar." }; }
  var eq = equipo_(), u = eq[c];
  if (!u) { cerrarSesion_(s); limpiarSesiones_(c); return { ok: false, salir: true, error: "Tu acceso al portal no está activo." }; }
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

function entrarCodigo_(correo, codigo, recordar) {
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
  return { ok: true, s: sesion_(correo, recordar), nombre: u.nombre, rol: u.rol };
}

function entrarGoogle_(cred, recordar) {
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
  return { ok: true, s: sesion_(correo, recordar), nombre: u.nombre, rol: u.rol };
}

/* ======================= Utilidades de hoja ======================= */

function mapa_(fila) {
  var m = {}, i;
  for (i = 0; i < fila.length; i++) { m[String(fila[i]).replace(/^\s+|\s+$/g, "").toLowerCase()] = i; }
  return m;
}
function hoja_(n) { return ss_().getSheetByName(n); }
function valores_(n) {
  var sh = hoja_(n);
  if (!sh || sh.getLastRow() < 1) { return { sh: sh, v: [], m: {} }; }
  var v = sh.getRange(1, 1, sh.getLastRow(), Math.max(sh.getLastColumn(), 1)).getValues();
  return { sh: sh, v: v, m: mapa_(v[0]) };
}
function celda_(fila, m, nombre) { var i = m[nombre.toLowerCase()]; return i === undefined ? "" : fila[i]; }
/** Agrega al final de la fila 1 las columnas que falten (hojas creadas con una versión anterior). Devuelve el mapa nuevo. */
function asegurarCols_(sh, nombres) {
  var h = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0], n = h.length;
  while (n > 1 && String(h[n - 1]) === "") { n--; }
  var m = mapa_(h.slice(0, n)), falta = nombres.filter(function (x) { return m[x.toLowerCase()] === undefined; });
  if (!falta.length) { return m; }
  sh.getRange(1, n + 1, 1, falta.length).setValues([falta]).setFontWeight("bold");
  return mapa_(sh.getRange(1, 1, 1, n + falta.length).getValues()[0]);
}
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

/* Asesores extra de una cita: un segundo asesor interno (asesor2) con el reparto de la comisión entre los dos
 * ("Reparto entre asesores": "60% / 40%", el primero es del asesor principal; vacío = mitad y mitad), y un asesor
 * externo que solo se registra: sin comisión o con su comisión aparte (se arregla por fuera del portal). */
var COL_CORR = "Datos corregidos";   // "Sí" cuando alguien corrige en el portal el nombre, teléfono, correo o casa de un prospecto; la columna se crea con la primera corrección
var COLS_EXTRA = ["Asesor compartido", "Reparto entre asesores", "Asesor externo", "Comisión del externo"];
var EXT_COM = ["Sin comisión", "Comisión aparte"];
function leerParte_(x) { var mm = String(x === null || x === undefined ? "" : x).match(/(\d+(?:[.,]\d+)?)\s*%/); return mm ? +mm[1].replace(",", ".") : ""; }
function repartoTxt_(it) {
  if (!it.asesor2 || it.parte === "" || it.parte === null || it.parte === undefined) { return ""; }
  var a = Math.round(it.parte * 100) / 100; return a + "% / " + Math.round((100 - a) * 100) / 100 + "%";
}
/** Aplica parte, externo y extCom de c a it. Devuelve un error o "". */
function extras_(it, c) {
  if (c.parte !== undefined) {
    var sp = String(c.parte === null ? "" : c.parte).replace("%", "").replace(",", ".").replace(/^\s+|\s+$/g, "");
    if (sp === "") { it.parte = ""; } else {
      var np = parseFloat(sp);
      if (isNaN(np) || np < 0 || np > 100 || !/^\d+(\.\d+)?$/.test(sp)) { return "El reparto entre asesores va de 0 a 100%."; }
      it.parte = Math.round(np * 100) / 100;
    }
  }
  if (c.externo !== undefined) { it.externo = String(c.externo || "").replace(/[\r\n]+/g, " ").replace(/^\s+|\s+$/g, "").slice(0, 120); }
  if (c.extCom !== undefined) { it.extCom = EXT_COM.indexOf(c.extCom) >= 0 ? c.extCom : ""; }
  return "";
}
function limpiarExtras_(it) {
  if (!it.asesor2) { it.parte = ""; }
  if (!it.externo) { it.externo = ""; it.extCom = ""; } else if (!it.extCom) { it.extCom = "Sin comisión"; }
}

function prospectos_() {
  var reg = valores_(T_REG), seg = valores_(T_SEG), porClave = {}, out = [], i, f, it, clave, s, com, vis, fr, asg = null;
  for (i = 1; i < seg.v.length; i++) {
    clave = String(celda_(seg.v[i], seg.m, "Clave"));
    if (clave) { porClave[clave] = { fila: i + 1, v: seg.v[i] }; }
  }
  function aplicar(it, s) {
    if (!s) { return it; }
    var v = s.v, cita = celda_(v, seg.m, "Fecha y hora de la cita"), prox = celda_(v, seg.m, "Fecha del próximo paso");
    if (/^s[ií]/i.test(String(celda_(v, seg.m, COL_CORR) || ""))) {   // alguien corrigió sus datos en el portal: mandan los de Seguimiento
      it.nombre = String(celda_(v, seg.m, "Nombre") || it.nombre); it.tel = String(celda_(v, seg.m, "Teléfono") || it.tel).replace(/^'/, "");
      it.correo = String(celda_(v, seg.m, "Correo") || ""); it.casa = String(celda_(v, seg.m, "Casa de interés") || ""); it.corregido = true;
    }
    it.asesor = normCorreo_(celda_(v, seg.m, "Asesor"));
    it.asesor2 = normCorreo_(celda_(v, seg.m, "Asesor compartido"));
    if (it.asesor2 === it.asesor) { it.asesor2 = ""; }
    it.parte = it.asesor2 ? leerParte_(celda_(v, seg.m, "Reparto entre asesores")) : "";
    it.externo = String(celda_(v, seg.m, "Asesor externo") || "");
    it.extCom = it.externo ? (EXT_COM.indexOf(String(celda_(v, seg.m, "Comisión del externo"))) >= 0 ? String(celda_(v, seg.m, "Comisión del externo")) : "Sin comisión") : "";
    if (/^\s*sin cita\s*$/i.test(String(cita))) { it.cita = ""; it.citaManual = false; it.sinCita = true; }   // la borraron desde el portal
    else if (cita) { it.cita = iso_(fecha_(cita)); it.citaManual = true; }
    it.estado = String(celda_(v, seg.m, "Estado de la cita") || (it.sinCita ? "" : it.estado));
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
    if (vis && !porClave[clave]) {   // cita del sitio que nadie ha movido: va con los asesores de su casa
      if (!asg) { try { asg = asignacion_(false); } catch (e) { asg = { mapa: {}, dueno: "", desde: "9999" }; } }
      if (it.registro >= asg.desde) { var la = asesoresDe_(it.casa, asg); it.asesor = la[0] || ""; it.asesor2 = la[1] || ""; it.deCasa = true; }
    }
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

function puedeVer_(u, it) { return u.rol !== "Asesor" || (!it.asesor && !it.asesor2) || it.asesor === u.correo || it.asesor2 === u.correo; }

function guardar_(u, clave, c) {
  clave = String(clave || "");
  if (!clave) { return { ok: false, error: "Falta el prospecto." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var lista = prospectos_(), it = null, i;
    for (i = 0; i < lista.length; i++) { if (lista[i].clave === clave) { it = lista[i]; } }
    if (!it) { return { ok: false, error: "Ese prospecto ya no existe." }; }
    if (!puedeVer_(u, it)) { return { ok: false, error: "Este prospecto lo lleva otro asesor." }; }
    var antes = it.asesor, antes2 = it.asesor2, citaAntes = it.citaManual ? it.cita : "";
    if (c.asesor !== undefined) {
      var a = normCorreo_(c.asesor);
      if (a && !u.equipo[a]) { return { ok: false, error: "Ese asesor no está activo en el portal." }; }
      if (u.rol === "Asesor" && a !== u.correo && !(a === "" && it.asesor === u.correo)) { return { ok: false, error: "Solo puedes tomar prospectos para ti." }; }
      if (u.rol === "Asesor" && a === u.correo && it.asesor && it.asesor !== u.correo) { return { ok: false, error: "Este prospecto lo lleva otro asesor." }; }
      it.asesor = a;
    }
    if (c.asesor2 !== undefined) {
      // Compartir: el asesor principal (o Dirección y Empleado) elige con quién; el compartido solo puede salirse.
      var a2 = normCorreo_(c.asesor2);
      if (a2 && !u.equipo[a2]) { return { ok: false, error: "Ese asesor no está activo en el portal." }; }
      if (u.rol === "Asesor" && antes !== u.correo && !(a2 === "" && it.asesor2 === u.correo)) { return { ok: false, error: "Solo quien lleva el prospecto puede compartirlo." }; }
      it.asesor2 = a2;
    }
    var parteAntes = it.parte, ext = extras_(it, c);
    if (ext) { return { ok: false, error: ext }; }
    if (u.rol === "Asesor" && antes !== u.correo && String(it.parte) !== String(parteAntes) && it.asesor2) { return { ok: false, error: "Solo quien lleva el prospecto cambia el reparto." }; }
    if (!it.asesor && it.asesor2) { it.asesor = it.asesor2; it.asesor2 = ""; it.parte = it.parte === "" ? "" : 100 - it.parte; }
    if (it.asesor2 === it.asesor) { it.asesor2 = ""; }
    limpiarExtras_(it);
    if (c.estado !== undefined) { if (c.estado && ESTADOS.indexOf(c.estado) < 0) { return { ok: false, error: "Estado no válido." }; } it.estado = c.estado; }
    if (c.etapa !== undefined) { if (ETAPAS.indexOf(c.etapa) < 0) { return { ok: false, error: "Etapa no válida." }; } it.etapa = c.etapa; }
    if (c.cita !== undefined) { it.cita = String(c.cita || ""); it.citaManual = !!c.cita; if (c.cita) { it.sinCita = false; } }
    if (c.notas !== undefined) { it.notas = String(c.notas).slice(0, 2000); }
    if (c.proximo !== undefined) { it.proximo = String(c.proximo).slice(0, 300); }
    if (c.proximoFecha !== undefined) { it.proximoFecha = String(c.proximoFecha || "").slice(0, 10); }
    var corr = corregir_(it, c);
    if (corr) { return { ok: false, error: corr }; }
    escribirSeg_(it, u);
  } finally { lock.releaseLock(); }
  avisarAsignado_(it, u, [antes, antes2], citaAntes);
  return { ok: true };
}

/** Corrige nombre, teléfono, correo o casa del prospecto, solo si vienen en c y son distintos. Lo que llegó del sitio (Hoja 1) no se toca. Devuelve un error o "". */
function corregir_(it, c) {
  function limpio(x, n) { return String(x === null || x === undefined ? "" : x).replace(/[\r\n]+/g, " ").replace(/^\s+|\s+$/g, "").slice(0, n); }
  var x, cambio = false;
  if (c.nombre !== undefined) { x = limpio(c.nombre, 120); if (x.length < 2) { return "Escribe el nombre."; } if (x !== it.nombre) { it.nombre = x; cambio = true; } }
  if (c.tel !== undefined) {
    x = String(c.tel || "").replace(/\D/g, "");
    if (x !== String(it.tel || "").replace(/\D/g, "")) { if (x.length < 10) { return "Escribe el teléfono a 10 dígitos."; } it.tel = x.slice(-10); cambio = true; }
  }
  if (c.correo !== undefined) { x = limpio(c.correo, 120); if (x && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)) { return "Revisa el correo."; } if (x !== (it.correo || "")) { it.correo = x; cambio = true; } }
  if (c.casa !== undefined) { x = limpio(c.casa, 160); if (x !== (it.casa || "")) { it.casa = x; cambio = true; } }
  if (cambio) { it.corregido = true; }
  return "";
}

function escribirSeg_(it, u) {
  var seg = valores_(T_SEG), sh = seg.sh, fila = -1, i, row, m = seg.m;
  if ((it.asesor2 || it.externo) && (m["asesor compartido"] === undefined || m["reparto entre asesores"] === undefined || m["asesor externo"] === undefined || m["comisión del externo"] === undefined)) { m = asegurarCols_(sh, COLS_EXTRA); }
  if (it.corregido && m[COL_CORR.toLowerCase()] === undefined) { m = asegurarCols_(sh, [COL_CORR]); }
  for (i = 1; i < seg.v.length; i++) { if (String(celda_(seg.v[i], m, "Clave")) === it.clave) { fila = i + 1; } }
  row = fila > 0 ? seg.v[fila - 1].slice() : ENC[T_SEG].map(function () { return ""; });
  function pon(n, val) { var k = m[n.toLowerCase()]; if (k !== undefined) { row[k] = val; } }
  pon("Clave", it.clave);
  pon("Fecha de registro", fecha_(it.registro) || new Date());
  pon("Nombre", it.nombre); pon("Teléfono", "'" + String(it.tel).replace(/^'/, "")); pon("Correo", it.correo || "");
  pon("Busca", it.busca || ""); pon("Casa de interés", it.casa || ""); pon("Origen", it.origen || "");
  pon("Asesor", it.asesor || ""); pon("Asesor compartido", it.asesor2 || "");
  pon("Reparto entre asesores", repartoTxt_(it)); pon("Asesor externo", it.externo || ""); pon("Comisión del externo", it.externo ? it.extCom || "Sin comisión" : "");
  pon("Fecha y hora de la cita", it.citaManual && it.cita ? fecha_(it.cita) : it.sinCita ? "Sin cita" : "");
  pon("Estado de la cita", it.estado || ""); pon("Etapa", it.etapa || "");
  pon("Notas de la visita", it.notas || ""); pon("Próximo paso", it.proximo || "");
  pon("Fecha del próximo paso", it.proximoFecha ? fecha_(it.proximoFecha) : "");
  if (it.corregido) { pon(COL_CORR, "Sí"); }
  pon("Actualizado por", u.nombre); pon("Actualizado", new Date());
  for (i = 0; i < row.length; i++) { if (row[i] === undefined) { row[i] = ""; } }
  if (fila > 0) { sh.getRange(fila, 1, 1, row.length).setValues([row]); } else { sh.appendRow(row); }
}

function nuevo_(u, c) {
  var nombre = String(c.nombre || "").replace(/^\s+|\s+$/g, ""), tel = String(c.tel || "").replace(/\D/g, "");
  if (nombre.length < 2) { return { ok: false, error: "Escribe el nombre." }; }
  if (tel.length < 10) { return { ok: false, error: "Escribe el teléfono a 10 dígitos." }; }
  if (!c.forzar) {
    var rep = repetido_(u, tel);
    if (rep) { return { ok: false, repetido: rep, error: "Ya hay un prospecto con ese teléfono: " + rep.nombre + (rep.asesor ? " (lo lleva " + rep.asesor + ")" : "") + "." }; }
  }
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
    it.asesor2 = normCorreo_(c.asesor2 || "");
    if (it.asesor2 && (!u.equipo[it.asesor2] || it.asesor2 === it.asesor || !it.asesor)) { it.asesor2 = ""; }
    var ext = extras_(it, c);
    if (ext) { return { ok: false, error: ext }; }
    limpiarExtras_(it);
    escribirSeg_(it, u);
  } finally { lock.releaseLock(); }
  avisarAsignado_(it, u, [], "");
  return { ok: true };
}

/* ======================= Se apartó y Se cerró ======================= */
/* Un solo guardado para lo que antes eran varias pantallas. c = { tipo: "apartado"|"cierre", clave, code, estatus, web,
 * cliente: {valores} (apartado, opcional), comision: {...} (cierre, solo Dirección) }.
 * Es todo o nada: si un paso falla, los anteriores se regresan a como estaban. Lo único que puede quedar pendiente es
 * el aviso al catálogo web (se intenta al final y la página ofrece repetirlo). Solo corre cuando alguien toca el botón. */
function operacion_(u, c) {
  if (!puedeInv_(u)) { return { ok: false, error: "Esto lo registra Dirección u oficina." }; }
  var cierre = c.tipo === "cierre", code = String(c.code || "").toUpperCase(), it = null, casa = null, hecho = [], r;
  if (!cierre && c.tipo !== "apartado") { return { ok: false, error: "Solicitud no válida." }; }
  if (cierre && c.comision && u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección registra cierres." }; }
  var llave = LockService.getUserLock(); llave.waitLock(30000);   // el candado de siempre lo toma cada paso por dentro
  try {
    // 1) Revisar todo antes de tocar nada
    prospectos_().forEach(function (x) { if (x.clave === String(c.clave || "")) { it = x; } });
    if (!it) { return { ok: false, error: "Ese prospecto ya no existe." }; }
    if (!puedeVer_(u, it)) { return { ok: false, error: "Este prospecto lo lleva otro asesor." }; }
    if (code) {
      ((inventario_(false) || {}).casas || []).forEach(function (x) { if (x.code === code) { casa = x; } });
      if (!casa) { return { ok: false, error: "No encontré esa casa en el inventario." }; }
    }
    var est = cierre ? (c.estatus === "Rentada" ? "Rentada" : "Vendida") : "Apartada";
    // 2) Hacerlo, apuntando cómo regresar cada paso
    if (casa && String(casa.estatus || "") !== est) {
      r = casa_(u, { code: code, campos: { estatus: est } });
      if (!r.ok) { return regresar_(hecho, r.error); }
      hecho.push(function () { return casa_(u, { code: code, campos: { estatus: casa.estatus || "Disponible" } }); });
    }
    var et = cierre ? "Cerrado" : "Apartado", etAntes = it.etapa;
    if (c.etapa !== false && etAntes !== et) {
      r = guardar_(u, it.clave, { etapa: et });
      if (!r.ok) { return regresar_(hecho, r.error); }
      hecho.push(function () { return guardar_(u, it.clave, { etapa: etAntes }); });
    }
    var cli = null;
    if (!cierre && c.cliente) {
      cli = cliente_(u, { valores: c.cliente });
      if (!cli.ok) { return regresar_(hecho, cli.error); }
    }
    if (cierre && c.comision) {
      r = comision_(u, c.comision);
      if (!r.ok) { return regresar_(hecho, r.error); }
    }
  } catch (e) {
    console.error(e);
    return regresar_(hecho, "No se pudo terminar.");
  } finally { llave.releaseLock(); }
  // 3) El catálogo web va al final: si falla, lo demás ya quedó bien
  var web = null;
  if (casa && c.web) { try { web = casaWeb_(u, { code: code, cambios: { status: cierre ? "Vendida" : "Apartada" } }); } catch (e2) { web = { ok: false, error: String(e2.message || e2).slice(0, 200) }; } }
  return { ok: true, estatus: casa ? est : "", etapa: c.etapa !== false ? et : etAntes, cliente: cli, web: web, inventario: casa ? invPara_(u, inventario_(false)) : undefined };
}
function regresar_(hecho, error) {
  var mal = false, r;
  while (hecho.length) { try { r = hecho.pop()(); if (!r || !r.ok) { mal = true; } } catch (e) { console.error(e); mal = true; } }
  return { ok: false, error: String(error || "No se pudo guardar.") + (mal ? " Revisa el estatus de la casa y la etapa del prospecto: no pude regresarlos." : " No se cambió nada.") };
}

/** Prospecto que ya tiene ese teléfono (últimos 10 dígitos), para avisar antes de dar de alta otro igual. Solo da la clave si quien pregunta lo puede abrir. */
function repetido_(u, tel) {
  var t = String(tel || "").replace(/\D/g, "").slice(-10), l = prospectos_(), i, it;
  if (t.length < 10) { return null; }
  for (i = l.length - 1; i >= 0; i--) {
    it = l[i];
    if (String(it.tel || "").replace(/\D/g, "").slice(-10) !== t) { continue; }
    return { nombre: it.nombre, asesor: it.asesor && u.equipo[it.asesor] ? u.equipo[it.asesor].nombre : "", etapa: it.etapa || "", clave: puedeVer_(u, it) ? it.clave : "" };
  }
  return null;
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
    var lst = asesoresCierre_(celda_(f, c.m, "Asesor (correo)"), celda_(f, c.m, "Reparto entre asesores"), ase);
    out.push({
      fila: i + 1, fecha: iso_(fecha_(celda_(f, c.m, "Fecha de cierre"))).slice(0, 10), code: String(celda_(f, c.m, "Código GR")),
      casa: String(celda_(f, c.m, "Casa")), cliente: String(celda_(f, c.m, "Cliente")), op: String(celda_(f, c.m, "Operación")),
      asesor: lst.length ? lst[0].correo : "", asesores: lst, precio: num_(celda_(f, c.m, "Precio de cierre")), total: total, pct: pct, monto: ase,
      pagada: /^s[ií]/i.test(String(celda_(f, c.m, "Pagada"))), fechaPago: iso_(fecha_(celda_(f, c.m, "Fecha de pago"))).slice(0, 10),
      notas: String(celda_(f, c.m, "Notas"))
    });
  }
  out.sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
  return out;
}

/** Lista de asesores de un cierre con su parte (0 a 1) y su monto. Sirve para cierres viejos de un solo asesor. */
function asesoresCierre_(correos, reparto, monto) {
  var cs = String(correos || "").split(/[,;\s]+/).map(normCorreo_).filter(function (x) { return x; });
  var ps = String(reparto || "").split("/").map(function (x) { return num_(x); });
  var out = [], suma = 0, i;
  for (i = 0; i < cs.length; i++) { var p = ps[i]; if (p === null || p === undefined || isNaN(p) || p < 0) { p = null; } out.push({ correo: cs[i], parte: p }); }
  var sin = out.filter(function (x) { return x.parte === null; }).length;
  out.forEach(function (x) { if (x.parte !== null) { suma += x.parte; } });
  if (sin === out.length) { out.forEach(function (x) { x.parte = 1 / out.length; }); }
  else { out.forEach(function (x) { x.parte = x.parte === null ? 0 : (suma > 0 ? x.parte / suma : 0); }); }
  out.forEach(function (x) { x.monto = monto === null || monto === undefined ? null : Math.round(monto * x.parte * 100) / 100; });
  return out;
}

function comision_(u, c) {
  if (u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección registra cierres." }; }
  var total = num_(c.total), pct = num_(c.pct), precio = num_(c.precio), lista = [], vistos = {}, i;
  if (!c.fecha || !/^\d{4}-\d{2}-\d{2}$/.test(c.fecha)) { return { ok: false, error: "Elige la fecha de cierre." }; }
  // Asesores: c.asesores = [{correo, parte}] (parte en %), o c.asesor para uno solo.
  var entrada = Array.isArray(c.asesores) ? c.asesores : [{ correo: c.asesor, parte: 100 }];
  for (i = 0; i < entrada.length && i < 4; i++) {
    var ac = normCorreo_(entrada[i] && entrada[i].correo);
    if (!ac) { continue; }
    if (!u.equipo[ac]) { return { ok: false, error: "Ese asesor no está activo en el portal." }; }
    if (vistos[ac]) { return { ok: false, error: "Elegiste dos veces al mismo asesor." }; }
    vistos[ac] = 1;
    var pp = num_(entrada[i].parte);
    lista.push({ correo: ac, parte: pp === null || pp < 0 ? null : pp });
  }
  if (lista.length > 1) {
    var sinP = lista.filter(function (x) { return x.parte === null; }).length, sumaP = 0;
    if (sinP === lista.length) { lista.forEach(function (x) { x.parte = 100 / lista.length; }); }
    lista.forEach(function (x) { sumaP += x.parte || 0; });
    if (Math.abs(sumaP - 100) > 0.5) { return { ok: false, error: "Las partes de los asesores deben sumar 100%." }; }
  }
  var a = lista.length ? lista[0].correo : "";
  if (pct === null && a && u.equipo[a].pct !== null) { pct = u.equipo[a].pct; }
  if (pct !== null && pct > 1) { pct = pct / 100; }
  var correos = lista.map(function (x) { return x.correo; }).join(", ");
  var reparto = lista.length > 1 ? lista.map(function (x) { return (Math.round((x.parte || 0) * 100) / 100) + "%"; }).join(" / ") : "";
  // Si el mismo cierre llega dos veces en menos de 2 minutos (doble clic), se guarda una sola vez.
  var huella = "cm:" + shaHex_([c.fecha, String(c.code || ""), String(c.cliente || "").trim().toLowerCase(), correos, reparto, total, precio, pct].join("|"));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var cache = CacheService.getScriptCache();
    if (cache.get(huella)) { return { ok: true, repetido: true }; }
    var sh = hoja_(T_COM), m = mapa_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]), row, n;
    if (lista.length > 1 && m["reparto entre asesores"] === undefined) {
      sh.getRange(1, sh.getLastColumn() + 1).setValue("Reparto entre asesores").setFontWeight("bold");
      m = mapa_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]);
    }
    n = sh.getLastColumn();
    row = []; for (var k = 0; k < n; k++) { row.push(""); }
    function pon(nm, val) { var i = m[nm.toLowerCase()]; if (i !== undefined) { row[i] = val; } }
    pon("Fecha de cierre", fecha_(c.fecha)); pon("Código GR", String(c.code || "").slice(0, 12)); pon("Casa", String(c.casa || "").slice(0, 160));
    pon("Cliente", String(c.cliente || "").slice(0, 160)); pon("Operación", c.op === "Renta" ? "Renta" : "Venta"); pon("Asesor (correo)", correos); pon("Reparto entre asesores", reparto);
    pon("Precio de cierre", precio === null ? "" : precio); pon("Comisión total GR GROUP", total === null ? "" : total);
    pon("% para el asesor", pct === null ? "" : pct);
    pon("Comisión del asesor", total !== null && pct !== null ? Math.round(total * pct * 100) / 100 : "");
    pon("Pagada", "No"); pon("Notas", String(c.notas || "").slice(0, 500));
    sh.appendRow(row);
    cache.put(huella, "1", 120);
  } finally { lock.releaseLock(); }
  var cuerpoK = [String(c.code || "").slice(0, 12), String(c.cliente || "").slice(0, 80)].filter(Boolean).join(" · ") || "Cierre";
  var anK = ancla_("comisiones", "k", String(c.code || "").slice(0, 12) + "|" + String(c.cliente || "").slice(0, 160).trim().toLowerCase());
  var avK = avisar_(lista.map(function (x) { return x.correo; }), u, "Cierre registrado a tu nombre", cuerpoK + ". Toca para ver tu comisión.", anK);
  avisoYo_(u, vistos[u.correo] ? "Cierre registrado a tu nombre" : "Cierre registrado", cuerpoK, anK, avK);
  return { ok: true };
}

/** Borra un cierre de la pestaña Comisiones. Solo Dirección, y solo si la fila sigue siendo el mismo cierre que se vio en el portal. */
function borrarCierre_(u, fila, firma) {
  if (u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección borra cierres." }; }
  fila = parseInt(fila, 10);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(T_COM);
    if (!(fila >= 2 && fila <= sh.getLastRow())) { return { ok: false, error: "Ese cierre ya no existe. Recarga el portal." }; }
    var m = mapa_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]), f = sh.getRange(fila, 1, 1, sh.getLastColumn()).getValues()[0];
    var igual = String(celda_(f, m, "Código GR")) === String(firma.code || "") &&
      String(celda_(f, m, "Cliente")) === String(firma.cliente || "") &&
      iso_(fecha_(celda_(f, m, "Fecha de cierre"))).slice(0, 10) === String(firma.fecha || "") &&
      num_(celda_(f, m, "Comisión total GR GROUP")) === num_(firma.total) &&
      /^s[ií]/i.test(String(celda_(f, m, "Pagada"))) === (firma.pagada === true || firma.pagada === "true");
    if (!igual) { return { ok: false, error: "La hoja cambió desde que abriste el portal. Recarga e intenta de nuevo." }; }
    sh.deleteRow(fila);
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
      activo: act === "sí" || act === "si", tel: String(celda_(t.v[i], t.m, "Teléfono") || "").replace(/^'/, ""), pct: num_(celda_(t.v[i], t.m, "% comisión del asesor")),
      puesto: String(celda_(t.v[i], t.m, "Puesto") || ""), ingreso: iso_(fecha_(celda_(t.v[i], t.m, "Fecha de ingreso"))).slice(0, 10), sobre: String(celda_(t.v[i], t.m, "Sobre mí") || "") });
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
  var puesto = String(c.puesto || "").replace(/^\s+|\s+$/g, "").slice(0, 80), ingreso = String(c.ingreso || "");
  if (ingreso && !/^\d{4}-\d{2}-\d{2}$/.test(ingreso)) { return { ok: false, error: "Revisa la fecha de ingreso." }; }
  if (!delDominio_(correo)) { return { ok: false, error: "El correo tiene que ser @" + DOMINIO + " o de Gmail." }; }
  if (!nombre) { return { ok: false, error: "Escribe el nombre." }; }
  if (!rol) { return { ok: false, error: "Elige el rol." }; }
  if (pct !== null && pct > 1) { pct = pct / 100; }
  if (pct !== null && (pct < 0 || pct > 1)) { return { ok: false, error: "El % de comisión va de 0 a 100." }; }
  if (correo === u.correo && (!activo || rol !== "Dirección")) { return { ok: false, error: "No puedes quitarte el acceso ni el rol de Dirección a ti mismo." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(T_EQ); asegurarCols_(sh, ["Puesto", "Fecha de ingreso", "Sobre mí"]);
    var n = sh.getLastColumn(), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), n).getValues(), m = mapa_(v[0]), fila = 0, i;
    for (i = 1; i < v.length; i++) { if (normCorreo_(v[i][m["correo"]]) === correo) { fila = i + 1; break; } }
    var row = fila ? v[fila - 1].slice() : v[0].map(function () { return ""; });
    function pon(nm, val) { var k = m[nm.toLowerCase()]; if (k !== undefined) { row[k] = val; } }
    pon("Correo", fila ? row[m["correo"]] : correo); pon("Nombre", nombre); pon("Rol", rol); pon("Activo", activo ? "Sí" : "No");
    pon("Teléfono", tel ? "'" + tel : ""); pon("% comisión del asesor", pct === null ? "" : pct);
    if (c.puesto !== undefined) { pon("Puesto", puesto); }
    if (c.ingreso !== undefined) { pon("Fecha de ingreso", ingreso ? fecha_(ingreso) : ""); }
    if (fila) { sh.getRange(fila, 1, 1, n).setValues([row]); } else { sh.appendRow(row); }
  } finally { lock.releaseLock(); }
  // su página con tarjeta se crea, cambia o quita sola
  var web = "", slugs;
  try {
    tarjetaRefresca_(correo);
    slugs = tarjetaSlugs_(equipo_());
    if (slugs[correo] !== undefined) { web = tarjetaDireccionWeb_(slugs[correo]); }
    publicarWeb_();
  } catch (e) { console.warn("No se pudo actualizar la tarjeta: " + e); }
  return { ok: true, nuevo: !fila, web: web };
}

/* ======================= Perfiles y fotos ======================= */

/** { correo: "data:image/jpeg;base64,..." } de la pestaña Fotos. */
function fotos_() {
  var t = valores_(T_FOT), out = {}, i, c, f;
  for (i = 1; i < t.v.length; i++) {
    c = normCorreo_(celda_(t.v[i], t.m, "Correo")); f = String(celda_(t.v[i], t.m, "Foto") || "");
    if (c && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(f)) { out[c] = f; }
  }
  return out;
}

/** Cada quien edita su perfil (teléfono, sobre mí y foto). Dirección edita el de cualquiera, también el puesto y la fecha de ingreso. */
function perfil_(u, c) {
  var correo = normCorreo_(c.correo || u.correo);
  if (correo !== u.correo && u.rol !== "Dirección") { return { ok: false, error: "Solo puedes cambiar tu propio perfil." }; }
  var foto = c.foto === undefined ? undefined : String(c.foto || "");
  if (foto && (!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(foto) || foto.length > 48000)) { return { ok: false, error: "No se pudo usar esa foto. Prueba con otra." }; }
  if (c.ingreso && !/^\d{4}-\d{2}-\d{2}$/.test(String(c.ingreso))) { return { ok: false, error: "Revisa la fecha de ingreso." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(T_EQ), m = asegurarCols_(sh, ["Puesto", "Fecha de ingreso", "Sobre mí"]), n = sh.getLastColumn(), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), n).getValues(), fila = 0, i;
    for (i = 1; i < v.length; i++) { if (normCorreo_(v[i][m["correo"]]) === correo) { fila = i + 1; break; } }
    if (!fila) { return { ok: false, error: "Esa persona no está en el equipo." }; }
    var row = v[fila - 1].slice();
    function pon(nm, val) { var k = m[nm.toLowerCase()]; if (k !== undefined) { row[k] = val; } }
    if (c.tel !== undefined) { var tel = String(c.tel || "").replace(/[^\d+ ]/g, "").slice(0, 20); pon("Teléfono", tel ? "'" + tel : ""); }
    if (c.sobre !== undefined) { pon("Sobre mí", String(c.sobre || "").slice(0, 400)); }
    if (u.rol === "Dirección" && c.puesto !== undefined) { pon("Puesto", String(c.puesto || "").replace(/^\s+|\s+$/g, "").slice(0, 80)); }
    if (u.rol === "Dirección" && c.ingreso !== undefined) { pon("Fecha de ingreso", c.ingreso ? fecha_(c.ingreso) : ""); }
    sh.getRange(fila, 1, 1, n).setValues([row]);
    if (foto !== undefined) {
      var fs = hojaCrear_(T_FOT), ft = fs.getRange(1, 1, Math.max(fs.getLastRow(), 1), 3).getValues(), ff = 0;
      for (i = 1; i < ft.length; i++) { if (normCorreo_(ft[i][0]) === correo) { ff = i + 1; break; } }
      if (ff) { fs.getRange(ff, 1, 1, 3).setValues([[correo, foto, new Date()]]); }
      else if (foto) { fs.appendRow([correo, foto, new Date()]); }
    }
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/* ======================= Tarjeta de contacto (portal y grgroups.mx/tarjeta) ======================= */

// Cada persona con acceso al portal tiene su página: la de Iñaki es grgroups.mx/tarjeta y las demás grgroups.mx/tarjeta/<nombre>/.
// Las páginas las crea solo tools/sync_tarjetas.py (GitHub Actions) con la lista pública de la acción "tarjetas".
var TJ_DUENO = "inaki.guerra@grgroups.mx";
var TJ_OFICINA = "Central Park, Querétaro";

/** Lo que dice la tarjeta si nadie le ha cambiado nada: sale del perfil. */
function tarjetaBase_(e) {
  return { nombre: e.nombre || "", puesto: e.puesto || (e.rol === "Asesor" ? "Asesor inmobiliario" : ""), tel: e.tel || "", correo: e.correo, dir: TJ_OFICINA, fb: "" };
}

/** { correo: nombre corto de su página }. Una vez puesto no cambia (hay enlaces, QR y NFC) ni se le da a otra persona. */
function tarjetaSlugs_(eq) {
  var props = PropertiesService.getScriptProperties(), todas = props.getProperties(), usados = { wallet: true }, out = {}, faltan = [], k, c, i, base, s, n;
  for (k in todas) { if (k.indexOf("tjslug:") === 0) { usados[todas[k]] = true; } }
  for (c in eq) {
    if (c === TJ_DUENO) { out[c] = ""; }
    else if (todas["tjslug:" + c]) { out[c] = todas["tjslug:" + c]; }
    else { faltan.push(c); }
  }
  faltan.sort();
  for (i = 0; i < faltan.length; i++) {
    c = faltan[i];
    base = tarjetaCorto_(eq[c].nombre) || tarjetaCorto_(c.split("@")[0]) || "equipo";
    s = base; n = 2;
    while (usados[s]) { s = base + "-" + (n++); }
    usados[s] = true; out[c] = s; props.setProperty("tjslug:" + c, s);
  }
  return out;
}
function tarjetaCorto_(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}
function tarjetaDireccionWeb_(slug) { return "grgroups.mx/tarjeta/" + (slug ? slug + "/" : ""); }

/** Borra lo que la página pública tiene guardado un minuto, para que el cambio se vea ya. */
function tarjetaRefresca_(correo) {
  var slug = correo === TJ_DUENO ? "" : PropertiesService.getScriptProperties().getProperty("tjslug:" + correo);
  if (slug !== null && slug !== undefined) { CacheService.getScriptCache().remove("tj:web:" + slug); }
}

/** Solo lo que se cambió en la tarjeta (lo demás sigue al perfil). */
function tarjetaGuardada_(correo) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("tj:" + correo) || "{}") || {}; } catch (e) { return {}; }
}

function tarjetaLeer_(u, correo) {
  correo = normCorreo_(correo || u.correo);
  if (correo !== u.correo && u.rol !== "Dirección") { return { ok: false, error: "Solo puedes cambiar tu propia tarjeta." }; }
  var slugs = tarjetaSlugs_(u.equipo || equipo_()), web = slugs[correo] === undefined ? "" : tarjetaDireccionWeb_(slugs[correo]);
  return { ok: true, guardada: tarjetaGuardada_(correo), web: web };
}

function tarjetaGuardar_(u, correo, c) {
  correo = normCorreo_(correo || u.correo);
  if (correo !== u.correo && u.rol !== "Dirección") { return { ok: false, error: "Solo puedes cambiar tu propia tarjeta." }; }
  var e = equipo_()[correo];
  if (!e) { return { ok: false, error: "Esa persona no está en el equipo." }; }
  var max = { nombre: 60, puesto: 80, tel: 20, correo: 80, dir: 80, fb: 60 }, base = tarjetaBase_(e), g = {}, k, v;
  for (k in max) {
    if (c[k] === undefined) { continue; }
    v = String(c[k] || "").replace(/[\u0000-\u001f]/g, " ").replace(/^\s+|\s+$/g, "").slice(0, max[k]);
    if (k === "tel") { v = v.replace(/[^\d+ ]/g, ""); if (v && v.replace(/\D/g, "").length < 10) { return { ok: false, error: "El teléfono debe tener 10 dígitos." }; } }
    if (k === "correo" && v && !/^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(v)) { return { ok: false, error: "Revisa el correo." }; }
    if (!v && (k === "nombre" || k === "tel" || k === "correo")) { continue; }   // vacíos: se quedan los del perfil
    if (v !== base[k]) { g[k] = v; }
  }
  if (c.anti === false) { g.anti = false; }
  PropertiesService.getScriptProperties().setProperty("tj:" + correo, JSON.stringify(g));
  var slugs = tarjetaSlugs_(u.equipo || equipo_());
  tarjetaRefresca_(correo);
  publicarWeb_();   // rehace la página fija (vista previa al compartir y respaldo)
  return { ok: true, guardada: g, web: tarjetaDireccionWeb_(slugs[correo]) };
}

/** La misma frase que pone el portal en la tarjeta. Solo sale la frase, no la fecha de ingreso. */
function tarjetaAntiguedad_(ingreso, hoy) {
  var m = String(ingreso || "").match(/^(\d{4})-(\d{2})-(\d{2})/), h = String(hoy || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m || !h) { return ""; }
  var meses = (+h[1] - +m[1]) * 12 + (+h[2] - +m[2]) - (+h[3] < +m[3] ? 1 : 0);
  if (meses < 0) { return ""; }
  if (meses < 12) { return "En GR GROUP desde " + MESES[+m[2] - 1] + " de " + m[1]; }
  var a = Math.floor(meses / 12);
  return a + (a === 1 ? " año" : " años") + " en GR GROUP";
}

/** Lo que va impreso en la tarjeta de una persona: su perfil más lo que se haya cambiado en la tarjeta. */
function tarjetaDe_(e) {
  var t = tarjetaBase_(e), g = tarjetaGuardada_(e.correo), x;
  for (x in t) { if (g[x] !== undefined) { t[x] = g[x]; } }
  t.anti = g.anti === false ? "" : tarjetaAntiguedad_(e.ingreso, iso_(new Date()));
  return t;
}

/** Lectura pública de una tarjeta (con foto). "baja" avisa a la página que esa persona ya no está. */
function tarjetaWeb_(slug) {
  slug = String(slug || "");
  if (!/^[a-z0-9-]{0,48}$/.test(slug)) { return { ok: false, error: "No hay tarjeta." }; }
  var cache = CacheService.getScriptCache(), k = "tj:web:" + slug, ya = cache.get(k);
  if (ya) { return JSON.parse(ya); }
  var eq = equipo_(), slugs = tarjetaSlugs_(eq), c, correo = "";
  for (c in slugs) { if (slugs[c] === slug) { correo = c; break; } }
  if (!correo) {
    // sin la lista del equipo no se sabe nada: la página se queda como está
    return Object.keys(eq).length ? { ok: false, baja: true, error: "No hay tarjeta." } : { ok: false, error: "No hay tarjeta." };
  }
  var t = tarjetaDe_(eq[correo]);
  t.foto = fotos_()[correo] || "";
  var r = { ok: true, tarjeta: t };
  cache.put(k, JSON.stringify(r), 60);
  return r;
}

/** La lista con la que GitHub crea y quita las páginas: solo lo que va impreso en cada tarjeta. */
function tarjetasWeb_() {
  var eq = equipo_(), slugs = tarjetaSlugs_(eq), out = [], c, t;
  for (c in slugs) { t = tarjetaDe_(eq[c]); t.slug = slugs[c]; out.push(t); }
  return { ok: true, tarjetas: out };
}

/* ======================= Citas de proceso ======================= */

function hojaCrear_(n) {
  var ss = ss_(), sh = ss.getSheetByName(n);
  if (!sh) {
    sh = ss.insertSheet(n);
    sh.getRange(1, 1, 1, ENC[n].length).setValues([ENC[n]]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}

function citas_() {
  var t = valores_(T_CIT), out = [], i, f;
  for (i = 1; i < t.v.length; i++) {
    f = t.v[i];
    var clave = String(celda_(f, t.m, "Clave") || ""), d = fecha_(celda_(f, t.m, "Fecha y hora"));
    if (!clave || !d) { continue; }
    out.push({ clave: clave, proceso: true, cita: iso_(d), tipo: String(celda_(f, t.m, "Tipo") || "Otro"), nombre: String(celda_(f, t.m, "Cliente") || ""),
      tel: String(celda_(f, t.m, "Teléfono") || "").replace(/^'/, ""), casa: String(celda_(f, t.m, "Casa (código GR)") || ""), asesor: normCorreo_(celda_(f, t.m, "Asesor")), asesor2: normCorreo_(celda_(f, t.m, "Asesor compartido")),
      lugar: String(celda_(f, t.m, "Lugar") || ""), estado: String(celda_(f, t.m, "Estado") || "Por confirmar"), notas: String(celda_(f, t.m, "Notas") || "") });
    var ci = out[out.length - 1], ce = String(celda_(f, t.m, "Comisión del externo") || "");
    if (ci.asesor2 === ci.asesor) { ci.asesor2 = ""; }
    ci.parte = ci.asesor2 ? leerParte_(celda_(f, t.m, "Reparto entre asesores")) : "";
    ci.externo = String(celda_(f, t.m, "Asesor externo") || "");
    ci.extCom = ci.externo ? (EXT_COM.indexOf(ce) >= 0 ? ce : "Sin comisión") : "";
  }
  return out;
}

/** Alta o cambio de una cita de proceso (expediente, cierre, escrituración, entrega...). */
function cita_(u, c) {
  var d = fecha_(c.cita), tipo = TIPOS_CITA.indexOf(c.tipo) >= 0 ? c.tipo : "", nombre = String(c.nombre || "").replace(/^\s+|\s+$/g, "").slice(0, 120);
  var estado = ESTADOS.indexOf(c.estado) >= 0 ? c.estado : "Por confirmar", asesor = normCorreo_(c.asesor);
  if (!tipo) { return { ok: false, error: "Elige el tipo de cita." }; }
  if (!d || !/T\d{2}:\d{2}/.test(String(c.cita || ""))) { return { ok: false, error: "Pon la fecha y la hora de la cita." }; }
  if (!nombre) { return { ok: false, error: "Escribe el nombre del cliente." }; }
  if (asesor && !u.equipo[asesor]) { return { ok: false, error: "Ese asesor no está activo en el portal." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hojaCrear_(T_CIT), n = sh.getLastColumn(), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), n).getValues(), m = mapa_(v[0]), fila = 0, i;
    if (c.clave) {
      for (i = 1; i < v.length; i++) { if (String(v[i][m["clave"]]) === String(c.clave)) { fila = i + 1; break; } }
      if (!fila) { return { ok: false, error: "Esa cita ya no existe. Recarga la página." }; }
    }
    var row = fila ? v[fila - 1].slice() : v[0].map(function () { return ""; });
    var viejo = { asesor: "", asesor2: "", parte: "", externo: "", extCom: "" };
    if (fila) { viejo = citas_().filter(function (x) { return String(x.clave) === String(c.clave); })[0] || viejo; }
    var it = { asesor: asesor, asesor2: c.asesor2 !== undefined ? normCorreo_(c.asesor2) : viejo.asesor2, parte: viejo.parte, externo: viejo.externo, extCom: viejo.extCom };
    if (it.asesor2 && !u.equipo[it.asesor2]) { return { ok: false, error: "Ese asesor no está activo en el portal." }; }
    var ext = extras_(it, c);
    if (ext) { return { ok: false, error: ext }; }
    if (u.rol === "Asesor") {
      var antes = viejo.asesor;
      if (fila && antes && antes !== u.correo && viejo.asesor2 === u.correo) {
        // el asesor con quien la compartieron: la edita, pero no cambia quién la lleva ni el reparto; solo puede salirse
        it.asesor = antes;
        if (it.asesor2 !== viejo.asesor2 && it.asesor2 !== "") { return { ok: false, error: "Solo quien lleva la cita la comparte." }; }
        if (it.asesor2 && String(it.parte) !== String(viejo.parte)) { return { ok: false, error: "Solo quien lleva la cita cambia el reparto." }; }
      } else {
        if (antes && antes !== u.correo) { return { ok: false, error: "Esa cita la lleva otro asesor." }; }
        if (it.asesor && it.asesor !== u.correo) { return { ok: false, error: "Solo puedes asignarte citas a ti." }; }
        if (!it.asesor) { it.asesor = u.correo; }
      }
    }
    if (!it.asesor && it.asesor2) { it.asesor = it.asesor2; it.asesor2 = ""; it.parte = it.parte === "" ? "" : 100 - it.parte; }
    if (it.asesor2 === it.asesor) { it.asesor2 = ""; }
    limpiarExtras_(it);
    asesor = it.asesor;
    if ((it.asesor2 || it.externo) && COLS_EXTRA.some(function (x) { return m[x.toLowerCase()] === undefined; })) {
      m = asegurarCols_(sh, COLS_EXTRA); n = sh.getLastColumn();
      while (row.length < n) { row.push(""); }
    }
    function pon(nm, val) { var k = m[nm.toLowerCase()]; if (k !== undefined) { row[k] = val; } }
    pon("Clave", fila ? row[m["clave"]] : "P-" + new Date().getTime() + "-" + Math.floor(Math.random() * 1000));
    pon("Fecha y hora", d); pon("Tipo", tipo); pon("Cliente", nombre);
    var tel = String(c.tel || "").replace(/[^\d+ ]/g, "").slice(0, 20);
    pon("Teléfono", tel ? "'" + tel : ""); pon("Casa (código GR)", String(c.casa || "").slice(0, 160)); pon("Asesor", asesor);
    pon("Lugar", String(c.lugar || "").slice(0, 200)); pon("Estado", estado); pon("Notas", String(c.notas || "").slice(0, 2000));
    pon("Asesor compartido", it.asesor2 || ""); pon("Reparto entre asesores", repartoTxt_(it));
    pon("Asesor externo", it.externo || ""); pon("Comisión del externo", it.externo ? it.extCom : "");
    if (!fila) { pon("Creada por", u.correo); }
    pon("Actualizado", new Date());
    if (fila) { sh.getRange(fila, 1, 1, row.length).setValues([row]); } else { sh.appendRow(row); }
    var nuevos = [it.asesor, it.asesor2].filter(function (x) { return x && x !== viejo.asesor && x !== viejo.asesor2; });
    var siguen = [it.asesor, it.asesor2].filter(function (x) { return x && nuevos.indexOf(x) < 0; }), cuando = fechaAviso_(iso_(d));
    var cuerpoC = tipo + " · " + nombre + " · " + cuando, cambioC = fila && viejo.cita && fechaAviso_(viejo.cita) !== cuando;
    var anC = ancla_("agenda", "c", m["clave"] !== undefined ? row[m["clave"]] : "");
    var avC = avisar_(nuevos, u, "Te agregaron a una cita", cuerpoC, anC);
    if (cambioC) { avC = avC.concat(avisar_(siguen, u, "Cambió la cita", cuerpoC, anC)); }
    if (!fila || cambioC || avC.length) { avisoYo_(u, !fila ? "Cita agendada" : cambioC ? "Cambió la cita" : "Agregaste a alguien a la cita", cuerpoC, anC, avC); }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ======================= Borrar citas ======================= */
// Por si se agenda algo por error. Una cita de proceso se quita de la pestaña Citas; la cita de una visita se quita del prospecto
// (el prospecto y su historial se quedan). Lo borrado se guarda 10 minutos para poder deshacerlo.
function borrarCita_(u, c) {
  var clave = String(c.clave || "");
  if (!clave) { return { ok: false, error: "Falta la cita." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var key = "citaBorrada:" + Utilities.getUuid().replace(/-/g, ""), guardado;
    if (c.proceso) {
      var sh = hoja_(T_CIT);
      if (!sh || sh.getLastRow() < 2) { return { ok: false, error: "Esa cita ya no existe. Recarga el portal." }; }
      var n = sh.getLastColumn(), v = sh.getRange(1, 1, sh.getLastRow(), n).getValues(), m = mapa_(v[0]), fila = 0, i;
      for (i = 1; i < v.length; i++) { if (String(v[i][m["clave"]]) === clave) { fila = i + 1; break; } }
      if (!fila) { return { ok: false, error: "Esa cita ya no existe. Recarga el portal." }; }
      var f = v[fila - 1], lleva = normCorreo_(f[m["asesor"]]), creo = m["creada por"] === undefined ? "" : normCorreo_(f[m["creada por"]]);
      if (u.rol === "Asesor" && lleva !== u.correo && !(creo === u.correo && !lleva)) { return { ok: false, error: "Solo quien lleva la cita o Dirección la puede borrar." }; }
      guardado = { proceso: true, clave: clave, fila: fila, n: n, enc: v[0], v: f.map(function (x) { return x instanceof Date ? { d: x.getTime() } : x; }), por: u.correo };
      try { CacheService.getScriptCache().put(key, JSON.stringify(guardado), 600); } catch (e) { key = ""; }
      sh.deleteRow(fila);
      return { ok: true, deshacer: key };
    }
    var it = prospectos_().filter(function (x) { return x.clave === clave; })[0];
    if (!it) { return { ok: false, error: "Ese prospecto ya no existe. Recarga el portal." }; }
    if (!puedeVer_(u, it) || (u.rol === "Asesor" && it.asesor !== u.correo)) { return { ok: false, error: "Solo quien lleva el prospecto o Dirección borra su cita." }; }
    if (!it.cita) { return { ok: false, error: "Ese prospecto ya no tiene cita." }; }
    guardado = { proceso: false, clave: clave, antes: { cita: it.cita, citaManual: !!it.citaManual, sinCita: !!it.sinCita, estado: it.estado || "", etapa: it.etapa || "" }, por: u.correo };
    try { CacheService.getScriptCache().put(key, JSON.stringify(guardado), 600); } catch (e2) { key = ""; }
    it.cita = ""; it.citaManual = false; it.sinCita = true; it.estado = "";
    if (it.etapa === "Cita agendada") { it.etapa = "Contactado"; }
    escribirSeg_(it, u);
    return { ok: true, deshacer: key };
  } finally { lock.releaseLock(); }
}

/** Deshace un borrado de cita reciente. Solo quien la borró o Dirección. */
function restaurarCita_(u, key) {
  key = String(key || "");
  if (key.indexOf("citaBorrada:") !== 0) { return { ok: false, error: "Ya no se puede deshacer." }; }
  var cache = CacheService.getScriptCache(), s = cache.get(key);
  if (!s) { return { ok: false, error: "Ya pasó mucho tiempo para deshacer. Vuelve a agendar la cita." }; }
  var o = JSON.parse(s);
  if (o.por !== u.correo && u.rol !== "Dirección") { return { ok: false, error: "Solo quien la borró puede deshacerlo." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (o.proceso) {
      var sh = hojaCrear_(T_CIT), n = Math.max(sh.getLastColumn(), o.n), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), n).getValues(), m = mapa_(v[0]), i;
      for (i = 1; i < v.length; i++) { if (String(v[i][m["clave"]]) === o.clave) { cache.remove(key); return { ok: true }; } }
      // Se acomoda por el nombre de la columna, por si alguien movió columnas en estos minutos.
      var row = v[0].map(function () { return ""; });
      o.enc.forEach(function (h, j) {
        var k = m[String(h).toLowerCase()]; if (k === undefined) { return; }
        var x = o.v[j];
        if (x && typeof x === "object" && x.d !== undefined) { x = new Date(x.d); }
        else if (typeof x === "string" && /^tel/i.test(String(h)) && x !== "" && x.charAt(0) !== "'") { x = "'" + x; }
        row[k] = x;
      });
      var pos = Math.min(o.fila, sh.getLastRow() + 1);
      if (pos <= sh.getLastRow()) { sh.insertRowBefore(pos); sh.getRange(pos, 1, 1, row.length).setValues([row]); } else { sh.appendRow(row); }
    } else {
      var it = prospectos_().filter(function (x) { return x.clave === o.clave; })[0];
      if (!it) { return { ok: false, error: "Ese prospecto ya no existe." }; }
      it.cita = o.antes.cita; it.citaManual = o.antes.citaManual; it.sinCita = o.antes.sinCita; it.estado = o.antes.estado; it.etapa = o.antes.etapa;
      escribirSeg_(it, u);
    }
    cache.remove(key);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ======================= Borrar un prospecto (cliente) ======================= */

function digitos10_(t) { return String(t || "").replace(/\D/g, "").slice(-10); }

/** Quita filas de una hoja (de abajo hacia arriba) y regresa la copia para deshacer. */
function quitarFilas_(nombre, filas) {
  var sh = hoja_(nombre);
  if (!sh || !filas.length) { return null; }
  var n = sh.getLastColumn(), enc = sh.getRange(1, 1, 1, n).getValues()[0], copia = [];
  filas.sort(function (a, b) { return a - b; });
  filas.forEach(function (f) { copia.push({ fila: f, v: sh.getRange(f, 1, 1, n).getValues()[0].map(function (x) { return x instanceof Date ? { d: x.getTime() } : x; }) }); });
  for (var i = filas.length - 1; i >= 0; i--) { sh.deleteRow(filas[i]); }
  return { hoja: nombre, enc: enc, filas: copia };
}

/** Vuelve a poner filas quitadas con quitarFilas_, acomodadas por el nombre de la columna. */
function ponerFilas_(o) {
  if (!o) { return; }
  var sh = hoja_(o.hoja) || hojaCrear_(o.hoja), n = Math.max(sh.getLastColumn(), o.enc.length), h = sh.getRange(1, 1, 1, n).getValues()[0], m = mapa_(h);
  o.filas.forEach(function (fv) {
    var row = h.map(function () { return ""; });
    o.enc.forEach(function (nom, j) {
      var k = m[String(nom).replace(/^\s+|\s+$/g, "").toLowerCase()]; if (k === undefined) { return; }
      var x = fv.v[j];
      if (x && typeof x === "object" && x.d !== undefined) { x = new Date(x.d); }
      else if (typeof x === "string" && /^tel/i.test(String(nom)) && x !== "" && x.charAt(0) !== "'") { x = "'" + x; }
      row[k] = x;
    });
    var last = sh.getLastRow();
    if (fv.fila <= last) { sh.insertRowBefore(fv.fila); sh.getRange(fv.fila, 1, 1, row.length).setValues([row]); } else { sh.appendRow(row); }
  });
}

/** Borra un prospecto: su registro del sitio (Hoja 1), su seguimiento y las citas de proceso con su mismo teléfono.
 *  Solo Dirección o el asesor que lo lleva. Guarda todo 10 minutos para poder deshacer. */
function borrarProspecto_(u, c) {
  var clave = String(c.clave || "");
  if (!clave) { return { ok: false, error: "Falta el prospecto." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var it = prospectos_().filter(function (x) { return x.clave === clave; })[0];
    if (!it) { return { ok: false, error: "Ese prospecto ya no existe. Recarga el portal." }; }
    if (u.rol !== "Dirección" && !(it.asesor && it.asesor === u.correo)) { return { ok: false, error: "Solo Dirección o el asesor que lo lleva pueden borrar este cliente." }; }
    var tel = digitos10_(it.tel), i, reg = [], seg = [], cit = [];
    if (it.web) {
      var r = valores_(T_REG);
      for (i = 1; i < r.v.length; i++) { if ("W|" + texto_(celda_(r.v[i], r.m, "Fecha")) + "|" + String(celda_(r.v[i], r.m, "Teléfono")) === clave) { reg.push(i + 1); } }
    }
    var sg = valores_(T_SEG);
    for (i = 1; i < sg.v.length; i++) { if (String(celda_(sg.v[i], sg.m, "Clave")) === clave) { seg.push(i + 1); } }
    if (tel.length === 10) {
      var ct = valores_(T_CIT);
      for (i = 1; i < ct.v.length; i++) { if (digitos10_(celda_(ct.v[i], ct.m, "Teléfono")) === tel) { cit.push(i + 1); } }
    }
    var guardado = { clave: clave, nombre: it.nombre, por: u.correo, partes: [quitarFilas_(T_REG, reg), quitarFilas_(T_SEG, seg), quitarFilas_(T_CIT, cit)].filter(Boolean) };
    var key = "prospBorrado:" + Utilities.getUuid().replace(/-/g, "");
    try { CacheService.getScriptCache().put(key, JSON.stringify(guardado), 600); } catch (e) { key = ""; }
    PropertiesService.getScriptProperties().deleteProperty("cw:filas");   // que el aviso de citas vuelva a revisar el sitio
    return { ok: true, deshacer: key, citas: cit.length };
  } finally { lock.releaseLock(); }
}

/** Deshace un borrado de prospecto reciente. Solo quien lo borró o Dirección. */
function restaurarProspecto_(u, key) {
  key = String(key || "");
  if (key.indexOf("prospBorrado:") !== 0) { return { ok: false, error: "Ya no se puede deshacer." }; }
  var cache = CacheService.getScriptCache(), s = cache.get(key);
  if (!s) { return { ok: false, error: "Ya pasó mucho tiempo para deshacer." }; }
  var o = JSON.parse(s);
  if (o.por !== u.correo && u.rol !== "Dirección") { return { ok: false, error: "Solo quien lo borró puede deshacerlo." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (prospectos_().some(function (x) { return x.clave === o.clave; })) { cache.remove(key); return { ok: true }; }
    o.partes.forEach(ponerFilas_);
    cache.remove(key);
    PropertiesService.getScriptProperties().deleteProperty("cw:filas");
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ======================= Búsquedas (tickets) ======================= */

function busquedas_() {
  var t = valores_(T_BUS), out = [], i, f;
  for (i = 1; i < t.v.length; i++) {
    f = t.v[i];
    var folio = String(celda_(f, t.m, "Folio") || "");
    if (!/^B-\d+$/.test(folio)) { continue; }
    var est = String(celda_(f, t.m, "Estado") || "Abierto"), fe = fecha_(celda_(f, t.m, "Fecha"));
    out.push({ folio: folio, fecha: iso_(fe), nombre: String(celda_(f, t.m, "Cliente") || ""), tel: String(celda_(f, t.m, "Teléfono") || "").replace(/^'/, ""),
      correo: String(celda_(f, t.m, "Correo") || ""), op: /renta/i.test(String(celda_(f, t.m, "Operación"))) ? "Renta" : "Compra",
      zona: String(celda_(f, t.m, "Zona") || ""), pres: num_(celda_(f, t.m, "Presupuesto")), rec: num_(celda_(f, t.m, "Recámaras")),
      credito: String(celda_(f, t.m, "Crédito") || ""), busca: String(celda_(f, t.m, "Qué busca") || ""), asesor: normCorreo_(celda_(f, t.m, "Asesor")),
      estado: ESTADOS_BUS.indexOf(est) >= 0 ? est : "Abierto", enviadas: String(celda_(f, t.m, "Casas enviadas") || ""),
      notas: String(celda_(f, t.m, "Notas") || ""), prospecto: String(celda_(f, t.m, "Prospecto") || ""),
      actPor: String(celda_(f, t.m, "Actualizado por") || ""), act: texto_(celda_(f, t.m, "Actualizado")),
      actIso: iso_(fecha_(celda_(f, t.m, "Actualizado"))) });
  }
  out.sort(function (a, b) { return a.folio < b.folio ? 1 : -1; });
  return out;
}
function abiertaBus_(b) { return b.estado !== "Encontró casa" && b.estado !== "Cerrado sin casa"; }

/** Alta o cambio de una búsqueda. Un asesor solo crea las suyas y edita las suyas o las que nadie lleva. */
function busqueda_(u, c) {
  var nombre = String(c.nombre || "").replace(/^\s+|\s+$/g, "").slice(0, 120), tel = String(c.tel || "").replace(/\D/g, "");
  var asesor = normCorreo_(c.asesor), estado = ESTADOS_BUS.indexOf(c.estado) >= 0 ? c.estado : "Abierto";
  if (nombre.length < 2) { return { ok: false, error: "Escribe el nombre del cliente." }; }
  if (tel.length < 10) { return { ok: false, error: "Escribe el teléfono a 10 dígitos." }; }
  if (asesor && !u.equipo[asesor]) { return { ok: false, error: "Ese asesor no está activo en el portal." }; }
  var pres = c.pres === "" || c.pres === null || c.pres === undefined ? "" : num_(c.pres), rec = c.rec === "" || c.rec === null || c.rec === undefined ? "" : num_(c.rec);
  if (pres === null || (pres !== "" && pres < 0)) { return { ok: false, error: "Revisa el presupuesto." }; }
  if (rec === null || (rec !== "" && (rec < 0 || rec > 20))) { return { ok: false, error: "Revisa las recámaras." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hojaCrear_(T_BUS), n = sh.getLastColumn(), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), n).getValues(), m = mapa_(v[0]), fila = 0, i, mx = 0;
    for (i = 1; i < v.length; i++) {
      var fo = String(v[i][m["folio"]] || ""), nn = +(fo.match(/^B-(\d+)$/) || [])[1] || 0;
      if (nn > mx) { mx = nn; }
      if (c.folio && fo === String(c.folio)) { fila = i + 1; }
    }
    if (c.folio && !fila) { return { ok: false, error: "Esa búsqueda ya no existe. Recarga la página." }; }
    var row = fila ? v[fila - 1].slice() : v[0].map(function () { return ""; });
    if (u.rol === "Asesor") {
      var antes = fila ? normCorreo_(row[m["asesor"]]) : "";
      if (antes && antes !== u.correo) { return { ok: false, error: "Esa búsqueda la lleva otro asesor." }; }
      if (asesor && asesor !== u.correo) { return { ok: false, error: "Solo puedes asignarte búsquedas a ti." }; }
      if (!fila) { asesor = u.correo; }
    }
    function pon(nm, val) { var k = m[nm.toLowerCase()]; if (k !== undefined) { row[k] = val; } }
    // El folio nunca se repite, aunque se borre el último ticket.
    var props = PropertiesService.getScriptProperties(); mx = Math.max(mx, +props.getProperty("bus:max") || 0);
    var folio = fila ? String(row[m["folio"]]) : "B-" + ("000" + (mx + 1)).slice(-Math.max(4, String(mx + 1).length));
    if (!fila) { props.setProperty("bus:max", String(mx + 1)); }
    pon("Folio", folio);
    if (!fila) { pon("Fecha", new Date()); pon("Creado por", u.correo); pon("Prospecto", String(c.prospecto || "").slice(0, 120)); }
    pon("Cliente", nombre); pon("Teléfono", "'" + tel.slice(-10)); pon("Correo", String(c.correo || "").slice(0, 120));
    pon("Operación", c.op === "Renta" ? "Renta" : "Compra"); pon("Zona", String(c.zona || "").slice(0, 200));
    pon("Presupuesto", pres); pon("Recámaras", rec); pon("Crédito", String(c.credito || "").slice(0, 120));
    pon("Qué busca", String(c.busca || "").slice(0, 1000)); pon("Asesor", asesor); pon("Estado", estado);
    pon("Casas enviadas", String(c.enviadas || "").slice(0, 500)); pon("Notas", String(c.notas || "").slice(0, 2000));
    var asesorAntes = fila ? normCorreo_(v[fila - 1][m["asesor"]]) : "";
    pon("Actualizado por", u.nombre || u.correo); pon("Actualizado", new Date());
    if (fila) { sh.getRange(fila, 1, 1, n).setValues([row]); } else { sh.appendRow(row); }
    if (asesor && asesor !== asesorAntes) { avisoYo_(u, asesor === u.correo ? "Búsqueda a tu nombre" : "Búsqueda asignada", folio + " · " + nombre, ancla_("busquedas", "b", folio), avisar_([asesor], u, "Te asignaron una búsqueda", folio + " · " + nombre, ancla_("busquedas", "b", folio))); }
    return { ok: true, folio: folio };
  } finally { lock.releaseLock(); }
}

/** Borra un ticket por su folio. Un asesor solo borra los suyos. */
function borrarBusqueda_(u, folio) {
  folio = String(folio || "");
  if (!/^B-\d+$/.test(folio)) { return { ok: false, error: "Falta la búsqueda." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = ss_().getSheetByName(T_BUS);
    if (!sh) { return { ok: false, error: "Esa búsqueda ya no existe. Recarga el portal." }; }
    var v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), sh.getLastColumn()).getValues(), m = mapa_(v[0]), i;
    for (i = 1; i < v.length; i++) {
      if (String(v[i][m["folio"]]) !== folio) { continue; }
      var ase = normCorreo_(v[i][m["asesor"]]);
      if (u.rol === "Asesor" && ase !== u.correo) { return { ok: false, error: ase ? "Esa búsqueda la lleva otro asesor." : "Tómala primero para poder eliminarla." }; }
      sh.deleteRow(i + 1);
      return { ok: true };
    }
    return { ok: false, error: "Esa búsqueda ya no existe. Recarga el portal." };
  } finally { lock.releaseLock(); }
}

/* ======================= Pizarrón (tareas, misiones y metas) ======================= */
// Se guarda en la pestaña "Pizarrón" (se crea sola con la primera tarjeta). Solo se agregan o cambian filas por su ID;
// nunca se reescribe otra pestaña. Las metas con métrica se calculan solas con los datos de la hoja.

function pizarronFilas_() {
  var t = valores_(T_PIZ), out = [], i, f;
  for (i = 1; i < t.v.length; i++) {
    f = t.v[i];
    var id = String(celda_(f, t.m, "ID") || "");
    if (!/^Z-\d+/.test(id)) { continue; }
    var tipo = String(celda_(f, t.m, "Tipo") || "Tarea"), est = String(celda_(f, t.m, "Estado") || "Por hacer");
    var lim = fecha_(celda_(f, t.m, "Fecha límite")), comp = fecha_(celda_(f, t.m, "Completado")), met = String(celda_(f, t.m, "Métrica") || "");
    var asg = String(celda_(f, t.m, "Asignado") || "").replace(/^\s+|\s+$/g, "");
    out.push({ id: id, tipo: TIPOS_PIZ.indexOf(tipo) >= 0 ? tipo : "Tarea", titulo: String(celda_(f, t.m, "Título") || ""),
      detalle: String(celda_(f, t.m, "Detalle") || ""), asignado: /^todos$/i.test(asg) || !asg ? "Todos" : normCorreo_(asg),
      estado: ESTADOS_PIZ.indexOf(est) >= 0 ? est : "Por hacer", limite: lim ? iso_(lim).slice(0, 10) : "",
      metrica: METRICAS_PIZ.hasOwnProperty(met) ? met : "", periodo: periodoPiz_(celda_(f, t.m, "Periodo")),
      objetivo: num_(celda_(f, t.m, "Objetivo")), avance: num_(celda_(f, t.m, "Avance")) || 0, puntos: Math.max(0, Math.round(num_(celda_(f, t.m, "Puntos")) || 0)),
      hechoPor: /^\s*todos\s*$/i.test(String(celda_(f, t.m, "Completado por"))) ? "Todos" : normCorreo_(celda_(f, t.m, "Completado por")), hechoEl: comp ? iso_(comp) : "",
      marcoPor: normCorreo_(celda_(f, t.m, "Marcado por")),
      creadoPor: normCorreo_(celda_(f, t.m, "Creado por")), actPor: String(celda_(f, t.m, "Actualizado por") || ""),
      prospecto: String(celda_(f, t.m, "Prospecto") || "") });
  }
  return out;
}

/** Semana, Mes o Año; lo que no se reconoce queda como Mes (así se leían las metas viejas). */
function periodoPiz_(v) {
  v = String(v || "");
  return /semana/i.test(v) ? "Semana" : /a[ñn]o|anual/i.test(v) ? "Año" : "Mes";
}

function inicioPeriodo_(periodo, hoyIso) {
  if (periodo === "Año") { return hoyIso.slice(0, 4) + "-01-01"; }
  if (periodo === "Semana") {
    var d = fecha_(hoyIso), dow = (+Utilities.formatDate(d, ZONA, "u")) - 1;
    return iso_(new Date(d.getTime() - dow * 86400000)).slice(0, 10);
  }
  return hoyIso.slice(0, 8) + "01";
}

/** Avance de una meta con métrica automática. ctx trae los datos que ya leyó datos_ (no se vuelve a abrir nada). */
function avanceMeta_(it, ctx) {
  var desde = inicioPeriodo_(it.periodo, ctx.hoy), quien = it.asignado === "Todos" ? "" : it.asignado, n = 0;
  function de(p) { return !quien || p.asesor === quien || p.asesor2 === quien; }
  if (it.metrica === "registros" || it.metrica === "citas") {
    ctx.prospectos.forEach(function (p) {
      if ((p.registro || "").slice(0, 10) < desde || !de(p)) { return; }
      if (it.metrica === "citas" && !p.cita && !p.visita) { return; }
      n++;
    });
  } else if (it.metrica === "cierres" || it.metrica === "comision") {
    ctx.comisiones().forEach(function (c) {
      if (!c.fecha || c.fecha < desde) { return; }
      var mia = quien ? c.asesores.filter(function (x) { return x.correo === quien; })[0] : null;
      if (quien && !mia) { return; }
      n += it.metrica === "cierres" ? 1 : ((quien ? mia.monto : c.total) || 0);
    });
  } else if (it.metrica === "busquedas") {
    ctx.busquedas.forEach(function (b) {
      if (b.estado === "Encontró casa" && (b.actIso || "").slice(0, 10) >= desde && (!quien || b.asesor === quien)) { n++; }
    });
  }
  return Math.round(n * 100) / 100;
}

/** Título con el que el próximo paso de un prospecto llega al pizarrón. */
function tituloSeg_(p) { return String(p.proximo || "").replace(/^\s+|\s+$/g, "").slice(0, 120); }
function pasoVivo_(p) { return !!tituloSeg_(p) && p.etapa !== "Perdido"; }
/** La fila del pizarrón que corresponde al próximo paso actual del prospecto (mismo texto y misma fecha), si existe. */
function filaSeg_(filas, p) {
  var t = tituloSeg_(p), f = p.proximoFecha || "";
  return filas.filter(function (it) { return it.prospecto === p.clave && it.titulo === t && it.limite === f; })[0] || null;
}
function datosSeg_(it, p) {
  it.tipo = "Tarea"; it.detalle = "Seguimiento de " + p.nombre; it.asignado = p.asesor || "Todos"; it.tambien = p.asesor2 || "";
  it.puntos = 0; it.seg = true; it.prospecto = p.clave; return it;
}

function puedeVerPiz_(u, it) {
  return u.rol === "Dirección" || it.asignado === "Todos" || it.asignado === u.correo || it.creadoPor === u.correo;
}

/** Lo que ve cada quien del pizarrón, con el avance de las metas y la tabla de puntos del mes. */
function pizarronPara_(u, ctx) {
  var filas = pizarronFilas_(), mes = ctx.hoy.slice(0, 7), pts = {};
  filas.forEach(function (it) {
    if (it.estado === "Hecho" && it.hechoPor && it.puntos && it.hechoEl.slice(0, 7) === mes) {
      (it.hechoPor === "Todos" ? Object.keys(u.equipo || {}) : [it.hechoPor]).forEach(function (c) {
        var x = pts[c] || (pts[c] = { correo: c, puntos: 0, hechas: 0 });
        x.puntos += it.puntos; x.hechas++;
      });
    }
  });
  var tabla = Object.keys(pts).map(function (k) { return pts[k]; }).sort(function (a, b) { return b.puntos - a.puntos || b.hechas - a.hechas; });
  // Seguimiento: el próximo paso de cada prospecto que esta persona puede ver.
  var prosp = {}, segs = [];
  (ctx.prospectos || []).forEach(function (p) { prosp[p.clave] = p; });
  filas = filas.filter(function (it) {
    if (!it.prospecto) { return true; }
    var p = prosp[it.prospecto];
    if (!p || !puedeVer_(u, p)) { return false; }
    var vigente = pasoVivo_(p) && filaSeg_([it], p);
    if (!vigente && it.estado !== "Hecho") { return false; }   // paso viejo que ya cambió: se oculta, no se borra
    datosSeg_(it, p); return true;
  });
  (ctx.prospectos || []).forEach(function (p) {
    if (!pasoVivo_(p) || !puedeVer_(u, p) || filaSeg_(filas, p)) { return; }
    segs.push(datosSeg_({ id: "S-" + p.clave, titulo: tituloSeg_(p), estado: "Por hacer", limite: p.proximoFecha || "", metrica: "", periodo: "Mes",
      objetivo: null, avance: 0, hechoPor: "", hechoEl: "", creadoPor: "", actPor: "" }, p));
  });
  var items = filas.filter(function (it) { return it.prospecto || puedeVerPiz_(u, it); }).concat(segs).map(function (it) {
    if (it.tipo === "Meta" && it.metrica) {
      it.avance = avanceMeta_(it, ctx);
      // Las metas de dinero del equipo solo muestran el porcentaje a quien no ve comisiones del equipo.
      if (it.metrica === "comision" && u.rol !== "Dirección" && it.asignado !== u.correo) {
        it.pct = it.objetivo ? Math.round(it.avance / it.objetivo * 1000) / 10 : null; it.avance = null; it.objetivo = null; it.oculto = true;
      }
    }
    return it;
  });
  return { items: items, puntos: tabla };
}

/** Alta o cambio de una tarjeta del pizarrón. */
function pizarron_(u, c) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hojaCrear_(T_PIZ), m0 = asegurarCols_(sh, ENC[T_PIZ]), n = sh.getLastColumn();
    var v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), n).getValues(), m = mapa_(v[0]), fila = 0, i;
    if (c.id && !/^S-/.test(String(c.id))) {
      for (i = 1; i < v.length; i++) { if (String(v[i][m["id"]]) === String(c.id)) { fila = i + 1; break; } }
      if (!fila) { return { ok: false, error: "Esa tarjeta ya no existe. Recarga el portal." }; }
    }
    var row = fila ? v[fila - 1].slice() : v[0].map(function () { return ""; });
    function lee(nm) { var k = m[nm.toLowerCase()]; return k === undefined ? "" : row[k]; }
    function pon(nm, val) { var k = m[nm.toLowerCase()]; if (k !== undefined) { row[k] = val; } }
    // Tareas de seguimiento (próximo paso de un prospecto): solo se mueven de columna; el texto y la fecha se cambian en el prospecto.
    var claveSeg = /^S-/.test(String(c.id || "")) ? String(c.id).slice(2) : (fila ? String(lee("Prospecto") || "") : "");
    if (claveSeg) {
      if (!c.soloEstado) { return { ok: false, error: "Este pendiente es el próximo paso de un prospecto: cámbialo desde el prospecto." }; }
      var p = prospectos_().filter(function (x) { return x.clave === claveSeg; })[0];
      if (!p || !puedeVer_(u, p)) { return { ok: false, error: "Ese prospecto ya no está a tu cargo. Recarga el portal." }; }
      if (ESTADOS_PIZ.indexOf(c.estado) < 0) { return { ok: false, error: "Elige una columna." }; }
      if (!fila) {
        if (!pasoVivo_(p)) { return { ok: false, error: "Ese próximo paso ya cambió. Recarga el portal." }; }
        // Si ya hay fila para este mismo paso (doble clic, otra pestaña), se usa esa en lugar de crear otra.
        var tS = tituloSeg_(p), fS = p.proximoFecha || "";
        for (i = 1; i < v.length; i++) {
          var lim0 = fecha_(v[i][m["fecha límite"]]);
          if (String(v[i][m["prospecto"]]) === claveSeg && String(v[i][m["título"]]) === tS && (lim0 ? iso_(lim0).slice(0, 10) : "") === fS) { fila = i + 1; row = v[i].slice(); break; }
        }
        if (!fila) {
          pon("Tipo", "Tarea"); pon("Título", tS); pon("Detalle", "Seguimiento de " + p.nombre); pon("Asignado", p.asesor || "Todos");
          pon("Fecha límite", fS ? fecha_(fS) : ""); pon("Prospecto", claveSeg); pon("Creado por", u.correo);
          pon("ID", "Z-" + new Date().getTime() + "-" + Math.floor(Math.random() * 1000));
        }
      }
      var ant = String(lee("Estado") || "Por hacer");
      pon("Estado", c.estado);
      if (c.estado === "Hecho" && ant !== "Hecho") { pon("Completado por", u.correo); pon("Completado", new Date()); }
      if (c.estado !== "Hecho") { pon("Completado por", ""); pon("Completado", ""); }
      pon("Actualizado por", u.nombre || u.correo); pon("Actualizado", new Date());
      if (fila) { sh.getRange(fila, 1, 1, n).setValues([row]); } else { sh.appendRow(row); }
      return { ok: true, id: String(lee("ID")) };
    }
    var dir = u.rol === "Dirección", antesAsg = fila ? (/^todos$/i.test(String(lee("Asignado"))) || !String(lee("Asignado")) ? "Todos" : normCorreo_(lee("Asignado"))) : "";
    var creador = fila ? normCorreo_(lee("Creado por")) : u.correo, antesEst = fila ? String(lee("Estado") || "Por hacer") : "";
    var esMia = antesAsg === u.correo || antesAsg === "Todos";
    var completoYo = normCorreo_(lee("Completado por")) === u.correo || normCorreo_(lee("Marcado por")) === u.correo;
    var editaTodo = dir || (creador === u.correo && (!fila || String(lee("Tipo")) === "Tarea"));
    if (fila && !editaTodo && !esMia) { return { ok: false, error: "Esa tarjeta es de otra persona." }; }
    var estado = ESTADOS_PIZ.indexOf(c.estado) >= 0 ? c.estado : (antesEst || "Por hacer");
    if (antesEst === "Hecho" && estado !== "Hecho" && !dir && !completoYo && creador !== u.correo) { return { ok: false, error: "Solo quien la completó o Dirección puede regresarla." }; }
    if (editaTodo && !c.soloEstado) {
      var tipo = TIPOS_PIZ.indexOf(c.tipo) >= 0 ? c.tipo : "Tarea", titulo = String(c.titulo || "").replace(/^\s+|\s+$/g, "").slice(0, 120);
      if (!dir && tipo !== "Tarea") { return { ok: false, error: "Las misiones y metas las pone Dirección." }; }
      if (titulo.length < 2) { return { ok: false, error: "Escribe el título." }; }
      var asg = String(c.asignado || "").toLowerCase() === "todos" ? "Todos" : normCorreo_(c.asignado);
      if (!asg) { asg = dir ? "Todos" : u.correo; }
      if (asg !== "Todos" && !u.equipo[asg]) { return { ok: false, error: "Esa persona no está activa en el portal." }; }
      if (!dir && asg !== u.correo) { return { ok: false, error: "Solo puedes ponerte tareas a ti. Dirección asigna a otros." }; }
      var lim = c.limite ? fecha_(String(c.limite).slice(0, 10)) : null;
      if (c.limite && !lim) { return { ok: false, error: "Revisa la fecha límite." }; }
      var met = tipo === "Meta" && METRICAS_PIZ.hasOwnProperty(c.metrica || "") ? (c.metrica || "") : "";
      var obj = c.objetivo === "" || c.objetivo === null || c.objetivo === undefined ? null : num_(c.objetivo);
      if (tipo === "Meta" && (!obj || obj <= 0)) { return { ok: false, error: "Pon la cifra de la meta." }; }
      var ptsN = c.puntos === "" || c.puntos === undefined || c.puntos === null ? 0 : num_(c.puntos);
      if (ptsN === null || ptsN < 0 || ptsN > 1000) { return { ok: false, error: "Los puntos van de 0 a 1000." }; }
      pon("Tipo", tipo); pon("Título", titulo); pon("Detalle", String(c.detalle || "").slice(0, 1000)); pon("Asignado", asg);
      pon("Fecha límite", lim || ""); pon("Métrica", met); pon("Periodo", periodoPiz_(c.periodo));
      pon("Objetivo", tipo === "Meta" ? obj : ""); pon("Puntos", !dir ? "" : Math.round(ptsN));   // los puntos (también de las metas) los pone Dirección
    }
    if (c.avance !== undefined && c.avance !== null && c.avance !== "" && String(lee("Tipo")) === "Meta" && !String(lee("Métrica"))) {
      if (!dir && antesAsg !== u.correo) { return { ok: false, error: "El avance de esta meta lo pone Dirección." }; }
      var av = num_(c.avance);
      if (av === null || av < 0) { return { ok: false, error: "Revisa el avance." }; }
      pon("Avance", av);
    }
    pon("Estado", estado);
    if (estado === "Hecho" && antesEst !== "Hecho") {
      // Si es de todo el equipo, se pregunta quién la realizó: Dirección elige a cualquiera o a todo el equipo; los demás, a sí mismos o a todo el equipo.
      var asgAhora = /^todos$/i.test(String(lee("Asignado"))) || !String(lee("Asignado")) ? "Todos" : normCorreo_(lee("Asignado")), quien = u.correo;
      if (asgAhora === "Todos" && c.hechoPor) {
        quien = /^todos$/i.test(String(c.hechoPor)) ? "Todos" : normCorreo_(c.hechoPor);
        if (quien !== "Todos" && !u.equipo[quien]) { return { ok: false, error: "Esa persona no está activa en el portal." }; }
        if (!dir && quien !== "Todos" && quien !== u.correo) { return { ok: false, error: "Solo puedes poner que la hiciste tú o todo el equipo." }; }
      }
      pon("Completado por", quien); pon("Completado", new Date()); pon("Marcado por", u.correo);
    }
    if (estado !== "Hecho") { pon("Completado por", ""); pon("Completado", ""); pon("Marcado por", ""); }
    var id = fila ? String(lee("ID")) : "Z-" + new Date().getTime() + "-" + Math.floor(Math.random() * 1000);
    pon("ID", id);
    if (!fila) { pon("Creado por", u.correo); }
    pon("Actualizado por", u.nombre || u.correo); pon("Actualizado", new Date());
    if (fila) { sh.getRange(fila, 1, 1, n).setValues([row]); } else { sh.appendRow(row); }
    // Aviso a quien le toca: a la persona asignada, o a todo el equipo si es para todos. Solo al crearla o al cambiar a quién le toca.
    var asgFin = /^todos$/i.test(String(lee("Asignado"))) || !String(lee("Asignado")) ? "Todos" : normCorreo_(lee("Asignado"));
    if (!fila || asgFin !== antesAsg) {
      var tp = String(lee("Tipo") || "Tarea"), nomT = tp === "Meta" ? "meta" : tp === "Misión" ? "misión" : "tarea";
      var cuerpoT = String(lee("Título")) + (num_(lee("Puntos")) ? " · " + num_(lee("Puntos")) + " puntos" : "");
      var tTodos = (nomT === "tarea" ? "Nueva tarea" : "Nueva " + nomT) + " para todo el equipo";
      var anT = ancla_("pizarron", "z", id);
      if (asgFin === "Todos") { avisoYo_(u, tTodos, cuerpoT, anT, avisar_(Object.keys(u.equipo || {}), u, tTodos, cuerpoT, anT)); }
      else { avisoYo_(u, asgFin === u.correo ? (nomT === "tarea" ? "Nueva tarea" : "Nueva " + nomT) + " a tu nombre" : (nomT === "tarea" ? "Tarea asignada" : nomT === "misión" ? "Misión asignada" : "Meta asignada"), cuerpoT, anT, avisar_([asgFin], u, "Te asignaron una " + nomT, cuerpoT, anT)); }
    }
    return { ok: true, id: id };
  } finally { lock.releaseLock(); }
}

/** Borra una tarjeta por su ID. Solo Dirección o quien la creó. */
function borrarPizarron_(u, id) {
  id = String(id || "");
  if (!/^Z-\d+/.test(id)) { return { ok: false, error: "Falta la tarjeta." }; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = ss_().getSheetByName(T_PIZ);
    if (!sh) { return { ok: false, error: "Esa tarjeta ya no existe. Recarga el portal." }; }
    var v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), sh.getLastColumn()).getValues(), m = mapa_(v[0]), i;
    for (i = 1; i < v.length; i++) {
      if (String(v[i][m["id"]]) !== id) { continue; }
      if (m["prospecto"] !== undefined && String(v[i][m["prospecto"]])) { return { ok: false, error: "Este pendiente es el próximo paso de un prospecto: bórralo o cámbialo desde el prospecto." }; }
      if (u.rol !== "Dirección" && normCorreo_(v[i][m["creado por"]]) !== u.correo) { return { ok: false, error: "Solo quien la creó o Dirección puede borrarla." }; }
      sh.deleteRow(i + 1);
      return { ok: true };
    }
    return { ok: false, error: "Esa tarjeta ya no existe. Recarga el portal." };
  } finally { lock.releaseLock(); }
}

/* ======================= Clientes ("Ya soy cliente") ======================= */
// Usa la misma pestaña y el mismo formato de código que el script de clientes (h1$sal$hash).

var CLI_ESTATUS = { compra: ["Apartado", "En espera de pago de firma de contrato", "Integrando expediente", "Crédito en trámite", "Crédito aprobado", "Firma de escrituras", "Entregada"],
  renta: ["Apartado", "Firma de contrato", "Entrega de llaves", "En renta", "Renta terminada"] };
var CLI_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function bajaCli_(s) { return String(s || "").trim().toLowerCase().replace(/[áä]/g, "a").replace(/[éë]/g, "e").replace(/[íï]/g, "i").replace(/[óö]/g, "o").replace(/[úü]/g, "u"); }
function tipoColCli_(h) {
  var n = bajaCli_(h);
  if (n.indexOf("codigo de acceso") === 0) { return "codigo"; }
  if (n.indexOf("usuario") === 0) { return "usuario"; }
  if (n.indexOf("fecha") === 0 || n.indexOf("inicio del contrato") === 0 || n.indexOf("fin del contrato") === 0) { return "fecha"; }
  if (/^(precio|monto|enganche|renta mensual|deposito)/.test(n)) { return "dinero"; }
  return "texto";
}
function usuarioCli_(s) {
  s = String(s === null || s === undefined ? "" : s).trim().toLowerCase();
  if (!s) { return ""; }
  if (s.indexOf("@") < 0) { var d = s.replace(/\D/g, ""); return d.length >= 10 ? d.slice(-10) : ""; }
  return s.replace(/\s+/g, "");
}
function shaHex_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
}
function hashCli_(codigo) {
  var sal = Utilities.getUuid().replace(/-/g, "").slice(0, 16), x = sal + ":" + codigo, i;
  for (i = 0; i < 1000; i++) { x = shaHex_(x + ":" + sal); }
  return "h1$" + sal + "$" + x;
}
function codigoCli_() {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid(), Utilities.Charset.UTF_8), c = "", i;
  for (i = 0; i < 10; i++) { c += CLI_ABC.charAt((b[i] & 255) % 32); }
  return c;
}

/** Filas de "Clientes" para el equipo (sin el hash del código). */
function clientesLista_() {
  var t = valores_(T_CLI);
  if (!t.v.length) { return { enc: [], filas: [] }; }
  var enc = [], idx = [], ic = -1, i, j;
  for (j = 0; j < t.v[0].length; j++) {
    var h = String(t.v[0][j] || "").trim();
    if (!h) { continue; }
    var tp = tipoColCli_(h);
    if (tp === "codigo") { ic = j; continue; }
    enc.push({ h: h, t: tp }); idx.push(j);
  }
  var filas = [];
  for (i = 1; i < t.v.length; i++) {
    var f = t.v[i], vals = [], vacio = true;
    for (j = 0; j < idx.length; j++) {
      var x = f[idx[j]];
      if (x instanceof Date) { x = Utilities.formatDate(x, ZONA, "yyyy-MM-dd"); }
      else if (x === null || x === undefined) { x = ""; }
      else if (typeof x === "string" && x.charAt(0) === "'") { x = x.slice(1); }
      if (x !== "") { vacio = false; }
      vals.push(x);
    }
    if (vacio) { continue; }
    filas.push({ fila: i + 1, v: vals, codigo: ic >= 0 && String(f[ic] || "").indexOf("h1$") === 0 });
  }
  return { enc: enc, filas: filas };
}

/** Alta o cambio de un cliente. Solo Dirección y Empleado. */
function cliente_(u, c) {
  if (u.rol === "Asesor") { return { ok: false, error: "Los clientes los registra Dirección u oficina." }; }
  var vals = c.valores || {}, lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(T_CLI);
    if (!sh) { return { ok: false, error: "No encontré la pestaña Clientes." }; }
    var n = sh.getLastColumn(), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), n).getValues(), enc = v[0], col = {}, j, fila = 0;
    for (j = 0; j < enc.length; j++) { if (String(enc[j] || "").trim()) { col[String(enc[j]).trim()] = j; } }
    var cu = -1, cc = -1, ca = -1;
    for (j = 0; j < enc.length; j++) { var tp = tipoColCli_(enc[j]); if (tp === "usuario") { cu = j; } if (tp === "codigo") { cc = j; } if (bajaCli_(enc[j]) === "activo") { ca = j; } }
    if (cu < 0 || cc < 0) { return { ok: false, error: "A la pestaña Clientes le faltan las columnas de usuario o código." }; }
    if (c.fila) {
      fila = parseInt(c.fila, 10);
      if (!(fila >= 2 && fila <= v.length) || usuarioCli_(v[fila - 1][cu]) !== usuarioCli_(c.usuarioAntes)) { return { ok: false, error: "La hoja cambió mientras editabas. Recarga y vuelve a intentarlo." }; }
    }
    var row = fila ? v[fila - 1].slice() : enc.map(function () { return ""; }), k;
    for (k in vals) {
      if (!vals.hasOwnProperty(k) || col[k] === undefined) { continue; }
      var t2 = tipoColCli_(k), x = String(vals[k] === null || vals[k] === undefined ? "" : vals[k]).replace(/^\s+|\s+$/g, "").slice(0, 2000);
      if (t2 === "codigo") { continue; }
      if (t2 === "fecha") { x = x ? fecha_(x) : ""; if (x === null) { return { ok: false, error: "Revisa la fecha de " + k + "." }; } }
      else if (t2 === "dinero") { var nn = num_(x); x = x === "" ? "" : (nn === null ? x : nn); }
      else if (t2 === "usuario") { x = usuarioCli_(x); if (!x) { return { ok: false, error: "El usuario debe ser un teléfono de 10 dígitos o un correo." }; } x = x.indexOf("@") < 0 ? "'" + x : x; }
      row[col[k]] = x;
    }
    var usr = usuarioCli_(row[cu]), op = null, nom = null, est = null;
    for (j = 0; j < enc.length; j++) {
      var b = bajaCli_(enc[j]);
      if (b.indexOf("operacion") === 0) { op = j; } else if (b.indexOf("nombre") === 0) { nom = j; } else if (b.indexOf("estatus") === 0) { est = j; }
    }
    if (!usr) { return { ok: false, error: "Pon el usuario del cliente: teléfono de 10 dígitos o correo." }; }
    if (nom !== null && !String(row[nom] || "").trim()) { return { ok: false, error: "Escribe el nombre del cliente." }; }
    if (op !== null) { row[op] = /renta/i.test(String(row[op])) ? "Renta" : "Compra"; }
    if (!fila && est !== null && !String(row[est] || "").trim()) { return { ok: false, error: "Elige el estatus del trámite." }; }
    if (ca >= 0 && !fila) { row[ca] = "Sí"; }
    if (ca >= 0 && fila && vals.Activo !== undefined) { row[ca] = /^no$/i.test(String(vals.Activo)) ? "No" : "Sí"; }
    var existe = false;
    for (j = 1; j < v.length; j++) { if (j + 1 !== fila && usuarioCli_(v[j][cu]) === usr) { existe = true; break; } }
    var codigo = "";
    if ((!fila && !existe) || c.nuevoCodigo) { codigo = codigoCli_(); row[cc] = hashCli_(codigo); }
    if (fila) { sh.getRange(fila, 1, 1, n).setValues([row]); } else { sh.appendRow(row); }
    return { ok: true, usuario: usr, codigo: codigo, existente: !fila && existe };
  } finally { lock.releaseLock(); }
}

/** Borra un cliente (una sola fila de la pestaña Clientes). Solo Dirección.
 *  Guarda la fila 10 minutos en la caché del script para poder deshacer; el hash nunca sale al portal. */
function borrarCliente_(u, fila, firma) {
  if (u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección borra clientes." }; }
  fila = parseInt(fila, 10); firma = firma || {};
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(T_CLI);
    if (!sh) { return { ok: false, error: "No encontré la pestaña Clientes." }; }
    if (!(fila >= 2 && fila <= sh.getLastRow())) { return { ok: false, error: "Ese cliente ya no existe. Recarga el portal." }; }
    var n = sh.getLastColumn(), enc = sh.getRange(1, 1, 1, n).getValues()[0], f = sh.getRange(fila, 1, 1, n).getValues()[0], cu = -1, cn = -1, j;
    for (j = 0; j < enc.length; j++) {
      if (tipoColCli_(enc[j]) === "usuario" && cu < 0) { cu = j; }
      if (bajaCli_(enc[j]).indexOf("nombre") === 0 && cn < 0) { cn = j; }
    }
    if (cu < 0) { return { ok: false, error: "A la pestaña Clientes le falta la columna de usuario." }; }
    var igual = usuarioCli_(f[cu]) === usuarioCli_(firma.usuario) && (cn < 0 || String(f[cn] || "").trim() === String(firma.nombre || "").trim());
    if (!igual) { return { ok: false, error: "La hoja cambió desde que abriste el portal. Recarga e intenta de nuevo." }; }
    var copia = f.map(function (x) { return x instanceof Date ? { d: x.getTime() } : x; });
    var key = "cliBorrado:" + Utilities.getUuid().replace(/-/g, "");
    try { CacheService.getScriptCache().put(key, JSON.stringify({ fila: fila, n: n, v: copia, por: u.correo }), 600); } catch (e) { key = ""; }
    sh.deleteRow(fila);
    return { ok: true, deshacer: key };
  } finally { lock.releaseLock(); }
}

/** Deshace un borrado reciente: vuelve a poner la fila tal cual estaba (con su código cifrado). Solo Dirección. */
function restaurarCliente_(u, key) {
  if (u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección borra clientes." }; }
  key = String(key || "");
  if (key.indexOf("cliBorrado:") !== 0) { return { ok: false, error: "Ya no se puede deshacer." }; }
  var cache = CacheService.getScriptCache(), s = cache.get(key);
  if (!s) { return { ok: false, error: "Ya pasó mucho tiempo para deshacer. Vuelve a registrar al cliente." }; }
  var o = JSON.parse(s), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = hoja_(T_CLI);
    if (!sh) { return { ok: false, error: "No encontré la pestaña Clientes." }; }
    var enc = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), o.n)).getValues()[0];
    var row = o.v.map(function (x, j) {
      if (x && typeof x === "object" && x.d !== undefined) { return new Date(x.d); }
      if (typeof x === "string" && x !== "" && x.charAt(0) !== "'" && (tipoColCli_(enc[j]) === "usuario" ? x.indexOf("@") < 0 : /^[\d+\-\s().]+$/.test(x))) { return "'" + x; }
      return x;
    });
    var last = sh.getLastRow();
    if (o.fila <= last) { sh.insertRowBefore(o.fila); sh.getRange(o.fila, 1, 1, row.length).setValues([row]); }
    else { sh.appendRow(row); }
    cache.remove(key);
    return { ok: true };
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

/** Un paso de la agenda del sitio (sin datos de la persona): suma 1 en la fila de hoy de la pestaña "Agenda del sitio". */
function paso_(paso) {
  var j = PASOS_AG.map(function (x) { return x[0]; }).indexOf(String(paso || ""));
  if (j < 0) { return { ok: false }; }
  var hoy = Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd"), cache = CacheService.getScriptCache(), k = "p:" + hoy + ":" + j, n = +(cache.get(k) || 0);
  if (n >= MAX_VISTAS_DIA) { return { ok: true }; }
  cache.put(k, String(n + 1), 86400);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) { return { ok: true }; }
  try {
    var sh = hoja_(T_PAS), enc = ENC[T_PAS], last, v, i, fila = -1, desde, nueva, c;
    if (!sh) {
      sh = ss_().insertSheet(T_PAS, ss_().getSheets().length);
      sh.getRange(1, 1, 1, enc.length).setValues([enc]).setFontWeight("bold");
      sh.setFrozenRows(1);
    }
    last = sh.getLastRow(); desde = Math.max(2, last - 5);
    if (last >= 2) {
      v = sh.getRange(desde, 1, last - desde + 1, 1).getValues();
      for (i = v.length - 1; i >= 0; i--) { if (diaHoja_(v[i][0]) === hoy) { fila = desde + i; break; } }
    }
    if (fila < 0) { nueva = enc.map(function (x, q) { return q === 0 ? hoy : (q === j + 1 ? 1 : 0); }); sh.appendRow(nueva); }
    else { c = sh.getRange(fila, j + 2); c.setValue((+c.getValue() || 0) + 1); }
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return { ok: true };
}
function diaHoja_(x) { return x instanceof Date ? Utilities.formatDate(x, ZONA, "yyyy-MM-dd") : String(x).slice(0, 10); }
/** Los pasos de la agenda sumados entre dos fechas. "inicio" es el primer día que se contó (vacío si aún no hay nada). */
function pasosRango_(desde, hasta) {
  var x = valores_(T_PAS), o = { inicio: "" }, i, d;
  PASOS_AG.forEach(function (p) { o[p[0]] = 0; });
  for (i = 1; i < x.v.length; i++) {
    d = diaHoja_(x.v[i][0]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { continue; }
    if (!o.inicio || d < o.inicio) { o.inicio = d; }
    if ((desde && d < desde) || (hasta && d > hasta)) { continue; }
    PASOS_AG.forEach(function (p, q) { o[p[0]] += +x.v[i][q + 1] || 0; });
  }
  return o;
}

function vistas_(dias) { return vistasRango_(Utilities.formatDate(new Date(Date.now() - dias * 86400000), ZONA, "yyyy-MM-dd"), ""); }
/** Fichas y recorridos 3D vistos entre dos fechas (yyyy-MM-dd; vacío = sin límite), con las casas más vistas. */
function vistasRango_(desde, hasta) {
  var x = valores_(T_VIS), por = {}, i, f, d, c, fic = 0, t3 = 0;
  desde = /^\d{4}-\d{2}-\d{2}$/.test(String(desde || "")) ? String(desde) : "";
  hasta = /^\d{4}-\d{2}-\d{2}$/.test(String(hasta || "")) ? String(hasta) : "";
  for (i = 1; i < x.v.length; i++) {
    f = x.v[i]; d = f[0] instanceof Date ? Utilities.formatDate(f[0], ZONA, "yyyy-MM-dd") : String(f[0]).slice(0, 10);
    if ((desde && d < desde) || (hasta && d > hasta)) { continue; }
    c = String(f[1]);
    if (!por[c]) { por[c] = { code: c, fichas: 0, tours: 0 }; }
    por[c].fichas += +f[2] || 0; por[c].tours += +f[3] || 0;
    fic += +f[2] || 0; t3 += +f[3] || 0;
  }
  var lista = Object.keys(por).map(function (k) { return por[k]; });
  lista.sort(function (a, b) { return (b.fichas + b.tours) - (a.fichas + a.tours); });
  return { top: lista.slice(0, 10), fichas: fic, tours: t3, agenda: pasosRango_(desde, hasta) };
}

/* ======================= Inventario (Excel en Drive) ======================= */

function inventario_(sinCache) {
  // Se guarda en caché hasta 6 h, pero cada minuto se revisa si el Excel cambió en Drive
  // (por ejemplo, una casa nueva dada de alta): si cambió, se vuelve a leer.
  var cache = CacheService.getScriptCache(), n = +(cache.get("inv:n") || 0), i, partes = null, file = null;
  if (!sinCache && n) {
    var got = cache.getAll(Array.apply(null, Array(n)).map(function (_, j) { return "inv:" + j; }).concat(["inv:chk", "inv:ver"]));
    partes = [];
    for (i = 0; i < n; i++) { if (!got["inv:" + i]) { partes = null; break; } partes.push(got["inv:" + i]); }
    if (partes && got["inv:chk"]) { return JSON.parse(partes.join("")); }
    if (partes) {
      file = archivoInventario_();
      if (file && String(file.getLastUpdated().getTime()) === got["inv:ver"]) {
        cache.put("inv:chk", "1", 60);
        return JSON.parse(partes.join(""));
      }
    }
  }
  file = file || archivoInventario_();
  if (!file) { return { error: "No encontré " + INVENTARIO_NOMBRE + " en tu Drive.", casas: [] }; }
  var res = leerXlsx_(file.getBlob());
  res.actualizado = Utilities.formatDate(file.getLastUpdated(), ZONA, "dd/MM/yyyy HH:mm");
  var s = JSON.stringify(res), trozos = {}, k = 0;
  for (i = 0; i < s.length; i += 90000) { trozos["inv:" + k] = s.slice(i, i + 90000); k++; }
  trozos["inv:n"] = String(k);
  trozos["inv:ver"] = String(file.getLastUpdated().getTime());
  try { cache.putAll(trozos, 21600); cache.put("inv:chk", "1", 60); } catch (e2) {}
  return res;
}

/** Inventario ya guardado en caché, sin tocar Drive (puede tener hasta unos minutos). null si no hay. */
function inventarioGuardado_() {
  var cache = CacheService.getScriptCache(), n = +(cache.get("inv:n") || 0), i, partes = [];
  if (!n) { return null; }
  var got = cache.getAll(Array.apply(null, Array(n)).map(function (_, j) { return "inv:" + j; }).concat(["inv:chk"]));
  for (i = 0; i < n; i++) { if (!got["inv:" + i]) { return null; } partes.push(got["inv:" + i]); }
  try { var r = JSON.parse(partes.join("")); r.revisar = !got["inv:chk"]; return r; } catch (e) { return null; }
}
/** Sin porcentajes ni comisiones para quien no es Dirección. */
function invPara_(u, inv) {
  if (!inv || u.rol === "Dirección") { return inv; }
  return { casas: (inv.casas || []).map(function (c) { var o = JSON.parse(JSON.stringify(c)); o.pct = null; o.fijo = null; o.comision = null; return o; }), actualizado: inv.actualizado, error: inv.error };
}

function archivoInventario_() {
  try { return DriveApp.getFileById(INVENTARIO_ID); } catch (e) {
    var it = DriveApp.getFilesByName(INVENTARIO_NOMBRE);
    return it.hasNext() ? it.next() : null;
  }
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
      else if (v && v.getText() !== "") { val = t === "str" || t === "b" ? v.getText() : (isNaN(+v.getText()) ? v.getText() : +v.getText()); }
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
      fijo: num_(g(f, "monto fijo comisión")), comision: comisionCasa_(num_(g(f, "comisión estimada")), num_(g(f, "precio (mxn)")), num_(g(f, "% comisión iñaki")), num_(g(f, "monto fijo comisión"))), estatus: String(g(f, "estatus") || ""),
      notas: String(g(f, "notas")), ficha: String(g(f, "ficha para clientes")), descripcion: String(g(f, "descripción para publicar"))
    });
  }
  return { casas: casas };
}

/* ======================= Inventario: alta y cambios desde el portal ======================= */
// Dirección y Empleado dan de alta casas y cambian sus datos; los porcentajes y montos de comisión solo Dirección.
// El Excel del inventario se edita en su lugar (mismo archivo en Drive): se cambian solo las celdas de esa casa y,
// si la casa es nueva, se agrega su fila en su sección (y en "Nuevas alianzas del dia" si es compartida).
// Todo lo demás del archivo (otras pestañas, formatos, filas) queda igual. Drive guarda las versiones anteriores
// y una vez al día se marca la versión de antes de guardar para que no se borre.
// Lo que va al catálogo web (fotos, su orden y los datos públicos) se anota en la pestaña "Catálogo web" de la hoja;
// el sitio lo toma de ahí y lo publica solo (tools/sync_portal.py en GitHub).

var T_WEB = "Catálogo web", T_FCA = "Fotos casas", T_BOR = "Casas borradas";
ENC[T_BOR] = ["Fecha", "Código GR", "Casa", "Borrada por", "Datos del Excel", "Web", "Fotos"];
ENC[T_WEB] = ["ID", "Fecha", "Código GR", "Publicar", "Cambios", "Fotos", "Por"];
ENC[T_FCA] = ["Código GR", "ID de Drive", "Archivo", "Miniatura", "Subida por", "Fecha"];
var MIME_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
// [clave, encabezado del Excel (minúsculas), tipo]: n = número, x = número si es solo número (si no, texto), t = texto
var CAMPOS_INV = [["casa", "casa", "t"], ["zona", "zona", "t"], ["op", "operación", "t"], ["precio", "precio (mxn)", "n"],
  ["rec", "recámaras", "x"], ["banos", "baños", "x"], ["constr", "construcción m²", "x"], ["terr", "terreno m²", "x"],
  ["credito", "crédito", "t"], ["comparte", "quién la comparte", "t"], ["pct", "% comisión iñaki", "n"], ["fijo", "monto fijo comisión", "n"],
  ["estatus", "estatus", "t"], ["notas", "notas", "t"], ["ficha", "ficha para clientes", "t"], ["descripcion", "descripción para publicar", "t"]];
var CAMPOS_WEB = { name: "t", corto: "t", zona: "t", op: "t", precio: "n", precioNota: "t", rec: "t", banos: "n", constr: "n", terr: "n",
  credito: "t", creditos: "l", destacados: "l", status: "t", tipo: "t" };

function puedeInv_(u) { return u.rol === "Dirección" || u.rol === "Empleado"; }

/** Alta o cambio de una casa en el Excel del inventario. c = { code (vacío si es nueva), seccion: "propia"|"compartida", campos: {...} } */
function casa_(u, c) {
  if (!puedeInv_(u)) { return { ok: false, error: "Solo Dirección y oficina dan de alta o cambian casas." }; }
  var code = String(c.code || "").toUpperCase(), nueva = !code, campos = {}, k, i, err = "";
  if (!nueva && !/^GR-\d{3,4}$/.test(code)) { return { ok: false, error: "Código no válido." }; }
  for (i = 0; i < CAMPOS_INV.length; i++) {
    k = CAMPOS_INV[i][0];
    if (!(c.campos || {}).hasOwnProperty(k)) { continue; }
    if ((k === "pct" || k === "fijo") && u.rol !== "Dirección") { continue; }
    var v = c.campos[k];
    if (CAMPOS_INV[i][2] === "n") {
      v = v === "" || v === null || v === undefined ? "" : num_(v);
      if (v === null || (v !== "" && v < 0)) { err = "Revisa " + CAMPOS_INV[i][1] + "."; break; }
      if (k === "pct" && v !== "" && v > 1) { v = v / 100; }      // 2 -> 2 % (0.02)
    } else {
      v = String(v === null || v === undefined ? "" : v).replace(/\r\n?/g, "\n").replace(/^\s+|\s+$/g, "").slice(0, k === "descripcion" || k === "notas" ? 4000 : 400);
    }
    campos[k] = v;
  }
  if (err) { return { ok: false, error: err }; }
  if (campos.hasOwnProperty("op") && campos.op && ["Venta", "Renta"].indexOf(campos.op) < 0) { return { ok: false, error: "La operación es Venta o Renta." }; }
  if (nueva) {
    if (!campos.casa) { return { ok: false, error: "Escribe el nombre de la casa." }; }
    if (!campos.zona) { return { ok: false, error: "Escribe la zona." }; }
    if (!campos.op) { return { ok: false, error: "Elige venta o renta." }; }
    if (!campos.precio) { return { ok: false, error: "Escribe el precio." }; }
    if (!campos.estatus) { campos.estatus = "Disponible"; }
    if (c.seccion === "compartida" && !campos.comparte) { return { ok: false, error: "Escribe quién la comparte." }; }
  } else if (!Object.keys(campos).length) { return { ok: true, code: code, sinCambios: true }; }
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var file = archivoInventario_();
    if (!file) { return { ok: false, error: "No encontré el Excel del inventario en Drive." }; }
    var intento, res, partes, antes;
    for (intento = 0; intento < 2; intento++) {
      antes = file.getLastUpdated().getTime();
      partes = xlsxAbrir_(file.getBlob());
      var mx = +PropertiesService.getScriptProperties().getProperty("inv:max") || 0;
      res = invEscribir_(partes.txt, { code: code, nueva: nueva, seccion: c.seccion === "compartida" ? "compartida" : "propia", campos: campos, hoy: serialHoy_(), minimo: mx });
      if (res.error) { return { ok: false, error: res.error }; }
      if (archivoInventario_().getLastUpdated().getTime() === antes) { break; }   // nadie lo cambió mientras tanto
      if (intento === 1) { return { ok: false, error: "El Excel se está cambiando en este momento. Intenta de nuevo en un minuto." }; }
    }
    var blob = xlsxCerrar_(partes, res.cambiadas);
    respaldoInventario_(file.getId());
    subirInventario_(file.getId(), blob);
    if (nueva) { PropertiesService.getScriptProperties().setProperty("inv:max", String(+res.code.replace(/\D/g, ""))); }
    var leido = leerXlsx_(blob);
    var ok = (leido.casas || []).filter(function (x) { return x.code === res.code; })[0];
    if (!ok) { return { ok: false, error: "Guardé el Excel pero no encontré la casa al revisarlo. Ábrelo en Drive para revisar." }; }
    leido.actualizado = Utilities.formatDate(new Date(), ZONA, "dd/MM/yyyy HH:mm");
    var cache = CacheService.getScriptCache(); cache.remove("inv:n"); cache.remove("inv:chk");
    return { ok: true, code: res.code, nueva: nueva, inventario: invPara_(u, leido) };
  } finally { lock.releaseLock(); }
}

function serialHoy_() {
  var s = Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd").split("-");
  return Math.round((Date.UTC(+s[0], +s[1] - 1, +s[2]) - Date.UTC(1899, 11, 30)) / 86400000);
}

/** Partes del .xlsx: texto de los XML (para editarlos) y los archivos tal cual (para volver a armarlo sin tocarlos). */
function xlsxAbrir_(blob) {
  blob.setContentType("application/zip");
  var out = { orden: [], blobs: {}, txt: {} };
  Utilities.unzip(blob).forEach(function (b) {
    var n = b.getName(); out.orden.push(n); out.blobs[n] = b;
    if (/\.(xml|rels)$/i.test(n)) { out.txt[n] = b.getDataAsString("UTF-8"); }
  });
  return out;
}
/** Vuelve a armar el .xlsx: los XML cambiados se escriben en ASCII (acentos y emojis como &#...;), los demás van igual. */
function xlsxCerrar_(partes, cambiadas) {
  var blobs = [];
  partes.orden.forEach(function (n) {
    if (cambiadas.hasOwnProperty(n)) {
      if (cambiadas[n] === null) { return; }       // parte quitada (calcChain)
      var s = cambiadas[n].replace(/[^\x00-\x7f]/g, function (ch, i, all) {
        var cp = all.codePointAt(i);
        if (cp >= 0xdc00 && cp <= 0xdfff) { return ""; }     // segunda mitad de un emoji: ya se escribió con la primera
        return "&#" + cp + ";";
      });
      blobs.push(Utilities.newBlob(s, "application/xml", n));
    } else { blobs.push(partes.blobs[n]); }
  });
  var z = Utilities.zip(blobs, INVENTARIO_NOMBRE);
  z.setContentType(MIME_XLSX);
  return z;
}
function subirInventario_(id, blob) {
  // Primero con el servicio avanzado Drive (Servicios → Drive API); si no está, con la API directa.
  if (typeof Drive !== "undefined" && Drive.Files && Drive.Files.update) {
    blob.setContentType(MIME_XLSX);
    Drive.Files.update({}, id, blob, { supportsAllDrives: true });
    return;
  }
  var r = UrlFetchApp.fetch("https://www.googleapis.com/upload/drive/v3/files/" + id + "?uploadType=media&supportsAllDrives=true", {
    method: "patch", contentType: MIME_XLSX, payload: blob.getBytes(), muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() } });
  if (r.getResponseCode() >= 300) { throw new Error("Drive no aceptó el Excel: " + r.getResponseCode() + " " + r.getContentText().slice(0, 300)); }
}
/** Una vez al día, la versión de antes de guardar queda marcada para que Drive no la borre (respaldo). */
function respaldoInventario_(id, siempre) {
  try {
    var p = PropertiesService.getScriptProperties(), hoy = Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd");
    if (!siempre && p.getProperty("inv:respaldo") === hoy) { return; }
    if (typeof Drive !== "undefined" && Drive.Files && Drive.Revisions) {
      var g = Drive.Files.get(id, { fields: "headRevisionId", supportsAllDrives: true });
      if (g && g.headRevisionId) { Drive.Revisions.update({ keepForever: true }, id, g.headRevisionId); p.setProperty("inv:respaldo", hoy); }
      return;
    }
    var h = { Authorization: "Bearer " + ScriptApp.getOAuthToken() };
    var f = JSON.parse(UrlFetchApp.fetch("https://www.googleapis.com/drive/v3/files/" + id + "?fields=headRevisionId&supportsAllDrives=true", { headers: h, muteHttpExceptions: true }).getContentText());
    if (!f.headRevisionId) { return; }
    var r = UrlFetchApp.fetch("https://www.googleapis.com/drive/v3/files/" + id + "/revisions/" + f.headRevisionId, {
      method: "patch", contentType: "application/json", payload: JSON.stringify({ keepForever: true }), headers: h, muteHttpExceptions: true });
    if (r.getResponseCode() < 300) { p.setProperty("inv:respaldo", hoy); }
  } catch (e) { console.error(e); }
}

/* ---- edición del XML del Excel (solo texto; se cambian únicamente las celdas de la casa) ---- */

function xmlEsc_(s) { return String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f￾￿]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function xmlDes_(s) {
  return String(s).replace(/&#x([0-9a-f]+);/gi, function (_, h) { return String.fromCodePoint(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (_, d) { return String.fromCodePoint(+d); })
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
function colNum_(l) { var n = 0, i; for (i = 0; i < l.length; i++) { n = n * 26 + (l.charCodeAt(i) - 64); } return n; }
function colLetra_(n) { var s = ""; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function attr_(tag, n) { var m = tag.match(new RegExp("\\s" + n + '="([^"]*)"')); return m ? m[1] : null; }

/** Ruta del XML de una pestaña por su nombre. */
function rutaHoja_(txt, re) {
  var wb = txt["xl/workbook.xml"], rels = txt["xl/_rels/workbook.xml.rels"] || "", m, rid = null, primera = null, re2 = /<sheet\b[^>]*>/g;
  while ((m = re2.exec(wb))) {
    var nombre = xmlDes_(attr_(m[0], "name") || ""), id = attr_(m[0], "r:id");
    if (!primera) { primera = id; }
    if (re.test(nombre)) { rid = id; break; }
  }
  if (!rid) { return null; }
  var r = new RegExp('<Relationship\\b[^>]*Id="' + rid + '"[^>]*>'), t = (rels.match(r) || [""])[0], tg = attr_(t, "Target");
  if (!tg) { return null; }
  return tg.charAt(0) === "/" ? tg.slice(1) : "xl/" + tg.replace(/^\.\//, "");
}
function compartidos_(txt) {
  var s = txt["xl/sharedStrings.xml"], out = [], m, re = /<si>([\s\S]*?)<\/si>|<si\/>/g;
  if (!s) { return out; }
  while ((m = re.exec(s))) { out.push(textoNodos_(m[1] || "")); }
  return out;
}
function textoNodos_(x) { var t = "", m, re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g; while ((m = re.exec(x))) { t += xmlDes_(m[1]); } return t; }

/** Hoja partida en filas: { antes, filas: [{r, xml}], despues } */
function partirHoja_(xml) {
  var a = xml.indexOf("<sheetData"), b = xml.indexOf("</sheetData>"), filas = [], m, re = /<row\b[^>]*?(?:\/>|>[\s\S]*?<\/row>)/g;
  if (a < 0) { return null; }
  if (b < 0) { // <sheetData/>
    var fin = xml.indexOf(">", a) + 1;
    return { antes: xml.slice(0, a) + "<sheetData>", filas: [], despues: "</sheetData>" + xml.slice(fin) };
  }
  var ini = xml.indexOf(">", a) + 1, cuerpo = xml.slice(ini, b);
  while ((m = re.exec(cuerpo))) { filas.push({ r: +attr_(m[0].match(/^<row\b[^>]*>/)[0], "r"), xml: m[0] }); }
  return { antes: xml.slice(0, ini), filas: filas, despues: xml.slice(b) };
}
function unirHoja_(h) { return h.antes + h.filas.map(function (f) { return f.xml; }).join("") + h.despues; }
function celdas_(rowXml) {
  var out = [], m, re = /<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g, cuerpo = rowXml.replace(/^<row\b[^>]*>/, "");
  while ((m = re.exec(cuerpo))) { var tag = m[0].match(/^<c\b[^>]*>/)[0], ref = attr_(tag, "r") || ""; out.push({ col: colNum_(ref.replace(/\d+/g, "")), xml: m[0], tag: tag }); }
  return out;
}
function valorCelda_(c, sst) {
  var t = attr_(c.tag, "t") || "", v = (c.xml.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
  if (t === "inlineStr") { return textoNodos_((c.xml.match(/<is>([\s\S]*?)<\/is>/) || [])[1] || ""); }
  if (v === undefined || v === "") { return ""; }
  if (t === "s") { return sst[+v] || ""; }
  if (t === "str" || t === "e") { return xmlDes_(v); }
  return isNaN(+v) ? xmlDes_(v) : +v;
}
function valoresFila_(f, sst) { var o = {}; celdas_(f.xml).forEach(function (c) { o[c.col] = valorCelda_(c, sst); }); return o; }
function filaVacia_(f, sst) { var v = valoresFila_(f, sst), k; for (k in v) { if (v.hasOwnProperty(k) && v[k] !== "") { return false; } } return true; }
function norm_(s) { return String(s || "").replace(/^\s+|\s+$/g, "").toLowerCase(); }

/** Celda nueva: texto (inline), número o vacía, con el estilo s que ya tenía. */
function celdaXml_(ref, s, v, tipo) {
  var st = s !== null && s !== undefined ? ' s="' + s + '"' : "";
  if (v === "" || v === null || v === undefined) { return '<c r="' + ref + '"' + st + "/>"; }
  var esNum = typeof v === "number" || (tipo === "x" && /^\d+(\.\d+)?$/.test(String(v)));
  if (tipo === "n" || esNum) { return '<c r="' + ref + '"' + st + ' t="n"><v>' + (+v) + "</v></c>"; }
  return '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + xmlEsc_(v) + "</t></is></c>";
}
/** Pone (o cambia) celdas en una fila, en orden de columna. cambios = { col: xmlDeCelda } */
function ponerCeldas_(rowXml, cambios) {
  var cab = rowXml.match(/^<row\b[^>]*?(\/?)>/), cs = celdas_(rowXml), col, hechas = {};
  var cuerpo = cs.map(function (c) { if (cambios.hasOwnProperty(c.col)) { hechas[c.col] = 1; return cambios[c.col]; } return c.xml; });
  var cols = cs.map(function (c) { return c.col; });
  for (col in cambios) {
    if (!cambios.hasOwnProperty(col) || hechas[col]) { continue; }
    var n = +col, j = 0;
    while (j < cols.length && cols[j] < n) { j++; }
    cols.splice(j, 0, n); cuerpo.splice(j, 0, cambios[col]);
  }
  var apertura = cab[1] ? cab[0].replace(/\s*\/>$/, ">") : cab[0];
  return apertura + cuerpo.join("") + "</row>";
}
/** Mueve una referencia (A5, $B$7, A5:R1000) si su fila es >= desde. */
function moverRef_(ref, desde, n) {
  return String(ref).replace(/(\$?[A-Z]{1,3})(\$?)(\d+)/g, function (all, c, d, r) { return +r >= desde ? c + d + (+r + n) : all; });
}
/** Mueve las referencias de una fórmula de esta hoja (no toca textos entre comillas ni otras hojas). */
function moverFormula_(f, desde, n) {
  return String(f).split('"').map(function (seg, i) {
    if (i % 2) { return seg; }
    return seg.replace(/((?:'[^']+'|[A-Za-z_][\w.]*)!)?(\$?[A-Z]{1,3}\$?)(\d+)(?![\w(])/g, function (all, hoja, c, r, pos, todo) {
      var prev = pos > 0 ? todo.charAt(pos - 1) : "";
      if (/[A-Za-z0-9_.$]/.test(prev)) { return all; }
      if (hoja && !/inventario/i.test(hoja)) { return all; }
      return +r >= desde ? (hoja || "") + c + (+r + n) : all;
    });
  }).join('"');
}
/** Recorre n filas hacia abajo todo lo que está desde la fila "desde" (filas, celdas, fórmulas y rangos de la hoja). */
function bajarFilas_(h, desde, n) {
  h.filas.forEach(function (f) {
    if (f.r < desde) { return; }
    f.r += n;
    f.xml = f.xml.replace(/^<row\b[^>]*>/, function (t) { return t.replace(/\sr="\d+"/, ' r="' + f.r + '"'); })
      .replace(/(<c\b[^>]*\sr=")([A-Z]+)(\d+)"/g, function (all, a, c, r) { return a + c + (+r >= desde ? +r + n : r) + '"'; })
      .replace(/(<f\b[^>]*>)([\s\S]*?)(<\/f>)/g, function (all, a, x, b) { return a.replace(/\sref="([^"]*)"/, function (q, rr) { return ' ref="' + moverRef_(rr, desde, n) + '"'; }) + xmlEsc_(moverFormula_(xmlDes_(x), desde, n)).replace(/&quot;/g, '"') + b; })
      .replace(/(<f\b[^>]*\sref=")([^"]*)("[^>]*\/>)/g, function (all, a, rr, b) { return a + moverRef_(rr, desde, n) + b; });
  });
  // fórmulas compartidas que empiezan arriba y siguen abajo
  h.filas.forEach(function (f) {
    if (f.r >= desde) { return; }
    f.xml = f.xml.replace(/(<f\b[^>]*\sref=")([^"]*)(")/g, function (all, a, rr, b) { return a + moverRef_(rr, desde, n) + b; });
  });
  function rangos(s) {
    return s.replace(/\s(ref|sqref|activeCell|topLeftCell)="([^"]*)"/g, function (all, k, v) { return " " + k + '="' + moverRef_(v, desde, n) + '"'; })
      .replace(/(<formula>)([\s\S]*?)(<\/formula>)/g, function (all, a, x, b) { return a + xmlEsc_(moverFormula_(xmlDes_(x), desde, n)).replace(/&quot;/g, '"') + b; });
  }
  h.antes = rangos(h.antes); h.despues = rangos(h.despues);
}
function insertarFila_(h, fila) {
  var j = 0;
  while (j < h.filas.length && h.filas[j].r < fila.r) { j++; }
  if (j < h.filas.length && h.filas[j].r === fila.r) { h.filas[j] = fila; } else { h.filas.splice(j, 0, fila); }
}
/** Fila nueva con el formato de otra (mismas columnas y estilos), con los valores dados por columna. */
function filaComo_(tpl, r, valores, tipos) {
  var cab = tpl.xml.match(/^<row\b[^>]*?\/?>/)[0].replace(/\s*\/>$/, ">").replace(/\sr="\d+"/, ' r="' + r + '"');
  var cs = celdas_(tpl.xml), hechas = {}, partes = [];
  cs.forEach(function (c) {
    var ref = colLetra_(c.col) + r, s = attr_(c.tag, "s"), f = c.xml.match(/<f\b[^>]*>([\s\S]*?)<\/f>/);
    hechas[c.col] = 1;
    if (valores.hasOwnProperty(c.col)) { partes.push(celdaXml_(ref, s, valores[c.col], tipos[c.col])); return; }
    if (f && !/\st="shared"/.test(c.xml.match(/<f\b[^>]*>/)[0])) {
      var nf = xmlDes_(f[1]).split('"').map(function (seg, i) { return i % 2 ? seg : seg.replace(/(\$?[A-Z]{1,3})(\$?)(\d+)(?![\w(])/g, function (all, cc, d, rr) { return +rr === tpl.r ? cc + d + r : all; }); }).join('"');
      partes.push('<c r="' + ref + '"' + (s !== null ? ' s="' + s + '"' : "") + "><f>" + xmlEsc_(nf).replace(/&quot;/g, '"') + "</f><v></v></c>");
      return;
    }
    partes.push('<c r="' + ref + '"' + (s !== null ? ' s="' + s + '"' : "") + "/>");
  });
  Object.keys(valores).forEach(function (col) { if (!hechas[col] && valores[col] !== "") { partes.push(celdaXml_(colLetra_(+col) + r, null, valores[col], tipos[col])); } });
  partes.sort(function (a, b) { return colNum_(a.match(/r="([A-Z]+)/)[1]) - colNum_(b.match(/r="([A-Z]+)/)[1]); });
  return { r: r, xml: cab + partes.join("") + "</row>" };
}
/** Quita el resultado guardado de las fórmulas de una fila cambiada (se vuelve a calcular al abrir el Excel). */
function sinValorFormulas_(rowXml) {
  return rowXml.replace(/(<c\b[^>]*>)(<f\b[^>]*(?:\/>|>[\s\S]*?<\/f>))<v>[\s\S]*?<\/v>/g, "$1$2<v></v>");
}
/** Que Excel recalcule todo al abrir el archivo (las fórmulas de las filas cambiadas no traen resultado). */
function recalcular_(txt, cambiadas) {
  var wb = cambiadas["xl/workbook.xml"] || txt["xl/workbook.xml"], nuevo;
  if (/<calcPr\b[^>]*fullCalcOnLoad="1"/.test(wb)) { return; }
  if (/<calcPr\b/.test(wb)) { nuevo = wb.replace(/<calcPr\b([^>]*?)(\/?)>/, function (all, a, c) { return "<calcPr" + a.replace(/\sfullCalcOnLoad="[^"]*"/, "") + ' fullCalcOnLoad="1"' + c + ">"; }); }
  else { nuevo = wb.replace(/(<\/sheets>(?:\s*<definedNames>[\s\S]*?<\/definedNames>)?)/, '$1<calcPr fullCalcOnLoad="1"/>'); }
  if (nuevo !== wb) { cambiadas["xl/workbook.xml"] = nuevo; }
}
function dimension_(h) {
  var ult = h.filas.length ? h.filas[h.filas.length - 1].r : 1;
  h.antes = h.antes.replace(/(<dimension\s+ref="[A-Z]+\d+:[A-Z]+)(\d+)(")/, function (all, a, r, b) { return +r < ult ? a + ult + b : all; });
}

/** Aplica la casa en el XML. op = { code, nueva, seccion, campos, hoy, minimo }. Devuelve { code, cambiadas } o { error }. */
function invEscribir_(txt, op) {
  var ruta = rutaHoja_(txt, /inventario/i);
  if (!ruta || !txt[ruta]) { return { error: "No encontré la pestaña Inventario en el Excel." }; }
  var sst = compartidos_(txt), h = partirHoja_(txt[ruta]), i, j;
  if (!h) { return { error: "No pude leer la pestaña Inventario." }; }
  var enc = -1, cols = {};
  for (i = 0; i < h.filas.length && i < 30 && enc < 0; i++) {
    var v = valoresFila_(h.filas[i], sst), k;
    for (k in v) { if (v.hasOwnProperty(k) && norm_(v[k]) === "código") { enc = i; } }
    if (enc >= 0) { for (k in v) { if (v.hasOwnProperty(k) && v[k] !== "") { cols[norm_(v[k])] = +k; } } }
  }
  if (enc < 0 || !cols["código"]) { return { error: "No encontré la fila de encabezados (Código, Casa…) del inventario." }; }
  var cCod = cols["código"], cCasa = cols["casa"], tipos = {}, valores = {};
  CAMPOS_INV.forEach(function (x) { if (cols[x[1]] && op.campos.hasOwnProperty(x[0])) { valores[cols[x[1]]] = op.campos[x[0]]; tipos[cols[x[1]]] = x[2]; } });
  var cambiadas = {}, code = op.code;
  // filas de casas (código GR) y encabezados de sección
  var casas = [], secComp = -1;
  for (i = enc + 1; i < h.filas.length; i++) {
    var vv = valoresFila_(h.filas[i], sst), cod = String(vv[cCod] || "");
    if (/^GR-\d+/i.test(cod)) { casas.push({ i: i, r: h.filas[i].r, code: cod.toUpperCase() }); }
    else if (secComp < 0 && /compartidas/i.test(String(vv[cCasa] || "") + String(vv[cCod] || ""))) { secComp = h.filas[i].r; }
  }
  if (!op.nueva) {
    var esta = casas.filter(function (x) { return x.code === code; })[0];
    if (!esta) { return { error: "No encontré " + code + " en el inventario." }; }
    var f = h.filas[esta.i], ant = valoresFila_(f, sst), cs = celdas_(f.xml), est = {}, cam = {}, estiloB = null;
    cs.forEach(function (c) { est[c.col] = attr_(c.tag, "s"); if (c.col === cCasa) { estiloB = attr_(c.tag, "s"); } });
    for (j in valores) {
      if (!valores.hasOwnProperty(j)) { continue; }
      var a = ant[j] === undefined ? "" : ant[j], b = valores[j];
      if (String(a) === String(b) || (a !== "" && b !== "" && !isNaN(+a) && !isNaN(+b) && +a === +b)) { continue; }
      cam[j] = celdaXml_(colLetra_(+j) + f.r, est.hasOwnProperty(j) ? est[j] : estiloB, b, tipos[j]);
    }
    if (!Object.keys(cam).length) { return { code: code, cambiadas: {} }; }
    f.xml = sinValorFormulas_(ponerCeldas_(f.xml, cam));
    cambiadas[ruta] = unirHoja_(h);
    recalcular_(txt, cambiadas);
    return { code: code, cambiadas: cambiadas };
  }
  // casa nueva: código = el número más alto de todo el archivo + 1 (nunca se reusa)
  var mx = op.minimo || 0;
  Object.keys(txt).forEach(function (n) {
    if (!/^xl\/(worksheets\/[^/]+|sharedStrings)\.xml$/.test(n)) { return; }
    var m2, re = /GR-(\d{3})(?!\d)/g;
    while ((m2 = re.exec(txt[n]))) { if (+m2[1] > mx) { mx = +m2[1]; } }
  });
  code = "GR-" + ("00" + (mx + 1)).slice(-Math.max(3, String(mx + 1).length));
  valores[cCod] = code; tipos[cCod] = "t";
  var propias = casas.filter(function (x) { return secComp < 0 || x.r < secComp; }), comp = casas.filter(function (x) { return secComp >= 0 && x.r > secComp; });
  var tpl, pos;
  if (op.seccion === "compartida" && comp.length) { tpl = h.filas[comp[comp.length - 1].i]; pos = tpl.r + 1; }
  else if (op.seccion === "compartida" && casas.length) { tpl = h.filas[casas[casas.length - 1].i]; pos = tpl.r + 1; }
  else if (propias.length) { tpl = h.filas[propias[propias.length - 1].i]; pos = tpl.r + 1; }
  else if (casas.length) { tpl = h.filas[casas[0].i]; pos = tpl.r; }
  else { return { error: "El inventario no tiene casas para copiar el formato." }; }
  var siguiente = h.filas.filter(function (x) { return x.r === pos; })[0];
  if (!(siguiente && filaVacia_(siguiente, sst))) {
    // hay que abrir un renglón: solo si la hoja no tiene tablas ni dibujos que se descuadren
    if (/<tableParts|<drawing\b|<legacyDrawing/.test(h.despues)) { return { error: "La pestaña Inventario tiene tablas o dibujos; no la moví. Agrega la casa desde el Excel." }; }
    var otras = false;
    Object.keys(txt).forEach(function (n) { if (n !== ruta && /^xl\/worksheets\/[^/]+\.xml$/.test(n) && /<f\b[^>]*>[^<]*inventario[^<]*!/i.test(txt[n])) { otras = true; } });
    if (/<definedName\b[^>]*>[^<]*inventario[^<]*!/i.test(txt["xl/workbook.xml"])) { otras = true; }
    if (otras) { return { error: "Otras pestañas apuntan a filas del inventario; no lo moví. Agrega la casa desde el Excel." }; }
    bajarFilas_(h, pos, 1);
    if (txt["xl/calcChain.xml"]) {
      cambiadas["xl/calcChain.xml"] = null;
      cambiadas["xl/_rels/workbook.xml.rels"] = txt["xl/_rels/workbook.xml.rels"].replace(/<Relationship\b[^>]*calcChain[^>]*\/>/g, "");
      cambiadas["[Content_Types].xml"] = txt["[Content_Types].xml"].replace(/<Override\b[^>]*calcChain[^>]*\/>/g, "");
    }
  }
  insertarFila_(h, filaComo_(tpl, pos, valores, tipos));
  dimension_(h);
  cambiadas[ruta] = unirHoja_(h);
  if (op.seccion === "compartida") {
    var al = alianzaNueva_(txt, sst, code, op);
    if (al.error) { return al; }
    if (al.ruta) { cambiadas[al.ruta] = al.xml; }
  }
  recalcular_(txt, cambiadas);
  return { code: code, cambiadas: cambiadas };
}

/** Agrega la casa compartida al final de "Nuevas alianzas del dia" con el formato de la última fila. */
function alianzaNueva_(txt, sst, code, op) {
  var ruta = rutaHoja_(txt, /alianzas/i);
  if (!ruta || !txt[ruta]) { return {}; }
  var h = partirHoja_(txt[ruta]), enc = -1, cols = {}, i, k;
  for (i = 0; i < h.filas.length && i < 30 && enc < 0; i++) {
    var v = valoresFila_(h.filas[i], sst);
    for (k in v) { if (v.hasOwnProperty(k) && norm_(v[k]) === "fecha") { enc = i; } }
    if (enc >= 0) { for (k in v) { if (v.hasOwnProperty(k) && v[k] !== "") { cols[norm_(v[k])] = +k; } } }
  }
  if (enc < 0) { return {}; }
  var ult = -1;
  for (i = enc + 1; i < h.filas.length; i++) { if (!filaVacia_(h.filas[i], sst)) { ult = i; } }
  var tpl = ult >= 0 ? h.filas[ult] : h.filas[enc], r = tpl.r + 1, c = op.campos, val = {}, tipos = {};
  function pon(nombre, x, t) { if (cols[nombre]) { val[cols[nombre]] = x === undefined ? "" : x; tipos[cols[nombre]] = t; } }
  pon("fecha", op.hoy, "n"); pon("asesor / inmobiliaria", c.comparte, "t"); pon("casa", (c.casa || "") + " (" + code + ")", "t");
  pon("zona", c.zona, "t"); pon("precio (mxn)", c.precio, "n"); pon("recámaras", c.rec, "x"); pon("baños", c.banos, "x");
  pon("construcción m²", c.constr, "x"); pon("terreno m²", c.terr, "x"); pon("crédito", c.credito, "t"); pon("% comisión iñaki", c.pct, "n");
  pon("canal", "Portal GR GROUP", "t"); pon("pendientes / notas", c.notas, "t");
  var siguiente = h.filas.filter(function (x) { return x.r === r; })[0];
  if (siguiente && !filaVacia_(siguiente, sst)) { return { error: "No pude agregarla a Nuevas alianzas del día." }; }
  insertarFila_(h, filaComo_(tpl, r, val, tipos));
  dimension_(h);
  return { ruta: ruta, xml: unirHoja_(h) };
}

/* ---- fotos de las casas (Drive: carpeta "fotos casas" junto al Excel) ---- */

function carpetaFotos_(code, crear) {
  var file = archivoInventario_(), padres = file.getParents(), base = padres.hasNext() ? padres.next() : DriveApp.getRootFolder();
  var it = base.getFoldersByName("fotos casas"), fc = it.hasNext() ? it.next() : (crear ? base.createFolder("fotos casas") : null);
  if (!fc) { return null; }
  var it2 = fc.getFolders();   // las carpetas se llaman "GR-045" o "GR-045 Real Solare Cantabria"
  while (it2.hasNext()) { var d = it2.next(), nm = d.getName(); if (nm === code || nm.indexOf(code + " ") === 0) { return d; } }
  return crear ? fc.createFolder(code) : null;
}
/** Sube una foto (JPEG ya achicado en el teléfono) a fotos casas/GR-xxx como 01.jpg, 02.jpg… */
function fotoCasa_(u, c) {
  if (!puedeInv_(u)) { return { ok: false, error: "Solo Dirección y oficina suben fotos de casas." }; }
  var code = String(c.code || "").toUpperCase(), data = String(c.data || "").replace(/^data:image\/\w+;base64,/, ""), mini = String(c.mini || "");
  if (!/^GR-\d{3,4}$/.test(code)) { return { ok: false, error: "Código no válido." }; }
  if (!data || data.length > 8000000) { return { ok: false, error: "La foto está vacía o es muy grande." }; }
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(mini) || mini.length > 40000) { mini = ""; }
  // Para subir varias fotos a la vez: lo que ya se revisó de esta casa (que exista, su carpeta y su último número)
  // se recuerda unos minutos, y dentro del candado solo se aparta el nombre; la foto se guarda fuera del candado.
  var cache = CacheService.getScriptCache();
  if (!cache.get("fcok:" + code)) {
    var inv = inventario_(false);
    if (!(inv.casas || []).some(function (x) { return x.code === code; })) {
      inv = inventario_(true);
      if (!(inv.casas || []).some(function (x) { return x.code === code; })) { return { ok: false, error: code + " no está en el inventario." }; }
    }
    cache.put("fcok:" + code, "1", 1800);
  }
  var bytes;
  try { bytes = Utilities.base64Decode(data); } catch (e) { return { ok: false, error: "La foto no se pudo leer." }; }
  var dir = null, nombre, lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var did = cache.get("fcd:" + code);
    if (did) { try { dir = DriveApp.getFolderById(did); if (dir.isTrashed()) { dir = null; } } catch (e1) { dir = null; } }
    if (!dir) { dir = carpetaFotos_(code, true); cache.put("fcd:" + code, dir.getId(), 21600); cache.remove("fcn:" + code); }
    var n = cache.get("fcn:" + code);
    if (n === null) {
      n = 0; var it = dir.getFiles();
      while (it.hasNext()) { var nm = it.next().getName(), mm = nm.match(/^(\d+)\./); if (mm && +mm[1] > n) { n = +mm[1]; } }
    }
    n = +n + 1; cache.put("fcn:" + code, String(n), 21600);
    nombre = ("0" + n).slice(-Math.max(2, String(n).length)) + ".jpg";
  } finally { lock.releaseLock(); }
  var f = dir.createFile(Utilities.newBlob(bytes, "image/jpeg", nombre));
  hojaCrear_(T_FCA).appendRow([code, f.getId(), nombre, mini, u.correo, new Date()]);
  return { ok: true, id: f.getId(), archivo: nombre, mini: mini };
}
/** Fotos que hay en Drive (fotos casas/GR-xxx) de una casa, para descargarlas en zip desde el inventario. */
function fotosCarpeta_(u, code) {
  code = String(code || "").toUpperCase();
  if (!/^GR-\d{3,4}$/.test(code)) { return { ok: false, error: "Código no válido." }; }
  var dir = carpetaFotos_(code, false), out = [];
  if (!dir) { return { ok: true, fotos: [] }; }
  var it = dir.getFiles();
  while (it.hasNext()) { var f = it.next(); if (/^image\//.test(f.getMimeType())) { out.push({ id: f.getId(), nombre: f.getName(), tam: f.getSize() }); } }
  out.sort(function (a, b) { return a.nombre.localeCompare(b.nombre, "es", { numeric: true }); });
  return { ok: true, fotos: out.slice(0, 80) };
}
/** Una foto del inventario (solo de las carpetas de fotos casas), en base64 para armar el zip. */
function fotoBytes_(u, id) {
  id = String(id || "");
  if (!/^[\w-]{10,}$/.test(id)) { return { ok: false, error: "Foto no válida." }; }
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { ok: false, error: "No encontré la foto." }; }
  var bien = false, ps = f.getParents();
  while (ps.hasNext()) {
    var d = ps.next(); if (!/^GR-\d{3,4}( |$)/.test(d.getName())) { continue; }
    var pp = d.getParents(); while (pp.hasNext()) { if (pp.next().getName() === "fotos casas") { bien = true; } }
  }
  if (!bien || !/^image\//.test(f.getMimeType())) { return { ok: false, error: "Esa foto no es del inventario." }; }
  if (f.getSize() > 30000000) { return { ok: false, error: "La foto " + f.getName() + " pesa demasiado para el zip." }; }
  return { ok: true, nombre: f.getName(), tipo: f.getMimeType(), b64: Utilities.base64Encode(f.getBlob().getBytes()) };
}
function fotosDeCasa_(code) {
  var t = valores_(T_FCA), out = [], i;
  for (i = 1; i < t.v.length; i++) {
    if (String(celda_(t.v[i], t.m, "Código GR")).toUpperCase() !== code) { continue; }
    out.push({ id: String(celda_(t.v[i], t.m, "ID de Drive")), archivo: String(celda_(t.v[i], t.m, "Archivo")), mini: String(celda_(t.v[i], t.m, "Miniatura") || "") });
  }
  return out;
}
function cambiosWeb_(filtro) {
  var t = valores_(T_WEB), out = [], i;
  for (i = 1; i < t.v.length; i++) {
    var r = t.v[i], id = String(celda_(r, t.m, "ID"));
    if (!/^W-\d+$/.test(id) || !filtro(r, t.m, id)) { continue; }
    var cam = {}, fot = null;
    try { cam = JSON.parse(String(celda_(r, t.m, "Cambios") || "{}")); } catch (e) {}
    try { fot = String(celda_(r, t.m, "Fotos") || "") ? JSON.parse(String(celda_(r, t.m, "Fotos"))) : null; } catch (e2) {}
    out.push({ id: id, fecha: texto_(celda_(r, t.m, "Fecha")), code: String(celda_(r, t.m, "Código GR")).toUpperCase(),
      publicar: String(celda_(r, t.m, "Publicar")) === "Sí", cambios: cam, fotos: fot });
  }
  return out;
}
/** Lo que se ve al abrir una casa en el editor: sus fotos subidas desde el portal y sus cambios para la web. */
function casaDetalle_(u, code) {
  code = String(code || "").toUpperCase();
  if (!/^GR-\d{3,4}$/.test(code)) { return { ok: false, error: "Código no válido." }; }
  return { ok: true, code: code, fotos: fotosDeCasa_(code), web: cambiosWeb_(function (r, m) { return String(celda_(r, m, "Código GR")).toUpperCase() === code; }) };
}
function numW_(id) { return +(String(id).match(/^W-(\d+)$/) || [])[1] || 0; }
/** Anota en "Catálogo web" lo que cambia en la web de una casa (datos públicos, fotos y su orden). */
function casaWeb_(u, c) {
  if (!puedeInv_(u)) { return { ok: false, error: "Solo Dirección y oficina cambian el catálogo web." }; }
  var code = String(c.code || "").toUpperCase(), cam = {}, k, fotos = null;
  if (!/^GR-\d{3,4}$/.test(code)) { return { ok: false, error: "Código no válido." }; }
  for (k in (c.cambios || {})) {
    if (!c.cambios.hasOwnProperty(k) || !CAMPOS_WEB.hasOwnProperty(k)) { continue; }
    var v = c.cambios[k], t = CAMPOS_WEB[k];
    if (t === "n") { v = v === "" || v === null ? null : num_(v); if (v !== null && (v < 0 || v > 1e10)) { return { ok: false, error: "Revisa " + k + "." }; } }
    else if (t === "l") { v = (Array.isArray(v) ? v : []).map(function (x) { return String(x).replace(/^\s+|\s+$/g, "").slice(0, 160); }).filter(Boolean).slice(0, 12); }
    else { v = v === null ? null : String(v).replace(/^\s+|\s+$/g, "").slice(0, 300); }
    cam[k] = v;
  }
  if (cam.op && ["Venta", "Renta"].indexOf(cam.op) < 0) { return { ok: false, error: "La operación es Venta o Renta." }; }
  if (cam.status && ["Disponible", "Apartada", "Vendida"].indexOf(cam.status) < 0) { return { ok: false, error: "El estatus web es Disponible, Apartada o Vendida." }; }
  if (cam.tipo && ["Casa", "Departamento", "Oficina", "Terreno", "Local"].indexOf(cam.tipo) < 0) { return { ok: false, error: "Revisa el tipo." }; }
  if (cam.creditos) { cam.creditos = cam.creditos.filter(function (x) { return ["infonavit", "fovissste", "banco"].indexOf(x) >= 0; }); }
  if (Array.isArray(c.fotos)) {
    var mias = {}; fotosDeCasa_(code).forEach(function (f) { mias[f.id] = 1; });
    var re = new RegExp("^fotos/" + code + "/[\\w.-]+\\.(jpe?g|png|webp)$", "i");
    fotos = [];
    for (k = 0; k < c.fotos.length && k < 40; k++) {
      var x = String(c.fotos[k]);
      if (re.test(x) || (/^drive:[\w-]{10,}$/.test(x) && mias[x.slice(6)])) { if (fotos.indexOf(x) < 0) { fotos.push(x); } }
      else { return { ok: false, error: "Hay una foto que no es de esta casa. Recarga y vuelve a intentar." }; }
    }
  }
  var publicar = !!c.publicar;
  if (!publicar && !Object.keys(cam).length && !fotos) { return { ok: true, sinCambios: true }; }
  var id = anotarWeb_(u, code, publicar, cam, fotos);
  return { ok: true, id: id, web: publicarWeb_() };
}
/** Agrega un renglón W-xxxx a "Catálogo web" (solo se agregan renglones; nunca se cambian los que ya están). */
function anotarWeb_(u, code, publicar, cam, fotos) {
  var lock = LockService.getScriptLock(), id; lock.waitLock(20000);
  try {
    var sh = hojaCrear_(T_WEB), v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), Math.max(sh.getLastColumn(), 1)).getValues(), m = mapa_(v[0]), i, mx = 0;
    for (i = 1; i < v.length; i++) { mx = Math.max(mx, numW_(v[i][m["id"]])); }
    var props = PropertiesService.getScriptProperties(); mx = Math.max(mx, +props.getProperty("web:max") || 0);
    id = "W-" + ("000" + (mx + 1)).slice(-Math.max(4, String(mx + 1).length));
    props.setProperty("web:max", String(mx + 1));
    var row = v[0].map(function () { return ""; });
    function pon(nm, val) { var j = m[nm.toLowerCase()]; if (j !== undefined) { row[j] = val; } }
    pon("ID", id); pon("Fecha", new Date()); pon("Código GR", code); pon("Publicar", publicar ? "Sí" : "No");
    pon("Cambios", JSON.stringify(cam)); pon("Fotos", fotos ? JSON.stringify(fotos) : ""); pon("Por", u.correo);
    sh.appendRow(row);
  } finally { lock.releaseLock(); }
  return id;
}

/**
 * Borra una casa del inventario (para pruebas o casas dadas de alta por error). Solo Dirección, y hay que escribir el código para confirmar.
 * Antes de tocar nada guarda su renglón completo en la pestaña "Casas borradas" de la hoja de registros y deja fija la versión
 * actual del Excel en Drive. Quita su renglón del Excel, la quita del catálogo web y, si se pide, manda su carpeta de fotos a la
 * papelera de Drive (ahí se puede recuperar 30 días). El código no se vuelve a usar.
 */
function borrarCasa_(u, code, confirma, conFotos) {
  if (u.rol !== "Dirección") { return { ok: false, error: "Solo Dirección puede borrar casas del inventario." }; }
  code = String(code || "").toUpperCase();
  if (!/^GR-\d{3,4}$/.test(code)) { return { ok: false, error: "Código no válido." }; }
  if (String(confirma || "").replace(/\s+/g, "").toUpperCase() !== code) { return { ok: false, error: "Para borrarla escribe el código " + code + " tal cual." }; }
  var usada = [T_COM, T_CLI].filter(function (n) {
    var t = valores_(n), re = new RegExp("(^|[^\\d])" + code.replace("-", "\\-") + "(?!\\d)", "i");
    return t.v.slice(1).some(function (r) { return r.some(function (x) { return re.test(String(x)); }); });
  });
  if (usada.length) { return { ok: false, error: code + " tiene " + (usada[0] === T_COM ? "un cierre registrado en Comisiones" : "un cliente en Ya soy cliente") + ". Mejor cámbiale el estatus en lugar de borrarla." }; }
  var lock = LockService.getScriptLock(), leido, res; lock.waitLock(30000);
  try {
    var file = archivoInventario_();
    if (!file) { return { ok: false, error: "No encontré el Excel del inventario en Drive." }; }
    var intento, partes, antes;
    for (intento = 0; intento < 2; intento++) {
      antes = file.getLastUpdated().getTime();
      partes = xlsxAbrir_(file.getBlob());
      res = invQuitar_(partes.txt, code);
      if (res.error) { return { ok: false, error: res.error }; }
      if (archivoInventario_().getLastUpdated().getTime() === antes) { break; }
      if (intento === 1) { return { ok: false, error: "El Excel se está cambiando en este momento. Intenta de nuevo en un minuto." }; }
    }
    // respaldo: el renglón completo en la hoja de registros y la versión actual del Excel fija en Drive
    hojaCrear_(T_BOR).appendRow([new Date(), code, res.casa, u.correo, JSON.stringify(res.datos), "", ""]);
    respaldoInventario_(file.getId(), true);
    var blob = xlsxCerrar_(partes, res.cambiadas);
    subirInventario_(file.getId(), blob);
    leido = leerXlsx_(blob);
    if ((leido.casas || []).some(function (x) { return x.code === code; })) { return { ok: false, error: "Guardé el Excel pero " + code + " sigue ahí. Ábrelo en Drive para revisar." }; }
    leido.actualizado = Utilities.formatDate(new Date(), ZONA, "dd/MM/yyyy HH:mm");
    var cache = CacheService.getScriptCache(); ["inv:n", "inv:chk", "fcok:" + code, "fcd:" + code, "fcn:" + code].forEach(function (k) { cache.remove(k); });
  } finally { lock.releaseLock(); }
  anotarWeb_(u, code, false, { quitar: true }, null);   // la web la quita en la siguiente publicación (si no estaba, no pasa nada)
  var web = publicarWeb_(), fotos = "no";
  if (conFotos) {
    try { var dir = carpetaFotos_(code, false); if (dir) { dir.setTrashed(true); fotos = "papelera"; } else { fotos = "sin carpeta"; } }
    catch (e) { console.warn("No pude mandar las fotos a la papelera: " + e); fotos = "error"; }
  }
  return { ok: true, code: code, web: web, fotos: fotos, alianza: !!res.alianza, inventario: invPara_(u, leido) };
}

/** Quita el renglón de la casa en la pestaña Inventario (y su renglón en Nuevas alianzas si lo agregó el portal), subiendo lo de abajo. */
function invQuitar_(txt, code) {
  var ruta = rutaHoja_(txt, /inventario/i);
  if (!ruta || !txt[ruta]) { return { error: "No encontré la pestaña Inventario en el Excel." }; }
  var sst = compartidos_(txt), h = partirHoja_(txt[ruta]), i, k, enc = -1, cols = {}, nombres = {};
  if (!h) { return { error: "No pude leer la pestaña Inventario." }; }
  for (i = 0; i < h.filas.length && i < 30 && enc < 0; i++) {
    var v = valoresFila_(h.filas[i], sst);
    for (k in v) { if (v.hasOwnProperty(k) && norm_(v[k]) === "código") { enc = i; } }
    if (enc >= 0) { for (k in v) { if (v.hasOwnProperty(k) && v[k] !== "") { cols[norm_(v[k])] = +k; nombres[k] = String(v[k]); } } }
  }
  if (enc < 0 || !cols["código"]) { return { error: "No encontré la fila de encabezados (Código, Casa…) del inventario." }; }
  var esta = -1;
  for (i = enc + 1; i < h.filas.length; i++) { if (String(valoresFila_(h.filas[i], sst)[cols["código"]] || "").toUpperCase() === code) { if (esta >= 0) { return { error: code + " aparece dos veces en el Excel; bórrala desde el Excel." }; } esta = i; } }
  if (esta < 0) { return { error: "No encontré " + code + " en el Excel del inventario." }; }
  var ok = sePuedeMover_(txt, ruta, h);
  if (ok) { return { error: ok }; }
  var f = h.filas[esta], val = valoresFila_(f, sst), datos = {};
  for (k in val) { if (val.hasOwnProperty(k) && val[k] !== "") { datos[nombres[k] || colLetra_(+k)] = val[k]; } }
  if (/<mergeCell\b[^>]*ref="[A-Z]+(\d+):[A-Z]+(\d+)"/.test(h.despues) && (h.despues.match(/<mergeCell\b[^>]*ref="[A-Z]+\d+:[A-Z]+\d+"/g) || []).some(function (mc) { var n = mc.match(/(\d+):[A-Z]+(\d+)/); return +n[1] <= f.r && +n[2] >= f.r; })) {
    return { error: "El renglón de " + code + " tiene celdas combinadas; bórrala desde el Excel." };
  }
  var cambiadas = {};
  h.filas.splice(esta, 1);
  bajarFilas_(h, f.r + 1, -1);
  cambiadas[ruta] = unirHoja_(h);
  // su renglón en "Nuevas alianzas del dia", solo si lo agregó el portal: "Casa (GR-xxx)" y canal "Portal GR GROUP"
  var al = alianzaQuitar_(txt, sst, code);
  if (al.error) { return al; }
  if (al.ruta) { cambiadas[al.ruta] = al.xml; }
  sinCalcChain_(txt, cambiadas);
  recalcular_(txt, cambiadas);
  return { cambiadas: cambiadas, datos: datos, casa: String(val[cols["casa"]] || ""), alianza: !!al.ruta };
}
/** null si se pueden recorrer renglones de esta hoja; si no, el motivo. */
function sePuedeMover_(txt, ruta, h) {
  if (/<tableParts|<drawing\b|<legacyDrawing/.test(h.despues)) { return "La pestaña tiene tablas o dibujos; no la moví. Borra la casa desde el Excel."; }
  var nombre = nombreHoja_(txt, ruta);
  var re = new RegExp("[>(,=&+\\-*/ ]'?" + (nombre ? nombre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : "inventario") + "'?!", "i"), otras = false;
  Object.keys(txt).forEach(function (n) { if (n !== ruta && /^xl\/worksheets\/[^/]+\.xml$/.test(n) && /<f\b/.test(txt[n]) && (txt[n].match(/<f\b[^>]*>[^<]*<\/f>/g) || []).some(function (x) { return re.test(">" + xmlDes_(x.replace(/<[^>]+>/g, ""))); })) { otras = true; } });
  if ((txt["xl/workbook.xml"].match(/<definedName\b[^>]*>[^<]*<\/definedName>/g) || []).some(function (x) { return re.test(">" + xmlDes_(x.replace(/<[^>]+>/g, ""))); })) { otras = true; }
  return otras ? "Otras pestañas apuntan a renglones de esta pestaña; no la moví. Borra la casa desde el Excel." : null;
}
function nombreHoja_(txt, ruta) {
  var wb = txt["xl/workbook.xml"] || "", rels = (txt["xl/_rels/workbook.xml.rels"] || "").match(/<Relationship\b[^>]*>/g) || [], m, re2 = /<sheet\b[^>]*>/g;
  while ((m = re2.exec(wb))) {
    var id = attr_(m[0], "r:id"), rel = rels.filter(function (t) { return attr_(t, "Id") === id; })[0];
    if (rel && "xl/" + String(attr_(rel, "Target") || "").replace(/^\/?(xl\/)?/, "") === ruta) { return xmlDes_(attr_(m[0], "name") || ""); }
  }
  return null;
}
function sinCalcChain_(txt, cambiadas) {
  if (!txt["xl/calcChain.xml"]) { return; }
  cambiadas["xl/calcChain.xml"] = null;
  cambiadas["xl/_rels/workbook.xml.rels"] = txt["xl/_rels/workbook.xml.rels"].replace(/<Relationship\b[^>]*calcChain[^>]*\/>/g, "");
  cambiadas["[Content_Types].xml"] = txt["[Content_Types].xml"].replace(/<Override\b[^>]*calcChain[^>]*\/>/g, "");
}
function alianzaQuitar_(txt, sst, code) {
  var ruta = rutaHoja_(txt, /alianzas/i);
  if (!ruta || !txt[ruta]) { return {}; }
  var h = partirHoja_(txt[ruta]), enc = -1, cols = {}, i, k, esta = -1;
  if (!h) { return {}; }
  for (i = 0; i < h.filas.length && i < 30 && enc < 0; i++) {
    var v = valoresFila_(h.filas[i], sst);
    for (k in v) { if (v.hasOwnProperty(k) && norm_(v[k]) === "fecha") { enc = i; } }
    if (enc >= 0) { for (k in v) { if (v.hasOwnProperty(k) && v[k] !== "") { cols[norm_(v[k])] = +k; } } }
  }
  if (enc < 0 || !cols["casa"] || !cols["canal"]) { return {}; }
  for (i = enc + 1; i < h.filas.length; i++) {
    var vv = valoresFila_(h.filas[i], sst);
    if (String(vv[cols["canal"]] || "") === "Portal GR GROUP" && String(vv[cols["casa"]] || "").toUpperCase().indexOf("(" + code + ")") >= 0) { esta = i; }
  }
  if (esta < 0) { return {}; }
  if (sePuedeMover_(txt, ruta, h)) { return {}; }   // si no se puede recorrer, se deja ese renglón como está
  var r = h.filas[esta].r;
  h.filas.splice(esta, 1);
  bajarFilas_(h, r + 1, -1);
  return { ruta: ruta, xml: unirHoja_(h) };
}

/**
 * Le avisa a GitHub que publique ya en el catálogo web lo que se acaba de guardar (corre "Portal → catálogo web").
 * Usa la llave GITHUB_TOKEN de Propiedades del script (Configuración del proyecto); sin llave, la web espera a la revisión programada.
 * Devuelve "publicando", "sin llave" o "error".
 */
var GH_WORKFLOW = "https://api.github.com/repos/GRGROUPS/grgroup/actions/workflows/portal-catalogo.yml/dispatches";
function publicarWeb_() {
  var t = String(PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN") || "").replace(/\s+/g, "");
  if (!t) { return "sin llave"; }
  try {
    var r = UrlFetchApp.fetch(GH_WORKFLOW, { method: "post", contentType: "application/json", muteHttpExceptions: true,
      headers: { Authorization: "Bearer " + t, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      payload: JSON.stringify({ ref: "main" }) });
    var c = r.getResponseCode();
    if (c === 204) { return "publicando"; }
    console.warn("GitHub no aceptó publicar (" + c + "): " + String(r.getContentText()).slice(0, 300));
  } catch (e) { console.warn("No se pudo avisar a GitHub: " + e); }
  return "error";
}
/** Ejecútala en el editor después de poner la llave, para probar que GitHub la acepta. */
function probarWeb() {
  var r = publicarWeb_();
  if (r === "publicando") { Logger.log("Listo: GitHub aceptó la llave. Las casas que guardes en el portal se publican solas en la web en unos 2 minutos."); }
  else if (r === "sin llave") { Logger.log("Falta la llave: en Configuración del proyecto → Propiedades del script agrega GITHUB_TOKEN con la llave de GitHub."); }
  else { Logger.log("GitHub no aceptó la llave. Revisa que sea para el repositorio grgroup, con permiso de Actions en Lectura y escritura, y que no haya caducado. El detalle está en el registro de arriba."); }
}

/* ---- lectura pública para el sitio (solo datos públicos del catálogo) ---- */
function webGet_(q) {
  if (q.accion === "revisarCitas") {   // el sitio lo pide justo después de agendar: avisa al asesor sin esperar al disparador
    var ca = CacheService.getScriptCache();
    if (!ca.get("cw:pide")) { ca.put("cw:pide", "1", 5); try { avisosCitasWeb(true); } catch (e) { console.warn("revisarCitas: " + e.message); } }
    return { ok: true };
  }
  if (q.accion === "catalogoWeb") {
    var desde = numW_(q.desde || "W-0");
    return { ok: true, cambios: cambiosWeb_(function (r, m, id) { return numW_(id) > desde; }) };
  }
  if (q.accion === "fotoWeb") {
    var id = String(q.id || ""), t = valores_(T_FCA), i;
    if (!/^[\w-]{10,}$/.test(id)) { return { ok: false, error: "id" }; }
    for (i = 1; i < t.v.length; i++) {
      if (String(celda_(t.v[i], t.m, "ID de Drive")) === id) {
        var b = DriveApp.getFileById(id).getBlob();
        return { ok: true, code: String(celda_(t.v[i], t.m, "Código GR")), b64: Utilities.base64Encode(b.getBytes()) };
      }
    }
    return { ok: false, error: "No está en la lista de fotos." };
  }
  if (q.accion === "tarjeta") { return tarjetaWeb_(q.slug); }
  if (q.accion === "tarjetas") { return tarjetasWeb_(); }
  if (q.accion === "atiende") { return atiendeWeb_(q.casa); }
  if (q.accion === "ocupados") { return ocupadosWeb_(); }
  if (q.accion === "recorridosWeb") { return recorridosWeb_(q.desde); }
  return { ok: true, servicio: "GR GROUP portal" };
}

/** Horas con visita o cita en las próximas 3 semanas, para que el sitio no ofrezca esas horas al agendar.
 *  Solo manda "2026-12-22T15" (día y hora); nada de quién es ni de qué casa. Se guarda 2 minutos. */
function ocupadosWeb_() {
  var ca = CacheService.getScriptCache(), c = ca.get("web:ocup");
  if (c) { return JSON.parse(c); }
  var ya = iso_(new Date()), lim = iso_(new Date(Date.now() + 22 * 86400000)), set = {};
  function pon(cita, estado) { if (!cita || estado === "Cancelada" || cita < ya.slice(0, 10) || cita > lim) { return; } set[cita.slice(0, 13)] = 1; }
  try { prospectos_().forEach(function (p) { if (!p.sinCita && !(p.horaPorAcordar && !p.citaManual)) { pon(p.cita, p.estado); } }); } catch (e) { console.warn("ocupados (prospectos): " + e.message); }
  try { citas_().forEach(function (x) { pon(x.cita, x.estado); }); } catch (e) { console.warn("ocupados (citas): " + e.message); }
  var r = { ok: true, horas: Object.keys(set).sort() };
  ca.put("web:ocup", JSON.stringify(r), 120);
  return r;
}

/* ======================= Asesores a cargo de cada casa ======================= */
/* Cada casa tiene hasta 2 asesores a cargo (pestaña "Asesores por casa", se crea sola). Se eligen en el portal,
 * en la ficha de la casa o al darla de alta. La primera vez, todas las casas del inventario quedan con la gente de
 * Dirección del equipo (las 2 primeras de la pestaña Equipo). Una casa sin asesores le toca a la primera persona de
 * Dirección de la pestaña Equipo.
 * Una cita que el cliente agenda en el sitio queda a nombre de los asesores de su casa (sin escribir nada en la hoja
 * hasta que alguien la mueve en el portal) y a ellos les llega el aviso por correo y al celular. */
var T_ACA = "Asesores por casa";
ENC[T_ACA] = ["Código GR", "Asesores", "Actualizado por", "Actualizado"];
var ACA_SEG = 120;   // caché de la asignación (segundos)

/** Primera persona de Dirección en la pestaña Equipo (a quien le llegan las casas sin asesor). */
function dueno_(eq) { var k; for (k in eq) { if (eq.hasOwnProperty(k) && eq[k].rol === "Dirección") { return k; } } return ""; }

/** La pestaña se crea una sola vez y se llena con todas las casas del inventario de ese momento. */
function acaCrear_(eq) {
  var ss = ss_(), sh = ss.getSheetByName(T_ACA), props = PropertiesService.getScriptProperties();
  if (sh) { return sh; }
  try { sh = ss.insertSheet(T_ACA); } catch (e) { sh = ss.getSheetByName(T_ACA); if (sh) { return sh; } throw e; }   // otra llamada la creó al mismo tiempo
  var base = Object.keys(eq).filter(function (c) { return eq[c].rol === "Dirección"; }).slice(0, 2), casas = (inventario_(false).casas || []), ahora = new Date();
  sh.getRange(1, 1, 1, ENC[T_ACA].length).setValues([ENC[T_ACA]]).setFontWeight("bold");
  sh.setFrozenRows(1);
  if (casas.length && base.length) {
    sh.getRange(2, 1, casas.length, 4).setValues(casas.map(function (c) { return [c.code, base.join(", "), "Asignación inicial", ahora]; }));
  }
  if (!props.getProperty("aca:desde")) { props.setProperty("aca:desde", iso_(ahora)); }
  return sh;
}

/** { mapa: {code: [correos activos]}, dueno, desde } con caché corta. */
function asignacion_(sinCache, crear) {
  var cache = CacheService.getScriptCache(), raw = sinCache ? null : cache.get("aca:v1");
  if (raw) { try { return JSON.parse(raw); } catch (e) {} }
  var eq = equipo_(), sh = hoja_(T_ACA), mapa = {}, i, v;
  if (!sh && !crear) {   // las lecturas no tocan la hoja: hasta que se cree la pestaña, todas con la asignación inicial
    var base = Object.keys(eq).filter(function (c) { return eq[c].rol === "Dirección"; }).slice(0, 2);
    (inventario_(false).casas || []).forEach(function (c) { mapa[c.code] = base.slice(); });
    return { mapa: mapa, dueno: dueno_(eq), desde: "9999" };
  }
  sh = sh || acaCrear_(eq);
  v = sh.getLastRow() > 1 ? sh.getRange(1, 1, sh.getLastRow(), 2).getValues() : [];
  for (i = 1; i < v.length; i++) {
    var code = String(v[i][0] || "").toUpperCase().replace(/\s/g, "");
    if (!/^GR-\d{3,4}$/.test(code)) { continue; }
    mapa[code] = String(v[i][1] || "").split(/[,;\s]+/).map(normCorreo_).filter(function (c, j, l) { return c && eq[c] && l.indexOf(c) === j; }).slice(0, 2);
  }
  var props = PropertiesService.getScriptProperties(), desde = props.getProperty("aca:desde");
  if (!desde) { desde = iso_(new Date()); props.setProperty("aca:desde", desde); }
  var out = { mapa: mapa, dueno: dueno_(eq), desde: desde };
  try { cache.put("aca:v1", JSON.stringify(out), ACA_SEG); } catch (e2) {}
  return out;
}

/** Asesores de una casa ("GR-012, Casa en ..." o "GR-012"); sin casa o sin asesores, el dueño. */
function asesoresDe_(casa, asg) {
  var code = (String(casa || "").toUpperCase().match(/GR-\d{3,4}/) || [""])[0], l = code && asg.mapa[code] ? asg.mapa[code] : [];
  return l.length ? l : (asg.dueno ? [asg.dueno] : []);
}

/** Cambia los asesores de una casa (Dirección y oficina). c = { code, asesores: [correo, correo] } */
function asesoresCasa_(u, c) {
  if (!puedeInv_(u)) { return { ok: false, error: "Solo Dirección y oficina eligen los asesores de una casa." }; }
  var code = String(c.code || "").toUpperCase();
  if (!/^GR-\d{3,4}$/.test(code)) { return { ok: false, error: "Código no válido." }; }
  var l = (c.asesores instanceof Array ? c.asesores : []).map(normCorreo_).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  if (l.length > 2) { return { ok: false, error: "Una casa lleva como máximo 2 asesores." }; }
  for (var i = 0; i < l.length; i++) { if (!u.equipo[l[i]]) { return { ok: false, error: "Ese asesor no está activo en el portal." }; } }
  var sh = hoja_(T_ACA) || acaCrear_(u.equipo);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues(), fila = 0;
    for (i = 1; i < v.length; i++) { if (String(v[i][0] || "").toUpperCase().replace(/\s/g, "") === code) { fila = i + 1; break; } }
    var row = [code, l.join(", "), u.nombre, new Date()];
    if (fila) { sh.getRange(fila, 1, 1, 4).setValues([row]); } else { sh.appendRow(row); }
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove("aca:v1");
  return { ok: true, code: code, asesores: l };
}

/** Lo que ve el cliente en el sitio al agendar: solo nombre y foto de quien lo atiende. */
function atiendeWeb_(casa) {
  var code = (String(casa || "").toUpperCase().match(/^GR-\d{3,4}$/) || [""])[0], cache = CacheService.getScriptCache(), k = "at:" + (code || "-"), raw = cache.get(k);
  if (raw) { try { return JSON.parse(raw); } catch (e) {} }
  var asg = asignacion_(false), eq = equipo_(), fotos = fotos_();
  var out = { ok: true, asesores: asesoresDe_(code, asg).filter(function (c) { return eq[c]; }).map(function (c) { return { nombre: eq[c].nombre, foto: fotos[c] || "" }; }) };
  try { var s = JSON.stringify(out); if (s.length < 95000) { cache.put(k, s, 60); } } catch (e2) {}
  return out;
}

/* ---------- Aviso al asesor cuando un cliente agenda en el sitio ----------
 * Lo revisa el activador avisosCitasWeb cada 5 minutos (y también avisosPush cada 10, por si acaso).
 * Si "Hoja 1" no tiene filas nuevas no lee nada más. Cada cita se avisa una sola vez (marca "cw:" en Propiedades).
 * Va por correo (llega siempre) y al celular o la compu si la persona activó los avisos del portal. */
function refCita_(clave) { return huella_(clave).slice(0, 16); }

/** Ancla del aviso: sección/tipo-ref (ref = huella corta de la clave), para que al tocar el aviso el portal abra esa cosa en su sección. Nunca lleva datos del cliente en claro. */
function ancla_(tab, tipo, clave) { return clave ? tab + "/" + tipo + "-" + refCita_(String(clave)) : tab; }

function avisosCitasWeb(forzar) {
  forzar = forzar === true;
  var props = PropertiesService.getScriptProperties(), sh = hoja_(T_REG);
  if (!sh) { return { ok: true, enviados: 0 }; }
  // Huella de la hoja: cuántas filas y cómo es la última (si borran una y llega otra, la cuenta sola no cambia).
  var nf = sh.getLastRow(), filas = nf + "|" + (nf > 1 ? sh.getRange(nf, 1, 1, 3).getValues()[0].map(texto_).join("|") : ""), antes = props.getProperty("cw:filas") || "", ult = +(props.getProperty("cw:ult") || 0);
  if (!forzar && filas === antes && Date.now() - ult < 30 * 60000) { return { ok: true, enviados: 0 }; }
  var asg = asignacion_(true, true), lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) { return { ok: true, enviados: 0 }; }
  var env = 0;
  try {
    var eq = equipo_(), todo = props.getProperties(), ahora = Date.now(), k;
    var desde = asg.desde, hace2 = iso_(new Date(ahora - 2 * 86400000));
    if (hace2 > desde) { desde = hace2; }
    for (k in todo) { if (todo.hasOwnProperty(k) && k.indexOf("cw:p:") === 0 && +todo[k] < ahora - 5 * 86400000) { props.deleteProperty(k); } }
    prospectos_().forEach(function (p) {
      if (!p.web || !p.visita || p.sinCita || (p.registro || "") < desde) { return; }
      var marca = "cw:p:" + refCita_(p.clave);
      if (todo[marca] || props.getProperty(marca)) { return; }
      props.setProperty(marca, String(ahora));
      var a = [p.asesor, p.asesor2].filter(function (c, i, l) { return c && eq[c] && l.indexOf(c) === i; });
      if (!a.length && asg.dueno && eq[asg.dueno]) { a = [asg.dueno]; }
      if (!a.length) { return; }
      env += avisarCitaWeb_(p, a, eq);
    });
    props.setProperty("cw:filas", String(filas)); props.setProperty("cw:ult", String(ahora));
  } finally { lock.releaseLock(); }
  return { ok: true, enviados: env };
}

/** "sábado 20 de diciembre a las 1:00 pm" o la fecha de la cita si ya se movió en el portal. */
function cuandoCita_(p) {
  if (p.citaManual && p.cita) {
    var d = fecha_(p.cita), h = +p.cita.slice(11, 13);
    return ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"][+Utilities.formatDate(d, ZONA, "u") % 7] + " " + (+p.cita.slice(8, 10)) + " de " + MESES[+p.cita.slice(5, 7) - 1] +
      " a las " + (h % 12 || 12) + ":" + p.cita.slice(14, 16) + (h < 12 ? " am" : " pm");
  }
  return p.horaPorAcordar ? String(p.visita || "").replace(/,?\s*otro horario.*$/i, "") + " (hora por acordar)" : String(p.visita || "");
}

function avisarCitaWeb_(p, correos, eq) {
  var cuando = cuandoCita_(p), link = PORTAL_URL + "#" + ancla_("agenda", "p", p.clave), tel = String(p.tel || "").replace(/\D/g, "").slice(-10), n = 0;
  var titulo = "Cita nueva del sitio: " + p.nombre, cuerpo = (p.casa || "Sin casa elegida") + " · " + cuando;
  try { n += enviarPush_(correos, titulo, cuerpo, ancla_("agenda", "p", p.clave)); } catch (e) { console.warn("push cita web: " + e.message); }
  correos.forEach(function (c) {
    try {
      if (MailApp.getRemainingDailyQuota() < 1) { return; }
      var otros = correos.filter(function (x) { return x !== c; }).map(function (x) { return eq[x] ? eq[x].nombre : x; });
      MailApp.sendEmail({ to: c, name: "GR GROUP", subject: "Cita nueva del sitio: " + p.nombre + " · " + cuando,
        body: "Hola, " + String((eq[c] || {}).nombre || "").split(" ")[0] + ".\n\n" +
          "Un cliente agendó una visita en grgroups.mx y la casa está a tu cargo" + (otros.length ? " (también a cargo de " + otros.join(" y ") + ")" : "") + ".\n\n" +
          "Cliente: " + p.nombre + "\n" + (tel ? "WhatsApp: " + tel + " · https://wa.me/52" + tel + "\n" : "") +
          "Casa: " + (p.casa || "No eligió casa") + "\n" + "Día y hora: " + cuando + "\n" + (p.estado ? "Estado: " + p.estado + "\n" : "") +
          "\nÁbrela en el portal: " + link + "\n" });
      n++;
    } catch (e2) { console.warn("correo cita web: " + e2.message); }
  });
  return n;
}

/** La fórmula "Comisión estimada" del Excel (precio × % o el monto fijo) viene sin valor guardado: se calcula igual. */
function comisionCasa_(guardada, precio, pct, fijo) {
  if (guardada !== null) { return guardada; }
  if (pct !== null && precio !== null) { return Math.round(precio * pct * 100) / 100; }
  return fijo;
}

/* ======================= Datos para la página ======================= */

/** Para escoger el periodo de las gráficas del Resumen: una fila corta por prospecto, sin nombre ni teléfono:
 *  [fecha de registro, etapa, origen, estado de la cita, fecha de la cita, casa GR que pidió, 1 si tiene cita o visita]. */
function filasMetricas_(todos) {
  return todos.map(function (it) {
    return [String(it.registro || "").slice(0, 10), it.etapa || "", it.origen || "Otro", it.estado || "", String(it.cita || "").slice(0, 10),
      (String(it.casa || "").match(/GR-\d{3}/) || [""])[0], it.cita || it.visita ? 1 : 0];
  });
}

function datos_(u) {
  var todos = prospectos_(), vis = todos.filter(function (it) { return puedeVer_(u, it); }), ahora = new Date();
  var hoyIso = iso_(ahora).slice(0, 10);
  var eq = [], k;
  var fotos = fotos_();
  for (k in u.equipo) {
    if (u.equipo.hasOwnProperty(k)) {
      var e = u.equipo[k];
      eq.push({ correo: k, nombre: e.nombre, rol: e.rol, puesto: e.puesto, tel: e.tel, ingreso: e.ingreso, sobre: e.sobre, foto: fotos[k] || "" });
    }
  }
  eq.sort(function (a, b) { return a.nombre < b.nombre ? -1 : 1; });

  // métricas del equipo (conteos, sin datos personales)
  var semanas = [], lunes = new Date(fecha_(hoyIso).getTime()), dow = (+Utilities.formatDate(ahora, ZONA, "u")) - 1, s, i;
  lunes = new Date(lunes.getTime() - dow * 86400000);
  for (i = 11; i >= 0; i--) {
    s = new Date(lunes.getTime() - i * 7 * 86400000);
    semanas.push({ desde: iso_(s).slice(0, 10), etiqueta: Utilities.formatDate(s, ZONA, "d") + " " + MESES[+Utilities.formatDate(s, ZONA, "M") - 1].slice(0, 3), registros: 0, citas: 0 });
  }
  var porEtapa = {}, porEstado = {}, porOrigen = {}, pedidas = {}, proximas = 0, en7 = iso_(new Date(ahora.getTime() + 7 * 86400000));
  todos.forEach(function (it) {
    var d = (it.registro || "").slice(0, 10), j;
    for (j = semanas.length - 1; j >= 0; j--) { if (d >= semanas[j].desde) { semanas[j].registros++; if (it.cita || it.visita) { semanas[j].citas++; } break; } }
    porEtapa[it.etapa] = (porEtapa[it.etapa] || 0) + 1;
    var org = it.origen || "Otro"; porOrigen[org] = (porOrigen[org] || 0) + 1;
    if (it.estado) { porEstado[it.estado] = (porEstado[it.estado] || 0) + 1; }
    var cm = (it.casa.match(/GR-\d{3}/) || [])[0];
    if (cm) { pedidas[cm] = (pedidas[cm] || 0) + 1; }
    if (it.cita && it.cita >= iso_(ahora) && it.cita <= en7 && it.estado !== "Cancelada") { proximas++; }
  });
  var procesos = citas_();
  procesos.forEach(function (c) { if (c.cita >= iso_(ahora) && c.cita <= en7 && c.estado !== "Cancelada") { proximas++; } });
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
  // Los cierres se leen una sola vez (y solo si hacen falta) para comisiones y metas del pizarrón.
  var comLeidas = null, comTodas = function () { return comLeidas || (comLeidas = comisiones_()); }, bus = busquedas_();
  var piz = pizarronPara_(u, { hoy: hoyIso, prospectos: todos, comisiones: comTodas, busquedas: bus });
  var com = u.rol === "Empleado" ? [] : comTodas().filter(function (c) { return u.rol === "Dirección" || c.asesores.some(function (x) { return x.correo === u.correo; }); });
  if (u.rol !== "Dirección") {
    // Cada asesor ve como suyo solo su parte del cierre.
    com.forEach(function (c) { var mia = c.asesores.filter(function (x) { return x.correo === u.correo; })[0]; c.montoCierre = c.monto; c.monto = mia ? mia.monto : null; c.miParte = mia ? mia.parte : null; });
  }
  var cm = { mes: 0, mesAsesores: 0, porPagar: 0, meses: [] }, porMes = {}, dm = fecha_(hoyIso);
  for (i = 5; i >= 0; i--) {
    var mi = (+Utilities.formatDate(dm, ZONA, "M") - 1) - i, ai = +Utilities.formatDate(dm, ZONA, "yyyy");
    while (mi < 0) { mi += 12; ai--; }
    var km = ai + "-" + ("0" + (mi + 1)).slice(-2);
    porMes[km] = { mes: km, etiqueta: MESES[mi].slice(0, 3), total: 0, asesores: 0, cierres: 0 }; cm.meses.push(porMes[km]);
  }
  com.forEach(function (c) {
    var pm = porMes[(c.fecha || "").slice(0, 7)];
    if (pm) { pm.total += c.total || 0; pm.asesores += c.monto || 0; pm.cierres++; }
    if (c.fecha.slice(0, 7) === mesIso) { cm.mes += c.total || 0; cm.mesAsesores += c.monto || 0; }
    if (!c.pagada) { cm.porPagar += c.monto || 0; }
  });
  // El inventario no frena la carga: va el que está en caché y, si hace falta revisar el Excel,
  // la página lo pide aparte (acción "inventario") mientras ya se ve todo lo demás.
  var guardado = inventarioGuardado_(), invRevisar = !guardado || guardado.revisar;
  var aca = { mapa: {}, dueno: "" }; try { aca = asignacion_(false); } catch (e) { console.warn("asesores por casa: " + e.message); }
  var inv = invPara_(u, guardado || { casas: [], cargando: true }), vistas = vistas_(30);
  if (inv) { delete inv.revisar; }
  return {
    ok: true, puede: { prospecto: 1, operacion: 1 }, yo: { correo: u.correo, nombre: u.nombre, rol: u.rol, puesto: u.puesto, foto: fotos[u.correo] || "",
      correoDiario: !PropertiesService.getScriptProperties().getProperty("nocorreo:" + u.correo),
      calendario: !!PropertiesService.getScriptProperties().getProperty("calid"), push: !!pushCuenta_() }, equipo: eq, hoy: hoyIso,
    listas: { estados: ESTADOS, etapas: ETAPAS, origenes: ORIGENES, tipos: TIPOS_CITA, estatus: CLI_ESTATUS, busqueda: ESTADOS_BUS,
      pizTipos: TIPOS_PIZ, pizEstados: ESTADOS_PIZ, metricas: METRICAS_PIZ },
    prospectos: vis,
    metricas: { semanas: semanas, filas: filasMetricas_(todos), porEtapa: porEtapa, porEstado: porEstado, porOrigen: porOrigen, pedidas: pedidas, proximas: proximas, total: todos.length,
      sinAsesor: todos.filter(function (it) { return !it.asesor && !it.asesor2 && it.etapa !== "Perdido" && it.etapa !== "Cerrado"; }).length,
      cerrados: cerr, cerradosMes: cerrMes, vistas: vistas, comisiones: u.rol === "Empleado" ? null : cm,
      busquedas: bus.filter(abiertaBus_).length },
    inventario: inv, invRevisar: invRevisar,
    asesoresCasa: aca.mapa, asesorBase: aca.dueno,
    comisiones: com,
    miembros: u.rol === "Dirección" ? miembros_().map(function (x) { x.foto = fotos[x.correo] || ""; return x; }) : null,
    procesos: procesos.filter(function (c) { return puedeVer_(u, c); }),
    busquedas: bus.filter(function (b) { return puedeVer_(u, b); }),
    pizarron: piz,
    clientes: u.rol === "Asesor" ? null : clientesLista_()
  };
}

/* ======================= Avisos: citas al calendario y correo diario ======================= */
/* Cada 15 minutos las citas del portal (visitas y citas de proceso de los próximos 60 días) se copian a un
 * calendario "Citas GR GROUP" de esta cuenta, con el asesor (y el compartido) como invitados: les llega
 * a su Google Calendar y su teléfono o computadora les avisa con sus recordatorios de siempre.
 * Si la cita cambia, el evento cambia; si se cancela o se borra, el evento se quita.
 * A las 7:30 cada quien recibe un correo con lo que le toca ese día (solo si tiene algo). */
var CAL_NOMBRE = "Citas GR GROUP";
var CAL_DIAS = 60;

/** Córrela UNA vez desde el editor (Ejecutar). Pide permiso de calendario y deja los avisos funcionando solos. */
function activarAvisos() {
  var ya = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
  if (ya.indexOf("calendarioSync") < 0) { ScriptApp.newTrigger("calendarioSync").timeBased().everyMinutes(15).create(); }
  if (ya.indexOf("avisosPush") < 0) { ScriptApp.newTrigger("avisosPush").timeBased().everyMinutes(10).create(); }
  if (ya.indexOf("avisosCitasWeb") < 0) { ScriptApp.newTrigger("avisosCitasWeb").timeBased().everyMinutes(5).create(); }
  try { asignacion_(true, true); } catch (e) { Logger.log("Asesores por casa: " + e.message); }
  if (ya.indexOf("recordatoriosClientes") < 0) { ScriptApp.newTrigger("recordatoriosClientes").timeBased().atHour(10).nearMinute(0).everyDays(1).inTimezone(ZONA).create(); }
  if (ya.indexOf("correoDiario") < 0) { ScriptApp.newTrigger("correoDiario").timeBased().atHour(7).nearMinute(30).everyDays(1).inTimezone(ZONA).create(); }
  var r = calendarioSync();
  Logger.log("Listo. Calendario \"" + CAL_NOMBRE + "\": " + r.creadas + " citas nuevas, " + r.cambiadas + " cambiadas, " + r.quitadas + " quitadas. " +
    "Se revisa solo cada 15 minutos y el correo del día sale a las 7:30. Las citas del sitio se avisan al asesor de la casa cada 5 minutos. Avisos al celular: " + (pushCuenta_() ? "listos." : "falta pegar FCM_CUENTA en Propiedades del script."));
}

function calendario_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty("calid"), cal = null;
  if (id) { try { cal = CalendarApp.getCalendarById(id); } catch (e) { cal = null; } }
  if (!cal) { cal = CalendarApp.createCalendar(CAL_NOMBRE, { timeZone: ZONA }); p.setProperty("calid", cal.getId()); }
  return cal;
}

/** Las citas que van al calendario, con su título, lugar, detalle e invitados. */
function citasCalendario_(eq) {
  var out = [];
  function cod(t) { return (String(t || "").match(/GR-\d{3,4}/) || [])[0] || ""; }
  function invitados(l) { return l.filter(function (c, i) { return c && eq[c] && l.indexOf(c) === i; }).sort(); }
  prospectos_().forEach(function (p) {
    if (!p.cita || (p.horaPorAcordar && !p.citaManual)) { return; }
    out.push({ k: "P|" + p.clave, cita: p.cita, estado: p.estado, titulo: "Visita · " + p.nombre + (cod(p.casa) ? " · " + cod(p.casa) : ""),
      lugar: p.casa || "", asesores: invitados([p.asesor, p.asesor2]),
      desc: ["Cliente: " + p.nombre, p.tel ? "Teléfono: " + p.tel : "", p.casa ? "Casa: " + p.casa : "", p.estado ? "Estado: " + p.estado : "",
        p.externo ? "Asesor externo: " + p.externo + " (" + p.extCom + ")" : "",
        p.notas ? "Notas: " + p.notas : ""].filter(Boolean).join("\n") });
  });
  citas_().forEach(function (c) {
    out.push({ k: "C|" + c.clave, cita: c.cita, estado: c.estado, titulo: c.tipo + " · " + c.nombre + (cod(c.casa) ? " · " + cod(c.casa) : ""),
      lugar: c.lugar || c.casa || "", asesores: invitados([c.asesor, c.asesor2]),
      desc: ["Cliente: " + c.nombre, c.tel ? "Teléfono: " + c.tel : "", c.casa ? "Casa: " + c.casa : "", c.estado ? "Estado: " + c.estado : "",
        c.externo ? "Asesor externo: " + c.externo + " (" + c.extCom + ")" : "",
        c.notas ? "Notas: " + c.notas : ""].filter(Boolean).join("\n") });
  });
  return out;
}

/** La llaman el activador cada 15 minutos y activarAvisos. */
function calendarioSync() {
  var lock = LockService.getScriptLock(), r = { ok: true, creadas: 0, cambiadas: 0, quitadas: 0, errores: 0 };
  if (!lock.tryLock(5000)) { r.ok = false; return r; }
  try {
    var eq = equipo_(), ahora = new Date(), ahoraIso = iso_(ahora), desde = iso_(new Date(ahora.getTime() - 86400000)),
      hasta = iso_(new Date(ahora.getTime() + CAL_DIAS * 86400000)), props = PropertiesService.getScriptProperties(), todo = props.getProperties(),
      cal = calendario_(), yo = "", vistos = {};
    try { yo = normCorreo_(Session.getEffectiveUser().getEmail()); } catch (e0) { yo = ""; }
    var existe = {};
    citasCalendario_(eq).forEach(function (c) {
      var key = "cev:" + huella_(c.k).slice(0, 32), reg = null;
      existe[key] = c;
      if (c.cita < desde || c.cita > hasta) { return; }
      vistos[key] = true;
      try { reg = todo[key] ? JSON.parse(todo[key]) : null; } catch (e1) { reg = null; }
      try {
        if (c.estado === "Cancelada") {
          if (reg) { borrarEvento_(cal, reg.id); props.deleteProperty(key); r.quitadas++; }
          return;
        }
        var firma = huella_([c.titulo, c.cita, c.lugar, c.desc, c.asesores.join(",")].join("|")).slice(0, 16);
        if (reg && reg.f === firma) { return; }
        var ini = fecha_(c.cita), fin = new Date(ini.getTime() + 3600000), ev = null;
        if (reg) { try { ev = cal.getEventById(reg.id); } catch (e2) { ev = null; } }
        if (ev) {
          ev.setTitle(c.titulo); ev.setTime(ini, fin); ev.setLocation(c.lugar); ev.setDescription(c.desc);
          var hay = ev.getGuestList().map(function (g) { return normCorreo_(g.getEmail()); });
          hay.forEach(function (g) { if (c.asesores.indexOf(g) < 0) { ev.removeGuest(g); } });
          c.asesores.forEach(function (g) { if (hay.indexOf(g) < 0) { ev.addGuest(g); } });
          r.cambiadas++;
        } else {
          ev = cal.createEvent(c.titulo, ini, fin, { location: c.lugar, description: c.desc, guests: c.asesores.join(","), sendInvites: true });
          r.creadas++;
        }
        // Recordatorios del calendario de esta cuenta: solo si la cita es de quien es dueño del calendario (los invitados usan los suyos).
        ev.removeAllReminders();
        if (yo && c.asesores.indexOf(yo) >= 0) { ev.addPopupReminder(60); ev.addPopupReminder(1440); }
        props.setProperty(key, JSON.stringify({ id: ev.getId(), f: firma, c: c.cita }));
      } catch (e3) { console.error(c.k, e3); r.errores++; }
    });
    // Citas que salieron de la lista: si se borraron o se movieron a más de 60 días y el evento era futuro, se quita el evento
    // (vuelve a salir cuando se acerque); si la cita ya pasó o se movió a una fecha pasada, el evento se queda y solo se olvida.
    Object.keys(todo).forEach(function (k) {
      if (k.indexOf("cev:") !== 0 || vistos[k]) { return; }
      var reg = null, c = existe[k];
      try { reg = JSON.parse(todo[k]); } catch (e4) { reg = null; }
      if (reg && reg.c > ahoraIso && (!c || c.cita > hasta)) { try { borrarEvento_(cal, reg.id); r.quitadas++; } catch (e5) { console.error(e5); } }
      props.deleteProperty(k);
    });
  } finally { lock.releaseLock(); }
  return r;
}

function borrarEvento_(cal, id) {
  var ev = null;
  try { ev = cal.getEventById(id); } catch (e) { ev = null; }
  if (ev) { ev.deleteEvent(); }
}

/** Lo que le toca hoy a una persona: sus citas de hoy y mañana, próximos pasos vencidos y tareas del pizarrón que vencen. */
function miDia_(u, ctx) {
  var hoy = ctx.hoy, man = iso_(new Date(fecha_(hoy).getTime() + 86400000)).slice(0, 10), out = { citas: [], pasos: [], tareas: [], libres: 0 };
  function mia(p) { return p.asesor === u.correo || p.asesor2 === u.correo; }
  ctx.prospectos.forEach(function (p) {
    if (p.cita && mia(p) && p.estado !== "Cancelada" && (p.cita.slice(0, 10) === hoy || p.cita.slice(0, 10) === man)) {
      out.citas.push({ cita: p.cita, tipo: "Visita", nombre: p.nombre, tel: p.tel, casa: p.casa, estado: p.estado });
    }
    if (mia(p) && p.proximo && p.proximoFecha && p.proximoFecha <= hoy && p.etapa !== "Cerrado" && p.etapa !== "Perdido") {
      out.pasos.push({ nombre: p.nombre, paso: p.proximo, fecha: p.proximoFecha });
    }
    if (!p.asesor && !p.asesor2 && p.etapa !== "Cerrado" && p.etapa !== "Perdido" && (p.registro || "").slice(0, 10) >= iso_(new Date(fecha_(hoy).getTime() - 3 * 86400000)).slice(0, 10)) { out.libres++; }
  });
  ctx.procesos.forEach(function (c) {
    if (c.asesor === u.correo && c.estado !== "Cancelada" && (c.cita.slice(0, 10) === hoy || c.cita.slice(0, 10) === man)) {
      out.citas.push({ cita: c.cita, tipo: c.tipo, nombre: c.nombre, tel: c.tel, casa: c.casa, estado: c.estado });
    }
  });
  ctx.pizarron.forEach(function (it) {
    if (it.tipo !== "Meta" && it.estado !== "Hecho" && it.asignado === u.correo && it.limite && it.limite <= hoy) { out.tareas.push({ titulo: it.titulo, fecha: it.limite }); }
  });
  out.citas.sort(function (a, b) { return a.cita < b.cita ? -1 : 1; });
  return out;
}

/** La llama el activador diario a las 7:30. Manda el correo solo a quien tiene algo ese día y no lo apagó. */
function correoDiario() {
  var eq = equipo_(), props = PropertiesService.getScriptProperties(), hoy = iso_(new Date()).slice(0, 10), enviados = 0;
  var ctx = { hoy: hoy, prospectos: prospectos_(), procesos: citas_(), pizarron: [] };
  try { ctx.pizarron = pizarronFilas_(); } catch (e) { ctx.pizarron = []; }
  Object.keys(eq).forEach(function (correo) {
    var u = eq[correo], d = miDia_(u, ctx), lineas = [], pend = d.pasos.length + d.tareas.length;
    if (d.citas.length || pend) {
      try { enviarPush_([correo], "Tu día en GR GROUP", [d.citas.length ? d.citas.length + (d.citas.length === 1 ? " cita" : " citas") : "", pend ? pend + (pend === 1 ? " pendiente" : " pendientes") : ""].filter(Boolean).join(" y ") + ". Toca para verlo.", "midia"); } catch (e) {}
    }
    if (props.getProperty("nocorreo:" + correo) || MailApp.getRemainingDailyQuota() < 1) { return; }
    function hora(iso) { var h = +iso.slice(11, 13), m = iso.slice(14, 16); return (h % 12 || 12) + ":" + m + (h < 12 ? " am" : " pm"); }
    if (d.citas.length) {
      lineas.push("CITAS");
      d.citas.forEach(function (c) { lineas.push("- " + (c.cita.slice(0, 10) === hoy ? "Hoy" : "Mañana") + " " + hora(c.cita) + ": " + c.tipo + " con " + c.nombre + (c.casa ? " (" + c.casa + ")" : "") + (c.estado ? " · " + c.estado : "")); });
      lineas.push("");
    }
    if (d.pasos.length) {
      lineas.push("PRÓXIMOS PASOS PARA HOY O ATRASADOS");
      d.pasos.forEach(function (p) { lineas.push("- " + p.nombre + ": " + p.paso + (p.fecha < hoy ? " (era para el " + p.fecha.slice(8, 10) + "/" + p.fecha.slice(5, 7) + ")" : "")); });
      lineas.push("");
    }
    if (d.tareas.length) {
      lineas.push("PIZARRÓN");
      d.tareas.forEach(function (t) { lineas.push("- " + t.titulo + (t.fecha < hoy ? " (venció el " + t.fecha.slice(8, 10) + "/" + t.fecha.slice(5, 7) + ")" : " (vence hoy)")); });
      lineas.push("");
    }
    if (!lineas.length) { return; }
    if (d.libres) { lineas.push(d.libres + (d.libres === 1 ? " prospecto nuevo sigue" : " prospectos nuevos siguen") + " sin asesor.", ""); }
    MailApp.sendEmail({ to: correo, name: "GR GROUP",
      subject: "Tu día en GR GROUP: " + [d.citas.length ? d.citas.length + (d.citas.length === 1 ? " cita" : " citas") : "", d.pasos.length + d.tareas.length ? (d.pasos.length + d.tareas.length) + " pendientes" : ""].filter(Boolean).join(" y "),
      body: "Buenos días, " + String(u.nombre || "").split(" ")[0] + ".\n\n" + lineas.join("\n") + "Ábrelo en el portal: https://grgroups.mx/portal/\n\n" +
        "Si ya no quieres este correo, apágalo en el portal, en Mi día." });
    enviados++;
  });
  return { ok: true, enviados: enviados };
}

/* ======================= Recordatorio de visita al cliente (un día antes) ======================= */
/* Todos los días a las 10:00 revisa las visitas de mañana (Por confirmar o Confirmada, con hora fija).
 * - Si el cliente dejó correo, le llega un recordatorio con día, hora, casa y zona, y cómo cambiar la hora.
 * - Al asesor de la cita (o a Dirección si no tiene asesor) le llega un correo y un aviso con un botón
 *   de WhatsApp por cliente, con el recordatorio ya escrito: lo revisa y lo manda él.
 * Cada visita se recuerda una sola vez (marca "rc:" en Propiedades). */
function recordatoriosClientes() {
  var props = PropertiesService.getScriptProperties(), eq = equipo_(), ahora = new Date();
  var man = iso_(new Date(ahora.getTime() + 86400000)).slice(0, 10), todo = props.getProperties(), k;
  for (k in todo) { if (todo.hasOwnProperty(k) && k.indexOf("rc:") === 0 && +todo[k] < ahora.getTime() - 4 * 86400000) { props.deleteProperty(k); } }
  var zonas = {};
  try { (inventario_(false).casas || []).forEach(function (c) { zonas[c.code] = c.zona; }); } catch (e) { console.warn("recordatorio zonas: " + e.message); }
  var asg = null, porAsesor = {}, clientes = 0;
  function hora(iso) { var h = +iso.slice(11, 13); return (h % 12 || 12) + ":" + iso.slice(14, 16) + (h < 12 ? " am" : " pm"); }
  function dia(iso) { var d = fecha_(iso.slice(0, 10) + "T12:00"); return ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"][+Utilities.formatDate(d, ZONA, "u") % 7] + " " + (+iso.slice(8, 10)) + " de " + MESES[+iso.slice(5, 7) - 1]; }
  prospectos_().forEach(function (p) {
    if (!p.cita || p.cita.slice(0, 10) !== man || p.horaPorAcordar) { return; }
    if (p.estado !== "Por confirmar" && p.estado !== "Confirmada") { return; }
    var marca = "rc:" + refCita_(p.clave + "|" + p.cita);
    if (todo[marca]) { return; }
    var a = [p.asesor, p.asesor2].filter(function (c, i, l) { return c && eq[c] && l.indexOf(c) === i; });
    if (!a.length) {
      if (!asg) { try { asg = asignacion_(false); } catch (e) { asg = { mapa: {}, dueno: "" }; } }
      a = asesoresDe_(p.casa, asg).filter(function (c) { return eq[c]; });
    }
    var code = (String(p.casa || "").toUpperCase().match(/GR-\d{3,4}/) || [""])[0], zona = zonas[code] || "";
    var casa = String(p.casa || "").replace(/\s*\(?GR-\d{3,4}\)?\s*/i, " ").replace(/\s+/g, " ").trim() || "la casa que eligió";
    // "a la casa en Hacienda del Bosque, Corregidora" (sin repetir la zona si ya va en el nombre)
    var lugar = "la casa que eligió";
    if (String(p.casa || "").replace(/GR-\d{3,4}/i, "").replace(/[()\s]/g, "")) {
      var art = /^(casa|oficina)/i.test(casa) ? "la " : (/^departamento/i.test(casa) ? "el " : ""), nom = art ? casa.charAt(0).toLowerCase() + casa.slice(1) : casa;
      var z0 = zona.split(",")[0].trim(), resto = zona.indexOf(",") >= 0 ? zona.slice(zona.indexOf(",") + 1).trim() : "";
      lugar = art + nom + (z0 && nom.toLowerCase().indexOf(z0.toLowerCase()) >= 0 ? (resto ? ", " + resto : "") : (zona ? " en " + zona : ""));
    } else if (zona) { lugar = "la casa en " + zona; }
    var r = { nombre: String(p.nombre || "").trim(), primer: String(p.nombre || "").trim().split(" ")[0], tel: digitos10_(p.tel), correo: String(p.correo || "").trim(),
      dia: dia(p.cita), hora: hora(p.cita), casa: casa, a: ("a " + lugar).replace(/^a el /, "al "), estado: p.estado };
    var ase = a.length ? eq[a[0]] : null, aTel = ase ? digitos10_(ase.tel) : "";
    // 1) correo al cliente, si dejó uno
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.correo) && MailApp.getRemainingDailyQuota() > 0) {
      try {
        MailApp.sendEmail({ to: r.correo, name: "GR GROUP", replyTo: ase ? ase.correo : "inaki.guerra@" + DOMINIO,
          subject: "Recordatorio: su visita de mañana a las " + r.hora + " · GR GROUP",
          body: "Hola, " + r.primer + ".\n\n" +
            "Le recordamos su visita de mañana, " + r.dia + ", a las " + r.hora + ", " + r.a + ".\n\n" +
            (ase ? "Su asesor es " + ase.nombre + ". " : "") + "Antes de la visita le mandamos por WhatsApp la ubicación exacta.\n\n" +
            "Si necesita cambiar la hora, conteste este correo" + (aTel ? " o escríbanos por WhatsApp: https://wa.me/52" + aTel : "") + ".\n\n" +
            "GR GROUP · Tu hogar ahora\nhttps://grgroups.mx" });
        r.correoOk = true;
      } catch (e2) { console.warn("recordatorio correo cliente: " + e2.message); }
    }
    props.setProperty(marca, String(ahora.getTime()));
    clientes++;
    (a.length ? a : []).forEach(function (c) { (porAsesor[c] = porAsesor[c] || []).push(r); });
  });
  // 2) al asesor: un correo con un botón de WhatsApp por cliente, ya escrito
  Object.keys(porAsesor).forEach(function (c) {
    var l = porAsesor[c], u = eq[c], yo = String(u.nombre || "").split(" ")[0], lineas = [];
    l.forEach(function (r) {
      var txt = "Hola, " + r.primer + ", le escribe " + yo + " de GR GROUP. Le recuerdo su visita de mañana, " + r.dia + ", a las " + r.hora + ", " + r.a + ". ¿Me confirma si sigue en pie? En un momento le mando la ubicación exacta.";
      lineas.push("- " + r.hora + ": " + r.nombre + " · " + r.casa + " · " + r.estado + (r.correoOk ? " (ya le llegó el recordatorio por correo)" : "") +
        (r.tel ? "\n  Mandarle el recordatorio por WhatsApp: https://wa.me/52" + r.tel + "?text=" + encodeURIComponent(txt) : "\n  No tiene teléfono registrado."));
    });
    try { enviarPush_([c], "Recordatorios de mañana", l.length + (l.length === 1 ? " visita" : " visitas") + " mañana. Abre tu correo para mandarles el recordatorio por WhatsApp.", "agenda"); } catch (e3) {}
    if (MailApp.getRemainingDailyQuota() < 1) { return; }
    try {
      MailApp.sendEmail({ to: c, name: "GR GROUP", subject: "Mañana: " + l.length + (l.length === 1 ? " visita" : " visitas") + " para recordar",
        body: "Hola, " + yo + ".\n\nEstas visitas son mañana. Toca el enlace de cada cliente para mandarle el recordatorio por WhatsApp, ya escrito:\n\n" +
          lineas.join("\n\n") + "\n\nÁbrelas en el portal: " + PORTAL_URL + "#agenda\n" });
    } catch (e4) { console.warn("recordatorio correo asesor: " + e4.message); }
  });
  return { ok: true, clientes: clientes };
}

/** Córrela UNA vez desde el editor (Ejecutar): deja el recordatorio de visitas funcionando solo todos los días a las 10:00. */
function activarRecordatorios() {
  var ya = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
  if (ya.indexOf("recordatoriosClientes") < 0) { ScriptApp.newTrigger("recordatoriosClientes").timeBased().atHour(10).nearMinute(0).everyDays(1).inTimezone(ZONA).create(); }
  Logger.log("Listo. Todos los días a las 10:00 se recuerdan las visitas del día siguiente: correo al cliente que dejó correo y, al asesor, sus botones de WhatsApp.");
}

function preferencias_(u, c) {
  var props = PropertiesService.getScriptProperties();
  if (c.correoDiario === false) { props.setProperty("nocorreo:" + u.correo, "1"); }
  if (c.correoDiario === true) { props.deleteProperty("nocorreo:" + u.correo); }
  return { ok: true, correoDiario: !props.getProperty("nocorreo:" + u.correo) };
}


/* ---------- Avisos al celular y la compu (Firebase Cloud Messaging) ----------
 * Iñaki pegó la cuenta de servicio de Firebase en Propiedades del script como FCM_CUENTA (nunca en el código).
 * Cada dispositivo que activa avisos guarda aquí su token ("push:<huella>"). Avisos que manda:
 *  - Cita en la siguiente hora (a quien la lleva), revisado cada 10 minutos por el activador avisosPush.
 *  - Prospecto nuevo sin asesor (a asesores y Dirección).
 *  - Prospecto que te asignan o te comparten.
 *  - Resumen de tu día a las 7:30 (junto con el correo diario). */
var PORTAL_URL = "https://grgroups.mx/portal/";

function pushCuenta_() {
  var raw = PropertiesService.getScriptProperties().getProperty("FCM_CUENTA"), o;
  if (!raw) { return null; }
  try { o = JSON.parse(raw); } catch (e) { return null; }
  return o && o.client_email && o.private_key && o.project_id ? o : null;
}

function fcmAcceso_() {
  var cache = CacheService.getScriptCache(), t = cache.get("fcm:acceso"), c, ahora, b64, cab, cue, firma, r;
  if (t) { return t; }
  c = pushCuenta_(); if (!c) { return null; }
  ahora = Math.floor(Date.now() / 1000);
  b64 = function (x) { return Utilities.base64EncodeWebSafe(x).replace(/=+$/, ""); };
  cab = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  cue = b64(JSON.stringify({ iss: c.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: ahora, exp: ahora + 3600 }));
  firma = b64(Utilities.computeRsaSha256Signature(cab + "." + cue, c.private_key));
  r = UrlFetchApp.fetch("https://oauth2.googleapis.com/token", { method: "post", muteHttpExceptions: true,
    payload: { grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: cab + "." + cue + "." + firma } });
  if (r.getResponseCode() !== 200) { console.warn("FCM: no se obtuvo acceso (" + r.getResponseCode() + ")"); return null; }
  t = JSON.parse(r.getContentText()).access_token;
  cache.put("fcm:acceso", t, 3000);
  return t;
}

function llavePush_(token) { return "push:" + huella_(String(token)).slice(0, 32); }

function pushGuardar_(u, token, disp) {
  token = String(token || "");
  if (token.length < 20 || token.length > 500) { return { ok: false, error: "No se pudo activar en este dispositivo." }; }
  PropertiesService.getScriptProperties().setProperty(llavePush_(token), JSON.stringify({ c: u.correo, t: token, d: String(disp || "").slice(0, 40), a: iso_(new Date()) }));
  return { ok: true };
}

function pushQuitar_(u, token) {
  var props = PropertiesService.getScriptProperties(), k = llavePush_(token || ""), o = null;
  try { o = JSON.parse(props.getProperty(k) || "null"); } catch (e) { o = null; }
  if (o && o.c === u.correo) { props.deleteProperty(k); }
  return { ok: true };
}

function pushProbar_(u) {
  if (!pushCuenta_()) { return { ok: false, error: "Los avisos aún no están configurados en el servidor." }; }
  var n = enviarPush_([u.correo], "Avisos activos", "Así te llegarán los avisos del portal de GR GROUP.", "midia");
  return n ? { ok: true, enviados: n } : { ok: false, error: "No se pudo mandar el aviso. Vuelve a activar los avisos en este dispositivo." };
}

/** Manda un aviso a cada dispositivo activado de esas personas. Devuelve a cuántos llegó. */
function enviarPush_(correos, titulo, cuerpo, ancla) {
  var c = pushCuenta_(); if (!c || !correos || !correos.length) { return 0; }
  var props = PropertiesService.getScriptProperties(), todo = props.getProperties(), k, o, reqs = [], llaves = [], acc = null, n = 0;
  for (k in todo) {
    if (!todo.hasOwnProperty(k) || k.indexOf("push:") !== 0) { continue; }
    try { o = JSON.parse(todo[k]); } catch (e) { o = null; }
    if (!o || correos.indexOf(o.c) < 0) { continue; }
    if (!acc) { acc = fcmAcceso_(); if (!acc) { return 0; } }
    reqs.push({ url: "https://fcm.googleapis.com/v1/projects/" + c.project_id + "/messages:send", method: "post", contentType: "application/json",
      headers: { Authorization: "Bearer " + acc }, muteHttpExceptions: true,
      payload: JSON.stringify({ message: { token: o.t, webpush: {
        notification: { title: String(titulo).slice(0, 80), body: String(cuerpo).slice(0, 240), icon: "https://grgroups.mx/icons/cliente-192.png" },
        fcm_options: { link: PORTAL_URL + "#" + (ancla || "midia") } } } }) });
    llaves.push(k);
  }
  if (!reqs.length) { return 0; }
  UrlFetchApp.fetchAll(reqs).forEach(function (r, i) {
    var code = r.getResponseCode();
    if (code === 200) { n++; return; }
    // El dispositivo ya no existe (desinstaló, borró datos o quitó el permiso): se olvida su token.
    if (code === 404 || /UNREGISTERED/.test(r.getContentText())) { props.deleteProperty(llaves[i]); }
    else { console.warn("FCM " + code + ": " + r.getContentText().slice(0, 200)); }
  });
  return n;
}

/** La llama el activador cada 10 minutos: avisa de citas en la siguiente hora y de prospectos nuevos sin asesor. */
function avisosPush() {
  try { avisosCitasWeb(); } catch (e) { console.warn("citas web: " + e.message); }   // por si aún no está su activador de 5 minutos
  if (!pushCuenta_()) { return { ok: false }; }
  var props = PropertiesService.getScriptProperties(), todo = props.getProperties(), hay = false, k;
  for (k in todo) { if (todo.hasOwnProperty(k) && k.indexOf("push:") === 0) { hay = true; break; } }
  if (!hay) { return { ok: true, enviados: 0 }; }
  var ahora = new Date(), ya = iso_(ahora), lim = iso_(new Date(ahora.getTime() + 70 * 60000)), hace3 = Date.now() - 3 * 86400000, eq = equipo_(), env = 0;
  for (k in todo) { if (todo.hasOwnProperty(k) && k.indexOf("pn:") === 0 && +todo[k] < hace3) { props.deleteProperty(k); } }   // marcas viejas
  function una(clave, fn) { var m = "pn:" + huella_(clave).slice(0, 24); if (todo[m] || props.getProperty(m)) { return; } props.setProperty(m, String(Date.now())); env += fn(); }
  function horaTxt(iso) { var h = +iso.slice(11, 13), m = iso.slice(14, 16); return (h % 12 || 12) + ":" + m + (h < 12 ? " am" : " pm"); }
  function de(x) { return [x.asesor, x.asesor2].filter(function (c, i, l) { return c && eq[c] && l.indexOf(c) === i; }); }
  var pros = prospectos_();
  pros.forEach(function (p) {
    if (!p.cita || (p.horaPorAcordar && !p.citaManual) || p.estado === "Cancelada" || p.cita <= ya || p.cita > lim) { return; }
    var a = de(p);
    if (a.length) { una("1h|P|" + p.clave + "|" + p.cita, function () { return enviarPush_(a, "Visita a las " + horaTxt(p.cita), p.nombre + (p.casa ? " · " + p.casa : "") + (p.estado ? " · " + p.estado : ""), ancla_("agenda", "p", p.clave)); }); }
  });
  var procs = []; try { procs = citas_(); } catch (e) { procs = []; }
  procs.forEach(function (c) {
    if (!c.cita || c.estado === "Cancelada" || c.cita <= ya || c.cita > lim) { return; }
    var a = de(c);
    if (a.length) { una("1h|C|" + c.clave + "|" + c.cita, function () { return enviarPush_(a, c.tipo + " a las " + horaTxt(c.cita), c.nombre + (c.casa ? " · " + c.casa : "") + (c.lugar ? " · " + c.lugar : ""), ancla_("agenda", "c", c.clave)); }); }
  });
  var desde = iso_(new Date(ahora.getTime() - 2 * 3600000)), avisar = Object.keys(eq).filter(function (c) { return eq[c].rol === "Asesor" || eq[c].rol === "Dirección"; });
  pros.forEach(function (p) {
    if (p.asesor || p.asesor2 || (p.registro || "") < desde || p.etapa === "Cerrado" || p.etapa === "Perdido") { return; }
    una("np|" + p.clave, function () { return enviarPush_(avisar, "Prospecto nuevo sin asesor", p.nombre + (p.busca ? " · " + p.busca : "") + (p.casa ? " · " + p.casa : ""), ancla_("prospectos", "p", p.clave)); });
  });
  try { env += avisosBusquedas_(eq, props, todo); } catch (e) {}
  return { ok: true, enviados: env };
}

/* Casa nueva para una búsqueda: mismo cruce que la pantalla (operación, disponible, precio, recámaras, zona y crédito).
   La primera vez que ve una búsqueda solo anota qué casas ya le quedaban, para no avisar de golpe de las de siempre. */
function sinAcento_(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
var CRED_ = [["fov", /fovissste/], ["cof", /cofinavit/], ["inf", /infonavit/], ["ban", /banc/], ["con", /contado|recurso(s)? propio|efectivo/]];
function credCliente_(t) {
  t = sinAcento_(t);
  var l = CRED_.filter(function (x) { return x[1].test(t); }).map(function (x) { return x[0]; });
  if (l.indexOf("cof") >= 0 && l.indexOf("inf") >= 0) { l.splice(l.indexOf("inf"), 1); }
  return l;
}
function aceptaCred_(txt, k) {
  var t = sinAcento_(txt);
  if (k === "con") { return "si"; }
  if (!t || /por confirmar|no especificado|no aplica/.test(t) && !/cualquier|todos/.test(t)) { return "?"; }
  if (/solo (de )?contado|no se aceptan creditos|sin credito/.test(t)) { return "no"; }
  if (new RegExp("no " + { fov: "fovissste", cof: "cofinavit", inf: "infonavit", ban: "banc" }[k]).test(t)) { return "no"; }
  if (/cualquier credito|todos los creditos|acepta todos/.test(t)) { return "si"; }
  if (k === "cof" && /cofinavit/.test(t)) { return "si"; }
  if (k === "inf" && /infonavit/.test(t) && !/^solo cofinavit/.test(t)) { return "si"; }
  if (k === "ban" && /banc/.test(t)) { return "si"; }
  if (k === "fov" && /fovissste/.test(t)) { return "si"; }
  if (/^se aceptan creditos\.?$/.test(t)) { return "?"; }
  if (k === "cof" && /infonavit/.test(t) && /banc/.test(t)) { return "?"; }
  return /infonavit|fovissste|cofinavit|banc|solo/.test(t) ? "no" : "?";
}
/** Casas que hoy le quedan a la búsqueda (las confirmadas, sin las de crédito en duda). */
function casasBusqueda_(b, casas) {
  var zonas = sinAcento_(b.zona).split(/[,;\/]| o | y /).map(function (z) { return z.replace(/^\s+|\s+$/g, ""); }).filter(function (z) { return z.length > 2; });
  var ks = b.op === "Renta" ? [] : credCliente_(b.credito);
  return casas.filter(function (c) {
    if (!/dispon/i.test(c.estatus || "")) { return false; }
    if ((b.op === "Renta") !== /renta/i.test(c.op || "")) { return false; }
    if (b.pres && c.precio && c.precio > b.pres * 1.05) { return false; }
    if (b.rec && parseInt(c.rec, 10) && parseInt(c.rec, 10) < b.rec) { return false; }
    if (zonas.length) { var cz = sinAcento_(c.zona + " " + c.casa); if (!zonas.some(function (z) { return cz.indexOf(z) >= 0; })) { return false; } }
    if (!ks.length) { return true; }
    return ks.some(function (k) { return aceptaCred_(c.credito, k) === "si"; });
  });
}
function avisosBusquedas_(eq, props, todo) {
  var inv = inventario_(false), casas = (inv && inv.casas) || [], env = 0, vivas = {};
  if (!casas.length) { return 0; }
  var dir = Object.keys(eq).filter(function (c) { return eq[c].rol === "Dirección"; });
  busquedas_().forEach(function (b) {
    if (!abiertaBus_(b)) { return; }
    var llave = "bc:" + b.folio, antes = todo[llave] === undefined ? null : String(todo[llave]).split(",").filter(Boolean);
    vivas[llave] = 1;
    var hoy = casasBusqueda_(b, casas), codes = hoy.map(function (c) { return c.code; });
    var nuevas = antes === null ? [] : hoy.filter(function (c) { return antes.indexOf(c.code) < 0; });
    if (antes === null || codes.join(",") !== antes.join(",")) { props.setProperty(llave, codes.join(",").slice(0, 8000)); }
    if (!nuevas.length) { return; }
    var a = b.asesor && eq[b.asesor] ? [b.asesor] : dir;
    if (!a.length) { return; }
    var c0 = nuevas[0], resto = nuevas.length > 1 ? " y " + (nuevas.length - 1) + " más" : "";
    env += enviarPush_(a, "Casa nueva para " + b.nombre, c0.code + " · " + c0.casa + resto + " le queda a " + b.folio + ". Toca para verla.", ancla_("busquedas", "b", b.folio));
  });
  for (var k in todo) { if (todo.hasOwnProperty(k) && k.indexOf("bc:") === 0 && !vivas[k]) { props.deleteProperty(k); } }   // búsquedas cerradas
  return env;
}

/** Manda un aviso a cada persona de la lista menos a quien hizo el cambio (sin repetir). Nunca rompe el guardado. */
function avisar_(correos, u, titulo, cuerpo, ancla) {
  var n = (correos || []).filter(function (x, i, l) { return x && x !== "Todos" && x !== u.correo && l.indexOf(x) === i; });
  try { if (n.length) { enviarPush_(n, titulo, cuerpo, ancla); } } catch (e) {}
  return n;
}
/** El aviso para quien hizo el cambio: lo mismo, con a quién más se le avisó. Uno solo por cambio. */
function avisoYo_(u, titulo, cuerpo, ancla, avisados) {
  var a = (avisados || []).filter(function (x, i, l) { return x && x !== u.correo && l.indexOf(x) === i; }), nom = function (x) { return String(((u.equipo || {})[x] || {}).nombre || x).split(" ")[0]; };
  var txt = !a.length ? "" : a.length > 3 ? " · Avisé a " + a.length + " personas del equipo" : " · Avisé a " + (a.length === 1 ? nom(a[0]) : a.slice(0, -1).map(nom).join(", ") + " y " + nom(a[a.length - 1]));
  try { enviarPush_([u.correo], titulo, cuerpo + txt, ancla); } catch (e) {}
}
function fechaAviso_(x) { return String(x || "").slice(0, 16).replace("T", " "); }

/** Avisa a quien le asignan o comparten un prospecto y a quien ya estaba dentro si se agenda o cambia la visita (nunca a quien lo hizo). */
function avisarAsignado_(it, u, antes, citaAntes) {
  var dentro = [it.asesor, it.asesor2].filter(Boolean), nuevos = dentro.filter(function (x) { return antes.indexOf(x) < 0; });
  var cita = it.citaManual && it.cita ? fechaAviso_(it.cita) : "", detalle = it.nombre + (it.casa ? " · " + it.casa : "");
  if (cita) {
    var cambio = cita !== fechaAviso_(citaAntes), tYo = !cambio ? "Agregaste a alguien a la visita" : citaAntes ? "Cambió la visita" : "Visita agendada";
    var anV = ancla_("agenda", "p", it.clave);
    var av = avisar_(nuevos, u, "Te agregaron a una visita", detalle + " · " + cita, anV);
    if (cambio) { av = av.concat(avisar_(dentro.filter(function (x) { return nuevos.indexOf(x) < 0; }), u, tYo, detalle + " · " + cita, anV)); }
    if (cambio || av.length) { avisoYo_(u, tYo, detalle + " · " + cita, anV, av); }
  } else if (nuevos.length) {
    var cuerpoP = it.nombre + (it.busca ? " · " + it.busca : "") + (it.casa ? " · " + it.casa : "");
    avisoYo_(u, nuevos.indexOf(u.correo) >= 0 && nuevos.length === 1 ? "Prospecto a tu nombre" : "Prospecto asignado", cuerpoP, ancla_("prospectos", "p", it.clave), avisar_(nuevos, u, "Te asignaron un prospecto", cuerpoP, ancla_("prospectos", "p", it.clave)));
  }
}

/* ======================= Editor de recorridos 3D ======================= */
/* Lo usa https://grgroups.mx/portal/editor/. Cada vez que alguien publica desde el editor se agrega un renglón R-xxxx
 * a la pestaña "Recorridos" con el recorrido completo (JSON comprimido).
 * Nunca se cambian ni se borran renglones: así se puede regresar a cualquier versión.
 */
var T_REC = "Recorridos", REC_PARTE = 45000, REC_PARTES = 8;   // una celda aguanta 50 mil caracteres; si no cabe, sigue en la columna de al lado
ENC[T_REC] = ["ID", "Fecha", "Código GR", "Por", "Nota", "Base", "Datos", "Datos 2", "Datos 3", "Datos 4", "Datos 5", "Datos 6", "Datos 7", "Datos 8"];

function numR_(id) { return +(String(id || "").match(/^R-(\d+)$/) || [])[1] || 0; }
function recCode_(c) { c = String(c || "").toUpperCase(); return /^GR-\d{3,4}$/.test(c) ? c : ""; }

/** Los renglones de la pestaña sin los datos pesados: [{fila, v, fecha, code, por, nota}], del más viejo al más nuevo. */
function recLista_() {
  var sh = hoja_(T_REC), out = [], i, v;
  if (!sh || sh.getLastRow() < 2) { return out; }
  v = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
  for (i = 0; i < v.length; i++) {
    if (numR_(v[i][0])) { out.push({ fila: i + 2, v: String(v[i][0]), fecha: v[i][1], code: String(v[i][2]), por: String(v[i][3] || ""), nota: String(v[i][4] || "") }); }
  }
  return out;
}
// Cada pedazo se guarda con una "p" adelante, para que la hoja no lo confunda con una fórmula o un número.
function recDatos_(fila) { return hoja_(T_REC).getRange(fila, 7, 1, REC_PARTES).getValues()[0].map(function (x) { return String(x).slice(1); }).join(""); }
function recUltima_(lista, code) { var i; for (i = lista.length - 1; i >= 0; i--) { if (lista[i].code === code) { return lista[i]; } } return null; }
function recNombre_(u, correo) { var x = u.equipo && u.equipo[correo]; return (x && x.nombre) || correo; }

/** Guarda una versión nueva del recorrido y le avisa a GitHub para que la publique. */
function recorridoGuardar_(u, p) {
  if (!puedeInv_(u)) { return { ok: false, error: "Solo Dirección y empleados pueden editar los recorridos." }; }
  var code = recCode_(p.code), datos = String(p.datos || ""), nota = String(p.nota || "").replace(/\s+/g, " ").replace(/^[\s=+@\-]+/, "").slice(0, 140);
  if (!code) { return { ok: false, error: "Código de casa no válido." }; }
  if (!/^H4sI[A-Za-z0-9+\/]+={0,2}$/.test(datos)) { return { ok: false, error: "El recorrido llegó incompleto. Intenta otra vez." }; }
  if (datos.length > REC_PARTE * REC_PARTES) { return { ok: false, error: "El recorrido es demasiado grande para guardarse." }; }
  var lock = LockService.getScriptLock(), id; lock.waitLock(20000);
  try {
    var sh = hojaCrear_(T_REC), lista = recLista_(), ult = recUltima_(lista, code), mx = 0, i, row, x;
    if (!p.forzar && numR_(ult && ult.v) > numR_(p.base)) {
      return { ok: false, choque: true, v: ult.v, por: recNombre_(u, ult.por), error: "Alguien más publicó este recorrido después de que lo abriste." };
    }
    for (i = 0; i < lista.length; i++) { mx = Math.max(mx, numR_(lista[i].v)); }
    id = "R-" + ("000" + (mx + 1)).slice(-Math.max(4, String(mx + 1).length));
    row = [id, new Date(), code, u.correo, nota, numR_(p.base) ? String(p.base) : ""];
    for (i = 0; i < REC_PARTES; i++) { x = datos.substr(i * REC_PARTE, REC_PARTE); row.push(x ? "p" + x : ""); }
    sh.appendRow(row);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return { ok: true, v: id, web: publicarWeb_() };
}

function recorridoVersiones_(u, code) {
  if (!puedeInv_(u)) { return { ok: false, error: "Solo Dirección y empleados pueden editar los recorridos." }; }
  code = recCode_(code);
  return { ok: true, lista: recLista_().filter(function (r) { return r.code === code; }).map(function (r) {
    var d = fecha_(r.fecha);
    return { v: r.v, fecha: d ? Utilities.formatDate(d, ZONA, "dd/MM/yyyy HH:mm") : "", por: recNombre_(u, r.por), nota: r.nota };
  }) };
}

function recorridoVersion_(u, code, v) {
  if (!puedeInv_(u)) { return { ok: false, error: "Solo Dirección y empleados pueden editar los recorridos." }; }
  code = recCode_(code);
  var r = recLista_().filter(function (x) { return x.code === code && x.v === String(v); })[0];
  return r ? { ok: true, v: r.v, datos: recDatos_(r.fila) } : { ok: false, error: "No encontré esa versión." };
}

/** Lectura pública para GitHub: la última versión de cada casa publicada después de "desde" (sin quién ni nota). */
function recorridosWeb_(desde) {
  var d = numR_(desde), ult = {}, k, out = [], peso = 0, x;
  recLista_().forEach(function (r) { ult[r.code] = r; });
  var L = []; for (k in ult) { if (ult.hasOwnProperty(k) && numR_(ult[k].v) > d) { L.push(ult[k]); } }
  L.sort(function (a, b) { return numR_(a.v) - numR_(b.v); });
  for (k = 0; k < L.length; k++) {   // de a poco: lo que no quepa en esta respuesta sale en la siguiente vuelta
    x = recDatos_(L[k].fila); peso += x.length;
    if (out.length && peso > 3000000) { break; }
    out.push({ v: L[k].v, code: L[k].code, datos: x });
  }
  return { ok: true, recorridos: out };
}

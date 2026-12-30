/* GR GROUP · visitas por el enlace de cada campaña, para la sección "Campañas" del portal del equipo.
   El enlace de un video lleva utm_campaign (la campaña) y utm_source (el video). Cuando alguien entra con él se cuenta
   una vez, y otra si agenda o abre WhatsApp en cualquier página del sitio dentro de los 7 días siguientes.
   Una campaña o un video nuevo sale solo en el portal con su primera visita: aquí no hay que tocar nada.
   No manda ningún dato de la persona, solo los dos nombres del enlace. Lo que recuerda se queda en su navegador (localStorage "grCam").
   No cuenta el modo de prueba (?prueba=1), el modo asesor ni los robots. */
(function () {
  "use strict";
  var API = "https://script.google.com/macros/s/AKfycbw1nBevj6yKENdHaZpmfX7NDXIyVy29pCxW2iJyq2JuKt0vdwCwK4ElHrUq5Boqntz1sA/exec";
  var DIAS = 7, M = null;
  function limpio(t) {
    t = String(t || "").toLowerCase();
    if (t.normalize) { t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
    t = t.replace(/[^a-z0-9_]+/g, "-").replace(/^[^a-z]+/, "").slice(0, 40).replace(/[-_]+$/, "");
    return t.length > 1 ? t : "";
  }
  function dato(n) {
    var m = new RegExp("[?&]" + n + "=([^&#]*)", "i").exec(location.search || "");
    if (!m) { return ""; }
    try { return limpio(decodeURIComponent(m[1].replace(/\+/g, " "))); } catch (e) { return ""; }
  }
  function lee() { try { return JSON.parse(localStorage.getItem("grCam") || "{}") || {}; } catch (e) { return M || {}; } }
  function guarda(o) { M = o; try { localStorage.setItem("grCam", JSON.stringify(o)); } catch (e) {} }
  function omite() {
    var p = /[?&]prueba=1(&|$)/.test(location.search);
    try { p = p || sessionStorage.getItem("grPrueba") === "1"; } catch (e) {}
    return p || window.ASESOR === true || !navigator.sendBeacon || navigator.webdriver ||
      /bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-external|headless|lighthouse|preview/i.test(navigator.userAgent || "");
  }
  /* que: "entra" o "contacta"; cada una, una vez por persona (navegador) y video */
  function cuenta(que) {
    var o = lee(), k, d;
    if (!o.c || !o.v || omite()) { return; }
    if (que === "contacta" && !(Date.now() - o.t < DIAS * 864e5)) { return; }
    k = que.charAt(0) + ":" + o.c + ":" + o.v; d = o.ya || {};
    if (d[k]) { return; }
    try { if (!navigator.sendBeacon(API, new Blob([JSON.stringify({ accion: "campana", campana: o.c, video: o.v, que: que })], { type: "text/plain" }))) { return; } } catch (e) { return; }
    d[k] = 1; o.ya = d; guarda(o);
  }
  function llega() {
    var c = dato("utm_campaign"), o;
    if (!c || omite()) { return; }
    o = lee(); o.c = c; o.v = dato("utm_source") || "enlace"; o.t = Date.now(); guarda(o);
    cuenta("entra");
  }
  /* si el navegador carga la página antes de que la persona la vea, espera a que la vea */
  if (document.visibilityState && document.visibilityState !== "visible") {
    document.addEventListener("visibilitychange", function f() { if (document.visibilityState === "visible") { document.removeEventListener("visibilitychange", f); llega(); } });
  } else { llega(); }
  /* cualquier botón de WhatsApp con nuestro número (los de compartir no llevan número y no cuentan) */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (a && /^https?:\/\/(wa\.me\/\d{8,}|(api|web)\.whatsapp\.com\/send\/?\?(.*&)?phone=\d{8,})/i.test(a.href)) { cuenta("contacta"); }
  }, true);
  /* la agenda de index.html la llama cuando la cita queda guardada */
  window.grContacto = function () { cuenta("contacta"); };
})();

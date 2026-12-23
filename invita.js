/* GR GROUP · avisos discretos según lo que hace la persona en la casa.
   Todo se queda en su navegador (localStorage y sessionStorage); no se manda nada.
   - Volvió a una casa que ya había visto: "¿Te gustaría verla en persona?"
   - Ya vio varias casas en esta visita: "¿Te ayudamos a escoger?"
   - La casa tiene recorrido 3D y no lo ha abierto, después de ver fotos: "¿Te gustaría recorrerla?"
   - Vio varias fotos, bajó hasta el final o lleva rato: "¿Quieres agendar una visita?"
   Sin patinar: uno por casa abierta, máximo 2 por visita al sitio, al menos 90 s entre uno y otro.
   Si lo cierra, ese aviso no vuelve a salir para esa casa y no sale ninguno más en esa visita.
   Si ya tocó WhatsApp o "Agendar visita", no sale ninguno en 7 días.
   El aviso del final del recorrido 3D (tour: true) sigue aparte.
   Uso: grInvite({ code, wa, nombre, r3d, arriba, abajo, tour, ms, titulo, texto }) -> función para cancelarlo.
   window.grSenal("foto", n) cuenta fotos vistas. Las páginas lo arrancan solas con window.GR_INV. */
(function () {
  "use strict";
  var CSS =
    ".grinv{position:fixed;z-index:2147483000;right:16px;bottom:20px;width:340px;max-width:calc(100% - 24px);box-sizing:border-box;" +
    "background:#fff;color:#181B2E;border-radius:12px;border-top:4px solid #FD6617;box-shadow:0 18px 48px rgba(24,27,46,.28),0 2px 8px rgba(24,27,46,.12);" +
    "padding:16px 16px 16px 18px;font-family:inherit;opacity:0;transform:translateY(16px);transition:opacity .3s ease,transform .3s cubic-bezier(.23,1,.32,1);pointer-events:none}" +
    ".grinv.arriba{top:84px;bottom:auto;transform:translateY(-16px)}" +
    ".grinv.on{opacity:1;transform:none;pointer-events:auto}" +
    ".grinv b{display:block;font-size:17px;line-height:1.25;font-weight:800;margin:0 34px 4px 0;color:#181B2E}" +
    ".grinv p{margin:0 0 12px;font-size:15px;line-height:1.4;color:#3D4256}" +
    ".grinv a{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;border-radius:10px;background:#0B7F40;color:#fff;" +
    "font-size:16px;font-weight:700;text-decoration:none;padding:0 14px}" +
    ".grinv a:hover{background:#086A35}.grinv a.t3{background:#181B2E}.grinv a.t3:hover{background:#2A2F48}.grinv a.t3 svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}.grinv a svg{width:20px;height:20px;fill:currentColor;flex:none}" +
    ".grinv button{position:absolute;top:6px;right:6px;width:40px;height:40px;border:0;background:transparent;color:#545A6D;font-size:26px;line-height:1;" +
    "border-radius:8px;cursor:pointer;font-family:inherit}" +
    ".grinv button:hover{background:#EEF0F6;color:#181B2E}" +
    ".grinv a:focus-visible,.grinv button:focus-visible{outline:3px solid #FD6617;outline-offset:2px}" +
    "@media (max-width:599px){.grinv{left:12px;right:12px;width:auto;max-width:none;bottom:calc(86px + env(safe-area-inset-bottom))}.grinv.arriba{top:76px;bottom:auto}}" +
    "@media (prefers-reduced-motion:reduce){.grinv{transition:opacity .2s ease;transform:none}.grinv.arriba{transform:none}}";
  var WA_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';
  var timer = null, box = null, cur = null, gen = 0;
  /* cuenta la vista de la ficha o del recorrido 3D (una vez por casa y sesión) para el portal del equipo */
  var VISTAS_API = "https://script.google.com/macros/s/AKfycbw1nBevj6yKENdHaZpmfX7NDXIyVy29pCxW2iJyq2JuKt0vdwCwK4ElHrUq5Boqntz1sA/exec";
  var C3D = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>';
  var timer = null, box = null, cur = null, gen = 0, F = null;

  function ss(k, v) {
    try { if (v === undefined) { return window.sessionStorage.getItem(k); } window.sessionStorage.setItem(k, v); } catch (e) {}
    return null;
  }
  /* memoria larga en el navegador de la persona: casas vistas, avisos cerrados y si ya nos escribió */
  function ls() { try { return JSON.parse(window.localStorage.getItem("grB") || "{}") || {}; } catch (e) { return {}; } }
  function lsSet(o) { try { window.localStorage.setItem("grB", JSON.stringify(o)); } catch (e) {} }
  function sesion() { try { return JSON.parse(ss("grS") || "{}") || {}; } catch (e) { return {}; } }
  function sesionSet(o) { ss("grS", JSON.stringify(o)); }
  function key(o) { return o ? (o.tour ? o.code + "-3d" : o.code) : ""; }
  function seen(o) { return ss("grInv_" + key(o)) === "1"; }
  function mark(c) { if (c) { ss("grInv_" + c, "1"); } }
  function contacto() { var b = ls(); b.c = Date.now(); lsSet(b); var S = sesion(); S.contacto = 1; sesionSet(S); }
  function yaEscribio() { var b = ls(), S = sesion(); return !!S.contacto || (b.c && Date.now() - b.c < 7 * 864e5); }
  function css() {
    if (document.getElementById("grInvCss")) { return; }
    var s = document.createElement("style");
    s.id = "grInvCss"; s.appendChild(document.createTextNode(CSS));
    (document.head || document.body).appendChild(s);
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function hide() {
    if (!box) { return; }
    var b = box; box = null;
    b.className = b.className.replace(/ ?on\b/, "");
    setTimeout(function () { if (b.parentNode) { b.parentNode.removeChild(b); } }, 350);
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } }
  function cancel() { gen++; stop(); hide(); cur = null; F = null; }
  function cerrar(o, tipo) {
    var b = ls(); b.x = b.x || {}; b.x[o.code + ":" + tipo] = 1; lsSet(b);
    var S = sesion(); S.off = 1; sesionSet(S);
    mark(key(o)); cancel();
  }
  function onKey(e) { if (box && cur && (e.key === "Escape" || e.keyCode === 27)) { cerrar(cur, box.getAttribute("data-t") || "agenda"); } }

  /* al terminar el recorrido 3D: abre la misma ventana de agendar del sitio (con horarios) si la página la da */
  var CAL_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 3v4M16 3v4M4 10h16" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
  /* mientras no llegue el primer día con visitas (CITAS_DESDE en index.html), el texto lo dice; después queda como estaba */
  function conFecha(t) { return new Date() < new Date(2027, 0, 4) ? String(t).replace("Visitas todos los días", "Visitas a partir del 4 de enero, todos los días") : t; }
  function tourCta(o) {
    if (o.agenda) { return { tipo: "tour", titulo: o.titulo || "¿Te gustó? Conócela en persona", texto: conFecha(o.texto || "Elige día y hora, y te confirmamos al momento por WhatsApp."), href: o.agenda, label: "Agendar visita", mismo: true }; }
    return { tipo: "tour", titulo: o.titulo || "¿Te gustó? Conócela en persona", texto: o.texto || "Agenda tu visita por WhatsApp. Te contestamos al momento.", href: o.wa, label: "Agendar por WhatsApp" };
  }
  /* a: { tipo, titulo, texto, href, label, t3, mismo } */
  function show(o, a) {
    css(); hide();
    var d = document.createElement("div");
    d.className = "grinv" + (o.arriba ? " arriba" : "");
    d.setAttribute("role", "status");
    d.setAttribute("aria-live", "polite");
    d.setAttribute("data-t", a.tipo);
    if (o.abajo) { d.style.bottom = o.abajo; }
    d.innerHTML = "<b>" + esc(a.titulo) + "</b><p>" + esc(a.texto) + "</p>" +
      '<a href="' + esc(a.href) + '"' + (a.t3 ? ' class="t3" data-v3d="' + esc("Recorrido 3D: " + (o.nombre || "")) + '"' : (a.mismo ? "" : ' target="_blank" rel="noopener"')) + ">" + (a.t3 ? C3D : (a.mismo ? CAL_IC : WA_IC)) + "<span>" + esc(a.label) + "</span></a>" +
      '<button type="button" aria-label="Cerrar aviso">×</button>';
    d.getElementsByTagName("a")[0].onclick = function () { mark(key(o)); if (!a.t3) { contacto(); } setTimeout(cancel, 300); };
    d.getElementsByTagName("button")[0].onclick = function () { cerrar(o, a.tipo); };
    document.body.appendChild(d);
    box = d;
    mark(key(o));
    var S = sesion(); S.n = (S.n || 0) + 1; S.ult = Date.now(); sesionSet(S);
    setTimeout(function () { if (box === d) { d.className += " on"; } }, 30);
  }

  /* cuenta la vista de la ficha o del recorrido 3D (una vez por casa y sesión) para el portal del equipo */
  function vista(o) {
    if (!VISTAS_API || !o || !/^GR-\d{3}$/.test(o.code || "") || !navigator.sendBeacon) { return; }
    var k = "grVis_" + key(o);
    if (/[?&]prueba=1(&|$)/.test(location.search)) { ss("grPrueba", "1"); }
    if (ss(k) === "1" || ss("grPrueba") === "1") { return; } /* en modo de prueba no se cuenta */
    ss(k, "1");
    try { navigator.sendBeacon(VISTAS_API, new Blob([JSON.stringify({ accion: "vista", code: o.code, tipo: o.tour ? "3d" : "ficha" })], { type: "text/plain" })); } catch (e) {}
  }

  /* qué aviso toca ahora, según lo que ha hecho en esta casa */
  function elige(o) {
    var b = ls(), x = b.x || {}, S = sesion(), v = (b.v || {})[o.code] || {}, nom = o.nombre || "esta casa", t = F.t, fotos = F.fotos.length;
    function libre(tipo) { return !x[o.code + ":" + tipo]; }
    if (libre("vuelve") && F.visitas >= 2 && t >= 8) {
      return { tipo: "vuelve", titulo: "¿Te gustaría verla en persona?", texto: "Ya habías visto " + nom + ". Agenda una visita y te la enseñamos el día que te acomode.", href: o.wa, label: "Agendar por WhatsApp" };
    }
    if (libre("ayuda") && (S.fichas || []).length >= 4 && t >= 6 && !(S.n > 0)) {
      return { tipo: "ayuda", titulo: "¿Te ayudamos a escoger?", texto: "Dinos qué buscas y te mandamos por WhatsApp las casas que mejor te quedan.", href: o.waAyuda || o.wa, label: "Pedir ayuda por WhatsApp" };
    }
    if (o.r3d && libre("recorre") && !F.vio3d && (fotos >= 3 || t >= 15)) {
      return { tipo: "recorre", titulo: "¿Te gustaría recorrerla?", texto: "Entra a cada cuarto de " + nom + " en 3D desde tu celular, sin salir de casa.", href: o.r3d, label: "Recorrer en 3D", t3: true };
    }
    if (libre("agenda") && (fotos >= 5 || t >= 30 || (F.abajo && t >= 12) || (F.vio3d && t >= 10))) {
      return { tipo: "agenda", titulo: "¿Quieres agendar una visita?", texto: "Te enseñamos " + nom + " en persona. Te contestamos al momento por WhatsApp.", href: o.wa, label: "Agendar por WhatsApp" };
    }
    return null;
  }
  function puede() {
    var S = sesion();
    return !S.off && !yaEscribio() && (S.n || 0) < 2 && !(S.ult && Date.now() - S.ult < 90000);
  }

  function grInvite(o) {
    vista(o);
    cancel();
    if (!o || !o.wa || seen(o)) { return cancel; }
    cur = o;
    var g = gen;
    /* fin del recorrido 3D: el aviso de siempre, aparte */
    if (o.tour) {
      var left = o.ms || 120000, finEn = -1, step = 250;
      var tickT = function () {
        if (g !== gen) { return; }
        if (!document.hidden) {
          left -= step;
          if (finEn < 0) { var st = document.getElementById("stops"), bs = st ? st.getElementsByTagName("button") : []; if (bs.length > 1 && bs[bs.length - 1].getAttribute("aria-current") === "true") { finEn = 2500; } }
          if (finEn >= 0) { finEn -= step; if (finEn <= 0) { timer = null; if (!yaEscribio()) { show(o, tourCta(o)); } return; } }
          if (left <= 0) { timer = null; if (!yaEscribio()) { show(o, tourCta(o)); } return; }
        }
        timer = setTimeout(tickT, step);
      };
      timer = setTimeout(tickT, step);
      return cancel;
    }
    /* casas vistas: una visita nueva si pasaron más de 30 min desde la última vez */
    var b = ls(), v; b.v = b.v || {}; v = b.v[o.code] || { n: 0, t: 0 };
    if (Date.now() - v.t > 30 * 60000) { v.n++; } v.t = Date.now(); b.v[o.code] = v;
    var ks = Object.keys(b.v); if (ks.length > 80) { ks.sort(function (p, q) { return b.v[p].t - b.v[q].t; }); delete b.v[ks[0]]; }
    lsSet(b);
    var S = sesion(); S.fichas = S.fichas || []; if (S.fichas.indexOf(o.code) === -1) { S.fichas.push(o.code); } sesionSet(S);
    F = { t: 0, fotos: [], vio3d: false, abajo: false, visitas: v.n };
    function tick() {
      if (g !== gen) { return; }
      if (!document.hidden) {
        F.t++;
        if (puede()) { var a = elige(o); if (a) { timer = null; show(o, a); return; } }
      }
      timer = setTimeout(tick, 1000);
    }
    timer = setTimeout(tick, 1000);
    return cancel;
  }
  function senal(tipo, n) {
    if (!F) { return; }
    if (tipo === "foto" && F.fotos.indexOf(n) === -1) { F.fotos.push(n); }
    if (tipo === "3d") { F.vio3d = true; }
    if (tipo === "abajo") { F.abajo = true; }
  }

  /* si la persona ya toca WhatsApp o "Agendar visita", los avisos sobran; si abre el 3D, ya lo vio */
  document.addEventListener("click", function (e) {
    var t = e.target;
    while (t && t !== document && !(t.tagName === "A" || t.tagName === "BUTTON")) { t = t.parentNode; }
    if (!t || t === document || (box && box.contains(t))) { return; }
    var h = t.getAttribute("href") || "", v = t.getAttribute("data-vis");
    if (/wa\.me|whatsapp|#visita-/.test(h) || v !== null) { contacto(); if (cur) { mark(key(cur)); cancel(); } return; }
    if (t.getAttribute("data-v3d") !== null || /recorrido\//.test(h) || t.id === "r3play") { senal("3d"); }
  }, true);
  /* bajó casi hasta el final de la casa (la página o la ficha que se desliza) */
  document.addEventListener("scroll", function (e) {
    if (!F) { return; }
    var el = e.target === document ? document.scrollingElement || document.documentElement : e.target;
    if (!el || !el.clientHeight) { return; }
    /* la galería de fotos que se desliza de lado: cada foto que llega a verse cuenta */
    if (el.className && /\bgal\b/.test(el.className) && el.clientWidth) { var fw = el.firstElementChild && el.firstElementChild.offsetWidth || el.clientWidth; senal("foto", Math.round(el.scrollLeft / fw)); return; }
    if (F.abajo || el.scrollHeight <= el.clientHeight + 40) { return; }
    if ((el.scrollTop + el.clientHeight) / el.scrollHeight > 0.75) { senal("abajo"); }
  }, true);
  document.addEventListener("keydown", onKey);

  window.grInvite = grInvite;
  window.grInviteCancel = cancel;
  window.grSenal = senal;
  if (window.GR_INV) {
    var go = function () { grInvite(window.GR_INV); };
    if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", go); } else { go(); }
  }
})();

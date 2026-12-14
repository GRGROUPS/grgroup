/* GR GROUP · aviso discreto para agendar visita por WhatsApp.
   Aparece una sola vez por casa en la sesión, después de un rato viendo la casa
   (solo cuenta el tiempo con la pestaña visible). Si la persona lo cierra, ya no
   vuelve a salir en esa sesión. Si ya tocó WhatsApp o "Agendar visita", no sale.
   El aviso del final del recorrido 3D es aparte: no lo bloquea haber visto o cerrado el de la casa.
   Uso: grInvite({ code, wa, ms, titulo, texto, arriba, abajo, tour }) -> función para cancelarlo.
   Las páginas de casa y de recorrido lo arrancan solas con window.GR_INV. */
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
    ".grinv a:hover{background:#086A35}.grinv a svg{width:20px;height:20px;fill:currentColor;flex:none}" +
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

  function ss(k, v) {
    try { if (v === undefined) { return window.sessionStorage.getItem(k); } window.sessionStorage.setItem(k, v); } catch (e) {}
    return null;
  }
  function off(o) { return !(o && o.tour) && ss("grInvOff") === "1"; }
  function key(o) { return o ? (o.tour ? o.code + "-3d" : o.code) : ""; }
  function seen(o) { return ss("grInv_" + key(o)) === "1"; }
  function mark(c) { if (c) { ss("grInv_" + c, "1"); } }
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
  function cancel() { gen++; stop(); hide(); cur = null; }
  function onKey(e) { if (box && (e.key === "Escape" || e.keyCode === 27)) { mark(key(cur)); ss("grInvOff", "1"); cancel(); } }

  function show(o) {
    if (off(o) || seen(o)) { return; }
    css(); hide();
    var d = document.createElement("div");
    d.className = "grinv" + (o.arriba ? " arriba" : "");
    d.setAttribute("role", "status");
    d.setAttribute("aria-live", "polite");
    if (o.abajo) { d.style.bottom = o.abajo; }
    d.innerHTML = "<b>" + esc(o.titulo || "¿Te gustaría conocerla en persona?") + "</b>" +
      "<p>" + esc(o.texto || "Agenda tu visita por WhatsApp. Te contestamos al momento.") + "</p>" +
      '<a href="' + esc(o.wa) + '" target="_blank" rel="noopener">' + WA_IC + "<span>Agendar por WhatsApp</span></a>" +
      '<button type="button" aria-label="Cerrar aviso">×</button>';
    d.getElementsByTagName("a")[0].onclick = function () { mark(key(o)); setTimeout(cancel, 300); };
    d.getElementsByTagName("button")[0].onclick = function () { mark(key(o)); ss("grInvOff", "1"); cancel(); };
    document.body.appendChild(d);
    box = d;
    mark(key(o));
    setTimeout(function () { if (box === d) { d.className += " on"; } }, 30);
  }

  /* espera "ms" de tiempo con la página visible; en modo tour espera al último espacio del recorrido */
  function vista(o) {
    if (!VISTAS_API || !o || !/^GR-\d{3}$/.test(o.code || "") || !navigator.sendBeacon) { return; }
    var k = "grVis_" + key(o);
    if (ss(k) === "1") { return; }
    ss(k, "1");
    try { navigator.sendBeacon(VISTAS_API, new Blob([JSON.stringify({ accion: "vista", code: o.code, tipo: o.tour ? "3d" : "ficha" })], { type: "text/plain" })); } catch (e) {}
  }

  function grInvite(o) {
    vista(o);
    cancel();
    if (!o || !o.wa || off(o) || seen(o)) { return cancel; }
    cur = o;
    var g = gen, left = o.ms || 25000, finEn = -1, step = o.tour ? 250 : 1000;
    function fire() { if (g === gen) { timer = null; show(o); } }
    function tick() {
      if (g !== gen) { return; }
      if (!document.hidden) {
        left -= step;
        if (o.tour && finEn < 0) {
          var st = document.getElementById("stops"), bs = st ? st.getElementsByTagName("button") : [];
          if (bs.length > 1 && bs[bs.length - 1].getAttribute("aria-current") === "true") { finEn = 2500; }
        }
        if (finEn >= 0) { finEn -= step; if (finEn <= 0) { fire(); return; } }
        if (left <= 0) { fire(); return; }
      }
      timer = setTimeout(tick, step);
    }
    timer = setTimeout(tick, step);
    return cancel;
  }

  /* si la persona ya toca WhatsApp o "Agendar visita", el aviso sobra */
  document.addEventListener("click", function (e) {
    var t = e.target;
    while (t && t !== document && !(t.tagName === "A" || t.tagName === "BUTTON")) { t = t.parentNode; }
    if (!t || t === document || !cur || (box && box.contains(t))) { return; }
    var h = t.getAttribute("href") || "", v = t.getAttribute("data-vis");
    if (/wa\.me|whatsapp|#visita-/.test(h) || v !== null) { mark(key(cur)); cancel(); }
  }, true);
  document.addEventListener("keydown", onKey);

  window.grInvite = grInvite;
  window.grInviteCancel = cancel;
  if (window.GR_INV) {
    var go = function () { grInvite(window.GR_INV); };
    if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", go); } else { go(); }
  }
})();

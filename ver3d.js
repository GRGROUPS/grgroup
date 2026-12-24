/* GR GROUP · recorrido 3D (y tarjetas del equipo) en una ventana encima de la página.
   Cualquier enlace con data-v3d abre su recorrido aquí, y si apunta a /tarjeta/, la tarjeta, en una ventana más angosta; la X (o Esc, o Atrás) cierra y regresa a la ficha.
   En el catálogo (index.html) el historial lo lleva capaAbre/capaCierra; en las fichas de casa/, este mismo archivo. */
(function () {
  var ov, box, x, frame, opener, prevOverflow, mia = false, atras = false;
  var EASE = "cubic-bezier(.23,1,.32,1)";
  function build() {
    if (ov) { return; }
    var st = document.createElement("style");
    st.textContent =
      ".v3d{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;" +
      "padding:24px;background:rgba(24,27,46,.72);animation:v3dIn .2s " + EASE + "}" +
      ".v3d[hidden]{display:none}" +
      ".v3db{position:relative;width:100%;max-width:1180px;height:100%;max-height:860px;background:#181B2E;border-radius:24px;overflow:hidden;" +
      "box-shadow:0 24px 60px rgba(10,12,24,.4);animation:v3dUp .24s " + EASE + "}" +
      ".v3db iframe{display:block;width:100%;height:100%;border:0;background:#f4f1ea}" +
      ".v3dx{position:absolute;top:12px;right:14px;z-index:2;width:46px;height:46px;display:flex;align-items:center;justify-content:center;" +
      "padding:0;border:0;border-radius:50%;color:#181B2E;cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.7),rgba(244,246,252,.5));" +
      "-webkit-backdrop-filter:blur(18px) saturate(190%);backdrop-filter:blur(18px) saturate(190%);" +
      "box-shadow:0 10px 28px rgba(24,27,46,.22),inset 0 0 0 .5px rgba(255,255,255,.9),inset 0 1.5px 1.5px #fff,inset 0 -2px 4px rgba(255,255,255,.4);" +
      "transition:transform 140ms " + EASE + "}" +
      "@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.v3dx{background:#fff}}" +
      ".v3dx:active{transform:scale(.95)}.v3dx:focus-visible{outline:2px solid #FD6617;outline-offset:2px}" +
      ".v3dx svg{width:22px;height:22px}" +
      "@keyframes v3dIn{from{opacity:0}}@keyframes v3dUp{from{opacity:0;transform:translateY(12px) scale(.98)}}" +
      ".v3dt .v3db{max-width:600px}.v3dt .v3db iframe{background:#181B2E}" +
      "@media (max-width:700px){.v3d{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);background:#181B2E}" +
      ".v3db{max-height:none;border-radius:0;box-shadow:none}.v3dt .v3db{max-width:none}.v3dx{top:10px;right:10px}}" +
      "@media (prefers-reduced-motion:reduce){.v3d,.v3db{animation:none}}";
    document.head.appendChild(st);
    ov = document.createElement("div");
    ov.className = "v3d"; ov.hidden = true;
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    box = document.createElement("div"); box.className = "v3db";
    x = document.createElement("button");
    x.type = "button"; x.className = "v3dx"; x.setAttribute("aria-label", "Cerrar el recorrido");
    x.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    x.onclick = function () { close(); };
    box.appendChild(x); ov.appendChild(box);
    ov.addEventListener("click", function (e) { if (e.target === ov) { close(); } });
    document.body.appendChild(ov);
  }
  function esTarjeta(u) { return String(u).indexOf(location.origin + "/tarjeta/") === 0; }
  function open(url, title, from) {
    var tj = esTarjeta(url), nom = title || (tj ? "Tarjeta de presentación" : "Recorrido 3D");
    build();
    ov.className = tj ? "v3d v3dt" : "v3d";
    x.setAttribute("aria-label", tj ? "Cerrar la tarjeta" : "Cerrar el recorrido");
    if (window.grInviteCancel) { try { window.grInviteCancel(); } catch (e) {} }
    opener = from || document.activeElement;
    if (frame) { frame.parentNode.removeChild(frame); }
    frame = document.createElement("iframe");
    frame.src = url; frame.title = nom;
    frame.setAttribute("allow", "fullscreen; web-share");
    box.insertBefore(frame, x);
    ov.setAttribute("aria-label", nom);
    ov.hidden = false;
    prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    x.focus();
    if (window.capaAbre) { window.capaAbre({ k: "v3d", u: url, t: title || "" }); return; }
    if (atras) { return; }
    try { history.pushState({ v3d: { u: url, t: title || "" } }, "", location.href); mia = true; } catch (e) { mia = false; }
  }
  function guardado() { try { return (history.state && history.state.v3d) || null; } catch (e) { return null; } }
  function sigue() { /* pone la ventana como dice el historial: abierta si se quedó abierta, cerrada si no */
    var g = guardado(), abierta = !!(ov && !ov.hidden);
    atras = true;
    try {
      if (!g && abierta) { close(); }
      else if (g && !abierta && String(g.u).indexOf(location.origin + "/recorrido/") === 0) { open(g.u, g.t, null); mia = true; }
    } finally { atras = false; }
  }
  function close() {
    if (!ov || ov.hidden) { return; }
    ov.hidden = true;
    if (frame) { frame.parentNode.removeChild(frame); frame = null; } /* suelta la maqueta 3D */
    document.body.style.overflow = prevOverflow || "";
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
    if (window.capaCierra) { window.capaCierra("v3d"); return; }
    if (mia && !atras && guardado()) { mia = false; history.back(); }
  }
  document.addEventListener("keydown", function (e) {
    if (ov && !ov.hidden && (e.key === "Escape" || e.key === "Esc")) { e.preventDefault(); e.stopPropagation(); close(); }
  }, true);
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
    var a = e.target && e.target.closest ? e.target.closest("a[data-v3d]") : null;
    if (!a) { return; }
    e.preventDefault();
    open(a.href, a.getAttribute("data-v3d"), a);
  });
  window.grVer3D = open; window.grCierra3D = close;
  if (window.capaAbre) { window.capa3D(); }
  else { window.addEventListener("popstate", sigue); sigue(); }
})();

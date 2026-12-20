/* Llegada al recorrido: un mapa corto del área metropolitana de Querétaro que vuela a la casa
 * y luego deja ver el recorrido. Se salta con un toque, con Esc o con "Saltar".
 * Primero intenta el mapa 3D (relieve y edificios, /mapa3d.js); si el teléfono no puede o no está listo
 * a los 2.6 s, usa el mapa 2D ligero (pocos mosaicos de OpenStreetMap). La ubicación sale de /ubicaciones.json
 * ("exacta" = la casa; "zona" = el centro de su colonia, se marca como zona). */
(function () {
  var el = document.getElementById("lleg");
  if (!el) { return; }
  var code = el.getAttribute("data-code"), done = false, t0 = 0, raf = 0, timer = 0, mapa = null, T0 = Date.now();
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function cerrar() {
    if (done) { return; }
    done = true; cancelAnimationFrame(raf); clearTimeout(timer);
    el.className += " fin";
    setTimeout(function () { if (mapa) { try { mapa.remove(); } catch (e) {} mapa = null; } if (el.parentNode) { el.parentNode.removeChild(el); } }, 450);
  }
  window.llegadaCerrar = cerrar;
  try { var k = "lleg:" + code, ya = +(sessionStorage.getItem(k) || 0); if (Date.now() - ya < 10 * 60000) { reduce = true; } sessionStorage.setItem(k, String(Date.now())); } catch (e) {}
  if (reduce) { el.parentNode.removeChild(el); done = true; return; }
  el.addEventListener("click", cerrar);
  window.addEventListener("pagehide", cerrar);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { cerrar(); } });
  timer = setTimeout(cerrar, 1500);
  setTimeout(cerrar, 7500);          // pase lo que pase, a los 7.5 s se ve el recorrido

  // el mapa 3D empieza a cargar ya, a la par de la ubicación (el arranque siempre es Querétaro)
  var M3 = window.Mapa3D && window.Mapa3D.ok() ? window.Mapa3D : null, U = null, modo = "", mapaListo = false, malo3 = !M3, plazo = false, caja = null;
  var cr = el.querySelector(".lcr");
  if (M3) {
    el.className += " tres";
    caja = document.createElement("div"); caja.className = "l3d";
    el.querySelector(".lmap").appendChild(caja);
    M3.carga("../../", function () {
      if (done || modo) { return; }
      mapa = M3.crea({ container: caja, center: [-100.40, 20.61], zoom: 10.2, pitch: 20, bearing: 0, interactive: false, atribucion: false, espera: 9000 },
        function () { mapaListo = true; intenta(); }, function () { malo3 = true; intenta(); });
      if (!mapa) { malo3 = true; intenta(); }
    }, function () { malo3 = true; intenta(); });
    setTimeout(function () { plazo = true; intenta(); }, 2600);   // si el 3D no está a los 2.6 s, va el 2D
  }
  var box = el.querySelector(".lmap"), W = box.clientWidth || 300, H = box.clientHeight || 300;
  function px(lat, lon, z) { var s = 256 * Math.pow(2, z), sn = Math.sin(lat * Math.PI / 180); return { x: (lon + 180) / 360 * s, y: (0.5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI)) * s }; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  var x = new XMLHttpRequest();
  x.open("GET", "../../ubicaciones.json?d=" + new Date().toISOString().slice(0, 13), true);
  x.timeout = 1400;
  x.onload = function () {
    var u = null;
    try { u = JSON.parse(x.responseText)[code]; } catch (e) {}
    if (done || !u || typeof u.lat !== "number") { cerrar(); return; }
    clearTimeout(timer);
    U = u; intenta();
  };
  x.onerror = x.ontimeout = cerrar;
  x.send();

  function intenta() {
    if (done || modo || !U) { return; }
    if (!M3) { modo = "2d"; dos(U); return; }
    if (mapaListo) { modo = "3d"; tres(U); return; }
    if (!malo3 && !plazo) { return; }
    if (!malo3 && mapa && mapa.isStyleLoaded && mapa.isStyleLoaded()) { modo = "3d"; tres(U); return; }   // calles listas; el resto carga en el vuelo
    modo = "2d";
    if (mapa) { try { mapa.remove(); } catch (e) {} mapa = null; }
    if (caja && caja.parentNode) { caja.parentNode.removeChild(caja); }
    el.className = el.className.replace(" tres", "");
    dos(U);
  }
  function dos(u) { try { vuela(u); } catch (e) { cerrar(); } }
  function tres(u) {
    var exacta = u.tipo === "exacta", m = mapa;
    if (cr) { cr.textContent = "© OpenFreeMap · OpenMapTiles · OpenStreetMap"; }
    el.className += " vuela";
    setTimeout(function () {
      if (done) { return; }
      try {
        var p = document.createElement("div");
        p.className = "lpin " + (exacta ? "exacta" : "zona"); p.style.opacity = 1;
        new window.maplibregl.Marker({ element: p, anchor: "center", opacityWhenCovered: "1" }).setLngLat([u.lon, u.lat]).addTo(m);
        var fin = false;
        function llega() { if (fin || done) { return; } fin = true; el.className += " llego"; timer = setTimeout(cerrar, 900); }
        m.once("moveend", llega);
        setTimeout(llega, 3600);
        m.flyTo({ center: [u.lon, u.lat], zoom: exacta ? 16.4 : 15.2, pitch: 60, bearing: -20, duration: 2800, curve: 1, essential: true, easing: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } });
      } catch (e) { cerrar(); }
    }, 200);
  }

  function vuela(u) {
    var exacta = u.tipo === "exacta", zf = exacta ? 16 : 14, Z = exacta ? [10, 12, 14, 16] : [10, 12, 14];
    var a = px(20.61, -100.40, 0), b = px(u.lat, u.lon, 0);   // de Querétaro a la casa (coordenadas a zoom 0)
    var DUR = 2100, capas = [];
    function cam(t) {
      var e = ease(t), m = ease(Math.min(1, t * 1.35));
      return { x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m, z: 10 + (zf - 10) * e };
    }
    function tPara(z) { var lo = 0, hi = 1, i; for (i = 0; i < 18; i++) { var md = (lo + hi) / 2; if (cam(md).z < z) { lo = md; } else { hi = md; } } return hi; }
    Z.forEach(function (z, i) {
      var c = cam(i === 0 ? 0 : tPara(z)), s = Math.pow(2, z), cx = c.x * s, cy = c.y * s, n = Math.pow(2, z);
      var x0 = cx - W * 0.9, y0 = cy - H * 0.9, div = document.createElement("div"), tx, ty, img, html = "";
      div.className = "lcapa";
      for (tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + W * 1.8) / 256); tx++) {
        for (ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + H * 1.8) / 256); ty++) {
          if (ty < 0 || ty >= n) { continue; }
          html += '<img alt="" src="https://tile.openstreetmap.org/' + z + "/" + (((tx % n) + n) % n) + "/" + ty + '.png" style="left:' + (tx * 256) + "px;top:" + (ty * 256) + 'px">';
        }
      }
      div.innerHTML = html;
      box.insertBefore(div, box.querySelector(".lpin"));
      capas.push({ z: z, el: div });
    });
    var pin = el.querySelector(".lpin");
    pin.className += exacta ? " exacta" : " zona";
    function frame(now) {
      if (done) { return; }
      if (!t0) { t0 = now; }
      var t = Math.min(1, (now - t0) / DUR), c = cam(t), i, L, k, o;
      for (i = 0; i < capas.length; i++) {
        L = capas[i]; k = Math.pow(2, c.z - L.z);
        o = i === 0 ? 1 : Math.max(0, Math.min(1, (c.z - (L.z - 0.6)) / 0.45));
        L.el.style.opacity = o;
        L.el.style.transform = "translate(" + (W / 2 - c.x * Math.pow(2, c.z)) + "px," + (H / 2 - c.y * Math.pow(2, c.z)) + "px) scale(" + k + ")";
      }
      var p = { x: b.x * Math.pow(2, c.z) - c.x * Math.pow(2, c.z) + W / 2, y: b.y * Math.pow(2, c.z) - c.y * Math.pow(2, c.z) + H / 2 };
      pin.style.transform = "translate(" + p.x + "px," + p.y + "px)"; pin.style.opacity = 1;
      if (t >= 1) { el.className += " llego"; timer = setTimeout(cerrar, 700); return; }
      raf = requestAnimationFrame(frame);
    }
    el.className += " vuela";
    var imgs = capas[0].el.getElementsByTagName("img"), faltan = imgs.length, ya = false, j;
    function arranca() { if (!ya && !done) { ya = true; raf = requestAnimationFrame(frame); } }
    function una() { if (--faltan <= 0) { arranca(); } }
    for (j = 0; j < imgs.length; j++) { if (imgs[j].complete) { una(); } else { imgs[j].onload = imgs[j].onerror = una; } }
    setTimeout(arranca, 600);
  }
})();

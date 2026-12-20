/* Mapa 3D de GR GROUP (MapLibre, alojado aquí en /vendor): calles con su textura, relieve del terreno
 * (Terrain Tiles de AWS) y edificios en volumen (OpenFreeMap). Lo usan el mapa de la portada y la llegada
 * a cada recorrido. Si el teléfono no tiene WebGL o algo no carga a tiempo, cada página vuelve a su mapa 2D. */
(function () {
  var LIB = "vendor/maplibre-4.7.1/", estado = 0, cbs = [];
  var ESTILO = "https://tiles.openfreemap.org/styles/liberty";
  var DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
  function ok() {
    try {
      if (!window.Worker || !window.Blob || !window.URL) { return false; }
      var c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch (e) { return false; }
  }
  /* carga la librería una sola vez; base = ruta hasta la raíz del sitio ("" o "../../") */
  function carga(base, bien, mal) {
    if (window.maplibregl) { bien(window.maplibregl); return; }
    cbs.push([bien, mal]);
    if (estado) { return; }
    estado = 1;
    var css = document.createElement("link");
    css.rel = "stylesheet"; css.href = base + LIB + "maplibre-gl.css";
    document.head.appendChild(css);
    var s = document.createElement("script");
    s.src = base + LIB + "maplibre-gl.js"; s.async = true;
    s.onload = function () { fin(!!window.maplibregl); };
    s.onerror = function () { fin(false); };
    document.head.appendChild(s);
  }
  function fin(si) {
    estado = si ? 2 : 3;
    var l = cbs; cbs = [];
    for (var i = 0; i < l.length; i++) { try { if (si) { l[i][0](window.maplibregl); } else if (l[i][1]) { l[i][1](); } } catch (e) {} }
  }
  /* relieve, sombras del terreno, cielo y edificios en volumen sobre el estilo de calles */
  function viste(map) {
    var capas = map.getStyle().layers || [], i, primerTexto = null, fuente = null, srcs = map.getStyle().sources || {}, k;
    for (i = 0; i < capas.length; i++) { if (capas[i].type === "symbol") { primerTexto = capas[i].id; break; } }
    for (k in srcs) { if (srcs[k].type === "vector") { fuente = k; break; } }
    try {
      map.addSource("gr-dem", { type: "raster-dem", tiles: [DEM], encoding: "terrarium", tileSize: 256, maxzoom: 14 });
      map.addSource("gr-dem-s", { type: "raster-dem", tiles: [DEM], encoding: "terrarium", tileSize: 256, maxzoom: 14 });
      map.addLayer({ id: "gr-sombra", type: "hillshade", source: "gr-dem-s",
        paint: { "hillshade-exaggeration": 0.38, "hillshade-shadow-color": "#3d3528", "hillshade-highlight-color": "#fffdf6", "hillshade-accent-color": "#5c5040" } }, primerTexto || undefined);
      map.setTerrain({ source: "gr-dem", exaggeration: map._grRelieve || 1.6 });
    } catch (e) {}
    try {
      if (map.getLayer("building-3d")) {
        map.setPaintProperty("building-3d", "fill-extrusion-opacity", 0.9);
      } else if (fuente) {
        map.addLayer({ id: "gr-edificios", type: "fill-extrusion", source: fuente, "source-layer": "building", minzoom: 13.5,
          paint: { "fill-extrusion-color": "#e6ddcf",
            "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 6],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], ["get", "min_height"], 0],
            "fill-extrusion-opacity": 0.9 } }, primerTexto || undefined);
      }
    } catch (e) {}
    try {
      map.setSky({ "sky-color": "#8ec2ee", "horizon-color": "#e9f0f6", "fog-color": "#eef1f4",
        "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.35, "atmosphere-blend": 0 });
    } catch (e) {}
  }
  /* crea el mapa; listo(map) cuando ya se ve; mal() si no carga antes de "espera" ms */
  function crea(o, listo, mal) {
    var ml = window.maplibregl, map, hecho = false, t;
    try {
      map = new ml.Map({ container: o.container, style: ESTILO, center: o.center, zoom: o.zoom, pitch: o.pitch || 0, bearing: o.bearing || 0,
        interactive: o.interactive !== false, attributionControl: o.atribucion === false ? false : { compact: true, customAttribution: "Relieve: Terrain Tiles (AWS)" },
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2), fadeDuration: 0, maxPitch: 70, dragRotate: o.interactive !== false,
        localIdeographFontFamily: false,
        minZoom: o.minZoom, maxZoom: o.maxZoom || 18, maxBounds: o.maxBounds, cooperativeGestures: !!o.cooperativo,
        locale: {
          "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl + rueda del mouse para acercar el mapa",
          "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ + rueda del mouse para acercar el mapa",
          "CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa",
          "FullscreenControl.Enter": "Ver en pantalla completa", "FullscreenControl.Exit": "Salir de pantalla completa", "NavigationControl.ZoomIn": "Acercar", "NavigationControl.ZoomOut": "Alejar", "NavigationControl.ResetBearing": "Volver al norte",
          "AttributionControl.ToggleAttribution": "Créditos del mapa" } });
      map._grRelieve = o.relieve;
    } catch (e) { if (mal) { mal(); } return null; }
    map.on("style.load", function () { viste(map); });
    map.on("load", function () { if (hecho) { return; } hecho = true; clearTimeout(t); listo(map); });
    t = setTimeout(function () { if (hecho) { return; } hecho = true; try { map.remove(); } catch (e) {} if (mal) { mal(); } }, o.espera || 6000);
    return map;
  }
  window.Mapa3D = { ok: ok, carga: carga, crea: crea };
})();

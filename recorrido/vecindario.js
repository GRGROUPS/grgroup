/* Vecindario y ciudad alrededor de los recorridos 3D de GR GROUP.
   Lo carga visor.js por su cuenta. Si no llega o el equipo no puede, el recorrido se ve como siempre.
   Dibuja la calle, las casas vecinas (por fuera, sin nada adentro), árboles, postes, carros y, al fondo, la ciudad con sus cerros.
   Es ambientación: no copia a los vecinos reales de ninguna casa ni toca los planos guardados.
   El editor del portal también lo dibuja, solo para verlo. Lo que se elige ahí o al pedir el recorrido viaja en TOUR.vec y manda sobre la tabla CASAS:
     t: igual que en CASAS (d iguales, c distintas, r distintas y modernas, a edificios iguales); arcos: 1 o 0; punto: centro, norte, sur, oriente o poniente.
   Sin TOUR.vec todo queda como lo dice la tabla. */
(function () {
  'use strict';
  /* ---------- qué rodea a cada casa ----------
     t: d desarrollo (vecinas iguales a la casa), c calle con fachadas distintas, r residencial de fachadas modernas distintas, a edificios iguales, o torre de oficinas
     arcos: el acueducto se alcanza a ver a lo lejos (casas a 7 km o menos). ci, cd: color de la vecina de la izquierda y la derecha en el plano
     fi, fd: sin vecina de ese lado (esquina, barda o lote abierto). ed: el recorrido ya trae su propio edificio y alrededores */
  var CASAS = {
    'GR-001': { t: 'd' }, 'GR-002': { t: 'c' }, 'GR-004': { t: 'a', ed: 1 }, 'GR-007': { t: 'c', arcos: 1 }, 'GR-009': { t: 'd' },
    'GR-010': { t: 'c', arcos: 1 }, 'GR-013': { t: 'd' }, 'GR-015': { t: 'd', arcos: 1 }, 'GR-016': { t: 'd' }, 'GR-017': { t: 'd' },
    'GR-018': { t: 'r', arcos: 1 }, 'GR-019': { t: 'd', fd: 'esquina', ci: '#a9b79a' }, 'GR-020': { t: 'd', fd: 'esquina' }, 'GR-021': { t: 'd' }, 'GR-022': { t: 'd' },
    'GR-023': { t: 'd' }, 'GR-025': { t: 'c', arcos: 1 }, 'GR-026': { t: 'd' }, 'GR-027': { t: 'd' }, 'GR-028': { t: 'd' },
    'GR-029': { t: 'd' }, 'GR-030': { t: 'c', arcos: 1 }, 'GR-031': { t: 'd' }, 'GR-032': { t: 'd', arcos: 1 }, 'GR-033': { t: 'd' },
    'GR-034': { t: 'd', arcos: 1 }, 'GR-035': { t: 'r', ed: 1, alt: 26, tor: [[-0.2, -1.6, 10.2, 12.2, 25.9, '#e4e0d7', 1], [-16, -48, -2, -36, 45, '#d5d2ca'], [6, -58, 20, -44, 51, '#dfdbd2'], [28, -46, 42, -33, 42, '#cfcac0'], [-46, 4, -32, 18, 38, '#ded9cf']] }, 'GR-036': { t: 'c' }, 'GR-037': { t: 'c', arcos: 1, ed: 1, alt: 15, tor: [[-4.6, -3.3, 10.6, 7.2, 14.9, '#e6e6e2', 1], [-30, -56, -14, -42, 26, '#cfd3d4'], [16, -52, 34, -38, 32, '#dad6cd'], [36, 6, 50, 22, 35, '#c9cdce']] }, 'GR-038': { t: 'd' },
    'GR-039': { t: 'c' }, 'GR-040': { t: 'a', and: 1 }, 'GR-041': { t: 'c', ci: '#e3c069', cd: '#eceae4' }, 'GR-042': { t: 'd', arcos: 1 }, 'GR-043': { t: 'd' },
    'GR-044': { t: 'd' }, 'GR-045': { t: 'd' }, 'GR-046': { t: 'd' }, 'GR-047': { t: 'd' }, 'GR-050': { t: 'c', arcos: 1 },
    'GR-052': { t: 'd' }, 'GR-053': { t: 'a' }, 'GR-054': { t: 'a' }, 'GR-055': { t: 'a' }, 'GR-056': { t: 'd' },
    'GR-057': { t: 'c', arcos: 1 }, 'GR-058': { t: 'd', fd: 'barda' }, 'GR-059': { t: 'd' }, 'GR-060': { t: 'd', arcos: 1 }
  };

  // lo que rodea a una casa: su renglón de la tabla y, encima, lo elegido en TOUR.vec
  function ficha(cod, v) {
    var b = CASAS[cod] || (/^GR-\d+$/.test(cod || '') ? { t: 'c' } : null), c = {}, k; if (!b || !v) return b;   // casa nueva sin ficha: calle con fachadas distintas
    for (k in b) c[k] = b[k];
    if (/^[dcra]$/.test(v.t) && !b.ed) c.t = v.t;
    if (v.arcos != null) c.arcos = v.arcos ? 1 : 0;
    if (PUNTOS.hasOwnProperty(v.punto)) c.punto = v.punto;
    c.recto = c.punto || b.arcos || c.arcos ? 1 : 0;   // que la ciudad no gire al quitar o poner Los Arcos
    return c;
  }
  /* ---------- la ciudad según el punto de Querétaro donde está la casa ----------
     tor: cuántas torres y de qué alto; hueco: cuánto lote vacío (0 a 1, como el ruido de las manzanas); pisos: probabilidad de una y de hasta dos plantas
     loma, cerro: qué tanto sube el terreno cerca y al fondo; cim: el cerro ancho y solo, como el Cimatario [x, z, alto, radio]; ver: árboles; nav: naves de bodega
     igl: iglesia [x, z] y capillas; arc: a qué distancia y ángulo quedan Los Arcos */
  var PUNTOS = {
    centro: { tor: [5, 26, 44, 420, 760], hueco: 0.1, pisos: [0.42, 0.94], loma: 0.75, cerro: 0.8, cim: [1650, 2700, 210, 1150], ver: 1, nav: 0, igl: [[-62, 212], [96, 300], [-250, 330]], arc: [-40, 285, 0.13] },
    norte: { tor: [15, 38, 84, 250, 620], hueco: 0.3, pisos: [0.1, 0.8], loma: 1.25, cerro: 0.95, cim: null, ver: 1.7, nav: 0, igl: [], arc: [-120, 690, -0.1] },
    sur: { tor: [11, 34, 66, 270, 640], hueco: 0.22, pisos: [0.2, 0.86], loma: 1.05, cerro: 0.85, cim: [420, 1760, 330, 1080], ver: 1.1, nav: 0, igl: [[-88, 262]], arc: [60, 560, 0.2] },
    oriente: { tor: [6, 30, 58, 380, 760], hueco: 0.44, pisos: [0.08, 0.9], loma: 1.7, cerro: 1.2, cim: null, ver: 0.55, nav: 0, igl: [], arc: [-80, 520, -0.16] },
    poniente: { tor: [3, 22, 36, 520, 820], hueco: 0.24, pisos: [0.4, 0.95], loma: 0.35, cerro: 0.7, cim: [2300, 2300, 200, 1100], ver: 0.8, nav: 30, igl: [[-74, 238]], arc: [40, 640, 0.12] }
  };

  /* ---------- armado de mallas: 24 bytes por vértice ---------- */
  function hx(c) { if (typeof c !== 'string') return c || [0.8, 0.8, 0.8]; if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; var n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function azar(s) { s = (s | 0) || 1; return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function M(cap) { this.n = 0; this.cap = cap || 4096; this.b = new ArrayBuffer(this.cap * 24); this.v(); this.t = null; }
  var MP = M.prototype;
  MP.v = function () { this.f = new Float32Array(this.b); this.i = new Int8Array(this.b); this.u = new Uint8Array(this.b); };
  MP.mas = function (k) { if (this.n + k <= this.cap) return; while (this.n + k > this.cap) this.cap *= 2; var a = new ArrayBuffer(this.cap * 24); new Uint8Array(a).set(this.u); this.b = a; this.v(); };
  MP.pon = function (x, z, deg) { var a = (deg || 0) * Math.PI / 180; this.t = { x: x, z: z, c: Math.cos(a), s: Math.sin(a) }; return this; };
  MP.quita = function () { this.t = null; return this; };
  MP.vt = function (p, n, c, m, a, u, v, g, h) {
    var o = this.n * 6, q = this.n * 24, t = this.t, x = p[0], z = p[2], nx = n[0], nz = n[2];
    if (t) { var X = x * t.c + z * t.s + t.x; z = -x * t.s + z * t.c + t.z; x = X; X = nx * t.c + nz * t.s; nz = -nx * t.s + nz * t.c; nx = X; }
    this.f[o] = x; this.f[o + 1] = p[1]; this.f[o + 2] = z;
    this.i[q + 12] = Math.round(nx * 127); this.i[q + 13] = Math.round(n[1] * 127); this.i[q + 14] = Math.round(nz * 127); this.i[q + 15] = Math.round((a == null ? 1 : a) * 127);
    this.u[q + 16] = Math.max(0, Math.min(255, c[0] * 255)); this.u[q + 17] = Math.max(0, Math.min(255, c[1] * 255)); this.u[q + 18] = Math.max(0, Math.min(255, c[2] * 255)); this.u[q + 19] = m;
    this.u[q + 20] = Math.max(0, Math.min(255, (u || 0) * 255)); this.u[q + 21] = Math.max(0, Math.min(255, (v || 0) * 255)); this.u[q + 22] = g || 0; this.u[q + 23] = h || 0;
    this.n++;
  };
  // triángulo que siempre mira hacia su normal
  MP.tri = function (a, b, c, na, nb, nc, col, m, o) {
    o = o || {}; this.mas(3);
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var d = (uy * vz - uz * vy) * (na[0] + nb[0] + nc[0]) + (uz * vx - ux * vz) * (na[1] + nb[1] + nc[1]) + (ux * vy - uy * vx) * (na[2] + nb[2] + nc[2]);
    var A = o.ao || [1, 1, 1], T = o.uv || [[0, 0], [0, 0], [0, 0]], g = o.g || 0, h = o.h || 0;
    this.vt(a, na, col, m, A[0], T[0][0], T[0][1], g, h);
    if (d < 0) { this.vt(c, nc, col, m, A[2], T[2][0], T[2][1], g, h); this.vt(b, nb, col, m, A[1], T[1][0], T[1][1], g, h); }
    else { this.vt(b, nb, col, m, A[1], T[1][0], T[1][1], g, h); this.vt(c, nc, col, m, A[2], T[2][0], T[2][1], g, h); }
  };
  var UQ = [[0, 0], [1, 0], [1, 1], [0, 1]];
  MP.quad = function (p, n, col, m, o) {
    o = o || {}; var A = o.ao || [1, 1, 1, 1], T = o.uv || UQ; if (typeof A === 'number') A = [A, A, A, A];
    this.tri(p[0], p[1], p[2], n, n, n, col, m, { ao: [A[0], A[1], A[2]], uv: [T[0], T[1], T[2]], g: o.g, h: o.h });
    this.tri(p[0], p[2], p[3], n, n, n, col, m, { ao: [A[0], A[2], A[3]], uv: [T[0], T[2], T[3]], g: o.g, h: o.h });
  };
  // repite las dos últimas caras volteadas (hojas que se ven por los dos lados sin cambiar su normal)
  MP.reves = function () { this.mas(6); var a = this.n - 6, k; for (k = 0; k < 6; k += 3) [0, 2, 1].forEach(function (j) { this.u.copyWithin(this.n * 24, (a + k + j) * 24, (a + k + j + 1) * 24); this.n++; }, this); };
  // caja; o.q: caras que no se dibujan ('a' abajo 't' arriba 'f' frente(-z) 'b' atrás 'i' izquierda(-x) 'd' derecha); o.arr/o.marr: color y material de arriba
  MP.caja = function (x0, y0, z0, x1, y1, z1, col, m, o) {
    o = o || {}; col = hx(col); var q = o.q == null ? 'a' : o.q, s = this, a = o.ao == null ? 1 : o.ao, ct = o.arr ? hx(o.arr) : col, mt = o.marr == null ? m : o.marr;
    function f(k, A, B, C, D, n, c, mm) { if (q.indexOf(k) < 0) s.quad([A, B, C, D], n, c, mm, { ao: a, g: o.g, h: o.h }); }
    f('d', [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], col, m); f('i', [x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [-1, 0, 0], col, m);
    f('t', [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], ct, mt); f('a', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col, m);
    f('b', [x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [0, 0, 1], col, m); f('f', [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], col, m);
    return this;
  };
  MP.cil = function (cx, cz, y0, y1, r0, r1, col, m, o) {
    o = o || {}; col = hx(col); var k = o.k || 8, i, U = [0, 1, 0];
    for (i = 0; i < k; i++) {
      var a = 2 * Math.PI * i / k, b = 2 * Math.PI * (i + 1) / k, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), na = [ca, 0, sa], nb = [cb, 0, sb];
      var p = [cx + r0 * ca, y0, cz + r0 * sa], q = [cx + r0 * cb, y0, cz + r0 * sb], r = [cx + r1 * cb, y1, cz + r1 * sb], t = [cx + r1 * ca, y1, cz + r1 * sa];
      this.tri(p, q, r, na, nb, nb, col, m); if (r1 > 0.001) { this.tri(p, r, t, na, nb, na, col, m); if (o.tapa !== false) this.tri([cx, y1, cz], t, r, U, U, U, col, m); }
    }
    return this;
  };
  // barra entre dos puntos, sección cuadrada
  MP.barra = function (a, b, w, col, m) {
    col = hx(col); var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / l, d[1] / l, d[2] / l];
    var s = Math.abs(d[1]) > 0.98 ? [1, 0, 0] : [d[2], 0, -d[0]], sl = Math.hypot(s[0], s[1], s[2]); s = [s[0] / sl, 0, s[2] / sl]; w /= 2;
    var u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]], me = this;
    function C(p, i, j) { return [p[0] + (s[0] * i + u[0] * j) * w, p[1] + (s[1] * i + u[1] * j) * w, p[2] + (s[2] * i + u[2] * j) * w]; }
    [[1, -1, 1, 1, s, 1], [-1, 1, -1, -1, s, -1], [1, 1, -1, 1, u, 1], [-1, -1, 1, -1, u, -1]].forEach(function (f) {
      me.quad([C(a, f[0], f[1]), C(b, f[0], f[1]), C(b, f[2], f[3]), C(a, f[2], f[3])], [f[4][0] * f[5], f[4][1] * f[5], f[4][2] * f[5]], col, m); });
    return this;
  };

  /* materiales: 0 liso, 1 muro aplanado, 2 pasto, 3 concreto, 4 asfalto, 5 piedra, 6 madera, 7 placa de cantera, 8 tabique, 9 vidrio, 10 teja, 11 metal, 12 follaje,
     13 pintura de carro, 14 vidrio de carro, 15 adoquín, 16 azotea, 17 loseta, 18 fachada lejana (g columnas, h pisos), 19 portón acanalado, 20 suelo de la ciudad, 21 cerro
     g en los cercanos: 1 toma el color A de la casa, 2 el color B */
  var VISMAT = { 0: 0, 1: 17, 2: 2, 3: 3, 4: 1, 5: 1, 6: 6, 7: 0, 8: 0, 9: 0, 10: 0, 11: 1, 12: 5, 13: 6, 14: 1, 15: 15, 16: 11, 17: 17, 18: 0, 19: 7 };

  /* ---------- piezas de fachada (miran hacia -z, a la calle) ---------- */
  var MARCO = '#2f3133', BLANCO = '#eeece6';
  function ventana(m, x0, y0, x1, y1, z, o) {
    o = o || {}; var f = o.marco || MARCO, w = 0.05, cort = o.cort || '#9aa0a3', e = 0.045, i, n = o.hojas || (x1 - x0 > 1.1 ? 2 : 1);
    m.quad([[x0, y0, z - 0.012], [x1, y0, z - 0.012], [x1, y1, z - 0.012], [x0, y1, z - 0.012]], [0, 0, -1], hx(cort), 9, { h: Math.abs(x0 * 37 + y0 * 91 + x1 * 13) & 255 });
    m.caja(x0, y1 - w, z - e, x1, y1, z, f, 0, { q: 'b' }).caja(x0, y0, z - e, x1, y0 + w, z, f, 0, { q: 'ab' }).caja(x0, y0, z - e, x0 + w, y1, z, f, 0, { q: 'abt' }).caja(x1 - w, y0, z - e, x1, y1, z, f, 0, { q: 'abt' });
    for (i = 1; i < n; i++) { var c = x0 + (x1 - x0) * i / n; m.caja(c - 0.022, y0, z - e, c + 0.022, y1, z, f, 0, { q: 'abt' }); }
    if (o.repisa !== 0 && y0 > 0.4) m.caja(x0 - 0.06, y0 - 0.08, z - 0.12, x1 + 0.06, y0, z, o.repisa || '#cfcac0', 3, { q: 'b' });
    if (o.jamba) { var j = 0.14, jc = o.jamba; m.caja(x0 - j, y1, z - 0.07, x1 + j, y1 + j * 1.3, z, jc, 7, { q: 'b' }).caja(x0 - j, y0 - 0.02, z - 0.06, x0, y1, z, jc, 7, { q: 'abt' }).caja(x1, y0 - 0.02, z - 0.06, x1 + j, y1, z, jc, 7, { q: 'abt' }); }
    if (o.reja) reja(m, x0 - 0.03, y0 - 0.02, x1 + 0.03, y1 + 0.03, z - 0.16, o.reja, 0.125, 0.018);
  }
  function reja(m, x0, y0, x1, y1, z, col, paso, w) {
    var n = Math.max(2, Math.round((x1 - x0) / (paso || 0.12))), i; w = w || 0.022;
    m.caja(x0, y0, z, x1, y0 + 0.035, z + 0.03, col, 11).caja(x0, y1 - 0.035, z, x1, y1, z + 0.03, col, 11);
    for (i = 0; i <= n; i++) { var x = x0 + (x1 - x0 - w) * i / n; m.caja(x, y0, z, x + w, y1, z + w, col, 11, { q: 'at' }); }
  }
  function puerta(m, x0, x1, h, z, col, o) {
    o = o || {}; m.caja(x0, 0, z - 0.04, x1, h, z, col, o.mat == null ? 6 : o.mat, { q: 'ab' });
    m.caja(x0 - 0.07, 0, z - 0.07, x0, h + 0.07, z, o.marco || '#d8d3c8', 3, { q: 'ab' }).caja(x1, 0, z - 0.07, x1 + 0.07, h + 0.07, z, o.marco || '#d8d3c8', 3, { q: 'ab' }).caja(x0, h, z - 0.07, x1, h + 0.07, z, o.marco || '#d8d3c8', 3, { q: 'b' });
    m.caja(x1 - 0.14, h * 0.42, z - 0.09, x1 - 0.1, h * 0.56, z - 0.04, '#b9bcbd', 11);
    if (o.luz) m.caja((x0 + x1) / 2 - 0.05, h + 0.3, z - 0.12, (x0 + x1) / 2 + 0.05, h + 0.5, z, '#2b2b2b', 0);
  }
  function porton(m, x0, x1, h, z, col, o) {
    o = o || {}; m.caja(x0, 0.03, z - 0.05, x1, h, z, col, 19, { q: 'ab' }); var c = o.marco || '#33363a';
    m.caja(x0, 0, z - 0.075, x0 + 0.07, h, z, c, 11, { q: 'ab' }).caja(x1 - 0.07, 0, z - 0.075, x1, h, z, c, 11, { q: 'ab' }).caja(x0, h - 0.07, z - 0.075, x1, h, z, c, 11, { q: 'b' }).caja((x0 + x1) / 2 - 0.035, 0, z - 0.07, (x0 + x1) / 2 + 0.035, h, z, c, 11, { q: 'abt' });
  }
  // alero de teja inclinado hacia la calle
  function tejado(m, x0, x1, y, z, sal, alto) {
    var c = hx('#b5603f'), a = [x0, y, z - sal], b = [x1, y, z - sal], d = [x1, y + alto, z], e = [x0, y + alto, z], l = Math.hypot(sal, alto), n = [0, sal / l, -alto / l];
    m.quad([a, b, d, e], n, c, 10); m.caja(x0, y - 0.09, z - sal, x1, y, z - sal + 0.08, '#8f4a31', 10, { q: '' });
    m.quad([[x0, y - 0.05, z - sal], [x1, y - 0.05, z - sal], [x1, y - 0.05, z], [x0, y - 0.05, z]], [0, -1, 0], hx('#d9cdb8'), 6, { ao: 0.6 });
    [[x0, -1], [x1, 1]].forEach(function (q) { m.tri([q[0], y - 0.05, z - sal], [q[0], y - 0.05, z], [q[0], y + alto, z], [q[1], 0, 0], [q[1], 0, 0], [q[1], 0, 0], hx('#d9cdb8'), 1, { g: 1 }); });
  }
  // cuerpo con azotea y pretil
  function cuerpo(m, x0, z0, x1, z1, y0, y1, o) {
    o = o || {}; var g = o.g == null ? 1 : o.g, c = o.col || '#ffffff', p = o.pretil == null ? 0.5 : o.pretil, e = 0.13, k = o.mat == null ? 1 : o.mat;
    m.caja(x0, y0, z0, x1, y1 + p, z1, c, k, { g: g, q: y0 > 0.2 ? 't' : 'at' });
    m.quad([[x0 + e, y1, z0 + e], [x1 - e, y1, z0 + e], [x1 - e, y1, z1 - e], [x0 + e, y1, z1 - e]], [0, 1, 0], hx(o.azotea || '#c9c4ba'), 16, { ao: 0.9 });
    if (p > 0.05) {   // pretil: cara de arriba y caras de adentro
      var Y = y1 + p, T = [0, 1, 0], C = hx(c), a = { g: g }, b = { g: g, ao: 0.8 };
      m.quad([[x0, Y, z0], [x1, Y, z0], [x1, Y, z0 + e], [x0, Y, z0 + e]], T, C, k, a); m.quad([[x0, Y, z1 - e], [x1, Y, z1 - e], [x1, Y, z1], [x0, Y, z1]], T, C, k, a);
      m.quad([[x0, Y, z0 + e], [x0 + e, Y, z0 + e], [x0 + e, Y, z1 - e], [x0, Y, z1 - e]], T, C, k, a); m.quad([[x1 - e, Y, z0 + e], [x1, Y, z0 + e], [x1, Y, z1 - e], [x1 - e, Y, z1 - e]], T, C, k, a);
      m.quad([[x0 + e, y1, z0 + e], [x1 - e, y1, z0 + e], [x1 - e, Y, z0 + e], [x0 + e, Y, z0 + e]], [0, 0, 1], C, k, b); m.quad([[x0 + e, y1, z1 - e], [x1 - e, y1, z1 - e], [x1 - e, Y, z1 - e], [x0 + e, Y, z1 - e]], [0, 0, -1], C, k, b);
      m.quad([[x0 + e, y1, z0 + e], [x0 + e, y1, z1 - e], [x0 + e, Y, z1 - e], [x0 + e, Y, z0 + e]], [1, 0, 0], C, k, b); m.quad([[x1 - e, y1, z0 + e], [x1 - e, y1, z1 - e], [x1 - e, Y, z1 - e], [x1 - e, Y, z0 + e]], [-1, 0, 0], C, k, b);
    }
  }
  function tinaco(m, x, z, y, col) {
    m.caja(x - 0.6, y, z - 0.6, x + 0.6, y + 0.5, z + 0.6, '#d5d0c6', 1); y += 0.5;
    m.cil(x, z, y, y + 1.05, 0.52, 0.52, col, 0, { k: 12, tapa: false }).cil(x, z, y + 1.05, y + 1.32, 0.52, 0.2, col, 0, { k: 12, tapa: false }).cil(x, z, y + 1.32, y + 1.42, 0.2, 0.2, col, 0, { k: 8 });
    [0.3, 0.6, 0.9].forEach(function (h) { m.cil(x, z, y + h, y + h + 0.04, 0.545, 0.545, col, 0, { k: 12 }); });
  }
  function azoteaCosas(m, r, w, d, y, det) {
    tinaco(m, w * (0.2 + 0.25 * r()), d * 0.72, y, r() < 0.55 ? '#1d1e20' : '#cdbb9a');
    m.cil(w * 0.75, d * 0.8, y + 0.25, y + 0.95, 0.3, 0.3, '#d9d9d6', 11, { k: 10 });
    m.caja(w * 0.58, y, d * 0.38, w * 0.58 + 1.3, y + 0.28, d * 0.38 + 1.1, '#d6d3cb', 1).caja(w * 0.58 + 0.08, y + 0.28, d * 0.38 + 0.08, w * 0.58 + 1.22, y + 0.38, d * 0.38 + 1.02, '#dfe8ea', 9);
    if (det) { m.caja(w * 0.12, y, d * 0.3, w * 0.12 + 0.03, y + 2.1, d * 0.3 + 0.03, '#8b8e90', 11).caja(w * 0.12 - 0.5, y + 1.95, d * 0.3, w * 0.12 + 0.5, y + 1.98, d * 0.3 + 0.03, '#8b8e90', 11); }
  }
  function maceta(m, x, z, y, s, r) { m.cil(x, z, y, y + 0.42 * s, 0.17 * s, 0.24 * s, r && r() < 0.5 ? '#a9623f' : '#5a5c5e', 0, { k: 8 }); mata(m, x, y + 0.42 * s, z, 0.42 * s, 14, '#5d7f3f', r || Math.random); }
  // follaje: tarjetas alrededor de un centro, con normales de esfera para que la luz las redondee
  function mata(m, x, y, z, R, n, col, r, o) {
    o = o || {}; col = hx(col); var k, sy = o.sy || 0.85;
    for (k = 0; k < n; k++) {
      var t = 2 * Math.PI * r(), u = o.media ? r() * 1.15 - 0.15 : 2 * r() - 1, q = Math.sqrt(Math.max(0, 1 - u * u)), rr = R * (0.62 + 0.38 * Math.sqrt(r())), N = [q * Math.cos(t), u, q * Math.sin(t)];
      var c = [x + N[0] * rr, y + N[1] * rr * sy, z + N[2] * rr], s = (o.s || R * 0.62) * (0.75 + 0.5 * r()), a = r() * 6.283, ti = (r() - 0.5) * 1.1;
      var A = [Math.cos(a), 0, Math.sin(a)], B = [-Math.sin(a) * Math.sin(ti), Math.cos(ti), Math.cos(a) * Math.sin(ti)];
      var e = 0.86 + 0.28 * r(), C = [col[0] * e, col[1] * e, col[2] * e], ao = 0.55 + 0.45 * Math.max(0, Math.min(1, 0.5 + 0.6 * N[1])), g = Math.floor(r() * 255);
      var P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (w) { return [c[0] + (A[0] * w[0] + B[0] * w[1]) * s, c[1] + (A[1] * w[0] + B[1] * w[1]) * s, c[2] + (A[2] * w[0] + B[2] * w[1]) * s]; });
      var nn = [N[0] * 0.85, N[1] * 0.6 + 0.45, N[2] * 0.85], l = Math.hypot(nn[0], nn[1], nn[2]); m.quad(P, [nn[0] / l, nn[1] / l, nn[2] / l], C, 12, { ao: ao, h: g }); if (m.dos) m.reves();
    }
  }
  function cerca(m, x0, x1, z, r, col) { var n = Math.max(2, Math.round((x1 - x0) / 0.32)), i; for (i = 0; i < n; i++) mata(m, x0 + (x1 - x0) * (i + 0.5) / n, 0.42, z, 0.34, 7, col || '#55773a', r, { s: 0.27 }); }

  /* ---------- casas distintas entre sí ---------- */
  // e: {k estilo, w ancho, d fondo, y patio de enfrente en metros, det, r azar}. Frente en z=0; el patio va de -y a 0
  var ESTILOS = {
    // moderna de dos pisos: volumen volado, panel de piedra y ventanal
    moderna: function (m, e) {
      var w = e.w, d = e.d, r = e.r, h = 2.85, H = 5.75, v = e.y > 1.5 ? 1.1 : 0.35, gx = w * 0.56, p = r() < 0.5 ? 5 : 7;
      cuerpo(m, 0, 0, w, d, 0, H, { pretil: 0.45 });
      m.caja(0.0, h, -v, gx, H + 0.62, 0.02, '#ffffff', 1, { g: 1, q: 'b' }).caja(0, h - 0.1, -v - 0.03, gx, h + 0.06, 0, '#e9e7e1', 1, { q: 'b' });
      m.caja(gx + 0.12, 0, -0.16, gx + 0.95, H + 0.95, 0.3, p === 5 ? '#8d8172' : '#b9a68c', p, { q: 'a' });
      ventana(m, 0.45, h + 0.75, gx - 0.45, h + 2.3, -v, { hojas: 3, cort: '#b7b3a8' }); m.caja(0.3, h + 2.36, -v - 0.28, gx - 0.3, h + 2.46, -v, '#d8d5cd', 1, { q: 'b' });
      ventana(m, gx + 1.15, h + 0.4, w - 0.3, h + 2.35, 0, { hojas: 1 });
      puerta(m, gx + 1.15, Math.min(w - 0.3, gx + 2.15), 2.35, 0, '#6b4a31', { luz: 1 }); ventana(m, 0.5, 0.5, gx - 0.5, 2.3, 0, { hojas: 3, cort: '#8b8f90' });
      for (var i = 0; i < 9; i++) m.caja(gx + 1.12, 2.5 + i * 0.09, -0.1, w - 0.25, 2.55 + i * 0.09, 0, '#7a5638', 6, { q: 'b' });
      if (e.y > 1.5) { m.caja(gx + 1, 0, -e.y, w - 0.05, 0.04, 0, '#cfcac0', 3, { q: 'a' }); m.caja(gx + 0.1, 0, -e.y + 0.2, gx + 0.9, 0.35, -0.3, '#e2ded5', 1); cerca(m, gx + 0.2, gx + 0.8, -e.y * 0.5, r); }
    },
    // dos pisos con aleros de teja y barda de herrería
    tejas: function (m, e) {
      var w = e.w, d = e.d, r = e.r, H = 5.5, y = e.y, rj = e.det ? '#26282a' : 0;
      cuerpo(m, 0, 0, w, d, 0, H, { pretil: 0.35, azotea: '#b7785e' }); tejado(m, -0.05, w + 0.05, 2.62, 0, y > 1.5 ? 1.15 : 0.55, y > 1.5 ? 0.55 : 0.3); tejado(m, -0.08, w + 0.08, H + 0.05, 0, 0.5, 0.3);
      ventana(m, 0.55, 0.85, 0.55 + w * 0.32, 2.2, 0, { jamba: '#d9c3a2', reja: rj, marco: '#5b3d29', cort: '#c9bfa9' }); puerta(m, w * 0.55, w * 0.55 + 1.05, 2.15, 0, '#5b3a24', { marco: '#d9c3a2', luz: 1 });
      ventana(m, 0.6, 3.5, 0.6 + w * 0.28, 4.75, 0, { jamba: '#d9c3a2', marco: '#5b3d29', cort: '#cfc7b6' }); ventana(m, w * 0.56, 3.5, w * 0.56 + w * 0.28, 4.75, 0, { jamba: '#d9c3a2', marco: '#5b3d29', cort: '#cfc7b6' });
      if (y > 1.5) {
        m.caja(0, 0, -y, w * 0.46, 0.7, -y + 0.16, '#ffffff', 1, { g: 1 }); reja(m, 0.05, 0.7, w * 0.46 - 0.05, 1.75, -y + 0.06, '#26282a', e.det ? 0.13 : 0.3); m.caja(w * 0.46, 0, -y - 0.03, w * 0.46 + 0.3, 2.05, -y + 0.27, '#ffffff', 1, { g: 1 }).caja(w - 0.3, 0, -y - 0.03, w, 2.05, -y + 0.27, '#ffffff', 1, { g: 1 }).caja(w * 0.46 - 0.05, 2.05, -y - 0.08, w * 0.46 + 0.35, 2.15, -y + 0.32, '#b5603f', 10).caja(w - 0.35, 2.05, -y - 0.08, w + 0.05, 2.15, -y + 0.32, '#b5603f', 10);
        reja(m, w * 0.46 + 0.33, 0.05, w - 0.33, 1.95, -y + 0.1, '#26282a', e.det ? 0.14 : 0.3); cerca(m, 0.3, w * 0.42, -y + 0.7, r); mata(m, 0.7, 1.5, -y * 0.45, 0.75, 34, '#7b4a77', r, { s: 0.35 });
      }
    },
    // barda y portón al paño de la banqueta, balcón arriba
    porton: function (m, e) {
      var w = e.w, d = e.d, r = e.r, H = 5.6, y = e.y, zp = y > 1.5 ? -y + 0.02 : 0, g0 = w * 0.36, B = 2.75, c = r() < 0.5 ? '#5a3b28' : '#3c4043';
      cuerpo(m, 0, 0, w, d, 0, H, { pretil: 0.5 });
      if (y > 1.5) { m.caja(0, 0, zp, g0, B, zp + 0.18, '#ffffff', 1, { g: 1 }).caja(w - 0.28, 0, zp, w, B, zp + 0.18, '#ffffff', 1, { g: 1 }).caja(0, B, zp - 0.06, w, B + 0.14, zp + 0.24, '#d8cdbb', 3); m.caja(g0, 2.45, zp, w - 0.28, B, zp + 0.18, '#ffffff', 1, { g: 1, q: 't' }); }
      porton(m, g0, w - 0.28, 2.45, zp, c); puerta(m, 0.55, 1.45, 2.15, zp, c, { mat: c === '#5a3b28' ? 6 : 11, luz: 1 });
      m.caja(0.02, 0, zp - 0.03, 0.42, B, zp, '#ffffff', 5, { g: 2, q: 'ab' });
      m.caja(w * 0.3, 2.85, -0.95, w - 0.2, 3.0, 0, '#e4e0d6', 3, { q: '' }); reja(m, w * 0.3, 3.0, w - 0.2, 3.95, -0.93, '#2b2d30', e.det ? 0.12 : 0.28); [[w * 0.3, 0], [w - 0.23, 0]].forEach(function (q) { m.barra([q[0], 3.93, -0.92], [q[0], 3.93, 0], 0.03, '#2b2d30', 11); });
      ventana(m, w * 0.38, 3.02, w - 0.5, 5.05, 0, { hojas: 3, cort: '#d8d2c5' }); ventana(m, 0.4, 3.75, w * 0.3 - 0.3, 4.95, 0, {});
      m.caja(0, H + 0.38, -0.12, w, H + 0.52, 0, '#d8cdbb', 3, { q: 'b' });
    },
    // una planta con cornisa, zoclo de color y rejas
    planta: function (m, e) {
      var w = e.w, d = e.d, r = e.r, H = 2.95, y = e.y, rj = e.det ? '#e9e7e2' : 0;
      cuerpo(m, 0, 0, w, d, 0, H, { pretil: 0.55 }); m.caja(-0.02, 0, -0.035, w + 0.02, 0.75, 0, '#ffffff', 1, { g: 2, q: 'ab' }).caja(-0.04, H + 0.2, -0.16, w + 0.04, H + 0.4, 0, '#e8e0d0', 3, { q: 'b' });
      ventana(m, 0.55, 0.95, 0.55 + w * 0.26, 2.25, 0, { reja: rj, marco: BLANCO, cort: '#cdbfa7' }); puerta(m, w * 0.43, w * 0.43 + 0.95, 2.15, 0, '#7a4a2c', { luz: 1 });
      if (y > 1.5) { ventana(m, w * 0.68, 0.95, w - 0.45, 2.25, 0, { reja: rj, marco: BLANCO, cort: '#cdbfa7' }); m.caja(0, 0, -y, w * 0.6, 0.55, -y + 0.15, '#ffffff', 1, { g: 1 }); reja(m, 0.03, 0.55, w * 0.6, 1.5, -y + 0.05, '#e9e7e2', e.det ? 0.14 : 0.3); reja(m, w * 0.62, 0.05, w - 0.03, 1.5, -y + 0.05, '#e9e7e2', e.det ? 0.14 : 0.3); tejado(m, w * 0.36, w + 0.02, 2.5, 0, 1.0, 0.42); cerca(m, 0.3, w * 0.55, -y + 0.65, r); mata(m, 0.9, 1.7, -y * 0.45, 0.9, 40, '#4d7a35', r, { s: 0.4 }); m.cil(0.9, -y * 0.45, 0, 1.3, 0.07, 0.05, '#6d5844', 6, { k: 6 }); }
      else porton(m, w * 0.62, w - 0.35, 2.35, 0, r() < 0.5 ? '#7d3b2e' : '#3d5a4c');
    },
    // tres niveles angostos con balcones de vidrio y pérgola
    alta: function (m, e) {
      var w = e.w, d = e.d, r = e.r, H = 8.35, y = e.y, i;
      cuerpo(m, 0, 0, w, d, 0, H - 2.75, { pretil: 0.12 }); cuerpo(m, 0, 2.4, w, d, H - 2.75, H, { pretil: 0.4 });
      m.caja(0, 0, -0.14, w * 0.2, H - 2.2, 0.2, '#ffffff', 8, { g: 2, q: 'a' });
      ventana(m, w * 0.28, 0.4, w * 0.62, 2.35, 0, { hojas: 2 }); puerta(m, w * 0.7, w * 0.7 + 1, 2.3, 0, '#3a3d40', { mat: 11, luz: 1 });
      ventana(m, w * 0.28, 2.95, w - 0.35, 5.0, 0, { hojas: 3, cort: '#cfcabf' }); m.caja(w * 0.24, 2.78, -0.9, w, 2.92, 0, '#dedad1', 3, { q: '' });
      m.quad([[w * 0.24, 2.95, -0.88], [w, 2.95, -0.88], [w, 3.85, -0.88], [w * 0.24, 3.85, -0.88]], [0, 0, -1], hx('#a9b8bb'), 9); m.caja(w * 0.24, 3.85, -0.91, w, 3.9, -0.86, '#c7c9c9', 11);
      ventana(m, 0.4, H - 2.55, w - 0.4, H - 0.45, 2.4, { hojas: 4, cort: '#aeb3b4' });
      for (i = 0; i < 7; i++) m.caja(0.1 + i * (w - 0.3) / 6, H - 0.32, 0.1, 0.2 + i * (w - 0.3) / 6, H - 0.18, 2.5, '#6e4b31', 6, { q: '' });
      [0.12, w - 0.24].forEach(function (x) { m.caja(x, H - 2.65, 0.15, x + 0.12, H - 0.32, 0.27, '#6e4b31', 6, { q: 'at' }); }); m.caja(0.1, H - 0.34, 0.12, w - 0.1, H - 0.2, 0.26, '#6e4b31', 6, { q: '' });
      m.quad([[0.05, H - 2.6, 0.06], [w - 0.05, H - 2.6, 0.06], [w - 0.05, H - 1.7, 0.06], [0.05, H - 1.7, 0.06]], [0, 0, -1], hx('#a9b8bb'), 9);
      if (y > 1.5) { m.caja(w * 0.66, 0, -y, w - 0.05, 0.04, 0, '#d2cdc3', 3); m.caja(0.05, 0, -y, w * 0.2, 0.5, -0.1, '#d9d5cb', 1); cerca(m, 0.15, w * 0.2, -y * 0.5, r, '#66863f'); }
    },
    // dos pisos con marcos de cantera y balcones chicos
    cantera: function (m, e) {
      var w = e.w, d = e.d, r = e.r, H = 5.9, y = e.y, q = '#cfa58c', rj = e.det ? '#232527' : 0, i;
      cuerpo(m, 0, 0, w, d, 0, H, { pretil: 0.55 }); m.caja(-0.05, H + 0.3, -0.24, w + 0.05, H + 0.52, 0, q, 7, { q: 'b' }).caja(-0.03, 2.86, -0.12, w + 0.03, 3.04, 0, q, 7, { q: 'b' }).caja(-0.02, 0, -0.07, w + 0.02, 0.6, 0, q, 7, { q: 'ab' });
      [0, w - 0.32].forEach(function (x) { for (i = 0; i < 14; i++) m.caja(x - (i % 2 ? 0 : 0.03), 0.6 + i * 0.4, -0.055, x + (i % 2 ? 0.24 : 0.35), 0.97 + i * 0.4, 0, q, 7, { q: 'ab' }); });
      ventana(m, 0.7, 0.95, 1.75, 2.35, 0, { jamba: q, reja: rj, marco: '#54381f', cort: '#d8cfbd', hojas: 2 }); puerta(m, w * 0.44, w * 0.44 + 1.15, 2.4, 0, '#4b2f1c', { marco: q, luz: 1 });
      if (y > 1.5 || w > 7) { ventana(m, w - 1.95, 0.95, w - 0.75, 2.35, 0, { jamba: q, reja: rj, marco: '#54381f', cort: '#d8cfbd' }); }
      [0.75, w / 2 - 0.5, w - 1.8].forEach(function (x) { ventana(m, x, 3.1, x + 1.0, 5.1, 0, { jamba: q, marco: '#54381f', cort: '#d8cfbd', hojas: 2, repisa: 0 }); m.caja(x - 0.18, 2.98, -0.48, x + 1.18, 3.08, 0, q, 7, { q: '' }); reja(m, x - 0.15, 3.08, x + 1.15, 3.95, -0.45, '#232527', e.det ? 0.11 : 0.3); });
      if (y > 1.5) { m.caja(w * 0.42, 0, -y, w * 0.42 + 1.45, 0.05, 0, '#d6b9a3', 17); cerca(m, 0.2, w * 0.4, -y + 0.3, r); cerca(m, w * 0.42 + 1.6, w - 0.2, -y + 0.3, r); mata(m, w * 0.22, 1.2, -y * 0.5, 0.7, 30, '#b34a6a', r, { s: 0.33 }); }
    }
  };
  function espalda(m, e, H) {   // lado de atrás: ventanas, puerta y barda del patio
    var w = e.w, d = e.d; m.pon(w, d, 180);
    ventana(m, 0.5, 0.9, 1.7, 2.1, 0, { repisa: 0 }); puerta(m, w * 0.5, w * 0.5 + 0.85, 2.1, 0, '#8a8d8f', { mat: 11 }); if (H > 4) { ventana(m, 0.7, 3.7, 1.9, 4.9, 0, {}); ventana(m, w - 2.1, 3.7, w - 0.8, 4.9, 0, {}); }
    m.quita();
  }
  var ALTO = { moderna: 6.2, tejas: 5.9, porton: 6.1, planta: 3.5, alta: 8.8, cantera: 6.45 };
  function casa(m, k, w, d, y, det, semilla, fondo) {
    var e = { w: w - 0.04, d: d, y: y, det: det, r: azar(semilla) }, a = m.n; ESTILOS[k](m, e); espalda(m, e, ALTO[k]); azoteaCosas(m, e.r, e.w, d, { moderna: 5.75, tejas: 5.5, porton: 5.6, planta: 2.95, alta: 8.35, cantera: 5.9 }[k], det);
    if (fondo > d + 0.5) { m.caja(0, 0, d, 0.12, 2.3, fondo, '#ffffff', 1, { g: 1 }).caja(e.w - 0.12, 0, d, e.w, 2.3, fondo, '#ffffff', 1, { g: 1 }).caja(0, 0, fondo - 0.12, e.w, 2.3, fondo, '#ffffff', 1, { g: 1 }); }
    if (y > 0.3) { m.caja(-0.0, 0, -y, 0.1, 1.1, 0, '#ffffff', 1, { g: 1 }); }
    return { a: a, n: m.n - a, w: w, x0: 0, b: [0, 0, -Math.max(y, 0.9), w, ALTO[k] + 2, Math.max(d, fondo || 0)] };
  }
  var PAL = [['#f1ede3', '#9a6a4c'], ['#e8d3ae', '#a5563b'], ['#d99a78', '#7c3f2d'], ['#e9e4da', '#4f5b60'], ['#cfd6cf', '#6f8a78'], ['#efe0c4', '#b9834f'], ['#dcb49c', '#8c5a48'], ['#f4f1ea', '#7f7468'], ['#c9b08c', '#6b4f3a'], ['#e6c67f', '#a3603a'], ['#d7dde0', '#51626d'], ['#e3b7a4', '#994f45']];
  var PALR = [['#f3f1ec', '#8d8172'], ['#e6e3dc', '#54585b'], ['#d9d3c7', '#7a5c44'], ['#f6f4ef', '#a58f78'], ['#cfccc4', '#3f4548'], ['#ece2d1', '#8b6a4d']];

  /* ---------- árboles, postes y carros ---------- */
  function arbolRedondo(m, r, n) { var i; m.cil(0, 0, 0, 1.9, 0.11, 0.08, '#7a6a58', 6, { k: 7, tapa: false }); for (i = 0; i < 3; i++) m.barra([0, 1.7, 0], [Math.cos(i * 2.1) * 0.6, 2.6, Math.sin(i * 2.1) * 0.6], 0.07, '#7a6a58', 6); mata(m, 0, 3.0, 0, 1.25, n, '#4a6c38', r, { s: 0.42 }); mata(m, 0, 2.9, 0, 0.85, n >> 2, '#35572a', r, { s: 0.6 }); }
  function arbolAncho(m, r, n, col) {
    var i, C = []; m.cil(0, 0, 0, 2.3, 0.17, 0.12, '#6f5f50', 6, { k: 8, tapa: false });
    for (i = 0; i < 6; i++) { var a = i * 1.05 + r() * 0.5, R = 1.2 + r() * 0.7, y = 3.9 + r() * 1.3; m.barra([0, 2.2, 0], [Math.cos(a) * R, y, Math.sin(a) * R], 0.09, '#6f5f50', 6); C.push([Math.cos(a) * R, y, Math.sin(a) * R]); }
    C.push([0, 5.3, 0]); C.forEach(function (c) { mata(m, c[0], c[1], c[2], 1.15, Math.round(n / 7), col, r, { s: 0.5 }); });
  }
  function palma(m, r) {
    var i, j; m.cil(0, 0, 0, 5.4, 0.2, 0.14, '#8d7b66', 6, { k: 8, tapa: false });
    for (i = 0; i < 15; i++) { var a = i * 0.84 + r() * 0.3, up = 0.9 - (i % 3) * 0.55, p = [0, 5.4, 0], ca = Math.cos(a), sa = Math.sin(a);
      for (j = 1; j <= 5; j++) { var t = j / 5, R = 2.1 * t, q = [ca * R, 5.4 + up * Math.sin(t * 2.4) - 1.3 * t * t, sa * R], w = 0.3 * (1 - t * 0.75), S = [-sa * w, 0, ca * w], c = hx(i % 2 ? '#5f8a3c' : '#4f7a35');
        m.quad([[p[0] - S[0], p[1], p[2] - S[2]], [p[0] + S[0], p[1], p[2] + S[2]], [q[0] + S[0], q[1], q[2] + S[2]], [q[0] - S[0], q[1], q[2] - S[2]]], [0, 1, 0], c, 12, { h: 255, ao: 0.9 }); p = q; } }
  }
  function posteLuz(m) { m.cil(0, 0, 0, 0.5, 0.11, 0.09, '#5b5f62', 11, { k: 8 }).cil(0, 0, 0.5, 5.6, 0.06, 0.045, '#5b5f62', 11, { k: 8 }).barra([0, 5.5, 0], [0, 5.85, -1.1], 0.05, '#5b5f62', 11).caja(-0.12, 5.8, -1.55, 0.12, 5.9, -0.95, '#4a4d50', 11, { q: '' }).caja(-0.09, 5.785, -1.5, 0.09, 5.8, -1.0, '#f3efe2', 0, { q: 't' }); }
  function posteCables(m) { m.cil(0, 0, 0, 8.6, 0.15, 0.1, '#b9b5ac', 3, { k: 8 }).caja(-0.06, 7.9, -0.95, 0.06, 8.02, 0.95, '#9a968d', 3, { q: '' }); [-0.85, 0, 0.85].forEach(function (z) { m.cil(0, z, 8.02, 8.22, 0.05, 0.035, '#6b3e2e', 0, { k: 6 }); }); m.cil(0.32, 0, 6.5, 7.35, 0.22, 0.22, '#9ea3a4', 11, { k: 10 }); }
  function cables(m, x0, x1, z, y) { [[-0.85, 8.2], [0, 8.2], [0.85, 8.2], [0.12, 6.2], [0.16, 5.9]].forEach(function (q) { var k = 8, i, p = null; for (i = 0; i <= k; i++) { var t = i / k, c = [x0 + (x1 - x0) * t, y + q[1] - 0.55 * 4 * t * (1 - t), z + q[0]]; if (p) m.barra(p, c, 0.022, '#2a2b2c', 0); p = c; } }); }
  // carro genérico, sin marca: secciones a lo largo y cabina de vidrio. Frente hacia -z, pintura con g=1
  var CARROS = {
    sedan: { w: 0.9, s: [[-2.25, .36, .62, .62], [-2.15, .3, .74, .74], [-1.35, .28, .9, .9], [-0.95, .28, .95, .97], [-0.25, .28, .97, 1.4], [0.75, .28, .98, 1.44], [1.45, .28, 1.0, 1.14], [1.95, .3, .98, .99], [2.25, .36, .86, .86]] },
    hatch: { w: 0.88, s: [[-2.0, .36, .64, .64], [-1.9, .3, .78, .78], [-1.2, .28, .94, .94], [-0.95, .28, .97, 1.0], [-0.25, .28, .98, 1.46], [0.9, .28, 1.0, 1.5], [1.6, .28, 1.02, 1.36], [1.88, .3, 1.0, 1.02], [1.98, .36, .8, .8]] },
    suv: { w: 0.95, s: [[-2.28, .42, .8, .8], [-2.18, .36, .95, .95], [-1.35, .34, 1.08, 1.08], [-1.05, .34, 1.1, 1.13], [-0.4, .34, 1.12, 1.66], [1.2, .34, 1.14, 1.7], [1.95, .34, 1.15, 1.56], [2.22, .36, 1.12, 1.14], [2.3, .42, .95, .95]] }
  };
  function carro(m, tipo) {
    var K = CARROS[tipo], S = K.s, W = K.w, P = [], i, j, lad, C = [1, 1, 1], N = S.length;
    function anillo(q, i) { var z = q[0], b = q[1], c = q[2], t = q[3], e = i === 0 || i === N - 1 ? 0.86 : i === 1 || i === N - 2 ? 0.95 : 1, w = W * e, cab = t - c > 0.12, wt = cab ? w * 0.72 : w * 0.9; return [[w * 0.93, b, z], [w, b + (c - b) * 0.35, z], [w * 0.99, c - 0.12, z], [w * 0.93, c, z], [cab ? wt * 1.03 : wt * 0.98, cab ? t - 0.05 : t + 0.01, z], [wt * 0.86, t + (cab ? 0.02 : 0.02), z], [0, t + 0.045, z]]; }
    for (i = 0; i < N; i++) P.push(anillo(S[i], i));
    function nor(a, b, c) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }
    var NN = P.map(function (r, i) { return r.map(function (p, j) { var a = P[Math.max(0, i - 1)][j], b = P[Math.min(N - 1, i + 1)][j], c = r[Math.max(0, j - 1)], d = r[Math.min(6, j + 1)]; var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1, s = n[0] * p[0] + n[1] * (p[1] - 0.6) < 0 ? -1 : 1; if (j === 6) return [0, 1, 0]; return [n[0] / l * s, n[1] / l * s, n[2] / l * s]; }); });
    for (lad = -1; lad <= 1; lad += 2) for (i = 0; i < N - 1; i++) for (j = 0; j < 6; j++) {
      var h0 = S[i][3] - S[i][2] > 0.12, h1 = S[i + 1][3] - S[i + 1][2] > 0.12, vid = (j === 3 && (h0 || h1)) || (j > 3 && h0 !== h1), F = function (p) { return [p[0] * lad, p[1], p[2]]; };
      var a = F(P[i][j]), b = F(P[i + 1][j]), c = F(P[i + 1][j + 1]), d = F(P[i][j + 1]), na = F(NN[i][j]), nb = F(NN[i + 1][j]), nc = F(NN[i + 1][j + 1]), nd = F(NN[i][j + 1]), mt = vid ? 14 : 13, cl = vid ? [0.07, 0.08, 0.09] : C, o = vid ? {} : { g: 1 };
      if (j === 0) { mt = 0; cl = [0.09, 0.09, 0.1]; o = {}; }
      m.tri(a, b, c, na, nb, nc, cl, mt, o); m.tri(a, c, d, na, nc, nd, cl, mt, o);
    }
    [0, N - 1].forEach(function (i) { var s = i ? 1 : -1, r = P[i]; for (j = 0; j < 6; j++) [1, -1].forEach(function (l) { m.tri([0, r[0][1], r[0][2]], [r[j][0] * l, r[j][1], r[j][2]], [r[j + 1][0] * l, r[j + 1][1], r[j + 1][2]], [0, 0, s], [0, 0, s], [0, 0, s], C, 13, { g: 1 }); });
      var z = r[0][2] + s * 0.012, y = S[i][2]; [1, -1].forEach(function (l) { m.quad([[l * W * 0.48, y - 0.17, z], [l * W * 0.82, y - 0.17, z], [l * W * 0.82, y - 0.03, z], [l * W * 0.48, y - 0.03, z]], [0, 0, s], i ? [0.55, 0.04, 0.04] : [0.93, 0.94, 0.92], 0); });
      m.quad([[-W * 0.42, y - 0.24, z], [W * 0.42, y - 0.24, z], [W * 0.42, y - 0.06, z], [-W * 0.42, y - 0.06, z]], [0, 0, s], i ? [0.2, 0.2, 0.21] : [0.06, 0.06, 0.07], 0); });
    // poste entre ventanas, espejos, ruedas y salpicaderas
    var L = S[N - 1][0] * 0.62, R = tipo === 'suv' ? 0.36 : 0.32, k = 14;
    [[-L, 1], [-L, -1], [L - 0.05, 1], [L - 0.05, -1]].forEach(function (q) {
      var x = q[1] * (W + 0.005), i, n = [q[1], 0, 0]; for (i = 0; i < k; i++) { var a = 2 * Math.PI * i / k, b = 2 * Math.PI * (i + 1) / k, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)];
        m.tri([x, R, q[0]], [x, R + A[1] * R * 1.16, q[0] + A[0] * R * 1.16], [x, R + B[1] * R * 1.16, q[0] + B[0] * R * 1.16], n, n, n, [0.03, 0.03, 0.03], 0);
        var X = x + q[1] * 0.012; m.quad([[X, R + A[1] * R * 0.64, q[0] + A[0] * R * 0.64], [X, R + B[1] * R * 0.64, q[0] + B[0] * R * 0.64], [X, R + B[1] * R, q[0] + B[0] * R], [X, R + A[1] * R, q[0] + A[0] * R]], n, [0.09, 0.09, 0.095], 0);
        if (i % 3 !== 2) m.tri([X, R, q[0]], [X, R + A[1] * R * 0.64, q[0] + A[0] * R * 0.64], [X, R + B[1] * R * 0.64, q[0] + B[0] * R * 0.64], n, n, n, [0.62, 0.63, 0.65], 11);
        var na = [0, A[1], A[0]], nb = [0, B[1], B[0]], Y = x - q[1] * 0.22; m.tri([X, R + A[1] * R, q[0] + A[0] * R], [X, R + B[1] * R, q[0] + B[0] * R], [Y, R + B[1] * R, q[0] + B[0] * R], na, nb, nb, [0.07, 0.07, 0.07], 0); m.tri([X, R + A[1] * R, q[0] + A[0] * R], [Y, R + B[1] * R, q[0] + B[0] * R], [Y, R + A[1] * R, q[0] + A[0] * R], na, nb, na, [0.07, 0.07, 0.07], 0); } });
    [1, -1].forEach(function (l) { m.caja(l > 0 ? W * 0.95 : -W - 0.15, S[3][2] - 0.02, -0.78, l > 0 ? W + 0.15 : -W * 0.95, S[3][2] + 0.13, -0.62, '#ffffff', 13, { g: 1, q: '' }); m.caja(l > 0 ? W * 0.985 : -W - 0.004, 0.72, 0.18, l > 0 ? W + 0.004 : -W * 0.985, 0.745, 0.34, '#c8cacb', 11, { q: '' }); });
  }
  var PINTURAS = ['#c9ccce', '#f0f0ee', '#2b2d30', '#7c1f22', '#2f4666', '#8b8f92', '#55606a', '#b8b0a2'];

  /* ---------- la ciudad a lo lejos (compartida, se arma una vez) ---------- */
  function ru(x, z) { var s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vn(x, z) { var i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (ru(i, j) * (1 - f) + ru(i + 1, j) * f) * (1 - g) + (ru(i, j + 1) * (1 - f) + ru(i + 1, j + 1) * f) * g; }
  function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  var RE = null;   // relieve del punto elegido; vacío, el de siempre
  function alto(x, z) {   // relieve: planicie, loma poblada y cerros al fondo
    var r = Math.hypot(x, z), a = Math.atan2(x, z), h = -0.4;
    h += sm(130, 1150, r) * (30 + 46 * vn(x * 0.0016 + 9, z * 0.0016 + 4)) + sm(140, 420, r) * 7 * vn(x * 0.009, z * 0.009);
    var c = 0.5 + 0.5 * Math.cos(a - 0.35), p = vn(a * 2.6 + 20, r * 0.0009) * 0.65 + vn(a * 7 + 3, r * 0.002) * 0.35;
    h += sm(1300, 2700, r) * (1 - 0.35 * sm(3300, 4200, r)) * (95 + 300 * p * (0.45 + 0.75 * c));
    if (RE) return h + relieve(x, z, r, a);
    var dx = x - 1500, dz = z - 2500; h += 250 * Math.pow(Math.max(0, 1 - Math.hypot(dx, dz) / 1150), 1.5);   // un cerro ancho y solo, como el Cimatario
    return h;
  }
  function relieve(x, z, r, a) {   // corrige el relieve de siempre a lo del punto
    var c = 0.5 + 0.5 * Math.cos(a - 0.35), p = vn(a * 2.6 + 20, r * 0.0009) * 0.65 + vn(a * 7 + 3, r * 0.002) * 0.35, h = 0, k = RE.cim;
    h += (RE.loma - 1) * (sm(130, 1150, r) * (30 + 46 * vn(x * 0.0016 + 9, z * 0.0016 + 4)) + sm(140, 420, r) * 7 * vn(x * 0.009, z * 0.009));
    h += (RE.cerro - 1) * sm(1300, 2700, r) * (1 - 0.35 * sm(3300, 4200, r)) * (95 + 300 * p * (0.45 + 0.75 * c));
    if (k) h += k[2] * Math.pow(Math.max(0, 1 - Math.hypot(x - k[0], z - k[1]) / k[3]), 1.5);
    return h;
  }
  function ciudad(chica, punto, sem) { RE = PUNTOS.hasOwnProperty(punto) ? PUNTOS[punto] : null; try { return pueblo(chica, sem || 0); } finally { RE = null; } }
  function pueblo(chica, sem) {
    var m = new M(chica ? 60000 : 140000), r = azar(77 + sem), i, j, k, R = [70, 100, 140, 190, 250, 330, 430, 560, 730, 950, 1200, 1500, 1850, 2200, 2550, 2900, 3300, 3800], A = chica ? 72 : 120, out = {};
    function nr(x, z) { var e = Math.max(4, Math.hypot(x, z) * 0.02), a = alto(x + e, z) - alto(x - e, z), b = alto(x, z + e) - alto(x, z - e), l = Math.hypot(a, 2 * e, b); return [-a / l, 2 * e / l, -b / l]; }
    var G = R.map(function (q) { var o = []; for (j = 0; j <= A; j++) { var a = 2 * Math.PI * j / A, x = Math.sin(a) * q, z = Math.cos(a) * q; o.push([[x, alto(x, z), z], nr(x, z)]); } return o; });
    for (i = 0; i < R.length - 1; i++) for (j = 0; j < A; j++) { var a = G[i][j], b = G[i][j + 1], c = G[i + 1][j + 1], d = G[i + 1][j], t = R[i] >= 1500 ? 21 : 20, C = [0.52, 0.5, 0.4]; m.tri(a[0], b[0], c[0], a[1], b[1], c[1], C, t); m.tri(a[0], c[0], d[0], a[1], c[1], d[1], C, t); }
    // casas en manzanas; más juntas cerca
    var COL = ['#efe9dd', '#e2cba6', '#d8a888', '#cfc8bb', '#e9dcc3', '#c98f6e', '#dfe0dc', '#e6cf95', '#bcc3bd', '#d9b9a3'].map(hx), max = chica ? 1300 : 3600, n = 0;
    function bloque(x, z, w, d, h, y, ang, col, tipo, pisos, cols, techo) {
      m.pon(x, z, ang); var o = { g: cols, h: pisos }; w /= 2; d /= 2; var y0 = y - 4;
      [[[-w, -d], [w, -d], [0, 0, -1]], [[w, d], [-w, d], [0, 0, 1]], [[-w, d], [-w, -d], [-1, 0, 0]], [[w, -d], [w, d], [1, 0, 0]]].forEach(function (f, fi) {
        m.quad([[f[0][0], y, f[0][1]], [f[1][0], y, f[1][1]], [f[1][0], y + h, f[1][1]], [f[0][0], y + h, f[0][1]]], f[2], col, tipo, { g: fi < 2 ? cols : Math.max(1, Math.round(cols * d / w)), h: pisos, ao: [0.6, 0.6, 1, 1] });
        if (y0 < y) m.quad([[f[0][0], y0, f[0][1]], [f[1][0], y0, f[1][1]], [f[1][0], y, f[1][1]], [f[0][0], y, f[0][1]]], f[2], col, 0, { ao: 0.6 }); });
      m.quad([[-w, y + h, -d], [w, y + h, -d], [w, y + h, d], [-w, y + h, d]], [0, 1, 0], techo || [0.72, 0.68, 0.62], 16); m.quita();
    }
    function libre(x, z) { for (var q = 0; q < TORRES.length; q++) if (Math.hypot(x - TORRES[q][0], z - TORRES[q][1]) < TORRES[q][2] * 0.8 + 9) return false; return true; }
    // torres: grupo de departamentos y oficinas, hacia el lado que mira la vista de fachada
    var TORRES = [[-128, 262, 22, 62, 20], [-168, 300, 20, 78, 24], [-92, 318, 24, 50, 16], [-214, 268, 18, 44, 14], [-236, 352, 26, 88, 27], [-150, 392, 22, 57, 18], [-40, 402, 20, 47, 15], [-296, 300, 20, 52, 17], [-320, 420, 24, 66, 21], [180, 520, 24, 58, 18], [230, 470, 20, 41, 13], [420, 260, 22, 49, 16], [-620, -180, 26, 60, 19], [-560, -260, 22, 46, 15], [120, -520, 24, 55, 17], [60, -590, 20, 72, 23]];
    // con punto: torres propias, repartidas hacia donde mira la fachada y sin tapar Los Arcos
    var arc = RE ? RE.arc : null;
    function enArcos(x, z, d) { var c = Math.cos(arc[2]), s = Math.sin(arc[2]), u = x - arc[0], w = z - arc[1]; return Math.abs(u * s + w * c) < d && Math.abs(u * c - w * s) < 660; }
    if (RE) {
      TORRES = [];
      for (i = 0; i < 900 && TORRES.length < RE.tor[0]; i++) {
        var fr = TORRES.length % 4 < 3, ta = fr ? -0.75 + 1.35 * r() : r() * 6.2832, tq = RE.tor[3] + (RE.tor[4] - RE.tor[3]) * r(), tx = Math.sin(ta) * tq, tz = Math.cos(ta) * tq, tw = 18 + 9 * r(), th = RE.tor[1] + (RE.tor[2] - RE.tor[1]) * r();
        if (enArcos(tx, tz, 34) || !libre(tx, tz) || RE.igl.some(function (q) { return Math.hypot(tx - q[0], tz - q[1]) < 60; })) continue; TORRES.push([tx, tz, tw, th, Math.round(th / 3.2)]);
      }
    }
    var i0 = m.n; out.suelo = [0, i0];
    TORRES.forEach(function (T, q) {
      var y = alto(T[0], T[1]), ang = 12 + q * 23 % 40, vid = q % 3 === 1, col = [[0.86, 0.84, 0.8], [0.42, 0.52, 0.56], [0.78, 0.72, 0.64], [0.9, 0.89, 0.87]][q % 4], w = T[2], p = T[4];
      bloque(T[0], T[1], w, w * 0.72, T[3], y, ang, vid ? [0.42, 0.52, 0.58] : col, vid ? 22 : 18, p, Math.round(w / 3.4)); m.pon(T[0], T[1], ang);
      m.caja(-w * 0.2, y + T[3], -w * 0.15, w * 0.15, y + T[3] + 4, w * 0.16, col, 0); m.caja(-w / 2 - 0.4, y + T[3], -w * 0.36 - 0.4, w / 2 + 0.4, y + T[3] + 1.1, w * 0.36 + 0.4, [0.8, 0.79, 0.76], 0);
      if (!vid) { m.caja(-w * 0.12, y, -w * 0.36 - 0.8, w * 0.12, y + T[3] + 2.2, w * 0.36 + 0.8, [0.6, 0.55, 0.5], 0); } else m.caja(w * 0.32, y, -w * 0.36 - 0.5, w * 0.5 + 0.5, y + T[3] + 1.5, w * 0.36 + 0.5, [0.85, 0.85, 0.83], 0);
      m.quita(); });
    // naves de bodega, bajas y largas
    var NAV = []; for (i = 0; RE && i < 600 && NAV.length < RE.nav; i++) {
      var na = r() * 6.2832, nq = 210 + 620 * r(), bx = (Math.floor(Math.sin(na) * nq / 64) + 0.55) * 64, bz = (Math.floor(Math.cos(na) * nq / 40) + 0.56) * 40, bw = 34 + 14 * r(), bh = 7 + 3 * r();
      if (Math.hypot(bx, bz) < 190 || !libre(bx, bz) || enArcos(bx, bz, 40) || NAV.some(function (q) { return Math.hypot(bx - q[0], bz - q[1]) < 62; }) || RE.igl.some(function (q) { return Math.hypot(bx - q[0], bz - q[1]) < 60; })) continue;
      NAV.push([bx, bz]); var by = alto(bx, bz), bc = [[0.86, 0.87, 0.86], [0.74, 0.78, 0.8], [0.85, 0.8, 0.7], [0.62, 0.69, 0.75]][Math.floor(r() * 4)]; bloque(bx, bz, bw, 25, bh, by, 0, bc, 0, 1, 1, [0.8, 0.81, 0.81]);
      m.pon(bx, bz, 0); m.caja(-bw * 0.36, by, -12.9, -bw * 0.18, by + 4.4, -12.4, [0.42, 0.45, 0.48], 0).caja(bw * 0.1, by, -12.9, bw * 0.28, by + 4.4, -12.4, [0.42, 0.45, 0.48], 0).caja(-bw / 2 - 0.3, by + bh - 0.9, -12.95, bw / 2 + 0.3, by + bh + 0.3, -12.4, [0.3, 0.42, 0.52], 0); m.quita();
    }
    var HU = RE ? RE.hueco : 0.2, P1 = RE ? RE.pisos[0] : 0.22, P2 = RE ? RE.pisos[1] : 0.86, IG = RE ? RE.igl : [];
    for (i = 0; i < 40000 && n < max; i++) {
      var q = 104 + 1000 * Math.pow(r(), 1.7), an = r() * 6.2832, x = Math.sin(an) * q, z = Math.cos(an) * q, mz = 64, U = Math.floor(x / mz), V = Math.floor(z / 40);
      x = U * mz + 6 + Math.floor(r() * 7) * 8.2; z = V * 40 + (r() < 0.5 ? 9 : 25); var key = Math.round(x) + '_' + Math.round(z); if (out[key]) continue;
      if (vn(U * 0.7 + 3, V * 0.7) < HU || Math.hypot(x, z) < 104 || !libre(x, z)) continue;
      if (RE && (NAV.some(function (q) { return Math.abs(x - q[0]) < 30 && Math.abs(z - q[1]) < 21; }) || IG.some(function (q) { return Math.hypot(x - q[0], z - q[1]) < 23; }) || enArcos(x, z, 10))) continue; out[key] = 1;
      var p2 = r() < P1 ? 1 : r() < P2 ? 2 : 3, e = 0.88 + 0.2 * r(), c0 = COL[Math.floor(r() * COL.length)];
      bloque(x, z, 7.6 + r() * 0.5, 11 + r() * 3, 0.5 + p2 * 2.75, alto(x, z), 0, [c0[0] * e, c0[1] * e, c0[2] * e], 18, p2, 2, r() < 0.3 ? [0.72, 0.42, 0.32] : null);
      if (Math.hypot(x, z) < 420 && r() < 0.5) m.cil(x + r() * 3, z + 2, alto(x, z) + 0.5 + p2 * 2.75, alto(x, z) + 2.2 + p2 * 2.75, 0.6, 0.55, r() < 0.5 ? '#222326' : '#cdbb9a', 0, { k: 5 });
      n++;
    }
    for (var kk in out) if (kk.indexOf('_') > 0) delete out[kk];
    // arbolado
    for (i = 0; i < Math.round((chica ? 260 : 900) * (RE ? RE.ver : 1)); i++) { var q2 = 100 + 700 * Math.pow(r(), 1.4), a2 = r() * 6.2832, x2 = Math.sin(a2) * q2, z2 = Math.cos(a2) * q2, y2 = alto(x2, z2), s2 = 2.2 + 2.4 * r(), g2 = [0.24 + 0.1 * r(), 0.36 + 0.12 * r(), 0.18]; if (!libre(x2, z2) || NAV.some(function (q) { return Math.abs(x2 - q[0]) < 27 && Math.abs(z2 - q[1]) < 17; })) continue;
      m.cil(x2, z2, y2 + s2 * 0.35, y2 + s2 * 1.1, s2 * 0.7, s2 * 0.95, g2, 0, { k: 6, tapa: false }); m.cil(x2, z2, y2 + s2 * 1.1, y2 + s2 * 2.0, s2 * 0.95, 0.001, g2, 0, { k: 6 }); }
    // iglesia de cantera con cúpula y dos torres, genérica
    (RE ? IG : [[-62, 232]]).forEach(function (I, ii) { var X = I[0], Z = I[1], y = alto(X, Z) - (ii ? 3 : 0), C = [0.8, 0.62, 0.53], D = [0.86, 0.72, 0.62]; m.pon(X, Z, 200);
      m.caja(-7, y - 2, -14, 7, y + 13, 14, C, 0).caja(-7.6, y + 12.4, -14.6, 7.6, y + 13.2, 14.6, D, 0);
      [-7, 7].forEach(function (x) { m.caja(x - 3, y - 2, -17, x + 3, y + 17, -11, C, 0).caja(x - 2.4, y + 17, -16.4, x + 2.4, y + 23, -11.6, D, 0).caja(x - 1, y + 18, -16.6, x + 1, y + 21.6, -11.4, [0.25, 0.2, 0.18], 0).caja(x - 1.7, y + 23, -15.7, x + 1.7, y + 27, -12.3, C, 0).cil(x, -14, y + 27, y + 31, 2, 0.1, D, 0, { k: 8 }); });
      m.cil(0, 5, y + 13, y + 17, 5.4, 5.4, D, 0, { k: 14, tapa: false }); for (var j = 0; j < 5; j++) { var a = j / 5 * Math.PI / 2, b = (j + 1) / 5 * Math.PI / 2; m.cil(0, 5, y + 17 + 5.4 * Math.sin(a), y + 17 + 5.4 * Math.sin(b), 5.4 * Math.cos(a), Math.max(0.02, 5.4 * Math.cos(b)), [0.78, 0.47, 0.32], 0, { k: 14, tapa: false }); } m.cil(0, 5, y + 22.2, y + 25.4, 0.9, 0.7, D, 0, { k: 8 }); m.quita(); });
    out.casas = [i0, m.n - i0];
    // Los Arcos: acueducto de cantera rosa, 74 arcos, unos 28 m de alto y 1.28 km de largo. Aparte, para poder quitarlo
    var a0 = m.n; (function () {
      var N = chica ? 40 : 74, P = 17.3, L = N * P, i, k, C = [0.85, 0.66, 0.55], D = [0.76, 0.57, 0.47], T = 28.4, w = 2.1, g = 1.9;
      for (i = 0; i <= N; i++) { var x = -L / 2 + i * P; m.caja(x - w, -14, -g, x + w, 19.2, g, C, 23, { q: 'at' }).caja(x - w - 0.45, 18.7, -g - 0.4, x + w + 0.45, 19.6, g + 0.4, D, 23, { q: '' }).caja(x - w - 0.6, -14, -g - 0.6, x + w + 0.6, 3.2, g + 0.6, D, 23, { q: 'a' }); }
      for (i = 0; i < N; i++) { var x0 = -L / 2 + i * P + w, x1 = x0 + P - 2 * w, c = (x0 + x1) / 2, r0 = (x1 - x0) / 2, K = 10;
        for (k = 0; k < K; k++) { var a = Math.PI * k / K, b = Math.PI * (k + 1) / K, p = [c - Math.cos(a) * r0, 19.4 + Math.sin(a) * r0], q = [c - Math.cos(b) * r0, 19.4 + Math.sin(b) * r0], n = [Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0];
          [-g, g].forEach(function (z) { m.quad([[p[0], p[1], z], [q[0], q[1], z], [q[0], T, z], [p[0], T, z]], [0, 0, z < 0 ? -1 : 1], C, 23); }); m.quad([[p[0], p[1], -g], [q[0], q[1], -g], [q[0], q[1], g], [p[0], p[1], g]], n, D, 23, { ao: 0.6 }); } }
      for (i = 0; i <= N; i++) { x = -L / 2 + i * P; [-g, g].forEach(function (z) { m.quad([[x - w, 19.4, z], [x + w, 19.4, z], [x + w, T, z], [x - w, T, z]], [0, 0, z < 0 ? -1 : 1], C, 23); }); }
      m.caja(-L / 2 - w, T, -g - 0.3, L / 2 + w, T + 1.5, g + 0.3, D, 23, { q: 'a' });
    })(); out.arcos = [a0, m.n - a0]; out.m = m; if (arc) out.arc = [arc[0], alto(arc[0], arc[1]) - 4, arc[1], arc[2]]; return out;
  }
  // copia un tramo de una malla a otra, movido, girado o en espejo, con sus colores ya aplicados
  function pega(D, src, a, n, x, z, deg, mir, A, B) {
    D.mas(n); var u = src.u, f = src.f, iB = src.i, k, o, p, c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), sg = mir < 0 ? -1 : 1;
    A = A && hx(A); B = B && hx(B);
    for (k = 0; k < n; k++) {
      var j = a + (sg < 0 ? k - k % 3 + [0, 2, 1][k % 3] : k); o = j * 6; p = j * 24; var q = D.n * 24, w = D.n * 6, X = f[o] * sg, Z = f[o + 2], nx = iB[p + 12] * sg, nz = iB[p + 14], g = u[p + 22], C = g === 1 ? A : g === 2 ? B : null, t;
      for (t = 12; t < 24; t++) D.u[q + t] = u[p + t];
      D.f[w] = X * c + Z * s + x; D.f[w + 1] = f[o + 1]; D.f[w + 2] = -X * s + Z * c + z; D.i[q + 12] = nx * c + nz * s; D.i[q + 14] = -nx * s + nz * c;
      if (C && u[p + 19] < 18) { D.u[q + 16] *= C[0]; D.u[q + 17] *= C[1]; D.u[q + 18] *= C[2]; D.u[q + 22] = 0; }
      D.n++;
    }
  }
  function cajaDe(m, a, n) { var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], k, j; for (k = a; k < a + n; k++) for (j = 0; j < 3; j++) { var v = m.f[k * 6 + j]; if (v < b[j]) b[j] = v; if (v > b[j + 3]) b[j + 3] = v; } return b; }

  /* ---------- juego de piezas que pide cada casa: todo en una sola malla con su índice ---------- */
  var MODELOS = { c: [['porton', 7.2], ['tejas', 7], ['moderna', 7.6], ['planta', 7.4], ['cantera', 8], ['alta', 6.2], ['porton', 6.4], ['tejas', 8]], r: [['moderna', 9.4], ['alta', 8.2], ['cantera', 9.6], ['moderna', 8.4], ['porton', 9], ['alta', 9.2]] };
  function juego(e) {   // e: {t tipo, y patio de enfrente, d fondo de la casa, f fondo del lote, chica}
    var m = new M(120000), D = {}, r, i, det = e.chica ? 0 : 1, LT = MODELOS[e.t];
    function pon(k, fn) { var a = m.n; fn(); D[k] = [a, m.n - a, cajaDe(m, a, m.n - a)]; }
    m.dos = 1;
    if (LT) {
      LT.forEach(function (q, i) { var d = Math.min(e.d, q[0] === 'planta' ? 12 : 10.5); pon('c' + i, function () { casa(m, q[0], q[1], d, e.y, det, 11 + i * 17, e.f); }); D['c' + i].w = q[1]; });
      var L = new M(40000), S = LT.map(function (q, i) { var a = L.n; casa(L, q[0], q[1], Math.min(e.d, 10.5), e.y, 0, 11 + i * 17, e.f); return [a, L.n - a, q[1]]; }), P = e.t === 'r' ? PALR : PAL;
      for (i = 0; i < 3; i++) (function (i) { var w = 0; pon('s' + i, function () { for (var k = 0; k < 4; k++) { var j = (i * 3 + k * (i + 1) + (k > 1 ? 1 : 0)) % S.length, c = P[(i * 5 + k * 3) % P.length]; pega(m, L, S[j][0], S[j][1], w, 0, 0, 1, c[0], c[1]); w += S[j][2] + 0.04; } }); D['s' + i].w = w; })(i);
    }
    m.dos = 0;
    var nh = e.chica ? 0.45 : 1; r = azar(5);
    pon('t0', function () { arbolRedondo(m, r, Math.round(230 * nh)); }); pon('t1', function () { arbolAncho(m, r, Math.round(420 * nh), '#4d7a35'); }); pon('t2', function () { arbolAncho(m, r, Math.round(380 * nh), '#a596bd'); }); pon('t3', function () { palma(m, r); });
    pon('t4', function () { arbolRedondo(m, r, 60); });   // de lejos
    pon('p0', function () { mata(m, 0, 0.35, 0, 0.42, 26, '#5f8042', r, { s: 0.24 }); }); pon('p1', function () { maceta(m, 0, 0, 0, 1.15, r); }); pon('p2', function () { mata(m, 0, 0.8, 0, 0.6, 40, '#b0476b', r, { s: 0.28 }); });
    m.dos = 1;
    pon('luz', function () { posteLuz(m); }); pon('cab', function () { posteCables(m); });
    ['sedan', 'hatch', 'suv'].forEach(function (k, i) { pon('a' + i, function () { carro(m, k); }); });
    pon('tin', function () { tinaco(m, 0, 0, 0, '#1d1e20'); }); pon('tin2', function () { tinaco(m, 0, 0, 0, '#cdbb9a'); });
    return { b: m.b.slice(0, m.n * 24), n: m.n, d: D };
  }
  // la ciudad repartida en rebanadas alrededor de la casa, para dibujar solo las que caen en la vista
  function rebanadas(q) {
    var c = ciudad(q.chica, q.punto, q.sem), m = c.m, K = 16, N = c.arcos[0], cu = [], i, k, out = new Uint8Array(m.n * 24), seg = [], T = new Uint8Array(N / 3);
    for (k = 0; k < K; k++) cu[k] = 0;
    for (i = 0; i < N; i += 3) { var x = m.f[i * 6] + m.f[i * 6 + 6] + m.f[i * 6 + 12], z = m.f[i * 6 + 2] + m.f[i * 6 + 8] + m.f[i * 6 + 14]; k = Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 1) * K) % K; T[i / 3] = k; cu[k] += 3; }
    var o = 0, at = []; for (k = 0; k < K; k++) { seg.push([o, cu[k]]); at[k] = o; o += cu[k]; }
    for (i = 0; i < N; i += 3) { k = T[i / 3]; out.set(m.u.subarray(i * 24, (i + 3) * 24), at[k] * 24); at[k] += 3; }
    out.set(m.u.subarray(N * 24, m.n * 24), N * 24);
    return { b: out.buffer, n: m.n, seg: seg, arcos: c.arcos, arc: c.arc };
  }

  if (typeof window === 'undefined') {   // dentro de un trabajador: arma las mallas sin detener la página
    self.onmessage = function (e) { var q = e.data; try { var r = q.ciudad ? rebanadas(q) : juego(q); self.postMessage(r, [r.b]); } catch (x) { self.postMessage({ mal: String(x) }); } };
    return;
  }

  /* ---------- sombreado ---------- */
  var PH = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  var RUIDO = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}' +
    'float fbm(vec2 p){return 0.5*vn(p)+0.3*vn(p*2.13+7.3)+0.2*vn(p*4.31+1.7);}';
  var CIELO = 'uniform sampler2D uSk;uniform float uSkAz;uniform float uSkOn;uniform vec3 uSkT0;uniform vec3 uSkT1;uniform vec3 uSky;' +   // el mismo cielo del visor
    'vec3 skyc(vec3 d,float b){d=normalize(d);if(uSkOn<0.5)return mix(uSky,vec3(0.4,0.58,0.8),smoothstep(0.0,0.7,d.y));float el=asin(clamp(d.y,-1.0,1.0));float v=clamp((1.5708-el)/1.74533,0.0,1.0);float u=fract(atan(d.x,d.z)/6.28318-uSkAz);' +
    ' vec2 q=vec2(fract(u+0.5)-0.5,v);vec3 c=mix(texture2D(uSk,vec2(u,v),b).rgb,texture2D(uSk,q,b).rgb,step(abs(q.x),0.25));float w=clamp((c.b-c.r)*4.5,0.0,1.0);return mix(c,c*mix(uSkT0,uSkT1,smoothstep(0.0,0.75,d.y)),w);}';
  var TONO = 'vec3 tono(vec3 col){col*=0.92*uXp;col=clamp((col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14),0.0,1.0);col=pow(col,vec3(0.4545));float lu=dot(col,vec3(0.3,0.59,0.11));col=mix(vec3(lu),col,0.97);col=mix(col,col*col*(3.0-2.0*col),0.22);' +
    'return col*mix(vec3(0.985,0.995,1.025),vec3(1.025,1.0,0.965),smoothstep(0.2,0.8,lu));}';
  var TRAMA = 'void trama(float k){if(k<0.999&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(0.06711056,0.00583715))))>=k)discard;}';   // aparece y se quita en puntitos, sin mezclar

  var VSV = 'attribute vec3 aP;attribute vec4 aN;attribute vec4 aC;attribute vec4 aU;uniform mat4 uVP;uniform mat4 uLV;uniform vec4 uO;uniform vec2 uR;uniform vec3 uCA;uniform vec3 uCB;uniform float uDy;' +
    'varying vec3 vP;varying vec3 vL;varying vec3 vN;varying vec3 vC;varying vec4 vT;varying vec2 vU;varying vec3 vS;' +
    'void main(){vec3 p=aP;p.x*=uO.w;vec3 n=aN.xyz;n.x*=uO.w;vL=p;vec3 w=vec3(p.x*uR.x+p.z*uR.y,p.y,-p.x*uR.y+p.z*uR.x)+uO.xyz;vN=vec3(n.x*uR.x+n.z*uR.y,n.y,-n.x*uR.y+n.z*uR.x);' +
    'float g=floor(aU.z+0.5),m=floor(aC.w+0.5);vC=aC.rgb/255.0;if(m<17.5){if(g==1.0)vC*=uCA;else if(g==2.0)vC*=uCB;}vT=vec4(m,aN.w,g,aU.w);vU=aU.xy/255.0;' +
    'vec4 s=uLV*vec4(w+vN*0.06,1.0);vS=s.xyz*0.5+0.5;w.y+=uDy;if(aU.w>76.5&&aU.w<77.5&&m<0.5)w+=vN*max(0.0,(uVP*vec4(w,1.0)).w*0.0009-0.008);vP=w;gl_Position=uVP*vec4(w,1.0);}';

  // hojas: racimos de hojitas dentro de cada tarjeta
  var HOJA = 'float hoja(vec2 u,float s,float d){if(s>254.0){float e=abs(u.x-0.5)*2.0;return d<30.0&&fract(u.y*7.0+e*0.9)>0.72&&e>0.12?0.0:1.0;}vec2 q=u*2.0-1.0;float r=dot(q,q);if(r>1.0)return 0.0;float K=0.0;' +
    'for(int j=0;j<2;j++){float fj=float(j);vec2 g=u*5.2+s*0.37+fj*0.5;vec2 id=floor(g);float a=h(id+s)*6.2832;vec2 o=fract(g)-0.5-(vec2(h(id+3.1),h(id+7.7))-0.5)*0.34;o=vec2(o.x*cos(a)+o.y*sin(a),-o.x*sin(a)+o.y*cos(a))*vec2(1.15,2.1);if(dot(o,o)<0.25)K=1.0;}' +
    'return max(K,step(r,0.62*smoothstep(16.0,60.0,d)));}';

  var FSV = PH + 'varying vec3 vP;varying vec3 vL;varying vec3 vN;varying vec3 vC;varying vec4 vT;varying vec2 vU;varying vec3 vS;' +
    'uniform vec3 uE;uniform vec3 uL;uniform vec3 uS;uniform vec3 uAe;uniform float uXp;uniform vec2 uRes;uniform float uF;uniform float uSd;uniform float uCl;uniform float uNq;uniform sampler2D uSm;uniform sampler2D uOc;uniform vec4 uOb;uniform float uTx;uniform float uDy;uniform float uBr;' +
    RUIDO + CIELO + TONO + TRAMA + HOJA +
    'float shd(){if(vS.x<0.0||vS.x>1.0||vS.y<0.0||vS.y>1.0||vS.z>1.0)return 1.0;float s=0.0;float ra=h(floor(gl_FragCoord.xy))*6.2832;float cr=cos(ra),sr=sin(ra);' +
    ' for(int i=0;i<12;i++){float fi=float(i);if(fi>=uNq)break;float rr=sqrt((fi+0.5)/uNq)*uTx*1.9;float t=fi*2.39996;vec2 o=vec2(cos(t)*cr-sin(t)*sr,cos(t)*sr+sin(t)*cr)*rr;s+=step(vS.z-0.0011,dot(texture2D(uSm,vS.xy+o),vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0)));}return s/uNq;}' +
    'void main(){if(vL.y>uCl)discard;vec3 n=normalize(vN);float m=floor(vT.x+0.5);float tw=floor(vT.w+0.5);float dist=distance(uE,vP);float k0=uF;' +
    ' if(uBr>0.5){float b=max(abs(vP.x-uOb.x),abs(vP.z-uOb.y));k0*=1.0-smoothstep(72.0,97.0,b);}trama(k0);' +
    ' if(m==12.0&&hoja(vU,tw,dist)<0.5)discard;' +
    ' vec3 V=normalize(uE-vP);vec3 c=vC;float ao=clamp(vT.y,0.0,1.0);float far=1.0-smoothstep(9.0,32.0,dist);float hz=step(0.5,abs(n.y));vec2 qv=hz>0.5?vL.xz:vec2(vL.x+vL.z,vL.y);float nv=max(dot(V,n),0.0);float fr=pow(1.0-nv,4.0);float sheen=0.0;float rg=0.85;float gk=0.3;vec3 nb=n;float fp=dist*0.0015/max(nv,0.15);' +
    // vidrio: cortina y cuarto oscuro atrás, cielo reflejado adelante
    ' if(m==9.0){vec3 R=reflect(-V,n);float r=h(vec2(tw,uSd));float r2=h(vec2(uSd*1.7,tw+3.0));float ab=r<0.3?1.0:0.16+0.3*r2;float cu=smoothstep(ab+0.02,ab,min(vU.x,1.0-vU.x)*2.0);float pl=0.5+0.5*sin(vU.x*95.0+sin(vU.x*23.0)*3.0)*(1.0-smoothstep(7.0,22.0,dist));' +
    '  vec3 in0=mix(vec3(0.018,0.02,0.022)+0.03*smoothstep(0.0,1.0,vU.y),pow(c,vec3(2.2))*(0.28+0.12*pl),cu*(0.75+0.25*r2));if(hz>0.5)in0=vec3(0.05);vec3 ev=pow(skyc(vec3(R.x,max(R.y,0.02),R.z),1.0),vec3(2.2))*1.15;ev=mix(vec3(0.15,0.14,0.12),ev,smoothstep(-0.06,0.05,R.y));' +
    '  float F=0.09+0.91*pow(1.0-nv,5.0);float s=shd();vec3 col=in0*(0.75+0.5*s)+ev*(F+0.17)+vec3(1.0,0.96,0.88)*pow(max(dot(R,uL),0.0),220.0)*2.0*s;col=tono(col*uAe);gl_FragColor=vec4(col,1.0);}else{' +
    ' if(m==1.0){c*=0.965+0.05*(vn(qv*36.0)-0.5)*far+0.05*(vn(qv*140.0)-0.5)*far+0.03*vn(qv*1.9);}' +
    ' else if(m==2.0){vec2 q=vP.xz;float pa=fbm(q*0.32+5.0);float dr=smoothstep(0.52,0.78,fbm(q*0.21+11.0));float gl=dot(c,vec3(0.3,0.59,0.11));float nr=1.0-clamp(dist/16.0,0.0,1.0);c=mix(vec3(gl),c,0.42)*vec3(0.98,0.96,0.72);c=mix(c,c*vec3(1.12,1.04,0.80),dr*0.55);c*=0.70+0.26*pa+0.12*vn(q*4.2);' +
    '  float bl=h(floor(q*vec2(150.0,52.0)+vec2(0.0,floor(q.x*150.0)*0.37)));c*=1.0-nr*0.30*(bl-0.5)-nr*0.16*(vn(q*31.0)-0.5);rg=0.95;gk=0.15;}' +
    ' else if(m==3.0){vec2 g=vP.xz/1.5;vec2 f=fract(g);float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y))*1.5;c*=mix(1.0,mix(0.82,1.0,smoothstep(0.003,0.008+fp,e)),hz);c*=0.88+0.16*fbm(qv*0.45+3.1)+0.05*vn(qv*3.0)+0.05*far*(vn(qv*40.0)-0.5);c*=1.0-0.10*smoothstep(0.55,0.8,fbm(vP.xz*0.17+2.0))*hz;rg=0.7;gk=0.5;sheen=0.02*fr;}' +
    ' else if(m==4.0){vec2 q=vP.xz;c*=0.90+0.10*vn(q*0.55)+0.07*vn(q*1.9)+0.12*far*(h(floor(q*70.0))-0.4)+0.05*vn(q*13.0);' +   // asfalto con parches y grietas selladas
    '  float pz=h(floor(q*vec2(0.11,0.23)+3.0));vec2 pf=abs(fract(q*vec2(0.11,0.23)+3.0)-0.5);c*=1.0-0.07*step(0.88,pz)*step(max(pf.x,pf.y),0.27);float gr=abs(fract(q.y*0.22+q.x*0.035+0.5*fbm(q*vec2(0.35,0.5)))-0.5);c*=1.0-0.08*(1.0-smoothstep(0.0,0.004+fp*0.22,gr))*far*smoothstep(0.52,0.62,fbm(q*0.21+31.0));c*=vec3(1.05,1.0,0.93);rg=0.8;gk=0.4;sheen=0.05*fr;}' +
    ' else if(m==5.0){float rh=0.19;float row=floor(qv.y/rh);float bw=0.34+0.34*h(vec2(row,9.0));float bx=(qv.x+h(vec2(row,3.0))*0.7)/bw;vec2 f=vec2(fract(bx)*bw,fract(qv.y/rh)*rh);float e=min(min(f.x,bw-f.x),min(f.y,rh-f.y));float r=h(vec2(floor(bx),row));c*=mix(1.0,(0.70+0.52*r*r+0.16*(vn(qv*26.0)-0.5))*mix(0.5,1.0,smoothstep(0.0,0.012,e)),0.3+0.7*far);}' +
    ' else if(m==6.0){vec2 q=vec2(vL.y,vL.x+vL.z);float wv=fbm(vec2(q.x*1.2,q.y*34.0)+fbm(q*vec2(0.6,3.5))*2.4);c*=0.86+0.24*(wv-0.5)*(0.35+0.65*far)+0.04;rg=0.45;gk=0.8;sheen=0.05*fr;}' +
    ' else if(m==7.0){float rh=0.4;float row=floor(qv.y/rh);float bx=(qv.x+mod(row,2.0)*0.3)/0.6;vec2 f=vec2(fract(bx)*0.6,fract(qv.y/rh)*rh);float e=min(min(f.x,0.6-f.x),min(f.y,rh-f.y));float r=h(vec2(floor(bx),row));c*=mix(1.0,(0.9+0.16*r+0.09*(fbm(qv*7.0)-0.5))*mix(0.7,1.0,smoothstep(0.0,0.008,e)),0.3+0.7*far);}' +
    ' else if(m==8.0){float row=floor(qv.y/0.075);vec2 f=vec2(fract(qv.x/0.24+mod(row,2.0)*0.5)*0.24,fract(qv.y/0.075)*0.075);float e=min(min(f.x,0.24-f.x),min(f.y,0.075-f.y));float r=h(vec2(floor(qv.x/0.24+mod(row,2.0)*0.5),row));c=mix(c*0.92,mix(vec3(0.72,0.69,0.64),c*(0.78+0.4*r),smoothstep(0.003,0.009,e)),0.15+0.85*far);}' +
    ' else if(m==10.0){float a=vL.x*31.416;vec3 t=vec3(uO2.x,0.0,uO2.y);nb=normalize(n+t*cos(a)*0.55*(0.35+0.65*far));float fil=fract(vL.y*4.2+0.12*h(vec2(floor(vL.x*5.0),2.0)));c*=(0.72+0.28*(0.5+0.5*sin(a)))*mix(0.62,1.0,smoothstep(0.0,0.18,fil))*(0.86+0.28*h(floor(vec2(vL.x*5.0,vL.y*4.2))));}' +
    ' else if(m==11.0){rg=0.4;gk=1.0;sheen=0.10*fr;}' +
    ' else if(m==15.0){float ph=0.105;float row=floor(vP.z/ph);float xx=vP.x+mod(row,2.0)*ph;vec2 f=vec2(fract(xx/0.21)*0.21,fract(vP.z/ph)*ph);float e=min(min(f.x,0.21-f.x),min(f.y,ph-f.y));c*=mix(0.93,(0.84+0.26*h(vec2(floor(xx/0.21),row)))*mix(0.66,1.0,smoothstep(0.0,0.007,e)),far);c*=0.92+0.14*vn(vP.xz*0.6);}' +
    ' else if(m==16.0){c*=0.80+0.26*fbm(vL.xz*0.7+uSd)+0.06*vn(vL.xz*9.0);c*=1.0-0.18*smoothstep(0.5,0.75,fbm(vL.xz*0.45+uSd*3.0));}' +
    ' else if(m==17.0){vec2 g=qv/0.33;vec2 f=fract(g);float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y))*0.33;c*=mix(1.0,0.8+0.2*smoothstep(0.002,0.007+fp,e),far)*(0.95+0.08*h(floor(g)));rg=0.5;}' +
    ' else if(m==19.0){float a=vL.x*52.36;nb=normalize(n+vec3(uO2.x,0.0,uO2.y)*cos(a)*0.5*far);c*=0.86+0.14*sin(a)*far+0.05*(vn(qv*2.0)-0.5);rg=0.5;gk=0.8;sheen=0.05*fr;}' +
    ' else if(m==18.0){}' +
    ' if(m==12.0){float lh=dot(c,vec3(0.3,0.59,0.11));float vd=step(c.r,c.g);float t1=h(vec2(uSd,5.0)),t2=h(vec2(uSd,8.0));c=mix(c,mix(vec3(lh),c,0.62)*mix(vec3(1.12,1.08,0.92),vec3(1.38,1.22,0.86),t1)*(0.94+0.22*t2),vd);c*=0.9+0.2*vn(vL.xz*2.1+vL.y*1.7);}' +
    ' if(hz<0.5&&m<8.5&&m!=6.0){float gb=(1.0-smoothstep(0.0,0.5+0.3*vn(qv*1.7),vL.y))*(0.5+0.5*vn(qv*6.0));float sk=smoothstep(0.55,0.9,vn(vec2(qv.x*9.0,vL.y*0.7)))*smoothstep(0.3,1.4,vL.y)*0.5;c*=1.0-0.18*gb-0.07*sk;}' +
    ' float lc=dot(c,vec3(0.3,0.59,0.11));c=mix(vec3(lc),c,0.80)*0.93;vec3 al=pow(max(c,vec3(0.0)),vec3(2.2));' +
    ' if(n.y>0.5&&vL.y<0.3||uBr>0.5)ao*=1.0-0.62*texture2D(uOc,(vP.xz-uOb.xy)*uOb.zw+0.5).r;else if(hz<0.5)ao*=mix(0.80,1.0,smoothstep(0.0,0.7,vL.y));' +
    ' if(n.y<-0.5)ao*=0.7;float nl=max(dot(nb,uL),0.0);if(m==12.0)nl=0.18+0.82*nl;float s=shd();float hemi=0.5+0.5*nb.y;float side=0.5+0.5*dot(nb,vec3(-0.55,0.0,0.83));' +
    ' vec3 amb=mix(vec3(0.21,0.205,0.19),vec3(0.27,0.33,0.45),hemi)*(0.82+0.18*side)*uAe*ao*ao;vec3 col=al*(amb+uS*nl*s);' +
    ' vec3 Hh=normalize(uL+V);float nh=max(dot(nb,Hh),0.0);float a2=rg*rg*rg*rg;float dd=nh*nh*(a2-1.0)+1.0;float sp=min(a2/(3.1416*dd*dd),60.0)*(0.04+0.96*pow(1.0-max(dot(Hh,V),0.0),5.0))*nl*gk*0.32;col+=sp*s*vec3(1.2,1.1,0.95)+sheen*(0.3+0.7*s);' +
    ' if(m==12.0){float tr=max(dot(-n,uL),0.0)*s;col+=al*vec3(0.9,1.0,0.5)*(0.25+tr*0.8)*0.5;}' +
    ' else if(m==13.0||m==14.0){vec3 R=reflect(-V,n);float F=0.05+0.95*pow(1.0-nv,5.0);vec3 ev=pow(skyc(vec3(R.x,max(R.y,0.01),R.z),1.5),vec3(2.2))*1.3;ev=mix(vec3(0.075,0.072,0.07),ev,smoothstep(-0.05,0.04,R.y));float sd=max(dot(R,uL),0.0);if(m==14.0)col=vec3(0.018,0.021,0.023)*(1.0+s)+ev*(0.12+0.8*F);else col=col*(1.0-0.5*F)+ev*(0.04+F*0.9);col+=vec3(1.0,0.96,0.88)*(pow(sd,400.0)*8.0+pow(sd,50.0)*0.4)*s;}' +
    ' col=tono(col);gl_FragColor=vec4(col,1.0);}' +
    ' vec3 o=gl_FragColor.rgb;vec3 hc=skyc(vec3(-V.x,0.03,-V.z),2.0);o=mix(o,hc,0.34*smoothstep(35.0,150.0,dist));o+=(h(gl_FragCoord.xy*0.731+vec2(dist))-0.5)*0.016;vec2 sc=gl_FragCoord.xy*uRes-0.5;o*=1.0-0.2*dot(sc,sc);gl_FragColor=vec4(o,1.0);}';
  FSV = FSV.replace('uniform float uBr;', 'uniform float uBr;uniform vec2 uO2;');

  // ciudad
  var VSC = 'attribute vec3 aP;attribute vec4 aN;attribute vec4 aC;attribute vec4 aU;uniform mat4 uVP;uniform vec4 uO;uniform vec2 uR;varying vec3 vP;varying vec3 vL;varying vec3 vN;varying vec3 vC;varying vec4 vT;varying vec2 vU;' +
    'void main(){vec3 p=aP;vL=p;vec3 w=vec3(p.x*uR.x+p.z*uR.y,p.y,-p.x*uR.y+p.z*uR.x)+uO.xyz;vN=vec3(aN.x*uR.x+aN.z*uR.y,aN.y,-aN.x*uR.y+aN.z*uR.x);vC=aC.rgb/255.0;vT=vec4(floor(aC.w+0.5),aN.w,aU.z,aU.w);vU=aU.xy/255.0;vP=w;gl_Position=uVP*vec4(w,1.0);}';
  var FSCI = PH + 'varying vec3 vP;varying vec3 vL;varying vec3 vN;varying vec3 vC;varying vec4 vT;varying vec2 vU;uniform vec3 uE;uniform vec3 uL;uniform vec3 uS;uniform vec3 uAe;uniform float uXp;uniform vec2 uRes;uniform float uF;' + RUIDO + CIELO + TONO + TRAMA +
    'void main(){trama(uF);vec3 n=normalize(vN);float m=floor(vT.x+0.5);vec3 c=vC;float dist=distance(uE,vP);vec3 V=normalize(uE-vP);float gls=0.0;float cerca=1.0-smoothstep(180.0,700.0,dist);' +
    ' if(m==20.0){vec2 q=vL.xz;float v=fbm(q*0.012+3.0);float a=fbm(q*0.05);c=mix(vec3(0.60,0.55,0.45),vec3(0.36,0.41,0.27),smoothstep(0.38,0.62,v*0.6+a*0.4));vec2 mz=vec2(fract(q.x/64.0)*64.0,fract(q.y/40.0)*40.0);float ca=step(mz.x,5.5)+step(mz.y,4.5);c=mix(c,vec3(0.40,0.40,0.41),clamp(ca,0.0,1.0)*0.75);' +
    '  float pob=smoothstep(500.0,1000.0,length(q))*(1.0-smoothstep(1300.0,1900.0,length(q)+500.0*(vn(q*0.002)-0.5)));vec2 g=floor(q/vec2(11.0,15.0));vec2 f=fract(q/vec2(11.0,15.0));float r=h(g);float te=step(0.14,f.x)*step(f.x,0.86)*step(0.2,f.y)*step(f.y,0.82)*step(0.25,r);vec3 tc=mix(vec3(0.86,0.80,0.70),vec3(0.70,0.45,0.33),step(0.72,r));tc=mix(tc,vec3(0.9),step(0.45,r)*step(r,0.6));c=mix(c,tc,te*pob);}' +   // más lejos, los techos van pintados en el suelo
    ' else if(m==21.0){vec2 q=vL.xz;float a=fbm(q*0.01);float b=vn(q*0.06);c=mix(vec3(0.47,0.45,0.35),vec3(0.27,0.33,0.24),smoothstep(0.35,0.65,a*0.7+b*0.3));c*=0.85+0.3*vn(q*0.02+9.0);}' +
    ' else if(m==18.0){float nc=vT.z,np=vT.w;vec2 g=vec2(vU.x*nc,vU.y*np);vec2 f=fract(g);float r=h(floor(g)+floor(vC.rg*97.0));float w=step(0.24,f.x)*step(f.x,0.74)*step(0.34,f.y)*step(f.y,0.78);if(np<4.0&&g.y<1.0&&r<0.45)w=step(0.12,f.x)*step(f.x,0.88)*step(f.y,0.75)*0.6;vec3 vd=mix(vec3(0.17,0.20,0.23),vec3(0.42,0.44,0.44),step(0.7,r));c=mix(c,vd,w*0.9);gls=w*0.5;if(np>4.0)c*=1.0-0.18*step(f.y,0.1);}' +
    ' else if(m==22.0){vec2 g=vec2(vU.x*vT.z*1.5,vU.y*vT.w);vec2 f=fract(g);c=mix(vec3(0.20,0.26,0.30),vec3(0.42,0.50,0.55),h(floor(g))*0.5);c=mix(c,vec3(0.72),step(f.y,0.14)*0.8);c=mix(c,vec3(0.35),step(f.x,0.06));gls=1.0;}' +
    ' else if(m==16.0){c*=0.85+0.25*vn(vL.xz*0.6);}' +
    ' else if(m==23.0){float row=floor(vL.y/0.9);float b=(abs(n.x)>0.7?vL.z:vL.x)/1.5+mod(row,2.0)*0.5;vec2 f=vec2(fract(b),fract(vL.y/0.9));float r=h(vec2(floor(b),row));c*=(0.86+0.24*r+0.2*(fbm(vec2(vL.x*0.4,vL.y*0.3))-0.5))*mix(1.0,mix(0.75,1.0,smoothstep(0.02,0.08,min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)))),cerca);c*=1.0-0.2*smoothstep(20.0,29.0,vL.y)*vn(vec2(vL.x*0.9,vL.y*0.15));}' +
    ' float lc=dot(c,vec3(0.3,0.59,0.11));c=mix(vec3(lc),c,0.85)*0.93;vec3 al=pow(max(c,vec3(0.0)),vec3(2.2));float nl=max(dot(n,uL),0.0);float hemi=0.5+0.5*n.y;float ao=clamp(vT.y,0.0,1.0);' +
    ' vec3 col=al*(mix(vec3(0.21,0.205,0.19),vec3(0.27,0.33,0.45),hemi)*uAe*ao*ao+uS*nl);if(gls>0.0){vec3 R=reflect(-V,n);vec3 ev=pow(skyc(vec3(R.x,max(R.y,0.02),R.z),2.0),vec3(2.2));col=mix(col,ev,gls*(0.35+0.5*pow(1.0-max(dot(V,n),0.0),3.0)));}' +
    ' col=tono(col);vec3 hc=skyc(vec3(-V.x,0.035,-V.z),2.5);float fg=1.0-exp(-dist/1500.0);col=mix(col,mix(hc,hc*vec3(0.86,0.93,1.03),0.7),fg*0.94);vec2 sc=gl_FragCoord.xy*uRes-0.5;col*=1.0-0.2*dot(sc,sc);gl_FragColor=vec4(col+(h(gl_FragCoord.xy*0.731)-0.5)*0.012,1.0);}';

  var VSS = 'attribute vec3 aP;attribute vec4 aC;attribute vec4 aU;uniform mat4 uLV;uniform vec4 uO;uniform vec2 uR;varying vec3 vT;void main(){vec3 p=aP;p.x*=uO.w;vec3 w=vec3(p.x*uR.x+p.z*uR.y,p.y,-p.x*uR.y+p.z*uR.x)+uO.xyz;vT=vec3(aU.xy/255.0,floor(aC.w+0.5)==12.0?aU.w:-1.0);gl_Position=uLV*vec4(w,1.0);}';
  var FSS = PH + 'varying vec3 vT;' + RUIDO + HOJA + 'void main(){if(vT.z>-0.5&&hoja(vT.xy,floor(vT.z+0.5),20.0)<0.5)discard;vec4 e=fract(gl_FragCoord.z*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);gl_FragColor=e;}';
  var VSI = 'attribute vec3 aP;attribute vec4 aC;uniform mat4 uVP;varying vec4 vC;void main(){vC=aC;gl_Position=uVP*vec4(aP,1.0);}', FSI = 'precision mediump float;varying vec4 vC;void main(){gl_FragColor=vC;}';

  /* ---------- medidas del lote, la calle y los pisos, sacadas del plano ---------- */
  function luz(c) { var q = hx(c); return 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]; }
  var FIJOS = { 'GR-004': { s0: -14, s1: -6.5, b1: -4.8, x0: -0.27, x1: 21.27, h: 5.9 }, 'GR-035': { s0: -26, s1: -18, b1: -16.5 }, 'GR-037': { s0: -26, s1: -18, b1: -16.5 }, 'GR-040': { s0: -13.6, s1: -6.6, b1: -5.1 } };
  function medidas(p, cod) {
    var x0 = 1e9, x1 = -1e9, z0 = 1e9, zb = -1e9, fx0 = 1e9, fx1 = -1e9, fz1 = -1e9;
    (p.walls || []).forEach(function (q) { var a = q.ax === 'x'; x0 = Math.min(x0, a ? q.from : q.c); x1 = Math.max(x1, a ? q.to : q.c); z0 = Math.min(z0, a ? q.c : q.from); zb = Math.max(zb, a ? q.c : q.to); });
    (p.floors || []).forEach(function (q) { fx0 = Math.min(fx0, q[0]); fx1 = Math.max(fx1, q[2]); fz1 = Math.max(fz1, q[3]); });
    x0 = Math.min(x0, fx0); x1 = Math.max(x1, fx1);
    var an = (p.ground || []).map(function (q, i) { return { i: i, x0: q[0], y: q[1], z0: q[2], x1: q[3], z1: q[4], c: q[5], m: q[6] || 0, l: luz(q[5]) }; }).filter(function (q) { return q.x0 < fx0 - 1 && q.x1 > fx1 + 1; });
    var as = an.filter(function (q) { return q.z1 <= 0.5 && (q.l < 0.5 || q.m === 15 || (q.m === 3 && q.y < -0.05)); }).sort(function (a, b) { return a.l - b.l; })[0];
    var sw = as && an.filter(function (q) { return Math.abs(q.z0 - as.z1) < 0.06 && q.z1 - q.z0 < 3.2; }).sort(function (a, b) { return b.y - a.y; })[0], F = FIJOS[cod] || {};
    var o = { x0: x0, x1: x1, z0: z0, zb: Math.max(zb, fz1), base: an[0] ? an[0].i : -1, an: an, sin: !!F.sin };
    (p.ground || []).forEach(function (q) { if (q[0] >= x0 - 0.3 && q[3] <= x1 + 0.3 && q[4] > o.zb && q[4] < o.zb + 8) o.zb = q[4]; });
    if (as) { o.s0 = as.z0; o.s1 = as.z1; o.b1 = sw ? sw.z1 : as.z1; o.cs = as.c; o.ms = as.m === 15 ? 15 : as.m === 3 && as.l > 0.5 ? 3 : 4; o.cb = sw ? sw.c : '#cfccc5'; }
    else { o.s0 = -14; o.s1 = -6.5; o.b1 = -5; o.cs = '#6d6f72'; o.ms = 4; o.cb = '#cfccc5'; }
    if (F.s0) { o.s0 = F.s0; o.s1 = F.s1; o.b1 = F.b1; }
    if (F.x1) { o.x0 = F.x0; o.x1 = F.x1; o.z0 = 0; }
    if (o.b1 - o.s1 < 0.3) { o.b1 = o.s1; o.s1 -= 1.2; }   // calle sin banqueta en el plano: se le hace una
    if (o.s1 - o.s0 > 8.5) o.s0 = o.s1 - 8.5; if (o.s1 - o.s0 < 6) o.s0 = o.s1 - 6;
    return o;
  }
  function altoPiso(p) { var y = 0; (p.boxes || []).forEach(function (b) { if (!y && b[7] && b[7].mat >= 20 && b[1] > 2.2 && b[1] < 3.6 && b[3] - b[0] > 2 && b[5] - b[2] > 2 && b[4] - b[1] > 1.8) y = b[1]; }); return y || ((p.ceilings || [])[0] || [])[4] + 0.2 || 2.7; }

  /* ---------- motor ---------- */
  var AUTO = /^(auto|carro|coche|sedan|camioneta|suv|pickup|hatch|van)/;
  function GRVec(gl, A) {
    var T = window.TOUR || {}, cod = (window.TOUR_META || {}).code || (typeof location !== 'undefined' && (location.pathname.match(/GR-\d+/) || [])[0]) || window.GR_COD, C = ficha(cod, T.vec);
    if (!C || !T.levels) return null;
    var ORD = [], ctr = A.ctr(), LOW = A.low, md = medidas(T.levels[0].plan, cod), listo = 0, muerto = false, K = {}, bufs = {}, objs = [], ref = null, tapa = null, t0 = 0, ro = -1, uB = null;
    var rz, H, NC = parseInt(cod.slice(3), 10);
    function mide() { rz = azar(NC * 7919); H = [0]; T.levels.forEach(function (l, i) { H[i + 1] = H[i] + ((FIJOS[cod] || {}).h || altoPiso(l.plan)); }); }
    mide();
    function nivel() { var p = A.plan(), k; for (k = 0; k < T.levels.length; k++) if (T.levels[k].plan === p) return k; return 0; }

    // programas: se piden todos y se revisan cuando el equipo ya los armó, para no detener la página
    var par = gl.getExtension('KHR_parallel_shader_compile'), PR = {};
    function prog(k, vs, fs, us) { var p = gl.createProgram(), s = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); PR[k] = { p: p, s: s, us: us }; }
    var USK = ['uSk', 'uSkAz', 'uSkOn', 'uSkT0', 'uSkT1', 'uSky', 'uE', 'uL', 'uS', 'uAe', 'uXp', 'uRes', 'uF', 'uVP', 'uO', 'uR'];
    prog('v', VSV, FSV, USK.concat(['uLV', 'uCA', 'uCB', 'uDy', 'uSd', 'uCl', 'uNq', 'uSm', 'uOc', 'uOb', 'uTx', 'uBr', 'uO2'])); prog('c', VSC, FSCI, USK); prog('s', VSS, FSS, ['uLV', 'uO', 'uR']); prog('i', VSI, FSI, ['uVP']);
    function armados() { for (var k in PR) if (par && !gl.getProgramParameter(PR[k].p, 0x91B1)) return false; return true; }
    function enlaza() {
      for (var k in PR) { var q = PR[k]; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(q.s.map(function (s) { return gl.getShaderInfoLog(s); }).join('\n') + gl.getProgramInfoLog(q.p));
        q.u = {}; q.us.forEach(function (n) { q.u[n] = gl.getUniformLocation(q.p, n); }); q.a = {}; ['aP', 'aN', 'aC', 'aU'].forEach(function (n) { q.a[n] = gl.getAttribLocation(q.p, n); }); }
    }
    function ata(q, b) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b); var a = q.a;
      if (a.aP >= 0) { gl.enableVertexAttribArray(a.aP); gl.vertexAttribPointer(a.aP, 3, gl.FLOAT, false, 24, 0); }
      if (a.aN >= 0) { gl.enableVertexAttribArray(a.aN); gl.vertexAttribPointer(a.aN, 4, gl.BYTE, true, 24, 12); }
      if (a.aC >= 0) { gl.enableVertexAttribArray(a.aC); gl.vertexAttribPointer(a.aC, 4, gl.UNSIGNED_BYTE, false, 24, 16); }
      if (a.aU >= 0) { gl.enableVertexAttribArray(a.aU); gl.vertexAttribPointer(a.aU, 4, gl.UNSIGNED_BYTE, false, 24, 20); }
    }
    function sube(k, data) { var b = bufs[k] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data.buffer || data, data.byteOffset || 0, data.byteLength), gl.STATIC_DRAW); }

    /* la casa misma, vista por fuera: se dibuja desde varios lados con un número por cara y se guardan solo las que se ven.
       Con eso se hacen las vecinas iguales de los desarrollos y los pisos de abajo cuando se recorre la planta alta */
    function cascara() {
      var p = T.levels[0].plan, d = A.arma(p), v = d.solid, g = d.glass, tr = [], xl = md.x0 - 0.22, xr = md.x1 + 0.22, zl = md.b1 - 0.02, zr = md.zb + 0.2, i, j, k, yT = -9;
      if (C.t === 'a' && !C.ed) zl = -1.4;
      function mete(V, i0, i1, vid) {
        for (i = i0; i < i1; i += 33) {
          var ok = true, m = V[i + 10]; if (m < -0.5 || (m > 4.5 && m < 5.5)) continue;
          for (j = 0; j < 33; j += 11) if (V[i + j] < xl || V[i + j] > xr || V[i + j + 2] < zl || V[i + j + 2] > zr) ok = false;
          if (ok) tr.push([V, i, vid]);
        }
      }
      mete(v, 0, d.nA * 33 / 3, 0); mete(g, 0, g.length, 1);
      var cap = new Float32Array((p.ceilings || []).length * 66); (p.ceilings || []).forEach(function (q, n) { var y = (q[4] || 2.5) + 0.03; [[0, 1], [2, 1], [2, 3], [0, 1], [2, 3], [0, 3]].forEach(function (e, w) { cap.set([q[e[0]], y, q[e[1]], 0, 1, 0, 0.79, 0.77, 0.73, 1, 99], n * 66 + w * 11); }); });
      for (i = 0; i < cap.length; i += 33) { var U = [cap[i + 11] - cap[i], cap[i + 13] - cap[i + 2]], W = [cap[i + 22] - cap[i], cap[i + 24] - cap[i + 2]]; if (U[1] * W[0] - U[0] * W[1] < 0) for (j = 0; j < 11; j++) { k = cap[i + 11 + j]; cap[i + 11 + j] = cap[i + 22 + j]; cap[i + 22 + j] = k; } tr.push([cap, i, 0]); }
      // buzón de números
      var n = tr.length, vb = new ArrayBuffer(n * 48), vf = new Float32Array(vb), vu = new Uint8Array(vb), S = 640, cu = new Uint32Array(n + 1);
      tr.forEach(function (q, t) { for (j = 0; j < 3; j++) { var o = t * 12 + j * 4, s = q[1] + j * 11; vf[o] = q[0][s]; vf[o + 1] = q[0][s + 1]; vf[o + 2] = q[0][s + 2]; var id = t + 1; vu[o * 4 + 12] = id & 255; vu[o * 4 + 13] = id >> 8 & 255; vu[o * 4 + 14] = id >> 16; vu[o * 4 + 15] = 255; yT = Math.max(yT, vf[o + 1]); } });
      var tx = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), b = gl.createBuffer(), px = new Uint8Array(S * S * 4), q = PR.i;
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, S, S); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      gl.useProgram(q.p); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, vu, gl.STATIC_DRAW); gl.enableVertexAttribArray(q.a.aP); gl.vertexAttribPointer(q.a.aP, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(q.a.aC); gl.vertexAttribPointer(q.a.aC, 4, gl.UNSIGNED_BYTE, true, 16, 12);
      gl.viewport(0, 0, S, S); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0);
      var cx = (md.x0 + md.x1) / 2, cz = (zl + zr) / 2, cy = Math.max(1.5, yT / 2), R = Math.hypot(xr - xl, zr - zl, yT) / 2 + 0.2;
      [[0, 0.12, -1], [0, 0.8, -1], [0.8, 0.3, -1], [-0.8, 0.3, -1], [0.75, 0.6, 0.8], [-0.75, 0.6, 0.8], [0, 0.15, 1], [0.02, 1, -0.05], [1, 0.2, 0.05], [-1, 0.2, 0.05]].forEach(function (e) {
        var l = Math.hypot(e[0], e[1], e[2]) / 40, M4 = A.m.mul(A.m.ortho(-R, R, -R, R, 1, 90), A.m.lookAt([cx + e[0] / l, cy + e[1] / l, cz + e[2] / l], [cx, cy, cz], [0, 1, 0]));
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(q.u.uVP, false, M4); gl.drawArrays(gl.TRIANGLES, 0, n * 3); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px);
        var c = new Uint32Array(n + 1); for (var i = 0; i < px.length; i += 4) c[px[i] | px[i + 1] << 8 | px[i + 2] << 16]++; for (i = 1; i <= n; i++) if (c[i] > cu[i]) cu[i] = c[i];
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb); gl.deleteTexture(tx); gl.deleteBuffer(b);
      // caras elegidas, al formato de las vecinas
      function pasa(D, min, lados) {
        var a = D.n;
        for (var t = 0; t < n; t++) {
          if (cu[t + 1] < min) continue;
          var Q = tr[t], V = Q[0], o = Q[1], m = V[o + 10], nx = V[o + 3], ny = V[o + 4], nz = V[o + 5], col = [V[o + 6], V[o + 7], V[o + 8]], M0, UV = [[0, 0], [0, 0], [0, 0]], h = 0, alta = m > 19.5;
          if (alta) m -= 20; M0 = VISMAT[Math.round(m)]; if (M0 == null) M0 = m === 99 ? 16 : 0; if (m > 10.5 && m < 11.5) M0 = 1;
          var lz = 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2], osc = lz < 0.47 && col[2] >= col[0] + 0.02 && Math.abs(ny) < 0.3 && (M0 === 0 || M0 === 1 || M0 === 11);
          if (C.ed && Math.abs(m - 9) < 0.5) { if (col[2] < 0.4) continue; osc = Math.abs(ny) < 0.3; }   // lo que marca al departamento en venta no se repite en los vecinos
          if (Q[2] || osc) {   // ventanas: cada cara de seis vértices lleva su propia cortina
            var par0 = Math.floor((o / 11) / 6) * 66, bb = [1e9, 1e9, -1e9, -1e9], e = Math.abs(nx) > Math.abs(nz) ? 2 : 0;
            for (j = 0; j < 66; j += 11) { var X = V[par0 + j + e], Y = V[par0 + j + 1]; bb = [Math.min(bb[0], X), Math.min(bb[1], Y), Math.max(bb[2], X), Math.max(bb[3], Y)]; }
            if (Q[2] ? lz > 0.0 && V[o + 9] < 0.99 : (bb[2] - bb[0]) * (bb[3] - bb[1]) > 0.22) { M0 = 9; h = Math.abs(bb[0] * 37 + bb[1] * 91 + bb[2] * 13) & 255; col = [0.62, 0.62, 0.6]; for (j = 0; j < 3; j++) UV[j] = [(V[o + j * 11 + e] - bb[0]) / (bb[2] - bb[0] || 1), (V[o + j * 11 + 1] - bb[1]) / (bb[3] - bb[1] || 1)]; }
          }
          if (M0 === 1 && ny > 0.9 && V[o + 1] > 2.3 && cu[t + 1] > 500) { M0 = 16; col = [0.79, 0.77, 0.73]; }
          if (M0 === 17 && ny < 0.5) M0 = 1; if (ny > 0.9 && lz < 0.34 && M0 < 2) col = [0.84, 0.82, 0.78];
          var up = ny > 0.9 && V[o + 1] < 0.1 && V[o + 1] > -0.1 ? 0.035 : 0; if (lados) { if (Math.abs(nx) < 0.9 || M0 > 1 || (nx < 0 ? V[o] > md.x0 + 0.03 : V[o] < md.x1 - 0.03) || (nx > 0 ? 1 : 0) !== lados - 1) continue; }
          D.mas(3); for (j = 0; j < 3; j++) { var s = o + j * 11; D.vt([V[s] + (lados ? nx * 0.014 : 0), V[s + 1] + up, V[s + 2]], [nx, ny, nz], col, M0, 1, UV[j][0], UV[j][1], 0, h); }
        }
        return [a, D.n - a];
      }
      var D = new M(30000); K.casa = pasa(D, 3); K.casa2 = pasa(D, 150); K.la0 = pasa(D, 3, 1); K.la1 = pasa(D, 3, 2); K.casa[2] = cajaDe(D, K.casa[0], K.casa[1]); K.casa2[2] = cajaDe(D, K.casa2[0], K.casa2[1]); K.casa[3] = K.casa2[3] = alta(D, K.casa[0], K.casa[1]);
      // tira de cuatro para las filas de atrás
      var P = md.x1 - md.x0 + 0.16, w = 0, a = D.n, L = { u: null, f: null, i: null };
      for (k = 0; k < 4; k++) { D.mas(K.casa2[1]); L.u = D.u; L.f = D.f; L.i = D.i; pega(D, L, K.casa2[0], K.casa2[1], k % 2 ? w + md.x1 : w - md.x0, 0, 0, k % 2 ? -1 : 1); w += P; }
      K.tira = [a, D.n - a, cajaDe(D, a, D.n - a)]; K.tira.w = w; K.casa.w = P; sube('d', new Uint8Array(D.b, 0, D.n * 24)); [K.la0, K.la1].forEach(function (q) { q[2] = q[1] ? cajaDe(D, q[0], q[1]) : [0, 0, 0, 0, 0, 0]; q.b = 'd'; }); K.casa.b = K.casa2.b = K.tira.b = 'd'; K.casa.yT = yT;
    }

    function alta(D, a, n) { var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], k, j; for (k = a; k < a + n; k++) if (D.f[k * 6 + 1] > 2.15) for (j = 0; j < 3; j++) { var v = D.f[k * 6 + j]; if (v < b[j]) b[j] = v; if (v > b[j + 3]) b[j + 3] = v; } b[1] = 0; return b[3] > b[0] ? b : null; }

    /* ---------- acomodo ---------- */
    function pon(k, x, z, o) {   // o: {y, r giro, mir, A, B, f se desvanece si estorba, s semilla, cl corte, ns sin sombra}
      o = o || {}; var q = K[k]; if (!q) return null; var c = Math.cos((o.r || 0) * Math.PI / 180), s = Math.sin((o.r || 0) * Math.PI / 180), mir = o.mir || 1, b = q[2];
      function gira(b) { var bb = [1e9, b[1] + (o.y || 0), 1e9, -1e9, b[4] + (o.y || 0), -1e9]; [[0, 2], [3, 2], [0, 5], [3, 5]].forEach(function (e) { var X = b[e[0]] * mir, Z = b[e[1]], wx = X * c + Z * s + x, wz = -X * s + Z * c + z; bb[0] = Math.min(bb[0], wx); bb[3] = Math.max(bb[3], wx); bb[2] = Math.min(bb[2], wz); bb[5] = Math.max(bb[5], wz); }); return bb; }
      var t = { q: q, x: x, y: o.y || 0, z: z, c: Math.abs(c) < 1e-6 ? 0 : c, s: Math.abs(s) < 1e-6 ? 0 : s, mir: mir, A: hx(o.A || '#ffffff'), B: hx(o.B || '#ffffff'), bb: gira(b), ba: q[3] ? gira(q[3]) : null, con: o.con, f: o.f == null ? 1 : o.f, v: 1, sd: o.s == null ? Math.floor(rz() * 97) + 1 : o.s, hj: /^[tp]\d/.test(k), sm: !o.ns, k: k };
      objs.push(t); return t;
    }
    var suelos = [];   // [x0,z0,x1,z1,color,material,y]
    function suelo(x0, z0, x1, z1, c, m, y) { if (x1 - x0 > 0.01 && z1 - z0 > 0.01) suelos.push([x0, z0, x1, z1, c, m, y]); }
    function acomoda() {
      var X = 64, cx = (md.x0 + md.x1) / 2, xi = cx - 98, xd = cx + 98, zi = -98, zd = 98, W = md.x1 - md.x0, Dl = C.alt ? 16 : md.zb - md.b1, Ws = Math.min(8, md.s1 - md.s0), ya = -0.045, yb = -0.014, desa = C.t === 'd', ap = C.t === 'a', CB = md.cb, CS = md.cs, i, k, x; (function () { var q = hx(CS), l = q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11; if (md.ms === 4 && l < 0.42) CS = '#6d6e70'; })();
      var y0 = Math.max(0, Math.min(6, -md.b1)), BASE = ap || desa ? '#a9ad8c' : '#c4bfb4', MB = ap || desa ? 2 : 3;
      var esq = C.fd === 'esquina' ? md.x1 + 1.3 : null;   // calle que cruza a un lado
      function franja(z0, z1, c, m, y, hueco) {   // de lado a lado, sin tapar el lote de la casa ni la calle que cruza
        var L = [[xi, xd]]; function corta(a, b) { var N = []; L.forEach(function (q) { if (b <= q[0] || a >= q[1]) N.push(q); else { if (a > q[0]) N.push([q[0], a]); if (b < q[1]) N.push([b, q[1]]); } }); L = N; }
        if (hueco && !C.alt) corta(md.x0 - 0.02, md.x1 + 0.02); if (esq != null && m !== md.ms) corta(esq - (m === 3 && !hueco ? 1.3 : 1.3), esq + 6.5 + 1.3);
        L.forEach(function (q) { suelo(q[0], z0, q[1], z1, c, m, y); });
      }
      function calle(z0, z1) { franja(z0 - 0.3, z1 + 0.3, C.and ? BASE : CS, C.and ? 2 : md.ms, ya); }
      function banqueta(z0, z1, lado) { franja(z0, z1, CB, 3, yb); franja(lado > 0 ? z0 - 0.14 : z1, lado > 0 ? z0 : z1 + 0.14, '#dedbd3', 3, yb + 0.012); }   // con su guarnición
      // filas de lotes: zf = línea del frente, dir 1 hacia atrás del plano, -1 al revés
      var BA = 1.4, filas = [], z;
      if (!md.sin) {
        calle(md.s0, md.s1 - 0.14); banqueta(md.s1, md.b1, 1); franja(md.b1, Math.max(md.b1, md.z0), BASE, MB, -0.03, true); franja(Math.max(md.b1, md.z0), md.zb, '#beb8ab', 3, -0.03, true); filas.push([md.b1, 1, 0]);
        z = md.zb + 0.05; franja(md.zb, z + Dl + Math.min(md.b1, 0), '#beb8ab', 3, -0.03); franja(z + Dl + Math.min(md.b1, 0), z + Dl, BASE, MB, -0.03); filas.push([z + Dl, -1, 1]); z += Dl;
        while (z < 88) { banqueta(z, z + BA, -1); calle(z + BA + 0.14, z + BA + Ws); banqueta(z + BA + Ws + 0.14, z + 2 * BA + Ws, 1); z += 2 * BA + Ws; franja(z, z + 2 * Dl, BASE, MB, -0.03); if (z < 80) filas.push([z, 1, 2]); z += 2 * Dl; if (z < 86) filas.push([z, -1, 2]); }
        z = md.s0; banqueta(z - BA, z - 0.14, -1); z -= BA; franja(z - 2 * Dl, z, BASE, MB, -0.03); filas.push([z, -1, 1]); z -= 2 * Dl; filas.push([z, 1, 2]);
        while (z > -80) { banqueta(z - BA, z, 1); calle(z - BA - Ws, z - BA - 0.14); z -= BA + Ws; banqueta(z - BA, z - 0.14, -1); z -= BA; franja(z - 2 * Dl, z, BASE, MB, -0.03); if (z > -76) filas.push([z, -1, 2]); z -= 2 * Dl; if (z > -84) filas.push([z, 1, 2]); }
        if (esq != null) { suelo(esq, zi, esq + 6.5, md.s0, CS, md.ms, ya); suelo(esq, md.s1, esq + 6.5, zd, CS, md.ms, ya); [[esq - 1.3, esq], [esq + 6.5, esq + 7.8]].forEach(function (q) { suelo(q[0], md.s1, q[1], zd, CB, 3, yb); suelo(q[0], zi, q[1], md.s0, CB, 3, yb); }); }
      }
      function libre(x0, x1) { return esq == null || x1 < esq - 1.25 || x0 > esq + 7.75; }
      var LT = MODELOS[C.t === 'r' ? 'r' : 'c'], PA = C.t === 'r' ? PALR : PAL, ult = -1, up = -1;
      function dist1(n, u) { var q; do { q = Math.floor(rz() * n); } while (q === u && n > 1); return q; }
      filas.forEach(function (F, fi) {
        var zf = F[0], dir = F[1], det = F[2];
        function casaEn(xa, lado, prim) {   // pone una vecina que empieza en xa hacia lado; regresa lo que ocupa
          if (desa || ap) {
            var w = K.casa.w, a = lado > 0 ? xa : xa - w, b = a + w, m = Math.round(Math.abs(xa - cx) / w) % 2 ? -1 : 1; if (!libre(a, b)) return w;
            var med = (a + b) / 2, o = { r: dir > 0 ? 0 : 180, mir: m, f: 1 }, mm = dir > 0 ? m : -m, xx = mm > 0 ? a - md.x0 + 0.08 : b + md.x0 - 0.08, zz = dir > 0 ? 0 : zf + md.b1;
            if (dir > 0) zz = zf - md.b1; var cs = pon(Math.hypot(med - cx, zf - 4) < 34 && det < 2 ? 'casa' : 'casa2', xx, zz, o);
            if (det < 2) detalle(a, b, zf, dir, m, cs);
            return w;
          }
          ult = dist1(LT.length, ult); up = dist1(PA.length, up); var c = PA[up], A1 = prim && (lado < 0 ? C.ci : C.cd) || c[0], ww = LT[ult][1], a1 = lado > 0 ? xa : xa - ww; if (!libre(a1, a1 + ww)) return ww;
          var mi = rz() < 0.5 ? 1 : -1, mm2 = dir > 0 ? mi : -mi; var cv = pon('c' + ult, mm2 > 0 ? a1 : a1 + ww, zf + dir * y0, { r: dir > 0 ? 0 : 180, mir: mi, A: A1, B: c[1] });
          if (y0 > 4.2 && rz() < 0.5) carroEn(a1 + ww * 0.5, zf + dir * (y0 - 2.5), rz() < 0.7 ? (dir > 0 ? 180 : 0) : (dir > 0 ? 0 : 180), cv);
          return ww;
        }
        var lim = det === 0 ? 46 : det === 1 ? 40 : 0, a, w;
        if (det === 0) {
          a = md.x1 + (C.alt ? 9 : 0.1); if (C.fd === 'barda') { K.barda = barda(); pon('barda', md.x1 + 0.25, 0, {}); a = md.x1 + 9.5; } if (esq != null) a = esq + 7.8; i = 0; if (ap) a = md.x1 + 0.1;
          while (a < cx + lim) { if (ap && i && i % 3 === 1) a += 6.5; a += casaEn(a, 1, !i++) + 0.02; } resto(a, xd - 12, 1);
          a = md.x0 - (C.alt ? 9 : 0.1); i = 0; while (a > cx - lim) { if (ap && i && i % 3 === 1) a -= 6.5; a -= casaEn(a, -1, !i++) + 0.02; } resto(xi + 12, a, -1);
        } else if (det === 1) { if (C.alt && zf < 0) return; a = cx - lim - rz() * 4; i = 0; resto(xi + 12, a, -1); while (a < cx + lim) { if (ap && i % 3 === 0) a += 6.5; i++; a += casaEn(a, 1) + 0.02; } resto(a, xd - 12, 1); }
        else resto(xi + 12, xd - 12, 1);
        function resto(x0, x1, lado) {   // lejos: tiras de cuatro casas
          var kk = desa || ap ? ['tira'] : ['s0', 's1', 's2'], q, x = lado > 0 ? x0 : x1, n = Math.floor(rz() * 3);
          for (;;) { q = K[kk[n++ % kk.length]]; if (!q) return; var a = lado > 0 ? x : x - q.w; if (a < x0 - 2 || a + q.w > x1 + 2) break;
            if (libre(a, a + q.w)) { var zz = desa || ap ? zf - dir * md.b1 : zf + dir * y0; pon(kk[(n - 1) % kk.length], dir > 0 ? a : a + q.w, zz, { r: dir > 0 ? 0 : 180 }); if (rz() < 0.8) pon('t4', a + q.w * rz(), zf - dir * 0.7, { f: 1, s: 1 }); }
            x += lado * (q.w + (ap ? 6 : 0.05)); }
        }
      });
      function detalle(a, b, zf, dir, m, cs) {   // cosas distintas en cada casa igual: carro, plantas y tinaco
        var w = b - a, zc = zf + dir * Math.max(2.4, y0 * 0.5 + 0.3), gx = garaje(); if (ap) return;
        function X(u) { var q = u - md.x0; return dir > 0 ? (m > 0 ? a + q : b - q) : (m > 0 ? b - q : a + q); }
        if (gx && rz() < 0.62) carroEn(X(gx[0]), zf + dir * (gx[1] - md.b1), rz() < 0.65 ? (dir > 0 ? 180 : 0) : (dir > 0 ? 0 : 180), cs);
        if (y0 > 1.5) { var j = jardin(); if (j) for (var i = 0; i < 2; i++) if (rz() < 0.7) pon(['p0', 'p1', 'p2'][Math.floor(rz() * 3)], X(j[0] + (j[2] - j[0]) * (0.25 + 0.5 * rz())), zf + dir * (j[1] - md.b1 + (j[3] - j[1]) * (0.15 + 0.7 * rz())), { r: rz() * 360, con: cs }); }
        if (K.casa.yT > 3 && rz() < 0.85) pon(rz() < 0.6 ? 'tin' : 'tin2', X(md.x0 + w * 0.3), zf + dir * (azo[1] - md.b1 - 1.3), { y: azo[0], con: cs });
      }
      function carroEn(x, z, r, con) { var ca = rz(); return pon('a' + (ca < 0.36 ? 0 : ca < 0.62 ? 1 : ca < 0.88 ? 2 : 3), x, z, { r: r + (rz() - 0.5) * 3, A: PINTURAS[Math.floor(rz() * PINTURAS.length)], y: -0.02, con: con }); }
      if (md.sin) return;
      // enfrente: carros estacionados, árboles y postes; de este lado solo lejos del frente de la casa
      var L = md.x1 + (esq != null ? 9 : 4.5), I = md.x0 - 4.5, zE = md.s0 - 0.75, zA = md.b1 - 0.45;
      for (x = cx - 41 + rz() * 3; x < cx + 42; x += 6.2 + rz() * 7) if (Math.abs(x - cx) > 13 && libre(x - 2.4, x + 2.4) && !ap) carroEn(x, md.s0 + 1.05, rz() < 0.8 ? 90 : -90);
      for (x = cx - 44; x < cx + 46; x += 8.5 + rz() * 3) { if (libre(x - 1, x + 1)) pon(desa ? 't0' : ['t0', 't1', 't0', 't2', 't3'][Math.floor(rz() * 5)], x, zE, { r: rz() * 360 }); }
      for (x = L + 3 + rz() * 3; x < cx + 46; x += 10 + rz() * 5) if (libre(x - 1, x + 1)) pon(desa ? 't0' : ['t0', 't2', 't0', 't3'][Math.floor(rz() * 4)], x, zA, { r: rz() * 360 });
      for (x = I - 3 - rz() * 3; x > cx - 46; x -= 10 + rz() * 5) if (libre(x - 1, x + 1)) pon(desa ? 't0' : ['t0', 't2', 't0', 't3'][Math.floor(rz() * 4)], x, zA, { r: rz() * 360 });
      if (ap) [[-9.5, -4], [10, -3.6], [-17, 6], [19, 5]].forEach(function (q) { pon('t1', cx + q[0] * 1.6, q[1], { r: rz() * 360 }); });
      for (x = cx - 39.5; x < cx + 45; x += 26) if (libre(x - 1, x + 1)) pon('luz', x, md.s0 - 0.35, { r: 180 });
      if (!desa && !ap) { var pz = md.s1 + 0.3, xs = [cx - 47, cx - 18.5, cx + 15.5, cx + 45].map(function (v) { return libre(v - 1, v + 1) ? v : v + 6; }), CM = new M(3000); xs.forEach(function (v, i) { pon('cab', v, pz, { r: 0 }); if (i) cables(CM, xs[i - 1], v, pz, 0); }); for (i = 0; i < CM.n; i++) CM.u[i * 24 + 23] = 77; K.cables = [0, CM.n, cajaDe(CM, 0, CM.n)]; K.cables.b = 'cb'; sube('cb', new Uint8Array(CM.b, 0, CM.n * 24)); pon('cables', 0, 0, { f: 0 }); }
      // tope pintado de amarillo, a un lado
      if (C.alt) torres(); var xt = cx + 13.5; if (!C.and && libre(xt - 1, xt + 1)) { for (i = 0; i < 9; i++) suelo(xt - 0.55, md.s0 + 0.2 + i * (md.s1 - md.s0 - 0.6) / 9, xt + 0.55, md.s0 + 0.2 + (i + 0.55) * (md.s1 - md.s0 - 0.6) / 9, '#c9a33a', 3, ya + 0.015); }
    }
    var _j = null, _g = null, azo = [5.6, 6];
    function jardin() { if (_j === null) { _j = 0; (T.levels[0].plan.ground || []).forEach(function (q) { if (q[6] === 2 && q[0] >= md.x0 - 0.1 && q[3] <= md.x1 + 0.1 && q[4] <= 0.6 && (q[3] - q[0]) * (q[4] - q[2]) > 0.8 && (!_j || (q[3] - q[0]) * (q[4] - q[2]) > (_j[2] - _j[0]) * (_j[3] - _j[1]))) _j = [q[0], q[2], q[3], q[4]]; }); } return _j; }
    function garaje() { if (_g === null) { _g = 0; (T.levels[0].plan.items || []).forEach(function (it) { if (AUTO.test(it[0]) && it[1] > md.x0 && it[1] < md.x1) _g = [it[1], it[2]]; }); if (!_g && -md.b1 > 4.4) { var j = jardin(); _g = [j && j[0] - md.x0 > 2.4 ? (md.x0 + j[0]) / 2 : j && md.x1 - j[2] > 2.4 ? (md.x1 + j[2]) / 2 : (md.x0 + md.x1) / 2, md.b1 / 2]; } } return _g; }
    function barda() { var m = new M(400); m.caja(0, 0, 0, 0.18, 2.9, md.zb, '#a9a49b', 8).caja(0.18, 0, 0, 9, 2.5, 0.16, '#cdc6b8', 1); var q = [0, m.n, cajaDe(m, 0, m.n)]; q.b = 'ba'; sube('ba', new Uint8Array(m.b, 0, m.n * 24)); return q; }
    // edificios altos: el de abajo del piso que se vende y los de enfrente
    function torres() {
      C.tor.forEach(function (q, e) {
        var w = q[2] - q[0], d = q[3] - q[1], h = q[4], pr = q[6], n = Math.max(1, Math.round(h / 3.2)), hp = h / n, m = new M(n * 200 + 200), i, k, c = q[5];
        m.caja(0, 0, 0, w, h, d, c, 1, { q: 'a', arr: '#c9c4ba', marr: 16 });
        for (i = 0; i < n; i++) [[0, 0, 0, -1, w], [0, d, 0, 1, w], [1, 0, -1, 0, d], [1, w, 1, 0, d]].forEach(function (f, j) {
          var L = f[4], b = Math.max(2, Math.round(L / 3.4)), a = L / b, y0 = i * hp + (i ? 0.75 : 0.25), y1 = (i + 1) * hp - 0.42, z = f[1] + (f[2] + f[3]) * 0.03;
          for (k = 0; k < b; k++) { var u0 = k * a + 0.32, u1 = (k + 1) * a - 0.32, P = function (u, y) { return f[0] ? [z, y, u] : [u, y, z]; }; m.quad([P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1)], [f[2], 0, f[3]], hx('#a9adae'), 9, { h: (i * 53 + k * 31 + j * 97 + e * 11) & 255 }); }
          var zb = f[1] + (f[2] + f[3]) * 0.16, yb = i * hp; if (f[0]) m.caja(Math.min(f[1], zb), yb - 0.12, 0, Math.max(f[1], zb), yb + 0.3, d, '#e9e6df', 1, { q: '' }); else m.caja(0, yb - 0.12, Math.min(f[1], zb), w, yb + 0.3, Math.max(f[1], zb), '#e9e6df', 1, { q: '' });
        });
        if (!pr) m.caja(w * 0.3, h, d * 0.3, w * 0.7, h + 2.6, d * 0.7, c, 1, { q: 'a' }).caja(0, h, 0, w, h + 0.9, 0.15, c, 1, { q: 'a' }).caja(0, h, d - 0.15, w, h + 0.9, d, c, 1, { q: 'a' }).caja(0, h, 0, 0.15, h + 0.9, d, c, 1, { q: 'a' }).caja(w - 0.15, h, 0, w, h + 0.9, d, c, 1, { q: 'a' });
        var b = 'T' + e; K[b] = [0, m.n, cajaDe(m, 0, m.n)]; K[b].b = b; sube(b, new Uint8Array(m.b, 0, m.n * 24)); pon(b, q[0], q[1], { f: pr ? 0 : 1 });
      });
    }
    function mallaSuelo() { var m = new M(2000); suelos.forEach(function (q) { m.quad([[q[0], q[6], q[1]], [q[2], q[6], q[1]], [q[2], q[6], q[3]], [q[0], q[6], q[3]]], [0, 1, 0], hx(q[4]), q[5]); if (q[4] === '#dedbd3') [q[1], q[3]].forEach(function (zz, i) { m.quad([[q[0], -0.09, zz], [q[2], -0.09, zz], [q[2], q[6], zz], [q[0], q[6], zz]], [0, 0, i ? 1 : -1], hx('#c9c5bc'), 0); }); }); K.suelo = [0, m.n]; sube('g', new Uint8Array(m.b, 0, m.n * 24)); }
    // oscurecimiento suave del suelo junto a las casas
    var TS = {};
    function ocupa() {
      var N = 128, E = 96, a = new Float32Array(N * N), b, i, j, k, cx = ctr[0], cz = ctr[2];
      function rect(q) { var x0 = Math.max(0, Math.floor((q[0] - cx + E / 2) / E * N)), x1 = Math.min(N, Math.ceil((q[3] - cx + E / 2) / E * N)), z0 = Math.max(0, Math.floor((q[2] - cz + E / 2) / E * N)), z1 = Math.min(N, Math.ceil((q[5] - cz + E / 2) / E * N)); for (var z = z0; z < z1; z++) for (var x = x0; x < x1; x++) a[z * N + x] = 1; }
      var fr = Math.max(0, md.b1), dl = md.zb; rect([md.x0, 0, 0, md.x1, 0, dl]);
      objs.forEach(function (o) { if (o.m === 0) return; if (o.q[2][4] < 2.4 && o.k[0] === 'a') { rect([o.bb[0] + 0.15, 0, o.bb[2] + 0.2, o.bb[3] - 0.15, 0, o.bb[5] - 0.2]); return; } if (!/^(casa|c\d|s\d|tira)/.test(o.k)) return; var y = o.k[0] === 'c' && o.k !== 'casa' && o.k !== 'casa2' || o.k[0] === 's' ? Math.max(0, -o.q[2][2]) : Math.max(0, -md.b1), q = o.bb.slice(); if (o.c > 0.5) q[2] += y; else if (o.c < -0.5) q[5] -= y; rect(q); });
      for (k = 0; k < 2; k++) { b = new Float32Array(N * N); for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var s = 0, n = 0, d; for (d = -1; d <= 1; d++) { var u = k ? j + d : i + d; if (u >= 0 && u < N) { s += a[k ? u * N + i : j * N + u]; n++; } } b[j * N + i] = s / n; } a = b; }
      var px = new Uint8Array(N * N); for (i = 0; i < px.length; i++) px[i] = 255 * Math.min(1, a[i] * 1.15);
      if (TS.oc) gl.deleteTexture(TS.oc); TS.oc = tex(N, px, gl.LUMINANCE, gl.LINEAR); TS.ob = [cx, cz, 1 / E, 1 / E];
    }
    function tex(N, px, F, fl) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, F, N, N, 0, F, gl.UNSIGNED_BYTE, px); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }

    /* ---------- sombra del sol sobre todo el barrio: se hace una vez (y si cambia la luz) ---------- */
    var SM = Math.min(LOW ? 1024 : 2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)), LV = null, Lk = '';
    function sombra(L) {
      Lk = L.join(); LV = A.m.mul(A.m.ortho(-44, 44, -36, 36, 10, 170), A.m.lookAt([ctr[0] + L[0] * 90, L[1] * 90, ctr[2] + L[2] * 90], [ctr[0], 0, ctr[2]], [0, 1, 0]));
      if (!TS.sm) TS.sm = tex(SM, null, gl.RGBA, gl.NEAREST);
      var fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), q = PR.s; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, TS.sm, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SM, SM); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      gl.depthRange(0, 1); gl.viewport(0, 0, SM, SM); gl.clearColor(1, 1, 1, 1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uLV, false, LV); var ub = null;
      objs.concat(mia ? [mia] : []).forEach(function (o) { if (!o.sm || o.m === 0 || o.bb[0] > ctr[0] + 60 || o.bb[3] < ctr[0] - 60 || o.bb[2] > ctr[2] + 60 || o.bb[5] < ctr[2] - 60) return; if (o.q.b !== ub) ata(q, bufs[ub = o.q.b]); gl.uniform4f(q.u.uO, o.x, o.y, o.z, o.mir); gl.uniform2f(q.u.uR, o.c, o.s); gl.drawArrays(gl.TRIANGLES, o.q[0], o.q[1]); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb);
    }

    /* ---------- cajas grises de antes: se quitan de la vista pero siguen dando la misma sombra sobre la casa ---------- */
    function geo(d, p) {
      tapa = null; if (!listo || oculto || !d.rec || d.__vec) return; d.__vec = 1; if (C.ed && !C.alt) { if (nivel()) (d.rec.ground || []).forEach(function (r) { for (var k = r[0] * 11, v = d.solid; k < r[1] * 11; k += 11) { v[k] = Math.max(md.x0 - 0.02, Math.min(md.x1 + 0.02, v[k])); v[k + 2] = Math.max(md.b1, Math.min(md.zb, v[k + 2])); } }); return; }
      var v = d.solid, L = nivel(), out = [], m = L ? medidas(p, cod) : md, fin = [];
      function quita(r, guarda) { if (!r) return; var a = r[0] * 11, b = r[1] * 11, k; if (guarda) out.push(v.slice(a, b)); var x = a ? v[a - 11] : v[a], y = a ? v[a - 10] : v[a + 1], z = a ? v[a - 9] : v[a + 2]; for (k = a; k < b; k += 11) { v[k] = x; v[k + 1] = y; v[k + 2] = z; } }
      function vid(b) { var g = d.glass, k, j; if (g) for (k = 0; k < g.length; k += 33) { for (j = 0; j < 33; j += 11) if (g[k + j] < b[0] - 0.02 || g[k + j] > b[3] + 0.02 || g[k + j + 1] < b[1] - 0.02 || g[k + j + 1] > b[4] + 0.02 || g[k + j + 2] < b[2] - 0.05 || g[k + j + 2] > b[5] + 0.05) break; if (j === 33) for (j = 11; j < 33; j++) g[k + j] = g[k + j % 11]; } }
      (p.boxes || []).forEach(function (b, i) {
        var o = b[7] || {}; if (o.furn || !d.rec.boxes[i]) return; if (C.alt) { if (b[4] > 5) quita(d.rec.boxes[i]); return; }
        var fuera = b[3] <= md.x0 + 0.03 || b[0] >= md.x1 - 0.03, grande = b[4] - b[1] > 1.6 && (b[3] - b[0] > 1.8 || b[5] - b[2] > 4), poste = b[3] - b[0] < 0.4 && b[5] - b[2] < 0.4;
        if (!fuera || (b[3] > md.x0 - 0.02 && b[0] < md.x1 + 0.02 && !grande)) return;
        if (grande || (!poste && b[5] < 1.5 && (b[3] < md.x0 - 0.3 || b[0] > md.x1 + 0.3))) { quita(d.rec.boxes[i], grande); vid(b); } if (grande) (liso[L] = liso[L] || [0, 0])[b[0] < md.x0 ? 0 : 1] = 1;
      });
      if (C.alt) quita(d.rec.ground[0]); else if (L || !md.sin) (p.ground || []).forEach(function (q, i) { if (q[0] < md.x0 - 1.5 && q[3] > md.x1 + 1.5 && (L || q[4] < md.b1 + 0.01)) quita(d.rec.ground[i]); });
      if (out.length) { var n = 0, k = 0; out.forEach(function (q) { n += q.length; }); tapa = new Float32Array(n); out.forEach(function (q) { tapa.set(q, k); k += q.length; }); if (!bufs.t) bufs.t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufs.t); gl.bufferData(gl.ARRAY_BUFFER, tapa, gl.STATIC_DRAW); }
    }

    /* ---------- dibujo de cada cuadro ---------- */
    var mia = null, pan = null, liso = {}, tU = 0;
    function corta(e, p, b) {   // ¿la línea de la cámara al punto pasa por la caja?
      var t0 = 0, t1 = 1, a; for (a = 0; a < 3; a++) { var d = p[a] - e[a], lo = b[a], hi = b[a + 3]; if (Math.abs(d) < 1e-6) { if (e[a] < lo || e[a] > hi) return false; continue; } var u = (lo - e[a]) / d, w = (hi - e[a]) / d; if (u > w) { a += 0; var q = u; u = w; w = q; } if (u > t0) t0 = u; if (w < t1) t1 = w; if (t0 > t1) return false; } return true;
    }
    function frus(m) { var P = [], s, r; for (r = 0; r < 3; r++) for (s = -1; s <= 1; s += 2) P.push([m[3] + s * m[r], m[7] + s * m[4 + r], m[11] + s * m[8 + r], m[15] + s * m[12 + r]]); return P; }
    function dentro(P, b, dy) { for (var i = 0; i < 6; i++) { var p = P[i]; if (p[0] * (p[0] > 0 ? b[3] : b[0]) + p[1] * ((p[1] > 0 ? b[4] : b[1]) + dy) + p[2] * (p[2] > 0 ? b[5] : b[2]) + p[3] < 0) return false; } return true; }
    function comun(q, F, vp) { var u = q.u, z = A.luz(); gl.useProgram(q.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3f(u.uE, -F.eye[0], F.eye[1], F.eye[2]); gl.uniform3f(u.uL, z.L[0], z.L[1], z.L[2]); gl.uniform3f(u.uS, z.S[0], z.S[1], z.S[2]); gl.uniform3f(u.uAe, z.A[0], z.A[1], z.A[2]); gl.uniform1f(u.uXp, z.X); gl.uniform3f(u.uSky, z.sky[0], z.sky[1], z.sky[2]); gl.uniform2f(u.uRes, 1 / gl.drawingBufferWidth, 1 / gl.drawingBufferHeight); A.skyU(u); }
    function dibuja(F) {
      if (!listo || muerto || oculto) return;
      var z = A.luz(); var cambio = z.L.join() !== Lk;
      var g0 = gl.getParameter, tb = [0, 1].map(function (i) { gl.activeTexture(gl.TEXTURE0 + i); return gl.getParameter(gl.TEXTURE_BINDING_2D); }), ah = A.ahora(), dt = Math.min(100, ah - tU), nv0 = nivel(), hy = -H[nv0], dy = hy - (C.alt || 0), E = [-F.eye[0], F.eye[1], F.eye[2]], P = frus(F.vp), sig = false, i, k, fg = A.fijo ? 1 : Math.min(1, (ah - t0) / 700); tU = ah; if (fg < 1) sig = true;
      // qué estorba entre la cámara y la casa
      var pts = [], aden = F.cam.dist < 0.6, W = md.x1 - md.x0, zD = md.zb;
      if (!aden) { if (F.roof) for (i = 0; i < 3; i++) for (k = 0; k < 2; k++) pts.push([md.x0 + W * (0.08 + 0.42 * i), hy + 0.9 + k * 3.2 + H[nv0] * (1 - k), E[2] < zD / 2 ? Math.min(0.1, md.z0) - 0.05 : zD]); else for (i = 0; i < 3; i++) for (k = 0; k < 3; k++) pts.push([md.x0 + W * (0.06 + 0.44 * i), 0.25, -0.2 + (zD + 0.2) * (0.02 + 0.48 * k)]); }
      if (!aden && F.cam.dist > 6) { var fx = -F.ctr[0] - E[0], fy = F.ctr[1] - E[1], fz = F.ctr[2] - E[2], fl = Math.hypot(fx, fy, fz) || 1, rl = Math.hypot(fx, fz) || 1, rx = -fz / rl, rz1 = fx / rl, th = Math.tan(F.fov / 2) * fl * 0.62, tw = th * F.asp, uy = rl / fl; for (i = -1; i <= 1; i++) for (k = -1; k <= 1; k++) pts.push([E[0] + (fx + rx * i * tw - fx / rl * fy / fl * k * th) * 0.6, E[1] + (fy + uy * k * th) * 0.6, E[2] + (fz + rz1 * i * tw - fz / rl * fy / fl * k * th) * 0.6]); }
      objs.forEach(function (o) {
        var m = 1, b = o.ba || o.bb; if (o.con) m = o.con.m; else if (o.f) { var c = [b[0], b[1] + dy, b[2], b[3], b[4] + dy, b[5]]; if (!aden) { if (E[0] > c[0] - 1.2 && E[0] < c[3] + 1.2 && E[1] > c[1] - 1 && E[1] < c[4] + 1 && E[2] > c[2] - 1.2 && E[2] < c[5] + 1.2) m = 0; else for (var j = 0; j < pts.length; j++) if (corta(E, pts[j], c)) { m = 0; break; } } }
        if (o.k === 'cables' && !F.roof && !aden) m = 0;   // en la planta sin techo los cables taparían los cuartos
        if (m && F.cam.dist > 6 && b && !aden && o.k !== 'cables' && dentro(P, o.bb, dy)) { var B = b, ex = Math.max(B[0] - E[0], 0, E[0] - B[3]), ey = Math.max(B[1] + dy - E[1], 0, E[1] - B[4] - dy), ez = Math.max(B[2] - E[2], 0, E[2] - B[5]), ec = /^(c|s\d|tira)/.test(o.k) ? 0.5 : 0.36; if (ex * ex + ey * ey + ez * ez < F.cam.dist * F.cam.dist * ec * ec) m = 0; }
        if (o.m !== m) { o.m = m; if (o.sm) cambio = true; } if (A.fijo || F.salto) o.v = m; else if (o.v !== m) { o.v += (m > o.v ? 1 : -1) * dt / 260; o.v = Math.max(0, Math.min(1, o.v)); if (o.v !== m) sig = true; }
      });
      if (cambio) { ocupa(); sombra(z.L); gl.viewport(0, 0, F.w, F.h); }
      gl.depthRange(0, 0.9); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
      var q = PR.v, u = q.u; comun(q, F, F.vp); gl.uniformMatrix4fv(u.uLV, false, LV); gl.uniform1f(u.uDy, dy); gl.uniform1f(u.uNq, F.ql > 1 ? (LOW ? 6 : 12) : F.ql ? 6 : 4); gl.uniform1f(u.uTx, 1 / SM); gl.uniform4f(u.uOb, TS.ob[0], TS.ob[1], TS.ob[2], TS.ob[3]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TS.sm); gl.uniform1i(u.uSm, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TS.oc); gl.uniform1i(u.uOc, 1); gl.uniform1f(u.uCl, 1e4); gl.uniform1f(u.uBr, 0);
      var ub = null, cara = 0; function uno(o, f) { if (o.q.b !== ub) ata(q, bufs[ub = o.q.b]); var ff = o.hj ? 0 : o.mir < 0 ? gl.CCW : gl.CW; if (ff !== cara) { cara = ff; if (ff) { gl.enable(gl.CULL_FACE); gl.frontFace(ff); } else gl.disable(gl.CULL_FACE); }
        gl.uniform4f(u.uO, o.x, o.y, o.z, o.mir); gl.uniform2f(u.uR, o.c, o.s); gl.uniform2f(u.uO2, o.c * o.mir, -o.s * o.mir); gl.uniform3f(u.uCA, o.A[0], o.A[1], o.A[2]); gl.uniform3f(u.uCB, o.B[0], o.B[1], o.B[2]); gl.uniform1f(u.uSd, o.sd); gl.uniform1f(u.uF, f); gl.drawArrays(gl.TRIANGLES, o.q[0], o.q[1]); cta.n++; cta.t += o.q[1] / 3; }
      cta.n = cta.t = 0;
      if (nv0 && mia) { gl.uniform1f(u.uCl, H[nv0] - 0.12); uno(mia, 1); gl.uniform1f(u.uCl, 1e4); }
      if (pan && liso[nv0]) { var hw = 0; ((T.levels[nv0].plan || {}).walls || []).forEach(function (w) { if (w.h > hw && w.h < 3.6) hw = w.h; }); gl.uniform1f(u.uCl, F.roof ? 1e4 : H[nv0] + (hw || 2.5) - 0.03); for (i = 0; i < 2; i++) if (liso[nv0][i] && pan[i] && pan[i].q[1]) uno(pan[i], 1); gl.uniform1f(u.uCl, 1e4); }
      var vis = objs.filter(function (o) { return o.v > 0.001 && dentro(P, o.bb, dy); }); vis.forEach(function (o) { var b = o.bb, dx = Math.max(b[0] - E[0], 0, E[0] - b[3]), dz = Math.max(b[2] - E[2], 0, E[2] - b[5]); o.d = dx * dx + dz * dz; }); vis.sort(function (a, b) { return a.d - b.d; });
      vis.forEach(function (o) { if (o.d > 1500 && /^[pta]\d|^tin|^luz/.test(o.k) && (F.ql < 1 || LOW)) return; uno(o, Math.min(fg, o.v)); });
      if (K.suelo) { ata(q, bufs.g); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.uniform4f(u.uO, 0, 0, 0, 1); gl.uniform2f(u.uR, 1, 0); gl.uniform1f(u.uF, fg); gl.uniform1f(u.uBr, 1); gl.drawArrays(gl.TRIANGLES, 0, K.suelo[1]); ub = null; }
      if (ciu) {   // ciudad: su propia lente, siempre detrás de lo demás
        var q2 = PR.c, u2 = q2.u, V2 = A.m.vista(F, 18, 7000), f2 = A.fijo ? 1 : Math.min(1, (ah - ciu.t) / 900); if (f2 < 1) sig = true;
        gl.depthRange(0.9, 1); comun(q2, F, V2); ata(q2, bufs.c); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.uniform4f(u2.uO, ctr[0], dy, ctr[2], 1); gl.uniform2f(u2.uR, ciu.co, ciu.si); gl.uniform1f(u2.uF, f2);
        var az = Math.atan2(-Math.sin(F.cam.yaw), Math.cos(F.cam.yaw)), an = Math.atan(Math.tan(F.fov / 2) * F.asp) + 0.62, todo = Math.abs(F.cam.pitch) > 0.75, KK = ciu.seg.length, a0 = -1, a1 = 0;
        for (k = 0; k <= KK; k++) { var sg = ciu.seg[k], ok = false; if (sg) { var c0 = (k + 0.5) / KK * 2 * Math.PI + ciu.ang, df = Math.atan2(Math.sin(c0 - az), Math.cos(c0 - az)); ok = todo || Math.abs(df) < an; } if (ok) { if (a0 < 0) a0 = sg[0]; a1 = sg[0] + sg[1]; } else if (a0 >= 0) { gl.drawArrays(gl.TRIANGLES, a0, a1 - a0); cta.n++; cta.t += (a1 - a0) / 3; a0 = -1; } }
        if (C.arcos) { var Z = ciu.arc; gl.uniform4f(u2.uO, ctr[0] + Z[0], dy + Z[1], ctr[2] + Z[2], 1); gl.uniform2f(u2.uR, Math.cos(Z[3]), Math.sin(Z[3])); gl.drawArrays(gl.TRIANGLES, ciu.arcos[0], ciu.arcos[1]); cta.n++; cta.t += ciu.arcos[1] / 3; }
        gl.depthRange(0, 0.9);
      }
      [0, 1].forEach(function (i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tb[i]); }); gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.depthFunc(gl.LESS); gl.depthMask(true); if (sig) A.pinta();
    }
    var cta = { n: 0, t: 0 }, ciu = null, ARC = [-60, 8, 430, 0.16];

    /* ---------- arranque: mallas en un trabajador aparte, programas, y luego todo de una vez ---------- */
    function pideJuego() { return { t: C.t, y: Math.max(0, Math.min(5, -md.b1)), d: Math.max(7, Math.min(14, md.zb)), f: Math.max(8, md.zb), chica: LOW }; }
    function pideCiudad() { return C.punto ? { ciudad: 1, chica: LOW, punto: C.punto, sem: NC } : { ciudad: 1, chica: LOW }; }
    var J = null, Q = null, pj = '', pc = '', otra = 0, anda = 0, falta = 0;
    function encarga() {   // pide solo las mallas que cambiaron; si llega una que ya no toca, se tira
      var a = pideJuego(), b = pideCiudad(), ka = JSON.stringify(a), kb = JSON.stringify(b);
      if (ka !== pj) { pj = ka; J = null; falta = 1; trabaja(a, function (r) { if (pj === ka) { J = r; falta = 0; anima(); } }); }
      if (kb !== pc) { pc = kb; Q = null; trabaja(b, function (r) { if (pc === kb) { Q = r; anima(); } }); }
    }
    function trabaja(q, fn) {
      var aqui = function () { setTimeout(function () { try { fn(q.ciudad ? rebanadas(q) : juego(q)); } catch (e) { falla(e); } }, 30); };
      if (typeof Worker === 'undefined' || !A.url) { aqui(); return; }
      try { var w = new Worker(A.url); w.onmessage = function (e) { w.terminate(); if (e.data.mal) aqui(); else fn(e.data); }; w.onerror = function () { w.terminate(); aqui(); }; w.postMessage(q); } catch (e) { aqui(); }
    }
    // carros de la calle: los mismos modelos de los recorridos, aligerados. Si no llegan quedan los sencillos
    var CR = 0;
    (function () {
      var fin = function (b) { CR = b || 1; };
      if (window.GR_M) { fin(window.GR_M('../../vecinos')); return; }
      if (!A.url) { fin(0); return; }
      try { var x = new XMLHttpRequest(); x.open('GET', A.url.replace(/vecindario\.js/, 'vecinos.bin')); x.responseType = 'arraybuffer'; x.timeout = 9000; x.onload = function () { fin(x.status === 200 || x.status === 0 ? x.response : 0); }; x.onerror = x.ontimeout = function () { fin(0); }; x.send(); } catch (e) { fin(0); }
    })();
    function carros(buf) {
      K.a3 = K.a3 || K.a2; if (buf === 1) return;
      try {
        var h = new Uint32Array(buf.slice(0, 40)), o = 40, i, k, j, tot = 0, L = []; if (h[0] !== 0x31435647) return;
        for (i = 0; i < 4; i++) { var n = h[2 + i * 2], ni = h[3 + i * 2]; L.push([new Int16Array(buf.slice(o, o + n * 6)), new Uint8Array(buf.slice(o + n * 6, o + n * 14)), new Uint16Array(buf.slice(o + n * 14, o + n * 14 + ni * 2)), n]); o += n * 14 + ni * 2; o += (4 - o % 4) % 4; tot += ni; }
        var m = new M(tot), f = m.f, u = m.u;
        L.forEach(function (q, e) {
          var a = m.n; for (k = 0; k < q[2].length; k++) { var v = q[2][k], w = m.n * 6, y = m.n * 24; for (j = 0; j < 3; j++) { f[w + j] = q[0][v * 3 + j] / 8192; u[y + 12 + j] = q[1][v * 8 + j]; u[y + 16 + j] = q[1][v * 8 + 4 + j]; } u[y + 15] = (0.45 + 0.55 * q[1][v * 8 + 3] / 255) * 127; u[y + 19] = q[1][v * 8 + 7]; u[y + 22] = u[y + 19] === 13 ? 1 : 0; m.n++; }
          K['a' + e] = [a, m.n - a, cajaDe(m, a, m.n - a)]; K['a' + e].b = 'k';
        });
        sube('k', new Uint8Array(m.b, 0, m.n * 24));
      } catch (e) { if (window.console) console.warn('carros', e); }
    }
    function falla(e) { muerto = true; listo = 0; if (window.console) console.warn('vecindario', e); }
    encarga();
    var giro = 0, firma = '', oculto = false;
    function gira() { if (!ciu) return; var a = C.arcos || C.recto ? 0 : giro * Math.PI / 8; ciu.ang = a; ciu.co = Math.cos(a); ciu.si = Math.sin(a); }
    function fachada() {   // lo que cambia al barrio: la casa sin sus muebles, y qué vecinas lleva
      return C.t + JSON.stringify(T.levels.map(function (l) { return [l.plan, (l.plan.items || []).filter(function (it) { return AUTO.test(it[0]); })]; }), function (k, v) { return k[0] === '_' || k === 'items' || k === 'kit' || k === 'lmap' ? undefined : v; });
    }
    function monta() {   // arma el barrio con lo último que se sabe de la casa
      if (J) {
        if (bufs.j) { gl.deleteBuffer(bufs.j); for (var v in K) if (K[v].b === 'j') delete K[v]; }
        sube('j', J.b); for (var k in J.d) if (!K[k] || K[k].b !== 'k') { K[k] = J.d[k]; K[k].b = 'j'; if (/^[cs]\d/.test(k)) K[k][3] = alta({ f: new Float32Array(J.b) }, K[k][0], K[k][1]); }
        carros(CR); CR = 1; J = null;
      }
      var bu = T.levels[0].plan, yy = 0; azo = [5.6, 6]; (bu.boxes || []).forEach(function (b) { if (b[7] && b[7].mat >= 20 && b[3] - b[0] > 2 && b[5] - b[2] > 3 && b[4] > yy && b[4] < 12) { yy = b[4]; azo = [b[4], b[5], b[2]]; } }); if (!yy) azo = [2.6, md.zb * 0.7];
      for (var q in bufs) if (!/^[jckt]$/.test(q)) { gl.deleteBuffer(bufs[q]); delete bufs[q]; }
      objs = []; suelos = []; liso = {}; tapa = null; mia = pan = null; Lk = '';
      cascara(); if (!C.ed) mia = pon('casa', 0, 0, { f: 0 }), pan = [pon('la0', 0, 0, { f: 0, s: 3 }), pon('la1', 0, 0, { f: 0, s: 3 })], objs = []; acomoda(); giro = Math.floor(rz() * 16); mallaSuelo(); ocupa(); otra = 0; A.aplica(); A.pinta();
    }
    function anima() { if (!anda && !muerto) { anda = 1; setTimeout(paso, 0); } }
    function paso() {
      anda = 0; if (muerto) return;
      try {
        if (!listo) { if (J && CR && A.data() && armados()) { enlaza(); listo = 1; t0 = A.ahora(); monta(); } }
        else if (J || (otra && !falta)) {
          if (A.espera && A.espera()) { anda = 1; setTimeout(paso, 250); return; }   // a media maniobra del editor no se toca nada
          if (J) t0 = A.ahora(); monta(); gira();
        }
        if (listo && Q) { if (bufs.c) gl.deleteBuffer(bufs.c); sube('c', Q.b); ciu = { seg: Q.seg, arcos: Q.arcos, arc: Q.arc || ARC, t: A.ahora() }; gira(); Q = null; A.pinta(); }
      } catch (e) { falla(e); A.pinta(); return; }
      if (!listo) { anda = 1; setTimeout(paso, 60); }
    }
    anda = 1; setTimeout(paso, 0);
    // en el editor: la casa o lo elegido cambió. Lo que ya se ve se queda hasta que está listo lo nuevo
    function cambia() {
      var c = ficha(cod, (window.TOUR || T).vec); if (muerto || !c) return; T = window.TOUR || T; C = c; var f = fachada();
      if (f !== firma) { firma = f; md = medidas(T.levels[0].plan, cod); mide(); _j = _g = null; otra = 1; }
      encarga(); gira(); A.pinta(); anima();
    }
    if (A.edit) firma = fachada();
    return { cambia: function () { try { cambia(); } catch (e) { falla(e); A.aplica(); } }, ficha: function () { return C; }, vivo: function () { return !muerto; },
      viva: function () { return listo && !muerto && !oculto; },
      ver: function (si) { if (oculto === !si) return; oculto = !si; if (listo && !muerto) { A.aplica(); A.pinta(); } },
      geo: function (d, p) { if (!muerto) geo(d, p); }, tapa: function (fn) { if (listo && tapa) fn(bufs.t, tapa.length / 11); }, dibuja: function (F) { try { dibuja(F); } catch (e) { falla(e); } }, listo: function () { return listo && !!ciu && !J && !Q && !falta && !otra; }, cta: cta, info: function () { return JSON.stringify({ objs: objs.length, k: Object.keys(K).map(function (k) { return k + ':' + K[k][1] / 3; }).join(' '), tapa: tapa && tapa.length / 33, cta: cta, H: H, mal: muerto, bb: K.casa && K.casa[2], md: md, azo: azo, gar: garaje(), jar: jardin() }); } };
  }
  window.GRVec = GRVec;
  window.GRVecPiezas = { alto: alto, ficha: ficha, PUNTOS: PUNTOS, M: M, casa: casa, juego: juego, ciudad: ciudad, medidas: medidas, CASAS: CASAS };
})();

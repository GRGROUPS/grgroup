/* GR GROUP · Visor de recorrido 3D (WebGL puro, sin librerías).
   Cada casa define su plano en recorrido/GR-xxx/index.html y llama a GRVisor(canvas, plano).
   Incluye: sombras del sol (shadow map), oclusión en esquinas, sombras de contacto y una
   pequeña biblioteca de muebles modelados (LIB).
   v2: luz en espacio lineal con mapeo de tonos, luz de ventanas horneada, reflejo en el piso y materiales
   con textura (porcelanato, madera, piedra, estuco, duela, adoquín, acero). */
(function () {
  'use strict';

  /* ---------- matemáticas ---------- */
  function persp(fov, asp, n, f) {
    var t = 1 / Math.tan(fov / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f);
    return m;
  }
  function ortho(l, r, b, t, n, f) {
    var m = new Float32Array(16);
    m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n);
    m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); m[15] = 1;
    return m;
  }
  function lookAt(e, c, u) {
    var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    var l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    var xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    var m = new Float32Array(16);
    m[0] = xx; m[1] = yx; m[2] = zx; m[4] = xy; m[5] = yy; m[6] = zy; m[8] = xz; m[9] = yz; m[10] = zz;
    m[12] = -(xx * e[0] + xy * e[1] + xz * e[2]);
    m[13] = -(yx * e[0] + yy * e[1] + yz * e[2]);
    m[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); m[15] = 1;
    return m;
  }
  function mul(a, b) {
    var o = new Float32Array(16), i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++)
      o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
    return o;
  }
  function inv4(m) {   // inversa de una matriz 4x4 (columna mayor)
    var a = m, o = new Float32Array(16), i;
    o[0] = a[5] * a[10] * a[15] - a[5] * a[11] * a[14] - a[9] * a[6] * a[15] + a[9] * a[7] * a[14] + a[13] * a[6] * a[11] - a[13] * a[7] * a[10];
    o[4] = -a[4] * a[10] * a[15] + a[4] * a[11] * a[14] + a[8] * a[6] * a[15] - a[8] * a[7] * a[14] - a[12] * a[6] * a[11] + a[12] * a[7] * a[10];
    o[8] = a[4] * a[9] * a[15] - a[4] * a[11] * a[13] - a[8] * a[5] * a[15] + a[8] * a[7] * a[13] + a[12] * a[5] * a[11] - a[12] * a[7] * a[9];
    o[12] = -a[4] * a[9] * a[14] + a[4] * a[10] * a[13] + a[8] * a[5] * a[14] - a[8] * a[6] * a[13] - a[12] * a[5] * a[10] + a[12] * a[6] * a[9];
    o[1] = -a[1] * a[10] * a[15] + a[1] * a[11] * a[14] + a[9] * a[2] * a[15] - a[9] * a[3] * a[14] - a[13] * a[2] * a[11] + a[13] * a[3] * a[10];
    o[5] = a[0] * a[10] * a[15] - a[0] * a[11] * a[14] - a[8] * a[2] * a[15] + a[8] * a[3] * a[14] + a[12] * a[2] * a[11] - a[12] * a[3] * a[10];
    o[9] = -a[0] * a[9] * a[15] + a[0] * a[11] * a[13] + a[8] * a[1] * a[15] - a[8] * a[3] * a[13] - a[12] * a[1] * a[11] + a[12] * a[3] * a[9];
    o[13] = a[0] * a[9] * a[14] - a[0] * a[10] * a[13] - a[8] * a[1] * a[14] + a[8] * a[2] * a[13] + a[12] * a[1] * a[10] - a[12] * a[2] * a[9];
    o[2] = a[1] * a[6] * a[15] - a[1] * a[7] * a[14] - a[5] * a[2] * a[15] + a[5] * a[3] * a[14] + a[13] * a[2] * a[7] - a[13] * a[3] * a[6];
    o[6] = -a[0] * a[6] * a[15] + a[0] * a[7] * a[14] + a[4] * a[2] * a[15] - a[4] * a[3] * a[14] - a[12] * a[2] * a[7] + a[12] * a[3] * a[6];
    o[10] = a[0] * a[5] * a[15] - a[0] * a[7] * a[13] - a[4] * a[1] * a[15] + a[4] * a[3] * a[13] + a[12] * a[1] * a[7] - a[12] * a[3] * a[5];
    o[14] = -a[0] * a[5] * a[14] + a[0] * a[6] * a[13] + a[4] * a[1] * a[14] - a[4] * a[2] * a[13] - a[12] * a[1] * a[6] + a[12] * a[2] * a[5];
    o[3] = -a[1] * a[6] * a[11] + a[1] * a[7] * a[10] + a[5] * a[2] * a[11] - a[5] * a[3] * a[10] - a[9] * a[2] * a[7] + a[9] * a[3] * a[6];
    o[7] = a[0] * a[6] * a[11] - a[0] * a[7] * a[10] - a[4] * a[2] * a[11] + a[4] * a[3] * a[10] + a[8] * a[2] * a[7] - a[8] * a[3] * a[6];
    o[11] = -a[0] * a[5] * a[11] + a[0] * a[7] * a[9] + a[4] * a[1] * a[11] - a[4] * a[3] * a[9] - a[8] * a[1] * a[7] + a[8] * a[3] * a[5];
    o[15] = a[0] * a[5] * a[10] - a[0] * a[6] * a[9] - a[4] * a[1] * a[10] + a[4] * a[2] * a[9] + a[8] * a[1] * a[6] - a[8] * a[2] * a[5];
    var det = a[0] * o[0] + a[1] * o[4] + a[2] * o[8] + a[3] * o[12]; det = det ? 1 / det : 0;
    for (i = 0; i < 16; i++) o[i] *= det;
    return o;
  }
  function hex(c) {
    var n = parseInt(c.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  /* ---------- geometría ----------
     vértice: pos(3) normal(3) color(4) material(1)
     materiales: 0 liso, 1 loseta, 2 pasto, 3 concreto, 4 muro, 5 techo, 6 madera, 7 tela, 8 granito, 9 luminoso,
     10 luminoso que se oculta al quitar el techo, 11 volumen superior (planta alta vista desde la calle; se oculta igual),
     12 piedra, 13 duela, 14 estuco, 15 adoquín, 16 acero/espejo, 17 azulejo de muro, 18 mármol, 19 cantera en placas.
     Sumar 20 a un material (32 piedra, 34 estuco…) lo vuelve parte del volumen superior: se oculta al quitar el techo. */
  function Geo() { this.v = []; this.kb = []; this.xf = null; this.occW = []; this.occF = []; this.occL = []; this.mk = null; }
  Geo.prototype.push = function (x, z, deg) { var a = (deg || 0) * Math.PI / 180; this.xf = { x: x, z: z, c: Math.cos(a), s: Math.sin(a) }; };
  Geo.prototype.pop = function () { this.xf = null; };
  Geo.prototype.X = function (p) { var t = this.xf; return t ? [p[0] * t.c + p[2] * t.s + t.x, p[1], -p[0] * t.s + p[2] * t.c + t.z] : p; };
  Geo.prototype.XN = function (n) { var t = this.xf; return t ? [n[0] * t.c + n[2] * t.s, n[1], -n[0] * t.s + n[2] * t.c] : n; };
  Geo.prototype.vert = function (p, n, c, a, m) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], a, m); };
  Geo.prototype.quad = function (p, n, col, a, mat) {
    var idx = [0, 1, 2, 0, 2, 3], i;
    for (i = 0; i < 6; i++) this.vert(p[idx[i]], n, col, a, mat);
  };
  // luna de espejo: refleja de verdad el cuarto (ver espejo() en el dibujo). Mira hacia +z
  Geo.prototype.luna = function (x0, y0, x1, y1, z) { var t = this; t.quad([t.X([x0, y0, z]), t.X([x1, y0, z]), t.X([x1, y1, z]), t.X([x0, y1, z])], t.XN([0, 0, 1]), [0.8, 0.82, 0.82], 1, -0.25); };
  // triángulo con normales por vértice; corrige el sentido para que mire hacia afuera
  Geo.prototype.tri = function (p0, p1, p2, n0, n1, n2, col, a, mat) {
    var ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    var d = (uy * vz - uz * vy) * (n0[0] + n1[0] + n2[0]) + (uz * vx - ux * vz) * (n0[1] + n1[1] + n2[1]) + (ux * vy - uy * vx) * (n0[2] + n1[2] + n2[2]);
    this.vert(p0, n0, col, a, mat);
    if (d < 0) { this.vert(p2, n2, col, a, mat); this.vert(p1, n1, col, a, mat); }
    else { this.vert(p1, n1, col, a, mat); this.vert(p2, n2, col, a, mat); }
  };
  // caja; o = {mat, top, matTop, a, rot:{px,pz,ang}}
  Geo.prototype.box = function (x0, y0, z0, x1, y1, z1, color, o) {
    o = o || {};
    var t;
    if (x0 > x1) { t = x0; x0 = x1; x1 = t; } if (y0 > y1) { t = y0; y0 = y1; y1 = t; } if (z0 > z1) { t = z0; z0 = z1; z1 = t; }
    var c = hex(color), ct = o.top ? hex(o.top) : c, a = o.a == null ? 1 : o.a, mat = o.mat || 0, r = o.rot, self = this;
    var cs = r ? Math.cos(r.ang) : 1, sn = r ? Math.sin(r.ang) : 0;
    function P(q) { var x = q[0], z = q[2]; if (r) { var dx = x - r.px, dz = z - r.pz; x = r.px + dx * cs + dz * sn; z = r.pz - dx * sn + dz * cs; } return self.X([x, q[1], z]); }
    function N(q) { return self.XN(r ? [q[0] * cs + q[2] * sn, q[1], -q[0] * sn + q[2] * cs] : q); }
    function f(a0, b0, c0, d0, n, col, m) { self.quad([P(a0), P(b0), P(c0), P(d0)], N(n), col, a, m); }
    f([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], c, mat);
    f([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0], c, mat);
    f([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], ct, o.matTop == null ? mat : o.matTop);
    f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], c, mat);
    f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c, mat);
    f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], c, mat);
  };
  // barra recta entre dos puntos (pasamanos, tubos): sección w x h, cara superior hacia arriba
  Geo.prototype.beam = function (a, b, w, h, color, o) {
    o = o || {};
    var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], dl = Math.hypot(d[0], d[1], d[2]) || 1, self = this, col = hex(color), mat = o.mat || 0;
    d = [d[0] / dl, d[1] / dl, d[2] / dl];
    var sv = [d[2], 0, -d[0]], sl = Math.hypot(sv[0], sv[2]); sv = sl > 1e-6 ? [sv[0] / sl, 0, sv[2] / sl] : [1, 0, 0];
    var uv = [sv[1] * d[2] - sv[2] * d[1], sv[2] * d[0] - sv[0] * d[2], sv[0] * d[1] - sv[1] * d[0]];
    function C(p, i, j) { return self.X([p[0] + sv[0] * i * w / 2 + uv[0] * j * h / 2, p[1] + sv[1] * i * w / 2 + uv[1] * j * h / 2, p[2] + sv[2] * i * w / 2 + uv[2] * j * h / 2]); }
    function F(i0, j0, i1, j1, n) { var N = self.XN(n), P = [C(a, i0, j0), C(b, i0, j0), C(b, i1, j1), C(a, i1, j1)];
      self.tri(P[0], P[1], P[2], N, N, N, col, 1, mat); self.tri(P[0], P[2], P[3], N, N, N, col, 1, mat); }
    F(1, -1, 1, 1, sv); F(-1, -1, -1, 1, [-sv[0], -sv[1], -sv[2]]); F(-1, 1, 1, 1, uv); F(-1, -1, 1, -1, [-uv[0], -uv[1], -uv[2]]);
    [[a, -1], [b, 1]].forEach(function (e) { var N = self.XN([d[0] * e[1], d[1] * e[1], d[2] * e[1]]), P = [C(e[0], -1, -1), C(e[0], 1, -1), C(e[0], 1, 1), C(e[0], -1, 1)];
      self.tri(P[0], P[1], P[2], N, N, N, col, 1, mat); self.tri(P[0], P[2], P[3], N, N, N, col, 1, mat); });
  };
  // caja redondeada (supercuádrica) con sombreado suave: cojines, colchones, loza
  Geo.prototype.rbox = function (x0, y0, z0, x1, y1, z1, color, o) {
    o = o || {};
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2, rz = Math.abs(z1 - z0) / 2;
    var e = o.e || 0.3, nu = o.nu || 16, nv = o.nv || 8, col = hex(color), a = o.a == null ? 1 : o.a, mat = o.mat || 0, self = this;
    function f(v, p) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), p); }
    var P = [], N = [], i, j;
    for (j = 0; j <= nv; j++) {
      var v = -Math.PI / 2 + Math.PI * j / nv, cv = Math.cos(v), sv = Math.sin(v);
      for (i = 0; i <= nu; i++) {
        var u = -Math.PI + 2 * Math.PI * i / nu, cu = Math.cos(u), su = Math.sin(u);
        P.push(self.X([cx + rx * f(cv, e) * f(cu, e), cy + ry * f(sv, e), cz + rz * f(cv, e) * f(su, e)]));
        var nx = f(cv, 2 - e) * f(cu, 2 - e) / rx, ny = f(sv, 2 - e) / ry, nz = f(cv, 2 - e) * f(su, 2 - e) / rz, l = Math.hypot(nx, ny, nz) || 1;
        N.push(self.XN([nx / l, ny / l, nz / l]));
      }
    }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      var k = j * (nu + 1) + i, k1 = k + 1, k2 = k + nu + 2, k3 = k + nu + 1;
      self.tri(P[k], P[k1], P[k2], N[k], N[k1], N[k2], col, a, mat);
      self.tri(P[k], P[k2], P[k3], N[k], N[k2], N[k3], col, a, mat);
    }
  };
  // cilindro o cono truncado vertical (r0 abajo, r1 arriba)
  Geo.prototype.cyl = function (cx, cz, y0, y1, r0, r1, color, o) {
    o = o || {};
    var seg = o.seg || 12, col = hex(color), a = o.a == null ? 1 : o.a, mat = o.mat || 0, self = this, i;
    if (r1 == null) r1 = r0;
    for (i = 0; i < seg; i++) {
      var a0 = 2 * Math.PI * i / seg, a1 = 2 * Math.PI * (i + 1) / seg, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      var p0 = self.X([cx + r0 * c0, y0, cz + r0 * s0]), p1 = self.X([cx + r0 * c1, y0, cz + r0 * s1]);
      var p2 = self.X([cx + r1 * c1, y1, cz + r1 * s1]), p3 = self.X([cx + r1 * c0, y1, cz + r1 * s0]);
      var n0 = self.XN([c0, 0, s0]), n1 = self.XN([c1, 0, s1]);
      self.tri(p0, p1, p2, n0, n1, n1, col, a, mat); self.tri(p0, p2, p3, n0, n1, n0, col, a, mat);
      if (o.cap !== false && r1 > 0.001) { var up = [0, 1, 0]; self.tri(self.X([cx, y1, cz]), p3, p2, up, up, up, col, a, mat); }
    }
  };
  // hoja: rombo curvo de doble cara que sale de p0 en dirección d (para plantas)
  Geo.prototype.leaf = function (p0, d, len, wid, color, o) {
    o = o || {};
    var l = Math.hypot(d[0], d[1], d[2]) || 1, dx = d[0] / l, dy = d[1] / l, dz = d[2] / l;
    var sx = -dz, sz = dx, sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;            // lado (horizontal)
    var nx = sz * dy - 0, ny = dz * sx - dx * sz, nz = -sx * dy; var nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    var droop = o.droop == null ? 0.25 : o.droop, c = hex(color), self = this, q = function (a, b, s) {   // a: avance, b: lado
      var y = -droop * a * a * len;
      return self.X([p0[0] + dx * a * len + sx * b * wid + nx * s, p0[1] + dy * a * len + y + ny * s, p0[2] + dz * a * len + sz * b * wid + nz * s]);
    };
    var N = this.XN([nx, ny, nz]), M = [-N[0], -N[1], -N[2]], fold = 0.012;
    var P = [q(0, 0, 0), q(0.35, 0.5, fold), q(0.75, 0.32, fold), q(1, 0, 0), q(0.35, -0.5, fold), q(0.75, -0.32, fold), q(0.55, 0, -0.004)];
    [[0, 1, 6], [1, 2, 6], [2, 3, 6], [0, 6, 4], [4, 6, 5], [5, 6, 3]].forEach(function (t) {
      self.tri(P[t[0]], P[t[1]], P[t[2]], N, N, N, c, 1, o.mat || 0);
      self.tri(P[t[0]], P[t[2]], P[t[1]], M, M, M, c, 1, o.mat || 0);
    });
  };
  // huella en el piso (para la sombra de contacto del mueble)
  Geo.prototype.foot = function (x0, z0, x1, z1) { this.occF.push({ t: this.xf, r: [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)] }); };

  var COL = { wall: '#f4f2ed', wallTop: '#3c3a37', frame: '#e6e6e2', grille: '#fbfbfb', door: '#f6f4ee', glass: '#a9cfe0', zoclo: '#cbbfa9',
    wood: '#b3895c', woodDk: '#8a6744', white: '#f4f4f1', steel: '#b9bec2', dark: '#2a2a2c' };

  /* ---------- biblioteca de muebles ----------
     Cada mueble se modela en coordenadas locales: origen al centro, frente hacia +z, y hacia arriba. */
  var LIB = {
    luz: function () {},   // punto de luz sin lámpara (solo alumbra)
    /* Camioneta SUV compacta, diseño propio de GR GROUP. Origen al centro, frente hacia +z, conductor en +x.
       Largo 4.33 m, ancho 1.83, alto 1.55, entre ejes 2.65, rin 20". Versión deportiva. o.color = pintura.
       Carrocería: perfil lofteado por estaciones con curvas suaves (Hermite monótono), arcos con moldura, línea de hombro
       marcada, cristales polarizados transparentes con interior, y detalles proyectados sobre la superficie.
       Materiales de auto (negativos): -1 pintura con barniz, -2 cromo/aluminio, -3 negro brillante, -4 plástico texturizado, -5 hule. */
    camioneta: function (g, gt, o) {
      var PAINT = o.color || '#3a3f45', UNDER = '#0b0b0c', CLAD = '#1a1b1d', GLASS = '#080b0e', PIANO = '#0c0d0f', CHROME = '#d4d8dc', GAP = '#0f1011', LEATHER = o.piel || '#3a3532';
      var MP = -1, MC = -2, MG = -3, MT = -4, MR = -5;
      var ZF = 1.33, ZR = -1.37, WR = 0.37, L2 = 2.25, i, j, s, z;
      g.foot(-0.96, -2.17, 0.96, 2.17);
      function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
      function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
      function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
      function nrm(a) { var l = Math.hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0]; }
      /* acortado: el largo se comprime en voladizos y entre ejes, sin tocar los arcos (las llantas siguen redondas) */
      var W0 = -2.3, WD = 0.002, WS = [], k0, acc0 = 0;
      function sb(z) { return z < -1.87 ? 0.842 : z < -0.87 ? 1 : z < 0.83 ? 0.9706 : z < 1.83 ? 1 : 0.833; }
      function sm(z) { var a = 0; for (var k = -6; k <= 6; k++) a += sb(z + k * 0.01); return a / 13; }
      for (k0 = 0; k0 <= 2300; k0++) { WS.push(acc0); acc0 += sm(W0 + k0 * WD + WD / 2) * WD; }
      function wz0(z) { var t = (z - W0) / WD, k = Math.max(0, Math.min(2299, Math.floor(t))); return WS[k] + (WS[k + 1] - WS[k]) * (t - k); }
      var WOFF0 = (wz0(-2.25) + wz0(2.25)) / 2, WOFF = null;
      function wz(z) { return wz0(z) - WOFF0; }
      function WP(p) { return [p[0], p[1], WOFF == null ? wz(p[2]) : p[2] + WOFF]; }
      function WN(n, z) { return WOFF == null ? nrm([n[0], n[1], n[2] / sm(z)]) : n; }
      function T(p0, p1, p2, n0, n1, n2, col, mat, al) { (al ? gt : g).tri(g.X(WP(p0)), g.X(WP(p1)), g.X(WP(p2)), g.XN(WN(n0, p0[2])), g.XN(WN(n1, p1[2])), g.XN(WN(n2, p2[2])), hex(col), al || 1, mat); }
      function BX(x0, y0, z0, x1, y1, z1, col, o) { g.box(x0, y0, wz(z0), x1, y1, wz(z1), col, o); }
      function RB(x0, y0, z0, x1, y1, z1, col, o) { g.rbox(x0, y0, wz(z0), x1, y1, wz(z1), col, o); }
      // interpolación Hermite monótona; una llave con 3er valor 1 queda como arista (pendientes de un solo lado)
      function curve(K) {
        var n = K.length, d = [], mL = [], mR = [], q;
        for (q = 0; q < n - 1; q++) d.push((K[q + 1][1] - K[q][1]) / (K[q + 1][0] - K[q][0]));
        for (q = 0; q < n; q++) {
          var a = q > 0 ? d[q - 1] : d[0], b = q < n - 1 ? d[q] : d[n - 2], m = a * b <= 0 ? 0 : (a + b) / 2;
          if (K[q][2]) { mL[q] = a; mR[q] = b; } else { mL[q] = m; mR[q] = m; }
        }
        for (q = 0; q < n - 1; q++) { if (d[q] === 0) { mR[q] = 0; mL[q + 1] = 0; continue; } var A = mR[q] / d[q], B = mL[q + 1] / d[q], S2 = A * A + B * B; if (S2 > 9) { var t = 3 / Math.sqrt(S2); mR[q] = t * A * d[q]; mL[q + 1] = t * B * d[q]; } }
        return function (z) {
          if (z <= K[0][0]) return K[0][1]; if (z >= K[n - 1][0]) return K[n - 1][1];
          for (var q = 0; q < n - 1; q++) if (z <= K[q + 1][0]) { var h = K[q + 1][0] - K[q][0], t = (z - K[q][0]) / h, t2 = t * t, t3 = t2 * t;
            return (2 * t3 - 3 * t2 + 1) * K[q][1] + (t3 - 2 * t2 + t) * h * mR[q] + (-2 * t3 + 3 * t2) * K[q + 1][1] + (t3 - t2) * h * mL[q + 1]; }
        };
      }
      var K = {
        yb: [[-2.25, .44], [-2.2, .34], [-2.1, .27], [-1.85, .22], [1.85, .22], [2.1, .27], [2.2, .32], [2.25, .38]],
        wS: [[-2.25, .65], [-2.2, .79], [-2.1, .85], [-1.9, .87], [1.9, .87], [2.1, .84], [2.2, .78], [2.25, .65]],
        yL: [[-2.25, .58], [-1.98, .58], [-1.88, .46], [1.88, .46], [1.98, .50], [2.25, .50]],
        wM: [[-2.25, .70], [-2.22, .82], [-2.16, .88], [-2.05, .905], [-1.85, .915], [1.8, .915], [2.0, .90], [2.12, .865], [2.2, .80], [2.25, .66]],
        yM: [[-2.25, .80], [-1.9, .86], [-1.2, .84], [0, .76], [1.2, .68], [1.8, .66], [2.25, .64]],
        wSh: [[-2.25, .67], [-2.22, .79], [-2.16, .85], [-2.05, .878], [-1.85, .89], [1.8, .89], [2.0, .875], [2.12, .84], [2.2, .77], [2.25, .63]],
        ySh: [[-2.25, .94], [-2.12, 1.02], [-1.75, 1.07], [0.95, .99], [1.7, .93], [2.05, .87], [2.18, .83], [2.25, .78]],
        yB: [[-2.25, .97], [-2.14, 1.08], [-1.92, 1.165], [-1.5, 1.175], [0.95, 1.065], [1.2, 1.02], [1.7, .955], [2.05, .89], [2.18, .845], [2.25, .79]],
        yR: [[-2.25, .98], [-2.14, 1.09], [-2.08, 1.15, 1], [-1.55, 1.43, 1], [-1.2, 1.49], [-0.55, 1.515], [-0.25, 1.505], [-0.12, 1.47, 1], [0.95, 1.07, 1], [1.2, 1.025], [1.7, .957], [2.05, .905], [2.18, .855], [2.25, .80]],
        wR: [[-2.25, .55], [-2.12, .62], [-1.9, .63], [-1.5, .65], [0.0, .675], [0.95, .77], [1.2, .785], [1.85, .77], [2.12, .71], [2.25, .59]],
        yC: [[-2.25, .99], [-2.14, 1.105], [-2.08, 1.165, 1], [-1.55, 1.455, 1], [-1.2, 1.52], [-0.55, 1.55], [-0.25, 1.54], [-0.12, 1.50, 1], [0.95, 1.085, 1], [1.2, 1.045], [1.7, .985], [2.05, .93], [2.18, .875], [2.25, .82]]
      };
      var C = {}; for (var kk in K) C[kk] = curve(K[kk]);
      var TH = [-2.08, -1.55, -1.48, -1.12, -1.04, -0.40, -0.30, -0.12, 0.91, 0.95], Z = [];
      for (z = -L2; z < L2 - 0.008; z += 0.03) if (!TH.some(function (t) { return Math.abs(t - z) < 0.01; })) Z.push(z);
      Z = Z.concat(TH, [L2]).sort(function (a, b) { return a - b; });
      // perfil base de 12 puntos; los tramos de costado y de techo se subdividen con Catmull-Rom
      var SUBD = { 3: [3, 4], 4: [4, 5], 9: [9, 10] };
      function cr(a, b, c, d, t) { var t2 = t * t, t3 = t2 * t; return [0, 1].map(function (k) { return 0.5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t3); }); }
      var RS = [];
      var S = Z.map(function (z) {
        var yb = C.yb(z), wS = C.wS(z), yL = C.yL(z), wM = C.wM(z), yM = C.yM(z), wSh = C.wSh(z), ySh = C.ySh(z), yB = C.yB(z), yR = C.yR(z), wR = C.wR(z), yC = C.yC(z), wB = wSh - 0.07;
        var p = [[0, yb], [wS - 0.1, yb], [wS, yb + 0.06], [wS + 0.02, yL], [wM, yM], [wSh, ySh], [wB, yB], [wB - 0.006, yB + 0.02],
          [(wB + wR) / 2 + 0.015, (yB + 0.02 + yR) / 2], [wR, yR], [wR - 0.1, yR + (yC - yR) * 0.82], [0, yC], [0, yC]];
        // nervaduras del cofre: arista que va de 0.22 (parabrisas) a 0.42 (faros), un poco levantada
        var hz = Math.max(0, Math.min(1, (z - 0.95) / 1.25)), xr = z > 0.95 ? 0.22 + 0.2 * hz : 0.3, y10 = p[10][1], yr = y10 + (yC - y10) * (1 - xr / p[10][0]) * 1.15;
        if (z > 0.95 && z < 2.2) yr += 0.014 * Math.sin(Math.PI * Math.min(1, (z - 0.95) / 1.2));
        p[11] = [xr, Math.min(yr, yC + 0.012)];
        [ZF, ZR].forEach(function (zw) {
          var dz = Math.abs(z - zw), RO = 0.49, RA = 0.435;
          if (dz < RO) { var f = 1 - dz * dz / (RO * RO), yo = WR + Math.sqrt(RO * RO - dz * dz) * 0.95; p[2][0] += 0.022 * f; p[3][0] += 0.022 * f; if (yo > p[3][1]) p[3][1] = yo; }
          if (dz < RA) { var yi = WR + Math.sqrt(RA * RA - dz * dz) * 0.95; if (yi > p[2][1]) { p[2][1] = yi; p[1] = [0.62, yi + 0.02]; p[0] = [0, yi + 0.02]; } }
        });
        for (var j = 4; j <= 6; j++) if (p[j][1] < p[j - 1][1] + 0.02) p[j][1] = p[j - 1][1] + 0.02;
        var out = [], rs = [];
        for (j = 0; j < 12; j++) {
          out.push(p[j]); rs.push(j);
          if (SUBD[j]) {
            var lo = SUBD[j][0], hi = SUBD[j][1], pa = j - 1 < lo ? p[j] : p[j - 1], pd = j + 2 > hi ? p[j + 1] : p[j + 2];
            var q1 = cr(pa, p[j], p[j + 1], pd, 1 / 3), q2 = cr(pa, p[j], p[j + 1], pd, 2 / 3);
            if (j === 4) { q1[0] -= 0.008; q2[0] -= 0.008; }                                       // costado ligeramente cóncavo bajo el hombro
            out.push(q1); rs.push(j); out.push(q2); rs.push(j);
          }
        }
        out.push(p[12]); RS = rs;
        return { z: z, p: out };
      });
      var NS = S.length, NP = S[0].p.length;

      /* ---- piel: grupos de color/normales. 2 = costado bajo, 6 = hombro, cofre y techo (arista viva entre ambos) ---- */
      var COLS = [UNDER, CLAD, PAINT, CHROME, GLASS, PIANO, PAINT, PAINT, PAINT], MATS = [0, MT, MP, MC, 0, MG, MP, MP, MP];
      function grp(zm, j) {
        if (j <= 1) return 0; if (j === 2) return 1; if (j === 3) return 2; if (j === 4) return 8;
        var side = zm > -1.48 && zm < 0.91, glassTop = (zm > -0.12 && zm < 0.95) || (zm > -2.08 && zm < -1.55);
        if (j === 5) return 6;
        if (j === 6) return side ? 3 : 6;
        if (j === 7 || j === 8) return !side ? 6 : ((zm > -0.40 && zm < -0.30) || (zm > -1.12 && zm < -1.04)) ? 5 : 4;
        if (j === 10 || j === 11) return glassTop ? 4 : (j === 11 ? 7 : 6);
        return 6;
      }
      function V(s, k) { var q = S[s].p[k]; return [q[0], q[1], S[s].z]; }
      var F = [], acc = {}, vote = 0;
      for (s = 0; s < NS - 1; s++) for (j = 0; j < NP - 1; j++) {
        var a = V(s, j), b = V(s, j + 1), c = V(s + 1, j + 1), d = V(s + 1, j), n = crs(sub(c, a), sub(d, b)), ym = (S[s].p[0][1] + S[s].p[NP - 1][1]) / 2;
        vote += Math.sign(dot(n, [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4 - ym, 0.3 * (a[2] + c[2]) / 2]));
        F.push({ s: s, j: j, n: n, gr: grp((S[s].z + S[s + 1].z) / 2, RS[j]) });
      }
      var sg = vote < 0 ? -1 : 1;
      F.forEach(function (f) {
        f.n = [f.n[0] * sg, f.n[1] * sg, f.n[2] * sg];
        [[f.s, f.j], [f.s, f.j + 1], [f.s + 1, f.j + 1], [f.s + 1, f.j]].forEach(function (k) { var key = k[0] + '|' + k[1] + '|' + f.gr, A = acc[key] || (acc[key] = [0, 0, 0]); A[0] += f.n[0]; A[1] += f.n[1]; A[2] += f.n[2]; });
      });
      F.forEach(function (f) {
        var ks = [[f.s, f.j], [f.s, f.j + 1], [f.s + 1, f.j + 1], [f.s + 1, f.j]], col = COLS[f.gr], mat = MATS[f.gr], al = f.gr === 4 ? 0.52 : 0;
        [1, -1].forEach(function (m) {
          var P = ks.map(function (k) { var v = V(k[0], k[1]); return [v[0] * m, v[1], v[2]]; });
          var N = ks.map(function (k) { var A = nrm(acc[k[0] + '|' + k[1] + '|' + f.gr]); return [A[0] * m, A[1], A[2]]; });
          T(P[0], P[1], P[2], N[0], N[1], N[2], col, mat, al); T(P[0], P[2], P[3], N[0], N[2], N[3], col, mat, al);
        });
      });
      [[0, -1], [NS - 1, 1]].forEach(function (e) {
        var p = S[e[0]].p, zc = S[e[0]].z, N = [0, 0, e[1]];
        for (var k = 0; k < NP - 1; k++) {
          var gr = RS[k] <= 1 ? 0 : RS[k] === 2 ? 1 : RS[k] >= 10 ? 6 : 2, A = [-p[k][0], p[k][1], zc], B = [p[k][0], p[k][1], zc], Cc = [p[k + 1][0], p[k + 1][1], zc], D = [-p[k + 1][0], p[k + 1][1], zc];
          T(A, B, Cc, N, N, N, COLS[gr], MATS[gr]); T(A, Cc, D, N, N, N, COLS[gr], MATS[gr]);
        }
      });

      /* ---- consultas de superficie y proyección de detalles ---- */
      function wAt(st, y) { var best = -1, p = st.p; for (var k = 1; k < NP - 1; k++) { var a = p[k], b = p[k + 1], lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); if (hi > lo && y >= lo && y <= hi) { var x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); if (x > best) best = x; } } return best; }
      function hAt(st, x) { var p = st.p; for (var k = 0; k < NP - 1; k++) { if (RS[k] < 8) continue; var a = p[k], b = p[k + 1]; if (x <= a[0] && x >= b[0]) return a[1] + (b[1] - a[1]) * (a[0] - x) / Math.max(a[0] - b[0], 1e-6); } return p[NP - 1][1]; }
      function seg(z) { for (var s = 0; s < NS - 1; s++) if (z <= S[s + 1].z) return [s, (z - S[s].z) / (S[s + 1].z - S[s].z)]; return [NS - 2, 1]; }
      function yTop(z, x) { var q = seg(z); x = Math.abs(x); return hAt(S[q[0]], x) * (1 - q[1]) + hAt(S[q[0] + 1], x) * q[1]; }
      function xSide(z, y) { var q = seg(z); return wAt(S[q[0]], y) * (1 - q[1]) + wAt(S[q[0] + 1], y) * q[1]; }
      function zFront(x, y) { x = Math.abs(x); for (var s = NS - 1; s >= 0; s--) { var w = wAt(S[s], y); if (w >= x) { if (s === NS - 1) return S[s].z; var w2 = Math.max(wAt(S[s + 1], y), 0); return S[s].z + (S[s + 1].z - S[s].z) * Math.min(1, (w - x) / Math.max(w - w2, 1e-4)); } } return 0; }
      function zRear(x, y) { x = Math.abs(x); for (var s = 0; s < NS; s++) { var w = wAt(S[s], y); if (w >= x) { if (s === 0) return S[s].z; var w2 = Math.max(wAt(S[s - 1], y), 0); return S[s].z + (S[s - 1].z - S[s].z) * Math.min(1, (w - x) / Math.max(w - w2, 1e-4)); } } return 0; }
      function proj(face, u, v, off) {   // 'f'/'r': (x,y) · 'sR'/'sL': (z,y) · 't': (x,z) desde arriba
        var e = 0.006, p, n;
        if (face === 'f' || face === 'r') {
          var fz = face === 'f' ? zFront : zRear, sg = face === 'f' ? 1 : -1;
          n = nrm([-(fz(u + e, v) - fz(u - e, v)) / (2 * e) * sg, -(fz(u, v + e) - fz(u, v - e)) / (2 * e) * sg, sg]); p = [u, v, fz(u, v)];
        } else if (face === 't') {
          n = nrm([-(yTop(v, u + e) - yTop(v, u - e)) / (2 * e), 1, -(yTop(v + e, u) - yTop(v - e, u)) / (2 * e)]); p = [u, yTop(v, u), v];
        } else {
          var m = face === 'sR' ? 1 : -1;
          n = nrm([m, -(xSide(u, v + e) - xSide(u, v - e)) / (2 * e), -(xSide(u + e, v) - xSide(u - e, v)) / (2 * e)]); p = [m * xSide(u, v), v, u];
        }
        return { p: [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off], n: n };
      }
      function decal(face, Q, col, mat, off, nu, nv, al) {
        nu = nu || 6; nv = nv || 2; var G = [], i, j;
        for (j = 0; j <= nv; j++) { var row = []; for (i = 0; i <= nu; i++) { var u = i / nu, v = j / nv;
          row.push(proj(face, (Q[0][0] * (1 - u) + Q[1][0] * u) * (1 - v) + (Q[3][0] * (1 - u) + Q[2][0] * u) * v, (Q[0][1] * (1 - u) + Q[1][1] * u) * (1 - v) + (Q[3][1] * (1 - u) + Q[2][1] * u) * v, off)); } G.push(row); }
        for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var a = G[j][i], b = G[j][i + 1], c = G[j + 1][i + 1], d = G[j + 1][i];
          T(a.p, b.p, c.p, a.n, b.n, c.n, col, mat, al); T(a.p, c.p, d.p, a.n, c.n, d.n, col, mat, al); }
      }
      function pair(face, Q, col, mat, off, nu, nv) { decal(face, Q, col, mat, off, nu, nv); decal(face, Q.map(function (q) { return [-q[0], q[1]]; }), col, mat, off, nu, nv); }
      function both(Q, col, mat, off, nu, nv) { decal('sR', Q, col, mat, off, nu, nv); decal('sL', Q, col, mat, off, nu, nv); }
      function line(face, a, b, w, col, off, n) {   // línea delgada (juntas de lámina) entre dos puntos 2D
        var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, px = -dy / l * w / 2, py = dx / l * w / 2;
        decal(face, [[a[0] - px, a[1] - py], [b[0] - px, b[1] - py], [b[0] + px, b[1] + py], [a[0] + px, a[1] + py]], col, 0, off || 0.0015, n || Math.max(2, Math.round(l / 0.05)), 1);
      }
      function disc(face, cx, cy, r, col, mat, off, sg) { sg = sg || 18; var c = proj(face, cx, cy, off); for (var k = 0; k < sg; k++) { var a0 = 2 * Math.PI * k / sg, a1 = 2 * Math.PI * (k + 1) / sg, p0 = proj(face, cx + r * Math.cos(a0), cy + r * Math.sin(a0), off), p1 = proj(face, cx + r * Math.cos(a1), cy + r * Math.sin(a1), off); T(c.p, p0.p, p1.p, c.n, p0.n, p1.n, col, mat); } }
      function hexa(P, col, mat, colF) {   // 8 esquinas: P[0..3] atrás, P[4..7] enfrente; colF = color de la cara de enfrente
        var ctr = [0, 0, 0]; P.forEach(function (p) { ctr[0] += p[0] / 8; ctr[1] += p[1] / 8; ctr[2] += p[2] / 8; });
        [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].forEach(function (f, fi) {
          var a = P[f[0]], b = P[f[1]], c = P[f[2]], d = P[f[3]], n = nrm(crs(sub(c, a), sub(d, b))), fc = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
          if (dot(n, sub(fc, ctr)) < 0) n = [-n[0], -n[1], -n[2]];
          var cl = fi === 1 && colF ? colF : col;
          T(a, b, c, n, n, n, cl, mat); T(a, c, d, n, n, n, cl, mat);
        });
      }
      function tube(a, b, w, h, col, mat, up) {   // barra de sección rectangular entre a y b
        var d = nrm(sub(b, a)), u = nrm(crs(d, up || [0, 1, 0])), v = nrm(crs(u, d));
        function q(p, su, sv) { return [p[0] + u[0] * su * w / 2 + v[0] * sv * h / 2, p[1] + u[1] * su * w / 2 + v[1] * sv * h / 2, p[2] + u[2] * su * w / 2 + v[2] * sv * h / 2]; }
        hexa([q(a, -1, -1), q(a, 1, -1), q(a, 1, 1), q(a, -1, 1), q(b, -1, -1), q(b, 1, -1), q(b, 1, 1), q(b, -1, 1)], col, mat);
      }
      function lathe(m, xc, y, z, prof, col, mat, sg) {   // revolución sobre el eje x; prof = [[axial hacia afuera, radio]]
        sg = sg || 30;
        var pn = prof.map(function (q, i) { var a = prof[Math.max(i - 1, 0)], b = prof[Math.min(i + 1, prof.length - 1)]; return nrm([-(b[1] - a[1]), b[0] - a[0], 0]); });
        function Pt(q, t) { return [m * (xc + q[0]), y + q[1] * Math.sin(t), z + q[1] * Math.cos(t)]; }
        function Nt(n, t) { return [m * n[0], n[1] * Math.sin(t), n[1] * Math.cos(t)]; }
        for (var k = 0; k < sg; k++) { var t0 = 2 * Math.PI * k / sg, t1 = 2 * Math.PI * (k + 1) / sg;
          for (var i = 0; i < prof.length - 1; i++) { var q0 = prof[i], q1 = prof[i + 1], n0 = pn[i], n1 = pn[i + 1];
            T(Pt(q0, t0), Pt(q1, t0), Pt(q1, t1), Nt(n0, t0), Nt(n1, t0), Nt(n1, t1), col, mat);
            T(Pt(q0, t0), Pt(q1, t1), Pt(q0, t1), Nt(n0, t0), Nt(n1, t1), Nt(n0, t1), col, mat); } }
      }

      /* ---- frente agresivo ---- */
      line('t', [-0.64, 2.17], [0.64, 2.17], 0.006, GAP);                                                                   // junta del cofre
      [-1, 1].forEach(function (m) { line('t', [m * 0.64, 2.17], [m * 0.70, 1.9], 0.006, GAP); line('t', [m * 0.70, 1.9], [m * 0.735, 0.97], 0.006, GAP, 0.0015, 20); });
      [-1, 1].forEach(function (m) {
        var Q = [[m * 0.33, 0.735], [m * 0.875, 0.797], [m * 0.86, 0.838], [m * 0.42, 0.776]];
        decal('f', Q, PIANO, MG, 0.006, 12, 2);                                                                              // faro afilado
        decal('f', [[m * 0.43, 0.768], [m * 0.858, 0.826], [m * 0.856, 0.838], [m * 0.42, 0.78]], '#ffffff', 9, 0.012, 12, 1); // ceja LED
        decal('f', [[m * 0.335, 0.737], [m * 0.43, 0.767], [m * 0.428, 0.776], [m * 0.333, 0.744]], '#ffffff', 9, 0.012, 3, 1);
        decal('f', [[m * 0.40, 0.752], [m * 0.84, 0.802], [m * 0.84, 0.812], [m * 0.42, 0.765]], '#8d969d', MC, 0.009, 10, 1);   // reflector
        [0.55, 0.66, 0.76].forEach(function (x) { var y = 0.752 + (x - 0.33) * 0.095; disc('f', m * x, y, 0.014, '#0b0e11', MG, 0.012); disc('f', m * x, y, 0.008, '#e3ebf0', MC, 0.014); });
        decal('f', [[m * 0.60, 0.40], [m * 0.86, 0.40], [m * 0.84, 0.66], [m * 0.70, 0.62]], PIANO, MG, 0.007, 4, 4);            // toma lateral
        decal('f', [[m * 0.64, 0.66], [m * 0.84, 0.715], [m * 0.84, 0.722], [m * 0.64, 0.667]], '#101112', 0, 0.006, 6, 1);      // arista del defensa
        decal('f', [[m * 0.70, 0.43], [m * 0.82, 0.43], [m * 0.815, 0.445], [m * 0.705, 0.445]], '#f4f8fb', 9, 0.011, 3, 1);    // niebla LED
      });
      decal('f', [[-0.56, 0.42], [0.56, 0.42], [0.32, 0.705], [-0.32, 0.705]], '#07080a', MG, 0.006, 16, 4);                // parrilla trapezoidal
      for (i = 0; i < 7; i++) { var gy = 0.437 + i * 0.038, gw = 0.56 - (gy - 0.42) * 0.24 / 0.285 - 0.03;
        for (j = -12; j <= 12; j++) { var gx = j * 0.045 + (i % 2) * 0.0225; if (Math.abs(gx) + 0.018 < gw)
          decal('f', [[gx, gy], [gx + 0.017, gy + 0.012], [gx, gy + 0.024], [gx - 0.017, gy + 0.012]], '#2b2f34', MG, 0.009, 1, 1); } }
      decal('f', [[-0.565, 0.418], [0.565, 0.418], [0.33, 0.708], [-0.33, 0.708]], CHROME, MC, 0.004, 16, 1);
      decal('f', [[-0.21, 0.47], [0.21, 0.47], [0.21, 0.55], [-0.21, 0.55]], '#e7e6e1', 0, 0.016, 6, 1);                    // placa
      decal('f', [[-0.86, 0.335], [0.86, 0.335], [0.78, 0.37], [-0.78, 0.37]], '#a3a8ad', MC, 0.009, 16, 1);                // labio
      BX(-0.62, 1.118, 0.88, -0.03, 1.13, 0.9, PIANO, { mat: MG }); BX(0.03, 1.118, 0.88, 0.58, 1.13, 0.9, PIANO, { mat: MG });   // limpiadores

      /* ---- costados ---- */
      both([[0.926, 0.47], [0.932, 0.47], [0.932, 1.035], [0.926, 1.035]], GAP, 0, 0.0015, 1, 10);                         // juntas de puertas
      both([[-0.353, 0.44], [-0.347, 0.44], [-0.347, 1.13], [-0.353, 1.13]], GAP, 0, 0.0015, 1, 10);
      both([[-0.963, 0.82], [-0.957, 0.82], [-1.077, 1.165], [-1.083, 1.165]], GAP, 0, 0.0015, 1, 8);
      both([[0.93, 0.475], [-0.96, 0.475], [-0.96, 0.481], [0.93, 0.481]], GAP, 0, 0.0015, 30, 1);                         // filo inferior de puertas
      both([[0.0, 1.0], [-0.2, 1.0], [-0.2, 1.032], [0.0, 1.032]], '#141516', MG, 0.003, 4, 1);                         // manijas: hueco y cromo
      both([[-0.01, 1.006], [-0.19, 1.006], [-0.19, 1.026], [-0.01, 1.026]], CHROME, MC, 0.008, 4, 1);
      both([[-0.68, 1.02], [-0.88, 1.02], [-0.88, 1.052], [-0.68, 1.052]], '#141516', MG, 0.003, 4, 1);
      both([[-0.69, 1.026], [-0.87, 1.026], [-0.87, 1.046], [-0.69, 1.046]], CHROME, MC, 0.008, 4, 1);
      both([[-0.86, 0.395], [0.82, 0.395], [0.82, 0.41], [-0.86, 0.41]], CHROME, MC, 0.005, 24, 1);                         // filo del estribo
      // tapón de gasolina (lado derecho del conductor: -x)
      [[[-1.44, 0.99], [-1.62, 0.99]], [[-1.62, 0.99], [-1.62, 1.1]], [[-1.62, 1.1], [-1.44, 1.1]], [[-1.44, 1.1], [-1.44, 0.99]]].forEach(function (L) {
        var a = L[0], b = L[1], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy), pz = -dy / l * 0.003, py = dz / l * 0.003;
        decal('sL', [[a[0] - pz, a[1] - py], [b[0] - pz, b[1] - py], [b[0] + pz, b[1] + py], [a[0] + pz, a[1] + py]], GAP, 0, 0.0015, 3, 1); });
      [-1, 1].forEach(function (m) {
        // espejo: base negra, carcasa color carrocería, cuerpo negro y direccional LED
        BX(m * 0.80, 1.05, 0.80, m * 0.88, 1.10, 0.90, PIANO, { mat: MG });
        RB(m * 0.86, 1.06, 0.78, m * 1.05, 1.19, 0.93, PIANO, { mat: MG, e: 0.32, nu: 18, nv: 10 });
        RB(m * 0.862, 1.10, 0.80, m * 1.052, 1.195, 0.935, PAINT, { mat: MP, e: 0.32, nu: 18, nv: 10 });
        BX(m * 0.885, 1.072, 0.772, m * 1.03, 1.175, 0.782, '#4a5560', { mat: MC });
        BX(m * 0.95, 1.098, 0.905, m * 1.045, 1.106, 0.935, '#ffb43c', { mat: 9 });
      });
      RB(-0.035, yTop(-1.3, 0) - 0.01, -1.4, 0.035, yTop(-1.3, 0) + 0.06, -1.2, PIANO, { mat: MG, e: 0.5, nu: 12, nv: 8 });   // antena aleta

      /* ---- atrás ---- */
      RB(-0.62, 1.425, -1.67, 0.62, 1.47, -1.5, PAINT, { mat: MP, e: 0.25, nu: 24, nv: 8 });                         // alerón
      BX(-0.18, 1.43, -1.676, 0.18, 1.442, -1.666, '#e01c24', { mat: 9 });                                              // tercer stop
      tube([0.0, 1.22, -2.01], [0.33, 1.37, -1.735], 0.02, 0.012, PIANO, MG, [0, 0.88, -0.48]);                              // limpiador
      [-1, 1].forEach(function (m) { line('r', [m * 0.66, 0.60], [m * 0.70, 0.95], 0.006, GAP); });                          // juntas del portón
      line('r', [-0.66, 0.60], [0.66, 0.60], 0.006, GAP, 0.0015, 20);
      pair('r', [[0.30, 0.86], [0.86, 0.85], [0.88, 0.955], [0.31, 0.96]], '#4a070b', MG, 0.006, 12, 2);                    // calaveras: mica ahumada
      pair('r', [[0.34, 0.915], [0.87, 0.907], [0.875, 0.925], [0.34, 0.932]], '#ff2f2f', 9, 0.011, 12, 1);                 // LED
      pair('r', [[0.62, 0.875], [0.84, 0.868], [0.85, 0.94], [0.63, 0.945]], '#b5121a', 9, 0.009, 6, 2);
      pair('r', [[0.40, 0.872], [0.55, 0.869], [0.55, 0.897], [0.40, 0.9]], '#c9ccd0', MC, 0.012, 3, 1);                    // reversa
      decal('r', [[-0.31, 0.915], [0.31, 0.915], [0.31, 0.926], [-0.31, 0.926]], '#ff2f2f', 9, 0.01, 12, 1);               // barra de luz
      decal('r', [[-0.27, 0.66], [0.27, 0.66], [0.27, 0.80], [-0.27, 0.80]], '#111214', MG, 0.004, 6, 2);                   // hueco de placa
      decal('r', [[-0.23, 0.675], [0.23, 0.675], [0.23, 0.785], [-0.23, 0.785]], '#e7e6e1', 0, 0.008, 6, 1);                // placa
      decal('r', [[-0.34, 0.815], [0.34, 0.815], [0.34, 0.83], [-0.34, 0.83]], CHROME, MC, 0.007, 10, 1);
      decal('r', [[-0.5, 0.40], [0.5, 0.40], [0.52, 0.43], [-0.52, 0.43]], '#a3a8ad', MC, 0.008, 12, 1);                   // difusor plata
      pair('r', [[0.6, 0.52], [0.77, 0.52], [0.77, 0.54], [0.6, 0.54]], '#6e0a0e', MG, 0.008, 3, 1);                        // reflejantes
      [-1, 1].forEach(function (m) {
        RB(m * 0.44, 0.36, -2.285, m * 0.6, 0.43, -2.17, CHROME, { mat: MC, e: 0.35, nu: 18, nv: 8 });
        RB(m * 0.455, 0.371, -2.291, m * 0.585, 0.419, -2.2, '#060606', { e: 0.35, nu: 18, nv: 8 });
      });

      /* ---- interior (se ve a través de los cristales) ---- */
      BX(-0.82, 0.30, -2.05, 0.82, 0.50, 1.0, '#151515');                                                                // piso
      BX(-0.8, 0.5, -2.05, 0.8, 0.66, -1.25, '#1c1c1c');                                                                 // cajuela
      [-1, 1].forEach(function (m) { BX(m * 0.78, 0.5, -1.75, m * 0.8, 1.04, 0.92, '#262422'); });                       // tapas de puertas
      BX(-0.68, 1.43, -1.45, 0.68, 1.45, -0.15, '#b9b3a9');                                                             // cielo
      RB(-0.80, 0.80, 0.55, 0.80, 1.08, 1.0, '#1c1b1a', { e: 0.25, nu: 20, nv: 6 });                                    // tablero
      BX(-0.14, 1.03, 0.52, 0.14, 1.17, 0.54, '#07080a', { mat: MG });                                                   // pantalla
      BX(-0.12, 0.48, -0.45, 0.12, 0.8, 0.6, '#1e1d1c');                                                                 // consola
      var swc = [0.37, 1.02, 0.42], swn = nrm([0, 0.45, 1]);                                                               // volante
      (function () { var u = nrm(crs(swn, [1, 0, 0])), v = [1, 0, 0], N = 20, R = 0.18;
        for (var k = 0; k < N; k++) { var a0 = 2 * Math.PI * k / N, a1 = 2 * Math.PI * (k + 1) / N;
          tube([swc[0] + R * (Math.cos(a0) * v[0] + Math.sin(a0) * u[0]), swc[1] + R * (Math.cos(a0) * v[1] + Math.sin(a0) * u[1]), swc[2] + R * (Math.cos(a0) * v[2] + Math.sin(a0) * u[2])],
               [swc[0] + R * (Math.cos(a1) * v[0] + Math.sin(a1) * u[0]), swc[1] + R * (Math.cos(a1) * v[1] + Math.sin(a1) * u[1]), swc[2] + R * (Math.cos(a1) * v[2] + Math.sin(a1) * u[2])], 0.03, 0.03, '#141414', 0, swn); }
        tube(swc, [swc[0], swc[1] - 0.12, swc[2] + 0.2], 0.06, 0.06, '#141414', 0); })();
      [-1, 1].forEach(function (m) {                                                                                         // asientos delanteros
        var x = m * 0.38;
        RB(x - 0.26, 0.5, -0.12, x + 0.26, 0.66, 0.42, LEATHER, { mat: 7, e: 0.3, nu: 16, nv: 8 });
        hexa([[x - 0.25, 0.62, -0.2], [x + 0.25, 0.62, -0.2], [x + 0.24, 1.2, -0.38], [x - 0.24, 1.2, -0.38],
              [x - 0.25, 0.62, -0.06], [x + 0.25, 0.62, -0.06], [x + 0.24, 1.2, -0.26], [x - 0.24, 1.2, -0.26]], LEATHER, 7);
        RB(x - 0.13, 1.2, -0.4, x + 0.13, 1.35, -0.28, LEATHER, { mat: 7, e: 0.4, nu: 12, nv: 8 });
      });
      RB(-0.7, 0.52, -1.12, 0.7, 0.68, -0.62, LEATHER, { mat: 7, e: 0.3, nu: 20, nv: 8 });                             // asiento trasero
      hexa([[-0.7, 0.64, -1.22], [0.7, 0.64, -1.22], [0.7, 1.15, -1.36], [-0.7, 1.15, -1.36], [-0.7, 0.64, -1.08], [0.7, 0.64, -1.08], [0.7, 1.15, -1.24], [-0.7, 1.15, -1.24]], LEATHER, 7);
      [-0.45, 0, 0.45].forEach(function (x) { RB(x - 0.12, 1.15, -1.38, x + 0.12, 1.27, -1.27, LEATHER, { mat: 7, e: 0.4, nu: 12, nv: 8 }); });

      /* ---- llantas 235/55 R19 y rines de 5 rayos dobles maquinados ---- */
      [ZF, ZR].forEach(function (zw) { BX(-0.66, 0.28, zw - 0.44, 0.66, 0.86, zw + 0.44, UNDER); });                     // forros de los arcos
      [[1, ZF], [-1, ZF], [1, ZR], [-1, ZR]].forEach(function (w) {
        var m = w[0], zw = w[1], xc = 0.80, y = WR; WOFF = wz(zw) - zw;
        lathe(m, xc, y, zw, [[-0.106, 0.258], [-0.114, 0.295], [-0.117, 0.33], [-0.11, 0.357], [-0.094, 0.37], [-0.05, 0.37], [-0.048, 0.362], [-0.042, 0.362], [-0.04, 0.37],
          [0.04, 0.37], [0.042, 0.362], [0.048, 0.362], [0.05, 0.37], [0.094, 0.37]], '#121212', MR, 44);                    // banda y hombros
        lathe(m, xc, y, zw, [[0.094, 0.37], [0.11, 0.357], [0.117, 0.33], [0.114, 0.295], [0.106, 0.258]], '#1d1d1e', MR, 44);   // costado de la llanta
        lathe(m, xc, y, zw, [[0.1, 0.255], [-0.09, 0.255]], '#2a2c2f', MG, 32);                                               // barril
        lathe(m, xc, y, zw, [[-0.04, 0.255], [-0.04, 0.0]], '#101112', 0, 24);
        lathe(m, xc, y, zw, [[0.0, 0.215], [0.0, 0.085]], '#6f7275', 0, 36);                                                   // disco de freno
        lathe(m, xc, y, zw, [[0.03, 0.085], [0.03, 0.0]], '#3a3c3e', MG, 20);
        hexa([[m * (xc - 0.03), y + 0.10, zw - 0.05], [m * (xc + 0.035), y + 0.10, zw - 0.05], [m * (xc + 0.035), y + 0.22, zw - 0.12], [m * (xc - 0.03), y + 0.22, zw - 0.12],
              [m * (xc - 0.03), y + 0.04, zw - 0.17], [m * (xc + 0.035), y + 0.04, zw - 0.17], [m * (xc + 0.035), y + 0.16, zw - 0.23], [m * (xc - 0.03), y + 0.16, zw - 0.23]], '#b3141c', MG);   // caliper rojo
        lathe(m, xc, y, zw, [[0.122, 0.268], [0.12, 0.257], [0.108, 0.251]], CHROME, MC, 48);                                // ceja del rin
        for (var r = 0; r < 5; r++) {
          var an = r * 2 * Math.PI / 5 + 0.3, sn = Math.sin(an), cs = Math.cos(an);
          [-1, 1].forEach(function (sd) {
            var pt = function (rr, ww, aa) { var wo = ww + sd * (0.018 + rr * 0.035); return [m * (xc + aa), y + rr * sn + wo * cs, zw + rr * cs - wo * sn]; };
            hexa([pt(0.07, -0.016, 0.075), pt(0.07, 0.016, 0.075), pt(0.252, 0.011, 0.095), pt(0.252, -0.011, 0.095),
                  pt(0.07, -0.013, 0.104), pt(0.07, 0.013, 0.104), pt(0.252, 0.009, 0.118), pt(0.252, -0.009, 0.118)], '#1e2023', MG, '#c9ced3');
          });
        }
        lathe(m, xc, y, zw, [[0.09, 0.085], [0.1, 0.07], [0.106, 0.05], [0.107, 0.0]], '#c9cdd1', MC, 28);                    // maza
        for (var ln = 0; ln < 5; ln++) { var la = ln * 2 * Math.PI / 5; lathe(m, xc, y + 0.04 * Math.sin(la), zw + 0.04 * Math.cos(la), [[0.106, 0.009], [0.114, 0.009], [0.114, 0.0]], '#9fa4a8', MC, 6); }
        lathe(m, xc, y, zw, [[0.112, 0.024], [0.114, 0.0]], '#1b1d20', MG, 16);                                               // tapón
      });
      WOFF = null;
    },
    sofa: function (g, gt, o) {
      var w = o.w || 2.0, c = o.color || '#7f8c99', c2 = o.color2 || '#93a0ad', hw = w / 2, n = w > 1.7 ? 3 : 2, i, F = { mat: 7 };
      g.foot(-hw, -0.45, hw, 0.45);
      [[-hw + 0.1, -0.36], [hw - 0.1, -0.36], [-hw + 0.1, 0.36], [hw - 0.1, 0.36]].forEach(function (p) { g.cyl(p[0], p[1], 0, 0.13, 0.014, 0.024, o.patas || '#2a2522', { mat: 6, seg: 10 }); });
      g.rbox(-hw, 0.12, -0.45, hw, 0.33, 0.44, c, { mat: 7, e: 0.12, nu: 20, nv: 6 });                       // base
      g.rbox(-hw + 0.02, 0.26, -0.46, hw - 0.02, 0.8, -0.27, c, { mat: 7, e: 0.18, nu: 20 });                // respaldo
      g.rbox(-hw - 0.005, 0.15, -0.45, -hw + 0.15, 0.6, 0.45, c, { mat: 7, e: 0.2 });                         // brazos delgados
      g.rbox(hw - 0.15, 0.15, -0.45, hw + 0.005, 0.6, 0.45, c, { mat: 7, e: 0.2 });
      var cw = (w - 0.3) / n;
      for (i = 0; i < n; i++) {
        var x0 = -hw + 0.15 + cw * i;
        g.rbox(x0 + 0.008, 0.31, -0.27, x0 + cw - 0.008, 0.45, 0.44, c2, { mat: 7, e: 0.22, nu: 18, nv: 8 });   // cojín del asiento
        g.rbox(x0 + 0.012, 0.42, -0.33, x0 + cw - 0.012, 0.86, -0.13, c2, { mat: 7, e: 0.3, nu: 18, nv: 10 });  // cojín del respaldo
      }
      g.rbox(-hw + 0.17, 0.45, -0.17, -hw + 0.55, 0.8, -0.03, o.accent || '#d9a15e', { mat: 7, e: 0.55 });
      g.rbox(-hw + 0.42, 0.44, -0.12, -hw + 0.72, 0.7, 0.0, '#ece6da', { mat: 7, e: 0.55 });
      g.rbox(hw - 0.55, 0.45, -0.16, hw - 0.17, 0.79, -0.03, '#ece6da', { mat: 7, e: 0.55 });
    },
    mesaCentro: function (g, gt, o) {
      var w = o.w || 0.95, d = o.d || 0.55, hw = w / 2, hd = d / 2, W = { mat: 6 };
      g.foot(-hw, -hd, hw, hd);
      g.rbox(-hw, 0.37, -hd, hw, 0.41, hd, o.color || '#8a6142', { mat: 6, e: 0.06, nu: 20, nv: 4 });
      g.box(-hw + 0.05, 0.12, -hd + 0.05, hw - 0.05, 0.14, hd - 0.05, o.color || '#8a6142', W);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { g.cyl(s[0] * (hw - 0.06), s[1] * (hd - 0.06), 0, 0.37, 0.012, 0.016, '#232323', { mat: 16, seg: 8 }); });
      g.rbox(-0.24, 0.41, -0.12, 0.02, 0.43, 0.08, '#2d3b45', { e: 0.15, nu: 10, nv: 4 }); g.rbox(-0.22, 0.43, -0.1, 0.0, 0.448, 0.07, '#e9e2d2', { e: 0.15, nu: 10, nv: 4 });  // libros
      g.cyl(0.22, 0.02, 0.41, 0.43, 0.06, 0.11, '#d9d4cb', { seg: 16 });                                      // charola
      g.rbox(0.17, 0.43, -0.02, 0.24, 0.48, 0.05, '#c9a36a', { e: 0.9, nu: 10, nv: 6 });
    },
    tapete: function (g, gt, o) {
      var hw = (o.w || 2) / 2, hd = (o.d || 1.4) / 2;
      g.rbox(-hw, 0.0, -hd, hw, 0.016, hd, o.color || '#d8cdbb', { mat: 7, e: 0.06, nu: 20, nv: 3 });
      g.box(-hw + 0.1, 0.012, -hd + 0.1, hw - 0.1, 0.0165, hd - 0.1, o.color2 || '#c4b59d', { mat: 7 });
    },
    mesa: function (g, gt, o) {
      var hw = (o.w || 0.9) / 2, hd = (o.d || 0.9) / 2, cw = o.color || '#9b6f48';
      g.foot(-hw, -hd, hw, hd);
      g.rbox(-hw, 0.725, -hd, hw, 0.76, hd, cw, { mat: 6, e: 0.05, nu: 24, nv: 4 });
      g.box(-hw + 0.07, 0.66, -hd + 0.07, hw - 0.07, 0.725, hd - 0.07, cw, { mat: 6 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { g.cyl(s[0] * (hw - 0.09), s[1] * (hd - 0.09), 0, 0.72, 0.016, 0.028, cw, { mat: 6, seg: 10 }); });
      g.cyl(0, 0, 0.76, 0.81, 0.07, 0.15, '#e9e5dc', { seg: 20 });                                            // frutero
      g.rbox(-0.07, 0.785, -0.06, 0.03, 0.87, 0.04, '#d9793b', { e: 1, nu: 12, nv: 8 });
      g.rbox(0.0, 0.785, 0.0, 0.1, 0.865, 0.09, '#c94f3a', { e: 1, nu: 12, nv: 8 });
      g.rbox(-0.02, 0.785, -0.11, 0.06, 0.86, -0.03, '#d8c25a', { e: 1, nu: 12, nv: 8 });
      if (hw > 0.6) { var vx = hw * 0.55, b; g.cyl(vx, 0, 0.76, 0.98, 0.04, 0.05, '#cfc7b8', { seg: 16 }); g.cyl(vx, 0, 0.98, 1.0, 0.05, 0.03, '#cfc7b8', { seg: 16 });   // florero con ramas
        for (b = 0; b < 7; b++) { var a = b * 0.9; g.cyl(vx, 0, 0.98, 1.2 + 0.05 * (b % 3), 0.004, 0.003, '#6b5a3e', { seg: 4, cap: false }); g.leaf([vx, 1.12 + 0.04 * (b % 3), 0], [Math.cos(a) * 0.7, 0.6, Math.sin(a) * 0.7], 0.14, 0.06, b % 2 ? '#7e9a6a' : '#6c8a5c', { droop: 0.2 }); } }
    },
    silla: function (g, gt, o) {   // silla tapizada tipo parsons, respaldo hacia -z
      var c = o.color || '#e4ded2', lg = o.patas || '#6e4e35';
      g.foot(-0.22, -0.22, 0.22, 0.22);
      [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(function (p) { g.cyl(p[0], p[1], 0, 0.42, 0.012, 0.019, lg, { mat: 6, seg: 10 }); });
      g.rbox(-0.215, 0.4, -0.2, 0.215, 0.5, 0.225, c, { mat: 7, e: 0.2, nu: 16, nv: 6 });                   // asiento
      g.rbox(-0.21, 0.47, -0.235, 0.21, 0.97, -0.16, c, { mat: 7, e: 0.22, nu: 16, nv: 10 });                 // respaldo
      g.rbox(-0.2, 0.5, -0.17, 0.2, 0.92, -0.135, c, { mat: 7, e: 0.4, nu: 14, nv: 8 });                      // acolchado del respaldo
    },
    cama: function (g, gt, o) {
      var w = o.w || 1.4, l = o.l || 1.9, hw = w / 2, hl = l / 2, c = o.color || '#e7e1d4', i, n = Math.max(3, Math.round(w / 0.24));
      g.foot(-hw - 0.06, -hl - 0.08, hw + 0.06, hl + 0.04);
      var cb = o.cabecera || '#8c7b68';
      g.box(-hw - 0.06, 0.08, -hl - 0.09, hw + 0.06, 1.15, -hl - 0.03, cb, { mat: 7 });                       // cabecera tapizada con canales
      for (i = 0; i < n; i++) { var x0 = -hw - 0.06 + (w + 0.12) * i / n; g.rbox(x0 + 0.004, 0.1, -hl - 0.05, x0 + (w + 0.12) / n - 0.004, 1.17, -hl + 0.02, cb, { mat: 7, e: 0.35, nu: 10, nv: 8 }); }
      g.rbox(-hw - 0.02, 0.06, -hl, hw + 0.02, 0.3, hl + 0.02, o.base || cb, { mat: 7, e: 0.1, nu: 16, nv: 4 });  // base tapizada
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { g.cyl(s[0] * (hw - 0.06), s[1] * (hl - 0.06), 0, 0.07, 0.02, 0.025, '#2a2522', { seg: 8 }); });
      g.rbox(-hw + 0.01, 0.28, -hl + 0.01, hw - 0.01, 0.5, hl - 0.01, '#f6f4ef', { mat: 7, e: 0.15 });        // colchón
      g.rbox(-hw - 0.05, 0.3, -hl + 0.55, hw + 0.05, 0.56, hl + 0.05, c, { mat: 7, e: 0.14, nu: 22, nv: 8 });   // edredón que cae a los lados
      g.rbox(-hw - 0.05, 0.47, -hl + 0.5, hw + 0.05, 0.59, -hl + 0.78, '#f8f6f1', { mat: 7, e: 0.4, nu: 20 });   // doblez de la sábana
      var xs = w > 1.2 ? [-w / 4, w / 4] : [0], pw = w > 1.2 ? w / 2 - 0.08 : w - 0.22;
      xs.forEach(function (x) {
        g.rbox(x - pw / 2, 0.48, -hl + 0.04, x + pw / 2, 0.7, -hl + 0.22, '#fbfaf7', { mat: 7, e: 0.6, nu: 16, nv: 8 });   // almohada recargada
        g.rbox(x - pw / 2 + 0.02, 0.48, -hl + 0.2, x + pw / 2 - 0.02, 0.64, -hl + 0.44, '#f3f0ea', { mat: 7, e: 0.6, nu: 16, nv: 8 });
      });
      g.rbox(-0.2, 0.52, -hl + 0.4, 0.2, 0.72, -hl + 0.52, o.cojin || o.manta || '#b9703f', { mat: 7, e: 0.6 });  // cojín decorativo
      if (o.manta !== false) g.rbox(-hw - 0.07, 0.4, hl - 0.6, hw + 0.07, 0.6, hl - 0.14, o.manta || '#b9703f', { mat: 7, e: 0.2, nu: 20, nv: 6 });
    },
    buro: function (g, gt, o) {
      g.foot(-0.22, -0.2, 0.22, 0.2);
      g.box(-0.22, 0.06, -0.2, 0.22, 0.5, 0.2, COL.wood, { mat: 6 });
      g.box(-0.2, 0.3, 0.2, 0.2, 0.47, 0.206, COL.woodDk, { mat: 6 }); g.box(-0.2, 0.1, 0.2, 0.2, 0.27, 0.206, COL.woodDk, { mat: 6 });
      g.box(-0.04, 0.37, 0.206, 0.04, 0.385, 0.22, COL.steel); g.box(-0.04, 0.17, 0.206, 0.04, 0.185, 0.22, COL.steel);
      [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]].forEach(function (p) { g.cyl(p[0], p[1], 0, 0.06, 0.015, 0.015, COL.dark, { seg: 6 }); });
      if (o.lampara !== false) {
        g.cyl(0, -0.04, 0.5, 0.52, 0.07, 0.07, '#cfc7b8', { seg: 12 });
        g.cyl(0, -0.04, 0.52, 0.74, 0.012, 0.012, '#cfc7b8', { seg: 6 });
        g.cyl(0, -0.04, 0.72, 0.92, 0.13, 0.09, '#fff3d6', { seg: 14, mat: 9 });
      }
    },
    refri: function (g, gt, o) { // espalda en z=0, frente hacia +z; acero inoxidable
      var c = o.color || '#c3c7ca', S = { mat: 16 };
      g.foot(-0.34, 0, 0.34, 0.7);
      g.rbox(-0.34, 0.02, 0, 0.34, 1.8, 0.66, c, { mat: 16, e: 0.06, nu: 20, nv: 6 });
      g.box(-0.335, 1.16, 0.655, 0.335, 1.17, 0.664, '#3a3c3e');                                               // junta entre puertas
      g.box(-0.004, 0.06, 0.655, 0.004, 1.16, 0.664, '#3a3c3e');
      g.box(-0.33, 0.02, 0.6, 0.33, 0.07, 0.66, '#2b2c2e');
      [[0.05, 0.25, 1.1], [-0.05, 0.25, 1.1]].forEach(function (h) { g.cyl(h[0], 0.7, h[1], h[2], 0.012, 0.012, '#d7dadc', { mat: 16, seg: 8 }); g.box(h[0] - 0.008, h[1], 0.66, h[0] + 0.008, h[1] + 0.02, 0.7, '#d7dadc', S); g.box(h[0] - 0.008, h[2] - 0.02, 0.66, h[0] + 0.008, h[2], 0.7, '#d7dadc', S); });
      g.cyl(0.24, 0.7, 1.25, 1.7, 0.012, 0.012, '#d7dadc', { mat: 16, seg: 8 }); g.box(0.232, 1.25, 0.66, 0.248, 1.27, 0.7, '#d7dadc', S); g.box(0.232, 1.68, 0.66, 0.248, 1.7, 0.7, '#d7dadc', S);
    },
    barra: function (g, gt, o) {
      var len = o.len || 2.4, hl = len / 2, d = 0.58, i, n = Math.round(len / 0.45);
      // estufa de piso (Poly Haven) entre los gabinetes: el mueble se corta donde va
      var ph = o.estufa != null && KIT && KIT.m.phEstufa && !o.simple, e0 = ph ? o.estufa - 0.3 : 0, e1 = ph ? o.estufa + 0.3 : 0;
      var segs = ph ? [[-hl, Math.min(hl, e0)], [Math.max(-hl, e1), hl]].filter(function (q) { return q[1] - q[0] > 0.02; }) : [[-hl, hl]];
      var inE = function (x) { return ph && x > e0 - 0.01 && x < e1 + 0.01; };
      g.foot(-hl, 0, hl, d);
      segs.forEach(function (q) {
        g.box(q[0], 0, 0.04, q[1], 0.1, d - 0.06, '#8d8a84');                                       // zoclo del mueble
        g.box(q[0], 0.1, 0, q[1], 0.86, d, o.color || COL.white, { mat: o.mat || 0 });
        g.box(q[0] - (q[0] === -hl ? 0.01 : 0), 0.86, -0.0, q[1] + (q[1] === hl ? 0.01 : 0), 0.9, d + 0.02, o.cubierta || '#c9c7c2', { mat: 8 });   // cubierta
      });
      if (o.copete !== false) g.box(-hl, 0.9, 0, hl, 1.0, 0.02, o.cubierta || '#c9c7c2', { mat: 8 });                               // copete
      for (i = 0; i <= n; i++) { var x = -hl + len * i / n; if (!inE(x)) g.box(x - 0.003, 0.12, d, x + 0.003, 0.84, d + 0.004, '#c4c4bf'); }
      for (i = 0; i < n; i++) { var xc = -hl + len * (i + 0.5) / n; if (!inE(xc)) g.box(xc - 0.05, 0.74, d + 0.004, xc + 0.05, 0.755, d + 0.03, COL.steel); }
      if (ph) {
        g.kit('phEstufa', { sx: 0.596 / 0.502, sy: 0.9 / 0.861, sz: 0.62 / 0.648, dx: o.estufa, dz: 0.31 });
        g.box(o.estufa - 0.3, 1.5, 0, o.estufa + 0.3, 1.58, 0.46, COL.steel, { mat: 16 }); g.box(o.estufa - 0.12, 1.58, 0.02, o.estufa + 0.12, o.campana || 2.1, 0.3, COL.steel, { mat: 16 });   // campana
      } else if (o.estufa != null) {
        var ex = o.estufa;
        g.box(ex - 0.3, 0.9, 0.06, ex + 0.3, 0.912, 0.54, '#1d1d1f');
        [[-0.15, 0.18], [0.15, 0.18], [-0.15, 0.42], [0.15, 0.42]].forEach(function (p) {
          g.cyl(ex + p[0], p[1], 0.912, 0.925, 0.075, 0.075, '#3a3a3d', { seg: 14 }); g.cyl(ex + p[0], p[1], 0.925, 0.938, 0.035, 0.035, '#121214', { seg: 10 });
        });
        g.box(ex - 0.3, 1.5, 0, ex + 0.3, 1.58, 0.46, COL.steel, { mat: 16 }); g.box(ex - 0.12, 1.58, 0.02, ex + 0.12, o.campana || 2.1, 0.3, COL.steel, { mat: 16 });   // campana
        if (o.horno) { g.box(ex - 0.3, 0.1, d - 0.01, ex + 0.3, 0.88, d + 0.02, '#b4b9bd', { mat: 16 }); g.box(ex - 0.23, 0.26, d + 0.02, ex + 0.23, 0.62, d + 0.026, '#1b1c1f', { mat: 16 }); g.box(ex - 0.24, 0.69, d + 0.02, ex + 0.24, 0.705, d + 0.06, '#d5d8da', { mat: 16 }); }
      }
      if (o.tarja != null) {
        var tx = o.tarja;
        g.box(tx - 0.27, 0.9, 0.1, tx + 0.27, 0.906, 0.5, COL.steel, { mat: 16 }); g.box(tx - 0.22, 0.86, 0.14, tx + 0.22, 0.903, 0.46, '#777c80');
        g.cyl(tx, 0.07, 0.9, 1.16, 0.014, 0.014, COL.steel, { seg: 8 }); g.box(tx - 0.012, 1.14, 0.07, tx + 0.012, 1.164, 0.24, COL.steel);
      }
      (o.altos || []).forEach(function (a) {                                                   // gabinetes altos [desde, hasta]
        g.box(a[0], 1.5, 0, a[1], 2.1, 0.33, o.colorAltos || o.color || COL.white, { mat: o.colorAltos ? 0 : (o.mat || 0) });
        var m = Math.max(1, Math.round((a[1] - a[0]) / 0.45)), k;
        for (k = 0; k <= m; k++) { var xx = a[0] + (a[1] - a[0]) * k / m; g.box(xx - 0.003, 1.52, 0.33, xx + 0.003, 2.08, 0.334, '#c4c4bf'); }
        for (k = 0; k < m; k++) { var xm = a[0] + (a[1] - a[0]) * (k + 0.5) / m; g.box(xm - 0.04, 1.56, 0.334, xm + 0.04, 1.575, 0.355, COL.steel); }
      });
    },
    wc: function (g, gt, o) { // tanque contra el muro en z=0
      var W = '#f7f7f5';
      g.foot(-0.2, 0, 0.2, 0.7);
      g.rbox(-0.2, 0.42, 0.01, 0.2, 0.8, 0.19, W, { e: 0.12, nu: 16, nv: 6 });                                  // tanque
      g.rbox(-0.21, 0.79, 0.0, 0.21, 0.83, 0.2, W, { e: 0.1, nu: 16, nv: 4 });                                  // tapa del tanque
      g.cyl(0.0, 0.33, 0.0, 0.3, 0.11, 0.14, W, { seg: 20 });                                                  // pie
      g.rbox(-0.18, 0.22, 0.18, 0.18, 0.4, 0.68, W, { e: 0.55, nu: 20, nv: 8 });                               // taza
      g.rbox(-0.185, 0.395, 0.19, 0.185, 0.418, 0.685, '#ffffff', { e: 0.5, nu: 20, nv: 4 });                   // asiento
      g.rbox(-0.18, 0.42, 0.2, 0.18, 0.44, 0.67, '#fbfbfa', { e: 0.5, nu: 20, nv: 4 });                         // tapa
      g.box(-0.035, 0.8, 0.07, 0.035, 0.84, 0.13, COL.steel, { mat: 16 });
    },
    lavabo: function (g, gt, o) {
      g.foot(-0.22, 0, 0.22, 0.42);
      g.cyl(0, 0.2, 0, 0.72, 0.07, 0.09, '#f4f4f1', { seg: 12 });
      g.rbox(-0.24, 0.68, 0.0, 0.24, 0.86, 0.44, '#f7f7f4', { e: 0.6 });
      g.rbox(-0.17, 0.83, 0.08, 0.17, 0.866, 0.38, '#dfe3e3', { e: 0.8, nv: 4 });
      g.cyl(0, 0.05, 0.86, 0.98, 0.012, 0.012, COL.steel, { seg: 8 }); g.box(-0.01, 0.96, 0.05, 0.01, 0.98, 0.16, COL.steel);
      g.box(-0.26, 1.13, 0.0, 0.26, 1.77, 0.01, '#e9e9e6'); g.luna(-0.24, 1.15, 0.24, 1.75, 0.012);   // espejo
    },
    regadera: function (g, gt, o) { // esquina: charola w x d, cancel de vidrio en el frente
      var w = o.w || 0.9, d = o.d || 1.2;
      g.box(0, 0, 0, w, 0.03, d, '#d9d7d0');
      gt.box(w - 0.012, 0.03, 0, w, 1.95, d * 0.62, COL.glass, { a: 0.2 });
      g.box(w - 0.02, 0.03, d * 0.62 - 0.02, w + 0.005, 1.95, d * 0.62, COL.steel);
      g.box(w - 0.02, 1.93, 0, w + 0.005, 1.96, d * 0.62, COL.steel);
      g.cyl(0.07, d / 2, 1.95, 2.0, 0.012, 0.012, COL.steel, { seg: 6 }); g.box(0.06, 1.98, d / 2 - 0.01, 0.28, 2.0, d / 2 + 0.01, COL.steel);
      g.cyl(0.28, d / 2, 1.93, 1.98, 0.09, 0.03, COL.steel, { seg: 12 });
    },
    // clóset abierto como el de las fotos: torre de repisas blanca, entrepaño y tubos. Espalda en z=0.
    closet: function (g, gt, o) {
      var w = o.w || 1.5, hw = w / 2, d = 0.45, t = 0.2, i;
      g.foot(-t, 0, t, d);
      g.box(-t, 0, 0, -t + 0.018, 1.95, d, COL.white); g.box(t - 0.018, 0, 0, t, 1.95, d, COL.white);
      for (i = 0; i < 5; i++) g.box(-t, 0.06 + i * 0.44, 0, t, 0.078 + i * 0.44, d, COL.white);
      g.box(-hw, 1.93, 0, hw, 1.95, d, COL.white);
      g.box(-hw, 1.62, 0.21, -t, 1.645, 0.235, COL.steel); g.box(t, 1.62, 0.21, hw, 1.645, 0.235, COL.steel);
      g.box(t, 0.9, 0.21, hw, 0.925, 0.235, COL.steel);
      if (o.ropa !== false) {
        ['#6f7f8f', '#c9b79c', '#8a5f4a', '#dcdcd6', '#56626e'].forEach(function (c, k) { g.rbox(-hw + 0.12 + k * 0.1, 1.0, 0.06, -hw + 0.19 + k * 0.1, 1.6, 0.38, c, { mat: 7, e: 0.4, nu: 8, nv: 4 }); });
        g.rbox(-t + 0.04, 0.52, 0.06, t - 0.04, 0.68, 0.38, '#d8cdb9', { mat: 7, e: 0.3, nu: 10, nv: 4 });
        g.rbox(-t + 0.04, 0.96, 0.06, t - 0.04, 1.1, 0.38, '#8fa3b3', { mat: 7, e: 0.3, nu: 10, nv: 4 });
      }
    },
    arbol: function (g, gt, o) {   // árbol de banqueta: tronco que se abre en ramas y copa hecha de varios racimos de hojas; o.maceta = jardinera redonda
      var h = o.h || 3.2, R = o.r || 1.3, k, j, rnd = function (n) { var x = Math.sin(n * 12.9898 + (o.seed || 3) * 78.233) * 43758.5453; return x - Math.floor(x); };
      var y0 = 0, tc = o.tronco || '#7d7367';
      if (o.maceta) { g.cyl(0, 0, 0, 0.45, 0.5, 0.5, o.maceta, { seg: 24 }); g.cyl(0, 0, 0.4, 0.46, 0.46, 0.46, '#4a3a2a', { seg: 20 }); y0 = 0.45; }
      g.foot(-0.2, -0.2, 0.2, 0.2);
      var yf = y0 + h * 0.42, cy = h * 0.74;                                   // donde se abre el tronco y centro de la copa
      g.cyl(0, 0, y0, yf + 0.05, 0.12, 0.085, tc, { seg: 12 });
      var greens = o.hojas || ['#46653a', '#527243', '#5d7d48', '#3d5a33', '#68864f', '#4c6b3c'];
      var nc = o.racimos || 6, per = o.n ? Math.round(o.n / nc) : 150;
      for (k = 0; k < nc; k++) {
        var a = k * 2.399 + rnd(k) * 0.7, rr = R * (0.42 + 0.22 * rnd(k + 11)), up = (rnd(k + 5) - 0.35) * 0.7;
        var cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, ccy = cy + up * R * 0.6 + (k === 0 ? R * 0.25 : 0), rc = R * (0.5 + 0.16 * rnd(k + 21));
        if (k === 0) { cx *= 0.2; cz *= 0.2; }
        g.cyl(cx * 0.55, cz * 0.55, yf, ccy - rc * 0.35, 0.06, 0.03, tc, { seg: 6 });          // rama hacia el racimo
        g.beam([0, yf, 0], [cx * 0.55, yf + 0.02, cz * 0.55], 0.07, 0.07, tc);
        g.rbox(cx - rc * 0.56, ccy - rc * 0.42, cz - rc * 0.56, cx + rc * 0.56, ccy + rc * 0.45, cz + rc * 0.56, o.copa || '#2f4a28', { e: 1, nu: 12, nv: 8 });
        for (j = 0; j < per; j++) {
          var q = k * 997 + j * 3, u = rnd(q + 1) * 6.283, v = Math.acos(2 * rnd(q + 2) - 1), r2 = rc * (0.8 + 0.25 * rnd(q + 3));
          var dx = Math.sin(v) * Math.cos(u), dy = Math.cos(v), dz = Math.sin(v) * Math.sin(u);
          if (dy < -0.55 && rnd(q + 4) < 0.6) continue;                        // menos hojas por debajo del racimo
          var lift = dy > 0.3 ? 2 : dy > -0.2 ? 0 : 3;                          // arriba hojas más claras, abajo más oscuras
          var col = greens[(j + k + lift) % greens.length];
          g.leaf([cx + dx * r2, ccy + dy * r2 * 0.78, cz + dz * r2], [dx * 0.7 + (rnd(q) - 0.5) * 0.8, 0.3 + dy * 0.8, dz * 0.7 + (rnd(q + 7) - 0.5) * 0.8], 0.26, 0.15, col, { droop: 0.3 });
        }
      }
    },
    planta: function (g, gt, o) {   // maceta de cerámica y follaje de hojas
      var h = o.h || 1.2, k, rnd = function (n) { var x = Math.sin(n * 12.9898 + (o.seed || 1) * 78.233) * 43758.5453; return x - Math.floor(x); };
      g.foot(-0.17, -0.17, 0.17, 0.17);
      g.cyl(0, 0, 0, 0.36, 0.12, 0.17, o.maceta || '#d9d3c8', { seg: 20 }); g.cyl(0, 0, 0.36, 0.38, 0.172, 0.172, o.maceta || '#d9d3c8', { seg: 20 });
      g.cyl(0, 0, 0.3, 0.37, 0.155, 0.155, '#3e3226', { seg: 16 });
      var stems = Math.max(4, Math.round(h * 5)), greens = ['#4f7d43', '#5f8f4e', '#6c9a55', '#44703c'];
      for (k = 0; k < stems; k++) {
        var a = k * 2.4 + rnd(k) * 0.8, top = h * (0.55 + 0.45 * rnd(k + 9)), sx = Math.cos(a) * 0.05, sz = Math.sin(a) * 0.05;
        g.cyl(sx, sz, 0.34, top, 0.008, 0.005, '#5d4c33', { seg: 5, cap: false });
        var nl = 4 + Math.round(rnd(k + 3) * 3), j;
        for (j = 0; j < nl; j++) {
          var b = a + j * 2.1 + rnd(k * 7 + j), y = top - j * 0.085 * h, len = 0.2 + 0.12 * rnd(k + j * 5), out = 0.6 + 0.3 * rnd(j + k);
          g.leaf([sx, y, sz], [Math.cos(b) * out, 0.55 + 0.4 * rnd(j * 3 + k), Math.sin(b) * out], len * Math.min(1.3, h), 0.13 * Math.min(1.3, h), greens[(k + j) % 4], { droop: 0.35 });
        }
      }
    },
    plafon: function (g, gt, o) { var y = o.y || 2.5; g.cyl(0, 0, y - 0.05, y - 0.045, 0.17, 0.17, '#fffaf0', { seg: 18, mat: 10 }); g.cyl(0, 0, y - 0.05, y, 0.17, 0.19, '#e4e2dc', { seg: 18, cap: false, mat: 10 }); },
    lavadero: function (g, gt, o) {
      g.foot(-0.4, 0, 0.4, 0.6);
      g.box(-0.4, 0, 0.04, -0.3, 0.6, 0.56, '#bdb8ad'); g.box(0.3, 0, 0.04, 0.4, 0.6, 0.56, '#bdb8ad');
      g.box(-0.42, 0.6, 0, 0.42, 0.86, 0.6, '#cfcac0', { mat: 3 }); g.box(-0.36, 0.84, 0.06, 0.0, 0.865, 0.54, '#8f8c85');
    },
    // escalera recta: arranca en z=0 y sube hacia +z. o = {w, n, alto, huella}
    escalera: function (g, gt, o) {
      var w = o.w || 0.9, n = o.n || 14, H = o.alto || 2.7, run = o.huella || 0.26, r = H / n, i, c = o.color || '#d9c8ae', y0 = o.y0 || 0;
      g.foot(-w / 2, 0, w / 2, n * run);
      for (i = 0; i < n; i++) {
        g.box(-w / 2, o.abierta ? Math.max(0, y0 + (i + 1) * r - 0.24) : y0 ? y0 + i * r - 0.12 : 0, i * run, w / 2, y0 + (i + 1) * r - 0.03, (i + 1) * run, '#ecebe6', { mat: 4 });
        g.box(-w / 2, y0 + (i + 1) * r - 0.03, i * run - 0.015, w / 2, y0 + (i + 1) * r, (i + 1) * run, c, { mat: o.mat == null ? 6 : o.mat });
      }
      if (o.barandal) {   // barandal: un poste por peldaño y pasamanos inclinado que los une arriba
        var bx = o.barandal > 0 ? w / 2 - 0.035 : -w / 2 + 0.035, bc = o.colorBarandal || COL.dark, ry = function (z) { return y0 + (z / run + 0.5) * r + 0.9; };
        for (i = 0; i < n; i++) { var pz = (i + 0.5) * run; g.box(bx - 0.011, y0 + (i + 1) * r, pz - 0.011, bx + 0.011, ry(pz), pz + 0.011, bc, { mat: 16 }); }
        g.beam([bx, ry(0.5 * run) + 0.02, 0.5 * run - 0.04], [bx, ry((n - 0.5) * run) + 0.02, (n - 0.5) * run + 0.04], 0.045, 0.04, bc, { mat: 16 });
      }
    },
    // hueco de escalera visto en la planta alta: peldaños que bajan y barandal. o = {w, l}
    hueco: function (g, gt, o) {
      var w = o.w || 0.9, l = o.l || 2.6, n = 9, i;
      g.box(-w / 2, 0.002, 0, w / 2, 0.006, l, '#4b4741');
      for (i = 0; i < n; i++) { var k = 1 - i / n; g.box(-w / 2 + 0.02, 0.006, l * i / n + 0.02, w / 2 - 0.02, 0.01, l * (i + 1) / n - 0.02, o.color || '#d9c8ae', { mat: 6 }); g.box(-w / 2 + 0.02, 0.01, l * i / n + 0.02, w / 2 - 0.02, 0.012, l * (i + 1) / n - 0.02 - 0.2 * k, '#3b3833', { a: 1 }); }
      (o.lados || [1]).forEach(function (sd) { var x = sd * (w / 2 + 0.02); g.box(x - 0.02, 0.9, 0, x + 0.02, 0.94, l, COL.dark); for (i = 0; i <= 8; i++) g.box(x - 0.012, 0, l * i / 8 - 0.012, x + 0.012, 0.9, l * i / 8 + 0.012, COL.dark); });
    },
    // pantalla en el muro con mueble bajo. Espalda en z=0.
    tv: function (g, gt, o) {   // pantalla delgada en el muro y mueble bajo flotante. Espalda en z=0.
      var w = o.w || 1.6, c = o.color || COL.white, k;
      g.foot(-w / 2, 0, w / 2, 0.4);
      g.box(-w / 2, 0.2, 0, w / 2, 0.55, 0.4, c, { mat: o.color && o.color !== COL.white ? 6 : 0 });
      for (k = 1; k < 3; k++) { var xs = -w / 2 + w * k / 3; g.box(xs - 0.003, 0.22, 0.4, xs + 0.003, 0.53, 0.404, '#b9b4ab'); }
      g.box(-0.56, 1.06, 0.02, 0.56, 1.7, 0.045, '#101113', { mat: 16 }); g.box(-0.55, 1.07, 0.045, 0.55, 1.69, 0.047, '#1b1f25', { mat: 16 });
      g.rbox(-w / 2 + 0.15, 0.55, 0.12, -w / 2 + 0.3, 0.75, 0.27, '#cfc8bb', { e: 0.8 });                      // jarrón
      g.rbox(w / 2 - 0.45, 0.55, 0.1, w / 2 - 0.15, 0.6, 0.3, '#3a4650', { e: 0.15, nu: 10, nv: 4 });         // libros
    },
    lavadora: function (g, gt, o) {   // lavadora de carga frontal
      g.foot(-0.3, 0, 0.3, 0.62);
      g.rbox(-0.3, 0, 0, 0.3, 0.86, 0.6, '#f2f2ef', { e: 0.08, nu: 16, nv: 6 });
      g.box(-0.29, 0.74, 0.6, 0.29, 0.84, 0.604, '#e1e3e4');
      g.box(-0.26, 0.77, 0.604, -0.08, 0.81, 0.607, '#3d4248'); g.cyl(0.18, 0.605, 0.79, 0.792, 0.025, 0.025, '#9aa0a6', { seg: 12 });
      var cx = 0, cy = 0.42, R = 0.19, k, segs = 24;
      for (k = 0; k < segs; k++) {   // aro y cristal de la puerta, dibujados como gajos
        var a0 = 2 * Math.PI * k / segs, a1 = 2 * Math.PI * (k + 1) / segs, N = g.XN([0, 0, 1]), C = hex('#c9ccce'), G = hex('#3b4752');
        var P = function (a, r, z) { return g.X([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]); };
        g.tri(P(a0, R, 0.61), P(a1, R, 0.61), P(a1, R * 0.78, 0.615), N, N, N, C, 1, 16); g.tri(P(a0, R, 0.61), P(a1, R * 0.78, 0.615), P(a0, R * 0.78, 0.615), N, N, N, C, 1, 16);
        g.tri(g.X([cx, cy, 0.612]), P(a0, R * 0.78, 0.612), P(a1, R * 0.78, 0.612), N, N, N, G, 1, 16);
      }
    },
    pergola: function (g, gt, o) {
      var w = o.w || 3, d = o.d || 3.5, h = o.alto || 2.4;
      [[-w / 2 + 0.06, 0.06], [w / 2 - 0.06, 0.06]].forEach(function (p) { g.box(p[0] - 0.05, 0, p[1] - 0.05, p[0] + 0.05, h, p[1] + 0.05, o.poste || '#5a4636'); });
      if (o.slats) { // pérgola de duelas: deja pasar el sol en franjas
        g.box(-w / 2, h, 0, -w / 2 + 0.1, h + 0.16, d, o.color || '#2b2b2b', { mat: 11 }); g.box(w / 2 - 0.1, h, 0, w / 2, h + 0.16, d, o.color || '#2b2b2b', { mat: 11 });
        for (var zs = 0.04; zs < d; zs += o.slats) g.box(-w / 2, h + 0.08, zs, w / 2, h + 0.16, zs + 0.05, o.color || '#2b2b2b', { mat: 11 });
      } else g.box(-w / 2, h, 0, w / 2, h + 0.12, d, o.color || '#b5563c', { mat: 11 });
    },
    // clóset de madera de piso a techo: puertas corredizas, repisas y cajonera. Espalda en z=0. o = {w, color}
    closetM: function (g, gt, o) {
      var w = o.w || 2.2, hw = w / 2, d = 0.58, c = o.color || '#5a2a22', c2 = '#4a221c', i, x1 = hw - 0.75;
      g.foot(-hw, 0, hw, d);
      g.box(-hw, 0, 0, x1, 2.05, d, c, { mat: 6 });                                              // puertas corredizas
      g.box((-hw + x1) / 2 - 0.004, 0.05, d, (-hw + x1) / 2 + 0.004, 2.0, d + 0.004, c2);
      g.box(-hw, 2.05, 0, hw, 2.4, d, c, { mat: 6 }); g.box(-hw, 2.04, d, hw, 2.06, d + 0.004, c2); // maletero
      g.box(x1, 0, 0, hw, 0.95, d, c, { mat: 6 });                                               // cajonera
      for (i = 0; i < 4; i++) { g.box(x1 + 0.02, 0.04 + i * 0.23, d, hw - 0.02, 0.045 + i * 0.23, d + 0.004, c2); g.box((x1 + hw) / 2 - 0.12, 0.15 + i * 0.23, d, (x1 + hw) / 2 + 0.12, 0.165 + i * 0.23, d + 0.03, COL.steel); }
      g.box(x1, 0.95, 0, x1 + 0.02, 2.05, d, c, { mat: 6 }); g.box(hw - 0.02, 0.95, 0, hw, 2.05, d, c, { mat: 6 });
      g.box(x1, 0.95, 0, hw, 2.05, 0.02, c, { mat: 6 }); g.box(x1, 1.5, 0, hw, 1.52, d, c, { mat: 6 }); // nicho con repisa
    },
    // tocador con dos lavabos y espejos. Espalda en z=0. o = {w, color}
    tocador: function (g, gt, o) {
      var w = o.w || 1.6, hw = w / 2, c = o.color || '#4a1f1c';
      g.foot(-hw, 0, hw, 0.52);
      g.box(-hw, 0.12, 0, hw, 0.78, 0.5, c, { mat: 6 }); g.box(-hw, 0.78, 0, hw, 0.84, 0.54, '#d9d5cc');
      [-1, 1].forEach(function (s) {
        var x = s * w * 0.25;
        g.rbox(x - 0.22, 0.84, 0.1, x + 0.22, 0.97, 0.46, '#fafaf8', { e: 0.7, nv: 4 }); g.rbox(x - 0.16, 0.93, 0.15, x + 0.16, 0.975, 0.41, '#dfe3e3', { e: 0.8, nv: 4 });
        g.cyl(x, 0.06, 0.84, 1.08, 0.014, 0.014, COL.steel, { seg: 8 }); g.box(x - 0.01, 1.06, 0.06, x + 0.01, 1.08, 0.18, COL.steel);
        g.box(x - 0.2, 1.2, 0, x + 0.2, 1.85, 0.012, '#aebabd'); g.luna(x - 0.198, 1.202, x + 0.198, 1.848, 0.0135);
        g.box(x - 0.004, 0.16, 0.5, x + 0.004, 0.74, 0.504, '#2f1412');
      });
    },
    // vestidor abierto de melamina clara, como en las fotos: torre de repisas, tubo para colgar y cajonera. Espalda en z=0. o = {w, color, alto}
    vestidor: function (g, gt, o) {
      var w = o.w || 2.2, hw = w / 2, d = 0.5, c = o.color || '#d9c6a5', bk = '#f1efe9', t = 0.025, H = o.alto || 2.3, i, y, W6 = { mat: 6 }, ST = { mat: 16 };
      var xa = -hw + Math.min(0.55, w * 0.28), xb = hw - Math.min(0.8, w * 0.36);
      g.foot(-hw, 0, hw, d);
      g.box(-hw, 0, 0, hw, H, 0.012, bk);
      [-hw, xa - t / 2, xb - t / 2, hw - t].forEach(function (x) { g.box(x, 0, 0.012, x + t, H, d, c, W6); });
      g.box(-hw, H - t, 0.012, hw, H, d, c, W6); g.box(-hw, 0, 0.012, hw, 0.08, d - 0.03, c, W6);
      for (y = 0.4; y < H - 0.2; y += 0.32) g.box(-hw + t, y, 0.012, xa - t / 2, y + t, d, c, W6);
      g.box(xa + t / 2, H - 0.42, 0.012, xb - t / 2, H - 0.42 + t, d, c, W6);
      g.box(xa + t / 2, H - 0.53, 0.24, xb - t / 2, H - 0.505, 0.265, COL.steel, ST);
      if (xb - xa > 0.5) g.box(xa + t / 2, 1.02, 0.24, xb - t / 2, 1.045, 0.265, COL.steel, ST);
      for (i = 0; i < 4; i++) {
        y = 0.08 + i * 0.23;
        g.box(xb + t / 2, y + 0.008, 0.02, hw - t, y + 0.222, d + 0.012, c, W6);
        g.box((xb + hw) / 2 - 0.16, y + 0.108, d + 0.012, (xb + hw) / 2 + 0.16, y + 0.122, d + 0.04, COL.steel, ST);
      }
      g.box(xb + t / 2, 1.0, 0.012, hw - t, 1.0 + t, d, c, W6);
      for (y = 1.45; y < H - 0.2; y += 0.42) g.box(xb + t / 2, y, 0.012, hw - t, y + t, d, c, W6);
    },
    // tocador flotante con ovalín de sobreponer, cubierta de mármol y espejo. Espalda en z=0. o = {w, color, cubierta, n}
    tocadorF: function (g, gt, o) {
      var w = o.w || 1.0, hw = w / 2, c = o.color || '#d9c6a5', top = o.cubierta || '#d8d1c1', n = o.n || 1, k, m = Math.max(2, Math.round(w / 0.45)), ST = { mat: 16 };
      g.foot(-hw, 0, hw, 0.5);
      g.box(-hw + 0.02, 0.36, 0, hw - 0.02, 0.8, 0.46, c, { mat: 6 });
      g.box(-hw, 0.8, 0, hw, 0.86, 0.5, top, { mat: 8 }); g.box(-hw, 0.86, 0, hw, 0.95, 0.02, top, { mat: 8 });
      for (k = 1; k < m; k++) { var xs = -hw + w * k / m; g.box(xs - 0.003, 0.38, 0.46, xs + 0.003, 0.78, 0.464, '#a8946f'); }
      for (k = 0; k < m; k++) { var xh = -hw + w * (k + 0.5) / m; g.box(xh - 0.008, 0.5, 0.464, xh + 0.008, 0.68, 0.49, COL.steel, ST); }
      for (k = 0; k < n; k++) {
        var x = -hw + w * (k + 0.5) / n;
        g.rbox(x - 0.24, 0.86, 0.1, x + 0.24, 0.99, 0.44, '#f5f3ee', { e: 0.25, nv: 4 }); g.rbox(x - 0.2, 0.965, 0.14, x + 0.2, 0.994, 0.4, '#dcdfde', { e: 0.3, nv: 4 });
        g.cyl(x, 0.06, 0.86, 1.14, 0.014, 0.014, COL.steel, { seg: 8, mat: 16 }); g.box(x - 0.012, 1.12, 0.06, x + 0.012, 1.144, 0.2, COL.steel, ST);
      }
      g.box(-hw + 0.05, 1.2, 0, hw - 0.05, 1.95, 0.014, '#aebabd'); g.luna(-hw + 0.053, 1.203, hw - 0.053, 1.947, 0.0155);
    },
    boiler: function (g, gt, o) { g.cyl(0, 0.2, 0.9, 1.75, 0.19, 0.19, '#f1f1ee', { seg: 16 }); g.cyl(0, 0.2, 1.75, 1.8, 0.19, 0.05, '#dddcd6', { seg: 16 }); },
    tinaco: function (g, gt, o) { // tinaco en la azotea; o.y0 = altura de la azotea, o.r = radio, o.h = alto
      var y = o.y0 || 2.7, r = o.r || 0.45, h = o.h || 0.75, c = o.color || '#202020', S = { seg: 24, mat: o.mat == null ? 11 : o.mat };   // se oculta al quitar el techo
      g.cyl(0, 0, y, y + 0.06, r * 0.92, r * 0.92, '#8a8780', { seg: 24, mat: S.mat });
      g.cyl(0, 0, y + 0.06, y + h, r, r, c, S);
      g.cyl(0, 0, y + h, y + h + r * 0.35, r, r * 0.72, c, S);
      g.cyl(0, 0, y + h + r * 0.35, y + h + r * 0.55, r * 0.72, r * 0.28, c, S);
      g.cyl(0, 0, y + h + r * 0.55, y + h + r * 0.62, r * 0.28, r * 0.28, c, S);
    }
  };

  /* ---------- muebles modelados (recorrido/muebles/m/<nombre>.bin, hechos con tools/blender/) ----------
     Sólo los usan las casas con plan.hq, y cada casa baja nada más los que usa. Si no llegan se usan los muebles de LIB.
     Los de foto (Amazon Berkeley Objects, CC BY 4.0) traen textura y relieve; los demás traen oclusión ambiental horneada por vértice; los colores con nombre (main, sec, cab…) los pone cada casa. */
  var VECV = 3, LUZV = 5, SKYI = null, skyQ = [], KITV = 10, KIT = null, KBASE = '';
  // lista de modelos: [caja: mínimos y máximos, KB, lado de su textura]; la escribe tools/blender/partir.py
  var IDX = {"sofa2":[-0.8,-0.0,-0.45,0.8,0.885,0.45,64],"sofa3":[-1.05,-0.0,-0.45,1.05,0.885,0.45,83],"cama":[-0.813,0.0,-1.049,0.846,1.17,1.091,194],"cama1":[-0.585,-0.0,-1.05,0.613,1.17,1.052,156],"almohada":[-0.3,0.481,-0.19,0.3,0.922,0.385,18],"almohada1":[-0.348,0.481,-0.19,0.348,0.922,0.385,18],"cojinCama":[-0.208,0.568,-0.12,0.208,0.834,0.12,23],"buro":[-0.22,0.0,-0.2,0.22,0.92,0.23,26],"mesa":[-0.8,0.0,-0.45,0.8,0.762,0.45,8],"mesaDeco":[-0.15,0.762,-0.15,0.15,0.862,0.15,21],"silla":[-0.215,0.0,-0.263,0.215,0.979,0.225,17],"mesaCentro":[-0.475,0.0,-0.275,0.475,0.41,0.275,8],"mcDeco":[-0.25,0.41,-0.12,0.32,0.524,0.14,11],"tvMueble":[-0.8,0.2,0.0,0.8,0.8,0.404,10],"tvPantalla":[-0.56,1.06,0.02,0.56,1.7,0.052,3],"wc":[-0.2,0.0,0.0,0.2,0.845,0.675,29],"lavabo":[-0.26,0.0,0.0,0.26,1.77,0.45,20],"maceta":[-0.184,-0.0,-0.184,0.184,0.395,0.184,16],"plantaFicus":[-0.358,0.338,-0.26,0.303,1.183,0.314,45],"plantaPalma":[-0.48,0.338,-0.531,0.48,1.211,0.451,101],"plantaSans":[-0.181,0.34,-0.247,0.2,1.301,0.243,11],"refri":[-0.34,0.03,0.0,0.34,1.806,0.725,28],"lavadora":[-0.3,0.0,0.0,0.3,0.86,0.627,15],"phSofa3":[-1.366,-0.001,-0.463,1.366,1.118,0.462,110],"phSofa2":[-0.904,0.0,-0.409,0.904,0.709,0.409,67],"phMesa":[-1.128,0.0,-0.695,1.128,0.877,0.695,36],"phSilla":[-0.219,0.0,-0.288,0.219,0.975,0.288,48],"phCentro":[-0.601,-0.0,-0.3,0.601,0.39,0.3,48],"phBuro":[-0.286,0.0,-0.214,0.286,0.7,0.214,39],"phBuro2":[-0.252,0.0,-0.254,0.252,0.616,0.254,18],"phEstufa":[-0.251,0.0,-0.324,0.251,0.861,0.324,73],"phMaceta":[-0.086,-0.002,-0.093,0.085,0.266,0.093,40],"phComoda":[-1.22,0.01,-0.26,1.22,0.68,0.26,57],"phLateral":[-0.274,-0.0,-0.224,0.274,0.551,0.224,32],"phCentro2":[-0.651,-0.002,-0.651,0.651,0.491,0.651,29],"phPlanta1":[-0.293,0.0,-0.318,0.285,1.348,0.308,208],"phPlanta2":[-0.349,-0.012,-0.33,0.349,0.842,0.329,87],"autoHatch":[-1.15,0.0,-2.585,1.15,1.773,2.585,431],"autoPickup":[-1.202,0.0,-2.944,1.202,2.047,2.944,454],"autoSedan":[-1.049,0.0,-2.319,1.049,1.483,2.319,443],"autoSuv":[-1.056,0.0,-2.258,1.056,1.689,2.258,431],"banco":[-0.257,0.0,-0.281,0.257,1.083,0.281,51,512],"buroA":[-0.23,0.0,-0.206,0.23,0.618,0.206,72,512],"buroB":[-0.3,0.0,-0.21,0.3,0.5,0.21,56,512],"buroC":[-0.251,0.0,-0.208,0.251,0.568,0.208,32,512],"camaA":[-0.862,0.0,-1.086,0.862,1.231,1.086,221,1024],"camaB":[-0.794,0.0,-1.098,0.794,1.275,1.098,183,1024],"camaC":[-0.806,0.0,-1.11,0.806,1.168,1.11,171,1024],"camaD":[-0.856,0.0,-1.19,0.856,1.457,1.19,216,1024],"camaE":[-0.856,0.0,-1.186,0.856,1.443,1.186,155,1024],"centroA":[-0.55,0.0,-0.349,0.55,0.442,0.349,70,512],"centroB":[-0.45,0.0,-0.45,0.45,0.45,0.45,59,512],"centroC":[-0.531,0.0,-0.287,0.531,0.393,0.287,49,512],"centroD":[-0.5,0.0,-0.25,0.5,0.4,0.25,45,512],"cojinA":[-0.216,0.0,-0.074,0.216,0.438,0.074,25,256],"cojinB":[-0.215,0.0,-0.068,0.215,0.436,0.068,44,256],"cojinC":[-0.215,0.0,-0.08,0.215,0.437,0.08,28,256],"comodaA":[-0.495,0.0,-0.202,0.495,0.659,0.202,85,512],"cuadroA":[-0.412,-0.412,0.0,0.412,0.412,0.013,39,512],"edredon":[-0.98,-0.413,-0.448,0.961,0.082,1.291,89],"florero":[-0.101,0.0,-0.1,0.101,0.335,0.1,17,256],"lampA":[-0.106,0.0,-0.106,0.106,0.493,0.106,36,256],"lampB":[-0.115,0.0,-0.115,0.115,0.569,0.115,26,256],"lampPie":[-0.225,0.0,-0.467,0.225,1.735,0.467,50,256],"macetaA":[-0.18,0.0,-0.18,0.18,0.48,0.18,21,256],"macetaB":[-0.162,0.0,-0.166,0.162,0.483,0.166,27,256],"manta":[-1.0,-0.297,0.505,0.958,0.077,1.033,39],"mesaA":[-0.8,0.0,-0.45,0.8,0.76,0.45,178,1024],"mesaB":[-0.82,0.0,-0.466,0.82,0.757,0.466,227,1024],"mesaC":[-0.495,0.0,-0.419,0.495,0.761,0.419,72,512],"mesaR":[-0.527,0.0,-0.526,0.527,0.786,0.526,69,512],"sillaA":[-0.263,0.0,-0.342,0.263,0.917,0.342,71,512],"sillaC":[-0.234,0.0,-0.278,0.234,0.794,0.278,43,512],"sillaD":[-0.265,0.0,-0.272,0.265,0.861,0.272,62,512],"sillonA":[-0.326,0.0,-0.401,0.326,0.775,0.401,104,512],"sillonB":[-0.391,0.0,-0.409,0.391,0.922,0.409,76,512],"sofaA":[-0.994,0.0,-0.486,0.994,0.853,0.486,207,1024],"sofaB":[-1.019,0.0,-0.49,1.019,0.912,0.49,204,1024],"sofaC":[-0.763,0.0,-0.485,0.763,0.973,0.485,272,1024],"sofaD":[-0.829,0.0,-0.499,0.829,0.906,0.499,218,1024],"sofaL":[-1.116,0.0,-0.752,1.116,0.955,0.752,249,1024],"tapeteB":[-1.219,0.0,-0.763,1.219,0.015,0.763,254,1024],"tapeteC":[-1.223,0.0,-0.769,1.223,0.036,0.769,373,1024],"tapeteD":[-1.215,0.0,-0.757,1.215,0.009,0.757,255,1024],"tvA":[-0.75,0.0,-0.254,0.75,0.769,0.254,62,512],"tvB":[-0.574,0.0,-0.195,0.574,0.711,0.195,69,512],"tvC":[-0.889,0.0,-0.203,0.889,0.609,0.203,66,512]};
  try { var cs = document.currentScript; if (cs && cs.src) KBASE = cs.src.replace(/[^\/]*$/, ''); } catch (e) {}

  /* ---------- pantalla de carga ----------
     Foto de la casa de fondo, logo de GR GROUP y una barra que avanza con lo que de verdad ya llegó
     (bytes de muebles, autos y luz horneada; cielo y texturas al terminar). Se quita cuando la primera
     planta ya se dibujó con su luz; las demás plantas se cargan después, mientras el cliente recorre. */
  var LD = null;
  function ldInit() {
    if (LD !== null) return LD;
    LD = false;
    try {
      var d = document;
      if (window.GR_NOLOAD || !d || typeof d.createElement !== 'function' || !d.body || !d.getElementById || !d.getElementById('c')) return LD;
      var M = window.TOUR_META || {}, el = d.createElement('div'), st = d.createElement('style');
      st.textContent = '#grLoad{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#181B2E;color:#fff;font-family:Jost,Arial,sans-serif;text-align:center;transition:opacity .45s ease;padding:24px}' +
        '#grLoad>img.f{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .6s ease}' +
        '#grLoad>img.f.on{opacity:1}' +
        '#grLoad::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(24,27,46,.55),rgba(24,27,46,.82))}' +
        '#grLoad>*:not(.f){position:relative;z-index:2}' +
        '#grLoad .l{width:150px;max-width:46vw;height:auto}' +
        '#grLoad p{margin:4px 0 0;font-size:17px;letter-spacing:.02em}' +
        '#grLoad small{font-size:13px;opacity:.8;max-width:320px}' +
        '#grLoad i{display:block;width:min(260px,70vw);height:6px;border-radius:3px;background:rgba(255,255,255,.22);overflow:hidden;margin-top:6px}' +
        '#grLoad b{display:block;height:100%;width:0;background:#ff6b14;border-radius:3px;transition:width .25s ease}' +
        '#grLoad span{font-size:13px;opacity:.85;font-variant-numeric:tabular-nums}' +
        '#grLoad.out{opacity:0;pointer-events:none}' +
        '#grPl{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:60;background:rgba(24,27,46,.82);color:#fff;font:14px Jost,Arial,sans-serif;padding:7px 14px;border-radius:16px;transition:opacity .3s;pointer-events:none}' +
        '#grPl.out{opacity:0}' +
        '@media (prefers-reduced-motion:reduce){#grLoad,#grLoad b,#grLoad>img.f{transition:none}}';
      el.id = 'grLoad'; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); el.setAttribute('aria-valuenow', '0');
      el.setAttribute('aria-label', 'Cargando el recorrido 3D');
      var f = d.createElement('img'), fs = ['1.jpg', '2.jpg'], fi = 0;
      f.className = 'f'; f.alt = ''; f.decoding = 'async';
      if (M.fotos) { f.onload = function () { f.className = 'f on'; }; f.onerror = function () { if (++fi < fs.length) f.src = M.fotos + fs[fi]; else f.remove(); }; f.src = M.fotos + fs[0]; el.appendChild(f); }
      var lg = d.createElement('img'); lg.className = 'l'; lg.alt = 'GR GROUP'; lg.src = KBASE + '../logo-w.png'; el.appendChild(lg);
      var t = d.createElement('p'); t.textContent = 'Preparando el recorrido 3D'; el.appendChild(t);
      if (M.name) { var n = d.createElement('small'); n.textContent = M.name; el.appendChild(n); }
      var tr = d.createElement('i'), bar = d.createElement('b'); tr.appendChild(bar); el.appendChild(tr);
      var pc = d.createElement('span'); pc.textContent = '0%'; el.appendChild(pc);
      d.head ? d.head.appendChild(st) : d.body.appendChild(st);
      d.body.appendChild(el);
      // lo que falta por llegar, con su tamaño aproximado en bytes; se corrige con el tamaño real que da el servidor
      LD = { el: el, bar: bar, pc: pc, v: 0, done: false, t0: Date.now(), it: { kit: [0, 1500e3], lmb: [0, 40e3], lmj: [0, 130e3], sky: [0, 64e3], tx0: [0, 120e3], tx1: [0, 150e3], geo: [0, 60e3] } };
    } catch (e) { LD = false; }
    return LD;
  }
  function ldSet(k, a, b) {
    if (!LD || LD.done || !LD.it[k]) return;
    var it = LD.it[k]; if (b > 0) it[1] = b; it[0] = Math.min(a, it[1]);
    var x = 0, y = 0, j; for (j in LD.it) { x += LD.it[j][0]; y += LD.it[j][1]; }
    var v = Math.max(LD.v, Math.floor(97 * x / y));   // el último 3 % es el primer cuadro dibujado
    if (v !== LD.v) { LD.v = v; LD.bar.style.width = v + '%'; LD.pc.textContent = v + '%'; LD.el.setAttribute('aria-valuenow', String(v)); }
  }
  function ldOk(k) { if (LD && LD.it[k]) ldSet(k, LD.it[k][1], 0); }
  function ldXhr(x, k) { if (!LD) return; x.onprogress = function (e) { ldSet(k, e.loaded, e.lengthComputable ? e.total : 0); }; }
  function ldHide(cb) {
    if (!LD || LD.done) { if (cb) cb(); return; }
    LD.done = true; LD.v = 100; LD.bar.style.width = '100%'; LD.pc.textContent = '100%';
    var el = LD.el;
    setTimeout(function () { el.className = 'out'; setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 500); if (cb) cb(); }, 180);
  }
  ldInit();
  function parseKit(buf) {
    var dv = new DataView(buf);
    var mg = dv.getUint32(0, true), K2 = mg === 0x324b5247, st = K2 ? 16 : 12;   // GRK2: además lleva el color de cada vértice
    if (mg !== 0x314b5247 && !K2) return null;
    var hl = dv.getUint32(4, true), vl = dv.getUint32(8, true), bytes = new Uint8Array(buf, 16, hl), s = '', i, k;
    for (i = 0; i < hl; i++) s += String.fromCharCode(bytes[i]);
    var head = JSON.parse(s), v0 = 16 + hl, i0 = v0 + vl, mats = head.mats.map(function (m) { return { k: m.k, c: m.c.charAt(0) === '#' ? hex(m.c) : null, role: m.c.charAt(0) === '#' ? null : m.c, t: m.t }; }), out = {};
    Object.keys(head.models).forEach(function (n) {
      var m = head.models[n], P = new Float32Array(m.nv * 3), N = new Float32Array(m.nv * 3), Ao = new Float32Array(m.nv), S = new Uint8Array(m.nv), I = new Uint16Array(m.ni), C = K2 ? new Float32Array(m.nv * 3) : null;
      for (k = 0; k < m.nv; k++) {
        var o = v0 + (m.v + k) * st;
        P[k * 3] = dv.getInt16(o, true) / 4096; P[k * 3 + 1] = dv.getInt16(o + 2, true) / 4096; P[k * 3 + 2] = dv.getInt16(o + 4, true) / 4096;
        N[k * 3] = dv.getInt8(o + 6) / 127; N[k * 3 + 1] = dv.getInt8(o + 7) / 127; N[k * 3 + 2] = dv.getInt8(o + 8) / 127;
        Ao[k] = 0.4 + 0.6 * Math.pow(dv.getUint8(o + 9) / 255, 0.85); S[k] = dv.getUint8(o + 10);
        if (C) { C[k * 3] = dv.getUint8(o + 11) / 255; C[k * 3 + 1] = dv.getUint8(o + 12) / 255; C[k * 3 + 2] = dv.getUint8(o + 13) / 255; }
      }
      for (k = 0; k < m.ni; k++) I[k] = dv.getUint16(i0 + (m.i + k) * 2, true);
      out[n] = { P: P, N: N, A: Ao, S: S, I: I, C: C, lo: m.lo, hi: m.hi, mats: mats };
    });
    return { mats: mats, m: out };
  }
  // GRK3: un modelo con sus fotos (color y relieve+aspereza) y coordenadas de textura; pieza 0 fija, 1 color que se puede cambiar, 2 metal
  var TXM = [{ k: -10, c: [1, 1, 1] }, { k: -10, c: null, role: 'main' }, { k: -12, c: [1, 1, 1] }];
  function parseTx(buf) {
    var dv = new DataView(buf), hl = dv.getUint32(4, true), vl = dv.getUint32(8, true), il = dv.getUint32(12, true), h = JSON.parse(String.fromCharCode.apply(null, new Uint8Array(buf, 16, hl)));
    var n = h.nv, P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n), S = new Uint8Array(n), U = new Float32Array(n * 2), I = new Uint16Array(buf.slice(16 + hl + vl, 16 + hl + vl + h.ni * 2)), k, o, i0 = 16 + hl + vl + il;
    for (k = 0; k < n; k++) {
      o = 16 + hl + k * 16;
      P[k * 3] = dv.getInt16(o, true) / 4096; P[k * 3 + 1] = dv.getInt16(o + 2, true) / 4096; P[k * 3 + 2] = dv.getInt16(o + 4, true) / 4096;
      N[k * 3] = dv.getInt8(o + 6) / 127; N[k * 3 + 1] = dv.getInt8(o + 7) / 127; N[k * 3 + 2] = dv.getInt8(o + 8) / 127;
      A[k] = 0.45 + 0.55 * dv.getUint8(o + 9) / 255; U[k * 2] = dv.getUint16(o + 10, true) / 65535; U[k * 2 + 1] = dv.getUint16(o + 12, true) / 65535; S[k] = dv.getUint8(o + 14);
    }
    return { P: P, N: N, A: A, S: S, I: I, U: U, C: null, lo: h.lo, hi: h.hi, mean: h.mean, s: h.s, mats: TXM, jpg: [new Uint8Array(buf, i0, h.j[0]), new Uint8Array(buf, i0 + h.j[0], h.j[1])] };
  }
  function jpgs(m, cb) {   // las dos fotos del modelo, listas para subir a la tarjeta de video
    if (!m.jpg) { cb(); return; }
    var J = m.jpg, n = 2; m.jpg = null; m.im = [];
    if (window.GR_JPG) { m.im = J.map(window.GR_JPG); cb(); return; }
    J.forEach(function (b, i) {
      var im = new Image(), u = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })), ok = function () { if (!im) return; m.im[i] = im; im = null; if (!--n) cb(); };
      im.onload = function () { if (im && im.decode) im.decode().then(ok, ok); else ok(); }; im.onerror = function () { m.bad = 1; ok(); }; im.src = u; setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    });
  }
  // KP: todos los modelos; los que no han llegado solo tienen su caja. KN sube con cada uno que llega, NEED anota los que pide un plano
  var KP = {}, KALL = { m: KP }, KN = 0, NEED = null, STUB = 0, KMISS = {}, KQ = {}, KB0 = {}, KB1 = {};
  Object.keys(IDX).forEach(function (n) { var q = IDX[n]; KP[n] = { lo: q.slice(0, 3), hi: q.slice(3, 6), kb: q[6], s: q[7] || 0 }; });
  function kitBytes() { var a = 0, b = 0, k; for (k in KB1) { a += KB0[k]; b += KB1[k]; } ldSet('kit', a, b); }
  function getKit(n, cb) {
    var M = KP[n]; if (!M || M.P) { cb(); return; }
    if (KQ[n]) { KQ[n].push(cb); return; }
    KQ[n] = [cb]; KB0[n] = 0; KB1[n] = M.kb * 1024;
    var fin = function (buf) {
      var m = null; try { if (buf) { m = new DataView(buf).getUint32(0, true) === 0x334b5247 ? parseTx(buf) : parseKit(buf).m[n]; } } catch (e) { m = null; }
      var end = function () { if (m && m.P && !m.bad) { KP[n] = m; KN++; } else delete KP[n]; KB0[n] = KB1[n]; kitBytes(); var q = KQ[n]; delete KQ[n]; q.forEach(function (f) { f(); }); };
      if (m) jpgs(m, end); else end();
    };
    if (window.GR_M) { fin(window.GR_M(n)); return; }
    try {
      var x = new XMLHttpRequest(); x.open('GET', KBASE + 'muebles/m/' + n + '.bin?v=' + KITV); x.responseType = 'arraybuffer';
      x.onprogress = function (e) { KB0[n] = Math.min(e.loaded, KB1[n] * 0.98); kitBytes(); };
      x.onload = function () { fin(x.status === 200 || x.status === 0 ? x.response : null); }; x.onerror = function () { fin(null); }; x.send();
    } catch (e) { fin(null); }
  }
  function getKits(L, cb) { var n = L.length; if (!n) { cb(); return; } L.forEach(function (k) { getKit(k, function () { if (!--n) cb(); }); }); }
  // muebles de la biblioteca buena si la casa la usa y sus modelos llegaron
  function libOf(plan, it, o) { return KIT && plan.hq && KITLIB[it[0]] && !o.simple && !KMISS[it[0]] ? KITLIB : LIB; }
  function needs(plan) {   // modelos que faltan por bajar para este plano
    if (!plan.hq) return [];
    var sv = KIT, N = NEED = {}; KIT = KALL;
    try { (plan.items || []).forEach(function (it) { var o = itOpts(it, plan), g = new Geo(), L = libOf(plan, it, o); if (L === LIB && it[0] !== 'barra') return; NEED.t = it[0]; g.push(it[1], it[2], it[3]); if (L[it[0]]) L[it[0]](g, new Geo(), o); }); }
    finally { KIT = sv; NEED = null; }
    delete N.t; return Object.keys(N);
  }
  function kitFor(plan, cb) { var L = needs(plan); if (L.length) getKits(L, function () { kitFor(plan, cb); }); else { KIT = KALL; cb(); } }
  function loadKit(cb) { getKits(Object.keys(KP), function () { KIT = KALL; cb(); }); }   // todos (editor)
  // estira un eje sin deformar las orillas: lo que está a menos de 'm' del borde se recorre, el centro se escala
  function slice(ref, tgt, m) {
    var R = ref / 2, T = tgt / 2;
    if (Math.abs(R - T) < 1e-4) return null;
    m = Math.min(m, R * 0.8, T * 0.8);
    var k = (T - m) / (R - m);
    return function (v) { var a = Math.abs(v); return a > R - m ? (v < 0 ? -1 : 1) * (T - (R - a)) : v * k; };
  }
  // o: {col:{papel:'#hex'}, skip:{etiqueta:1}, fx, fz (funciones de estirado), sx (escala x), dx, dz (desplazamiento)}
  Geo.prototype.kit = function (name, o) {
    var M = KIT && KIT.m[name]; if (!M) { if (NEED) KMISS[NEED.t] = 1; return; }
    if (!M.P) { if (NEED) NEED[name] = 1; STUB++; return; }
    if (NEED) return;
    o = o || {};
    var mats = M.mats, cols = [], i, j, col = o.col || {}, sx = o.sx || 1, sy = o.sy || 1, sz = o.sz || 1, py = o.py || 0, dx = o.dx || 0, dz = o.dz || 0;
    for (i = 0; i < mats.length; i++) {
      var mt = mats[i];
      if ((mt.t && o.skip && o.skip[mt.t]) || (o.only && mt.t !== o.only)) { cols.push(null); continue; }
      var c = mt.c || (M.U ? (col.main ? hex(col.main).map(function (v, q) { return Math.max(0.12, Math.min(2.4, v / Math.max(0.04, M.mean[q]))); }).map(function (v, q, K) { if (!col.veta) return v; var m = (K[0] + K[1] + K[2]) / 3; return (m + (v - m) * 0.55) * Math.min(1, 1.3 / m); }) : [1, 1, 1]) : hex(col[mt.role] || '#cccccc'));
      cols.push([c, mt.k]);
    }
    // cada vértice del modelo se calcula una sola vez y los triángulos lo comparten por índice (lote de hasta 65 535 vértices)
    var B = this.kb, bt = B[B.length - 1], nv = M.P.length / 3, map = new Int32Array(nv), t, kk;
    if (!bt || bt.n + nv > 65535) { bt = { v: [], u: [], i: [], n: 0, it: [] }; B.push(bt); }
    for (i = 0; i < nv; i++) map[i] = -1;
    var i0 = bt.i.length, n0 = bt.n, bx = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (t = 0; t + 2 < M.I.length; t += 3) {
      if (!cols[M.S[M.I[t]]] || !cols[M.S[M.I[t + 1]]] || !cols[M.S[M.I[t + 2]]]) continue;   // triángulo de una pieza omitida
      for (j = 0; j < 3; j++) {
        var k = M.I[t + j];
        if (map[k] < 0) {
          var cm = cols[M.S[k]], x = M.P[k * 3], y = M.P[k * 3 + 1], z = M.P[k * 3 + 2];
          if (o.r90) { var x9 = x; x = z; z = -x9; }
          if (o.fx) x = o.fx(x); if (o.fz) z = o.fz(z);
          var p = this.X([x * sx + dx, py + (y - py) * sy + (o.dy || 0), z * sz + dz]), n = this.XN([(o.r90 ? M.N[k * 3 + 2] : M.N[k * 3]) / sx, M.N[k * 3 + 1] / sy, (o.r90 ? -M.N[k * 3] : M.N[k * 3 + 2]) / sz]), a = M.A[k], cc = M.C ? [M.C[k * 3], M.C[k * 3 + 1], M.C[k * 3 + 2]] : cm[0];
          var nl = Math.hypot(n[0], n[1], n[2]) || 1;
          bt.v.push(p[0], p[1], p[2], n[0] / nl, n[1] / nl, n[2] / nl, cc[0] * a, cc[1] * a, cc[2] * a, 1, cm[1]);
          if (M.U) bt.u.push(M.U[k * 2], M.U[k * 2 + 1]); else bt.u.push(-1, -1);
          for (kk = 0; kk < 3; kk++) { if (p[kk] < bx[kk]) bx[kk] = p[kk]; if (p[kk] > bx[kk + 3]) bx[kk + 3] = p[kk]; }
          map[k] = bt.n++;
        }
        bt.i.push(map[k]);
      }
    }
    if (bt.i.length > i0) bt.it.push([i0, bt.i.length - i0, bx, M.U ? name : null, n0, bt.n]);
  };
  var AUTOS = ['autoSedan', 'autoHatch', 'autoSuv', 'autoPickup'];
  // [modelo, medio ancho del colchón, z de los pies, altura del colchón, z donde acaban las almohadas]
  var CAMAS = [['camaA', 0.80, 1.03, 0.63, -0.54], ['camaB', 0.75, 1.05, 0.68, -0.58], ['camaC', 0.78, 1.04, 0.44, -0.66], ['camaD', 0.81, 1.11, 0.73, -0.67], ['camaE', 0.81, 1.10, 0.65, -0.65]];
  function autoMod(o) {
    var mo = { sedan: 0, hatch: 1, suv: 2, pickup: 3 }[o.modelo], c = o.color || '#3a3f45', hsh = 0, k;
    if (mo == null) { for (k = 0; k < c.length; k++) hsh = (hsh * 31 + c.charCodeAt(k)) % 9973; mo = hsh % 4; }
    return mo;
  }
  // los autos se apoyan en lo que tienen debajo (la calle y las cocheras están unos centímetros abajo de la casa)
  function autoPiso(plan, x, z, ang, o) {
    var m = KIT && KIT.m && KIT.m[AUTOS[autoMod(o)]], h = m ? m.hi : [1, 1.5, 2.3], e = o.e || [1, 1, 1], a = (ang || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), t = 0, i, y;
    function en(px, pz, x0, z0, x1, z1) { return px >= Math.min(x0, x1) && px <= Math.max(x0, x1) && pz >= Math.min(z0, z1) && pz <= Math.max(z0, z1); }
    for (i = 0; i < 4; i++) {
      var lx = (i & 1 ? 1 : -1) * h[0] * 0.78 * e[0], lz = (i & 2 ? 1 : -1) * h[2] * 0.6 * e[2], px = x + lx * c + lz * s, pz = z - lx * s + lz * c; y = -9;
      (plan.ground || []).forEach(function (q) { if (en(px, pz, q[0], q[2], q[3], q[4])) y = Math.max(y, q[1]); });
      (plan.floors || []).forEach(function (q) { if (en(px, pz, q[0], q[1], q[2], q[3])) y = Math.max(y, 0); });
      (plan.boxes || []).forEach(function (q) { var w = Math.max(q[1], q[4]); if (w <= 0.15 && en(px, pz, q[0], q[2], q[3], q[5])) y = Math.max(y, w); });
      t += (y < -0.5 ? 0 : y) / 4;
    }
    return Math.round(t * 1000) / 1000;
  }
  var KITLIB = {
    camioneta: function (g, gt, o) {   // uno de cuatro autos; o.modelo lo fija, si no se elige por el color
      var mo = autoMod(o), c = o.color || '#3a3f45';
      if (!KIT.m[AUTOS[mo]]) { LIB.camioneta(g, gt, o); return; }
      var h = KIT.m[AUTOS[mo]].hi; g.foot(-Math.min(0.99, h[0]), 0.06 - h[2], Math.min(0.99, h[0]), h[2] - 0.06);   // los espejos no cuentan
      g.kit(AUTOS[mo], { col: { main: c } });
    },
    // Los muebles con textura (colección ABO) usan o.v como modelo; sin o.v lo decide o.auto (ver itOpts). Con o.propio se
    // dibuja el mueble sencillo de antes, con los colores tal cual.
    sofa: function (g, gt, o) {   // v: 0 a 3 sofás, 4 en L, 5 y 6 sillones individuales
      if (o.v === 4) return KITLIB.sofaL(g, gt, o);
      if (o.v > 4) return KITLIB.sillon(g, gt, o);
      var w = o.w || 2.0, two = w <= 1.85, ref = two ? 1.6 : 2.1, n = o.v != null ? ['sofaA', 'sofaB', 'sofaC', 'sofaD'][o.v % 4] : (two ? ['sofaC', 'sofaD'] : ['sofaA', 'sofaB'])[(o.auto || 0) % 2], m = KIT.m[n];
      g.foot(-w / 2, -0.45, w / 2, 0.45);
      if (m && !o.propio) { g.kit(n, { col: { main: o.color || (n === 'sofaD' ? '#3d4a63' : null) }, fx: slice(m.hi[0] - m.lo[0], w, 0.42), sz: 0.94 / (m.hi[2] - m.lo[2]) }); return; }
      g.kit(two ? 'sofa2' : 'sofa3', { col: { main: o.color || '#7f8c99', sec: o.color2 || o.color || '#93a0ad', acc: o.accent || '#d9a15e' }, fx: slice(ref, w, 0.62) });
    },
    sofaL: function (g, gt, o) {
      var m = KIT.m.sofaL, w = o.w || 2.2; g.foot(-w / 2, -0.75, w / 2, 0.75); g.kit('sofaL', { col: { main: o.color }, fx: slice(m.hi[0] - m.lo[0], w, 0.5), sx: o.esp ? -1 : 1 });
    },
    sillon: function (g, gt, o) { g.foot(-0.36, -0.38, 0.36, 0.38); g.kit(o.v % 2 ? 'sillonB' : 'sillonA', { col: { main: o.color } }); },
    banco: function (g, gt, o) { g.foot(-0.2, -0.2, 0.2, 0.2); g.kit('banco', { col: { main: o.color }, sx: 0.9, sz: 0.9 }); },
    comoda: function (g, gt, o) { var m = KIT.m.comodaA, w = o.w || 1; g.foot(-w / 2, 0, w / 2, 0.42); g.kit('comodaA', { col: { main: o.color }, fx: slice(m.hi[0] - m.lo[0], w, 0.2), dz: 0.21 }); if (o.adorno !== false) g.kit('florero', { dx: w * 0.28, dy: 0.659, dz: 0.2 }); },
    deco: function (g, gt, o) { return KITLIB[o.v === 1 ? 'cuadro' : 'lampPie'](g, gt, o); },   // v: 0 lámpara de pie, 1 cuadro
    lampPie: function (g, gt, o) { g.foot(-0.15, -0.15, 0.15, 0.15); g.kit('lampPie', {}); },
    cuadro: function (g, gt, o) { var k = (o.w || 0.8) / 0.824; g.kit('cuadroA', { sx: k, sy: k, dy: o.y || 1.55 }); },
    cama: function (g, gt, o) {
      var w = o.w || 1.4, l = o.l || 1.9, one = w < 1.15, ref = one ? 0.95 : 1.4, hl = l / 2, cb = o.cabecera || '#8c7b68';
      g.foot(-w / 2 - 0.06, -hl - 0.08, w / 2 + 0.06, hl + 0.04);
      var n = CAMAS[(o.v != null ? o.v : o.auto || 0) % 5], m = KIT.m[n[0]];
      if (m && !o.propio) {   // cama con su colchón y almohadas; el edredón y la manta caen sobre el colchón de cada modelo
        var S = slice(m.hi[0] - m.lo[0], w + 0.12, 0.34) || function (v) { return v; }, L = l + 0.12, kz = L / (m.hi[2] - m.lo[2]);
        var q = { fx: S, sz: kz, dz: -0.02 }, ks = n[1] / 0.81, kf = n[2] / 1.1;
        g.kit(n[0], q);
        // la tela que cuelga libra la base: se abre lo que la base sobresale del colchón
        var ox = Math.max(0, m.hi[0] - n[1]), oz = Math.max(0, m.hi[2] - n[2]) + 0.012, sm = function (v, a, b) { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
        var tela = { fx: function (v) { var a = Math.abs(v); return (v < 0 ? -1 : 1) * (S(a * ks + ox * sm(a, 0.7, 0.86)) + 0.006 * sm(a, 0.7, 0.86)); }, fz: function (v) { return v * kf + oz * sm(v, 0.95, 1.14); }, sz: kz, dz: -0.02, dy: n[3] };
        tela.col = { main: o.color || '#e9e4da', sec: '#fbfaf7' }; g.kit('edredon', tela);
        if (o.manta !== false) { tela.col = { main: o.manta || '#a08a72' }; g.kit('manta', tela); }
        if (!one) g.kit(['cojinA', 'cojinB', 'cojinC'][(o.auto || 0) % 3], { col: { main: o.cojin || (o.manta === false ? null : o.manta) }, dy: n[3] + 0.02, dz: (n[4] + 0.1) * kz });
        return;
      }
      var fz = slice(1.9, l, 0.7);
      g.kit(one ? 'cama1' : 'cama', { col: { main: o.color || '#e7e1d4', cab: cb, base: o.base || cb, manta: o.manta || '#b9703f' }, skip: o.manta === false ? { manta: 1 } : null, fx: slice(ref, w, 0.3), fz: fz });
      var xs = w > 1.2 ? [-w / 4, w / 4] : [0], pw = w > 1.2 ? w / 2 - 0.08 : w - 0.22;
      xs.forEach(function (x) { g.kit(pw > 0.66 ? 'almohada1' : 'almohada', { sx: pw / (pw > 0.66 ? 0.72 : 0.62), dx: x, dz: -hl + 0.24 }); });
      g.kit('cojinCama', { col: { cojin: o.cojin || o.manta || '#b9703f' }, dz: -hl + 0.5 });
    },
    buro: function (g, gt, o) {   // v: 0 a 2 burós, 3 cómoda
      if (o.v === 3) return KITLIB.comoda(g, gt, o);
      g.foot(-0.22, -0.2, 0.22, 0.2);
      var h = o.v != null ? o.v : o.auto || 0, n = ['buroA', 'buroC', 'buroB'][h % 3], m = KIT.m[n];
      if (m && !o.propio) {
        var s = Math.min(0.46 / (m.hi[0] - m.lo[0]), 0.42 / (m.hi[2] - m.lo[2]), 1), top = Math.min(0.56, m.hi[1]);
        g.kit(n, { sx: s, sz: s, sy: top / m.hi[1] });
        if (o.lampara !== false) g.kit(h % 2 ? 'lampB' : 'lampA', { dy: top - 0.002, dz: -0.03 });
        return;
      }
      g.kit('buro', { skip: o.lampara === false ? { lamp: 1 } : null });
    },
    mesa: function (g, gt, o) {
      var w = o.w || 0.9, d = o.d || 0.9, hw = w / 2, b, cw = o.color || '#9b6f48', L = Math.max(w, d), C = Math.min(w, d), r9 = d > w + 0.01, h = o.v != null ? o.v : L - C < 0.12 && L <= 1.3 ? 3 : L < 1.15 ? 2 : (o.auto || 0) % 2;
      var n = ['mesaA', 'mesaB', 'mesaC', 'mesaR'][h % 4], m = KIT.m[n];
      g.foot(-hw, -d / 2, hw, d / 2);
      if (m && !o.propio) {   // a la medida del plano: se estira el centro, no las patas ni las orillas
        var a = m.hi[0] - m.lo[0], c = m.hi[2] - m.lo[2], q = { col: { main: madera(o.color), veta: 1 }, sy: 0.76 / m.hi[1] };
        if (n === 'mesaR') { q.sx = w / a; q.sz = d / c; }
        else { q.r90 = r9; q.fx = slice(r9 ? c : a, w, 0.16); q.fz = slice(r9 ? a : c, d, 0.16); }
        g.kit(n, q);
        if (L >= 1.3) { g.kit('florero', { dy: 0.758, dx: r9 ? 0 : -L * 0.1, dz: r9 ? -L * 0.1 : 0 }); g.kit('mesaDeco', { dx: r9 ? 0 : L * 0.16, dz: r9 ? L * 0.16 : 0 }); }
        else if (L >= 0.8) g.kit('florero', { dy: 0.758, sx: 0.9, sy: 0.9, sz: 0.9 });
        return;
      }
      g.kit('mesa', { col: { main: cw }, fx: slice(1.6, w, 0.14), fz: slice(0.9, d, 0.14) });
      g.kit('mesaDeco', {});
      if (hw > 0.6) { var vx = hw * 0.55; g.cyl(vx, 0, 0.76, 0.98, 0.04, 0.05, '#cfc7b8', { seg: 16 }); g.cyl(vx, 0, 0.98, 1.0, 0.05, 0.03, '#cfc7b8', { seg: 16 });
        for (b = 0; b < 7; b++) { var a2 = b * 0.9; g.cyl(vx, 0, 0.98, 1.2 + 0.05 * (b % 3), 0.004, 0.003, '#6b5a3e', { seg: 4, cap: false }); g.leaf([vx, 1.12 + 0.04 * (b % 3), 0], [Math.cos(a2) * 0.7, 0.6, Math.sin(a2) * 0.7], 0.14, 0.06, b % 2 ? '#7e9a6a' : '#6c8a5c', { droop: 0.2 }); } }
    },
    silla: function (g, gt, o) {   // v: 0 a 2 sillas, 3 banco alto
      if (o.v === 3) return KITLIB.banco(g, gt, o);
      g.foot(-0.22, -0.22, 0.22, 0.22);
      var n = ['sillaA', 'sillaC', 'sillaD'][(o.v != null ? o.v : o.auto || 0) % 3];
      if (KIT.m[n] && !o.propio) { g.kit(n, { col: { main: o.color }, sx: 0.9, sz: { sillaA: 0.8, sillaC: 0.92, sillaD: 0.9 }[n] }); return; }
      g.kit('silla', { col: { main: o.color || '#e4ded2', patas: o.patas || '#6e4e35' } });
    },
    mesaCentro: function (g, gt, o) {   // v: 0 a 3, cuatro modelos
      var w = o.w || 0.95, d = o.d || 0.55, n = ['centroA', 'centroB', 'centroC', 'centroD'][(o.v != null ? o.v : o.auto || 0) % 4], m = KIT.m[n];
      g.foot(-w / 2, -d / 2, w / 2, d / 2);
      if (m && !o.propio) {
        var a = m.hi[0] - m.lo[0], c = m.hi[2] - m.lo[2], sy = Math.min(1, 0.42 / m.hi[1]), q = { col: { main: madera(o.color), veta: 1 }, sy: sy }, r9 = d > w + 0.01;
        if (n === 'centroB') q.sx = q.sz = Math.min(1, Math.min(w, d * 1.45) / a);
        else { q.r90 = r9; q.fx = slice(r9 ? c : a, w, 0.12); q.fz = slice(r9 ? a : c, d, 0.12); }
        g.kit(n, q);
        g.kit('mcDeco', { sx: Math.min(1, w / 0.95), dy: m.hi[1] * sy - 0.41 });
        return;
      }
      g.kit('mesaCentro', { col: { main: o.color || '#8a6142' }, fx: slice(0.95, w, 0.1), fz: slice(0.55, d, 0.1) });
      g.kit('mcDeco', { sx: Math.min(1, w / 0.95) });
    },
    tv: function (g, gt, o) {
      var w = o.w || 1.6, n = ['tvA', 'tvB', 'tvC'][o.v != null ? o.v % 3 : (o.auto || 0) % 2], m = KIT.m[n];
      g.foot(-w / 2, 0, w / 2, 0.4);
      if (m && !o.propio) g.kit(n, { col: { main: madera(o.color), veta: 1 }, fx: slice(m.hi[0] - m.lo[0], w, 0.25), sz: 0.4 / (m.hi[2] - m.lo[2]), sy: Math.min(1, 0.62 / m.hi[1]), dz: 0.2 });
      else g.kit('tvMueble', { col: { main: o.color || COL.white }, fx: slice(1.6, w, 0.48) });
      g.kit('tvPantalla', {});
    },
    tapete: function (g, gt, o) {
      var w = o.w || 2, d = o.d || 1.4, n = ['tapeteB', 'tapeteC', 'tapeteD'][(o.v != null ? o.v : o.auto || 0) % 3], m = KIT.m[n];
      if (!m || o.propio) { LIB.tapete(g, gt, o); return; }
      var r9 = d > w, a = m.hi[0] - m.lo[0], c = m.hi[2] - m.lo[2];
      g.kit(n, { col: { main: o.color }, r90: r9, sx: w / (r9 ? c : a), sz: d / (r9 ? a : c), sy: 0.018 / m.hi[1] });
    },
    wc: function (g, gt, o) { g.foot(-0.2, 0, 0.2, 0.7); g.kit('wc', {}); },
    lavabo: function (g, gt, o) { g.foot(-0.22, 0, 0.22, 0.42); g.kit('lavabo', {}); g.luna(-0.24, 1.15, 0.24, 1.75, 0.018); },
    refri: function (g, gt, o) { if (!KIT.m.refri) return LIB.refri(g, gt, o); g.foot(-0.34, 0, 0.34, 0.7); g.kit('refri', {}); },
    lavadora: function (g, gt, o) { if (!KIT.m.lavadora) return LIB.lavadora(g, gt, o); g.foot(-0.3, 0, 0.3, 0.62); g.kit('lavadora', {}); },
    planta: function (g, gt, o) {   // maceta y uno de tres follajes: lengua de suegra (baja), ficus o palma (alta)
      var h = o.h || 1.2, t = o.tipo, sd = o.seed || 0;
      if (!t) {
        var tp = g.xf, hs = o.v != null ? o.v : Math.abs(Math.round(sd + (tp ? tp.x * 9 + tp.z * 17 : 0)));
        if (KIT.m.phPlanta1 && !o.propio && h > 0.7 && hs % 5 >= 3) {   // plantas de Poly Haven en maceta, en algunos lugares
          var pn = hs % 5 === 3 || h < 1.0 ? 'phPlanta2' : 'phPlanta1', pm = KIT.m[pn], pk = Math.max(0.7, Math.min(1.25, h / pm.hi[1]));
          var pw = Math.min(pk, 0.34 / Math.max(pm.hi[0], -pm.lo[0], pm.hi[2], -pm.lo[2]));
          g.foot(-0.17, -0.17, 0.17, 0.17);
          g.kit(pn, { sx: pw, sz: pw, sy: pk });
          return;
        }
        t = h <= 1.0 ? 'Sans' : h >= 1.45 ? 'Palma' : ['Ficus', 'Palma', 'Sans'][hs % 3];
      }
      else t = t.charAt(0).toUpperCase() + t.slice(1);
      if (!KIT.m.maceta || !KIT.m['planta' + t]) return LIB.planta(g, gt, o);
      var base = { plantaSans: 1.3, plantaFicus: 1.12, plantaPalma: 1.35 }['planta' + t], k = Math.max(0.65, Math.min(1.5, h / base));
      g.foot(-0.17, -0.17, 0.17, 0.17);
      g.kit('maceta', { col: { maceta: o.maceta || '#d9d3c8' } });
      var hw = Math.sqrt(k) * { Sans: 1.0, Ficus: 0.85, Palma: 0.68 }[t];   // follaje angosto, que no atraviese muros cercanos
      g.kit('planta' + t, { sx: hw, sz: hw, sy: k, py: 0.34 });
    }
  };


  // un tono frío y claro (vidrio) no va sobre madera: se pondría verdosa; ahí se deja la madera natural
  function madera(c) { if (!c) return c; var q = hex(c); return q[2] >= q[0] * 0.98 && q[1] > 0.4 && Math.max(q[0], q[1], q[2]) - Math.min(q[0], q[1], q[2]) > 0.03 ? null : c; }
  // Zonas techadas de la casa: pisos que tienen plafón encima (más plan.indoor). Las terrazas quedan fuera.
  function indoorRects(plan) {
    if (plan.__in) return plan.__in;
    var fl = plan.floors || [], ce = plan.ceilings || [], r;
    if (!ce.length) r = fl.slice();
    else r = fl.filter(function (f) { var x = (f[0] + f[2]) / 2, z = (f[1] + f[3]) / 2; return ce.some(function (q) { return x > q[0] && x < q[2] && z > q[1] && z < q[3]; }); });
    plan.__in = r = r.concat(plan.indoor || []);
    return r;
  }
  function isIn(list, x, z) { for (var i = 0; i < list.length; i++) { var f = list[i]; if (x > f[0] && x < f[2] && z > f[1] && z < f[3]) return true; } return false; }

  // Muro con vanos. w = {ax:'x'|'z', c, from, to, t, h, out, color, mat, cin, mi, open:[...]}
  // Con plan.wallIn el muro se pinta distinto por dentro que por fuera: color/mat por fuera, wallIn (o cin) por dentro.
  // mi = [lado 1, lado 2]: acabado por dentro (piedra, madera…) elegido en el editor; sin mi, por dentro va pintado.
  function buildWall(g, gt, w, plan) {
    var FR = w.frame || plan.frame || COL.frame, t = w.t || 0.12, h = w.h || 2.5, ax = w.ax, c = w.c, out = w.out || 1, IN = indoorRects(plan);
    var cOut = w.color || plan.wallOut || COL.wall, cIn = plan.wallIn || null, mOut = w.mat || plan.wallMat || 4, E0 = w.from - t / 2 - (w._x0 || 0), E1 = w.to + t / 2 + (w._x1 || 0);
    function inside(u, a) {
      var x = ax === 'x' ? u : c + a, z = ax === 'x' ? c + a : u;
      return (plan.floors || []).some(function (f) { return x > f[0] && x < f[2] && z > f[1] && z < f[3]; });
    }
    function indoor(u, s) { var a = s * (t / 2 + 0.12); return ax === 'x' ? isIn(IN, u, c + a) : isIn(IN, c + a, u); }
    function cin(k) { var v = w.cin; return v ? (typeof v === 'string' ? v : (v[k] || cIn || cOut)) : cIn; }
    function bx(geo, u0, y0, a0, u1, y1, a1, color, o) {
      if (ax === 'x') geo.box(u0, y0, c + a0, u1, y1, c + a1, color, o);
      else geo.box(c + a0, y0, u0, c + a1, y1, u1, color, o);
    }
    function slab(u0, y0, u1, y1, o) {
      o = o || {};
      if (!cIn && !w.cin && !w.mi) { bx(g, u0, y0, -t / 2, u1, y1, t / 2, cOut, { mat: mOut, top: o.top, matTop: o.matTop }); return; }
      var um = (u0 + u1) / 2, ia = indoor(um, -1), ib = indoor(um, 1);
      var ca = ia ? cin(0) || cOut : cOut, cb = ib ? cin(1) || cOut : cOut, mi = w.mi || [], ma = ia ? mi[0] || (cIn || w.cin ? 4 : mOut) : mOut, mb = ib ? mi[1] || (cIn || w.cin ? 4 : mOut) : mOut;
      if (ca === cb && ma === mb) { bx(g, u0, y0, -t / 2, u1, y1, t / 2, ca, { mat: ma, top: o.top, matTop: o.matTop }); return; }
      // en las esquinas la mitad interior se recorta para que no asome por la fachada
      var i0 = u0 <= E0 + 1e-6 ? u0 + t / 2 + 0.001 : u0, i1 = u1 >= E1 - 1e-6 ? u1 - t / 2 - 0.001 : u1;
      bx(g, ia ? i0 : u0, y0, -t / 2, ia ? i1 : u1, y1, 0, ca, { mat: ma, top: o.top, matTop: o.matTop });
      bx(g, ib ? i0 : u0, y0, 0, ib ? i1 : u1, y1, t / 2, cb, { mat: mb, top: o.top, matTop: o.matTop });
    }
    function solid(u0, y0, u1, y1, o) {
      slab(u0, y0, u1, y1, o);
      if (y0 === 0) {
        var r = ax === 'x' ? [u0, c - t / 2, u1, c + t / 2] : [c - t / 2, u0, c + t / 2, u1];
        g.occW.push(r); if (y1 >= 1.9) g.occL.push(r);
        [-1, 1].forEach(function (s) {               // zoclo solo del lado que da a un cuarto
          if (inside((u0 + u1) / 2, s * (t / 2 + 0.06))) bx(g, u0, 0, s * t / 2, u1, 0.085, s * (t / 2 + 0.012), plan.zoclo || COL.zoclo);
        });
      }
    }
    // Puertas con estilo elegido en el editor. est: lisa, tab (tableros), due (tablas), ran (ranuras), vid (vidrio); hojas: 2 = doble; corre: 1 = corrediza
    function puertaDe(op, hu, dir, wd, oa, head, dc, dm, pc) {
      function hoja(hu, dir, wd, ang, corre) {
        var rot = corre ? null : ax === 'x' ? { px: hu, pz: c, ang: ang } : { px: c, pz: hu, ang: ang }, top = head - 0.02, est = op.est || 'lisa';
        var sl = corre ? -dir * wd * Math.min(1, Math.abs(ang) / 1.5708) : 0, off = corre ? (ang < 0 ? -1 : 1) * (t / 2 + 0.04) : 0;
        function B(a0, y0, b0, a1, y1, b1, col, mat, vid) {   // a = desde la bisagra, b = a través de la hoja
          var A = hu + dir * a0 + sl, Z = hu + dir * a1 + sl, G = vid ? gt : g, o = { mat: mat }; if (rot) o.rot = rot; if (vid) o.a = vid;
          if (ax === 'x') G.box(Math.min(A, Z), y0, c + off + b0, Math.max(A, Z), y1, c + off + b1, col, o);
          else G.box(c + off + b0, y0, Math.min(A, Z), c + off + b1, y1, Math.max(A, Z), col, o);
        }
        var i, n, p, q;
        if (est === 'vid') {
          var m = Math.min(0.11, wd * 0.16);
          B(0, 0.01, -0.02, m, top, 0.02, dc, dm); B(wd - m, 0.01, -0.02, wd, top, 0.02, dc, dm);
          B(m, 0.01, -0.02, wd - m, 0.22, 0.02, dc, dm); B(m, top - m, -0.02, wd - m, top, 0.02, dc, dm); B(m, 0.93, -0.02, wd - m, 1.03, 0.02, dc, dm);
          B(m, 0.22, -0.005, wd - m, 0.93, 0.005, COL.glass, 0, 0.3); B(m, 1.03, -0.005, wd - m, top - m, 0.005, COL.glass, 0, 0.3);
        } else if (est === 'due') {
          B(0, 0.01, -0.014, wd, top, 0.014, pc, dm); n = Math.max(2, Math.round(wd / 0.125));
          for (i = 0; i < n; i++) B(wd * i / n + (i ? 0.004 : 0), 0.01, -0.02, wd * (i + 1) / n - (i < n - 1 ? 0.004 : 0), top, 0.02, dc, dm);
        } else if (est === 'ran') {
          B(0, 0.01, -0.014, wd, top, 0.014, pc, dm); n = 5;
          for (i = 0; i < n; i++) B(0, 0.01 + (top - 0.01) * i / n + (i ? 0.006 : 0), -0.02, wd, 0.01 + (top - 0.01) * (i + 1) / n - (i < n - 1 ? 0.006 : 0), 0.02, dc, dm);
        } else {
          B(0, 0.01, -0.02, wd, top, 0.02, dc, dm);
          if (est === 'tab') {
            n = wd > 0.75 ? 2 : 1; p = (wd - 0.16 - 0.08 * (n - 1)) / n;
            [[0.16, 0.92], [1.06, head - 0.2]].forEach(function (y) { if (y[1] - y[0] < 0.1 || p < 0.05) return; for (i = 0; i < n; i++) { q = 0.08 + i * (p + 0.08); [-1, 1].forEach(function (s) { B(q, y[0], s * 0.02, q + p, y[1], s * 0.026, pc, dm); }); } });
          }
        }
        q = wd - 0.08;
        [-1, 1].forEach(function (s) {
          if (corre) { if (s === (ang < 0 ? -1 : 1)) { B(q - 0.011, 0.86, s * 0.045, q + 0.011, 1.2, s * 0.062, COL.steel, 16); B(q - 0.008, 0.88, s * 0.02, q + 0.008, 0.9, s * 0.05, COL.steel, 16); B(q - 0.008, 1.16, s * 0.02, q + 0.008, 1.18, s * 0.05, COL.steel, 16); } return; }
          B(q - 0.027, 0.955, s * 0.02, q + 0.027, 1.045, s * 0.029, COL.steel, 16); B(q - 0.009, 0.991, s * 0.029, q + 0.009, 1.009, s * 0.062, COL.steel, 16);
          B(q - 0.135, 0.99, s * 0.052, q, 1.01, s * 0.071, COL.steel, 16);
        });
        if (corre) { sl = 0; B(-wd, head + 0.045, 0.018 * (ang < 0 ? -1 : 1), wd, head + 0.085, 0.03 * (ang < 0 ? -1 : 1), COL.steel, 16); [0.12, wd - 0.12].forEach(function (x) { x -= wd * Math.min(1, Math.abs(ang) / 1.5708); B(x - 0.015, top - 0.1, 0.021 * (ang < 0 ? -1 : 1), x + 0.015, head + 0.1, 0.034 * (ang < 0 ? -1 : 1), COL.steel, 16); }); }
      }
      if (op.hojas === 2) { var k = op.hinge === 'to' ? -oa : oa; hoja(op.from, 1, wd / 2, k, op.corre); hoja(op.to, -1, wd / 2, op.corre ? k : -k, op.corre); }
      else hoja(hu, dir, wd, oa, op.corre);
    }
    var ops = (w.open || []).slice().sort(function (a, b) { return a.from - b.from; });
    var u = E0, end = E1, wo = { top: COL.wallTop, matTop: 0 };
    ops.forEach(function (op) {
      var sill = op.sill || 0, head = op.head || 2.1;
      if (op.from > u) solid(u, 0, op.from, h, wo);
      if (head < h) slab(op.from, head, op.to, h, wo);
      if (sill > 0) solid(op.from, 0, op.to, sill, {});
      var k = op.kind, m0 = g.mk ? [g.v.length / 11, gt.v.length / 11] : null;
      if (k === 'window' || k === 'glassdoor') {
        var f = 0.045;
        bx(g, op.from, sill, -0.03, op.from + f, head, 0.03, FR);
        bx(g, op.to - f, sill, -0.03, op.to, head, 0.03, FR);
        bx(g, op.from, head - f, -0.03, op.to, head, 0.03, FR);
        bx(g, op.from, sill, -0.03, op.to, sill + f, 0.03, FR);
        if (op.mid !== false) bx(g, (op.from + op.to) / 2 - 0.02, sill, -0.03, (op.from + op.to) / 2 + 0.02, head, 0.03, FR);
        if (k === 'glassdoor') bx(g, op.from, sill + 0.95, -0.03, op.to, sill + 1.0, 0.03, FR);
        bx(gt, op.from + f, sill + f, -0.008, op.to - f, head - f, 0.008, COL.glass, { a: 0.22 });
        if (k === 'window' && sill > 0.3 && op.repisa !== false) {   // repisa de concreto por fuera, como en las casas reales
          var um0 = (op.from + op.to) / 2, so = !indoor(um0, 1) ? 1 : (!indoor(um0, -1) ? -1 : 0);
          if (so) bx(g, op.from - 0.04, sill - 0.04, so * (t / 2 - 0.01), op.to + 0.04, sill + 0.004, so * (t / 2 + 0.045), plan.repisa || '#d6d1c7', { mat: 3 });
        }
        if (op.grille) { // herrería blanca por fuera
          var a0 = out * (t / 2 + 0.02), a1 = out * (t / 2 + 0.04), n, i, s;
          n = Math.max(2, Math.round((op.to - op.from) / 0.17));
          for (i = 0; i <= n; i++) { s = op.from + (op.to - op.from) * i / n; bx(g, s - 0.009, sill, a0, s + 0.009, head, a1, COL.grille); }
          n = Math.max(2, Math.round((head - sill) / 0.21));
          for (i = 0; i <= n; i++) { s = sill + (head - sill) * i / n; bx(g, op.from, s - 0.009, a0, op.to, s + 0.009, a1, COL.grille); }
        }
        if (op.blind) { // persiana tipo zebra por dentro; blind = fracción que está bajada
          var um = (op.from + op.to) / 2, sd = indoor(um, 1) ? 1 : (indoor(um, -1) ? -1 : -out);
          var b0 = sd * (t / 2 + 0.02), b1 = sd * (t / 2 + 0.045), drop = head - (head - sill) * op.blind, y, bc = op.blindColor || '#2a2b2e';
          bx(g, op.from - 0.06, head, sd * t / 2, op.to + 0.06, head + 0.09, sd * (t / 2 + 0.09), op.blindColor ? '#f2f1ee' : '#232427');
          if (op.roller) bx(g, op.from - 0.03, drop, b0, op.to + 0.03, head, b1, bc, { mat: 7 });           // persiana enrollable lisa
          else for (y = head - 0.075; y > drop - 0.07; y -= 0.15) bx(g, op.from - 0.03, Math.max(drop, y), b0, op.to + 0.03, y + 0.075, b1, bc, { mat: 7 });
          if (!op.roller) bx(gt, op.from - 0.03, drop, (b0 + b1) / 2 - 0.002, op.to + 0.03, head, (b0 + b1) / 2 + 0.002, '#4a4b4e', { a: 0.3 });
          bx(g, op.from - 0.03, drop - 0.03, b0, op.to + 0.03, drop, b1, op.blindColor ? '#d9d7d2' : '#232427');
        }
      } else if (k === 'door') {
        var hu = op.hinge === 'to' ? op.to : op.from, wd = op.to - op.from, dir = op.hinge === 'to' ? -1 : 1;
        var oa = op._ang != null ? op._ang : (op.ang || 0), rot = ax === 'x' ? { px: hu, pz: c, ang: oa } : { px: c, pz: hu, ang: oa };
        var dc = op.color || COL.door, hx = hu + dir * (wd - 0.08), dm = op.mat || 0, mc = op.marco || '#e9e6de';
        // manija de palanca en las dos caras: roseta, cuello y palanca que apunta hacia la bisagra
        var manija = function (B) { [-1, 1].forEach(function (sd) {
          B(hx - 0.027, 0.955, sd * 0.02, hx + 0.027, 1.045, sd * 0.029);
          B(hx - 0.009, 0.991, sd * 0.029, hx + 0.009, 1.009, sd * 0.062);
          B(Math.min(hx, hx - dir * 0.135), 0.99, sd * 0.052, Math.max(hx, hx - dir * 0.135), 1.01, sd * 0.071);
          B(hx - 0.012, 0.86, sd * 0.02, hx + 0.012, 0.895, sd * 0.026);
        }); };
        var um1 = (op.from + op.to) / 2, ext = !indoor(um1, 1) || !indoor(um1, -1), pc = (function (cc) { var q = hex(cc); return '#' + q.map(function (v) { var x = Math.round(v * 255 * 0.86).toString(16); return x.length < 2 ? '0' + x : x; }).join(''); })(dc);
        if (op.est || op.hojas === 2 || op.corre) puertaDe(op, hu, dir, wd, oa, head, dc, dm, pc);
        else if (ext && op.panels !== false) {   // puerta de calle con tableros marcados en las dos caras
          var cols = wd > 0.75 ? 2 : 1, rows = [[0.16, 0.92], [1.06, head - 0.2]], pu = (wd - 0.16 - 0.08 * (cols - 1)) / cols;
          rows.forEach(function (rw) { for (var ci = 0; ci < cols; ci++) { var p0 = 0.08 + ci * (pu + 0.08), A = hu + dir * p0, B = hu + dir * (p0 + pu);
            [-1, 1].forEach(function (sd) {
              if (ax === 'x') g.box(Math.min(A, B), rw[0], c + sd * 0.02, Math.max(A, B), rw[1], c + sd * 0.026, pc, { rot: rot, mat: dm });
              else g.box(c + sd * 0.02, rw[0], Math.min(A, B), c + sd * 0.026, rw[1], Math.max(A, B), pc, { rot: rot, mat: dm });
            }); } });
        }
        if (op.est || op.hojas === 2 || op.corre) { /* ya quedó dibujada */ }
        else if (ax === 'x') {
          g.box(hu, 0.01, c - 0.02, hu + dir * wd, head - 0.02, c + 0.02, dc, { rot: rot, mat: dm });
          manija(function (a0, y0, b0, a1, y1, b1) { g.box(a0, y0, c + b0, a1, y1, c + b1, COL.steel, { rot: rot, mat: 16 }); });
        } else {
          g.box(c - 0.02, 0.01, hu, c + 0.02, head - 0.02, hu + dir * wd, dc, { rot: rot, mat: dm });
          manija(function (a0, y0, b0, a1, y1, b1) { g.box(c + b0, y0, a0, c + b1, y1, a1, COL.steel, { rot: rot, mat: 16 }); });
        }
        var mk0 = g.v.length / 11;
        bx(g, op.from - 0.03, 0, -t / 2 - 0.012, op.from, head + 0.03, t / 2 + 0.012, mc);   // marco
        bx(g, op.to, 0, -t / 2 - 0.012, op.to + 0.03, head + 0.03, t / 2 + 0.012, mc);
        bx(g, op.from - 0.03, head, -t / 2 - 0.012, op.to + 0.03, head + 0.03, t / 2 + 0.012, mc);
        (g.aj = g.aj || []).push([mk0, g.v.length / 11, ax === 'x' ? 0 : 2, op.from, op.to, head]);
      }
      if (m0) g.mk.push([w.open.indexOf(op), m0[0], g.v.length / 11, m0[1], gt.v.length / 11]);
      u = op.to;
    });
    if (end > u) solid(u, 0, end, h, wo);
  }

  /* ---------- acomodo automático ----------
     Antes de dibujar, cada mueble que se mete en un muro se recorre lo justo para quedar pegado a él, y cada puerta
     abre sólo hasta donde no choca con un mueble (como una puerta real que topa). Así no quedan cabeceras enterradas
     en el muro ni hojas de puerta atravesando una planta o una cama. */
  var FIT_SKIP = { luz: 1, camioneta: 1, escalera: 1, hueco: 1, plafon: 1, tapete: 1, arbol: 1, pergola: 1, tinaco: 1 };
  var FITC = {};
  // modelo de cada mueble que no lo trae escrito: sale del estilo de la casa y del color y tamaño del mueble, nunca de su lugar, para que no cambie al moverlo
  var VAR = { sofa: 1, cama: 1, buro: 1, silla: 1, mesa: 1, mesaCentro: 1, tv: 1, tapete: 1 };
  function semilla(t) { var h = 2166136261, i; for (i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619) | 0; } h ^= h >>> 15; return (h >>> 0) % 9973; }
  function itOpts(it, plan) {
    var o = it[4] || {}, c, k;
    if (plan && plan.hq && VAR[it[0]] && o.v == null && !o.propio && !o.simple) {
      var e = (plan.center || [0]).join();
      c = {}; for (k in o) c[k] = o[k];
      c.auto = semilla(e + it[0] + (it[0] === 'cama' ? (o.manta || '') + (o.w || '') : it[0] === 'silla' || it[0] === 'sofa' ? o.color || '' : '')); return c;
    }
    // las plantas sin tipo ni semilla toman una de su posición, para que no salgan todas iguales
    if (it[0] !== 'planta' || o.seed != null || o.tipo || o.v != null) return o;
    c = {}; for (k in o) c[k] = o[k]; c.seed = Math.abs(Math.round(it[1] * 3 + it[2] * 7)); return c;
  }
  // tamaño y altura puestos desde el editor: o.e = [ancho, alto, fondo] (1 = normal), o.yy = metros sobre el piso
  function itemXf(g, gt, o, xf, m) {
    var e = o.e || [1, 1, 1], yy = o.yy || 0, x0 = xf ? xf.x : 0, z0 = xf ? xf.z : 0, c = xf ? xf.c : 1, s = xf ? xf.s : 0;
    function go(v, i) {
      for (; i < v.length; i += 11) {
        var dx = v[i] - x0, dz = v[i + 2] - z0, lx = (dx * c - dz * s) * e[0], lz = (dx * s + dz * c) * e[2];
        v[i] = lx * c + lz * s + x0; v[i + 1] = v[i + 1] * e[1] + yy; v[i + 2] = -lx * s + lz * c + z0;
        dx = v[i + 3]; dz = v[i + 5]; lx = (dx * c - dz * s) / e[0]; lz = (dx * s + dz * c) / e[2];
        var ny = v[i + 4] / e[1], l = Math.hypot(lx, ny, lz) || 1; lx /= l; lz /= l;
        v[i + 3] = lx * c + lz * s; v[i + 4] = ny / l; v[i + 5] = -lx * s + lz * c;
      }
    }
    go(g.v, m.a); go(gt.v, m.b);
    g.kb.forEach(function (b, bi) {
      go(b.v, bi === m.k ? m.kv : bi > m.k ? 0 : b.v.length);
      for (var j = bi === m.k ? m.ki : bi > m.k ? 0 : b.it.length; j < b.it.length; j++) {
        var q = b.it[j], bx = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], i, a;
        for (i = q[0]; i < q[0] + q[1]; i++) for (a = 0; a < 3; a++) { var w = b.v[b.i[i] * 11 + a]; if (w < bx[a]) bx[a] = w; if (w > bx[a + 3]) bx[a + 3] = w; }
        q[2] = bx;
      }
    });
    for (var f = m.f; f < g.occF.length; f++) { var R = g.occF[f].r; g.occF[f].r = yy > 0.3 ? [0, 0, 0, 0] : [R[0] * e[0], R[1] * e[2], R[2] * e[0], R[3] * e[2]]; }
  }
  function xfMark(g, gt) { var k = g.kb.length - 1; return { a: g.v.length, b: gt.v.length, k: k, kv: k < 0 ? 0 : g.kb[k].v.length, ki: k < 0 ? 0 : g.kb[k].it.length, f: g.occF.length }; }
  function itemLocal(plan, it) {
    var o = itOpts(it, plan), lib = libOf(plan, it, o), st0 = STUB, key = (lib === KITLIB ? 'k' : 'l') + it[0] + JSON.stringify(o);
    if (FITC[key]) return FITC[key];
    var g = new Geo(), gt = new Geo(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], i, j;
    if (!lib[it[0]]) return null;
    lib[it[0]](g, gt, o);
    if (o.e || o.yy) itemXf(g, gt, o, null, { a: 0, b: 0, k: -1, kv: 0, ki: 0, f: 0 });
    var llo = [1e9, 1e9, 1e9], lhi = [-1e9, -1e9, -1e9];
    [g.v, gt.v].concat(g.kb.map(function (b) { return b.v; })).forEach(function (v) { for (i = 0; i < v.length; i += 11) { for (j = 0; j < 3; j++) { if (v[i + j] < lo[j]) lo[j] = v[i + j]; if (v[i + j] > hi[j]) hi[j] = v[i + j]; }
      if (v[i + 1] < 0.95) for (j = 0; j < 3; j++) { if (v[i + j] < llo[j]) llo[j] = v[i + j]; if (v[i + j] > lhi[j]) lhi[j] = v[i + j]; } } });
    var bb = lo[0] > hi[0] ? null : { lo: lo, hi: hi, low: llo[0] <= lhi[0] ? { lo: llo, hi: lhi } : null };
    if (STUB === st0) FITC[key] = bb;   // si falta un modelo por llegar, no se guarda
    return bb;
  }
  function obb(b, x, z, deg) {
    var a = (deg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [[b.lo[0], b.lo[2]], [b.hi[0], b.lo[2]], [b.hi[0], b.hi[2]], [b.lo[0], b.hi[2]]].map(function (p) { return [p[0] * c + p[1] * s + x, -p[0] * s + p[1] * c + z]; });
  }
  function sat(A, B) {   // penetración mínima entre dos polígonos convexos (0 si no se tocan)
    var best = 1e9, k, i;
    for (k = 0; k < 2; k++) { var P = k ? B : A;
      for (i = 0; i < P.length; i++) {
        var p = P[i], q = P[(i + 1) % P.length], nx = q[1] - p[1], nz = p[0] - q[0], l = Math.hypot(nx, nz); if (l < 1e-9) continue; nx /= l; nz /= l;
        var a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
        A.forEach(function (v) { var d = v[0] * nx + v[1] * nz; if (d < a0) a0 = d; if (d > a1) a1 = d; });
        B.forEach(function (v) { var d = v[0] * nx + v[1] * nz; if (d < b0) b0 = d; if (d > b1) b1 = d; });
        var o = Math.min(a1, b1) - Math.max(a0, b0); if (o <= 0) return 0; if (o < best) best = o;
      } }
    return best;
  }
  function fitPlan(plan) {
    if (plan._fit && plan._fitK === (KIT ? 1 : 0)) return plan._fit;
    var st0 = STUB;
    var rects = [], fit = { pos: [], boxes: [] }, WS = plan.walls || [];
    // puntas de muro que quedan a unos centímetros de otro muro: se alargan hasta tocarlo (sin rendijas)
    WS.forEach(function (w, wi) {
      var t = w.t || 0.12, c0 = w.c - t / 2, c1 = w.c + t / 2;
      w._x0 = w._x1 = 0;
      [0, 1].forEach(function (e) {
        var E = e ? w.to + t / 2 : w.from - t / 2, best = 1e9, touch = false;
        WS.forEach(function (v, vi) {
          if (vi === wi) return;
          var tv = v.t || 0.12, a0, a1, p0, p1;   // a: a lo largo de w; p: perpendicular
          if (v.ax === w.ax) { a0 = v.from - tv / 2; a1 = v.to + tv / 2; p0 = v.c - tv / 2; p1 = v.c + tv / 2; }
          else { a0 = v.c - tv / 2; a1 = v.c + tv / 2; p0 = v.from - tv / 2; p1 = v.to + tv / 2; }
          if (Math.min(c1, p1) - Math.max(c0, p0) < 0.03) return;
          if (a0 <= E + 0.002 && a1 >= E - 0.002) { touch = true; return; }
          var d = e ? a0 - E : E - a1;
          if (d > 0 && d < best) best = d;
        });
        if (!touch && best < 0.15) { if (e) w._x1 = best + 0.01; else w._x0 = best + 0.01; }
      });
    });
    (plan.walls || []).forEach(function (w) {
      var t = w.t || 0.12, u = w.from - t / 2 - (w._x0 || 0);
      function seg(u0, u1) { if (u1 - u0 > 0.005) rects.push(w.ax === 'x' ? [u0, w.c - t / 2, u1, w.c + t / 2] : [w.c - t / 2, u0, w.c + t / 2, u1]); }
      (w.open || []).slice().sort(function (a, b) { return a.from - b.from; }).forEach(function (op) { seg(u, op.from); if (op.kind === 'window' && (op.sill || 0) > 0.6) seg(op.from, op.to); u = op.to; });
      seg(u, w.to + t / 2 + (w._x1 || 0));
    });
    (plan.items || []).forEach(function (it, k) {
      var x = it[1], z = it[2], b = FIT_SKIP[it[0]] || (it[4] || {}).fijo ? null : itemLocal(plan, it), n, r;
      if (b) {
        var dx = 0, dz = 0;
        for (n = 0; n < 3; n++) {
          var P = obb(b, x + dx, z + dz, it[3]), x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, moved = false;
          P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
          for (r = 0; r < rects.length; r++) {
            var R = rects[r], ox = Math.min(x1, R[2]) - Math.max(x0, R[0]), oz = Math.min(z1, R[3]) - Math.max(z0, R[1]);
            if (ox <= 0.005 || oz <= 0.005) continue;
            var opts = [[R[2] - x0, 0], [R[0] - x1, 0], [0, R[3] - z0], [0, R[1] - z1]].sort(function (a, b) { return Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]); }), mv = opts[0];
            dx += mv[0]; x0 += mv[0]; x1 += mv[0]; dz += mv[1]; z0 += mv[1]; z1 += mv[1];
            moved = true;
          }
          if (!moved) break;
        }
        if (Math.hypot(dx, dz) < 0.62) { x += dx; z += dz; }
      }
      fit.pos[k] = [x, z];
      var bb = itemLocal(plan, it);
      if (bb && !{ plafon: 1, tapete: 1, camioneta: 1, arbol: 1, tinaco: 1, pergola: 1, hueco: 1 }[it[0]] && bb.lo[1] < 1.9) fit.boxes.push(obb(bb, x, z, it[3]));
    });
    // muebles encimados: se recorre el de menor jerarquía (una planta antes que un sofá) lo justo para que no se toquen
    var RANK = { planta: 0, silla: 1, buro: 2, mesaCentro: 2, boiler: 3, lavadora: 3, lavadero: 4, lavabo: 4, tv: 5, tocadorF: 5, tocador: 5, wc: 6, mesa: 6, sofa: 7, closet: 8, closetM: 8, vestidor: 8, cama: 8, barra: 9, refri: 9, regadera: 9 };
    var OKP = { 'mesa|silla': 1, 'mesaCentro|sofa': 1, 'buro|cama': 1, 'silla|silla': 1, 'barra|refri': 1, 'barra|barra': 1, 'closet|closet': 1 };
    var IT = plan.items || [], lows = [];
    function lowPoly(k) { var it = IT[k], b = RANK[it[0]] == null || (it[4] || {}).fijo ? null : itemLocal(plan, it); return b && b.low ? obb(b.low, fit.pos[k][0], fit.pos[k][1], it[3]) : null; }
    function aabb(P) { var r = [1e9, 1e9, -1e9, -1e9]; P.forEach(function (p) { r[0] = Math.min(r[0], p[0]); r[1] = Math.min(r[1], p[1]); r[2] = Math.max(r[2], p[0]); r[3] = Math.max(r[3], p[1]); }); return r; }
    function hitsWall(A) { return rects.some(function (R) { return Math.min(A[2], R[2]) - Math.max(A[0], R[0]) > 0.01 && Math.min(A[3], R[3]) - Math.max(A[1], R[1]) > 0.01; }); }
    IT.forEach(function (it, k) { lows[k] = lowPoly(k); });
    for (var pass = 0; pass < 3; pass++) {
      var any = false;
      for (var a = 0; a < IT.length; a++) for (var b2 = a + 1; b2 < IT.length; b2++) {
        if (!lows[a] || !lows[b2]) continue;
        var ta = IT[a][0], tb = IT[b2][0]; if (OKP[ta < tb ? ta + '|' + tb : tb + '|' + ta]) continue;
        if (sat(lows[a], lows[b2]) <= 0.01) continue;
        var first = RANK[ta] < RANK[tb] || (RANK[ta] === RANK[tb] && a > b2) ? a : b2, done = false;
        [first, first === a ? b2 : a].forEach(function (mv) {
          if (done) return;
          var st = mv === a ? b2 : a, A = aabb(lows[mv]), B = aabb(lows[st]);
          var cand = [[B[2] - A[0] + 0.01, 0], [B[0] - A[2] - 0.01, 0], [0, B[3] - A[1] + 0.01], [0, B[1] - A[3] - 0.01]].sort(function (u, v) { return Math.abs(u[0] + u[1]) - Math.abs(v[0] + v[1]); });
          for (var ci = 0; ci < 4; ci++) {
            var c2 = cand[ci], m = Math.abs(c2[0] + c2[1]); if (m > 0.5) break;
            var A2 = [A[0] + c2[0], A[1] + c2[1], A[2] + c2[0], A[3] + c2[1]];
            if (hitsWall(A2)) continue;
            if (lows.some(function (L, q) { return L && q !== mv && q !== st && IT[q][0] !== 'tapete' && !OKP[IT[q][0] < IT[mv][0] ? IT[q][0] + '|' + IT[mv][0] : IT[mv][0] + '|' + IT[q][0]] && sat(L, lows[mv].map(function (p) { return [p[0] + c2[0], p[1] + c2[1]]; })) > 0.01; })) continue;
            fit.pos[mv] = [fit.pos[mv][0] + c2[0], fit.pos[mv][1] + c2[1]]; lows[mv] = lowPoly(mv); any = true; done = true; break;
          }
        });
      }
      if (!any) break;
    }
    fit.boxes = [];
    IT.forEach(function (it, k) { var bb = itemLocal(plan, it); if (bb && !{ plafon: 1, tapete: 1, camioneta: 1, arbol: 1, tinaco: 1, pergola: 1, hueco: 1 }[it[0]] && bb.lo[1] < 1.9) fit.boxes.push(obb(bb, fit.pos[k][0], fit.pos[k][1], it[3])); });
    // puertas: abren hasta donde no topan con un mueble
    (plan.walls || []).forEach(function (w) {
      (w.open || []).forEach(function (op) {
        if (op.kind === 'door' && (op.fija || !op.ang)) { if (op.fija) op._ang = op.ang || 0; else delete op._ang; return; }   // fija: la abertura la puso una persona en el editor
        if (op.kind !== 'door') return;
        var hu = op.hinge === 'to' ? op.to : op.from, wd = op.to - op.from, dir = op.hinge === 'to' ? -1 : 1, px = w.ax === 'x' ? hu : w.c, pz = w.ax === 'x' ? w.c : hu, k;
        function leaf(ang) {
          var cs = Math.cos(ang), sn = Math.sin(ang), dx = w.ax === 'x' ? dir * wd : 0, dzz = w.ax === 'x' ? 0 : dir * wd;
          var bx = px + dx * cs + dzz * sn, bz = pz - dx * sn + dzz * cs, l = Math.hypot(bx - px, bz - pz), nx = -(bz - pz) / l * 0.045, nz = (bx - px) / l * 0.045;
          var ax0 = px + (bx - px) * 0.06, az0 = pz + (bz - pz) * 0.06;
          return [[ax0 + nx, az0 + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax0 - nx, az0 - nz]];
        }
        for (k = 0; k <= 18; k++) {
          var a = op.ang * (1 - k * 0.045), L = leaf(a);
          if (!fit.boxes.some(function (B) { return sat(L, B) > 0.002; })) break;
        }
        op._ang = op.ang * (1 - Math.min(k, 18) * 0.045);
      });
    });
    plan._fitK = STUB !== st0 ? 2 : KIT ? 1 : 0; return (plan._fit = fit);
  }

  // Un rectángulo oscuro y delgado sobre una fachada (ventana dibujada como caja) se vuelve ventana de verdad:
  // fondo oscuro, marco de aluminio, vidrio que refleja el cielo, parteluz y repisa. o.ventana === false lo deja como caja.
  function fakeWin(g, gt, b, o, plan) {
    var m = o.mat || 0, col = b[6];
    if (o.ventana === false || o.a != null || typeof col !== 'string' || [0, 10, 11, 30, 31].indexOf(m) < 0) return false;
    if (m === 10 || m === 30) m += 1;                                                        // 10/30 = color plano: el marco y el vidrio sí llevan luz
    var q = hex(col), lum = 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2];
    var x0 = Math.min(b[0], b[3]), x1 = Math.max(b[0], b[3]), y0 = Math.min(b[1], b[4]), y1 = Math.max(b[1], b[4]), z0 = Math.min(b[2], b[5]), z1 = Math.max(b[2], b[5]);
    var dx = x1 - x0, dz = z1 - z0, dy = y1 - y0, th = Math.min(dx, dz), wd = Math.max(dx, dz);
    if (!(lum < 0.32 && th <= 0.1 && dy >= 0.3 && dy <= 2.6 && wd >= 0.25 && wd <= 3.2 && y0 >= 0.45)) return false;
    var ax = dz <= dx ? 'x' : 'z', FR = plan.winFrame || '#cfd1cf', f = Math.min(0.05, wd * 0.08), e = 0.012, mo = { mat: m };
    function B(geo, u0, v0, a0, u1, v1, a1, cc, oo) { if (ax === 'x') geo.box(u0, v0, a0, u1, v1, a1, cc, oo); else geo.box(a0, v0, u0, a1, v1, u1, cc, oo); }
    var u0 = ax === 'x' ? x0 : z0, u1 = ax === 'x' ? x1 : z1, a0 = ax === 'x' ? z0 : x0, a1 = ax === 'x' ? z1 : x1;
    B(g, u0 + f * 0.5, y0 + f * 0.5, a0, u1 - f * 0.5, y1 - f * 0.5, a1, '#15181b', mo);              // cuarto oscuro detrás del vidrio
    B(g, u0, y0, a0 - e, u0 + f, y1, a1 + e, FR, mo); B(g, u1 - f, y0, a0 - e, u1, y1, a1 + e, FR, mo);
    B(g, u0, y1 - f, a0 - e, u1, y1, a1 + e, FR, mo); B(g, u0, y0, a0 - e, u1, y0 + f, a1 + e, FR, mo);
    if (wd > 0.75) B(g, (u0 + u1) / 2 - 0.02, y0, a0 - e, (u0 + u1) / 2 + 0.02, y1, a1 + e, FR, mo);
    B(gt, u0 + f, y0 + f, a0 - 0.006, u1 - f, y1 - f, a1 + 0.006, COL.glass, { a: 0.3, mat: m });
    B(g, u0 - 0.04, y0 - 0.045, a0 - 0.05, u1 + 0.04, y0, a1 + 0.05, plan.repisa || '#d6d1c7', { mat: m === 0 ? 3 : m });
    return true;
  }

  // casa editada en el portal: cada pieza que sigue ahí conserva su luz horneada. m = {k: huella nueva, h: huella del archivo,
  // s: [cuántos, desde, …] (desde -1 = sin luz horneada, -2 = la que sigue en x), x: pares u,v de 16 bits en base64}
  function lmapUv(m, lm, d) {
    if (!m || !m.s || m.k !== d.hA || m.h !== lm.hA) return null;
    var u = new Float32Array(d.nA * 2), i, j, o = 0, n, a, q = 0, X = m.x ? atob(m.x) : '';
    function X16() { var v = X.charCodeAt(q) + 256 * X.charCodeAt(q + 1); q += 2; return v / 65535; }
    for (i = 0; i < m.s.length; i += 2) { n = m.s[i]; a = m.s[i + 1];
      if (o + n > d.nA || (a >= 0 && a + n > lm.nA)) return null;
      for (j = 0; j < n; j++, o++) { u[o * 2] = a === -1 ? -1 : a === -2 ? X16() : lm.uv[(a + j) * 2]; u[o * 2 + 1] = a === -1 ? -1 : a === -2 ? X16() : lm.uv[(a + j) * 2 + 1]; } }
    return o === d.nA ? u : null;
  }
  // muebles de la planta como cajas [tipo, x0, y0, z0, x1, y1, z1]: con esto se sabe cuáles siguen donde estaban al calcular la luz
  function piezas(plan, withFurn) {
    var fit = fitPlan(plan), out = [], r2 = function (v) { return Math.round(v * 100) / 100; };
    (plan.items || []).forEach(function (it, i) {
      if (it[0] === 'plafon' || (!withFurn && itOpts(it, plan).s)) return;
      var b = itemLocal(plan, it); if (!b) return;
      var p = obb(b, fit.pos[i][0], fit.pos[i][1], it[3]), X = p.map(function (q) { return q[0]; }), Z = p.map(function (q) { return q[1]; });
      out.push([it[0], r2(Math.min.apply(0, X)), r2(b.lo[1]), r2(Math.min.apply(0, Z)), r2(Math.max.apply(0, X)), r2(b.hi[1]), r2(Math.max.apply(0, Z))]);
    });
    if (withFurn) (plan.boxes || []).forEach(function (b) { if (b[7] && b[7].furn) out.push(['caja', Math.min(b[0], b[3]), Math.min(b[1], b[4]), Math.min(b[2], b[5]), Math.max(b[0], b[3]), Math.max(b[1], b[4]), Math.max(b[2], b[5])].map(function (v, i) { return i ? r2(v) : v; })); });
    return out;
  }
  function piezasFuera(antes, hoy) {   // las de antes que hoy ya no están en su lugar
    var us = {};
    return antes.filter(function (a) {
      for (var i = 0; i < hoy.length; i++) { if (us[i] || hoy[i][0] !== a[0]) continue; for (var j = 1; j < 7 && Math.abs(hoy[i][j] - a[j]) <= 0.08; j++); if (j === 7) { us[i] = 1; return false; } }
      return true;
    });
  }
  // huella de la geometría fija: si el plano cambia y la luz horneada ya no corresponde, no se usa
  function archHash(v, n) { var h = 0, i; for (i = 0; i < n; i++) h = (h * 31 + Math.round(v[i * 11] * 97 + v[i * 11 + 1] * 389 + v[i * 11 + 2] * 1543)) % 1000000007; return n + ':' + h; }
  /* Las fotos de los muebles que usa la planta van juntas en una sola textura (cuadros potencia de dos acomodados en orden Z).
     QT: lo que aguanta el equipo {mx: bloques de 1024 que caben, k: 1 fotos completas, 2 a la mitad} */
  var NV = typeof navigator === 'undefined' ? {} : navigator, TACT = false; try { TACT = !!window.matchMedia && window.matchMedia('(pointer:coarse)').matches && !window.GR_NOLOAD; } catch (e) {}
  // equipo modesto (poca memoria o pocos núcleos): fotos de muebles a la mitad, sombras y reflejos más chicos
  var LOW = window.GR_LOW != null ? !!window.GR_LOW : NV.deviceMemory ? NV.deviceMemory <= 3 : TACT && NV.hardwareConcurrency > 0 && NV.hardwareConcurrency <= 4;
  var QT = LOW ? { mx: 6, k: 2 } : { mx: TACT ? 5 : 8, k: 1 };
  function atlas(names) {
    var T = names.map(function (n) { return { n: n, s: KP[n].s / QT.k }; }), mx = QT.mx * 16 / (QT.k * QT.k), tot, big, o = 0, W = 2048 / QT.k, C = 256 / QT.k, per = W / C * W / C;
    function sum() { return T.reduce(function (a, t) { return a + t.s * t.s / C / C; }, 0); }
    while ((tot = sum()) > mx) { big = T.reduce(function (a, t) { return Math.max(a, t.s); }, 0); T.filter(function (t) { return t.s === big; }).slice(-Math.max(1, Math.ceil((tot - mx) / (big * big / C / C * 0.75)))).forEach(function (t) { t.s /= 2; }); }
    T.sort(function (a, b) { return b.s - a.s || (a.n < b.n ? -1 : 1); });
    var F = 0;   // resto de cuadros menores que C
    T.forEach(function (t) {
      var c = t.s >= C ? C : t.s, k = C / c, m, i, x = 0, y = 0;
      if (k !== F) { o = F ? Math.ceil(o * k * k / (F * F)) : o * k * k; F = k; }
      m = o; var pg = per * k * k, r = Math.floor(m / pg); m -= r * pg;
      for (i = 0; i < 12; i++) { x |= (m >> (2 * i) & 1) << i; y |= (m >> (2 * i + 1) & 1) << i; }
      t.x = x * c; t.y = y * c + r * W; o += t.s * t.s / c / c;
    });
    var h = T.length ? (F ? Math.ceil(o / (per * F * F)) : 1) * W : 0;
    return { w: W, h: h, t: T, key: QT.k + '|' + T.map(function (t) { return t.n + t.s; }).join() };
  }
  // junta los lotes de muebles en un solo arreglo de vértices, uno de índices y uno de coordenadas de textura
  function kitPack(B) {
    var nv = 0, ni = 0, b, k, o = 0, q = 0, out = { v: null, i: null, b: [], u: null, at: null }, NM = {}, i, j;
    for (k = 0; k < B.length; k++) { nv += B[k].v.length; ni += B[k].i.length; B[k].it.forEach(function (r) { if (r[3]) NM[r[3]] = 1; }); }
    out.v = new Float32Array(nv); out.i = new Uint16Array(ni); out.u = new Float32Array(nv / 11 * 2);
    var A = out.at = atlas(Object.keys(NM)), M = {}; A.t.forEach(function (t) { M[t.n] = t; });
    for (k = 0; k < B.length; k++) {
      b = B[k];
      b.it.forEach(function (r) { var t = M[r[3]]; if (t) for (i = r[4]; i < r[5]; i++) for (j = 0; j < 2; j++) { var e = 0.75 / t.s, w = Math.max(e, Math.min(1 - e, b.u[i * 2 + j])); b.u[i * 2 + j] = ((j ? t.y : t.x) + w * t.s) / (j ? A.h : A.w); } });
      out.v.set(b.v, o); out.u.set(b.u, o / 11 * 2); out.i.set(b.i, q); out.b.push([o * 4, b.it.map(function (r) { return [(q + r[0]) * 2, r[1], r[2]]; })]); o += b.v.length; q += b.i.length;
    }
    return out;
  }
  // corta la casa en tramos de triángulos seguidos que ocupan poco espacio (sin cambiar el orden de dibujo),
  // cada uno con su caja, para dibujar solo los tramos que caen dentro de la vista
  function chunk(v) {
    var nT = v.length / 33, out = [], t, j, a, c = null, L = 3.5;
    for (t = 0; t < nT; t++) {
      var o = t * 33, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (j = 0; j < 3; j++) for (a = 0; a < 3; a++) { var x = v[o + j * 11 + a]; if (x < b[a]) b[a] = x; if (x > b[a + 3]) b[a + 3] = x; }
      if (c) {
        var m = [Math.min(c[2][0], b[0]), Math.min(c[2][1], b[1]), Math.min(c[2][2], b[2]), Math.max(c[2][3], b[3]), Math.max(c[2][4], b[4]), Math.max(c[2][5], b[5])];
        if (m[3] - m[0] <= L && m[5] - m[2] <= L) { c[2] = m; c[1] += 3; continue; }
      }
      c = [t * 3, 3, b]; out.push(c);
    }
    return out;
  }
  function build(plan, withFurn) {
    var g = new Geo(), gt = new Geo(), R = plan.__rec ? { ground: [], floors: [], ceilings: [], walls: [], ops: [], boxes: [], items: [], kit: [] } : null;
    // en el editor se anota qué vértices son de cada pieza: [desde, hasta, vidrio desde, vidrio hasta]
    function mark(k, i, f) { if (!R) { f(); return; } var a = g.v.length / 11, b = gt.v.length / 11; f(); R[k][i] = [a, g.v.length / 11, b, gt.v.length / 11]; }
    (plan.ground || []).forEach(function (q, i) { mark('ground', i, function () { g.box(q[0], q[1] - 0.2, q[2], q[3], q[1], q[4], q[5], { mat: q[6] || 0 }); }); });
    (plan.floors || []).forEach(function (q, i) { mark('floors', i, function () { // [x0,z0,x1,z1,color,mat]
      g.quad([[q[0], 0, q[1]], [q[0], 0, q[3]], [q[2], 0, q[3]], [q[2], 0, q[1]]], [0, 1, 0], hex(q[4] || '#d9d2c4'), 1, q[5] == null ? 1 : q[5]);
    }); });
    (plan.ceilings || []).forEach(function (q, i) { mark('ceilings', i, function () { // [x0,z0,x1,z1,y] visible solo desde adentro
      var y = q[4] || 2.5;
      g.quad([[q[0], y, q[1]], [q[2], y, q[1]], [q[2], y, q[3]], [q[0], y, q[3]]], [0, -1, 0], hex('#fbfaf7'), 1, 5);
    }); });
    var fit = fitPlan(plan);
    (plan.walls || []).forEach(function (w, i) { mark('walls', i, function () { if (R) g.mk = []; buildWall(g, gt, w, plan); if (R) { R.ops[i] = g.mk; g.mk = null; } }); });
    var BX = function (b) { var o = b[7] || {}; if (fakeWin(g, gt, b, o, plan)) return; (o.a != null && o.a < 1 ? gt : g).box(b[0], b[1], b[2], b[3], b[4], b[5], b[6], o); };
    (plan.boxes || []).forEach(function (b, i) { if (!(b[7] && b[7].furn)) mark('boxes', i, function () { BX(b); }); });   // [x0,y0,z0,x1,y1,z1,color,opts]
    var nA = g.v.length / 11;                                                          // hasta aquí: la casa fija, que lleva luz horneada
    if (withFurn) (plan.boxes || []).forEach(function (b, i) { if (b[7] && b[7].furn) mark('boxes', i, function () { BX(b); }); });
    (plan.items || []).forEach(function (it, ki) { // [tipo, x, z, ángulo, opciones]; opciones.s = mueble sugerido
      var o = itOpts(it, plan);
      if (o.s && !withFurn) return;
      if (it[0] === 'camioneta') { var yb = autoPiso(plan, fit.pos[ki][0], fit.pos[ki][1], it[3], o); if (yb) { var oa = {}; for (var kk in o) oa[kk] = o[kk]; oa.yy = (o.yy || 0) + yb; o = oa; } }
      g.push(fit.pos[ki][0], fit.pos[ki][1], it[3]); gt.xf = g.xf;
      var k0 = R ? [g.kb.length, g.kb.length ? g.kb[g.kb.length - 1].it.length : 0] : null;
      mark('items', ki, function () { var m = o.e || o.yy ? xfMark(g, gt) : null; libOf(plan, it, o)[it[0]](g, gt, o); if (m) itemXf(g, gt, o, g.xf, m); });
      if (R) { R.kit[ki] = []; g.kb.forEach(function (b, bi) { if (bi >= k0[0] - 1) for (var j = bi === k0[0] - 1 ? k0[1] : 0; j < b.it.length; j++) R.kit[ki].push([bi, b.it[j][0], b.it[j][1]]); }); }
      g.pop(); gt.xf = null;
    });
    var hA = archHash(g.v, nA);
    // el marco entra 4 mm al vano: si queda al ras del muro, las dos caras parpadean (se hace después de la huella para no invalidar la luz)
    (g.aj || []).forEach(function (q) { for (var i = q[0] * 11, v = g.v, c = q[2]; i < q[1] * 11; i += 11) {
      if (Math.abs(v[i + c] - q[3]) < 1e-4) v[i + c] += 0.004; else if (Math.abs(v[i + c] - q[4]) < 1e-4) v[i + c] -= 0.004;
      if (Math.abs(v[i + 1] - q[5]) < 1e-4) v[i + 1] -= 0.004; } });
    return { rec: R,  solid: new Float32Array(g.v), glass: new Float32Array(gt.v), kit: kitPack(g.kb), ao: plan.__noao ? null : bakeAO(plan, g), nA: nA, hA: hA };
  }

  /* Textura vista desde arriba: R cercanía a muros, G sombra de contacto de muebles, B zona techada, A luz que entra por las ventanas */
  var AW = 256, AH = 512, LW = 64, LH = 128;
  function bakeLight(plan, g, x0, z0, x1, z1) {
    var IN = indoorRects(plan), sx = AW / (x1 - x0), sz = AH / (z1 - z0), O = new Uint8Array(AW * AH), i, j, k, src = [];
    g.occL.forEach(function (r) {
      var i0 = Math.max(0, Math.floor((r[0] - x0) * sx)), i1 = Math.min(AW, Math.ceil((r[2] - x0) * sx)), j0 = Math.max(0, Math.floor((r[1] - z0) * sz)), j1 = Math.min(AH, Math.ceil((r[3] - z0) * sz)), a, b;
      for (b = j0; b < j1; b++) for (a = i0; a < i1; a++) O[b * AW + a] = 1;
    });
    (plan.walls || []).forEach(function (w) {
      if ((w.h || 2.5) < 2) return;
      var t = w.t || 0.12;
      (w.open || []).forEach(function (op) {
        if (op.kind !== 'window' && op.kind !== 'glassdoor' && !op.light) return;
        var wd = op.to - op.from, hh = (op.head || 2.1) - (op.sill || 0), n = Math.max(1, Math.round(wd / 0.5)), q, s, um = (op.from + op.to) / 2;
        var area = wd * hh / n * (op.blind ? 1 - 0.55 * op.blind : 1);
        for (s = -1; s <= 1; s += 2) {
          var a = s * (t / 2 + 0.3), pin = w.ax === 'x' ? isIn(IN, um, w.c + a) : isIn(IN, w.c + a, um), pout = w.ax === 'x' ? isIn(IN, um, w.c - a) : isIn(IN, w.c - a, um);
          if (!pin || pout) continue;
          for (q = 0; q < n; q++) { var u = op.from + wd * (q + 0.5) / n, off = s * (t / 2 + 0.05); src.push(w.ax === 'x' ? [u, w.c + off, 0, s, area] : [w.c + off, u, s, 0, area]); }
        }
      });
    });
    var L = new Float32Array(LW * LH), M = new Uint8Array(LW * LH), cx = (x1 - x0) / LW, cz = (z1 - z0) / LH, tot = 0, cnt = 0;
    for (j = 0; j < LH; j++) for (i = 0; i < LW; i++) {
      var x = x0 + (i + 0.5) * cx, z = z0 + (j + 0.5) * cz, sum = 0;
      if (!isIn(IN, x, z)) continue;
      M[j * LW + i] = 1;
      for (k = 0; k < src.length; k++) {
        var s0 = src[k], dx = x - s0[0], dz = z - s0[1], d2 = dx * dx + dz * dz;
        if (d2 > 121) continue;
        var d = Math.sqrt(d2) || 0.01, cs = (dx * s0[2] + dz * s0[3]) / d;
        if (cs <= 0.03) continue;
        var st = Math.ceil(d / 0.07), vis = 1, m;
        for (m = 1; m < st; m++) {
          var ii = Math.floor((s0[0] + dx * m / st - x0) * sx), jj = Math.floor((s0[1] + dz * m / st - z0) * sz);
          if (O[jj * AW + ii]) { vis = 0; break; }
        }
        if (vis) sum += s0[4] * (0.3 + 0.7 * cs) / (2.0 + 0.45 * d2);
      }
      L[j * LW + i] = 1 - Math.exp(-1.25 * sum); tot += L[j * LW + i]; cnt++;
    }
    // luz rebotada: desenfoque amplio dentro de la casa, más un poco del promedio general
    var B2 = new Float32Array(LW * LH), rad = 5, p;
    for (p = 0; p < 2; p++) {
      var srcA = p ? B2 : L, tmp = new Float32Array(LW * LH);
      for (j = 0; j < LH; j++) for (i = 0; i < LW; i++) { var s1 = 0, n1 = 0; for (k = -rad; k <= rad; k++) { var a1 = i + k; if (a1 < 0 || a1 >= LW || !M[j * LW + a1]) continue; s1 += srcA[j * LW + a1]; n1++; } tmp[j * LW + i] = n1 ? s1 / n1 : 0; }
      for (j = 0; j < LH; j++) for (i = 0; i < LW; i++) { var s2 = 0, n2 = 0; for (k = -rad; k <= rad; k++) { var b1 = j + k; if (b1 < 0 || b1 >= LH || !M[b1 * LW + i]) continue; s2 += tmp[b1 * LW + i]; n2++; } B2[j * LW + i] = n2 ? s2 / n2 : 0; }
    }
    var avg = cnt ? tot / cnt : 0;
    for (k = 0; k < LW * LH; k++) L[k] = M[k] ? Math.min(1, 0.62 * L[k] + 0.5 * B2[k] + 0.25 * avg) : -1;
    // los bordes (muros) toman la luz del cuarto vecino para que la interpolación no los oscurezca
    var L2 = new Float32Array(L);
    for (j = 0; j < LH; j++) for (i = 0; i < LW; i++) if (L[j * LW + i] < 0) {
      var s3 = 0, n3 = 0, di, dj;
      for (dj = -2; dj <= 2; dj++) for (di = -2; di <= 2; di++) { var a2 = i + di, b2 = j + dj; if (a2 < 0 || b2 < 0 || a2 >= LW || b2 >= LH) continue; var v = L[b2 * LW + a2]; if (v >= 0) { s3 += v; n3++; } }
      L2[j * LW + i] = n3 ? s3 / n3 : avg;
    }
    return L2;
  }
  function bakeAO(plan, g) {
    var x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    (plan.floors || []).forEach(function (f) { x0 = Math.min(x0, f[0]); z0 = Math.min(z0, f[1]); x1 = Math.max(x1, f[2]); z1 = Math.max(z1, f[3]); });
    x0 -= 2.5; z0 -= 2.5; x1 += 2.5; z1 += 2.5;
    var sx = AW / (x1 - x0), sz = AH / (z1 - z0), R = new Float32Array(AW * AH), G = new Float32Array(AW * AH), B = new Float32Array(AW * AH);
    function rect(arr, r) {
      var i0 = Math.max(0, Math.floor((r[0] - x0) * sx)), i1 = Math.min(AW - 1, Math.ceil((r[2] - x0) * sx)), j0 = Math.max(0, Math.floor((r[1] - z0) * sz)), j1 = Math.min(AH - 1, Math.ceil((r[3] - z0) * sz)), i, j;
      for (j = j0; j < j1; j++) for (i = i0; i < i1; i++) arr[j * AW + i] = 1;
    }
    g.occW.forEach(function (r) { rect(R, r); });
    indoorRects(plan).forEach(function (f) { rect(B, f); });
    g.occF.forEach(function (o) {
      var t = o.t, r = o.r, i, j;
      for (j = 0; j < AH; j++) for (i = 0; i < AW; i++) {
        var x = x0 + (i + 0.5) / sx, z = z0 + (j + 0.5) / sz, lx = x, lz = z;
        if (t) { var dx = x - t.x, dz = z - t.z; if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue; lx = dx * t.c - dz * t.s; lz = dx * t.s + dz * t.c; }
        if (lx > r[0] && lx < r[2] && lz > r[1] && lz < r[3]) G[j * AW + i] = 1;
      }
    });
    function blur(a, rad) { // desenfoque de caja separable, dos pasadas
      var rx = Math.max(1, Math.round(rad * sx)), rz = Math.max(1, Math.round(rad * sz)), tmp = new Float32Array(AW * AH), p, i, j, k, s;
      for (p = 0; p < 2; p++) {
        for (j = 0; j < AH; j++) for (i = 0; i < AW; i++) { s = 0; for (k = -rx; k <= rx; k++) { var ii = Math.min(AW - 1, Math.max(0, i + k)); s += a[j * AW + ii]; } tmp[j * AW + i] = s / (2 * rx + 1); }
        for (j = 0; j < AH; j++) for (i = 0; i < AW; i++) { s = 0; for (k = -rz; k <= rz; k++) { var jj = Math.min(AH - 1, Math.max(0, j + k)); s += tmp[jj * AW + i]; } a[j * AW + i] = s / (2 * rz + 1); }
      }
    }
    var Lt = plan.__wl || (plan.__wl = bakeLight(plan, g, x0, z0, x1, z1));
    blur(R, 0.12); blur(G, 0.1);
    var px = new Uint8Array(AW * AH * 4), n, i, j;
    for (j = 0; j < AH; j++) for (i = 0; i < AW; i++) {
      n = j * AW + i;
      var fx = Math.min(LW - 1.001, Math.max(0, (i + 0.5) * LW / AW - 0.5)), fz = Math.min(LH - 1.001, Math.max(0, (j + 0.5) * LH / AH - 0.5)), ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
      var l = (Lt[iz * LW + ix] * (1 - tx) + Lt[iz * LW + ix + 1] * tx) * (1 - tz) + (Lt[(iz + 1) * LW + ix] * (1 - tx) + Lt[(iz + 1) * LW + ix + 1] * tx) * tz;
      px[n * 4] = Math.min(255, R[n] * 255); px[n * 4 + 1] = Math.min(255, G[n] * 255); px[n * 4 + 2] = B[n] * 255; px[n * 4 + 3] = Math.max(0, Math.min(255, l * 255));
    }
    return { px: px, b: [x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)] };
  }

  /* ---------- shaders ---------- */
  var VS = [
    'attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;attribute float aM;attribute vec2 aU;uniform mat4 uVP;uniform mat4 uLVP;',
    'varying vec3 vP;varying vec3 vN;varying vec4 vC;varying float vM;varying vec4 vS;varying vec2 vU;',
    'void main(){vP=aP;vN=aN;vC=aC;vM=aM;vU=aU;vS=uLVP*vec4(aP+aN*0.035,1.0);gl_Position=uVP*vec4(aP,1.0);}'].join('\n');
  var FS0 = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
    'varying vec3 vP;varying vec3 vN;varying vec4 vC;varying float vM;varying vec4 vS;varying vec2 vU;uniform sampler2D uLm;uniform float uLmOn;uniform sampler2D uX0;uniform sampler2D uX1;uniform float uXOn;' +
    'vec3 X0(vec2 p){return uXOn>0.5?texture2D(uX0,p).rgb-0.5:vec3(0.0);}vec3 X1(vec2 p){return uXOn>0.5?texture2D(uX1,p).rgb-0.5:vec3(0.0);}',
    'uniform vec3 uS;uniform vec3 uAi;uniform vec3 uAe;uniform float uXp;uniform vec3 uL;uniform vec3 uE;uniform vec3 uSky;uniform sampler2D uSh;uniform sampler2D uAo;uniform sampler2D uRf;uniform vec4 uAoB;',
    'uniform float uRoof;uniform float uTx;uniform float uShOn;uniform vec4 uFx;uniform vec2 uRes;uniform mat4 uVQ;uniform sampler2D uDp;uniform float uSo;uniform vec2 uNq;uniform vec4 uCp;uniform vec4 uMp;',
    '#ifdef TXU','uniform sampler2D uTa;uniform sampler2D uTr;','#endif',   // uFx: tamaño de loseta, brillo del piso, pasada de reflejo
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}',
    'float fbm(vec2 p){return 0.5*vn(p)+0.3*vn(p*2.13+7.3)+0.2*vn(p*4.31+1.7);}',
    'uniform sampler2D uSk;uniform float uSkAz;uniform float uSkOn;uniform vec3 uSkT0;uniform vec3 uSkT1;' +
    'vec3 skyc(vec3 d,float b){d=normalize(d);float el=asin(clamp(d.y,-1.0,1.0));float v=clamp((1.5708-el)/1.74533,0.0,1.0);float u=fract(atan(d.x,d.z)/6.28318-uSkAz);' +
    ' vec3 c=texture2D(uSk,vec2(u,v),b).rgb;float w=clamp((c.b-c.r)*4.5,0.0,1.0);return mix(c,c*mix(uSkT0,uSkT1,smoothstep(0.0,0.75,d.y)),w);}',
    'float unpack(vec4 c){return dot(c,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}',
    'float shadow(){if(uShOn<0.5)return 1.0;vec3 p=vS.xyz/vS.w*0.5+0.5;',
    ' if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0)return 1.0;float s=0.0;float ra=h(floor(gl_FragCoord.xy))*6.2832;float cr=cos(ra),sr=sin(ra);',
    ' for(int i=0;i<16;i++){float fi=float(i);if(fi>=uNq.x)break;float rr=sqrt((fi+0.5)/uNq.x)*uTx*2.8;float t=fi*2.39996;vec2 o=vec2(cos(t)*cr-sin(t)*sr,cos(t)*sr+sin(t)*cr)*rr;',
    '  s+=step(p.z-0.0011,unpack(texture2D(uSh,p.xy+o)));}s/=uNq.x;return smoothstep(0.0,1.0,s);}',
    'float ssao(vec3 n){if(uSo<0.5)return uNq.y<0.5?0.93:1.0;float d0=(uVQ*vec4(vP,1.0)).w;float rad=clamp(d0*0.07,0.16,0.5);',   // oclusión ambiental en pantalla: rincones, junto a muebles y bajo repisas
    ' vec3 t=normalize(abs(n.y)<0.9?cross(n,vec3(0.0,1.0,0.0)):cross(n,vec3(1.0,0.0,0.0)));vec3 b=cross(n,t);float ra=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(0.06711056,0.00583715))))*6.2832;float o=0.0;float bs=(0.012+0.006*d0)/max(dot(n,normalize(uE-vP)),0.25);',
    ' for(int i=0;i<16;i++){float fi=float(i);if(fi>=uNq.y)break;float r=(fi+0.5)/uNq.y;float a=fi*2.39996+ra;vec3 dr=(t*cos(a)+b*sin(a))*sqrt(r)+n*sqrt(1.0-r);',
    '  vec3 sp=vP+n*0.015+dr*rad*mix(0.2,1.0,r);vec4 c=uVQ*vec4(sp,1.0);vec2 uv=clamp(c.xy/c.w*0.5+0.5,0.0,1.0);float sd=unpack(texture2D(uDp,uv))*120.0;float dz=c.w-sd;',
    '  o+=smoothstep(bs,bs*2.0,dz)*(1.0-smoothstep(rad,rad*2.5,dz));}return 1.0-o/uNq.y;}',
    'void main(){if(dot(vP,uCp.xyz)+uCp.w<0.0)discard;vec3 n=normalize(vN);vec3 c=vC.rgb;float m=vM;float dist=distance(uE,vP);float up=0.0;',
    ' if(m>-0.4&&m<-0.1){vec3 r=mix(vec3(0.56,0.57,0.56),vec3(0.86,0.86,0.84),smoothstep(-0.5,0.5,reflect(normalize(vP-uE),n).y));',   // espejo
    '  if(dot(uMp.xyz,uMp.xyz)>0.5&&abs(dot(vP,uMp.xyz)+uMp.w)<0.01)r=texture2D(uRf,gl_FragCoord.xy*uRes).rgb*vec3(0.95,0.97,0.96)+0.012;gl_FragColor=vec4(r,1.0);return;}',
    ' float tx=0.0;vec3 nb=n;float trg=0.8;',
    ' if(m>19.5){if(uRoof<0.5)discard;up=1.0;m-=20.0;}',
    ' else if(m>9.5&&m<11.5){if(uRoof<0.5)discard;if(m>10.5){up=1.0;m=4.0;}}',
    ' if(uFx.z>0.5&&vP.y<0.02)discard;',
    ' if(m>8.5&&m<10.5){gl_FragColor=vec4(c,vC.a);return;}',
    ' if(m<-9.5){tx=1.0;',   // mueble con fotos: color, relieve y aspereza reales
    '#ifdef TXU',
    '  c*=texture2D(uTa,vU).rgb;vec3 rl=texture2D(uTr,vU).rgb;trg=rl.b;',
    '#ifdef DRV',
    '  vec3 d1=dFdx(vP),d2=dFdy(vP);vec2 t1=dFdx(vU),t2=dFdy(vU);vec3 p2=cross(d2,n),p1=cross(n,d1);vec3 Tt=p2*t1.x+p1*t2.x,Bt=p2*t1.y+p1*t2.y;',
    '  float iv=inversesqrt(max(max(dot(Tt,Tt),dot(Bt,Bt)),1e-30))*sign(dot(cross(d1,d2),n));vec2 nn=rl.rg*2.0-1.0;nb=normalize(n+(Tt*nn.x-Bt*nn.y)*iv);',
    '#endif',
    '#else',
    '  c*=0.6;',
    '#endif',
    '  m=m<-11.0?16.0:0.0;}',
    ' vec3 V=normalize(uE-vP);float nv=max(dot(V,n),0.0);float fr=pow(1.0-nv,4.0);float sheen=0.0;float spec=0.0;float rf=0.0;float rg=0.85;float gk=0.35;',
    ' float far=1.0-smoothstep(9.0,28.0,dist);float hz=step(0.5,abs(n.y));',
    ' vec2 qv=hz>0.5?vP.xz:vec2(vP.x+vP.z,vP.y);',
    ' if(tx>0.5&&m<0.5){rg=clamp(trg,0.2,1.0);gk=mix(1.1,0.25,smoothstep(0.3,0.8,trg));sheen=0.09*fr;}',
    ' else if(m<0.5&&n.y>0.5&&vP.y<-0.035){vec2 q=vP.xz;c*=0.9+0.07*vn(q*1.3)+0.1*far*h(floor(q*95.0))+0.05*vn(q*13.0);c*=1.0+0.25*X0(q*0.7).g;}',   // asfalto y suelo
    ' else if(m>0.5&&m<1.5){float ts=uFx.x;vec2 g=vP.xz/ts;vec2 f=fract(g);vec2 id=floor(g);',                       // porcelanato
    '  float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y))*ts;float fp=dist*0.0016/max(nv,0.12);float j=smoothstep(0.001,0.004+fp,e);float jk=clamp(0.0045/fp,0.0,1.0);float r=h(id);',
    '  vec2 w=(r>0.5?f.xy:f.yx)+id*3.7;float ve=fbm(vec2(w.x*1.6+fbm(w*2.6)*1.7,w.y*5.5));',
    '  c*=0.95+0.035*r+0.085*(ve-0.5)*(0.4+0.6*far);c*=mix(1.0,mix(0.72,1.0,j),jk);rf=0.4+0.6*j;sheen=0.05*fr;rg=mix(0.6,0.28,j);gk=1.0;',
    '  if(uFx.w>0.0){vec2 q=vec2(dot(vP.xz,vec2(0.55,0.42)),dot(vP.xz,vec2(-0.9,1.2)))+r*5.0;float mv=fbm(q*vec2(0.8,2.2)+fbm(q*0.7)*1.6);float dv=abs(mv-0.5);float vl=1.0-smoothstep(0.0,0.008+dist*0.0015,dv);float v2=1.0-smoothstep(0.0,0.006,abs(fbm(q*3.1+3.0)-0.5));c*=1.0-uFx.w*(0.14*vl+0.06*v2+0.025*(1.0-smoothstep(0.0,0.08,dv)))*(0.4+0.6*far);c*=1.0+uFx.w*0.35*X1(w*0.31).r;}c*=1.0+0.12*X0(vP.xz*0.9).b;}',
    ' else if(m>1.5&&m<2.5){float nr=1.0-clamp(dist/16.0,0.0,1.0);vec2 q=vP.xz;',   // pasto: manchas, zonas secas y hojas
    '  float pa=fbm(q*0.32+5.0);float dr=smoothstep(0.52,0.78,fbm(q*0.21+11.0));',
    '  float gl0=dot(c,vec3(0.3,0.59,0.11));c=mix(vec3(gl0),c,0.50)*vec3(0.86,0.90,0.72);c=mix(c,c*vec3(1.12,1.04,0.80),dr*0.55);c*=0.70+0.26*pa+0.12*vn(q*4.2);',
    '  float bl=h(floor(q*vec2(150.0,52.0)+vec2(0.0,floor(q.x*150.0)*0.37)));c*=1.0-nr*0.30*(bl-0.5)-nr*0.12*(vn(q*31.0)-0.5);',
    '  c*=(0.92+0.08*nv)*(1.0+0.75*X1(q*1.6).g);rg=0.95;gk=0.15;}',
    ' else if(m>2.5&&m<3.5){vec2 g=vP.xz/1.5;vec2 f=fract(g);float e=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y))*1.5;float fp=dist*0.0012/max(nv,0.15);',  // concreto: juntas, manchas y poro
    '  c*=mix(1.0,mix(0.84,1.0,smoothstep(0.003,0.008+fp,e)),hz);float st=fbm(qv*0.45+3.1);',
    '  c*=0.9+0.15*st+0.05*vn(qv*3.0)+0.05*far*(vn(qv*40.0)-0.5)+0.035*far*(h(floor(qv*260.0))-0.5);c*=1.0+0.28*X0(qv*0.9).g;sheen=0.025*fr;rg=0.7;gk=0.5;}',
    ' else if(m>3.5&&m<5.5){c*=0.985+0.015*vn(qv*14.0)+0.02*far*vn(qv*120.0);c*=1.0+0.02*X1(qv*0.7).b;}',
    ' else if(m>5.5&&m<6.5){vec2 q=hz>0.5?vP.xz:vec2(vP.y,vP.x+vP.z);',                                         // madera: veta a lo largo
    '  float wv=fbm(vec2(q.x*1.2,q.y*34.0)+fbm(q*vec2(0.6,3.5))*2.4);float st=vn(vec2(q.x*5.0,q.y*240.0));',
    '  c*=0.86+(0.18*(wv-0.5)+0.05*(st-0.5))*(0.35+0.65*far)+0.03;c*=1.0+0.42*X0(vec2(q.x*0.6,q.y*1.9)).r;sheen=0.07*fr;rg=0.45;gk=0.8;}',
    ' else if(m>6.5&&m<7.5){vec2 q=hz>0.5?vP.xz:vec2(vP.x+vP.z,vP.y);c*=0.97+0.035*vn(q*7.0)+0.035*far*(vn(q*85.0)-0.5)+0.02*far*sin(q.x*900.0)*sin(q.y*900.0);sheen=0.09*fr;rg=0.98;gk=0.1;}',                        // tela
    ' else if(m>7.5&&m<8.5){vec2 q=vP.xz+vP.yy*1.3;c*=0.80+0.08*vn(q*55.0)+0.06*far*h(floor(q*300.0))+0.08*vn(q*9.0);c*=1.0+1.1*X0(q*1.6).b;sheen=0.2*fr;rg=0.3;gk=1.0;}', // granito
    ' else if(m>11.5&&m<12.5){float rh=0.17;float row=floor(qv.y/rh);float bw=0.36+0.34*h(vec2(row,9.0));float bx=(qv.x+h(vec2(row,3.0))*0.7)/bw;',   // piedra en hiladas
    '  vec2 f=vec2(fract(bx)*bw,fract(qv.y/rh)*rh);float e=min(min(f.x,bw-f.x),min(f.y,rh-f.y));float r=h(vec2(floor(bx),row));',
    '  c*=mix(1.0,(0.70+0.52*r*r+0.14*(vn(qv*26.0)-0.5))*mix(0.5,1.0,smoothstep(0.0,0.01,e)),0.3+0.7*far);c*=1.0+0.3*X0(qv*1.2+r*3.1).g;}',
    ' else if(m>12.5&&m<13.5){float pw=0.2;float pl=1.2;float cl=floor(vP.x/pw);float zz=vP.z+h(vec2(cl,1.0))*pl;float r=h(vec2(cl,floor(zz/pl)));',  // duela de porcelanato
    '  vec2 f=vec2(fract(vP.x/pw)*pw,fract(zz/pl)*pl);float e=min(min(f.x,pw-f.x),min(f.y,pl-f.y));',
    '  float gr=fbm(vec2(zz*1.4+r*20.0,vP.x*42.0)+fbm(vec2(zz*0.8,vP.x*5.0)+r*9.0)*2.2);',
    '  c*=mix(1.0,(0.84+0.18*r+0.22*(gr-0.5))*mix(0.62,1.0,smoothstep(0.0,0.004,e)),0.3+0.7*far);c*=1.0+0.55*X0(vec2(zz*0.6+r*7.3,vP.x*1.7)).r;sheen=0.06*fr;rg=0.42;gk=0.9;}',
    ' else if(m>13.5&&m<14.5){c*=0.96+0.05*(vn(qv*38.0)-0.5)*far+0.05*(vn(qv*150.0)-0.5)*far+0.02*vn(qv*2.2);c*=1.0+0.07*X1(qv*1.1).b;}', // estuco
    ' else if(m>14.5&&m<15.5){float ph=0.105;float row=floor(vP.z/ph);float xx=vP.x+mod(row,2.0)*ph;',          // adoquín
    '  vec2 f=vec2(fract(xx/0.21)*0.21,fract(vP.z/ph)*ph);float e=min(min(f.x,0.21-f.x),min(f.y,ph-f.y));',
    '  c*=mix(1.0,(0.84+0.26*h(vec2(floor(xx/0.21),row)))*mix(0.66,1.0,smoothstep(0.0,0.007,e)),far);c*=0.94+0.1*vn(vP.xz*0.9);}',
    ' else if(m>15.5&&m<16.5){vec3 R=reflect(-V,n);c*=0.66+0.55*smoothstep(-0.4,0.9,R.y);rg=0.28;gk=1.6;sheen=0.14*fr;}', // acero y espejo
    ' else if(m>16.5&&m<17.5){vec2 g=vec2(qv.x/0.3,qv.y/0.6);vec2 f=fract(g);float e=min(min(f.x,1.0-f.x)*0.3,min(f.y,1.0-f.y)*0.6);',   // azulejo de muro
    '  c*=0.95+0.07*h(floor(g))+0.05*(fbm(qv*5.0)-0.5);c*=mix(1.0,mix(0.74,1.0,smoothstep(0.0,0.006,e)),0.3+0.7*far);sheen=0.12*fr;rg=0.22;gk=1.0;}',
    ' else if(m>17.5&&m<18.5){float ve=fbm(qv*3.0+fbm(qv*1.3)*3.0);c*=0.93+0.06*(ve-0.5)-0.05*smoothstep(0.46,0.5,ve)*(1.0-smoothstep(0.5,0.54,ve));c*=1.0+0.55*X1(qv*0.8).r;sheen=0.2*fr;rg=0.22;gk=1.0;}', // mármol
    ' else if(m>18.5&&m<19.5){float rh=0.4;float row=floor(qv.y/rh);float bx=(qv.x+mod(row,2.0)*0.3)/0.6;',   // cantera en placas
    '  vec2 f=vec2(fract(bx)*0.6,fract(qv.y/rh)*rh);float e=min(min(f.x,0.6-f.x),min(f.y,rh-f.y));float r=h(vec2(floor(bx),row));',
    '  c*=mix(1.0,(0.9+0.16*r+0.07*(fbm(qv*7.0)-0.5))*mix(0.7,1.0,smoothstep(0.0,0.008,e)),0.3+0.7*far);c*=1.0+0.25*X0(qv*1.2+r*2.3).g;}',
    ' if(hz<0.5&&(m>3.5&&m<5.5||m>13.5&&m<14.5||m>11.5&&m<12.5||m>18.5&&m<19.5)){float ow=1.0-texture2D(uAo,(vP.xz-n.xz*0.3-uAoB.xy)*uAoB.zw).b*uRoof;',   // intemperie: pie del muro y escurrimientos
    '  float gb=(1.0-smoothstep(0.0,0.45+0.25*vn(qv*1.7),vP.y))*(0.55+0.45*vn(qv*6.0));float sk=smoothstep(0.55,0.9,vn(vec2(qv.x*9.0,vP.y*0.7)))*smoothstep(0.3,1.4,vP.y)*0.5;',
    '  c*=1.0-ow*(0.16*gb+0.05*sk+0.035*(fbm(qv*0.8)-0.5));}',                                 // pintura de muro y plafón
    ' vec4 A0=texture2D(uAo,(vP.xz-uAoB.xy)*uAoB.zw);vec3 a0=A0.rgb;vec4 A1=texture2D(uAo,(vP.xz+n.xz*0.22-uAoB.xy)*uAoB.zw);float ao=1.0;',
    ' if(n.y>0.5){ao=1.0-0.44*a0.r-0.52*a0.g*step(vP.y,0.03);}',
    ' else if(n.y<-0.5){ao=1.0-0.34*a0.r;}',
    ' else{ao=1.0-0.42*A1.r-0.32*A1.g*(1.0-smoothstep(0.0,0.75,vP.y));ao*=mix(0.86,1.0,smoothstep(0.0,0.3,vP.y));',
    '  ao*=mix(1.0,0.9,smoothstep(2.05,2.5,vP.y)*uRoof*a0.b);}',
    ' ao=mix(ao,1.0,up);float nl=max(dot(nb,uL),0.0);float sh=(nl>0.0||sheen>0.0||m<-0.5||vC.a<0.9)?shadow():1.0;if(n.y<0.5)sh*=1.0-smoothstep(2.2,2.4,vP.y)*uRoof*a0.b*(1.0-up);float hemi=0.5+0.5*nb.y;',   // la sombra solo se calcula donde se usa
    ' float side=0.5+0.5*dot(nb,vec3(-0.55,0.0,0.83));',
    ' float ind=mix(A1.b,A0.b,hz)*uRoof*(1.0-up);float wl=mix(A1.a,A0.a,hz);',
    ' float lc=dot(c,vec3(0.3,0.59,0.11));c=mix(vec3(lc),c,mix(0.78,0.72,tx))*mix(0.93,1.0,tx);vec3 al=pow(c,vec3(2.2));',   // colores más sobrios, como pintura real
    ' vec3 ambO=mix(vec3(0.21,0.205,0.19),vec3(0.27,0.33,0.45),hemi)*(0.82+0.18*side);',                         // cielo
    ' vec3 ambI=vec3(1.02,0.965,0.88)*(0.40+0.92*wl)*(0.84+0.16*hemi)*(0.93+0.07*side);',                        // interior: manda la luz de las ventanas
    ' float so=ssao(n);so=mix(so,1.0,up);vec3 amb=mix(ambO,ambI,ind)*ao*ao*(0.12+0.88*so*so);',
    ' if(uLmOn>0.5&&vU.x>=0.0&&tx<0.5){vec3 lm=texture2D(uLm,vU).rgb;lm*=lm;lm*=lm*1.42;lm=mix(vec3(dot(lm,vec3(0.3,0.59,0.11))),lm,0.62)*vec3(1.02,1.0,0.97);float ir=mix(A1.b,A0.b,hz)*(1.0-up);',   // luz horneada (cielo y rebotes, ya con sus sombras suaves)
    '  vec3 li=pow(max(lm,vec3(0.0003))/0.0165,vec3(0.66))*vec3(0.80,0.785,0.76);li/=1.0+0.3*max(dot(li,vec3(0.33))-0.75,0.0);',   // adentro: el ojo se acostumbra, como la exposición de una foto
    '  float eo=texture2D(uAo,(uE.xz-uAoB.xy)*uAoB.zw).b;vec3 lo=max(lm,pow(max(mix(vec3(dot(lm,vec3(0.3,0.59,0.11))),lm,0.45),vec3(0.0003))*2.0,vec3(0.46))*0.6);vec3 lb=mix(lo,li,ir*uRoof*mix(0.3,1.0,eo));if(uRoof<0.5)lb=mix(lb,ambO*ao,ir);amb=lb*(0.66+0.34*so);}',
    ' if(tx>0.5){vec2 q=(vP.xz-uAoB.xy)*uAoB.zw,e=0.55*uAoB.zw;vec2 gd=vec2(texture2D(uAo,q+vec2(e.x,0.0)).a-texture2D(uAo,q-vec2(e.x,0.0)).a,texture2D(uAo,q+vec2(0.0,e.y)).a-texture2D(uAo,q-vec2(0.0,e.y)).a);',
    '  float gl=length(gd);float dl=dot(nb.xz,gd)/max(gl,0.02);amb*=mix(1.0,(1.12+0.5*dl*min(1.0,gl*5.0)+0.22*nb.y),ind);}',
    ' amb*=mix(uAe,uAi,ind);',   // fuerza y tono de la luz ambiente (1 = como siempre)
    '#ifdef NLZ',
    ' for(int i=0;i<NLZ;i++){if(float(i)>=uQn)break;vec4 q=uQ[i];vec4 qb=uQb[i];vec3 ld=q.xyz-vP;float d2=dot(ld,ld);',   // lámparas encendidas: alumbran solo su cuarto
    '  float qi=step(qb.x,vP.x)*step(qb.y,vP.z)*step(vP.x,qb.z)*step(vP.z,qb.w);amb+=uQc[i]*qi*(0.18+0.82*max(dot(n,ld)/sqrt(d2+0.0001),0.0))*(0.45+0.55*so)/(1.0+d2*q.w);}',
    '#endif',
    ' vec3 col=al*(amb+uS*nl*sh*mix(1.0,1.15,ind)*(0.75+0.25*so));',
    ' {vec3 Hh=normalize(uL+V);float nh=max(dot(nb,Hh),0.0);float a2=rg*rg*rg*rg;float dd=nh*nh*(a2-1.0)+1.0;float Dg=min(a2/(3.1416*dd*dd),60.0);',
    '  float Fs=0.04+0.96*pow(1.0-max(dot(Hh,V),0.0),5.0);spec+=Dg*Fs*nl*gk*0.32;}',
    ' col+=spec*sh*vec3(1.2,1.1,0.95)+sheen*(0.3+0.7*sh)*mix(vec3(1.0),al*2.0,0.3);',
    ' if(m<-0.5){vec3 R=reflect(-V,n);float F=0.04+0.96*pow(1.0-nv,5.0);float ry=R.y;',          // materiales de auto: reflejo del entorno
    '  vec3 hzc=pow(uSky,vec3(2.2))*1.25;vec3 zc=vec3(0.16,0.30,0.62);vec3 env=mix(hzc,zc,smoothstep(0.02,0.7,ry));if(uSkOn>0.5)env=pow(skyc(R,1.5),vec3(2.2))*1.3;',
    '  vec3 gc=vec3(0.075,0.072,0.07)*(0.7+0.5*sh);env=mix(gc,env,smoothstep(-0.03,0.02,ry));',
    '  env+=vec3(0.9,0.92,0.95)*0.35*(1.0-smoothstep(0.0,0.06,abs(ry-0.01)));env+=0.12*smoothstep(0.55,0.9,ry)*(0.6+0.4*vn(R.xz*3.0));',
    '  float sd=max(dot(R,uL),0.0);vec3 sun=vec3(1.0,0.96,0.88)*(pow(sd,600.0)*14.0+pow(sd,60.0)*0.6)*sh;',
    '  if(m>-1.5){float k=0.05+0.95*F;float fl=(h(floor(vP.xy*1400.0+vP.zz*900.0))-0.5)*(1.0-smoothstep(0.8,4.0,dist));',   // pintura metálica con barniz
    '   col=col*(1.0+0.35*fl)*(1.0-0.5*k)+env*k*0.9+sun+al*env*0.18+al*pow(sd,18.0)*0.5*sh;}',
    '  else if(m>-2.5){col=env*mix(vec3(0.85),al*1.4,0.5)*1.1+sun*1.2;}',                                        // cromo y aluminio
    '  else if(m>-3.5){float k=0.04+0.96*F;col=col*0.6*(1.0-k)+env*k*0.85+sun*0.9;}',                           // plástico negro brillante
    '  else if(m>-4.5){col*=0.9+0.16*vn(vP.xz*90.0+vP.yy*70.0);col+=env*0.025*(1.0+3.0*F);}',                    // plástico texturizado
    '  else if(m>-5.5){col*=0.92+0.1*vn(vec2(vP.y*40.0,(vP.x+vP.z)*40.0));col+=env*0.02*(1.0+4.0*F)+sun*0.04;}',  // hule
    '  else{float tr=max(dot(-n,uL),0.0)*sh;col*=0.94+0.12*vn(vP.xz*40.0+vP.yy*25.0);',                          // hoja: cera brillante y luz que la atraviesa
    '   col+=al*vec3(0.8,1.0,0.45)*tr*0.8+env*vec3(0.9,1.0,0.8)*0.02*(1.0+3.0*F)+sun*0.12;}}',
    ' col*=mix(0.92,0.74,ind)*uXp;col=clamp((col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14),0.0,1.0);col=pow(col,vec3(0.4545));float lu=dot(col,vec3(0.3,0.59,0.11));col=mix(vec3(lu),col,0.97);col=mix(col,col*col*(3.0-2.0*col),0.22);col*=mix(vec3(0.985,0.995,1.025),vec3(1.025,1.0,0.965),smoothstep(0.2,0.8,lu));',                                               // mapeo de tonos y gamma
    ' if(uFx.z<0.5&&uFx.y>0.0&&rf>0.0&&n.y>0.5&&abs(vP.y)<0.02){vec2 uv=gl_FragCoord.xy*uRes;',                 // reflejo en el piso
    '  vec3 r=texture2D(uRf,uv).rgb*0.3+texture2D(uRf,uv+vec2(0.0,2.5)*uRes).rgb*0.2+texture2D(uRf,uv-vec2(0.0,2.5)*uRes).rgb*0.2',
    '   +texture2D(uRf,uv+vec2(1.5,5.5)*uRes).rgb*0.15+texture2D(uRf,uv-vec2(1.5,5.5)*uRes).rgb*0.15;',
    '  col=mix(col,r,clamp((0.03+0.62*fr)*rf*uFx.y,0.0,0.7));}',
    ' float al2=vC.a;if(al2<0.9){vec3 Rg=reflect(-V,n);float sk=smoothstep(-0.25,0.65,Rg.y);float fx=smoothstep(3.5,9.0,dist);',   // vidrio: de lejos refleja el cielo y se ve oscuro como en las fotos
    '  vec3 rs=uSkOn>0.5?skyc(Rg,0.5)*0.92:mix(uSky,vec3(0.56,0.66,0.78),0.45);vec3 rc=mix(vec3(0.15,0.17,0.19),rs,sk);col=mix(col,rc,(0.25+0.5*fx)*(0.55+0.45*fr));',
    '  col+=vec3(1.0,0.96,0.88)*pow(max(dot(Rg,uL),0.0),60.0)*0.6*sh;al2=min(0.93,al2+0.3*fr+0.55*fx);',
    '  float ein=texture2D(uAo,(uE.xz-uAoB.xy)*uAoB.zw).b*uRoof*step(uE.y,2.6);float vy=clamp((vP.y-0.4)/2.0,0.0,1.0);float bo=min(texture2D(uAo,(vP.xz+n.xz*0.35-uAoB.xy)*uAoB.zw).b,texture2D(uAo,(vP.xz-n.xz*0.35-uAoB.xy)*uAoB.zw).b);ein*=(1.0-abs(n.y))*(1.0-smoothstep(0.3,0.7,bo));',
    '  col=mix(col,mix(vec3(0.93,0.95,0.92),vec3(1.0),vy),ein*0.94);al2=mix(al2,0.50+0.25*fr,ein);}',
    ' col=mix(col,uSky,0.85*smoothstep(38.0,95.0,dist));col+=(h(gl_FragCoord.xy*0.731+vec2(dist))-0.5)*0.016;',
    ' if(uFx.z<0.5){vec2 sc=gl_FragCoord.xy*uRes-0.5;col*=1.0-0.2*dot(sc,sc);}',                               // viñeta suave de lente
    ' gl_FragColor=vec4(col,al2);}'].join('\n');
  var VS2 = 'attribute vec3 aP;attribute float aM;uniform mat4 uLVP;uniform float uRoof;' +
    'void main(){if(((aM>9.5&&aM<11.5)||aM>19.5||(aM>4.5&&aM<5.5))&&uRoof<0.5){gl_Position=vec4(2.0,2.0,2.0,1.0);}else{gl_Position=uLVP*vec4(aP,1.0);}}';
  var FS2 = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'void main(){float d=gl_FragCoord.z;vec4 e=fract(d*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);gl_FragColor=e;}';

  var VSD = 'attribute vec3 aP;attribute float aM;uniform mat4 uVP;uniform float uRoof;varying float vD;' +
    'void main(){gl_Position=uVP*vec4(aP,1.0);vD=gl_Position.w;if(((aM>9.5&&aM<11.5)||aM>19.5)&&uRoof<0.5)gl_Position=vec4(2.0,2.0,2.0,1.0);}';
  var FSD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'varying float vD;void main(){float d=clamp(vD/120.0,0.0,0.9999);vec4 e=fract(d*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);gl_FragColor=e;}';
  // profundidad previa: el sombreado caro corre una sola vez por pixel (lo que queda al frente)
  var FSZ = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\ninvariant gl_FragCoord;\n' +
    'varying vec3 vP;varying float vM;uniform float uRoof;uniform float uPs;uniform vec4 uCp;void main(){if(dot(vP,uCp.xyz)+uCp.w<0.0)discard;float m=vM;if(m>19.5){if(uRoof<0.5)discard;}else if(m>9.5&&m<11.5){if(uRoof<0.5)discard;}if(uPs>0.5&&vP.y<0.02)discard;gl_FragColor=vec4(0.0);}';
  var VS3 = 'attribute vec2 aQ;varying vec2 vQ;void main(){vQ=aQ;gl_Position=vec4(aQ,0.0,1.0);}';
  var FS3 = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'varying vec2 vQ;uniform vec3 uH;uniform vec3 uZ;uniform vec2 uK;uniform vec2 uC;uniform mat4 uIV;' +
    'uniform sampler2D uSk;uniform float uSkAz;uniform float uSkOn;uniform vec3 uSkT0;uniform vec3 uSkT1;' +
    'vec3 skyc(vec3 d,float b){d=normalize(d);float el=asin(clamp(d.y,-1.0,1.0));float v=clamp((1.5708-el)/1.74533,0.0,1.0);float u=fract(atan(d.x,d.z)/6.28318-uSkAz);' +
    ' vec3 c=texture2D(uSk,vec2(u,v),b).rgb;float w=clamp((c.b-c.r)*4.5,0.0,1.0);return mix(c,c*mix(uSkT0,uSkT1,smoothstep(0.0,0.75,d.y)),w);}' +
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y);}' +
    'float fbm(vec2 p){return 0.5*vn(p)+0.27*vn(p*2.13+7.3)+0.15*vn(p*4.31+1.7)+0.08*vn(p*8.7+4.1);}' +
    'void main(){float t=(vQ.y-uK.x)*uK.y;vec3 c=mix(uH,uZ,smoothstep(0.0,0.75,t));' +
    ' if(t>0.015){float az=uC.x-atan(vQ.x*uC.y);vec2 p=vec2(sin(az),cos(az))/(t+0.16)*0.62+vec2(3.7,1.9);' +
    '  float k=smoothstep(0.50,0.74,fbm(p))*smoothstep(0.015,0.2,t);c=mix(c,vec3(1.0,1.0,0.99),k*0.82);}' +
    ' if(uSkOn>0.5){vec4 a=uIV*vec4(vQ,-1.0,1.0);vec4 b=uIV*vec4(vQ,1.0,1.0);c=skyc(b.xyz/b.w-a.xyz/a.w,0.0);}' +   // cielo de Blender
    ' c*=1.0-0.05*dot(vQ,vQ);gl_FragColor=vec4(c,1.0);}';

  // acabado de cámara: brillo suave alrededor de lo muy claro (ventanas, cielo) y orillas suavizadas si el equipo no las suaviza
  var PH = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  var VSP = 'attribute vec2 aQ;varying vec2 vU;void main(){vU=aQ*0.5+0.5;gl_Position=vec4(aQ,0.0,1.0);}';
  var FST = PH + 'varying vec2 vU;uniform sampler2D uT;uniform vec2 uPx;' +
    'vec3 b(vec2 o){vec3 c=texture2D(uT,vU+o*uPx).rgb;float l=min(min(c.r,c.g),c.b);return c*smoothstep(0.86,0.985,l);}' +
    'void main(){gl_FragColor=vec4((b(vec2(-1.0,-1.0))+b(vec2(1.0,-1.0))+b(vec2(-1.0,1.0))+b(vec2(1.0,1.0)))*0.25,1.0);}';
  var FSB = PH + 'varying vec2 vU;uniform sampler2D uT;uniform vec2 uPx;' +
    'void main(){vec3 c=texture2D(uT,vU).rgb*0.25;' +
    ' c+=(texture2D(uT,vU+vec2(1.5,0.0)*uPx).rgb+texture2D(uT,vU-vec2(1.5,0.0)*uPx).rgb+texture2D(uT,vU+vec2(0.0,1.5)*uPx).rgb+texture2D(uT,vU-vec2(0.0,1.5)*uPx).rgb)*0.125;' +
    ' c+=(texture2D(uT,vU+vec2(1.5,1.5)*uPx).rgb+texture2D(uT,vU-vec2(1.5,1.5)*uPx).rgb+texture2D(uT,vU+vec2(1.5,-1.5)*uPx).rgb+texture2D(uT,vU-vec2(1.5,-1.5)*uPx).rgb)*0.0625;' +
    ' gl_FragColor=vec4(c,1.0);}';
  var FSC = PH + 'varying vec2 vU;uniform sampler2D uC;uniform sampler2D uA;uniform sampler2D uB;uniform vec2 uPx;uniform float uAA;uniform float uBl;' +
    'float lu(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}' +
    'vec3 T(vec2 p){return texture2D(uC,p).rgb;}' +
    'vec3 fxaa(vec2 p){vec3 m=T(p);float lN=lu(T(p+vec2(-1.0,-1.0)*uPx)),lE=lu(T(p+vec2(1.0,-1.0)*uPx)),lW=lu(T(p+vec2(-1.0,1.0)*uPx)),lS=lu(T(p+vec2(1.0,1.0)*uPx)),lM=lu(m);' +
    ' float mn=min(lM,min(min(lN,lE),min(lW,lS))),mx=max(lM,max(max(lN,lE),max(lW,lS)));if(mx-mn<max(0.04,mx*0.12))return m;' +
    ' vec2 d=vec2(-((lN+lE)-(lW+lS)),(lN+lW)-(lE+lS));float r=max((lN+lE+lW+lS)*0.03125,1.0/128.0);d=clamp(d/(min(abs(d.x),abs(d.y))+r),-8.0,8.0)*uPx;' +
    ' vec3 a=0.5*(T(p+d*(-1.0/6.0))+T(p+d*(1.0/6.0)));vec3 b=a*0.5+0.25*(T(p-d*0.5)+T(p+d*0.5));float lb=lu(b);return (lb<mn||lb>mx)?a:b;}' +
    'void main(){vec3 c=uAA>0.5?fxaa(vU):T(vU);vec3 bl=texture2D(uA,vU).rgb*0.45+texture2D(uB,vU).rgb*0.75;' +
    ' c=c+bl*uBl*(1.0-c*0.5);c=mix(c,c*c*(3.0-2.0*c),0.18);float y=lu(c);c=mix(vec3(y),c,1.04);gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}';

  // lámparas encendidas: muebles con o.luz (fuerza). Cada una alumbra hasta los muros de su cuarto.
  var LAMPMAX = 12, LAMPY = { plafon: 2.3, buro: 0.85, luz: 2.1 };
  function lamps(plan) {
    if (plan.__lamps) return plan.__lamps;
    var out = [], fit = null;
    (plan.items || []).forEach(function (it, k) {
      var o = it[4] || {}; if (!(o.luz > 0) || out.length >= LAMPMAX) return;
      fit = fit || fitPlan(plan);
      var x = fit.pos[k][0], z = fit.pos[k][1], b = [x - 9, z - 9, x + 9, z + 9];
      (plan.walls || []).forEach(function (w) {
        if ((w.h || 2.5) < 1.9) return;
        var a = w.ax === 'x' ? x : z, d = w.ax === 'x' ? z : x, i = w.ax === 'x' ? 1 : 0, t = (w.t || 0.12) / 2 + 0.03;
        if (a < w.from || a > w.to || (w.open || []).some(function (op) { return op.kind === 'gap' && a > op.from && a < op.to && op.to - op.from > 1.6; })) return;
        if (w.c > d) b[i + 2] = Math.min(b[i + 2], w.c - t + 0.05); else b[i] = Math.max(b[i], w.c + t - 0.05);
      });
      var c = hex(o.luzc || '#ffd9a8').map(function (v) { return Math.pow(v, 2.2) * 1.5 * o.luz; });
      out.push({ p: [x, (o.yy || 0) + (o.e ? o.e[1] : 1) * (o.y != null ? o.y - (it[0] === 'plafon' ? 0.15 : 0) : LAMPY[it[0]] || 1.8), z, 0.32], c: c, b: b, s: !!o.s });
    });
    return (plan.__lamps = out);
  }
  var MIRROR = new Float32Array([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); // el plano se dibuja como se ve desde la calle
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // cielo hecho en Blender (modelo de cielo físico con nubes), compartido por todas las casas
  function loadSky(cb) {
    if (SKYI) { cb(); return; }
    skyQ.push(cb); if (skyQ.length > 1) return;
    var fin = function () { var q = skyQ; skyQ = []; q.forEach(function (f) { f(); }); };
    if (window.GR_CIELO) { SKYI = window.GR_CIELO; fin(); return; }
    if (typeof Image === 'undefined') return;
    var im = new Image(); im.onload = function () { SKYI = im; ldOk('sky'); fin(); }; im.onerror = function () { ldOk('sky'); skyQ = []; }; im.src = KBASE + 'cielo.jpg?v=' + LUZV;
  }
  var TXI = null, txQ = [];
  function loadTx(cb) {   // texturas de detalle hechas en Blender: tx0 (madera, concreto, granito) y tx1 (mármol, pasto, aplanado)
    if (TXI) { cb(); return; }
    txQ.push(cb); if (txQ.length > 1) return;
    var fin = function () { var q = txQ; txQ = []; q.forEach(function (f) { f(); }); };
    if (window.GR_TX) { TXI = window.GR_TX; fin(); return; }
    if (typeof Image === 'undefined') return;
    var a = new Image(), b = new Image(), n = 0, ok = function () { if (++n === 2) { TXI = [a, b]; fin(); } };
    a.onload = function () { ldOk('tx0'); ok(); }; b.onload = function () { ldOk('tx1'); ok(); };
    a.onerror = function () { ldOk('tx0'); }; b.onerror = function () { ldOk('tx1'); }; a.src = KBASE + 'tx0.jpg?v=' + LUZV; b.src = KBASE + 'tx1.jpg?v=' + LUZV;
  }
  /* ---------- visor ---------- */
  function GRVisor(canvas, plan, hooks) {
    hooks = hooks || {};
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false }) || canvas.getContext('experimental-webgl');
    if (!gl) { ldHide(); if (hooks.onFail) hooks.onFail(); return null; }

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function prog(vs, fs) {
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    }
    var pr, pr2, pr3, prD = null, VEC = null;
    // equipos chicos (celular, tableta o poca memoria): fotos de muebles a la mitad
    var TXU = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) >= 10, DRV = gl.getExtension('OES_standard_derivatives'), ANI = gl.getExtension('EXT_texture_filter_anisotropic');
    var prZ = null, LZ = (window.TOUR && window.TOUR.luz) || {}, NL = 0;
    // lámparas encendidas (muebles con opción luz): el sombreado solo las lleva si la casa tiene alguna
    (hooks.edit ? [] : (window.TOUR && window.TOUR.levels) || []).forEach(function (l) { NL = Math.max(NL, lamps(l.plan).length); });
    if (hooks.edit) NL = LAMPMAX;
    var FS = NL ? FS0.replace('uniform vec3 uS;', 'uniform vec3 uS;\n#define NLZ ' + NL + '\nuniform vec4 uQ[NLZ];uniform vec3 uQc[NLZ];uniform vec4 uQb[NLZ];uniform float uQn;') : FS0;
    if (hooks.edit) FS = FS.replace('smoothstep(38.0,95.0,dist)', 'smoothstep(38.0,95.0,dist)*step(-0.5,uFx.z)');   // con la ciudad a la vista, alejarse no deslava la casa
    FS = (DRV ? '#extension GL_OES_standard_derivatives : enable\n#define DRV\n' : '') + (TXU ? '#define TXU\n' : '') + FS;
    try {   // con gl_Position invariante la profundidad previa y la final salen idénticas; si el equipo no lo acepta, se dibuja como siempre
      if (window.GR_NOZ) throw 0;
      var VSI = 'invariant gl_Position;\n' + VS, FSI = FS.replace('#endif\n', '#endif\ninvariant gl_FragCoord;\n');
      pr = prog(VSI, FSI); var pz = gl.createProgram(); gl.attachShader(pz, sh(gl.VERTEX_SHADER, VSI)); gl.attachShader(pz, sh(gl.FRAGMENT_SHADER, FSZ));
      ['aP', 'aN', 'aC', 'aM', 'aU'].forEach(function (n) { var l = gl.getAttribLocation(pr, n); if (l >= 0) gl.bindAttribLocation(pz, l, n); });
      gl.linkProgram(pz); if (!gl.getProgramParameter(pz, gl.LINK_STATUS)) throw 0;
      prZ = pz;
    } catch (err) { prZ = null; pr = null; }
    try { pr = pr || prog(VS, FS); pr2 = prog(VS2, FS2); pr3 = prog(VS3, FS3); } catch (err) { if (window.console) console.error(err); ldHide(); if (hooks.onFail) hooks.onFail(); return null; }
    function U(p, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); return o; }
    function A(p, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getAttribLocation(p, n); }); return o; }
    try { prD = prog(VSD, FSD); } catch (err) { prD = null; }
    var u1 = U(pr, ['uVP', 'uLVP', 'uL', 'uE', 'uSky', 'uSh', 'uAo', 'uRf', 'uAoB', 'uRoof', 'uTx', 'uShOn', 'uFx', 'uRes', 'uVQ', 'uDp', 'uSo', 'uCp', 'uMp', 'uLm', 'uLmOn', 'uSk', 'uSkAz', 'uSkOn', 'uSkT0', 'uSkT1', 'uX0', 'uX1', 'uXOn', 'uS', 'uAi', 'uAe', 'uXp', 'uQn', 'uQ[0]', 'uQc[0]', 'uQb[0]', 'uTa', 'uTr', 'uNq']), a1 = A(pr, ['aP', 'aN', 'aC', 'aM', 'aU']);
    var uZ = prZ ? U(prZ, ['uVP', 'uRoof', 'uPs', 'uCp']) : null;
    if (prZ) ['aP', 'aN', 'aC', 'aM', 'aU'].forEach(function (n) { if (gl.getAttribLocation(prZ, n) !== a1[n]) { prZ = null; } });
    var uD = prD ? U(prD, ['uVP', 'uRoof']) : null, aD = prD ? A(prD, ['aP', 'aN', 'aC', 'aM']) : null;
    var u2 = U(pr2, ['uLVP', 'uRoof']), a2 = A(pr2, ['aP', 'aN', 'aC', 'aM']);
    var prP = null, pp = null, blK = 0.5;   // acabado de cámara
    try { prP = { t: prog(VSP, FST), b: prog(VSP, FSB), c: prog(VSP, FSC) }; } catch (err) { prP = null; }
    var msaa = false; try { msaa = gl.getContextAttributes().antialias && gl.getParameter(gl.SAMPLES) > 0; } catch (e) {}
    function rt(w, h, fbo) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      var fm = fbo ? gl.RGBA : gl.RGB;   // RGBA: único formato que WebGL1 garantiza como destino
      gl.texImage2D(gl.TEXTURE_2D, 0, fm, w, h, 0, fm, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var f = null; if (fbo) { f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fb'); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
      return { t: t, f: f, w: w, h: h };
    }
    function post() {
      if (!prP || pp === false || window.GR_NOPOST) return;
      var w = canvas.width, h = canvas.height;
      try {
        if (!pp || pp.w !== w || pp.h !== h) {
          if (pp) [pp.C, pp.A, pp.B].forEach(function (r) { gl.deleteTexture(r.t); if (r.f) gl.deleteFramebuffer(r.f); });
          gl.activeTexture(gl.TEXTURE6);
          pp = { w: w, h: h, C: rt(w, h, false), A: rt(Math.max(2, w >> 2), Math.max(2, h >> 2), true), B: rt(Math.max(2, w >> 3), Math.max(2, h >> 3), true) };
        }
      } catch (e) { pp = false; return; }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(false);
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, pp.C.t); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufQ);
      function pass(p, dst, src, px) {
        gl.useProgram(p); var l = gl.getAttribLocation(p, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : w, dst ? dst.h : h);
        gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(gl.getUniformLocation(p, 'uT'), 6);
        gl.uniform2f(gl.getUniformLocation(p, 'uPx'), 1 / px.w, 1 / px.h);
        return p;
      }
      pass(prP.t, pp.A, pp.C, pp.C); gl.drawArrays(gl.TRIANGLES, 0, 3);
      pass(prP.b, pp.B, pp.A, pp.A); gl.drawArrays(gl.TRIANGLES, 0, 3);
      var c = pass(prP.c, null, pp.C, pp.C);
      gl.uniform1i(gl.getUniformLocation(c, 'uC'), 6);
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, pp.A.t); gl.uniform1i(gl.getUniformLocation(c, 'uA'), 7);
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, pp.B.t); gl.uniform1i(gl.getUniformLocation(c, 'uB'), 5);
      gl.uniform1f(gl.getUniformLocation(c, 'uAA'), msaa ? 0 : 1); gl.uniform1f(gl.getUniformLocation(c, 'uBl'), blK);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthMask(true);
    }
    var u3 = U(pr3, ['uH', 'uZ', 'uK', 'uC', 'uIV', 'uSk', 'uSkAz', 'uSkOn', 'uSkT0', 'uSkT1']), a3 = gl.getAttribLocation(pr3, 'aQ'), bufQ = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var bufS = gl.createBuffer(), bufG = gl.createBuffer(), bufK = gl.createBuffer(), bufKI = gl.createBuffer(), bufKU = gl.createBuffer(), kB = [], sR = [], nS = 0, nG = 0;
    // mismo dibujo en orden inverso: con la profundidad ya puesta, ante un empate gana lo que se dibujó primero, igual que siempre
    var bufSR = gl.createBuffer(), bufKR = gl.createBuffer(), ui32 = gl.getExtension('OES_element_index_uint');
    if (!ui32) prZ = null;
    // luz horneada en Blender (cielo, rebotes y sombras suaves) en una textura por nivel: luz<n>.jpg y luz<n>.bin junto a la página
    var bufU = gl.createBuffer(), lmTex = gl.createTexture(), lmOn = false, lastD = null;
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, lmTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.activeTexture(gl.TEXTURE0);
    function bindU(on, off) {   // on: 1 casa con su luz horneada, 2 muebles con su foto (off: dónde empieza el lote)
      var l = a1.aU; if (l < 0) return;
      if (on === 2) { gl.bindBuffer(gl.ARRAY_BUFFER, bufKU); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 8, off / 44 * 8); return; }
      if (on && lmOn) { gl.bindBuffer(gl.ARRAY_BUFFER, bufU); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 8, 0); }
      else { gl.disableVertexAttribArray(l); gl.vertexAttrib2f(l, -1, -1); }
    }
    /* Si alguien quita o mueve un mueble, su sombra seguiría pintada en el muro. Por eso cada planta trae dos luces: la de la casa
       amueblada (luz<n>.jpg) y la de la casa vacía (luz<n>v.jpg, que solo se baja cuando hace falta). Alrededor de los muebles con
       los que se calculó la luz y que ya no están ahí, se pinta la de la casa vacía. */
    var prM = null, fbM = null, mxT = null, lmF = null, lmV = null, lmI = null, lmIv = null;
    function lmUp(t, im) {
      t = t || gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      if (im.data) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, im.w, im.h, 0, gl.RGB, gl.UNSIGNED_BYTE, im.data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
      else if (im.nodeType || im.width) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, im[0], im[0], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    function lmMix(q) {   // q: cajas de los muebles que ya no están
      var mx = Math.max(4, Math.min(24, ((gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) || 16) - 6) >> 1)), i;
      if (!prM) {
        prM = prog('attribute vec3 aP;attribute vec2 aU;uniform vec4 uO;varying vec3 vP;varying vec2 vU;void main(){vP=aP;vU=uO.w>0.5?aP.xy:aU;gl_Position=vec4(vU*2.0-1.0+uO.xy,0.0,1.0);}',
          'precision highp float;varying vec3 vP;varying vec2 vU;uniform sampler2D uA,uB;uniform vec3 uLo[' + mx + '],uHi[' + mx + '];uniform vec4 uO;' +
          'void main(){vec3 a=texture2D(uA,vU).rgb;if(uO.w>0.5){gl_FragColor=vec4(a,1.0);return;}float m=uO.z;for(int i=0;i<' + mx + ';i++){vec3 d=max(max(uLo[i]-vP,vP-uHi[i]),0.0);m=max(m,1.0-smoothstep(0.55,1.5,length(d)));}' +
          'gl_FragColor=vec4(mix(a,texture2D(uB,vU).rgb,m),1.0);}');
        if (!prM) return false;
      }
      var sz = lmI.width || lmI.w || 1024; if (!mxT) { mxT = lmUp(null, [sz]); mxT.sz = sz; fbM = gl.createFramebuffer(); }
      var u = U(prM, ['uO', 'uA', 'uB', 'uLo', 'uHi']), lP = gl.getAttribLocation(prM, 'aP'), lU = gl.getAttribLocation(prM, 'aU'), e = 2 / sz;
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mxT, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); return false; }
      gl.viewport(0, 0, sz, sz); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(prM);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, lmF); gl.uniform1i(u.uA, 4); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, lmV); gl.uniform1i(u.uB, 5);
      var lo = new Float32Array(mx * 3), hi = new Float32Array(mx * 3), all = q.length > mx ? 1 : 0;
      for (i = 0; i < mx * 3; i++) { lo[i] = 9e3; hi[i] = 9e3; }
      if (!all) q.forEach(function (b, k) { for (i = 0; i < 3; i++) { lo[k * 3 + i] = b[1 + i]; hi[k * 3 + i] = b[4 + i]; } });
      gl.uniform3fv(u.uLo, lo); gl.uniform3fv(u.uHi, hi);
      var bq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 2, 0, 0, 0, 2, 0]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(lP); gl.vertexAttribPointer(lP, 3, gl.FLOAT, false, 0, 0); gl.disableVertexAttribArray(lU); gl.vertexAttrib2f(lU, 0, 0);
      gl.uniform4f(u.uO, 0, 0, 0, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteBuffer(bq);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.vertexAttribPointer(lP, 3, gl.FLOAT, false, 44, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufU); gl.enableVertexAttribArray(lU); gl.vertexAttribPointer(lU, 2, gl.FLOAT, false, 8, 0);
      [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].forEach(function (o) { gl.uniform4f(u.uO, o[0] * e * 1.5, o[1] * e * 1.5, all, 0); gl.drawArrays(gl.TRIANGLES, 0, lastD.nA); });   // la orilla de cada cara también, para que no quede una línea
      gl.disableVertexAttribArray(lU); gl.disableVertexAttribArray(lP);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null);
      return true;
    }
    function applyLm() {
      var d = lastD, lm = plan.__lm; lmOn = false;
      if (!d || !lm || lm.st !== 2) return;
      var uv = hooks.uv ? hooks.uv(plan, d, lm) : lm.nA === d.nA && lm.hA === d.hA ? lm.uv : lmapUv(plan.lmap, lm, d);
      if (!uv) return;
      var u = new Float32Array(nS * 2), i; u.set(uv); for (i = uv.length; i < u.length; i++) u[i] = -1;
      gl.bindBuffer(gl.ARRAY_BUFFER, bufU); gl.bufferData(gl.ARRAY_BUFFER, u, gl.STATIC_DRAW);
      if (lmI !== lm.img) { lmF = lmUp(lmF, lm.img); lmI = lm.img; }
      lmTex = lmF;
      var q = lm.pz && !needs(plan).length ? piezasFuera(lm.pz, piezas(plan, furnOn)) : [];
      if (q.length) {
        if (!lm.imv) loadLmV(lm);
        else try { if (lmIv !== lm.imv) { lmV = lmUp(lmV, lm.imv); lmIv = lm.imv; } if (lmMix(q)) lmTex = mxT; } catch (e) {}
      }
      lmOn = true; dirty = true;
    }
    function loadLmV(lm) {   // la luz de la casa vacía, solo cuando se necesita
      if (lm.vst) return; lm.vst = 1;
      var G = window.GR_LUZ && GR_LUZ[lm.li], im, ok = function () { if (plan.__lm === lm) applyLm(); };
      if (G && G.pv) { lm.imv = G.pv; ok(); return; }
      if (typeof Image === 'undefined') return;
      im = new Image(); im.onload = function () { lm.imv = im; ok(); };
      im.src = (G && G.jpv) || ((window.GR_LBASE || '') + 'luz' + lm.li + 'v.jpg?v=' + LUZV);
    }
    var skT = null, skTm = null;
    function skyTex(mip) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      if (SKYI.data) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, SKYI.w, SKYI.h, 0, gl.RGB, gl.UNSIGNED_BYTE, SKYI.data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, SKYI);
      if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    loadSky(function () { try { skT = skyTex(false); skTm = skyTex(true); } catch (e) { skT = skTm = null; } dirty = true; });
    var txT = null;
    loadTx(function () {
      try {
        txT = TXI.map(function (im) {
          var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          if (im.data) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, im.w, im.h, 0, gl.RGB, gl.UNSIGNED_BYTE, im.data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
          else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
          gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
          return t;
        });
      } catch (e) { txT = null; }
      dirty = true;
    });
    function skyU(u, t) {   // cielo: textura, giro para que el sol quede donde alumbra y tono del cielo de cada casa
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t || aoTex); gl.uniform1i(u.uSk, 5); gl.uniform1f(u.uSkOn, t ? 1 : 0);
      gl.uniform1f(u.uSkAz, Math.atan2(L[0], L[2]) / (2 * Math.PI) - 0.499);
      var h0 = [0.774, 0.771, 0.741], z0 = [0.325, 0.43, 0.557], k = function (a, b, i) { return 0.5 + 0.5 * a[i] / b[i]; };
      gl.uniform3f(u.uSkT0, k(sky, h0, 0), k(sky, h0, 1), k(sky, h0, 2)); gl.uniform3f(u.uSkT1, k(zen, z0, 0), k(zen, z0, 1), k(zen, z0, 2));
    }
    function loadLm(p) {
      var lm = p.__lm = { st: 1 }, T = window.TOUR, li = -1, k;
      if (window.GR_NOLM || !T || !T.levels) { lm.st = -1; return; }
      for (k = 0; k < T.levels.length; k++) if (T.levels[k].plan === p) li = k;
      if (li < 0) { lm.st = -1; return; }
      var tk = LD && !LD.done && plan === p;
      var done = function () { if (lm.uv && lm.img) { lm.st = 2; if (plan === p) applyLm(); } }, fail = function () { lm.st = -1; if (tk) { ldOk('lmb'); ldOk('lmj'); } };
      if (window.GR_LUZ && GR_LUZ[li]) { lm.bin = GR_LUZ[li].bin; }   // para revisar sin servidor
      var parse = function (ab) {
        try {
          var hl = new DataView(ab).getUint32(0, true), hd = JSON.parse(String.fromCharCode.apply(null, new Uint8Array(ab, 4, hl)));
          var q = new Uint16Array(ab, 4 + hl, hd.nA * 2), uv = new Float32Array(hd.nA * 2);
          for (var i = 0; i < uv.length; i += 2) { var sk = q[i] === 65535 && q[i + 1] === 65535; uv[i] = sk ? -1 : q[i] / 65535; uv[i + 1] = sk ? -1 : q[i + 1] / 65535; }   // 65535,65535: cara sin mapa de luz
          lm.nA = hd.nA; lm.hA = hd.hA; lm.pz = hd.pz || null; lm.li = li; lm.uv = uv; done();
        } catch (e) { fail(); }
      };
      if (!lm.bin && (typeof XMLHttpRequest === 'undefined' || typeof Image === 'undefined')) { fail(); return; }
      if (lm.bin) parse(lm.bin);
      else {
        var x = new XMLHttpRequest(); x.open('GET', (window.GR_LBASE || '') + 'luz' + li + '.bin?v=' + LUZV); x.responseType = 'arraybuffer'; if (tk) ldXhr(x, 'lmb');
        x.onload = function () { if (tk) ldOk('lmb'); if (x.status === 200 || x.status === 0) parse(x.response); else fail(); }; x.onerror = fail; x.send();
      }
      if (window.GR_LUZ && GR_LUZ[li] && GR_LUZ[li].px) { lm.img = GR_LUZ[li].px; done(); return; }
      var im = new Image(); im.onload = function () { if (tk) ldOk('lmj'); lm.img = im; done(); }; im.onerror = fail;
      im.src = (window.GR_LUZ && GR_LUZ[li] && GR_LUZ[li].jpg) || ((window.GR_LBASE || '') + 'luz' + li + '.jpg?v=' + LUZV);
    }

    // sol: entra por el frente de la casa
    var L, LVP, SOL, AMI, AME, XPO, ctr0 = plan.center || [3.2, 0, 5];
    function setLight(z) {   // {d: rumbo del sol, s: fuerza, c: calidez -1..1, i: luz de adentro, e: luz de afuera, x: exposición}
      LZ = z = z || {}; L = z.d || plan.sun || [0.36, 0.62, -0.7]; var ll = Math.hypot(L[0], L[1], L[2]); L = [L[0] / ll, L[1] / ll, L[2] / ll];
      var f = z.s == null ? 1 : z.s, c = z.c || 0, i = z.i == null ? 1 : z.i, t = z.t || 0, e = z.e == null ? 1 : z.e;
      SOL = [1.42 * f * (1 + 0.10 * c), 1.30 * f * (1 - 0.06 * c), 1.12 * f * (1 - 0.42 * c)];
      AMI = [i * (1 + 0.12 * t), i * (1 - 0.02 * t), i * (1 - 0.30 * t)]; AME = [e, e, e]; XPO = z.x == null ? 1 : z.x;
      LVP = mul(ortho(-13, 13, -13, 13, 8, 62), lookAt([ctr0[0] + L[0] * 34, L[1] * 34, ctr0[2] + L[2] * 34], [ctr0[0], 0, ctr0[2]], [0, 1, 0]));
      shDirty = dirty = true;
    }
    setLight(LZ);
    var SM = Math.min(LOW ? 1024 : 2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)), shTex = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), shOk = true;
    gl.bindTexture(gl.TEXTURE_2D, shTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SM, SM, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shTex, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SM, SM);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) shOk = false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    var aoTex = gl.createTexture(), aoB = [0, 0, 1, 1], roof = -1, shDirty = true;
    // reflejo del piso: la escena volteada se dibuja a media resolución y el porcelanato la mezcla según el ángulo
    var YFLIP = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), rfTex = null, fbR = null, rbR = null, rfW = 0, rfH = 0, rfOk = true;
    function ensureRf() {
      if (!rfOk) return false;
      var w = Math.max(2, canvas.width >> (LOW || ql < 2 ? 2 : 1)), h = Math.max(2, canvas.height >> (LOW || ql < 2 ? 2 : 1));
      if (w === rfW && h === rfH) return true;
      if (!rfTex) { rfTex = gl.createTexture(); fbR = gl.createFramebuffer(); rbR = gl.createRenderbuffer(); }
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rfTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbR);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rfTex, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rbR); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rbR);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) rfOk = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
      rfW = w; rfH = h; return rfOk;
    }

    // profundidad de la vista a media resolución, para la oclusión ambiental en pantalla
    var dpTex = null, fbD = null, rbD = null, dpW = 0, dpH = 0, dpOk = !!prD;
    function ensureDp() {
      if (!dpOk) return false;
      var w = Math.max(2, canvas.width >> 1), h = Math.max(2, canvas.height >> 1);
      if (w === dpW && h === dpH) return true;
      if (!dpTex) { dpTex = gl.createTexture(); fbD = gl.createFramebuffer(); rbD = gl.createRenderbuffer(); }
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, dpTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbD);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dpTex, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rbD); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rbD);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) dpOk = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
      dpW = w; dpH = h; return dpOk;
    }

    function bind(buf, a, off) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); off = off || 0;
      var S = 44, defs = [['aP', 3, 0], ['aN', 3, 12], ['aC', 4, 24], ['aM', 1, 40]];
      defs.forEach(function (d) { var l = a[d[0]]; if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, d[1], gl.FLOAT, false, S, d[2] + off); } });
    }
    // la casa (con su luz horneada si u) y luego los muebles de Blender, por índices
    // planos de la vista (de la matriz vista-proyección) para saber si una caja queda dentro
    var fast = false;   // en el editor, mientras algo se mueve: sin reflejos ni suavizado
    function frus(m) {
      if (!m || fast) return null;
      var P = [], s, r;
      for (r = 0; r < 3; r++) for (s = -1; s <= 1; s += 2) P.push([m[3] + s * m[r], m[7] + s * m[4 + r], m[11] + s * m[8 + r], m[15] + s * m[12 + r]]);
      return P;
    }
    function inV(P, b) {
      if (!P) return true;
      for (var i = 0; i < 6; i++) { var p = P[i]; if (p[0] * (p[0] > 0 ? b[3] : b[0]) + p[1] * (p[1] > 0 ? b[4] : b[1]) + p[2] * (p[2] > 0 ? b[5] : b[2]) + p[3] < 0) return false; }
      return true;
    }
    // la casa (con su luz horneada si u) y luego los muebles de Blender, por índices; vp: solo lo que se ve desde ahí
    function drawScene(a, u, vp, rev) {
      var P = frus(vp), k, j, r, s0 = -1, n0 = 0;
      if (rev) { drawRev(a, u, P); return; }
      bind(bufS, a); if (u) bindU(true);
      for (k = 0; k <= sR.length; k++) {   // une trozos seguidos visibles en una sola llamada
        r = sR[k];
        if (r && inV(P, r[2])) { if (s0 < 0) s0 = r[0]; n0 = r[0] + r[1] - s0; continue; }
        if (s0 >= 0) { gl.drawArrays(gl.TRIANGLES, s0, n0); s0 = -1; }
      }
      if (!kB.length) return;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufKI);
      for (k = 0; k < kB.length; k++) {
        if (u) bindU(2, kB[k][0]); bind(bufK, a, kB[k][0]); s0 = -1; n0 = 0;
        for (j = 0; j <= kB[k][1].length; j++) {
          r = kB[k][1][j];
          if (r && inV(P, r[2])) { if (s0 < 0) s0 = r[0]; n0 = r[0] + r[1] * 2 - s0; continue; }
          if (s0 >= 0) { gl.drawElements(gl.TRIANGLES, n0 / 2, gl.UNSIGNED_SHORT, s0); s0 = -1; }
        }
      }
    }
    // primero solo la profundidad, luego el sombreado completo únicamente en lo visible (mismo resultado, mucho menos trabajo)
    function drawLit(vp, pass) {
      if (!prZ) { drawScene(a1, true, vp); return; }
      gl.useProgram(prZ); gl.uniformMatrix4fv(uZ.uVP, false, vp); gl.uniform1f(uZ.uRoof, roof); gl.uniform1f(uZ.uPs, pass);
      gl.colorMask(false, false, false, false); drawScene(a1, true, vp); gl.colorMask(true, true, true, true);
      gl.useProgram(pr); gl.depthFunc(gl.LEQUAL); gl.depthMask(false);
      drawScene(a1, true, vp, true);
      gl.depthFunc(gl.LESS); gl.depthMask(true);
    }
    function drawRev(a, u, P) {   // muebles (del último al primero) y luego la casa, todo al revés
      var k, j, r, s0 = -1, n0 = 0, b, S, N;
      if (kB.length) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufKR);
        for (k = kB.length - 1; k >= 0; k--) {
          b = kB[k][1]; if (!b.length) continue; S = b[0][0] / 2; N = b[b.length - 1][0] / 2 + b[b.length - 1][1] - S;
          if (u) bindU(2, kB[k][0]); bind(bufK, a, kB[k][0]); s0 = -1; n0 = 0;
          for (j = b.length - 1; j >= -1; j--) {
            r = b[j];
            if (r && inV(P, r[2])) { var q = S + N - (r[0] / 2 - S + r[1]); if (s0 < 0) s0 = q; n0 = q + r[1] - s0; continue; }
            if (s0 >= 0) { gl.drawElements(gl.TRIANGLES, n0, gl.UNSIGNED_SHORT, s0 * 2); s0 = -1; }
          }
        }
      }
      bind(bufS, a); if (u) bindU(true);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufSR); s0 = -1;
      for (k = sR.length - 1; k >= -1; k--) {
        r = sR[k];
        if (r && inV(P, r[2])) { var q2 = nS - r[0] - r[1]; if (s0 < 0) s0 = q2; n0 = q2 + r[1] - s0; continue; }
        if (s0 >= 0) { gl.drawElements(gl.TRIANGLES, n0, gl.UNSIGNED_INT, s0 * 4); s0 = -1; }
      }
    }
    function revIdx(n, src, segs) {   // índices de triángulos en orden inverso, por tramo
      var o = n > 65535 || !src ? new Uint32Array(n) : new Uint16Array(n), t, i, z;
      segs.forEach(function (sg) { var S = sg[0], N = sg[1]; for (t = 0; t < N; t += 3) { z = S + N - t - 3; for (i = 0; i < 3; i++) o[z + i] = src ? src[S + t + i] : S + t + i; } });
      return o;
    }
    // sube las fotos de los muebles de esta planta (color en la unidad 8; relieve y aspereza, a la mitad, en la 9)
    var atT = null, atK = '', cvA = null;
    function put(im, x, y, s) {
      if (im.data) {   // sin navegador: promedio de cuadros
        var k = im.w / s, o = new Uint8Array(s * s * 3), i, j, c, a, b;
        if (k === 1) o = im.data; else for (j = 0; j < s; j++) for (i = 0; i < s; i++) for (c = 0; c < 3; c++) { var t = 0; for (b = 0; b < k; b++) for (a = 0; a < k; a++) t += im.data[((j * k + b) * im.w + i * k + a) * 3 + c]; o[(j * s + i) * 3 + c] = t / k / k; }
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, s, s, gl.RGB, gl.UNSIGNED_BYTE, o); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); return;
      }
      if (im.width !== s) { cvA = cvA || document.createElement('canvas'); cvA.width = cvA.height = s; cvA.getContext('2d').drawImage(im, 0, 0, s, s); im = cvA; }
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGB, gl.UNSIGNED_BYTE, im);
    }
    function setAtlas(A) {
      if (!TXU || A.key === atK) return; atK = A.key;
      if (atT) atT.forEach(function (t) { gl.deleteTexture(t); }); atT = null;
      if (!A.t.length) return;
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      atT = [0, 1].map(function (q) {
        var t = gl.createTexture(), k = q + 1; gl.activeTexture(gl.TEXTURE8 + q); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, A.w / k, A.h / k, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
        A.t.forEach(function (r) { put(KP[r.n].im[q], r.x / k, r.y / k, r.s / k); });
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (ANI) gl.texParameterf(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, QT.k > 1 ? 2 : 4);
        return t;
      });
      gl.activeTexture(gl.TEXTURE0);
    }
    function setGeo(withFurn) {
      var d = build(plan, withFurn); setAtlas(d.kit.at); if (VEC) VEC.geo(d, plan);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufKU); gl.bufferData(gl.ARRAY_BUFFER, d.kit.u, gl.STATIC_DRAW);
      sR = chunk(d.solid);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.bufferData(gl.ARRAY_BUFFER, d.solid, gl.STATIC_DRAW); nS = d.solid.length / 11; lunas = lunasDe(d.solid);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufG); gl.bufferData(gl.ARRAY_BUFFER, d.glass, gl.STATIC_DRAW); nG = d.glass.length / 11;
      gl.bindBuffer(gl.ARRAY_BUFFER, bufK); gl.bufferData(gl.ARRAY_BUFFER, d.kit.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufKI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.kit.i, gl.STATIC_DRAW); kB = d.kit.b;
      if (prZ) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufSR); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, revIdx(nS, null, [[0, nS]]), gl.STATIC_DRAW);
        var kr = new Uint16Array(d.kit.i.length);
        kB.forEach(function (bt) { var b = bt[1]; if (!b.length) return; var S = b[0][0] / 2, N = b[b.length - 1][0] / 2 + b[b.length - 1][1] - S, t, i;
          for (t = 0; t < N; t += 3) for (i = 0; i < 3; i++) kr[S + N - t - 3 + i] = d.kit.i[S + t + i]; });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufKR); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, kr, gl.STATIC_DRAW);
      }
      if (!d.ao) { shDirty = dirty = true; lastD = d; if (!plan.__lm) loadLm(plan); applyLm(); return; }
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, aoTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, AW, AH, 0, gl.RGBA, gl.UNSIGNED_BYTE, d.ao.px);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      aoB = d.ao.b; shDirty = true; dirty = true;
      lastD = d; if (!plan.__lm) loadLm(plan); applyLm();
    }
    function drawShadow() { // mapa de sombras del sol; con techo cuando la cámara está adentro
      if (!shOk) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM);
      gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(pr2); gl.uniformMatrix4fv(u2.uLVP, false, LVP); gl.uniform1f(u2.uRoof, roof);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
      drawScene(a2); if (VEC && roof) VEC.tapa(function (b, n) { bind(b, a2); gl.drawArrays(gl.TRIANGLES, 0, n); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    // cámara: mira hacia dir(yaw,pitch) desde eye = target - dir*dist. dist≈0 → vista en primera persona.
    var cam = { tx: 0, ty: 1, tz: 0, yaw: 0, pitch: 0.9, dist: 14, fov: 0.7 }, anim = null, dirty = true, VPm = null, W = 1, H = 1, eye = [0, 0, 0];
    function skyOf(p) { var a = hex(p.sky || '#e9eef1'), b = hex('#c4d6e8'); return [a[0] * 0.35 + b[0] * 0.65, a[1] * 0.35 + b[1] * 0.65, a[2] * 0.35 + b[2] * 0.65]; }
    var sky = skyOf(plan), zen = hex(plan.zenith || '#5f97d3');

    function dirOf(c) { var cp = Math.cos(c.pitch); return [Math.sin(c.yaw) * cp, -Math.sin(c.pitch), Math.cos(c.yaw) * cp]; }
    function resize() {
      var r = canvas.getBoundingClientRect(); W = r.width; H = r.height; size(); dirty = true;
    }
    function size() {
      var dp = Math.min(window.devicePixelRatio || 1, LOW ? 1.5 : 1.75), k = rs < 1 ? Math.max(Math.min(dp, 0.6), dp * rs) : dp;
      var w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    /* Se adapta al equipo: mientras la cámara se mueve baja lo necesario (nitidez, muestras de sombra, reflejo) para ir fluido;
       al detenerse, dibuja una vez a calidad completa. PASOS: [nitidez, calidad 2 completa 1 media 0 básica] */
    var PASOS = [[1, 2], [1, 1], [0.8, 1], [0.66, 1], [0.62, 0], [0.5, 0], [0.4, 0]], NS = [4, 8, 16], rs = 1, ql = 2;
    var pa = LOW ? 3 : TACT ? 2 : 0, paMin = 0, ema = 0, nF = 0, tD = 0, tR = 0, fin = false, AD = !hooks.edit && !window.GR_NOLOAD && !window.GR_NOAD;
    try { var pg = AD && window.localStorage && localStorage.getItem('gr3d'); if (pg) pa = Math.min(PASOS.length - 1, Math.max(0, +pg || 0)); } catch (e) {}
    function calidad(mv) { var p = mv ? PASOS[pa] : PASOS[0]; ql = p[1]; if (rs !== p[0]) { rs = p[0]; size(); } }
    function mide(dt) {
      if (!(dt > 0) || dt > 400) return;
      ema = nF ? ema * 0.8 + dt * 0.2 : dt; nF++;
      var o = pa;
      if (nF >= 7 && ema > 25) { pa = Math.min(PASOS.length - 1, pa + (ema > 60 ? 2 : 1)); if (nF < 90 && nF > 0) paMin = Math.max(paMin, Math.min(pa, o + 1)); }
      else if (nF >= 80 && ema < 17.6 && pa > paMin) pa--;
      if (pa !== o) { nF = 0; ema = 0; try { localStorage.setItem('gr3d', pa); } catch (e) {} }
    }
    function lampU() {
      var q = lamps(plan).filter(function (l) { return furnOn || !l.s; }), a = new Float32Array(NL * 4), b = new Float32Array(NL * 4), c = new Float32Array(NL * 3), i, n = Math.min(NL, q.length);
      for (i = 0; i < n; i++) { a.set(q[i].p, i * 4); b.set(q[i].b, i * 4); c.set(q[i].c, i * 3); }
      gl.uniform1f(u1.uQn, n); gl.uniform4fv(u1['uQ[0]'], a); gl.uniform4fv(u1['uQb[0]'], b); gl.uniform3fv(u1['uQc[0]'], c);
    }
    // espejos: planos con sus lunas (los que están en el mismo muro comparten reflejo)
    var lunas = [], PL = null;
    function lunasDe(v) {
      var o = [], i, j, k;
      for (i = 0; i < v.length; i += 33) {
        if (v[i + 10] !== -0.25) continue;
        var n = [v[i + 3], v[i + 4], v[i + 5]], w = -(n[0] * v[i] + n[1] * v[i + 1] + n[2] * v[i + 2]), q = null;
        for (k = 0; k < o.length; k++) if (n[0] * o[k].n[0] + n[2] * o[k].n[2] > 0.999 && Math.abs(w - o[k].w) < 0.004) q = o[k];
        if (!q) o.push(q = { n: n, w: w, p: [] });
        for (j = 0; j < 3; j++) q.p.push([v[i + j * 11], v[i + j * 11 + 1], v[i + j * 11 + 2]]);
      }
      return o;
    }
    // el espejo que más se ve desde aquí: {vp: vista reflejada, r: recuadro en pantalla, pl: plano}
    function espejo() {
      var best = null, ex = -eye[0], ey = eye[1], ez = eye[2];
      if (fast || !roof || eye[1] > 2.6) return null;
      lunas.forEach(function (l) {
        var n = l.n, d = n[0] * ex + n[1] * ey + n[2] * ez + l.w; if (d < 0.03 || d > 7) return;
        var b = [1, 1, -1, -1], full = false;
        l.p.forEach(function (p) {
          var w = VPm[3] * p[0] + VPm[7] * p[1] + VPm[11] * p[2] + VPm[15]; if (w < 0.05) { full = true; return; }
          var x = (VPm[0] * p[0] + VPm[4] * p[1] + VPm[8] * p[2] + VPm[12]) / w, y = (VPm[1] * p[0] + VPm[5] * p[1] + VPm[9] * p[2] + VPm[13]) / w;
          b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
        });
        if (full && b[2] > b[0] - 2 && b[2] !== -1) b = [b[0] < 0 ? -1 : b[0], b[1] < 0 ? -1 : b[1], b[2] > 0 ? 1 : b[2], b[3] > 0 ? 1 : b[3]];
        b = [Math.max(-1, b[0]), Math.max(-1, b[1]), Math.min(1, b[2]), Math.min(1, b[3])];
        var A = (b[2] - b[0]) * (b[3] - b[1]); if (b[2] <= b[0] || b[3] <= b[1] || A < 0.004 || (best && best.A >= A)) return;
        best = { A: A, r: b, pl: [n[0], n[1], n[2], l.w] };
      });
      if (!best || !ensureRf()) return null;
      var a = best.pl[0], c = best.pl[1], e = best.pl[2], w = best.pl[3];
      best.vp = mul(VPm, new Float32Array([1 - 2 * a * a, -2 * a * c, -2 * a * e, 0, -2 * a * c, 1 - 2 * c * c, -2 * c * e, 0, -2 * a * e, -2 * c * e, 1 - 2 * e * e, 0, -2 * w * a, -2 * w * c, -2 * w * e, 1]));
      return best;
    }
    function corte(p) { if (prZ) { gl.useProgram(prZ); gl.uniform4f(uZ.uCp, p[0], p[1], p[2], p[3]); } gl.useProgram(pr); gl.uniform4f(u1.uCp, p[0], p[1], p[2], p[3]); }
    function draw() {
      fast = !!(hooks.fast && hooks.fast());
      var d = dirOf(cam);
      eye = [cam.tx - d[0] * cam.dist, cam.ty - d[1] * cam.dist, cam.tz - d[2] * cam.dist];
      var nr = hooks.roof && hooks.roof() != null ? hooks.roof() : (eye[1] < 2.62 || cam.pitch < 0.3) ? 1 : 0; // con techo si la cámara está adentro o mira la casa de frente
      if (nr !== roof || shDirty) { roof = nr; shDirty = false; drawShadow(); }
      var ctr = [eye[0] + d[0], eye[1] + d[1], eye[2] + d[2]];
      // en vertical (celular) se abre el campo de visión para que la casa quepa
      var asp = canvas.width / canvas.height, fov = cam.fov, oy = 0;
      if (asp < 1) fov = 2 * Math.atan(Math.tan(cam.fov / 2) / Math.max(asp, 0.5));
      if (hooks.edit) oy = 0;
      else if (cam.dist > 0.6) oy = (asp < 1 ? 0.34 : 0.2) * Math.min(1, (cam.dist - 0.6) / 6);   // sube la maqueta para que no la tape la barra inferior
      else if (inset > 0) {   // adentro: centra la vista en la parte de la pantalla que no tapa el panel y abre el lente en proporción
        oy = inset; fov = 2 * Math.atan(Math.tan(fov / 2) / (1 - inset * 0.55));
      }
      VPm = mul(mul(persp(fov, asp, 0.08, 140), lookAt(eye, ctr, [0, 1, 0])), MIRROR);
      blK = (roof && isIn(indoorRects(plan), eye[0], eye[2])) ? 0.5 : 0.1;   // brillo de ventanas: fuerte adentro, casi nada afuera (muros blancos al sol)
      if (oy) { VPm[1] += oy * VPm[3]; VPm[5] += oy * VPm[7]; VPm[9] += oy * VPm[11]; VPm[13] += oy * VPm[15]; }
      var gloss = plan.gloss == null ? 0.55 : plan.gloss, doRf = !fast && ql > 0 && gloss > 0 && eye[1] < 4 && ensureRf(), doDp = !fast && ql > 0 && ensureDp(), Es = espejo(); PL = null;
      if (doDp) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbD); gl.viewport(0, 0, dpW, dpH);
        gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(prD); gl.uniformMatrix4fv(uD.uVP, false, VPm); gl.uniform1f(uD.uRoof, roof);
        gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.disable(gl.BLEND); gl.depthMask(true);
        drawScene(aD, false, VPm);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      function setU(vp, pass, mi) {
        gl.useProgram(pr);
        gl.uniformMatrix4fv(u1.uVP, false, vp); gl.uniformMatrix4fv(u1.uLVP, false, LVP);
        gl.uniform3f(u1.uL, L[0], L[1], L[2]); gl.uniform3f(u1.uS, SOL[0], SOL[1], SOL[2]); gl.uniform3f(u1.uAi, AMI[0], AMI[1], AMI[2]); gl.uniform3f(u1.uAe, AME[0], AME[1], AME[2]); gl.uniform1f(u1.uXp, XPO); if (NL) lampU(); gl.uniform3f(u1.uE, -eye[0], eye[1], eye[2]); gl.uniform3f(u1.uSky, sky[0], sky[1], sky[2]);
        gl.uniform4f(u1.uAoB, aoB[0], aoB[1], aoB[2], aoB[3]); gl.uniform1f(u1.uRoof, roof); gl.uniform1f(u1.uTx, 1 / SM); gl.uniform1f(u1.uShOn, shOk ? 1 : 0);
        gl.uniform4f(u1.uFx, plan.tile || 0.33, doRf && !mi ? gloss : 0, pass && !mi ? 1 : hooks.edit && VEC && VEC.viva() ? -1 : 0, plan.marble || 0); gl.uniform4f(u1.uMp, PL ? PL[0] : 0, PL ? PL[1] : 0, PL ? PL[2] : 0, PL ? PL[3] : 0); gl.uniform2f(u1.uRes, 1 / canvas.width, 1 / canvas.height);
        gl.uniformMatrix4fv(u1.uVQ, false, VPm); gl.uniform1f(u1.uSo, !pass && doDp ? 1 : 0); gl.uniform2f(u1.uNq, pass ? 6 : NS[ql], pass ? 16 : NS[ql] * (ql ? 1 : 0));
        gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, lmTex); gl.uniform1i(u1.uLm, 4); gl.uniform1f(u1.uLmOn, lmOn ? 1 : 0); skyU(u1, skTm);
        gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, txT ? txT[0] : aoTex); gl.uniform1i(u1.uX0, 6);
        gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, txT ? txT[1] : aoTex); gl.uniform1i(u1.uX1, 7); gl.uniform1f(u1.uXOn, txT && !window.GR_NOTX ? 1 : 0);
        if (TXU) { gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, atT ? atT[0] : aoTex); gl.uniform1i(u1.uTa, 8); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, atT ? atT[1] : aoTex); gl.uniform1i(u1.uTr, 9); }
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, !pass && doDp ? dpTex : aoTex); gl.uniform1i(u1.uDp, 3);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.uniform1i(u1.uSh, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, aoTex); gl.uniform1i(u1.uAo, 1);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, !pass && (doRf || Es) ? rfTex : aoTex); gl.uniform1i(u1.uRf, 2);
        gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.frontFace(pass ? gl.CCW : gl.CW); gl.disable(gl.BLEND); gl.depthMask(true);
      }
      if (doRf) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbR); gl.viewport(0, 0, rfW, rfH);
        gl.clearColor(sky[0] * 0.6 + zen[0] * 0.4, sky[1] * 0.6 + zen[1] * 0.4, sky[2] * 0.6 + zen[2] * 0.4, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        setU(mul(VPm, YFLIP), 1); drawLit(mul(VPm, YFLIP), 1);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      if (Es) {   // el cuarto visto en el espejo, solo en su recuadro
        var b0 = Es.r, sx = Math.max(0, Math.floor((b0[0] + 1) / 2 * rfW) - 2), sy = Math.max(0, Math.floor((b0[1] + 1) / 2 * rfH) - 2);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbR); gl.viewport(0, 0, rfW, rfH);
        gl.enable(gl.SCISSOR_TEST); gl.scissor(sx, sy, Math.min(rfW, Math.ceil((b0[2] + 1) / 2 * rfW) + 2) - sx, Math.min(rfH, Math.ceil((b0[3] + 1) / 2 * rfH) + 2) - sy);
        gl.clearColor(sky[0], sky[1], sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        corte(Es.pl); setU(Es.vp, 1, true); drawLit(Es.vp, 0); corte([0, 0, 0, 0]);
        gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); PL = Es.pl;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(sky[0], sky[1], sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // cielo: degradado del horizonte al cenit
      var th = Math.tan(fov / 2), oy0 = oy;
      gl.useProgram(pr3); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(false);
      gl.uniform3f(u3.uH, sky[0], sky[1], sky[2]); gl.uniformMatrix4fv(u3.uIV, false, inv4(VPm)); skyU(u3, skT); gl.uniform3f(u3.uZ, zen[0], zen[1], zen[2]);
      gl.uniform2f(u3.uK, Math.tan(Math.min(1.45, cam.pitch)) / th + oy0, th); gl.uniform2f(u3.uC, cam.yaw, asp * th);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.enableVertexAttribArray(a3); gl.vertexAttribPointer(a3, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (VEC) gl.depthRange(0, 0.9);   // el último tramo de profundidad es de la ciudad del fondo
      setU(VPm, 0);
      drawLit(VPm, 0);
      if (VEC) { VEC.dibuja({ vp: VPm, eye: eye, ctr: ctr, cam: cam, roof: roof, fov: fov, asp: asp, oy: oy, ql: ql, w: canvas.width, h: canvas.height }); gl.useProgram(pr); }
      if (nG) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
        bind(bufG, a1); bindU(false); gl.drawArrays(gl.TRIANGLES, 0, nG); gl.depthMask(true);
      }
      if (VEC) gl.depthRange(0, 1);
      if (!fast) post();
      if (hooks.onFrame) hooks.onFrame(api);
    }
    /* vecindario y ciudad alrededor de la casa (vecindario.js): se carga aparte; si no llega, el recorrido queda como siempre */
    function vecinos() {
      if (!window.GRVec) return;
      ((window.TOUR && window.TOUR.levels) || []).forEach(function (l) { l.plan.__rec = 1; });
      try {
        VEC = window.GRVec(gl, { m: { persp: persp, lookAt: lookAt, mul: mul, ortho: ortho, vista: function (F, n, f) { var m = mul(mul(persp(F.fov, F.asp, n, f), lookAt(F.eye, F.ctr, [0, 1, 0])), MIRROR), i; for (i = 1; i < 16; i += 4) m[i] += F.oy * m[i + 2]; return m; } },
          plan: function () { return plan; }, data: function () { return lastD; }, luz: function () { return { L: L, S: SOL, A: AME, X: XPO, sky: sky }; }, skyU: function (u) { skyU(u, skTm); }, ctr: function () { return ctr0; },
          arma: function (p) { return build(p, false); }, pinta: function () { dirty = true; }, ahora: function () { return performance.now(); }, low: LOW, fijo: !!window.GR_FIJO, edit: !!hooks.edit, espera: hooks.espera, url: KBASE && (hooks.edit || !window.GR_NOLOAD) ? KBASE + 'vecindario.js?v=' + VECV : '',
          aplica: function () { setGeo(furnOn); } });
      } catch (e) { VEC = null; if (window.console) console.warn(e); }
      if (VEC && hooks.barrio) hooks.barrio(VEC);
    }
    if (!window.GR_NOVEC) {   // en el editor también, solo para verlo: no se puede elegir ni mover
      if (window.GRVec) vecinos();
      else if ((hooks.edit || !window.GR_NOLOAD) && KBASE) { var vs = document.createElement('script'); vs.async = true; vs.src = KBASE + 'vecindario.js?v=' + VECV; vs.onload = vecinos; document.head.appendChild(vs); }
    }
    function loop(now) {
      if (anim) {
        var t = Math.min(1, (now - anim.t0) / anim.ms), e = ease(t), k;
        for (k in anim.to) cam[k] = anim.from[k] + (anim.to[k] - anim.from[k]) * e;
        if (t >= 1) { anim = null; if (hooks.onArrive) hooks.onArrive(); }
        dirty = true;
      }
      if (!lastD && LD && LD.done) setGeo(furnOn);   // los muebles tardan demasiado: se muestra la casa con los muebles sencillos
      if (dirty && lastD) {
        dirty = false;
        if (AD) { var mv = !!anim || Object.keys(pts).length > 0 || now - tD < 120; if (mv && tR && tR === tD) mide(now - tR); calidad(mv); fin = mv && pa > 0; tD = now; }
        draw();
      } else if (fin && now - tD > 170) { fin = false; calidad(false); draw(); }
      tR = now;
      try { if (LD && !LD.done) ldCheck(); if (plTip) plCheck(); } catch (e) { if (LD) ldHide(); plTip = null; }
      requestAnimationFrame(loop);
    }

    var ZO = window.GR_ZO || 1.1, ZOD = window.GR_ZOD || 1.06, inset = 0;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function goTo(s, instant) {
      var to = { tx: -s.t[0], ty: s.t[1], tz: s.t[2], yaw: -s.yaw, pitch: s.pitch, dist: s.dist, fov: s.fov || 0.75 };
      // adentro, lente más abierto (como foto inmobiliaria) para que cada cuarto quepa completo en pantalla; afuera, la cámara un poco más lejos
      if (s.dist < 0.6) to.fov = Math.min(1.75, to.fov * ZO); else to.dist = s.dist * ZOD;
      var dy = to.yaw - cam.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); to.yaw = cam.yaw + dy;
      if (instant || reduce) { for (var k in to) cam[k] = to[k]; anim = null; dirty = true; if (hooks.onArrive) hooks.onArrive(); return; }
      var from = {}; for (var k2 in to) from[k2] = cam[k2];
      anim = { from: from, to: to, t0: performance.now(), ms: s.ms || 1400 };
    }

    /* interacción: arrastrar gira, pellizco o rueda acerca */
    var pts = {}, lastPinch = 0;
    var EV = hooks.edit ? { addEventListener: function () {} } : canvas;   // en el editor, la cámara la mueve el editor
    function inside() { return cam.dist < 0.6; }
    function zoom(f) {
      if (inside()) cam.fov = Math.min(1.85, Math.max(0.6, cam.fov * f));
      else cam.dist = Math.min(40, Math.max(3, cam.dist * f));
      dirty = true;
    }
    EV.addEventListener('pointerdown', function (e) { canvas.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; anim = null; if (hooks.onTouch) hooks.onTouch(); });
    EV.addEventListener('pointermove', function (e) {
      var p = pts[e.pointerId]; if (!p) return;
      var ids = Object.keys(pts);
      if (ids.length === 1) {
        var s = inside() ? -0.0042 : 0.006;
        cam.yaw += (e.clientX - p[0]) * s;
        cam.pitch += (e.clientY - p[1]) * (inside() ? -0.0036 : 0.005);
        cam.pitch = inside() ? Math.max(-0.9, Math.min(0.9, cam.pitch)) : Math.max(0.12, Math.min(1.5, cam.pitch));
        dirty = true;
      }
      pts[e.pointerId] = [e.clientX, e.clientY];
      if (ids.length === 2) {
        var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (lastPinch) zoom(lastPinch / d);
        lastPinch = d;
      }
    });
    function up(e) { delete pts[e.pointerId]; lastPinch = 0; }
    EV.addEventListener('pointerup', up); EV.addEventListener('pointercancel', up);
    EV.addEventListener('wheel', function (e) { e.preventDefault(); anim = null; zoom(e.deltaY > 0 ? 1.08 : 0.925); }, { passive: false });
    window.addEventListener('resize', resize);
    // el celular a veces le quita la memoria gráfica a la página en segundo plano: al volver, se carga de nuevo sola
    if (!hooks.edit) canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    if (!hooks.edit) canvas.addEventListener('webglcontextrestored', function () { try { if (Date.now() - (+sessionStorage.getItem('gr3dR') || 0) > 6e4) { sessionStorage.setItem('gr3dR', Date.now()); location.reload(); } } catch (e) {} });
    if (hooks.edit && window.ResizeObserver) new ResizeObserver(resize).observe(canvas);

    function ldCheck() {
      if (!plan.hq || KIT) ldOk('geo');
      var lm = plan.__lm, lmOk = !lm || lm.st === -1 || (lm.st === 2 && lmOn);
      if (!lm || lm.st !== 1) { ldOk('lmb'); ldOk('lmj'); }
      var it = LD.it, all = true, k; for (k in it) if (it[k][0] < it[k][1]) all = false;
      if ((all && lmOk) || Date.now() - LD.t0 > 25000) ldHide(preload);
    }
    // las demás plantas: su luz se baja en segundo plano, una por una, mientras el cliente ya recorre
    function preload() {
      var T = window.TOUR, q = [];
      if (!T || !T.levels) return;
      T.levels.forEach(function (l) { if (l.plan && l.plan !== plan) q.push(l.plan); });
      (function next() { var p = q.shift(); if (!p) return; if (!p.__lm) loadLm(p); if (hooks.edit) setTimeout(next, 400); else kitFor(p, function () { setTimeout(next, 200); }); })();
    }
    // al cambiar de planta antes de que llegue su luz: aviso chico arriba
    var plTip = null, plKit = null;
    function plShow() {
      try {
        if (!document.createElement || (LD && !LD.done)) return;
        if (!plTip) { plTip = document.createElement('div'); plTip.id = 'grPl'; plTip.setAttribute('role', 'status'); plTip.textContent = 'Cargando esta planta…'; document.body.appendChild(plTip); }
        plTip.className = ''; plTip.t0 = Date.now();
      } catch (e) { plTip = null; }
    }
    function plCheck() {
      if (plTip.className === 'out') return;
      var lm = plan.__lm;
      if (((!lm || lm.st === -1 || (lm.st === 2 && lmOn)) && plKit !== plan) || Date.now() - plTip.t0 > 12000) plTip.className = 'out';
    }
    var api = {
      goTo: goTo,
      setFurniture: function (on) { furnOn = on; setGeo(on); },
      setPlan: function (p) { plan = p; if (!p.__lm || p.__lm.st === 1) plShow(); sky = skyOf(plan); zen = hex(plan.zenith || '#5f97d3'); setGeo(furnOn); if (needs(p).length) { plShow(); plKit = p; kitFor(p, function () { if (plKit === p) plKit = null; if (plan === p) setGeo(furnOn); }); } },
      eye: function () { return eye; },
      pitch: function () { return cam.pitch; },
      // proyecta un punto del plano a pixeles CSS; null si queda detrás de la cámara
      project: function (p) {
        var m = VPm; if (!m) return null;
        var x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
        if (w <= 0.01) return null;
        return [(x / w * 0.5 + 0.5) * W, (1 - (y / w * 0.5 + 0.5)) * H];
      },
      setLight: setLight,
      // para el editor del portal
      edit: hooks.edit ? { cam: cam, data: function () { return lastD; }, vp: function () { return VPm; }, size: function () { return [W, H]; }, sun: function () { return L; }, redraw: function () { dirty = true; }, stop: function () { anim = null; }, resize: resize, lm: function () { return lmOn; }, furn: function () { return furnOn; }, loadLm: loadLm, zo: [ZO, ZOD],
        // vuelve a subir un tramo de vértices que el editor movió: q = 0 casa, 1 vidrio, 2 muebles
        patch: function (q, a, b) { var A = q === 0 ? lastD.solid : q === 1 ? lastD.glass : lastD.kit.v; if (b <= a) return; gl.bindBuffer(gl.ARRAY_BUFFER, q === 0 ? bufS : q === 1 ? bufG : bufK); gl.bufferSubData(gl.ARRAY_BUFFER, a * 44, A.subarray(a * 11, b * 11)); shDirty = dirty = true; },
        sky: function () { sky = skyOf(plan); zen = hex(plan.zenith || '#5f97d3'); dirty = true; },
        rebuild: function (p) { plan = p; sky = skyOf(p); zen = hex(p.zenith || '#5f97d3'); setGeo(furnOn); } } : null,
      zoom: function (f) { anim = null; zoom(f); },
      // fracción de la altura de la pantalla que tapa el panel de abajo
      setInset: function (f) { f = Math.max(0, Math.min(0.5, f || 0)); if (Math.abs(f - inset) > 0.005) { inset = f; dirty = true; } }
    };
    var furnOn = plan.furnitureOn !== false;
    // casas con muebles de Blender: se dibuja de inmediato y se rehace cuando llega el archivo de muebles
    api.ready = { then: function (f) { kitFor(plan, f); } };
    // la luz horneada, el cielo y las texturas se piden antes de armar la casa (armarla detiene la página un momento);
    // si los muebles de Blender vienen en camino, la casa se arma una sola vez, cuando llegan
    if (!plan.__lm) loadLm(plan);
    if (plan.hq) kitFor(plan, function () { setGeo(furnOn); });
    if (!lastD && !(plan.hq && LD && !LD.done)) setTimeout(function () { if (!lastD) setGeo(furnOn); }, 0);
    resize();
    requestAnimationFrame(loop);
    return api;
  }
  window.GRVisor = GRVisor;
  GRVisor._build = build; GRVisor._fit = fitPlan; GRVisor._loc = itemLocal; GRVisor._loadKit = loadKit; GRVisor._ir = indoorRects; GRVisor._isIn = isIn; GRVisor._opts = itOpts; GRVisor._lib = function () { return KN ? KITLIB : {}; }; GRVisor._lamps = lamps; GRVisor._inv = inv4; GRVisor._lmapUv = lmapUv; GRVisor._piezas = piezas; GRVisor._fuera = piezasFuera;   // para hornear la luz fuera del navegador
  window.GRVisor.fit = fitPlan;
})();

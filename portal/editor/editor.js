/* GR GROUP · editor de recorridos 3D (portal del equipo, solo en laptop o computadora).
   Usa el mismo visor que ven los clientes (recorrido/visor.js) y edita el mismo objeto TOUR = {levels, stops, luz}.
   Al publicar, el TOUR completo se guarda como una versión en la hoja "Recorridos" del portal (tools/portal-apps-script.gs)
   y tools/sync_recorridos.py lo pone en recorrido/GR-xxx/plan.js. Aquí no hay llaves ni contraseñas: manda el permiso de la sesión. */
(function () {
'use strict';
const $ = i => document.getElementById(i), RAD = Math.PI / 180;
const r3 = v => Math.round(v * 1000) / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), copia = o => JSON.parse(JSON.stringify(o));
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const escribe = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const fm = v => (Math.round(v * 100) / 100).toFixed(2) + ' m';
const TIP = GRM.tipos, MATS = GRM.mats;
const S = { code: '', cat: [], sel: [], li: 0, tab: 'O', izq: 'A', vista: 'M', techo: 'a', iman: true, mue: true, ciu: true, online: '', abierta: '', ref: [], orig: [], lmap: [], base: [], cur: '', guardado: '', parada: -1, slow: false };
let T = null, V = null, OP = null, sobre = null, mx = 0, my = 0, dentroLienzo = false;
const P = () => T.levels[S.li].plan, ov = $('ov'), cx = ov.getContext('2d');

/* ---------- avisos ---------- */
let tTo = 0;
function toast(t, ms) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tTo); tTo = setTimeout(() => e.classList.remove('on'), ms || 2600); }
function aviso(t, p, bot) { $('ed').hidden = true; $('aviso').hidden = false; $('avT').textContent = t; $('avP').textContent = p || ''; $('avB').innerHTML = bot || ''; }
function dialogo(t, html, bots) {
  const d = $('dlg'); $('dgT').textContent = t; $('dgC').innerHTML = html; const B = $('dgB'); B.textContent = '';
  return new Promise(ok => {
    let listo = false; const fin = v => { if (listo) return; listo = true; if (d.open) d.close(); ok(v); };
    bots.forEach(([txt, val, cls]) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls || 'sec'; b.textContent = txt; b.onclick = () => fin(typeof val === 'function' ? val() : val); B.appendChild(b); });
    d.onclose = () => fin(null); d.showModal();
  });
}

/* ---------- entrada: laptop, sesión y casa ---------- */
const laptop = () => innerWidth >= 1000 && matchMedia('(hover: hover) and (pointer: fine)').matches;
const puede = r => r === 'Dirección' || r === 'Empleado';
const texto = async (u, falta) => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) { if (falta !== undefined) return falta; throw new Error(u + ' ' + r.status); } return r.text(); };
function script(src) { return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error(src)); document.head.appendChild(s); }); }

async function inicio() {
  if (!laptop()) return aviso('El editor solo funciona en laptop o computadora', 'Para acomodar una casa hacen falta el ratón y el teclado. Ábrelo desde tu laptop, con la ventana completa.', '<a class="sec" href="../">Regresar al portal</a>');
  let d = null; try { d = JSON.parse(lee('grgp_d') || 'null'); } catch (e) { /* sin datos */ }
  const s = lee('grgp_s');
  if (!s || !d || d.s !== s || !d.d || !d.d.yo) return aviso('Entra primero al portal', 'El editor usa tu sesión del portal del equipo.', '<a class="pri sec" href="../">Entrar al portal</a>');
  if (!puede(d.d.yo.rol)) return aviso('Tu cuenta no puede editar recorridos', 'Solo Dirección y empleados pueden cambiar las casas en 3D.', '<a class="sec" href="../">Regresar al portal</a>');
  try {   // las casas con recorrido y las que tienen un plano armado desde sus fotos, esperando revisión
    const [cat, ped] = await Promise.all([texto('../catalogo.json'), texto('../pedidos.json?t=' + Date.now(), '{}')]); let P3 = {}; try { P3 = JSON.parse(ped) || {}; } catch (e) { /* sin pedidos */ }
    S.cat = JSON.parse(cat).filter(c => { const p = P3[c.code]; if (!c.tour && p && p.estado === 'listo') c.bor = p.v; return c.tour || c.bor; });
  } catch (e) { return aviso('No se pudo abrir el editor', 'Revisa tu conexión e intenta otra vez.', '<button class="sec" onclick="location.reload()">Intentar otra vez</button>'); }
  const c = (new URLSearchParams(location.search).get('c') || '').toUpperCase();
  if (!S.cat.some(x => x.code === c)) {
    $('avT').textContent = 'Elige la casa que quieres editar'; $('avP').textContent = c ? 'La casa ' + c + ' no tiene recorrido 3D.' : '';
    $('avB').innerHTML = '<div class="casas" style="width:100%">' + S.cat.map(x => '<a href="?c=' + x.code + '"><b>' + esc(x.corto || x.name) + '</b><span>' + x.code + (x.bor ? ' · por revisar' : lee('gred_' + x.code) ? ' · con borrador' : '') + '</span></a>').join('') + '</div>'; return;
  }
  S.code = c; try { await abre(); } catch (e) { console.error(e); aviso('No se pudo abrir la casa', 'Revisa tu conexión e intenta otra vez.', '<button class="sec" onclick="location.reload()">Intentar otra vez</button> <a class="sec" href="?">Elegir otra casa</a>'); }
}

const borradorDe = c => '../borradores/' + c + '.json?t=' + Date.now();
const leePlan = txt => { const w = {}; new Function('window', txt)(w); return w.TOUR; };
async function abre() {
  const dir = '../../recorrido/' + S.code + '/', x = S.cat.find(k => k.code === S.code);
  $('avT').textContent = 'Abriendo ' + (x.corto || x.name) + '…';
  // una casa que estrena recorrido todavía no tiene su página: el visor es el mismo de las demás y el plano es el borrador
  const otra = x.bor && S.cat.find(k => k.tour), [html, plan, ed] = await Promise.all(x.bor ? [otra ? texto('../../recorrido/' + otra.code + '/index.html', '') : '', texto(borradorDe(S.code)), JSON.stringify({ v: x.bor })] : [texto(dir + 'index.html'), texto(dir + 'plan.js'), texto(dir + 'edicion.json', '')]);
  const m = /visor\.js\?v=(\w+)/.exec(html);
  window.GR_LBASE = dir; window.GR_NOLOAD = 1; window.GR_COD = S.code;
  await script('../../recorrido/visor.js?v=' + (m ? m[1] : Date.now()));
  let tour = x.bor ? JSON.parse(plan) : leePlan(plan), esp = 0; try { S.online = ed ? JSON.parse(ed).v : ''; } catch (e) { S.online = ''; }
  let pu = null; try { pu = JSON.parse(lee('gredp_' + S.code) || 'null'); } catch (e) { /* nada */ }   // lo recién publicado que la web todavía no muestra
  if (pu && nv(pu.v) > nv(S.online)) { S.online = pu.v; tour = pu.t; esp = 1; S.maq = pu.maq || 0; S.fin = 'Publicando ' + pu.v + '…'; } else if (pu) escribe('gredp_' + S.code, null);
  S.abierta = x.bor && !esp ? '' : S.online; S.bor = x.bor || '';   // el borrador ya se puede publicar tal cual
  if (tour.levels.some(l => l.plan.hq)) { await new Promise(ok => GRVisor._loadKit(ok)); if (!Object.keys(GRVisor._lib()).length) throw new Error('muebles'); }
  let bor = null; try { bor = JSON.parse(lee('gred_' + S.code) || 'null'); } catch (e) { /* nada */ }
  $('aviso').hidden = true; $('ed').hidden = false;
  if (bor && bor.orig && bor.snap) { S.abierta = bor.abierta || ''; carga(JSON.parse(bor.orig)); restaura(bor.snap); S.cur = foto(); }
  else carga(tour);
  $('casa').innerHTML = S.cat.map(c => '<option value="' + c.code + '"' + (c.code === S.code ? ' selected' : '') + '>' + esc(c.corto || c.name) + ' · ' + c.code + '</option>').join('');
  $('ver').href = dir; $('ver').hidden = !!S.bor; document.title = (x.corto || x.name) + ' | Editor 3D';
  S.li = 0;
  V = GRVisor($('c'), P(), { edit: 1, uv: (p, d, lm) => { const i = T.levels.findIndex(l => l.plan === p); const q = i < 0 ? null : mapa(i, d, lm); return q && q.uv; },
    roof: () => techo(), fast: () => !!OP && !OP.quieto || S.slow && mueve > 0 || !!S.ligero, onFrame: () => pinta(), espera: () => !!OP || mueve > 0, barrio: v => { VC = v; $('ciu').hidden = false; v.ver(S.ciu); if (S.tab === 'O' && !S.sel.length) derecha(); },
    onFail: () => aviso('Tu navegador no pudo mostrar el 3D', 'Actualiza Chrome o activa la aceleración por hardware en su configuración.') });
  if (!V) return;
  V.setLight(T.luz || {}); barra(); vista('M', true); lados(); estado();
  if (bor) {
    const viejo = nv(S.online) > nv(bor.base);
    if (viejo) dialogo('Hay una versión más nueva en línea', '<p>Tienes un borrador en esta computadora, pero después se publicó otra versión de esta casa. Puedes seguir con tu borrador o empezar desde lo que está en línea.</p>', [['Empezar desde lo que está en línea', 'n'], ['Seguir con mi borrador', 's', 'pri']]).then(r => { if (r === 'n') { escribe('gred_' + S.code, null); location.reload(); } });
    else toast('Se abrió tu borrador donde lo dejaste');
  } else if (S.bor && !esp) toast('Plano armado desde las fotos, con medidas aproximadas. Revísalo y dale Publicar.', 7000);
  if (esp) vigila(S.online);
}

/* ---------- la casa en edición ---------- */
// deja fijo el lugar de cada mueble: el visor los recorre solo para que no se encimen, y aquí manda la mano
function congela(p) {
  const f = GRVisor._fit(p);
  (p.items || []).forEach((it, k) => {
    const o = it[4] = it[4] || {}, x = it[1], z = it[2], X = f.pos[k][0], Z = f.pos[k][1], t = it[0];
    if (o.v == null) {
      if (t === 'buro') o.v = Math.abs(Math.round(X * 7 + Z * 13)) % 3; else if (t === 'mesaCentro') o.v = Math.abs(Math.round(X * 5 + Z * 11)) % 2;
      else if (t === 'planta' && !o.tipo) { const sd = o.seed != null ? o.seed : Math.abs(Math.round(x * 3 + z * 7)); o.seed = sd; o.v = Math.abs(Math.round(sd + X * 9 + Z * 17)); }
    }
    if (t === 'camioneta' && !o.modelo) { const c = o.color || '#3a3f45'; let h = 0; for (let i = 0; i < c.length; i++) h = (h * 31 + c.charCodeAt(i)) % 9973; o.modelo = ['sedan', 'hatch', 'suv', 'pickup'][h % 4]; }
    o.fijo = 1; it[1] = r3(X); it[2] = r3(Z);
  });
  sucio(p);
}
function sucio(p) { delete p._fit; delete p._fitK; delete p.__in; delete p.__wl; delete p.__lamps; }
const KIN = ['walls', 'floors', 'ceilings', 'ground', 'boxes'];
const sinPriv = (k, v) => k[0] === '_' ? undefined : v, conIds = (k, v) => k[0] === '_' && k !== '__ids' ? undefined : v;
const serP = p => JSON.stringify(p, sinPriv), foto = () => JSON.stringify(T, conIds);
function carga(t) {   // empieza a editar desde esta versión
  const lms = T ? T.levels.map(l => l.plan.__lm) : [];
  S.orig = t.levels.map(l => JSON.stringify(l.plan, sinPriv)); S.lmap = t.levels.map(l => l.plan.lmap || null); S.base = []; S.origT = JSON.stringify(t, sinPriv);
  T = window.TOUR = t;
  t.levels.forEach((l, i) => { const p = l.plan; delete p.lmap; p.items = p.items || []; p.boxes = p.boxes || []; congela(p); KIN.forEach(k => { p[k] = p[k] || []; }); l.rooms = l.rooms || [];
    p.__ids = {}; KIN.forEach(k => { p.__ids[k] = p[k].map((_, j) => j); }); p.__rec = 1; if (lms[i]) p.__lm = lms[i]; });
  S.ref = t.levels.map(l => serP(l.plan)); S.cur = S.guardado = foto(); U.u = []; U.r = []; S.sel = []; S.parada = -1; FR.s = null; FR.ir = 0;
}
function pon(dst, src) { Object.keys(dst).forEach(k => { if (k[0] !== '_' || k === '__ids') delete dst[k]; }); Object.assign(dst, src); }
function restaura(txt) {
  const t = JSON.parse(txt);
  t.levels.forEach((l, i) => { const p = T.levels[i].plan; pon(p, l.plan); sucio(p); T.levels[i].n = l.n; T.levels[i].rooms = l.rooms; });
  const fi = T.stops.indexOf(FR.s); T.stops = t.stops; if (fi >= 0) FR.v = FR.s = t.stops[fi] && t.stops[fi].n === FR.s.n ? t.stops[fi] : t.stops.find(s => s.n === FR.s.n && String(s.f) === String(FR.s.f)) || t.stops[fi] || null; if (t.luz) T.luz = t.luz; else delete T.luz; if (t.vec) T.vec = t.vec; else delete T.vec;
  if (S.parada >= T.stops.length) S.parada = -1;
}

/* deshacer y rehacer */
const U = { u: [], r: [], k: null, t: 0 };
function edita(fn, k, o) {   // k agrupa cambios seguidos del mismo campo en un solo paso
  const now = performance.now();
  if (!(k && k === U.k && now - U.t < 900)) { U.u.push(S.cur); if (U.u.length > 120) U.u.shift(); U.r = []; }
  U.k = k || null; U.t = now; fn(); cambio(o);
}
function cambio(o) { o = o || {}; S.cur = foto(); if (o.geo !== 0) rehace(); if (o.luz) V.setLight(T.luz || {}); if (!o.campo) derecha(); if (!o.solo) lista(); estado(); guardaBorrador(); barrio(o.vec); fotoReal(); }
function paso(de, a) {
  if (OP) cancela(); if (!de.length) return;
  a.push(S.cur); S.cur = de.pop(); restaura(S.cur); U.k = null; S.sel = S.sel.filter(s => elem(s)); V.setLight(T.luz || {}); rehace(); barra(); lados(); estado(); guardaBorrador(); barrio();
}
/* la ciudad de alrededor: la arma recorrido/vecindario.js, igual que en el recorrido; aquí solo se ve. Las vecinas similares copian la fachada, así que se rehacen al cambiarla */
let VC = null, tVc = 0;
function barrio(ya) { clearTimeout(tVc); if (VC) tVc = setTimeout(() => VC.cambia(), ya ? 0 : 900); }
let tBo = 0;
function guardaBorrador() {
  clearTimeout(tBo); tBo = setTimeout(() => { const lim = S.cur === S.guardado && S.abierta === S.online;
    if (!escribe('gred_' + S.code, lim ? null : JSON.stringify({ base: S.online, abierta: S.abierta, orig: S.origT, snap: S.cur, t: Date.now() }))) toast('No cupo el borrador en esta computadora. Publica para no perder los cambios.', 5000); estado(); }, 500);
}
const hayCambios = () => S.cur !== S.guardado || S.abierta !== S.online;
function estado() {
  $('undo').disabled = !U.u.length; $('redo').disabled = !U.r.length;
  $('publicar').disabled = !!S.pub || !hayCambios();
  $('est').textContent = S.pub || (hayCambios() ? 'Borrador sin publicar' : S.fin || 'Sin cambios');
}

/* ---------- luz horneada: cada pieza conserva la suya ---------- */
function base(li) {
  if (S.base[li]) return S.base[li];
  const p = JSON.parse(S.ref[li]); p.__rec = 1; p.__noao = 1; const d = GRVisor._build(p, true), n = d.nA, v = d.solid, q = [];
  for (let i = 0; i + 5 < n; i += 6) { const a = i * 11, c = a + 22; q.push([i, eje(v, a), (v[a] + v[c]) / 2, (v[a + 1] + v[c + 1]) / 2, (v[a + 2] + v[c + 2]) / 2]); }
  return S.base[li] = { v: v.slice(0, n * 11), rec: d.rec, nA: n, hA: d.hA, q: q };
}
function eje(v, a) { const x = v[a + 3], y = v[a + 4], z = v[a + 5]; return x > .9 ? 1 : x < -.9 ? 2 : y > .9 ? 3 : y < -.9 ? 4 : z > .9 ? 5 : z < -.9 ? 6 : 0; }
function baseUv(li, lm) {   // de qué vértice del archivo de luz sale cada vértice de la casa como se abrió
  const b = base(li); if (b.lm === lm) return b;
  b.lm = lm; b.uv = null; const n = b.nA;
  if (lm.nA === n && lm.hA === b.hA) { b.uv = lm.uv; b.src = new Int32Array(n).map((_, i) => i); }
  else if (S.lmap[li]) {
    b.uv = GRVisor._lmapUv(S.lmap[li], lm, b);
    if (b.uv) { b.src = new Int32Array(n); let o = 0; const s = S.lmap[li].s; for (let i = 0; i < s.length; i += 2) for (let j = 0; j < s[i]; j++) b.src[o++] = s[i + 1] < 0 ? s[i + 1] : s[i + 1] + j; }
  }
  if (b.uv) brillo(b, lm); return b;
}
function brillo(b, lm) {   // las caras que en la casa original quedaban tapadas salieron negras: no sirven para alumbrar algo nuevo
  let D = null, W = 0, H = 0, c = 3; const m = lm.img;
  try {
    if (m.data) { D = m.data; W = m.w; H = m.h; }
    else { const k = document.createElement('canvas'); W = k.width = m.naturalWidth || m.width; H = k.height = m.naturalHeight || m.height; const x = k.getContext('2d'); x.drawImage(m, 0, 0); D = x.getImageData(0, 0, W, H).data; c = 4; }
  } catch (e) { D = null; }
  b.q.forEach(q => { const k = q[0] * 2, U = b.uv; q[5] = true; if (!D || U[k] < 0) return;
    const p = (Math.min(H - 1, (U[k + 1] + U[k + 5]) / 2 * H | 0) * W + Math.min(W - 1, (U[k] + U[k + 4]) / 2 * W | 0)) * c; q[5] = .3 * D[p] + .59 * D[p + 1] + .11 * D[p + 2] > 20; });
}
function mapa(li, d, lm) {
  if (d.__m && d.__m.lm === lm) return d.__m;
  const b = baseUv(li, lm); if (!b.uv) return null;
  if (b.hA === d.hA && b.nA === d.nA) return d.__m = { lm: lm, uv: b.uv, src: b.src, igual: 1 };
  const n = d.nA, v = d.solid, uv = new Float32Array(n * 2).fill(-1), src = new Int32Array(n).fill(-1), ids = T.levels[li].plan.__ids, pl = T.levels[li].plan;
  const bien = i => b.uv[i * 2] >= 0;
  function cerca(lista, a, e) {   // cara de la casa original más cercana que mira al mismo lado
    const c = a + 22, x = (v[a] + v[c]) / 2, y = (v[a + 1] + v[c + 1]) / 2, z = (v[a + 2] + v[c + 2]) / 2; let m = 1e9, r = null;
    for (const q of lista) { if (q[1] !== e || !q[5] || !bien(q[0])) continue; const k = (q[2] - x) ** 2 + (q[3] - y) ** 2 + (q[4] - z) ** 2; if (k < m) { m = k; r = q; } }
    return r;
  }
  function cara(i, R) {
    const a = i * 11, e = eje(v, a); let q = null, j;
    if (R) q = cerca(b.q.filter(q => q[0] >= R[0] && q[0] < R[1]), a, e);
    if (q) {   // misma pieza con otra medida: la luz se acomoda dentro de la cara original
      const p = q[0] * 11, B = b.v, o = p + 11, w = p + 22, U0 = b.uv, k = q[0] * 2;
      const ux = B[p] - B[o], uy = B[p + 1] - B[o + 1], uz = B[p + 2] - B[o + 2], wx = B[w] - B[o], wy = B[w + 1] - B[o + 1], wz = B[w + 2] - B[o + 2], uu = ux * ux + uy * uy + uz * uz || 1, ww = wx * wx + wy * wy + wz * wz || 1;
      for (j = 0; j < 6; j++) { const g = a + j * 11, X = v[g] - B[o], Y = v[g + 1] - B[o + 1], Z = v[g + 2] - B[o + 2], s = clamp((X * ux + Y * uy + Z * uz) / uu, 0, 1), t = clamp((X * wx + Y * wy + Z * wz) / ww, 0, 1);
        for (let c = 0; c < 2; c++) uv[(i + j) * 2 + c] = U0[k + 2 + c] + s * (U0[k + c] - U0[k + 2 + c]) + t * (U0[k + 4 + c] - U0[k + 2 + c]); src[i + j] = -2; }
      return;
    }
    q = cerca(b.q, a, e); if (!q) return;   // pieza nueva: toma la luz promedio de la cara más cercana
    const k = q[0] * 2, m = [(b.uv[k] + b.uv[k + 4]) / 2, (b.uv[k + 1] + b.uv[k + 5]) / 2];
    for (j = 0; j < 6; j++) { uv[(i + j) * 2] = m[0]; uv[(i + j) * 2 + 1] = m[1]; src[i + j] = -2; }
  }
  function huecosUv(R, i, id) {   // en un muro cambiado: la puerta o ventana que sigue igual conserva su luz; una hoja nueva o movida se alumbra como los muebles
    const sal = [], O = id >= 0 && b.rec.ops[id] || [], ig = (x, y) => { for (let j = 0; j < 11; j++) if (Math.abs(v[x * 11 + j] - b.v[y * 11 + j]) > .0005) return false; return true; };
    (d.rec.ops[i] || []).forEach(z => { const m = z[2] - z[1]; if (!m || z[2] > n) return;
      const w = O.find(y => y[2] - y[1] === m && y[2] <= b.nA && ig(z[1], y[1]) && ig(z[2] - 1, y[2] - 1) && ig(z[1] + (m >> 1), y[1] + (m >> 1)));
      if (w) for (let j = 0; j < m; j++) { src[z[1] + j] = b.src[w[1] + j]; uv[(z[1] + j) * 2] = b.uv[(w[1] + j) * 2]; uv[(z[1] + j) * 2 + 1] = b.uv[(w[1] + j) * 2 + 1]; }
      else if ((pl.walls[i].open[z[0]] || {}).kind !== 'door') return;
      sal.push([z[1], z[2]]); });
    return sal;
  }
  KIN.forEach(k => (d.rec[k] || []).forEach((R, i) => {
    if (!R || R[0] >= n || (k === 'boxes' && pl.boxes[i][7] && pl.boxes[i][7].furn)) return;
    const id = ids[k][i], B = id >= 0 ? b.rec[k][id] : null, m = R[1] - R[0];
    if (B && B[0] < b.nA && B[1] - B[0] === m) { for (let j = 0; j < m; j++) { src[R[0] + j] = b.src[B[0] + j]; uv[(R[0] + j) * 2] = b.uv[(B[0] + j) * 2]; uv[(R[0] + j) * 2 + 1] = b.uv[(B[0] + j) * 2 + 1]; } }
    else {
      const sal = k === 'walls' ? huecosUv(R, i, id) : null;
      for (let i2 = R[0]; i2 + 5 < R[1]; i2 += 6) { if (sal && sal.some(z => i2 >= z[0] && i2 < z[1])) continue; cara(i2, B); }
    }
  }));
  return d.__m = { lm: lm, uv: uv, src: src };
}
function lmapDe(m, d, lm) {   // forma compacta que se publica con el plano
  const s = [], x = [], u16 = v => Math.round(clamp(v, 0, 1) * 65535); let i = 0;
  while (i < d.nA) { const a = m.src[i]; let j = i + 1; while (j < d.nA && (a < 0 ? m.src[j] === a : m.src[j] === a + j - i)) j++; s.push(j - i, a);
    if (a === -2) for (let k = i; k < j; k++) { const p = u16(m.uv[k * 2]), q = u16(m.uv[k * 2 + 1]); x.push(p & 255, p >> 8, q & 255, q >> 8); } i = j; }
  let b = ''; for (let k = 0; k < x.length; k += 8192) b += String.fromCharCode.apply(null, x.slice(k, k + 8192));
  return { k: d.hA, h: lm.hA, s: s, x: b ? btoa(b) : '' };
}

/* ---------- rehacer el dibujo ---------- */
let tAO = 0;
function rehace() {
  const p = P(); sucio(p); p.__noao = 1; V.edit.rebuild(p); clearTimeout(tAO);
  tAO = setTimeout(function fin() { if (OP || mueve > 0) { tAO = setTimeout(fin, 200); return; } p.__noao = 0; if (P() === p) { sucio(p); V.edit.rebuild(p); } }, 350);
}
function techo() { if (S.techo !== 'a') return S.techo === 's' ? 1 : 0; const c = V && V.edit.cam; return !c || (c.ty + Math.sin(c.pitch) * c.dist < 2.62 || c.pitch < .3) ? 1 : 0; }

/* ---------- piezas ---------- */
const RECT = { box: 'boxes', floor: 'floors', ceil: 'ceilings', ground: 'ground' }, ARR = Object.assign({ item: 'items', wall: 'walls' }, RECT);
function elem(s) {
  if (s.k === 'op') { const w = P().walls[s.i]; return w && w.open && w.open[s.j]; }
  if (s.k === 'room') return T.levels[S.li].rooms[s.i];
  return P()[ARR[s.k]][s.i];
}
const igual = (a, b) => a && b && a.k === b.k && a.i === b.i && a.j === b.j, tiene = s => S.sel.some(q => igual(q, s));
function rectDe(k, e) {
  if (k === 'box') return { x0: Math.min(e[0], e[3]), y0: Math.min(e[1], e[4]), z0: Math.min(e[2], e[5]), x1: Math.max(e[0], e[3]), y1: Math.max(e[1], e[4]), z1: Math.max(e[2], e[5]) };
  if (k === 'ground') return { x0: e[0], y0: e[1] - .2, z0: e[2], x1: e[3], y1: e[1], z1: e[4] };
  const y = k === 'ceil' ? e[4] || 2.5 : 0; return { x0: e[0], y0: y, z0: e[1], x1: e[2], y1: y, z1: e[3] };
}
function ponRect(k, e, r) {
  for (const c in r) r[c] = r3(r[c]);
  if (k === 'box') { e[0] = r.x0; e[1] = r.y0; e[2] = r.z0; e[3] = r.x1; e[4] = r.y1; e[5] = r.z1; }
  else if (k === 'ground') { e[0] = r.x0; e[1] = r.y1; e[2] = r.z0; e[3] = r.x1; e[4] = r.z1; }
  else { e[0] = r.x0; e[1] = r.z0; e[2] = r.x1; e[3] = r.z1; if (k === 'ceil') e[4] = r.y1; }
}
function localDe(it) {
  const o = it[4] || {}, y = (o.yy || 0) + (o.y || 2.1);
  if (it[0] === 'luz') return { lo: [-.12, y - .12, -.12], hi: [.12, y + .12, .12] };
  return GRVisor._loc(P(), it) || { lo: [-.2, 0, -.2], hi: [.2, .4, .2] };
}
function esquinas(s) {   // ocho esquinas de la pieza
  const e = elem(s); let b, f = p => p;
  if (s.k === 'item') { const l = localDe(e), a = (e[3] || 0) * RAD, c = Math.cos(a), n = Math.sin(a); b = [l.lo[0], l.lo[1], l.lo[2], l.hi[0], l.hi[1], l.hi[2]]; f = p => [p[0] * c + p[2] * n + e[1], p[1], -p[0] * n + p[2] * c + e[2]]; }
  else if (s.k === 'wall' || s.k === 'op') {
    const w = P().walls[s.i], t = (w.t || .12) / 2 + (s.k === 'op' ? .02 : 0), u0 = s.k === 'op' ? e.from : e.from - t, u1 = s.k === 'op' ? e.to : e.to + t, y0 = s.k === 'op' ? e.sill || 0 : 0, y1 = s.k === 'op' ? e.head || 2.1 : e.h || 2.5;
    b = w.ax === 'x' ? [u0, y0, w.c - t, u1, y1, w.c + t] : [w.c - t, y0, u0, w.c + t, y1, u1];
  } else if (s.k === 'room') b = [e[1] - .15, 0, e[2] - .15, e[1] + .15, .3, e[2] + .15];
  else { const r = rectDe(s.k, e); b = [r.x0, r.y0, r.z0, r.x1, r.y1, r.z1]; }
  return [[0, 1, 2], [3, 1, 2], [3, 1, 5], [0, 1, 5], [0, 4, 2], [3, 4, 2], [3, 4, 5], [0, 4, 5]].map(q => f([b[q[0]], b[q[1]], b[q[2]]]));
}
function caja(sel) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; sel.forEach(s => esquinas(s).forEach(p => { for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], p[a]); b[a + 3] = Math.max(b[a + 3], p[a]); } })); return b; }
function pivote() {
  if (S.sel.length === 1 && S.sel[0].k === 'item') { const it = elem(S.sel[0]); if (['regadera', 'escalera', 'hueco', 'pergola'].indexOf(it[0]) < 0) return [it[1], Math.max(0, (it[4] || {}).yy || 0), it[2]]; }
  const b = caja(S.sel); return [(b[0] + b[3]) / 2, b[1], (b[2] + b[5]) / 2];
}
function cuarto(x, z) { let m = 1e9, r = ''; T.levels[S.li].rooms.forEach(q => { const d = Math.hypot(q[1] - x, q[2] - z); if (d < m) { m = d; r = q[0]; } }); return m < 4 ? r : ''; }
const OPN = { door: 'Puerta', window: 'Ventana', glassdoor: 'Cancel de vidrio', gap: 'Paso abierto' };
function nombre(s) {
  const e = elem(s); if (!e) return '';
  if (s.k === 'item') return (TIP[e[0]] || { n: e[0] }).n; if (s.k === 'wall') return e.h && e.h < 1.6 ? 'Muro bajo' : 'Muro'; if (s.k === 'op') return OPN[e.kind] || 'Hueco'; if (s.k === 'room') return 'Letrero ' + e[0];
  return { box: 'Bloque', floor: 'Piso', ceil: 'Plafón', ground: 'Terreno' }[s.k];
}

/* ---------- rayo del cursor y selección ---------- */
function rayo(x, y) {
  const s = V.edit.size(), vp = V.edit.vp(); if (!vp) return null;
  const m = GRVisor._inv(vp), a = x / s[0] * 2 - 1, b = 1 - y / s[1] * 2, u = z => { const w = m[3] * a + m[7] * b + m[11] * z + m[15]; return [(m[0] * a + m[4] * b + m[8] * z + m[12]) / w, (m[1] * a + m[5] * b + m[9] * z + m[13]) / w, (m[2] * a + m[6] * b + m[10] * z + m[14]) / w]; };
  const o = u(-1), f = u(.9), d = [f[0] - o[0], f[1] - o[1], f[2] - o[2]], l = Math.hypot(d[0], d[1], d[2]);
  return { o: o, d: [d[0] / l, d[1] / l, d[2] / l] };
}
function plano(r, y) { const t = (y - r.o[1]) / r.d[1]; return t > 0 && t < 90 ? [r.o[0] + r.d[0] * t, y, r.o[2] + r.d[2] * t] : null; }
function tri(r, A, a, b, c, m) {
  const o = r.o, d = r.d, ax = A[a], ay = A[a + 1], az = A[a + 2], ux = A[b] - ax, uy = A[b + 1] - ay, uz = A[b + 2] - az, vx = A[c] - ax, vy = A[c + 1] - ay, vz = A[c + 2] - az;
  const px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) return m;
  const tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) return m;
  const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) return m;
  const t = (vx * qx + vy * qy + vz * qz) / det; return t > .02 && t < m ? t : m;
}
function enCaja(r, b) { let a = 0, c = 1e9; for (let i = 0; i < 3; i++) { const k = 1 / (r.d[i] || 1e-9), p = (b[i] - r.o[i]) * k, q = (b[i + 3] - r.o[i]) * k; a = Math.max(a, Math.min(p, q)); c = Math.min(c, Math.max(p, q)); } return c >= a; }
function toca(x, y) {   // qué pieza está bajo el cursor
  const r = rayo(x, y), d = V.edit.data(); if (!r || !d || !d.rec) return null;
  const tch = techo(); let best = 1e9, hit = null;
  if (S.tab === 'P') for (let i = 0; i < T.levels[S.li].rooms.length; i++) { const q = V.project(sitioLetrero(T.levels[S.li].rooms[i])); if (q && Math.hypot(q[0] - x, q[1] - y) < 16) return { k: 'room', i: i, t: .1 }; }
  let l = null; P().items.forEach((it, i) => { if (it[0] !== 'luz') return; const o = it[4], q = V.project([it[1], (o.yy || 0) + (o.y || 2.1), it[2]]); if (q && Math.hypot(q[0] - x, q[1] - y) < 13) l = { k: 'item', i: i, t: .1 }; }); if (l) return l;
  const rango = (A, a, b, f, dos, gana) => { let m = 1e9; for (let i = a; i < b; i += 3) { const o = i * 11, mt = A[o + 10]; if (!tch && (mt > 19.5 || mt > 9.5 && mt < 11.5)) continue; if (!dos && A[o + 3] * r.d[0] + A[o + 4] * r.d[1] + A[o + 5] * r.d[2] > 0) continue; m = tri(r, A, o, o + 11, o + 22, m); } if (m < best || gana && m < 1e9 && m <= best + 1e-6) { best = m; hit = f(); } };
  const R = d.rec;
  ['ground', 'floors', 'ceilings', 'boxes'].forEach(k => (R[k] || []).forEach((q, i) => { if (!q) return; const s = { ground: 'ground', floors: 'floor', ceilings: 'ceil', boxes: 'box' }[k]; rango(d.solid, q[0], q[1], () => ({ k: s, i: i })); if (q[3] > q[2]) rango(d.glass, q[2], q[3], () => ({ k: s, i: i }), 1); }));
  (R.walls || []).forEach((q, i) => { if (!q) return; rango(d.solid, q[0], q[1], () => ({ k: 'wall', i: i })); (R.ops[i] || []).forEach(o => { const f = () => ({ k: 'op', i: i, j: o[0] }); rango(d.solid, o[1], o[2], f, 0, 1); rango(d.glass, o[3], o[4], f, 1); }); });
  (R.items || []).forEach((q, i) => {
    if (!q) return; const s = { k: 'item', i: i }; if (!enCaja(r, caja([s]))) return;
    rango(d.solid, q[0], q[1], () => s); if (q[3] > q[2]) rango(d.glass, q[2], q[3], () => s, 1);
    (R.kit[i] || []).forEach(k => { const b = d.kit.b[k[0]], bv = b[0] / 4, i0 = b[1][0][0] / 2 + k[1]; let m = 1e9; for (let j = i0; j < i0 + k[2]; j += 3) m = tri(r, d.kit.v, bv + d.kit.i[j] * 11, bv + d.kit.i[j + 1] * 11, bv + d.kit.i[j + 2] * 11, m); if (m < best) { best = m; hit = s; } });
  });
  // un paso abierto no tiene dibujo: se elige tocando el hueco del muro ya elegido
  S.sel.forEach(s => { if (s.k !== 'wall' && s.k !== 'op') return; const w = P().walls[s.i], a = w.ax === 'x' ? 2 : 0, t = (w.c - r.o[a]) / r.d[a]; if (!(t > 0 && t < best + .3)) return; const u = r.o[2 - a] + r.d[2 - a] * t, h = r.o[1] + r.d[1] * t;
    (w.open || []).forEach((o, j) => { if (o.kind === 'gap' && u > o.from && u < o.to && h > (o.sill || 0) && h < (o.head || 2.1)) { hit = { k: 'op', i: s.i, j: j }; best = t; } }); });
  if (hit) { hit.t = best; hit.p = [r.o[0] + r.d[0] * best, r.o[1] + r.d[1] * best, r.o[2] + r.d[2] * best]; }
  return hit;
}
const sitioLetrero = q => [q[1], S.vista === 'D' ? 1.7 : 2.6, q[2]];
function elige(s, mas) {
  const q = s ? { k: s.k, i: s.i, j: s.j } : null; deCara(s);
  if (!q) S.sel = []; else if (mas) S.sel = tiene(q) ? S.sel.filter(x => !igual(x, q)) : S.sel.concat([q]); else S.sel = [q];
  if (q && q.k === 'room') S.tab = 'P'; else if (q && S.tab !== 'O') S.tab = 'O';
  lados(); pista(); V.edit.redraw();
}

/* ---------- cámara ---------- */
let mueve = 0, ultimo = 0, ritmo = 16;
const cam = () => V.edit.cam, adentro = () => cam().dist < .6;
function limites() { const b = [1e9, 1e9, -1e9, -1e9]; P().floors.forEach(f => { b[0] = Math.min(b[0], f[0]); b[1] = Math.min(b[1], f[1]); b[2] = Math.max(b[2], f[2]); b[3] = Math.max(b[3], f[3]); }); return b[0] > b[2] ? [-4, -4, 4, 4] : b; }
function vuela(o, ya) { FR.ir = 0; V.goTo(Object.assign({ ms: 420 }, o), ya); }
function camara(o, ya) {   // o en coordenadas del plano, sin los ajustes de lente que hace goTo
  const c = Object.assign({ t: [-cam().tx, cam().ty, cam().tz], yaw: -cam().yaw, pitch: cam().pitch, dist: cam().dist, fov: cam().fov }, o), z = V.edit.zo;
  vuela({ t: c.t, yaw: c.yaw, pitch: c.pitch, dist: c.dist < .6 ? c.dist : c.dist / z[1], fov: c.dist < .6 ? c.fov / z[0] : c.fov }, ya);
}
function vista(v, ya) {
  const b = limites(), x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2, s = V.edit.size(), asp = Math.max(.7, s[0] / Math.max(1, s[1])), R = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + .6;
  const de = S.vista; S.vista = v;
  if (v === 'M') camara({ t: [x, .6, z], yaw: de === 'D' || ya ? inicial() : -cam().yaw, pitch: .85, fov: .75, dist: R / Math.sin(.375) * (asp < 1.1 ? 1.15 : .92) }, ya);
  else if (v === 'P') { const y = Math.round(-cam().yaw / (Math.PI / 2)) * Math.PI / 2, w = Math.abs(Math.sin(y)) > .5 ? [b[3] - b[1], b[2] - b[0]] : [b[2] - b[0], b[3] - b[1]]; camara({ t: [x, 0, z], yaw: y, pitch: 1.5695, fov: .3, dist: Math.max((w[1] + 3) * .57, (w[0] + 3) / 2 / asp) / Math.tan(.15) }, ya); }
  else {
    let p = [-cam().tx, cam().tz]; if (S.sel.length) { const q = pivote(); p = [q[0], q[2]]; }
    const st = T.stops.filter(q => (q.lvl || 0) === S.li && q.dist < .6).sort((a, c) => Math.hypot(a.t[0] - p[0], a.t[2] - p[1]) - Math.hypot(c.t[0] - p[0], c.t[2] - p[1]))[0];
    if (st) vuela({ t: st.t, yaw: st.yaw, pitch: st.pitch, dist: .01, fov: st.fov }, ya); else camara({ t: [clamp(p[0], b[0] + .4, b[2] - .4), 1.55, clamp(p[1], b[1] + .4, b[3] - .4)], pitch: .06, dist: .01, fov: 1.25 }, ya);
  }
  botones(); pista();
}
function inicial() { const s = T.stops.find(q => q.dist > .6 && (q.lvl || 0) === S.li) || T.stops.find(q => q.dist > .6); return s ? s.yaw : 0; }
function enfoca() {
  if (!S.sel.length) return vista(S.vista); const b = caja(S.sel), c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], r = Math.max(.7, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2);
  if (adentro()) { const e = [-cam().tx, cam().ty, cam().tz], dx = c[0] - e[0], dz = c[2] - e[2]; camara({ yaw: Math.atan2(dx, dz), pitch: clamp(Math.atan2(e[1] - c[1], Math.hypot(dx, dz)), -.9, .9) }); }
  else camara({ t: c, dist: Math.max(1.6, r / Math.sin(cam().fov / 2) * 1.5) });
}
function gira(dx, dy) { const c = cam(), i = adentro(); V.edit.stop(); if (S.vista === 'P') return corre(dx, dy); c.yaw += dx * (i ? -.0042 : .006); c.pitch = clamp(c.pitch + dy * (i ? -.0036 : .005), i ? -1.2 : .02, i ? 1.2 : 1.5695); camMovio(); }
function orbita(dx, dy) {   // con la ruedita presionada, como en Blender: desde la vista de arriba también pasa a la maqueta
  if (S.vista === 'P' && !adentro()) { const c = cam(), f = c.fov, g = Math.min(.95, f * 2.5); V.edit.stop(); S.vista = 'M'; c.fov = g; c.dist *= Math.tan(f / 2) / Math.tan(g / 2); botones(); pista(); }
  gira(dx, dy);
}
function zumba(dy) { const c = cam(); if (!adentro()) return acerca(Math.exp(clamp(dy, -80, 80) * .008), V.edit.size()[0] / 2, V.edit.size()[1] / 2); V.edit.stop(); c.tx -= Math.sin(c.yaw) * dy * .012; c.tz -= Math.cos(c.yaw) * dy * .012; camMovio(); }
function corre(dx, dy) {
  const c = cam(), i = adentro(); V.edit.stop(); const u = i ? .006 : 2 * c.dist * Math.tan(c.fov / 2) / V.edit.size()[1], s = Math.sin(c.yaw), k = Math.cos(c.yaw);
  c.tx += k * dx * u; c.tz -= s * dx * u;
  const f = i ? u * dy : dy * u / Math.max(.35, Math.sin(c.pitch)); c.tx += s * f; c.tz += k * f; camMovio();
}
function acerca(f, x, y) {
  const c = cam(); V.edit.stop();
  if (adentro()) { const d = f < 1 ? .28 : -.28; c.tx += Math.sin(c.yaw) * d; c.tz += Math.cos(c.yaw) * d; return camMovio(); }
  const r = rayo(x, y), p = r && plano(r, c.ty), n = clamp(c.dist * f, 1.2, 110); f = n / c.dist;
  if (p && Math.hypot(p[0] + c.tx, p[2] - c.tz) < 30) { c.tx = -p[0] + (c.tx + p[0]) * f; c.tz = p[2] + (c.tz - p[2]) * f; }
  c.dist = n; camMovio();
}
let tMo = 0;
function camMovio() {   // si la laptop va lenta, mientras se mueve la cámara se dibuja sin reflejos y al soltar queda completo
  const n = performance.now(); if (mueve && n - ultimo < 400) { ritmo = ritmo * .85 + (n - ultimo) * .15; if (ritmo > 48) S.slow = true; } ultimo = n;
  mueve = 1; FR.ir = 0; V.edit.redraw(); clearTimeout(tMo); tMo = setTimeout(() => { mueve = 0; V.edit.redraw(); }, 160);
}
const tecla = {};
function camina(t0) {
  let ant = t0 || performance.now();
  requestAnimationFrame(function go(t) {
    const dt = clamp((t - ant) / 1000, 0, .06); ant = t;
    const a = (tecla.ArrowUp ? 1 : 0) - (tecla.ArrowDown ? 1 : 0), g = (tecla.ArrowRight ? 1 : 0) - (tecla.ArrowLeft ? 1 : 0); if (!a && !g || !adentro()) { tecla.va = 0; return; }
    const c = cam(), v = (tecla.Shift ? 3.4 : 1.7) * dt; V.edit.stop(); c.tx += Math.sin(c.yaw) * a * v; c.tz += Math.cos(c.yaw) * a * v; c.yaw -= g * 1.5 * dt; camMovio(); requestAnimationFrame(go);
  });
}

/* ---------- ir de un cuarto a otro ---------- */
const nz = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function choca(li, a, b) {   // qué tan lejos se llega de a hacia b sin topar con un muro (0 a 1)
  let m = 1; T.levels[li].plan.walls.forEach(w => { if ((w.h || 2.5) < 1.3) return; const i = w.ax === 'x' ? 1 : 0, d = b[i] - a[i]; if (Math.abs(d) < 1e-6) return; const t = (w.c - a[i]) / d; if (t <= 0 || t >= m) return; const u = a[1 - i] + (b[1 - i] - a[1 - i]) * t; if (u > w.from - .05 && u < w.to + .05) m = t; }); return m;
}
let CU = { k: '', L: [] };
function cuartos() {   // todos los cuartos de la casa: los letreros de cada planta y las paradas que no tienen letrero
  const k = JSON.stringify(T.levels.map(l => l.rooms)) + JSON.stringify(T.stops.map(s => [s.n, s.lvl, s.dist < .6, s.t])); if (CU.k === k) return CU.L; const L = [];
  T.levels.forEach((l, li) => {
    const R = l.rooms.map((r, i) => ({ li: li, n: r[0], p: [r[1], r[2]] })), st = T.stops.filter(s => (s.lvl || 0) === li && s.dist < .6), par = [];
    st.forEach((s, j) => R.forEach((r, i) => { const a = nz(s.n), b = nz(r.n), d = Math.hypot(s.t[0] - r.p[0], s.t[2] - r.p[1]); if (a.split(/[^a-z0-9]+/).indexOf(b.split(/[^a-z0-9]+/)[0]) < 0 && b.indexOf(a) < 0 || d > 7) return; par.push([d + (a === b ? -20 : a.indexOf(b) === 0 ? -8 : 0) + (choca(li, [s.t[0], s.t[2]], r.p) < 1 ? 4 : 0), i, j]); }));
    const ur = {}, us = {}; par.sort((x, y) => x[0] - y[0]).forEach(q => { if (ur[q[1]] || us[q[2]]) return; ur[q[1]] = us[q[2]] = 1; const r = R[q[1]], s = st[q[2]]; r.st = s; if (nz(s.n).indexOf(nz(r.n)) === 0 && !/ y |-/.test(s.n.slice(r.n.length))) r.n = s.n; });
    st.forEach((s, j) => { if (!us[j]) R.push({ li: li, n: s.n, p: [s.t[0], s.t[2]], st: s }); });
    const c = {}; R.forEach(r => { c[r.n] = (c[r.n] || 0) + 1; if (c[r.n] > 1) r.n += ' ' + c[r.n]; L.push(r); });
  });
  CU = { k: k, L: L }; return L;
}
function sitioDe(q) {   // para un cuarto sin parada: dónde pararse para verlo lo más completo posible
  const al = P().items.map((it, i) => [it, i]).filter(x => ['luz', 'plafon', 'tapete', 'hueco'].indexOf(x[0][0]) < 0).map(x => caja([{ k: 'item', i: x[1] }])).filter(b => b[4] > 1.25 && b[1] < 1.7);
  const mal = (x, z) => al.some(b => x > b[0] - .3 && x < b[3] + .3 && z > b[2] - .3 && z < b[5] + .3), lib = (x, z, a) => { const n = 5, e = [x + Math.sin(a) * n, z + Math.cos(a) * n]; let f = choca(S.li, [x, z], e) * n; for (let d = .3; d < f; d += .25) if (al.some(b => { const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; return X > b[0] && X < b[3] && Z > b[2] && Z < b[5]; })) { f = d; break; } return f; };
  let m = -1, o = [q.p[0], q.p[1], 0];
  for (let r = 0; r <= 2.4; r += .4) for (let i = 0; i < (r ? 16 : 1); i++) {
    const a = i * Math.PI / 8, x = q.p[0] - Math.sin(a) * r, z = q.p[1] - Math.cos(a) * r; if (r && choca(S.li, q.p, [x, z]) < 1 || mal(x, z)) continue; let c = 9; for (let j = 0; j < 8; j++) c = Math.min(c, lib(x, z, j * Math.PI / 4)); if (c < .28) continue;
    for (let j = r ? -1 : 0; j < (r ? 2 : 16); j++) { const g = r ? a + j * .3 : j * Math.PI / 8, f = lib(x, z, g) * (r ? 1 : .85) - Math.abs(r ? j : 0) * .1; if (f > m) { m = f; o = [x, z, g, f]; } }
  }
  return o;
}
function aCuarto(q) {
  if (!q) return; if (OP) cancela(); const ya = q.li !== S.li; if (ya) nivel(q.li, true); S.sel = []; S.vista = 'D'; let s = q.st;
  if (s) vuela({ t: s.t, yaw: s.yaw, pitch: s.pitch, dist: .01, fov: s.fov }, ya); else { const o = sitioDe(q); camara({ t: [o[0], 1.55, o[1]], yaw: o[2], pitch: o[3] < 1.6 ? .5 : .1, dist: .01, fov: 1.25 }, ya); }
  S.cu = q; S.cuT = performance.now(); fotoDe(q.st || { n: q.n }); lados(); botones(); pista(); marcaCuarto();
}
function cuartoActual() {
  if (performance.now() - (S.cuT || -1e9) < 700) return S.cu; if (!adentro()) return null; const p = [-cam().tx, cam().tz]; let m = 1e9, r = null;
  cuartos().forEach(q => { if (q.li !== S.li) return; const s = q.st ? Math.hypot(q.st.t[0] - p[0], q.st.t[2] - p[1]) : 9, d = Math.min(Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) + (choca(S.li, p, q.p) < 1 ? 4 : 0), s < .3 ? 0 : 9e8); if (d < m) { m = d; r = q; } }); return r;
}
function otroCuarto(d) { const L = cuartos(), i = L.indexOf(S.vista === 'D' ? cuartoActual() : null); aCuarto(i < 0 ? L.filter(q => q.li === S.li)[0] || L[0] : L[(i + d + L.length) % L.length]); }
let cuH = '', cuP = '';
function barraCuartos() {
  const L = cuartos(), o = S.li, nom = i => T.levels[i].n || ['Planta baja', 'Planta alta', 'Azotea'][i] || 'Nivel ' + (i + 1); let h = '<b>Ir a</b>';
  L.forEach((q, i) => { if (q.li === o) h += '<button data-q="' + i + '">' + esc(q.n) + '</button>'; }); T.levels.forEach((l, i) => { if (i !== o && L.some(q => q.li === i)) h += '<button class="piso" data-q="' + L.findIndex(q => q.li === i) + '" title="Cuartos de ' + esc(nom(i)) + '">' + (i > o ? '↑ ' : '↓ ') + esc(nom(i)) + '</button>'; });
  if (h !== cuH) { $('cuartos').innerHTML = cuH = h; cuP = ''; } $('cuartos').hidden = !L.length; marcaCuarto();
}
function marcaCuarto() { if (V) fotoReal(); if (!V || !cuH) return; const q = S.vista === 'D' ? cuartoActual() : null, i = q ? cuartos().indexOf(q) : -1, k = S.li + ':' + i; if (k === cuP) return; cuP = k; $('cuartos').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === i && !b.classList.contains('piso'))); }
$('cuartos').onclick = e => { const b = e.target.closest('button'); if (!b) return; b.blur(); aCuarto(cuartos()[+b.dataset.q]); };

/* ---------- mover, girar y cambiar tamaño ---------- */
const imanOn = e => S.iman !== !!(e && (e.ctrlKey || e.metaKey)), red = (v, p) => Math.round(v / p) * p;
function regresa(e, c) { const n = copia(c); if (Array.isArray(e)) { e.length = 0; n.forEach(x => e.push(x)); } else { Object.keys(e).forEach(k => delete e[k]); Object.assign(e, n); } }
function empieza(t, o) {
  o = o || {}; if (OP) termina(); if (!S.sel.length) return toast('Primero elige algo de la casa');
  const sel = S.sel.filter(s => !(s.k === 'op' && S.sel.some(q => q.k === 'wall' && q.i === s.i)));
  OP = Object.assign({ t: t, eje: null, num: '', els: sel.map(s => { if (t === 'R' && esPuerta(s) && elem(s)._ang != null) elem(s).ang = r3(elem(s)._ang); return { s: s, e: copia(elem(s)) }; }), pv: pivote(), m0: [mx, my], antes: S.cur, xf: {} }, o);
  if (t === 'R' && sel.length === 1 && sel[0].k === 'op') { if (!esPuerta(sel[0])) { OP = null; return toast('Las ventanas y los pasos no giran'); } OP.pv = bisagra(sel[0]); }
  if (sel.length === 1 && sel[0].k === 'op') OP.sel0 = [Object.assign({}, sel[0])];
  const r = rayo(mx, my); OP.hor = r && r.d[1] < -.12 && !!plano(r, OP.pv[1]);
  if (t === 'G' && S.sel.every(s => s.k === 'op')) OP.pv[1] = caja(S.sel)[1];
  OP.p0 = punto(mx, my); OP.a0 = angulo(mx, my); const q = V.project(OP.pv) || [mx + 80, my]; OP.r0 = Math.max(12, Math.hypot(mx - q[0], my - q[1])); OP.y0 = altura(mx, my);
  prepara(); botones(); pista(); V.edit.redraw();
}
function bisagra(s) { const w = P().walls[s.i], e = elem(s), u = e.hinge === 'to' ? e.to : e.from; return w.ax === 'x' ? [u, 1, w.c] : [w.c, 1, u]; }
function abertura(e) { const g = Math.abs(e._ang != null ? e._ang : e.ang || 0) / RAD; return g < 1 ? 'Cerrada' : e.corre ? 'Abierta ' + Math.round(Math.min(1, g / 90) * 100) + '%' : 'Abierta ' + Math.round(g) + '°'; }
function punto(x, y) {
  const r = rayo(x, y); if (!r) return OP.pv.slice(); if (OP.hor) { const p = plano(r, OP.pv[1]); if (p) return p; return OP.ult || OP.pv.slice(); }
  const c = cam(), n = [-Math.sin(c.yaw), 0, Math.cos(c.yaw)], k = r.d[0] * n[0] + r.d[2] * n[2], t = ((OP.pv[0] - r.o[0]) * n[0] + (OP.pv[2] - r.o[2]) * n[2]) / k;
  return t > 0 && t < 60 ? [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t, r.o[2] + r.d[2] * t] : OP.pv.slice();
}
function sobreRecta(r, p, d) {   // punto de la recta p + d·s más cercano al rayo
  const w = [r.o[0] - p[0], r.o[1] - p[1], r.o[2] - p[2]], b = r.d[0] * d[0] + r.d[1] * d[1] + r.d[2] * d[2], D = r.d[0] * w[0] + r.d[1] * w[1] + r.d[2] * w[2], E = d[0] * w[0] + d[1] * w[1] + d[2] * w[2], n = 1 - b * b; return n < 1e-4 ? 0 : (E - b * D) / n;
}
const altura = (x, y) => { const r = rayo(x, y); return r ? sobreRecta(r, OP.pv, [0, 1, 0]) : 0; };
function angulo(x, y) { const r = rayo(x, y), p = r && r.d[1] < -.1 && plano(r, OP.pv[1]); if (p && !adentro()) return Math.atan2(p[0] - OP.pv[0], p[2] - OP.pv[2]) / RAD; return -x * .5; }
const PMAX = 110 * RAD, esPuerta = s => s.k === 'op' && elem(s).kind === 'door';
function muroEn(r) {   // muro al que apunta el cursor: [índice, lugar a lo largo, altura]
  if (!r) return null; let m = 1e9, h = null; const alto = r.d[1] < -.9;
  P().walls.forEach((w, i) => { const H = w.h || 2.5; if (H < 1.5) return; const a = w.ax === 'x' ? 2 : 0;
    if (alto) { const p = plano(r, H); if (!p) return; const d = Math.abs(p[a] - w.c), u = p[2 - a]; if (u > w.from && u < w.to && d < .6 && d < m) { m = d; h = [i, u, null]; } return; }
    const t = (w.c - r.o[a]) / r.d[a], u = r.o[2 - a] + r.d[2 - a] * t, y = r.o[1] + r.d[1] * t; if (t > .05 && t < m && u > w.from && u < w.to && y > -.05 && y < H + .06) { m = t; h = [i, u, y]; } }); return h;
}
function pasaA(q, e, i) { P().walls[q.s.i].open.splice(q.s.j, 1); const w = P().walls[i]; w.open = w.open || []; w.open.push(e); q.s = { k: 'op', i: i, j: w.open.length - 1 }; S.sel = [q.s]; }
const anchoOk = o => o.to - o.from <= 2.3;
function enPaso(e, o) { e.from = o.from; e.to = o.to; e.head = o.head || 2.1; delete e.sill; if (o.to - o.from > 1.3 && !e.corre) { e.hojas = 2; e.fija = 1; } }
function llevaHueco(im) {   // puerta o ventana que sigue al cursor de un muro a otro
  const q = OP.els[0], h = muroEn(rayo(mx, my)), e = elem(q.s), n = q.e.to - q.e.from;
  if (OP.du == null) { OP.i0 = q.s.i; const t = OP.suelta ? null : muroEn(rayo(OP.m0[0], OP.m0[1])); OP.du = t && t[0] === q.s.i && Math.abs(t[1] - (e.from + e.to) / 2) < n ? t[1] - (e.from + e.to) / 2 : 0; OP.dy = t && t[0] === q.s.i && t[2] != null ? t[2] - (e.sill || 0) : null; }
  if (!h) return; const w = P().walls[h[0]], H = w.h || 2.5, L = w.to - w.from; OP.no = L < n + .02 || H < (q.e.head || 2.1) - (q.e.sill || 0); if (OP.no) return;
  const ps = e.kind === 'door' && (w.open || []).find(o => o.kind === 'gap' && h[1] > o.from && h[1] < o.to && anchoOk(o));
  if (ps) { OP.no = false; regresa(e, q.e); if (h[0] !== q.s.i) pasaA(q, e, h[0]); enPaso(e, ps); OP.tapa = ps; OP.xf = { hu: r3(e.from - w.from) }; return dibujaOP(); }
  let u = h[1] - OP.du - n / 2 - w.from; if (im) u = red(u, .05); u = clamp(w.from + u, w.from, w.to - n);
  if ((w.open || []).some(o => o !== e && o.to > u + .005 && o.from < u + n - .005)) { OP.no = true; return; }
  const a = q.e.sill || 0, k = (q.e.head || 2.1) - a; let y = a; if (e.kind === 'window' && h[2] != null) { y = OP.dy == null ? h[2] - k / 2 : h[2] - OP.dy; if (im) y = red(y, .05); if (Math.abs(y - a) < .12) y = a; }
  y = clamp(y, 0, H - k);
  OP.tapa = null; regresa(e, q.e); if (h[0] !== q.s.i) pasaA(q, e, h[0]);
  e.from = r3(u); e.to = r3(u + n); if (a || e.kind === 'window') e.sill = r3(y); e.head = r3(y + k); OP.xf = { hu: r3(u - w.from) }; dibujaOP();
}
const soloMuebles = () => OP.els.every(q => q.s.k === 'item');
function mueveOP(ev) {
  if (!OP) return; const im = imanOn(ev), nu = OP.num && !isNaN(parseFloat(OP.num.replace(',', '.'))) ? parseFloat(OP.num.replace(',', '.')) : null, X = {};
  if (OP.asa) { const r = rayo(mx, my); let d = r ? sobreRecta(r, OP.asa.p, OP.asa.d) - OP.s0 : 0; if (im) d = red(d, .05); if (nu != null) d = nu; OP.els.forEach(q => regresa(elem(q.s), q.e)); OP.asa.f(r3(d)); X.asa = d; }
  else if (OP.t === 'G') {
    let dx = 0, dz = 0, dy = 0;
    if (OP.lugar) return lugar(im);
    if (OP.els.length === 1 && OP.els[0].s.k === 'op') { if (!OP.eje && nu == null) return llevaHueco(im); if (!OP.eje) OP.eje = P().walls[OP.els[0].s.i].ax === 'x' ? 'x' : 'y'; }
    if (OP.eje === 'z') dy = altura(mx, my) - OP.y0; else { const p = punto(mx, my); OP.ult = p; dx = p[0] - OP.p0[0]; dz = p[2] - OP.p0[2]; if (!OP.hor && OP.els.every(q => q.s.k === 'op')) dy = p[1] - OP.p0[1]; }
    if (OP.eje === 'x') dz = 0; if (OP.eje === 'y') dx = 0; if (OP.pegado) { const q = OP.els[0], w = P().walls[q.s.i]; if (w.ax === 'x') dz = 0; else dx = 0; }
    if (nu != null) { dx = dy = dz = 0; if (OP.eje === 'y') dz = nu; else if (OP.eje === 'z') dy = nu; else dx = nu; } else if (im) { dx = red(dx, .05); dy = red(dy, .05); dz = red(dz, .05); }
    X.dx = dx; X.dy = dy; X.dz = dz; aplica(X);
    if (im && nu == null && soloMuebles() && OP.eje !== 'z') { const g = pegaMuro(OP.els.map(q => elem(q.s))); if (g[0] && OP.eje !== 'y') X.dx += g[0]; if (g[1] && OP.eje !== 'x') X.dz += g[1]; if (g[0] || g[1]) aplica(X); }
    if (im && nu == null && OP.els.length === 1 && OP.els[0].s.k === 'wall') { const w = elem(OP.els[0].s); let g = 0, m = .1; P().walls.forEach(v => { if (v === w) return; const c = v.ax === w.ax ? [v.c] : [v.from, v.to]; c.forEach(k => { if (Math.abs(k - w.c) < m) { m = Math.abs(k - w.c); g = k - w.c; } }); }); if (g) { if (w.ax === 'x') X.dz += g; else X.dx += g; aplica(X); } }
  } else if (OP.t === 'R') {
    let a = nu != null ? nu : angulo(mx, my) - OP.a0; a = ((a + 180) % 360 + 360) % 360 - 180; if (nu == null) a = im ? red(a, 15) : red(a, 1); if (!soloMuebles() && !OP.els.every(q => esPuerta(q.s))) a = red(a, 90); X.a = a; aplica(X);
  } else {
    const q = V.project(OP.pv) || OP.m0; let k = nu != null ? nu : Math.hypot(mx - q[0], my - q[1]) / OP.r0; if (nu == null && im) k = red(k, .05); k = clamp(k, .1, 10); X.k = [1, 1, 1]; if (!OP.eje) X.k = [k, k, k]; else X.k[{ x: 0, z: 1, y: 2 }[OP.eje]] = k; aplica(X);
  }
  OP.xf = X; dibujaOP();
}
function aplica(X) {
  const c = Math.cos((X.a || 0) * RAD), s = Math.sin((X.a || 0) * RAD), pv = OP.pv, dx = X.dx || 0, dy = X.dy || 0, dz = X.dz || 0, k = X.k || [1, 1, 1];
  const G = (x, z) => { const u = (x - pv[0]) * k[0], w = (z - pv[2]) * k[2]; return [r3(u * c + w * s + pv[0] + dx), r3(-u * s + w * c + pv[2] + dz)]; };
  OP.els.forEach(q => {
    const e = elem(q.s), o = q.e; regresa(e, o);
    if (q.s.k === 'item') {
      const p = OP.els.length > 1 || X.a || !X.k ? G(o[1], o[2]) : [o[1], o[2]], op = e[4] = e[4] || {}; e[1] = p[0]; e[2] = p[1]; e[3] = r3((((o[3] || 0) + (X.a || 0)) % 360 + 360) % 360);
      if (dy) { if (o[0] === 'plafon' || o[0] === 'luz') op.y = r3(Math.max(.1, (op.y || (o[0] === 'luz' ? 2.1 : 2.5)) + dy)); else { op.yy = r3(Math.max(-.5, (op.yy || 0) + dy)); if (!op.yy) delete op.yy; } }
      if (X.k) { const b = op.e || [1, 1, 1]; op.e = b.map((v, i) => r3(clamp(v * k[i], .15, 6))); if (op.e.every(v => v === 1)) delete op.e; }
    } else if (q.s.k === 'room') { const p = G(o[1], o[2]); e[1] = p[0]; e[2] = p[1]; }
    else if (q.s.k === 'wall') {
      const a = o.ax === 'x' ? [G(o.from, o.c), G(o.to, o.c)] : [G(o.c, o.from), G(o.c, o.to)], v = Math.abs(a[0][0] - a[1][0]) < Math.abs(a[0][1] - a[1][1]), i = v ? 1 : 0, inv = a[0][i] > a[1][i];
      e.ax = v ? 'z' : 'x'; e.c = a[0][1 - i]; e.from = Math.min(a[0][i], a[1][i]); e.to = Math.max(a[0][i], a[1][i]); if (X.k && k[1] !== 1) e.h = r3((o.h || 2.5) * k[1]);
      const f = e.from; (e.open || []).forEach((w, j) => { const u = o.open[j], n = u.to - u.from, d = inv ? o.to - u.to : u.from - o.from, m = X.k ? (e.to - e.from) / (o.to - o.from) : 1; w.from = r3(f + d * m); w.to = r3(w.from + Math.min(n, (e.to - e.from) * .98)); if (inv && w.hinge !== undefined) w.hinge = w.hinge === 'to' ? 'from' : 'to'; });
      if (e.cin && Array.isArray(e.cin) && v !== (o.ax === 'z') && (X.a === 90 || X.a === -180) ) e.cin = [o.cin[1], o.cin[0]];
      if (e.mi && v !== (o.ax === 'z') && (X.a === 90 || X.a === -180)) e.mi = [o.mi[1], o.mi[0]];
    } else if (q.s.k === 'op' && X.a != null) {   // girar una puerta es abrirla o cerrarla
      if (o.kind === 'door') { const d = o.corre ? 90 * RAD : PMAX, v = clamp(clamp(o.ang || 0, -d, d) + X.a * RAD, -d, d); e.ang = r3(Math.abs(v) < .03 ? .001 * (o.ang < 0 ? -1 : 1) : v); e.fija = 1; }
    } else if (q.s.k === 'op') {
      const w = P().walls[q.s.i], n = (o.to - o.from) * (X.k ? (w.ax === 'x' ? k[0] : k[2]) : 1), m = (o.from + o.to) / 2 + (w.ax === 'x' ? dx : dz), a = clamp(m - n / 2, w.from, Math.max(w.from, w.to - n)); e.from = r3(a); e.to = r3(Math.min(w.to, a + n));
      const h = w.h || 2.5, H = (o.head || 2.1) - (o.sill || 0); if (o.sill || o.kind === 'window') { const y = clamp((o.sill || 0) + dy, 0, h - H); e.sill = r3(y); e.head = r3(y + H); } if (X.k && k[1] !== 1) e.head = r3(clamp((e.sill || 0) + H * k[1], .3, h));
    } else {
      const r = rectDe(q.s.k, o), a = G(r.x0, r.z0), b = G(r.x1, r.z1), n = { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]), y0: r.y0, y1: r.y1 };
      if (q.s.k === 'box') { n.y0 += dy; n.y1 = n.y0 + (r.y1 - r.y0) * k[1]; } else if (q.s.k !== 'floor') n.y1 += dy; ponRect(q.s.k, e, n);
    }
  });
}
function pegaMuro(its) {   // cuánto falta para tocar el muro más cercano (menos de 12 cm)
  let b = [1e9, 1e9, -1e9, -1e9]; its.forEach(it => { const l = localDe(it), a = (it[3] || 0) * RAD, c = Math.cos(a), s = Math.sin(a); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(q => { const x = q[0] ? l.hi[0] : l.lo[0], z = q[1] ? l.hi[2] : l.lo[2], X = x * c + z * s + it[1], Z = -x * s + z * c + it[2]; b = [Math.min(b[0], X), Math.min(b[1], Z), Math.max(b[2], X), Math.max(b[3], Z)]; }); });
  const g = [0, 0], m = [.12, .12];
  P().walls.forEach(w => { const t = (w.t || .12) / 2, i = w.ax === 'x' ? 1 : 0, u0 = b[1 - i], u1 = b[3 - i]; if (u1 < w.from || u0 > w.to) return;
    [w.c + t - b[i], w.c - t - b[i + 2]].forEach(d => { if (Math.abs(d) < m[i]) { m[i] = Math.abs(d); g[i] = r3(d); } }); });
  return g;
}
function lugar(im) {   // mueble nuevo: sigue al cursor y su espalda busca el muro
  const r = rayo(mx, my), p = r && plano(r, 0); if (!p || !dentroLienzo) return; const it = elem(OP.els[0].s), tp = TIP[it[0]] || {};
  let x = im ? red(p[0], .05) : p[0], z = im ? red(p[2], .05) : p[2]; it[1] = r3(x); it[2] = r3(z);
  if (im && tp.m && !OP.giro) {
    let m = .75, h = null; P().walls.forEach(w => { if ((w.h || 2.5) < 1) return; const t = (w.t || .12) / 2, u = w.ax === 'x' ? p[0] : p[2], d = w.ax === 'x' ? p[2] : p[0]; if (u < w.from || u > w.to) return; const k = d - w.c, a = Math.abs(k) - t; if (a > -t && a < m) { m = Math.max(0, a); h = [w, k < 0 ? -1 : 1, t]; } });
    if (h) { const w = h[0], n = w.ax === 'x' ? [0, h[1]] : [h[1], 0]; it[3] = Math.round(Math.atan2(n[0], n[1]) / RAD); if (it[3] < 0) it[3] += 360; const l = localDe(it), f = w.c + h[1] * (h[2] - l.lo[2]); if (w.ax === 'x') it[2] = r3(f); else it[1] = r3(f); }
  }
  if (im) { const g = pegaMuro([it]); it[1] = r3(it[1] + g[0]); it[2] = r3(it[2] + g[1]); }
  OP.xf = {}; dibujaOP();
}
/* mientras se arrastra un mueble solo se mueven sus vértices; muros y bloques se rehacen */
function prepara() {
  OP.v = null; if (OP.t === 'S' || OP.asa || !OP.els.every(q => q.s.k === 'item' && !((q.e[4] || {}).luz > 0))) return;
  const d = V.edit.data(); if (!d || !d.rec) return;
  OP.v = OP.els.map(q => {
    const R = d.rec.items[q.s.i], out = []; if (!R) return { q: q, r: out };
    const add = (n, A, a, b) => { if (b > a) out.push({ n: n, A: A, a: a, b: b, c: A.slice(a * 11, b * 11) }); };
    add(0, d.solid, R[0], R[1]); add(1, d.glass, R[2], R[3]); const L = {};
    (d.rec.kit[q.s.i] || []).forEach(k => { const b = d.kit.b[k[0]], v0 = b[0] / 44, i0 = b[1][0][0] / 2 + k[1], l = L[k[0]] = L[k[0]] || [1e9, -1, v0]; for (let j = i0; j < i0 + k[2]; j++) { const i = d.kit.i[j]; if (i < l[0]) l[0] = i; if (i > l[1]) l[1] = i; } });
    for (const k in L) add(2, d.kit.v, L[k][2] + L[k][0], L[k][2] + L[k][1] + 1); return { q: q, r: out };
  });
  OP.d = d;
}
let pend = 0;
function dibujaOP() {
  if (!OP) return;
  if (OP.v && V.edit.data() === OP.d) OP.v.forEach(w => {
    const o = w.q.e, e = elem(w.q.s), a = ((e[3] || 0) - (o[3] || 0)) * RAD, c = Math.cos(a), s = Math.sin(a), dy = ((e[4] || {}).yy || 0) - ((o[4] || {}).yy || 0) + (o[0] === 'plafon' ? ((e[4] || {}).y || 2.5) - ((o[4] || {}).y || 2.5) : 0);
    w.r.forEach(r => { const A = r.A, C = r.c; for (let i = 0, j = r.a * 11; i < C.length; i += 11, j += 11) { const x = C[i] - o[1], z = C[i + 2] - o[2], n = C[i + 3], m = C[i + 5]; A[j] = x * c + z * s + e[1]; A[j + 1] = C[i + 1] + dy; A[j + 2] = -x * s + z * c + e[2]; A[j + 3] = n * c + m * s; A[j + 5] = -n * s + m * c; } V.edit.patch(r.n, r.a, r.b); });
  });
  else if (!pend && !OP.els.every(q => q.s.k === 'room')) pend = requestAnimationFrame(() => { pend = 0; if (OP) { const p = P(); sucio(p); p.__noao = 1; V.edit.rebuild(p); if (OP.v) prepara2(); } });
  medida(); V.edit.redraw();
}
function prepara2() { const x = OP.els; OP.els = x.map(q => ({ s: q.s, e: q.e })); }
function medida() {
  const m = $('medida'), X = OP && OP.xf, f = v => (v < 0 ? '−' : '') + Math.abs(Math.round(v * 100) / 100).toFixed(2); if (!X || OP.lugar) { m.hidden = true; return; } let t = '';
  if (X.hu != null) t = 'A ' + fm(X.hu) + ' de la orilla'; else if (OP.t === 'R' && OP.els.every(q => esPuerta(q.s))) t = abertura(elem(OP.els[0].s)); else if (OP.asa) { const e = elem(OP.els[0].s); t = OP.els[0].s.k === 'wall' ? 'Largo ' + fm(e.to - e.from) + (e.h ? ' · alto ' + fm(e.h) : '') : OP.els[0].s.k === 'op' ? fm(e.to - e.from) + ' × ' + fm((e.head || 2.1) - (e.sill || 0)) : (r => fm(r.x1 - r.x0) + ' × ' + fm(r.z1 - r.z0) + (OP.els[0].s.k === 'box' ? ' × ' + fm(r.y1 - r.y0) : ''))(rectDe(OP.els[0].s.k, e)); }
  else if (OP.t === 'G') t = [X.dx && 'X ' + f(X.dx), X.dz && 'Y ' + f(X.dz), X.dy && 'Z ' + f(X.dy)].filter(Boolean).join('  ') || '0.00'; else if (OP.t === 'R') t = Math.round(X.a || 0) + '°'; else t = (X.k ? Math.round(Math.max.apply(null, X.k) === 1 ? Math.min.apply(null, X.k) * 100 : Math.max.apply(null, X.k) * 100) : 100) + '%';
  if (OP.num) t = OP.num + ' → ' + t; m.textContent = t; m.hidden = false; m.style.left = Math.min(mx + 16, V.edit.size()[0] - 150) + 'px'; m.style.top = my + 14 + 'px';
}
function termina() {
  const o = OP; if (!o) return; OP = null; $('medida').hidden = true;
  if (o.tapa) { const s = S.sel[0], L = P().walls[s.i].open, e = elem(s); L.splice(L.indexOf(o.tapa), 1); s.j = L.indexOf(e); rehace(); }
  if (o.fin) { o.fin(); return despues(); } if (o.no) toast('Ahí no cabe o ya hay otra puerta o ventana. Se quedó en el último lugar libre.');
  const n = foto(); if (n !== o.antes) { U.u.push(o.antes); if (U.u.length > 120) U.u.shift(); U.r = []; U.k = null; cambio(); } despues();
}
function cancela() { const o = OP; if (!o) return; OP = null; $('medida').hidden = true; if (o.salir) { o.salir(); return despues(); } S.cur = o.antes; restaura(o.antes); if (o.lugar) S.sel = []; if (o.sel0) S.sel = o.sel0; S.sel = S.sel.filter(s => elem(s)); rehace(); lados(); despues(); }
function despues() { botones(); pista(); V.edit.redraw(); document.querySelectorAll('.cat .on').forEach(b => b.classList.remove('on')); }

/* ---------- agregar, duplicar y quitar ---------- */
function mete(k, e, id) { const p = P(), a = ARR[k]; p[a].push(e); if (p.__ids[a]) p.__ids[a].push(id == null ? -1 : id); return { k: k, i: p[a].length - 1 }; }
function agrega(t) {
  if (OP) cancela(); const d = TIP[t], o = Object.assign({ fijo: 1 }, d.s ? { s: 1 } : {}, copia(d.o || {})), c = cam(), antes = S.cur;
  if (!S.mue && d.s) muebles(true); let x = -c.tx, z = c.tz; if (adentro()) { x -= Math.sin(c.yaw) * 1.6; z += Math.cos(c.yaw) * 1.6; } if (t === 'plafon') o.y = (P().ceilings[0] || [])[4] || 2.5; if (t === 'buro' || t === 'mesaCentro') o.v = 0;
  const s = mete('item', [t, r3(x), r3(z), 0, o]); S.sel = [s]; if (S.tab !== 'O') S.tab = 'O'; sucio(P()); P().__noao = 1; V.edit.rebuild(P());
  empieza('G', { lugar: 1, antes: antes }); lados(); toast(d.m ? 'Llévalo a su lugar y haz clic. Cerca de un muro se acomoda solo.' : 'Llévalo a su lugar y haz clic.');
}
function duplica() {
  if (!S.sel.length) return; const antes = S.cur, p = P(); const sel = S.sel.filter(s => s.k !== 'room').map(s => { const e = copia(elem(s)); if (s.k === 'op') { const w = p.walls[s.i], n = e.to - e.from; e.from = r3(Math.min(e.to + .1, w.to - n)); e.to = r3(e.from + n); w.open.push(e); return { k: 'op', i: s.i, j: w.open.length - 1 }; } return mete(s.k, e, p.__ids[ARR[s.k]] && p.__ids[ARR[s.k]][s.i]); });
  if (!sel.length) return; S.sel = sel; sucio(p); p.__noao = 1; V.edit.rebuild(p); empieza('G', { antes: antes }); lados();
}
function quita() {
  if (OP) cancela(); if (!S.sel.length) return; const p = P(), n = S.sel.length;
  if (S.sel.some(s => s.k === 'floor') && p.floors.length - S.sel.filter(s => s.k === 'floor').length < 1) return toast('La planta necesita al menos un piso');
  edita(() => {
    S.sel.filter(s => s.k === 'op' && !S.sel.some(q => q.k === 'wall' && q.i === s.i)).sort((a, b) => b.j - a.j).forEach(s => p.walls[s.i].open.splice(s.j, 1));
    S.sel.filter(s => s.k !== 'op').sort((a, b) => b.i - a.i).forEach(s => { if (s.k === 'room') return T.levels[S.li].rooms.splice(s.i, 1); const a = ARR[s.k]; p[a].splice(s.i, 1); if (p.__ids[a]) p.__ids[a].splice(s.i, 1); }); S.sel = [];
  }); pista(); toast(n > 1 ? 'Se quitaron ' + n + ' piezas. Ctrl+Z las regresa.' : 'Listo. Ctrl+Z lo regresa.');
}
function copiaSel() { const c = S.sel.filter(s => s.k !== 'op' && s.k !== 'room').map(s => [s.k, copia(elem(s))]); if (!c.length) return; escribe('gred_copia', JSON.stringify(c)); toast('Copiado. Puedes pegarlo aquí, en otra planta o en otra casa.'); }
function pega() { let c = null; try { c = JSON.parse(lee('gred_copia')); } catch (e) { /* nada */ } if (!c || !c.length) return; const antes = S.cur; S.sel = c.map(q => mete(q[0], q[1])); sucio(P()); P().__noao = 1; V.edit.rebuild(P()); empieza('G', { antes: antes }); lados(); }
function pegaAlMuro() { const it = elem(S.sel[0]); edita(() => { let m = 1e9, h = null; P().walls.forEach(w => { if ((w.h || 2.5) < 1) return; const u = w.ax === 'x' ? it[1] : it[2], d = w.ax === 'x' ? it[2] : it[1]; if (u < w.from - .1 || u > w.to + .1) return; const k = d - w.c; if (Math.abs(k) < m) { m = Math.abs(k); h = [w, k < 0 ? -1 : 1]; } }); if (!h) return toast('No hay un muro cerca');
  const w = h[0], n = w.ax === 'x' ? [0, h[1]] : [h[1], 0]; it[3] = (Math.round(Math.atan2(n[0], n[1]) / RAD) + 360) % 360; const f = r3(w.c + h[1] * ((w.t || .12) / 2 - localDe(it).lo[2])); if (w.ax === 'x') it[2] = f; else it[1] = f; }); }

/* muros, huecos y rectángulos nuevos: se dibujan con clics sobre la casa */
const ESTR = { muro: 'Muro', door: 'Puerta', window: 'Ventana', glassdoor: 'Cancel', gap: 'Paso abierto', floor: 'Piso', ceil: 'Plafón', box: 'Bloque', ground: 'Terreno' };
function dibuja(q) { if (OP) cancela(); S.sel = []; OP = { crea: q, quieto: 1, els: [], xf: null, fin() {}, salir() {}, antes: S.cur }; if (adentro() && q !== 'door' && q !== 'window' && q !== 'glassdoor' && q !== 'gap') vista('P'); lados(); botones(); pista(); const b = document.querySelector('[data-cr="' + q + '"]'); if (b) b.classList.add('on'); }
function engancha(p, im) {   // pega el punto a orillas y ejes de muros cercanos
  const q = [p[0], p[2]]; if (!im) return q.map(r3); const m = [.16, .16], r = q.map(v => red(v, .05)); P().walls.forEach(w => { const i = w.ax === 'x' ? 1 : 0; if (Math.abs(q[i] - w.c) < m[i]) { m[i] = Math.abs(q[i] - w.c); r[i] = w.c; } [w.from, w.to].forEach(v => { if (Math.abs(q[1 - i] - v) < Math.min(.12, m[1 - i])) { m[1 - i] = Math.abs(q[1 - i] - v); r[1 - i] = v; } }); }); return r.map(r3);
}
function pasoEn(h) {   // paso abierto al que apunta el cursor
  const r = rayo(mx, my); let m = h ? h.t + .05 : 1e9, s = null; if (!r) return null;
  P().walls.forEach((w, i) => (w.open || []).forEach((o, j) => { if (o.kind !== 'gap') return; if (h && h.k === 'wall' && h.i === i && h.p[1] > (w.h || 2.5) - .05) { const u = w.ax === 'x' ? h.p[0] : h.p[2]; if (u > o.from && u < o.to) { m = -1; s = [i, j]; } return; }
    const a = w.ax === 'x' ? 2 : 0, t = (w.c - r.o[a]) / r.d[a], u = r.o[2 - a] + r.d[2 - a] * t, y = r.o[1] + r.d[1] * t; if (t > .05 && t < m && u > o.from && u < o.to && y > (o.sill || 0) && y < (o.head || 2.1)) { m = t; s = [i, j]; } })); return s;
}
function creaMueve(ev) {
  const im = imanOn(ev), c = OP.crea;
  if (OPN[c]) {
    OP.h = null; const h = toca(mx, my), ps = c === 'door' && pasoEn(h);
    if (ps) { const o = P().walls[ps[0]].open[ps[1]]; OP.h = { i: ps[0], from: o.from, to: o.to, sill: 0, head: o.head || 2.1, paso: ps[1], mal: !anchoOk(o) }; }
    else if (h && (h.k === 'wall' || h.k === 'op')) { const w = P().walls[h.i], n = Math.min({ door: .85, window: 1.2, glassdoor: 1.8, gap: 1.2 }[c], w.to - w.from), y0 = c === 'window' ? .9 : 0, y1 = Math.min(w.h || 2.5, 2.1); let u = (w.ax === 'x' ? h.p[0] : h.p[2]) - n / 2; if (im) u = red(u, .05); u = clamp(u, w.from, w.to - n); if (y1 > y0 + .2) OP.h = { i: h.i, from: r3(u), to: r3(u + n), sill: y0, head: y1, mal: (w.open || []).some(o => o.to > u + .01 && o.from < u + n - .01) }; }
  } else {
    const r = rayo(mx, my), p = r && plano(r, c === 'ceil' ? 2.5 : 0); if (!p) return; let q = engancha(p, im);
    if (OP.a && c === 'muro') { if (Math.abs(q[0] - OP.a[0]) > Math.abs(q[1] - OP.a[1])) q[1] = OP.a[1]; else q[0] = OP.a[0]; } OP.b = q;
    const m = $('medida'); if (OP.a) { m.textContent = c === 'muro' ? fm(Math.hypot(q[0] - OP.a[0], q[1] - OP.a[1])) : fm(Math.abs(q[0] - OP.a[0])) + ' × ' + fm(Math.abs(q[1] - OP.a[1])); m.hidden = false; m.style.left = mx + 16 + 'px'; m.style.top = my + 14 + 'px'; }
  }
  V.edit.redraw();
}
function creaClic() {
  const c = OP.crea, p = P();
  if (OPN[c]) {
    if (!OP.h) return toast('Haz clic sobre un muro'); if (OP.h.mal) return toast(OP.h.paso != null ? 'Ese paso es muy ancho para una puerta' : 'Ahí ya hay una puerta o ventana');
    const h = OP.h, o = { from: h.from, to: h.to, kind: c, head: h.head }; if (h.sill) o.sill = h.sill; if (c === 'door') { o.hinge = 'from'; o.ang = 1.2; }
    OP = null; edita(() => { const w = p.walls[h.i]; w.open = w.open || []; if (h.paso != null) { w.open.splice(h.paso, 1); enPaso(o, h); } w.open.push(o); S.sel = [{ k: 'op', i: h.i, j: w.open.length - 1 }]; S.tab = 'O'; }); lados(); return despues();
  }
  if (!OP.b) return; if (!OP.a) { OP.a = OP.b; return; }
  const a = OP.a, b = OP.b, x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
  if (c === 'muro') { if (Math.hypot(x1 - x0, z1 - z0) < .2) return; const v = x1 - x0 < .001, op = OP; OP = null; edita(() => { S.sel = [mete('wall', v ? { ax: 'z', c: a[0], from: z0, to: z1 } : { ax: 'x', c: a[1], from: x0, to: x1 })]; }); op.a = b; op.antes = S.cur; op.b = null; OP = op; $('medida').hidden = true; return; }
  if (x1 - x0 < .1 || z1 - z0 < .1) return; OP = null; $('medida').hidden = true;
  const f = p.floors[0] || [], e = c === 'floor' ? [x0, z0, x1, z1, f[4] || '#d9d2c4', f[5] == null ? 1 : f[5]] : c === 'ceil' ? [x0, z0, x1, z1, (p.ceilings[0] || [])[4] || 2.5] : c === 'ground' ? [x0, -.06, z0, x1, z1, '#b9b5ac', 3] : [x0, 0, z0, x1, .9, z1, '#d9d4c8', {}];
  edita(() => { S.sel = [mete(c, e)]; S.tab = 'O'; }); lados(); despues();
}

/* ---------- dibujo encima de la casa ---------- */
const NAR = '#fd6617', CEJ = { x: '#ff5c5c', y: '#5bd06b', z: '#5b9dff' };
function linea(p, q) {   // recorta lo que queda detrás de la cámara
  const m = V.edit.vp(), s = V.edit.size(), k = p => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], 0, m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]]; let a = k(p), b = k(q); const e = .05;
  if (a[3] < e && b[3] < e) return; if (a[3] < e || b[3] < e) { const t = (e - a[3]) / (b[3] - a[3]), c = a.map((v, i) => v + (b[i] - v) * t); if (a[3] < e) a = c; else b = c; }
  cx.moveTo((a[0] / a[3] * .5 + .5) * s[0], (.5 - a[1] / a[3] * .5) * s[1]); cx.lineTo((b[0] / b[3] * .5 + .5) * s[0], (.5 - b[1] / b[3] * .5) * s[1]);
}
function trazo(col, w, f) { cx.beginPath(); f(); cx.lineWidth = w + 2; cx.strokeStyle = 'rgba(20,23,42,.45)'; cx.stroke(); cx.lineWidth = w; cx.strokeStyle = col; cx.stroke(); }
function alambre(e, col, w) { trazo(col, w, () => [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(q => linea(e[q[0]], e[q[1]]))); }
function porPx(p) { const m = V.edit.vp(), w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return Math.max(.0005, 2 * Math.tan(cam().fov / 2) * Math.max(.1, w) / V.edit.size()[1]); }
function gizmo() {   // flechas y aro del centro de lo elegido
  if (!S.sel.length || S.sel.some(s => s.k === 'room')) return null; const p = pivote(), op = S.sel.every(s => s.k === 'op'), b = caja(S.sel); if (op) p[1] = (b[1] + b[4]) / 2; else if (S.sel.every(s => s.k !== 'item')) p[1] = b[4]; const L = porPx(p) * 74, q = V.project(p); if (!q) return null;
  let ej = [['x', [1, 0, 0]], ['y', [0, 0, 1]], ['z', [0, 1, 0]]];
  if (op) { const w = P().walls[S.sel[0].i]; ej = [w.ax === 'x' ? ej[0] : ej[1]].concat(elem(S.sel[0]).kind === 'window' ? [ej[2]] : []); } else if (S.sel.some(s => ['floor', 'wall'].indexOf(s.k) >= 0)) ej.pop(); if (S.vista === 'P') ej = ej.filter(e => e[0] !== 'z');
  const pu = S.sel.length === 1 && esPuerta(S.sel[0]) && !elem(S.sel[0]).corre ? S.sel[0] : null; return { p: p, L: L, ej: ej, aro: !op || !!pu, pu: pu };
}
function asas() {   // cuadritos blancos para estirar
  if (S.sel.length !== 1 || OP && !OP.asa) return []; const s = S.sel[0], e = elem(s); if (!e) return [];
  if (s.k === 'wall') { const h = (e.h || 2.5), x = e.ax === 'x', q = u => x ? [u, h / 2, e.c] : [e.c, h / 2, u], d = x ? [1, 0, 0] : [0, 0, 1], m = (e.from + e.to) / 2; return [{ p: q(e.from), d: d, f: v => { e.from = r3(Math.min(e.from + v, e.to - .2)); } }, { p: q(e.to), d: d, f: v => { e.to = r3(Math.max(e.to + v, e.from + .2)); } }, { p: x ? [m, h, e.c] : [e.c, h, m], d: [0, 1, 0], f: v => { e.h = r3(clamp((e.h || 2.5) + v, .2, 8)); } }]; }
  if (s.k === 'op') { const w = P().walls[s.i], x = w.ax === 'x', m = (e.from + e.to) / 2, y = ((e.sill || 0) + (e.head || 2.1)) / 2, q = (u, h) => x ? [u, h, w.c] : [w.c, h, u], d = x ? [1, 0, 0] : [0, 0, 1], r = [{ p: q(e.from, y), d: d, f: v => { e.from = r3(clamp(e.from + v, w.from, e.to - .2)); } }, { p: q(e.to, y), d: d, f: v => { e.to = r3(clamp(e.to + v, e.from + .2, w.to)); } }, { p: q(m, e.head || 2.1), d: [0, 1, 0], f: v => { e.head = r3(clamp((e.head || 2.1) + v, (e.sill || 0) + .2, w.h || 2.5)); } }]; if (e.kind === 'window') r.push({ p: q(m, e.sill || 0), d: [0, 1, 0], f: v => { e.sill = r3(clamp((e.sill || 0) + v, 0, (e.head || 2.1) - .2)); } }); return r; }
  if (RECT[s.k]) { const r = rectDe(s.k, e), x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, y = s.k === 'box' ? (r.y0 + r.y1) / 2 : r.y1, g = (k, sg, mn) => v => { const n = rectDe(s.k, e); n[k] = sg > 0 ? Math.max(n[k] + v, n[mn] + .02) : Math.min(n[k] + v, n[mn] - .02); ponRect(s.k, e, n); }; const o = [{ p: [r.x0, y, z], d: [1, 0, 0], f: g('x0', -1, 'x1') }, { p: [r.x1, y, z], d: [1, 0, 0], f: g('x1', 1, 'x0') }, { p: [x, y, r.z0], d: [0, 0, 1], f: g('z0', -1, 'z1') }, { p: [x, y, r.z1], d: [0, 0, 1], f: g('z1', 1, 'z0') }]; if (s.k === 'box') o.push({ p: [x, r.y1, z], d: [0, 1, 0], f: g('y1', 1, 'y0') }, { p: [x, r.y0, z], d: [0, 1, 0], f: g('y0', -1, 'y1') }); return o; }
  return [];
}
const aro = g => { const o = []; if (g.pu) { const w = P().walls[g.pu.i], e = elem(g.pu), b = bisagra(g.pu), R = (e.to - e.from) / (e.hojas === 2 ? 2 : 1), d = e.hinge === 'to' ? -1 : 1; for (let i = 0; i <= 40; i++) { const a = (i / 20 - 1) * PMAX, c = Math.cos(a) * R * d, n = Math.sin(a) * R * d; o.push(w.ax === 'x' ? [b[0] + c, .04, b[2] - n] : [b[0] + n, .04, b[2] + c]); } return o; } for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; o.push([g.p[0] + Math.cos(a) * g.L * .62, g.p[1], g.p[2] + Math.sin(a) * g.L * .62]); } return o; };
function pinta() {
  if (!V || !V.edit.vp()) return; marcaCuarto(); const s = V.edit.size(), k = Math.min(devicePixelRatio || 1, 2); if (ov.width !== Math.round(s[0] * k) || ov.height !== Math.round(s[1] * k)) { ov.width = Math.round(s[0] * k); ov.height = Math.round(s[1] * k); }
  cx.setTransform(k, 0, 0, k, 0, 0); cx.clearRect(0, 0, s[0], s[1]); cx.lineCap = cx.lineJoin = 'round'; const f = '600 12px Archivo, sans-serif';
  if (OP && OP.crea) return pintaCrea(f);
  if (sobre && !OP && !tiene(sobre) && elem(sobre) && ['floor', 'ground', 'ceil'].indexOf(sobre.k) < 0) alambre(esquinas(sobre), '#ffffff', 1);
  S.sel.forEach(q => { if (elem(q) && q.k !== 'room') alambre(esquinas(q), NAR, 1.6); });
  P().items.forEach((it, i) => { const o = it[4] || {}; if (!(o.luz > 0) || o.s && !S.mue) return; const l = it[0] === 'luz', p = V.project([it[1], (o.yy || 0) + (o.y || { buro: .85, plafon: 2.5 }[it[0]] || 2.1), it[2]]); if (!p) return; cx.beginPath(); cx.arc(p[0], p[1], l ? 9 : 5, 0, 7); cx.fillStyle = o.luzc || '#ffd9a8'; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = tiene({ k: 'item', i: i }) ? NAR : 'rgba(20,23,42,.75)'; cx.stroke(); });
  if (S.tab === 'P') T.levels[S.li].rooms.forEach((r, i) => { const p = V.project(sitioLetrero(r)); if (!p) return; cx.font = f; const w = cx.measureText(r[0]).width + 16; cx.fillStyle = tiene({ k: 'room', i: i }) ? NAR : 'rgba(20,23,42,.86)'; cx.beginPath(); cx.roundRect(p[0] - w / 2, p[1] - 11, w, 22, 6); cx.fill(); cx.fillStyle = tiene({ k: 'room', i: i }) ? '#1b0d04' : '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(r[0], p[0], p[1] + .5); });
  if (S.sel.length === 1 && S.sel[0].k === 'wall') { const w = elem(S.sel[0]), m = (w.from + w.to) / 2, y = (w.h || 2.5) + .02; [-1, 1].forEach(d => { const q = d * ((w.t || .12) / 2 + .35), p = V.project(w.ax === 'x' ? [m, y, w.c + q] : [w.c + q, y, m]); if (!p) return; cx.beginPath(); cx.arc(p[0], p[1], 9, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.fillStyle = '#181b2e'; cx.font = '700 11px Archivo, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(d < 0 ? '1' : '2', p[0], p[1] + .5); }); }
  if (OP) { if (OP.eje) { const e = { x: [1, 0, 0], y: [0, 0, 1], z: [0, 1, 0] }[OP.eje], p = pivote(); trazo(CEJ[OP.eje], 1, () => linea(p.map((v, i) => v - e[i] * 25), p.map((v, i) => v + e[i] * 25))); } if (!OP.asa) return; }
  asas().forEach(a => { const p = V.project(a.p); if (!p) return; cx.fillStyle = '#fff'; cx.strokeStyle = NAR; cx.lineWidth = 2; cx.beginPath(); cx.rect(p[0] - 4.5, p[1] - 4.5, 9, 9); cx.fill(); cx.stroke(); });
  if (OP) return; const g = gizmo(); if (!g) return;
  if (g.aro) { const a = aro(g); trazo(S.gz === 'aro' ? '#fff' : '#ffc04d', 2, () => { for (let i = 0; i < 40; i++) linea(a[i], a[i + 1]); }); }
  g.ej.forEach(([n, d]) => { const q = g.p.map((v, i) => v + d[i] * g.L), a = V.project(g.p), b = V.project(q); if (!a || !b) return; const c = S.gz === n ? '#fff' : CEJ[n]; trazo(c, 3, () => linea(g.p, q)); const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (l < 8) return; const x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l; cx.fillStyle = c; cx.beginPath(); cx.moveTo(b[0] + x * 9, b[1] + y * 9); cx.lineTo(b[0] - y * 6, b[1] + x * 6); cx.lineTo(b[0] + y * 6, b[1] - x * 6); cx.fill(); });
}
function pintaCrea() {
  const c = OP.crea, p = P();
  if (OPN[c]) { const h = OP.h; if (!h) return; const w = p.walls[h.i], t = (w.t || .12) / 2 + .02, b = w.ax === 'x' ? [h.from, h.sill, w.c - t, h.to, h.head, w.c + t] : [w.c - t, h.sill, h.from, w.c + t, h.head, h.to]; alambre([[0, 1, 2], [3, 1, 2], [3, 1, 5], [0, 1, 5], [0, 4, 2], [3, 4, 2], [3, 4, 5], [0, 4, 5]].map(q => [b[q[0]], b[q[1]], b[q[2]]]), h.mal ? '#ff5c5c' : NAR, 2); return; }
  if (!OP.b) return; const y = c === 'ceil' ? 2.5 : 0, a = OP.a, b = OP.b, q = V.project([b[0], y, b[1]]); if (q) { cx.fillStyle = NAR; cx.beginPath(); cx.arc(q[0], q[1], 4.5, 0, 7); cx.fill(); } if (!a) return;
  if (c === 'muro') { const v = Math.abs(a[0] - b[0]) < .001, t = .06, x0 = Math.min(a[0], b[0]) - t, x1 = Math.max(a[0], b[0]) + t, z0 = Math.min(a[1], b[1]) - t, z1 = Math.max(a[1], b[1]) + t; alambre([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, 2.5, z0], [x1, 2.5, z0], [x1, 2.5, z1], [x0, 2.5, z1]], NAR, 1.6); return; }
  const h = c === 'box' ? .9 : y; alambre([[a[0], y, a[1]], [b[0], y, a[1]], [b[0], y, b[1]], [a[0], y, b[1]], [a[0], h, a[1]], [b[0], h, a[1]], [b[0], h, b[1]], [a[0], h, b[1]]], NAR, 1.6);
}
function dist2(p, a, b) { const x = b[0] - a[0], y = b[1] - a[1], t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); }
function enGizmo(x, y) {
  if (OP) return null; for (const a of asas()) { const p = V.project(a.p); if (p && Math.abs(p[0] - x) < 8 && Math.abs(p[1] - y) < 8) return { asa: a }; }
  const g = gizmo(); if (!g) return null; let r = null, m = 8;
  g.ej.forEach(([n, d]) => { const a = V.project(g.p.map((v, i) => v + d[i] * g.L * .16)), b = V.project(g.p.map((v, i) => v + d[i] * g.L * 1.1)); if (!a || !b) return; const k = dist2([x, y], a, b); if (k < m) { m = k; r = { eje: n }; } });
  if (g.aro) { const a = aro(g).map(p => V.project(p)); for (let i = 0; i < 40; i++) if (a[i] && a[i + 1]) { const k = dist2([x, y], a[i], a[i + 1]); if (k < Math.min(m, 6)) { m = k; r = { aro: 1 }; } } }
  return r;
}

/* ---------- ratón ---------- */
let bot = null;
function pos(e) { const r = ov.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }
$('lienzo').addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });   // que Chrome no arranque su desplazamiento automático
$('lienzo').addEventListener('auxclick', e => e.preventDefault());
$('lienzo').addEventListener('pointerdown', e => { if (e.button === 1 && e.target !== ov) baja(e); });   // la ruedita también sirve encima de los botones que flotan
ov.addEventListener('pointerenter', e => { dentroLienzo = true; pos(e); });
ov.addEventListener('pointerleave', () => { dentroLienzo = false; if (sobre) { sobre = null; V && V.edit.redraw(); } });
ov.addEventListener('pointerdown', baja);
function baja(e) {
  if (!V) return; pos(e); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); $('menu').hidden = true;
  if (OP) { if (e.button === 2) return cancela(); if (e.button === 0) { if (OP.crea) { creaMueve(e); creaClic(); } else { mueveOP(e); termina(); } } if (e.button !== 1) return; }
  ov.setPointerCapture(e.pointerId); bot = { b: e.button, x: mx, y: my, X: mx, Y: my, mv: e.button === 1, sh: e.shiftKey, ct: e.ctrlKey || e.metaKey }; if (e.button === 1) { V.edit.stop(); ov.style.cursor = e.shiftKey ? 'move' : 'grabbing'; }
  if (e.button !== 0) return; const g = enGizmo(mx, my); bot.g = g; bot.h = g ? null : toca(mx, my);
  if (g && g.asa) { empieza('G', { asa: g.asa, drag: 1 }); OP.s0 = sobreRecta(rayo(mx, my), g.asa.p, g.asa.d); }
}
ov.addEventListener('pointermove', e => {
  if (!V) return; pos(e);
  if (!bot) { if (OP) return OP.crea ? creaMueve(e) : mueveOP(e); return pasa(); }
  const dx = mx - bot.X, dy = my - bot.Y; bot.X = mx; bot.Y = my;
  if (OP && OP.drag) return mueveOP(e);
  if (!bot.mv) {
    if (Math.hypot(mx - bot.x, my - bot.y) < 4) return; bot.mv = true;
    if (bot.b === 0 && !bot.sh) { const g = bot.g, h = bot.h, m0 = [mx, my]; let ini = null;
      if (g && g.eje) ini = ['G', { eje: g.eje, drag: 1 }]; else if (g && g.aro) ini = ['R', { drag: 1 }]; else if (h && (h.k === 'item' || h.k === 'room' || tiene(h) && ['wall', 'op', 'box'].indexOf(h.k) >= 0)) { if (!tiene(h)) elige(h); ini = ['G', { drag: 1, pegado: h.k === 'op' }]; }
      if (ini) { mx = bot.x; my = bot.y; empieza(ini[0], ini[1]); if (h && h.p && h.k !== 'item' && OP) { OP.pv = [OP.pv[0], h.p[1], OP.pv[2]]; OP.hor = rayo(mx, my).d[1] < -.12; OP.p0 = punto(mx, my); } mx = m0[0]; my = m0[1]; return mueveOP(e); } }
  }
  if (bot.b === 1) { if (bot.sh) corre(dx, dy); else if (bot.ct) zumba(dy); else orbita(dx, dy); return; }
  if (bot.b === 2 || bot.sh) corre(dx, dy); else gira(dx, dy);
});
function suelta(e) {
  if (!bot) return; const b = bot; bot = null; if (b.b === 1) ov.style.cursor = 'default'; if (e.type === 'pointercancel') { if (OP && OP.drag) cancela(); return; }
  if (OP && OP.drag) return termina(); if (b.b === 2 && !b.mv && !OP) return clicDerecho(e.clientX, e.clientY, toca(mx, my), mx, my); if (b.mv || b.b !== 0 || b.g || OP) return;
  const h = b.h, n = performance.now(), dob = ultClic && n - ultClic.t < 350 && Math.hypot(mx - ultClic.x, my - ultClic.y) < 6; ultClic = { t: n, x: mx, y: my };
  if (h && ['floor', 'ground', 'ceil'].indexOf(h.k) >= 0 && !dob && !b.sh) return elige(null);
  if (h && h.k === 'op' && !tiene(h) && !b.sh && !dob) return elige(h);
  elige(h, b.sh);
}
let ultClic = null, tPa = 0;
ov.addEventListener('pointerup', suelta); ov.addEventListener('pointercancel', suelta);
function pasa() { if (tPa) return; tPa = requestAnimationFrame(() => { tPa = 0; if (OP || bot || !dentroLienzo || CM.length) return; const g = enGizmo(mx, my), z = g ? g.eje || (g.aro ? 'aro' : 'asa') : null, h = g ? null : toca(mx, my), q = h && { k: h.k, i: h.i, j: h.j }; ov.style.cursor = g ? 'grab' : h && h.k === 'item' ? 'move' : 'default'; if (z !== S.gz || !!q !== !!sobre || q && !igual(q, sobre)) { S.gz = z; sobre = q; pinta(); } }); }
ov.addEventListener('wheel', e => { e.preventDefault(); if (!V) return; cierraMenu(); pos(e); const d = e.deltaMode ? e.deltaY * 30 : e.deltaY; acerca(Math.exp(clamp(d, -120, 120) * (e.ctrlKey ? .008 : .0016)), mx, my); }, { passive: false });

/* ---------- menú del clic derecho ---------- */
let CM = [], tSub = 0;   // menús abiertos: el principal y los que salen de él
const TONOS = [['Blanco', '#f6f4ee'], ['Hueso', '#e6dfd0'], ['Arena', '#d2bf9f'], ['Gris claro', '#c4c6c8'], ['Gris', '#85898e'], ['Carbón', '#3b3e43'], ['Negro', '#1e1f22'], ['Café', '#6e4d36'], ['Terracota', '#b8643f'], ['Rojo', '#a8332e'], ['Mostaza', '#d0a03a'], ['Verde', '#5f7a5f'], ['Azul', '#4a6d94'], ['Azul marino', '#27374f']], MADERAS = [['Nogal', '#6b4a32'], ['Roble', '#b08a5e'], ['Pino', '#d3ad78'], ['Cerezo', '#8c4b2f'], ['Caoba', '#5e2f22'], ['Wengué', '#3a2a22'], ['Encino gris', '#9a9084'], ['Blanca', '#f3f0e8'], ['Negra', '#26272a']];
const cierraMenu = n => { n = n || 0; clearTimeout(tSub); while (CM.length > n) { const m = CM.pop(); if (m.de) m.de.classList.remove('ab'); m.el.remove(); } };
function abreMenu(L, x, y, de) {   // L: { n nombre, k tecla, f qué hace, sub otro menú, on con palomita, c color, mal quita algo, no apagado }, { t título, s abajo } o null para una raya
  L = (typeof L === 'function' ? L() : L).filter(q => q !== undefined && q !== false); L = L.filter((q, i) => q || i && L[i - 1] && !L[i - 1].t && i < L.length - 1);
  const el = document.createElement('div'), pal = L.some(q => q && (q.on != null || q.c)); el.className = 'menu ctx'; el.setAttribute('role', 'menu');
  el.innerHTML = L.map((q, i) => !q ? '<hr>' : q.t ? '<div class="tit"><b>' + esc(q.t) + '</b>' + (q.s ? '<span>' + esc(q.s) + '</span>' : '') + '</div>' : '<button class="li' + (q.mal ? ' mal' : '') + '" role="menuitem" data-i="' + i + '"' + (q.no ? ' disabled' : '') + (q.sub ? ' aria-haspopup="menu"' : '') + '>' + (pal ? '<i' + (q.c ? ' class="col" style="background:' + q.c + '"' : '') + '>' + (q.on ? '✓' : '') + '</i>' : '') + '<span>' + esc(q.n) + '</span>' + (q.sub ? '<em>›</em>' : q.k ? '<em>' + q.k + '</em>' : '') + '</button>').join('');
  document.body.appendChild(el); const m = { el: el, L: L, de: de || null }, w = el.offsetWidth, h = el.offsetHeight, W = innerWidth, H = innerHeight;
  if (de) { const r = de.getBoundingClientRect(); de.classList.add('ab'); x = r.right + w + 4 < W ? r.right + 2 : r.left - w - 2; y = r.top - 6; }
  el.style.left = clamp(x, 6, Math.max(6, W - w - 6)) + 'px'; el.style.top = clamp(y, 6, Math.max(6, H - h - 6)) + 'px'; CM.push(m); const n = CM.length;
  const sub = b => { const q = L[+b.dataset.i]; if (CM[n] && CM[n].de === b) return; cierraMenu(n); if (q.sub && !q.no) abreMenu(q.sub, 0, 0, b); };
  el.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const b = e.target.closest('button'); if (!b) return; marca(m, b); clearTimeout(tSub); tSub = setTimeout(() => { if (b.isConnected) sub(b); }, CM.length > n ? 220 : 90); });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; clearTimeout(tSub); const q = L[+b.dataset.i]; if (q.sub) return sub(b); if (e.clientX || e.clientY) pos(e); cierraMenu(); q.f(); });
  return m;
}
function marca(m, b) { m.el.querySelectorAll('.on').forEach(x => x.classList.remove('on')); if (b) { b.classList.add('on'); b.scrollIntoView({ block: 'nearest' }); } }
function teclaMenu(k) {   // flechas, Entrar y Esc dentro del menú; otra tecla lo cierra y hace lo suyo
  const m = CM[CM.length - 1], B = [...m.el.querySelectorAll('button:not(:disabled)')], a = m.el.querySelector('.on'), i = B.indexOf(a);
  if (k === 'Escape' || k === 'ArrowLeft') { if (k === 'Escape' || CM.length > 1) cierraMenu(k === 'Escape' ? 0 : CM.length - 1); return true; }
  if (k === 'ArrowDown' || k === 'ArrowUp') { marca(m, B[k === 'ArrowDown' ? (i + 1) % B.length : i < 1 ? B.length - 1 : i - 1]); return true; }
  if (k === 'Enter' || k === 'ArrowRight') { if (!a) return true; const q = m.L[+a.dataset.i]; if (q.sub) { a.click(); const s = CM[CM.length - 1]; if (s !== m) marca(s, s.el.querySelector('button:not(:disabled)')); } else if (k === 'Enter') a.click(); return true; }
  return /^(Shift|Control|Alt|Meta|AltGraph|CapsLock)$/.test(k);
}
/* lo que hay en el panel del objeto también se puede hacer desde el menú, con los mismos campos */
const usaC = (id, v) => { if (!CT[id]) return; CT[id].set(v); setTimeout(refresca, 0); }, mB = (id, n, o) => CT[id] ? Object.assign({ n: n, f: () => usaC(id) }, o) : undefined;
const mS = (id, n) => CT[id] ? { n: n, on: !!CT[id].v, f: () => usaC(id, !CT[id].v) } : undefined, mO = (id, n) => CT[id] ? { n: n, sub: () => CT[id].L.map(q => ({ n: q[1], on: String(q[0]) === String(CT[id].v), f: () => usaC(id, q[0]) })) } : undefined;
const mC = (id, n, L) => CT[id] ? { n: n, sub: () => (L || TONOS).map(q => ({ n: q[0], c: q[1], f: () => usaC(id, q[1]) })).concat([null, { n: 'Otro color…', f: () => campoDe(id, 1) }]) } : undefined;
function campoDe(id, abre) { const e = $('pDer').querySelector('[data-c="' + id + '"]'); if (!e) return; e.scrollIntoView({ block: 'center' }); e.focus(); if (e.select) e.select(); if (abre) try { e.showPicker(); } catch (x) { e.click(); } }
function gira90() { edita(() => { OP = { els: S.sel.map(s => ({ s: s, e: copia(elem(s)) })), pv: pivote() }; aplica({ a: 90 }); OP = null; }); }
function ponEn(q, x, y) { dibuja(q); if (x == null) return; mx = x; my = y; creaMueve(null); if (OP.h && !OP.h.mal) creaClic(); }   // si cabe donde se hizo clic queda puesta; si no, sigue al cursor
function menuPieza(h, x, y) {
  const s = S.sel[0], n = S.sel.length, e = elem(s), k = s.k, t = k === 'item' && TIP[e[0]] || { f: [] }, op = k === 'op', solo = n === 1, L = [], mismo = S.sel.every(q => q.k === 'item' && elem(q)[0] === e[0]);
  const lugar = !solo ? '' : k === 'item' ? cuarto(e[1], e[2]) : op ? lados2(s) : RECT[k] ? (r => cuarto((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2))(rectDe(k, e)) : '';
  L.push({ t: solo ? nombre(s) : n + ' piezas', s: lugar || (mismo && !solo ? nombre(s) : '') });
  if (solo && op) {
    const cer = e.kind === 'door' && abertura(e) === 'Cerrada';
    if (e.kind === 'door') L.push(cer ? mB('a9', 'Abrir') : mB('a0', 'Cerrar'), { n: 'Abrir a mano', k: 'R', f: () => empieza('R') }, mB('ab', e.corre ? 'Del otro lado del muro' : 'Abrir hacia el otro lado'), mB('bi', e.corre ? 'Correr al otro lado' : 'Cambiar bisagras de lado'), null,
      { n: 'Textura', sub: () => ACAB.map((a, i) => ({ n: a[0], c: a[1], f: () => usaC('ac' + i) })).concat([null, { n: 'Otro color…', f: () => campoDe('c', 1) }]) }, mO('es', 'Diseño'), mC('mc', 'Marco'), mO('ho', 'Hojas'), mS('co', 'Corrediza'));
    else L.push(mB('pp', 'Ponerle puerta'), mS('md', 'Con división al centro'), mS('gr', 'Con herrería'), CT.bl && { n: 'Persiana', sub: () => [['Arriba', 0], ['A la mitad', .5], ['Abajo', 1]].map(q => ({ n: q[0], on: Math.abs((e.blind || 0) - q[1]) < .03, f: () => usaC('bl', q[1]) })) }, mC('fr', 'Marcos de este muro'));
    L.push(mO('k', 'Cambiar a'), null, { n: 'Cambiar de lugar', k: 'G', f: () => empieza('G', { suelta: 1 }) });
  } else {
    L.push({ n: 'Mover', k: 'G', f: () => empieza('G') }); if (k !== 'room') L.push({ n: 'Girar', k: 'R', f: () => empieza('R') }, S.sel.some(q => q.k === 'op') ? undefined : { n: 'Girar 90°', f: gira90 }, { n: 'Cambiar tamaño', k: 'S', f: () => empieza('S') }, mB('eo', 'Regresar a su tamaño original')); L.push(mB('mur', 'Pegar al muro'), null);
    if (k === 'item' && (solo || mismo)) {
      const C = t.f.filter(q => q[2] === 'c').map(q => mC('f' + q[0], q[1], /madera|cabecera/i.test(q[1]) ? MADERAS : 0)).filter(Boolean); if (C.length > 1) L.push({ n: 'Color', sub: C }); else if (C[0]) L.push(Object.assign(C[0], { n: 'Color' }));
      t.f.forEach(q => { if (q[2] === 'o') L.push(mO('f' + q[0], q[1])); if (q[2] === 'b') L.push(mS('f' + q[0], q[1])); }); if (CT.ctarja) L.push({ n: 'Partes', sub: () => [mS('ctarja', 'Tarja'), mS('cestufa', 'Estufa'), mS('altos', 'Gabinetes altos')] }); L.push(mS('lz', 'Luz encendida'), mC('lc', 'Color de la luz', [['Cálida', '#ffd9a8'], ['Neutra', '#fff1dd'], ['Blanca', '#ffffff'], ['Fría', '#dcebff']]), mB('pr', 'Colores de fábrica'));
    }
    if (solo && k === 'wall') { const en = h && h.k === 'wall' && h.i === s.i; L.push({ n: en ? 'Poner aquí' : 'Poner en este muro', sub: [['door', 'Puerta'], ['window', 'Ventana'], ['glassdoor', 'Cancel de vidrio'], ['gap', 'Paso abierto']].map(q => ({ n: q[1], f: () => en ? ponEn(q[0], x, y) : dibuja(q[0]) })) }, mC('c0', 'Pintar lado 1, por dentro'), mO('m0', 'Acabado del lado 1'), mC('c1', 'Pintar lado 2, por dentro'), mO('m1', 'Acabado del lado 2'), mC('co', CT.c0 || CT.c1 ? 'Pintar por fuera' : 'Pintar'), mO('m', CT.c0 || CT.c1 ? 'Acabado de afuera' : 'Acabado'), mB('pn', 'Pintura de la planta')); }
    if (murosE().length) L.push(null, solo && k === 'wall' ? { n: 'Copiar estilo', f: copiaEstilo } : undefined, { n: 'Pegar estilo' + (murosE().length > 1 ? ' a los ' + murosE().length + ' muros' : ''), no: !estiloHoy(), f: pegaEstilo });
    if (solo && RECT[k]) L.push(mO('m', 'Material'), mC('c', 'Color'), mB('td', 'Usar en toda la planta'), mS('te', 'Se quita junto con el techo'));
    if (solo && k === 'room') L.push({ n: 'Cambiar nombre', f: () => campoDe('rn') }, cuartos().some(q => q.li === S.li && q.p[0] === e[1] && q.p[1] === e[2]) && { n: 'Ir a este cuarto', f: () => aCuarto(cuartos().find(q => q.li === S.li && q.p[0] === e[1] && q.p[1] === e[2])) });
  }
  L.push(null); if (k !== 'room') L.push({ n: 'Duplicar', k: 'Mayús D', f: duplica }); if (S.sel.some(q => q.k !== 'op' && q.k !== 'room')) L.push({ n: 'Copiar', k: 'Ctrl C', f: copiaSel });
  if (solo && k === 'item') { const I = P().items.map((q, i) => i).filter(i => P().items[i][0] === e[0] && (S.mue || !(P().items[i][4] || {}).s)); if (I.length > 1) L.push({ n: 'Elegir todos los iguales (' + I.length + ')', f: () => { S.sel = I.map(i => ({ k: 'item', i: i })); lados(); pista(); V.edit.redraw(); } }); }
  if (k !== 'room') L.push({ n: 'Acercar la vista', k: 'F', f: () => solo && op ? veHueco(s) : enfoca() });
  L.push(null); if (solo && op && e.kind !== 'gap') L.push(mB('qp', 'Quitar y dejar el paso', { mal: 1 })); L.push({ n: op && solo ? 'Quitar y cerrar el muro' : 'Quitar', k: 'Supr', mal: 1, f: quita }, null, { n: 'Funciones de la casa', sub: () => menuCasa(h, x, y).slice(1) });
  return L;
}
function menuCasa(h, x, y) {
  const r = x == null ? null : rayo(x, y), q = r && plano(r, 0), b = P().floors, p = h && h.k === 'floor' ? [h.p[0], h.p[2]] : q && !adentro() && b.some(f => q[0] > f[0] && q[0] < f[2] && q[2] > f[1] && q[2] < f[3]) ? [q[0], q[2]] : null, cu = p ? cuarto(p[0], p[1]) : '', sup = h && ['floor', 'ground', 'ceil'].indexOf(h.k) >= 0, C = cuartos(), cop = lee('gred_copia');
  const luz = (id, n) => ({ n: n, f: () => { tab('L'); usaC(id); } }), nom = i => T.levels[i].n || ['Planta baja', 'Planta alta', 'Azotea'][i] || 'Nivel ' + (i + 1);
  return [{ t: T.levels.length > 1 ? nom(S.li) : 'Toda la casa', s: cu }, { n: 'Agregar mueble…', k: 'Mayús A', f: menu }, { n: 'Construir', sub: Object.keys(ESTR).map(k => ({ n: ESTR[k], f: () => dibuja(k) })).concat([null, { n: 'Punto de luz', f: () => agrega('luz') }]) }, cop && cop !== '[]' ? { n: 'Pegar', k: 'Ctrl V', f: pega } : undefined, null,
    p ? { n: 'Pararme aquí', f: () => { const li = a => choca(S.li, p, [p[0] + Math.sin(a) * 6, p[1] + Math.cos(a) * 6]) * 6; let ya = -cam().yaw; if (li(ya) < 2.2) for (let i = 0, m = 0; i < 16; i++) { const a = i * Math.PI / 8, d = li(a); if (d > m) { m = d; ya = a; } } S.sel = []; S.vista = 'D'; camara({ t: [p[0], 1.55, p[1]], yaw: ya, pitch: .06, dist: .01, fov: 1.25 }); lados(); botones(); pista(); } } : undefined, C.length ? { n: 'Ir a un cuarto', sub: () => C.filter(q => q.li === S.li).concat(C.filter(q => q.li !== S.li)).map(q => ({ n: q.n + (q.li === S.li ? '' : ' · ' + nom(q.li)), f: () => aCuarto(q) })) } : undefined,
    T.levels.length > 1 ? { n: 'Planta', sub: T.levels.map((l, i) => ({ n: nom(i), on: i === S.li, f: () => nivel(i) })) } : undefined, { n: 'Vista', sub: [['M', 'Maqueta', '1'], ['P', 'Desde arriba', '7'], ['D', 'Por dentro', '0']].map(q => ({ n: q[1], k: q[2], on: S.vista === q[0], f: () => vista(q[0]) })).concat([null, { n: 'Ver toda la casa', k: 'Inicio', f: () => vista(S.vista) }]) },
    { n: 'Techo', sub: [['a', 'Automático'], ['n', 'Sin techo'], ['s', 'Con techo']].map(q => ({ n: q[1], on: S.techo === q[0], f: () => { S.techo = q[0]; botones(); V.edit.redraw(); } })) }, { n: 'Luz', sub: [luz('pr0', 'Mañana'), luz('pr1', 'Mediodía'), luz('pr2', 'Tarde'), luz('pr3', 'Nublado'), T.luz ? null : undefined, T.luz ? luz('lo', 'Luz original') : undefined] }, null,
    { n: 'Muebles sugeridos', on: !!S.mue, f: () => muebles(!S.mue) }, { n: 'Imán', k: 'M', on: !!S.iman, f: () => { S.iman = !S.iman; botones(); } }, null,
    sup ? { n: 'Elegir este ' + { floor: 'piso', ground: 'terreno', ceil: 'plafón' }[h.k], f: () => elige(h) } : undefined, { n: 'Elegir todos los muebles', k: 'A', f: () => { S.sel = P().items.map((_, i) => ({ k: 'item', i: i })).filter(s => S.mue || !(elem(s)[4] || {}).s); lados(); pista(); V.edit.redraw(); } }, p ? { n: 'Poner letrero aquí', f: () => { edita(() => { T.levels[S.li].rooms.push(['Cuarto', r3(p[0]), r3(p[1])]); }, null, { geo: 0 }); elige({ k: 'room', i: T.levels[S.li].rooms.length - 1 }); campoDe('rn'); } } : undefined, { n: 'Agregar parada con esta vista', f: () => { tab('P'); usaC('sm'); } }, null,
    { n: 'Deshacer', k: 'Ctrl Z', no: !U.u.length, f: () => paso(U.u, U.r) }, { n: 'Rehacer', k: 'Ctrl Y', no: !U.r.length, f: () => paso(U.r, U.u) }];
}
function clicDerecho(cx, cy, h, x, y) {   // si cae sobre algo que no está elegido, primero lo elige, como en Blender
  cierraMenu(); $('menu').hidden = true; deCara(h); if (h && ['floor', 'ground', 'ceil'].indexOf(h.k) < 0 && !tiene(h)) elige(h); if (S.sel.length) { const t = S.sel.every(s => s.k === 'room') ? 'P' : 'O'; if (S.tab !== t) tab(t); else derecha(); }
  abreMenu(S.sel.length ? menuPieza(h, x, y) : menuCasa(h, x, y), cx + 1, cy + 1);
}
document.addEventListener('pointerdown', e => {   // clic afuera: lo cierra sin tocar la casa
  if (e.target.closest && e.target.closest('.menu')) return; $('menu').hidden = true; if (!CM.length) return; cierraMenu(); if (e.button === 0) { e.preventDefault(); e.stopPropagation(); }
}, true);
document.addEventListener('contextmenu', e => {   // sobre la casa, los menús y la lista no sale el del navegador
  if (!e.target.closest) return; if (e.target.closest('.lienzo') || e.target.closest('.menu') && e.target.tagName !== 'INPUT') return e.preventDefault(); const b = e.target.closest('#pLista .li'); if (!b || !V) return;
  e.preventDefault(); if (OP) cancela(); const q = b.dataset.s.split(':'), s = { k: q[0], i: +q[1] }; if (q[2] != null) s.j = +q[2]; if (s.k === 'item' && !S.mue && (elem(s)[4] || {}).s) muebles(true); if (!tiene(s)) elige(s); clicDerecho(e.clientX, e.clientY, null);
});
addEventListener('blur', () => cierraMenu()); addEventListener('resize', () => cierraMenu());

/* ---------- teclado ---------- */
addEventListener('keydown', e => {
  if (!V || $('dlg').open) return; const en = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName), k = e.key, l = k.toLowerCase(), ctrl = e.ctrlKey || e.metaKey; tecla.Shift = e.shiftKey;
  if (en) { if (k === 'Escape') document.activeElement.blur(); return; } if (!$('menu').hidden) { if (k === 'Escape') $('menu').hidden = true; return; }
  if (CM.length) { if (teclaMenu(k)) return e.preventDefault(); cierraMenu(); }
  if (ctrl && l === 'z') { e.preventDefault(); return e.shiftKey ? paso(U.r, U.u) : paso(U.u, U.r); } if (ctrl && l === 'y') { e.preventDefault(); return paso(U.r, U.u); }
  if (ctrl && l === 's') { e.preventDefault(); return hayCambios() ? toast('Tu borrador ya está guardado en esta computadora') : toast('No hay cambios'); } if (ctrl && l === 'c') return copiaSel(); if (ctrl && l === 'v') { e.preventDefault(); return pega(); } if (ctrl && l === 'd') { e.preventDefault(); return duplica(); } if (ctrl) return;
  if (OP) {
    if (k === 'Escape') { e.preventDefault(); return cancela(); } if (k === 'Enter') { e.preventDefault(); return OP.crea ? cancela() : termina(); } if (OP.crea) return;
    if (OP.lugar && l === 'r') { const it = elem(OP.els[0].s); it[3] = ((it[3] || 0) + (e.shiftKey ? 345 : 90)) % 360; OP.giro = 1; return lugar(imanOn(e)); }
    if (/^[xyz]$/.test(l) && !OP.lugar && !OP.asa) { OP.eje = OP.eje === l ? null : l; pista(); return mueveOP(e); }
    if (/^[0-9.,-]$/.test(k)) { e.preventDefault(); if (k === '-') OP.num = OP.num[0] === '-' ? OP.num.slice(1) : '-' + OP.num; else OP.num += k; return mueveOP(e); } if (k === 'Backspace') { e.preventDefault(); OP.num = OP.num.slice(0, -1); return mueveOP(e); }
    if (/^[grs]$/.test(l) && !OP.lugar && !OP.drag) { const a = OP.antes; termina(); if (S.sel.length) empieza(l.toUpperCase()); } return;
  }
  if (k === 'PageDown' || k === 'PageUp' || l === 'e' || l === 'q') { e.preventDefault(); return otroCuarto(k === 'PageDown' || l === 'e' ? 1 : -1); }
  if (/^Arrow/.test(k)) {
    e.preventDefault(); if (S.sel.length && !e.altKey) { const d = e.shiftKey ? .01 : .05, c = cam(), q = Math.round(c.yaw / (Math.PI / 2)) * Math.PI / 2, a = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0, g = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0, dx = -(Math.sin(q) * a - Math.cos(q) * g), dz = Math.cos(q) * a + Math.sin(q) * g; return edita(() => { OP = { els: S.sel.map(s => ({ s: s, e: copia(elem(s)) })), pv: [0, 0, 0] }; aplica({ dx: dx * d, dz: dz * d }); OP = null; }, 'flecha'); }
    tecla[k] = 1; if (adentro()) { if (!tecla.va) { tecla.va = 1; camina(); } } else corre((k === 'ArrowLeft' ? 40 : k === 'ArrowRight' ? -40 : 0), (k === 'ArrowUp' ? 40 : k === 'ArrowDown' ? -40 : 0)); return;
  }
  if (e.shiftKey && l === 'd') { e.preventDefault(); return duplica(); } if (e.shiftKey && l === 'a') { e.preventDefault(); return menu(); }
  if (/^[grs]$/.test(l)) return empieza(l.toUpperCase()); if (l === 'x' || k === 'Delete' || k === 'Backspace') { e.preventDefault(); return quita(); }
  if (l === 'a') { S.sel = P().items.map((_, i) => ({ k: 'item', i: i })); lados(); return V.edit.redraw(); } if (k === 'Escape') return elige(null); if (k === '.' || l === 'f') return enfoca(); if (k === 'Home') return vista(S.vista);
  if (k === '1') return vista('M'); if (k === '7') return vista('P'); if (k === '0') return vista('D'); if (k === '3') { if (S.vista !== 'M') vista('M'); else camara({ yaw: -cam().yaw + Math.PI / 2 }); return; } if (l === 'm') return pulsa('iman', S.iman = !S.iman); if (k === '?') return ayuda();
});
addEventListener('keyup', e => { delete tecla[e.key]; tecla.Shift = e.shiftKey; }); addEventListener('blur', () => { for (const k in tecla) delete tecla[k]; });
addEventListener('beforeunload', () => { if (V && tBo) { clearTimeout(tBo); if (hayCambios()) escribe('gred_' + S.code, JSON.stringify({ base: S.online, abierta: S.abierta, orig: S.origT, snap: S.cur, t: Date.now() })); } });

/* ---------- foto real de la parada ---------- */
// la misma conexión del recorrido de los clientes: stop.f trae los números de foto de esa parada en fotos/GR-xxx/.
const FR = { s: null, ir: 0, i: 0, k: '', u: '', on: lee('gred_fotos') !== '0', g: lee('gred_fotog') === '1' };
const urlFoto = (n, mini) => '../../fotos/' + S.code + (mini ? '/t/' : '/') + encodeURIComponent(n) + '.jpg';
function fotoDe(s) { FR.s = s; FR.ir = 1; fotoReal(); }   // al ir a una parada se queda en ella, aunque el camino cruce otros cuartos, hasta que mueva la cámara
function paradaVista() {   // la parada donde está parado; por fuera se queda la última que vio de esa planta. Un cuarto sin parada llega solo con su nombre
  const ST = T.stops, es = ST.indexOf(FR.s) >= 0; if (FR.ir && FR.s && (es || !FR.s.t)) return FR.s;
  if (adentro()) {
    const c = cam(), gira = s => Math.abs(Math.atan2(Math.sin(s.yaw + c.yaw), Math.cos(s.yaw + c.yaw))), L = ST.filter(s => (s.lvl || 0) === S.li && s.dist < .6 && Math.hypot(s.t[0] + c.tx, s.t[2] - c.tz) < .3).sort((a, b) => gira(a) - gira(b)); if (L.length) return L[0];
    const q = cuartoActual(); return q ? q.st || { n: q.n } : null;
  }
  return es && (FR.s.lvl || 0) === S.li ? FR.s : ST.find(s => (s.lvl || 0) === S.li) || null;
}
function fotoReal() {
  const s = FR.on ? paradaVista() : null, f = s && s.f || [], k = s ? [s.n, f, !!s.t, FR.i, FR.g].join('|') : ''; if (k === FR.k) { if (s) FR.s = s; return; }
  if (s !== FR.v) { FR.i = 0; FR.v = s; } FR.s = s; FR.i = clamp(FR.i, 0, Math.max(0, f.length - 1)); FR.k = s ? [s.n, f, !!s.t, FR.i, FR.g].join('|') : '';
  $('fr').hidden = !s; pulsa('fot', FR.on); if (!s) return;
  $('fr').classList.toggle('gde', FR.g); $('frN').textContent = s.n; $('frC').textContent = f.length > 1 ? 'Foto real · ' + (FR.i + 1) + ' de ' + f.length : f.length ? 'Foto real' : s.t ? 'Esta parada no tiene foto' : 'Este cuarto no tiene parada ni foto';
  $('frE').hidden = !s.t; $('frA').hidden = $('frS').hidden = f.length < 2; $('frB').hidden = !f.length; $('frP').hidden = true; $('frB').title = FR.g ? 'Ver la foto más chica' : 'Ver la foto más grande'; $('frB').setAttribute('aria-label', $('frB').title); $('frI').alt = f.length ? 'Foto real: ' + s.n : '';
  if (f.length) ponFoto([urlFoto(f[FR.i], !FR.g), urlFoto(f[FR.i], FR.g)]); else FR.u = '';
}
function ponFoto(L) {   // la nueva entra cuando ya cargó, para que no se vea a medias
  const u = FR.u = L[0]; if ($('frI').getAttribute('src') === u) return $('fr').classList.remove('carga'); $('fr').classList.add('carga'); const im = new Image();
  im.onload = () => { if (FR.u !== u) return; $('frI').src = u; $('fr').classList.remove('carga'); };
  im.onerror = () => { if (FR.u !== u) return; if (L[1]) return ponFoto([L[1]]); $('fr').classList.remove('carga'); $('frB').hidden = true; $('frP').hidden = false; $('frP').textContent = fotosCasa().indexOf((FR.s && FR.s.f || [])[FR.i]) < 0 ? 'Esta foto ya no está en la casa.' : 'No se pudo cargar esta foto. Revisa tu conexión.'; };
  im.src = u;
}
function verFotos(on) { FR.on = on; FR.k = '?'; escribe('gred_fotos', on ? null : '0'); fotoReal(); }
[['frA', -1], ['frS', 1]].forEach(([i, d]) => { $(i).onclick = e => { e.currentTarget.blur(); const n = (FR.s.f || []).length; FR.i = (FR.i + d + n) % n; fotoReal(); }; });
$('frB').onclick = e => { e.currentTarget.blur(); FR.g = !FR.g; escribe('gred_fotog', FR.g ? '1' : null); fotoReal(); };
$('frE').onclick = e => { e.currentTarget.blur(); if (T.stops.indexOf(FR.s) >= 0) eligeFotos(FR.s); };
$('frX').onclick = () => verFotos(false); $('fot').onclick = e => { e.currentTarget.blur(); verFotos(!FR.on); };

/* ---------- escoger las fotos de una parada ---------- */
// solo cambia stop.f de esa parada, y solo si se acepta algo distinto: es un cambio como los demás (se deshace, queda en el borrador y sale al publicar)
const fotosCasa = () => ((S.cat.find(c => c.code === S.code) || {}).fotos || []).map(u => /\/(\d+)\.jpg$/.exec(u)).filter(Boolean).map(m => +m[1]);
async function eligeFotos(s) {
  const L = (s.f || []).slice(), H = fotosCasa(), d = $('dlg'), c = $('dgC'), img = n => '<img src="' + urlFoto(n, 1) + '" alt="Foto ' + n + '" loading="lazy" draggable="false">';
  const pt = p => '<svg viewBox="0 0 24 24"><path d="' + p + '"/></svg>', b = (a, i, t, p, no) => '<button type="button" class="ib" data-a="' + a + '" data-i="' + i + '" title="' + t + '" aria-label="' + t + '"' + (no ? ' disabled' : '') + '>' + pt(p) + '</button>';
  const pinta = () => {
    c.querySelector('.fsel').innerHTML = L.map((n, i) => '<div class="fs' + (H.indexOf(n) < 0 ? ' no' : '') + '">' + (H.indexOf(n) < 0 ? '<p>Esta foto ya no está en la casa</p>' : img(n)) + '<em>' + (i + 1) + '</em><div>' + b('a', i, 'Ponerla antes', 'M15 5l-7 7 7 7', !i) + b('s', i, 'Ponerla después', 'M9 5l7 7-7 7', i === L.length - 1) + b('x', i, 'Quitarla de la parada', 'M6 6l12 12M18 6L6 18') + '</div></div>').join('') || '<p class="nota">Esta parada no tiene fotos. Elige una de abajo.</p>';
    c.querySelectorAll('.fcasa button').forEach(q => { const k = L.indexOf(+q.dataset.n); q.setAttribute('aria-pressed', k >= 0); q.querySelector('em').textContent = k >= 0 ? k + 1 : ''; });
  };
  const espera = dialogo('Fotos de ' + s.n, '<p>El cliente las ve en este orden en esta parada.</p><div class="fsel"></div><h3>Fotos de la casa</h3><div class="fcasa">' + (H.map(n => { const o = T.stops.filter(q => q !== s && (q.f || []).indexOf(n) >= 0).map(q => q.n).join(', '); return '<button type="button" data-n="' + n + '">' + img(n) + '<em></em><span>' + (o ? 'En ' + esc(o) : '') + '</span></button>'; }).join('') || '<p class="nota">Esta casa todavía no tiene fotos en la web.</p>') + '</div>', [['Cancelar', null], ['Aceptar', 1, 'pri']]);
  d.classList.add('fotos'); pinta();
  c.onclick = e => {
    const q = e.target.closest('button'); if (!q) return; const i = +q.dataset.i, a = q.dataset.a;
    if (q.dataset.n) { const n = +q.dataset.n, k = L.indexOf(n); if (k >= 0) L.splice(k, 1); else L.push(n); } else if (a === 'x') L.splice(i, 1); else { const j = i + (a === 'a' ? -1 : 1); L.splice(j, 0, L.splice(i, 1)[0]); }
    pinta(); if (a && L.length) { const j = clamp(a === 'a' ? i - 1 : a === 's' ? i + 1 : i, 0, L.length - 1), w = c.querySelector('.fs:nth-child(' + (j + 1) + ') [data-a=' + a + ']'); if (w && !w.disabled) w.focus(); }
  };
  const r = await espera; c.onclick = null; d.classList.remove('fotos');
  if (!r || String(L) === String(s.f || [])) return;
  FR.i = 0; edita(() => { s.f = L; }, null, { geo: 0, solo: 1 }); toast('Listo. Ctrl+Z regresa las fotos de antes.');
}

/* ---------- barra de arriba ---------- */
const pulsa = (i, v) => { $(i).setAttribute('aria-pressed', !!v); };
function botones() {
  $('cuartos').classList.toggle('lejos', !!OP); $('fr').classList.toggle('lejos', !!OP);
  ['G', 'R', 'S'].forEach(t => pulsa('t' + t, OP && !OP.crea && OP.t === t)); pulsa('iman', S.iman); pulsa('mue', S.mue); pulsa('fot', FR.on); ['M', 'P', 'D'].forEach(v => pulsa('v' + v, S.vista === v)); pulsa('teA', S.techo === 'a'); pulsa('teN', S.techo === 'n'); pulsa('teS', S.techo === 's');
}
function barra() { const n = $('niveles'); n.hidden = T.levels.length < 2; n.innerHTML = T.levels.map((l, i) => '<button data-n="' + i + '" aria-pressed="' + (i === S.li) + '">' + esc(l.n || (T.levels.length > 1 ? ['Planta baja', 'Planta alta', 'Azotea'][i] || 'Nivel ' + (i + 1) : 'Casa')) + '</button>').join(''); botones(); }
function nivel(i, sinVista) { if (OP) cancela(); if (i === S.li) return; S.li = i; S.sel = []; sobre = null; rehace(); barra(); if (!sinVista) { const q = S.vista === 'D' && cuartos().find(q => q.li === i); if (q) return aCuarto(q); vista(S.vista === 'D' ? 'M' : S.vista, true); } lados(); }
function ciudad(on) { S.ciu = on; if (VC) VC.ver(on); pulsa('ciu', on); }
function muebles(on) { S.mue = on; V.setFurniture(on); if (!on) S.sel = S.sel.filter(s => !(s.k === 'item' && (elem(s)[4] || {}).s)); botones(); lados(); }
$('niveles').onclick = e => { const b = e.target.closest('button'); if (b) nivel(+b.dataset.n); };
$('casa').onchange = function () { location.search = '?c=' + this.value; };
$('undo').onclick = () => paso(U.u, U.r); $('redo').onclick = () => paso(U.r, U.u);
['G', 'R', 'S'].forEach(t => { $('t' + t).onclick = () => { if (OP && OP.t === t) return cancela(); const s = V.edit.size(); if (!S.sel.length) return toast('Primero haz clic en algo de la casa'); const p = V.project(pivote()) || [s[0] / 2, s[1] / 2]; mx = p[0] + 60; my = p[1]; empieza(t, { boton: 1, suelta: 1 }); }; });
$('iman').onclick = () => { S.iman = !S.iman; botones(); }; $('mue').onclick = () => muebles(!S.mue); $('ciu').onclick = () => ciudad(!S.ciu);
['M', 'P', 'D'].forEach(v => { $('v' + v).onclick = () => vista(v); }); [['teA', 'a'], ['teN', 'n'], ['teS', 's']].forEach(([i, v]) => { $(i).onclick = () => { S.techo = v; botones(); V.edit.redraw(); }; });
$('ayuda').onclick = ayuda;
function pista() {
  let t; if (OP && OP.crea) t = OPN[OP.crea] ? 'Haz clic en el muro' + (OP.crea === 'door' ? ' o en el paso' : '') + ' donde va. <b>Esc</b> termina.' : OP.crea === 'muro' ? 'Clic donde empieza y clic donde termina. Sigue desde ahí. <b>Esc</b> termina.' : 'Clic en una esquina y clic en la contraria. <b>Esc</b> cancela.';
  else if (OP && OP.lugar) t = '<b>Clic</b> lo deja ahí · <b>R</b> lo gira · <b>Esc</b> lo cancela';
  else if (OP && OP.els.length === 1 && OP.els[0].s.k === 'op' && OP.t === 'G' && !OP.asa) t = 'Llévala al muro que quieras · <b>' + (OP.drag ? 'suelta' : 'clic') + '</b> la deja ahí · <b>Esc</b> cancela';
  else if (OP && OP.t === 'R' && OP.els.every(q => esPuerta(q.s))) t = 'Mueve el ratón para abrirla o cerrarla · <b>' + (OP.drag ? 'suelta' : 'clic') + '</b> confirma · <b>Esc</b> cancela';
  else if (OP) t = (OP.asa ? '' : '<b>X</b> <b>Y</b> <b>Z</b> fijan el eje · ') + 'escribe la medida si la sabes · <b>' + (OP.drag ? 'suelta' : 'clic') + '</b> confirma · <b>Esc</b> cancela · <b>Ctrl</b> ' + (S.iman ? 'sin' : 'con') + ' imán';
  else if (S.sel.length === 1 && S.sel[0].k === 'op') t = 'Arrástrala a otro lugar o a otro muro' + (esPuerta(S.sel[0]) ? ' · <b>R</b> la abre o la cierra' : '') + ' · <b>Supr</b> la quita';
  else if (S.vista === 'D') t = 'Arrastra o presiona la <b>ruedita</b> para mirar · <b>flechas</b> para caminar · <b>clic derecho</b> abre el menú';
  else if (S.vista === 'P') t = 'Arrastra para recorrer · <b>ruedita</b> acerca, y presionada gira · <b>clic derecho</b> abre el menú';
  else t = '<b>Ruedita</b> presionada gira, con <b>Mayús</b> recorre · clic elige · <b>clic derecho</b> abre el menú';
  $('pista').innerHTML = t;
}
function ayuda() {
  dialogo('Teclas del editor', '<div class="tec">' + [['Clic', 'elegir; con Mayús se suma a lo elegido'], ['G', 'mover. Luego X, Y o Z para un solo eje, o escribe la medida'], ['R', 'girar, de 15 en 15 grados con el imán. Una puerta se abre o se cierra'], ['S', 'cambiar tamaño'], ['Mayús + D', 'duplicar'], ['Supr o X', 'quitar'], ['Mayús + A', 'buscar un mueble y agregarlo'], ['Ctrl + Z', 'deshacer; Ctrl + Mayús + Z rehace'], ['Ctrl + C, Ctrl + V', 'copiar y pegar, también entre casas'], ['Flechas', 'mover lo elegido 5 cm; con Mayús, 1 cm. Sin nada elegido, caminar por dentro'], ['Q, E', 'ir al cuarto anterior o al siguiente; también Re Pág y Av Pág'], ['F', 'acercar la vista a lo elegido'], ['1, 7, 0', 'maqueta, desde arriba y por dentro'], ['M', 'prender o apagar el imán; Ctrl lo invierte un momento'], ['Clic derecho', 'menú de lo que tocas o elegiste; en un lugar vacío, el de la casa. Si lo arrastras, recorre la vista'], ['Ruedita', 'acercar. Presionada y moviendo el ratón, girar la vista; con Mayús recorre y con Ctrl acerca'], ['Doble clic', 'elegir el piso'], ['Estilo de un muro', 'clic derecho en el muro, Copiar estilo; luego clic derecho en otro o en varios, Pegar estilo'], ['Foto real', 'abajo a la derecha sale la foto de la parada donde estás. Clic en ella la agranda; el lápiz cambia cuáles lleva la parada'], ['Esc', 'cancelar o soltar']].map(q => '<kbd>' + q[0] + '</kbd><span>' + q[1] + '</span>').join('') + '</div>', [['Cerrar', 1]]);
}

/* ---------- panel izquierdo ---------- */
$('iA').onclick = () => { S.izq = 'A'; lista(); }; $('iL').onclick = () => { S.izq = 'L'; lista(); };
const ICO = { muro: 'M3 18V7l14-3v11zM17 4l4 2v11l-4-2', door: 'M6 21V4h12v17M4 21h16M14.5 12.5v.1', window: 'M4 5h16v14H4zM12 5v14M4 12h16', glassdoor: 'M4 20V4h16v16zM12 4v16M9.5 11v3M14.5 11v3', gap: 'M5 21V5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v16', floor: 'M3 15l9-5 9 5-9 5zM7.500 12.500l9 5', ceil: 'M3 9l9-5 9 5-9 5zM12 14v6', box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', ground: 'M2 16l10-5 10 5-10 5zM9 8V4M9 6l2-1M9 6L7 5', luz: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.300 1 2.100h5c0-.8.4-1.600 1-2.100A6 6 0 0 0 12 3z' };
function catalogo() {
  const B = (d, n) => '<button class="cons" data-cr="' + d + '"><svg viewBox="0 0 24 24"><path d="' + ICO[d] + '"/></svg>' + n + '</button>';
  let h = '<h3>Construcción</h3><div class="cat">' + B('muro', 'Muro') + B('door', 'Puerta') + B('window', 'Ventana') + B('glassdoor', 'Cancel') + B('gap', 'Paso abierto') + B('floor', 'Piso') + B('ceil', 'Plafón') + B('box', 'Bloque') + B('ground', 'Terreno') + B('luz', 'Luz') + '</div>', n = 0;
  const T2 = Object.keys(TIP).filter(t => TIP[t].c >= 0);
  GRM.cats.forEach((c, i) => { h += '<h3>' + c + '</h3><div class="cat">' + T2.filter(t => TIP[t].c === i).map(t => { const k = T2.indexOf(t); return '<button data-t="' + t + '"><i style="background-image:url(muebles.jpg?v=2);background-size:600% auto;background-position:' + (k % 6) * 20 + '% ' + Math.floor(k / 6) / 4 * 100 + '%"></i>' + TIP[t].n + '</button>'; }).join('') + '</div>'; });
  $('pAgregar').innerHTML = h;
}
$('pAgregar').onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t || (b.dataset.cr === 'luz' ? 'luz' : ''); if (t) agrega(t); else dibuja(b.dataset.cr); b.classList.add('on'); b.blur(); };
function lista() {
  const a = S.izq === 'A'; $('iA').setAttribute('aria-selected', a); $('iL').setAttribute('aria-selected', !a); $('pAgregar').hidden = !a; $('pLista').hidden = a; if (a) return;
  const p = P(), F = (s, t, m) => '<button class="li' + (tiene(s) ? ' on' : '') + '" data-s="' + s.k + ':' + s.i + (s.j != null ? ':' + s.j : '') + '"' + (s.j != null ? ' style="padding-left:20px"' : '') + '><span>' + esc(t) + '</span><em>' + (m || '') + '</em></button>';
  const abre = {}; document.querySelectorAll('#pLista details').forEach(d => { abre[d.dataset.g] = d.open; }); const D = (g, n, L, ab) => L.length ? '<details data-g="' + g + '"' + ((g in abre ? abre[g] : ab) ? ' open' : '') + '><summary>' + n + ' <em>' + L.length + '</em></summary>' + L.join('') + '</details>' : '';
  const rm = (k, i) => { const r = rectDe(k, p[RECT[k]][i]); return cuarto((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2); }, dm = (k, i) => { const r = rectDe(k, p[RECT[k]][i]); return (r.x1 - r.x0).toFixed(1) + '×' + (r.z1 - r.z0).toFixed(1); };
  const it = p.items.map((e, i) => [cuarto(e[1], e[2]) || 'Sin cuarto', i]).sort((x, y) => x[0].localeCompare(y[0]) || x[1] - y[1]), gr = {}; it.forEach(q => { (gr[q[0]] = gr[q[0]] || []).push(F({ k: 'item', i: q[1] }, nombre({ k: 'item', i: q[1] }))); });
  let h = '<h3>Muebles por cuarto</h3>' + (Object.keys(gr).map((g, i) => D('i' + g, esc(g), gr[g], i < 1)).join('') || '<p class="nota">Esta planta no tiene muebles.</p>') + '<h3>Construcción</h3>'; const W = []; p.walls.forEach((w, i) => { W.push(F({ k: 'wall', i: i }, nombre({ k: 'wall', i: i }) + ' · ' + cuarto(w.ax === 'x' ? (w.from + w.to) / 2 : w.c, w.ax === 'x' ? w.c : (w.from + w.to) / 2), (w.to - w.from).toFixed(1) + ' m')); (w.open || []).forEach((o, j) => W.push(F({ k: 'op', i: i, j: j }, OPN[o.kind] || 'Hueco', (o.to - o.from).toFixed(2) + ' m'))); });
  h += D('w', 'Muros, puertas y ventanas', W); [['floor', 'Pisos'], ['ceil', 'Plafones'], ['box', 'Bloques'], ['ground', 'Terreno']].forEach(([k, n]) => { h += D(k, n, p[RECT[k]].map((_, i) => F({ k: k, i: i }, nombre({ k: k, i: i }) + ' · ' + rm(k, i), dm(k, i)))); });
  $('pLista').innerHTML = h; const on = $('pLista').querySelector('.on'); if (on) { const d = on.closest('details'); if (d && !d.open) d.open = true; on.scrollIntoView({ block: 'nearest' }); }
}
$('pLista').onclick = e => { const b = e.target.closest('.li'); if (!b) return; const q = b.dataset.s.split(':'); if (OP) cancela(); const s = { k: q[0], i: +q[1] }; if (q[2] != null) s.j = +q[2]; if (s.k === 'item' && !S.mue && (elem(s)[4] || {}).s) muebles(true); elige(s, e.shiftKey); b.blur(); };
$('pLista').ondblclick = () => enfoca();
function menu() {   // Mayús + A: buscar y agregar
  const m = $('menu'), r = ov.getBoundingClientRect(), L = Object.keys(TIP).filter(t => t !== 'luz').map(t => [t, TIP[t].n, 0]).concat(Object.keys(ESTR).map(t => [t, ESTR[t], 1]), [['luz', 'Punto de luz', 0]]);
  m.innerHTML = '<input placeholder="Buscar qué agregar" aria-label="Buscar qué agregar"><div></div>'; m.hidden = false; m.style.left = clamp(r.left + mx, r.left, r.right - 260) + 'px'; m.style.top = clamp(r.top + my, r.top, r.bottom - 370) + 'px'; const i = m.firstChild, d = m.lastChild;
  const go = () => { const q = nz(i.value); d.innerHTML = L.filter(x => nz(x[1]).indexOf(q) >= 0).map((x, k) => '<button class="li' + (k ? '' : ' on') + '" data-t="' + x[0] + '" data-c="' + x[2] + '"><span>' + x[1] + '</span></button>').join('') || '<p class="nota">No hay nada con ese nombre</p>'; }, usa = b => { m.hidden = true; if (b.dataset.c === '1') dibuja(b.dataset.t); else agrega(b.dataset.t); };
  go(); i.oninput = go; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); const b = d.querySelector('.on'); if (b) { i.blur(); usa(b); } } if (e.key === 'Escape') { m.hidden = true; i.blur(); e.stopPropagation(); } }; d.onclick = e => { const b = e.target.closest('button'); if (b) usa(b); }; i.focus();
}

/* ---------- panel derecho: campos ---------- */
let CT = {};   // qué hace cada campo del panel que está a la vista
const hx = c => { if (typeof c !== 'string') return '#cccccc'; if (/^#[0-9a-f]{3}$/i.test(c)) c = '#' + c.slice(1).split('').map(x => x + x).join(''); return /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : '#cccccc'; };
const F = {
  num(id, n, v, set, o) { o = o || {}; CT[id] = { t: 'n', set: set, min: o.min == null ? -99 : o.min, max: o.max == null ? 999 : o.max, p: o.p || .01, u: o.u }; const c = '<div class="num"><input data-c="' + id + '" value="' + dec(v, o.p, o.u) + '" autocomplete="off"' + (o.solo ? ' aria-label="' + n + '"' : '') + '><u>' + (o.u == null ? 'm' : o.u) + '</u></div>'; return o.solo ? '<label>' + n + c + '</label>' : '<div class="cam"><span>' + n + '</span>' + c + '</div>'; },
  col(id, n, v, set) { CT[id] = { t: 'c', set: set, v: v }; return '<div class="cam"><span>' + n + '</span><input type="color" data-c="' + id + '" value="' + hx(v) + '" aria-label="' + n + '"></div>'; },
  sw(id, n, v, set) { CT[id] = { t: 'b', set: set, v: !!v }; return '<div class="cam"><span>' + n + '</span><button class="sw" role="switch" aria-checked="' + !!v + '" data-c="' + id + '" aria-label="' + n + '"></button></div>'; },
  op(id, n, v, L, set) { CT[id] = { t: 'o', set: set, L: L, v: v }; return '<div class="cam"><span>' + n + '</span><select data-c="' + id + '" aria-label="' + n + '">' + L.map((q, i) => '<option value="' + i + '"' + (String(q[0]) === String(v) ? ' selected' : '') + '>' + esc(q[1]) + '</option>').join('') + (L.some(q => String(q[0]) === String(v)) ? '' : '<option selected disabled>Otro</option>') + '</select></div>'; },
  txt(id, n, v, set, largo) { CT[id] = { t: 't', set: set }; return '<div class="cam an"><span>' + n + '</span>' + (largo ? '<textarea data-c="' + id + '" maxlength="600" aria-label="' + n + '">' + esc(v) + '</textarea>' : '<input type="text" data-c="' + id + '" maxlength="80" value="' + esc(v) + '" aria-label="' + n + '">') + '</div>'; },
  ran(id, n, v, a, b, set, ver) { CT[id] = { t: 'r', set: set, ver: ver }; return '<div class="cam an"><span class="des">' + n + '<em>' + ver(v) + '</em></span><input type="range" data-c="' + id + '" min="' + a + '" max="' + b + '" step="0.01" value="' + v + '" aria-label="' + n + '"></div>'; },
  bot(id, n, fn, cls) { CT[id] = { t: 'x', set: fn }; return '<button class="' + (cls || 'sec') + '" data-c="' + id + '">' + n + '</button>'; }
};
const dec = (v, p, u) => { v = +v || 0; if (u === '°') return String(Math.round(v * 10) / 10); return p >= 1 ? String(Math.round(v)) : (Math.round(v * 1000) / 1000).toFixed(Math.abs(v * 100 - Math.round(v * 100)) > .01 ? 3 : 2); };
const MT = L => L.map(m => [m, MATS[m]]), pct = v => Math.round(v * 100) + '%';
$('dO').onclick = () => tab('O'); $('dL').onclick = () => tab('L'); $('dP').onclick = () => tab('P'); $('dV').onclick = () => tab('V');
function tab(t) { S.tab = t; if (t === 'V') versiones(); derecha(); V.edit.redraw(); }
function lados() { lista(); derecha(); barraCuartos(); }
function derecha() {
  if (!V) return; CT = {}; ['O', 'L', 'P', 'V'].forEach(t => $('d' + t).setAttribute('aria-selected', S.tab === t)); const e = $('pDer'), y = e.scrollTop, k = S.tab + (S.sel[0] ? S.sel[0].k + S.sel[0].i : '');
  e.innerHTML = S.tab === 'L' ? pLuz() : S.tab === 'P' ? pParadas() : S.tab === 'V' ? pVersiones() : pObjeto(); e.scrollTop = k === S.uk ? y : 0; S.uk = k; if (S.tab === 'L') brujula();
}
const vCampo = el => CT[el.dataset.c];
$('pDer').addEventListener('input', e => { const c = vCampo(e.target); if (!c) return; if (c.t === 'c') c.set(e.target.value); if (c.t === 'r') { c.set(+e.target.value); const m = e.target.parentNode.querySelector('em'); if (m) m.textContent = c.ver(+e.target.value); } if (c.t === 't') c.set(e.target.value); });
$('pDer').addEventListener('change', e => { const c = vCampo(e.target); if (!c) return; if (c.t === 'o') { const v = c.L[+e.target.value]; if (v) c.set(v[0]); } if (c.t === 'n') ponNum(e.target, c); if (c.t !== 't') setTimeout(refresca, 0); });
function refresca() {   // vuelve a armar el panel sin perder el campo donde va el cursor
  const a = document.activeElement, k = a && a.dataset && a.closest('#pDer') ? a.dataset.c : null; derecha(); if (!k) return; const n = $('pDer').querySelector('[data-c="' + k + '"]'); if (n) { n.focus(); if (n.select && n.type !== 'range' && n.type !== 'color') n.select(); }
}
function ponNum(i, c) { let v = parseFloat(i.value.replace(',', '.').replace(/[^0-9.-]/g, '')); if (isNaN(v)) return derecha(); v = clamp(v, c.min, c.max); if (c.p >= 1) v = Math.round(v); i.value = dec(v, c.p, c.u); c.set(r3(v)); }
$('pDer').addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (!b) return; const c = vCampo(b); if (!c) return; if (c.t === 'b') { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); c.set(v); } if (c.t === 'x') { c.set(b); if (b.isConnected) b.blur(); } });
$('pDer').addEventListener('keydown', e => { const c = vCampo(e.target); if (!c || c.t !== 'n') return; if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const p = (c.p >= 1 ? 1 : c.u === '°' ? 5 : .05) * (e.shiftKey ? .2 : 1) * (e.key === 'ArrowUp' ? 1 : -1); e.target.value = dec(clamp((parseFloat(e.target.value) || 0) + p, c.min, c.max), c.p); ponNum(e.target, c); } });
$('pDer').addEventListener('pointerdown', e => {   // arrastrar sobre un número lo cambia, como en Blender
  const i = e.target, c = i.dataset && vCampo(i); if (!c || c.t !== 'n' || document.activeElement === i || e.button) return; e.preventDefault(); const x = e.clientX, v0 = parseFloat(i.value) || 0; let mv = false; i.setPointerCapture(e.pointerId);
  const m = q => { const d = q.clientX - x; if (!mv && Math.abs(d) < 4) return; mv = true; const p = c.p >= 1 ? .08 : c.u === '°' ? .5 : .01, v = clamp(v0 + d * p, c.min, c.max); i.value = dec(c.p >= 1 ? v : r3(red(v, c.u === '°' ? 1 : .01)), c.p); ponNum(i, c); }, f = () => { i.removeEventListener('pointermove', m); i.removeEventListener('pointerup', f); i.removeEventListener('pointercancel', f); if (!mv) { i.focus(); i.select(); } else derecha(); };
  i.addEventListener('pointermove', m); i.addEventListener('pointerup', f); i.addEventListener('pointercancel', f);
});

/* ---------- objeto ---------- */
function pObjeto() {
  if (!S.sel.length) return pPlanta(); const s = S.sel[0], e = elem(s), n = S.sel.length; if (!e) return ''; const K = k => k + S.sel.map(q => q.k + q.i + '.' + q.j).join();
  const cam = (fn, k, o) => edita(fn, K(k), Object.assign({ campo: 1 }, o));
  const acc = '<div class="fila" style="margin:10px 0 4px">' + (s.k !== 'room' ? F.bot('dup', 'Duplicar', duplica) : '') + (n === 1 && s.k === 'item' && (TIP[e[0]] || {}).m ? F.bot('mur', 'Pegar al muro', pegaAlMuro) : '') + F.bot('del', 'Quitar', quita, 'sec pel') + '</div>';
  if (n > 1) { const mismo = S.sel.every(q => q.k === 'item' && elem(q)[0] === e[0]); return '<h2>' + n + ' piezas</h2><p class="nota">' + (mismo ? 'Son todas ' + nombre(s).toLowerCase() + ': lo que cambies aquí se aplica a todas.' : 'Puedes moverlas, girarlas, duplicarlas o quitarlas juntas.') + '</p>' + acc + (murosE().length ? botEstilo() : '') + (mismo ? pTipo(S.sel.map(elem), cam) : ''); }
  if (s.k === 'item') {
    const o = e[4] = e[4] || {}, t = e[0], tp = TIP[t] || { f: [] }, cu = cuarto(e[1], e[2]); let h = '<h2>' + tp.n + '</h2><p class="nota">' + esc(cu) + (tp.s ? '' : (cu ? ' · ' : '') + 'parte de la casa') + '</p>' + acc;
    h += '<h3>Lugar</h3><div class="tres">' + F.num('x', 'X', e[1], v => cam(() => { e[1] = v; }, 'x'), { solo: 1 }) + F.num('z', 'Y', e[2], v => cam(() => { e[2] = v; }, 'z'), { solo: 1 }) + F.num('a', 'Ángulo', e[3] || 0, v => cam(() => { e[3] = (v % 360 + 360) % 360; }, 'a'), { solo: 1, u: '°', min: -360, max: 720 }) + '</div>';
    if (t !== 'plafon' && t !== 'luz') h += F.num('yy', 'Altura desde el piso', o.yy || 0, v => cam(() => { if (v) o.yy = v; else delete o.yy; }, 'yy'), { min: -.5, max: 6 });
    h += pTipo([e], cam);
    if (t !== 'luz') { const q = o.e || [1, 1, 1], k = ['Ancho', 'Alto', 'Fondo']; h += '<h3>Tamaño</h3><div class="tres">' + k.map((m, i) => F.num('e' + i, m, q[i] * 100, v => cam(() => { const b = (o.e || [1, 1, 1]).slice(); b[i] = r3(v / 100); if (b.every(z => z === 1)) delete o.e; else o.e = b; }, 'e' + i), { solo: 1, u: '%', min: 15, max: 600, p: 1 })).join('') + '</div>'; if (o.e) h += '<p class="fila" style="margin:8px 0">' + F.bot('eo', 'Tamaño original', () => edita(() => { delete o.e; })) + '</p>'; }
    if (tp.s || o.s) h += '<h3>Muebles sugeridos</h3>' + F.sw('s', 'Se oculta con el botón Muebles', o.s, v => cam(() => { if (v) o.s = 1; else delete o.s; }, 's'));
    return h;
  }
  if (s.k === 'room') return '<h2>Letrero de cuarto</h2>' + acc + F.txt('n', 'Nombre', e[0], v => cam(() => { e[0] = v; }, 'n', { geo: 0 }));
  if (s.k === 'wall') return pMuro(e, cam, acc);
  if (s.k === 'op') return pHueco(P().walls[s.i], e, cam, acc);
  const r = rectDe(s.k, e), set = (k, v) => cam(() => { const q = rectDe(s.k, e); if (k === 'x' || k === 'z') { const d = v - q[k + '0']; q[k + '0'] += d; q[k + '1'] += d; } else if (k === 'w') q.x1 = q.x0 + v; else if (k === 'd') q.z1 = q.z0 + v; else if (k === 'h') q.y1 = q.y0 + v; else { const d = v - (s.k === 'box' ? q.y0 : q.y1); q.y0 += d; q.y1 += d; } ponRect(s.k, e, q); }, k);
  let h = '<h2>' + nombre(s) + '</h2><p class="nota">' + esc(cuarto((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2)) + '</p>' + acc + '<h3>Medidas</h3><div class="tres">' + F.num('w', 'Ancho', r.x1 - r.x0, v => set('w', v), { solo: 1, min: .01 }) + F.num('d', 'Fondo', r.z1 - r.z0, v => set('d', v), { solo: 1, min: .01 }) + (s.k === 'box' ? F.num('h', 'Alto', r.y1 - r.y0, v => set('h', v), { solo: 1, min: .005 }) : s.k === 'floor' ? '' : F.num('y', 'Altura', r.y1, v => set('y', v), { solo: 1 })) + '</div><h3>Lugar</h3><div class="tres">' + F.num('x', 'X', r.x0, v => set('x', v), { solo: 1 }) + F.num('z', 'Y', r.z0, v => set('z', v), { solo: 1 }) + (s.k === 'box' ? F.num('y', 'Altura', r.y0, v => set('y', v), { solo: 1 }) : '') + '</div>';
  if (s.k === 'floor') h += '<h3>Acabado</h3>' + F.op('m', 'Material', e[5] == null ? 1 : e[5], MT([1, 13, 18, 6, 3, 19, 12, 15, 2, 0]), v => cam(() => { e[4] = e[4] || '#d9d2c4'; e[5] = v; }, 'm')) + F.col('c', 'Color', e[4] || '#d9d2c4', v => cam(() => { e[4] = v; if (e[5] == null) e[5] = 1; }, 'c')) + '<p class="fila" style="margin:8px 0">' + F.bot('td', 'Usar en toda la planta', () => edita(() => P().floors.forEach(f => { f[4] = e[4] || '#d9d2c4'; f[5] = e[5] == null ? 1 : e[5]; }))) + '</p>';
  if (s.k === 'ground') h += '<h3>Acabado</h3>' + F.op('m', 'Material', e[6] || 0, MT([2, 3, 15, 12, 19, 1, 0]), v => cam(() => { e[6] = v; }, 'm')) + F.col('c', 'Color', e[5], v => cam(() => { e[5] = v; }, 'c'));
  if (s.k === 'box') { const o = e[7] = e[7] || {}, m = o.mat || 0, b = m >= 20 ? m - 20 : m; h += '<h3>Acabado</h3>' + F.op('m', 'Material', b, MT([0, 4, 14, 3, 6, 8, 18, 12, 19, 17, 16, 7, 2, 9]), v => cam(() => { o.mat = v + (m >= 20 ? 20 : 0); if (!o.mat) delete o.mat; }, 'm')) + F.col('c', 'Color', e[6], v => cam(() => { e[6] = v; }, 'c')) + F.sw('tt', 'Color distinto arriba', o.top, v => { edita(() => { if (v) o.top = hx(e[6]); else { delete o.top; delete o.matTop; } }); }) + (o.top ? F.col('tc', 'Color de arriba', o.top, v => cam(() => { o.top = v; }, 'tc')) : '') + F.ran('al', 'Transparencia', 1 - (o.a == null ? 1 : o.a), 0, .9, v => cam(() => { if (v < .02) delete o.a; else o.a = r3(1 - v); }, 'al'), pct) + F.sw('te', 'Se quita junto con el techo', m >= 20, v => cam(() => { o.mat = b + (v ? 20 : 0); if (!o.mat) delete o.mat; }, 'te')); }
  return h;
}
function pTipo(es, cam) {   // campos propios de cada mueble
  const t = es[0][0], tp = TIP[t] || { f: [] }, o0 = es[0][4] || {}, todos = fn => es.forEach(e => fn(e[4] = e[4] || {})); let h = '';
  tp.f.forEach(([k, n, c, d, a, b]) => {
    const v = o0[k] == null ? d : o0[k], set = v => cam(() => todos(o => { if (c === 'b' && v === !!d) delete o[k]; else o[k] = v; if (c === 'c' && tp.propio) o.propio = 1; }), k);
    h += c === 'c' ? F.col('f' + k, n, v, set) : c === 'b' ? F.sw('f' + k, n, v, set) : c === 'o' ? F.op('f' + k, n, v, a, set) : F.num('f' + k, n, v, set, { min: a, max: b, p: c === 'n' ? 1 : .01, u: c === 'n' ? '' : 'm' });
  });
  if (tp.cocina) { const L = o0.len || 2.4, pos = (k, n, d) => F.sw('c' + k, n, o0[k] != null, v => edita(() => todos(o => { if (v) o[k] = d; else delete o[k]; }))) + (o0[k] != null ? F.num('p' + k, 'Lugar, desde el centro', o0[k], v => cam(() => todos(o => { o[k] = v; }), 'p' + k), { min: -L / 2, max: L / 2 }) : ''); h += pos('tarja', 'Tarja', r3(-L / 4)) + pos('estufa', 'Estufa', r3(L / 4)) + F.sw('altos', 'Gabinetes altos', o0.altos && o0.altos.length, v => edita(() => todos(o => { if (v) o.altos = [[r3(-L / 2), o.estufa != null ? r3(Math.max(-L / 2 + .3, o.estufa - .32)) : r3(L / 2)]]; else delete o.altos; }))); if (o0.altos && o0.altos.length === 1) h += '<div class="cam an"><div class="tres" style="grid-template-columns:1fr 1fr">' + [0, 1].map(i => F.num('al' + i, i ? 'Altos hasta' : 'Altos desde', o0.altos[0][i], v => cam(() => todos(o => { o.altos[0][i] = v; }), 'al' + i), { solo: 1, min: -L / 2, max: L / 2 })).join('') + '</div></div>'; }
  if (tp.propio && o0.propio) h += '<p class="fila" style="margin:8px 0">' + F.bot('pr', 'Colores de fábrica', () => edita(() => todos(o => { delete o.propio; tp.f.forEach(q => { if (q[2] === 'c') delete o[q[0]]; }); }))) + '</p>';
  h = h ? '<h3>Forma y color</h3>' + h : '';
  if (tp.luz) h += '<h3>Luz</h3>' + (t === 'luz' ? '' : F.sw('lz', 'Encendida', o0.luz > 0, v => edita(() => todos(o => { if (v) o.luz = 1; else { delete o.luz; delete o.luzc; } })))) + (o0.luz > 0 ? F.ran('li', 'Fuerza', o0.luz, .1, 4, v => cam(() => todos(o => { o.luz = v; }), 'li'), pct) + F.col('lc', 'Color de la luz', o0.luzc || '#ffd9a8', v => cam(() => todos(o => { o.luzc = v; }), 'lc')) : '');
  return h;
}
const ACM = [4, 14, 3, 12, 19, 6, 17, 18, 0];
function pintMuro(e) {   // cómo se ve hoy el muro: D qué lados dan a un cuarto, c y m color y acabado de cada uno, co y mo los de afuera
  const p = P(), IN = GRVisor._ir(p), t = (e.t || .12) / 2 + .12, den = k => { for (let i = 1; i < 6; i++) { const u = e.from + (e.to - e.from) * i / 6, a = e.c + (k ? t : -t); if (e.ax === 'x' ? GRVisor._isIn(IN, u, a) : GRVisor._isIn(IN, a, u)) return true; } return false; };
  const co = e.color || p.wallOut || '#f4f2ed', mo = e.mat || p.wallMat || 4, v = e.cin, md = v || p.wallIn ? 4 : mo;
  return { D: [den(0), den(1)], c: [0, 1].map(k => (v ? typeof v === 'string' ? v : v[k] : null) || p.wallIn || co), m: [0, 1].map(k => e.mi && e.mi[k] || md), co: co, mo: mo };
}
function ponDentro(e, c, m) { e.cin = [c[0], c[1]]; if (m[0] === 4 && m[1] === 4) delete e.mi; else e.mi = [m[0], m[1]]; }
/* copiar el estilo de un muro: solo color y acabado de cada lado; medidas, lugar, puertas y ventanas no se tocan */
let CARA = null;   // último lado del muro que se tocó
function deCara(h) { if (!h || h.k !== 'wall' || !h.p) return; const w = P().walls[h.i], d = h.p[w.ax === 'x' ? 2 : 0] - w.c; CARA = { li: S.li, i: h.i, k: Math.abs(d) < (w.t || .12) / 2 - .01 ? null : d > 0 ? 1 : 0 }; }
const caraDe = i => CARA && CARA.li === S.li && CARA.i === i ? CARA.k : null, murosE = () => S.sel.filter(s => s.k === 'wall');
const estiloHoy = () => { try { const q = JSON.parse(lee('gred_estilo')); return q && q.l && q.l.length === 2 ? q : null; } catch (e) { return null; } };
function copiaEstilo() {
  const s = murosE()[0]; if (!s) return; const z = pintMuro(elem(s)); escribe('gred_estilo', JSON.stringify({ l: [0, 1].map(k => z.D[k] ? { d: 1, c: z.c[k], m: z.m[k] } : { d: 0, c: z.co, m: z.mo }), f: caraDe(s.i) }));
  derecha(); toast('Estilo copiado. Haz clic derecho en otro muro y elige Pegar estilo', 3600);
}
function estiloPara(q, D, f) {   // qué lado del muro copiado le toca a cada lado de este: adentro con adentro y afuera con afuera
  const L = q.l, mix = L[0].d !== L[1].d, par = k => f != null && q.f != null ? (k === f ? q.f : 1 - q.f) : k;
  return [0, 1].map(k => {
    const d = D[k] ? 1 : 0; if (D[0] !== D[1]) return mix ? L.find(x => x.d === d) : L[0].d === d ? L[q.f != null ? q.f : k] : null;
    if (mix && q.f != null && L[q.f].d !== d && (f == null || k === f)) return L[q.f];   // copió el lado de afuera y lo pega en un muro de adentro, o al revés
    return mix ? L.find(x => x.d === d) : L[par(k)];
  });
}
function pegaEstilo() {
  const q = estiloHoy(), M = murosE(); if (!q || !M.length) return;
  edita(() => M.forEach(s => {
    const e = elem(s), z = pintMuro(e), f = M.length === 1 ? caraDe(s.i) : null, L = estiloPara(q, z.D, f), c = z.c.slice(), m = z.m.slice(); let den = 0;
    [0, 1].forEach(k => { if (z.D[k]) { if (L[k]) { c[k] = L[k].c; m[k] = L[k].m; den = 1; } } });
    const a = [0, 1].filter(k => !z.D[k] && L[k]), o = a.length ? L[f != null && a.indexOf(f) >= 0 ? f : a[0]] : null;
    if (den || o && (z.D[0] || z.D[1])) ponDentro(e, c, m);
    if (o) { e.color = o.c; if (o.m === (P().wallMat || 4)) delete e.mat; else e.mat = o.m; }
  }));
  toast(M.length > 1 ? 'Estilo pegado en ' + M.length + ' muros' : 'Estilo pegado');
}
const botEstilo = () => '<h3>Estilo</h3><div class="fila">' + (S.sel.length === 1 ? F.bot('ec', 'Copiar estilo', copiaEstilo) : '') + (estiloHoy() ? F.bot('ep', 'Pegar estilo', pegaEstilo) : '') + (S.sel.length > 1 && !estiloHoy() ? '<p class="nota">Copia primero el estilo de un muro.</p>' : '') + '</div>';
function pMuro(e, cam, acc) {
  const z = pintMuro(e), D = z.D, set = (k, v) => cam(() => { const a = [z.c[0], z.c[1]]; a[k] = v; ponDentro(e, a, z.m); }, 'c' + k), setM = (k, v) => cam(() => { const a = [z.m[0], z.m[1]]; a[k] = v; ponDentro(e, z.c, a); }, 'm' + k);
  let h = '<h2>' + nombre(S.sel[0]) + '</h2><p class="nota">' + (e.ax === 'x' ? 'A lo ancho de la casa' : 'A lo largo de la casa') + '</p>' + acc + '<h3>Medidas</h3><div class="tres">' + F.num('l', 'Largo', e.to - e.from, v => cam(() => { e.to = r3(e.from + v); }, 'l'), { solo: 1, min: .1 }) + F.num('h', 'Alto', e.h || 2.5, v => cam(() => { e.h = v; }, 'h'), { solo: 1, min: .1, max: 12 }) + F.num('t', 'Grosor', e.t || .12, v => cam(() => { e.t = v; }, 't'), { solo: 1, min: .03, max: 1 }) + '</div><h3>Lugar</h3><div class="tres" style="grid-template-columns:1fr 1fr">' + F.num('f', e.ax === 'x' ? 'X donde empieza' : 'Y donde empieza', e.from, v => cam(() => { const d = v - e.from; e.from = v; e.to = r3(e.to + d); (e.open || []).forEach(o => { o.from = r3(o.from + d); o.to = r3(o.to + d); }); }, 'f'), { solo: 1 }) + F.num('c', e.ax === 'x' ? 'Y' : 'X', e.c, v => cam(() => { e.c = v; }, 'c'), { solo: 1 }) + '</div><h3>Pintura</h3>';
  if (D[0] || D[1]) h += (D[0] ? F.col('c0', 'Lado 1, por dentro', z.c[0], v => set(0, v)) + F.op('m0', 'Acabado del lado 1', z.m[0], MT(ACM), v => setM(0, v)) : '') + (D[1] ? F.col('c1', 'Lado 2, por dentro', z.c[1], v => set(1, v)) + F.op('m1', 'Acabado del lado 2', z.m[1], MT(ACM), v => setM(1, v)) : '');
  if (!D[0] || !D[1]) h += F.col('co', D[0] || D[1] ? 'Lado ' + (D[0] ? 2 : 1) + ', por fuera' : 'Color', z.co, v => cam(() => { e.color = v; }, 'co')) + F.op('m', 'Acabado de afuera', z.mo, MT(ACM), v => cam(() => { e.mat = v; }, 'm'));
  if (e.color || e.cin || e.mat || e.mi) h += '<p class="fila" style="margin:8px 0">' + F.bot('pn', 'Pintura de la planta', () => edita(() => { delete e.color; delete e.cin; delete e.mat; delete e.mi; })) + '</p>';
  return h + botEstilo() + '<h3>Poner en este muro</h3><div class="fila">' + [['door', 'Puerta'], ['window', 'Ventana'], ['glassdoor', 'Cancel'], ['gap', 'Paso']].map(q => F.bot('p' + q[0], q[1], () => dibuja(q[0]))).join('') + '</div>';
}
const ACAB = [['Nogal', '#6b4a32', 6], ['Roble', '#b08a5e', 6], ['Pino', '#d3ad78', 6], ['Cerezo', '#8c4b2f', 6], ['Caoba', '#5e2f22', 6], ['Wengué', '#3a2a22', 6], ['Encino gris', '#9a9084', 6], ['Blanca', '#f6f4ee', 0], ['Arena', '#d8ccb6', 0], ['Gris', '#8b8f94', 0], ['Verde', '#5d7064', 0], ['Azul', '#3d5064', 0], ['Negra', '#26272a', 0], ['Aluminio', '#c3c6c9', 16], ['Acero', '#6d7277', 16]];
const lados2 = s => { const w = P().walls[s.i], e = elem(s), u = (e.from + e.to) / 2, k = a => { const p = w.ax === 'x' ? [u, w.c + a] : [w.c + a, u]; let m = 7, n = ''; T.levels[S.li].rooms.forEach(q => { const d = Math.hypot(q[1] - p[0], q[2] - p[1]) + (choca(S.li, p, [q[1], q[2]]) < 1 ? 4 : 0); if (d < m) { m = d; n = q[0]; } }); return n; }, a = k(-.3), b = k(.3); return a && b && a !== b ? a + ' y ' + b : a || b; };
function puertas() { const L = []; P().walls.forEach((w, i) => (w.open || []).forEach((o, j) => { if (o.kind === 'door' || o.kind === 'gap') L.push({ k: 'op', i: i, j: j }); })); return L.sort((a, b) => (esPuerta(b) ? 1 : 0) - (esPuerta(a) ? 1 : 0)); }
function veHueco(s) {   // lo elige y acerca la cámara, sin salirse de la vista en la que está
  elige(s); if (adentro()) { const w = P().walls[s.i], e = elem(s), u = (e.from + e.to) / 2, m = w.ax === 'x' ? [u, w.c] : [w.c, u], L = cuartos().filter(q => q.li === S.li).map(q => { const p = q.st ? [q.st.t[0], q.st.t[2]] : q.p; return [Math.hypot(p[0] - m[0], p[1] - m[1]), p]; }).sort((a, b) => a[0] - b[0]); let sg = 1; const i = w.ax === 'x' ? 1 : 0, c = L.find(q => Math.abs(q[1][i] - w.c) > .3); if (c && c[1][i] < w.c) sg = -1; const al = P().items.map((it, j) => [it, j]).filter(x => ['luz', 'plafon', 'tapete', 'hueco'].indexOf(x[0][0]) < 0).map(x => caja([{ k: 'item', i: x[1] }])).filter(b => b[4] > 1.1 && b[1] < 1.7);
    const lado = (sg, dz) => { const n = m.slice(); n[1 - i] += dz; const f = n.slice(), g = n.slice(), p = n.slice(); f[i] = w.c + sg * .1; g[i] = w.c + sg * 3; const d = Math.max(.8, Math.min(2.6, choca(S.li, f, g) * 2.9 - .25)); let l = d; for (let t = .3; t <= d + .2; t += .1) { p[i] = w.c + sg * t; if (al.some(b => p[0] > b[0] - .1 && p[0] < b[3] + .1 && p[1] > b[2] - .1 && p[1] < b[5] + .1)) { l = t - .25; break; } } p[i] = w.c + sg * Math.max(.8, l); return [l - Math.abs(dz) * .5, p]; }, mejor = sg => [0, .35, -.35, .7, -.7].map(z => lado(sg, z)).reduce((a, b) => b[0] > a[0] + .3 ? b : a);   // qué tan lejos se puede uno parar sin quedar dentro de un mueble o del coche
    const A = mejor(sg), B = mejor(-sg), p = A[0] < 1.4 && B[0] > A[0] + .3 ? B[1] : A[1]; camara({ t: [p[0], 1.5, p[1]], yaw: Math.atan2(m[0] - p[0], m[1] - p[1]), pitch: .12, dist: .01, fov: 1.25 }); } else enfoca();
}
function pPuerta(e, cam) {
  const sg = e.ang < 0 ? -1 : 1, mx = e.corre ? 90 : 110, v = clamp(Math.abs(e._ang != null ? e._ang : e.ang || 0) / RAD, 0, mx), abre = g => { e.ang = r3(Math.max(g * RAD, .001) * sg); e.fija = 1; }, hoy = (e.color || '#f6f4ee').toLowerCase() + (e.mat || 0);
  let h = '<h3>Abrir y girar</h3>' + F.ran('a', 'Qué tan abierta', v / 100, 0, mx / 100, n => cam(() => abre(n < .02 ? 0 : n * 100), 'a'), n => e.corre ? Math.round(n / .9 * 100) + '%' : Math.round(n * 100) + '°') + '<div class="fila" style="margin:6px 0">' + F.bot('a0', 'Cerrada', () => edita(() => abre(0))) + F.bot('a9', e.corre ? 'Abierta' : 'A 90°', () => edita(() => abre(90))) + '</div><div class="fila" style="margin:6px 0">' + F.bot('ab', e.corre ? 'Del otro lado del muro' : 'Abrir hacia el otro lado', () => edita(() => { e.ang = Math.abs(e.ang || 0) < .02 ? -sg * (e.corre ? .8 : 1.2) : -e.ang; e.fija = 1; })) + (e.hojas === 2 ? '' : F.bot('bi', e.corre ? 'Correr al otro lado' : 'Cambiar bisagras de lado', () => edita(() => { e.hinge = e.hinge === 'to' ? 'from' : 'to'; if (!e.corre) e.ang = -(e.ang || 0); e.fija = 1; }))) + '</div>';
  h += '<h3>Textura</h3><div class="acab">' + ACAB.map((a, i) => { CT['ac' + i] = { t: 'x', set: () => edita(() => { e.color = a[1]; e.mat = a[2]; }) }; return '<button data-c="ac' + i + '" aria-pressed="' + (hoy === a[1] + a[2]) + '"><i class="' + (a[2] === 6 ? 'veta' : a[2] === 16 ? 'met' : '') + '" style="background-color:' + a[1] + '"></i>' + a[0] + '</button>'; }).join('') + '</div>' + F.col('c', 'Color a tu gusto', e.color || '#f6f4ee', n => cam(() => { e.color = n; }, 'c')) + F.op('m', 'Material', e.mat || 0, [[6, 'Madera con veta'], [0, 'Pintura lisa'], [16, 'Metal'], [14, 'Estuco'], [12, 'Piedra'], [18, 'Mármol']], n => cam(() => { e.mat = n; }, 'm')) + F.col('mc', 'Marco', e.marco || '#e9e6de', n => cam(() => { e.marco = n; }, 'mc'));
  return h + '<h3>Modelo</h3>' + F.op('es', 'Diseño', e.est || '', [['', 'Original'], ['lisa', 'Lisa'], ['tab', 'Con tableros'], ['due', 'De tablas'], ['ran', 'Con ranuras'], ['vid', 'Con vidrio']], n => edita(() => { if (n) e.est = n; else delete e.est; })) + F.op('ho', 'Hojas', e.hojas === 2 ? 2 : 1, [[1, 'Una'], [2, 'Dos']], n => edita(() => { if (n === 2) { e.hojas = 2; e.fija = 1; } else delete e.hojas; })) + F.sw('co', 'Corrediza', e.corre, n => edita(() => { if (n) { e.corre = 1; e.ang = clamp(e.ang || .8, -90 * RAD, 90 * RAD); } else delete e.corre; e.fija = 1; }));
}
function pHueco(w, e, cam, acc) {
  const h0 = w.h || 2.5, v = e.kind === 'window' || e.kind === 'glassdoor'; let h = '<h2>' + nombre(S.sel[0]) + '</h2><p class="nota">' + esc(lados2(S.sel[0])) + '</p>' + acc + '<p class="fila" style="margin:4px 0 10px">' + F.bot('mv', 'Cambiar de lugar', () => { const s = V.edit.size(); mx = s[0] / 2; my = s[1] / 2; empieza('G', { suelta: 1 }); }) + (e.kind === 'gap' ? F.bot('pp', 'Ponerle puerta', () => edita(() => { e.kind = 'door'; e.hinge = 'from'; e.ang = 1.2; enPaso(e, e); })) : F.bot('qp', 'Quitar y dejar el paso', () => edita(() => { e.kind = 'gap'; delete e.sill; }), 'sec pel')) + '</p>' + (e.kind === 'door' ? pPuerta(e, cam) + '<h3>Tipo</h3>' : '') + F.op('k', 'Tipo', e.kind, Object.keys(OPN).map(k => [k, OPN[k]]), k => edita(() => { e.kind = k; if (k === 'window') { if (!e.sill) e.sill = .9; } else delete e.sill; if (k === 'door') { if (e.ang == null) e.ang = 1.2; e.hinge = e.hinge || 'from'; } }));
  h += '<h3>Medidas</h3><div class="tres">' + F.num('w', 'Ancho', e.to - e.from, n => cam(() => { const m = (e.from + e.to) / 2; n = Math.min(n, w.to - w.from); e.from = r3(clamp(m - n / 2, w.from, w.to - n)); e.to = r3(e.from + n); }, 'w'), { solo: 1, min: .2 }) + F.num('h', 'Alto', (e.head || 2.1) - (e.sill || 0), n => cam(() => { e.head = r3(Math.min(h0, (e.sill || 0) + n)); }, 'h'), { solo: 1, min: .2 }) + F.num('s', 'Del piso', e.sill || 0, n => cam(() => { const H = (e.head || 2.1) - (e.sill || 0); e.sill = r3(clamp(n, 0, h0 - .2)); e.head = r3(Math.min(h0, e.sill + H)); if (!e.sill) delete e.sill; }, 's'), { solo: 1, min: 0 }) + '</div>' + F.num('p', 'Desde la orilla del muro', e.from - w.from, n => cam(() => { const a = e.to - e.from; e.from = r3(clamp(w.from + n, w.from, w.to - a)); e.to = r3(e.from + a); }, 'p'), { min: 0 });
  if (v) h += '<h3>Vidrio y persiana</h3>' + F.sw('md', 'Con división al centro', e.mid !== false, n => cam(() => { if (n) delete e.mid; else e.mid = false; }, 'md')) + (e.kind === 'window' ? F.sw('gr', 'Con herrería', e.grille, n => cam(() => { if (n) e.grille = true; else delete e.grille; }, 'gr')) : '') + F.ran('bl', 'Persiana bajada', e.blind || 0, 0, 1, n => cam(() => { if (n < .02) delete e.blind; else e.blind = r3(n); }, 'bl'), pct) + F.sw('ro', 'Persiana lisa', e.roller, n => cam(() => { if (n) e.roller = true; else delete e.roller; }, 'ro')) + F.col('bc', 'Color de la persiana', e.blindColor || '#2a2b2e', n => cam(() => { e.blindColor = n; }, 'bc')) + F.col('fr', 'Marcos de este muro', w.frame || P().frame || '#e9e9e6', n => cam(() => { w.frame = n; }, 'fr'));
  return h;
}
/* ---------- ciudad y vecindario ---------- */
const PUNTO = [['', 'General'], ['centro', 'Centro'], ['norte', 'Norte'], ['sur', 'Sur'], ['oriente', 'Oriente'], ['poniente', 'Poniente']];
function ponVec(k, v) {   // solo se guarda lo que cambia respecto a lo que la casa ya trae
  const b = GRVecPiezas.ficha(S.code) || {}, de = { t: b.t || 'c', arcos: b.arcos ? 1 : 0, punto: '' };
  edita(() => { const q = Object.assign({}, T.vec); if (v === de[k]) delete q[k]; else q[k] = v; if (Object.keys(q).length) T.vec = q; else delete T.vec; }, 'vec' + k, { campo: 1, solo: 1, geo: 0, vec: 1 });
}
function pCiudad() {
  const c = VC && VC.vivo() && VC.ficha(); if (!c) return '';
  const x = S.cat.find(k => k.code === S.code) || {}, b = GRVecPiezas.ficha(S.code) || {}, dep = b.t === 'a' || /depart/i.test(x.tipo || ''), sim = dep ? 'a' : 'd';
  return '<h3>Ciudad y vecindario</h3>' + (c.ed ? '' : F.op('vt', 'Casas vecinas', c.t === 'd' || c.t === 'a' ? sim : c.t, [[sim, 'Similares'], ['c', 'Distintas'], ['r', 'Modernas']], v => ponVec('t', v))) +
    F.op('vp', 'Punto de la ciudad', c.punto || '', PUNTO, v => ponVec('punto', v)) + F.sw('va', 'Los Arcos', c.arcos, v => ponVec('arcos', v ? 1 : 0)) + '<p class="nota">Es la vista de alrededor. No se puede mover ni editar.</p>';
}
function pPlanta() {
  const p = P(), l = T.levels[S.li], cam = (fn, k, o) => edita(fn, 'pl' + k, Object.assign({ campo: 1 }, o)), f = p.floors[0] || [];
  return '<h2>' + (T.levels.length > 1 ? esc(l.n || 'Planta') : 'Toda la casa') + '</h2><p class="nota">Haz clic en un mueble, muro, puerta o ventana para cambiarlo. Aquí van los colores generales.</p>' + (T.levels.length > 1 ? F.txt('n', 'Nombre de la planta', l.n || '', v => { edita(() => { l.n = v; }, 'pln', { campo: 1, geo: 0 }); barra(); }) : '') + pCiudad() +
    '<h3>Puertas y pasos</h3><p class="fila" style="margin:4px 0 6px">' + F.bot('np', 'Agregar puerta', () => dibuja('door')) + '</p>' + puertas().map((s, i) => { CT['pu' + i] = { t: 'x', set: () => veHueco(s) }; return '<button class="li" data-c="pu' + i + '"><span>' + (esc(lados2(s)) || 'Puerta') + '</span><em>' + (esPuerta(s) ? (elem(s).to - elem(s).from).toFixed(2) + ' m' : 'sin puerta') + '</em></button>'; }).join('') +
    '<h3>Muros</h3>' + F.col('wi', 'Por dentro', p.wallIn || '#f0ece2', v => cam(() => { p.wallIn = v; }, 'wi')) + F.col('wo', 'Por fuera', p.wallOut || '#efece4', v => cam(() => { p.wallOut = v; }, 'wo')) + F.op('wm', 'Acabado de afuera', p.wallMat || 4, MT([4, 14, 3, 12, 19]), v => cam(() => { p.wallMat = v; }, 'wm')) + F.col('zo', 'Zoclo', p.zoclo || '#e8e4da', v => cam(() => { p.zoclo = v; }, 'zo')) + F.col('fr', 'Marcos de ventanas', p.frame || '#e9e9e6', v => cam(() => { p.frame = v; }, 'fr')) +
    '<h3>Pisos</h3>' + F.op('fm', 'Material de todos', f[5] == null ? 1 : f[5], MT([1, 13, 18, 6, 3, 19]), v => cam(() => p.floors.forEach(q => { q[4] = q[4] || '#d9d2c4'; q[5] = v; }), 'fm')) + F.col('fc', 'Color de todos', f[4] || '#d9d2c4', v => cam(() => p.floors.forEach(q => { q[4] = v; if (q[5] == null) q[5] = 1; }), 'fc')) + F.num('ti', 'Tamaño de la loseta', p.tile || .33, v => cam(() => { p.tile = v; }, 'ti', { geo: 0 }), { min: .1, max: 2 }) + F.ran('gl', 'Brillo del piso', p.gloss == null ? .55 : p.gloss, 0, 1, v => cam(() => { p.gloss = v; }, 'gl', { geo: 0 }), pct) +
    '<h3>Fondo</h3>' + F.col('sk', 'Horizonte', p.sky || '#e9eef1', v => { cam(() => { p.sky = v; }, 'sk', { geo: 0 }); V.edit.sky(); }) + F.col('ze', 'Cielo', p.zenith || '#5f97d3', v => { cam(() => { p.zenith = v; }, 'ze', { geo: 0 }); V.edit.sky(); });
}

/* ---------- luz ---------- */
const NL = { s: 1, c: 0, i: 1, t: 0, e: 1, x: 1 };
const solDe = d => { const l = Math.hypot(d[0], d[1], d[2]); return { r: Math.atan2(d[0], d[2]) / RAD, h: Math.asin(d[1] / l) / RAD }; };
const solA = (r, h) => [r3(Math.sin(r * RAD) * Math.cos(h * RAD)), r3(Math.sin(h * RAD)), r3(Math.cos(r * RAD) * Math.cos(h * RAD))];
const solHoy = () => (T.luz && T.luz.d) || P().sun || [.36, .62, -.7];
function ponLuz(k, v) { edita(() => { T.luz = T.luz || {}; if (NL[k] !== undefined && Math.abs(v - NL[k]) < .005) delete T.luz[k]; else T.luz[k] = Array.isArray(v) ? v : r3(v); if (!Object.keys(T.luz).length) delete T.luz; }, 'luz' + k, { campo: 1, solo: 1, geo: 0, luz: 1 }); }
function pLuz() {
  const z = Object.assign({}, NL, T.luz), so = solDe(solHoy()), R = (k, n, a, b, ver) => F.ran('z' + k, n, z[k], a, b, v => ponLuz(k, v), ver || pct), cal = v => Math.abs(v) < .03 ? 'neutra' : v > 0 ? 'más cálida' : 'más fría';
  const L = []; P().items.forEach((it, i) => { if ((it[4] || {}).luz > 0) L.push('<button class="li" data-c="lm' + i + '"><span>' + nombre({ k: 'item', i: i }) + ' · ' + esc(cuarto(it[1], it[2])) + '</span><em>' + pct(it[4].luz) + '</em></button>'); if ((it[4] || {}).luz > 0) CT['lm' + i] = { t: 'x', set: () => { S.tab = 'O'; elige({ k: 'item', i: i }); } }; });
  const PR = [['Mañana', { d: solA(so.r + 0, 28), s: .95, c: .25, i: 1, e: 1 }], ['Mediodía', { d: solA(so.r, 66), s: 1.1, c: -.05, i: 1.08, e: 1.05 }], ['Tarde', { d: solA(so.r, 17), s: 1.1, c: .8, i: .92, t: .5, e: .88 }], ['Nublado', { d: solA(so.r, 55), s: .25, c: -.3, i: 1.12, e: 1.05 }]];
  return '<h2>Luz de la casa</h2><p class="nota">Se aplica a todas las plantas.</p><div class="fila">' + PR.map((q, i) => F.bot('pr' + i, q[0], () => { edita(() => { T.luz = copia(q[1]); }, null, { geo: 0, luz: 1 }); })).join('') + '</div><h3>Sol</h3><div class="brujula"><canvas id="bru" width="208" height="208" aria-label="Dirección del sol"></canvas><span class="nota">Arrastra el sol alrededor de la casa. Entre más al centro, más alto está.</span></div>' +
    F.ran('sh', 'Altura del sol', so.h, 8, 80, v => { ponLuz('d', solA(solDe(solHoy()).r, v)); brujula(); }, v => Math.round(v) + '°') + R('s', 'Fuerza del sol', 0, 2) + R('c', 'Color del sol', -1, 1, cal) + '<h3>Ambiente</h3>' + R('i', 'Luz de adentro', .4, 1.8) + R('t', 'Tono de adentro', -1, 1, cal) + R('e', 'Luz de afuera', .4, 1.6) + R('x', 'Exposición', .5, 1.6) +
    (T.luz ? '<p class="fila" style="margin:8px 0">' + F.bot('lo', 'Luz original', () => edita(() => { delete T.luz; }, null, { geo: 0, luz: 1 })) + '</p>' : '') + '<h3>Lámparas de esta planta</h3>' + (L.join('') || '<p class="nota">Ninguna encendida. Elige una lámpara de techo o un buró y préndelo, o pon un punto de luz.</p>') + '<p class="fila" style="margin:8px 0">' + F.bot('la', 'Poner un punto de luz', () => agrega('luz')) + '</p><p class="nota">Las sombras suaves de cada cuarto ya vienen calculadas. Si mueves o agregas muros o ventanas, esa parte queda aproximada.</p>';
}
function brujula() {
  const c = $('bru'); if (!c) return; const g = c.getContext('2d'), s = solDe(solHoy()), R = 88, b = limites(), w = b[2] - b[0], d = b[3] - b[1], k = 74 / Math.hypot(w, d), q = (90 - s.h) / 90 * R; g.clearRect(0, 0, 208, 208);
  g.fillStyle = '#14172a'; g.strokeStyle = '#333a5c'; g.lineWidth = 2; g.beginPath(); g.arc(104, 104, R + 12, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(104, 104, R / 2, 0, 7); g.stroke(); g.fillStyle = '#30365a'; g.fillRect(104 - w * k / 2, 104 - d * k / 2, w * k, d * k); g.fillStyle = '#a4abc6'; g.font = '600 18px Archivo, sans-serif'; g.textAlign = 'center'; g.fillText('calle', 104, 196);
  const x = 104 + Math.sin(s.r * RAD) * q, y = 104 - Math.cos(s.r * RAD) * q; g.strokeStyle = '#ffc04d'; g.beginPath(); g.moveTo(104, 104); g.lineTo(x, y); g.stroke(); g.fillStyle = '#ffc04d'; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
  if (c.onpointerdown) return; const m = e => { const r = c.getBoundingClientRect(), X = (e.clientX - r.left) * 208 / r.width - 104, Y = (e.clientY - r.top) * 208 / r.height - 104, h = clamp(90 - Math.hypot(X, Y) / R * 90, 8, 80); ponLuz('d', solA(Math.atan2(X, -Y) / RAD, h)); const i = document.querySelector('[data-c=sh]'); if (i) { i.value = h; i.parentNode.querySelector('em').textContent = Math.round(h) + '°'; } brujula(); };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); m(e); c.onpointermove = m; }; c.onpointerup = c.onpointercancel = () => { c.onpointermove = null; };
}

/* ---------- paradas y letreros ---------- */
function vistaHoy() { const c = cam(), z = V.edit.zo, d = adentro(); return { t: [r3(-c.tx), r3(c.ty), r3(c.tz)], yaw: r3(-c.yaw), pitch: r3(c.pitch), dist: d ? .01 : r3(c.dist / z[1]), fov: r3(d ? c.fov / z[0] : c.fov) }; }
function pParadas() {
  const ST = T.stops, o = { geo: 0, solo: 1 }; let h = '<h2>Paradas del recorrido</h2><p class="nota">Son las vistas que el cliente ve en orden, con su texto.</p>';
  ST.forEach((s, i) => {
    const on = i === S.parada; h += '<div class="par' + (on ? ' on' : '') + '">'; CT['s' + i] = { t: 'x', set: () => { S.parada = on ? -1 : i; if (!on) irParada(i); derecha(); } }; h += '<button class="li" data-c="s' + i + '"><em>' + (i + 1) + '</em>' + ((s.f || []).length ? '<img class="mini" loading="lazy" draggable="false" alt="" src="' + urlFoto(s.f[0], 1) + '">' : '') + '<span>' + esc(s.n) + '</span>' + (T.levels.length > 1 ? '<em>' + esc(T.levels[s.lvl || 0].n || (s.lvl || 0) + 1) + '</em>' : '') + '</button>';
    if (on) { const c = (fn, k) => edita(fn, 'par' + i + k, Object.assign({ campo: 1 }, o)); h += F.txt('sn', 'Título', s.n, v => c(() => { s.n = v; }, 'n')) + F.txt('sd', 'Texto', s.d || '', v => c(() => { s.d = v; }, 'd'), 1) + F.txt('sb', 'Etiqueta', s.badge || '', v => c(() => { if (v) s.badge = v; else delete s.badge; }, 'b')) +
      '<div class="cam an"><span>Fotos</span><div class="fpar">' + (s.f || []).map(n => '<img class="mini" loading="lazy" draggable="false" alt="" src="' + urlFoto(n, 1) + '">').join('') + F.bot('sf', (s.f || []).length ? 'Cambiar fotos' : 'Elegir fotos', () => eligeFotos(s)) + '</div></div>' +
      '<div class="fila">' + F.bot('su', 'Usar esta vista', () => { edita(() => { Object.assign(s, vistaHoy()); delete s.v; if (S.li) s.lvl = S.li; else if (s.lvl) s.lvl = 0; }, null, o); toast('La parada ahora se ve desde aquí'); }, 'pri') + F.bot('si', 'Ir', () => irParada(i)) + (i ? F.bot('sa', 'Subir', () => edita(() => { ST.splice(i - 1, 0, ST.splice(i, 1)[0]); S.parada = i - 1; }, null, o)) : '') + (i < ST.length - 1 ? F.bot('sj', 'Bajar', () => edita(() => { ST.splice(i + 1, 0, ST.splice(i, 1)[0]); S.parada = i + 1; }, null, o)) : '') + (ST.length > 1 ? F.bot('sq', 'Quitar', () => { edita(() => { ST.splice(i, 1); S.parada = -1; }, null, o); toast('Se quitó la parada. Ctrl+Z la regresa.'); }, 'sec pel') : '') + '</div>'; }
    h += '</div>';
  });
  h += '<p class="fila" style="margin:10px 0">' + F.bot('sm', 'Agregar parada con esta vista', () => { edita(() => { const q = S.parada >= 0 ? S.parada + 1 : ST.length, c = vistaHoy(); ST.splice(q, 0, Object.assign({ n: cuarto(c.t[0], c.t[2]) || 'Nueva parada', d: '', f: [] }, c, S.li ? { lvl: S.li } : {})); S.parada = q; }, null, o); }) + '</p><h3>Letreros de cuartos</h3><p class="nota">Son los nombres que flotan sobre la maqueta. Arrástralos para moverlos.</p>';
  T.levels[S.li].rooms.forEach((r, i) => { CT['r' + i] = { t: 'x', set: () => { elige({ k: 'room', i: i }); } }; const on = tiene({ k: 'room', i: i }); h += '<div class="par' + (on ? ' on' : '') + '"><button class="li" data-c="r' + i + '"><span>' + esc(r[0]) + '</span></button>' + (on ? F.txt('rn', 'Nombre', r[0], v => { edita(() => { r[0] = v; }, 'rm' + i, { campo: 1, geo: 0, solo: 1 }); V.edit.redraw(); }) + '<div class="fila">' + F.bot('rq', 'Quitar', quita, 'sec pel') + '</div>' : '') + '</div>'; });
  return h + '<p class="fila" style="margin:10px 0">' + F.bot('ra', 'Agregar letrero', () => { edita(() => { const c = vistaHoy(); T.levels[S.li].rooms.push(['Cuarto', c.t[0], c.t[2]]); S.sel = [{ k: 'room', i: T.levels[S.li].rooms.length - 1 }]; }, null, { geo: 0 }); }) + '</p>';
}
function irParada(i) { const s = T.stops[i], l = s.lvl || 0; if (l !== S.li) nivel(l, true); S.vista = s.dist < .6 ? 'D' : 'M'; V.goTo(s); fotoDe(s); botones(); pista(); }

/* ---------- guardar en el portal ---------- */
let API = null;
async function api(o) {
  if (!API) { const m = /PORTAL_API\s*=\s*["'](https:\/\/script\.google\.com\/[^"']+)["']/.exec(await texto('../index.html')); if (!m) throw new Error('api'); API = m[1]; }
  o.s = lee('grgp_s'); const c = new AbortController(), t = setTimeout(() => c.abort(), 90000);
  try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o), signal: c.signal }); return await r.json(); } finally { clearTimeout(t); }
}
function falla(r) {   // explica en claro por qué no se guardó
  if (r && r.salir) return ['Tu sesión del portal se cerró', 'Entra otra vez al portal en otra pestaña y vuelve a publicar. Tu borrador sigue aquí.'];
  if (r && /no válida/i.test(r.error || '')) return ['Falta actualizar el portal', 'El programa del portal en Google todavía no tiene el guardado de recorridos. Tu borrador queda en esta computadora; publícalo cuando esté actualizado.'];
  return ['No se pudo guardar', (r && r.error) || 'Revisa tu conexión e intenta otra vez. Tu borrador sigue aquí.'];
}
async function gz(txt) { const b = await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(), u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
async function ungz(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
function limpia(p) { Object.keys(p).forEach(k => { if (k[0] === '_') delete p[k]; }); KIN.concat('items').forEach(k => { if (p[k] && !p[k].length && k !== 'floors') p[k] = []; }); return p; }
async function exporta() {   // el mismo formato de los planos: niveles, paradas y, si cambió, la luz
  const t = JSON.parse(JSON.stringify(T, sinPriv));
  for (let i = 0; i < t.levels.length; i++) {
    const p = T.levels[i].plan, s = serP(p); if (s === S.ref[i]) { t.levels[i].plan = JSON.parse(S.orig[i]); continue; }
    const q = t.levels[i].plan = limpia(JSON.parse(s)), k = JSON.parse(s); k.__ids = copia(p.__ids); k.__rec = 1; k.__noao = 1; const d = GRVisor._build(k, true), b = base(i);
    if (d.hA === b.hA && d.nA === b.nA) { if (S.lmap[i]) q.lmap = S.lmap[i]; continue; }
    if (!p.__lm || p.__lm.st === 1) { V.edit.loadLm(p); for (let n = 0; n < 200 && (!p.__lm || p.__lm.st === 1); n++) await new Promise(ok => setTimeout(ok, 100)); }
    const lm = p.__lm; if (!lm || lm.st !== 2) { if (lm && lm.st === -1) continue; throw new Error('luz'); }
    const m = mapa(i, d, lm); if (m) q.lmap = lmapDe(m, d, lm);
  }
  return t;
}
const SINMAQ = ['GR-037'];   // su imagen es el edificio dibujado aparte (tools/render3d/edificios/): no cambia con el plano, así que no se pregunta
$('publicar').onclick = async () => {
  if (OP) termina(); if (!hayCambios() || S.pub) return;
  const casa = esc($('casa').selectedOptions[0].text), nueva = S.bor && S.online === S.bor;
  const r = await dialogo(nueva ? 'Publicar el recorrido' : 'Publicar los cambios', '<p>' + (nueva ? casa + ' estrena recorrido 3D: los clientes lo ven en su ficha en unos minutos. ¿Ya comparaste cuartos, puertas y ventanas con las fotos?' : 'El recorrido de ' + casa + ' se actualiza para los clientes en unos minutos. La versión de antes queda guardada en Versiones.') + '</p><label>Qué cambiaste, si quieres anotarlo<input type="text" id="nota" maxlength="140" style="margin-top:5px"></label>' + (SINMAQ.indexOf(S.code) >= 0 ? '' : nueva ? '<p class="nota" style="margin:12px 0 0">La imagen de la casa que sale en su tarjeta se hace sola con esta primera versión.</p>' : '<label class="chk"><input type="checkbox" id="maq"><span>¿Cambiaste partes del plano?<small>Si la marcas, la imagen de la casa que sale en su tarjeta se vuelve a hacer sola.</small></span></label>'), [['Cancelar', null], ['Publicar', () => ({ nota: $('nota').value.trim(), maq: $('maq') && $('maq').checked ? 1 : 0 }), 'pri']]); if (!r) return;
  if (r.maq) S.maq = 1;   // se queda marcada hasta que esa versión salga en línea, por si publica otra enseguida
  await publica(r.nota, false);
};
async function publica(nota, forzar) {
  S.pub = 'Guardando…'; estado(); const enviado = S.cur, ab = S.abierta; let r = null, t = null;
  try { t = await exporta(); const datos = await gz(JSON.stringify(S.maq ? Object.assign({ maq: 1 }, t) : t)); r = await api({ accion: 'recorridoGuardar', code: S.code, nota: nota, base: S.online, datos: datos, forzar: forzar ? 1 : 0 }); } catch (e) { console.error(e); r = null; }
  S.pub = ''; if (r && r.choque) { estado(); const q = await dialogo('Alguien más publicó esta casa', '<p>' + esc(r.por || 'Otra persona') + ' publicó otra versión después de que abriste el editor. Si publicas la tuya, la de esa persona deja de verse, pero queda guardada en Versiones.</p>', [['Cancelar', null], ['Publicar la mía', 1, 'pri']]); if (q) return publica(nota, true); return; }
  if (!r || !r.ok) { estado(); const f = falla(r); return dialogo(f[0], '<p>' + esc(f[1]) + '</p>', [['Entendido', 1, 'pri']]); }
  S.online = r.v; S.guardado = enviado; if (S.abierta === ab) S.abierta = r.v; S.vers = null; guardaBorrador(); escribe('gredp_' + S.code, JSON.stringify({ v: r.v, t: t, maq: S.maq || 0 }));
  if (r.web === 'publicando') { S.fin = 'Publicando ' + r.v + '…'; toast('Guardado. Los clientes lo ven en unos minutos.', 4500); vigila(r.v); } else { S.fin = 'Guardado, falta publicarse'; dialogo('Guardado, pero no se pudo publicar en la web', '<p>Tus cambios quedaron guardados como ' + esc(r.v) + '. Se ponen en línea solos en la siguiente actualización del catálogo.</p>', [['Entendido', 1, 'pri']]); }
  estado(); if (S.tab === 'V') versiones();
}
const nv = v => +String(v || '').replace(/\D/g, '') || 0;
async function vigila(v) { for (let i = 0; i < 60; i++) { await new Promise(ok => setTimeout(ok, 15000)); if (S.online !== v) return; try { const e = JSON.parse(await texto('../../recorrido/' + S.code + '/edicion.json?t=' + Date.now(), '{}')); if (nv(e.v) >= nv(v)) { S.fin = 'En línea · ' + v; S.maq = 0; $('ver').hidden = false; estado(); toast('Listo, tus cambios ya están en línea', 5000); return; } } catch (e) { /* sigue */ } } S.fin = 'Guardado · ' + v; estado(); }

/* ---------- versiones ---------- */
async function versiones() { if (S.vers) return; S.vers = { cargando: 1 }; let r = null; try { r = await api({ accion: 'recorridoVersiones', code: S.code }); } catch (e) { /* sin red */ } S.vers = r && r.ok ? { L: (r.lista || []).filter(x => !/^Pedido de recorrido 3D/.test(x.nota || '')) } : { mal: falla(r) }; if (S.tab === 'V') derecha(); }
function pVersiones() {
  const v = S.vers || { cargando: 1 }; let h = '<h2>Versiones</h2><p class="nota">Cada vez que publicas se guarda una. Abre cualquiera y publícala para regresar a ella.</p>';
  if (v.cargando) return h + '<p class="nota">Buscando versiones…</p>'; const fila = (id, t, s) => '<div class="ver"><div><b>' + t + '</b><span>' + s + '</span></div>' + (S.abierta === id && S.cur === S.guardado ? '<span>Abierta</span>' : F.bot('v' + id, 'Abrir', () => abreVersion(id))) + '</div>';
  if (v.mal) h += '<p>' + esc(v.mal[0]) + '. ' + esc(v.mal[1]) + '</p>' + F.bot('vr', 'Intentar otra vez', () => { S.vers = null; versiones(); derecha(); }); else v.L.slice().sort((a, b) => nv(b.v) - nv(a.v)).forEach((x, i) => { h += fila(x.v, esc(x.v) + (i ? '' : ' · la que ven los clientes'), esc([x.fecha, x.por].filter(Boolean).join(' · ')) + (x.nota ? '<br>' + esc(x.nota) : '')); });
  if (S.bor) return h + fila('', 'Plano desde las fotos', 'Como lo armó Claude, antes de revisarlo');
  return h + fila('', 'Original' + (v.L && !v.L.length || !S.online && !v.L ? ' · la que ven los clientes' : ''), 'Como estaba antes de usar el editor');
}
async function abreVersion(id) {
  if (S.cur !== S.guardado && !await dialogo('Tienes cambios sin publicar', '<p>Si abres otra versión, los cambios de tu borrador se pierden.</p>', [['Cancelar', null], ['Abrir la otra versión', 1, 'pri']])) return;
  toast('Abriendo…', 9000); let t = null;
  try { if (id) { const r = await api({ accion: 'recorridoVersion', code: S.code, v: id }); if (!r || !r.ok) { const f = falla(r); toast(f[0] + '. ' + f[1], 5000); return; } t = JSON.parse(await ungz(r.datos)); } else if (S.bor) t = JSON.parse(await texto(borradorDe(S.code))); else { const d = '../../recorrido/' + S.code + '/'; t = leePlan(await texto(d + 'plan.original.js', '') || await texto(d + 'plan.js')); } } catch (e) { console.error(e); return toast('No se pudo abrir esa versión. Intenta otra vez.', 4000); }
  if (!t || !t.levels || !t.levels.length) return toast('Esa versión no se pudo leer', 4000);
  delete t.maq; carga(t); barrio(1); S.abierta = id; if (S.li >= T.levels.length) S.li = 0; V.setLight(T.luz || {}); rehace(); barra(); vista(S.vista, true); lados(); guardaBorrador(); estado(); toast((id || 'Original') + ' abierta. Publícala si quieres que los clientes la vean.', 4500);
}

window.GRED = { S: S, U: U, get T() { return T; }, get V() { return V; }, get OP() { return OP; }, exporta: exporta, toca: toca, vista: vista, elige: elige, cuartos: cuartos, aCuarto: aCuarto, puertas: puertas, elem: elem, pintMuro: pintMuro, ponDentro: ponDentro, edita: edita, FR: FR, irParada: irParada };   // para las pruebas
catalogo(); inicio();
})();

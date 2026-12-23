// node ajson.js plan.js salida.json            pasa un plano escrito en JavaScript (window.TOUR = …) a JSON
// node ajson.js --todos recorrido salida.json  junta los planos de todas las casas publicadas: {"GR-001": {...}, …}
const vm = require('vm'), fs = require('fs'), path = require('path'), a = process.argv.slice(2);
const lee = f => { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(f, 'utf8'), w, { timeout: 5000 }); return w.TOUR; };
let o;
if (a[0] === '--todos') {
  o = {};
  for (const c of fs.readdirSync(a[1])) {
    const f = path.join(a[1], c, 'plan.js');
    if (/^GR-\d+$/.test(c) && fs.existsSync(f)) try { o[c] = lee(f); } catch (e) { console.error(c + ': ' + e.message); }
  }
} else o = lee(a[0]);
fs.writeFileSync(a[a.length - 1], JSON.stringify(o, (k, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v) + '\n');

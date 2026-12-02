// Colores de la interfaz (rc.4, «hay mucho color azul»):
//  1) busca colores azulados en app.css, index.html y los .js de la interfaz; fuera del bloque del tema
//     «Azul noche (clásico)» solo se admiten los del Deck 1 y los marcados con «colores-ok: motivo»;
//  2) contraste WCAG de los textos sobre sus fondos en cada tema, con las variables de app.css
//     (Grafito y Carbón deben dar ≥ 4,5:1; Azul noche es la paleta antigua tal cual y solo se informa).
// Uso: node tools/check-colores.cjs [--todos] (también lo ejecuta tools/test-todo.cjs)   (--todos lista también los justificados)
// Sale con código 1 si queda algún azul sin justificar o algún contraste por debajo de 4,5:1.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CSS = 'src/css/app.css';
const FILES = [
  CSS,
  'src/index.html',
  'src/js/app.js', 'src/js/util.js',
  ...fs.readdirSync(path.join(ROOT, 'src/js/ui')).filter(f => f.endsWith('.js')).map(f => 'src/js/ui/' + f),
  ...['src/js/library', 'src/js/ai', 'src/js/spotify', 'src/js/youtube', 'src/js/midi']
    .flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.js')).map(f => d + '/' + f)),
];

// Azules permitidos fuera del tema clásico y por qué
const ALLOWED = {
  '#2f9bff': 'Deck 1 (identidad: número, borde superior, onda, canal del mezclador, play)',
  '#8cc8ff': 'Deck 1 claro (BPM · tonalidad sobre su forma de onda)',
};

function rgb(c) {
  if (c[0] === '#') {
    let h = c.slice(1);
    if (h.length <= 4) h = h.split('').map(x => x + x).join('');
    return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
  }
  const n = c.match(/[\d.]+/g);
  return n && n.length >= 3 ? n.map(Number).slice(0, 3) : [NaN, NaN, NaN];
}
// Azulado: tono entre cian y azul (190°-255°, sin los morados de FX/IA) con croma apreciable
// (los grises neutros tienen r≈g≈b y croma < 10)
function hueChroma([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
  if (!c) return [0, 0];
  let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, c];
}
function bluish(col) {
  const v = rgb(col);
  if (v.some(x => Number.isNaN(x))) return false;
  const [h, c] = hueChroma(v);
  return c >= 12 && h >= 190 && h <= 255;
}

// ---- 1) azules que quedan
const all = process.argv.includes('--todos');
const RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;
let bad = 0, ok = 0, themed = 0;
console.log('Colores azulados fuera del tema «Azul noche (clásico)»:');
for (const rel of FILES) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) continue;
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  let inTheme = false;
  lines.forEach((line, i) => {
    if (/\[data-theme="azul"\]\s*\{/.test(line)) inTheme = true;
    for (const m of line.match(RE) || []) {
      const c = m.toLowerCase().replace(/\s+/g, '');
      if (/^#[0-9a-f]+$/.test(c) && ![3, 4, 6, 8].includes(c.length - 1)) continue;
      if (!bluish(c)) continue;
      const key = Object.keys(ALLOWED).find(k => c.startsWith(k));
      const where = `${rel}:${i + 1}`;
      const why = (line.match(/colores-ok:?\s*([^*]*)/) || [])[1];
      if (inTheme) { themed++; if (all) console.log(`  tema azul  ${c.padEnd(24)} ${where}`); }
      else if (key) { ok++; if (all) console.log(`  permitido  ${c.padEnd(24)} ${where}  → ${ALLOWED[key]}`); }
      else if (why != null) { ok++; if (all) console.log(`  permitido  ${c.padEnd(24)} ${where}  → ${why.trim()}`); }
      else { bad++; console.log(`  AZUL       ${c.padEnd(24)} ${where}   ${line.trim().slice(0, 110)}`); }
    }
    if (inTheme && /^\}/.test(line.trim())) inTheme = false;
  });
}
console.log(`  → sin justificar: ${bad} · justificados (Deck 1 / significado): ${ok} · del tema «Azul noche»: ${themed}\n`);

// ---- 2) contraste de los textos en cada tema
const css = fs.readFileSync(path.join(ROOT, CSS), 'utf8');
function block(sel) {
  const i = css.indexOf(sel + ' {');
  if (i < 0) throw new Error('No encuentro ' + sel);
  const body = css.slice(i, css.indexOf('\n}', i));
  const vars = {};
  for (const m of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  return vars;
}
const base = block(':root');
const THEMES = {
  Grafito: base,
  'Carbón': { ...base, ...block(':root[data-theme="carbon"]') },
  'Azul noche': { ...base, ...block(':root[data-theme="azul"]') },
};
const lum = (c) => rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
  .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// mezcla rgba(…, a) sobre un fondo opaco
function over(c, bg) {
  const m = /rgba\(([^)]+)\)/.exec(c);
  if (!m) return c;
  const [r, g, b, a] = m[1].split(',').map(Number), B = rgb(bg);
  return '#' + [r, g, b].map((v, i) => Math.round(v * a + B[i] * (1 - a)).toString(16).padStart(2, '0')).join('');
}
// [texto, fondo, qué es]
const PAIRS = [
  ...['bg', 'panel', 'panel2', 'panel3', 'field', 'lib'].flatMap(bg => [
    ['text', bg, 'texto principal'], ['muted', bg, 'texto secundario'], ['dim', bg, 'texto terciario']]),
  ['btn-text', 'btn-top', 'botón'], ['btn-text', 'btn-hover-top', 'botón (hover)'],
  ['on-text', 'on-bg', 'botón activo'], ['on-solid-text', 'on-solid', 'pestaña activa (EN DECK/SUPERIOR, pads)'],
  ['th', 'panel2', 'cabecera de la tabla'], ['c-artist', 'lib', 'artista en la tabla'], ['played', 'lib', 'pista ya tocada'],
  ['side-text', 'side-bg', 'barra lateral'], ['side-text2', 'side-bg', 'barra de iconos'], ['side-muted', 'side-field', 'buscador de la barra lateral'],
  ['side-muted', 'side-bg', 'contador de la barra lateral'], ['text', 'hover', 'menú contextual (hover)'], ['muted', 'panel3', 'menú / aviso'],
  ['fx-title', 'panel', 'título FX'], ['smp-title', 'panel', 'título SAMPLER'], ['tempo-color', 'panel', 'tempo del deck'],
  ['platter-label', 'platter-hub', 'plato: DECK · JOG'], ['wave-text', 'wave-bg', 'onda: «Analizando…»'], ['wave-label', 'wave-bg', 'onda: vídeo de YouTube'],
  ['link', 'panel', 'enlace'], ['head', 'panel', 'títulos de Ajustes'], ['code', 'panel', 'claves MIDI'],
  ['sel-text', 'sel@lib', 'fila seleccionada (ámbar)'],
];
let low = 0;
const report = [];
for (const [name, v] of Object.entries(THEMES)) {
  const strict = name !== 'Azul noche';
  const get = (k) => { if (k === 'sel@lib') return over(v.sel, get('lib')); const x = v[k]; return x && /^var\(/.test(x) ? get(x.slice(6, -1)) : x; };
  const rows = [];
  for (const [t, b, what] of PAIRS) {
    const tc = get(t), bc = get(b);
    if (!tc || !bc || !/^#/.test(tc) || !/^#/.test(bc)) continue; // «initial» = color del deck: no es un texto fijo
    const r = ratio(tc, bc);
    const fail = r < 4.5;
    if (fail && strict) low++;
    rows.push(`  ${fail ? (strict ? 'BAJO ' : 'bajo ') : 'ok   '} ${r.toFixed(2).padStart(5)}:1  ${what.padEnd(40)} ${t} ${tc} sobre ${b} ${bc}`);
  }
  report.push(`Contraste · ${name}${strict ? '' : ' (paleta antigua, solo informativo)'}:`, ...rows, '');
}
console.log(report.join('\n'));

// ---- 3) fran8 · Paleta de los 8 hot cues: sin repetidos, lejos (ΔE2000) de todos los colores de la onda en todos sus
// estilos (bandas, clásica, clara, color del deck arriba, cabezal blanco) y con el número en negro legible (≥ 4,5:1)
function lab(c) {
  const f = (v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
  const [R, G, B] = rgb(c).map(f);
  const t = (v) => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  const X = t((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), Y = t(R * 0.2126 + G * 0.7152 + B * 0.0722), Z = t((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
function de2000(c1, c2) {
  const [L1, a1, b1] = lab(c1), [L2, a2, b2] = lab(c2), rad = Math.PI / 180;
  const Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = a1 * (1 + G), a2p = a2 * (1 + G), C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h1p = (Math.atan2(b1, a1p) / rad + 360) % 360, h2p = (Math.atan2(b2, a2p) / rad + 360) % 360;
  let dh = h2p - h1p; if (C1p * C2p === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dL = L2 - L1, dC = C2p - C1p, dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(dh * rad / 2);
  const Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
  let hm = h1p + h2p; if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hm += h1p + h2p < 360 ? 360 : -360; hm /= 2; }
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cmp, SH = 1 + 0.015 * Cmp * T;
  const RT = -2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
const src = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const arr = (txt, name) => { const m = txt.match(new RegExp(`export const ${name} = \\[([^\\]]+)\\]`)); return m ? m[1].match(/#[0-9a-fA-F]{6}/g) : []; };
const utilJs = src('src/js/util.js'), waveJs = src('src/js/ui/waveform.js');
const CUES = arr(utilJs, 'CUE_COLORS'), DECKS = arr(utilJs, 'DECK_COLORS').slice(0, 2), DECKS_L = arr(utilJs, 'DECK_LIGHT').slice(0, 2);
const tri = (name) => { const m = waveJs.match(new RegExp(`${name} = \\[(\\d+), (\\d+), (\\d+)\\]`)); return m ? '#' + m.slice(1).map(n => (+n).toString(16).padStart(2, '0')).join('') : null; };
const clear = waveJs.match(/CLEAR_COLORS = \{ body: '(#[0-9a-f]{6})', punch: '(#[0-9a-f]{6})' \}/i) || [];
const WAVE = { 'bombo (bandas)': tri('C_KICK'), 'bajo (bandas)': tri('C_BASS'), 'medios': tri('C_MID'), 'agudos': tri('C_HIGH'), 'graves (clásica)': tri('C_LOW'),
  'Deck 1 (arriba)': DECKS[0], 'Deck 2 (arriba)': DECKS[1], 'Deck 1 claro': DECKS_L[0], 'Deck 2 claro': DECKS_L[1], 'cuerpo (clara)': clear[1], 'golpes (clara)': clear[2], 'cabezal': '#ffffff' };
const MIN_WAVE = 15, MIN_CUES = 12;
let cueBad = 0;
console.log('Paleta de hot cues (ΔE2000; mínimo ' + MIN_WAVE + ' a la onda y ' + MIN_CUES + ' entre cues):');
if (CUES.length !== 8 || new Set(CUES.map(c => c.toLowerCase())).size !== 8) { cueBad++; console.log('  REPETIDOS o no son 8:', CUES.join(' ')); }
CUES.forEach((c, i) => {
  const near = Object.entries(WAVE).filter(([, w]) => w).map(([k, w]) => [k, de2000(c, w)]).sort((a, b) => a[1] - b[1])[0];
  const cueNear = CUES.map((o, j) => j === i ? null : [j + 1, de2000(c, o)]).filter(Boolean).sort((a, b) => a[1] - b[1])[0];
  const txt = ratio('#000000', c);
  const fail = near[1] < MIN_WAVE || cueNear[1] < MIN_CUES || txt < 4.5;
  if (fail) cueBad++;
  console.log(`  ${fail ? 'MAL ' : 'ok  '} ${i + 1} ${c}  onda: ${near[1].toFixed(1)} (${near[0]}) · otro cue: ${cueNear[1].toFixed(1)} (el ${cueNear[0]}) · número en negro ${txt.toFixed(1)}:1`);
});
console.log(`Resultado: ${bad} azules sin justificar · ${low} contrastes < 4,5:1 en Grafito/Carbón · ${cueBad} problemas en la paleta de cues`);
process.exit(bad || low || cueBad ? 1 : 0);

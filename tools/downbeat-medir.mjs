// fran7 · ¿Cae el «1» del grid en el bombo que abre frase? (temas REALES de E:\Musica\Dance, leídos en su sitio
// con ffmpeg; no se copian). Para cada tema de tools/test-beatgrid-real.mjs:
// 1. El análisis de la app (analysis-core.js de HEAD o el que se pase con --core): BPM, grid y su «1».
// 2. Una referencia sacada del audio con otro método (tools/beat-medir.mjs, no la forma de onda de la app):
//    las ENTRADAS DE FRASE = beats en los que vuelve el bombo tras 2+ compases sin él (fin de un break, entrada
//    del beat tras una intro) y siguen 6+ de 8 beats con bombo. En música de baile esas entradas caen siempre en
//    el primer tiempo de un compás (y casi siempre al principio de una frase de 8/16 compases).
// 3. Para cada entrada, en qué tiempo del compás del grid cae (1, 2, 3 o 4). Acierto = el grid pone el «1» donde
//    caen la mayoría de las entradas.
// Uso: node tools/downbeat-medir.mjs [--core ruta/analysis-core.js] [--json salida.json] [--solo N]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { hasFfmpeg, decodeMono, bassEnvelope, onsetNear } from './beat-medir.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'E:\\Musica\\Dance';
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SR = 44100;

if (!fs.existsSync(BASE)) { console.log(`⚠ No existe ${BASE}: medición saltada`); process.exit(0); }
if (!hasFfmpeg()) { console.log('⚠ ffmpeg no está en el PATH: medición saltada'); process.exit(0); }
const { TRACKS } = await import(pathToFileURL(path.join(root, 'tools/downbeat-temas.mjs')));
const corePath = arg('--core') ? path.resolve(arg('--core')) : path.join(root, 'src/js/analysis/analysis-core.js');
const { analyze } = await import(pathToFileURL(corePath));
const Grid = await import(pathToFileURL(path.join(root, 'src/js/audio/grid.js')));

// Entradas de frase (referencia): índices de beat del grid donde (a) vuelve el bombo fuerte tras 4+ compases sin
// él y sigue 4+ compases (15 de 16 beats), o (b) la energía de los 16 beats siguientes sube 3+ dB sobre los 16
// anteriores (pico en ±2 beats). Los redobles y los golpes sueltos de un break no cuentan.
export function phraseEntries(x, sr, t) {
  const env = bassEnvelope(x, sr), dur = x.length / sr;
  const nB = Math.floor(Grid.beatAt(t, dur - 0.3));
  const kick = new Uint8Array(Math.max(0, nB)), e = new Float64Array(Math.max(0, nB));
  for (let b = 0; b < nB; b++) {
    const bt = Grid.beatTime(t, b), o = onsetNear(env, bt, 0.05);
    kick[b] = o && o.s >= 0.5 * env.loud ? 1 : 0;
    const i0 = Math.max(0, Math.floor(bt * sr)), i1 = Math.min(x.length, Math.floor(Grid.beatTime(t, b + 1) * sr));
    let s = 0; for (let i = i0; i < i1; i++) s += x[i] * x[i];
    e[b] = 10 * Math.log10(s / Math.max(1, i1 - i0) + 1e-10);
  }
  const out = new Set();
  const cnt = (a, b) => { let c = 0; for (let i = Math.max(0, a); i < Math.min(nB, b); i++) c += kick[i]; return c; };
  for (let b = 0; b + 16 <= nB; b++) {
    if (!kick[b] || (b > 0 && kick[b - 1])) continue;
    if (b >= 16 ? cnt(b - 16, b) > 2 : cnt(0, b) > 0) continue;
    if (cnt(b, b + 16) < 15) continue;
    out.add(b);
  }
  const N = new Float64Array(nB);
  const mean = (i, j) => { let s = 0; for (let k = i; k < j; k++) s += e[k]; return s / (j - i); };
  for (let b = 16; b + 16 <= nB; b++) N[b] = mean(b, b + 16) - mean(b - 16, b);
  for (let b = 16; b + 16 <= nB; b++) {
    if (N[b] < 3) continue;
    let pk = true; for (let k = b - 2; k <= b + 2; k++) if (k !== b && N[k] >= N[b]) pk = false;
    if (pk) out.add(b);
  }
  return [...out].sort((a, b) => a - b);
}

const rows = [];
const only = arg('--solo') ? +arg('--solo') : Infinity;
let ok = 0, n = 0;
// además, dos temas de las referencias de Fran que están en E:\Musica (Passion de Amen UK e I'm on Fire)
const EXTRA = [{ g: 'remember', p: 'Años 90\\90\'s Dance Hits\\Amen - Passion.mp3' }, { g: 'remember', p: 'Años 90\\90\'s Dance Hits\\2 Fabiola - I\'m on fire (Ultimate Radio Mix).mp3' }];
for (const tr of [...TRACKS, ...EXTRA].slice(0, only)) {
  const file = path.join(BASE, tr.p);
  const nm = path.basename(tr.p).replace(/\.[^.]+$/, '');
  if (!fs.existsSync(file)) { console.log(`⚠ no está: ${nm}`); continue; }
  const x = decodeMono(file, SR), duration = x.length / SR;
  const r = analyze(x, SR, {});
  if (!r.bpm) { console.log(`  ${nm}: sin BPM`); continue; }
  const t = { bpm: r.bpm, firstBeat: r.firstBeat, grid: null };
  if (r.grid && r.grid.length > 1) Object.assign(t, Grid.gridUpdate(r.grid, duration));
  const ent = phraseEntries(x, SR, t);
  const hist = [0, 0, 0, 0];
  for (const b of ent) hist[((b % 4) + 4) % 4]++;
  const best = hist.indexOf(Math.max(...hist));
  // con una sola entrada, o con empate, la referencia no decide
  const top = Math.max(...hist), clear = ent.length >= 2 && hist.filter(v => v === top).length === 1;
  const good = clear ? best === 0 : null;
  if (good != null) { n++; if (good) ok++; }
  const row = { title: nm, bpm: r.bpm, firstBeat: +r.firstBeat.toFixed(4), downbeat: r.downbeat ?? null, entries: ent.length, hist, best, good, first: ent.length ? +Grid.beatTime(t, ent[0]).toFixed(2) : null };
  rows.push(row);
  console.log(`  ${nm.slice(0, 50).padEnd(50)} ${String(r.bpm).padEnd(9)} entradas ${String(ent.length).padStart(2)} · en el tiempo 1/2/3/4: ${hist.join('/')}  → ${good == null ? 'referencia dudosa' : good ? '✓ «1» bien' : `✗ el «1» de verdad es el ${best + 1} del grid`}`);
}
console.log(`\nGrid con el «1» en la entrada de frase: ${ok}/${n} temas`);
const json = arg('--json');
if (json) fs.writeFileSync(json, JSON.stringify({ core: path.relative(root, corePath), rows, ok, n }, null, 1));

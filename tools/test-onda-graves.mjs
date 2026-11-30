// fran7 · La onda separa el BOMBO del BAJO continuo. Con computeWaveform (el análisis real) y splitLows / colorize
// (ui/waveform.js):
// 1. Sintético: bombo en cada beat y una línea de bajo (55 Hz) entre bombos, con y sin bajo «gordo». En el golpe, la
//    parte de bombo manda (≥ 3× la de bajo); entre bombos, la de bajo (bombo ≈ 0). Los colores: golpe rojo-naranja
//    (tono 0-30°), bajo morado (240-320°), a 90°+ del golpe: se distinguen.
// 2. Tema real (si está E:\Musica\Dance): en los beats del grid la parte de bombo es más del doble que a medio beat.
// Uso: node tools/test-onda-graves.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis.window || {}; globalThis.document = globalThis.document || { getElementById: () => null, documentElement: { style: {} } };
const { computeWaveform, analyze } = await import(pathToFileURL(path.join(root, 'src/js/analysis/analysis-core.js')));
const { splitLows, colorize, WAVE_COLORS } = await import(pathToFileURL(path.join(root, 'src/js/ui/waveform.js')));
const Grid = await import(pathToFileURL(path.join(root, 'src/js/audio/grid.js')));

let failed = 0, total = 0;
const check = (name, ok, data) => { total++; if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${!ok ? ' ' + JSON.stringify(data) : ''}`); };
const hue = (s) => { const [r, g, b] = s.match(/\d+/g).map(Number); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn; if (!c) return 0; let h = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; h *= 60; return h < 0 ? h + 360 : h; };

const SR = 44100, BPM = 128, beat = 60 / BPM, SECS = 20;
function song(bassAmp) {
  const x = new Float32Array(SECS * SR);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR, ph = ((t / beat) % 1);
    // bajo entre bombos (sube tras el golpe, como con sidechain) y algo de medios/agudos
    x[i] = bassAmp * Math.sin(2 * Math.PI * 55 * t) * Math.min(1, ph * 6) + 0.04 * Math.sin(2 * Math.PI * 880 * t) + 0.02 * (Math.random() * 2 - 1);
  }
  for (let b = 0; b * beat < SECS - 0.3; b++) {
    const i0 = Math.round(b * beat * SR);
    for (let i = 0; i < SR * 0.12 && i0 + i < x.length; i++) { const tt = i / SR; x[i0 + i] += 0.8 * Math.sin(2 * Math.PI * (50 + 100 * Math.exp(-tt * 35)) * tt) * Math.exp(-tt * 22); }
  }
  return x;
}
for (const [name, amp] of [['bajo normal', 0.25], ['bajo gordo (como el de Fran)', 0.5]]) {
  const w = computeWaveform(song(amp), SR), wave = { data: w.data, rate: w.rate };
  const { kick, bass } = splitLows(wave), colors = colorize(wave);
  const at = (t) => Math.round(t * w.rate);
  const K = [], B = [], kh = [], bh = [];
  for (let b = 4; b < 36; b++) {
    const i = at(b * beat + 0.012), j = at(b * beat + beat * 0.6);
    K.push(kick[i]); B.push(kick[j] / Math.max(1, bass[j]));
    kh.push(hue(colors[i])); bh.push(hue(colors[j]));
  }
  const med = (v) => [...v].sort((a, c) => a - c)[v.length >> 1];
  const kOff = []; for (let b = 4; b < 36; b++) kOff.push(kick[at(b * beat + beat * 0.6)]);
  check(`${name}: la parte de bombo es golpe: en el beat ${med(K).toFixed(0)}, entre beats ${med(kOff).toFixed(0)} (≥ 4×)`, med(K) >= 4 * Math.max(1, med(kOff)), { K: med(K), off: med(kOff) });
  check(`${name}: entre golpes manda el bajo (bombo/bajo = ${med(B).toFixed(2)} ≤ 0,3)`, med(B) <= 0.3, { B: med(B) });
  const kH = med(kh), bH = med(bh);
  const dh = Math.min(Math.abs(kH - bH), 360 - Math.abs(kH - bH));
  check(`${name}: color del golpe rojo-naranja (${kH.toFixed(0)}°) y del bajo morado (${bH.toFixed(0)}°): a ${dh.toFixed(0)}° (≥ 90°)`, (kH <= 45 || kH >= 345) && bH >= 240 && bH <= 320 && dh >= 90, { kH, bH });
}
check('Paleta: bombo, bajo, medios y agudos con colores distintos', new Set(Object.values(WAVE_COLORS).map(c => c.join(','))).size === 4, WAVE_COLORS);

// tema real
const BASE = 'E:\\Musica\\Dance';
const file = path.join(BASE, 'Años 90\\90\'s Dance Hits\\chasis - happy people (makina90).mp3');
if (fs.existsSync(file)) {
  const { hasFfmpeg, decodeMono } = await import(pathToFileURL(path.join(root, 'tools/beat-medir.mjs')));
  if (hasFfmpeg()) {
    const x = decodeMono(file, SR), r = analyze(x, SR, {});
    const wave = { data: r.wave, rate: r.waveRate }, { kick } = splitLows(wave);
    const t = { bpm: r.bpm, firstBeat: r.firstBeat, grid: r.grid };
    let on = 0, off = 0, n = 0;
    for (let b = 200; b < 400; b++) { const tb = Grid.beatTime(t, b); on += kick[Math.round((tb + 0.01) * wave.rate)] || 0; off += kick[Math.round((tb + 0.55 * 60 / r.bpm) * wave.rate)] || 0; n++; }
    check(`Tema real (Happy People): la parte de bombo en los beats es mucho mayor que a medio beat (${(on / n).toFixed(0)} frente a ${(off / n).toFixed(0)})`, on / n >= 2 * Math.max(1, off / n), { on: on / n, off: off / n });
  }
}
console.log(`\n${total - failed}/${total} comprobaciones de la onda con bombo y bajo correctas`);
process.exit(failed ? 1 : 0);

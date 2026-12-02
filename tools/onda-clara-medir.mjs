// fran8 · ¿Se ven los golpes en la onda? Con el análisis real (analyze) de temas de trance de E:\Musica (leídos en su
// sitio con ffmpeg, sin copiarlos) se mide, en cada beat de la parte central del tema, la ALTURA DIBUJADA en el golpe
// (máximo de −15 a +35 ms del beat) frente a medio beat después (de 0,35 a 0,65 beats: donde suena el bajo de trance).
// - «Por bandas» (rc.12) y «Clásica»: la onda dibuja el nivel total (dato 0 de cada bloque).
// - «Clara»: la capa brillante de los golpes (clearLayers().punch).
// Contraste = mediana(golpe) / mediana(medio beat). Cuanto más alto, más «pico» se ve en cada beat.
// Uso: node tools/onda-clara-medir.mjs [--check]  (--check: sale con 1 si la onda clara no marca más que la de bandas)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis.window || {}; globalThis.document = globalThis.document || { getElementById: () => null, documentElement: { style: {} } };
const { analyze } = await import(pathToFileURL(path.join(root, 'src/js/analysis/analysis-core.js')));
const { clearLayers } = await import(pathToFileURL(path.join(root, 'src/js/ui/waveform.js')));
const Grid = await import(pathToFileURL(path.join(root, 'src/js/audio/grid.js')));
const { hasFfmpeg, decodeMono } = await import(pathToFileURL(path.join(root, 'tools/beat-medir.mjs')));

const BASE = 'E:\\Musica\\Dance\\Trance';
const ASOT = 'A State Of Trance (Classics The Full Unmixed Versions)-4CD-2006';
export const TRANCE = [
  ['Out of the blue', `${ASOT}\\CD1\\03 - system f - out of the blue.mp3`],
  ['Greece 2000', `${ASOT}\\CD4\\09 - three drives on a vinyl - greece 2000.mp3`],
  ['Silence', `${ASOT}\\CD1\\01 - delerium ft. sarah mclachlan - silence (tiestos in search of sunrise mix).mp3`],
  ['Human Touch', 'Armin van Buuren - A State Of Trance Top 20 - 2022, Vol. 1 (Selected by Armin van Buuren) (2022)\\01. Armin van Buuren - Human Touch (Club Mix).mp3']
];
const TRACKS = TRANCE;
const CHECK = process.argv.includes('--check');
if (!hasFfmpeg()) { console.log('Sin ffmpeg: no se puede medir'); process.exit(0); }
const med = (v) => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1] || 0; };
let failed = 0, n = 0;
const rows = [];
for (const [name, rel] of TRACKS) {
  const file = path.join(BASE, rel);
  if (!fs.existsSync(file)) { console.log(`(no está: ${name})`); continue; }
  const SR = 44100, x = decodeMono(file, SR), r = analyze(x, SR, {});
  const wave = { data: r.wave, rate: r.waveRate }, nb = r.wave.length / 4;
  const { punch } = clearLayers(wave);
  const t = { bpm: r.bpm, firstBeat: r.firstBeat, grid: r.grid };
  const bl = 60 / r.bpm, nBeats = Math.floor(Grid.beatAt(t, x.length / SR));
  const amp = (i) => r.wave[i * 4];
  const win = (arr, t0, t1) => { let m = 0; for (let i = Math.max(0, Math.floor(t0 * wave.rate)); i <= Math.min(nb - 1, Math.ceil(t1 * wave.rate)); i++) m = Math.max(m, arr(i)); return m; };
  // Sin depender de dónde cae el grid (en algún tema va desplazado): perfil del beat en 16 pasos (mediana, en la parte
  // central del tema, de la altura dibujada); el golpe es el paso más alto y se compara con lo más alto a ≥ 3/16 de él
  const contrast = (arr) => {
    const prof = [];
    for (let s = 0; s < 16; s++) {
      const v = [];
      for (let b = Math.floor(nBeats * 0.25); b < Math.floor(nBeats * 0.75); b++) { const tb = Grid.beatTime(t, b) + s / 16 * bl; v.push(win(arr, tb - bl / 32, tb + bl / 32)); }
      prof.push(med(v));
    }
    let pk = 0; for (let s = 1; s < 16; s++) if (prof[s] > prof[pk]) pk = s;
    let off = 0; for (let s = 0; s < 16; s++) { const dd = Math.min(Math.abs(s - pk), 16 - Math.abs(s - pk)); if (dd >= 3) off = Math.max(off, prof[s]); }
    return { on: prof[pk], off, c: prof[pk] / Math.max(1, off) };
  };
  const F = contrast(amp), C = contrast(i => punch[i]);
  rows.push({ name, F, C });
  console.log(`${name} (${r.bpm.toFixed(2)} BPM) · nivel total (Por bandas / Clásica): golpe ${F.on} · resto del beat ${F.off} → ${F.c.toFixed(2)}× · Clara (golpes): ${C.on} · ${C.off} → ${C.c.toFixed(2)}×`);
  n++;
  if (CHECK && !(C.c >= 1.6 * F.c && C.c >= 1.8)) { failed++; console.log(`✗ ${name}: la onda clara no marca bastante los golpes`); }
}
if (CHECK) { console.log(n ? (failed ? `\n${failed} tema(s) sin golpes claros` : `\n✓ ${n} temas de trance: los golpes se marcan en la onda clara`) : 'Sin temas de trance en E:\\Musica: nada que medir'); process.exitCode = failed ? 1 : 0; }

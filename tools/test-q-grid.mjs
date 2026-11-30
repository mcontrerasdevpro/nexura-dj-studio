// fran7 · Q con el grid desplazado. Con el deck real (Deck.cueTime) y el detector de golpes (audio/attack.js):
// 1. Sintético: bombos cada beat con bajo y charles; grid bien y desplazado ±40, ±60 y ±100 ms. Con Q el cue va al
//    ataque del bombo (±3 ms) y no a la línea; sin bombo (pad), a la línea; con Mayús, libre.
// 2. gridOffset: con el grid desplazado avisa con los ms buenos (±3 ms); con el grid bien, no avisa.
// 3. Temas reales (si existe E:\Musica\Dance y ffmpeg): con el grid del análisis no hay falsas alarmas; con el
//    grid movido 40 ms, avisa de ~40 ms.
// Uso: node tools/test-q-grid.mjs [--sin-reales]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { SR, makeApp, track, reset, monoBuffer } = await import(pathToFileURL(path.join(root, 'tools/sync-sim.mjs')));
const { findKickAttack, findAttack, gridOffset, gridOffsetBad } = await import(pathToFileURL(path.join(root, 'src/js/audio/attack.js')));
const Grid = await import(pathToFileURL(path.join(root, 'src/js/audio/grid.js')));

let failed = 0, total = 0;
const check = (name, ok, data) => { total++; if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${!ok ? ' ' + JSON.stringify(data) : ''}`); };

// pista sintética: bombo (ataque en kickAt(b)), bajo continuo entre bombos y charles en el contratiempo
const BPM = 128, FB = 0.2, SECS = 40, beat = 60 / BPM;
const kickAt = (b) => FB + b * beat;
function synth({ noKick = false } = {}) {
  const x = new Float32Array(SECS * SR);
  for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = 0.12 * Math.sin(2 * Math.PI * 55 * t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * t / beat)) + 0.05 * Math.sin(2 * Math.PI * 440 * t); }
  for (let b = 0; kickAt(b) < SECS - 0.5; b++) {
    const i0 = Math.round(kickAt(b) * SR);
    if (!noKick) for (let i = 0; i < SR * 0.18 && i0 + i < x.length; i++) { const tt = i / SR; x[i0 + i] += 0.7 * Math.sin(2 * Math.PI * (48 + 110 * Math.exp(-tt * 35)) * tt) * Math.exp(-tt * 12); }
    // charles en el contratiempo (agudo, corto)
    const h0 = Math.round((kickAt(b) + beat / 2) * SR);
    for (let i = 0; i < SR * 0.03 && h0 + i < x.length; i++) x[h0 + i] += 0.25 * (Math.random() * 2 - 1) * Math.exp(-i / SR * 120);
  }
  return x;
}
const X = synth(), PAD = synth({ noKick: true });

function deckWith(x, shiftMs) {
  reset();
  const app = makeApp({ quantize: true });
  const buf = monoBuffer(x);
  app.kickNear = (d, t, win) => findKickAttack([x], SR, t, win);
  app.attackNear = (d, t, win) => findAttack([x], SR, t, win);
  const [A] = app.decks;
  const t = track(app, 'Q', BPM, FB + shiftMs / 1000, null, SECS);
  A.load(t, buf);
  return A;
}

for (const sh of [0, 40, -40, 60, -60, 100, -100]) {
  const A = deckWith(X, sh);
  // el DJ pone el cue cerca del beat 33 (pulsa un poco antes o después de la línea)
  const errs = [-0.05, 0.03, 0.08].map(dt => A.cueTime(A.beatTime(33) + dt) - kickAt(33));
  const worst = Math.max(...errs.map(Math.abs)) * 1000;
  check(`Grid ${sh >= 0 ? '+' : ''}${sh} ms, Q: el cue va al ataque del bombo (peor ${worst.toFixed(1)} ms; antes, ${Math.abs(sh) > 30 ? 'a la línea: ' + Math.abs(sh) + ' ms' : 'bien'})`, worst <= 3, errs);
  const fr = A.cueTime(A.beatTime(33) + 0.031, true) - (A.beatTime(33) + 0.031);
  if (sh === 60) check('Con Mayús (libre): el cue va justo donde se pulsa', Math.abs(fr) < 1e-9, fr);
}
{
  const A = deckWith(PAD, 60);
  const r = A.cueTime(A.beatTime(20) + 0.02) - A.beatTime(20);
  check(`Sin bombo (pad sostenido), grid +60 ms: el cue va a la línea (${(r * 1000).toFixed(1)} ms)`, Math.abs(r) < 0.002, r);
}
// gridOffset sintético
for (const sh of [0, 12, 18, 40, -40, 80, -100]) {
  const g = { bpm: BPM, firstBeat: FB + sh / 1000 };
  const beats = []; for (let i = 0; i < 32; i++) beats.push(Grid.beatTime(g, 6 + i * 2));
  const r = gridOffset([X], SR, beats, beat);
  const warn = gridOffsetBad(r);
  if (Math.abs(sh) > 20) check(`gridOffset, grid ${sh} ms: avisa de ${r && -r.ms} ms (±3)`, warn && Math.abs(-r.ms - sh) <= 3, r);
  else check(`gridOffset, grid ${sh} ms: no avisa`, !warn, r);
}

// ---------------------------------------------------------------- temas reales
const BASE = 'E:\\Musica\\Dance';
if (!process.argv.includes('--sin-reales') && fs.existsSync(BASE)) {
  const { hasFfmpeg, decodeMono } = await import(pathToFileURL(path.join(root, 'tools/beat-medir.mjs')));
  if (hasFfmpeg()) {
    const { TRACKS } = await import(pathToFileURL(path.join(root, 'tools/downbeat-temas.mjs')));
    const { analyze } = await import(pathToFileURL(path.join(root, 'src/js/analysis/analysis-core.js')));
    let alarms = 0, found = 0, n = 0, m = 0;
    for (const tr of TRACKS) {
      const file = path.join(BASE, tr.p); if (!fs.existsSync(file)) continue;
      const x = decodeMono(file, 44100), dur = x.length / 44100;
      const r = analyze(x, 44100, {}); if (!r.bpm) continue;
      const t = { bpm: r.bpm, firstBeat: r.firstBeat, grid: null };
      if (r.grid && r.grid.length > 1) Object.assign(t, Grid.gridUpdate(r.grid, dur));
      const pick = (tt) => { const n0 = Math.ceil(Grid.beatAt(tt, dur * 0.1)), n1 = Math.floor(Grid.beatAt(tt, dur * 0.9)); const b = []; for (let i = 0; i < 32; i++) b.push(Grid.beatTime(tt, Math.round(n0 + (n1 - n0) * (i + 0.5) / 32))); return b; };
      const bl = 60 / r.bpm;
      const g0 = gridOffset([x], 44100, pick(t), bl);
      const shifted = t.grid ? { ...t, grid: t.grid.map(m => ({ t: m.t + 0.04, bpm: m.bpm })) } : { ...t, firstBeat: t.firstBeat + 0.04 };
      const g1 = gridOffset([x], 44100, pick(shifted), bl);
      const w0 = gridOffsetBad(g0);
      const w1 = gridOffsetBad(g1);
      // medibles: temas con bombo claro y regular (con el grid bien, los golpes caen a la misma distancia)
      const measurable = g0 && g0.spread <= 18 && g0.agree >= 0.5;
      n++; if (w0) alarms++;
      if (measurable) { m++; if (w1 && Math.abs(g1.ms - g0.ms + 40) <= 6) found++; }
      const fmt = (g) => (g ? `${g.ms} ms (disp. ${g.spread}, ${Math.round(g.agree * 100)} %)` : 'sin bombo claro');
      console.log(`  ${path.basename(tr.p).slice(0, 44).padEnd(44)} grid del análisis: ${fmt(g0)}${w0 ? ' ⚠ AVISA' : ''} · movido +40 ms: ${fmt(g1)}${w1 ? ' → avisa' : ''}`);
    }
    check(`Temas reales con el grid del análisis: ninguna falsa alarma (${alarms} de ${n})`, alarms === 0, alarms);
    check(`Temas reales medibles con el grid movido 40 ms: avisa de 40 ±6 ms más (${found} de ${m}; ${n - m} sin bombo regular)`, m > 0 && found >= Math.ceil(m * 0.8), found);
  }
}

console.log(`\n${total - failed}/${total} comprobaciones de Q con el grid desplazado correctas`);
process.exit(failed ? 1 : 0);

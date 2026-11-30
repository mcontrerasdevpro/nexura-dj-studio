// fran7 · Mezclar a compás con SYNC, medido en el AUDIO DE SALIDA con temas reales (E:\Musica\Dance, leídos en su
// sitio con ffmpeg; no se copian). Reproduce lo que hace Fran: el tema A (maestro) suena; el tema B está parado en
// un cue (un «1» de su grid), con SYNC puesto, y el DJ le da a play cuando le parece (aquí, con A en el tiempo 2,4
// de su compás: tarde para el «1»). Con el deck, el SYNC y el worklet reales (tools/sync-sim.mjs) se simulan 200 s
// y, en la salida de cada deck, se buscan los bombos (tools/beat-medir.mjs). Para cada bombo de B se mira en qué
// tiempo de SU compás cae (1-4, por su grid) y en qué tiempo del compás de A suena en ese momento.
// Criterio: a los 0,5, 1,5 y 3 min los «1» de B caen en los «1» de A (≥ 90 % de sus bombos del 1) y la
// desviación de los bombos en la salida es < 10 ms.
// «antes» = análisis de rc.11 (--core) y «Sync: alinear beat» (lo que hacía rc.11); «ahora» = el de este árbol con
// «alinear compás». El «1» de cada tema es el de su grid: que sea el 1 musical lo mide tools/downbeat-medir.mjs.
// Uso: node tools/sync-compas-medir.mjs [--core ruta/analysis-core.js] [--modo beat|bar] [--json salida.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { hasFfmpeg, decodeMono, bassEnvelope, kickOnsets, outputDeviation } from './beat-medir.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'E:\\Musica\\Dance';
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
if (!fs.existsSync(BASE)) { console.log(`⚠ No existe ${BASE}: medición saltada`); process.exit(0); }
if (!hasFfmpeg()) { console.log('⚠ ffmpeg no está en el PATH: medición saltada'); process.exit(0); }

const { SR, makeApp, track, simulate, reset, monoBuffer, procs } = await import(pathToFileURL(path.join(root, 'tools/sync-sim.mjs')));
const corePath = arg('--core') ? path.resolve(arg('--core')) : path.join(root, 'src/js/analysis/analysis-core.js');
const { analyze } = await import(pathToFileURL(corePath));
const Grid = await import(pathToFileURL(path.join(root, 'src/js/audio/grid.js')));
const MODE = arg('--modo') || 'bar';

const PAIRS = [
  { a: 'Trance\\A State Of Trance (Classics The Full Unmixed Versions)-4CD-2006\\CD4\\09 - three drives on a vinyl - greece 2000.mp3', b: 'Años 90\\90\'s Progressive, Techno E Trance\\Emmanuel Top - Acid Phase (Original club mix).mp3' },
  { a: 'Trance\\A State Of Trance (Classics The Full Unmixed Versions)-4CD-2006\\CD1\\03 - system f - out of the blue.mp3', b: 'Años 90\\90\'s Dance Hits\\chasis - happy people (makina90).mp3' },
  // Land of freedom dura 3:26: va de B (desde su compás del segundo 12) con el maestro largo (Passion, 8:48)
  { a: 'Años 90\\90\'s Dance Hits\\Amen - Passion.mp3', b: 'Recopilatorios 90\\MAQUINA TOTAL\\Máquina Total 15 (2004)\\Cd2\\01.Bluestorm - Land of freedom.mp3', kl: true, cue: 12 }
];
const START_A = 40, CUE_B = 60, SECS = 200;
const nm = (p) => path.basename(p).replace(/\.[^.]+$/, '');
const cache = new Map();
function load(p) {
  if (cache.has(p)) return cache.get(p);
  const x = decodeMono(path.join(BASE, p), SR), dur = x.length / SR;
  const r = analyze(x, SR, {});
  const t = { bpm: r.bpm, firstBeat: r.firstBeat, grid: null };
  if (r.grid && r.grid.length > 1) Object.assign(t, Grid.gridUpdate(r.grid, dur));
  const v = { x, t }; cache.set(p, v); return v;
}
// posición que SE OYE (s de pista) de un worklet (con el retardo del key lock)
function audible(p) {
  const ps = p.ps, m = p.psMix;
  const d = ps.x >= 0 ? ps.d + (ps.d2 - ps.d) * (0.5 - 0.5 * Math.cos(Math.PI * ps.x / ps.X)) : ps.d;
  return (p.pos - m * d * p.cur * p.ratio) / SR;
}

const rows = [];
for (const pr of PAIRS) {
  if (!fs.existsSync(path.join(BASE, pr.a)) || !fs.existsSync(path.join(BASE, pr.b))) { console.log(`⚠ falta ${nm(pr.a)} o ${nm(pr.b)}`); continue; }
  const A0 = load(pr.a), B0 = load(pr.b);
  reset();
  const app = makeApp({ syncAlign: MODE });
  const [A, B] = app.decks;
  const tA = track(app, 'A', A0.t.bpm, A0.t.firstBeat, A0.t.grid, A0.x.length / SR);
  const tB = track(app, 'B', B0.t.bpm, B0.t.firstBeat, B0.t.grid, B0.x.length / SR);
  A.load(tA, monoBuffer(A0.x)); B.load(tB, monoBuffer(B0.x));
  if (pr.kl) B.toggleKeylock();
  A.seek(START_A);
  const cueB = Grid.beatTime(tB, Math.round(Grid.beatAt(tB, pr.cue ?? CUE_B) / 4) * 4); // un «1» del grid de B
  B.seek(cueB);
  // play de B con A en el tiempo 2,4 de su compás (entre 4 y 7 s)
  let tau = 4; for (; tau < 8; tau += 0.001) { const b = Grid.beatAt(tA, START_A + tau); if (Math.abs((((b % 4) + 4) % 4) - 2.4) < 0.01) break; }
  const posA = new Float32Array(Math.ceil(SECS * SR / 128) + 2), posB = new Float32Array(posA.length);
  let qi = 0;
  const out = simulate(app, SECS, [
    { t: 0, fn: () => A.play() },
    { t: 1, fn: () => B.setSync(true) },
    { t: tau, fn: () => B.play() }
  ], () => { posA[qi] = audible(procs[0].proc); posB[qi] = audible(procs[1].proc); qi++; }, {});
  const at = (arr, s) => { const q = s * SR / 128 - 1; const i = Math.max(0, Math.min(qi - 2, Math.floor(q))); const f = q - i; return arr[i] + (arr[i + 1] - arr[i]) * Math.max(0, Math.min(1, f)); };
  const envA = bassEnvelope(out[0], SR), envB = bassEnvelope(out[1], SR);
  const kB = kickOnsets(envB);
  // ±10 s alrededor de T; si es un break (sin bombos en alguno de los dos), ±25 s
  const measure = (T, W = 10) => {
    const r0 = measure1(T, W);
    return r0.dev == null && W < 25 ? { ...measure1(T, 25), wide: true } : r0;
  };
  const measure1 = (T, W) => {
    const lo = tau + T - W, hi = tau + T + W;
    let ones = 0, onesOk = 0;
    for (const k of kB) {
      if (k < lo || k > hi) continue;
      const bB = Grid.beatAt(tB, at(posB, k)), bA = Grid.beatAt(tA, at(posA, k));
      if (Math.abs(bB - Math.round(bB)) > 0.15) continue; // no es un bombo del grid (un golpe suelto)
      const barB = ((Math.round(bB) % 4) + 4) % 4, barA = ((Math.round(bA) % 4) + 4) % 4;
      if (barB === 0) { ones++; if (barA === 0) onesOk++; }
    }
    // desviación de los bombos en la salida (zonas de 16 beats con el reloj del maestro)
    const clock = (b) => Grid.beatTime(tA, b) - START_A;
    const dev = outputDeviation(envA, envB, clock, Math.round(Grid.beatAt(tA, START_A + lo)), Math.round(Grid.beatAt(tA, START_A + hi)), 60 / A0.t.bpm).median;
    // en qué tiempo del compás de A cae el «1» de B (moda)
    return { ones, onesOk, pct: ones ? Math.round(100 * onesOk / ones) : null, dev };
  };
  const r = { a: nm(pr.a), b: nm(pr.b), bpmA: A0.t.bpm, bpmB: B0.t.bpm, keylock: !!pr.kl, mode: MODE, tau: +tau.toFixed(3), m05: measure(30), m15: measure(90), m3: measure(180) };
  // dónde quedó el «1» de B respecto al compás de A justo después del play
  const k0 = tau + 2;
  const dd = ((Grid.beatAt(tA, at(posA, k0)) - Grid.beatAt(tB, at(posB, k0)) * (B.syncMult || 1)) % 4 + 4) % 4;
  r.unoDeBEnA = +(dd > 2 ? dd - 4 : dd).toFixed(2); // beats entre el «1» de B y el «1» de A (±2)
  rows.push(r);
  const f = (m) => `${m.pct == null ? '—' : m.pct + ' %'} de los «1» de B en el «1» de A · ${m.dev == null ? '—' : m.dev + ' ms'}`;
  console.log(`  ${r.b.slice(0, 34)} (${r.bpmB}) → ${r.a.slice(0, 34)} (${r.bpmA})${r.keylock ? ', key lock' : ''} [${MODE}]: desfase de compás ${r.unoDeBEnA} beats\n     0,5 min: ${f(r.m05)}\n     1,5 min: ${f(r.m15)}\n     3 min:   ${f(r.m3)}`);
}
const ok = rows.every(r => [r.m05, r.m15, r.m3].every(m => m.pct != null && m.pct >= 90 && m.dev != null && Math.abs(m.dev) < 10));
console.log(`\n${ok ? '✓' : '✗'} SYNC a compás con temas reales (${MODE}): los «1» coinciden y desviación < 10 ms en ${rows.length} pares`);
const json = arg('--json');
if (json) fs.writeFileSync(json, JSON.stringify({ core: path.relative(root, corePath), mode: MODE, rows }, null, 1));
process.exit(ok ? 0 : 1);

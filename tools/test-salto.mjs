// fran7 · Chasquido al saltar: con el deck y el worklet reales (tools/sync-sim.mjs) se reproduce una pista y se
// salta (hot cue, beat jump, cue, vuelta de un loop, fin del slip, realinear la fase del SYNC) y se mide en el
// audio de salida la discontinuidad en el salto: el mayor cambio entre dos muestras seguidas en ±3 ms del salto,
// dividido por el mayor de la señal normal (percentil 99,9 lejos de los saltos). Un corte en seco da 20-100 veces
// más; con el micro-fundido debe quedar como la propia señal (≤ 2).
// Uso: node tools/test-salto.mjs [--verbose]   ·   NEXURA_WORKLET=ruta para medir otro worklet (antes)
import { SR, makeApp, track, simulate, reset, monoBuffer } from './sync-sim.mjs';

const VERBOSE = process.argv.includes('--verbose');
let failed = 0, total = 0;
const check = (name, ok, data) => { total++; if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${!ok || VERBOSE ? ' ' + JSON.stringify(data) : ''}`); };

// pista: 110 Hz + 330 Hz + 1,1 kHz (suave, sin golpes: así cualquier salto en seco se ve como un pico)
const SECS = 40, BPM = 120;
const sig = new Float32Array(SECS * SR);
for (let i = 0; i < sig.length; i++) { const t = i / SR; sig[i] = 0.3 * Math.sin(2 * Math.PI * 110 * t) + 0.15 * Math.sin(2 * Math.PI * 330 * t + 1) + 0.05 * Math.sin(2 * Math.PI * 1100 * t + 2); }

function run(name, events, seconds = 6, settings = {}) {
  reset();
  const app = makeApp({ quantize: false, ...settings });
  const [A] = app.decks;
  const tA = track(app, 'A', BPM, 0, null, SECS);
  A.load(tA, monoBuffer(sig));
  const marks = [];
  const evs = [{ t: 0.05, fn: () => A.play() }, ...events.map(e => ({ t: e.t, fn: () => { marks.push(e.t); e.fn(A, app); } }))];
  const out = simulate(app, seconds, evs, null, {})[0];
  // salto real: el instante en que la salida cambia de posición. Se busca el mayor |Δ| en [t, t + 30 ms]
  const d = (i) => Math.abs(out[i] - out[i - 1]);
  const near = new Uint8Array(out.length);
  const res = marks.map(t => {
    const i0 = Math.round(t * SR), i1 = Math.min(out.length - 1, i0 + Math.round(0.03 * SR));
    let mx = 0; for (let i = i0 + 1; i < i1; i++) { mx = Math.max(mx, d(i)); near[i] = 1; }
    return mx;
  });
  // vuelta de loop: todo el tramo del loop cuenta como «cerca»
  const base = []; for (let i = Math.round(0.3 * SR); i < out.length; i++) if (!near[i]) base.push(d(i));
  base.sort((a, b) => a - b);
  const ref = base[Math.floor(base.length * 0.999)] || 1e-9;
  return { name, ratios: res.map(v => +(v / ref).toFixed(2)), ref: +ref.toFixed(4), out };
}

// discontinuidad de toda una salida con loops: mayor |Δ| / p99,9 de la señal original
function loopRatio(out) {
  let mx = 0; for (let i = Math.round(0.5 * SR); i < out.length; i++) mx = Math.max(mx, Math.abs(out[i] - out[i - 1]));
  const b = []; for (let i = 1; i < sig.length; i += 3) b.push(Math.abs(sig[i] - sig[i - 1]));
  b.sort((a, c) => a - c);
  return +(mx / b[Math.floor(b.length * 0.999)]).toFixed(2);
}

const LIM = 2;
const results = [];
// 1. hot cue sonando (a un punto con otra fase de la onda)
{
  // varios destinos: alguno cae, por casualidad, donde la onda vale casi lo mismo (sin salto visible)
  const T = [12.35, 20.0041, 7.1234, 25.5517, 31.0021];
  const r = run('hot cue', T.map((x, i) => ({ t: 1.0 + i * 0.8, fn: (A) => { A.track.cues[i] = { t: x, color: '#fff', name: '' }; A.hotcue(i); } })), 5.5);
  results.push(r); check(`Hot cue sonando: discontinuidad en el salto ${r.ratios.join(' · ')} × la señal (≤ ${LIM})`, r.ratios.every(v => v <= LIM), r.ratios);
}
// 2. beat jump ±
{
  const r = run('beat jump', [4.37, -1.13, 8.71, -2.29].map((b, i) => ({ t: 1.0 + i * 0.9, fn: (A) => A.beatJump(b) })));
  results.push(r); check(`Beat jump: ${r.ratios.join(' · ')} × (≤ ${LIM})`, r.ratios.every(v => v <= LIM), r.ratios);
}
// 3. botón CUE sonando (vuelve al cue y para)
{
  const r = run('cue', [{ t: 1.0, fn: (A) => { A.cuePoint = 7.7791; A.cueDown(); } }, { t: 1.5, fn: (A) => A.play() }, { t: 2.3, fn: (A) => { A.cuePoint = 3.1113; A.cueDown(); } }]);
  results.push(r); check(`CUE sonando (vuelve y para): ${r.ratios.join(' · ')} × (≤ ${LIM})`, r.ratios.every(v => v <= LIM), r.ratios);
}
// 4. salto con la cuantización puesta (mantiene la fase del beat)
{
  const r = run('hot cue con Q', [15.1, 9.0, 22.3].map((x, i) => ({ t: 1.03 + i * 0.7, fn: (A) => { A.track.cues[i] = { t: x, color: '#fff', name: '' }; A.hotcue(i); } })), 3.5, { quantize: true });
  results.push(r); check(`Hot cue con Q: ${r.ratios.join(' · ')} × (≤ ${LIM})`, r.ratios.every(v => v <= LIM), r.ratios);
}
// 5. loop de 1 beat (0,5 s) y roll de 1/8 sonando: la vuelta del loop
{
  reset();
  const app = makeApp({ quantize: false });
  const [A] = app.decks; const tA = track(app, 'A', BPM, 0.0123, null, SECS); A.load(tA, monoBuffer(sig));
  const out = simulate(app, 4, [{ t: 0.05, fn: () => A.play() }, { t: 0.5, fn: () => A.setLoop(1.0137, 1.5137 + 0.0071, true) }], null, {})[0];
  const v = loopRatio(out);
  check(`Loop de 1 beat sonando: la vuelta del loop ${v} × la señal (≤ ${LIM})`, v <= LIM, v);
  results.push({ name: 'loop', ratios: [v] });
}
{
  reset();
  const app = makeApp({ quantize: false });
  const [A] = app.decks; const tA = track(app, 'A', BPM, 0.0123, null, SECS); A.load(tA, monoBuffer(sig));
  const out = simulate(app, 3, [{ t: 0.05, fn: () => A.play() }, { t: 0.8, fn: () => A.rollStart(1 / 8) }, { t: 2.0, fn: () => A.rollEnd(1 / 8) }], null, {})[0];
  const v = loopRatio(out);
  check(`Roll de 1/8 (62 ms) y vuelta del slip: ${v} × (≤ ${LIM})`, v <= LIM, v);
  results.push({ name: 'roll', ratios: [v] });
}
const worst = Math.max(...results.flatMap(r => r.ratios));
console.log(`\nPeor discontinuidad en un salto: ${worst} × la señal normal`);
console.log(`${total - failed}/${total} comprobaciones del salto sin chasquido correctas`);
process.exit(failed ? 1 : 0);

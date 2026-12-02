// fran7 · La onda con retraso. Con el deck y el worklet reales (tools/sync-sim.mjs) y un AudioContext simulado con la
// latencia de cada ajuste de rc.10 (Baja / Equilibrada / Segura: baseLatency + outputLatency), se compara en cada
// frame de la interfaz la posición que dibuja la onda con la del audio que SALE POR EL ALTAVOZ cuando ese fotograma
// se ve (un refresco después de dibujarlo): lo que el worklet procesó baseLatency + outputLatency antes, con el
// retardo del key lock incluido.
// Antes la onda dibujaba `time` (lo recién procesado): iba por delante del sonido toda la latencia. Ahora dibuja
// `visualTime`: error < 3 ms. También: el ajuste manual «Desfase de la onda (ms)» mueve el dibujo lo que dice.
// Uso: node tools/test-onda-latencia.mjs [--verbose]
import { SR, makeApp, track, simulate, reset, monoBuffer, procs, now } from './sync-sim.mjs';
import { DISPLAY_LAG } from '../src/js/audio/deck.js';

const VERBOSE = process.argv.includes('--verbose');
let failed = 0, total = 0;
const check = (name, ok, data) => { total++; if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${!ok || VERBOSE ? ' ' + JSON.stringify(data) : ''}`); };

const SECS = 30;
const sig = new Float32Array(SECS * SR);
for (let i = 0; i < sig.length; i++) sig[i] = 0.2 * Math.sin(2 * Math.PI * 110 * i / SR) + 0.1 * Math.sin(2 * Math.PI * 440 * i / SR);
function audible(p) {
  const ps = p.ps, m = p.psMix;
  const d = ps.x >= 0 ? ps.d + (ps.d2 - ps.d) * (0.5 - 0.5 * Math.cos(Math.PI * ps.x / ps.X)) : ps.d;
  return (p.pos - m * d * p.cur * p.ratio) / SR;
}
// latencias como las mide Chromium en Windows con cada ajuste (base = búfer del contexto, salida = dispositivo)
const LAT = { 'Baja': { base: 0.0107, out: 0.0107 }, 'Equilibrada': { base: 0.0213, out: 0.0107 }, 'Segura': { base: 0.0427, out: 0.0213 } };

function run(lat, { keylock = false, tempo = 1.04, offsetMs = 0 } = {}) {
  reset();
  const app = makeApp({ waveOffsetMs: offsetMs });
  app.engine.ctx.baseLatency = lat.base; app.engine.ctx.outputLatency = lat.out;
  const [A] = app.decks;
  A.load(track(app, 'A', 120, 0, null, SECS), monoBuffer(sig));
  if (keylock) A.toggleKeylock();
  A.setTempo(tempo);
  const t0 = now();
  const hist = []; // [ms desde t0, posición que se oye en el worklet]
  const frames = [];
  const orig = A.frame.bind(A);
  A.frame = () => { orig(); if (A.playing) frames.push({ at: now() - t0, vis: A.visualTime, raw: A.time }); };
  simulate(app, 12, [{ t: 0, fn: () => A.play() }], (s) => hist.push([s * 1000, audible(procs[0].proc)]));
  const L = (lat.base + lat.out) * 1000;
  // posición que sale por el altavoz en el instante τ (ms): la que se procesó en τ − L
  const speaker = (tau) => {
    const x = tau - L; let i = 0;
    while (i + 1 < hist.length && hist[i + 1][0] < x) i++;
    const [a, pa] = hist[i], [b, pb] = hist[Math.min(hist.length - 1, i + 1)];
    return pa + (pb - pa) * (b > a ? (x - a) / (b - a) : 0);
  };
  const errV = [], errR = [];
  for (const f of frames) { if (f.at < 2000) continue; const sp = speaker(f.at + DISPLAY_LAG * 1000); errV.push((f.vis - sp) * 1000 / tempo); errR.push((f.raw - sp) * 1000 / tempo); }
  const med = (v) => { const s = [...v].sort((x, y) => x - y); return s[s.length >> 1]; };
  const p95 = (v) => { const s = v.map(Math.abs).sort((x, y) => x - y); return s[Math.floor(s.length * 0.95)]; };
  return { L: +L.toFixed(1), ahora: { media: +med(errV).toFixed(1), p95: +p95(errV).toFixed(1) }, antes: { media: +med(errR).toFixed(1), p95: +p95(errR).toFixed(1) } };
}

for (const [name, lat] of Object.entries(LAT)) {
  for (const kl of [false, true]) {
    const r = run(lat, { keylock: kl });
    check(`Latencia ${name} (${r.L} ms)${kl ? ' con key lock' : ''}: la onda dibuja lo que suena (error ${r.ahora.media} ms, p95 ${r.ahora.p95}; antes ${r.antes.media} ms por delante)`, Math.abs(r.ahora.media) < 3 && r.ahora.p95 < 6, r);
  }
}
{
  const a = run(LAT.Equilibrada), b = run(LAT.Equilibrada, { offsetMs: 25 });
  const d = a.ahora.media - b.ahora.media;
  check(`«Desfase de la onda» +25 ms: la onda se dibuja 25 ms más tarde (${d.toFixed(1)} ms)`, Math.abs(d - 25) < 2, { a, b });
}
// fran8 · la latencia de Fran («Segura» en su equipo: 132 ms = base 50 + salida 82) y el desfase en 0, +100, −100,
// +500 y −500 (y 800, que se recorta a 500): la posición dibujada se desplaza exactamente eso
const FRAN = { base: 0.050, out: 0.082 };
{
  const base = run(FRAN);
  check(`Latencia de Fran (${base.L} ms): la onda dibuja lo que suena (error ${base.ahora.media} ms)`, Math.abs(base.ahora.media) < 3, base);
  for (const off of [100, -100, 500, -500, 800]) {
    const r = run(FRAN, { offsetMs: off });
    const want = Math.max(-500, Math.min(500, off));
    const d = base.ahora.media - r.ahora.media;
    check(`Fran, desfase ${off > 0 ? '+' : ''}${off} ms → la onda se dibuja ${d.toFixed(1)} ms ${d >= 0 ? 'más tarde' : 'antes'} (esperado ${want})`, Math.abs(d - want) < 2, { base: base.ahora, r: r.ahora });
  }
}
// fran8 · al pausar, la onda NO salta: sigue lo que aún sale por la tarjeta y se para donde se para el sonido. Antes
// (rc.12) saltaba de golpe toda la latencia (+ el desfase) hacia delante. Y el ajuste se aplica al momento (sin reiniciar)
{
  for (const off of [0, -500]) {
    reset();
    const app = makeApp({ waveOffsetMs: off });
    app.engine.ctx.baseLatency = FRAN.base; app.engine.ctx.outputLatency = FRAN.out;
    const [A] = app.decks;
    A.load(track(app, 'A', 120, 0, null, SECS), monoBuffer(sig));
    const t0 = now(), fr = [];
    const orig = A.frame.bind(A);
    A.frame = () => { orig(); fr.push({ at: now() - t0, vis: A.visualTime, playing: A.playing }); };
    simulate(app, 6, [{ t: 0, fn: () => A.play() }, { t: 4, fn: () => A.pause() }]);
    let maxStep = 0;
    for (let i = 1; i < fr.length; i++) if (fr[i].at > 3800 && fr[i].at < 4600) maxStep = Math.max(maxStep, Math.abs(fr[i].vis - fr[i - 1].vis) * 1000);
    const end = fr[fr.length - 1].vis, procEnd = procs[0].proc.pos / SR;
    // a velocidad normal, un fotograma (16,7 ms) mueve la onda ~17 ms: un salto es mucho más. Con −500 la onda iba
    // 368 ms por delante de lo procesado y tiene que volver: en 250 ms (≈ 25 ms por fotograma), no de golpe
    check(`Pausar con desfase ${off} ms: la onda no salta (paso máximo ${maxStep.toFixed(1)} ms por fotograma) y se para donde se para el sonido (${((end - procEnd) * 1000).toFixed(1)} ms)`,
      maxStep < (off < 0 ? 30 : 25) && Math.abs(end - procEnd) < 0.005, { maxStep, end, procEnd });
  }
  // el ajuste se lee en cada fotograma: cambiarlo con la música sonando mueve la onda al momento
  reset();
  const app = makeApp({ waveOffsetMs: 0 });
  app.engine.ctx.baseLatency = FRAN.base; app.engine.ctx.outputLatency = FRAN.out;
  const [A] = app.decks;
  A.load(track(app, 'A', 120, 0, null, SECS), monoBuffer(sig));
  let v0 = null, v1 = null;
  simulate(app, 4, [{ t: 0, fn: () => A.play() }, { t: 3, fn: () => { v0 = A.visualTime - A.time; app.settings.waveOffsetMs = 100; v1 = A.visualTime - A.time; } }]);
  check(`Cambiar el desfase sonando se aplica al momento (${((v0 - v1) * 1000).toFixed(1)} ms con +100)`, Math.abs((v0 - v1) * 1000 - 100) < 2, { v0, v1 });
}
console.log(`\n${total - failed}/${total} comprobaciones de la onda sin retraso correctas`);
process.exit(failed ? 1 : 0);

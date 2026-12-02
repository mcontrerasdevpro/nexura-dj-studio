// fran8 · Ajuste fino a mano en la onda («como sujetar un vinilo»). Código real: `Deck` (deck.js), el gesto de la
// onda (ui/jog-gesture.js) y el reproductor del AudioWorklet (deck-processor.js, en un contexto vm), a 48 kHz por
// quanta de 128 muestras. Dos decks con la misma pista: uno recibe el gesto y el otro no; el desplazamiento es la
// diferencia de posición al final (en ms de pista).
// Lo que se comprueba:
// - arrastrar mueve la reproducción EXACTAMENTE lo que representa cada píxel con el zoom (sonando y parado);
// - un clic (o un arrastre dentro de la zona muerta de 3 px) no mueve nada;
// - sonando, sujetar la onda sin mover el ratón NO para la pista (antes, modo vinilo: se paraba y se perdía el compás);
// - al arrastrar se oye (sonando y parado: hay señal en la salida mientras se mueve);
// - al soltar sonando sigue desde ahí; parado se queda donde se ha dejado.
// Uso: node tools/test-onda-mano.mjs [--tabla]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SR = 48000, Q = 128, BPM = 125, BEAT_MS = 60000 / BPM;
const TABLE_ONLY = process.argv.includes('--tabla');

let nowMs = 0;
globalThis.performance = { now: () => nowMs };
globalThis.window = {};
globalThis.document = { getElementById: () => null };
const tasks = [];
const later = (ms, fn) => tasks.push({ at: nowMs + ms, fn });

const workletSrc = fs.readFileSync(path.join(root, 'src/js/audio/worklets/deck-processor.js'), 'utf8');
const procs = [];
globalThis.AudioWorkletNode = class {
  constructor() {
    let Cls = null;
    const port = { onmessage: null, postMessage: null };
    const ctx = {
      sampleRate: SR, currentFrame: 0, Math, Float32Array, Int8Array, Int16Array,
      AudioWorkletProcessor: class { constructor() { this.port = port; } },
      registerProcessor: (_n, C) => { Cls = C; }
    };
    vm.createContext(ctx);
    vm.runInContext(workletSrc, ctx);
    const p = { proc: new Cls(), ctx, inbox: [] };
    this.port = { onmessage: null, postMessage: (m) => p.inbox.push(m) };
    port.postMessage = (m) => later(2, () => this.port.onmessage && this.port.onmessage({ data: m }));
    procs.push(p);
  }
  connect() { return this; }
};

const { Deck } = await import(pathToFileURL(path.join(root, 'src/js/audio/deck.js')));
const G = await import(pathToFileURL(path.join(root, 'src/js/ui/jog-gesture.js')));

function makeApp(settings = {}) {
  const app = {
    settings: { pitchRange: 0.08, quantize: true, syncPhase: true, motorStart: 4, motorStop: 4, jogSensitivity: 1, ...settings },
    engine: { ctx: { sampleRate: SR, currentTime: 0 }, channels: [0, 1].map(() => ({ input: {}, stemIn: {}, set() {} })), resume() {}, effectiveGain: () => 1 },
    library: { update() {}, guard: () => true, logPlay() {} },
    toast() {}, deckCount: 2, emit() {}, on() {}, expansions: null
  };
  app.decks = [0, 1].map(i => new Deck(app, i));
  Object.defineProperty(app, 'activeDecks', { get: () => app.decks });
  return app;
}
const SECS = 30;
const buffer = () => {
  const n = SECS * SR, d = new Float32Array(n);
  for (let i = 0; i < n; i++) d[i] = 0.25 * Math.sin(2 * Math.PI * 55 * i / SR);
  return { sampleRate: SR, duration: SECS, numberOfChannels: 1, getChannelData: () => d };
};
const mkTrack = (id) => ({ id, path: id, source: 'local', title: id, bpm: BPM, firstBeat: 0.1, grid: null, duration: SECS, cues: Array(8).fill(null), loops: Array(8).fill(null), cueLoops: Array(8).fill(null), analyzed: true });

function simulate(app, seconds, events, probe) {
  const nQ = Math.round(seconds * SR / Q), start = nowMs;
  const ev = events.slice().sort((a, b) => a.t - b.t);
  let nextFrame = nowMs + 16.7;
  for (let q = 0; q < nQ; q++) {
    const tNow = start + q * Q / SR * 1000;
    for (;;) {
      let best = -1, at = Infinity;
      for (let i = 0; i < tasks.length; i++) if (tasks[i].at < at) { at = tasks[i].at; best = i; }
      const evAt = ev.length ? start + ev[0].t * 1000 : Infinity;
      const m = Math.min(at, evAt, nextFrame);
      if (m > tNow) break;
      nowMs = m;
      if (m === evAt) ev.shift().fn();
      else if (m === at) tasks.splice(best, 1)[0].fn();
      else { app.decks.forEach(d => d.frame && d.frame()); nextFrame += 16.7; }
    }
    nowMs = tNow;
    const o = [];
    for (const p of procs) {
      p.ctx.currentFrame = q * Q;
      while (p.inbox.length) p.proc.onMsg(p.inbox.shift());
      const out = [[new Float32Array(Q), new Float32Array(Q)], [new Float32Array(Q), new Float32Array(Q)]];
      p.proc.process([], out);
      o.push(out[0][0]);
    }
    if (probe) probe(q * Q / SR, procs[0].proc, o[0]);
  }
}

async function measure({ playing, gesture, vinyl = false, settings, probe, secs = 3 }) {
  procs.length = 0; tasks.length = 0; nowMs = 0;
  const app = makeApp(settings);
  const [A, B] = app.decks;
  await A.load(mkTrack('A'), buffer()); await B.load(mkTrack('B'), buffer());
  A.vinyl = vinyl; B.vinyl = vinyl;
  const evs = [{ t: 0.1, fn: () => { A.seek(10); B.seek(10); } }];
  if (playing) evs.push({ t: 0.2, fn: () => { A.play(); B.play(); } });
  for (const e of gesture(A, app)) evs.push({ t: 1 + e.t, fn: e.fn });
  simulate(app, secs, evs, probe);
  return { ms: (procs[0].proc.pos - procs[1].proc.pos) / SR * 1000, A };
}

// onda de 1200 px con zoom de 6 s: 5 ms por píxel
const WAVE_W = 1200, ZOOM = 6, SEC_PER_PX = ZOOM / WAVE_W;
// arrastre de px píxeles hacia la izquierda (la onda va hacia delante) a 1 px cada 8 ms; luego se sujeta `hold` s
const drag = (px, hold = 0.05, dir = -1) => (deck, app) => {
  const g = new G.WaveGesture(deck, app);
  const ev = [{ t: 0, fn: () => g.press(600) }];
  for (let k = 1; k <= px; k++) ev.push({ t: k * 0.008, fn: () => g.move(600 + dir * k, SEC_PER_PX) });
  ev.push({ t: px * 0.008 + hold, fn: () => g.release() });
  return ev;
};
const click = (hold = 0.12) => (deck, app) => { const g = new G.WaveGesture(deck, app); return [{ t: 0, fn: () => g.press(600) }, { t: hold, fn: () => g.release() }]; };

// esperado: arrastrar a la izquierda px píxeles = la reproducción adelanta px × 5 ms
const exp = (px) => px * SEC_PER_PX * 1000;
const CASES = [
  ['Clic sin mover, sonando', { playing: true, gesture: click() }, 0, 0.5],
  ['Clic sin mover, parado', { playing: false, gesture: click() }, 0, 0.5],
  ['Arrastre de 2 px (zona muerta), sonando', { playing: true, gesture: drag(2) }, 0, 0.5],
  ['Arrastre de 2 px (zona muerta), parado', { playing: false, gesture: drag(2) }, 0, 0.5],
  // la zona muerta son 3 px: a partir de ahí cuenta lo que se mueve desde el punto donde se pulsó (sin saltos)
  ['Arrastre de 10 px, sonando', { playing: true, gesture: drag(10) }, exp(10), 3],
  ['Arrastre de 10 px, parado', { playing: false, gesture: drag(10) }, exp(10), 3],
  ['Arrastre de 10 px hacia atrás, sonando', { playing: true, gesture: drag(10, 0.05, 1) }, -exp(10), 3],
  ['Arrastre de 40 px, parado', { playing: false, gesture: drag(40) }, exp(40), 3],
  // sonando, sujetar la onda medio segundo con la mano quieta: la pista NO se para
  ['Arrastre de 4 px y sujetar 0,5 s, sonando', { playing: true, gesture: drag(4, 0.5) }, exp(4), 3],
  ['Clic y sujetar 1 s sin mover, sonando', { playing: true, gesture: click(1) }, 0, 0.5]
];

let failed = 0;
for (const [name, opts, want, tol] of CASES) {
  const { ms } = await measure(opts);
  const ok = Math.abs(ms - want) <= tol;
  if (!ok) failed++;
  const txt = `${Math.abs(ms) < 0.05 ? '0' : ms.toFixed(1)} ms (${(ms / BEAT_MS).toFixed(3)} beats)`;
  console.log(TABLE_ONLY ? `| ${name} | ${txt} | ${want.toFixed(1)} ms |` : `${ok ? '✓' : '✗'} ${name}: ${txt} (esperado ${want.toFixed(1)} ± ${tol} ms)`);
}
if (!TABLE_ONLY) {
  const check = (name, ok, txt) => { if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}: ${txt}`); };
  // ¿se oye al arrastrar? Nivel de la señal que CAMBIA (diferencia entre muestras: una posición quieta da un valor
  // constante, que no suena) mientras se mueve el ratón. Parado, antes era un salto mudo
  for (const playing of [false, true]) {
    let e = 0, n = 0, prev = 0;
    await measure({ playing, gesture: (deck, app) => {
      const g = new G.WaveGesture(deck, app), ev = [{ t: 0, fn: () => g.press(600) }];
      for (let k = 1; k <= 60; k++) ev.push({ t: k * 0.008, fn: () => g.move(600 + (k % 20 < 10 ? -k : k), SEC_PER_PX) });
      ev.push({ t: 0.6, fn: () => g.release() });
      return ev;
    }, probe: (t, a, o) => { for (const v of o) { if (t > 1.05 && t < 1.45) { e += (v - prev) ** 2; n++; } prev = v; } } });
    // referencia: el tono de 55 Hz a velocidad normal da 0,25 × 2π × 55 / 48000 / √2 ≈ 0,0013
    const rms = Math.sqrt(e / Math.max(1, n));
    check(`Se oye al arrastrar la onda ${playing ? 'sonando' : 'parado'}`, rms > 0.0003, `nivel ${(rms * 1000).toFixed(2)} ‰`);
  }
  // al soltar sonando sigue a velocidad normal; parado, se queda quieto
  let sp = null;
  await measure({ playing: true, gesture: drag(10), probe: (t, a) => { if (t > 2.5 && sp == null) sp = a.cur; } });
  check('Al soltar sonando sigue a velocidad normal', Math.abs(sp - 1) < 0.01, `velocidad ${sp?.toFixed(3)}`);
  sp = null;
  await measure({ playing: false, gesture: drag(10), probe: (t, a) => { if (t > 2.5 && sp == null) sp = a.cur; } });
  check('Al soltar parado se queda quieto', Math.abs(sp) < 0.01, `velocidad ${sp?.toFixed(3)}`);
  // el modo VINYL no cambia el arrastre de la onda (ni el ajuste de sensibilidad del plato: un píxel es un píxel)
  const v = await measure({ playing: true, vinyl: true, gesture: drag(4, 0.5) });
  check('Con VINYL activo, sujetar la onda tampoco para la pista', Math.abs(v.ms - exp(4)) <= 3, `${v.ms.toFixed(1)} ms`);
  const hi = await measure({ playing: false, settings: { platterSensitivity: 'high' }, gesture: drag(20) });
  check('La sensibilidad del plato no cambia la onda (1 px = lo que representa)', Math.abs(hi.ms - exp(20)) <= 3, `${hi.ms.toFixed(1)} ms con 20 px`);
  console.log(failed ? `\n${failed} prueba(s) fallida(s)` : '\nTodo bien');
  process.exitCode = failed ? 1 : 0;
}

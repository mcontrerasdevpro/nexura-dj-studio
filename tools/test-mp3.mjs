// fran8 · Grabación en MP3. Ejecuta el worker real (src/js/audio/mp3-worker.js con src/vendor/lamejs/lame.min.js) en
// un contexto aislado de Node, con trozos como los que manda el grabador (128 muestras estéreo), y comprueba:
// - que sale un MP3 válido (tramas MPEG-1 Layer III con la sincronía 0xFFF y el bitrate pedido: 320 o 192 kbps);
// - que el tamaño cuadra con el bitrate (± 3 %);
// - la carga del hilo del codificador mientras se graba y que al parar el archivo está al momento;
// - que si el codificador falla, avisa (la app guarda entonces en WAV el audio en bruto).
// Uso: node tools/test-mp3.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const workerSrc = fs.readFileSync(path.join(root, 'src/js/audio/mp3-worker.js'), 'utf8');
const lameSrc = fs.readFileSync(path.join(root, 'src/vendor/lamejs/lame.min.js'), 'utf8');

let failed = 0, total = 0;
const check = (name, ok, data) => { total++; if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${!ok && data !== undefined ? ' ' + JSON.stringify(data) : ''}`); };

// Como lo usa Mp3Stream (audio/mp3.js): init, trozos de ~0,5 s mientras se graba y end al parar
function runWorker({ chunks, sr, kbps }, { breakLame = false } = {}) {
  const out = [];
  const ctx = { Float32Array, Int16Array, Int8Array, Int32Array, Uint8Array, Math, Array, Set, String, Error, console };
  ctx.self = { postMessage: (m) => out.push(m), onmessage: null };
  ctx.importScripts = () => { vm.runInContext(lameSrc, ctx); if (breakLame) ctx.lamejs.Mp3Encoder = function () { throw new Error('roto a propósito'); }; };
  vm.createContext(ctx);
  // en el worker, «lamejs» es global: en vm la declaración de función queda en el contexto
  vm.runInContext(workerSrc, ctx);
  const send = (m) => ctx.self.onmessage({ data: m });
  const t0 = performance.now();
  send({ t: 'init', sr, kbps });
  let bl = [], br = [], n = 0;
  const batch = () => { const l = new Float32Array(n), r = new Float32Array(n); let o = 0; for (let k = 0; k < bl.length; k++) { l.set(bl[k], o); r.set(br[k], o); o += bl[k].length; } bl = []; br = []; n = 0; send({ t: 'data', l, r }); };
  for (const [l, r] of chunks) { bl.push(l); br.push(r); n += l.length; if (n >= 24000) batch(); }
  if (n) batch();
  const tLive = performance.now() - t0, t1 = performance.now();
  send({ t: 'end' });
  return { out, ms: tLive, endMs: performance.now() - t1 };
}
// trozos de 128 muestras estéreo, como el grabador: un acorde con algo de ruido (60 s)
function recording(sec, sr) {
  const chunks = [];
  let ph = 0, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  for (let n = 0; n < sec * sr; n += 128) {
    const l = new Float32Array(128), r = new Float32Array(128);
    for (let i = 0; i < 128; i++, ph++) { const t = ph / sr; const v = 0.3 * Math.sin(2 * Math.PI * 110 * t) + 0.2 * Math.sin(2 * Math.PI * 440 * t) + 0.05 * rnd(); l[i] = v; r[i] = 0.9 * v; }
    chunks.push([l, r]);
  }
  return chunks;
}
// tramas MPEG-1 Layer III: sincronía 0xFFE, versión 1, capa III; bitrate por índice
const BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
function frames(buf) {
  let i = 0, n = 0; const rates = new Set();
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff || (buf[i + 1] & 0xfe) !== 0xfa) { i++; continue; }
    const bi = buf[i + 2] >> 4, si = (buf[i + 2] >> 2) & 3, pad = (buf[i + 2] >> 1) & 1;
    const sr = [44100, 48000, 32000][si], kb = BR[bi];
    if (!kb || !sr) { i++; continue; }
    rates.add(kb); n++;
    i += Math.floor(144000 * kb / sr) + pad;
  }
  return { n, rates: [...rates] };
}

const SR = 48000, SEC = 60;
for (const kbps of [320, 192]) {
  const { out, ms, endMs } = runWorker({ chunks: recording(SEC, SR), sr: SR, kbps });
  const done = out.find(m => m.t === 'done'), ready = out[0];
  check(`${kbps} kbps: el worker carga el codificador y avisa («ready»)`, ready && ready.t === 'ready' && ready.ok, ready);
  if (!done) { check(`${kbps} kbps: codifica`, false, out.filter(m => m.t !== 'progress')); continue; }
  const f = frames(done.data), want = kbps * 1000 / 8 * SEC, dev = done.data.length / want - 1;
  check(`${kbps} kbps: MP3 válido (${f.n} tramas, bitrate ${f.rates.join('/')} kbps)`, f.n > SEC * SR / 1152 * 0.98 && f.rates.length === 1 && f.rates[0] === kbps, f);
  check(`${kbps} kbps: ${(done.data.length / 1048576).toFixed(2)} MB para ${SEC} s (esperado ${(want / 1048576).toFixed(2)} MB, ${(dev * 100).toFixed(1)} %)`, Math.abs(dev) < 0.03, { bytes: done.data.length, want });
  // carga del hilo del codificador mientras se graba (en este contexto aislado de Node es más lento que en un Worker
  // de verdad: ver el informe) y lo que tarda en cerrar el archivo al parar
  const load = ms / (SEC * 1000) * 100;
  console.log(`  ${kbps} kbps: el hilo del codificador trabaja ${load.toFixed(1)} % del tiempo mientras se graba (otro hilo, no el de audio) · al parar: ${endMs.toFixed(0)} ms`);
  check(`${kbps} kbps: el codificador va más deprisa que la grabación (< 50 % de un núcleo)`, load < 50, { load });
  check(`${kbps} kbps: al parar, el archivo está en menos de 1 s`, endMs < 1000, { endMs });
  if (kbps === 320) console.log(`  (WAV de la misma mezcla: ${(SEC * SR * 4 / 1048576).toFixed(2)} MB → el MP3 ocupa ${(done.data.length / (SEC * SR * 4) * 100).toFixed(0)} %)`);
}
{
  const chunks = recording(2, SR);
  const { out } = runWorker({ chunks, sr: SR, kbps: 320 }, { breakLame: true });
  const err = out.find(m => m.t === 'error');
  check('Si el codificador falla, avisa (la app guarda en WAV el audio en bruto, que no se ha soltado)', !!err && !out.some(m => m.t === 'done'), out.map(m => m.t));
}
console.log(`\n${total - failed}/${total} comprobaciones de la grabación en MP3 correctas`);
process.exit(failed ? 1 : 0);

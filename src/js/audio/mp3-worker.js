// fran8 · Codificador MP3 de la grabación, en un Web Worker: otro hilo, ni el de audio (AudioWorklet) ni el de la
// interfaz. Codifica MIENTRAS se graba (≈ 4 % de un núcleo a 320 kbps; 25× más rápido que el tiempo real en el equipo
// de pruebas), así al parar solo queda vaciar el final y el archivo está al momento. Usa lamejs (LGPL, archivo aparte
// sin modificar: src/vendor/lamejs/LEEME-NEXURA.txt).
// Mensajes: { t: 'init', sr, kbps } → { t: 'data', l: Float32Array, r: Float32Array }… → { t: 'end' }.
// Respuestas: { t: 'ready', ok } al cargar; { t: 'done', data: Uint8Array, frames } al terminar; { t: 'error', msg }.
/* global importScripts, lamejs */
importScripts('../../vendor/lamejs/lame.min.js');
self.postMessage({ t: 'ready', ok: typeof lamejs !== 'undefined' && !!lamejs.Mp3Encoder });

const BLOCK = 1152 * 8;
const toI16 = (f, out) => { for (let i = 0; i < f.length; i++) { const v = f[i] < -1 ? -1 : f[i] > 1 ? 1 : f[i]; out[i] = v < 0 ? v * 32768 : v * 32767; } return out; };
let enc = null, parts = [], bytes = 0, frames = 0, broken = null, fill = 0;
const L = new Float32Array(BLOCK), R = new Float32Array(BLOCK), li = new Int16Array(BLOCK), ri = new Int16Array(BLOCK);
function flushBlock(n) {
  const out = enc.encodeBuffer(toI16(L.subarray(0, n), li.subarray(0, n)), toI16(R.subarray(0, n), ri.subarray(0, n)));
  if (out.length) { parts.push(out); bytes += out.length; }
}

self.onmessage = (e) => {
  const m = e.data;
  if (broken) return;
  try {
    if (m.t === 'init') { enc = new lamejs.Mp3Encoder(2, m.sr, m.kbps); parts = []; bytes = 0; frames = 0; fill = 0; return; }
    if (m.t === 'data') {
      const l = m.l, r = m.r || m.l;
      let o = 0;
      while (o < l.length) {
        const n = Math.min(BLOCK - fill, l.length - o);
        L.set(l.subarray(o, o + n), fill); R.set(r.subarray(o, o + n), fill);
        fill += n; o += n;
        if (fill === BLOCK) { flushBlock(BLOCK); fill = 0; }
      }
      frames += l.length;
      return;
    }
    if (m.t === 'end') {
      if (fill) flushBlock(fill);
      fill = 0;
      const end = enc.flush();
      if (end.length) { parts.push(end); bytes += end.length; }
      const data = new Uint8Array(bytes);
      let o = 0;
      for (const p of parts) { data.set(p, o); o += p.length; }
      parts = [];
      self.postMessage({ t: 'done', data, frames }, [data.buffer]);
    }
  } catch (err) {
    broken = String((err && err.message) || err);
    self.postMessage({ t: 'error', msg: broken });
  }
};

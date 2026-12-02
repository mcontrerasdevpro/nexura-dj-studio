// fran8 · Grabación en MP3 (320 o 192 kbps). Se codifica MIENTRAS se graba en un Web Worker (mp3-worker.js, con
// lamejs): otro hilo, no el de audio, así no añade carga al audio en directo; al parar solo queda vaciar el final.
// El grabador sigue guardando el audio en bruto (como siempre para el WAV): si el MP3 falla, se guarda en WAV y la
// grabación nunca se pierde.
export const MP3_RATES = [32000, 44100, 48000];
export const recFormatOf = (s) => (s && s.recFormat === 'wav' ? 'wav' : 'mp3');
export const recKbpsOf = (s) => (s && Number(s.recKbps) === 192 ? 192 : 320);
export const mp3Available = (sr) => typeof Worker !== 'undefined' && MP3_RATES.includes(sr);
const BATCH = 24000; // muestras por mensaje al worker (~0,5 s): pocos mensajes, poca memoria en vuelo

export class Mp3Stream {
  constructor(sr, kbps) {
    this.sr = sr; this.kbps = kbps; this.error = null; this.ready = false; this.queue = [];
    this.bl = []; this.br = []; this.n = 0;
    this.done = new Promise((resolve, reject) => { this._resolve = resolve; this._reject = reject; });
    this.done.catch(() => {}); // el error se lee en finish()
    try { this.w = new Worker(new URL('./mp3-worker.js', import.meta.url)); } catch (e) { this.fail('Sin codificador MP3'); return; }
    this.w.onmessage = (e) => {
      const m = e.data;
      if (m.t === 'ready') {
        if (!m.ok) return this.fail('El codificador MP3 no se ha cargado');
        this.ready = true;
        this.w.postMessage({ t: 'init', sr, kbps });
        for (const q of this.queue) this.w.postMessage(q, q.t === 'data' ? [q.l.buffer, q.r.buffer] : []);
        this.queue = [];
      } else if (m.t === 'done') { this._resolve(m.data); this.w.terminate(); }
      else if (m.t === 'error') this.fail(m.msg);
    };
    this.w.onerror = (e) => { e.preventDefault?.(); this.fail((e && e.message) || 'Error del codificador MP3'); };
  }
  fail(msg) { if (this.error) return; this.error = msg || 'Error del codificador MP3'; try { this.w && this.w.terminate(); } catch (_) { /* ya parado */ } this._reject(new Error(this.error)); }
  // un trozo del grabador (se copia: el original se queda para el WAV de reserva)
  push(l, r) {
    if (this.error) return;
    this.bl.push(l); this.br.push(r || l); this.n += l.length;
    if (this.n >= BATCH) this.flushBatch();
  }
  flushBatch() {
    if (!this.n) return;
    const l = new Float32Array(this.n), r = new Float32Array(this.n);
    let o = 0;
    for (let k = 0; k < this.bl.length; k++) { l.set(this.bl[k], o); r.set(this.br[k], o); o += this.bl[k].length; }
    this.bl = []; this.br = []; this.n = 0;
    const msg = { t: 'data', l, r };
    if (this.ready) this.w.postMessage(msg, [l.buffer, r.buffer]); else this.queue.push(msg);
  }
  // al parar: lo que queda y el archivo (Uint8Array); rechaza si el codificador ha fallado
  finish() {
    if (this.error) return Promise.reject(new Error(this.error));
    this.flushBatch();
    if (this.ready) this.w.postMessage({ t: 'end' }); else this.queue.push({ t: 'end' });
    return this.done;
  }
  cancel() { this.fail('cancelada'); }
}

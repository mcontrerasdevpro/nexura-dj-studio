// rc.17 — Punto de mezcla del Autoplay / Automix con señales sintéticas (sin audio real):
// fin audible, prioridad Salida → outro → fin audible, «Adelantar la mezcla», temas cortos, sin grid y raros.
// node tools/test-rc17.mjs
import assert from 'node:assert/strict';
import * as Grid from '../src/js/audio/grid.js';
import { audibleEnd, mixEnd, mixOutPoint, advanceBars, barFloor, AUDIBLE_END_VERSION } from '../src/js/ai/mixpoint-core.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('✓', name); };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} ≉ ${b} (±${tol})`);

const RATE = 150;            // bloques por segundo, como computeWaveform
const BPM = 128, BAR = 4 * 60 / BPM;   // 1,875 s
// forma de onda sintética: lvl(t) → nivel 0-255 (con un poco de «ritmo» para que no sea plana)
function wave(dur, lvl) {
  const nb = Math.ceil(dur * RATE), d = new Uint8Array(nb * 4);
  for (let i = 0; i < nb; i++) {
    const t = i / RATE, beat = ((t * BPM / 60) % 1) < 0.15 ? 1 : 0.8;
    const v = Math.max(0, Math.min(255, Math.round(lvl(t) * beat)));
    d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v >> 1; d[i * 4 + 3] = v >> 2;
  }
  return { data: d, rate: RATE };
}
const track = (extra = {}) => ({ id: 'x', bpm: BPM, firstBeat: 0.2, cues: Array(8).fill(null), sections: [], ...extra });
const onBar = (t, tr) => { const b = Grid.beatAt(tr, t); near(b / 4, Math.round(b / 4), 1e-6, 'en el primer beat del compás:'); };
// la transición (16 compases) cabe antes del fin audible
const endsBefore = (p, ae) => assert.ok(p.t + p.len <= ae + 1e-6, `la transición acaba en ${(p.t + p.len).toFixed(2)} > fin audible ${ae}`);
const OLD = (dur, len) => Math.max(dur * 0.4, dur - len - 4);   // fórmula de antes (sin outro): desde el final del archivo

test('Fin audible: tema con fundido largo (40 s) → antes del final, donde el nivel cae por debajo del 20 % del típico', () => {
  const w = wave(240, t => (t < 200 ? 200 : 200 * (1 - (t - 200) / 40)));
  const ae = audibleEnd(w, 240);
  near(ae, 232, 1.5, 'fin audible del fundido:');
  const tr = track();
  const p = mixOutPoint(tr, { duration: 240, bars: 16, audible: ae });
  assert.equal(p.source, 'end');
  assert.equal(p.end, ae);
  endsBefore(p, ae - 1);
  onBar(p.t, tr);
  assert.ok(p.t < OLD(240, 16 * BAR) - 5, `empieza antes que con la fórmula de antes (${p.t} vs ${OLD(240, 16 * BAR)})`);
  assert.ok(p.t > ae - 16 * BAR - 4 - BAR - 1e-6, 'y no más de un compás antes de lo necesario');
});

test('Fin audible: tema con 10 s de silencio final → el fin audible es el final de la música', () => {
  const w = wave(240, t => (t < 230 ? 190 : 0));
  const ae = audibleEnd(w, 240);
  near(ae, 230, 0.6, 'fin audible:');
  const tr = track();
  const p = mixOutPoint(tr, { duration: 240, bars: 16, audible: ae });
  endsBefore(p, ae - 1);
  onBar(p.t, tr);
  near(p.t, barFloor(tr, 230 - 16 * BAR - 4), 1e-6, 'inicio:');
  // ruido de fondo muy bajo y un clic suelto en el silencio no cuentan
  const w2 = wave(240, t => (t < 230 ? 190 : (Math.abs(t - 236) < 0.05 ? 255 : 4)));
  near(audibleEnd(w2, 240), 230, 0.6, 'con clic y ruido de fondo:');
});

test('Tema que termina en seco: nada cambia salvo cuadrar el inicio al compás', () => {
  const w = wave(240, () => 200);
  const ae = audibleEnd(w, 240);
  assert.ok(240 - ae < 2, 'fin audible pegado al final');
  assert.equal(mixEnd(240, ae), 240, 'se usa la duración');
  const tr = track();
  const p = mixOutPoint(tr, { duration: 240, bars: 16, audible: ae });
  const old = OLD(240, Grid.beatSpan(tr, 240 - 30, 64));
  assert.ok(p.t <= old + 1e-6 && old - p.t < BAR, `como antes, a compás (${p.t} vs ${old})`);
  onBar(p.t, tr);
});

test('Tema con outro detectado: la mezcla empieza en el outro (y si no cabe antes del fin audible, se adelanta)', () => {
  const outroT = Grid.beatTime(track(), 4 * 104);   // compás 104 ≈ 195 s
  const tr = track({ sections: [{ t: 10, type: 'intro' }, { t: 60, type: 'drop' }, { t: outroT, type: 'outro' }] });
  const p = mixOutPoint(tr, { duration: 240, bars: 16, audible: 238.5 });   // 238,5: fin audible no «claro» (< 2 s)
  assert.equal(p.source, 'outro');
  near(p.t, outroT, 1e-9);
  // el mismo tema con 20 s de silencio al final: el outro + 16 compases no cabe → hacia atrás desde el fin audible
  const q = mixOutPoint(tr, { duration: 240, bars: 16, audible: 215 });
  assert.ok(q.t < outroT);
  endsBefore(q, 215 - 1);
  onBar(q.t, tr);
});

test('Cue de Salida: manda sobre el outro si es coherente (≥ 40 % y cabe la transición); el del DJ antes que el automático', () => {
  const base = track({ sections: [{ t: 200, type: 'outro' }] });
  const at = (bar) => Grid.beatTime(base, bar * 4);
  const cues = Array(8).fill(null);
  cues[3] = { t: at(94), name: '4 Salida', auto: true, autoV: 6 };   // ≈ 176 s (73 %), a < 32 compases del fin
  let p = mixOutPoint({ ...base, cues }, { duration: 240, bars: 16, audible: 232 });
  assert.equal(p.source, 'cue'); near(p.t, at(94), 1e-9);
  endsBefore(p, 232 - 1);
  // cue del DJ llamado «Salida» (sin número): manda sobre el automático
  const c2 = cues.slice(); c2[6] = { t: at(80), name: 'Salida', color: '#fff' };
  p = mixOutPoint({ ...base, cues: c2 }, { duration: 240, bars: 16, audible: 232 });
  assert.equal(p.source, 'cue'); near(p.t, at(80), 1e-9);
  // Salida antes del 40 % → no vale: se usa el outro
  const c3 = Array(8).fill(null); c3[3] = { t: at(40), name: '4 Salida', auto: true };
  p = mixOutPoint({ ...base, cues: c3 }, { duration: 240, bars: 16, audible: 232 });
  assert.equal(p.source, 'outro'); near(p.t, 200, 1e-9);
  // Salida tan cerca del final que la transición no cabe antes del fin audible → no vale
  const c4 = Array(8).fill(null); c4[3] = { t: at(112), name: '4 Salida', auto: true };   // 210 s + 30 s > 231
  p = mixOutPoint({ ...base, cues: c4 }, { duration: 240, bars: 16, audible: 232 });
  assert.notEqual(p.source, 'cue');
  // otros cues (Principal, sin nombre) no cuentan
  const c5 = Array(8).fill(null); c5[2] = { t: at(70), name: '3 Principal', auto: true }; c5[0] = { t: at(75), name: '' };
  assert.equal(mixOutPoint({ ...base, cues: c5 }, { duration: 240, bars: 16, audible: 232 }).source, 'outro');
});

test('Límite de la Salida automática: más allá de 32 compases del fin audible no cuenta; la del DJ sí', () => {
  const base = track({ sections: [{ t: 200, type: 'outro' }] });
  const at = (bar) => Grid.beatTime(base, bar * 4);
  // automática en el compás 70 (≈ 131 s, unos 53 compases antes del fin audible de 232 s) → se ignora: outro
  const lejos = Array(8).fill(null); lejos[3] = { t: at(70), name: '4 Salida', auto: true, autoV: 6 };
  let p = mixOutPoint({ ...base, cues: lejos }, { duration: 240, bars: 16, audible: 232 });
  assert.equal(p.source, 'outro'); near(p.t, 200, 1e-9);
  // sin outro → hacia atrás desde el fin audible
  p = mixOutPoint({ ...track(), cues: lejos }, { duration: 240, bars: 16, audible: 232 });
  assert.equal(p.source, 'end'); endsBefore(p, 232 - 1);
  // la misma posición puesta por el DJ («Salida», sin auto) → se respeta
  const dj = Array(8).fill(null); dj[5] = { t: at(70), name: 'Salida' };
  p = mixOutPoint({ ...base, cues: dj }, { duration: 240, bars: 16, audible: 232 });
  assert.equal(p.source, 'cue'); near(p.t, at(70), 1e-9);
  // automática justo a 32 compases o menos del fin → cuenta
  const endBar = Grid.beatAt(base, 232) / 4;
  const cerca = Array(8).fill(null); cerca[3] = { t: at(Math.ceil(endBar - 32)), name: '4 Salida', auto: true };
  p = mixOutPoint({ ...base, cues: cerca }, { duration: 240, bars: 16, audible: 232 });
  assert.equal(p.source, 'cue');
});

test('«Adelantar la mezcla»: 0 no cambia nada; 8 compases → exactamente 8 compases antes, a compás y nunca antes del 40 %', () => {
  const w = wave(240, t => (t < 230 ? 190 : 0)), ae = audibleEnd(w, 240);
  for (const tr of [track(), track({ sections: [{ t: Grid.beatTime(track(), 400), type: 'outro' }] })]) {
    const p0 = mixOutPoint(tr, { duration: 240, bars: 16, audible: ae, advance: 0 });
    const p8 = mixOutPoint(tr, { duration: 240, bars: 16, audible: ae, advance: 8 });
    near(Grid.beatAt(tr, p0.t) - Grid.beatAt(tr, p8.t), 32, 1e-6, '8 compases = 32 beats:');
    near(p0.t - p8.t, 8 * BAR, 1e-6);
    onBar(p8.t, tr);
    endsBefore(p8, ae - 1);
  }
  // 16 compases en un tema corto: tope en el 40 %
  const p = mixOutPoint(track(), { duration: 100, bars: 16, audible: null, advance: 16 });
  assert.ok(p.t >= 40 - 1e-6 && p.t < 40 + BAR, `tope del 40 %: ${p.t}`);
  onBar(p.t, track());
  // valores fuera de rango
  assert.equal(advanceBars(-3), 0); assert.equal(advanceBars(99), 16); assert.equal(advanceBars('8'), 8); assert.equal(advanceBars(undefined), 0);
});

test('Tema corto: funciona (inicio en el 40 % o después y dentro del tema)', () => {
  for (const dur of [25, 45, 70]) {
    const w = wave(dur, t => (t < dur - 3 ? 180 : 0));
    const ae = audibleEnd(w, dur);
    const p = mixOutPoint(track(), { duration: dur, bars: 16, audible: ae });
    assert.ok(Number.isFinite(p.t) && p.t >= dur * 0.4 - 1e-6 && p.t < dur, `${dur} s → ${p.t}`);
  }
});

test('BPM variable: la duración de la transición sigue el grid del tramo', () => {
  const tr = track({ grid: [{ t: 0.2, bpm: 120 }, { t: 120.2, bpm: 128 }] });
  const p = mixOutPoint(tr, { duration: 240, bars: 16, audible: 230 });
  near(p.len, Grid.beatSpan(tr, p.t, 64), 1e-9);
  near(p.len, 30, 1e-6, '16 compases a 128:');
  endsBefore(p, 229);
  onBar(p.t, tr);
});

test('Sin grid (sin BPM), tema mudo y análisis raro: no se rompe nada', () => {
  const nog = { id: 'y', cues: [], sections: [] };
  const p = mixOutPoint(nog, { duration: 200, bars: 16, audible: 190, advance: 4 });
  near(p.len, 32, 1e-9, 'sin grid, 0,5 s por beat:');
  near(p.t, 190 - 32 - 4 - 8, 1e-9);
  // tema mudo → sin fin audible → la duración
  assert.equal(audibleEnd(wave(120, () => 0), 120), null);
  assert.equal(mixEnd(120, null), 120);
  // ondas raras
  for (const w of [null, {}, { data: new Uint8Array(0), rate: 150 }, { data: new Uint8Array(40), rate: NaN }, { data: new Uint8Array(8), rate: 150 }]) assert.equal(audibleEnd(w, 100), null);
  // fin audible absurdo (antes del 40 %, NaN, negativo): se ignora
  for (const a of [10, NaN, -5, Infinity, '200']) assert.equal(mixEnd(200, a), 200);
  // pista sin duración, cues y secciones rotos
  assert.equal(mixOutPoint(track(), { duration: 0 }).t, Infinity);
  const raro = track({ cues: [null, { t: NaN, name: '4 Salida' }, { name: 'Salida' }], sections: [{ type: 'outro' }, null].filter(Boolean) });
  const q = mixOutPoint(raro, { duration: 200, bars: 16, audible: undefined });
  assert.ok(Number.isFinite(q.t) && q.t >= 80 && q.t < 200);
  assert.equal(mixOutPoint(null, { duration: 200 }).t, Infinity);
});

test('Versión del fin audible exportada (para recalcularlo sin reanalizar)', () => {
  assert.ok(Number.isInteger(AUDIBLE_END_VERSION) && AUDIBLE_END_VERSION >= 1);
});

console.log(`\n${n} pruebas de la rc.17 superadas`);

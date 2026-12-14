// Punto de mezcla del Automix y del Autoplay con sync (sin DOM: lo usan ai/automix.js, la onda general y
// tools/test-rc17.mjs).
// rc.17: el inicio de la transición se elige como lo haría un DJ:
//   1. el cue de Salida del tema (el que pone el DJ o el automático «4 Salida»), si es coherente: no antes del 40 %
//      del tema y con sitio para la transición entera antes del fin audible (la automática, además, solo si está
//      a 32 compases o menos del fin audible: la del DJ se respeta siempre);
//   2. si no, la sección «outro» del análisis;
//   3. si no, hacia atrás desde el FIN AUDIBLE (no desde el final del archivo): muchos temas acaban con un
//      fundido largo o con segundos de silencio, y mezclar ahí es mezclar sobre una parte casi muda.
// La transición termina antes del fin audible, el inicio cae en el primer beat de un compás del grid y, después,
// se adelanta los compases que elija el usuario (Ajustes → «Adelantar la mezcla»), sin pasar del 40 % del tema.
import * as Grid from '../audio/grid.js';
import { autoCueType } from './autocues-core.js';

// Subir la versión hace que el fin audible se vuelva a calcular (con la onda ya guardada, sin reanalizar)
export const AUDIBLE_END_VERSION = 1;
export const ADVANCE_MAX_BARS = 16;
export const AUTO_EXIT_MAX_BARS = 32;   // la Salida automática solo cuenta a 32 compases o menos del fin audible
const WIN_SEC = 0.5;        // ventanas de medio segundo
const SILENCE = 6;          // nivel (0-255 sobre el pico del tema) por debajo del cual es silencio
const REL_THR = 0.2;        // «suena de verdad»: al menos el 20 % (−14 dB) del nivel típico del tema
const SUSTAIN_WIN = 2;      // y durante al menos 2 ventanas seguidas (1 s): un clic suelto no cuenta
const MIN_TAIL = 2;         // el fin audible solo cuenta si queda claramente antes del final (2 s o más)
const END_MARGIN = 1;       // la transición acaba al menos 1 s antes del fin audible
const FALLBACK_PAD = 4;     // sin Salida ni outro: la transición acaba 4 s antes del fin audible (como antes)

// Fin audible (segundos) con la forma de onda de 4 bytes por bloque [nivel, graves, medios, agudos] (nivel = pico
// del bloque sobre el pico del tema, 0-255). Es el final de la última parte que suena por encima del 20 % del nivel
// típico (la mediana de lo que no es silencio): descarta el silencio final y la cola de un fundido largo.
// null si no se puede saber (sin onda, tema de menos de 2 s o tema mudo).
export function audibleEnd(wave, duration) {
  if (!wave || !wave.data || !(wave.rate > 0)) return null;
  const d = wave.data, rate = wave.rate, nb = Math.floor(d.length / 4);
  const win = Math.max(1, Math.round(rate * WIN_SEC));
  const nw = Math.floor(nb / win);
  if (nw < 4) return null;
  const m = new Float32Array(nw);
  for (let k = 0; k < nw; k++) {
    let s = 0;
    for (let i = k * win, e = i + win; i < e; i++) s += d[i * 4];
    m[k] = s / win;
  }
  const loud = Array.from(m).filter(v => v > SILENCE).sort((a, b) => a - b);
  if (loud.length < SUSTAIN_WIN) return null;
  const typical = loud[Math.floor(loud.length / 2)];
  const thr = Math.max(SILENCE * 1.5, typical * REL_THR);
  let run = 0;
  for (let k = nw - 1; k >= 0; k--) {
    if (m[k] >= thr) { if (++run >= SUSTAIN_WIN) { const t = (k + SUSTAIN_WIN) * win / rate; return round2(Math.min(t, duration > 0 ? duration : t)); } }
    else run = 0;
  }
  return null;
}
const round2 = (x) => Math.round(x * 100) / 100;

// Fin que usa la mezcla: el audible si es claramente anterior al final del archivo (y sensato); si no, la duración
export function mixEnd(duration, audible) {
  if (!(duration > 0)) return 0;
  return Number.isFinite(audible) && audible > duration * 0.4 && duration - audible >= MIN_TAIL ? audible : duration;
}

// Cues de Salida de la pista: primero los del DJ (sin `auto`) y después los automáticos; de cada grupo, el último
const exitCues = (track) => (track.cues || [])
  .filter(c => c && Number.isFinite(c.t) && autoCueType(c) === 'exit')
  .sort((a, b) => (!!a.auto - !!b.auto) || b.t - a.t);

// Primer beat del compás en o antes de t (sin grid, t tal cual)
export function barFloor(track, t) {
  if (!track || !track.bpm) return t;
  const b = Grid.beatAt(track, t);
  return Grid.beatTime(track, Math.floor(b / 4 + 1e-6) * 4);
}
function barCeil(track, t) {
  if (!track || !track.bpm) return t;
  const b = Grid.beatAt(track, t);
  return Grid.beatTime(track, Math.ceil(b / 4 - 1e-6) * 4);
}
// t adelantado n compases siguiendo el grid (con BPM variable, lo que dura cada compás); sin grid, 2 s por compás
function backBars(track, t, n) {
  if (!(n > 0)) return t;
  if (!track || !track.bpm) return t - n * 4 * 0.5;
  return Grid.beatTime(track, Grid.beatAt(track, t) - n * 4);
}

// Compases entre a y b siguiendo el grid; sin grid, 2 s por compás
function barsBetween(track, a, b) {
  if (!track || !track.bpm) return (b - a) / 2;
  return (Grid.beatAt(track, b) - Grid.beatAt(track, a)) / 4;
}

export const advanceBars = (v) => Math.min(ADVANCE_MAX_BARS, Math.max(0, Math.round(Number(v) || 0)));

// Punto de mezcla. track: la pista (bpm, firstBeat, grid, cues, sections); duration: la del deck; bars: compases de
// la transición; advance: compases que se adelanta; audible: fin audible (o null).
// → { t: inicio, len: duración de la transición (tiempo de la pista), end: fin que se respeta, source: 'cue' |
//     'outro' | 'end' }
export function mixOutPoint(track, { duration, bars = 16, advance = 0, audible = null } = {}) {
  const dur = duration > 0 ? duration : 0;
  if (!track || !dur) return { t: Infinity, len: 0, end: dur, source: 'end' };
  const beats = Math.max(1, bars) * 4;
  const lenAt = (t) => Grid.beatSpan(track, Math.max(0, t), beats);
  const end = mixEnd(dur, audible);
  const minT = dur * 0.4;
  const fits = (t) => t + lenAt(t) <= end - END_MARGIN + 1e-6;
  // hacia atrás desde el fin: que la transición acabe `pad` s antes (con BPM variable, la del tramo donde cae)
  const fromEnd = (pad) => {
    let at = end - lenAt(Math.max(0, end - 30)) - pad;
    at = end - lenAt(at) - pad;
    return barFloor(track, at);
  };
  let at, source;
  // la Salida automática solo vale si está cerca del final (≤ 32 compases del fin): suele caer en el último subidón
  // y, más lejos, la mezcla empezaría demasiado pronto. La del DJ se respeta siempre.
  const nearEnd = (t) => barsBetween(track, t, end) <= AUTO_EXIT_MAX_BARS + 1e-6;
  const cue = exitCues(track).find(c => c.t >= minT && fits(c.t) && (!c.auto || nearEnd(c.t)));
  if (cue) { at = cue.t; source = 'cue'; }
  else {
    const outro = (track.sections || []).find(s => s.type === 'outro' && Number.isFinite(s.t));
    if (outro) {
      at = outro.t; source = 'outro';
      if (!fits(at)) at = fromEnd(END_MARGIN);   // la transición no cabe antes del fin audible: se adelanta
    } else { at = fromEnd(FALLBACK_PAD); source = 'end'; }
  }
  at = backBars(track, at, advanceBars(advance));
  if (at < minT) at = Math.min(barCeil(track, minT), Math.max(minT, dur - 0.5));
  return { t: at, len: lenAt(at), end, source };
}

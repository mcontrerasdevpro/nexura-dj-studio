// fran8 · Freno (efecto «Braker») con duración regulable. Con la curva real del efecto (audio/fx.js → brakeCurve,
// brakeTime) se simula la línea de retardo como la hace el navegador (setValueCurveAtTime: interpolación lineal entre
// los puntos) sobre un tono de 440 Hz y se mide, en la salida, cuándo se para: la frecuencia (por cruces por cero)
// baja del 5 % de la original. Antes (rc.12) el tiempo era 0,5-1,5 veces los BEATS de la unidad.
// Uso: node tools/test-freno.mjs
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { brakeTime, brakeCurve, BRAKE_MIN, BRAKE_MAX } = await import(pathToFileURL(path.join(root, 'src/js/audio/fx.js')));

let failed = 0, total = 0;
const check = (name, ok, data) => { total++; if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${!ok ? ' ' + JSON.stringify(data) : ''}`); };
const SR = 8000, F0 = 440;
// rc.12: T = clamp(periodo × (0,5 + mando), 0,1, 7,8) con periodo = 1 beat a 128 BPM; 64 puntos
const oldT = (p) => Math.min(7.8, Math.max(0.1, (60 / 128) * (0.5 + p)));
const oldCurve = (T) => { const c = new Float32Array(64); for (let i = 0; i < 64; i++) { const x = (i / 63) * T; c[i] = (x * x) / (2 * T); } return c; };

// tiempo hasta parar (s) en la salida simulada
function stopTime(T, curve) {
  const n = Math.ceil((T + 0.5) * SR), N = curve.length;
  const d = (t) => { if (t >= T) return curve[N - 1]; const f = t / T * (N - 1), i = Math.floor(f); return curve[i] + (curve[Math.min(N - 1, i + 1)] - curve[i]) * (f - i); };
  // y(t) = g(t) · x(t − d(t)) con x = seno de 440 Hz y g la ganancia del efecto (1 hasta 0,9 T y a 0 en T);
  // frecuencia instantánea por cruces y nivel en ventanas de 10 ms: parado = < 5 % de la frecuencia o en silencio
  const W = Math.round(0.01 * SR);
  const g = (t) => (t < 0.9 * T ? 1 : Math.max(0, 1 - (t - 0.9 * T) / (0.1 * T)));
  let prev = 0, cross = 0, k = 0, e = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, y = g(t) * Math.sin(2 * Math.PI * F0 * (t - d(t)));
    if (i && (y >= 0) !== (prev >= 0)) cross++;
    prev = y; e += y * y;
    if (++k === W) {
      const f = cross / 2 / (W / SR), rms = Math.sqrt(e / W);
      if (t > 0.02 && (f < 0.05 * F0 || rms < 0.02)) return t;
      k = 0; cross = 0; e = 0;
    }
  }
  return Infinity;
}

const rows = [];
for (const p of [0, 0.25, 0.5, 0.75, 1]) {
  const T = brakeTime(p), s = stopTime(T, brakeCurve(T)), so = stopTime(oldT(p), oldCurve(oldT(p)));
  rows.push({ p, T, s, so });
  console.log(`  mando ${Math.round(p * 100)} % → freno de ${T.toFixed(2)} s · se para a los ${s.toFixed(2)} s (rc.12: ${so.toFixed(2)} s)`);
}
check(`Seco con el mando a la izquierda (≈ ${BRAKE_MIN} s)`, Math.abs(rows[0].s - BRAKE_MIN) < 0.05, rows[0]);
// (con ventanas de 10 ms se da por parado al bajar de ~10 % de la velocidad: a 0,9 T)
check(`Largo con el mando a la derecha (≈ ${BRAKE_MAX} s)`, rows[4].s >= 0.85 * BRAKE_MAX && rows[4].s <= 1.02 * BRAKE_MAX, rows[4]);
check('Cada paso del mando para más tarde (se nota: ≥ 1,8 veces más largo por cada cuarto)', rows.every((r, i) => !i || r.s >= rows[i - 1].s * 1.8), rows.map(r => r.s.toFixed(2)));
check('El retardo máximo cabe en la línea de retardo del efecto', brakeCurve(BRAKE_MAX).at(-1) <= BRAKE_MAX / 2 + 0.5, brakeCurve(BRAKE_MAX).at(-1));
check('Mucho más margen que rc.12 (de seco a largo: ×40 frente a ×2,5)', rows[4].s / rows[0].s > 30 && rows[4].so / rows[0].so < 3, rows.map(r => `${r.s.toFixed(2)} / ${r.so.toFixed(2)}`));
console.log(`\n${total - failed}/${total} comprobaciones del freno correctas`);
process.exit(failed ? 1 : 0);

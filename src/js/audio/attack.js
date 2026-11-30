// Ataque real de un golpe cerca de un instante (sin DOM: lo usan app.attackNear y tools/test-cue-q.mjs).
// Se usa al poner un cue con Q: si hay un golpe claro a menos de `win` segundos de la línea del grid, el cue va
// a su ataque (donde la envolvente sube más deprisa, en dB) y no a la línea.
// - Envolvente RMS de 1 ms (los dos canales sumados) suavizada a ~3 ms.
// - Subida en dB entre el ms anterior y el siguiente; candidato = máximo local de la subida ≥ MIN_RISE dB.
// - Golpe claro: en los 25 ms siguientes llega a ≥ MIN_JUMP dB por encima de lo que sonaba en los 15 ms de antes.
// - Entre varios golpes claros, el que más salta (a igualdad, el más cercano a la línea).
const MIN_RISE = 1.5;   // dB entre el ms anterior y el siguiente
const MIN_JUMP = 6;     // dB del golpe sobre lo que sonaba justo antes

// chs: canales (Float32Array) · sr: Hz · t: segundos (línea del grid) · win: segundos a cada lado
export function findAttack(chs, sr, t, win = 0.03) {
  if (!chs || !chs.length || !(sr > 0)) return null;
  const hop = Math.max(1, Math.round(sr / 1000)), n = chs[0].length;
  const pre = 20, post = 30;                     // ms de margen para medir antes y después
  const k0 = Math.floor((t - win) * 1000) - pre, k1 = Math.ceil((t + win) * 1000) + post;
  if (k1 <= 0 || k0 * hop >= n) return null;
  const len = k1 - k0 + 1, env = new Float64Array(len);
  for (let j = 0; j < len; j++) {
    const i0 = (k0 + j) * hop;
    if (i0 < 0 || i0 + hop > n) { env[j] = 0; continue; }
    let s = 0;
    for (const c of chs) for (let i = i0; i < i0 + hop; i++) s += c[i] * c[i];
    env[j] = Math.sqrt(s / (hop * chs.length));
  }
  const sm = new Float64Array(len);
  for (let j = 0; j < len; j++) sm[j] = (env[Math.max(0, j - 1)] + 2 * env[j] + env[Math.min(len - 1, j + 1)]) / 4;
  const db = (v) => 20 * Math.log10(v + 1e-6);
  const r = new Float64Array(len);
  for (let j = 1; j < len - 1; j++) r[j] = db(sm[j + 1]) - db(sm[j - 1]);
  let best = null;
  for (let j = Math.max(2, pre); j < Math.min(len - 2, len - post); j++) {
    const tj = (k0 + j) / 1000;
    if (Math.abs(tj - t) > win) continue;
    const rise = r[j];
    // punto de subida más rápida de este golpe (máximo local de la subida)
    if (rise < MIN_RISE || rise < r[j - 1] || rise < r[j + 1]) continue;
    let before = 0, peak = 0;
    for (let k = Math.max(0, j - 15); k < j - 1; k++) before = Math.max(before, sm[k]);
    for (let k = j; k < Math.min(len, j + 25); k++) peak = Math.max(peak, sm[k]);
    const jump = db(peak) - db(before);
    if (jump < MIN_JUMP) continue;
    const dt = Math.abs(tj - t);
    if (!best || jump > best.jump + 1 || (Math.abs(jump - best.jump) <= 1 && dt < best.dt)) best = { t: tj, jump, dt };
  }
  return best ? Math.max(0, best.t) : null;
}

// fran7 · Golpe de BOMBO cerca de t (± win s; con Q se busca a ±¼ de beat): el mismo criterio de ataque pero en
// la banda de graves (< 150 Hz, dos pasos bajos de un polo con 60 ms de arranque antes de la zona). Así un grid
// desplazado 40-100 ms no deja el cue en la línea mala ni en un charles o una voz: va al bombo. Entre varios
// bombos claros, el más cercano a la línea (un bombo tiene ≥ 1 beat de distancia al siguiente: en ±¼ hay uno).
export function findKickAttack(chs, sr, t, win = 0.1) {
  if (!chs || !chs.length || !(sr > 0)) return null;
  const n = chs[0].length, pre = Math.round(0.06 * sr);
  const i0 = Math.max(0, Math.floor((t - win - 0.05) * sr) - pre), i1 = Math.min(n, Math.ceil((t + win + 0.05) * sr));
  if (i1 - i0 < sr * 0.02) return null;
  const a = 1 - Math.exp(-2 * Math.PI * 150 / sr);
  const low = new Float32Array(i1 - i0);
  let s1 = 0, s2 = 0;
  for (let i = i0; i < i1; i++) {
    let v = 0; for (const c of chs) v += c[i]; v /= chs.length;
    s1 += a * (v - s1); s2 += a * (s1 - s2); low[i - i0] = s2;
  }
  // el filtro retrasa el ataque ~1 ms por polo a 150 Hz: se descuenta
  const r = findAttack([low], sr, t - i0 / sr + 0.002, win);
  if (r == null) return null;
  // ataque como lo mide el análisis del grid (kickZone): primer cruce del 50 % entre el suelo de los 30 ms de antes
  // y el pico de los 40 ms de después (envolvente de 1 ms). Así, con el grid bien, el bombo y la línea coinciden
  const hop = Math.max(1, Math.round(sr / 1000)), c = Math.round(r * sr / hop);
  const env = (k) => { let s = 0; const a0 = k * hop; if (a0 < 0 || a0 + hop > low.length) return 0; for (let i = a0; i < a0 + hop; i++) s += low[i] * low[i]; return Math.sqrt(s / hop); };
  let f = c, fv = env(c), pv = 0;
  for (let k = c - 30; k <= c; k++) { const v = env(k); if (v < fv) { fv = v; f = k; } }
  for (let k = c; k <= c + 40; k++) pv = Math.max(pv, env(k));
  let on = r;
  if (pv > fv) {
    const mid = fv + 0.5 * (pv - fv);
    let k = f, prev = fv; while (k < c + 40 && env(k) < mid) { prev = env(k); k++; }
    const cur = env(k);
    on = (k - 1 + (mid - prev) / ((cur - prev) || 1e-12) + 0.5) * hop / sr;
  }
  return Math.max(0, on + i0 / sr - 0.002);
}

// fran7 · ¿Grid desplazado de forma sistemática? Para `beats` líneas del grid (s) repartidas por el tema, el bombo
// a ±¼ de beat (findKickAttack); si hay bombo en 60 %+ de ellas y casi todos caen a la misma distancia (dispersión
// ≤ 18 ms) y esa distancia pasa de 20 ms, el grid está desplazado (gridOffsetBad). → { ms (> 0: los golpes van
// después del grid), n, of, spread, agree } o null si no se puede decir (sin bombo claro)
export const GRID_OFFSET = { ms: 20, spread: 18, agree: 0.5 };
export const gridOffsetBad = (r) => !!(r && Math.abs(r.ms) > GRID_OFFSET.ms && r.spread <= GRID_OFFSET.spread && r.agree >= GRID_OFFSET.agree);
export function gridOffset(chs, sr, beats, beatLen) {
  if (!beats || beats.length < 8 || !(beatLen > 0)) return null;
  const off = [];
  for (const t of beats) { const k = findKickAttack(chs, sr, t, beatLen / 4); if (k != null) off.push(k - t); }
  if (off.length < Math.max(6, 0.6 * beats.length)) return null;
  const s = [...off].sort((x, y) => x - y), med = s[s.length >> 1];
  const dev = off.map(v => Math.abs(v - med)).sort((x, y) => x - y);
  const spread = dev[Math.floor(dev.length * 0.75)];
  const near = dev.filter(v => v <= 0.010).length;
  return { ms: Math.round(med * 1000), n: off.length, of: beats.length, spread: Math.round(spread * 10000) / 10, agree: near / off.length };
}

// Formas de onda: vista de detalle con desplazamiento (beatgrid, cues, loops)
// y vista general de la pista completa.
import { clamp, DECK_COLORS, DECK_LIGHT } from '../util.js';
import { tempoChanges } from '../audio/grid.js';
import { TC } from './theme.js';
import { WaveGesture } from './jog-gesture.js';

// fran7: agarre de los marcadores de cue (línea ±7 px; etiqueta con el número de 18×16 px abajo) y su tooltip
export const CUE_GRAB_PX = 7;
const CUE_TAG = { w: 18, h: 16 };
export const CUE_TIP = 'Arrastra para mover el cue (con Q se pega al beat o al bombo; con Mayús, libre)';
// Ajuste «Posición del cabezal»: fracción del ancho de la onda de detalle donde se dibuja lo que suena
// (más a la izquierda = se ve más de lo que viene)
export const PLAYHEAD_POS = { left: 0.25, third: 1 / 3, center: 0.5 };
// Zoom de la onda de detalle: segundos visibles. fran8: hasta 240 s (4 min) para ver bajones largos; de cerca, 1,5 s
export const WAVE_ZOOM_MIN = 1.5, WAVE_ZOOM_MAX = 240;
// Cada cuántos beats se dibuja una línea del grid para que no queden a menos de `minPx` (1, 4, 16, 64)
export const gridStep = (pxPerBeat, minPx = 6) => { let s = 1; while (s < 64 && pxPerBeat * s < minPx) s *= 4; return s; };
export const playheadFrac = (app) => PLAYHEAD_POS[app?.settings?.playheadPos] ?? PLAYHEAD_POS.left;
// Colores de frecuencias (graves rojo, medios verde, agudos azul): se conservan en todos los temas
// colores-ok: C_HIGH es el color de los agudos de la forma de onda
// fran7: los graves se separan en BOMBO (golpe corto: rojo anaranjado vivo) y BAJO continuo (la línea de bajo entre
// bombos: violeta oscuro, que no compite con el golpe). Con un bajo gordo, antes todo era el mismo rojo y no se
// veía dónde estaba el bombo.
const C_KICK = [255, 72, 36], C_BASS = [150, 44, 178], C_MID = [60, 205, 70], C_HIGH = [45, 110, 255];
export const WAVE_COLORS = { kick: C_KICK, bass: C_BASS, mid: C_MID, high: C_HIGH };

// Graves de cada bloque separados en golpe (bombo) y sostenido (bajo). La envolvente de graves (< 220 Hz, máximo de
// cada bloque de ~6,7 ms) se alisa a 3 bloques (quita el rizado de una nota de 40-60 Hz) y su «suelo» en ±60 ms es lo
// sostenido: el bajo que sigue sonando entre golpes. Lo que sobresale del suelo es el golpe. Sin DOM (lo usan las
// pruebas). → { kick: Float32Array, bass: Float32Array } (0..255)
export function splitLows(wave) {
  const d = wave.data, n = d.length / 4, W = Math.max(2, Math.round(0.06 * (wave.rate || 150)));
  const sm = new Float32Array(n), floor = new Float32Array(n), kick = new Float32Array(n), bass = new Float32Array(n);
  for (let i = 0; i < n; i++) sm[i] = Math.max(d[Math.max(0, i - 1) * 4 + 1], d[i * 4 + 1], d[Math.min(n - 1, i + 1) * 4 + 1]);
  // mínimo en ventana deslizante (cola monótona): O(n)
  const q = new Int32Array(n); let h = 0, t = 0;
  for (let i = 0; i < n + W; i++) {
    if (i < n) { while (t > h && sm[q[t - 1]] >= sm[i]) t--; q[t++] = i; }
    const c = i - W;
    if (c >= 0) { while (q[h] < c - W) h++; floor[c] = sm[q[h]]; }
  }
  for (let i = 0; i < n; i++) { const l = d[i * 4 + 1]; bass[i] = Math.min(l, floor[i]); kick[i] = Math.max(0, sm[i] - floor[i]); }
  return { kick, bass };
}

// fran8 · Estilos de la onda (Ajustes → Reproducción → «Estilo de la onda»):
// - clear «Clara (golpes marcados)», por defecto: la mezcla entera en gris tenue y, encima, los GOLPES (lo que sobresale
//   de los graves: el bombo) en blanco cálido, con su altura relativa a los bombos fuertes del propio tema. En trance,
//   con mucho bajo y pads, el nivel total está siempre arriba y los golpes no se veían; así se ven como picos.
// - bands «Por bandas»: la de rc.12 (bombo rojo-naranja, bajo morado, medios verdes, agudos azules).
// - classic «Clásica»: la de rc.11 y anteriores (graves rojos, medios verdes, agudos azules).
export const WAVE_STYLES = { clear: 'Clara (golpes marcados)', bands: 'Por bandas (bombo, bajo, medios, agudos)', classic: 'Clásica (graves, medios, agudos)' };
export const waveStyleOf = (app) => (WAVE_STYLES[app?.settings?.waveStyle] ? app.settings.waveStyle : 'clear');
// colores-ok: gris neutro (cuerpo) y blanco cálido (golpes) de la onda clara, sin azul
export const CLEAR_COLORS = { body: '#707072', punch: '#f4efe6' };
// Capas de la onda clara (sin DOM: lo usan las pruebas) → { body, punch } (0..255 por bloque)
// El GOLPE: lo que los graves suben en 20 ms (el bombo sale del hueco del sidechain de golpe; el bajo de trance a
// contratiempo vuelve poco a poco) a la vez que los medios (el «clic» del bombo; los agudos cuentan poco porque el
// charles abierto va a contratiempo). Raíz del producto, con una caída corta (como suena un bombo), relativo a los
// golpes fuertes del tema (percentil 97) y elevado a 1,8 para que lo que no es golpe quede bajo.
// Medido en tools/onda-clara-medir.mjs: en trance el nivel total da 1,0-1,26× más alto en el golpe que medio beat
// después (por eso no se veían los picos); esta capa, 2-6,7×.
const RISE_BLK = 3, PUNCH_DECAY = 0.6, PUNCH_GAMMA = 1.8;
// bloques por píxel (150 por segundo) a partir de los que se dibuja la media cuadrática de los golpes: ~½ beat; por
// debajo cada píxel con un golpe sigue dibujando su pico (se ven los beats uno a uno)
const PUNCH_FAR_BINS = 32;
export function clearLayers(wave) {
  if (wave.clear) return wave.clear;
  const d = wave.data, n = d.length / 4;
  const rise = (i, k) => {
    let mn = 255;
    for (let j = 1; j <= RISE_BLK; j++) mn = Math.min(mn, d[Math.max(0, i - j) * 4 + k]);
    return Math.max(0, d[i * 4 + k] - mn);
  };
  const raw = new Float32Array(n);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(rise(i, 1) * (rise(i, 2) + 0.3 * rise(i, 3)));
    prev = Math.max(r, prev * PUNCH_DECAY);
    raw[i] = prev;
  }
  const s = [];
  for (let i = 0; i < n; i += 2) if (raw[i] > 1) s.push(raw[i]);
  s.sort((a, b) => a - b);
  const ref = Math.max(6, s.length ? s[Math.floor(s.length * 0.97)] : 255);
  const punch = new Uint8Array(n), body = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    punch[i] = Math.round(255 * Math.pow(Math.min(1, raw[i] / ref), PUNCH_GAMMA));
    body[i] = d[i * 4];
  }
  wave.clear = { punch, body };
  return wave.clear;
}
// Clásica (rc.11): mezcla de graves, medios y agudos
const C_LOW = [235, 45, 40];
export function colorizeClassic(wave) {
  if (wave.colorsClassic) return wave.colorsClassic;
  const d = wave.data, n = d.length / 4, colors = new Array(n);
  for (let i = 0; i < n; i++) {
    const l = d[i * 4 + 1] + 1, m = d[i * 4 + 2] * 0.9 + 1, h = d[i * 4 + 3] * 0.8 + 1, s = l + m + h;
    colors[i] = `rgb(${(l * C_LOW[0] + m * C_MID[0] + h * C_HIGH[0]) / s | 0},${(l * C_LOW[1] + m * C_MID[1] + h * C_HIGH[1]) / s | 0},${(l * C_LOW[2] + m * C_MID[2] + h * C_HIGH[2]) / s | 0})`;
  }
  wave.colorsClassic = colors;
  return colors;
}

// Precalcula un color por bloque de la forma de onda (estilo «Por bandas», rc.12)
export function colorize(wave) {
  if (wave.colors) return wave.colors;
  const d = wave.data, n = d.length / 4;
  const colors = new Array(n);
  const { kick, bass } = splitLows(wave);
  for (let i = 0; i < n; i++) {
    // pesos al cuadrado: manda la banda que más suena (colores vivos, no un gris de todas mezcladas); en el golpe
    // manda el bombo (se le resta al bajo lo que sobresale)
    const sq = (v) => v * v + 1;
    const k = sq(kick[i] * 1.6), l = sq(Math.max(0, bass[i] - 0.6 * kick[i]) * 1.1), m = sq(d[i * 4 + 2] * 0.8), h = sq(d[i * 4 + 3] * 0.7);
    const s = k + l + m + h;
    const r = (k * C_KICK[0] + l * C_BASS[0] + m * C_MID[0] + h * C_HIGH[0]) / s;
    const g = (k * C_KICK[1] + l * C_BASS[1] + m * C_MID[1] + h * C_HIGH[1]) / s;
    const b = (k * C_KICK[2] + l * C_BASS[2] + m * C_MID[2] + h * C_HIGH[2]) / s;
    colors[i] = `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  wave.colors = colors;
  return colors;
}

// Vídeos de YouTube: el audio no pasa por el motor (condiciones de uso), así que en lugar de la forma de
// onda se dibuja una barra de progreso con el cursor, los hot cues y el cue; clic = saltar a ese punto
const YT_PAD = 10;
function ytBar(w, detail) { const pad = detail ? YT_PAD : 2; return { x0: pad, len: Math.max(1, w - pad * 2) }; }
export function ytTimeAt(x, w, d, detail) {
  const b = ytBar(w, detail);
  return clamp((x - b.x0) / b.len, 0, 1) * d.duration;
}
function drawYouTube(ctx, w, h, d, detail) {
  const col = DECK_COLORS[d.idx], b = ytBar(w, detail);
  const label = detail && h >= 34;
  const bh = detail ? Math.min(24, Math.max(10, h * 0.32)) : Math.max(6, h - 12);
  const y = label ? Math.max(17, (h - bh) / 2 + 4) : (h - bh) / 2;
  const xOf = (t) => b.x0 + clamp(t / d.duration, 0, 1) * b.len;
  ctx.fillStyle = TC['wave-track'];
  ctx.fillRect(b.x0, y, b.len, bh);
  if (label) {
    ctx.font = '600 10px Inter, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = TC['wave-label'];
    ctx.fillText('▶ Vídeo de YouTube · sin forma de onda', b.x0 + 4, 12);
  }
  if (!d.duration) {
    if (detail) {
      ctx.fillStyle = TC['wave-text']; ctx.font = '11px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Esperando la duración del vídeo…', w / 2, y + bh / 2 + 4);
    }
    return;
  }
  const t = d.time, px = xOf(t);
  // parte reproducida en el color del deck; lo que queda, el mismo color muy tenue
  ctx.fillStyle = col; ctx.globalAlpha = 0.22; ctx.fillRect(b.x0, y, b.len, bh);
  ctx.globalAlpha = 0.85; ctx.fillRect(b.x0, y, px - b.x0, bh);
  ctx.globalAlpha = 1;
  if (label) {
    // tiempo / duración a la derecha, solo si cabe junto al texto (en pantallas estrechas ya lo dan ELAPSED/REMAIN)
    const s = `${fmtShort(t)} / ${fmtShort(d.duration)}`;
    ctx.font = '600 10px Inter, sans-serif';
    const lw = ctx.measureText('▶ Vídeo de YouTube · sin forma de onda').width;
    ctx.font = '600 10px "Cascadia Mono", Consolas, monospace';
    if (lw + ctx.measureText(s).width + 24 < b.len) {
      ctx.textAlign = 'right'; ctx.fillStyle = TC['wave-label'];
      ctx.fillText(s, w - b.x0 - 4, 12);
    }
  }
  // hot cues: línea a lo alto de la barra y, en la vista grande, su número debajo
  d.track.cues.forEach((c, i) => {
    if (!c) return;
    const x = Math.round(xOf(c.t));
    ctx.fillStyle = c.color;
    ctx.fillRect(x - 1, y - 3, 2, bh + 6);
    if (detail && y + bh + 15 <= h) {
      ctx.fillRect(x - 1, y + bh + 2, 14, 13);
      ctx.fillStyle = '#000'; ctx.font = '700 10px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(String(i + 1), x + 3, y + bh + 12);
    }
  });
  // cue principal: triángulo blanco encima de la barra
  const cx = xOf(d.cuePoint);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(cx - 5, y - 8); ctx.lineTo(cx + 5, y - 8); ctx.lineTo(cx, y - 1); ctx.fill();
  // cursor; en los últimos 30 s parpadea en rojo como en las pistas locales
  const warn = d.duration - t < 30 && d.playing && Math.floor(performance.now() / 400) % 2;
  ctx.fillStyle = warn ? '#f04848' : '#ffffff';
  ctx.fillRect(Math.round(px) - 1, detail ? Math.max(0, y - 10) : 0, 3, detail ? bh + 20 : h);
  if (detail) { ctx.fillStyle = col; ctx.fillRect(4, 4, 3, h - 8); }
}
function fmtShort(s) { s = Math.max(0, s || 0); return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }

// Tamaño de cada lienzo observado con ResizeObserver: leer clientWidth/clientHeight en cada frame, después
// de cambiar textos del deck, obligaba al navegador a recalcular la maquetación entera en cada frame
const sizes = new WeakMap();
const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver((entries) => {
  for (const e of entries) { const b = e.contentRect; sizes.set(e.target, { w: Math.round(b.width), h: Math.round(b.height) }); }
}) : null;
function canvasSize(c) {
  let s = sizes.get(c);
  if (!s) { s = { w: c.clientWidth, h: c.clientHeight }; sizes.set(c, s); if (ro) ro.observe(c); }
  return s;
}
// el lienzo a la resolución de la pantalla (CSS px × devicePixelRatio), nunca más
function fitCanvas(c) {
  const dpr = window.devicePixelRatio || 1;
  const { w, h } = canvasSize(c);
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h, dpr };
}
const visible = (c) => { if (!c.isConnected) return false; const s = canvasSize(c); return s.w > 0 && s.h > 0; };
// ¿se ve el elemento? (tamaño observado, sin leer la maquetación en cada frame)
export const isShown = visible;

// Zoom en segundos REALES (como en las cabinas): una pista acelerada un 3 % se dibuja un 3 % más apretada, así los
// beats de los dos decks quedan a la misma distancia en pantalla y se ve si los bombos coinciden. Se redondea al
// 0,2 % para no volver a pintar los mosaicos con cada retoque del pitch (en 6 s de onda son 12 ms como mucho)
export const tempoScale = (d) => (d && !d.isYT && d.tempo > 0 ? Math.round(d.tempo * 500) / 500 : 1);
// Deck con el que comparar la fase: el maestro del sync o, si no, el otro deck visible que suena
function phaseRef(app, d) {
  const m = app.syncMgr && app.syncMgr.master(d);
  if (m && m.playing) return m;
  const vis = (o) => !app.isDeckVisible || app.isDeckVisible(o.idx);
  return (app.decks || []).find(o => o !== d && o.track && !o.isYT && o.bpm && o.playing && vis(o)) || null;
}

// Dibuja `cols` columnas de 1 px de la onda en el estilo dado: la columna x empieza en el bloque binAt(x) y abarca
// binsPerPx bloques (de cada uno se toma el máximo). solid = color del deck (vista superior)
function drawColumns(ctx, wave, style, solid, h, cols, binAt, binsPerPx) {
  const data = wave.data, nb = data.length / 4, mid = h / 2;
  if (style === 'clear') {
    // onda clara: la mezcla en gris (o en el color del deck, arriba) más baja y tenue; los golpes en blanco cálido
    const { body, punch } = clearLayers(wave);
    ctx.globalAlpha = solid ? 0.55 : 0.8;
    ctx.fillStyle = solid || CLEAR_COLORS.body;
    for (let x = 0; x < cols; x++) {
      const tb = binAt(x); if (tb < 0 || tb >= nb) continue;
      let bv = 0; const end = Math.min(nb, Math.max(Math.floor(tb) + 1, Math.floor(tb + binsPerPx)));
      for (let k = Math.floor(tb); k < end; k++) if (body[k] > bv) bv = body[k];
      const a = (bv / 255) * (mid - 2) * 0.72;
      ctx.fillRect(x, mid - a, 1, a * 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = CLEAR_COLORS.punch;
    // de lejos (cada píxel abarca varios golpes) el máximo sería siempre un golpe y se vería un bloque blanco: ahí la
    // altura es la media cuadrática, alta donde hay bombo y baja en los bajones sin él (se ven los breaks largos)
    const far = binsPerPx >= PUNCH_FAR_BINS;
    for (let x = 0; x < cols; x++) {
      const tb = binAt(x); if (tb < 0 || tb >= nb) continue;
      let bv = 0; const start = Math.floor(tb), end = Math.min(nb, Math.max(start + 1, Math.floor(tb + binsPerPx)));
      if (far) { let s = 0; for (let k = start; k < end; k++) s += punch[k] * punch[k]; bv = Math.sqrt(s / (end - start)); }
      else for (let k = start; k < end; k++) if (punch[k] > bv) bv = punch[k];
      if (bv < 8) continue;
      const a = (bv / 255) * (mid - 2);
      ctx.fillRect(x, mid - a, 1, a * 2);
    }
    return;
  }
  const colors = style === 'classic' ? colorizeClassic(wave) : colorize(wave);
  let last = null;
  for (let x = 0; x < cols; x++) {
    const tb = binAt(x);
    if (tb < 0 || tb >= nb) continue;
    let bi = Math.floor(tb), best = bi, bv = data[bi * 4];
    const end = Math.min(nb, Math.floor(tb + binsPerPx));
    for (let k = bi + 1; k < end; k++) { const v = data[k * 4]; if (v > bv) { bv = v; best = k; } }
    const amp = (bv / 255) * (mid - 2);
    const col = solid || colors[best] || '#555';
    if (col !== last) { ctx.fillStyle = col; last = col; }
    ctx.fillRect(x, mid - amp, 1, amp * 2);
  }
}

// Forma de onda pre-dibujada por mosaicos de TILE px (CSS) para una escala (px/s), alto y color dados: al
// reproducir solo se copian 2-4 mosaicos por frame en vez de calcular y pintar cada columna
const TILE = 512;
class WaveTiles {
  constructor() { this.key = ''; this.tiles = new Map(); }
  get(wave, i, pxPerSec, h, dpr, solid, style = 'bands') {
    const key = `${pxPerSec}|${h}|${dpr}|${solid || ''}|${style}`;
    if (key !== this.key || wave !== this.wave) { this.key = key; this.wave = wave; this.tiles.clear(); }
    let c = this.tiles.get(i);
    if (c) { this.tiles.delete(i); this.tiles.set(i, c); return c; } // el más reciente, al final
    c = document.createElement('canvas');
    c.width = Math.ceil(TILE * dpr); c.height = Math.max(1, Math.round(h * dpr));
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    drawColumns(ctx, wave, style, solid, h, TILE, (x) => ((i * TILE + x) / pxPerSec) * wave.rate, wave.rate / pxPerSec);
    this.tiles.set(i, c);
    while (this.tiles.size > 12) this.tiles.delete(this.tiles.keys().next().value);
    return c;
  }
}

export class WaveDetail {
  constructor(canvas, deck, app) {
    this.c = canvas; this.deck = deck; this.app = app;
    this.isGlobal = canvas.classList.contains('wave');
    this.zoom = app.settings.waveZoom || 6; // segundos visibles
    this.wave = null;
    this.tiles = new WaveTiles();
    this.dirty = true; this.lastKey = '';
    // cualquier cambio del deck que se dibuja obliga a redibujar aunque esté parado
    for (const ev of ['track', 'cues', 'loop', 'grid', 'state', 'tempo', 'seek', 'duration']) deck.on(ev, () => { this.dirty = true; });
    this.bind();
  }
  setWave(w) { this.wave = w; this.dirty = true; }
  // Hot cue bajo el puntero; -1 si no hay. fran7: se agarra por la línea (±7 px: antes ±4, y sonando el cue se
  // mueve ~100 px/s bajo el ratón) o por su etiqueta con el número (abajo, CUE_TAG px) en todas las vistas
  cueAt(clientX, clientY) {
    const d = this.deck, m = this._map;
    if (!d.track || !m || !d.track.cues || d.isYT) return -1;
    const r = this.c.getBoundingClientRect(), x = clientX - r.left, y = clientY - r.top;
    if (x < -2 || y < -2 || x > r.width + 2 || y > r.height + 2) return -1;
    let best = -1, bd = 1e9;
    d.track.cues.forEach((c, i) => {
      if (!c) return;
      const cx = (c.t - m.t0) * m.pxPerSec;
      const onLabel = y >= m.h - CUE_TAG.h - 4 && x >= cx - 3 && x <= cx + CUE_TAG.w + 3;
      const dist = Math.abs(x - cx);
      if ((dist <= CUE_GRAB_PX || onLabel) && dist < bd) { bd = dist; best = i; }
    });
    return best;
  }
  // cursor de mover y tooltip sobre un cue (también si el ratón está quieto y el cue llega debajo al sonar)
  hoverCue(clientX, clientY) {
    const over = !!this.deck.track && !this.deck.gridEditing && clientX != null && this.cueAt(clientX, clientY) >= 0;
    if (over !== this._overCue) { this._overCue = over; this.c.classList.toggle('cue-hover', over); this.c.title = over ? CUE_TIP : ''; }
  }
  setZoom(z) { const v = clamp(z, WAVE_ZOOM_MIN, WAVE_ZOOM_MAX); if (v !== this.zoom) { this.zoom = v; this.dirty = true; } }
  bind() {
    // Arrastrar la forma de onda = scratch / búsqueda (ui/jog-gesture.js: con zona muerta, un clic no mueve)
    const g = new WaveGesture(this.deck, this.app);
    let lastX = 0, dragging = false;
    // YouTube: clic o arrastre sobre la barra de progreso = saltar a ese punto (seek del reproductor,
    // como mucho cada 120 ms mientras se arrastra)
    let ytAt = 0;
    const ytSeek = (e, force) => {
      const d = this.deck;
      if (!d.duration || (!force && performance.now() - ytAt < 120)) return;
      ytAt = performance.now();
      d.seek(ytTimeAt(e.clientX - this.c.getBoundingClientRect().left, this.c.clientWidth, d, true));
    };
    // modo «Editar grid»: arrastrar mueve la rejilla (no la reproducción); se guarda al soltar
    let gridDrag = false;
    const secPerPx = () => this.zoom * tempoScale(this.deck) / (canvasSize(this.c).w || 1);
    // fran6: arrastrar el marcador de un hot cue lo mueve (con Q se pega al beat o al golpe; con Mayús, libre)
    let cueDrag = null;
    const timeAtX = (cx) => { const m = this._map; return m ? m.t0 + (cx - this.c.getBoundingClientRect().left) / m.pxPerSec : null; };
    this.c.addEventListener('pointerdown', (e) => {
      if (!this.deck.track || e.button !== 0) return;
      dragging = true; lastX = e.clientX;
      this.c.setPointerCapture(e.pointerId);
      if (this.deck.isYT) return ytSeek(e, true);
      const hit = this.deck.gridEditing ? -1 : this.cueAt(e.clientX, e.clientY);
      if (hit >= 0 && this.deck.cueDragStart(hit)) {
        const t = timeAtX(e.clientX);
        cueDrag = { n: hit, off: t != null ? this.deck.track.cues[hit].t - t : 0 };
        this.c.classList.add('cue-dragging');
        return;
      }
      gridDrag = !!this.deck.gridEditing && this.deck.gridDragStart();
      if (!gridDrag) g.press(e.clientX);
    });
    this.c.addEventListener('pointerleave', () => { this._ptr = null; this.hoverCue(null, null); });
    this.c.addEventListener('pointermove', (e) => {
      if (!dragging) {
        // sobre un marcador: cursor de mover (se vuelve a mirar en cada frame con el ratón quieto: ver draw)
        this._ptr = { x: e.clientX, y: e.clientY };
        this.hoverCue(e.clientX, e.clientY);
        return;
      }
      if (this.deck.isYT) return ytSeek(e, false);
      if (cueDrag) { const t = timeAtX(e.clientX); if (t != null) this.deck.cueDragTo(t + cueDrag.off, e.shiftKey); return; }
      if (gridDrag) {
        // Mayús: 10 veces más fino
        const dx = e.clientX - lastX; lastX = e.clientX;
        if (dx) this.deck.gridDragMove(dx * secPerPx() * (e.shiftKey ? 0.1 : 1));
        return;
      }
      g.move(e.clientX, secPerPx());
    });
    const up = (e) => {
      if (!dragging) return;
      dragging = false;
      if (this.deck.isYT) { if (e.type === 'pointerup' && e.clientX !== lastX) ytSeek(e, true); return; }
      if (cueDrag) { cueDrag = null; this.c.classList.remove('cue-dragging'); this.deck.cueDragEnd(); this.dirty = true; return; }
      if (gridDrag) { gridDrag = false; this.deck.gridDragEnd(); return; }
      g.release();
    };
    // clic derecho: editar el grid desde la propia onda
    this.c.addEventListener('contextmenu', (e) => {
      const d = this.deck;
      if (!d.track || d.isYT || !this.app.contextMenu) return;
      e.preventDefault();
      const items = [{ label: d.gridEditing ? '✓ Terminar de editar el grid' : '✎ Editar grid', fn: () => d.toggleGridEdit() }];
      if (d.bpm) items.push(
        { label: '1 aquí (beat 1 del compás en el cabezal)', fn: () => d.downbeatHere() },
        { label: 'Deshacer el último cambio del grid', fn: () => d.undoGrid() },
        { label: 'Volver al grid del análisis', fn: () => this.app.restoreAnalysisGrid(d) });
      if (d.hasGridMarkers) items.push({ label: 'Quitar las marcas (BPM fijo)', fn: () => d.clearGridMarkers() });
      this.app.contextMenu(e, items);
    });
    this.c.addEventListener('pointerup', up);
    this.c.addEventListener('pointercancel', up);
    this.c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.app.zoomWaves(e.deltaY > 0 ? 1.15 : 1 / 1.15, this.deck.idx);
    }, { passive: false });
  }
  draw() {
    if (!visible(this.c)) return;
    const diag = this.app.perfDiag;
    if (diag) diag.waveSeen();
    const d = this.deck;
    const { w, h } = canvasSize(this.c), dpr = window.devicePixelRatio || 1;
    // fran7: lo que sale por el altavoz ahora (con la latencia de salida y la del key lock), no lo que se acaba de procesar
    const t = d.visualTime;
    // sin cambios desde el último frame (deck parado, nada tocado): no se redibuja; el tema entra en la clave
    const blink = d.duration - t < 30 && d.playing ? Math.floor(performance.now() / 400) % 2 : 0;
    const ph = playheadFrac(this.app);
    const ts = tempoScale(d);
    // marcas de beat del otro deck (el maestro o el que suena): se mueven aunque este deck esté parado
    const ref = d.track && !d.isYT && d.bpm ? phaseRef(this.app, d) : null;
    const refKey = ref ? `${ref.idx}|${Math.round(ref.visualTime * (w / this.zoom / tempoScale(ref)) * dpr)}` : '';
    // fran8 · calibrar el desfase: destello de 90 ms cada vez que un beat del grid pasa por el cabezal (con lo dibujado)
    let flash = 0;
    if (this.app.waveCalib && d.track && !d.isYT && d.bpm && d.playing) {
      const b = Math.floor(d.beatAt(t) + 1e-6);
      if (this._calB != null && b !== this._calB) this._flashAt = performance.now();
      this._calB = b;
      flash = this._flashAt && performance.now() - this._flashAt < 90 ? ((b % 4) + 4) % 4 === 0 ? 2 : 1 : 0;
    } else this._calB = null;
    const key = `${w}|${h}|${dpr}|${this.zoom}|${ts}|${ph}|${Math.round(t * (w / this.zoom / ts) * dpr)}|${refKey}|${this.app.waveLayout}|${blink}|${this.wave ? 1 : 0}|${TC['wave-bg']}|${DECK_COLORS[d.idx]}|${flash}|${waveStyleOf(this.app)}`;
    if (!this.dirty && key === this.lastKey) return;
    this.dirty = false; this.lastKey = key;
    if (diag) diag.waveDrawn();
    const { ctx } = fitCanvas(this.c);
    ctx.fillStyle = TC['wave-bg'];
    ctx.fillRect(0, 0, w, h);
    const mid = h / 2;
    if (!d.track) {
      ctx.fillStyle = TC['wave-empty']; ctx.font = '12px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`DECK ${d.idx + 1} — arrastra una pista aquí`, w / 2, mid + 4);
      return;
    }
    if (d.isYT) return drawYouTube(ctx, w, h, d, true);
    // px por segundo de PISTA (zoom en segundos reales: ver tempoScale)
    const pxPerSec = w / this.zoom / ts;
    // cabezal en `phx` (ajuste «Posición del cabezal»): todo lo demás se coloca con xOf, relativo a él
    const phx = Math.round(w * ph);
    const t0 = t - phx / pxPerSec;
    const xOf = (tt) => (tt - t0) * pxPerSec;
    this._map = { t0, pxPerSec, h }; // para arrastrar los marcadores de los cues
    if (this._ptr && d.playing) this.hoverCue(this._ptr.x, this._ptr.y); // el cue llega bajo el ratón quieto

    // forma de onda: mosaicos pre-dibujados (en la vista superior cada deck con su color identificativo;
    // en la vista «en deck», la coloración espectral real low/mid/high); lo ya reproducido, atenuado
    const wave = this.wave, style = waveStyleOf(this.app);
    if (wave) {
      const solid = this.isGlobal && this.app.waveLayout === 'superior' ? DECK_COLORS[d.idx] : null;
      const X0 = t0 * pxPerSec;
      for (let i = Math.floor(X0 / TILE); i * TILE < X0 + w; i++) {
        if (i < 0) continue;
        const tile = this.tiles.get(wave, i, pxPerSec, h, dpr, solid, style);
        ctx.drawImage(tile, Math.round((i * TILE - X0) * dpr) / dpr, 0, TILE, h);
      }
      ctx.fillStyle = TC['wave-bg']; ctx.globalAlpha = 0.45;
      ctx.fillRect(0, 0, phx, h);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = TC['wave-text']; ctx.font = '12px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Analizando…', w / 2, mid + 4);
    }

    // región de loop. fran8: sombra blanca semitransparente (la verde casi no se veía) con el borde de inicio y de fin
    // marcados: se ve en qué golpe empieza
    if (d.loop.e > d.loop.s) {
      const xs = xOf(d.loop.s), xe = xOf(d.loop.e);
      ctx.fillStyle = d.loop.on ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.07)';
      ctx.fillRect(xs, 0, xe - xs, h);
      ctx.fillStyle = d.loop.on ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.3)';
      ctx.fillRect(Math.round(xs) - 1, 0, 2, h);
      ctx.fillRect(Math.round(xe) - 1, 0, 2, h);
    }

    // beatgrid (en «Editar grid», destacado: todas las líneas de arriba abajo, compases en ámbar y numerados)
    const editing = !!d.gridEditing;
    if (d.bpm) {
      const bl = d.beatLen;
      const b0 = Math.floor(d.beatAt(t0)), b1 = Math.ceil(d.beatAt(t0 + w / pxPerSec));
      const step = gridStep(pxPerSec * bl); // fran8: de lejos, cada compás, cada 4 o cada 16 compases
      if (editing) { ctx.fillStyle = 'rgba(255,163,26,0.07)'; ctx.fillRect(0, 0, w, h); }
      for (let b = b0; b <= b1; b++) {
        if (b % step) continue;
        const x = Math.round(xOf(d.beatTime(b))) + 0.5;
        const bar = ((b % 4) + 4) % 4 === 0;
        if (editing) {
          ctx.strokeStyle = bar ? 'rgba(255,190,80,0.95)' : 'rgba(255,255,255,0.45)';
          ctx.lineWidth = bar ? 2 : 1;
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
          ctx.lineWidth = 1;
          if (bar && h >= 40) {
            const n = String(Math.floor(b / 4) + 1);
            ctx.font = '700 10px Inter, sans-serif'; ctx.textAlign = 'left';
            const tw = ctx.measureText(n).width + 6;
            ctx.fillStyle = 'rgba(255,163,26,0.9)'; ctx.fillRect(x + 1, h - 30, tw, 13);
            ctx.fillStyle = '#000'; ctx.fillText(n, x + 4, h - 20);
          }
          continue;
        }
        ctx.strokeStyle = bar ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.13)';
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, bar ? h : 8); ctx.moveTo(x, h - (bar ? 0 : 8)); ctx.lineTo(x, h); ctx.stroke();
      }
    }

    // comparación de fase: los beats del otro deck como triángulos de su color en los bordes. Si los dos temas
    // van en fase, cada triángulo cae sobre una línea del grid de este deck (y sus bombos coinciden)
    if (ref && d.bpm) {
      const rt = ref.visualTime, rs = Math.max(0.05, Math.abs(ref.speed || ref.tempo || 1));
      const realPx = w / this.zoom;                 // px por segundo real
      const span = (w / realPx) * rs;               // segundos de la pista del otro deck que caben
      const r0 = Math.floor(ref.beatAt(rt - (phx / realPx) * rs)), r1 = Math.ceil(ref.beatAt(rt + span));
      const step = gridStep(realPx * 60 / (ref.bpm * rs), 20); // (de lejos, triángulos más espaciados que el grid)
      ctx.fillStyle = DECK_COLORS[ref.idx];
      for (let b = r0; b <= r1; b++) {
        if (b % step) continue;
        const x = phx + (ref.beatTime(b) - rt) / rs * realPx;
        if (x < -6 || x > w + 6) continue;
        const s = ((b % 4) + 4) % 4 === 0 ? 6 : 4;
        ctx.beginPath(); ctx.moveTo(x - s, 0); ctx.lineTo(x + s, 0); ctx.lineTo(x, s + 1); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - s, h); ctx.lineTo(x + s, h); ctx.lineTo(x, h - s - 1); ctx.fill();
      }
    }

    // marcas del beatgrid (BPM variable): línea naranja con rombo abajo y, donde cambia el tempo,
    // una etiqueta con el BPM nuevo (y la flecha de subida/bajada)
    if (d.hasGridMarkers) {
      const g = d.track.grid;
      g.forEach((m, i) => {
        const x = Math.round(xOf(m.t)) + 0.5;
        if (x < -90 || x > w + 10) return;
        ctx.strokeStyle = '#ff9a1f'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); ctx.lineWidth = 1;
        ctx.fillStyle = '#ff9a1f';
        ctx.beginPath(); ctx.moveTo(x, h - 12); ctx.lineTo(x + 5, h - 6); ctx.lineTo(x, h); ctx.lineTo(x - 5, h - 6); ctx.fill();
        const prev = g[i - 1], changed = !prev || Math.abs(m.bpm - prev.bpm) > 0.005;
        if (!changed) return;
        const label = (prev ? (m.bpm > prev.bpm ? '▲ ' : '▼ ') : '') + m.bpm.toFixed(2) + ' BPM';
        ctx.font = '700 10px Inter, sans-serif'; ctx.textAlign = 'left';
        const tw = ctx.measureText(label).width + 10, y = Math.min(h - 30, 15);
        ctx.fillStyle = TC['wave-chip']; ctx.fillRect(x + 3, y, tw, 14);
        ctx.strokeStyle = '#ff9a1f'; ctx.strokeRect(x + 3.5, y + 0.5, tw - 1, 13);
        ctx.fillStyle = '#ffb35a'; ctx.fillText(label, x + 8, y + 11);
      });
    }

    // fran8: las secciones del análisis («Intro», «Drop 1», «Break 1», «Outro») ya no se dibujan: con otros nombres y
    // colores que los cues automáticos (1 Beat, 2 Subidón…), un «Drop 1» rojo o un «Break 1» morado junto al cue 2
    // confundían. Siguen en la pista para el Automix
    // BPM, tonalidad y energía
    if (d.bpm) {
      const info = `${d.currentBpm.toFixed(2)} BPM${d.displayKey ? ' · ' + d.displayKey : ''}${d.track.energy ? ' · ⚡' + d.track.energy : ''}`;
      ctx.font = '700 10px Inter, sans-serif'; ctx.textAlign = 'right';
      const tw = ctx.measureText(info).width + 10;
      ctx.fillStyle = TC['wave-chip']; ctx.fillRect(w - tw - 4, 2, tw, 14);
      ctx.fillStyle = DECK_LIGHT[d.idx]; ctx.fillText(info, w - 9, 12);
    }

    if (editing) {
      // el texto más largo que quepa sin pisar el BPM de la derecha
      ctx.font = '700 10px Inter, sans-serif'; ctx.textAlign = 'left';
      const room = w - 12 - (d.bpm ? ctx.measureText(`${d.currentBpm.toFixed(2)} BPM · 12A · ⚡10`).width + 30 : 0);
      const lbl = ['EDITAR GRID · arrastra la rejilla para ponerla en el bombo (Mayús: fino)', 'EDITAR GRID · arrastra la rejilla', 'EDITAR GRID']
        .find(s => ctx.measureText(s).width + 10 <= room) || 'GRID';
      const tw = ctx.measureText(lbl).width + 10;
      ctx.fillStyle = '#ffa31a'; ctx.fillRect(12, 2, tw, 14);
      ctx.fillStyle = '#000'; ctx.fillText(lbl, 17, 12);
    }

    // cue principal y hot cues
    const cx = xOf(d.cuePoint);
    if (cx > -5 && cx < w + 5) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(cx - 5, 0); ctx.lineTo(cx + 5, 0); ctx.lineTo(cx, 7); ctx.fill();
    }
    d.track.cues.forEach((c, i) => {
      if (!c) return;
      const x = xOf(c.t);
      if (c.le) { // Cue Loop: franja del loop guardado
        const xe = xOf(c.le);
        if (xe > -5 && x < w + 5) {
          ctx.fillStyle = c.color; ctx.globalAlpha = d.isCueLoopActive(c) ? 0.28 : 0.14;
          ctx.fillRect(Math.round(x), 0, Math.max(2, Math.round(xe - x)), h);
          ctx.globalAlpha = 1;
          ctx.fillRect(Math.round(xe) - 1, 0, 2, 10);
        }
      }
      if (x < -20 || x > w + 20) return;
      // fran7: etiqueta más grande (se agarra por ella) con el número del PAD que dispara este cue; el que se
      // arrastra, con borde blanco
      const dragged = d._cueDrag && d._cueDrag.n === i;
      ctx.fillStyle = c.color;
      ctx.fillRect(Math.round(x), 0, dragged ? 3 : 2, h);
      ctx.fillRect(Math.round(x), h - CUE_TAG.h, CUE_TAG.w, CUE_TAG.h);
      if (dragged) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(Math.round(x) + 0.75, h - CUE_TAG.h + 0.75, CUE_TAG.w - 1.5, CUE_TAG.h - 1.5); ctx.lineWidth = 1; }
      ctx.fillStyle = '#000'; ctx.font = '700 11px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(String(i + 1), Math.round(x) + 5, h - 4);
    });
    // Cue Loops del modo de pads Cue Loop: franja y marca superior «L1…L8»
    (d.track.cueLoops || []).forEach((c, i) => {
      if (!c) return;
      const x = xOf(c.t), xe = xOf(c.le);
      if (xe < -5 || x > w + 5) return;
      ctx.fillStyle = c.color; ctx.globalAlpha = d.isCueLoopActive(c) ? 0.28 : 0.12;
      ctx.fillRect(Math.round(x), 0, Math.max(2, Math.round(xe - x)), h);
      ctx.globalAlpha = 1;
      ctx.fillRect(Math.round(x), 0, 2, h);
      ctx.fillRect(Math.round(x), 0, 20, 13);
      ctx.fillStyle = '#000'; ctx.font = '700 9px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('L' + (i + 1), Math.round(x) + 4, 10);
    });

    // cabezal
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(phx - 1, 0, 2, h);
    ctx.fillStyle = DECK_COLORS[d.idx];
    ctx.fillRect(4, 4, 3, h - 8);
    // fran8 · destello del calibrado (más fuerte en el «1» del compás) y un cabezal ancho mientras dura
    if (flash) {
      ctx.fillStyle = flash === 2 ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.32)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(phx - 4, 0, 8, h);
    }
  }
}

// Mezcla automática prevista en este deck ({ t, len }) o null (rc.17)
function autoMark(d) {
  const app = d.app;
  if (!app || !d.track || d.isYT || !d.duration) return null;
  try { return (app.autoplay && app.autoplay.markFor(d)) || (app.automix && app.automix.markFor(d)) || null; } catch (_) { return null; }
}

export class WaveOverview {
  constructor(canvas, deck) {
    this.c = canvas; this.deck = deck; this.wave = null; this.cache = null;
    this.dirty = true; this.lastKey = '';
    for (const ev of ['track', 'cues', 'loop', 'grid', 'state', 'seek', 'duration']) deck.on(ev, () => { this.dirty = true; });
    // fran6: arrastrar el marcador de un hot cue en la vista general lo mueve (Q: al beat / golpe; Mayús: libre)
    let cueDrag = null;
    const tAt = (e) => { const r = this.c.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * this.deck.duration; };
    canvas.addEventListener('pointerdown', (e) => {
      const d = this.deck;
      const hit = e.button === 0 && d.track && !d.isYT && d.duration ? this.cueAt(e.clientX) : -1;
      if (hit >= 0 && d.cueDragStart(hit)) {
        canvas.setPointerCapture(e.pointerId);
        cueDrag = { n: hit, off: d.track.cues[hit].t - tAt(e) };
        canvas.classList.add('cue-dragging');
        return;
      }
      this.seekFrom(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (cueDrag) { this.deck.cueDragTo(tAt(e) + cueDrag.off, e.shiftKey); return; }
      if (e.buttons & 1) { this.seekFrom(e); return; }
      const over = this.cueAt(e.clientX) >= 0;
      if (over !== this._overCue) { this._overCue = over; canvas.classList.toggle('cue-hover', over); canvas.title = over ? CUE_TIP : ''; }
    });
    const end = () => { if (!cueDrag) return; cueDrag = null; canvas.classList.remove('cue-dragging'); this.deck.cueDragEnd(); };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }
  cueAt(clientX) {
    const d = this.deck;
    if (!d.track || d.isYT || !d.duration || !d.track.cues) return -1;
    const r = this.c.getBoundingClientRect(), x = clientX - r.left;
    let best = -1, bd = CUE_GRAB_PX; // fran7: ±7 px (antes ±5)
    d.track.cues.forEach((c, i) => { if (!c) return; const dist = Math.abs(x - (c.t / d.duration) * r.width - 1); if (dist <= bd) { bd = dist; best = i; } });
    return best;
  }
  seekFrom(e) {
    const d = this.deck;
    if (!d.track || !d.duration) return;
    const r = this.c.getBoundingClientRect();
    if (d.isYT) {
      // el reproductor de YouTube no admite un seek por cada movimiento del ratón
      if (e.type === 'pointermove' && performance.now() - (this.ytAt || 0) < 120) return;
      this.ytAt = performance.now();
      return d.seek(ytTimeAt(e.clientX - r.left, r.width, d, false));
    }
    d.seek(clamp((e.clientX - r.left) / r.width, 0, 1) * d.duration);
  }
  setWave(w) { this.wave = w; this.cache = null; this.dirty = true; }
  render(w, h, style) {
    const off = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1;
    off.width = Math.round(w * dpr); off.height = Math.round(h * dpr);
    const ctx = off.getContext('2d');
    ctx.scale(dpr, dpr);
    const wave = this.wave, nb = wave.data.length / 4;
    const dur = this.deck.duration || nb / wave.rate;
    const binsPerPx = (dur * wave.rate) / w;
    // fran8: en el estilo de onda elegido (en la clara, los golpes en blanco sobre la mezcla en gris)
    drawColumns(ctx, wave, style, null, h, w, (x) => x * binsPerPx, binsPerPx);
    this.cache = { canvas: off, w, h, dpr, style };
  }
  draw() {
    if (!visible(this.c)) return;
    const d = this.deck;
    const { w, h } = canvasSize(this.c), dpr = window.devicePixelRatio || 1;
    // el cursor se mueve menos de un píxel en casi todos los frames: solo se redibuja si cambia algo
    const vt = d.visualTime;
    const blink = d.duration - vt < 30 && d.playing ? Math.floor(performance.now() / 400) % 2 : 0;
    const style = waveStyleOf(d.app);
    // rc.17: dónde empezará la mezcla del Autoplay o del Automix (solo en el deck que suena con uno de ellos activo)
    const mk = autoMark(d);
    const mkKey = mk && d.duration ? `${Math.round(mk.t / d.duration * w)}-${Math.round(mk.len / d.duration * w)}` : '';
    const key = `${w}|${h}|${dpr}|${d.duration ? Math.round(vt / d.duration * w * dpr) : 0}|${blink}|${this.wave ? 1 : 0}|${style}|${TC['overview-bg']}|${mkKey}`;
    if (!this.dirty && key === this.lastKey) return;
    this.dirty = false; this.lastKey = key;
    const { ctx } = fitCanvas(this.c);
    ctx.fillStyle = TC['overview-bg'];
    ctx.fillRect(0, 0, w, h);
    if (d.track && d.isYT) return drawYouTube(ctx, w, h, d, false);
    if (!d.track || !d.duration) return;
    if (this.wave) {
      if (!this.cache || this.cache.w !== w || this.cache.h !== h || this.cache.dpr !== dpr || this.cache.style !== style) this.render(w, h, style);
      ctx.drawImage(this.cache.canvas, 0, 0, w, h);
    } else {
      ctx.fillStyle = TC['overview-empty'];
      ctx.fillRect(0, h / 2 - 3, w, 6);
    }
    const px = (vt / d.duration) * w;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, px, h);
    // marcadores
    if (d.loop.e > d.loop.s) {
      ctx.fillStyle = d.loop.on ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.18)'; // fran8: sombra blanca
      ctx.fillRect((d.loop.s / d.duration) * w, 0, Math.max(2, ((d.loop.e - d.loop.s) / d.duration) * w), h);
    }
    d.track.cues.forEach((c) => { if (c) { ctx.fillStyle = c.color; ctx.fillRect((c.t / d.duration) * w, 0, 2, h); } });
    (d.track.cueLoops || []).forEach((c) => { if (c) { ctx.fillStyle = c.color; ctx.fillRect((c.t / d.duration) * w, h - 5, Math.max(3, ((c.le - c.t) / d.duration) * w), 5); } });
    // cambios de tempo del beatgrid: marca naranja abajo
    if (d.hasGridMarkers) {
      ctx.fillStyle = '#ff9a1f';
      for (const m of tempoChanges(d.track)) { const x = (m.t / d.duration) * w; ctx.beginPath(); ctx.moveTo(x - 4, h); ctx.lineTo(x + 4, h); ctx.lineTo(x, h - 6); ctx.fill(); }
    }
    // (fran8: sin los triángulos de las secciones del análisis: ver WaveDetail.draw)
    // rc.17: mezcla automática prevista: raya discontinua en el inicio y franja arriba con lo que dura
    if (mk && Number.isFinite(mk.t) && mk.t < d.duration) {
      const x0 = (mk.t / d.duration) * w, x1 = Math.min(w, ((mk.t + (mk.len || 0)) / d.duration) * w);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(x0, 0, Math.max(2, x1 - x0), 3);
      for (let y = 0; y < h; y += 6) ctx.fillRect(x0, y, 1, 3);
    }
    // aviso de final de pista (últimos 30 s)
    const remain = d.duration - vt;
    ctx.fillStyle = remain < 30 && d.playing && Math.floor(performance.now() / 400) % 2 ? '#f04848' : '#ffffff';
    ctx.fillRect(px - 1, 0, 2, h);
  }
}

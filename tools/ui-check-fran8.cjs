// Informe FRAN8 (1.0.0-rc.13) con Electron contra `npm run web` (puerto 5180). Pistas de clics generadas en la página y,
// si está E:\Musica\Dance\Trance, la forma de onda de un tema de trance real (analizado aquí con analysis-core.js; a la
// página solo pasan datos derivados: forma de onda, BPM y grid, no el audio).
// 1. Desfase de la onda: −500…+500 con recorte visible, −/+10, se aplica al momento (0, +100, −100) y calibrado de oído.
// 2. Búsqueda global («Todo · Esta carpeta»), columna Origen, limpiar al cambiar de fuente solo con «Esta carpeta».
// 3. Zoom de lejos (hasta 4 min), rueda del ratón = zoom, enlazado entre decks.
// 4. Onda con la mano: un clic no mueve; arrastrar mueve exactamente lo que representa cada píxel.
// 5. Estilo de onda (Clara por defecto) · 6. Paleta de cues (pad = marca) · 7. Sin «Drop 1» · 9. Freno · 10. Ya puestos
// 11. Formato de grabación · 12. Buscador más grande.
// Capturas a 1280×800 en .revision/capturas-fran8/ (o NEXURA_SHOTS). Uso: npx electron tools/ui-check-fran8.cjs
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.NEXURA_SHOTS || path.join(ROOT, '..', 'nexura-dj-studio', '.revision', 'capturas-fran8');
const URL = process.env.NEXURA_URL || 'http://localhost:5180/index.html';
const REAL = 'E:\\Musica\\Dance\\Trance\\A State Of Trance (Classics The Full Unmixed Versions)-4CD-2006\\CD1\\03 - system f - out of the blue.mp3';
const wait = (ms) => new Promise(r => setTimeout(r, ms));

const track = (id, title, bpm, fb, extra = {}) => ({
  id, path: `web:${title}.wav:${bpm}`, source: 'local', title, artist: 'Prueba', album: '', genre: 'House', year: '2026', comment: '', rating: 0,
  bpm, firstBeat: fb, bpmLocked: false, gridV: 3, key: '', camelot: '8A', duration: 90, size: 1, rmsDb: -10, cues: Array(8).fill(null), loops: Array(8).fill(null),
  cueLoops: Array(8).fill(null), added: Date.now(), plays: 0, lastPlayed: 0, analyzed: true, energy: 6, sections: [], keyV: 2, keyLocked: true, ...extra
});
const KICKS = { a: [124, 0.1], b: [128, 0.23], c: [126, 0.15] };
const BEAT_C = 60 / 126;
const OLD = ['#ff3b47', '#ffa31a', '#ffd21a', '#2ee06a', '#2fd8c8', '#9ad62a', '#a35bff', '#ff4fa8']; // paleta de rc.12
const seed = (real) => {
  // «c»: 8 cues del usuario con los colores por defecto de rc.12 (se pasan a la paleta nueva) y una sección «Drop 1»
  const cues = OLD.map((color, i) => ({ t: 0.15 + (8 + i * 8) * BEAT_C, color, name: '' }));
  const t = [track('a', 'Clic 124', 124, 0.1), track('b', 'Clic 128', 128, 0.23),
    track('c', 'Con cues 126', 126, 0.15, { cues, sections: [{ t: 20, type: 'drop', label: 'Drop 1' }, { t: 40, type: 'break', label: 'Break 1' }] })];
  if (real) t.push(track('real', 'Out of the blue (tema real)', real.bpm, real.firstBeat, { artist: 'System F', duration: real.duration, grid: real.grid || null, key: 'Am', camelot: '8A' }));
  return t;
};
const SETTINGS = { welcomeDone: true, screenView: 'mix', viewDefaultV2: true, libView: 'all', waveLayout: 'deck', autoAnalyze: false, autoGain: false, lastVersion: '9.9.9', aiAutoCues: false, loadProtect: 'off' };
const DAY = 86400000;

const load = async (win) => { for (let i = 0; i < 4; i++) { try { await win.loadURL(URL); return; } catch (e) { await wait(800); } } throw new Error('no se pudo cargar ' + URL); };
const js = (win, code) => win.webContents.executeJavaScript(code, true).catch(e => ({ error: String(e && e.message || e) }));
async function shot(win, name) {
  win.webContents.invalidate();
  await wait(500);
  fs.writeFileSync(path.join(OUT, name + '.png'), (await win.webContents.capturePage()).toPNG());
  console.log('captura', name);
}
async function crop(win, sel, name, scale = 1) {
  const rc = await js(win, `(() => { const e = ${sel}; if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), width: Math.round(b.width), height: Math.round(b.height) }; })()`);
  if (!rc || !rc.width) return;
  win.webContents.invalidate(); await wait(400);
  const img = await win.webContents.capturePage(rc);
  fs.writeFileSync(path.join(OUT, name + '.png'), (scale !== 1 ? img.resize({ width: Math.round(rc.width * scale), quality: 'best' }) : img).toPNG());
  console.log('captura', name);
}
function mouse(win, type, x, y, modifiers = [], button = 'left') { win.webContents.sendInputEvent({ type, x: Math.round(x), y: Math.round(y), button, clickCount: 1, modifiers }); }
const PREPARE = (kicks, real) => `(async () => {
  const A = nexuraApp, ctx = A.engine.ctx, sr = ctx.sampleRate, K = ${JSON.stringify(kicks)};
  const { computeWaveform } = await import('/js/analysis/analysis-core.js');
  for (const [id, [bpm, fb]] of Object.entries(K)) {
    const N = sr * 90, buf = ctx.createBuffer(2, N, sr), L = buf.getChannelData(0);
    for (let b = 0, x = fb; x < 89.5; b++, x = fb + b * 60 / bpm) {
      const i0 = Math.round(x * sr), acc = b % 4 ? 0.6 : 1;
      for (let k = 0; k < sr * 0.12 && i0 + k < N; k++) { const tt = k / sr; L[i0 + k] += acc * (0.55 * Math.sin(2 * Math.PI * (60 + 90 * Math.exp(-tt * 40)) * tt) * Math.exp(-tt * 18) + (tt < 0.003 ? 0.5 * Math.sin(2 * Math.PI * 2000 * tt) : 0)); }
    }
    buf.getChannelData(1).set(L);
    const w = computeWaveform(L, sr);
    A.analyzer.waves.set(id, { data: w.data, rate: w.rate });
    A.bufferCache.set(id, buf);
  }
  const R = ${real ? JSON.stringify({ wave: real.wave, rate: real.rate, duration: real.duration }) : 'null'};
  if (R) {
    const bin = atob(R.wave), data = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
    A.analyzer.waves.set('real', { data, rate: R.rate });
    A.bufferCache.set('real', ctx.createBuffer(1, Math.ceil(R.duration * 8000), 8000)); // sin audio: solo la duración
  }
  A.decode = async (t) => A.bufferCache.get(t.id);
  A.engine.setMaster(0.15);
  return [...Object.keys(K), ...(R ? ['real'] : [])];
})()`;

const report = { ok: true, errors: [] };
const check = (name, cond, extra) => { if (!cond) report.ok = false; console.log(`${cond ? '✓' : '✗'} ${name}${!cond && extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 600) : ''}`); };

async function boot(win, real) {
  await load(win);
  const history = [{ id: 'old', date: Date.now() - 3 * DAY, entries: [{ id: 'b', title: 'Clic 128', artist: 'Prueba', bpm: 128, key: '8A', deck: 0, time: Date.now() - 3 * DAY }] }];
  const crates = [{ id: 'cal', name: 'Calentamiento', ids: ['a', 'b'], created: 1, parent: null }, { id: 'tr', name: 'Trance', ids: real ? ['real'] : ['c'], created: 2, parent: null }];
  await js(win, `localStorage.clear(); localStorage.setItem('nexura_library', ${JSON.stringify(JSON.stringify({ version: 1, tracks: seed(real), crates, smart: [], history, prepare: [], ytPlaylists: [] }))}); localStorage.setItem('nexura_settings', ${JSON.stringify(JSON.stringify(SETTINGS))}); true`);
  await load(win);
  await wait(2500);
  await js(win, `document.querySelector('.start-overlay')?.remove(); document.querySelectorAll('.modal-ov').forEach(m => m.remove()); nexuraApp.engine.resume(); true`);
}

async function realTrack() {
  if (!fs.existsSync(REAL)) return null;
  const code = `const u = (p) => ${JSON.stringify(pathToFileURL(ROOT).href)} + '/' + p;
    const { hasFfmpeg, decodeMono } = await import(u('tools/beat-medir.mjs'));
    if (!hasFfmpeg()) { console.log('null'); process.exit(0); }
    const { analyze } = await import(u('src/js/analysis/analysis-core.js'));
    const x = decodeMono(${JSON.stringify(REAL)}, 44100), r = analyze(x, 44100, {});
    console.log(JSON.stringify({ bpm: r.bpm, firstBeat: r.firstBeat, grid: r.grid && r.grid.length > 1 ? r.grid : null, duration: x.length / 44100, wave: Buffer.from(r.wave).toString('base64'), rate: r.waveRate }));`;
  const r = require('child_process').spawnSync('node', ['--input-type=module', '-e', code], { encoding: 'utf8', maxBuffer: 1 << 28 });
  try { return JSON.parse((r.stdout || '').trim().split('\n').pop()); } catch (e) { console.log('⚠ tema real no disponible:', (r.stderr || e.message).slice(0, 200)); return null; }
}
const closeModals = `(() => { document.querySelectorAll('.modal-ov').forEach(m => m.remove()); nexuraApp.settingsUI.body = null; return true; })()`;

app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const real = await realTrack();
  const win = new BrowserWindow({ width: 1280, height: 800, useContentSize: true, show: false, paintWhenInitiallyHidden: true, webPreferences: { backgroundThrottling: false, offscreen: true } });
  win.webContents.on('console-message', (_e, level, message, line, src) => { if (level >= 3 && !/favicon|ERR_FILE_NOT_FOUND|Failed to load resource/.test(message)) report.errors.push(`${message} (${path.basename(src || '')}:${line})`); });
  try {
    await boot(win, real);
    const prep = await js(win, PREPARE(KICKS, real));
    check(`Pistas preparadas (${Array.isArray(prep) ? prep.join(', ') : JSON.stringify(prep)})`, Array.isArray(prep) && prep.length >= 3, prep);

    // ================================================================ ajustes por defecto
    const def = await js(win, `(async () => { const S = nexuraApp.settingsUI; S.open('play'); await new Promise(r => setTimeout(r, 400));
      const st = document.querySelector('#set-wave-style'); const r = { style: st && st.value, opts: st && [...st.options].map(o => o.textContent) };
      S.tab = 'audio'; S.render(); await new Promise(r => setTimeout(r, 500));
      const off = document.querySelector('#set-wave-offset'), rec = document.querySelector('#set-rec-format');
      Object.assign(r, { offMin: off && off.min, offMax: off && off.max, calib: !!document.querySelector('#set-wave-calib'), rec: rec && rec.value, recOpts: rec && [...rec.options].map(o => o.textContent) });
      return r; })()`);
    check(`Ajustes → Reproducción: «Estilo de la onda» en «Clara (golpes marcados)» (${def && def.opts && def.opts.join(' / ')})`, def && def.style === 'clear' && def.opts.length === 3, def);
    check('Ajustes → Grabación: «Formato» MP3 320 por defecto (MP3 320 / MP3 192 / WAV)', def && def.rec === 'mp3-320' && def.recOpts.length === 3, def);
    check('Ajustes → Audio: «Desfase de la onda» de −500 a +500, con «Calibrar de oído…»', def && def.offMin === '-500' && def.offMax === '500' && def.calib, def);

    // ================================================================ 1. desfase de la onda
    const clip = await js(win, `(async () => { const i = document.querySelector('#set-wave-offset'); i.value = '800'; i.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 100));
      const a = { v: nexuraApp.settings.waveOffsetMs, shown: i.value, note: document.querySelector('#set-wave-offset-note').textContent };
      document.querySelector('#set-wave-offset-minus').click(); await new Promise(r => setTimeout(r, 50)); a.minus = nexuraApp.settings.waveOffsetMs;
      i.value = '-400'; i.dispatchEvent(new Event('change')); a.neg = nexuraApp.settings.waveOffsetMs; return a; })()`);
    check(`Desfase 800 → se recorta a 500 y se ve («${clip && clip.note}»); −10 → 490; −400 se guarda tal cual`, clip && clip.v === 500 && clip.shown === '500' && /Recortado/.test(clip.note) && clip.minus === 490 && clip.neg === -400, clip);
    await shot(win, 'desfase-onda-ajuste-1280x800');
    await js(win, `nexuraApp.setSetting('waveOffsetMs', 0); true`);
    await js(win, closeModals);
    await js(win, `nexuraApp.loadToDeck('c', 0)`); await wait(1000);
    const shift = await js(win, `new Promise(res => { const A = nexuraApp, d = A.decks[0]; d.seek(10); d.play(); setTimeout(() => {
      const r = {}; for (const off of [0, 100, -100, 0]) { A.setSetting('waveOffsetMs', off); r[off] = (r[off] || []).concat([(d.time - d.visualTime) / d.speed * 1000]); }
      res({ d100: r[100][0] - r[0][0], dm100: r[-100][0] - r[0][0], back: r[0][1] - r[0][0] }); }, 1500); })`);
    check(`Sonando, el desfase se aplica al momento y desplaza la onda exactamente: +100 → ${shift && shift.d100.toFixed(1)} ms, −100 → ${shift && shift.dm100.toFixed(1)} ms`, shift && Math.abs(shift.d100 - 100) < 3 && Math.abs(shift.dm100 + 100) < 3 && Math.abs(shift.back) < 3, shift);
    // calibrado: barra flotante, destello en cada beat, +10
    await js(win, `(async () => { const S = nexuraApp.settingsUI; S.open('audio'); await new Promise(r => setTimeout(r, 400)); document.querySelector('#set-wave-calib').click(); return true; })()`);
    await wait(1200);
    const cal = await js(win, `(() => { const A = nexuraApp; const w = A.deckUIs[0].waveDetail; return { bar: !!document.querySelector('#calib-bar'), modal: !!document.querySelector('.modal-ov'), on: !!A.waveCalib, flashes: !!(w._flashAt || A.waves[0]._flashAt) }; })()`);
    check('«Calibrar de oído…»: cierra los ajustes, barra con −10/+10 sobre las ondas y la onda destella en cada beat', cal && cal.bar && !cal.modal && cal.on && cal.flashes, cal);
    // captura justo en un destello
    await js(win, `new Promise(res => { const w = nexuraApp.deckUIs[0].waveDetail; const t = () => (w._flashAt && performance.now() - w._flashAt < 30 ? res(true) : setTimeout(t, 2)); t(); })`);
    await shot(win, 'desfase-onda-calibrado-1280x800');
    await js(win, `document.querySelector('#calib-plus').click(); true`);
    const cal2 = await js(win, `(() => { const v = nexuraApp.settings.waveOffsetMs; document.querySelector('#calib-done').click(); return { v, bar: !!document.querySelector('#calib-bar'), on: !!nexuraApp.waveCalib }; })()`);
    check('Calibrado: +10 sube el desfase a 10 ms y «Listo» quita la barra', cal2 && cal2.v === 10 && !cal2.bar && !cal2.on, cal2);
    await js(win, `(() => { nexuraApp.setSetting('waveOffsetMs', 0); nexuraApp.decks[0].pause(); return true; })()`);

    // ================================================================ 6/7. paleta de cues, sin «Drop 1»
    await wait(400);
    const pal = await js(win, `(async () => { const { CUE_COLORS } = await import('/js/util.js'); const d = nexuraApp.decks[0];
      const pads = [...document.querySelectorAll('#deck0 .pads .pad')].slice(0, 8).map(p => p.style.getPropertyValue('--pad').trim().toLowerCase());
      return { cues: d.track.cues.map(c => c && c.color), pads, pal: CUE_COLORS, saved: nexuraApp.library.get('c').cues.map(c => c && c.color) }; })()`);
    check('Cues con el color por defecto de rc.12 → paleta nueva (8 colores distintos), igual en el pad y en la marca de la onda, y guardado',
      pal && pal.cues.every((c, i) => c === pal.pal[i]) && new Set(pal.cues).size === 8 && pal.saved.every((c, i) => c === pal.pal[i]) && pal.pads.filter(Boolean).every(p => pal.pal.includes(p)), pal);
    await js(win, `(() => { const d = nexuraApp.decks[0]; d.seek(d.track.cues[1].t - 1); nexuraApp.zoomWaves(16 / nexuraApp.waveZoomOf(0)); return true; })()`); await wait(500);
    await shot(win, 'paleta-cues-1280x800');
    await crop(win, `document.querySelector('#deck0 .pads')`, 'paleta-cues-pads', 2);
    // las secciones del análisis («Drop 1», «Break 1») ya no se dibujan: se espía fillText en la onda
    const sec = await js(win, `new Promise(res => { const d = nexuraApp.decks[0]; d.seek(18); const w = nexuraApp.deckUIs[0].waveDetail; const ctx = w.c.getContext('2d'); const txt = []; const f = ctx.fillText; ctx.fillText = function (s, ...a) { txt.push(String(s)); return f.call(this, s, ...a); }; w.dirty = true; setTimeout(() => { ctx.fillText = f; res(txt); }, 300); })`);
    check('La onda ya no pinta las secciones del análisis («Drop 1», «Break 1»)', Array.isArray(sec) && !sec.some(s => /Drop|Break/.test(s)), sec);
    await js(win, `nexuraApp.zoomWaves(6 / nexuraApp.waveZoomOf(0)); true`);

    // ================================================================ 4. onda con la mano
    await js(win, `(() => { const d = nexuraApp.decks[0]; d.seek(30); return true; })()`); await wait(400);
    const wv = await js(win, `(() => { const w = nexuraApp.deckUIs[0].waveDetail; const b = w.c.getBoundingClientRect(); return { x: b.left + b.width * 0.6, y: b.top + b.height * 0.5, pps: w._map && w._map.pxPerSec }; })()`);
    const t0 = await js(win, 'nexuraApp.decks[0].time');
    mouse(win, 'mouseMove', wv.x, wv.y); mouse(win, 'mouseDown', wv.x, wv.y); await wait(60); mouse(win, 'mouseUp', wv.x, wv.y); await wait(300);
    const t1 = await js(win, 'nexuraApp.decks[0].time');
    check(`Un clic en la onda (parado) no mueve nada (${((t1 - t0) * 1000).toFixed(1)} ms)`, Math.abs(t1 - t0) < 0.002, { t0, t1 });
    mouse(win, 'mouseDown', wv.x, wv.y); await wait(40);
    for (let k = 1; k <= 20; k++) { mouse(win, 'mouseMove', wv.x - 2 * k, wv.y, ['leftButtonDown']); await wait(15); }
    mouse(win, 'mouseUp', wv.x - 40, wv.y); await wait(600);
    const t2 = await js(win, 'nexuraApp.decks[0].time');
    const exp = 40 / wv.pps;
    check(`Arrastrar 40 px la onda (parado) mueve exactamente lo que representan: ${((t2 - t1) * 1000).toFixed(1)} ms (esperado ${(exp * 1000).toFixed(1)})`, Math.abs((t2 - t1) - exp) < exp * 0.06, { t1, t2, exp });

    // ================================================================ 5. estilo de onda (antes / después) con trance
    if (real) {
      await js(win, `(async () => { const A = nexuraApp; await A.loadToDeck('real', 0); await A.loadToDeck('c', 1); return true; })()`); await wait(1500);
      await js(win, `(() => { const d = nexuraApp.decks[0]; d.seek(d.duration * 0.55); nexuraApp.zoomWaves(8 / nexuraApp.waveZoomOf(0)); return true; })()`); await wait(500);
      for (const [style, name] of [['bands', 'onda-trance-antes-por-bandas'], ['clear', 'onda-trance-despues-clara'], ['classic', 'onda-trance-clasica']]) {
        await js(win, `nexuraApp.setSetting('waveStyle', '${style}'); true`); await wait(500);
        await shot(win, name + '-1280x800');
        await crop(win, `nexuraApp.deckUIs[0].waveDetail.c`, name + '-detalle-x2', 2);
      }
      await js(win, `(() => { nexuraApp.setSetting('waveStyle', 'clear'); nexuraApp.setWaveLayout('superior'); return true; })()`); await wait(500);
      await shot(win, 'onda-trance-clara-vista-superior-1280x800');
      await crop(win, `nexuraApp.waves[0].c`, 'onda-trance-clara-vista-superior-detalle', 1);
      await js(win, `nexuraApp.setWaveLayout('deck'); true`);
    } else console.log('⚠ sin el tema de trance (E:\\Musica): sin capturas de la onda antes/después');

    // ================================================================ 3. zoom de lejos, rueda, enlazado
    const zz = await js(win, `(async () => { const A = nexuraApp; A.zoomWaves(1000); await new Promise(r => setTimeout(r, 300));
      const far = { z0: A.waveZoomOf(0), z1: A.waveZoomOf(1), lbl: document.querySelector('#wave-zoom-lbl').textContent, waves: A.decks.map((_, i) => A.deckWaves(i).map(w => w.zoom)) };
      const c = A.deckUIs[0].waveDetail.c; c.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }));
      far.wheel = A.waveZoomOf(0); far.wheel1 = A.waveZoomOf(1); return far; })()`);
    check(`Zoom de lejos: hasta 4 min a la vista («${zz && zz.lbl}»), en los dos decks (enlazado)`, zz && zz.z0 === 240 && zz.z1 === 240 && zz.lbl === '4:00' && zz.waves.flat().every(z => z === 240), zz);
    check(`Rueda del ratón sobre la onda = zoom (240 → ${zz && zz.wheel.toFixed(0)} s), y sigue enlazado`, zz && zz.wheel < 240 && zz.wheel === zz.wheel1, zz);
    await js(win, `(() => { const A = nexuraApp; A.setScreenView('lib'); A.setWaveLayout('superior'); A.zoomWaves(1000); return true; })()`);
    await js(win, `(() => { const [a, b] = nexuraApp.decks; a.seek(a.duration * 0.3); a.play(); b.seek(20); b.play(); return true; })()`); await wait(800);
    // fps con 4 min a la vista y dos decks sonando
    const fps = await js(win, `new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); })`);
    check(`Con 4 min a la vista y dos decks sonando la interfaz va fluida (${fps && fps.toFixed(0)} fps)`, fps > 40, fps);
    await shot(win, 'zoom-de-lejos-4min-1280x800');
    await js(win, `(() => { const A = nexuraApp; A.decks.forEach(d => d.playing && d.pause()); A.zoomWaves(6 / A.waveZoomOf(0)); A.setWaveLayout('deck'); return true; })()`);

    // ================================================================ 9. freno
    const br = await js(win, `(async () => { const A = nexuraApp; A.setScreenView('mix'); await new Promise(r => setTimeout(r, 300)); const U = A.fxUI[0], s = A.fxUnits[0].slots[0];
      s.setEffect('braker'); U.refresh(); const k = U.slots ? U.slots[0].k : null; const vals = [];
      for (const v of [0, 0.5, 1]) { s.setParam(v); U.refresh(); vals.push(document.querySelector('#fx1 .fx-knob .knob-val').textContent); }
      s.setParam(0.5); U.refresh(); return { vals, title: document.querySelector('#fx1 .fx-knob').title }; })()`);
    check(`Freno: bajo el mando se ve cuánto tarda en pararse (${br && br.vals && br.vals.join(' / ')})`, br && JSON.stringify(br.vals) === JSON.stringify(['0,2 s', '1,4 s', '10 s']) && /seco/.test(br.title), br);
    await js(win, `(async () => { const A = nexuraApp; A.setScreenView('lib'); await new Promise(r => setTimeout(r, 300)); if (document.querySelector('#fxbar').hidden) A.togglePanel('fx'); A.fxUnits[0].slots[0].setParam(0.5); A.fxUI[0].refresh(); return true; })()`); await wait(500);
    await crop(win, `document.querySelector('#fx1')`, 'freno-mando-fx', 2);
    await shot(win, 'freno-1280x800');
    await js(win, `(() => { const A = nexuraApp; if (!document.querySelector('#fxbar').hidden) A.togglePanel('fx'); return true; })()`);

    // ================================================================ 2/10/12. búsqueda global, ya puestos, buscador
    await js(win, `(async () => { const A = nexuraApp; A.setScreenView('lib'); A.library.logPlay(A.library.get('a'), 0); await new Promise(r => setTimeout(r, 300)); A.libraryUI.setView('crate:cal'); return true; })()`); await wait(600);
    const sb = await js(win, `(() => { const i = nexuraApp.libraryUI.searchIn, b = i.getBoundingClientRect(); return { h: Math.round(b.height), w: Math.round(b.width), fs: getComputedStyle(i).fontSize, scope: [...document.querySelectorAll('.scope-btn')].map(e => e.textContent + (e.classList.contains('on') ? '*' : '')) }; })()`);
    check(`Buscador más grande (${sb && sb.w}×${sb && sb.h} px, ${sb && sb.fs}) con «Todo · Esta carpeta» y Todo por defecto`, sb && sb.h >= 30 && sb.w >= 150 && JSON.stringify(sb.scope) === JSON.stringify(['Todo*', 'Esta carpeta']), sb);
    const marks = await js(win, `(() => { const r = {}; for (const row of document.querySelectorAll('#library .row-t')) { const t = nexuraApp.libraryUI.rows[+row.dataset.i]; r[t.id] = row.querySelector('.st') ? row.querySelector('.st').className : ''; } return r; })()`);
    check('Ya puestos: «Clic 124» sonó en esta sesión (marca clara) y «Clic 128» en otra (marca suave)', marks && /played-now/.test(marks.a) && /played-ever/.test(marks.b), marks);
    await shot(win, 'temas-ya-puestos-1280x800');
    const q = real ? 'blue' : 'cues';
    const gs = await js(win, `(async () => { const U = nexuraApp.libraryUI; U.searchIn.value = '${q}'; U.searchIn.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 500));
      const rows = U.rows.map(t => t.id), origin = [...document.querySelectorAll('#library .row-t .c-origin')].map(e => e.textContent), head = [...U.head.children].map(h => h.textContent);
      return { rows, origin, title: U.viewTitle.textContent, head }; })()`);
    const want = real ? 'real' : 'c';
    check(`Búsqueda en «Todo» desde la crate «Calentamiento»: encuentra «${q}» en otra crate y la columna Origen dice de dónde viene (${gs && gs.origin.join(', ')})`, gs && gs.rows.includes(want) && gs.origin.some(o => /Trance/.test(o)) && gs.head.some(h => /Origen/.test(h)), gs);
    await shot(win, 'busqueda-global-origen-1280x800');
    const here = await js(win, `(async () => { const U = nexuraApp.libraryUI; document.querySelector('.scope-btn[data-scope="here"]').click(); await new Promise(r => setTimeout(r, 300)); const a = U.rows.map(t => t.id);
      document.querySelector('.scope-btn[data-scope="all"]').click(); await new Promise(r => setTimeout(r, 300)); const b = U.rows.map(t => t.id);
      U.setView('all'); await new Promise(r => setTimeout(r, 300)); const c = { text: U.searchIn.value, rows: U.rows.map(t => t.id) };
      document.querySelector('.scope-btn[data-scope="here"]').click(); await new Promise(r => setTimeout(r, 200)); U.setView('crate:cal'); await new Promise(r => setTimeout(r, 300));
      const d = { text: U.searchIn.value, rows: U.rows.length }; document.querySelector('.scope-btn[data-scope="all"]').click(); return { here: a, all: b, keep: c, cleared: d }; })()`);
    check('«Esta carpeta» busca solo en la crate abierta; «Todo» vuelve a buscar en todo', here && !here.here.includes(want) && here.all.includes(want), here);
    check('Con «Todo», cambiar de carpeta mantiene la búsqueda; con «Esta carpeta», el buscador se limpia', here && here.keep.text === q && here.keep.rows.includes(want) && here.cleared.text === '' && here.cleared.rows === 2, here);
    await js(win, `(() => { const U = nexuraApp.libraryUI; U.searchIn.value = ''; U.searchIn.dispatchEvent(new Event('input')); return true; })()`); await wait(300);
  } catch (e) {
    report.ok = false; console.log('✗ error', e && e.stack || e);
  }
  if (report.errors.length) { console.log('Errores de consola:', report.errors.slice(0, 8)); }
  console.log(report.ok && !report.errors.length ? 'FRAN8: todo correcto' : 'FRAN8: hay fallos');
  app.exit(report.ok && !report.errors.length ? 0 : 1);
});

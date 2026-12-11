// Informe FRAN7 (1.0.0-rc.12) con Electron contra `npm run web` (puerto 5180). Pistas de clics generadas en la página
// (bombo en cada beat, acentuado en el 1 del compás) y, si está E:\Musica\Dance, la forma de onda y los cues de un tema
// real (analizado aquí con analysis-core.js; a la página solo pasan datos derivados: forma de onda y BPM, no el audio).
// 1. SYNC a compás en la app: B parado en un «1», A sonando en el tiempo 2,4 de su compás, play en B → los «1» juntos.
// 2. Arrastrar cues en TODAS las vistas de onda (superior, en el deck y la general) y a dos tamaños de ventana, por la
//    etiqueta y por la línea, parado y sonando; cursor de mover y tooltip «Arrastra para mover el cue».
// 3. Número = pad: los cues automáticos (v5) de un tema real se numeran 1, 2, 3, 4 en orden y van a ese pad.
// 4. La onda separa bombo y bajo (captura) · 5. La onda se dibuja con la latencia de salida y el ajuste manual.
// 6. Aviso «El grid de este tema parece desplazado X ms · Corregir»: aparece, corrige, se deshace.
// Capturas a 1280×800 en .revision/capturas-fran7/ (o NEXURA_SHOTS). Uso: npx electron tools/ui-check-fran7.cjs
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.NEXURA_SHOTS || path.join(ROOT, '..', 'nexura-dj-studio', '.revision', 'capturas-fran7');
const URL = process.env.NEXURA_URL || 'http://localhost:5180/index.html';
const REAL = path.join('E:\\Musica\\Dance', 'Años 90\\90\'s Dance Hits\\chasis - happy people (makina90).mp3');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

const track = (id, title, bpm, fb, extra = {}) => ({
  id, path: `web:${title}.wav:${bpm}`, source: 'local', title, artist: 'Prueba', album: '', genre: 'House', year: '2026', comment: '', rating: 0,
  bpm, firstBeat: fb, bpmLocked: false, gridV: 3, key: '', camelot: '8A', duration: 90, size: 1, rmsDb: -10, cues: Array(8).fill(null), loops: Array(8).fill(null),
  cueLoops: Array(8).fill(null), added: Date.now(), plays: 0, lastPlayed: 0, analyzed: true, energy: 6, sections: [], ...extra
});
// pistas de clics: [bpm, primer beat del audio]; «g» tiene el grid 40 ms tarde respecto a sus bombos
const KICKS = { a: [124, 0.1], b: [128, 0.23], c: [126, 0.15], g: [125, 0.15] };
const BEAT_C = 60 / 126;
const seed = (real) => {
  const cues = Array(8).fill(null);
  cues[0] = { t: 0.15 + 16 * BEAT_C, color: '#2ec4b6', name: '1 Beat', auto: true, autoV: 5 };
  cues[1] = { t: 0.15 + 48 * BEAT_C, color: '#a35bff', name: '2 Subidón', auto: true, autoV: 5 };
  cues[2] = { t: 0.15 + 96 * BEAT_C, color: '#ff3b47', name: '3 Principal', auto: true, autoV: 5 };
  const t = [track('a', 'Clic 124', 124, 0.1), track('b', 'Clic 128', 128, 0.23), track('c', 'Con cues 126', 126, 0.15, { cues }), track('g', 'Grid desplazado 125', 125, 0.19)];
  // (tonalidad fijada: si no, al cargarlo se reanalizaría la tonalidad con el búfer mudo y se perdería la onda)
  if (real) t.push(track('real', 'Happy People (tema real)', real.bpm, real.firstBeat, { artist: 'Chasis', duration: real.duration, grid: real.grid || null, keyV: 2, keyLocked: true, key: 'Am', camelot: '8A' }));
  return t;
};
const SETTINGS = { welcomeDone: true, screenView: 'mix', viewDefaultV2: true, libView: 'all', waveLayout: 'superior', autoAnalyze: false, autoGain: false, lastVersion: '9.9.9', aiAutoCues: false, loadProtect: 'off' };

const load = async (win) => { for (let i = 0; i < 4; i++) { try { await win.loadURL(URL); return; } catch (e) { await wait(800); } } throw new Error('no se pudo cargar ' + URL); };
const js = (win, code) => win.webContents.executeJavaScript(code, true).catch(e => ({ error: String(e && e.message || e) }));
async function shot(win, name) {
  win.webContents.invalidate();
  await wait(500);
  fs.writeFileSync(path.join(OUT, name + '.png'), (await win.webContents.capturePage()).toPNG());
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
  await js(win, `localStorage.clear(); localStorage.setItem('nexura_library', ${JSON.stringify(JSON.stringify({ version: 1, tracks: seed(real), crates: [], smart: [], history: [], prepare: [], ytPlaylists: [] }))}); localStorage.setItem('nexura_settings', ${JSON.stringify(JSON.stringify(SETTINGS))}); true`);
  await load(win);
  await wait(2500);
  await js(win, `document.querySelector('.start-overlay')?.remove(); document.querySelectorAll('.modal-ov').forEach(m => m.remove()); nexuraApp.engine.resume(); true`);
}

// tema real: análisis en este proceso (Node) → solo BPM, grid y forma de onda (base64) a la página
async function realTrack() {
  if (!fs.existsSync(REAL)) return null;
  // (en un node aparte: el proceso principal de Electron no carga los módulos ES de src/ sin "type": "module")
  const code = `const u = (p) => ${JSON.stringify(pathToFileURL(ROOT).href)} + '/' + p;
    const { hasFfmpeg, decodeMono } = await import(u('tools/beat-medir.mjs'));
    if (!hasFfmpeg()) { console.log('null'); process.exit(0); }
    const { analyze } = await import(u('src/js/analysis/analysis-core.js'));
    const x = decodeMono(${JSON.stringify(REAL)}, 44100), r = analyze(x, 44100, {});
    console.log(JSON.stringify({ bpm: r.bpm, firstBeat: r.firstBeat, grid: r.grid && r.grid.length > 1 ? r.grid : null, duration: x.length / 44100, wave: Buffer.from(r.wave).toString('base64'), rate: r.waveRate }));`;
  const r = require('child_process').spawnSync('node', ['--input-type=module', '-e', code], { encoding: 'utf8', maxBuffer: 1 << 28 });
  try { return JSON.parse((r.stdout || '').trim().split('\n').pop()); } catch (e) { console.log('⚠ tema real no disponible:', (r.stderr || e.message).slice(0, 200)); return null; }
}

// posición en pantalla de un cue en una vista de onda: { x, yLabel, yLine } o null
const CUEPOS = (which, n) => `(() => {
  const A = nexuraApp, d = A.decks[0], c = d.track && d.track.cues[${n}]; if (!c) return null;
  if (${JSON.stringify(which)} === 'general') { const el = document.querySelector('#deck0 canvas.overview'); const b = el.getBoundingClientRect(); if (!b.width) return null; return { x: b.left + c.t / d.duration * b.width + 1, yLabel: b.top + b.height / 2, yLine: b.top + b.height / 2, w: b.width, h: b.height }; }
  const w = ${JSON.stringify(which)} === 'superior' ? A.waves[0] : A.deckUIs[0].waveDetail;
  const b = w.c.getBoundingClientRect(), m = w._map; if (!m || !b.width || !b.height) return null;
  return { x: b.left + (c.t - m.t0) * m.pxPerSec, yLabel: b.top + b.height - 6, yLine: b.top + b.height * 0.45, pps: m.pxPerSec, w: b.width, h: b.height };
})()`;
const CUET = (n) => `(() => { const c = nexuraApp.decks[0].track.cues[${n}]; return c ? { t: c.t, name: c.name, auto: !!c.auto } : null; })()`;

async function dragCue(win, which, n, { by = 'label', beats = 2, playing = false, shotName = null } = {}) {
  const p = await js(win, CUEPOS(which, n));
  if (!p || p.error) return { error: 'sin posición', p };
  const c0 = await js(win, CUET(n));
  const t0 = await js(win, 'nexuraApp.decks[0].time');
  const y = by === 'label' ? p.yLabel : p.yLine;
  const dx = which === 'general' ? Math.round(beats * BEAT_C / (await js(win, 'nexuraApp.decks[0].duration')) * p.w) : Math.round(beats * BEAT_C * p.pps);
  mouse(win, 'mouseMove', p.x, y); await wait(120);
  const hover = await js(win, `(() => { const el = ${which === 'general' ? `document.querySelector('#deck0 canvas.overview')` : which === 'superior' ? 'nexuraApp.waves[0].c' : 'nexuraApp.deckUIs[0].waveDetail.c'}; return { cls: el.classList.contains('cue-hover'), title: el.title }; })()`);
  // sonando, el cue se ha movido mientras tanto: se vuelve a leer justo antes de pulsar
  const p2 = playing ? await js(win, CUEPOS(which, n)) : p;
  mouse(win, 'mouseMove', p2.x, y);
  mouse(win, 'mouseDown', p2.x, y); await wait(40);
  for (let k = 1; k <= 6; k++) { mouse(win, 'mouseMove', p2.x + dx * k / 6, y); await wait(25); }
  if (shotName) await shot(win, shotName);
  mouse(win, 'mouseUp', p2.x + dx, y); await wait(250);
  const c1 = await js(win, CUET(n));
  const t1 = await js(win, 'nexuraApp.decks[0].time');
  return { c0, c1, moved: (c1.t - c0.t) / BEAT_C, onBeat: Math.abs((c1.t - 0.15) / BEAT_C - Math.round((c1.t - 0.15) / BEAT_C)) < 0.03, hover, dt: t1 - t0 };
}

app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const real = await realTrack();
  const win = new BrowserWindow({ width: 1280, height: 800, useContentSize: true, show: false, paintWhenInitiallyHidden: true, webPreferences: { backgroundThrottling: false, offscreen: true } });
  win.webContents.on('console-message', (_e, level, message, line, src) => { if (level >= 3 && !/favicon|ERR_FILE_NOT_FOUND|Failed to load resource/.test(message)) report.errors.push(`${message} (${path.basename(src || '')}:${line})`); });
  try {
    await boot(win, real);
    const prep = await js(win, PREPARE(KICKS, real));
    check(`Pistas preparadas (${Array.isArray(prep) ? prep.join(', ') : prep})`, Array.isArray(prep) && prep.length >= 4, prep);

    // ================================================================ ajustes nuevos
    const rows = await js(win, `(async () => { const S = nexuraApp.settingsUI; S.open('play'); await new Promise(r => setTimeout(r, 400)); const a = !!document.querySelector('#set-sync-align'); S.tab = 'audio'; S.render(); await new Promise(r => setTimeout(r, 600)); const b = !!document.querySelector('#set-wave-offset'); document.querySelectorAll('.modal-ov').forEach(m => m.remove()); S.body = null; return { a, b, align: nexuraApp.settings.syncAlign, off: nexuraApp.settings.waveOffsetMs }; })()`);
    check('Ajustes: «Sync: alinear» (compás por defecto) y «Desfase de la onda (ms)» (0 por defecto)', rows && rows.align === 'bar' && rows.off === 0 && rows.a && rows.b, rows);

    // ================================================================ 1. SYNC a compás en la app
    await js(win, `(async () => { const A = nexuraApp; A.settings.syncOnLoad = false; await A.loadToDeck('a', 0); await A.loadToDeck('b', 1); return true; })()`);
    await wait(900);
    // B parado en su compás 10 (un «1»), con SYNC; A suena
    await js(win, `(() => { const [A, B] = nexuraApp.decks; B.seek(B.beatTime(40)); A.seek(A.beatTime(20)); A.play(); setTimeout(() => B.setSync(true), 400); return true; })()`);
    await wait(1600);
    // play en B cuando A está en el tiempo 2,4 de su compás
    await js(win, `new Promise(res => { const [A, B] = nexuraApp.decks; const tick = () => { const p = ((A.beatAt(A.time) % 4) + 4) % 4; if (Math.abs(p - 2.4) < 0.06) { B.play(); res(p); } else setTimeout(tick, 2); }; tick(); })`);
    await wait(2500);
    const bar = await js(win, `(() => { const [A, B] = nexuraApp.decks; const i = B.phaseInfo(); const a = A.beatAt(A.audibleAt()), b = B.beatAt(B.audibleAt()); let d = ((a * (B.syncMult || 1) - b) % 4 + 4) % 4; if (d > 2) d -= 4; return { d: +d.toFixed(3), ms: i && +i.ms.toFixed(1) }; })()`);
    check(`SYNC a compás en la app: play en B con A en el 2,4 de su compás → el «1» de B con el «1» de A (${bar && bar.d} beats, fase ${bar && bar.ms} ms)`, bar && Math.abs(bar.d) < 0.03 && Math.abs(bar.ms) < 5, bar);
    await js(win, `(() => { for (const d of nexuraApp.decks) { if (d.playing) d.pause(); d.setSync(false); } return true; })()`);

    // ================================================================ 5. onda con la latencia de salida
    await js(win, `nexuraApp.loadToDeck('c', 0)`); await wait(900);
    const lat = await js(win, `new Promise(res => { const d = nexuraApp.decks[0], ctx = nexuraApp.engine.ctx; d.play(); setTimeout(() => { const a = { raw: d.time, vis: d.visualTime, sp: d.speed, base: ctx.baseLatency || 0, out: ctx.outputLatency || 0 }; nexuraApp.setSetting('waveOffsetMs', 30); const b = { raw: d.time, vis: d.visualTime }; nexuraApp.setSetting('waveOffsetMs', 0); d.pause(); res({ lag: (a.raw - a.vis) / a.sp * 1000, lag30: (b.raw - b.vis) / a.sp * 1000, dev: (a.base + a.out) * 1000 }); }, 1500); })`);
    check(`Onda: se dibuja con la latencia real de salida (${lat && lat.dev.toFixed(1)} ms de tarjeta − 1 fotograma = ${lat && lat.lag.toFixed(1)} ms por detrás de lo procesado) y +30 ms con el ajuste`, lat && Math.abs(lat.lag - (lat.dev - 16.7)) < 3 && Math.abs(lat.lag30 - lat.lag - 30) < 3, lat);

    // ================================================================ 2. arrastrar cues en todas las vistas y tamaños
    for (const size of [[1280, 800], [1024, 700]]) {
      win.setContentSize(size[0], size[1]); await wait(600);
      for (const layout of ['superior', 'deck']) {
        await js(win, `nexuraApp.setWaveLayout(${JSON.stringify(layout)}); true`); await wait(500);
        await js(win, `(() => { const d = nexuraApp.decks[0]; if (d.playing) d.pause(); d.seek(d.track.cues[2].t - 1.2); return true; })()`); await wait(400);
        const view = layout === 'superior' ? 'superior' : 'en-deck';
        const big = size[0] === 1280;
        // por la etiqueta, parado, +2 beats (con Q al beat)
        let r = await dragCue(win, view, 2, { by: 'label', beats: 2.2, shotName: big ? `cue-arrastrandose-${view}-1280x800` : null });
        check(`${size.join('×')} · onda ${view}: arrastrar el cue 3 por su etiqueta (+2 beats con Q: ${r.moved != null ? r.moved.toFixed(2) : '?'}), con cursor de mover y tooltip`, r.moved != null && Math.abs(r.moved - 2) < 0.03 && r.hover && r.hover.cls && /Arrastra para mover el cue/.test(r.hover.title), r);
        // por la línea, −1 beat
        r = await dragCue(win, view, 2, { by: 'line', beats: -1.1 });
        check(`${size.join('×')} · onda ${view}: arrastrar por la línea (−1 beat: ${r.moved != null ? r.moved.toFixed(2) : '?'})`, r.moved != null && Math.abs(r.moved + 1) < 0.03, r);
        // sonando: por la etiqueta, +3 beats; la reproducción no se toca (sin scratch)
        await js(win, `(() => { const d = nexuraApp.decks[0]; d.seek(d.track.cues[2].t - 2.5); d.play(); return true; })()`); await wait(700);
        r = await dragCue(win, view, 2, { by: 'label', beats: 3, playing: true });
        await js(win, `nexuraApp.decks[0].pause(); true`);
        check(`${size.join('×')} · onda ${view}, SONANDO: el cue se agarra y se mueve (${r.moved != null ? r.moved.toFixed(2) : '?'} beats, al beat) sin parar ni rascar la reproducción`, r.moved != null && r.moved > 1.5 && r.onBeat && r.dt > 0.1, r);
      }
      // vista general
      await js(win, `(() => { const d = nexuraApp.decks[0]; d.seek(5); return true; })()`); await wait(300);
      const r = await dragCue(win, 'general', 1, { by: 'line', beats: 16, shotName: size[0] === 1280 ? 'cue-arrastrandose-general-1280x800' : null });
      check(`${size.join('×')} · vista general: arrastrar el cue 2 (${r.moved != null ? r.moved.toFixed(1) : '?'} beats ≈ 16, al beat), con cursor de mover`, r.moved != null && Math.abs(r.moved - 16) < 3 && r.onBeat && r.hover && r.hover.cls, r);
    }
    win.setContentSize(1280, 800); await wait(500);

    // ================================================================ 3. número = pad con los automáticos (v5)
    const padsOk = await js(win, `(() => { const d = nexuraApp.decks[0]; const pads = [...document.querySelectorAll('#deck0 .pads .pad .pad-label')].map(e => e.textContent); return d.track.cues.map((c, i) => c ? { i, name: c.name, pad: pads[i] } : null).filter(Boolean); })()`);
    check('La etiqueta de cada pad es el nombre de su cue (la onda dibuja el mismo número del pad)', Array.isArray(padsOk) && padsOk.every(p => p.pad === p.name), padsOk);
    if (real) {
      await js(win, `nexuraApp.setWaveLayout('deck'); true`); await wait(300);
      await js(win, `(async () => { const A = nexuraApp; await A.loadToDeck('real', 0); return true; })()`); await wait(1200);
      const ac = await js(win, `(() => { const A = nexuraApp, d = A.decks[0], t = d.track; t.cues = Array(8).fill(null); A.ai.autoCues(t, { wave: A.analyzer.waves.get('real') }); d.emit('cues'); d.emit('pads'); const c = A.library.get('real').cues; const pads = [...document.querySelectorAll('#deck0 .pads .pad .pad-label')].map(e => e.textContent); return c.map((x, i) => x ? { i, name: x.name, t: +x.t.toFixed(2), pad: pads[i] } : null).filter(Boolean); })()`);
      await wait(400);
      const ord = Array.isArray(ac) && ac.every((c, k) => c.i === k && c.name.startsWith(`${k + 1} `) && (!k || c.t > ac[k - 1].t));
      check(`Tema real: cues automáticos ${Array.isArray(ac) ? ac.map(c => c.name).join(' · ') : ac} — en orden, sin huecos y con el número de su pad`, ord && ac.length >= 3 && ac.every(c => c.pad === c.name), ac);
      // captura: onda con bombo y bajo (en la parte llena) y los cues 1-4
      await js(win, `(() => { const A = nexuraApp, d = A.decks[0]; const c = d.track.cues.filter(Boolean); d.seek(c.length > 2 ? c[2].t + 6 : 60); return true; })()`);
      await wait(500);
      await shot(win, 'onda-bombo-bajo-1280x800');
      // detalle: la onda del deck con 3 s a la vista, ampliada ×3 (bombo rojo-naranja, bajo morado)
      await js(win, `nexuraApp.zoomWaves(0.5, 0); true`); await wait(400);
      const rc = await js(win, `(() => { const b = nexuraApp.deckUIs[0].waveDetail.c.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), width: Math.round(b.width), height: Math.round(b.height) }; })()`);
      if (rc && rc.width) { win.webContents.invalidate(); await wait(400); const img = await win.webContents.capturePage(rc); fs.writeFileSync(path.join(OUT, 'onda-bombo-bajo-detalle-x3.png'), img.resize({ width: rc.width * 3, quality: 'best' }).toPNG()); console.log('captura onda-bombo-bajo-detalle-x3'); }
      await js(win, `nexuraApp.zoomWaves(2, 0); true`);
      await js(win, `(() => { const d = nexuraApp.decks[0]; d.seek(d.track.cues[0].t - 1); return true; })()`); await wait(400);
      await shot(win, 'cues-1-4-tema-real-1280x800');
      const col = await js(win, `(async () => { const { splitLows } = await import('/js/ui/waveform.js'); const w = nexuraApp.analyzer.waves.get('real'); const { kick, bass } = splitLows(w); let k = 0, b = 0; for (let i = 0; i < kick.length; i++) { k += kick[i]; b += bass[i]; } return { kick: Math.round(k / kick.length), bass: Math.round(b / kick.length) }; })()`);
      check('Onda del tema real con bombo y bajo separados (las dos partes presentes)', col && col.kick > 5 && col.bass > 5, col);
    } else console.log('⚠ sin el tema real (E:\\Musica): no hay captura de cues 1-4 reales');

    // ================================================================ 6. aviso de grid desplazado
    await js(win, `nexuraApp.setWaveLayout('superior'); true`);
    await js(win, `nexuraApp.loadToDeck('g', 1)`); await wait(1500);
    const gw = await js(win, `(() => { const e = document.querySelector('#deck1 .grid-off'); return e ? { text: e.textContent, fb: nexuraApp.decks[1].track.firstBeat } : null; })()`);
    const ms = gw && +((gw.text.match(/desplazado (\d+) ms/) || [])[1]);
    check(`Grid desplazado 40 ms: aviso «El grid de este tema parece desplazado ${ms} ms» con «Corregir»`, gw && Math.abs(ms - 40) <= 4 && /Corregir/.test(gw.text), gw);
    await shot(win, 'aviso-grid-desplazado-1280x800');
    await js(win, `document.querySelector('#deck1 .grid-off .go-fix').click(); true`); await wait(500);
    const gf = await js(win, `(() => { const t = nexuraApp.decks[1].track; return { fb: +t.firstBeat.toFixed(4), locked: !!t.bpmLocked, banner: !!document.querySelector('#deck1 .grid-off') }; })()`);
    const want = 0.15; // los bombos de «g» (el grid va de compás en compás: se compara dentro de un beat)
    const per = 60 / 125, dfb = (((gf.fb - want) % per) + per) % per;
    check(`«Corregir»: el grid pasa al bombo (${(Math.min(dfb, per - dfb) * 1000).toFixed(1)} ms), queda como manual y el aviso se va`, Math.min(dfb, per - dfb) < 0.004 && gf.locked && !gf.banner, gf);
    await js(win, `nexuraApp.decks[1].undoGrid(); true`); await wait(300);
    const gu = await js(win, `+nexuraApp.decks[1].track.firstBeat.toFixed(4)`);
    check('…y se puede deshacer (vuelve el grid de antes)', Math.abs(gu - 0.19) < 0.002, gu);
  } catch (e) {
    report.ok = false; console.log('✗ error', e && e.stack || e);
  }
  if (report.errors.length) { console.log('Errores de consola:', report.errors.slice(0, 8)); }
  console.log(report.ok && !report.errors.length ? 'FRAN7: todo correcto' : 'FRAN7: hay fallos');
  app.exit(report.ok && !report.errors.length ? 0 : 1);
});

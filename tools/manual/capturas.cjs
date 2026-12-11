// Capturas de la app para el manual. Mismo método que los ui-check: la interfaz en modo web (servidor
// estático de src/) dentro de una ventana de Electron sin mostrar, con una biblioteca de prueba inventada y
// audio sintético generado en la propia página (bombo, bajo, charles y pad). Sin música real ni rutas
// personales. Cada captura se guarda en JPEG en docs/manual/img/<nombre>.jpg.
'use strict';
const fs = require('fs');
const path = require('path');
const { BrowserWindow } = require('electron');

const wait = (ms) => new Promise(r => setTimeout(r, ms));
const W = 1280, H = 800, JPG = 86;

const DAY = 86400000;
const NOW = Date.UTC(2026, 10, 28, 21, 0, 0);
// título, artista, género, BPM, camelot, energía, año, valoración, reproducciones
const LISTA = [
  ['Amanecer en la playa', 'Demo Nexura', 'House', 124, '8A', 6, 2024, 4, 12],
  ['Luces de neón', 'Los Sintéticos', 'Tech House', 126, '9A', 7, 2025, 5, 20],
  ['Pulso nocturno', 'Estudio Prueba', 'Techno', 130, '5A', 8, 2023, 3, 6],
  ['Marea alta', 'DJ Ejemplo', 'House', 123, '8B', 5, 2022, 4, 9],
  ['Kilómetro cero', 'Demo Nexura', 'Trance', 138, '4A', 8, 2021, 5, 15],
  ['Ciudad dormida', 'Los Sintéticos', 'Deep House', 120, '7A', 4, 2024, 3, 3],
  ['Eco del sur', 'Estudio Prueba', 'Tech House', 125, '10A', 7, 2025, 4, 8],
  ['Brillo', 'DJ Ejemplo', 'Dance', 128, '11B', 7, 2026, 3, 2],
  ['Última hora', 'Demo Nexura', 'Techno', 132, '6A', 9, 2026, 5, 11],
  ['Calor de agosto', 'Los Sintéticos', 'House', 122, '9B', 6, 2023, 4, 7],
  ['Señal perdida', 'Estudio Prueba', 'Trance', 136, '3A', 7, 2020, 3, 5],
  ['Horizonte', 'DJ Ejemplo', 'Deep House', 118, '7B', 3, 2022, 4, 4],
  ['Sal y arena', 'Demo Nexura', 'House', 124, '8A', 6, 2025, 4, 6],
  ['Noche cerrada', 'Los Sintéticos', 'Techno', 129, '5A', 8, 2024, 5, 14],
  ['Ruta 66 bpm', 'Estudio Prueba', 'Downtempo', 99, '2A', 3, 2019, 2, 1],
  ['Brisa', 'DJ Ejemplo', 'Deep House', 121, '6B', 4, 2026, 3, 0]
];
const KEYS = { '8A': 'Am', '9A': 'Em', '5A': 'Cm', '8B': 'C', '4A': 'Fm', '7A': 'Dm', '10A': 'Bm', '11B': 'A', '6A': 'Gm', '9B': 'G', '3A': 'Bbm', '7B': 'F', '2A': 'Ebm', '6B': 'Bb' };
const DUR = 150;

function track(i) {
  const [title, artist, genre, bpm, camelot, energy, year, rating, plays] = LISTA[i];
  const id = 't' + i;
  return { id, path: `web:${title}.wav:${bpm}`, source: 'local', title, artist, album: 'Demo', genre, year: String(year), comment: '', rating,
    bpm, firstBeat: 0.12, bpmLocked: false, gridV: 3, key: KEYS[camelot] || '', camelot, duration: DUR + (i % 5) * 17, size: 1, rmsDb: -10,
    cues: Array(8).fill(null), loops: Array(8).fill(null), cueLoops: Array(8).fill(null), added: NOW - (40 - i) * DAY, plays, lastPlayed: plays ? NOW - (i + 3) * DAY : 0,
    analyzed: true, energy, sections: [], keyV: 2, keyLocked: false };
}

const SETTINGS = { welcomeDone: true, screenView: 'mix', viewDefaultV2: true, libView: 'all', waveLayout: 'superior', autoAnalyze: false, autoGain: false,
  lastVersion: '9.9.9', aiAutoCues: false, liveMode: 'auto', panels: { fx: true, rec: true, sampler: false } };

// Música sintética: intro (bombo + charles), tema (+ bajo), break (pad sin bombo), subidón (todo) y salida.
const PREPARE = (spec) => `(async () => {
  const A = nexuraApp, ctx = A.engine.ctx, sr = ctx.sampleRate, S = ${JSON.stringify(spec)};
  const { computeWaveform } = await import('/js/analysis/analysis-core.js');
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const s of S) {
    const N = Math.round(sr * s.dur), buf = ctx.createBuffer(2, N, sr), L = buf.getChannelData(0), R = buf.getChannelData(1);
    const beat = 60 / s.bpm, kickAt = s.kick;
    const bars = Math.floor((s.dur - kickAt) / (4 * beat));
    const sec = (bar) => bar < 8 ? 'intro' : bar < 24 ? 'tema' : bar < 36 ? 'break' : bar < bars - 12 ? 'drop' : 'salida';
    for (let b = 0; ; b++) {
      const t0 = kickAt + b * beat; if (t0 > s.dur - 0.5) break;
      const bar = Math.floor(b / 4), part = sec(bar), i0 = Math.round(t0 * sr);
      const kick = part !== 'break', bass = part === 'tema' || part === 'drop', pad = part === 'break' || part === 'drop', hat = part !== 'break';
      for (let k = 0; k < sr * beat && i0 + k < N; k++) {
        const tt = k / sr; let v = 0;
        if (kick && tt < 0.2) v += 0.8 * Math.sin(2 * Math.PI * (50 + 110 * Math.exp(-tt * 35)) * tt) * Math.exp(-tt * 14);
        if (bass) { const tb = tt - beat / 2; if (tb > 0) v += 0.33 * Math.sin(2 * Math.PI * s.root * tb) * Math.exp(-tb * 7); v += 0.08 * Math.sin(2 * Math.PI * s.root * (t0 + tt)); }
        if (hat) { const th = (tt + beat / 2) % (beat / 2); if (th < 0.03) v += 0.12 * rnd() * Math.exp(-th * 160); const ts = tt % (beat / 4); v += 0.025 * rnd() * Math.exp(-ts * 60); }
        if (bass && b % 2 === 1 && tt < 0.15) v += 0.22 * rnd() * Math.exp(-tt * 28);
        if (pad) { const T = t0 + tt; v += 0.11 * (Math.sin(2 * Math.PI * s.root * 4 * T) + Math.sin(2 * Math.PI * s.root * 5.04 * T) + Math.sin(2 * Math.PI * s.root * 6 * T)) * (part === 'break' ? Math.min(1, (bar - 24) / 6 + 0.2) : 0.6); }
        L[i0 + k] += v; R[i0 + k] += v * 0.97;
      }
    }
    const w = computeWaveform(L, sr);
    A.analyzer.waves.set(s.id, { data: w.data, rate: w.rate });
    A.bufferCache.set(s.id, buf);
  }
  A.decode = async (t) => A.bufferCache.get(t.id);
  A.engine.setMaster(0.02);
  return S.map(s => s.id);
})()`;

async function capture(url, outDir) {
  const failed = [];
  const win = new BrowserWindow({ width: W, height: H, useContentSize: true, show: false, paintWhenInitiallyHidden: true,
    webPreferences: { backgroundThrottling: false, offscreen: true } });
  win.webContents.setFrameRate(30);
  const js = (code) => win.webContents.executeJavaScript(code, true);
  const load = async () => { for (let i = 0; i < 5; i++) { try { await win.loadURL(url); return; } catch (_) { await wait(700); } } throw new Error('no se pudo cargar ' + url); };
  const save = (name, img) => { fs.writeFileSync(path.join(outDir, name + '.jpg'), img.toJPEG(JPG)); console.log('  captura', name); };
  async function shot(name) { win.webContents.invalidate(); await wait(450); save(name, await win.webContents.capturePage()); }
  async function crop(sel, name, { pad = 0, scale = 1, minW = 0 } = {}) {
    const rc = await js(`(() => { const e = ${sel}; if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; })()`);
    if (!rc || !rc.w) throw new Error('no se encuentra ' + sel);
    const extra = Math.max(0, (minW - rc.w) / 2), [cw, ch] = win.getContentSize();
    const x = Math.max(0, Math.floor(rc.x - pad - extra)), y = Math.max(0, Math.floor(rc.y - pad));
    const r = { x, y, width: Math.min(cw - x, Math.ceil(rc.w + 2 * (pad + extra))), height: Math.min(ch - y, Math.ceil(rc.h + 2 * pad)) };
    win.webContents.invalidate(); await wait(400);
    let img = await win.webContents.capturePage(r);
    if (scale !== 1) img = img.resize({ width: Math.round(r.width * scale), quality: 'best' });
    save(name, img);
  }
  // franjas muy anchas y bajas: en dos mitades ampliadas (name-1, name-2) para que se lean en papel
  async function cropHalves(sel, name, scale = 1.6) {
    const rc = await js(`(() => { const e = ${sel}; if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.floor(b.left), y: Math.floor(b.top), w: Math.floor(b.width), h: Math.ceil(b.height) }; })()`);
    if (!rc || !rc.w) throw new Error('no se encuentra ' + sel);
    win.webContents.invalidate(); await wait(400);
    const half = Math.ceil(rc.w / 2);
    for (const [k, x] of [[1, rc.x], [2, rc.x + half]]) {
      const width = Math.min(half, W - x), img = await win.webContents.capturePage({ x, y: rc.y, width, height: Math.min(rc.h, H - rc.y) });
      save(`${name}-${k}`, img.resize({ width: Math.round(width * scale), quality: 'best' }));
    }
  }
  const step = async (name, fn) => { try { await fn(); } catch (e) { failed.push(name); console.log(`  ⚠ ${name}: ${e && e.message || e}`); } };
  const closeAll = `(() => { document.querySelectorAll('.modal-ov').forEach(m => m.remove()); if (nexuraApp.settingsUI) nexuraApp.settingsUI.body = null; nexuraApp.closeMenus && nexuraApp.closeMenus(); return true; })()`;

  try {
    await load();
    const tracks = LISTA.map((_, i) => track(i));
    // Cues del tema 1 (como los automáticos), grid desplazado en el tema «g» para el aviso
    const beat0 = 60 / 124;
    tracks[0].cues = [[32, '1 Beat'], [64, '2 Subidón'], [144, '3 Principal'], [240, '4 Salida']].map(([b, name]) => ({ t: 0.12 + b * beat0, name, color: null }));
    tracks[0].cues = tracks[0].cues.concat(Array(4).fill(null));
    tracks.push({ ...track(6), id: 'g', title: 'Grid movido (prueba)', path: 'web:grid.wav:125', bpm: 125, firstBeat: 0.19, camelot: '10A', plays: 0 });
    const crates = [
      { id: 'c1', name: 'Calentamiento', ids: ['t5', 't11', 't0', 't3'], created: 1, parent: null },
      { id: 'c2', name: 'Pico de la noche', ids: ['t1', 't2', 't8', 't13'], created: 2, parent: null },
      { id: 'c3', name: 'Trance', ids: ['t4', 't10'], created: 3, parent: 'c2' },
      { id: 'c4', name: 'Cierre', ids: ['t15', 't14', 't9'], created: 4, parent: null }
    ];
    const history = [{ id: 'h1', date: NOW - 3 * DAY, entries: [1, 2, 8].map(i => ({ id: 't' + i, title: LISTA[i][0], artist: LISTA[i][1], bpm: LISTA[i][3], key: LISTA[i][4], deck: i % 2, time: NOW - 3 * DAY })) }];
    const lib = { version: 1, tracks, crates, smart: [{ id: 's1', name: 'House 120-126', match: 'all', rules: [{ field: 'genre', op: 'contains', value: 'House' }, { field: 'bpm', op: 'between', value: 120, value2: 126 }] }], history, prepare: ['t6', 't12'], ytPlaylists: [] };
    await js(`localStorage.clear(); localStorage.setItem('nexura_library', ${JSON.stringify(JSON.stringify(lib))}); localStorage.setItem('nexura_settings', ${JSON.stringify(JSON.stringify(SETTINGS))}); true`);
    await load();
    await wait(2500);
    await js(`document.querySelector('.start-overlay')?.remove(); document.querySelectorAll('.modal-ov').forEach(m => m.remove()); nexuraApp.engine.resume(); true`);
    const ids = await js(PREPARE([
      { id: 't0', bpm: 124, kick: 0.12, dur: DUR, root: 55 },
      { id: 't1', bpm: 126, kick: 0.12, dur: DUR + 17, root: 61.7 },
      { id: 'g', bpm: 125, kick: 0.15, dur: 90, root: 49 }
    ]));
    console.log('  pistas sintéticas:', ids.join(', '));
    // en el modo web la app no sabe su versión («web»): se pone la de package.json, como en la app instalada
    const version = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'package.json'), 'utf8')).version;
    await js(`(() => { Object.assign(nexuraApp.info, { version: ${JSON.stringify(version)}, osLabel: 'Windows 11' }); return true; })()`);
    // los cues del tema 1 con la paleta de la app
    await js(`(async () => { const { CUE_COLORS } = await import('/js/util.js'); const t = nexuraApp.library.get('t0'); t.cues.forEach((c, i) => c && (c.color = CUE_COLORS[i])); return true; })()`);

    // ------------------------------------------------------------------ bienvenida
    await step('bienvenida', async () => { await js(`nexuraApp.welcome.open(); true`); await wait(700); await shot('bienvenida'); await js(closeAll); await js(`document.querySelectorAll('.welcome, .welcome-ov').forEach(e => e.remove()); true`); });
    await js(`(() => { document.querySelectorAll('[class*="welcome"]').forEach(e => { if (e.closest('body') && getComputedStyle(e).position === 'fixed') e.remove(); }); return true; })()`);

    // ------------------------------------------------------------------ vista Mezcla con dos temas
    await js(`(async () => { const A = nexuraApp; A.setScreenView('mix'); A.settings.syncOnLoad = false; await A.loadToDeck('t0', 0); await A.loadToDeck('t1', 1); return true; })()`);
    await wait(1200);
    await js(`(() => { const [a, b] = nexuraApp.decks; a.seek(a.track.cues[1].t - 3); b.seek(70); a.play(); b.setSync && b.setSync(true); return true; })()`);
    await wait(2500);
    await step('pantalla-mezcla', () => shot('pantalla-mezcla'));
    // la barra superior es muy ancha: en dos mitades ampliadas para que se lea en papel
    await step('barra-superior', async () => {
      const r = await js(`(() => { const b = document.querySelector('#topbar').getBoundingClientRect(); return { y: Math.floor(b.top), h: Math.ceil(b.height) }; })()`);
      win.webContents.invalidate(); await wait(400);
      for (const [x, w, n] of [[0, 640, 'barra-superior-1'], [640, 640, 'barra-superior-2']]) {
        const img = await win.webContents.capturePage({ x, y: r.y, width: w, height: r.h });
        save(n, img.resize({ width: Math.round(w * 1.6), quality: 'best' }));
      }
    });
    await step('deck-mezcla', () => crop(`document.querySelector('#deck0')`, 'deck-mezcla'));
    await step('mezclador', () => crop(`document.querySelector('#mixer')`, 'mezclador', { scale: 1.4 }));
    await step('onda-superior', () => crop(`document.querySelector('#waves')`, 'onda-superior'));

    // estilos de onda: la onda del deck (vista EN DECK, más alta), ampliada, entrando en el subidón
    await js(`(() => { const a = nexuraApp.decks[0]; a.pause(); a.seek(a.track.cues[2].t + 1.5); nexuraApp.setWaveLayout('deck'); nexuraApp.zoomWaves(5 / nexuraApp.waveZoomOf(0)); return true; })()`);
    await wait(600);
    for (const [st, name] of [['clear', 'onda-clara'], ['bands', 'onda-bandas'], ['classic', 'onda-clasica']]) {
      await step(name, async () => { await js(`nexuraApp.setSetting('waveStyle', '${st}'); true`); await wait(500); await crop(`nexuraApp.deckUIs[0].waveDetail.c`, name, { scale: 2 }); });
    }
    await js(`(() => { nexuraApp.setSetting('waveStyle', 'clear'); nexuraApp.setWaveLayout('superior'); nexuraApp.zoomWaves(8 / nexuraApp.waveZoomOf(0)); return true; })()`);
    await wait(400);

    // menú de un cue (clic derecho en el pad 1)
    await step('menu-cue', async () => {
      await js(`(() => { const U = nexuraApp.deckUIs[0]; U.deck.setPadMode && U.deck.setPadMode('hotcue'); const p = document.querySelectorAll('#deck0 .pads .pad')[1]; const b = p.getBoundingClientRect(); U.padMenu(1, { clientX: b.left + 10, clientY: b.top + 10, preventDefault() {}, stopPropagation() {} }); return true; })()`);
      await wait(500); await shot('menu-cue'); await js(closeAll);
    });

    // editar grid
    await step('editar-grid', async () => {
      await js(`(() => { const a = nexuraApp.decks[0]; a.pause(); a.seek(a.track.cues[1].t + 0.05); nexuraApp.zoomWaves(3 / nexuraApp.waveZoomOf(0)); a.toggleGridEdit(true); return true; })()`); await wait(800);
      await shot('editar-grid');
      await js(`(() => { nexuraApp.decks[0].toggleGridEdit(false); nexuraApp.zoomWaves(8 / nexuraApp.waveZoomOf(0)); return true; })()`);
    });

    // aviso de grid desplazado (deck 2)
    await step('aviso-grid', async () => {
      await js(`(() => { nexuraApp.decks[1].pause(); return true; })()`);
      await js(`nexuraApp.loadToDeck('g', 1)`); await wait(1800);
      await crop(`document.querySelector('#deck1 .grid-off')`, 'aviso-grid', { pad: 6, scale: 1.5 });
    });

    // calibrar de oído
    await step('calibrar', async () => {
      await js(`(async () => { const A = nexuraApp; await A.loadToDeck('t1', 1); A.decks[0].play(); A.settingsUI.open('audio'); await new Promise(r => setTimeout(r, 500)); document.querySelector('#set-wave-calib').click(); return true; })()`);
      await wait(1500);
      await js(`new Promise(res => { const w = nexuraApp.deckUIs[0].waveDetail; let n = 0; const t = () => (w._flashAt && performance.now() - w._flashAt < 40) || n++ > 400 ? res(true) : setTimeout(t, 3); t(); })`);
      await shot('calibrar');
      await js(`(() => { document.querySelector('#calib-done')?.click(); return true; })()`);
    });

    // aviso de carga sobre el deck que suena al aire (y se cierra con su ✕)
    await step('aviso-al-aire', async () => {
      await js(`(() => { const a = nexuraApp.decks[0]; if (!a.playing) a.play(); return true; })()`); await wait(600);
      await js(`nexuraApp.loadToDeck('t3', 0); true`); await wait(900);
      await crop(`document.querySelector('#deck0')`, 'aviso-al-aire');
      await js(`(() => { for (const e of document.querySelectorAll('#deck0 *')) if (/sonando al aire/.test(e.textContent) && e.querySelector('button')) { [...e.querySelectorAll('button')].pop().click(); break; } nexuraApp.decks[0].pause(); return true; })()`);
    });

    // ------------------------------------------------------------------ vista Biblioteca
    await js(`(async () => { const A = nexuraApp; A.setScreenView('lib'); A.library.logPlay && A.library.logPlay(A.library.get('t0'), 0); await new Promise(r => setTimeout(r, 400)); A.libraryUI.setView('all'); return true; })()`);
    await wait(900);
    await js(`(() => { const a = nexuraApp.decks[0]; a.seek(40); a.play(); return true; })()`); await wait(1200);
    await step('pantalla-biblioteca', () => shot('pantalla-biblioteca'));
    await step('deck-biblioteca', () => crop(`document.querySelector('#deck0')`, 'deck-biblioteca'));
    await step('biblioteca-barra-lateral', () => crop(`document.querySelector('#library .side, #library aside, #library [class*="side"]')`, 'biblioteca-barra-lateral', { scale: 1.3 }));
    // en el modo web no hay carpeta de grabaciones: se enseña la de serie de la app de escritorio
    await step('grabacion', async () => {
      await js(`(() => { const p = nexuraApp.settings.panels; if (!p.rec) nexuraApp.togglePanel('rec'); for (const e of document.querySelectorAll('#recbar *')) if (!e.children.length && /^\\(?descargas\\)?$/i.test(e.textContent.trim())) e.textContent = 'Música\\\\Nexura DJ Studio\\\\Grabaciones'; return true; })()`);
      await wait(400); await cropHalves(`document.querySelector('#recbar')`, 'grabacion');
    });
    // efectos: vista Mezcla en una pantalla de 1920 × 1080 (a 1280 de ancho no cabe el nombre de cada efecto)
    await step('efectos', async () => {
      win.setContentSize(1920, 1080);
      await js(`(() => { nexuraApp.setScreenView('mix'); return true; })()`); await wait(1200);
      await crop(`document.querySelector('#fx1')`, 'efectos-1', { scale: 1.1 });
      await crop(`document.querySelector('#fx2')`, 'efectos-2', { scale: 1.1 });
      win.setContentSize(W, H);
      await js(`(() => { nexuraApp.setScreenView('lib'); return true; })()`); await wait(1000);
    });
    await step('busqueda', async () => {
      await js(`(async () => { const U = nexuraApp.libraryUI; U.setView('crate:c1'); await new Promise(r => setTimeout(r, 400)); U.searchIn.value = 'noche'; U.searchIn.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 700)); return true; })()`);
      await shot('busqueda');
      await js(`(() => { const U = nexuraApp.libraryUI; U.searchIn.value = ''; U.searchIn.dispatchEvent(new Event('input')); U.setView('all'); return true; })()`);
    });
    await step('autoplay', async () => { await js(`(async () => { nexuraApp.libraryUI.setView('crate:c2'); await new Promise(r => setTimeout(r, 300)); nexuraApp.autoplayUI.open(); return true; })()`); await wait(600); await shot('autoplay'); await js(`nexuraApp.autoplayUI.close(); true`); await js(closeAll); });
    await step('sampler', async () => { await js(`(() => { if (!nexuraApp.settings.panels.sampler) nexuraApp.togglePanel('sampler'); return true; })()`); await wait(500); await cropHalves(`document.querySelector('#sampler')`, 'sampler'); await js(`nexuraApp.togglePanel('sampler'); true`); });
    await js(`nexuraApp.decks.forEach(d => d.playing && d.pause()); true`);
    await wait(500);

    // ------------------------------------------------------------------ menús y ajustes
    await step('menu-ayuda', async () => { await js(`nexuraApp.helpMenu(); true`); await wait(400); await crop(`document.querySelector('.ctx')`, 'menu-ayuda', { pad: 4, scale: 1.3 }); await js(closeAll); });
    for (const [tab, name] of [['general', 'ajustes-general'], ['audio', 'ajustes-audio'], ['play', 'ajustes-reproduccion'], ['library', 'ajustes-biblioteca'], ['midi', 'ajustes-midi'], ['about', 'ajustes-acerca-de']]) {
      await step(name, async () => { await js(`(async () => { nexuraApp.settingsUI.open('${tab}'); await new Promise(r => setTimeout(r, 600)); return true; })()`); await crop(`document.querySelector('.modal-ov .modal')`, name); await js(closeAll); });
    }
    await step('sugerencias', async () => { await js(`nexuraApp.feedback.open(); true`); await wait(900); await crop(`document.querySelector('.modal-ov .modal')`, 'sugerencias'); await js(closeAll); });
  } catch (e) {
    failed.push('arranque');
    console.log('  ✗', e && e.stack || e);
  }
  try { await js(`nexuraApp.decks.forEach(d => d.playing && d.pause()); true`); } catch (_) {}
  win.destroy();
  return { failed };
}

module.exports = { capture };

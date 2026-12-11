// rc.15, con Electron contra `node tools/serve.js` (5180):
// - barra de la lista a CUALQUIER ancho: de 1024 a 2560 px en pasos de 40 (y 1686, el ancho del aviso), en las vistas
//   Biblioteca y Mezcla, con el panel lateral abierto (árbol) y cerrado (solo la barra de iconos), y en una crate de
//   nombre largo, «Todas las pistas» y una sesión del Historial: ningún control de la barra se solapa con otro ni
//   queda recortado o fuera de la barra (scrollWidth ≤ clientWidth), el buscador conserva un ancho razonable,
//   «Todo · Esta carpeta», el candado, «Pedir set» y ≡ siempre a la vista, y lo que no cabe sigue en el menú ≡;
// - «Guardar tracklist»: botón en la vista de una sesión del Historial, en el menú ≡ (sesión actual o la última) y
//   en el clic derecho de la sesión; texto simple (.txt, por defecto) o CSV; nombre con la fecha y la hora locales;
//   sin rutas de archivos;
// - estilo de onda: el valor guardado antiguo pasa a «superior» sin perder la elección (y el informe técnico lo dice así);
// - 1280×800, 1366×768 y 1920×1080 en Mezcla: nada sobresale de la ventana (sin scroll horizontal);
// - sin errores en la consola.
// Capturas en .revision/capturas-rc15/ (--capturas=<carpeta>; --antes: solo capturas y medidas, para el código anterior).
// Uso: npx electron tools/ui-check-rc15.cjs
'use strict';
const { app, BrowserWindow, session } = require('electron');
const fs = require('fs');
const path = require('path');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);
const OUT = arg('capturas') || process.env.NEXURA_CAPTURAS || path.join(__dirname, '..', '.revision', 'capturas-rc15');
const PREFIX = process.argv.includes('--antes') ? 'antes' : 'despues';
const ONLY_SHOTS = PREFIX === 'antes';
const URL = process.env.NEXURA_URL || 'http://localhost:5180/index.html';
const wait = (ms) => new Promise(r => setTimeout(r, ms));

const LONG = 'House 120–130 BPM · Selección de verano para cerrar';
const track = (i) => ({
  id: 't' + i, path: `web:pista${i}.mp3:1`, source: 'local', title: `Pista de prueba ${i + 1}`, artist: i % 10 === 3 ? '' : `Artista ${i % 23}`, album: '', genre: 'House', year: '2025', comment: '', rating: 0,
  bpm: 124, firstBeat: 0, key: '', camelot: '8A', duration: 200, size: 1, cues: Array(8).fill(null), loops: Array(8).fill(null), cueLoops: Array(8).fill(null),
  added: Date.now() - i * 3600e3, plays: 0, lastPlayed: 0, analyzed: true, energy: 5, sections: []
});
const S1 = new Date(2026, 11, 4, 21, 5).getTime(), S2 = new Date(2026, 11, 5, 22, 15).getTime();
const entry = (t, deck, time) => ({ id: t.id, title: t.title, artist: t.artist, bpm: t.bpm, key: t.camelot, deck, time });
const seed = () => {
  const tracks = Array.from({ length: 60 }, (_, i) => track(i));
  tracks[1].title = 'Canción con «comillas»; y punto y coma'; tracks[1].artist = 'Ñandú & Árbol';
  return {
    library: {
      version: 1, tracks, crates: [{ id: 'long', name: LONG, ids: tracks.map(t => t.id), parent: null }], smart: [], prepare: tracks.slice(0, 3).map(t => t.id), ytPlaylists: [],
      history: [
        { id: 's1', date: S1, entries: tracks.slice(10, 14).map((t, i) => entry(t, i % 2, S1 + i * 300e3)) },
        { id: 's2', date: S2, entries: [entry(tracks[0], 0, S2), entry(tracks[1], 1, S2 + 4 * 60e3), entry(tracks[3], 0, S2 + 9 * 60e3), entry(tracks[4], 1, S2 + 61 * 60e3)] }
      ]
    },
    // waveLayout: el valor que guardaban las versiones anteriores (se migra a «superior»)
    settings: { welcomeDone: true, libView: 'crate:long', waveLayout: 'serato', autoAnalyze: false, autoGain: false, lastVersion: '9.9.9', libRail: 'off' }
  };
};

const load = async (win) => { for (let i = 0; i < 4; i++) { try { await win.loadURL(URL); return; } catch (e) { await wait(800); } } throw new Error('no se pudo cargar ' + URL); };
const js = (win, code) => win.webContents.executeJavaScript(code, true).catch(e => ({ error: String(e && e.message || e) }));
async function shot(win, name, rect) {
  win.webContents.invalidate();
  await wait(500);
  let img = await win.webContents.capturePage(rect || undefined);
  for (let i = 0; i < 3 && img.isEmpty(); i++) { await wait(500); win.webContents.invalidate(); img = await win.webContents.capturePage(rect || undefined); }
  fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
  console.log('captura', name);
}
const ready = async (win) => {
  await wait(2500);
  for (let i = 0; i < 40 && (await js(win, `typeof nexuraApp.flushAll`)) !== 'function'; i++) await wait(500);
  await js(win, `document.querySelector('.start-overlay')?.remove(); document.querySelectorAll('.modal-ov').forEach(m => m.remove()); document.querySelectorAll('.toast').forEach(t => t.remove()); nexuraApp.engine.resume(); true`);
  await wait(300);
};
const frames = `new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))))`;

// Ancho de la ventana: si Windows no deja una ventana más ancha que la pantalla, se consigue el mismo ancho en px
// de CSS con el zoom de la página (la maquetación es la misma)
async function setWidth(win, w, h = 900) {
  win.webContents.setZoomFactor(1);
  win.setContentSize(w, h);
  await wait(120);
  let iw = await js(win, `innerWidth`);
  if (iw !== w) {
    const [cw, ch] = win.getContentSize();
    win.webContents.setZoomFactor(cw / w);
    await wait(150);
    iw = await js(win, `innerWidth`);
    if (Math.abs(iw - w) > 2) console.log(`  (aviso: ${w} px pedidos, ${iw} px de CSS; ventana ${cw}×${ch})`);
  }
  await js(win, frames);
  return iw;
}

// Medida de la barra: cada control visible (botones, selector, buscador, título y contador), sus solapes, si se sale
// o se recorta, y si las acciones que no se ven están en el menú ≡
const MEASURE = `(async () => {
  await ${frames};
  const U = nexuraApp.libraryUI, tb = document.querySelector('#library .lib-toolbar'), T = tb.getBoundingClientRect();
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const name = (e) => (e.dataset.scope ? 'ámbito ' + e.textContent : e.classList.contains('view-title') ? 'título' : e.classList.contains('count') ? 'contador' : e.tagName === 'INPUT' ? 'buscador' : e.tagName === 'SELECT' ? 'modo IA' : (e.getAttribute('aria-label') || e.textContent || e.className)).trim().slice(0, 32);
  const leaves = [...tb.querySelectorAll('button, select, input, .view-title, .count')].filter(shown);
  const boxes = leaves.map(e => { const r = e.getBoundingClientRect(); return { n: name(e), l: r.left, r: r.right, t: r.top, b: r.bottom, sw: e.scrollWidth, cw: e.clientWidth, tag: e.tagName, cls: e.className }; });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5) overlaps.push(a.n + ' × ' + b.n);
  }
  const outside = boxes.filter(b => b.l < T.left - 0.5 || b.r > T.right + 0.5 || b.t < T.top - 0.5 || b.b > T.bottom + 0.5).map(b => b.n);
  const clipped = boxes.filter(b => (b.tag === 'BUTTON' || /\\bcount\\b/.test(b.cls)) && b.sw > b.cw + 1).map(b => b.n);
  const vt = tb.querySelector('.view-title'), input = tb.querySelector('input.search');
  const must = { 'Todo': tb.querySelector('.scope-btn[data-scope="all"]'), 'Esta carpeta': tb.querySelector('.scope-btn[data-scope="here"]'), 'candado': tb.querySelector('.lib-lock'), 'Pedir set': tb.querySelector('.ai-btn'), '≡': tb.querySelector('.lib-menu-btn') };
  const missing = Object.entries(must).filter(([, e]) => !e || !shown(e)).map(([k]) => k);
  // acciones que tienen que estar en la barra o en el menú ≡
  const lib = document.body.classList.contains('view-lib'), hist = U.viewId.startsWith('history:');
  const q = (sel) => tb.querySelector(sel);
  const actions = [
    ['Analizar', [...tb.querySelectorAll('button')].find(b => b.textContent.trim() === 'Analizar'), /^Analizar/],
    ['Autoplay', q('.autoplay-lib'), /Autoplay/],
    ...(lib ? [['Todas', q('.lib-qbtn[aria-label="Todas"]'), /^Todas/], ['Prepare', q('.lib-qbtn[aria-label="Prepare"]'), /^Prepare/], ['Historial', q('.lib-qbtn[aria-label="Historial"]'), /^Historial/],
      ['Explorar', q('.lib-qbtn[aria-label="Explorar"]'), /^Explorar/], ['Añadir', q('.lib-qbtn[aria-label="Añadir"]'), /^Añadir/]] : []),
    ...(hist ? [['Guardar tracklist', q('.lib-tracklist'), /tracklist/i]] : [])
  ];
  const menu = U.libMenu().map(i => i.label || '');
  const lost = actions.filter(([, e, re]) => !(e && shown(e)) && !menu.some(l => re.test(l))).map(([k]) => k);
  const inMenu = actions.filter(([, e]) => !(e && shown(e))).map(([k]) => k);
  return {
    w: innerWidth, view: lib ? 'lib' : 'mix', libView: U.viewId, rows: Math.round(T.height), sw: tb.scrollWidth, cw: tb.clientWidth, overflow: tb.scrollWidth > tb.clientWidth + 1,
    overlaps, outside, clipped, missing, lost, inMenu,
    title: vt ? { w: vt.clientWidth, full: vt.scrollWidth } : null, search: input ? Math.round(input.getBoundingClientRect().width) : 0,
    appScroll: document.querySelector('#app').scrollWidth > document.querySelector('#app').clientWidth + 1
  };
})()`;
const okBar = (m) => !m.overflow && !m.overlaps.length && !m.outside.length && !m.clipped.length && !m.missing.length && !m.lost.length && m.search >= 140 && m.title && m.title.w >= Math.min(m.title.full, 90) - 1;

const PANEL = (p) => `(() => { const A = nexuraApp, U = A.libraryUI;
  if (${JSON.stringify(p)} === 'abierto') { A.setSetting('libRail', 'off'); U.updateRail(); U.root.classList.remove('tree-toggled'); }
  else { A.setSetting('libRail', 'on'); U.updateRail(); U.root.classList.add('tree-toggled'); }
  U.placeSideRs(); return true; })()`;
const VIEW = (v) => `(() => { nexuraApp.setScreenView(${JSON.stringify(v)}); return true; })()`;

app.on('window-all-closed', () => {});
setTimeout(() => { console.log('✗ la prueba no ha terminado en 12 minutos'); app.exit(2); }, 12 * 60000).unref();
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const noMidi = (perm) => perm !== 'midi' && perm !== 'midiSysex';
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(noMidi(perm)));
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => noMidi(perm));
  const report = { errors: [], checks: {}, medidas: {}, ok: true };
  const check = (name, cond, data) => { report.checks[name] = { ok: !!cond, ...data }; if (!cond) { report.ok = false; console.log('✗', name, JSON.stringify(data).slice(0, 1500)); } else console.log('✓', name); };

  const win = new BrowserWindow({ width: 1686, height: 1000, useContentSize: true, show: false, paintWhenInitiallyHidden: true, webPreferences: { backgroundThrottling: false, offscreen: true } });
  win.webContents.on('console-message', (_e, level, message, line, src) => { if (level >= 3) report.errors.push(`${message} (${path.basename(src || '')}:${line})`); });
  await load(win);
  const data = seed();
  await js(win, `localStorage.clear(); localStorage.setItem('nexura_library', ${JSON.stringify(JSON.stringify(data.library))}); localStorage.setItem('nexura_settings', ${JSON.stringify(JSON.stringify(data.settings))}); true`);
  await load(win); await ready(win);

  // ---------------------------------------------------------------- 0. estilo de onda: migración del valor antiguo
  if (!ONLY_SHOTS) {
    await wait(1200);
    const r = await js(win, `(() => { const A = nexuraApp, b = document.querySelector('#wave-layout-toggle [data-wave-layout="superior"]');
      return { setting: A.settings.waveLayout, app: A.waveLayout, body: document.body.dataset.waveLayout, boton: b ? b.getAttribute('aria-pressed') : null, texto: b ? b.textContent : null,
        guardado: JSON.parse(localStorage.getItem('nexura_settings') || '{}').waveLayout, informe: A.perfDiag ? A.perfDiag.snapshot().layout : '(sin perfDiag)',
        restos: document.querySelectorAll('[data-wave-layout]:not([data-wave-layout="deck"]):not([data-wave-layout="superior"])').length }; })()`);
    check('Estilo de onda: el valor guardado antiguo pasa a «superior» (ajuste, app, botón SUPERIOR pulsado y guardado)', r.setting === 'superior' && r.app === 'superior' && r.body === 'superior' && r.boton === 'true' && r.guardado === 'superior' && !r.restos, r);
    check('Informe técnico: la vista de onda se llama «superior»', r.informe === 'superior', r);
    // la otra elección también se conserva
    await js(win, `nexuraApp.setWaveLayout('deck'); nexuraApp.flushAll && nexuraApp.flushAll(); true`);
    await wait(600);
    await load(win); await ready(win);
    const d = await js(win, `({ setting: nexuraApp.settings.waveLayout, app: nexuraApp.waveLayout, body: document.body.dataset.waveLayout })`);
    check('Estilo de onda: «EN DECK» se conserva al volver a abrir', d.setting === 'deck' && d.app === 'deck' && d.body === 'deck', d);
    // una llamada con el nombre antiguo (p. ej. desde una prueba o un ajuste importado) también vale
    const old = await js(win, `(() => { nexuraApp.setWaveLayout('serato'); return { app: nexuraApp.waveLayout, setting: nexuraApp.settings.waveLayout }; })()`);
    check('Estilo de onda: el nombre antiguo se traduce a «superior» también al elegirlo', old.app === 'superior' && old.setting === 'superior', old);
  }

  // ---------------------------------------------------------------- 1. la barra a 1686 px (capturas)
  for (const view of ['lib', 'mix']) {
    await js(win, VIEW(view)); await js(win, PANEL('abierto'));
    await js(win, `nexuraApp.libraryUI.setView('crate:long'); true`);
    await setWidth(win, 1686, 1000);
    await wait(400);
    const m = await js(win, MEASURE);
    report.medidas[`1686-${view}`] = m;
    if (!ONLY_SHOTS) check(`1686 px · ${view === 'lib' ? 'Biblioteca' : 'Mezcla'}: barra sin solapes ni recortes y todo accesible`, okBar(m), m);
    else console.log(`  1686 ${view}: solapes ${m.overlaps.join(', ') || 'ninguno'} · desborda ${m.overflow} · buscador ${m.search}`);
    const r = await js(win, `(() => { const b = document.querySelector('#library .lib-toolbar').getBoundingClientRect(); return { x: Math.max(0, Math.floor(b.left) - 4), y: Math.max(0, Math.floor(b.top) - 4), width: Math.ceil(b.width) + 8, height: Math.ceil(b.height) + 8 }; })()`);
    await shot(win, `${PREFIX}-barra-1686px-${view}`, r);
    await shot(win, `${PREFIX}-ventana-1686px-${view}`);
  }

  // ---------------------------------------------------------------- 2. barrido de anchos
  const widths = [];
  for (let w = 1024; w <= 2560; w += 40) widths.push(w);
  widths.push(1686, 2560);
  const fails = [];
  let n = 0;
  for (const view of ['lib', 'mix']) {
    await js(win, VIEW(view));
    for (const panel of ['abierto', 'cerrado']) {
      await js(win, PANEL(panel));
      for (const w of [...new Set(widths)].sort((a, b) => a - b)) {
        await setWidth(win, w, 900);
        for (const lv of ['crate:long', 'all', 'history:s2']) {
          await js(win, `nexuraApp.libraryUI.setView(${JSON.stringify(lv)}); true`);
          const m = await js(win, MEASURE);
          n++;
          if (!okBar(m)) fails.push({ view, panel, ...m });
        }
      }
    }
  }
  report.medidas.barrido = { pruebas: n, fallos: fails.length, ejemplos: fails.slice(0, 12) };
  console.log(`  barrido: ${n} medidas · ${fails.length} con problemas` + (fails.length ? ' · p. ej. ' + fails.slice(0, 4).map(f => `${f.view}/${f.panel}/${f.libView}@${f.w}: ${[...f.overlaps, ...f.outside.map(o => 'fuera ' + o), ...f.clipped.map(c => 'recortado ' + c), ...f.lost.map(c => 'perdido ' + c), f.overflow ? 'desborda' : ''].filter(Boolean).join(', ')}`).join(' | ') : ''));
  if (!ONLY_SHOTS) check(`Barrido 1024–2560 px (pasos de 40) · Biblioteca y Mezcla · panel abierto y cerrado · crate larga, Todas e Historial: ${n} medidas sin solapes, recortes ni acciones perdidas`, n > 400 && !fails.length, { fallos: fails.length, ejemplos: fails.slice(0, 6) });

  // capturas de muestra con lo que pasa al menú ≡
  if (!ONLY_SHOTS) {
    for (const [w, view, panel] of [[1024, 'mix', 'abierto'], [1366, 'lib', 'abierto'], [1686, 'lib', 'cerrado'], [2560, 'lib', 'abierto']]) {
      await js(win, VIEW(view)); await js(win, PANEL(panel)); await js(win, `nexuraApp.libraryUI.setView('crate:long'); true`);
      // en Mezcla y estrecha, la biblioteca queda más abajo: ventana más alta para que la barra salga en la captura
      await setWidth(win, w, 900);
      await wait(600);
      const m = await js(win, MEASURE);
      console.log(`  ${w} ${view}/${panel}: en ≡ → ${m.inMenu.join(', ') || 'nada'} · buscador ${m.search} px · título ${m.title.w}/${m.title.full} px`);
      const r = await js(win, `(() => { const b = document.querySelector('#library .lib-toolbar').getBoundingClientRect(); return { x: Math.max(0, Math.floor(b.left) - 4), y: Math.max(0, Math.floor(b.top) - 4), width: Math.ceil(b.width) + 8, height: Math.ceil(b.height) + 8 }; })()`);
      if (w <= 1920) {
        // en Mezcla y estrecha, la biblioteca queda bajo los decks: se desplaza a la vista antes de capturar
        const rv = await js(win, `(() => { const tb = document.querySelector('#library .lib-toolbar'); tb.scrollIntoView({ block: 'center' }); const b = tb.getBoundingClientRect(); return { x: Math.max(0, Math.floor(b.left) - 4), y: Math.max(0, Math.floor(b.top) - 4), width: Math.ceil(b.width) + 8, height: Math.ceil(b.height) + 8 }; })()`);
        await shot(win, `${PREFIX}-barra-${w}px-${view}-${panel}`, rv.y + rv.height <= (await js(win, 'innerHeight')) ? rv : r);
      }
    }
  }
  await js(win, PANEL('abierto'));

  // ---------------------------------------------------------------- 3. guardar tracklist
  if (!ONLY_SHOTS) {
    await setWidth(win, 1686, 1000);
    await js(win, VIEW('lib'));
    await js(win, `nexuraApp.libraryUI.setView('history:s2'); true`);
    await wait(300);
    // captura de lo que se descarga (sin abrir el diálogo de guardar)
    await js(win, `(() => { window.__got = []; window.__blobs = {}; const orig = HTMLAnchorElement.prototype.click, ou = URL.createObjectURL;
      URL.createObjectURL = (b) => { const u = ou.call(URL, b); window.__blobs[u] = b; return u; };
      HTMLAnchorElement.prototype.click = function () { const b = window.__blobs[this.href]; if (this.download && b) { const name = this.download; b.text().then(text => window.__got.push({ name, text })); } else orig.call(this); }; return true; })()`);
    const save = async (fmt) => {
      await js(win, `window.__got.length = 0; true`);
      await wait(200);
      const r = await js(win, `(async () => { const ov = document.querySelector('.modal-ov'); if (!ov) return { error: 'sin diálogo' };
        const opts = [...ov.querySelectorAll('input[type=radio]')].map(i => ({ v: i.value, on: i.checked, label: i.closest('label')?.textContent.trim() }));
        if (${JSON.stringify(fmt)}) ov.querySelector('input[type=radio][value=' + ${JSON.stringify(fmt)} + ']').click();
        const title = ov.querySelector('h2').textContent;
        ov.querySelector('.modal-foot .btn.primary').click();
        for (let i = 0; i < 40 && !window.__got.length; i++) await new Promise(r => setTimeout(r, 50));
        return { title, opts, got: window.__got[0] || null }; })()`);
      return r;
    };
    const b = await js(win, `(() => { const e = document.querySelector('#library .lib-toolbar .lib-tracklist'); if (!e) return null; const r = e.getBoundingClientRect(); return { text: e.textContent.trim(), visible: r.width > 0 }; })()`);
    check('Vista de una sesión del Historial: botón «Guardar tracklist» a la vista', b && b.visible && /Guardar tracklist/.test(b.text), { b });
    await js(win, `document.querySelector('#library .lib-toolbar .lib-tracklist').click(); true`);
    await shot(win, `${PREFIX}-dialogo-guardar-tracklist`);
    let r = await save(null);
    const want = '2026-12-05 22-15';
    const txt = r.got && r.got.text || '';
    const lines = txt.split('\n');
    check('Guardar tracklist: el diálogo ofrece texto simple (.txt, marcado por defecto) y CSV', r.opts && r.opts.length === 2 && r.opts.find(o => o.v === 'txt')?.on && r.opts.some(o => o.v === 'csv'), r);
    check('Texto simple: archivo «Nexura-tracklist AAAA-MM-DD HH-MM.txt» con la fecha y la hora locales de la sesión', r.got && r.got.name === `Nexura-tracklist ${want}.txt`, { name: r.got && r.got.name });
    check('Texto simple: cabecera con la fecha de la sesión y una línea por tema «HH:MM  Artista – Título» en hora local', /5 de diciembre de 2026/.test(lines[0] || '') && lines.includes('22:15  Artista 0 – Pista de prueba 1') && lines.includes('22:19  Ñandú & Árbol – Canción con «comillas»; y punto y coma') && lines.includes('22:24  Pista de prueba 4') && lines.includes('23:16  Artista 4 – Pista de prueba 5'), { txt });
    check('Texto simple: sin rutas de archivos', !/web:|\.mp3|[A-Z]:\\\\|\//.test(txt.replace(/^.*\n/, '')), { txt });
    await js(win, `document.querySelector('#library .lib-toolbar .lib-tracklist').click(); true`);
    r = await save('csv');
    const csv = r.got && r.got.text || '';
    check('CSV: «Nexura-tracklist AAAA-MM-DD HH-MM.csv» con las columnas de siempre y sin rutas', r.got && r.got.name === `Nexura-tracklist ${want}.csv` && /^﻿?"Hora";"Deck";"Artista";"Título";"BPM";"Tonalidad"/.test(csv) && csv.split('\n').length === 5 && !/web:|\.mp3/.test(csv), { name: r.got && r.got.name, csv });
    await shot(win, `${PREFIX}-historial-guardar-tracklist`);
    // menú ≡ en la sesión abierta: «de esta sesión»
    const here = await js(win, `(() => { const it = nexuraApp.libraryUI.libMenu().find(i => /tracklist/i.test(i.label || '')); const label = it.label; it.fn(); return { label }; })()`);
    r = await save(null);
    check('Menú ≡ en una sesión del Historial: «Guardar tracklist de esta sesión…»', /esta sesión/.test(here.label) && r.got && r.got.name === `Nexura-tracklist ${want}.txt`, { here, name: r.got && r.got.name });
    // menú ≡ en otra vista: sesión actual (o la última si aún no ha sonado nada en esta)
    await js(win, `nexuraApp.libraryUI.setView('crate:long'); true`);
    await wait(200);
    const mi = await js(win, `(() => { const it = nexuraApp.libraryUI.libMenu().find(i => /tracklist/i.test(i.label || '')); if (!it) return null; const label = it.label; it.fn(); return { label }; })()`);
    r = await save(null);
    check('Menú ≡: «Guardar tracklist» de la sesión (la última, si en esta aún no ha sonado nada)', mi && /tracklist/i.test(mi.label) && r.got && r.got.name === `Nexura-tracklist ${want}.txt`, { mi, name: r.got && r.got.name });
    // sesión actual: suena una pista → el menú guarda la de ahora
    const cur = await js(win, `(() => { const L = nexuraApp.library; L.logPlay(L.tracks.get('t7'), 0); const it = nexuraApp.libraryUI.libMenu().find(i => /tracklist/i.test(i.label || '')); const label = it.label; it.fn(); return { label, date: L.session.date }; })()`);
    r = await save(null);
    const p = (x) => String(x).padStart(2, '0'), sd = new Date(cur.date), stamp = `${sd.getFullYear()}-${p(sd.getMonth() + 1)}-${p(sd.getDate())} ${p(sd.getHours())}-${p(sd.getMinutes())}`;
    check('Menú ≡: con la sesión en marcha guarda la sesión actual', /actual/i.test(cur.label) && r.got && r.got.name === `Nexura-tracklist ${stamp}.txt` && /Pista de prueba 8/.test(r.got.text), { cur, name: r.got && r.got.name, text: r.got && r.got.text });
    // clic derecho en la sesión del árbol
    const ctx = await js(win, `(async () => { nexuraApp.setSetting('libHistOpen', true); nexuraApp.libraryUI.renderSide(); await new Promise(r => setTimeout(r, 200));
      const it = document.querySelector('.side-item[data-view="history:s1"]'); if (!it) return { error: 'sin sesión en el árbol' };
      const r = it.getBoundingClientRect(); it.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 10, clientY: r.top + 5 }));
      await new Promise(r => setTimeout(r, 100)); const items = [...document.querySelectorAll('.ctx-item')]; const t = items.find(x => /tracklist/i.test(x.textContent));
      const labels = items.map(x => x.textContent); if (t) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return { labels }; })()`);
    r = await save(null);
    check('Clic derecho en una sesión del Historial: «Guardar tracklist…»', ctx.labels && ctx.labels.some(l => /Guardar tracklist/.test(l)) && r.got && r.got.name === 'Nexura-tracklist 2026-12-04 21-05.txt', { ctx, name: r.got && r.got.name });
    await js(win, `document.querySelectorAll('.modal-ov').forEach(m => m.remove()); nexuraApp.closeMenus && nexuraApp.closeMenus(); true`);
  }

  // ---------------------------------------------------------------- 4. nada sobresale de la ventana en Mezcla
  for (const [w, h] of [[1280, 800], [1366, 768], [1920, 1080]]) {
    await setWidth(win, w, h);
    await js(win, VIEW('mix'));
    await js(win, `nexuraApp.libraryUI.setView('crate:long'); true`);
    await wait(500);
    const r = await js(win, `(() => { const a = document.querySelector('#app'); const out = [...document.querySelectorAll('#app *')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 0.5 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 8).map(e => (e.id ? '#' + e.id : '') + '.' + [...e.classList].join('.') + ' → ' + Math.round(e.getBoundingClientRect().right - innerWidth) + ' px');
      return { appScroll: a.scrollWidth > a.clientWidth + 1, sw: a.scrollWidth, cw: a.clientWidth, docScroll: document.documentElement.scrollWidth > innerWidth + 1, out }; })()`);
    report.medidas[`mezcla-${w}x${h}`] = r;
    if (!ONLY_SHOTS) check(`${w}×${h} · Mezcla: nada sobresale de la ventana (sin scroll horizontal)`, !r.appScroll && !r.docScroll && !r.out.length, r);
    else console.log(`  ${w}×${h} mezcla: scroll ${r.appScroll} (${r.sw}/${r.cw}) · ${r.out.join(' · ') || 'nada sobresale'}`);
    if (w === 1366) await shot(win, `${PREFIX}-mezcla-1366x768`);
  }

  report.errors = report.errors.filter(e => !/favicon|ERR_/i.test(e));
  if (report.errors.length) { report.ok = false; console.log('✗ errores en consola: ' + report.errors.join(' | ')); } else console.log('✓ sin errores en la consola');
  fs.writeFileSync(path.join(OUT, `informe-ui-rc15-${PREFIX}.json`), JSON.stringify(report, null, 2));
  console.log(ONLY_SHOTS ? '\nCAPTURAS HECHAS' : report.ok ? '\nTODO OK' : '\nHAY FALLOS', `· informe en ${OUT}${path.sep}informe-ui-rc15-${PREFIX}.json`);
  app.exit(ONLY_SHOTS || report.ok ? 0 : 1);
});

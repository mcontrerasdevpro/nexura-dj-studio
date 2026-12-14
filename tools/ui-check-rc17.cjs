// rc.17, con Electron contra `node tools/serve.js` (5180) y audio simulado (sin música real):
// - Ajustes → IA: el control nuevo «Adelantar la mezcla (compases)» está junto a los compases de transición, de 0 a 16,
//   no se solapa con nada ni se sale de la ventana (1280×800, 1024×700 y 375×740) y se guarda en los ajustes;
// - fin audible perezoso: una pista analizada antes de la rc.17 (sin `audibleEnd`) lo calcula al cargarla en un deck,
//   con la onda guardada (10 s de silencio al final → ≈ 10 s antes del final del archivo), sin reanalizar;
// - Autoplay con «Mezcla con sync»: el punto de mezcla del deck que suena acaba antes del fin audible, la vista
//   general de la onda lo marca y «Adelantar la mezcla» lo mueve exactamente esos compases;
// - sin errores en la consola.
// Capturas en .revision/capturas-rc17/ (--capturas=<carpeta>). Uso: npx electron tools/ui-check-rc17.cjs
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);
const OUT = arg('capturas') || path.join(__dirname, '..', '.revision', 'capturas-rc17');
const URL = process.env.NEXURA_URL || 'http://localhost:5180/index.html';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const DUR = 120, SIL = 10, BPM = 128;   // pistas simuladas de 120 s con 10 s de silencio al final

function seed() {
  const now = Date.now();
  const tracks = ['Uno', 'Dos', 'Tres'].map((title, i) => ({
    id: 't' + i, path: `web:${title}.mp3:${2000 + i}`, source: 'local', title, artist: 'Prueba', album: '', genre: 'House', year: '2025',
    comment: '', rating: 0, bpm: BPM, firstBeat: 0, key: '', camelot: '8A', duration: DUR, size: 2000 + i, rmsDb: -14,
    cues: Array(8).fill(null), loops: Array(8).fill(null), cueLoops: Array(8).fill(null), added: now - i * 1000, plays: 0, lastPlayed: 0,
    analyzed: true, energy: 5, sections: []   // analizada «antes de la rc.17»: sin audibleEnd
  }));
  return {
    library: { version: 1, tracks, crates: [{ id: 'c', name: 'Prueba rc17', ids: tracks.map(t => t.id), created: now }], smart: [], history: [], prepare: [], ytPlaylists: [] },
    settings: { libView: 'crate:c', crateSort: 'custom', waveLayout: 'superior', libSideW: 230, libSort: { field: null, dir: 1 }, autoAnalyze: false, automixBars: 16,
      automixAdvanceBars: 0, autoplay: { order: 'list', transition: 'sync', fadeSecs: 5, repeat: true, skipPlayed: false } }
  };
}
const load = async (win) => { for (let i = 0; i < 4; i++) { try { await win.loadURL(URL); return; } catch (e) { await wait(800); } } throw new Error('no se pudo cargar ' + URL); };
const js = (win, code) => win.webContents.executeJavaScript(code, true).catch(e => ({ error: String(e && e.message || e) }));
async function shot(win, name) {
  win.webContents.invalidate(); await wait(400);
  fs.writeFileSync(path.join(OUT, name + '.png'), (await win.webContents.capturePage()).toPNG());
  console.log('captura', name);
}

// audio simulado (bombo a 128 BPM) y onda guardada con el mismo silencio final
const SETUP = `(() => {
  const A = nexuraApp, ctx = A.engine.ctx;
  const lvl = (t) => (t < ${DUR - SIL} ? 1 : 0);
  A.decode = async () => {
    const sr = ctx.sampleRate, b = ctx.createBuffer(2, Math.round(sr * ${DUR}), sr);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { const t = i / sr, ph = (t * ${BPM} / 60) % 1; d[i] = lvl(t) * 0.4 * Math.exp(-ph * 12) * Math.sin(2 * Math.PI * 60 * t); } }
    return b;
  };
  const RATE = 150, nb = ${DUR} * RATE, data = new Uint8Array(nb * 4);
  for (let i = 0; i < nb; i++) { const t = i / RATE, ph = (t * ${BPM} / 60) % 1, v = Math.round(lvl(t) * (ph < 0.15 ? 230 : 170)); data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v >> 1; data[i * 4 + 3] = v >> 2; }
  const wave = { data, rate: RATE };
  A.analyzer.getWave = async (id) => { A.analyzer.waves.set(id, wave); return wave; };
  A.analyzer.analyzeTrack = async () => ({});
  return true;
})()`;

// solapes y desbordes de las filas de la página de ajustes
const LAYOUT = `(() => {
  const page = document.querySelector('.settings .set-page');
  const rows = [...page.querySelectorAll('.set-row')];
  const row = rows.find(r => r.querySelector('.set-label')?.firstChild?.textContent?.startsWith('Adelantar la mezcla'));
  if (!row) return { found: false };
  const inp = row.querySelector('input');
  const R = (e) => e.getBoundingClientRect();
  const over = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  const ri = rows.indexOf(row), prev = rows[ri - 1];
  const rowOverlaps = rows.filter(r => r !== row && over(R(r), R(row))).length;
  const lab = row.querySelector('.set-label'), ctl = row.querySelector('.set-ctl');
  inp.scrollIntoView({ block: 'center' });
  const ri2 = R(inp);
  return { found: true, prevLabel: prev && prev.querySelector('.set-label').firstChild.textContent, min: inp.min, max: inp.max, step: inp.step, value: inp.value,
    rowOverlaps, labelCtlOverlap: over(R(lab), R(ctl)), inView: ri2.left >= 0 && ri2.right <= innerWidth + 0.5 && ri2.width > 20,
    pageScrollX: page.scrollWidth - page.clientWidth, docScrollX: document.documentElement.scrollWidth - innerWidth };
})()`;

app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const report = { errors: [], checks: {}, ok: true };
  const check = (name, cond, data) => { report.checks[name] = { ok: !!cond, ...data }; if (!cond) { report.ok = false; console.log('✗', name, JSON.stringify(data)); } else console.log('✓', name); };

  const win = new BrowserWindow({ width: 1280, height: 800, useContentSize: true, show: false, paintWhenInitiallyHidden: true, webPreferences: { backgroundThrottling: false, offscreen: true } });
  win.webContents.on('console-message', (_e, level, message, line, src) => { if (level >= 3) report.errors.push(`${message} (${path.basename(src || '')}:${line})`); });
  await load(win);
  const data = seed();
  await js(win, `localStorage.clear(); localStorage.setItem('nexura_library', ${JSON.stringify(JSON.stringify(data.library))}); localStorage.setItem('nexura_settings', ${JSON.stringify(JSON.stringify({ welcomeDone: true, screenView: 'mix', viewDefaultV2: true, ...data.settings }))}); true`);
  await load(win);
  await wait(2500);
  await js(win, `document.querySelector('.start-overlay')?.remove(); document.querySelectorAll('.modal-ov').forEach(m => m.remove()); nexuraApp.engine.resume(); true`);
  await js(win, SETUP);

  // 1) Ajustes → IA a varios anchos
  for (const [w, h] of [[1280, 800], [1024, 700], [375, 740]]) {
    win.setContentSize(w, h); await wait(500);
    await js(win, `nexuraApp.closeModal?.(); nexuraApp.settingsUI.open('ai'); true`); await wait(700);
    const L = await js(win, LAYOUT);
    await shot(win, `ajustes-ia-${w}x${h}`);
    check(`${w}×${h} · «Adelantar la mezcla» tras los compases de transición, 0-16, sin solapes ni desbordes`,
      L.found && /Compases de transición/.test(L.prevLabel) && L.min === '0' && L.max === '16' && L.value === '0' && !L.rowOverlaps && !L.labelCtlOverlap && L.inView && L.pageScrollX <= 1 && L.docScrollX <= 1, L);
  }
  win.setContentSize(1280, 800); await wait(500);
  // se guarda como los demás ajustes
  const saved = await js(win, `(() => { const inp = [...document.querySelectorAll('.set-row')].find(r => r.textContent.startsWith('Adelantar la mezcla')).querySelector('input');
    inp.value = '8'; inp.dispatchEvent(new Event('change')); const v = nexuraApp.settings.automixAdvanceBars; nexuraApp.setSetting('automixAdvanceBars', 0); return v; })()`);
  check('El ajuste se guarda en los ajustes (8 compases)', saved === 8, { saved });
  await js(win, `nexuraApp.closeModal?.(); document.querySelectorAll('.modal-ov').forEach(m => m.remove()); true`);

  // 2) Autoplay con mezcla con sync: carga perezosa del fin audible y punto de mezcla
  await js(win, `(() => { const ui = nexuraApp.libraryUI; ui.setView('crate:c'); ui.refresh(); ui.sel = new Set(['t0']); ui.cursor = ui.anchor = 0; ui.renderRows(); return true; })()`);
  await js(win, `nexuraApp.autoplay.start(); true`);
  await wait(3500);
  const st = await js(win, `(() => { const A = nexuraApp, ap = A.autoplay, cur = ap.current(); if (!cur) return { cur: null };
    const t = cur.track, p = A.automix.mixOutPoint(cur), mk = ap.markFor(cur);
    return { id: t.id, ae: t.audibleEnd, aeV: t.audibleEndV, dur: cur.duration, p, mk: mk && { t: mk.t, len: mk.len }, beat: (p.t - (t.firstBeat || 0)) * ${BPM} / 60 }; })()`);
  check('Fin audible calculado al cargar (pista analizada antes de la rc.17), sin reanalizar', st.aeV >= 1 && Math.abs(st.ae - (DUR - SIL)) < 0.7, st);
  check('Punto de mezcla: acaba antes del fin audible y empieza en el 1 del compás', st.p && st.p.t + st.p.len <= st.ae - 1 + 1e-6 && Math.abs(st.beat / 4 - Math.round(st.beat / 4)) < 1e-6 && st.p.source === 'end', st);
  check('La vista general de la onda marca la mezcla prevista', st.mk && Math.abs(st.mk.t - st.p.t) < 1e-6, st);
  await shot(win, 'autoplay-marca-mezcla');
  // «Adelantar la mezcla» 8 compases → 15 s antes a 128 BPM (o el tope del 40 %)
  const adv = await js(win, `(() => { const A = nexuraApp, cur = A.autoplay.current(); A.setSetting('automixAdvanceBars', 8); const p8 = A.automix.mixOutPoint(cur); A.setSetting('automixAdvanceBars', 0); const p0 = A.automix.mixOutPoint(cur); return { p0: p0.t, p8: p8.t }; })()`);
  const bar = 240 / BPM;
  check('Adelantar 8 compases: 8 compases antes (o el 40 % del tema)', Math.abs((adv.p0 - adv.p8) - 8 * bar) < 1e-6 || Math.abs(adv.p8 - DUR * 0.4) < bar, adv);
  await js(win, `nexuraApp.autoplay.stop(true); nexuraApp.decks.forEach(d => d.pause()); true`);

  check('sin errores en la consola', !report.errors.length, { errors: report.errors.slice(0, 10) });
  fs.writeFileSync(path.join(OUT, 'informe-ui-rc17.json'), JSON.stringify(report, null, 2));
  console.log(report.ok ? '\nTODO OK' : '\nHAY FALLOS', '· informe en', path.join(OUT, 'informe-ui-rc17.json'));
  app.exit(report.ok ? 0 : 1);
});

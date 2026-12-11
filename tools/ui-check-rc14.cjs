// rc.14, con Electron contra `node tools/serve.js` (5180):
// - nombres de los efectos de FX 1 y FX 2 legibles a 1280×800, 1366×768 y 1920×1080, en la vista Biblioteca (botón FX)
//   y en la vista Mezcla (con ☰ cuando la franja de efectos va plegada): el nombre COMPLETO del efecto elegido cabe en
//   su selector, también con los nombres más largos, y además lo dice el texto de ayuda; la franja no desborda;
// - zoom de la onda con «+» y «-» de la fila principal en teclado español (e.key «+» / «-», código BracketRight /
//   Slash), Mayús + 0 («=»), y las de EE. UU. y el teclado numérico; los pads (1 … 8) no hacen zoom;
// - el nombre de la grabación lleva la fecha y la hora locales: «Nexura-set AAAA-MM-DD HH-MM.mp3»;
// - sin errores en la consola.
// Capturas en .revision/capturas-rc14/ (NEXURA_CAPTURAS para otra carpeta; NEXURA_PREFIJO=antes para las del código
// anterior). Uso: npx electron tools/ui-check-rc14.cjs
'use strict';
const { app, BrowserWindow, session } = require('electron');
const fs = require('fs');
const path = require('path');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// (también como argumentos: --capturas=<carpeta> --antes)
const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);
const OUT = arg('capturas') || process.env.NEXURA_CAPTURAS || path.join(__dirname, '..', '.revision', 'capturas-rc14');
const PREFIX = process.argv.includes('--antes') ? 'antes' : (process.env.NEXURA_PREFIJO || 'despues');
const ONLY_SHOTS = PREFIX === 'antes'; // con el código anterior solo se hacen las capturas y las medidas
const URL = process.env.NEXURA_URL || 'http://localhost:5180/index.html';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const SIZES = [[1280, 800], [1366, 768], [1920, 1080]];
const LONG = ['stereoflanger', 'reverse', 'combofilter']; // los nombres más largos: «Flanger estéreo», «Reverse Echo», «Filtro combo»

const track = (i) => ({
  id: 't' + i, path: `web:pista${i}.mp3:1`, source: 'local', title: `Pista de prueba ${i + 1}`, artist: `Artista ${i % 23}`, album: '', genre: 'House', year: '2025', comment: '', rating: 0,
  bpm: 124, firstBeat: 0, key: '', camelot: '8A', duration: 200, size: 1, cues: Array(8).fill(null), loops: Array(8).fill(null), cueLoops: Array(8).fill(null),
  added: Date.now() - i * 3600e3, plays: 0, lastPlayed: 0, analyzed: true, energy: 5, sections: []
});
const seed = () => ({
  library: { version: 1, tracks: Array.from({ length: 60 }, (_, i) => track(i)), crates: [], smart: [], history: [], prepare: [], ytPlaylists: [] },
  settings: { welcomeDone: true, libView: 'all', waveLayout: 'superior', autoAnalyze: false, autoGain: false, lastVersion: '9.9.9' }
});

const load = async (win) => { for (let i = 0; i < 4; i++) { try { await win.loadURL(URL); return; } catch (e) { await wait(800); } } throw new Error('no se pudo cargar ' + URL); };
const js = (win, code) => win.webContents.executeJavaScript(code, true).catch(e => ({ error: String(e && e.message || e) }));
async function shot(win, name, rect) {
  win.webContents.invalidate();
  await wait(600);
  const img = await win.webContents.capturePage(rect || undefined);
  fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
  console.log('captura', name);
}
const ready = async (win) => {
  await wait(2500);
  for (let i = 0; i < 40 && (await js(win, `typeof nexuraApp.flushAll`)) !== 'function'; i++) await wait(500);
  await js(win, `document.querySelector('.start-overlay')?.remove(); document.querySelectorAll('.modal-ov').forEach(m => m.remove()); document.querySelectorAll('.toast').forEach(t => t.remove()); nexuraApp.engine.resume(); true`);
  await wait(300);
};

// Para cada selector de efecto de la franja: ¿cabe el nombre completo del efecto elegido? (ancho del texto con la
// fuente del selector frente al hueco que deja el selector, sin el relleno ni la flecha de la lista)
const MEASURE = `(() => {
  const bar = document.querySelector('#fxbar'), cv = document.createElement('canvas').getContext('2d');
  const sels = [...bar.querySelectorAll('select.fx-sel')];
  const out = sels.map(s => {
    const cs = getComputedStyle(s), name = s.options[s.selectedIndex]?.textContent || '';
    cv.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    const text = Math.ceil(cv.measureText(name).width);
    const room = Math.floor(s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 16);
    const b = s.getBoundingClientRect();
    return { name, text, room, w: Math.round(b.width), cabe: text <= room, ayuda: s.title === name, visible: b.width > 0 && b.right <= innerWidth + 0.5 };
  });
  const units = [...bar.querySelectorAll('.fxunit')].map(u => ({ sw: u.scrollWidth, cw: u.clientWidth, h: Math.round(u.getBoundingClientRect().height) }));
  return { n: sels.length, sels: out, units, barH: Math.round(bar.getBoundingClientRect().height), barVisible: bar.getBoundingClientRect().height > 0,
    sinDesborde: units.every(u => u.sw <= u.cw + 1), barFuera: bar.getBoundingClientRect().right > innerWidth + 0.5,
    // (solo informativo: a 1366 × 768 en Mezcla el reloj del deck ya sobresalía unos píxeles antes de la rc.14)
    appScroll: document.querySelector('#app').scrollWidth > document.querySelector('#app').clientWidth + 1 };
})()`;
const SET_FX = (ids) => `(() => { const A = nexuraApp, ids = ${JSON.stringify(ids)}; A.fxUnits.forEach(u => u.slots.forEach((s, i) => s.setEffect(ids[i % ids.length]))); A.emit('fx'); return true; })()`;

app.on('window-all-closed', () => {});
// sin colgarse nunca: a los 8 minutos, fallo y fuera
setTimeout(() => { console.log('✗ la prueba no ha terminado en 8 minutos'); app.exit(2); }, 8 * 60000).unref();
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const noMidi = (perm) => perm !== 'midi' && perm !== 'midiSysex';
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(noMidi(perm)));
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => noMidi(perm));
  const report = { errors: [], checks: {}, medidas: {}, ok: true };
  const check = (name, cond, data) => { report.checks[name] = { ok: !!cond, ...data }; if (!cond) { report.ok = false; console.log('✗', name, JSON.stringify(data)); } else console.log('✓', name); };

  const win = new BrowserWindow({ width: 1280, height: 800, useContentSize: true, show: false, paintWhenInitiallyHidden: true, webPreferences: { backgroundThrottling: false, offscreen: true } });
  win.webContents.on('console-message', (_e, level, message, line, src) => { if (level >= 3) report.errors.push(`${message} (${path.basename(src || '')}:${line})`); });
  await load(win);
  const data = seed();
  await js(win, `localStorage.clear(); localStorage.setItem('nexura_library', ${JSON.stringify(JSON.stringify(data.library))}); localStorage.setItem('nexura_settings', ${JSON.stringify(JSON.stringify(data.settings))}); true`);

  // ---------------------------------------------------------------- 1. nombres de los efectos
  for (const [w, h] of SIZES) {
    win.setContentSize(w, h);
    await load(win); await ready(win);
    for (const view of ['lib', 'mix']) {
      await js(win, `(() => { const A = nexuraApp; A.setScreenView('${view}'); document.body.classList.remove('topbar-expanded'); return true; })()`);
      await wait(400);
      if (view === 'lib') {
        // botón FX de la barra: abre la franja de efectos
        await js(win, `(() => { const b = document.querySelector('#topbar .fx-toggle'); if (!b.classList.contains('on')) b.click(); return true; })()`);
      } else {
        // ☰ (solo se ve cuando la franja va plegada: alto ≤ 900 o modo laptop)
        await js(win, `(() => { const t = document.querySelector('.topbar-menu-toggle'); if (t && t.offsetParent) t.click(); return true; })()`);
      }
      await wait(500);
      for (const [tag, ids] of [['serie', null], ['largos', LONG]]) {
        if (ids) { await js(win, SET_FX(ids)); await wait(300); } else { await js(win, SET_FX(['echo', 'reverb', 'hpf'])); await wait(300); }
        const m = await js(win, MEASURE);
        report.medidas[`${w}x${h}-${view}-${tag}`] = m;
        const vista = view === 'lib' ? 'Biblioteca (FX)' : 'Mezcla' + (h <= 900 ? ' (☰)' : '');
        console.log(`  ${w}×${h} ${vista} ${tag}: ` + m.sels.map(s => `${s.name} ${s.text}/${s.room}`).join(' · '));
        if (!ONLY_SHOTS) {
          check(`${w}×${h} · ${vista} · efectos ${tag === 'serie' ? 'de serie' : 'de nombre largo'}: el nombre completo cabe en los 6 selectores y lo repite el texto de ayuda`,
            m.barVisible && m.n === 6 && m.sels.every(s => s.cabe && s.ayuda && s.visible), m);
          check(`${w}×${h} · ${vista} · efectos ${tag}: la franja de efectos no desborda`, m.sinDesborde && !m.barFuera, { units: m.units, barFuera: m.barFuera, appScroll: m.appScroll });
        }
        if (tag === 'largos' || w === 1280) {
          const r = await js(win, `(() => { const b = document.querySelector('#fxbar').getBoundingClientRect(); return { x: 0, y: Math.max(0, Math.floor(b.top) - 4), width: innerWidth, height: Math.ceil(b.height) + 8 }; })()`);
          await shot(win, `${PREFIX}-${w}x${h}-${view}-${tag}`);
          if (r && !r.error && r.height > 8) await shot(win, `${PREFIX}-${w}x${h}-${view}-${tag}-franja`, r);
        }
      }
    }
  }

  if (!ONLY_SHOTS) {
    // ---------------------------------------------------------------- 2. zoom con + / −
    win.setContentSize(1280, 800);
    await load(win); await ready(win);
    await js(win, `nexuraApp.setScreenView('mix'); true`);
    const press = (key, code, shiftKey = false) => js(win, `(() => { document.activeElement?.blur?.(); const z0 = nexuraApp.waveZoomOf(0);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, code: ${JSON.stringify(code)}, shiftKey: ${shiftKey}, bubbles: true, cancelable: true }));
      document.dispatchEvent(new KeyboardEvent('keyup', { key: ${JSON.stringify(key)}, code: ${JSON.stringify(code)}, bubbles: true }));
      const z1 = nexuraApp.waveZoomOf(0); return { z0, z1, dir: z1 < z0 - 1e-9 ? 1 : z1 > z0 + 1e-9 ? -1 : 0 }; })()`);
    // (waveZoomOf = segundos a la vista: menos segundos = más cerca)
    const cases = [
      ['Teclado español: «+» de la fila principal acerca', '+', 'BracketRight', false, 1],
      ['Teclado español: «-» de la fila principal aleja', '-', 'Slash', false, -1],
      ['Teclado español: Mayús + 0 («=») acerca', '=', 'Digit0', true, 1],
      ['Teclado de EE. UU.: «=» acerca y «-» aleja', '=', 'Equal', false, 1],
      ['Teclado de EE. UU.: «-» aleja', '-', 'Minus', false, -1],
      ['Teclado numérico: + acerca', '+', 'NumpadAdd', false, 1],
      ['Teclado numérico: − aleja', '-', 'NumpadSubtract', false, -1]
    ];
    for (const [name, key, code, shift, want] of cases) {
      await press('-', 'NumpadSubtract'); // parte de un zoom intermedio para que se pueda acercar y alejar
      const r = await press(key, code, shift);
      check('Zoom · ' + name, r.dir === want, r);
    }
    // una tecla con otro atajo no hace zoom aunque dé «+» (p. ej. el 1 en algunas distribuciones: pad 1 del deck 1)
    const r1 = await press('+', 'Digit1');
    check('Zoom · una tecla de pad que da «+» en otra distribución no hace zoom (sigue siendo el pad)', r1.dir === 0, r1);
    const rows = await js(win, `[...document.querySelectorAll('.settings table.keys tr, table.keys tr')].length`);
    const keysRow = await js(win, `(async () => { const A = nexuraApp; const p = document.createElement('div'); A.settingsUI ? A.settingsUI.page_keys(p) : null; const t = [...p.querySelectorAll('tr')].find(tr => /Zoom de la forma de onda/.test(tr.textContent)); return t ? t.textContent : (A.settingsUI ? 'sin fila' : 'sin settingsUI'); })()`);
    check('Ajustes → Atajos: el zoom dice que valen los de la fila principal y los del teclado numérico', /fila principal/.test(String(keysRow)) && /numérico/.test(String(keysRow)), { keysRow, rows });

    // ---------------------------------------------------------------- 3. nombre de la grabación (hora local)
    const rec = await js(win, `(async () => {
      const A = nexuraApp; let got = null; const orig = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { if (this.download) got = this.download; else orig.call(this); };
      const before = new Date();
      await A.toggleRecord(); await new Promise(r => setTimeout(r, 1200)); await A.toggleRecord();
      for (let i = 0; i < 40 && !got; i++) await new Promise(r => setTimeout(r, 250));
      HTMLAnchorElement.prototype.click = orig;
      const p = (n) => String(n).padStart(2, '0'), d = new Date();
      const local = (x) => x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()) + ' ' + p(x.getHours()) + '-' + p(x.getMinutes());
      return { got, esperado: [local(before), local(d)], tz: d.getTimezoneOffset() };
    })()`);
    const okName = rec && rec.got && rec.esperado.some(s => rec.got === 'Nexura-set ' + s + '.mp3' || rec.got === 'Nexura-set ' + s + '.wav');
    check('Grabación: el archivo se llama «Nexura-set AAAA-MM-DD HH-MM» con la hora LOCAL y sin caracteres no válidos en Windows', okName && !/[<>:"/\\|?*]/.test(rec.got), rec);
  }

  report.errors = report.errors.filter(e => !/favicon|ERR_/i.test(e));
  if (report.errors.length) { report.ok = false; console.log('✗ errores en consola: ' + report.errors.join(' | ')); } else console.log('✓ sin errores en la consola');
  fs.writeFileSync(path.join(OUT, `informe-ui-rc14-${PREFIX}.json`), JSON.stringify(report, null, 2));
  console.log(report.ok ? '\nTODO OK' : '\nHAY FALLOS', `· informe en ${path.relative(path.join(__dirname, '..'), OUT)}/informe-ui-rc14-${PREFIX}.json`);
  app.exit(report.ok ? 0 : 1);
});

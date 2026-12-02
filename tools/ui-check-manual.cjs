// Enlace al manual de usuario (PDF) desde la app, con Electron contra `npm run web` (puerto 5180):
// ? → «Manual de usuario (PDF)» y Ajustes → Acerca de → «Manual de usuario (PDF)» abren el PDF de la versión
// publicada (o el del repo si la versión no es x.y.z). Uso: npx electron tools/ui-check-manual.cjs
'use strict';
const { app, BrowserWindow } = require('electron');

const URL = process.env.NEXURA_URL || 'http://localhost:5180/index.html';
const REPO = 'https://github.com/mcontrerasdevpro/nexura-dj-studio';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let ok = true;
const check = (name, cond, extra) => { if (!cond) ok = false; console.log(`${cond ? '✓' : '✗'} ${name}${!cond && extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 400) : ''}`); };

app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1280, height: 800, show: false, webPreferences: { offscreen: true } });
  const js = (code) => win.webContents.executeJavaScript(code, true);
  try {
    for (let i = 0; i < 5; i++) { try { await win.loadURL(URL); break; } catch (_) { await wait(700); } }
    await js(`localStorage.setItem('nexura_settings', JSON.stringify({ welcomeDone: true, lastVersion: '9.9.9' })); true`);
    await win.loadURL(URL); await wait(2000);
    await js(`(() => { document.querySelector('.start-overlay')?.remove(); document.querySelectorAll('.modal-ov').forEach(m => m.remove()); window.__opened = []; nexuraApp.platform.openExternal = (u) => { window.__opened.push(u); return true; }; nexuraApp.info.version = '1.2.3-rc.4'; return true; })()`);
    // menú «?»
    const help = await js(`(() => { nexuraApp.helpMenu(); const items = [...document.querySelectorAll('.ctx.root > .ctx-item')].map(x => x.textContent.trim()); const it = [...document.querySelectorAll('.ctx.root > .ctx-item')].find(x => /Manual de usuario \\(PDF\\)/.test(x.textContent)); it && it.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return { items, opened: window.__opened.slice() }; })()`);
    check('? → «Manual de usuario (PDF)» es la primera entrada del menú de ayuda', help.items[0] === 'Manual de usuario (PDF)', help.items);
    check('…y abre el PDF de la versión publicada en el navegador', help.opened[0] === `${REPO}/releases/download/v1.2.3-rc.4/Nexura-DJ-Studio-Manual.pdf`, help.opened);
    // Ajustes → Acerca de
    await wait(200);
    const about = await js(`(async () => { window.__opened = []; nexuraApp.closeMenus(); nexuraApp.settingsUI.open('about'); await new Promise(r => setTimeout(r, 400)); const a = document.querySelector('#about-manual'); a && a.click(); return { text: a && a.textContent, opened: window.__opened.slice() }; })()`);
    check('Ajustes → Acerca de → «Manual de usuario (PDF)» abre el mismo PDF', about.text === 'Manual de usuario (PDF)' && about.opened[0] === help.opened[0], about);
    // sin versión x.y.z (p. ej. el modo web): el PDF del repo
    const repo = await js(`(() => { nexuraApp.info.version = 'web'; return nexuraApp.manualUrl(); })()`);
    check('Sin versión publicada, enlaza al PDF del repo (docs/)', repo === `${REPO}/blob/main/docs/Nexura-DJ-Studio-Manual.pdf`, repo);
  } catch (e) { ok = false; console.log('✗ error', e && e.stack || e); }
  console.log(ok ? 'MANUAL: todo correcto' : 'MANUAL: hay fallos');
  app.exit(ok ? 0 : 1);
});

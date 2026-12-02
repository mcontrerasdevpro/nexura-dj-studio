// Genera el manual de usuario en PDF: docs/Nexura-DJ-Studio-Manual.pdf (+ docs/manual/version.json).
//   npm run manual                      → capturas nuevas + PDF
//   npm run manual -- --sin-capturas    → solo el PDF, con las capturas que ya hay en docs/manual/img
// Pasos: 1) capturas de la app en modo web (como los ui-check: servidor estático de src/, datos de prueba
// sintéticos generados en la página, sin música real ni rutas personales) → docs/manual/img/*.jpg;
// 2) Markdown de docs/manual/NN-*.md → HTML con su CSS de impresión (tools/manual/manual.css);
// 3) PDF A4 con webContents.printToPDF. El índice lleva números de página: cada capítulo empieza en página
// nueva y se imprime antes por separado para contar sus páginas (y las de cada apartado).
// Se ejecuta con Electron; si se lanza con node, se relanza solo con Electron.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..', '..');
const DOCS = path.join(ROOT, 'docs');
const SRC_DIR = path.join(DOCS, 'manual');
const IMG_DIR = path.join(SRC_DIR, 'img');
const PDF = path.join(DOCS, 'Nexura-DJ-Studio-Manual.pdf');
const VERSION_FILE = path.join(SRC_DIR, 'version.json');
const args = process.argv.slice(2);
const SIN_CAPTURAS = args.includes('--sin-capturas');

if (!process.versions.electron) {
  const electron = require('electron'); // en node, require('electron') devuelve la ruta del ejecutable
  const r = require('child_process').spawnSync(electron, [__filename, ...args], { stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '' } });
  process.exit(r.status == null ? 1 : r.status);
}

const { app, BrowserWindow } = require('electron');
const { markdown, esc } = require('./md.cjs');
const { capture } = require('./capturas.cjs');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.on('window-all-closed', () => {});

const wait = (ms) => new Promise(r => setTimeout(r, ms));
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const hoy = new Date();
const FECHA = `${hoy.getDate()} de ${MESES[hoy.getMonth()]} de ${hoy.getFullYear()}`;

// ---------------------------------------------------------------------------- servidor de la interfaz
function serve() {
  const root = path.join(ROOT, 'src');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.md': 'text/markdown' };
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x').pathname;
    const p = path.normalize(path.join(root, decodeURIComponent(u === '/' ? '/index.html' : u)));
    if (!p.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// ---------------------------------------------------------------------------- HTML del manual
const chapters = () => fs.readdirSync(SRC_DIR).filter(f => /^\d\d-.*\.md$/.test(f)).sort().map((f, i) => {
  const { html, headings } = markdown(fs.readFileSync(path.join(SRC_DIR, f), 'utf8'), { idPrefix: `c${i + 1}-` });
  const h1 = headings.find(h => h.level === 1);
  return { file: f, n: i + 1, html, headings, title: h1 ? h1.text : f };
});

const CSS = fs.readFileSync(path.join(__dirname, 'manual.css'), 'utf8');
const LOGO = (() => {
  for (const p of [path.join(DOCS, 'img', 'icono.png'), path.join(ROOT, 'build', 'icon.png')]) if (fs.existsSync(p)) return pathToFileURL(p).href;
  return '';
})();

function page(body) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><base href="${pathToFileURL(SRC_DIR).href}/">
<title>Nexura DJ Studio · Manual de usuario</title><style>${CSS}</style></head><body>${body}</body></html>`;
}
const cover = () => `<section class="portada">
  ${LOGO ? `<img class="logo" src="${LOGO}" alt="">` : ''}
  <div class="marca"><b>NEXURA</b> DJ STUDIO</div>
  <h1 class="titulo">Manual de usuario</h1>
  <p class="sub">Software DJ para Windows</p>
  <div class="datos"><span>Versión ${esc(pkg.version)}</span><span>${FECHA}</span></div>
  <p class="pie-portada">NexuraIA · nexuraia.com</p>
</section>`;
function toc(chs, pages) {
  const row = (cls, text, pg, id) => `<li class="${cls}"><a href="#${id}"><span class="t">${text}</span><span class="dots"></span><span class="p">${pg == null ? '' : pg}</span></a></li>`;
  return `<section class="indice"><h1 class="no-num">Índice</h1><ol>${chs.map(c => {
    const h1 = c.headings.find(h => h.level === 1);
    const subs = c.headings.filter(h => h.level === 2);
    return row('cap', `<b>${c.n}.</b> ${esc(c.title)}`, pages && pages.ch[c.n], h1 ? h1.id : '') +
      subs.map(h => row('sec', esc(h.text), pages && pages.sec[h.id], h.id)).join('');
  }).join('')}</ol></section>`;
}
const chapterHtml = (c) => `<section class="capitulo" data-n="${c.n}"><div class="cap-num">Capítulo ${c.n}</div>${c.html}</section>`;

// ---------------------------------------------------------------------------- PDF
const FOOTER = `<div style="width:100%;font-family:'Segoe UI',Arial,sans-serif;font-size:8px;color:#8a8f98;padding:0 16mm;display:flex;justify-content:space-between;">
<span>Nexura DJ Studio · Manual de usuario · ${esc(pkg.version)}</span><span class="pageNumber"></span></div>`;
const PRINT = { pageSize: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: FOOTER, preferCSSPageSize: true, margins: { marginType: 'custom', top: 0.6, bottom: 0.7, left: 0.6, right: 0.6 } };
const countPages = (buf) => { const s = buf.toString('latin1'); const m = s.match(/\/Type\s*\/Page(?![s\w])/g); return m ? m.length : 0; };

async function printHtml(win, html, extra = {}) {
  const f = path.join(os.tmpdir(), `nexura-manual-${process.pid}.html`);
  fs.writeFileSync(f, html);
  await win.loadFile(f);
  await win.webContents.executeJavaScript(`Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => document.fonts.ready).then(() => true)`);
  const buf = await win.webContents.printToPDF({ ...PRINT, ...extra });
  try { fs.unlinkSync(f); } catch (_) {}
  return buf;
}

async function buildPdf() {
  const chs = chapters();
  if (!chs.length) throw new Error('No hay capítulos en docs/manual');
  // imágenes que faltan
  const missing = [];
  for (const c of chs) for (const m of c.html.matchAll(/<img src="([^"]+)"/g)) if (!/^file:/.test(m[1]) && !fs.existsSync(path.join(SRC_DIR, m[1]))) missing.push(`${c.file}: ${m[1]}`);
  if (missing.length) throw new Error('Faltan capturas:\n  ' + missing.join('\n  '));

  const win = new BrowserWindow({ show: false, width: 900, height: 1200, webPreferences: { offscreen: true } });
  // páginas de la portada + índice
  const front = countPages(await printHtml(win, page(cover() + toc(chs, null))));
  const pages = { ch: {}, sec: {} };
  let next = front + 1;
  for (const c of chs) {
    const total = countPages(await printHtml(win, page(chapterHtml(c))));
    pages.ch[c.n] = next;
    // apartados: se imprime el capítulo hasta el apartado (y el bloque que lo sigue) y se cuentan las páginas
    const parts = c.html.split(/(?=<h2 )/);
    for (let k = 1; k < parts.length; k++) {
      const id = (/<h2 id="([^"]+)"/.exec(parts[k]) || [])[1];
      const firstBlock = parts[k].split(/\n/).slice(0, 2).join('\n');
      const upto = parts.slice(0, k).join('') + firstBlock;
      const n = countPages(await printHtml(win, page(`<section class="capitulo" data-n="${c.n}"><div class="cap-num">Capítulo ${c.n}</div>${upto}</section>`)));
      pages.sec[id] = next + n - 1;
    }
    next += total;
    console.log(`  capítulo ${c.n} (${c.title}): ${total} págs.`);
  }
  const full = page(cover() + toc(chs, pages) + chs.map(chapterHtml).join('\n'));
  const pdf = await printHtml(win, full, { generateDocumentOutline: true });
  const n = countPages(pdf);
  if (n !== next - 1) console.log(`⚠ el PDF tiene ${n} páginas y se esperaban ${next - 1}: revisa el índice`);
  fs.writeFileSync(PDF, pdf);
  fs.writeFileSync(VERSION_FILE, JSON.stringify({ version: pkg.version, fecha: hoy.toISOString().slice(0, 10), paginas: n, bytes: pdf.length }, null, 2) + '\n');
  win.destroy();
  return { pages: n, bytes: pdf.length };
}

app.whenReady().then(async () => {
  let code = 0, srv = null;
  try {
    fs.mkdirSync(IMG_DIR, { recursive: true });
    if (!SIN_CAPTURAS) {
      for (const f of fs.readdirSync(IMG_DIR)) if (/\.jpg$/i.test(f)) fs.unlinkSync(path.join(IMG_DIR, f)); // sin capturas viejas
      srv = await serve();
      const url = `http://127.0.0.1:${srv.address().port}/index.html`;
      console.log('Capturas de la app (modo web, datos de prueba) →', path.relative(ROOT, IMG_DIR));
      const r = await capture(url, IMG_DIR);
      srv.close(); srv = null;
      if (r.failed.length) console.log(`⚠ capturas que no se han podido hacer: ${r.failed.join(', ')}`);
    }
    console.log('PDF…');
    const r = await buildPdf();
    console.log(`✓ ${path.relative(ROOT, PDF)} · versión ${pkg.version} · ${r.pages} páginas · ${(r.bytes / 1048576).toFixed(1)} MB`);
  } catch (e) {
    code = 1;
    console.error('✗', e && e.stack || e);
  }
  if (srv) srv.close();
  app.exit(code);
});

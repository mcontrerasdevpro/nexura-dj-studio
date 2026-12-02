// Comprueba que el manual en PDF (docs/Nexura-DJ-Studio-Manual.pdf) es de la versión de package.json.
// La versión con la que se generó está en docs/manual/version.json (lo escribe `npm run manual`).
//
// ¿Aviso o fallo? Mismo criterio que .github/workflows/publicar.yml: una versión es «nueva» (se va a
// publicar) si todavía no existe la etiqueta v<versión> en origin. Con una versión nueva, un manual que
// falta o es de otra versión es un FALLO: así un PR que sube la versión no pasa las pruebas sin el manual
// regenerado y ninguna versión se publica con el manual de otra. Si la versión ya está publicada (PR sin
// cambio de versión), es solo un aviso. Si no se puede saber (sin red ni git), aviso claro.
// NEXURA_MANUAL_ESTRICTO=1 fuerza el fallo; =0 lo deja siempre en aviso.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const pdf = path.join(root, 'docs', 'Nexura-DJ-Studio-Manual.pdf');
const vfile = path.join(root, 'docs', 'manual', 'version.json');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;

const problems = [];
let manual = null;
if (!fs.existsSync(pdf)) problems.push('no existe docs/Nexura-DJ-Studio-Manual.pdf');
else if (fs.statSync(pdf).size < 10000) problems.push('docs/Nexura-DJ-Studio-Manual.pdf está vacío o dañado');
if (!fs.existsSync(vfile)) problems.push('no existe docs/manual/version.json');
else {
  try { manual = JSON.parse(fs.readFileSync(vfile, 'utf8')); } catch (_) { problems.push('docs/manual/version.json no se puede leer'); }
  if (manual && manual.version !== version) problems.push(`el manual es de la versión ${manual.version} y package.json dice ${version}`);
}
// capítulos y capturas que el PDF necesita
const mdDir = path.join(root, 'docs', 'manual');
const chapters = fs.existsSync(mdDir) ? fs.readdirSync(mdDir).filter(f => /^\d\d-.*\.md$/.test(f)) : [];
if (!chapters.length) problems.push('no hay capítulos en docs/manual (NN-nombre.md)');
for (const f of chapters) {
  for (const m of fs.readFileSync(path.join(mdDir, f), 'utf8').matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) {
    if (!fs.existsSync(path.join(mdDir, m[1]))) problems.push(`${f}: falta la captura ${m[1]}`);
  }
}

// ¿versión nueva? (sin etiqueta v<versión> en origin)
function isNewVersion() {
  const env = process.env.NEXURA_MANUAL_ESTRICTO;
  if (env === '1') return { nueva: true, por: 'NEXURA_MANUAL_ESTRICTO=1' };
  if (env === '0') return { nueva: false, por: 'NEXURA_MANUAL_ESTRICTO=0' };
  const r = spawnSync('git', ['ls-remote', '--tags', 'origin', `refs/tags/v${version}`], { cwd: root, encoding: 'utf8', timeout: 15000 });
  if (r.status === 0) return { nueva: !r.stdout.trim(), por: r.stdout.trim() ? `la etiqueta v${version} ya existe` : `no existe la etiqueta v${version} en origin` };
  return { nueva: null, por: 'no se ha podido consultar origin (sin red o sin git)' };
}

if (!problems.length) {
  console.log(`✓ Manual al día: versión ${version}${manual && manual.paginas ? ` · ${manual.paginas} páginas` : ''}`);
  process.exit(0);
}
const v = isNewVersion();
const msg = problems.map(p => '  · ' + p).join('\n');
const fix = 'Regenera el manual con «npm run manual» y súbelo en el mismo PR (docs/Nexura-DJ-Studio-Manual.pdf, docs/manual/).';
if (v.nueva === true) {
  console.log(`✗ El manual no está al día para la versión nueva ${version} (${v.por}):\n${msg}\n  ${fix}`);
  process.exit(1);
}
if (v.nueva === null) console.log(`⚠ AVISO: no se sabe si ${version} es una versión nueva (${v.por}). El manual no está al día:\n${msg}\n  ${fix}`);
else console.log(`⚠ AVISO (versión ${version} ya publicada, no es un fallo):\n${msg}\n  ${fix}`);
console.log(`⚠ Manual sin regenerar (aviso)`);
process.exit(0);

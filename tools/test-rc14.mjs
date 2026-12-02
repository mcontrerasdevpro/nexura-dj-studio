// rc.14 · Zoom de la onda con + / − en cualquier distribución de teclado y nombre de las grabaciones en hora local.
// Uso: node tools/test-rc14.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { waveZoomKey, recStamp } from '../src/js/util.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0, total = 0;
const check = (name, ok, data) => { total++; if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${!ok && data !== undefined ? ' ' + JSON.stringify(data) : ''}`); };

// --- Zoom: e.key manda (fila principal en cualquier distribución) y siguen valiendo las posiciones de EE. UU. y el numérico
const K = (key, code) => waveZoomKey({ key, code });
check('Teclado español: «+» de la fila principal (BracketRight) acerca', K('+', 'BracketRight') === 1);
check('Teclado español: «-» de la fila principal (Slash) aleja', K('-', 'Slash') === -1);
check('Teclado español: Mayús + 0 («=») acerca', K('=', 'Digit0') === 1);
check('Teclado de EE. UU.: «=» y Mayús + «=» («+») acercan; «-» aleja', K('=', 'Equal') === 1 && K('+', 'Equal') === 1 && K('-', 'Minus') === -1);
check('Teclado numérico: + acerca y − aleja', K('+', 'NumpadAdd') === 1 && K('-', 'NumpadSubtract') === -1);
check('Las posiciones Equal / Minus siguen valiendo aunque den otro carácter (español: «¡» y «\'»)', K('¡', 'Equal') === 1 && K("'", 'Minus') === -1);
check('Otras teclas no hacen zoom', ['a', '1', ',', '.', 'Enter', ' ', 'F10'].every(k => K(k, 'KeyA') === 0) && waveZoomKey(null) === 0);

// En la app, el zoom se consulta en el «default» del switch de atajos: las teclas con atajo propio no hacen zoom
const appSrc = fs.readFileSync(path.join(root, 'src/js/app.js'), 'utf8');
const kb = appSrc.slice(appSrc.indexOf('bindKeyboard()'), appSrc.indexOf("document.addEventListener('keyup'"));
const padsFirst = kb.indexOf('d0.padDown(ia') > 0 && kb.indexOf('d0.padDown(ia') < kb.indexOf('waveZoomKey(e)');
const inDefault = /default:\s*\{\s*const z = waveZoomKey\(e\)/.test(kb);
check('El zoom solo actúa si la tecla no es de un pad ni de otro atajo (no choca, p. ej. el «+» del 1 en otras distribuciones)', padsFirst && inDefault && !/case 'Equal'|case 'Minus'/.test(kb));

// --- Nombre de las grabaciones: hora LOCAL, legible y ordenable, sin caracteres no válidos en Windows
const d = new Date(2026, 11, 2, 18, 30, 59); // 2 de diciembre de 2026, 18:30:59 hora local
check('Fecha y hora locales: «2026-12-02 18-30»', recStamp(d) === '2026-12-02 18-30', recStamp(d));
check('Con ceros a la izquierda: «2026-01-05 07-04»', recStamp(new Date(2026, 0, 5, 7, 4)) === '2026-01-05 07-04', recStamp(new Date(2026, 0, 5, 7, 4)));
check('Sin caracteres no válidos en Windows (< > : " / \\ | ? *)', !/[<>:"/\\|?*]/.test(recStamp()));
const a = recStamp(new Date(2026, 8, 30, 23, 59)), b = recStamp(new Date(2026, 9, 1, 0, 0)), c = recStamp(new Date(2026, 11, 2, 9, 5));
check('Se ordenan por fecha al ordenar por nombre', [c, a, b].sort().join('|') === [a, b, c].join('|'));
check('No usa UTC (toISOString) para el nombre', !/toISOString\(\)[^\n]*stamp|stamp[^\n]*toISOString/.test(appSrc) && /recStamp\(\)/.test(appSrc));

// el proceso principal deja el nombre válido en Windows y quita las tildes en lugar de cambiarlas por «_»
const mainSrc = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
const m = mainSrc.match(/const safe = (String\(name \|\| 'Nexura-set'\)[^;]+);/);
check('main.js: rec:save limpia el nombre', !!m);
if (m) {
  // eslint-disable-next-line no-new-func
  const safe = new Function('name', 'return ' + m[1]);
  const s1 = safe('Sesión de año: <Nochevieja>? ' + recStamp(d) + '.mp3');
  check('«Sesión de año: <Nochevieja>?» → sin tildes y sin caracteres no válidos', s1 === 'Sesion de ano_ _Nochevieja__ 2026-12-02 18-30.mp3', s1);
  check('Nombre de serie: «Nexura-set 2026-12-02 18-30.mp3»', safe('Nexura-set ' + recStamp(d) + '.mp3') === 'Nexura-set 2026-12-02 18-30.mp3');
}

// --- lamejs en las licencias de terceros (TERCEROS.txt, que es lo que enseña «Licencias de terceros»), en su LEEME y
// en el capítulo 16 del manual, con la misma versión y licencia
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const terceros = read('src/legal/TERCEROS.txt'), leeme = read('src/vendor/lamejs/LEEME-NEXURA.txt'), cap16 = read('docs/manual/16-privacidad-y-licencias.md');
check('TERCEROS.txt: lamejs 1.2.1 con licencia LGPL y su texto de licencia', /^--- lamejs 1\.2\.1 — LGPL/m.test(terceros) && /GNU (LIBRARY|LESSER) GENERAL PUBLIC LICENSE/i.test(terceros.slice(terceros.indexOf('--- lamejs'))));
check('LEEME de lamejs: 1.2.1 y LGPL', /^lamejs 1\.2\.1 — LGPL/.test(leeme));
check('Manual (cap. 16): lamejs 1.2.1 y LGPL', /lamejs 1\.2\.1\*\* \(licencia \*\*LGPL\*\*\)/.test(cap16));
check('La pantalla «Licencias de terceros» muestra TERCEROS.txt', /terceros:\s*\{\s*file:\s*'TERCEROS\.txt'/.test(read('src/js/ui/legal-ui.js')));

console.log(`\n${total - failed}/${total} comprobaciones de la rc.14 (zoom con + / −, nombre de las grabaciones y licencias) correctas`);
process.exit(failed ? 1 : 0);

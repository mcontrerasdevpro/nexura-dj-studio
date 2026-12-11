// rc.15 · «Guardar tracklist» (texto simple y nombre del archivo), estilo de onda con nombre neutro y migración del
// valor guardado antiguo, y ningún nombre de otro programa DJ en valores internos que lleguen a la interfaz o al
// informe técnico. Uso: node tools/test-rc15.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { waveLayoutOf, WAVE_LAYOUTS } from '../src/js/util.js';
import { tracklistText, tracklistFileName, tracklistLine, hhmm } from '../src/js/library/tracklist.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
let failed = 0, total = 0;
const check = (name, ok, data) => { total++; if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${!ok && data !== undefined ? ' ' + JSON.stringify(data) : ''}`); };

// --- Tracklist en texto simple
const t0 = new Date(2026, 11, 5, 22, 15, 40).getTime();
const session = {
  id: 's', date: t0, entries: [
    { id: 'a', title: 'Pista uno', artist: 'Artista A', deck: 0, time: t0 },
    { id: 'b', title: 'Canción «dos»; con punto y coma', artist: 'Ñandú & Árbol', deck: 1, time: t0 + 4 * 60e3 },
    { id: 'c', title: 'Sin artista', artist: '', deck: 0, time: t0 + 9 * 60e3 },
    { id: 'd', title: '', artist: '', deck: 1, time: t0 + 61 * 60e3 },
    { id: 'e', title: 'C:\\Users\\dj\\Música\\Tema sin etiquetas.mp3', artist: '', deck: 0, time: t0 + 70 * 60e3 }
  ]
};
const tracks = new Map([['d', { id: 'd', title: 'Título de la biblioteca', artist: 'Artista D', path: 'C:\\Users\\dj\\Música\\d.mp3' }]]);
const txt = tracklistText(session, tracks);
const lines = txt.split('\n');
check('Cabecera con la fecha de la sesión (día de la semana, día, mes y año) y la hora de inicio', /^Tracklist · sábado, 5 de diciembre de 2026 · 22:15$/.test(lines[0]), lines[0]);
check('Una línea por tema: «HH:MM  Artista – Título» con la hora local en que sonó', lines[2] === '22:15  Artista A – Pista uno' && lines[3] === '22:19  Ñandú & Árbol – Canción «dos»; con punto y coma', lines);
check('Sin artista: solo el título', lines[4] === '22:24  Sin artista', lines[4]);
check('Si la entrada no trae título ni artista se completan con la pista de la biblioteca', lines[5] === '23:16  Artista D – Título de la biblioteca', lines[5]);
check('Sin rutas de archivos: un título que es un nombre de archivo queda sin carpeta ni extensión', lines[6] === '23:25  Tema sin etiquetas' && !/[\\/]|\.mp3|Users/.test(txt), lines[6]);
check('Una línea por tema y nada más (cabecera, línea en blanco y los temas)', lines.filter(Boolean).length === 1 + session.entries.length && txt.endsWith('\n'));
check('Hora con dos cifras: 07:04', hhmm(new Date(2026, 0, 5, 7, 4).getTime()) === '07:04');
check('Línea sin título: «Sin título»', tracklistLine({ title: '', artist: 'X' }) === 'X – Sin título');

// --- Nombre del archivo: fecha y hora LOCALES de la sesión, como las grabaciones (recStamp)
check('Archivo de texto: «Nexura-tracklist 2026-12-05 22-15.txt»', tracklistFileName(session) === 'Nexura-tracklist 2026-12-05 22-15.txt', tracklistFileName(session));
check('Archivo CSV: «Nexura-tracklist 2026-12-05 22-15.csv»', tracklistFileName(session, 'csv') === 'Nexura-tracklist 2026-12-05 22-15.csv');
check('Sin caracteres no válidos en Windows', !/[<>:"/\\|?*]/.test(tracklistFileName(session)));

// --- Interfaz: botón en la vista de la sesión, menú ≡ y clic derecho de la sesión
const ui = read('src/js/ui/library-ui.js'), app = read('src/js/app.js');
check('Botón «Guardar tracklist» en la barra (vista de una sesión del Historial)', /btn\('💾 Guardar tracklist'/.test(ui) && /hist-view/.test(ui) && /\.hist-view \.btn\.lib-tracklist/.test(read('src/css/app.css')));
check('Menú ≡: «Guardar tracklist» de la sesión actual (o la última)', /Guardar tracklist de la sesión actual/.test(ui) && /Guardar tracklist de la última sesión/.test(ui));
check('Clic derecho en una sesión: «Guardar tracklist…» (el CSV sigue dentro del diálogo)', /label: 'Guardar tracklist…'/.test(ui) && !/Exportar CSV/.test(ui));
check('El diálogo ofrece texto simple (por defecto) y CSV', /value: v, checked: v === 'txt'/.test(app) && /opt\('csv'/.test(app) && /historyCsv\(id\)/.test(app));

// --- Estilo de onda: nombre neutro y migración
check('Estilos de onda: «deck» y «superior»', WAVE_LAYOUTS.join(',') === 'deck,superior');
check('Migración: el valor guardado antiguo pasa a «superior»', waveLayoutOf('serato') === 'superior');
check('«deck» y «superior» se conservan; un valor desconocido no se acepta', waveLayoutOf('deck') === 'deck' && waveLayoutOf('superior') === 'superior' && waveLayoutOf('xyz') === null && waveLayoutOf(undefined) === null);
check('Al arrancar se migra el ajuste guardado y se guarda', /saved\.waveLayout !== waveLayoutOf\(saved\.waveLayout\)/.test(app) && /this\.waveLayout = waveLayoutOf\(this\.settings\.waveLayout\) \|\| 'superior'/.test(app));
check('Botón SUPERIOR con el valor nuevo', /data-wave-layout="superior"/.test(read('src/index.html')));

// --- Ningún nombre de otro programa DJ en valores internos, claves de ajustes, interfaz de la onda ni informe técnico
const BRANDS = /serato|rekordbox|traktor|virtual ?dj|mixxx|engine ?dj/i;
// solo pueden nombrarlos los importadores de formatos (código), la migración del ajuste antiguo y la importación de
// mapeos MIDI (lo elige el usuario para cargar su archivo); los perfiles MIDI nombran hardware (p. ej. controladoras
// Kontrol) y remiten a esa importación
const allowedDir = (f) => f.startsWith('src/js/midi/profiles/');
const allowed = new Set(['src/js/library/filemarkers.js', 'src/js/library/import.js', 'src/js/midi/mixxx-import.js', 'src/js/midi/midi.js', 'src/js/ui/settings-ui.js', 'src/js/app.js', 'src/js/util.js', 'src/js/midi/profiles/LEEME.md', 'src/js/ui/welcome.js', 'src/legal/NOVEDADES.md']);
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name).replace(/\\/g, '/')]);
const hits = [...walk('src'), ...walk('main'), 'main.js', 'preload.js'].filter(f => /\.(js|cjs|mjs|html|css|json)$/.test(f) && !allowed.has(f) && !allowedDir(f) && !f.startsWith('src/vendor/')).filter(f => BRANDS.test(read(f).replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '')));
check('Sin nombres de otros programas DJ fuera de los importadores (comentarios aparte)', !hits.length, hits);
const appNoComments = app.replace(/\/\/.*$/gm, '');
check('app.js: solo los nombra el aviso de importar un mapeo MIDI (no el estilo de onda)', !/'serato'|"serato"/.test(appNoComments) && !/serato/i.test(read('src/js/ui/waveform.js')));
check('util.js: el nombre antiguo solo aparece en la tabla de migración', (read('src/js/util.js').match(/serato/gi) || []).length === 1 && /OLD_WAVE_LAYOUTS = \{ serato: 'superior' \}/.test(read('src/js/util.js')));
// rc.16 · importador de mapeos MIDI: el nombre del programa solo describe el formato del archivo
const sui = read('src/js/ui/settings-ui.js'), midiJs = read('src/js/midi/midi.js');
check('rc.16: botones «Importar mapeo de otro programa» (aviso de controladora sin perfil, cada controladora y general de Ajustes → MIDI)', /btn\('Importar mapeo de otro programa', \{ cls: 'micro ctl-mixxx'/.test(app) && (sui.match(/btn\('Importar mapeo de otro programa'/g) || []).length === 2);
check('rc.16: título del diálogo, «Formatos compatibles: Mixxx (.midi.xml)» y nota de no afiliación', /app\.modal\('Importar mapeo de otro programa'/.test(sui) && /'Formatos compatibles: ', el\('b', \{\}, 'Mixxx \(\.midi\.xml\)'\)/.test(sui) && /Nexura DJ Studio no está afiliado a los programas mencionados\. Sus nombres solo indican el formato del archivo\./.test(sui));
check('rc.16: resultado «Mapeo importado (formato Mixxx)» y estado «mapeo importado (Mixxx)»', /'Mapeo importado \(formato Mixxx\)'/.test(sui) && /'mapeo importado \(Mixxx\)'/.test(midiJs));
const visible = (s) => s.replace(/\/\/.*$/gm, '');
check('rc.16: sin los textos antiguos («Importar un mapeo de Mixxx», «Mapeo de Mixxx importado», «scripts de Mixxx»…)', ![app, sui, midiJs, read('src/js/ui/welcome.js')].some(s => /[mM]apeos? de Mixxx|scripts de Mixxx|en Mixxx|carpeta «controllers» de Mixxx/.test(visible(s))));
check('rc.16: en la app no hay ningún mapeo de terceros (.midi.xml / .js de controladoras)', !walk('src').some(f => /\.midi\.xml$|controllers\//i.test(f)));
const report = read('main/report.js');
check('Informe técnico: «vista de onda» con el valor de la app (superior / deck), sin marcas', /vista de onda \$\{p\.layout\}/.test(report) && !BRANDS.test(report));

console.log(`\n${total - failed}/${total} comprobaciones correctas`);
process.exit(failed ? 1 : 0);

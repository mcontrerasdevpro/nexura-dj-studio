// rc.15 · Tracklist de una sesión del Historial para guardar (botón «Guardar tracklist»):
//  · texto simple (.txt, por defecto): la fecha de la sesión arriba y una línea por tema con la hora LOCAL en que sonó
//    y «Artista – Título», listo para pegar en redes;
//  · CSV: el de siempre (Library.historyCsv).
// Solo título y artista: nunca rutas de archivos. Nombre del archivo con la fecha y la hora locales de la sesión,
// como las grabaciones: «Nexura-tracklist 2026-12-05 22-15.txt».
import { recStamp } from '../util.js';

const p2 = (n) => String(n).padStart(2, '0');
export const hhmm = (t) => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
// un título sin etiquetas puede venir del nombre del archivo: si trae carpeta o extensión, se quitan
const clean = (s) => String(s || '').replace(/^.*[\\/]/, '').replace(/\.(mp3|wav|flac|ogg|oga|opus|m4a|aac|aiff?|mp4|webm)$/i, '').replace(/\s+/g, ' ').trim();

// «Artista – Título» (sin artista, solo el título)
export function tracklistLine(e, track = null) {
  const title = clean(e.title || (track && track.title)) || 'Sin título';
  const artist = clean(e.artist || (track && track.artist));
  return artist ? `${artist} – ${title}` : title;
}

export function sessionDateText(t) {
  const d = new Date(t);
  return `${d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${hhmm(t)}`;
}

// tracks: Map id → pista (para completar título o artista que falten en la entrada del historial)
export function tracklistText(session, tracks = null) {
  const lines = [`Tracklist · ${sessionDateText(session.date)}`, ''];
  for (const e of session.entries) lines.push(`${hhmm(e.time)}  ${tracklistLine(e, tracks && tracks.get ? tracks.get(e.id) : null)}`);
  return lines.join('\n') + '\n';
}

export function tracklistFileName(session, ext = 'txt') {
  return `Nexura-tracklist ${recStamp(new Date(session.date))}.${ext === 'csv' ? 'csv' : 'txt'}`;
}

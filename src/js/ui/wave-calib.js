// fran8 · «Desfase de la onda (ms)»: el control de Ajustes → Audio (campo de −500 a +500 con recorte visible y botones
// −/+ 10 ms) y la ayuda para calibrarlo de oído: una barra flotante sobre las ondas mientras suena un tema; en cada beat
// del grid la onda destella (WaveDetail.draw mira app.waveCalib). Si el destello llega ANTES que el golpe que se oye,
// la onda va por delante: +10. Si llega DESPUÉS, va por detrás: −10.
import { el } from '../util.js';
import { btn } from './controls.js';
import { WAVE_OFFSET_MAX, clampWaveOffset } from '../audio/deck.js';

export const WAVE_OFFSET_HINT = 'Si la onda va por delante de lo que oyes (el golpe pasa por la línea antes de sonar), súbelo (+); si va por detrás, bájalo (−).';

// Campo con −10 / +10 y aviso si se recorta. onChange(v) tras guardar
export function waveOffsetControl(app, onChange) {
  const input = el('input', { type: 'number', min: -WAVE_OFFSET_MAX, max: WAVE_OFFSET_MAX, step: 1, class: 'num-in', id: 'set-wave-offset' });
  const note = el('small', { class: 'wave-off-note', id: 'set-wave-offset-note' });
  const show = (v, clipped) => {
    input.value = String(v);
    note.textContent = clipped != null ? `Recortado a ${v} ms (de ${clipped}): el rango es de −${WAVE_OFFSET_MAX} a +${WAVE_OFFSET_MAX} ms` : '';
    note.classList.toggle('warn', clipped != null);
  };
  const set = (raw) => {
    const n = Math.round(Number(String(raw).replace(',', '.')));
    const v = clampWaveOffset(Number.isFinite(n) ? n : 0);
    app.setSetting('waveOffsetMs', v);
    show(v, Number.isFinite(n) && n !== v ? n : null);
    onChange && onChange(v);
  };
  input.addEventListener('change', () => set(input.value));
  const cur = Number(app.settings.waveOffsetMs) || 0;
  const minus = btn('−10', { cls: 'micro', title: 'Dibujar la onda 10 ms antes', onClick: () => set(clampWaveOffset(app.settings.waveOffsetMs) - 10) });
  const plus = btn('+10', { cls: 'micro', title: 'Dibujar la onda 10 ms más tarde', onClick: () => set(clampWaveOffset(app.settings.waveOffsetMs) + 10) });
  minus.id = 'set-wave-offset-minus'; plus.id = 'set-wave-offset-plus';
  // un valor guardado fuera del rango (rc.12 lo admitía escrito a mano) se recorta y se avisa
  if (clampWaveOffset(cur) !== cur) set(cur); else show(cur, null);
  return { box: el('div', { class: 'set-inline wave-off' }, minus, input, el('span', { class: 'muted' }, 'ms'), plus, note), input, set };
}

// Barra flotante de calibrado (sobre las ondas: los ajustes se cierran para que se vean)
export class WaveCalib {
  constructor(app) { this.app = app; this.bar = null; }
  get on() { return !!this.bar; }
  open() {
    const app = this.app;
    if (this.bar) return;
    app.closeModal && app.closeModal();
    const playing = app.decks.find(d => d.playing && d.track && !d.isYT && d.bpm);
    const ctl = waveOffsetControl(app, () => {});
    ctl.input.id = 'calib-wave-offset';
    ctl.box.querySelector('#set-wave-offset-minus').id = 'calib-minus';
    ctl.box.querySelector('#set-wave-offset-plus').id = 'calib-plus';
    ctl.box.querySelector('#set-wave-offset-note').id = 'calib-note';
    const done = btn('Listo', { cls: 'small primary', onClick: () => this.close() });
    done.id = 'calib-done';
    this.bar = el('div', { class: 'calib-bar', id: 'calib-bar', role: 'dialog', 'aria-label': 'Calibrar el desfase de la onda' },
      el('b', {}, 'Calibrar la onda'),
      el('span', { class: 'calib-help' }, playing
        ? 'La onda destella en cada beat. Escucha el bombo: si el destello llega antes que el golpe, pulsa +10; si llega después, −10. Cuando coincidan, «Listo».'
        : 'Pon a sonar un tema con el grid bien puesto (bombo marcado). La onda destellará en cada beat: si el destello llega antes que el golpe, +10; si llega después, −10.'),
      ctl.box, done);
    document.body.appendChild(this.bar);
    app.waveCalib = true;
    this.markDirty();
  }
  close() {
    if (!this.bar) return;
    this.bar.remove(); this.bar = null;
    this.app.waveCalib = false;
    this.markDirty();
  }
  markDirty() { (this.app.waves || []).forEach(w => { w.dirty = true; }); (this.app.deckUIs || []).forEach(u => { if (u.waveDetail) u.waveDetail.dirty = true; }); }
}

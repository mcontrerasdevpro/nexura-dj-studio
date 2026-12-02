// Franja de grabación de la vista Biblioteca (se abre con REC de la barra superior). Usa la grabación de
// siempre (engine.startRecording / app.toggleRecord): grabar o parar, nombre de la mezcla, carpeta donde se
// guarda (con «Cambiar…»), nivel del master y tiempo grabado.
import { el, fmtTime } from '../util.js';
import { btn, select } from './controls.js';
import { peakToMeter } from '../audio/engine.js';
import { isDesktop } from '../platform.js';
import { recFormatOf, recKbpsOf } from '../audio/mp3.js';

// fran8: formato de grabación en un solo desplegable (MP3 320 por defecto)
export const REC_CHOICES = { 'mp3-320': 'MP3 320 kbps', 'mp3-192': 'MP3 192 kbps', wav: 'WAV' };
export const recChoiceOf = (s) => (recFormatOf(s) === 'wav' ? 'wav' : 'mp3-' + recKbpsOf(s));
export const recChoiceLabel = (s) => REC_CHOICES[recChoiceOf(s)];
export function setRecChoice(app, v) {
  if (v === 'wav') app.setSetting('recFormat', 'wav');
  else { app.setSetting('recFormat', 'mp3'); app.setSetting('recKbps', v === 'mp3-192' ? 192 : 320); }
}

export class RecStripUI {
  constructor(app, root) {
    this.app = app; this.root = root;
    root.classList.add('recbar');
    const fold = btn('▲', { cls: 'micro strip-fold', title: 'Cerrar la franja de grabación', onClick: () => app.togglePanel('rec') });
    fold.setAttribute('aria-label', 'Cerrar la franja de grabación');
    this.recBtn = btn('● GRABAR', { cls: 'small rec rec-go', title: 'Grabar o parar la mezcla (F9)', onClick: () => app.toggleRecord() });
    this.name = el('input', { class: 'rec-name', type: 'text', maxlength: 60, spellcheck: 'false', placeholder: 'Nexura-set', value: app.settings.recName || '', 'aria-label': 'Nombre de la mezcla' });
    this.name.addEventListener('change', () => app.setSetting('recName', this.name.value.trim()));
    this.name.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') this.name.blur(); });
    this.where = el('span', { class: 'rec-where' });
    this.changeBtn = btn('Cambiar…', { cls: 'micro rec-change', title: 'Elegir la carpeta donde se guardan las grabaciones', onClick: () => app.chooseRecDir() });
    this.openBtn = btn('Abrir carpeta', { cls: 'micro', title: 'Mostrar la última grabación (o la carpeta de grabaciones) en el explorador', onClick: () => app.platform.showItem(app.lastRecording || app.recFolder()) });
    this.changeBtn.hidden = this.openBtn.hidden = !isDesktop;
    this.mL = el('i', { class: 'rec-lvl' }, el('b'));
    this.mR = el('i', { class: 'rec-lvl' }, el('b'));
    this.time = el('span', { class: 'rec-clock' }, '00:00');
    // fran8: formato (MP3 320 / MP3 192 / WAV); el MP3 se codifica al parar, sin cargar el audio mientras se pincha
    this.fmt = select(REC_CHOICES, recChoiceOf(app.settings), (v) => setRecChoice(app, v), 'tiny-sel');
    this.fmt.classList.add('rec-fmt');
    this.fmt.title = 'Formato de la grabación. El MP3 se va codificando en segundo plano (otro hilo, sin cargar el audio) y al parar está al momento';
    root.append(fold, el('span', { class: 'panel-title' }, 'GRABACIÓN'), this.recBtn,
      el('label', { class: 'rec-field' }, el('span', { class: 'lbl' }, 'MEZCLA'), this.name),
      el('label', { class: 'rec-field' }, el('span', { class: 'lbl' }, 'FORMATO'), this.fmt),
      el('span', { class: 'rec-field rec-dir' }, el('span', { class: 'lbl' }, 'SE GUARDA EN'), this.where, this.changeBtn, this.openBtn),
      el('span', { class: 'rec-field', title: 'Nivel del master (lo que se graba)' }, el('span', { class: 'lbl' }, 'NIVEL'), el('span', { class: 'rec-meters' }, this.mL, this.mR)),
      el('span', { class: 'rec-field' }, el('span', { class: 'lbl' }, 'TIEMPO'), this.time));
    app.engine.on('rec', () => this.refresh());
    app.on('settings', (k) => { if (k === 'recDir') this.refreshDir(); if (k === 'recFormat' || k === 'recKbps') this.fmt.value = recChoiceOf(app.settings); });
    this.refreshDir();
    this.refresh();
  }

  // nombre elegido (vacío = el de siempre); main.js quita los caracteres que no valen en un archivo
  mixName() { return (this.name.value || this.app.settings.recName || '').trim(); }

  // Carpeta donde se guarda; si la elegida ya no existe o no admite escritura, se avisa en la propia franja
  async refreshDir(check = true) {
    if (check) await this.app.checkRecDir();
    const dir = this.app.recFolder(), bad = this.app.recDirProblem;
    this.where.textContent = dir || '—';
    this.where.classList.toggle('warn', !!bad);
    this.where.title = bad
      ? `La carpeta elegida ${bad === 'missing' ? 'ya no existe' : 'no admite escritura'}: se grabará en la de siempre (${this.app.info?.recordings || ''}). Pulsa «Cambiar…»`
      : dir ? `Las grabaciones se guardan en ${dir} (${recChoiceLabel(this.app.settings)}, con la fecha y la hora en el nombre)` : '';
  }

  refresh() {
    const on = !!this.app.engine.recording, busy = !!this.app.recBusy;
    this.recBtn.textContent = on ? '■ PARAR' : busy ? 'Guardando MP3…' : '● GRABAR';
    this.recBtn.disabled = busy;
    this.recBtn.classList.toggle('on', on);
    this.root.classList.toggle('recording', on);
    if (!on) this.time.textContent = '00:00';
    this.refreshDir(false);
  }

  // desde el bucle principal, solo con la franja visible
  frame(m) {
    if (this.root.hidden) return;
    const set = (bar, p) => { const v = Math.round(peakToMeter(p || 0) * 100), f = bar.firstChild; if (f._v !== v) { f._v = v; f.style.clipPath = `inset(0 ${100 - v}% 0 0)`; } };
    if (m) { set(this.mL, m.L); set(this.mR, m.R); }
    const eng = this.app.engine;
    if (eng.recording) { const s = fmtTime((performance.now() - eng.recStart) / 1000, false); if (this.time.textContent !== s) this.time.textContent = s; }
    if (this.recBtn.classList.contains('on') !== !!eng.recording) this.refresh();
  }
}

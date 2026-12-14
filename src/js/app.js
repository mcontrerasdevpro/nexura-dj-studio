// Nexura DJ Studio — aplicación principal
import { Emitter, el, $, toast, debounce, fmtTime, clamp, waveZoomKey, recStamp, waveLayoutOf } from './util.js';
import { tracklistText, tracklistFileName } from './library/tracklist.js';
import { platform, isDesktop } from './platform.js';
import { AudioEngine, encodeWav } from './audio/engine.js';
import { Mp3Stream, mp3Available, recFormatOf, recKbpsOf } from './audio/mp3.js';
import { Deck, RANGES } from './audio/deck.js';
import { SyncManager, SYNC_TICK_MS } from './audio/sync.js';
import { FxUnit, EFFECTS, BEAT_VALUES } from './audio/fx.js';
import { Sampler } from './audio/sampler.js';
import { ExpansionManager } from './audio/expansions.js';
import { Analyzer, needsGrid, needsKey, keyFieldsOf, needsAudibleEnd, audibleEndFields } from './analysis/analyzer.js';
import { Library } from './library/library.js';
import { YouTubeService } from './youtube/youtube.js';
import { SpotifyService } from './spotify/spotify.js';
import { SpotifyImportUI } from './ui/spotify-ui.js';
import { MidiManager, buildActions } from './midi/midi.js';
import { DeckUI } from './ui/deck-ui.js';
import { MixerUI } from './ui/mixer-ui.js';
import { FxUnitUI } from './ui/fx-ui.js';
import { SamplerUI } from './ui/sampler-ui.js';
import { LibraryUI } from './ui/library-ui.js';
import { Assistant } from './ai/assistant.js';
import { AUTO_CUE_VERSION } from './ai/autocues-core.js';
import { Automix } from './ai/automix.js';
import { Autoplay } from './ai/autoplay.js';
import { AUTOPLAY_DEFAULTS, autoplayOptions } from './ai/autoplay-core.js';
import { AutoplayUI } from './ui/autoplay-ui.js';
import { StemsManager } from './audio/stems.js';
import { parseLibrary, mergeInto, parseM3u, parseVirtualFolder, decodePlaylist } from './library/import.js';
import { planRelocation, fileName } from './library/relocate.js';
import { splitListPath } from './library/crate-tree.js';
import { treeFiles } from './library/folder-crates.js';
import { readFileMarkers, parseCrate, id3Size } from './library/filemarkers.js';
import { normalize, dominantBpm } from './audio/grid.js';
import { findAttack, findKickAttack, gridOffset, gridOffsetBad } from './audio/attack.js';
import { planFxRouting } from './audio/fx-routing.js';
import { parseRequest, planSet } from './ai/prompt.js';
import { WaveDetail, WAVE_ZOOM_MIN, WAVE_ZOOM_MAX } from './ui/waveform.js';
import { SettingsUI } from './ui/settings-ui.js';
import { WaveCalib } from './ui/wave-calib.js';
import { btn } from './ui/controls.js';
import { Feedback } from './ui/feedback.js';
import { PerfDiag } from './ui/perf-diag.js';
import { UpdatesUI } from './ui/updates-ui.js';
import { Welcome } from './ui/welcome.js';
import { LegalUI } from './ui/legal-ui.js';
import { ReleaseNotes } from './ui/release-notes.js';
import { CleanupUI } from './ui/cleanup-ui.js';
import { RecStripUI } from './ui/rec-ui.js';
import { applyTheme, themeId, DEFAULT_THEME } from './ui/theme.js';
import { LiveSession, SessionGuard, LoadUI } from './ui/live-ui.js';
import { LATENCY, realLatencyMs } from './live/load-core.js';

const DEFAULTS = {
  // latency (rc.10): low = Baja · normal = Equilibrada (por defecto) · safe = Segura (live/load-core.js → LATENCY)
  // liveMode: modo «sesión en directo» (auto = Automático, on = Siempre activado, off = Desactivado)
  outputMode: 'auto', masterDevice: '', cueDevice: '', latency: 'normal', liveMode: 'auto',
  pitchRange: 0.08, keylockDefault: false, quantize: true, cueLoops: true, aiAutoCues: true, aiEnergyMode: 'keep', automixBars: 16, automixAdvanceBars: 0, autoplay: { ...AUTOPLAY_DEFAULTS }, ollamaUrl: 'http://127.0.0.1:11434', ollamaModel: '', syncPhase: true, syncAlign: 'bar', waveOffsetMs: 0, autoGain: true,
  minBpm: 85, maxBpm: 175, motorStart: 4, motorStop: 4, jogSensitivity: 1,
  invertPitch: false, mc4000PhonesMidi: false, midiProfiles: {}, xfCurve: 'smooth', waveZoom: 6, waveZoomLink: true, waveZoomDecks: null, perfMode: false,
  historyAfter: 30, slipRelease: 0,
  // 1.0.0-rc.9: carga sobre un deck que suena al aire (block = bloquear y avisar | warn = solo avisar | off), qué
  // hace el tema al cargar (cue = en pausa en el primer cue | play = sigue sonando si el deck sonaba) y SYNC
  // automático con el deck que suena
  loadProtect: 'block', loadStart: 'cue', syncOnLoad: true, stemSlipMode: 'mute', stemSlipBeats: 1,
  protectLibrary: false, libCols: null, libColsSame: true, libColsByView: {}, libArtSize: 'small', crateSort: 'custom', crateSubTracks: true, libRail: 'auto', libHistOpen: false, folderToCrates: true, cleanupTrash: true, cleanupWriteFiles: true, crateCollapsed: [], deckLayout: 'auto', stemsDir: '', stemsModel: 'htdemucs', stemsAuto: true, stemsBackground: true, autoAnalyze: true,
  expansions: { flip: false, fxPresets: false, laptop: false, video: false, dvs: false, pitchTime: false },
  ytApiKey: '', ytClientId: '', ytClientSecret: '', spotifyClientId: '',
  // 1.0: actualizaciones, contador anónimo (null = no se ha preguntado → no se envía) y bienvenida
  autoUpdate: true, prereleaseUpdates: false, statsEnabled: null, welcomeDone: false,
  // 1.0.0-rc.4: tema de color (grafito | carbon | azul); quien actualiza sin él también empieza en Grafito
  theme: DEFAULT_THEME,
  // posición del cabezal en la onda de detalle (left 25 % | third 33 % | center 50 %) y sensibilidad del
  // plato y de la onda con el ratón (low | normal | high)
  playheadPos: 'left', platterSensitivity: 'normal',
  // fran8: estilo de la onda (clear = golpes marcados | bands = por bandas, rc.12 | classic = rc.11)
  waveStyle: 'clear',
  // fran8: grabación en MP3 320 kbps por defecto (o 192, o WAV)
  recFormat: 'mp3', recKbps: 320,
  // vista de la pantalla: «mix» (Mezcla, la de siempre) o «lib» (Biblioteca: decks compactos arriba y la
  // biblioteca ocupa el resto); densidad de la tabla: auto (Compacta solo en la vista Biblioteca) | normal | compact
  // rc.9: la vista Biblioteca es la de serie; viewDefaultV2 = ya se ha aplicado la migración única (a partir de ahí
  // se respeta la vista que elija el usuario)
  screenView: 'lib', viewDefaultV2: true, libDensity: 'auto',
  // franjas plegables (fx y rec solo en la vista Biblioteca; el sampler, en las dos)
  panels: { sampler: false, fx: false, rec: false }, midiMap: {}, libView: 'all', libSort: { field: null, dir: 1 },
  // carpeta de grabación ('' = Música › Nexura DJ Studio › Grabaciones), campos del buscador (null = todos) y
  // última carpeta abierta en el panel «Archivos», con o sin subcarpetas, carpetas favoritas (★) y nodos
  // desplegados del árbol de carpetas (claves 'fd-root', 'fd:ruta', 'fv:ruta')
  recDir: '', searchFields: null, filesDir: '', filesRecursive: true, filesFav: [], filesOpen: ['fd-root']
};

const countTracks = (n) => (n === 1 ? '1 pista' : `${n} pistas`);
// Arranque: pasos que se vigilan (app.watchStep) y a partir de cuándo se anotan como lentos
const STEP_WARN_MS = 5000;
const STEP_NAMES = { settings: 'los ajustes', info: 'la información de la app', audio: 'el motor de audio', library: 'la biblioteca', outputs: 'las salidas de audio' };

// ArrayBuffer con solo los bytes del archivo para decodeAudioData (que lo vacía): sin copiar si ya lo es (lo
// normal con la lectura por fetch; copiar 60 MB en cada análisis cargaba la memoria y la recolección de basura)
const ownBuffer = (bytes) => (bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength ? bytes.buffer : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));

class App extends Emitter {
  constructor() {
    super();
    this.settings = { ...DEFAULTS };
    this.platform = platform;
    this.bufferCache = new Map();
    this.toast = toast;
    this.saveSettingsSoon = debounce(() => platform.storeSet('settings', this.settings), 400);
    this.saveFxSoon = debounce(() => this.setSetting('fx', this.fxUnits.map(u => u.toJSON())), 400);
    this.saveSamplerSoon = debounce(() => this.setSetting('sampler', this.sampler.toJSON()), 400);
    this.saveMixerSoon = debounce(() => this.setSetting('mixer', {
      ch: this.engine.channels.map(c => ({ ...c.values })), master: this.engine.masterVol, cueMix: this.engine.cueMix,
      phones: this.engine.phonesVol, sampler: this.engine.samplerVol ?? 0.8, xf: this.engine.xfValue
    }), 800);
  }

  // Arranque. Nada de lo que puede tardar sin control (MIDI, salidas de audio) se espera antes de enlazar el
  // teclado y arrancar el bucle de dibujo: antes, si requestMIDIAccess no respondía (pasaba con la MC4000
  // conectada), la interfaz se veía pero relojes, ondas y vúmetros se quedaban quietos y el teclado no iba.
  // Lo que sí hay que esperar (ajustes, biblioteca, audio) se vigila: si tarda más de 5 s se anota en el
  // registro técnico y en el diagnóstico de rendimiento (this.startup → perf-diag → informe)
  async start() {
    this.startup = { t0: performance.now(), slow: [], midi: 'init', midiMs: null, midiTimeouts: 0, outputs: 'init' };
    const pending = [];   // avisos de antes de que exista el registro (ajustes e información de la app)
    const saved = await this.watchStep('settings', platform.storeGet('settings'), pending);
    if (saved) this.settings = { ...DEFAULTS, ...saved, panels: { ...DEFAULTS.panels, ...(saved.panels || {}) } };
    // Migración única (rc.9): hasta ahora se guardaba la vista Mezcla aunque nadie la eligiera (era la de serie y
    // los ajustes se guardan enteros), así que no se sabe quién la eligió: todos empiezan una vez en Biblioteca y
    // desde entonces se recuerda la que elijan (botón ▤ BIBLIOTECA, F10 o Ajustes)
    if (saved && !saved.viewDefaultV2) { this.settings.screenView = 'lib'; this.settings.viewDefaultV2 = true; this.saveSettingsSoon(); }
    // rc.15: el estilo de onda SUPERIOR se guardaba con un nombre interno antiguo; pasa a «superior» sin perder la elección
    if (saved && saved.waveLayout && saved.waveLayout !== waveLayoutOf(saved.waveLayout)) { this.settings.waveLayout = waveLayoutOf(saved.waveLayout) || 'superior'; this.saveSettingsSoon(); }
    this.settings.expansions = { ...DEFAULTS.expansions, ...(this.settings.expansions || {}) };
    this.settings.autoplay = autoplayOptions(this.settings.autoplay);
    this.settings.theme = applyTheme(this.settings.theme);
    // información de la app: si no llega en 5 s se sigue con lo mínimo y se completa cuando llegue
    const infoP = platform.info();
    const info = await Promise.race([infoP, new Promise(r => setTimeout(() => r(null), STEP_WARN_MS))]);
    this.info = info || { version: '', name: 'Nexura DJ Studio', recordings: '' };
    if (!info) { pending.push('info'); this.startup.slow.push({ step: 'info', ms: STEP_WARN_MS, done: false }); infoP.then(i => { if (i) Object.assign(this.info, i); }).catch(() => {}); }
    this.feedback = new Feedback(this);
    this.perfDiag = new PerfDiag(this);
    this.feedback.log('INFO', 'app', `Inicio de la interfaz · ${this.info.version} · ${navigator.language} · ${innerWidth}×${innerHeight} @${devicePixelRatio}`);
    for (const s of pending) this.feedback.log('WARN', 'arranque', `El arranque ha esperado más de ${STEP_WARN_MS / 1000} s a ${STEP_NAMES[s] || s}`);
    this.legal = new LegalUI(this);
    this.notes = new ReleaseNotes(this);
    this.welcome = new Welcome(this);
    document.title = 'Nexura DJ Studio' + (this.info.isBeta ? ` ${this.info.version}` : '');

    if (!LATENCY[this.settings.latency]) this.settings.latency = 'normal';
    this.engine = await this.watchStep('audio', new AudioEngine().init({ latency: this.settings.latency }));
    this.feedback.log('INFO', 'audio', `AudioContext ${this.engine.ctx.state} · ${this.engine.ctx.sampleRate} Hz · ${this.engine.ctx.destination.maxChannelCount} canales · latencia ${LATENCY[this.settings.latency].label} (real ${realLatencyMs(this.engine.ctx)} ms)`);
    this.engine.ctx.addEventListener('statechange', () => this.feedback.log(this.engine.ctx.state === 'running' ? 'INFO' : 'WARN', 'audio', 'AudioContext ' + this.engine.ctx.state));
    this.engine.setXfCurve(this.settings.xfCurve);
    this.analyzer = new Analyzer();
    this.library = new Library();
    this.library.protected = !!this.settings.protectLibrary;
    this.library.subTracks = this.settings.crateSubTracks !== false;
    this.library.on('protected', (msg) => toast(msg, 'warn', 4500));
    // la biblioteca sí se espera siempre (seguir sin ella y guardar encima la dejaría vacía)
    await this.watchStep('library', this.library.load());
    this.ai = new Assistant(this);
    this.youtube = new YouTubeService(() => this.settings);
    this.spotify = new SpotifyService(() => this.settings);
    this.spotifyUI = new SpotifyImportUI(this);
    this.sampler = new Sampler(this.engine);
    this.sampler.fromJSON(this.settings.sampler);
    this.fxUnits = [new FxUnit(this.engine.ctx, 0), new FxUnit(this.engine.ctx, 1)];
    (this.settings.fx || []).forEach((j, i) => this.fxUnits[i] && this.fxUnits[i].fromJSON(j));
    // Siempre 4 decks de audio; los 3 y 4 solo se muestran con una controladora de 4 decks
    this.syncMgr = new SyncManager(this);
    this.decks = [0, 1, 2, 3].map(i => new Deck(this, i));
    this.deckCount = 2;
    this.layers = [0, 1]; // deck visible en el lado izquierdo (1 o 3) y derecho (2 o 4)
    this.expansions = new ExpansionManager(this);
    this.automix = new Automix(this);
    this.autoplay = new Autoplay(this);
    this.stems = new StemsManager(this);
    this.restoreMixer();
    this.rewireFx();

    this.buildUI();
    this.actions = buildActions(this);
    this.midi = new MidiManager(this);
    this.midi.on('devices', () => {
      this.updateStatus(); this.updateDeckMode();
      this.feedback.log('INFO', 'midi', `Dispositivos: ${this.midi.connectedNames.join(', ') || 'ninguno'} · controladora: ${this.midi.controllerName || 'ninguna'}`);
    });
    this.midi.on('profile', () => this.updateDeckMode());
    this.midi.on('detected', (d) => this.onControllerDetected(d));
    this.midi.on('status', (s, prev) => this.onMidiStatus(s, prev));
    // teclado y bucle de dibujo, ya: no dependen de MIDI ni de las salidas de audio
    this.bindKeyboard();
    requestAnimationFrame(() => this.frame());
    // MIDI en paralelo, con tiempo máximo (midi.js); si no responde, aviso con «Reintentar»
    this.midiReady = this.midi.init().catch(e => { console.error('midi', e); this.feedback.log('ERROR', 'midi', 'No se pudo iniciar MIDI: ' + ((e && e.message) || e)); });
    this.stems.refreshStatus().then(() => this.stems.syncBackground()).catch(e => console.warn('stems', e));
    this.library.on('change', () => this.stems.syncBackground());
    this.decks.forEach(d => d.on('track', () => this.stems.syncBackground()));
    this.updateDeckMode();
    setInterval(() => { if (this.pendingDeckMode) this.updateDeckMode(); }, 1000);
    // salidas de audio: tampoco bloquean (elegir un dispositivo puede tardar si el controlador no responde).
    // Si el dispositivo master tarda más de SINK_WAIT_MS, la salida se monta con el actual y se rehace al terminar
    this.engine.on('sinkchange', (ms) => {
      this.feedback.log('INFO', 'audio', `Dispositivo de salida elegido tras ${(ms / 1000).toFixed(1)} s: se vuelve a montar la salida`);
      this.applyOutputs(true, false).catch(e => console.warn('salidas', e));
    });
    this.outputsReady = this.watchStep('outputs', this.applyOutputs(true)).then(() => { this.startup.outputs = 'ok'; }, (e) => {
      this.startup.outputs = 'error';
      this.feedback.log('ERROR', 'audio', 'No se pudieron aplicar las salidas de audio: ' + ((e && e.message) || e));
    });
    // salida de audio: avisos del motor al registro técnico; dispositivo desconectado o que vuelve; audio parado
    this.engine.on('log', (level, msg) => this.feedback.log(level, 'audio', msg));
    // (avisos críticos: se ven también en la sesión en directo)
    this.engine.on('sinkerror', (what) => toast(`No se pudo abrir el dispositivo de ${what}: revisa Ajustes → Audio`, 'warn', 6000, null, { kind: 'critical' }));
    this.engine.on('stalled', () => toast('La salida de audio no responde. Prueba otra vez a elegir el dispositivo en Ajustes → Audio', 'error', 8000, { label: 'Ajustes', fn: () => this.settingsUI.open('audio') }, { kind: 'critical' }));
    this.engine.on('device', (what) => {
      this.feedback.log('WARN', 'audio', what === 'lost' ? 'Se ha desconectado el dispositivo de salida elegido: suena por el predeterminado' : 'Ha vuelto el dispositivo de salida elegido');
      toast(what === 'lost' ? 'Se ha desconectado la salida de audio elegida: suena por la predeterminada hasta que vuelva' : 'Ha vuelto la salida de audio elegida', what === 'lost' ? 'warn' : 'ok', 6000, null, { kind: 'critical' });
      // perdido: al predeterminado (sin cambiar el ajuste); de vuelta: a él otra vez. Los decks siguen igual
      const want = this.settings.masterDevice;
      if (what === 'lost') this.settings.masterDevice = '';
      this.applyOutputs(true).catch(e => console.warn('salidas', e)).finally(() => { this.settings.masterDevice = want; this.engine.wantMaster = want || ''; });
    });
    navigator.mediaDevices?.addEventListener?.('devicechange', debounce(async () => {
      const outs = await this.engine.listOutputs(false);
      this.feedback.log('INFO', 'audio', `Cambio de dispositivos: ${outs.length} salidas de audio`);
      this.engine.onDevicesChanged(outs);
    }, 600));
    this.engine.on('mixer', () => this.saveMixerSoon());
    this.engine.on('xf', () => this.saveMixerSoon());
    this.engine.on('rec', () => this.updateStatus());
    this.decks.forEach(d => d.on('track', (t) => { if (this.libraryUI) this.libraryUI.renderRows(); }));
    // Las sugerencias de IA se recalculan al cambiar la pista o el estado de los decks
    const aiRefresh = debounce(() => { if (this.libraryUI && this.libraryUI.viewId === 'ai:next') this.libraryUI.refresh(); }, 400);
    this.decks.forEach(d => { d.on('track', aiRefresh); d.on('state', aiRefresh); });
    this.sampler.on('change', () => this.saveSamplerSoon());

    if (this.engine.ctx.state !== 'running') this.showStartOverlay();
    // bienvenida, novedades y sugerencias pendientes: con la sesión en directo (Siempre activado), al terminarla
    setTimeout(() => {
      if (this.welcome.shouldShow()) this.live.defer('welcome', () => this.welcome.open());
      this.live.defer('notes', () => this.notes.check());
      this.live.defer('feedbackQueue', () => this.feedback.flushQueue());
    }, 600);
    this.updatesUI = new UpdatesUI(this);
    this.statsTimer = setTimeout(() => this.sendStatsSoon(), 20000);
    this.checkRecDir().then(() => this.recStrip?.refreshDir(false));
    // sync: maestro y corrección continua de tempo y fase (independiente del dibujo)
    setInterval(() => { try { this.syncMgr.tick(); } catch (e) { console.error('sync', e); } }, SYNC_TICK_MS);
    setInterval(() => this.automix.tick().catch(e => console.error('automix', e)), 100);
    setInterval(() => { try { this.autoplay.tick(); } catch (e) { console.error('autoplay', e); } }, 100);
    this.updateStatus();
    // guardar lo pendiente (la biblioteca se guarda de forma diferida): al cerrar la ventana lo pide main.js y
    // espera a que esté en disco; beforeunload cubre recargar la página y el modo navegador
    // rc.10: al salir bien se marca la sesión como «cierre limpio» (si no está la marca al arrancar, la app se cerró de
    // golpe y se ofrece recuperarla). Al recargar para aplicar la latencia no (lo recupera sin preguntar)
    this.flushAll = () => Promise.all([this.library.flush(), platform.storeSet('settings', this.settings), this._reloading ? null : this.session.markClean()]);
    platform.onFlush(this.flushAll);
    window.addEventListener('beforeunload', () => { this.library.flush(); platform.storeSet('settings', this.settings); if (!this._reloading) this.session.markClean(); });
    // recuperación tras un cierre inesperado (y la instantánea de la sesión cada 2 s)
    this.session = new SessionGuard(this);
    this.sessionReady = this.session.startup(location.search).catch(e => console.warn('sesión', e));
  }

  // Latencia (Ajustes → Audio). El AudioContext no deja cambiarla una vez creado: se vuelve a montar la interfaz
  // (los temas vuelven a sus decks, en su posición y en pausa: SessionGuard). Sin música sonando, al momento;
  // sonando, no se corta: se avisa y se aplica al pulsar «Aplicar ahora» o al terminar la sesión
  async setLatency(v, { now = false } = {}) {
    if (!LATENCY[v]) return false;
    const changed = v !== this.engine.latency;
    this.setSetting('latency', v);
    if (!changed) { this._latencyPending = false; return false; }
    const playing = this.live.musicPlaying() || this.automix?.enabled || this.autoplay?.enabled || this.engine.recording;
    if (playing && !now) {
      this._latencyPending = true;
      this.feedback.log('INFO', 'audio', `Latencia ${LATENCY[v].label}: se aplicará al parar la música`);
      toast(`Latencia ${LATENCY[v].label}: se aplicará cuando pares la música (para no cortarla)`, 'info', 7000, { label: 'Aplicar ya (corta el audio)', fn: () => this.setLatency(v, { now: true }) }, { kind: 'critical' });
      if (!this._latencyWatch) this._latencyWatch = setInterval(() => {
        if (!this._latencyPending) { clearInterval(this._latencyWatch); this._latencyWatch = null; return; }
        if (!this.live.musicPlaying() && !this.automix?.enabled && !this.autoplay?.enabled && !this.engine.recording) { clearInterval(this._latencyWatch); this._latencyWatch = null; this.setLatency(this.settings.latency, { now: true }); }
      }, 1500);
      return 'pending';
    }
    this._latencyPending = false;
    this.feedback.log('INFO', 'audio', `Latencia ${LATENCY[v].label}: se vuelve a montar el audio (real antes: ${realLatencyMs(this.engine.ctx)} ms)`);
    toast(`Aplicando la latencia ${LATENCY[v].label}…`, 'info', 2500, null, { kind: 'critical' });
    this._reloading = true;
    // la sesión tal cual (temas, posición, pitch, loops…) para recuperarla sin preguntar tras recargar
    await Promise.all([this.library.flush(), platform.storeSet('settings', this.settings), this.session.save({ restoreNow: true })]);
    location.reload();
    return 'reload';
  }

  // Espera un paso del arranque y, si pasa de 5 s, lo anota (registro técnico y diagnóstico de rendimiento).
  // pending: si todavía no existe el registro, el aviso se guarda ahí y se escribe en cuanto exista
  async watchStep(step, promise, pending = null) {
    const t0 = performance.now();
    let entry = null;
    const timer = setTimeout(() => {
      entry = { step, ms: STEP_WARN_MS, done: false };
      this.startup.slow.push(entry);
      if (this.feedback) this.feedback.log('WARN', 'arranque', `El arranque lleva más de ${STEP_WARN_MS / 1000} s esperando a ${STEP_NAMES[step] || step}`);
      else if (pending) pending.push(step);
    }, STEP_WARN_MS);
    try { return await promise; }
    finally {
      clearTimeout(timer);
      if (entry) {
        entry.ms = Math.round(performance.now() - t0); entry.done = true;
        this.feedback?.log('INFO', 'arranque', `${STEP_NAMES[step] || step}: listo tras ${(entry.ms / 1000).toFixed(1)} s`);
      }
    }
  }

  // ------------------------------------------------------------------ MIDI: aviso si la controladora no responde
  onMidiStatus(s, prev) {
    const m = this.midi, st = this.startup;
    st.midi = s; st.midiMs = m.waitMs; st.midiTimeouts = m.timeouts;
    if (s === 'timeout' && prev !== 'timeout') {
      this.feedback.log('WARN', 'midi', `requestMIDIAccess no ha respondido en ${MidiManager.INIT_TIMEOUT_MS / 1000} s: la app sigue sin controladora y lo reintenta (intento ${m.timeouts})`);
      this.showMidiNotice();
    } else if (s === 'ok') {
      if (prev === 'timeout') { this.feedback.log('INFO', 'midi', `MIDI ha respondido tarde (${((m.waitMs || 0) / 1000).toFixed(1)} s): controladora disponible`); toast('Controladora MIDI disponible', 'ok'); }
      else this.feedback.log('INFO', 'midi', `MIDI listo en ${m.waitMs} ms`);
      this.hideMidiNotice();
    } else if (s === 'denied') {
      this.feedback.log('WARN', 'midi', 'Acceso MIDI denegado');
      this.hideMidiNotice();
    }
    this.updateStatus();
  }
  showMidiNotice() {
    if (this.midiNotice) { this.midiNotice.hidden = false; return; }
    const retry = btn('Reintentar', { cls: 'micro primary midi-retry', onClick: () => {
      retry.disabled = true; retry.textContent = 'Reintentando…';
      this.feedback.log('INFO', 'midi', 'Reintentar MIDI (botón del aviso)');
      this.midi.retry().finally(() => { retry.disabled = false; retry.textContent = 'Reintentar'; });
    } });
    const close = btn('✕', { cls: 'micro', title: 'Ocultar el aviso (se sigue reintentando)', onClick: () => { this.midiNotice.hidden = true; } });
    close.setAttribute('aria-label', 'Ocultar el aviso');
    this.midiNotice = el('div', { class: 'midi-notice', role: 'status' }, el('span', {}, 'La controladora no responde; reconéctala o pulsa Reintentar'), retry, close);
    document.body.appendChild(this.midiNotice);
  }
  hideMidiNotice() { if (this.midiNotice) { this.midiNotice.remove(); this.midiNotice = null; } }

  // ------------------------------------------------------------------ MIDI: controladora conectada (al arrancar o en caliente)
  // Con perfil (incluido, asistente o importado): aviso breve. Sin perfil: aviso con tres opciones (asistente,
  // importar un mapeo de otro programa, «Ahora no»). «Ahora no» se recuerda por dispositivo (settings.midiDismissed) y el aviso se
  // vuelve a abrir desde Ajustes → MIDI.
  onControllerDetected({ name, info }) {
    this.feedback.log('INFO', 'midi', `Controladora detectada: ${name} · perfil ${info.type}${info.model ? ` (${info.model})` : ''}${info.custom ? ` · ${info.custom} controles propios` : ''}`);
    if (info.type === 'incluido') return toast(`Controladora ${info.model || name} detectada: perfil cargado`, 'ok', 5000);
    if (info.type !== 'ninguno') return toast(`Controladora ${name} detectada: ${info.label} (${info.custom} controles)`, 'ok', 5000);
    if ((this.settings.midiDismissed || []).includes(name)) return;
    // en plena sesión, el aviso de configurar la controladora espera al final (o a Ajustes → MIDI)
    this.live.defer('ctl:' + name, () => this.showControllerNotice(name));
  }
  showControllerNotice(name) {
    this.ctlNotices = this.ctlNotices || new Map();
    if (this.ctlNotices.has(name)) return;
    const info = this.midi.profileInfo(name);
    const close = () => { const n = this.ctlNotices.get(name); if (n) n.remove(); this.ctlNotices.delete(name); };
    const later = btn('Ahora no', { cls: 'micro ctl-later', onClick: () => {
      const list = new Set(this.settings.midiDismissed || []); list.add(name);
      this.setSetting('midiDismissed', [...list]);
      this.feedback.log('INFO', 'midi', `«Ahora no» para ${name}`);
      close();
    } });
    const box = el('div', { class: 'ctl-notice', role: 'dialog', 'aria-label': 'Controladora nueva' },
      el('div', { class: 'ctl-text' },
        el('b', {}, `Controladora ${name} detectada`),
        el('span', {}, `No hay un perfil incluido para este modelo${info.family ? ` (se reconoce la marca ${info.family})` : ''}. ¿Cómo quieres configurarla?`)),
      el('div', { class: 'ctl-actions' },
        btn('Configurar con el asistente', { cls: 'micro primary ctl-wizard', onClick: () => { close(); this.settingsUI.openWizard(name); } }),
        btn('Importar mapeo de otro programa', { cls: 'micro ctl-mixxx', onClick: () => { close(); this.settingsUI.mixxxDialog(name); } }),
        later));
    this.ctlNotices.set(name, box);
    document.body.appendChild(box);
  }
  // Ajustes → MIDI: volver a ofrecer las opciones a un dispositivo al que se dijo «Ahora no»
  reopenControllerNotice(name) {
    this.setSetting('midiDismissed', (this.settings.midiDismissed || []).filter(n => n !== name));
    this.showControllerNotice(name);
  }

  // Contador anónimo (main/stats.js): solo si el usuario lo ha permitido y hay statsUrl; una vez al día
  sendStatsSoon() {
    if (this.settings.statsEnabled !== true) return;
    clearTimeout(this.statsTimer);
    this.statsTimer = setTimeout(() => platform.stats.send({ enabled: true, decks: this.deckCount, controller: !!this.midi?.controllerName }).catch(() => {}), 5000);
  }

  restoreMixer() {
    const m = this.settings.mixer;
    if (!m) { this.engine.setSamplerVol(0.8); return; }
    (m.ch || []).forEach((v, i) => { const ch = this.engine.channels[i]; if (!ch) return; for (const k of ['trim', 'high', 'mid', 'low', 'filter', 'fader', 'xfAssign']) if (v[k] != null) ch.set(k, v[k]); });
    this.engine.setMaster(m.master ?? 0.8);
    this.engine.setCueMix(m.cueMix ?? 0);
    this.engine.setPhonesVol(m.phones ?? 0.8);
    this.engine.setSamplerVol(m.sampler ?? 0.8);
    this.engine.setCrossfader(m.xf ?? 0.5);
  }

  setSetting(k, v) {
    this.settings[k] = v;
    if (k === 'theme') this.settings[k] = v = applyTheme(themeId(v));
    if (k === 'xfCurve') this.engine.setXfCurve(v);
    if (k === 'deckLayout') setTimeout(() => this.updateDeckMode(), 0);
    if (k === 'stemsBackground' && v && this.stems) this.stems.syncBackground();
    if (k === 'motorStart' || k === 'motorStop') this.decks.forEach(d => d.applyMotor());
    if (k === 'slipRelease') this.decks.forEach(d => d.applySlipRelease());
    if (k === 'protectLibrary' && this.library) this.library.protected = !!v;
    if (k === 'perfMode') document.body.classList.toggle('perf-mode', !!v);
    if (k === 'waveZoomLink' && this.waves) this.applyWaveZoom();
    if (k === 'crateSubTracks' && this.library) { this.library.subTracks = v !== false; if (this.libraryUI) { this.libraryUI.renderSide(); this.libraryUI.refresh(); } }
    this.saveSettingsSoon();
    this.emit('settings', k, v);
  }

  // sink: false = no volver a pedir el dispositivo master (ya lo ha elegido tarde: «sinkchange» del motor)
  async applyOutputs(silent = false, sink = true) {
    const s = this.settings;
    this.engine.extDecks = this.deckCount;
    // nombre del dispositivo master (para «Automático»: 4 canales solo con la interfaz de una controladora)
    let masterLabel = '';
    if (s.outputMode === 'auto') masterLabel = await Promise.race([this.engine.outputLabel(s.masterDevice), new Promise(r => setTimeout(() => r(''), 1500))]);
    const mode = await this.engine.setOutputs({ mode: s.outputMode, masterDevice: s.masterDevice, cueDevice: s.cueDevice, sink, masterLabel, controller: this.midi?.controllerName || '' });
    this.feedback?.log('INFO', 'audio', 'Salidas abiertas: ' + this.engine.sinkReport());
    const f = this.deckCount === 4;
    const ext = {
      '8ch': 'Mesa externa: Deck 1 → 1/2 · Deck 2 → 3/4 · Deck 3 → 5/6 · Deck 4 → 7/8',
      '4ch': 'Mesa externa: Deck 1 → salidas 1/2 · Deck 2 → 3/4',
      '4ch-pares': 'Mesa externa: Decks 1+3 → salidas 1/2 · Decks 2+4 → 3/4 (la tarjeta tiene 4 canales; con 8 cada deck iría por separado)',
      devices: f ? 'Mesa externa: Decks 1+3 y Decks 2+4 por dispositivos separados' : 'Mesa externa: Deck 1 y Deck 2 por dispositivos separados',
      mono: f ? 'Mesa externa: Decks 1+3 = izquierda (mono) · Decks 2+4 = derecha (mono)' : 'Mesa externa: Deck 1 = izquierda (mono) · Deck 2 = derecha (mono)'
    }[this.engine.extVariant];
    this.outputDesc = { '4ch': 'Salida 4 canales (Master 1/2 · Cue 3/4)', separate: 'Master y cue en dispositivos separados', stereo: 'Salida estéreo (sin cue)', external: ext }[mode];
    document.body.classList.toggle('external-mixer', mode === 'external');
    if (!silent) toast(this.outputDesc, 'ok');
    this.updateStatus();
  }

  // ------------------------------------------------------------------ UI
  buildUI() {
    const app = $('#app');
    document.body.classList.toggle('perf-mode', !!this.settings.perfMode);
    // la vista se aplica antes de crear la biblioteca: su densidad depende de ella
    this.screenView = this.settings.screenView === 'lib' ? 'lib' : 'mix';
    document.body.classList.toggle('view-lib', this.screenView === 'lib');
    this.waveLayout = waveLayoutOf(this.settings.waveLayout) || 'superior';
    this.waveLayoutToggle = $('#wave-layout-toggle');
    this.waveLayoutToggle?.querySelectorAll('[data-wave-layout]').forEach((button) => {
      button.addEventListener('click', () => this.setWaveLayout(button.dataset.waveLayout));
    });
    this.setWaveLayout(this.waveLayout, false);
    this.topbarToggle = btn('☰', { cls: 'small topbar-menu-toggle', title: 'Mostrar u ocultar los efectos', onClick: () => document.body.classList.toggle('topbar-expanded') });
    $('#topbar').insertBefore(this.topbarToggle, $('#top-right'));
    this.fxUI = this.fxUnits.map((u, i) => new FxUnitUI(this, u, $('#fx' + (i + 1))));
    // contenedores y formas de onda de los decks 3 y 4 (ocultos hasta tener 4 decks)
    for (const i of [2, 3]) {
      if (!$('#deck' + i)) { const c = el('div', { id: 'deck' + i, hidden: true }); $('#deck' + (i - 2)).after(c); }
      if (!$('#wave' + i)) $('#waves').appendChild(el('canvas', { id: 'wave' + i, class: 'wave', hidden: true }));
    }
    this.deckUIs = this.decks.map((d, i) => new DeckUI(this, d, $('#deck' + i)));
    this.decks.forEach(d => d.on('state', () => this.deckUIs.forEach(u => u.refreshLayer())));
    const stemsRefresh = () => this.deckUIs.forEach(u => u.refreshStems());
    this.stems.on('busy', stemsRefresh);
    this.stems.on('event', stemsRefresh);
    this.mixerUI = new MixerUI(this, $('#mixer'));
    this.samplerUI = new SamplerUI(this, $('#sampler'));
    this.libraryUI = new LibraryUI(this, $('#library'));
    this.cleanupUI = new CleanupUI(this);
    this.waves = this.decks.map((d, i) => new WaveDetail($('#wave' + i), d, this));
    this.decks.forEach((d, i) => d.on('track', async (t) => {
      const w = t && !d.isYT ? await this.analyzer.getWave(t.id) : null;
      if (d.track === t) this.waves[i].setWave(w);
    }));
    this.settingsUI = new SettingsUI(this);
    this.waveCalibUI = new WaveCalib(this); // fran8: calibrar el desfase de la onda de oído
    // barra superior
    if (this.info.isBeta) $('#topbar .logo').appendChild(el('span', { class: 'beta-badge', title: 'Versión ' + this.info.version }, /-rc/i.test(this.info.version) ? 'RC' : 'BETA'));
    this.feedbackBtn = btn('💬 SUGERENCIAS', { cls: 'small feedback-btn', title: 'Enviar un informe de error o una sugerencia a NexuraIA', onClick: () => this.feedback.open() });
    this.helpBtn = btn('?', { cls: 'small icon help-btn', title: 'Ayuda', onClick: (e) => this.helpMenu(e) });
    this.helpBtn.setAttribute('aria-label', 'Ayuda');
    // REC: en la vista Mezcla graba; en la vista Biblioteca abre o cierra la franja de grabación (que tiene
    // su botón de grabar). F9 graba en las dos
    this.recBtn = btn('● REC', { cls: 'rec', onClick: () => (this.screenView === 'lib' ? this.togglePanel('rec') : this.toggleRecord()), title: 'Grabar la sesión (MP3 o WAV: Ajustes → Audio → Grabación)' });
    this.recTime = el('span', { class: 'rec-time' }, '');
    this.midiStatus = el('span', { class: 'status-pill' }, 'MIDI');
    this.outStatus = el('span', { class: 'status-pill' }, 'AUDIO');
    this.clock = el('span', { class: 'clock' });
    this.samplerToggle = btn('SAMPLER', { cls: 'small sampler-toggle', title: 'Mostrar u ocultar el sampler', onClick: () => this.togglePanel('sampler') });
    this.laptopToggle = btn('LAPTOP', { cls: 'small', title: 'Alternar modo solo laptop (F8)', onClick: () => this.toggleLaptopMode() });
    this.viewToggle = btn('▤ BIBLIOTECA', { cls: 'small view-toggle', title: 'Vista Biblioteca: decks compactos arriba y la biblioteca ocupa el resto de la pantalla (F10). Pulsa otra vez para volver a la vista Mezcla', onClick: () => this.toggleScreenView() });
    this.viewToggle.setAttribute('aria-pressed', 'false');
    // solo en la vista Biblioteca: franja de efectos y mezclador desplegable
    this.fxToggle = btn('FX', { cls: 'small lib-only fx-toggle', title: 'Mostrar u ocultar la franja de efectos', onClick: () => this.togglePanel('fx') });
    this.mixerToggle = btn('MIXER', { cls: 'small lib-only mixer-toggle', title: 'Mostrar u ocultar el mezclador (el sonido no cambia: solo se oculta en pantalla)', onClick: () => this.toggleMixer() });
    this.recStrip = new RecStripUI(this, $('#recbar'));
    for (const [id, name, label] of [['#fxbar', 'fx', 'efectos'], ['#sampler', 'sampler', 'sampler']]) {
      const fold = btn('▲', { cls: 'micro strip-fold', title: `Cerrar la franja de ${label}`, onClick: () => this.togglePanel(name) });
      fold.setAttribute('aria-label', `Cerrar la franja de ${label}`);
      const box = $(id);
      if (name === 'sampler') box.querySelector('.sampler-head')?.prepend(fold); else box.prepend(fold);
    }
    this.automixBtn = btn('✨ AUTOMIX', { cls: 'small automix-btn', title: 'La IA pincha sola: elige la siguiente pista (Prepare o sugerencia), sincroniza y mezcla en el outro (F7)', onClick: () => this.automix.toggle() });
    this.automix.on('change', () => this.automixBtn.classList.toggle('on', this.automix.enabled));
    this.autoplayUI = new AutoplayUI(this);
    this.initFullscreen();
    // rc.10: indicador «EN DIRECTO» (modo sesión en directo) y medidor de carga del audio
    this.live = new LiveSession(this);
    this.loadUI = new LoadUI(this);
    $('#top-right').append(this.live.btn, this.feedbackBtn, this.autoplayUI.ind, this.autoplayUI.topBtn, this.automixBtn, this.laptopToggle, this.viewToggle, this.mixerToggle, this.fxToggle, this.samplerToggle, this.recBtn, this.recTime, this.loadUI.pill, this.outStatus, this.midiStatus,
      this.helpBtn, this.fsBtn, btn('⚙', { cls: 'small icon', title: 'Ajustes', onClick: () => this.settingsUI.open() }), this.clock);
    // rc.15: el reloj se oculta cuando no cabe en la barra superior (p. ej. a 1366 px sobresalía y daba scroll
    // horizontal); se mide de verdad, también cuando aparecen el tiempo de grabación o el indicador del Autoplay
    const fitClock = () => {
      const bar = $('#topbar'), right = $('#top-right');
      this.clock.hidden = false;
      if (right.scrollWidth > right.clientWidth + 1 || bar.scrollWidth > bar.clientWidth + 1) this.clock.hidden = true;
    };
    // (en el fotograma siguiente: ocultar el reloj cambia el tamaño de lo observado y no debe hacerse dentro del aviso)
    let clockRaf = 0;
    const clockRO = new ResizeObserver(() => { if (!clockRaf) clockRaf = requestAnimationFrame(() => { clockRaf = 0; fitClock(); }); });
    clockRO.observe($('#topbar')); clockRO.observe($('#top-right'));
    // fran8: entre − y + se ve cuánto tema cabe en la onda (de 1,5 s a 4 min); la rueda del ratón sobre la onda también hace zoom
    this.zoomLabel = el('span', { class: 'wave-zoom-lbl', id: 'wave-zoom-lbl', title: 'Tiempo de tema que se ve en la onda. Rueda del ratón sobre la onda: zoom' });
    this.showZoomLabel = () => {
      const z = this.waveZoomOf(this.waveZoomLinked ? 0 : this.lastDeckTouched ?? 0);
      this.zoomLabel.textContent = z < 60 ? `${z < 10 ? z.toFixed(1).replace('.', ',') : Math.round(z)} s` : `${Math.floor(z / 60)}:${String(Math.round(z % 60)).padStart(2, '0')}`;
    };
    $('#wave-zoom').append(
      btn('−', { cls: 'micro', title: 'Alejar la forma de onda: ver más tema, hasta 4 min (tecla − o rueda del ratón sobre la onda)', onClick: () => this.zoomWaves(1.25) }),
      this.zoomLabel,
      btn('+', { cls: 'micro', title: 'Acercar la forma de onda (tecla + o rueda del ratón sobre la onda)', onClick: () => this.zoomWaves(1 / 1.25) }));
    this.applyWaveZoom();
    this.showZoomLabel();
    this.setScreenView(this.screenView, false);
    this.decks.forEach(d => d.on('track', () => this.updateWaveRows()));
    this.midiStatus.addEventListener('click', () => this.settingsUI.open('midi'));
    this.outStatus.addEventListener('click', () => this.settingsUI.open('audio'));
    document.addEventListener('click', () => this.engine.resume(), { once: true });
    document.addEventListener('pointerdown', () => this.closeMenus());
    // arrastrar archivos sobre cualquier parte → importar
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => e.preventDefault());
  }

  // Menú de ayuda (botón ? de la barra superior)
  helpMenu(e) {
    const r = this.helpBtn.getBoundingClientRect();
    this.contextMenu({ clientX: r.left, clientY: r.bottom + 4 }, [
      { label: 'Manual de usuario (PDF)', fn: () => this.openManual() },
      { label: 'Enviar informe o sugerencia…', fn: () => this.feedback.open() },
      { label: 'Novedades de esta versión', fn: () => this.notes.show() },
      { label: 'Ver bienvenida', fn: () => this.welcome.open() },
      { label: 'Atajos de teclado', fn: () => this.settingsUI.open('keys') },
      { label: 'Herramientas · Limpiar biblioteca…', fn: () => this.cleanupUI.open('all') },
      { label: 'Copias de seguridad de la biblioteca', fn: () => this.settingsUI.open('library') },
      { label: 'Licencia de uso', fn: () => this.legal.show('licencia') },
      { label: 'Política de privacidad', fn: () => this.legal.show('privacidad') },
      { label: 'Acerca de Nexura DJ Studio', fn: () => this.settingsUI.open('about') }
    ]);
    e && e.stopPropagation();
  }

  // Manual de usuario en PDF: el que se sube a la versión publicada (publicar.yml) o, sin versión, el del repo
  manualUrl() {
    const repo = 'https://github.com/mcontrerasdevpro/nexura-dj-studio';
    const v = this.info && this.info.version;
    return /^\d+\.\d+\.\d+/.test(v || '') ? `${repo}/releases/download/v${v}/Nexura-DJ-Studio-Manual.pdf` : `${repo}/blob/main/docs/Nexura-DJ-Studio-Manual.pdf`;
  }
  openManual() { this.platform.openExternal(this.manualUrl()); }

  setWaveLayout(mode, persist = true) {
    mode = waveLayoutOf(mode);
    if (!mode) return;
    this.waveLayout = mode;
    document.body.dataset.waveLayout = mode;
    this.waveLayoutToggle?.querySelectorAll('[data-wave-layout]').forEach((button) => {
      const active = button.dataset.waveLayout === mode;
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (persist) this.setSetting('waveLayout', mode);
    // Canvas debe tomar las nuevas dimensiones del modo activo.
    requestAnimationFrame(() => this.waves?.forEach((wave) => wave.draw()));
  }

  // ------------------------------------------------------------------ zoom de la forma de onda
  // Formas de onda de un deck: la de arriba (SUPERIOR) y la del propio deck (EN DECK) van siempre juntas
  deckWaves(i) { return [this.waves?.[i], this.deckUIs?.[i]?.waveDetail].filter(Boolean); }
  get waveZoomLinked() { return this.settings.waveZoomLink !== false; }
  // Zoom guardado: `waveZoom` (todos los decks) o `waveZoomDecks[i]` (independiente por deck)
  waveZoomOf(i) {
    const z = this.waveZoomLinked ? this.settings.waveZoom : (this.settings.waveZoomDecks || [])[i] ?? this.settings.waveZoom;
    return clamp(Number(z) || 6, WAVE_ZOOM_MIN, WAVE_ZOOM_MAX);
  }
  applyWaveZoom() { this.decks.forEach((_, i) => this.deckWaves(i).forEach(w => w.setZoom(this.waveZoomOf(i)))); }
  // factor > 1 = alejar. Enlazado (por defecto): cambia a la vez en todos los decks; independiente: solo en
  // el deck indicado (rueda sobre su onda) o, con los botones y el teclado, en el último deck tocado.
  // fran8: hasta 4 min a la vista (antes 40 s) para preparar mezclas largas; el zoom de cerca no cambia
  zoomWaves(factor, deckIdx = null) {
    if (this.waveZoomLinked) {
      this.settings.waveZoom = clamp(this.waveZoomOf(deckIdx ?? 0) * factor, WAVE_ZOOM_MIN, WAVE_ZOOM_MAX);
    } else {
      const i = deckIdx ?? this.lastDeckTouched ?? 0;
      const zs = (this.settings.waveZoomDecks || []).slice();
      zs[i] = clamp(this.waveZoomOf(i) * factor, WAVE_ZOOM_MIN, WAVE_ZOOM_MAX);
      this.settings.waveZoomDecks = zs;
    }
    this.applyWaveZoom();
    this.saveSettingsSoon();
    this.showZoomLabel?.();
  }

  showStartOverlay() {
    const ov = el('div', { class: 'start-overlay' },
      el('div', { class: 'start-card' },
        el('div', { class: 'logo big' }, el('b', {}, 'NEXURA'), ' DJ STUDIO'),
        btn('Iniciar audio', { cls: 'big primary', onClick: async () => { await this.engine.resume(); ov.remove(); } })));
    document.body.appendChild(ov);
  }

  togglePanel(name) {
    this.settings.panels[name] = !this.settings.panels[name];
    this.setSetting('panels', this.settings.panels);
    this.applyPanels();
  }
  toggleLaptopMode() {
    const enabled = !this.expansions.enabled('laptop');
    this.expansions.setEnabled('laptop', enabled);
    this.applyPanels();
  }
  applyPanels() {
    const p = this.settings.panels, lib = this.screenView === 'lib';
    $('#sampler').hidden = !p.sampler;
    this.samplerToggle.classList.toggle('on', !!p.sampler);
    document.body.classList.toggle('with-sampler', !!p.sampler);
    // franjas de grabación y de efectos: plegables en la vista Biblioteca; en Mezcla, como siempre (sin
    // franja de grabación y efectos debajo de los decks)
    $('#recbar').hidden = !(lib && p.rec);
    $('#fxbar').hidden = lib && !p.fx;
    this.fxToggle.classList.toggle('on', lib && !!p.fx);
    this.recBtn.classList.toggle('open', lib && !!p.rec);
    this.recBtn.title = lib ? 'Mostrar u ocultar la franja de grabación (F9: grabar / parar)' : 'Grabar la sesión (WAV) · F9';
    const laptop = this.expansions?.enabled('laptop') || false;
    document.body.classList.toggle('laptop-mode', laptop);
    this.laptopToggle?.classList.toggle('on', laptop);
  }

  // ------------------------------------------------------------------ vista Mezcla / Biblioteca
  // Solo cambia la disposición (clases de body y CSS): los decks, el audio y el estado siguen igual
  toggleScreenView() { this.setScreenView(this.screenView === 'lib' ? 'mix' : 'lib'); }
  setScreenView(mode, persist = true) {
    const lib = mode === 'lib';
    this.screenView = lib ? 'lib' : 'mix';
    document.body.classList.toggle('view-lib', lib);
    if (!lib) document.body.classList.remove('mixer-open');
    this.viewToggle.classList.toggle('on', lib);
    this.viewToggle.setAttribute('aria-pressed', String(lib));
    this.mixerToggle.classList.toggle('on', document.body.classList.contains('mixer-open'));
    if (persist) this.setSetting('screenView', this.screenView);
    this.applyPanels();
    this.updateWaveRows();
    // la densidad de la tabla (Automática) y las columnas que caben dependen de la vista
    this.libraryUI?.relayout(true);
    this.deckUIs?.forEach(u => u.refresh('state'));
    requestAnimationFrame(() => this.waves?.forEach(w => w.draw()));
  }
  // Mezclador en la vista Biblioteca: panel desplegable debajo de los decks (el sonido no cambia)
  toggleMixer(open = !document.body.classList.contains('mixer-open')) {
    if (this.screenView !== 'lib') return;
    document.body.classList.toggle('mixer-open', open);
    this.mixerToggle.classList.toggle('on', open);
  }
  // Vista Biblioteca: si solo hay un deck cargado, su forma de onda ocupa todo el centro
  updateWaveRows() {
    const shown = this.activeDecks, loaded = shown.filter(d => d.track);
    const single = this.screenView === 'lib' && loaded.length === 1 && shown.length > 1;
    this.decks.forEach((d, i) => $('#wave' + i)?.classList.toggle('wave-off', single && !d.track));
    $('#waves').classList.toggle('single', single);
  }

  updateStatus() {
    if (!this.midiStatus) return;
    const name = this.midi ? this.midi.controllerName : '';
    const ms = this.midi ? this.midi.status : '';
    this.midiStatus.textContent = name ? '🎛 ' + name : ms === 'unsupported' ? 'MIDI no disponible' : ms === 'timeout' ? 'MIDI no responde' : ms === 'waiting' || ms === 'init' ? 'MIDI…' : 'Sin controlador';
    this.midiStatus.classList.toggle('ok', !!name);
    this.midiStatus.classList.toggle('warn', !name && ms === 'timeout');
    this.midiStatus.title = !name && ms === 'timeout' ? 'La controladora no responde: reconéctala o pulsa «Reintentar» en el aviso (se reintenta solo cada 20 s)' : 'Ajustes → MIDI';
    const mode = this.engine.outputMode;
    this.outStatus.textContent = mode === '4ch' ? '🔊 4 CH' : mode === 'separate' ? '🔊 2 SALIDAS' : mode === 'external' ? '🔊 MESA EXTERNA' : '🔊 ESTÉREO';
    this.outStatus.title = this.outputDesc || '';
    this.outStatus.classList.toggle('ok', mode !== 'stereo');
    this.recBtn.classList.toggle('on', !!this.engine.recording);
  }

  // ------------------------------------------------------------------ bucle principal
  // Se dibuja como mucho a 60 fps (30 en «Modo rendimiento»), también con pantallas de 120-240 Hz: antes la
  // app redibujaba todo en cada refresco de la pantalla (240 veces por segundo en un monitor de 240 Hz)
  // Entre frames se duerme con un temporizador (en vez de despertar en cada refresco solo para descartarlo)
  // Antes se dormía `iv - 7` ms DESPUÉS de dibujar: en un PC lento (frame de 10-15 ms) se perdía el refresco
  // siguiente y 30 fps se quedaban en 20 irregulares (peor que 60). Ahora el frame cuenta desde que empieza, se
  // dibuja en el primer refresco de pantalla en que toca (con medio refresco de margen) y solo se duerme con
  // pantallas de más de 90 Hz, despertando con margen de sobra
  frame(ts = performance.now()) {
    const next = () => requestAnimationFrame((t) => this.frame(t));
    const dt = ts - (this._tick || ts);
    this._tick = ts;
    // refresco de la pantalla, medido entre dos callbacks seguidos (sin dormir en medio)
    if (this._direct && dt > 2 && dt < 50) this._vsync = this._vsync ? this._vsync * 0.9 + dt * 0.1 : dt;
    this.perfDiag?.tick(ts);
    // rc.10: con el audio al límite (medidor de carga) las ondas bajan a 30 fps (20 en «Modo rendimiento») hasta que pase
    const vs = this._vsync || 1000 / 60, iv = 1000 / (this.loadReduced ? (this.settings.perfMode ? 20 : 30) : (this.settings.perfMode ? 30 : 60));
    if (ts - (this._lastRender || 0) < iv - vs / 2) { this._direct = true; next(); return; }
    this._lastRender = ts;
    this.perfDiag?.beginFrame();
    this.render();
    this.perfDiag?.endFrame();
    const sleep = iv - (performance.now() - ts) - vs * 2;
    if (vs < 11 && sleep > 4) { this._direct = false; setTimeout(next, sleep); } else { this._direct = true; next(); }
  }
  render() {
    try {
      const master = this.masterDeck();
      this.decks.forEach((d, i) => { d.frame(); if (this.isDeckVisible(i)) this.deckUIs[i].frame(d === master); if (i < this.deckCount) this.waves[i].draw(); });
      this.expansions.tick();
      this.lastMeters = this.mixerUI.frame();
      if (this.midi) this.midi.frame();
      // BPM para los efectos
      for (const u of this.fxUnits) { const d = this.fxTargetDeck(u); u.setBpm(d && d.currentBpm ? d.currentBpm : (master && master.currentBpm) || 120); }
      const now = Date.now();
      if (now - (this._clockAt || 0) > 1000) {
        this._clockAt = now;
        const s = new Date(now).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
        if (this.clock.textContent !== s) this.clock.textContent = s;
      }
      const amLabel = this.automix.enabled && this.automix.status().startsWith('AUTOMIX ·') ? '✨ ' + this.automix.status().replace('AUTOMIX · ', '') : '✨ AUTOMIX';
      if (this.automixBtn.textContent !== amLabel) this.automixBtn.textContent = amLabel;
      this.autoplayUI.frame();
      if (this.engine.recording) { const s = fmtTime((performance.now() - this.engine.recStart) / 1000, false); if (this.recTime.textContent !== s) this.recTime.textContent = s; }
      if (this.screenView === 'lib') this.recStrip.frame(this.lastMeters);
    } catch (e) { console.error(e); }
  }

  // ------------------------------------------------------------------ 2 / 4 decks
  get activeDecks() { return this.decks.slice(0, this.deckCount); }
  isDeckVisible(i) { return i < this.deckCount && this.layers[i % 2] === i; }
  wantedDeckCount() {
    const l = this.settings.deckLayout || 'auto';
    if (l === '2') return 2;
    if (l === '4') return 4;
    return this.midi ? this.midi.deckCapacity : 2;
  }
  updateDeckMode() {
    let want = this.wantedDeckCount();
    // nunca ocultar un deck 3/4 que está sonando (p. ej. si se desconecta la controladora a mitad de sesión)
    this.pendingDeckMode = false;
    if (want === 2 && this.deckCount === 4 && (this.decks[2].playing || this.decks[3].playing)) { want = 4; this.pendingDeckMode = true; }
    if (want === this.deckCount && this._layoutDone) return;
    const prev = this.deckCount;
    this.deckCount = want;
    this._layoutDone = true;
    if (want === 2) this.layers = [0, 1];
    document.body.classList.toggle('four-decks', want === 4);
    for (const i of [2, 3]) { const w = $('#wave' + i); if (w) w.hidden = want !== 4; }
    this.applyLayers();
    if (this.mixerUI) this.mixerUI.setDeckCount(want);
    if (this.viewToggle) this.updateWaveRows();
    this.emit('decks', want);
    if (prev !== want && this.engine.outputMode === 'external') this.applyOutputs(true);
    if (prev !== want) {
      if (want === 4) this.toast(`4 decks activados (${this.midi && this.midi.controllerName ? this.midi.controllerName : 'Ajustes'}). Decks 1/3 a la izquierda y 2/4 a la derecha.`, 'ok', 5000);
      else this.toast('Vista de 2 decks');
      requestAnimationFrame(() => this.waves.forEach(w => w.draw()));
    }
  }
  // Muestra el deck idx en su lado (1/3 izquierda, 2/4 derecha)
  focusDeck(idx) {
    if (this.deckCount !== 4 || idx >= 4) return;
    const side = idx % 2;
    if (this.layers[side] === idx) return;
    this.layers[side] = idx;
    this.applyLayers();
  }
  applyLayers() {
    this.decks.forEach((d, i) => {
      const box = $('#deck' + i); if (!box) return;
      box.hidden = !this.isDeckVisible(i);
    });
    if (this.deckUIs) this.deckUIs.forEach((u, i) => { if (this.isDeckVisible(i)) u.refresh('state'); u.refreshLayer && u.refreshLayer(); });
    this.emit('layers', this.layers);
  }

  // Deck maestro (indicador MASTER y BPM de los efectos): el del sync o, si no hay, el primero que suena
  masterDeck() {
    if (this.syncMgr.current) return this.syncMgr.current;
    const playing = this.decks.filter(d => d.playing && d.track);
    return playing.sort((a, b) => a.playStartedAt - b.playStartedAt)[0] || null;
  }

  // ------------------------------------------------------------------ carga de pistas
  freeDeckIndex() {
    // prioridad a los decks visibles
    const vis = this.activeDecks.filter(d => this.isDeckVisible(d.idx)), all = this.activeDecks;
    for (const list of [vis, all]) { const empty = list.find(d => !d.track); if (empty) return empty.idx; }
    for (const list of [vis, all]) { const stopped = list.find(d => !d.playing); if (stopped) return stopped.idx; }
    return this.layers[0];
  }
  loadSelected(idx) {
    const t = this.libraryUI.current();
    if (t) this.loadToDeck(t.id, idx);
  }

  async decode(track) {
    if (this.bufferCache.has(track.id)) return this.bufferCache.get(track.id);
    const buf = await this.engine.ctx.decodeAudioData(ownBuffer(await platform.readFile(track.path)));
    this.bufferCache.set(track.id, buf);
    while (this.bufferCache.size > 4) this.bufferCache.delete(this.bufferCache.keys().next().value);
    return buf;
  }

  // Archivo del disco (panel «Archivos»): si está en la biblioteca, se carga esa pista; si no, se carga como pista
  // suelta, sin añadirla (library.looseTrack)
  async loadFileToDeck(p, idx) {
    let t = this.library.byPath(p);
    if (!t) {
      const [info] = await platform.infoForPaths([p]);
      if (!info) { toast('No se pudo abrir el archivo: ' + p, 'error', 6000); return; }
      t = this.library.looseTrack(info);
    }
    return this.loadToDeck(t.id, idx);
  }
  // Rutas de archivos (o carpetas) → a la biblioteca (y a la crate, si se indica). Devuelve las pistas
  async addPaths(paths, crateId = null) {
    const infos = await platform.infoForPaths(paths);
    if (!infos.length) { toast('No se encontraron archivos de audio compatibles', 'warn'); return []; }
    const before = new Set(this.library.tracks.keys());
    const added = this.library.addFiles(infos, crateId);
    const fresh = added.filter(t => !before.has(t.id));
    toast(`${countTracks(added.length)} ${crateId ? `en «${this.libraryUI.crateLabel(this.library.crate(crateId))}»` : 'en la biblioteca'}${fresh.length && fresh.length < added.length ? ` (${fresh.length} nuevas)` : ''}`, 'ok');
    const todo = fresh.filter(t => !t.analyzed);
    if (todo.length && this.settings.autoAnalyze) this.analyzeMany(todo, false, { auto: true });
    return added;
  }

  // ¿Se oye el deck en la salida principal? Sonando, con el fader de canal arriba y el crossfader no cerrado en
  // su lado (engine.onAir). Con la mesa externa los faders son los de la mesa: si suena, cuenta como al aire
  deckOnAir(idx) {
    const d = this.decks[idx];
    return !!(d && d.track && d.playing && this.engine.onAir(idx));
  }
  // Tema recién cargado: en pausa en el primer cue (el hot cue más temprano; sin cues, el principio)
  toFirstCue(d) {
    const cues = (d.track && d.track.cues || []).filter(c => c && isFinite(c.t));
    const t = cues.length ? Math.min(...cues.map(c => c.t)) : 0;
    d.cuePoint = t;
    if (t) d.seek(t);
    d.emit('state');
  }
  // «Sincronizar al cargar»: si otro deck suena, el cargado se pone en SYNC con él (mismo tempo y, al darle a
  // play, en fase). Una vez por carga: si la pista aún no tiene BPM, se intenta otra vez tras analizarla. Si el
  // tempo no cabe en el rango del pitch, se amplía el rango (±8 → ±16 → ±50 %); si ni así, se avisa y no se pone
  syncOnLoad(d) {
    const t = d.track;
    if (!t || d.isYT || this.settings.syncOnLoad === false || d.sync) return;
    if (d._syncLoad === t) return;
    const ref = this.decks.find(o => o !== d && o.playing && o.track && !o.isYT && o.bpm && this.isDeckActive(o.idx));
    if (!ref) { d._syncLoad = t; return; }
    if (!d.bpm) return; // sin BPM todavía: tras el análisis
    d._syncLoad = t;
    let r = ref.currentBpm / d.bpm;
    for (const f of [0.5, 2]) if (Math.abs(r * f - 1) < Math.abs(r - 1)) r *= f;
    const need = Math.abs(r - 1);
    if (need > d.range + 1e-9) {
      const wider = RANGES.find(x => x + 1e-9 >= need);
      if (!wider) { toast(`Deck ${d.idx + 1}: el tempo del deck ${ref.idx + 1} queda fuera del rango del pitch (${(need * 100).toFixed(1)} %). SYNC no se ha activado`, 'warn', 5000); return; }
      d.setRange(wider);
      toast(`Deck ${d.idx + 1}: rango del pitch ampliado a ±${Math.round(wider * 100)} % para sincronizar`, 'info', 3500);
    }
    d.setSync(true);
  }
  isDeckActive(i) { return i < this.deckCount; }

  // Ataque del golpe más cercano a t (± win s) en el audio del deck (el AudioBuffer decodificado sigue en la
  // caché mientras la pista está cargada); null si no hay un golpe claro o no está el audio
  attackNear(d, t, win) {
    const buf = d.track && !d.isYT ? this.bufferCache.get(d.track.id) : null;
    if (!buf) return null;
    const chs = [buf.getChannelData(0)];
    if (buf.numberOfChannels > 1) chs.push(buf.getChannelData(1));
    return findAttack(chs, buf.sampleRate, t, win);
  }
  // fran7: el ataque del bombo más cercano a t (± win s) — con Q, el cue va al bombo aunque el grid esté desplazado
  kickNear(d, t, win) {
    const buf = d.track && !d.isYT ? this.bufferCache.get(d.track.id) : null;
    if (!buf) return null;
    const chs = [buf.getChannelData(0)];
    if (buf.numberOfChannels > 1) chs.push(buf.getChannelData(1));
    return findKickAttack(chs, buf.sampleRate, t, win);
  }
  // fran7 · Grid desplazado: al cargar una pista con BPM, se mira en 32 beats repartidos por el tema dónde caen los
  // bombos respecto a las líneas. Si casi todos caen a la misma distancia y pasa de 20 ms, aviso en el deck con
  // «Corregir» (mueve el grid entero, se puede deshacer y queda como manual). No se repite para la misma pista
  // en la sesión si el DJ lo cierra. → el resultado de gridOffset (o null)
  checkGridOffset(d) {
    const t = d.track;
    if (!t || d.isYT || !d.bpm || this.settings.gridOffsetCheck === false) return null;
    const buf = this.bufferCache.get(t.id);
    if (!buf) return null;
    const chs = [buf.getChannelData(0)];
    if (buf.numberOfChannels > 1) chs.push(buf.getChannelData(1));
    const dur = buf.duration, n0 = Math.ceil(d.beatAt(dur * 0.1)), n1 = Math.floor(d.beatAt(dur * 0.9));
    if (!(n1 - n0 > 32)) return null;
    const beats = []; for (let i = 0; i < 32; i++) beats.push(d.beatTime(Math.round(n0 + (n1 - n0) * (i + 0.5) / 32)));
    const r = gridOffset(chs, buf.sampleRate, beats, d.beatLen);
    const bad = gridOffsetBad(r);
    this.gridOffsetOf = this.gridOffsetOf || new Map();
    this.gridOffsetOf.set(t.id, r);
    if (bad && !(this._gridOffsetDismissed || new Set()).has(t.id)) {
      this.deckUIs?.[d.idx]?.showGridOffset({
        ms: r.ms,
        fix: () => {
          if (d.track !== t) return;
          if (d.shiftWholeGrid(r.ms / 1000)) toast(`Grid movido ${r.ms > 0 ? '+' : '−'}${Math.abs(r.ms)} ms al bombo (Deshacer: ↶ del grid)`, 'ok', 4000, { label: 'Deshacer', fn: () => d.undoGrid() });
        },
        dismiss: () => { (this._gridOffsetDismissed = this._gridOffsetDismissed || new Set()).add(t.id); }
      });
    }
    return r;
  }

  // «Volver al análisis» (modo Editar grid): el grid que calculó la app. Si se guardó al editarlo (gridAuto), se
  // recupera al momento; si no (pistas editadas antes de rc.9), se vuelve a calcular el grid con el audio del deck
  async restoreAnalysisGrid(d) {
    const t = d.track;
    if (!t || d.isYT || !d.gridEditable()) return;
    if (!t.bpmLocked) return toast('El grid ya es el del análisis', 'info');
    if (!(await this.confirm('¿Volver al grid del análisis? Se pierden tus cambios del grid de esta pista (puedes deshacerlo con ↶).'))) return;
    const prev = d.gridState();
    let upd;
    if (t.gridAuto && t.gridAuto.bpm) upd = { bpm: t.gridAuto.bpm, firstBeat: t.gridAuto.firstBeat || 0, grid: t.gridAuto.grid || null, bpmLocked: false, gridAuto: null };
    else {
      const buf = this.bufferCache.get(t.id);
      if (!buf) return toast('Vuelve a cargar la pista para recalcular su grid', 'warn');
      toast('Recalculando el grid…', 'info', 1500);
      try {
        const meta = await this.analyzer.analyzeTrack({ ...t, bpmLocked: false }, buf, { minBpm: this.settings.minBpm, maxBpm: this.settings.maxBpm });
        upd = { bpm: meta.bpm, firstBeat: meta.firstBeat, grid: meta.grid || null, gridV: meta.gridV, bpmLocked: false, gridAuto: null };
      } catch (e) { return toast('No se pudo recalcular el grid: ' + e.message, 'error'); }
    }
    d.commitGrid(upd, true, prev); // upd.bpmLocked = false: vuelve a ser el del análisis
    toast(`Grid del análisis: ${(+t.bpm).toFixed(2)} BPM`, 'ok');
  }

  // Todas las cargas pasan por aquí (arrastrar, doble clic, Enter, menús, MIDI, sugerencias, Autoplay, Automix…).
  // opts.auto: la carga la hace el Automix o el Autoplay (gestionan ellos el deck: ni aviso, ni cue, ni sync)
  // opts.force: «Cargar igualmente» (o repetir la carga en 2 s) sobre un deck que suena al aire
  async loadToDeck(id, idx, opts = {}) {
    const t = this.library.getAny(id);
    const d = this.decks[idx];
    if (!t || !d) return;
    this.focusDeck(idx);
    const auto = !!opts.auto, wasPlaying = d.playing;
    // Deck que suena al aire: cargar cortaría la música. Bloquear y avisar (por defecto), solo avisar o nada
    const protect = this.settings.loadProtect || 'block';
    if (!auto && protect !== 'off' && this.deckOnAir(idx)) {
      const g = this._loadGuard, now = performance.now();
      const repeated = g && g.idx === idx && now - g.at < 2000;
      if (protect === 'block' && !opts.force && !repeated) {
        this._loadGuard = { idx, id, at: now };
        this.feedback?.log('INFO', 'carga', `Carga bloqueada: el deck ${idx + 1} suena al aire`);
        this.emit('loadGuard', { idx, id, force: () => this.loadToDeck(id, idx, { ...opts, force: true }) });
        return 'blocked';
      }
      this._loadGuard = null;
      this.emit('loadGuard', { idx, id: null });
      toast(`Has cargado sobre el deck ${idx + 1}, que sonaba al aire`, 'warn', 4000);
    }
    // Al cargar: en pausa en el primer cue (por defecto) o, con «Empieza a sonar», sigue sonando si el deck sonaba
    const resume = !auto && wasPlaying && this.settings.loadStart === 'play';
    const req = d._loadReq = (d._loadReq || 0) + 1; // si mientras tanto se pide otra pista en este deck, gana la última
    this.engine.resume();
    if (t.source === 'youtube') {
      try {
        await d.loadYouTube(t);
        if (d.track === t && !auto) { this.toFirstCue(d); if (resume) d.play(); }
      } catch (e) { toast('No se pudo cargar el vídeo: ' + e.message, 'error'); }
      return;
    }
    const busy = toast(`Cargando «${t.title}»…`, 'info', 1500);
    let buf;
    try { buf = await this.decode(t); }
    catch (e) {
      const lost = (await platform.existsMany([t.path]))?.[0] === false;
      if (lost) this.libraryUI.markMissing(t.id, true);
      this.feedback.log('WARN', 'audio', `No se pudo cargar en el deck ${idx + 1}: ${lost ? 'archivo perdido' : (e && e.message) || e}${t.external ? ' (archivo del panel Archivos)' : ' · ' + t.path}`);
      toast(lost ? `Archivo perdido: ${t.path}. Clic derecho → «Relocalizar archivos perdidos…»` : `No se pudo abrir el archivo: ${t.path}`, 'error', 7000);
      return;
    }
    const copies = await Deck.copyChannels(buf);
    if (d._loadReq !== req) return;
    await d.load(t, buf, copies);
    if (d.track === t && !auto) {
      this.toFirstCue(d);
      this.syncOnLoad(d);
      if (resume) d.play(); // «Empieza a sonar»: la nueva pista entra sonando, sin silencio
    }
    // stems ya separados: se cargan en segundo plano (la pista suena mientras tanto)
    if (t.stems && this.settings.stemsAuto !== false) this.stems.loadForDeck(d).catch(e => console.warn('stems', e));
    let wave = await this.analyzer.getWave(t.id);
    // beatgrid de una versión anterior del análisis (y BPM no fijado a mano): se recalcula con el audio que ya
    // está decodificado; mientras tanto la pista suena con el grid de antes
    const regrid = needsGrid(t);
    // tonalidad de la versión anterior del análisis (y no fijada a mano): también se recalcula, salvo con el audio
    // al límite (medidor de carga): entonces espera a la próxima carga o a «Analizar»
    const rekey = needsKey(t) && !this.loadMeter?.overloaded;
    if (!t.analyzed || !wave || regrid || rekey) {
      // solo falta la tonalidad nueva: del análisis se toma solo la tonalidad (BPM, grid, cues y estructura no se tocan)
      const keyOnly = t.analyzed && wave && !regrid;
      try {
        const meta = await this.analyzer.analyzeTrack(t, buf, { minBpm: this.settings.minBpm, maxBpm: this.settings.maxBpm });
        this.library.update(t.id, keyOnly ? keyFieldsOf(meta) : meta);
        if (regrid && d.track === t) toast(`Beatgrid de «${t.title}» recalculado con el análisis nuevo: ${(+t.bpm).toFixed(2)} BPM`, 'info', 3500);
        if (!keyOnly) await this.applyAutoCues(t);
        wave = await this.analyzer.getWave(t.id);
      } catch (e) { console.error(e); toast('Error al analizar: ' + e.message, 'error'); }
    }
    // rc.17: pista analizada antes de que existiera el fin audible: se calcula con la onda guardada (milisegundos,
    // sin decodificar ni reanalizar nada) para el punto de mezcla del Automix y del Autoplay
    if (wave && needsAudibleEnd(t)) {
      try { this.library.update(t.id, audibleEndFields(wave, t.duration || d.duration)); } catch (e) { console.warn('fin audible', e); }
    }
    if (d.track === t) {
      this.waves[idx].setWave(wave);
      this.deckUIs[idx].overview.setWave(wave);
      d.emit('track', t);
      // recién analizada: los cues automáticos (y el BPM) ya están; si nadie ha tocado el deck, al primer cue y SYNC
      if (!auto && !d.playing && d.time < 0.05 && !d.cuePoint) this.toFirstCue(d);
      if (!auto && !d.sync) this.syncOnLoad(d);
      if (d.sync) d.syncNow(true);
      // fran7: ¿grid desplazado respecto a los bombos? (aviso con «Corregir»; nunca con Automix / Autoplay)
      if (!auto) setTimeout(() => { if (d.track === t) { try { this.checkGridOffset(d); } catch (e) { console.warn('grid', e); } } }, 400);
    }
    // pista ya analizada con cues automáticos de la versión anterior (sin sentido): se recalculan al cargarla
    // (solo los automáticos; con la biblioteca protegida no se cambia nada)
    if (wave && !this.library.protected && (t.cues || []).some(c => c && c.auto && c.autoV !== AUTO_CUE_VERSION)) {
      await this.applyAutoCues(t);
      // si nadie ha tocado el deck (en pausa en el primer cue), al primer cue recalculado
      if (!auto && d.track === t && !d.playing && Math.abs(d.time - d.cuePoint) < 0.02) this.toFirstCue(d);
    }
  }

  // Importa bibliotecas y listas de otros programas DJ: colecciones XML / NML, listas .m3u/.m3u8,
  // carpetas virtuales .vdjfolder y crates .crate (varios archivos a la vez). Además puede leer los
  // cues, loops y beatgrids que otros programas guardan dentro de los propios archivos de audio.
  async importLibrary() {
    if (!this.library.guard('tags')) return;
    let files;
    try { files = await platform.openLibraryFile(); } catch (e) { return toast('No se pudo leer el archivo: ' + e.message, 'error'); }
    if (!files || !files.length) return;
    const tracks = new Map(), playlists = [], formats = new Set(), errors = [];
    const td = new TextDecoder('utf-8');
    for (const f of files) {
      try {
        const ext = (f.name.split('.').pop() || '').toLowerCase();
        if (ext === 'crate') { playlists.push(parseCrate(f.data, f.path)); formats.add('crates'); continue; }
        const text = td.decode(f.data).replace(/^\uFEFF/, '');
        if (ext === 'm3u' || ext === 'm3u8') { playlists.push(parseM3u(text, f.path)); formats.add('listas M3U'); continue; }
        if (ext === 'vdjfolder' || /<VirtualFolder/i.test(text.slice(0, 2000))) { playlists.push(parseVirtualFolder(text, f.path)); formats.add('carpetas virtuales'); continue; }
        const lib = parseLibrary(text);
        formats.add(lib.format);
        for (const t of lib.tracks) tracks.set(t.path, t);
        playlists.push(...lib.playlists);
      } catch (e) { errors.push(`${f.name}: ${e.message}`); }
    }
    // las pistas de las listas que no vienen en ninguna colección se importan sin datos
    for (const pl of playlists) for (const p of pl.paths) if (!tracks.has(p)) tracks.set(p, { path: p, cues: [], loops: [] });
    if (!tracks.size) return toast(errors.length ? errors.join(' · ') : 'Los archivos no contienen pistas', errors.length ? 'error' : 'warn', 8000);
    const list = [...tracks.values()];
    const withCues = list.filter(t => t.cues.length).length, withGrid = list.filter(t => t.bpm).length;
    const opt = { tags: true, grid: true, key: true, cues: true, crates: true, overwrite: false, fileMarkers: true };
    const chk = (k, label, sub) => {
      const c = el('input', { type: 'checkbox' }); c.checked = opt[k]; c.addEventListener('change', () => { opt[k] = c.checked; });
      return el('label', { class: 'imp-opt' }, c, el('span', {}, label, sub ? el('small', {}, sub) : null));
    };
    const body = el('div', { class: 'imp' },
      el('p', {}, `${[...formats].join(', ')}: ${list.length} pistas, ${playlists.length} listas · ${withGrid} con BPM, ${withCues} con hot cues.`),
      errors.length ? el('p', { class: 'set-note' }, 'No se pudieron leer: ' + errors.join(' · ')) : null,
      chk('fileMarkers', 'Leer cues, loops y beatgrid guardados en los archivos de audio', 'Algunos programas los guardan dentro del MP3 o FLAC; se usan cuando la colección no los trae'),
      chk('grid', 'BPM y beatgrid', 'Incluye beatgrids con BPM variable'), chk('key', 'Tonalidad'), chk('cues', 'Hot cues, Cue Loops y loops guardados'),
      chk('tags', 'Título, artista, género, valoración y reproducciones'), chk('crates', 'Listas → crates «Importado · …»', playlists.length ? '' : 'No hay listas'),
      chk('overwrite', 'Sobrescribir lo que ya tengo', 'Si no, solo se rellenan datos vacíos y se respetan tus hot cues y BPM fijados'));
    if (await this.modal('Importar biblioteca', body, ['Cancelar', 'Importar']) !== 1) return;
    const status = $('#lib-status');
    const paths = [...tracks.keys()], infos = [];
    for (let i = 0; i < paths.length; i += 200) {
      if (status) status.textContent = `Importando: buscando archivos ${Math.min(i + 200, paths.length)}/${paths.length}…`;
      infos.push(...await platform.infoForPaths(paths.slice(i, i + 200)));
    }
    const before = new Set(this.library.tracks.keys());
    const added = this.library.addFiles(infos);
    const byPath = new Map(added.map(t => [t.path.toLowerCase(), t]));
    const srcFor = (t) => tracks.get(t.path) || list.find(x => x.path.toLowerCase() === t.path.toLowerCase());
    // marcadores dentro de los archivos (solo donde la colección no trae cues o rejilla)
    let fromFiles = 0;
    if (opt.fileMarkers) {
      let k = 0;
      for (const t of added) {
        const s = srcFor(t); if (!s) continue;
        if (++k % 20 === 0 && status) status.textContent = `Importando: leyendo marcadores ${k}/${added.length}…`;
        try {
          let head = await platform.readHead(t.path, 1024 * 1024);
          const need = id3Size(head);
          if (need > head.length) head = await platform.readHead(t.path, need);
          const m = readFileMarkers(head);
          if (!m) continue;
          fromFiles++;
          if (!s.cues.length && m.cues.length) s.cues = m.cues;
          if (!s.loops.length && m.loops.length) s.loops = m.loops.map(l => ({ s: l.s, e: l.e }));
          if (!s.bpm && m.bpm) { s.bpm = m.grid ? dominantBpm(normalize(m.grid), s.duration || 0) : m.bpm; s.firstBeat = m.firstBeat; s.grid = m.grid ? normalize(m.grid) : null; if (s.grid && s.grid.length < 2) s.grid = null; }
        } catch (_) { /* archivo ilegible: se omite */ }
      }
    }
    let n = 0;
    for (const t of added) {
      const s = srcFor(t);
      if (!s) continue;
      const patch = mergeInto(t, s, opt);
      if (!t.duration && s.duration) patch.duration = s.duration;
      this.library.update(t.id, patch); n++;
    }
    let crates = 0;
    if (opt.crates) for (const pl of playlists) {
      const ids = pl.paths.map(p => byPath.get(p.toLowerCase())).filter(Boolean).map(t => t.id);
      if (!ids.length) continue;
      // listas dentro de carpetas («Dance / 2024», «Dance%%2024.crate») → subcrates anidados
      const segs = splitListPath(pl.name);
      if (!segs.length) continue;
      segs[0] = 'Importado · ' + segs[0];
      const c = this.library.ensureCratePath(segs);
      if (!c) continue;
      this.library.addToCrate(c.id, ids); crates++;
    }
    if (status) status.textContent = '';
    const missing = paths.length - infos.length, fresh = added.filter(t => !before.has(t.id));
    this.modal('Importación terminada', el('div', {},
      el('p', {}, `${n} pistas importadas (${fresh.length} nuevas en tu biblioteca) y ${crates} listas como crates.${opt.fileMarkers ? ` ${fromFiles} archivos tenían cues o beatgrid guardados.` : ''}`),
      missing ? el('p', { class: 'set-note' }, `${missing} archivos no se encontraron en este equipo (movidos, borrados o en otro disco); se han omitido.`) : null,
      fresh.length ? el('p', { class: 'set-note' }, 'Las pistas nuevas se analizarán para la forma de onda conservando el BPM, el beatgrid y la tonalidad importados.') : null));
    if (fresh.length && this.settings.autoAnalyze) this.analyzeMany(fresh, false, { auto: true });
    return { n, crates, missing, fromFiles };
  }

  // Lee los cues, loops y beatgrid guardados dentro de los archivos de las pistas indicadas
  async readMarkersFromFiles(sel) {
    if (!this.library.guard('grid')) return;
    const list = sel.filter(t => t.source === 'local');
    let n = 0;
    for (const t of list) {
      try {
        let head = await platform.readHead(t.path, 1024 * 1024);
        const need = id3Size(head);
        if (need > head.length) head = await platform.readHead(t.path, need);
        const m = readFileMarkers(head);
        if (!m) continue;
        const src = { cues: m.cues, loops: m.loops.map(l => ({ s: l.s, e: l.e })), bpm: m.bpm, firstBeat: m.firstBeat, grid: m.grid ? normalize(m.grid) : null };
        if (src.grid && src.grid.length < 2) src.grid = null;
        if (src.grid) src.bpm = dominantBpm(src.grid, t.duration);
        this.library.update(t.id, mergeInto(t, src, { tags: false, grid: true, key: false, cues: true, overwrite: false }));
        n++;
      } catch (_) { /* se omite */ }
    }
    this.decks.forEach(d => { if (d.track && list.includes(d.track)) d.emit('track', d.track); });
    toast(n ? `Cues/beatgrid leídos de ${n} archivo(s)` : 'Esos archivos no tienen cues ni beatgrid guardados', n ? 'ok' : 'info');
  }

  // Analiza una pista que no está en un deck → metadatos. En el escritorio, en el analizador en segundo plano
  // (otro proceso: el audio no pasa por la interfaz); si no está o falla, aquí: leer, decodificar y pasar los
  // canales al worker sin copiarlos (el AudioBuffer solo sirve para analizar)
  async analyzeOne(t) {
    const opts = { minBpm: this.settings.minBpm, maxBpm: this.settings.maxBpm };
    if (platform.analysis.available && !this._bgAnalysisOff) {
      try { return await this.analyzer.analyzeFile(t, opts, this.engine.ctx.sampleRate); }
      catch (e) {
        if (/No se encuentra/.test(e.message)) throw e;
        this._bgAnalysisOff = true;
        this.feedback.log('WARN', 'analisis', 'Analizador en segundo plano no disponible: ' + e.message);
      }
    }
    const buf = await this.engine.ctx.decodeAudioData(ownBuffer(await platform.readFile(t.path)));
    return this.analyzer.analyzeTrack(t, buf, opts, true);
  }

  // ¿Hay que esperar antes de analizar la siguiente pista del lote? Con el audio al límite (medidor de carga),
  // siempre; en plena sesión en directo, si el análisis no lo ha pedido el usuario (el de después de importar)
  analysisHold(auto) { return !!(this.loadMeter?.overloaded || (auto && this.live?.active)); }

  async analyzeMany(tracks, force = false, { auto = false } = {}) {
    // sin «force»: pistas sin analizar y las analizadas con una versión antigua (sin estructura/energía de la IA,
    // con el beatgrid o la tonalidad antiguos); se respetan el BPM y la tonalidad bloqueados por el usuario
    // «Volver a analizar» desbloquea BPM y tonalidad: no se permite con la biblioteca protegida
    // auto: lo lanza la app al importar (autoAnalyze), no el usuario
    if (force && !this.library.guard('grid')) return;
    const list = tracks.filter(t => t.source === 'local' && (force || !t.analyzed || t.sections === undefined || needsGrid(t) || needsKey(t)));
    if (!list.length) return toast('No hay pistas pendientes de análisis', 'info');
    if (this.analyzing) return toast('Ya hay un análisis en curso', 'warn');
    this.analyzing = true;
    const status = $('#lib-status');
    let n = 0;
    let held = false;
    for (const t of list) {
      // en pausa mientras el audio va al límite (o durante la sesión, si lo lanzó la app): sigue al pasar
      while (this.analysisHold(auto)) {
        if (!held) { held = true; this.feedback.log('INFO', 'analisis', `Análisis en segundo plano en pausa (${this.loadMeter?.overloaded ? 'audio al límite' : 'sesión en directo'})`); }
        status.textContent = `Análisis en pausa (${n}/${list.length}): ${this.loadMeter?.overloaded ? 'el audio va al límite' : 'sesión en directo'}; sigue solo al terminar`;
        await new Promise(r => setTimeout(r, 1000));
      }
      if (held) { held = false; this.feedback.log('INFO', 'analisis', 'El análisis en segundo plano sigue'); }
      status.textContent = `Analizando ${++n}/${list.length}: ${t.title}`;
      try {
        if (force) this.library.update(t.id, { bpmLocked: false, keyLocked: false, grid: null });
        // solo le falta la tonalidad nueva (rc.10): se actualiza solo la tonalidad
        const keyOnly = !force && t.analyzed && t.sections !== undefined && !needsGrid(t) && needsKey(t);
        const meta = await this.analyzeOne(t);
        this.library.update(t.id, keyOnly ? keyFieldsOf(meta) : meta);
        if (!keyOnly) await this.applyAutoCues(t);
      } catch (e) { console.warn('análisis', t.path, e); }
      // entre pista y pista se deja dibujar al menos un frame (con la ventana minimizada no hay frames: 100 ms)
      await new Promise(r => { const t = setTimeout(r, 100); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); }, 0)); });
    }
    status.textContent = '';
    this.analyzing = false;
    toast(`Análisis completado (${list.length} pistas)`, 'ok', 3500, null, auto ? { kind: 'bg' } : null);
  }

  async addFiles(folder) {
    const crate = this.libraryUI.viewId.startsWith('crate:') ? this.libraryUI.viewId.slice(6) : null;
    // «+ Carpeta» con «Crear crates con la estructura de carpetas»: crate con el nombre de la carpeta (dentro
    // de la crate abierta, si la hay) y un subcrate por subcarpeta
    if (folder && this.settings.folderToCrates !== false) {
      const tree = await platform.openFolderTree();
      return tree ? this.importTree(tree, crate) : [];
    }
    const infos = folder ? await platform.openFolder() : await platform.openFiles();
    if (!infos || !infos.length) return [];
    const added = this.library.addFiles(infos, crate);
    toast(`${added.length} pistas añadidas`, 'ok');
    if (this.settings.autoAnalyze) this.analyzeMany(added, false, { auto: true });
    return added;
  }
  async importDropped(fileList, crateId = null) {
    const infos = await platform.filesFromDrop(fileList);
    if (!infos.length) { toast('No se encontraron archivos de audio compatibles', 'warn'); return []; }
    const added = this.library.addFiles(infos, crateId);
    toast(`${added.length} pistas añadidas`, 'ok');
    if (this.settings.autoAnalyze) this.analyzeMany(added, false, { auto: true });
    return added;
  }
  // Árbol de carpetas ({ files, dirs }, ver library/folder-crates.js) sobre «target»: undefined = solo a la
  // biblioteca; null = carpetas como crates en la raíz (los sueltos, solo a la biblioteca); id = archivos
  // sueltos a esa crate y carpetas como subcrates suyos. Devuelve las pistas añadidas.
  async importTree(tree, target) {
    const L = this.library;
    const n = treeFiles(tree).length;
    if (!n) { toast('No se encontraron archivos de audio compatibles', 'warn'); return []; }
    let res;
    if (target === undefined) res = { tracks: L.addFiles(treeFiles(tree)), created: [], top: [] };
    else res = L.addFolderTree(tree, target);
    const { tracks, created, top } = res;
    if (target && L.crate(target)) this.libraryUI.expandCrate(target);
    const where = top.length === 1 ? ` en «${this.libraryUI.crateLabel(top[0])}»` : '';
    toast(`${tracks.length} pistas añadidas${where}` + (created.length ? ` · ${created.length} crate(s) nuevas` : '') + (res.blocked ? ' (solo a la biblioteca: está protegida)' : ''), 'ok');
    if (this.settings.autoAnalyze) this.analyzeMany(tracks, false, { auto: true });
    return tracks;
  }

  // Listas .m3u / .m3u8 (botón de la barra lateral o arrastrar el archivo): una crate con el nombre del
  // archivo y las pistas que existen; se avisa de las que faltan. #EXTINF rellena artista/título/duración
  // de las pistas nuevas sin etiquetas.
  // parent: crate en la que se crean como subcrates («Importar M3U aquí» o soltar la lista sobre una crate)
  async importM3u(parent = null) {
    let files;
    try { files = await platform.openPlaylist(); } catch (e) { return toast('No se pudo leer la lista: ' + e.message, 'error'); }
    if (files && files.length) return this.importPlaylists(files, parent);
  }
  async importPlaylists(files, parent = null) {
    if (!files || !files.length || !this.library.guard('crate')) return null;
    const L = this.library, status = $('#lib-status'), fresh = [];
    let crate = null, found = 0, missing = 0;
    for (const f of files) {
      let pl;
      try { pl = parseM3u(decodePlaylist(f.data), f.path); } catch (e) { toast(`«${f.name}»: ${e.message}`, 'error'); continue; }
      if (!pl.entries.length) { toast(`«${f.name}» no contiene pistas`, 'warn'); continue; }
      const ids = [];
      if (isDesktop) {
        const infos = [];
        for (let i = 0; i < pl.entries.length; i += 200) {
          if (status) status.textContent = `Lista «${pl.name}»: buscando archivos ${Math.min(i + 200, pl.entries.length)}/${pl.entries.length}…`;
          infos.push(...await platform.infoForPaths(pl.entries.slice(i, i + 200).map(e => e.path)));
        }
        const byP = new Map(infos.map(x => [x.path.toLowerCase(), x]));
        const before = new Set(L.tracks.keys());
        L.addFiles(infos);
        for (const e of pl.entries) {
          const info = byP.get(e.path.toLowerCase());
          const t = info && L.byPath(info.path);
          if (!t) { missing++; continue; }
          if (!before.has(t.id)) {
            const patch = {};
            if (e.title && !info.artist && e.artist) { patch.title = e.title; patch.artist = e.artist; }
            if (e.duration && !t.duration) patch.duration = e.duration;
            if (Object.keys(patch).length) L.update(t.id, patch);
            if (!fresh.includes(t)) fresh.push(t);
          }
          ids.push(t.id);
        }
      } else {
        // navegador: sin acceso a rutas; se buscan por nombre de archivo entre las pistas ya añadidas
        const web = [...L.tracks.values()].filter(t => t.path.startsWith('web:'));
        for (const e of pl.entries) {
          const name = fileName(e.path).toLowerCase();
          const t = web.find(x => x.path.slice(4).toLowerCase().startsWith(name + ':'));
          if (t) ids.push(t.id); else missing++;
        }
      }
      found += ids.length;
      if (!ids.length) continue;
      crate = L.ensureCratePath([pl.name], parent && L.crate(parent) ? parent : null);
      if (crate) L.addToCrate(crate.id, [...new Set(ids)]);
    }
    if (status) status.textContent = '';
    if (crate) { this.libraryUI.expandCrate(crate.id); this.libraryUI.setView('crate:' + crate.id); }
    const msg = `${found} pista(s) importadas${crate ? ` en la crate «${this.libraryUI.crateLabel(crate)}»` : ''}` + (missing ? ` · ${missing} no se encontraron en este equipo` : '');
    toast(msg, missing ? 'warn' : 'ok', missing ? 7000 : 4000);
    if (fresh.length && this.settings.autoAnalyze) this.analyzeMany(fresh, false, { auto: true });
    return { found, missing, crate };
  }

  // Relocalizar archivos perdidos: se busca por nombre (y tamaño si hay empate) en la carpeta elegida y
  // se cambia la ruta conservando el id, así no se pierden cues, beatgrid, valoración ni crates
  async relocateMissing(tracks) {
    const pool = (tracks && tracks.length ? tracks : [...this.library.tracks.values()]).filter(t => t.source === 'local');
    const ex = await platform.existsMany(pool.map(t => t.path));
    if (!ex) return toast('Relocalizar archivos solo está disponible en la app de escritorio', 'warn');
    const lost = pool.filter((t, i) => !ex[i]);
    pool.forEach((t, i) => this.libraryUI.markMissing(t.id, !ex[i]));
    if (!lost.length) return toast('No hay archivos perdidos: todas las pistas están en su sitio', 'ok');
    if (await this.modal('Relocalizar archivos perdidos', el('div', {},
      el('p', {}, `${lost.length} pista(s) no están donde se añadieron.`),
      el('p', { class: 'hint' }, 'Elige la carpeta (o el disco) donde están ahora: se buscarán por nombre de archivo en todas sus subcarpetas y, si hay varios con el mismo nombre, por tamaño. Se conservan cues, beatgrid, valoración, crates e historial.')), ['Cancelar', 'Elegir carpeta…']) !== 1) return;
    const st = $('#lib-status');
    if (st) st.textContent = 'Buscando archivos perdidos…';
    let res;
    try { res = await platform.findFiles([...new Set(lost.map(t => fileName(t.path)))]); }
    catch (e) { if (st) st.textContent = ''; return toast(e.message, 'error'); }
    if (st) st.textContent = '';
    if (!res) return;
    const lostIds = new Set(lost.map(t => t.id));
    const taken = new Set([...this.library.tracks.values()].filter(t => !lostIds.has(t.id) && t.path).map(t => t.path.toLowerCase()));
    const plan = planRelocation(lost, res.files, taken);
    const size = new Map(res.files.map(f => [f.path, f.size]));
    const n = this.library.relocate(plan.moves.map(m => ({ ...m, size: size.get(m.path) })));
    for (const m of plan.moves) { this.libraryUI.markMissing(m.id, false); this.bufferCache.delete(m.id); }
    this.modal('Relocalización terminada', el('div', {},
      el('p', {}, `${n} de ${lost.length} archivo(s) relocalizados en ${res.dir}.`),
      plan.notFound.length ? el('p', { class: 'set-note' }, `${plan.notFound.length} no se encontraron en esa carpeta.`) : null,
      plan.ambiguous.length ? el('p', { class: 'set-note' }, `${plan.ambiguous.length} tienen varios archivos con el mismo nombre y tamaño: relocalízalos eligiendo una carpeta más concreta.`) : null,
      plan.duplicate.length ? el('p', { class: 'set-note' }, `${plan.duplicate.length} ya estaban en la biblioteca con la ruta nueva (se han dejado como estaban).`) : null));
    return { ...plan, n };
  }

  // ------------------------------------------------------------------ efectos
  fxTargetDeck(u) {
    const m = /^deck([0-3])$/.exec(u.target);
    if (m) return this.decks[+m[1]];
    return this.masterDeck();
  }
  rewireFx() {
    // las unidades usadas para Stems FX solo procesan los stems enviados de su deck (fx-routing.js)
    const plan = planFxRouting(this.fxUnits, this.decks || []);
    // dos pasadas: primero desconectar todo, después conectar
    this.engine.channels.forEach(ch => { ch.setInserts([]); ch.setStemInserts([]); });
    this.engine.setMasterInserts([]);
    this.sampler.setInserts([]);
    this.engine.channels.forEach((ch, i) => { ch.setInserts(plan.deck[i]); ch.setStemInserts(plan.stem[i]); });
    this.engine.setMasterInserts(plan.master);
    this.sampler.setInserts(plan.sampler);
    (this.decks || []).forEach((d, i) => d.applyStemSend(plan.sends[i]));
  }
  // Stems FX activado/desactivado en un stem: la unidad pasa a seguir a ese deck y, si no tenía ningún
  // efecto encendido, se enciende la primera ranura para que se oiga algo
  stemFxChanged(deck, k, on) {
    const u = this.fxUnits[deck.stemFxUnit];
    if (on && u) {
      u.target = 'deck' + deck.idx;
      if (!u.anyOn()) u.slots[0].setEnabled(true);
    }
    this.rewireFx();
    this.saveFxSoon(); this.emit('fx');
    const st = ['Voz', 'Batería', 'Bajo', 'Melodía'][k];
    if (on && u) toast(`Stems FX: ${st} (deck ${deck.idx + 1}) → FX ${u.idx + 1} · ${u.slots.filter(x => x.enabled).map(x => x.name).join(' + ')}`);
    else toast(`Stems FX: ${st} (deck ${deck.idx + 1}) sin efecto`);
  }
  fxBeats(u, dir) {
    const i = clamp(BEAT_VALUES.indexOf(u.beats) + dir, 0, BEAT_VALUES.length - 1);
    u.setBeats(BEAT_VALUES[i]);
    this.saveFxSoon();
    this.emit('fx');
  }
  nextEffect(slot) {
    const i = EFFECTS.findIndex(e => e.id === slot.fxId);
    slot.setEffect(EFFECTS[(i + 1) % EFFECTS.length].id);
    this.saveFxSoon();
    this.emit('fx');
    toast(`FX ${slot.unit.idx + 1}.${slot.idx + 1}: ${slot.name}`);
  }

  // ------------------------------------------------------------------ grabación
  async toggleRecord() {
    if (!this.engine.recording) {
      // fran8: en MP3 se codifica mientras se graba, en un Worker (otro hilo: no carga el audio en directo)
      const sr = this.engine.ctx.sampleRate, mp3 = recFormatOf(this.settings) === 'mp3' && mp3Available(sr);
      this.engine.startRecording(mp3 ? new Mp3Stream(sr, recKbpsOf(this.settings)) : null);
      toast(`Grabando la sesión${mp3 ? ` (MP3 ${recKbpsOf(this.settings)} kbps)` : ' (WAV)'}…`, 'ok');
    } else {
      const raw = await this.engine.stopRecording(true);
      this.recTime.textContent = '';
      // nombre de la mezcla (franja de grabación) + fecha y hora LOCALES (rc.14; antes UTC), para no sobrescribir una
      // grabación anterior: «Nexura-set 2026-12-02 18-30.mp3»
      let name = (this.recStrip?.mixName() || 'Nexura-set') + ' ' + recStamp();
      let wav = null;
      if (raw.stream) {
        const t0 = performance.now();
        this.recBusy = true; this.recStrip?.refresh();
        try {
          wav = await raw.stream.finish();
          name += '.mp3';
          this.feedback?.log('INFO', 'grabacion', `MP3 ${raw.stream.kbps} kbps cerrado en ${Math.round(performance.now() - t0)} ms`);
        } catch (e) {
          // el audio en bruto sigue aquí: se guarda en WAV
          this.feedback?.log('WARN', 'grabacion', 'No se pudo guardar en MP3 (' + ((e && e.message) || e) + '): se guarda en WAV');
          toast('No se ha podido guardar en MP3: se guarda en WAV', 'warn', 8000);
          wav = encodeWav(raw.chunks, raw.sr);
        }
        this.recBusy = false;
      } else wav = encodeWav(raw.chunks, raw.sr);
      // rc.10: si no se puede guardar (disco lleno, carpeta sin permiso…) la grabación no se pierde: se avisa siempre
      // (también en directo) y se ofrece guardarla en otra carpeta
      let file, fallback;
      try { ({ file, fallback } = await platform.saveRecording(wav, name, this.settings.recDir || '')); }
      catch (e) {
        this.pendingRec = { wav, name };
        this.feedback.log('ERROR', 'grabacion', 'No se pudo guardar la grabación: ' + ((e && e.message) || e));
        toast(`No se pudo guardar la grabación${/ENOSPC|space|espacio/i.test(String(e && e.message)) ? ': el disco está lleno' : ''}. No cierres la app: elige otra carpeta para guardarla`, 'error', 20000,
          { label: 'Guardar en otra carpeta…', fn: () => this.retryRecSave() }, { kind: 'critical' });
        this.updateStatus(); this.recStrip?.refresh();
        return;
      }
      if (fallback) {
        toast(`La carpeta de grabación elegida ${fallback === 'missing' ? 'ya no existe' : 'no admite escritura'}: la grabación se ha guardado en la de siempre (${file}). Cámbiala con «Cambiar…».`, 'warn', 12000,
          { label: 'Cambiar…', fn: () => this.chooseRecDir() });
        this.recDirProblem = fallback;
      } else toast('Grabación guardada: ' + file, 'ok', 7000);
      this.lastRecording = file;
      // en plena sesión no se abre el explorador encima (se puede abrir luego con «Abrir carpeta»)
      if (isDesktop && !this.live?.active) platform.showItem(file);
    }
    this.updateStatus();
    this.recStrip?.refresh();
  }
  // Grabación que no se pudo guardar: otra carpeta y otra vez
  async retryRecSave() {
    const p = this.pendingRec;
    if (!p) return;
    await this.chooseRecDir();
    try {
      const { file } = await platform.saveRecording(p.wav, p.name, this.settings.recDir || '');
      this.pendingRec = null; this.lastRecording = file;
      toast('Grabación guardada: ' + file, 'ok', 7000, null, { kind: 'critical' });
    } catch (e) {
      toast('Tampoco se ha podido guardar ahí. Prueba con otra carpeta u otro disco', 'error', 20000, { label: 'Guardar en otra carpeta…', fn: () => this.retryRecSave() }, { kind: 'critical' });
    }
  }
  // Carpeta de grabación: la elegida (settings.recDir) o la de siempre (Música › Nexura DJ Studio › Grabaciones)
  recFolder() { return this.settings.recDir || this.info.recordings || ''; }
  async chooseRecDir() {
    if (!platform.recDir.available) return toast('Cambiar la carpeta de grabación solo está disponible en la app de escritorio', 'warn');
    const p = await platform.recDir.pick(this.recFolder());
    if (!p) return;
    const ck = await platform.recDir.check(p);
    if (!ck.ok) return toast(ck.reason === 'missing' ? 'Esa carpeta no existe' : 'No se puede escribir en esa carpeta: elige otra', 'warn', 6000);
    this.recDirProblem = '';
    this.setSetting('recDir', p);
    this.feedback.log('INFO', 'grabacion', 'Carpeta de grabación cambiada (carpeta elegida por el usuario)');
    toast('Las grabaciones se guardarán en ' + p, 'ok', 5000);
  }
  resetRecDir() {
    this.recDirProblem = '';
    this.setSetting('recDir', '');
    toast('Las grabaciones se guardarán en la carpeta de siempre', 'ok');
  }
  // Al arrancar y al abrir la franja o los Ajustes: si la carpeta elegida ya no sirve, se avisa (y se graba en la
  // de siempre hasta que se cambie)
  async checkRecDir() {
    const d = this.settings.recDir;
    if (!d || !platform.recDir.available) { this.recDirProblem = ''; return true; }
    const ck = await platform.recDir.check(d);
    this.recDirProblem = ck.ok ? '' : ck.reason;
    return ck.ok;
  }

  // ------------------------------------------------------------------ IA
  // Cues automáticos tras analizar: se recalculan los automáticos (los del usuario no se tocan nunca). Una pista
  // preparada a mano (solo cues del usuario) se deja como está, sin añadirle automáticos.
  async applyAutoCues(t) {
    if (!this.settings.aiAutoCues || !t) return;
    const cues = (t.cues || []).filter(Boolean);
    if (cues.length && !cues.some(c => c.auto)) return;
    try {
      const wave = await this.analyzer.getWave(t.id).catch(() => null);
      this.ai.autoCues(t, { wave });
      this.decks.forEach(d => { if (d.track === t) d.emit('cues'); });
    } catch (e) { console.warn('cues automáticos', t.path, e); }
  }
  async aiAutoCues(tracks) {
    const list = tracks.filter(t => t.source === 'local');
    if (!list.length) return toast('Los cues automáticos necesitan archivos locales (no YouTube)', 'warn');
    let total = 0, n = 0;
    const status = $('#lib-status');
    for (const t of list) {
      if (!t.sections) {
        status.textContent = `IA: analizando estructura ${++n}/${list.length}: ${t.title}`;
        try { this.library.update(t.id, await this.analyzeOne(t)); } catch (e) { console.warn('IA cues', t.path, e); continue; }
      }
      // acción manual: recalcula los automáticos (también en pistas con cues del usuario, que se respetan)
      const wave = await this.analyzer.getWave(t.id).catch(() => null);
      total += this.ai.autoCues(t, { wave });
      this.decks.forEach(d => { if (d.track === t) d.emit('cues'); });
    }
    status.textContent = '';
    toast(total ? `IA: ${total} cues automáticos (1 Beat, 2 Subidón, 3 Principal y 4 Salida; tus cues no se tocan)` : 'IA: no se detectaron partes claras o no había pads libres', total ? 'ok' : 'info');
  }
  async aiBuildSet(start) {
    if (!start) return;
    const count = el('input', { type: 'number', min: 3, max: 60, value: 15, class: 'num-in' });
    const curve = el('select', {}, ...Object.entries({ up: 'Subir energía (warm-up → pico)', wave: 'Ola (subir y bajar al final)', keep: 'Mantener energía', down: 'Bajar energía (cierre)' }).map(([k, v]) => el('option', { value: k }, v)));
    const scope = el('select', {}, el('option', { value: 'local' }, 'Solo archivos locales'), el('option', { value: 'all' }, 'Locales y YouTube'));
    const body = el('div', { class: 'form' },
      el('p', {}, `Empieza con «${start.title}». La IA encadena pistas compatibles por tonalidad, BPM y energía.`),
      el('label', { class: 'frm' }, el('span', {}, 'Número de pistas'), count),
      el('label', { class: 'frm' }, el('span', {}, 'Curva de energía'), curve),
      el('label', { class: 'frm' }, el('span', {}, 'Pistas a usar'), scope));
    if (await this.modal('Crear set con IA', body, ['Cancelar', 'Crear set']) !== 1) return;
    const pool = this.ai.candidates().filter(t => scope.value === 'all' || t.source === 'local');
    const set = this.ai.buildSet(start, clamp(parseInt(count.value, 10) || 15, 3, 60), curve.value, pool);
    if (set.length < 2) return toast('No hay suficientes pistas analizadas y compatibles para crear el set', 'warn');
    const crate = this.library.createCrate(`Set IA · ${start.title}`.slice(0, 60));
    if (!crate) return;
    this.library.addToCrate(crate.id, set.map(t => t.id));
    this.showInSetOrder('crate:' + crate.id);
    this.libraryUI.setView('crate:' + crate.id);
    toast(`Set creado: ${set.length} pistas en la crate «${crate.name}»`, 'ok');
  }

  // Los sets de la IA tienen orden: quitar el orden por columna para verlos tal cual
  // (fran6: el orden es de cada fuente; `view` = la vista que se va a abrir)
  showInSetOrder(view) {
    const all = { ...(this.settings.libSortBy || {}) };
    all[view] = { field: null, dir: 1 };
    this.libraryUI.viewState.delete(view);
    this.setSetting('libSortBy', all);
  }

  // Pedir un set por texto (Ollama local o intérprete de reglas)
  async aiPromptDialog() {
    const ta = el('textarea', { class: 'ai-prompt', rows: 3, placeholder: 'Ej.: hazme 1 hora de house a 122-126 BPM subiendo la energía' });
    const ex = ['1 hora de house 122-126 subiendo', '20 temas tranquilos para una cena', '45 minutos cañeros a 128 BPM', 'set de 2 horas que suba y baje al final'];
    const chips = el('div', { class: 'ai-chips' }, ...ex.map(t => btn(t, { cls: 'micro', onClick: () => { ta.value = t; ta.focus(); } })));
    const toPrepare = el('input', { type: 'checkbox', class: 'switch' }); toPrepare.checked = true;
    const yt = el('input', { type: 'checkbox', class: 'switch' });
    const engine = this.settings.ollamaModel ? `Ollama · ${this.settings.ollamaModel}` : 'intérprete de reglas (configura Ollama en Ajustes → IA)';
    const body = el('div', { class: 'form' },
      el('p', {}, 'Describe el set que quieres. La IA filtra tu biblioteca por estilo, BPM y energía y encadena pistas que mezclan bien.'),
      ta, chips,
      el('label', { class: 'frm' }, el('span', {}, 'Enviar a Prepare (para el Automix)'), toPrepare),
      el('label', { class: 'frm' }, el('span', {}, 'Incluir vídeos de YouTube'), yt),
      el('small', {}, 'Motor: ' + engine));
    setTimeout(() => ta.focus(), 50);
    if (await this.modal('✨ Pedir un set a la IA', body, ['Cancelar', 'Crear set']) !== 1) return;
    const text = ta.value.trim();
    if (!text) return;
    const tracks = [...this.library.tracks.values()];
    const genres = [...new Set(tracks.map(t => (t.genre || '').trim()).filter(Boolean))];
    const st = $('#lib-status'); st.textContent = '✨ La IA está preparando el set…';
    let req;
    try { req = await parseRequest(text, { genres, url: this.settings.ollamaUrl, model: this.settings.ollamaModel }); }
    finally { st.textContent = ''; }
    const plan = planSet(this.ai, tracks, req, { includeYT: yt.checked });
    if (plan.set.length < 2) {
      return toast(`No encuentro suficientes pistas analizadas para «${text}» (${plan.pool.length} encajan con los filtros). Prueba a ampliar BPM o estilo, o analiza más música.`, 'warn', 7000);
    }
    const crate = this.library.createCrate(('Set IA · ' + text).slice(0, 60));
    if (!crate) { if (toPrepare.checked) { this.library.addToPrepare(plan.set.map(t => t.id)); this.libraryUI.setView('prepare'); toast(`Set de ${plan.set.length} pistas enviado a Prepare (la biblioteca está protegida: no se crea la crate)`, 'ok', 6000); } return; }
    this.library.addToCrate(crate.id, plan.set.map(t => t.id));
    if (toPrepare.checked) this.library.addToPrepare(plan.set.map(t => t.id));
    this.showInSetOrder('crate:' + crate.id);
    this.libraryUI.setView('crate:' + crate.id);
    const mins = Math.round(plan.set.reduce((s, t) => s + (t.duration || 300) * 0.7, 0) / 60);
    const f = [req.minBpm != null ? `${req.minBpm}-${req.maxBpm} BPM` : '', req.genres?.length ? req.genres.join(', ') : '', { up: 'subiendo', wave: 'en ola', keep: 'estable', down: 'bajando' }[plan.curve]].filter(Boolean).join(' · ');
    toast(`Set creado: ${plan.set.length} pistas (~${mins} min) · ${f} · ${req.engine}`, 'ok', 7000);
  }

  // rc.15 · «Guardar tracklist» de una sesión del Historial: texto simple (por defecto, para pegar en redes) o CSV
  async saveTracklist(id) {
    const s = this.library.history.find(h => h.id === id);
    if (!s || !s.entries.length) { toast('Esa sesión no tiene temas', 'warn'); return; }
    const opt = (v, label, hint) => el('label', { class: 'tl-opt' },
      el('input', { type: 'radio', name: 'tl-format', value: v, checked: v === 'txt' }), el('span', {}, el('b', {}, label), el('small', {}, hint)));
    const n = s.entries.length;
    const body = el('div', { class: 'form tl-form' },
      el('p', { class: 'hint' }, `${n === 1 ? '1 tema' : n + ' temas'} · sesión del ${new Date(s.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}`),
      opt('txt', 'Texto simple (.txt)', 'Una línea por tema con la hora y «Artista – Título». Listo para pegar en redes'),
      opt('csv', 'CSV (hoja de cálculo)', 'Hora, deck, artista, título, BPM y tonalidad'));
    if (await this.modal('Guardar tracklist', body, ['Cancelar', 'Guardar']) !== 1) return;
    const csv = body.querySelector('input[value="csv"]').checked;
    const text = csv ? '﻿' + this.library.historyCsv(id) : tracklistText(s, this.library.tracks);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: csv ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8' }));
    a.download = tracklistFileName(s, csv ? 'csv' : 'txt');
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  async samplerLoadDialog(i) {
    const p = await platform.openSample();
    if (p) { await this.sampler.loadSlot(i, p); this.saveSamplerSoon(); }
  }

  // ------------------------------------------------------------------ YouTube
  async ytImportDialog() {
    const input = await this.prompt('Importar lista de YouTube', '', 'Pega la URL de una lista de reproducción (con «list=») o de un vídeo');
    if (input) this.ytImport(input);
  }
  async ytImport(input) {
    const status = $('#lib-status');
    status.textContent = 'Leyendo la lista de YouTube…';
    try {
      const { playlist, items, warning } = await this.youtube.importPlaylist(input, (n) => { status.textContent = `Importando de YouTube… ${n}`; });
      if (warning) toast('No se pudo leer la lista completa (' + warning + '). Se ha importado solo el vídeo.', 'warn', 7000);
      const ids = this.library.addYouTubeItems(items, playlist);
      const pl = playlist && this.library.ytPlaylists.find(p => p.playlistId === playlist.playlistId);
      this.libraryUI.setView(pl ? 'yt:' + pl.id : 'yt-all');
      toast(`${ids.length} vídeos importados de YouTube`, 'ok');
    } catch (e) { toast(e.message, 'error', 7000); }
    status.textContent = '';
  }
  async ytMyPlaylists() {
    try {
      const lists = await this.youtube.myPlaylists();
      if (!lists.length) return toast('Tu cuenta no tiene listas de reproducción', 'info');
      const box = el('div', { class: 'yt-lists' });
      let pick = null;
      const done = this.modal('Mis listas de YouTube', box, ['Cerrar']);
      for (const l of lists) {
        const row = el('div', { class: 'yt-list-row' }, l.thumb ? el('img', { src: l.thumb }) : el('span'), el('div', {}, el('b', {}, l.title), el('small', {}, `${l.count} vídeos`)),
          btn('Importar', { cls: 'small', onClick: () => { pick = l; this.closeModal(); } }));
        box.appendChild(row);
      }
      await done;
      if (pick) this.ytImport(pick.playlistId);
    } catch (e) { toast(e.message, 'error', 7000); }
  }
  async ytSearchDialog() {
    const { MSG, GUIDE } = await platform.yt.texts();
    const guide = { label: 'Ver la guía', fn: () => platform.openExternal(GUIDE) };
    if (!(await this.youtube.canSearch())) {
      toast(MSG.none, 'warn', 10000, guide);
      return this.settingsUI.open('youtube');
    }
    const q = await this.prompt('Buscar en YouTube', '', 'Artista, canción…');
    if (!q) return;
    try {
      const items = await this.youtube.search(q);
      if (!items.length) return toast('YouTube no ha encontrado ningún vídeo para «' + q + '»', 'warn', 5000);
      const ids = this.library.addYouTubeItems(items, null);
      this.libraryUI.setView('yt-all');
      this.libraryUI.searchIn.value = '';
      this.libraryUI.search = '';
      this.libraryUI.refresh();
      toast(`${ids.length} resultados añadidos a YouTube`, 'ok');
    } catch (e) {
      // límite diario del servicio gratuito: aviso (no es un fallo) con acceso directo a Ajustes → YouTube
      if (e.code === 'limit') toast(e.message, 'warn', 12000, { label: 'Poner mi clave', fn: () => this.settingsUI.open('youtube') });
      else if (e.code === 'none') toast(e.message, 'warn', 10000, guide);
      else toast(e.message, 'error', 8000);
    }
  }

  // ------------------------------------------------------------------ Spotify (solo metadatos)
  // «+ Spotify»: pegar un enlace, leer la lista y convertirla en crate (spotify-ui.js)
  spotifyImportDialog(input = '') {
    if (!platform.spotify.available) return toast('La importación de listas de Spotify solo está disponible en la app de escritorio', 'warn', 6000);
    this.spotifyUI.open({ input });
  }
  // Crates importadas de Spotify: revisar la importación guardada o volver a leer la lista
  spotifyCrate(crateId, refetch) {
    if (refetch && !platform.spotify.available) return toast('Actualizar desde Spotify solo está disponible en la app de escritorio', 'warn');
    this.spotifyUI.open({ crateId, refetch });
  }

  // ------------------------------------------------------------------ diálogos
  modal(title, body, buttons = ['Aceptar']) {
    this.closeModal();
    return new Promise((resolve) => {
      const close = (v) => { ov.remove(); this._modal = null; document.removeEventListener('keydown', key, true); resolve(v); };
      const key = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); close(-1); }
        if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && buttons.length > 1) { e.stopPropagation(); close(buttons.length - 1); }
      };
      const ov = el('div', { class: 'modal-ov' },
        el('div', { class: 'modal' },
          el('div', { class: 'modal-head' }, el('h2', {}, title), btn('✕', { cls: 'micro', onClick: () => close(-1) })),
          el('div', { class: 'modal-body' }, body),
          el('div', { class: 'modal-foot' }, ...buttons.map((b, i) => btn(b, { cls: i === buttons.length - 1 && buttons.length > 1 ? 'primary' : '', onClick: () => close(i) })))));
      ov.addEventListener('pointerdown', (e) => { if (e.target === ov) close(-1); });
      document.body.appendChild(ov);
      document.addEventListener('keydown', key, true);
      this._modal = { close };
      const f = ov.querySelector('input,select,textarea');
      if (f) setTimeout(() => f.focus(), 30);
    });
  }
  closeModal() { if (this._modal) this._modal.close(-1); }
  async prompt(title, value = '', hint = '') {
    const inp = el('input', { value, class: 'wide' });
    const ok = await this.modal(title, el('div', { class: 'form' }, hint ? el('p', { class: 'hint' }, hint) : null, inp), ['Cancelar', 'Aceptar']);
    return ok === 1 ? inp.value.trim() : null;
  }
  async confirm(msg) { return (await this.modal('Confirmar', el('p', {}, msg), ['Cancelar', 'Aceptar'])) === 1; }

  contextMenu(e, items) {
    this.closeMenus();
    const build = (list) => el('div', { class: 'ctx' }, ...list.map(it => {
      const row = el('div', { class: 'ctx-item' + (it.danger ? ' danger' : '') + (it.sub ? ' has-sub' : '') + (it.disabled ? ' disabled' : '') },
        it.color ? el('span', { class: 'swatch', style: { background: it.color } }) : null, it.label || '',
        it.key ? el('span', { class: 'ctx-key' }, it.key) : null);
      if (it.sub) row.appendChild(build(it.sub));
      else if (!it.disabled) row.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); this.closeMenus(); it.fn && it.fn(); });
      row.addEventListener('pointerdown', (ev) => ev.stopPropagation());
      return row;
    }));
    const m = build(items);
    m.classList.add('root');
    document.body.appendChild(m);
    const r = m.getBoundingClientRect();
    m.style.left = Math.min(e.clientX, innerWidth - r.width - 8) + 'px';
    m.style.top = Math.min(e.clientY, innerHeight - r.height - 8) + 'px';
    this._menu = m;
  }
  closeMenus() { if (this._menu) { this._menu.remove(); this._menu = null; } }

  // ------------------------------------------------------------------ pantalla completa
  // Botón ⛶ junto a los ajustes (para quien no sabe que F11 existe). Escritorio: la ventana (win.setFullScreen por
  // IPC); navegador: requestFullscreen. Se sincroniza con F11 (el proceso principal avisa) y con Esc.
  initFullscreen() {
    const NS = 'http://www.w3.org/2000/svg';
    this.fsBtn = btn('', { cls: 'small icon fs-btn', onClick: () => this.setFullscreen(!this.fullscreenOn) });
    this.fsIcon = document.createElementNS(NS, 'svg');
    for (const [k, v] of Object.entries({ width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) this.fsIcon.setAttribute(k, v);
    this.fsIcon.appendChild(document.createElementNS(NS, 'path'));
    this.fsBtn.appendChild(this.fsIcon);
    this.fullscreenOn = false;
    this.refreshFullscreen();
    platform.fullscreen.onChange((v) => { this.fullscreenOn = v; this.refreshFullscreen(); });
    platform.fullscreen.get().then((v) => { this.fullscreenOn = !!v; this.refreshFullscreen(); }).catch(() => {});
  }
  async setFullscreen(on) {
    try { this.fullscreenOn = !!(await platform.fullscreen.set(!!on)); } catch (_) { /* no se puede */ }
    this.refreshFullscreen();
  }
  refreshFullscreen() {
    const on = !!this.fullscreenOn, b = this.fsBtn;
    if (!b) return;
    // entrar: esquinas hacia fuera · salir: esquinas hacia dentro
    this.fsIcon.firstChild.setAttribute('d', on ? 'M9 4v5H4 M20 9h-5V4 M15 20v-5h5 M4 15h5v5' : 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5');
    const t = on ? 'Salir de pantalla completa (F11 o Esc)' : 'Pantalla completa (F11)';
    b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('on', on);
    document.body.classList.toggle('is-fullscreen', on);
  }

  // ------------------------------------------------------------------ teclado
  bindKeyboard() {
    const held = new Set();
    const A = 'Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8'.split(' ');
    const B = 'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI'.split(' ');
    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || this._modal || this.welcome?.isOpen || this.cleanupUI?.isOpen) return;
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyF') { e.preventDefault(); this.libraryUI.searchIn.focus(); return; }
      // Supr = quitar de la vista (crate, Prepare) o de la biblioteca, con el foco en la tabla;
      // Ctrl+Supr = eliminar de la biblioteca al instante (sin confirmar), con pistas seleccionadas y el foco
      // en cualquier parte de la biblioteca (los campos de texto y los diálogos ya han salido arriba)
      const hard = e.ctrlKey || e.metaKey;
      // con el foco en una lista de YouTube de la barra lateral (o en «todos los vídeos»), Supr / Ctrl+Supr
      // la borra (con confirmación) en lugar de actuar sobre las pistas seleccionadas
      if (e.key === 'Delete' && !e.altKey && !e.shiftKey && this.libraryUI.sideDeleteTarget()) {
        e.preventDefault();
        if (!e.repeat) { this.closeMenus(); this.libraryUI.sideDeleteKey(); }
        return;
      }
      if (e.key === 'Delete' && !e.altKey && !e.shiftKey && (hard ? this.libraryUI.hardDeleteReady() : this.libraryUI.tableFocused())) {
        e.preventDefault();
        if (!e.repeat) { this.closeMenus(); this.libraryUI.deleteKey(hard); }
        return;
      }
      // Ctrl+Z = deshacer lo último que se ha quitado con Supr / Ctrl+Supr
      // (fran6) …o el último cambio de un cue (mover, renombrar, color, borrar), si es más reciente
      if (hard && e.code === 'KeyZ' && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        if (!e.repeat) {
          const lu = (this.libraryUI.undoStack || []).filter(u => !u.done && Date.now() - u.at < 120000).pop();
          const cd = this.decks.reduce((b, d) => (d.lastCueUndoAt && d.lastCueUndoAt() > (b ? b.lastCueUndoAt() : 0) ? d : b), null);
          if (cd && (!lu || cd.lastCueUndoAt() > lu.at)) cd.undoCue(); else this.libraryUI.undoLast();
        }
        return;
      }
      // Ctrl+→ = Autoplay: siguiente pista
      if ((e.ctrlKey || e.metaKey) && e.code === 'ArrowRight' && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        if (!e.repeat) this.autoplay.skip();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (held.has(e.code)) { e.preventDefault(); return; }
      held.add(e.code);
      const [d0, d1] = this.decks;
      const ia = A.indexOf(e.code), ib = B.indexOf(e.code);
      if (ia >= 0) { e.preventDefault(); d0.padDown(ia, e.shiftKey); return; }
      if (ib >= 0) { e.preventDefault(); d1.padDown(ib, e.shiftKey); return; }
      switch (e.code) {
        case 'KeyZ': d0.cueDown(); break;
        case 'KeyX': d0.togglePlay(); break;
        case 'KeyC': d0.toggleSync(); break;
        case 'KeyV': d0.autoLoop(); break;
        case 'KeyA': d0.bendDown(-1); break;
        case 'KeyS': d0.bendDown(1); break;
        case 'KeyN': d1.cueDown(); break;
        case 'KeyM': d1.togglePlay(); break;
        case 'Comma': d1.toggleSync(); break;
        case 'Period': d1.autoLoop(); break;
        case 'KeyK': d1.bendDown(-1); break;
        case 'KeyL': d1.bendDown(1); break;
        case 'ArrowUp': this.libraryUI.move(-1, false); break;
        case 'ArrowDown': this.libraryUI.move(1, false); break;
        case 'PageUp': this.libraryUI.move(-15, false); break;
        case 'PageDown': this.libraryUI.move(15, false); break;
        case 'ArrowLeft': if (e.shiftKey) this.loadSelected(this.layers[0]); else if (!this.libraryUI.sideKey(-1, false)) this.libraryUI.toggleFocus('side'); break;
        case 'ArrowRight': if (e.shiftKey) this.loadSelected(this.layers[1]); else if (!this.libraryUI.sideKey(1, false)) this.libraryUI.toggleFocus('table'); break;
        case 'Tab': this.libraryUI.toggleFocus(); break;
        case 'F9': this.toggleRecord(); break;
        case 'F6': this.engine.setSplit(!this.engine.split); break;
        case 'F8': this.toggleLaptopMode(); break;
        case 'F10': this.toggleScreenView(); break;
        // Esc: cierra el menú abierto o, si no hay, sale de la pantalla completa (los diálogos ya salen arriba)
        case 'Escape':
          if (this._menu) this.closeMenus();
          else if (this.fullscreenOn) this.setFullscreen(false);
          else { held.delete(e.code); return; }
          break;
        case 'F7': if (e.shiftKey) this.autoplay.toggle(); else this.automix.toggle(); break;
        // zoom de la forma de onda (en todos los decks o en el del último deck tocado, según Ajustes): + / − de la
        // fila principal en cualquier distribución o del teclado numérico; solo si la tecla no tiene ya otro atajo
        default: {
          const z = waveZoomKey(e);
          if (z) { this.zoomWaves(z > 0 ? 1 / 1.25 : 1.25); break; }
          held.delete(e.code); return;
        }
      }
      e.preventDefault();
    });
    document.addEventListener('keyup', (e) => {
      held.delete(e.code);
      const [d0, d1] = this.decks;
      const ia = A.indexOf(e.code), ib = B.indexOf(e.code);
      if (ia >= 0) return d0.padUp(ia);
      if (ib >= 0) return d1.padUp(ib);
      switch (e.code) {
        case 'KeyZ': d0.cueUp(); break;
        case 'KeyN': d1.cueUp(); break;
        case 'KeyA': case 'KeyS': d0.bendUp(); break;
        case 'KeyK': case 'KeyL': d1.bendUp(); break;
      }
    });
    window.addEventListener('blur', () => held.clear());
  }
}

const app = new App();
window.nexuraApp = app;
app.start().catch((e) => {
  console.error(e);
  document.body.appendChild(el('div', { class: 'fatal' }, el('h2', {}, 'No se pudo iniciar Nexura DJ Studio'), el('pre', {}, String(e && e.stack || e))));
});

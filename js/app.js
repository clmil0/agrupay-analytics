// Vista del panel: estado, sesión de Google (Supabase Auth) y dibujo en el DOM.
// Todo lo que llega de las vistas pasa por esc(): los eventos los manda
// cualquiera con la llave publicable, así que no se confía en ningún texto.

// Sin tildes y en minúsculas, para buscar «ines» y encontrar «Inés».
const fold = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Íconos de trazo en 24 × 24.
const IC = {
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  alert: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
  star: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  tag: 'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01',
  store: 'M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6',
  layers: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  chart: 'M12 20V10M18 20V4M6 20v-4',
  arrow: 'M7 17L17 7M7 7h10v10',
  close: 'M18 6L6 18M6 6l12 12',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  left: 'M15 18l-6-6 6-6',
  right: 'M9 18l6-6-6-6',
  check: 'M20 6L9 17l-5-5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  trend: 'M23 6l-9.5 9.5-5-5L1 18M17 6h6v6',
  activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  repeat: 'M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3',
  zap: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42',
  moon: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z',
  monitor: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 21h8M12 17v4',
  link: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
  down: 'M6 9l6 6 6-6',
  bell: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',
  undo: 'M3 7v6h6M3.51 13a9 9 0 1 0 2.13-9.36L3 7',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
};
const svg = (k, s) => `<svg width="${s || 18}" height="${s || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k]}"></path></svg>`;
// Ícono de cada KPI según su etiqueta.
const kIcon = (l) =>
  /crash|cuelg|error|fallid|revoc|sin monto|sin reconocer|deshecho|sin usar/i.test(l) ? 'alert'
  : /instal/i.test(l) ? 'download'
  : /arranque|latencia|minut|tiempo/i.test(l) ? 'clock'
  : /correo|gmail/i.test(l) ? 'mail'
  : /\bpro\b|paywall|prueba/i.test(l) ? 'star'
  : /regla|clasific|sugerenc|pendiente/i.test(l) ? 'tag'
  : /comercio|pagos/i.test(l) ? 'store'
  : /versi/i.test(l) ? 'layers'
  : /retenci|onboarding|conversi|precisi|confirm|respond|puntaje|cuotas|hipótesis|14 días/i.test(l) ? 'target'
  : /dau|wau|mau|activos|persona|sesion|visita|tester/i.test(l) ? 'users'
  : 'chart';

class App {
  constructor(root) {
    // Tres zonas fijas: la página se rehace en cada dibujo; el buscador y los diálogos, no,
    // para no perder lo escrito en un formulario cuando llegan datos nuevos.
    this.root = root;
    root.innerHTML = '<div data-page></div><div data-over></div><div data-dlg></div>';
    [this.page, this.over, this.dlg] = root.children;
    let ui = {};
    try { ui = JSON.parse(localStorage.getItem(LS_UI) || '{}'); } catch (e) {}
    const q = new URLSearchParams(location.search);
    this.forceDemo = q.has('demo');
    this.captureHash();
    // La dirección manda sobre lo guardado: así un enlace abre la misma vista en otro equipo.
    const day = (k) => (realDay(q.get(k)) ? q.get(k) : null);
    if (SECTIONS.some((s) => s.id === q.get('s')) || q.get('s') === 'mas') ui.section = q.get('s'); // ?s=sistema lo usan los correos de alerta
    if (['1', '7', '30', '90'].includes(q.get('r'))) ui.range = +q.get('r');
    else if (day('from') && day('to')) Object.assign(ui, { range: 'custom', from: day('from'), to: day('to') });
    if (LBL.aud[q.get('aud')]) Object.assign(ui, { aud: q.get('aud'), pick: [] });
    if (LBL.by[q.get('by')]) ui.by = q.get('by');
    if (q.get('g')) ui.cohort = q.get('g').slice(0, 60);
    // Un rango exacto que ya salió de los 90 días cargados mostraría un solo día: se vuelve a 30.
    if (ui.range === 'custom' && !(realDay(ui.from) && realDay(ui.to) && ui.to >= addD(limaToday(), -89))) Object.assign(ui, { range: 30, from: null, to: null });
    this.state = { section: SECTIONS.some((s) => s.id === ui.section) || ui.section === 'mas' ? ui.section : 'resumen', range: ui.range || 30, from: ui.from || null, to: ui.to || null, aud: LBL.aud[ui.aud] ? ui.aud : 'all', pick: Array.isArray(ui.pick) ? ui.pick.filter((x) => typeof x === 'string').slice(0, 200) : [], by: LBL.by[ui.by] ? ui.by : 'persona', calMonth: null, calDay: null, calKinds: Array.isArray(ui.calKinds) ? ui.calKinds : [], calAuto: ui.calAuto !== false, sideMini: typeof ui.sideMini === 'boolean' ? ui.sideMini : null, cohort: ui.cohort || '', wide: window.innerWidth >= 900, mode: !this.forceDemo && this.session() ? 'loading' : 'demo', data: null, email: null, notice: this.hashNotice || null, updatedAt: null, demoChosen: !!ui.demo };
    this.cards = new Map();
    this.sheet = false;    // hoja de cuenta (celular)
    this.fsheet = false;   // hoja de filtros (celular)
    this.pop = null;       // fechas: el borrador { from, to } mientras está abierto
    this.detail = null;
    this.tb = null;        // tabla del detalle: búsqueda y orden
    this.editing = null;
    this.picking = null;
    this.secMenu = false;
    this.msEdit = null;
    this.guide = null;
    this.secKey = null;
    this.dataKey = null;
    this.ys = new Map();   // hasta dónde se había bajado en cada sección
    this.ghosts = 0;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.addEventListener('popstate', (e) => this.onPop(e));
    window.addEventListener('resize', () => { const w = window.innerWidth >= 900; if (w !== this.state.wide || (w && this.sideMini() !== this._mini)) this.setState({ wide: w }); });
    window.addEventListener('scroll', () => this.onScroll(), { passive: true });
    window.addEventListener('themechange', () => this.paintTheme());
    // Al volver a la pestaña después de un rato, los datos se ponen al día solos.
    document.addEventListener('visibilitychange', () => { const S = this.state; if (!document.hidden && S.mode === 'live' && !S.syncing && !this.overlay() && Date.now() - (this.loadedAt || 0) > 10 * 60e3) this.load(); });
    document.addEventListener('keydown', (e) => this.onKey(e));
    root.addEventListener('change', (e) => this.onChange(e));
    root.addEventListener('input', (e) => this.onInput(e));
    root.addEventListener('click', (e) => this.onClick(e));
    root.addEventListener('mouseover', (e) => this.onHover(e));
    root.addEventListener('mousemove', (e) => this.onMove(e));
    root.addEventListener('mouseout', (e) => this.onLeave(e));
    root.addEventListener('focusin', (e) => { const p = e.target.closest('[data-plot],[data-area]'); if (p && p === e.target && p.matches(':focus-visible')) this.pointAt(p, +p.getAttribute('aria-valuenow')); });
    root.addEventListener('focusout', (e) => { const p = e.target.closest('[data-plot],[data-area]'); if (p) this.clearPoint(p); });
    root.addEventListener('pointerdown', (e) => this.onPointer(e, 'down'));
    root.addEventListener('pointermove', (e) => this.onPointer(e, 'move'));
    root.addEventListener('pointerup', () => { this.drag = null; });
    root.addEventListener('pointercancel', () => { this.drag = null; });
    this.saveUI();
    this.syncURL();
    this.render();
    this.load();
  }

  setState(p) { Object.assign(this.state, p); this.render(); }
  // Cambia filtros: dibuja, guarda, actualiza la dirección y vuelve a leer si cambió la audiencia.
  filter(p, undoText) {
    const S = this.state, prev = { range: S.range, from: S.from, to: S.to, aud: S.aud, pick: S.pick, cohort: S.cohort, by: S.by };
    const who = 'aud' in p || 'pick' in p;
    this.pop = null;
    this.setState(p);
    this.saveUI();
    this.syncURL();
    if (who && S.mode !== 'demo') this.load();
    if (undoText) UI.toast(undoText, { undo: () => this.filter(prev) });
  }
  // La vista en la dirección, para compartirla o recargarla. Las personas elegidas no van: son datos personales.
  syncURL(push) {
    const S = this.state, q = new URLSearchParams(location.search), set = (k, v) => (v ? q.set(k, v) : q.delete(k));
    const cu = S.range === 'custom';
    set('s', S.section); set('r', !cu && +S.range !== 30 ? S.range : ''); set('from', cu ? S.from : ''); set('to', cu ? S.to : '');
    set('aud', S.aud !== 'all' && !S.pick.length ? S.aud : ''); set('g', S.cohort); set('by', S.by !== 'persona' ? S.by : '');
    const url = location.pathname + '?' + q.toString().replace(/=(?=&|$)/g, '');
    try { history[push ? 'pushState' : 'replaceState']({ s: S.section }, '', url); } catch (e) {}
  }
  // Atrás: cierra lo que esté abierto encima; si no hay nada, vuelve a la sección anterior.
  onPop(e) {
    // En la computadora lo abierto encima no agregó un paso: se cierra y se repone la dirección.
    if (this.overlay()) { this.closeTop(true); if (this.state.wide) this.syncURL(true); return; }
    const id = (e.state && e.state.s) || new URLSearchParams(location.search).get('s') || 'resumen';
    if (id === this.state.section) { if (this.ghosts > 0) { this.ghosts--; history.back(); } return; }
    this.ys.set(this.state.section, window.scrollY);
    this.setState({ section: SECTIONS.some((s) => s.id === id) || id === 'mas' ? id : 'resumen' });
    this.saveUI();
    this.syncURL();
    window.scrollTo(0, this.ys.get(id) || 0);
  }
  // Qué hay abierto encima de la página, de arriba hacia abajo.
  overlay() { return this.secMenu ? 'menu' : this.guide ? 'guide' : this.msEdit ? 'ms' : this.picking ? 'pick' : this.editing ? 'tester' : this.detail ? 'detail' : this.fsheet ? 'filters' : this.sheet ? 'account' : null; }
  // En el celular, lo que se abre encima cuenta como un paso del historial.
  track(fromPop) {
    const open = !!this.overlay();
    if (open === !!this._ov) return;
    this._ov = open;
    if (this.state.wide) return;
    if (open) { try { history.pushState({ s: this.state.section, ov: 1 }, '', location.href); } catch (e) {} } else if (!fromPop) this.ghosts++;
  }
  closeTop(fromPop) {
    const o = this.overlay();
    if ((o === 'ms' || o === 'tester') && !this.canDiscard()) { if (fromPop) { this._ov = false; this.track(); } return; }
    this._pop = fromPop;
    if (o === 'menu') this.toggleSecMenu(false);
    else if (o === 'guide') this.openGuide(null);
    else if (o === 'ms') this.editMs(null);
    else if (o === 'pick') this.openPicker(false);
    else if (o === 'tester') this.editTester(null);
    else if (o === 'detail') this.openDetail(null);
    else if (o === 'filters') this.setFSheet(false);
    else if (o === 'account') this.setSheet(false);
    this._pop = false;
  }
  // Un formulario con cambios no se cierra sin preguntar.
  formText() { const f = this.dlg.querySelector('form'); return f ? JSON.stringify([...new FormData(f)]) : ''; }
  canDiscard() { return this.formText() === this._form || window.confirm('Hay cambios sin guardar. ¿Descartarlos?'); }
  onKey(e) {
    const ctl = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey;
    if (ctl && e.key.toLowerCase() === 'k') { const o = this.overlay(); e.preventDefault(); if ((o && o !== 'menu') || this.page.querySelector('.lx-dialog')) return; this.toggleSecMenu(!this.secMenu); return; }
    if (e.key === 'Escape') { if (this.pop) { this.openDates(false); return; } if (this.overlay()) this.closeTop(); return; }
    const box = this.secMenu ? this.over.querySelector('.sec-menu') : this.overlay() && !this.sheet && !this.fsheet ? this.dlg.querySelector('.dlg') : null;
    if (box) UI.trap(e, box); else if (e.key === 'Tab') UI.trap(e, this.page.querySelector('.lx-dialog'));
    if (this.secMenu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); this.moveSec(e.key === 'ArrowDown' ? 1 : -1); return; }
    // Sin preventDefault, el mismo Enter activaría el botón que recupera el foco al cerrarse.
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-sq]')) { e.preventDefault(); const f = this.over.querySelector('[data-smlist] .cur') || this.over.querySelector('[data-smlist] button'); if (f) f.click(); return; }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-dt]')) { e.preventDefault(); this.applyDates(); return; }
    const p = e.target.closest && e.target.closest('[data-plot],[data-area]');
    if (p && p === e.target) {
      const n = +p.getAttribute('aria-valuemax'), i = +p.getAttribute('aria-valuenow');
      const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n }[e.key];
      if (to != null) { e.preventDefault(); this.pointAt(p, Math.max(0, Math.min(n, to))); }
    }
  }
  onInput(e) {
    const t = e.target;
    if (t.matches('[data-q]')) { rosterQ = t.value; this.paintRoster(); }
    else if (t.matches('[data-pq]')) { this.picking.q = t.value; this.paintPicker(); }
    else if (t.matches('[data-gq]')) { this.guide.q = t.value; this.paintGuide(); }
    else if (t.matches('[data-sq]')) { this.secQ = t.value; const l = this.over.querySelector('[data-smlist]'); if (l) { l.innerHTML = this.secList(); l.scrollTop = 0; } }
    else if (t.matches('[data-tq]')) { this.tb.q = t.value; this.paintTable(); }
    else if (t.matches('[data-dt]') && this.pop) this.pop[t.dataset.dt] = t.value;
  }
  saveUI(p) { const S = this.state; try { localStorage.setItem(LS_UI, JSON.stringify({ section: S.section, range: S.range, from: S.from, to: S.to, aud: S.aud, pick: S.pick, by: S.by, calKinds: S.calKinds, calAuto: S.calAuto, sideMini: S.sideMini, cohort: S.cohort, demo: S.demoChosen, ...p })); } catch (e) {} }
  // Los datos que se dibujan: los de Supabase o, sin sesión, los de ejemplo.
  data() { const S = this.state; return S.mode === 'live' && S.data ? S.data : this._demo || (this._demo = makeDemo()); }
  // Primer y último día del rango. Con «Fechas», dentro de los 90 días cargados.
  span() {
    const S = this.state, today = limaToday();
    if (S.range !== 'custom') return { from: addD(today, -(+S.range - 1)), to: today };
    return this.clampSpan(S.from, S.to);
  }
  clampSpan(f, t) {
    const today = limaToday(), lo = addD(today, -89);
    const c = (d, f) => (realDay(d) ? (d < lo ? lo : d > today ? today : d) : f);
    let to = c(t, today), from = c(f, addD(to, -13));
    if (from > to) [from, to] = [to, from];
    return { from, to };
  }

  captureHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('access_token')) {
      const s = { access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_at: Date.now() / 1000 + +(h.get('expires_in') || 3600) };
      try { localStorage.setItem(LS_SESSION, JSON.stringify(s)); } catch (e) {}
      history.replaceState(null, '', location.pathname + location.search);
    } else if (h.get('error_description')) {
      this.hashNotice = 'Google: ' + h.get('error_description');
      history.replaceState(null, '', location.pathname + location.search);
    }
  }
  session() { try { return JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); } catch (e) { return null; } }
  async token(force) {
    let s = this.session();
    if (!s) return null;
    if (force || s.expires_at - 60 < Date.now() / 1000) {
      const r = await fetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
      if (!r.ok) { localStorage.removeItem(LS_SESSION); return null; }
      const j = await r.json();
      s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Date.now() / 1000 + j.expires_in };
      localStorage.setItem(LS_SESSION, JSON.stringify(s));
    }
    return s.access_token;
  }

  // Sin personas elegidas, el panel sale de la caché que Supabase mantiene al día
  // (v26): primero lo guardado en este navegador, al instante; luego una sola
  // llamada a analytics_dashboard; al final analytics_refresh procesa sólo los
  // eventos nuevos y, si cambió algo, se vuelve a pedir. Con personas elegidas
  // (o sin v26) se leen las vistas una por una, como antes.
  async load() {
    if (this.forceDemo || !this.session()) { this.setState({ mode: 'demo', data: null, email: null }); return; }
    // Con los mismos filtros ya hay datos en pantalla: se quedan mientras llegan los nuevos.
    const what = this.state.aud + '|' + this.state.pick.join(','), keep = this.state.mode === 'live' && !!this.state.data && this._what === what;
    this.loadedAt = Date.now();
    const seq = (this.loadSeq = (this.loadSeq || 0) + 1);
    const current = () => seq === this.loadSeq;
    const aud = this.state.aud;
    const cached = !this.state.pick.length;
    // Cuánto tarda esta carga; se guarda en analytics_panel_loads (sección Sistema), sin quién.
    const t0 = performance.now(), ms = () => Math.round(performance.now() - t0);
    const tm = { source: cached ? 'cache' : 'views', aud: cached ? aud : 'ids' };
    const saved = cached ? await idbGet('dash:' + aud) : null;
    if (!current()) return;
    if (saved && saved.views) { this._what = what; this.setState({ mode: 'live', data: saved.views, email: saved.email, notice: null, updatedAt: new Date(saved.at), syncing: true, source: 'local' }); tm.first_ms = ms(); }
    else if (keep) this.setState({ syncing: true });
    else this.setState({ mode: 'loading', notice: null, syncing: false, source: cached ? 'cache' : 'views' });
    try {
      const tk = await this.token();
      if (!tk) throw Object.assign(new Error('Sesión vencida'), { code: 401 });
      const userP = fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tk } }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
      if (cached) {
        let dash = await fetchDashboard(tk, aud);
        if (dash) {
          const user = await userP;
          if (!current()) return;
          await this.showDash(dash, aud, tk, user, true, current);
          tm.data_ms = ms(); if (tm.first_ms == null) tm.first_ms = tm.data_ms; tm.kb = dash._kb;
          const r = await refreshCache(tk).catch(() => null);
          if (!current()) return;
          if (r && r.status === 'ok') dash = await fetchDashboard(tk, aud);
          if (!current()) return;
          if (r && r.status === 'ok' && dash) await this.showDash(dash, aud, tk, user, false, current);
          else {
            // Sin eventos nuevos: igual quedó revisado ahora.
            const sys = this.state.data && this.state.data._system;
            if (sys && r && r.checked_at) sys.checked_at = r.checked_at;
            this.setState({ syncing: false });
          }
          tm.total_ms = ms(); tm.refresh = r ? r.status : 'error';
          logLoad(tk, tm);
          return;
        }
      }
      await this.loadViews(tk, userP, current);
      if (current() && this.state.mode === 'live') { tm.first_ms = tm.data_ms = tm.total_ms = ms(); logLoad(tk, tm); }
    } catch (e) {
      if (!current()) return;
      if (e.code === 401) localStorage.removeItem(LS_SESSION);
      if (keep && !saved && e.code !== 401) { this.setState({ syncing: false, notice: 'No se pudo actualizar desde Supabase (' + e.message + '). Se muestra lo último que cargó.' }); return; }
      if (saved && e.code !== 401) { this.setState({ syncing: false, notice: 'No se pudo actualizar desde Supabase (' + e.message + '). Se muestra lo último guardado en este navegador.' }); return; }
      this.setState({ mode: 'demo', data: null, email: null, syncing: false, notice: (e.code === 401 ? 'La sesión venció. Vuelve a entrar con Google.' : 'No se pudo leer Supabase: ' + e.message) + ' Mostrando datos de ejemplo.' });
    }
  }

  // Dibuja lo que devolvió analytics_dashboard y lo guarda en este navegador.
  async showDash(dash, aud, tk, user, syncing, current) {
    const data = dash.views || {};
    if (dash.system) data._system = dash.system;
    const empty = Object.entries(data).every(([v, rows]) => V22.includes(v) || V23.includes(v) || V25.includes(v) || !rows || !rows.length);
    let notice = null;
    if (empty) notice = aud !== 'all' ? 'Ninguna vista trae datos para «' + lab('aud', aud) + '». ¿Ya marcaste a los testers en la sección Testers?' : await this.diagnose(tk, user);
    if (!current()) return;
    const at = dash.refreshed_at ? new Date(dash.refreshed_at) : new Date();
    const email = user.email || 'sesión iniciada';
    // Copia tomada antes de dibujar: el dibujo le agrega datos derivados (_people…) que no se guardan.
    idbSet('dash:' + aud, { views: { ...data }, email, at: at.toISOString() });
    this._what = aud + '|';
    this.setState({ mode: 'live', data, email, notice, updatedAt: at, syncing, source: 'cache' });
  }

  // Lectura vista por vista (personas elegidas, o Supabase sin v26).
  async loadViews(tk, userP, current) {
    const today = limaToday();
    // Personas elegidas: mandan sobre Testers / No testers.
    const aud = this.state.pick.length ? { ids: this.state.pick } : this.state.aud;
    // [vista, filtro, audiencia]: las de personas (v22) van sin audiencia.
    const jobs = [];
    DAILY.forEach((v) => jobs.push([v, 'day=gte.' + addD(today, -89) + '&order=day.asc', aud]));
    jobs.push(['analytics_weekly_active', 'week=gte.' + monday(addD(today, -7 * 12)), aud]);
    jobs.push(['analytics_monthly_active', 'month=gte.' + addD(today, -89).slice(0, 8) + '01', aud]);
    jobs.push(['analytics_onboarding_funnel', 'cohort_week=gte.' + monday(addD(today, -7 * 16)), aud]);
    jobs.push(['analytics_retention_cohorts', 'cohort_week=gte.' + monday(addD(today, -7 * 16)), aud]);
    FLAT.forEach((v) => jobs.push([v, '', aud]));
    jobs.push(['analytics_install_daily', 'day=gte.' + addD(today, -89) + '&order=day.asc']);
    jobs.push(['analytics_install_profile', '']);
    jobs.push(['analytics_testers', '']);
    jobs.push(['analytics_milestones', 'order=day.asc']);
    jobs.push(['analytics_app_releases', '']);
    jobs.push(['analytics_merchant_person_daily', 'day=gte.' + addD(today, -89) + '&order=day.asc']);
    const failed = [];
    const sysP = fetchSystem(tk).catch(() => null);
    const res = await Promise.all(jobs.map(([v, f, a]) => fetchView(v, f, tk, a).catch((e) => { if (e.code === 401) throw e; failed.push(v); return []; })));
    const data = {};
    jobs.forEach(([v], i) => (data[v] = res[i]));
    const sys = await sysP;
    if (sys) data._system = sys;
    const user = await userP;
    const empty = jobs.every(([v], i) => V22.includes(v) || V23.includes(v) || V25.includes(v) || !res[i].length);
    if (failed.length === jobs.length) throw new Error('ninguna vista respondió. ¿Ya corriste agrupay_analytics_v16.sql?');
    const miss21 = failed.filter((v) => V21.includes(v)), miss22 = failed.filter((v) => V22.includes(v)), miss23 = failed.filter((v) => V23.includes(v)), miss25 = failed.filter((v) => V25.includes(v)), other = failed.filter((v) => !V21.includes(v) && !V22.includes(v) && !V23.includes(v) && !V25.includes(v));
    const parts = [];
    if (other.length) parts.push('No se pudieron leer ' + other.length + ' vistas: ' + other.slice(0, 4).join(', ') + (other.length > 4 ? '…' : '') + '.');
    if (miss21.length) parts.push('Faltan las vistas de comercios, hoja de clasificar y suscripciones (' + miss21.length + '). Corre agrupay_analytics_v21_merchants.sql en este proyecto y toca Actualizar.');
    if (miss22.length) parts.push('Faltan las vistas de testers e hipótesis: corre sql/altanto_analytics_v22_testers.sql (está en este repo) y toca Actualizar.' + (aud !== 'all' ? ' Sin ella, el filtro Testers / No testers no separa nada.' : ''));
    if (miss23.length) parts.push('Falta la vista de Monitoreo de comercios: corre sql/altanto_analytics_v23_comercios.sql (está en este repo) y toca Actualizar.');
    if (miss25.length) parts.push('Falta la Bitácora: corre sql/altanto_analytics_v25_bitacora.sql (está en este repo) y toca Actualizar.');
    let notice = parts.join(' ') || null;
    if (!notice && empty) notice = this.state.pick.length ? 'Ninguna vista trae datos de las personas elegidas en este rango.' : aud !== 'all' ? 'Ninguna vista trae datos para «' + lab('aud', aud) + '». ¿Ya marcaste a los testers en la sección Testers?' : await this.diagnose(tk, user);
    if (!current()) return;
    this._what = this.state.aud + '|' + this.state.pick.join(',');
    this.setState({ mode: 'live', data, email: user.email || 'sesión iniciada', notice, updatedAt: new Date(), syncing: false, source: 'views' });
  }

  // «Cómo se leen estos datos»: en el Resumen siempre y, mientras carga, en
  // cualquier sección. De dónde salen, cada cuánto se ponen al día, qué se
  // procesó la última vez y cuánto ocupa la base.
  dataStrip(sec) {
    const S = this.state;
    const loading = S.mode === 'loading';
    if (sec.id !== 'resumen' && !loading) return '';
    const sys = S.mode !== 'loading' ? this.data()._system : null;
    const pick = S.pick.length > 0;
    let dot, head, how;
    if (S.mode === 'demo') { dot = 'var(--c-orange)'; head = 'Datos de ejemplo'; how = 'No se lee Supabase. Entra con Google para ver los datos reales.'; }
    else if (loading) { dot = 'var(--c-blue)'; head = 'Cargando'; how = S.source === 'views' ? 'Personas elegidas: se calcula al momento desde las vistas de Supabase.' : 'Una sola llamada a la caché de Supabase: los números ya están calculados, no se recalcula nada.'; }
    else if (S.syncing) { dot = 'var(--c-blue)'; head = S.source === 'local' ? 'Lo guardado en este navegador' : 'Caché de Supabase'; how = 'Buscando eventos nuevos: Supabase procesa sólo lo que llegó desde la última vez…'; }
    else if (S.source === 'views') { dot = 'var(--pos)'; head = 'En vivo'; how = pick ? 'Personas elegidas: se calcula al momento desde las vistas, sin la caché.' : 'Vista por vista (la caché de v26 no respondió).'; }
    else { dot = 'var(--pos)'; head = 'Caché incremental'; how = 'Supabase la pone al día cada ' + ((sys && sys.schedule_min) || 5) + ' min y al abrir el panel, procesando sólo los eventos nuevos.'; }
    const bits = [];
    if (sys && S.mode === 'live') {
      bits.push('Revisado ' + HM(sys.checked_at || sys.refreshed_at) + ' · último evento recibido ' + HM(sys.data_until));
      const li = sys.last_info;
      if (li && li.status === 'ok') bits.push('Última pasada: ' + (ok(li.events) ? N(li.events) + ' eventos nuevos, ' : '') + (li.from_day ? 'recalculó desde el ' + fd(li.from_day) : 'rehízo lo de 30 días') + ' en ' + MS(li.ms));
      if (num(sys.cron_failed_24h) > 0) bits.push('⚠ ' + N(sys.cron_failed_24h) + ' actualizaciones automáticas fallaron en 24 h');
    }
    const used = sys && sys.db_limit_bytes ? Math.min(100, (num(sys.db_bytes) / num(sys.db_limit_bytes)) * 100) : null;
    const db = used != null ? `<span class="ds-db" title="Base de analítica en Supabase: ${esc(MB(sys.db_bytes))} de ${esc(MB(sys.db_limit_bytes))}. Crece ~${esc(MB(num(sys.growth_per_day) * 30))} al mes.">Base ${esc(MB(sys.db_bytes))} de ${esc(MB(sys.db_limit_bytes))}<i class="ds-bar"><b style="width:${Math.max(2, used).toFixed(1)}%;background:${used >= 80 ? 'var(--neg)' : 'var(--c-blue)'}"></b></i>${esc(P(r1(used)))}</span>` : '';
    // Lo que la sección Sistema marca para revisar (sin contar las copias, que es fijo en el plan Free).
    const flagged = sys && sys.detail ? sysChecks(sys, limaToday()).filter((c) => c.key !== 'backup' && (c.state === 'bad' || c.state === 'warn')) : [];
    const link = sec.id === 'resumen' ? `<button class="ds-link${flagged.length ? ' warn' : ''}" data-act="go" data-id="sistema">${flagged.length ? esc(flagged.length + ' por revisar en Sistema') : 'Ver Sistema'}</button>` : '';
    return `<div class="datasrc anim" style="--i:1" role="status"><span class="ds-main"><span class="dot" style="background:${dot}"></span><b>${esc(head)}</b><span class="ds-how">${esc(how)}</span></span>${bits.map((b) => `<span class="ds-bit">${esc(b)}</span>`).join('')}${db}${link}</div>`;
  }

  // Por qué llegaron vacías todas las vistas: ¿no es administrador, o sólo
  // hay eventos del simulador (canal debug, que las vistas excluyen)?
  async diagnose(tk, user) {
    const h = { apikey: SB_KEY, Authorization: 'Bearer ' + tk };
    const who = (user.email || 'tu cuenta') + (user.id ? ' (id ' + user.id + ')' : '');
    try {
      const adm = await fetch(SB_URL + '/rest/v1/rpc/analytics_is_admin', { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: '{}' }).then((r) => (r.ok ? r.json() : null));
      if (adm === false) return who + ' no está en analytics_admins, así que las vistas le devuelven cero filas. En el editor SQL de este proyecto corre: insert into public.analytics_admins (user_id) values (\'' + (user.id || '<id>') + '\'); y toca Actualizar.';
      const inst = await fetchView('analytics_installs', 'select=channel', tk).catch(() => null);
      if (inst && !inst.length) return 'Eres administrador, pero todavía no llegó ningún evento a este proyecto. Abre un build de la app que apunte a este proyecto y espera hasta 90 s a que mande el primer lote.';
      if (inst) {
        const ch = group(inst, (x) => x.channel || 'unknown', () => 1);
        const list = [...ch.entries()].map(([k, v]) => k + ': ' + v).join(', ');
        if (inst.every((x) => x.channel === 'debug')) return 'Hay ' + inst.length + ' instalaciones, todas del simulador (canal debug), y las vistas excluyen ese canal a propósito. Prueba desde un iPhone de verdad o desde TestFlight.';
        return 'Las vistas llegaron vacías aunque hay instalaciones (' + list + '). Revisa que los eventos tengan fecha de los últimos 90 días.';
      }
    } catch (e) {}
    return 'Todas las vistas llegaron vacías. Revisa que ' + who + ' esté en analytics_admins.';
  }

  login() {
    this.saveUI();
    const back = location.origin + location.pathname;
    location.href = SB_URL + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back);
  }
  // Lectores, Pantallas y Caídas guardan lo suyo aparte: se olvida para volver a leerlo.
  dropOwn() { [window.LX, window.PX, window.CX].forEach((m) => { if (m) m.invalidate(); }); }
  reload() { this.dropOwn(); this.load(); }
  logout() {
    const s = this.session();
    if (s) fetch(SB_URL + '/auth/v1/logout', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token } }).catch(() => {});
    localStorage.removeItem(LS_SESSION);
    idbClear();
    this.loadSeq = (this.loadSeq || 0) + 1;
    this.setSheet(false);
    this.dropOwn();
    this.setState({ mode: 'demo', data: null, email: null, notice: null, demoChosen: false });
    this.saveUI({ demo: false });
  }

  // ── Eventos ────────────────────────────────────────────────────────────
  onClick(e) {
    const bar = e.target.closest('[data-bar]');
    if (bar && !this.state.wide) { this.showTip(bar); return; }
    const el = e.target.closest('[data-act]');
    // Un toque fuera de las fechas las cierra.
    if (this.pop && this.state.wide && !e.target.closest('[data-pop]') && !(el && el.dataset.act === 'dates')) this.openDates(false);
    if (!el) return;
    const a = el.dataset.act, S = this.state;
    if (a === 'go') { const id = el.dataset.id; if (this.secMenu) this.toggleSecMenu(false); this.go(id); }
    else if (a === 'tab') {
      // Tocar la pestaña en la que ya estás sube al inicio (o vuelve a la lista de «Más»).
      const id = el.dataset.id;
      if (id === this.tab()) { if (id === 'mas' && S.section !== 'mas') this.go('mas'); else window.scrollTo({ top: 0, behavior: UI.smooth() }); }
      else this.go(id);
    }
    else if (a === 'range') this.filter({ range: +el.dataset.n });
    else if (a === 'shift') this.shift(+el.dataset.n);
    else if (a === 'cut') this.cutAt(el.dataset.d || addD(this.span().to, +el.dataset.n));
    else if (a === 'dates') this.openDates(!this.pop);
    else if (a === 'preset') this.filter({ range: 'custom', from: el.dataset.f, to: el.dataset.t });
    else if (a === 'dates-ok') this.applyDates();
    else if (a === 'aud') { if (el.dataset.n === S.aud && !S.pick.length) return; this.filter({ aud: el.dataset.n, pick: [] }, S.pick.length ? 'Se quitaron las personas elegidas' : null); }
    else if (a === 'reset') this.filter({ range: 30, from: null, to: null, aud: 'all', pick: [], cohort: '', by: 'persona' }, 'Filtros restablecidos');
    else if (a === 'share') this.share();
    else if (a === 'theme') Theme.set(el.dataset.n, el);
    else if (a === 'pick') { this.setFSheet(false, true); this.openPicker(true); }
    else if (a === 'p-close') this.openPicker(false);
    else if (a === 'p-toggle') { const d = this.picking.sel; const id = el.dataset.id; if (d.has(id)) d.delete(id); else d.add(id); this.paintPicker(el); }
    else if (a === 'p-all') { this.pickHits().forEach((p) => this.picking.sel.add(p.id)); this.paintPicker(); }
    else if (a === 'p-clear') { this.picking.sel.clear(); this.paintPicker(); }
    else if (a === 'p-apply') this.applyPick([...this.picking.sel]);
    else if (a === 'p-drop') this.applyPick(S.pick.filter((x) => x !== el.dataset.id));
    else if (a === 'only') { if (this.secMenu) this.toggleSecMenu(false); this.filter({ pick: [el.dataset.id] }, 'Ahora ves sólo a ' + this.whoName(el.dataset.id)); }
    else if (a === 'secmenu') this.toggleSecMenu(!this.secMenu);
    else if (a === 'secmenu-close') this.toggleSecMenu(false);
    else if (a === 'term') { this.toggleSecMenu(false); this.goTerm(el.dataset.id, el.dataset.t); }
    else if (a === 'cmd') { this.toggleSecMenu(false); this.command(el.dataset.id); }
    else if (a === 'side-mini') { this.setState({ sideMini: !this.sideMini() }); this.saveUI(); }
    else if (a === 'guide') this.openGuide(el.dataset.id || S.section);
    else if (a === 'def') this.openGuide(S.section, el.dataset.t);
    else if (a === 'g-close') this.openGuide(null);
    else if (a === 'g-all') { this.guide.all = !this.guide.all; this.paintGuide(); }
    else if (a === 'cal-move') { const m = this.calMonth(); const d = new Date(m + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + +el.dataset.n); this.setState({ calMonth: d.toISOString().slice(0, 7), calDay: null }); }
    else if (a === 'cal-today') this.setState({ calMonth: null, calDay: limaToday() });
    else if (a === 'cal-day') {
      const d = el.dataset.d, same = S.calDay === d;
      this.setState({ calDay: same ? null : d, calMonth: d.slice(0, 7) });
      // En el celular la lista del día queda debajo del calendario: se acerca.
      if (!same && !S.wide) { const c = this.page.querySelector('[data-card="cal-day"]'); if (c) c.scrollIntoView({ behavior: UI.smooth(), block: 'nearest' }); }
    }
    else if (a === 'cal-kind') { const k = el.dataset.k; let ks = S.calKinds.slice(); ks = ks.includes(k) ? ks.filter((x) => x !== k) : ks.concat(k); this.setState({ calKinds: ks }); this.saveUI(); }
    else if (a === 'cal-auto') { this.setState({ calAuto: !S.calAuto }); this.saveUI(); }
    else if (a === 'm-new') this.editMs({ day: el.dataset.d || S.calDay || limaToday() });
    else if (a === 'm-edit') { const m = milestones(this.data()).find((x) => x.id === el.dataset.id); if (m) this.editMs(m.auto ? { day: m.day, kind: m.kind === 'cohort_d14' ? 'survey' : m.kind, title: m.title, cohort: m.cohort, version: m.version } : m); }
    else if (a === 'm-close') this.closeTop();
    else if (a === 'm-save') { const f = this.root.querySelector('[data-mform]'); if (f && this.msEdit && this.canSave() && f.reportValidity()) this.busy(el, () => this.saveMs(f)); }
    else if (a === 'm-del') this.deleteMs();
    else if (a === 'by') this.filter({ by: el.dataset.n });
    else if (a === 't-toggle') this.toggleTester(el);
    else if (a === 'mark-tf') {
      const rows = people(this.data()).filter((p) => p.channel === 'testflight' && !p.tester).map((p) => ({ install_id: p.id, is_tester: true }));
      if (rows.length && window.confirm('¿Marcar como testers las ' + rows.length + ' instalaciones de TestFlight que faltan?')) this.saveTesters(rows);
    }
    else if (a === 't-edit') this.editTester(el.dataset.id);
    else if (a === 't-close') this.closeTop();
    else if (a === 't-save') { const f = this.root.querySelector('[data-form]'); const id = this.editing; if (f && id && this.canSave() && f.reportValidity()) this.busy(el, () => this.saveTesters([this.collectTester(f)]).then((ok) => { if (ok && this.editing === id) this.editTester(null); })); }
    else if (a === 'detail') this.openDetail(el.dataset.id);
    else if (a === 'close') this.openDetail(null);
    else if (a === 'sort') { const c = +el.dataset.col, T = this.tb; if (T.col === c) T.dir = -T.dir; else { T.col = c; T.dir = el.dataset.text ? 1 : -1; } this.paintTable(); }
    else if (a === 'csv') this.exportCSV();
    else if (a === 'copy') this.copyTable();
    else if (a === 'login') this.login();
    else if (a === 'logout') this.logout();
    else if (a === 'reload') { this.setSheet(false); this.reload(); }
    else if (a === 'demo') { this.setState({ demoChosen: true }); this.saveUI({ demo: true }); }
    else if (a === 'sheet') this.setSheet(el.dataset.open === '1');
    else if (a === 'fsheet') this.setFSheet(el.dataset.open === '1');
    else if (a === 'nx') this.setState({ notice: null });
    else if (a === 'tipclear') this.clearTip(el.closest('[data-card]'));
    else if (a === 'alert-test') this.testAlert(el);
  }
  onChange(e) { if (e.target.dataset.ch === 'cohort') this.filter({ cohort: e.target.value }); }
  // Un formulario abierto con datos reales no se guarda «en el ejemplo» si la sesión venció entretanto.
  canSave() {
    const m = this.state.mode;
    if (m === this._formMode) return true;
    this.formError(m === 'loading' ? 'Los datos se están cargando. Prueba de nuevo en unos segundos.' : 'La sesión se cerró y no se guardó. Copia lo que escribiste y vuelve a entrar con Google.');
    return false;
  }
  // Apaga el botón mientras se guarda, para que un doble toque no guarde dos veces.
  async busy(btn, fn) { const t = btn.textContent; btn.disabled = true; btn.textContent = 'Guardando…'; try { await fn(); } finally { if (btn.isConnected) { btn.disabled = false; btn.textContent = t; } } }
  go(id) {
    const S = this.state;
    this.detail = null;
    if (id === S.section) { window.scrollTo({ top: 0, behavior: UI.smooth() }); return; }
    this.ys.set(S.section, window.scrollY);
    window.scrollTo(0, 0);
    this.pop = null;
    // El resultado de una acción («No se borró…») no sigue a la persona a otra sección.
    this.setState(this._tmpNotice ? { section: id, notice: null } : { section: id });
    this._tmpNotice = false;
    this.saveUI();
    this.syncURL(true);
  }
  // Desde el buscador: abre la sección y resalta el número o la tarjeta; si no está, la guía.
  goTerm(id, term) {
    const sec = SECTIONS.some((s) => s.id === id) ? id : this.state.section;
    if (sec !== this.state.section) this.go(sec);
    const el = [...this.page.querySelectorAll('.kpi,.card[data-card]')].find((x) => (x.dataset.k || (x.querySelector('.card-title') || {}).textContent) === term);
    if (!el) { this.openGuide(sec, term); return; }
    el.scrollIntoView({ behavior: UI.smooth(), block: 'center' });
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 2200);
  }
  command(id) {
    if (id.startsWith('theme-')) Theme.set(id.slice(6));
    else if (/^r\d+$/.test(id)) this.filter({ range: +id.slice(1) });
    else if (id === 'reset') this.filter({ range: 30, from: null, to: null, aud: 'all', pick: [], cohort: '', by: 'persona' }, 'Filtros restablecidos');
    else if (id === 'share') this.share();
    else if (id === 'reload') this.reload();
    else if (id === 'guide') this.openGuide(this.state.section);
  }
  share() {
    const note = this.state.pick.length ? 'Enlace copiado, sin las personas elegidas' : 'Enlace a esta vista copiado';
    (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject(new Error())).then(() => UI.toast(note), () => UI.toast('No se pudo copiar. Copia la dirección del navegador.', { err: true }));
  }
  whoName(id) { const p = people(this.data()).find((x) => x.id === id); return p ? p.alias || p.email || p.short : String(id).slice(0, 8); }

  // ── Fechas ─────────────────────────────────────────────────────────────
  openDates(open) {
    const sp = this.span();
    this.pop = open ? { from: sp.from, to: sp.to } : null;
    const h = this.page.querySelector('[data-pop]'), b = this.page.querySelector('[data-act="dates"]');
    if (h) { h.innerHTML = open ? this.datesBox() : ''; h.classList.toggle('open', !!open); }
    if (b) { b.setAttribute('aria-expanded', !!open); if (!open && h && h.contains(document.activeElement)) b.focus({ preventScroll: true }); }
    if (open && h) { const f = h.querySelector('button.on,button:not(:disabled)'); if (f) f.focus({ preventScroll: true }); } else if (b && document.activeElement === document.body) b.focus({ preventScroll: true });
  }
  applyDates() {
    const box = this.page.querySelector('[data-pop]') || this.page, v = (k) => { const i = box.querySelector(`[data-dt="${k}"]`); return i ? i.value : ''; };
    const sec = SECTIONS.find((s) => s.id === this.state.section) || {};
    if (sec.asOf) { if (v('to')) this.cutAt(v('to')); return; }
    if (!v('from') || !v('to')) { UI.toast('Elige las dos fechas.', { err: true }); return; }
    const c = this.clampSpan(v('from'), v('to'));
    this.setFSheet(false);
    this.filter({ range: 'custom', from: c.from, to: c.to });
  }
  // Hipótesis se mide en una sola fecha: se mueve el cierre y el rango conserva su largo.
  cutAt(d) {
    const today = limaToday(), lo = addD(today, -89), sp = this.span(), len = daysBetween(sp.from, sp.to);
    const to = d > today ? today : d < lo ? lo : d;
    if (to === today && [1, 7, 30, 90].includes(len + 1)) this.filter({ range: len + 1 });
    else { const f = addD(to, -len); this.filter({ range: 'custom', from: f < lo ? lo : f, to }); }
  }
  // Atajos de fechas dentro de los 90 días cargados.
  presets() {
    const t = limaToday(), lo = addD(t, -89), mon = monday(t), m1 = t.slice(0, 8) + '01', pm = addD(m1, -1);
    return [['Ayer', addD(t, -1), addD(t, -1)], ['Esta semana', mon, t], ['Semana pasada', addD(mon, -7), addD(mon, -1)], ['Este mes', m1, t], ['Mes pasado', pm.slice(0, 8) + '01', pm], ['14 días', addD(t, -13), t], ['60 días', addD(t, -59), t]].filter((x) => x[1] >= lo);
  }
  datesBox() {
    const t = limaToday(), lo = addD(t, -89), sp = this.span(), d = this.pop || sp;
    const sec = SECTIONS.find((s) => s.id === this.state.section) || {};
    const field = (k, l) => `<label class="dt"><span>${l}</span><input type="date" data-dt="${k}" value="${esc(d[k])}" min="${lo}" max="${t}"></label>`;
    if (sec.asOf) return `<div class="dt-pre">${[['Hoy', t], ['Ayer', addD(t, -1)], ['Hace 7 días', addD(t, -7)], ['Hace 14 días', addD(t, -14)], ['Hace 30 días', addD(t, -30)]].map(([l, x]) => `<button class="${x === sp.to ? 'on' : ''}" data-act="cut" data-d="${x}">${l}<small>${esc(fd(x))}</small></button>`).join('')}</div><div class="dt-row">${field('to', 'Fecha de corte')}<button class="pill primary small" data-act="dates-ok">Aplicar</button></div>`;
    return `<div class="dt-pre">${this.presets().map(([l, f, to]) => `<button class="${this.state.range === 'custom' && f === sp.from && to === sp.to ? 'on' : ''}" data-act="preset" data-f="${f}" data-t="${to}">${l}<small>${esc(f === to ? fd(f) : fd(f) + ' – ' + fd(to))}</small></button>`).join('')}</div>
      <div class="dt-row">${field('from', 'Desde')}${field('to', 'Hasta')}<button class="pill primary small" data-act="dates-ok">Aplicar</button></div><div class="dt-note">El panel carga los últimos 90 días: desde el ${esc(fd(lo))}.</div>`;
  }

  // Mueve el rango entero hacia atrás (-1) o adelante (+1), sin salir de los 90 días cargados.
  shift(n) {
    const today = limaToday(), lo = addD(today, -89);
    const { from, to } = this.span();
    const len = daysBetween(from, to) + 1;
    let f = addD(from, n * len), t = addD(to, n * len);
    if (t > today) { t = today; f = addD(today, -(len - 1)); }
    if (f < lo) { f = lo; t = addD(lo, len - 1); if (t > today) t = today; }
    // Si vuelve a terminar hoy con un largo de los botones, queda como ese botón.
    if (t === today && [1, 7, 30, 90].includes(len)) this.filter({ range: len });
    else this.filter({ range: 'custom', from: f, to: t });
  }

  // ── Menú de secciones ──────────────────────────────────────────────────
  sideMini() { return this.state.sideMini == null ? window.innerWidth < 1260 : this.state.sideMini; }
  toggleSecMenu(open) {
    if (open === this.secMenu) return;
    this.secMenu = open;
    this.secQ = '';
    if (open) {
      this.remember();
      this._leaveOver = null;
      this.over.innerHTML = `<div class="sec-back dlg-back anim-in" data-act="secmenu-close"></div>
        <div class="sec-menu dlg anim-in" role="dialog" aria-modal="true" aria-label="Buscar en el panel"><div class="sm-head">${svg('search', 18)}<input type="search" data-sq value="" placeholder="Sección, métrica, persona o acción…" aria-label="Buscar en el panel" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div><div class="sm-list" data-smlist>${this.secList()}</div></div>`;
      const i = this.over.querySelector('[data-sq]');
      if (i) i.focus({ preventScroll: true });
    } else {
      const tk = (this._leaveOver = {});
      UI.leave(this.over, () => { if (this._leaveOver === tk) this.over.innerHTML = ''; });
    }
    this.lock();
    this.track(this._pop);
    if (!open) this.refocus();
  }
  secList() { return secMenuList(this.state.section, this.secQ || '', this.secQ && this.state.mode !== 'loading' ? people(this.data()) : []); }
  // Flechas en el buscador: resaltan un resultado sin sacar el cursor del campo.
  moveSec(d) {
    const all = [...this.over.querySelectorAll('[data-smlist] button')], i = all.findIndex((x) => x.classList.contains('cur'));
    if (!all.length) return;
    const n = (i + d + all.length) % all.length;
    all.forEach((x, j) => x.classList.toggle('cur', j === n));
    all[n].scrollIntoView({ block: 'nearest' });
  }
  // Con algo encima, la página queda quieta e inerte; al cerrar, el foco vuelve a quien lo abrió.
  remember() { if (!this._from) { const a = UI.activeIn(this.root); this._from = a ? UI.keyOf(this.root, a) : null; } }
  lock() {
    const on = !!(this.secMenu || this.guide || this.msEdit || this.picking || this.editing || this.detail);
    // Sólo se toca lo que cambió: los diálogos de Lectores y Caídas manejan su propio «noscroll».
    if (on !== !!this._lock) { this._lock = on; this.page.inert = on; }
    const still = on || this.sheet || this.fsheet;
    if (still !== !!this._still) { this._still = still; document.documentElement.classList.toggle('noscroll', still); }
  }
  refocus() { if (this._lock) return; const k = this._from; this._from = null; const a = UI.activeIn(this.root); if (k && (!a || this.dlg.contains(a) || this.over.contains(a))) UI.focusKey(this.root, k); }

  // ── Bitácora ──────────────────────────────────────────────────────────
  calMonth() { return this.state.calMonth || (this.state.calDay || limaToday()).slice(0, 7); }
  editMs(m) { this.msEdit = m; this.paintDetail(!!m); }
  async saveMs(form) {
    const f = new FormData(form);
    const txt = (k) => { const v = String(f.get(k) == null ? '' : f.get(k)).trim(); return v || null; };
    const row = { day: txt('day'), end_day: txt('end_day'), kind: txt('kind') || 'other', title: txt('title'), notes: txt('notes'), cohort: txt('cohort'), version: txt('version'), link: txt('link'), updated_at: new Date().toISOString() };
    if (row.end_day && row.end_day < row.day) row.end_day = null;
    const ed = this.msEdit;
    if (ed.id) row.id = ed.id;
    const S = this.state, D = this.data();
    let saved = Object.assign({ id: row.id || 'local-' + Date.now(), created_by: S.email || null }, row);
    if (S.mode === 'live') {
      try { saved = await saveMilestone(row, await this.token()); }
      catch (e) { this.formError('No se guardó el hito: ' + e.message); return; }
    }
    const list = D.analytics_milestones || (D.analytics_milestones = []);
    const i = list.findIndex((x) => x.id === saved.id);
    if (i >= 0) list[i] = saved; else list.push(saved);
    delete D._ms;
    if (this.msEdit === ed) this.msEdit = null;
    this.setState({ calDay: saved.day.slice(0, 10), calMonth: saved.day.slice(0, 7) });
    UI.toast(S.mode !== 'live' ? 'Hito anotado sólo en el ejemplo: se pierde al recargar' : 'Hito guardado');
  }
  // El error va dentro del formulario, junto al botón, sin tocar lo escrito.
  formError(t) { const e = this.dlg.querySelector('[data-err]'); if (e) { e.textContent = t; e.scrollIntoView({ block: 'nearest' }); } else UI.toast(t, { err: true }); }
  // Sistema › Alertas por correo: pide a Supabase un correo de prueba (v29).
  async testAlert(btn) {
    if (this.state.mode !== 'live') { this.setState({ notice: 'Con los datos de ejemplo no se mandan correos.' }); return; }
    if (btn) btn.disabled = true;
    this._tmpNotice = true;
    let r;
    try { r = await testAlert(await this.token()); }
    catch (e) { this.setState({ notice: 'No se mandó la prueba: ' + e.message }); return; }
    const M = { sent: 'Correo de prueba pedido a Resend para ' + r.sent + (r.sent === 1 ? ' destinatario' : ' destinatarios') + '. Llega en un minuto; si no aparece, revisa spam. En «Ver detalle» de la tarjeta queda si salió (se actualiza cada 10 min).', wait: 'Ya se mandó una prueba hace menos de un minuto. Espera un poco.', no_key: 'Falta guardar la llave de Resend en Supabase (Vault, «analytics_alert_key»).', off: 'Las alertas están apagadas en analytics_alert_config.' };
    this.setState({ notice: M[r.status] || 'Supabase respondió: ' + JSON.stringify(r) });
    window.scrollTo({ top: 0, behavior: UI.smooth() });
  }
  async deleteMs() {
    const m = this.msEdit;
    if (!m || !m.id || !window.confirm('¿Borrar «' + m.title + '»? No se puede deshacer.')) return;
    const S = this.state, D = this.data();
    if (S.mode === 'live') {
      try { await deleteMilestone(m.id, await this.token()); }
      catch (e) { this.formError('No se borró: ' + e.message); return; }
    }
    D.analytics_milestones = (D.analytics_milestones || []).filter((x) => x.id !== m.id);
    delete D._ms;
    if (this.msEdit === m) this.msEdit = null;
    this.render();
    UI.toast('Hito borrado');
  }

  // ── Guía ──────────────────────────────────────────────────────────────
  openGuide(id, q) { this.guide = id ? { id, q: q || '', all: false } : null; this.paintDetail(!!id); }
  paintGuide() {
    const host = this.root.querySelector('[data-glist]');
    if (host) host.innerHTML = guideBody(this.guide);
    const b = this.root.querySelector('[data-act="g-all"]');
    if (b) b.classList.toggle('on', this.guide.all);
  }

  // ── Personas elegidas ──────────────────────────────────────────────────
  openPicker(open) {
    this.picking = open ? { q: '', sel: new Set(this.state.pick) } : null;
    this.paintDetail(open);
  }
  // Coincide con el ID, el correo, el alias, la persona o el iPhone. Varios
  // términos separados por coma o espacio buscan cualquiera (pegar una lista).
  pickHits() {
    const terms = fold(this.picking.q).split(/[\s,;]+/).filter(Boolean);
    const all = people(this.data()).slice().sort((a, b) => (b.tester - a.tester) || String(b.last || '').localeCompare(String(a.last || '')));
    if (!terms.length) return all;
    return all.filter((p) => { const hay = [p.id, p.email, p.alias, p.persona, p.iphone].map(fold); return terms.some((t) => hay.some((h) => h.includes(t))); });
  }
  paintPicker(btn) {
    // Al tocar una fila sólo cambia esa fila: la lista no salta y la marca se anima.
    if (btn) { const on = this.picking.sel.has(btn.dataset.id); btn.classList.toggle('on', on); btn.setAttribute('aria-checked', on); } else { const host = this.dlg.querySelector('[data-plist]'); if (host) host.innerHTML = pickList(this.pickHits(), this.picking.sel); }
    const n = this.dlg.querySelector('[data-pcount]');
    if (n) n.textContent = pickCount(this.picking.sel.size);
  }
  applyPick(ids) { this.picking = null; this.filter({ pick: ids }); }

  // ── Testers ────────────────────────────────────────────────────────────
  editTester(id) { this.editing = id; this.paintDetail(!!id); }
  // El interruptor cambia al instante y se puede deshacer; si no se guardó, vuelve atrás.
  async toggleTester(el) {
    const p = people(this.data()).find((x) => x.id === el.dataset.id);
    if (!p) return;
    const on = !p.tester, set = (v) => { el.classList.toggle('on', v); el.setAttribute('aria-checked', v); };
    set(on);
    const ok = await this.saveTesters([{ install_id: p.id, is_tester: on }], true);
    if (!ok) { if (el.isConnected) set(!on); return; }
    UI.toast((p.alias || p.short) + (on ? ' ahora es tester' : ' ya no es tester') + (this.state.mode === 'demo' ? ' (ejemplo: no se guarda)' : ''), { undo: () => this.saveTesters([{ install_id: p.id, is_tester: !on }]) });
  }
  // La lista de instalaciones se rehace sola al buscar, sin perder el foco del buscador.
  paintRoster() {
    const host = this.root.querySelector('[data-rlist]');
    const c = this.cards.get('roster');
    if (host && c) host.innerHTML = rosterList(c);
  }
  collectTester(form) {
    const f = new FormData(form);
    const txt = (k) => { const v = String(f.get(k) == null ? '' : f.get(k)).trim(); return v || null; };
    const nm = (k) => { const v = txt(k); return v == null || isNaN(+v) ? null : +v; };
    const row = { install_id: this.editing, alias: txt('alias') || '', is_tester: f.get('is_tester') === 'on', test_start: txt('test_start'), age: nm('age') == null ? null : Math.round(nm('age')) };
    ['cohort', 'gender', 'iphone', 'persona', 'notes', 's_tool_before', 's_tool_after', 's_pay', 's_fatal'].forEach((k) => (row[k] = txt(k)));
    ['s_min_before', 's_min_after', 's_pay_amount'].forEach((k) => (row[k] = nm(k)));
    ['s_matches', 's_replaced', 's_recommended'].forEach((k) => { const v = txt(k); row[k] = v == null ? null : v === 'true'; });
    row.updated_at = new Date().toISOString();
    return row;
  }
  // Guarda en analytics_testers (o, con los datos de ejemplo, sólo en memoria).
  async saveTesters(rows, quiet) {
    const S = this.state;
    if (!rows.length || S.mode === 'loading') return false;
    const D = this.data();
    let saved = rows;
    if (S.mode === 'live') {
      try { saved = await upsertTesters(rows, await this.token()); }
      catch (e) { this.formError('No se guardó: ' + e.message); return false; }
    }
    const list = D.analytics_testers || (D.analytics_testers = []);
    saved.forEach((r) => { const t = list.find((x) => x.install_id === r.install_id); if (t) Object.assign(t, r); else list.push(Object.assign({ alias: '', is_tester: true }, r)); });
    delete D._people;
    this._cmp = null;
    this.render();
    if (!quiet) UI.toast(S.mode !== 'live' ? 'Guardado sólo en el ejemplo: se pierde al recargar' : S.aud !== 'all' ? 'Guardado. Toca Actualizar para contarlo en las demás secciones' : 'Guardado');
    return true;
  }
  // Pestaña activa en móvil: las cuatro principales o «Más» para el resto.
  tab() { const id = this.state.section; return MAIN_TABS.includes(id) ? id : 'mas'; }
  // Las hojas del celular se abren y cierran sin volver a dibujar, para que se animen.
  setSheet(open) { this.sheet = open; this.slideSheet('account', open); }
  setFSheet(open, next) { if (open === this.fsheet) return; this.fsheet = open; this.slideSheet('filters', open, next); }
  slideSheet(k, open, next) {
    this.page.querySelectorAll(`[data-sheet="${k}"]`).forEach((x) => { x.classList.toggle('open', open); if (x.classList.contains('m-sheet')) x.inert = !open; });
    this.lock();
    if (!next) this.track(this._pop);
  }
  // El detalle se dibuja aparte, sin rehacer la página (que repetiría las animaciones).
  openDetail(id) { this.detail = id; this.tb = id ? { q: '', col: null, dir: 1 } : null; this.paintDetail(!!id); }
  // El diálogo abierto: su identidad y su HTML.
  dialog() {
    if (this.guide) return { key: 'guide', live: true, html: renderGuide(this.guide), focus: this.state.wide ? '[data-gq]' : '.icon-btn' };
    if (this.msEdit) {
      const D = this.data();
      const cohorts = [...new Set((D.analytics_testers || []).map((t) => t.cohort).concat((D.analytics_milestones || []).map((m) => m.cohort)).filter(Boolean))].sort();
      return { key: 'ms', live: true, html: renderMsEditor(this.msEdit, cohorts), focus: this.state.wide ? 'input[name="title"]' : '.icon-btn' };
    }
    if (this.picking) return { key: 'pick', live: true, html: renderPicker(this.pickHits(), this.picking), focus: this.state.wide ? '[data-pq]' : '.icon-btn' };
    if (this.editing) {
      const all = people(this.data()), p = all.find((x) => x.id === this.editing);
      const opts = (k) => [...new Set(all.map((x) => x[k]).filter(Boolean))].sort();
      if (p) return { key: 'tester', live: true, html: renderEditor(p, { cohort: opts('cohort'), persona: opts('persona') }), focus: this.state.wide ? 'input[name="alias"]' : '.icon-btn' };
      // Cargando o sin sesión la persona no está en los datos: el formulario abierto se queda.
      if (this._dlgKey === 'tester' && !this._leaveDlg) return { key: 'tester', live: true };
      this.editing = null;
    }
    const c = this.detail ? this.cards.get(this.detail) : null;
    if (c && c.type !== 'empty') return { key: 'detail:' + c.id, html: renderDetail(c, !this.state.wide, this.tb), focus: '.dlg-head .icon-btn' };
    this.detail = null;
    return null;
  }
  // `anim`: se acaba de abrir. Sin él es un redibujo de la página (llegaron datos): lo que
  // está abierto se queda como está, y el detalle sólo cambia si cambiaron sus números.
  paintDetail(anim) {
    const host = this.dlg, d = this.dialog();
    if (!d) {
      if (host.firstChild && !this._leaveDlg) {
        const tk = (this._leaveDlg = {});
        UI.leave(host, () => { if (this._leaveDlg === tk) { host.innerHTML = ''; this._leaveDlg = null; } });
        this._dlgKey = null;
      }
      this.lock();
      this.track(this._pop);
      this.refocus();
      return;
    }
    const same = d.key === this._dlgKey && !this._leaveDlg;
    if (!anim && same && (d.live || d.html === this._dlgHtml)) { if (d.key === 'pick') this.paintPicker(); return; }
    if (!same) { this.remember(); this._formMode = this.state.mode; const t = document.getElementById('toast'); if (t) t.replaceChildren(); }
    this._leaveDlg = null;
    const put = () => { const back = UI.scrolls(host); host.innerHTML = d.html; if (same) back(); };
    if (same) UI.keepFocus(host, put); else put();
    this._dlgKey = d.key;
    this._dlgHtml = d.html;
    if (anim) host.querySelectorAll('.dlg,.dlg-back').forEach((x) => x.classList.add('anim-in'));
    this.lock();
    this.track();
    if (!same) { const f = host.querySelector(d.focus) || host.querySelector('.icon-btn'); if (f) f.focus({ preventScroll: true }); }
    this._form = this.formText();
  }
  // La tabla del detalle, con su búsqueda y su orden.
  tableNow() { const c = this.detail && this.cards.get(this.detail); return c ? tableOf(c) : null; }
  paintTable() {
    const t = this.tableNow(), h = this.dlg.querySelector('[data-tbl]');
    if (!t || !h) return;
    UI.keepFocus(this.dlg, () => { const x = (h.querySelector('.tscroll') || {}).scrollLeft || 0; h.innerHTML = tableBody(t, this.tb, !this.state.wide); const n = h.querySelector('.tscroll'); if (n) n.scrollLeft = x; });
  }
  tableText(sep, q) {
    const t = this.tableNow();
    if (!t) return '';
    const rows = tableRows(t, this.tb), cols = t.cols.map((c, j) => exportCol(c.label, rows.map((r) => r.cells[j])));
    return [cols.map((c) => q(c.label))].concat(rows.map((_, i) => cols.map((c) => q(c.vals[i])))).map((r) => r.join(sep)).join('\r\n');
  }
  exportCSV() {
    // Los nombres de comercio los manda cualquiera: una celda que empiece como fórmula se escribe como texto.
    const q = (v) => { let x = typeof v === 'number' ? String(v) : String(v == null ? '' : v); if (typeof v !== 'number' && FORMULA.test(x)) x = "'" + x; return /[",\r\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    const sp = this.span(), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + this.tableText(',', q)], { type: 'text/csv;charset=utf-8' }));
    a.download = ['altanto', this.state.section, this.detail, sp.from, sp.to].join('-') + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    UI.toast('CSV descargado');
  }
  copyTable() {
    const q = (v) => { const x = String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' '); return typeof v !== 'number' && FORMULA.test(x) ? "'" + x.replace(/^["\s]+/, '') : x; };
    (navigator.clipboard ? navigator.clipboard.writeText(this.tableText('\t', q)) : Promise.reject(new Error())).then(() => UI.toast('Tabla copiada: pégala en una hoja de cálculo'), () => UI.toast('No se pudo copiar', { err: true }));
  }
  onScroll() {
    const y = window.scrollY, nav = this.page.querySelector('.m-nav');
    if (nav) nav.classList.toggle('scrolled', y > 30);
    const f = this.page.querySelector('.fbar');
    if (f) f.classList.toggle('stuck', y > 4 && f.getBoundingClientRect().top <= 0);
  }
  // Móvil: tocar o deslizar el dedo sobre las barras o el área recorre el detalle.
  // touch-action: pan-y deja el desplazamiento vertical a la página.
  onPointer(e, kind) {
    if (this.state.wide) return;
    if (kind === 'down') {
      const plot = e.target.closest('[data-plot],[data-area]');
      if (!plot) return;
      try { plot.setPointerCapture(e.pointerId); } catch (_) {}
      this.drag = plot;
    }
    const p = this.drag;
    if (!p) return;
    if (p.hasAttribute('data-area')) { this.areaAt(p, e.clientX); return; }
    const r = p.getBoundingClientRect(), bars = p.querySelectorAll('[data-bar]'), n = bars.length;
    const i = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)));
    if (bars[i]) this.showTip(bars[i]);
  }
  onHover(e) { const bar = e.target.closest('[data-bar]'); if (bar) this.showTip(bar); }
  onMove(e) { if (!this.state.wide) return; const area = e.target.closest('[data-area]'); if (area) this.areaAt(area, e.clientX); }
  onLeave(e) { const p = e.target.closest('[data-plot],[data-area]'); if (p && !p.contains(e.relatedTarget)) this.clearPoint(p); }
  clearPoint(p) { if (p.hasAttribute('data-plot')) this.clearTip(p.closest('[data-card]'), p); else { const hv = p.querySelector('.hv'); if (hv) hv.classList.remove('on'); } }
  // El punto i de un gráfico, con el teclado.
  pointAt(p, i) {
    if (p.hasAttribute('data-plot')) { const b = p.querySelectorAll('[data-bar]')[i]; if (b) this.showTip(b); } else this.areaPoint(p, i);
  }
  showTip(bar) {
    const sec = bar.closest('[data-card]'), plot = bar.closest('[data-plot]');
    const card = sec && this.cards.get(sec.dataset.card);
    if (!card || !card.bars) return;
    const i = +bar.dataset.bar, b = card.bars[i], all = plot.querySelectorAll('[data-bar]');
    all.forEach((x, j) => x.classList.toggle('off', j !== i));
    plot.setAttribute('aria-valuenow', i);
    plot.setAttribute('aria-valuetext', b.tip);
    const tip = sec.querySelector('[data-tip]');
    if (tip) { tip.textContent = b.tip; tip.classList.add('on'); return; }
    const hv = plot.parentElement.querySelector('.hv');
    if (hv) this.placeTip(hv, ((i + 0.5) / all.length) * 100, 100 - parseFloat(b.h), b.tip);
  }
  clearTip(sec, plot) {
    const card = sec && this.cards.get(sec.dataset.card);
    if (!card || !card.bars) return;
    sec.querySelectorAll('[data-bar].off').forEach((b) => b.classList.remove('off'));
    const tip = sec.querySelector('[data-tip]');
    if (tip) { tip.textContent = card.hint; tip.classList.remove('on'); }
    const hv = plot && plot.parentElement.querySelector('.hv');
    if (hv) hv.classList.remove('on');
  }
  // Etiqueta flotante: la fecha arriba y una línea por serie.
  placeTip(hv, x, y, text) {
    const [head, ...rest] = text.split(' · '), tip = hv.querySelector('.hv-tip');
    hv.classList.add('on');
    hv.style.setProperty('--x', x + '%');
    tip.querySelector('small').textContent = rest.length ? head : '';
    tip.querySelector('div').replaceChildren(...(rest.length ? rest : [head]).map((t) => { const b = document.createElement('b'); b.textContent = t; return b; }));
    tip.style.top = y + '%';
    tip.style.transform = 'translate(' + (x < 16 ? -6 : x > 84 ? -94 : -50) + '%,' + (y > 34 ? 'calc(-100% - 12px)' : '12px') + ')';
  }
  // Gráfico de área: línea vertical, un punto por serie y la etiqueta con los valores.
  areaAt(el, x) {
    const n = +el.getAttribute('aria-valuemax') + 1, r = el.getBoundingClientRect();
    this.areaPoint(el, Math.max(0, Math.min(n - 1, Math.round(((x - r.left) / r.width) * (n - 1)))));
  }
  areaPoint(el, i) {
    const sec = el.closest('[data-card]');
    const c = sec && this.cards.get(sec.dataset.card);
    if (!c || !c.pts || !c.pts[i]) return;
    const p = c.pts[i], hv = el.querySelector('.hv');
    el.setAttribute('aria-valuenow', i);
    el.setAttribute('aria-valuetext', c.tips[i]);
    hv.querySelectorAll('.hv-dot').forEach((d, j) => { d.style.top = p.ys[j] + '%'; });
    this.placeTip(hv, p.x, Math.min(...p.ys), c.tips[i]);
  }

  // ── Dibujo ─────────────────────────────────────────────────────────────
  // Arma la sección con los datos en vivo (o los de ejemplo) para el rango elegido.
  view(sec) {
    const S = this.state;
    const loading = S.mode === 'loading';
    const live = S.mode === 'live';
    // Un grupo guardado que ya no existe filtraría todo sin que se note.
    if (!loading && S.cohort && !this.cohorts().includes(S.cohort)) S.cohort = '';
    // Cargando: se arma la sección con los datos de ejemplo sólo para saber la
    // forma de cada tarjeta (barras, ranking o tabla); ningún valor se muestra.
    const data = this.data();
    const today = limaToday();
    const range = S.range;
    const { from, to } = this.span();
    const days = [];
    for (let d = from; d <= to; d = addD(d, 1)) days.push(d);
    const ctx = { D: data, today, start: from, end: to, days, range: days.length, wide: S.wide, aud: S.aud, pick: new Set(S.pick), by: S.by, cohort: S.cohort, cal: { month: this.calMonth(), day: S.calDay, kinds: S.calKinds, auto: S.calAuto } };
    CUR_SEC = sec.id;
    CUR_RANGE = S.range === 'custom' ? null : +S.range;
    const cmp = loading ? null : this.compare(sec, ctx);
    let built;
    let buildError = null;
    try { built = build(sec.id, ctx); } catch (e) { console.error(e); buildError = e; built = { kpis: [], cards: [] }; }
    if (cmp) built.kpis.forEach((k) => { k.cmp = cmp.get(k.label); });
    packCards(built.cards);
    this.cards = new Map(built.cards.map((c) => [c.id, c]));
    const at = S.updatedAt, t = at ? (limaDay(at) === today ? '' : fd(limaDay(at)) + ', ') + HM(at) : '';
    const status = loading ? { dot: 'var(--c-blue)', text: 'Cargando…' } : live ? { dot: S.syncing ? 'var(--c-blue)' : 'var(--pos)', text: S.email + (t ? ' · ' + t : '') + (S.syncing ? ' · actualizando…' : '') } : { dot: 'var(--c-orange)', text: 'Datos de ejemplo' };
    const footer = sec.id === 'caidas' ? 'Funciones outage_* de Supabase sobre la tabla bank_outages de la app. Hora de Lima.' : sec.id === 'pantallas' ? 'Función analytics_screens de Supabase (sql/altanto_analytics_v31_pantallas.sql), en vivo y con el rango elegido. Audiencia: ' + (S.pick.length ? pickCount(S.pick.length) : lab('aud', S.aud)) + '. Hora de Lima; excluye el canal debug.' : sec.own ? 'Tablas reader_* de Supabase (sql/altanto_lectores_v26.sql). La revisión automática corre cada hora y avisa por correo de cada caso nuevo (v30). Qué hacer con cada caso: PROCEDIMIENTO_LECTORES.md.' : (live || loading ? (S.pick.length ? 'En vivo desde las vistas analytics_* de Supabase.' : 'Desde la caché de Supabase, que procesa los eventos nuevos cada 5 minutos y al tocar Actualizar.') : 'Datos de ejemplo con la misma forma que las vistas analytics_*. Entra con una cuenta de analytics_admins para ver los reales.') + ' Audiencia: ' + (S.pick.length ? pickCount(S.pick.length) : lab('aud', S.aud)) + '. Hora de Lima; excluye el canal debug.';
    // Con los datos de ejemplo sólo las secciones por persona cambian con la audiencia.
    const audNote = !live && !loading && (S.aud !== 'all' || S.pick.length) && !PEOPLE_SECTIONS.includes(sec.id) ? 'Con los datos de ejemplo, los filtros de audiencia y de personas sólo cambian Hipótesis, Testers y Monitoreo de comercios. Con datos reales filtran todas las secciones.' : null;
    // La entrada completa sólo corre al cambiar de sección. Con otro rango, otra audiencia o datos
    // nuevos, los números y los gráficos van del valor anterior al nuevo y lo demás no se mueve.
    const secKey = sec.id + '|' + S.wide, dataKey = [from, to, S.aud, S.pick.join(','), S.cohort, S.by, S.mode, at ? +at : '', this.calMonth()].join('|');
    const enter = secKey !== this.secKey;
    this._motion = enter ? 'enter' : dataKey !== this.dataKey ? 'update' : '';
    this.secKey = secKey;
    this.dataKey = dataKey;
    return { loading, live, range, built, buildError, status, footer, enter, audNote };
  }

  // Los KPI de la sección contra el período anterior del mismo largo. Hoy va incompleto: si el
  // rango termina hoy, se compara hasta ayer. Sólo si el período anterior está cargado entero.
  compare(sec, ctx) {
    const C = CMP[sec.id], D = ctx.D;
    // Un grupo de prueba no existía antes de empezar: compararlo contra cero engañaría.
    if (!C || this.state.cohort) return null;
    const a = ctx.start, b = ctx.end === ctx.today ? addD(ctx.today, -1) : ctx.end;
    if (b < a) return null;
    const len = daysBetween(a, b) + 1, pb = addD(a, -1), pa = addD(a, -len);
    const first = (D.analytics_daily_active || []).reduce((m, x) => { const d = String(x.day).slice(0, 10); return !m || d < m ? d : m; }, null);
    if (pa < addD(ctx.today, -89) || !first || first > pa) return null;
    const S = this.state, key = [sec.id, a, b, S.aud, S.pick.join(','), S.mode, S.updatedAt ? +S.updatedAt : ''].join('|');
    if (this._cmp && this._cmp.key === key) return this._cmp.map;
    const map = new Map();
    try {
      const at = (f, t) => { const days = []; for (let d = f; d <= t; d = addD(d, 1)) days.push(d); return new Map(build(sec.id, Object.assign({}, ctx, { start: f, end: t, days, range: days.length })).kpis.map((k) => [k.label, k])); };
      const now = at(a, b), was = at(pa, pb), note = `Del ${fd(a)} al ${fd(b)} contra ${fd(pa)} – ${fd(pb)}`;
      Object.entries(C).forEach(([label, good]) => { const p = was.get(label), k = now.get(label), d = p && k && delta(p, k); if (d) map.set(label, { txt: d.txt, dir: d.dir, tone: !d.dir || good === 'flat' ? 'flat' : (d.dir > 0) === (good === 'up') ? 'good' : 'bad', title: note + ': ' + p.value + ' → ' + k.value }); });
    } catch (e) { console.error(e); }
    this._cmp = { key, map };
    return map;
  }
  cohorts() { return this.state.mode === 'loading' ? [] : [...new Set((this.data().analytics_testers || []).map((t) => t.cohort).filter(Boolean))].sort(); }

  // ── Filtros ────────────────────────────────────────────────────────────
  // Lo que va después de «|» en una etiqueta se esconde cuando la barra se angosta.
  // Control de opciones: la elegida lleva una píldora que se desliza (UI.slideMarks).
  seg(act, label, opts, cur) {
    return `<div class="seg" role="group" aria-label="${esc(label)}" data-mark="${esc(act)}">${opts.map(([v, l, ic]) => { const on = String(v) === String(cur); return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" data-act="${act}" data-n="${esc(v)}"${ic ? ` title="${esc(l)}" aria-label="${esc(l)}"` : l.includes('|') ? ` aria-label="${esc(l.replace('|', ''))}"` : ''}>${on ? '<i class="pill-on"></i>' : ''}<span>${ic ? svg(ic, 16) : l.includes('|') ? `<span>${esc(l.split('|')[0])}<em class="xl">${esc(l.split('|')[1])}</em></span>` : esc(l)}</span></button>`; }).join('')}</div>`;
  }
  themeSeg(text) { return `<div class="theme-seg" data-theme-seg="${text ? 1 : ''}">${this.seg('theme', 'Tema', [['light', 'Claro', text ? '' : 'sun'], ['system', text ? 'Sistema' : 'Igual que el equipo', text ? '' : 'monitor'], ['dark', 'Oscuro', text ? '' : 'moon']], Theme.pref)}</div>`; }
  paintTheme() {
    if (!this.page) return;
    UI.keepFocus(this.page, () => { this.page.querySelectorAll('[data-theme-seg]').forEach((x) => { const t = document.createElement('template'); t.innerHTML = this.themeSeg(!!x.dataset.themeSeg); x.replaceWith(t.content.firstChild); }); });
  }
  // Cuántos filtros están puestos además del rango, y si algo se aparta de lo normal.
  activeFilters() { const S = this.state; return (S.pick.length || S.aud !== 'all' ? 1 : 0) + (S.cohort ? 1 : 0); }
  filterParts(sec) {
    const S = this.state, all = people(this.data()), one = S.pick.length === 1 ? all.find((p) => p.id === S.pick[0]) : null;
    const { from, to } = this.span(), today = limaToday(), lo = addD(today, -89);
    const pl = !S.pick.length ? 'Personas' : one ? one.alias || one.email || one.short : pickCount(S.pick.length);
    const cohorts = this.cohorts(), pm = new Map(all.map((p) => [p.id, p]));
    const step = (act, n, l, off) => `<button class="dstep" data-act="${act}" data-n="${n}" aria-label="${l}" title="${l}"${off ? ' disabled' : ''}>${svg(n < 0 ? 'left' : 'right', 16)}</button>`;
    return {
      // Con personas elegidas, ningún botón de audiencia queda marcado.
      aud: this.seg('aud', 'Audiencia', Object.entries(LBL.aud), S.pick.length ? null : S.aud),
      pick: `<button class="pick-btn${S.pick.length ? ' has' : ''}" data-act="pick" aria-haspopup="dialog" title="Ver sólo a las personas que elijas">${svg('users', 16)}<span>${esc(pl)}</span></button>`,
      range: (short) => this.seg('range', 'Rango', short ? [[1, 'Hoy'], [7, '7 d'], [30, '30 d'], [90, '90 d']] : [[1, 'Hoy'], [7, '7 d|ías'], [30, '30 d|ías'], [90, '90 d|ías']], S.range),
      dates: (act) => `<div class="dates">${sec.asOf ? step('cut', -1, 'Día anterior', to <= lo) : step('shift', -1, 'Rango anterior', from <= lo)}<button class="date-btn${S.range === 'custom' ? ' has' : ''}" data-act="${act}"${act === 'dates' ? ` aria-haspopup="true" aria-expanded="${!!this.pop}"` : ' data-open="1"'}>${svg('calendar', 16)}<span>${esc(sec.asOf ? 'Corte al ' + fd(to) : from === to ? fd(to) : fd(from) + ' – ' + fd(to))}</span>${svg('down', 14)}</button>${sec.asOf ? step('cut', 1, 'Día siguiente', to >= today) : step('shift', 1, 'Rango siguiente', to >= today)}</div>`,
      by: sec.id === 'hipotesis' ? this.seg('by', 'Desglose', Object.entries(LBL.by), S.by) : '',
      cohort: PEOPLE_SECTIONS.includes(sec.id) && cohorts.length ? `<select class="sel${S.cohort ? ' has' : ''}" data-ch="cohort" aria-label="Grupo de prueba"><option value="">Todos los grupos</option>${cohorts.map((c) => `<option${c === S.cohort ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>` : '',
      // Las personas elegidas, como fichas que se quitan de a una.
      chips: S.pick.length ? `<div class="pick-chips">${S.pick.slice(0, 8).map((id) => { const p = pm.get(id); return `<button class="pchip" data-act="p-drop" data-id="${esc(id)}" title="Quitar">${esc(p ? p.alias || p.email || p.short : String(id).slice(0, 8))}${svg('close', 12)}</button>`; }).join('')}${S.pick.length > 8 ? `<span class="pchip more">+${S.pick.length - 8}</span>` : ''}</div>` : '',
      // Siempre ocupa su lugar: si apareciera y desapareciera, la barra saltaría.
      dirty: !!(this.activeFilters() || (sec.asOf ? to < today || S.by !== 'persona' : !sec.fixed && S.range !== 30)),
    };
  }
  // Barra de filtros del escritorio: una sola fila que se queda arriba al bajar.
  filterBar(sec) {
    if (sec.noAud) return '';
    const f = this.filterParts(sec);
    return `<div class="fbar${f.cohort ? ' tight' : ''} anim" style="--i:1"><div class="fbar-row"><div class="fgrp">${f.aud}${f.pick}${f.cohort}</div><div class="fgrp end">${sec.fixed ? `<span class="fixed-note">${svg('clock', 14)}Esta sección no usa el rango</span>` : (sec.asOf ? '' : f.range(false)) + f.dates('dates')}<button class="round sm" data-act="reset" title="Restablecer filtros" aria-label="Restablecer filtros"${f.dirty ? '' : ' disabled'}>${svg('undo', 15)}</button><button class="round sm" data-act="share" title="Copiar enlace a esta vista" aria-label="Copiar enlace a esta vista">${svg('link', 15)}</button><div class="dt-pop${this.pop ? ' open' : ''}" data-pop role="group" aria-label="Elegir fechas">${this.pop ? this.datesBox() : ''}</div></div></div>${f.by || f.chips ? `<div class="fbar-row sub">${f.by ? `<span class="fl">Desglose</span>${f.by}` : ''}${f.chips}</div>` : ''}</div>`;
  }
  // En el celular: rango y fechas a la vista; lo demás, en la hoja «Filtros».
  filterBarM(sec) {
    if (sec.noAud) return '';
    const f = this.filterParts(sec), n = this.activeFilters();
    const btn = `<button class="m-fbtn${n ? ' has' : ''}" data-act="fsheet" data-open="1" aria-haspopup="dialog">${svg('sliders', 16)}<span>${sec.fixed ? 'Audiencia' : 'Filtros'}</span>${n ? `<b>${n}</b>` : ''}</button>`;
    return `<div class="m-pad m-ctl anim" style="--i:1"><div class="m-ctl-row">${sec.fixed || sec.asOf ? '' : f.range(true)}${sec.asOf ? f.dates('fsheet') : ''}${btn}</div>${sec.fixed || sec.asOf ? '' : f.dates('fsheet')}${f.chips}</div>`;
  }
  filterSheet(sec) {
    if (sec.noAud) return '';
    const f = this.filterParts(sec), o = this.fsheet, grp = (l, h) => (h ? `<div class="fs-g"><div class="fs-l">${l}</div>${h}</div>` : '');
    return `<div class="m-backdrop${o ? ' open' : ''}" data-sheet="filters" data-act="fsheet" data-open="0"></div>
      <div class="m-sheet m-filters${o ? ' open' : ''}" data-sheet="filters" role="dialog" aria-modal="true" aria-label="Filtros"${o ? '' : ' inert'}>
        <div class="m-grabber"></div>
        <div class="m-sheet-head"><div class="m-sheet-title">Filtros</div><button class="m-done" data-act="fsheet" data-open="0">Listo</button></div>
        ${grp('Audiencia', f.aud + f.pick + f.chips)}${grp('Grupo de prueba', f.cohort)}${grp('Desglose', f.by)}${sec.fixed ? '' : grp(sec.asOf ? 'Fecha de corte' : 'Fechas', this.datesBox())}
        <div class="m-sheet-actions"><button class="m-btn" data-act="share">Copiar enlace</button><button class="m-btn" data-act="reset"${f.dirty ? '' : ' disabled'}>Restablecer</button></div>
      </div>`;
  }

  // Todo dibujo pasa por aquí: conserva foco y desplazamiento, y decide qué se anima.
  render() {
    if (this.state.mode === 'loading') this.detail = null;
    this.root.className = this.state.wide ? 'app' : 'app m';
    if (this.state.wide && (this.sheet || this.fsheet)) { this.sheet = this.fsheet = false; this.track(); }
    const page = this.page;
    UI.keepFocus(this.root, () => {
      const was = UI.snapshot(page), back = UI.scrolls(page);
      this._motion = '';
      if (this.state.wide) this.renderDesktop(); else this.renderMobile();
      // Lectores, Pantallas y Caídas dibujan su parte en su propio elemento, que se muda a [data-own].
      const host = page.querySelector('[data-own]');
      const mod = host && { lectores: window.LX, pantallas: window.PX, caidas: window.CX }[host.dataset.own];
      if (mod) mod.mount(host, this);
      if (this._motion === 'enter') { was.on.forEach((_, k) => { if (k !== 'side') was.on.delete(k); }); UI.reveal(page); } else { back(); if (this._motion === 'update') UI.morph(page, was); }
      UI.slideMarks(page, was);
    });
    this.onScroll();
    this.lock();
    this.paintDetail(false);
  }

  // En Motor de correo: un acceso a Lectores, con los casos nuevos si ya se leyeron.
  lxLink(sec) {
    if (sec.id !== 'correo') return '';
    const n = window.LX ? window.LX.openCount() : null;
    return `<div class="datasrc"><span class="ds-main"><span class="dot" style="background:${n ? 'var(--c-orange)' : 'var(--c-blue)'}"></span><b>Lectores</b><span>Qué movimientos lee cada banco, qué está pendiente y los bancos o plantillas por revisar.</span></span><button class="ds-link${n ? ' warn' : ''}" data-act="go" data-id="lectores">${n ? esc(n + ' por revisar en Lectores') : 'Abrir Lectores'}</button></div>`;
  }

  notices(S, audNote, buildError) {
    return `${S.notice ? `<div class="notice" role="alert">${svg('alert', 17)}<span>${esc(S.notice)}</span><button class="nx" data-act="nx" aria-label="Cerrar aviso">${svg('close', 14)}</button></div>` : ''}${audNote ? `<div class="notice soft">${svg('eye', 17)}<span>${esc(audNote)}</span></div>` : ''}${buildError ? `<div class="notice" role="alert">${svg('alert', 17)}<span>No se pudo armar esta sección: ${esc(buildError.message)}</span></div>` : ''}`;
  }

  renderDesktop() {
    const S = this.state;
    const sec = SECTIONS.find((s) => s.id === S.section) || SECTIONS[0];
    const { loading, live, built, buildError, status, footer, enter, audNote } = this.view(sec);
    document.title = sec.label + ' · AlTanto Analytics';
    const grouped = SEC_GROUPS.map((g) => ({ label: g.label, list: g.ids.map((id) => SECTIONS.find((s) => s.id === id)).filter(Boolean) }));
    const group = grouped.find((g) => g.list.some((s) => s.id === sec.id));
    const mini = this.sideMini();
    this._mini = mini;
    const side = grouped.map((g) => `<div class="side-group"><div class="side-title">${esc(g.label)}</div>${g.list.map((s) => `<button class="side-item${s.id === sec.id ? ' on' : ''}" data-act="go" data-id="${esc(s.id)}"${mini ? ` title="${esc(s.label)}"` : ''} aria-current="${s.id === sec.id ? 'page' : 'false'}">${s.id === sec.id ? '<i class="pill-on"></i>' : ''}${svg(SEC_ICON[s.id] || 'chart', 18)}<span>${esc(s.label)}</span>${this.badge(s.id)}</button>`).join('')}</div>`).join('');
    const who = live && S.email ? S.email.trim()[0].toUpperCase() : '';

    this.page.innerHTML = `
      <div class="frame${mini ? ' mini' : ''}">
        <aside class="side" aria-label="Secciones">
          <div class="side-brand"><img class="logo" src="icons/icon-192.png" alt=""><div class="brand-name">AlTanto<span>Analytics</span></div></div>
          <button class="side-search" data-act="secmenu" aria-haspopup="dialog" title="Buscar (${UI.isMac ? '⌘' : 'Ctrl'} K)" aria-label="Buscar en el panel">${svg('search', 17)}<span>Buscar</span><kbd>${UI.isMac ? '⌘' : 'Ctrl'} K</kbd></button>
          <nav class="side-nav" data-side data-mark="side">${side}</nav>
          <button class="side-toggle" data-act="side-mini" aria-label="${mini ? 'Mostrar el menú completo' : 'Achicar el menú'}" title="${mini ? 'Mostrar el menú completo' : 'Achicar el menú'}">${svg(mini ? 'right' : 'left', 16)}<span>Achicar menú</span></button>
        </aside>
        <div class="shell${enter ? ' enter' : ''}">
          <header class="top anim" style="--i:0">
            <div class="crumb">${group ? `<span>${esc(group.label)}</span>${svg('right', 14)}` : ''}<b>${esc(sec.label)}</b></div>
            <div class="top-right">
              ${this.themeSeg()}
              <div class="status-pill" title="${esc(status.text)}"><span class="dot" style="background:${status.dot}"></span><span class="status-text">${esc(status.text)}</span></div>
              ${S.mode === 'demo' && !this.forceDemo ? `<button class="pill primary" data-act="login">Entrar con Google</button>` : ''}
              ${live || loading ? `<button class="round" data-act="reload" title="Actualizar" aria-label="Actualizar"${loading ? ' disabled' : ''}>${svg('refresh', 17)}</button><button class="round" data-act="logout" title="Salir" aria-label="Salir">${svg('logout', 17)}</button>` : ''}
              ${who ? `<div class="avatar" title="${esc(S.email)}">${esc(who)}</div>` : ''}
            </div>
          </header>
          <section class="hero anim" style="--i:0"><div class="h1-row"><h1>${esc(sec.label)}</h1><button class="help-btn" data-act="guide" aria-label="Guía de ${esc(sec.label)}" title="Qué significa cada cosa">?</button></div><div class="desc">${esc(sec.desc)}</div></section>
          ${this.filterBar(sec)}
          ${this.notices(S, audNote, buildError)}
          ${this.dataStrip(sec)}
          ${this.lxLink(sec)}
          ${sec.own ? `<div data-own="${esc(sec.id)}"></div>` : `<section class="kpis n${built.kpis.length}" aria-label="Indicadores"${loading ? ' aria-busy="true"' : ''}>${built.kpis.map((k, i) => (loading ? renderKpiSkeleton(k, i + 2) : renderKpi(k, i + 2))).join('')}</section>
          <section class="grid"${loading ? ' aria-busy="true"' : ''}>${built.cards.map((c, i) => (loading ? renderCardSkeleton(c, i + 4) : renderCard(c, false, i + 4))).join('')}</section>`}
          <div class="footer">${esc(footer)}</div>
        </div>
      </div>`;
    // El menú lateral no salta al volver a dibujar, y la sección abierta siempre se ve.
    const sn = this.page.querySelector('[data-side]'), on = sn && sn.querySelector('.on');
    if (sn) {
      if (this._sideY != null) sn.scrollTop = this._sideY;
      const edge = () => { this._sideY = sn.scrollTop; sn.classList.toggle('has-more', sn.scrollTop + sn.clientHeight < sn.scrollHeight - 6); };
      if (on) { const a = on.offsetTop, h = on.offsetHeight; if (a < sn.scrollTop + 8) sn.scrollTop = a - 34; else if (a + h > sn.scrollTop + sn.clientHeight - 30) sn.scrollTop = a + h - sn.clientHeight + 44; }
      edge();
      sn.addEventListener('scroll', edge, { passive: true });
    }
  }
  // Cuántas cosas esperan en una sección: caídas abiertas, casos de Lectores y chequeos de Sistema.
  badge(id) {
    const n = this.badgeN(id);
    return n ? `<span class="side-badge" aria-label="${n} por revisar">${n}</span>` : '';
  }
  badgeN(id) {
    if (id === 'caidas') return window.CX ? window.CX.openCount() || 0 : 0;
    if (id === 'lectores') return window.LX ? window.LX.openCount() || 0 : 0;
    if (id !== 'sistema' || this.state.mode === 'loading') return 0;
    const sys = this.data()._system;
    return sys && sys.detail ? sysChecks(sys, limaToday()).filter((c) => c.key !== 'backup' && (c.state === 'bad' || c.state === 'warn')).length : 0;
  }

  // ── Móvil (< 900 px): app de iPhone con barra de pestañas ──────────────
  renderMobile() {
    const S = this.state;
    if (S.mode === 'demo' && !this.forceDemo && !S.demoChosen) {
      document.title = 'AlTanto Analytics';
      this.page.innerHTML = `<div class="m-login">
        <div class="m-login-top">${this.themeSeg()}</div>
        <div class="m-login-hero">
          <img class="m-logo" src="icons/icon-512.png" alt="">
          <div class="m-login-titles"><div class="m-login-name">AlTanto</div><div class="m-login-sub">Analytics</div></div>
        </div>
        <div class="m-login-actions">
          ${S.notice ? `<div class="notice">${esc(S.notice)}</div>` : ''}
          <button class="m-btn primary" data-act="login">Entrar con Google</button>
          <button class="m-btn link" data-act="demo">Ver datos de ejemplo</button>
          <div class="m-login-note">Los datos reales necesitan una cuenta en analytics_admins.</div>
        </div>
      </div>`;
      return;
    }

    const sec = SECTIONS.find((s) => s.id === S.section) || null;
    const tab = this.tab();
    const { loading, live, built, buildError, status, footer, enter, audNote } = this.view(sec || SECTIONS[0]);
    const short = loading ? 'Cargando' : live ? 'En vivo' : 'Ejemplo';
    const dot = (c) => `<span class="dot" style="background:${c}"></span>`;
    const chev = '<span class="m-chev"></span>';
    document.title = (sec ? sec.label : 'Más') + ' · AlTanto Analytics';

    let body;
    if (sec) {
      body = `<div class="m-head anim" style="--i:0"><div class="h1-row"><h1>${esc(sec.label)}</h1><button class="help-btn" data-act="guide" aria-label="Guía de ${esc(sec.label)}">?</button></div><div class="desc">${esc(sec.desc)}</div></div>
        ${this.filterBarM(sec)}
        ${S.notice || audNote || buildError ? `<div class="m-pad m-notes">${this.notices(S, audNote, buildError)}</div>` : ''}
        ${this.dataStrip(sec) ? `<div class="m-pad">${this.dataStrip(sec)}</div>` : ''}
        ${this.lxLink(sec) ? `<div class="m-pad">${this.lxLink(sec)}</div>` : ''}
        ${sec.own ? `<div class="m-pad" data-own="${esc(sec.id)}"></div>` : `<div class="kpis m-pad"${loading ? ' aria-busy="true"' : ''}>${built.kpis.map((k, i) => (loading ? renderKpiSkeleton(k, i + 2) : renderKpi(k, i + 2, true))).join('')}</div>
        <div class="grid m-pad"${loading ? ' aria-busy="true"' : ''}>${built.cards.map((c, i) => (loading ? renderCardSkeleton(c, i + 4) : renderCard(c, true, i + 4))).join('')}</div>`}
        <div class="footer m-pad">${esc(footer)}</div>`;
    } else {
      const groups = SEC_GROUPS.map((g) => ({ label: g.label, list: g.ids.filter((id) => !MAIN_TABS.includes(id)).map((id) => SECTIONS.find((s) => s.id === id)).filter(Boolean) })).filter((g) => g.list.length);
      body = `<div class="m-head anim" style="--i:0"><h1>Más</h1></div>
        <div class="m-pad anim" style="--i:0"><button class="m-search" data-act="secmenu">${svg('search', 18)}<span>Sección, métrica o persona</span></button></div>
        ${S.notice ? `<div class="m-pad">${this.notices(S)}</div>` : ''}
        ${groups.map((g, gi) => `<div class="m-gtitle anim" style="--i:${gi + 1}">${esc(g.label)}</div><div class="m-group anim" style="--i:${gi + 1}">${g.list.map((s) => `<button class="m-row" data-act="go" data-id="${esc(s.id)}">
          <span class="m-badge">${svg(SEC_ICON[s.id] || 'chart', 18)}</span>
          <span class="m-row-text"><span class="m-row-title">${esc(s.label)}</span><span class="m-row-sub">${esc(s.desc)}</span></span>${this.badge(s.id)}${chev}
        </button>`).join('')}</div>`).join('')}
        <div class="m-group anim" style="--i:${groups.length + 1}"><button class="m-row m-account" data-act="sheet" data-open="1">${dot(status.dot)}<span class="m-row-title grow">${esc(status.text)}</span><span class="m-row-aside">Cuenta</span>${chev}</button></div>
        <div class="m-foot">Hora de Lima · semana desde el lunes · sin canal debug</div>`;
    }

    const tabs = [
      ['resumen', 'Resumen', '<span class="ic-bars"><i></i><i></i><i></i></span>'],
      ['hipotesis', 'Hipótesis', '<span class="ic-target"><i></i></span>'],
      ['testers', 'Testers', '<span class="ic-users"><i></i><i></i></span>'],
      ['activacion', 'Activación', '<span class="ic-grid"><i></i><i></i><i></i><i></i></span>'],
      ['mas', 'Más', '<span class="ic-dots"><i></i><i></i><i></i></span>'],
    ];

    const dotMore = SEC_GROUPS.some((g) => g.ids.some((id) => !MAIN_TABS.includes(id) && this.badgeN(id)));
    this.page.innerHTML = `
      <main class="m-scroll${enter ? ' enter' : ''}">${body}</main>
      <header class="m-nav${window.scrollY > 30 ? ' scrolled' : ''}">
        <div class="m-nav-row">
          <div>${tab === 'mas' && sec ? `<button class="m-back" data-act="go" data-id="mas"><span></span>Más</button>` : ''}</div>
          <div class="m-nav-title">${esc(sec ? sec.label : 'Más')}</div>
          <div class="m-nav-right"><button class="m-chip" data-act="sheet" data-open="1">${dot(status.dot)}${short}</button></div>
        </div>
      </header>
      <nav class="m-tabs" aria-label="Secciones">${tabs.map(([id, label, ic]) => `<button class="${id === tab ? 'on' : ''}" data-act="tab" data-id="${id}"${id === tab ? ' aria-current="page"' : ''}>${ic}${label}${id === 'mas' && dotMore ? '<i class="tab-dot" aria-label="Hay algo por revisar"></i>' : ''}</button>`).join('')}</nav>
      ${sec ? this.filterSheet(sec) : ''}
      <div class="m-backdrop${this.sheet ? ' open' : ''}" data-sheet="account" data-act="sheet" data-open="0"></div>
      <div class="m-sheet${this.sheet ? ' open' : ''}" data-sheet="account" role="dialog" aria-modal="true" aria-label="Cuenta"${this.sheet ? '' : ' inert'}>
        <div class="m-grabber"></div>
        <div class="m-sheet-head"><div class="m-sheet-title">Cuenta</div><button class="m-done" data-act="sheet" data-open="0">Listo</button></div>
        <div class="m-status">${dot(status.dot)}<span>${esc(status.text)}</span></div>
        ${S.mode === 'demo' ? `<button class="m-btn primary" data-act="login">Entrar con Google</button>` : `<div class="m-sheet-actions"><button class="m-btn" data-act="reload"${loading ? ' disabled' : ''}>Actualizar</button><button class="m-btn danger" data-act="logout">Salir</button></div>`}
        <div class="fs-g"><div class="fs-l">Tema</div>${this.themeSeg(true)}</div>
        <div class="m-sheet-foot">${esc(footer)}</div>
      </div>`;
  }
}

const MAIN_TABS = ['resumen', 'hipotesis', 'testers', 'activacion'];
// Cómo se agrupan las secciones en el menú, en «Todas» y en «Más».
const SEC_GROUPS = [
  { label: 'Prueba con usuarios', ids: ['resumen', 'hipotesis', 'testers', 'bitacora'] },
  { label: 'Uso del producto', ids: ['activacion', 'uso', 'pantallas', 'adopcion'] },
  { label: 'Correo y clasificación', ids: ['correo', 'lectores', 'caidas', 'clasificacion', 'comercios', 'monitoreo', 'suscripciones'] },
  { label: 'Negocio y calidad', ids: ['pro', 'calidad', 'versiones'] },
  { label: 'Panel', ids: ['sistema'] },
];
// Ícono de cada sección en el menú lateral.
const SEC_ICON = { resumen: 'chart', hipotesis: 'target', testers: 'users', bitacora: 'calendar', activacion: 'trend', uso: 'activity', pantallas: 'eye', adopcion: 'sliders', correo: 'mail', lectores: 'book', caidas: 'alert', clasificacion: 'tag', comercios: 'store', monitoreo: 'bell', suscripciones: 'repeat', pro: 'star', calidad: 'zap', versiones: 'layers', sistema: 'monitor' };
// Lo que encuentra el buscador (Ctrl K): secciones, términos de la guía, personas y acciones.
const ACTIONS = [
  ['theme-light', 'Tema claro', 'sun'], ['theme-dark', 'Tema oscuro', 'moon'], ['theme-system', 'Tema igual que el equipo', 'monitor'],
  ['r7', 'Últimos 7 días', 'calendar'], ['r30', 'Últimos 30 días', 'calendar'], ['r90', 'Últimos 90 días', 'calendar'],
  ['reset', 'Restablecer filtros', 'close'], ['share', 'Copiar enlace a esta vista', 'link'], ['reload', 'Actualizar los datos', 'refresh'], ['guide', 'Abrir la guía de esta sección', 'book'],
];
function secMenuList(cur, q, ppl) {
  const f = fold((q || '').trim()), GD = G();
  const row = (attrs, ic, title, sub, on) => `<button class="sm-item${on ? ' on' : ''}" ${attrs}><span class="sm-ic">${svg(ic, 18)}</span><span class="sm-tx"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</span></button>`;
  const group = (label, rows, cls) => (rows.length ? `<div class="sm-group${cls || ''}"><div class="sm-title">${esc(label)}</div>${rows.join('')}</div>` : '');
  const secs = SEC_GROUPS.map((g) => group(g.label, g.ids.map((id) => SECTIONS.find((s) => s.id === id)).filter(Boolean).map((s) => row(`data-act="go" data-id="${esc(s.id)}"`, SEC_ICON[s.id] || 'chart', s.label, s.desc, s.id === cur)))).join('');
  const acts = ACTIONS.filter((a) => !f || fold(a[1]).includes(f)).map((a) => row(`data-act="cmd" data-id="${a[0]}"`, a[2], a[1], ''));
  if (!f) return secs + group('Acciones', acts, ' wide');
  // Primero lo que empieza como lo escrito: «DAU» antes que «DAU / MAU».
  const rank = (t) => (fold(t) === f ? 0 : fold(t).startsWith(f) ? 1 : fold(t).includes(f) ? 2 : 3);
  const hits = SECTIONS.filter((s) => fold(s.label + ' ' + s.desc).includes(f)).sort((a, b) => rank(a.label) - rank(b.label)).map((s) => row(`data-act="go" data-id="${esc(s.id)}"`, SEC_ICON[s.id] || 'chart', s.label, s.desc, s.id === cur));
  const terms = SECTIONS.flatMap((s) => ((GD[s.id] || {}).terms || []).map((x) => ({ s, t: x.t, d: x.d }))).filter((x) => fold(x.t).includes(f)).sort((a, b) => rank(a.t) - rank(b.t)).slice(0, 8);
  const who = (ppl || []).filter((p) => [p.id, p.email, p.alias, p.persona].some((v) => fold(v).includes(f))).slice(0, 6);
  const html = group('Secciones', hits, ' wide') + group('Métricas y conceptos', terms.map((x) => row(`data-act="term" data-id="${esc(x.s.id)}" data-t="${esc(x.t)}"`, 'chart', x.t, x.s.label + ' · ' + x.d)), ' wide')
    + group('Ver sólo a una persona', who.map((p) => row(`data-act="only" data-id="${esc(p.id)}"`, 'users', p.alias || p.email || p.short, [p.short, p.email, p.persona].filter(Boolean).join(' · '))), ' wide') + group('Acciones', acts, ' wide');
  return html || `<div class="empty">Nada coincide con «${esc(q)}».</div>`;
}
const pickCount = (n) => n + (n === 1 ? ' persona' : ' personas');

// Hoja para elegir personas por ID, correo o alias (una o varias).
function renderPicker(hits, st) {
  return `<div class="dlg-back" data-act="p-close"></div>
    <div class="dlg pick-dlg" role="dialog" aria-modal="true" aria-label="Elegir personas">
      <div class="dlg-head">
        <div class="card-titles"><div class="dlg-kicker">Filtro</div><div class="dlg-title">Elegir personas</div><div class="card-sub">Busca por ID, correo, alias o user persona. Para elegir varias de una vez, pega una lista separada por comas o espacios y toca «Elegir los resultados».</div></div>
        <button class="icon-btn" data-act="p-close" aria-label="Cerrar">${svg('close', 18)}</button>
      </div>
      <div class="pick-tools"><input class="roster-q" type="search" data-pq value="${esc(st.q)}" placeholder="ID, correo, alias…" aria-label="Buscar personas"><button class="pill ghost small" data-act="p-all">Elegir los resultados</button><button class="pill ghost small" data-act="p-clear">Ninguna</button></div>
      <div class="dlg-body"><div data-plist>${pickList(hits, st.sel)}</div></div>
      <div class="pick-foot"><span data-pcount>${esc(pickCount(st.sel.size))}</span><button class="pill ghost" data-act="p-close">Cancelar</button><button class="pill primary" data-act="p-apply">Aplicar</button></div>
    </div>`;
}
function pickList(hits, sel) {
  if (!hits.length) return '<div class="empty">Nadie coincide con la búsqueda.</div>';
  const max = 300;
  return `<div class="pick-list">${hits.slice(0, max).map((p) => { const on = sel.has(p.id); return `<button class="pk${on ? ' on' : ''}" data-act="p-toggle" data-id="${esc(p.id)}" role="checkbox" aria-checked="${on}">
      <span class="pk-box">${svg('check', 14)}</span>
      <span class="pk-main"><span class="pk-title"><code>${esc(p.short)}</code>${p.alias ? `<b>${esc(p.alias)}</b>` : ''}${p.tester ? '<span class="pk-tag">Tester</span>' : ''}</span><span class="pk-sub">${esc([p.email, p.persona, p.iphone, p.channel ? lab('channel', p.channel) : ''].filter(Boolean).join(' · ') || '—')}</span></span>
      <span class="pk-days">${esc(p.last ? fd(p.last) : '')}</span>
    </button>`; }).join('')}</div>${hits.length > max ? `<div class="rr-more">Mostrando ${max} de ${hits.length}. Afina la búsqueda.</div>` : ''}`;
}
// Las que se arman persona por persona (v22): cambian con la audiencia también con los datos de ejemplo.
const PEOPLE_SECTIONS = ['hipotesis', 'testers', 'monitoreo'];
let rosterQ = '';

function renderKpi(k, i, mobile) {
  const def = guideDef(k.label), ic = kIcon(k.label), c = k.cmp;
  const label = def ? `<button class="kpi-label" data-act="def" data-t="${esc(k.label)}" title="${esc(def)}">${esc(k.label)}</button>` : `<div class="kpi-label">${esc(k.label)}</div>`;
  return `<div class="kpi anim${ic === 'alert' ? ' watch' : ''}" style="--i:${i}" data-k="${esc(k.label)}"><div class="kpi-top">${label}<span class="kpi-ic">${svg(ic, 16)}</span></div>
    <div class="kpi-row"><div class="kpi-value" data-v="${esc(k.value)}" style="color:${esc(k.color)}">${esc(k.value)}</div>${c ? `<span class="delta ${c.tone}" title="${esc(c.title)}">${c.dir ? `<i class="${c.dir > 0 ? 'up' : 'dn'}"></i>` : ''}${esc(c.txt)}<span class="vh"> contra el período anterior</span></span>` : ''}</div>${k.sub ? `<div class="kpi-sub" title="${esc(k.sub)}">${esc(k.sub)}</div>` : ''}</div>`;
}

// «2026-11-00» tiene la forma de una fecha pero no existe.
const realDay = (x) => { if (!/^\d{4}-\d\d-\d\d$/.test(x || '')) return false; const d = new Date(x + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === x; };
const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5);
// Diferencia entre dos indicadores: puntos para los porcentajes, unidades si los
// números son chicos (de 2 a 3 crashes no es «+50 %») y porcentaje para el resto.
function delta(was, now) {
  const read = (t) => { const m = /^(-?[\d,]*\.?\d+) ?(%|ms|s|min)?$/.exec(String(t == null ? '' : t).trim()); return m ? { v: +m[1].replace(/,/g, '') * (m[2] === 's' ? 1000 : 1), pts: m[2] === '%', n: !m[2] } : null; };
  const a = read(was.value), b = read(now.value);
  if (!a || !b || a.pts !== b.pts) return null;
  // Con el valor sin redondear, si vino: «1.3 s → 1.2 s» puede ser un cambio de 1 %, no de 8 %.
  if (was.raw != null && now.raw != null) { a.v = was.raw; b.v = now.raw; a.n = b.n = false; }
  const d = was.raw != null ? b.v - a.v : r1(b.v - a.v), sign = (x) => (x > 0 ? '+' : '−');
  if (!d) return { txt: 'igual', dir: 0 };
  if (a.pts) return { txt: sign(d) + N(Math.abs(d)) + ' pts', dir: Math.sign(d) };
  if (a.n && Number.isInteger(a.v) && Number.isInteger(b.v) && Math.max(a.v, b.v) < 20) return { txt: sign(d) + N(Math.abs(d)), dir: Math.sign(d) };
  if (!a.v) return null;
  const p = ((b.v - a.v) / a.v) * 100, r = Math.abs(p) < 10 ? r1(p) : Math.round(p);
  return r ? { txt: sign(r) + N(Math.abs(r)) + ' %', dir: Math.sign(r) } : { txt: 'igual', dir: 0 };
}

// Reparte las tarjetas en filas de 12 columnas como lo hace la cuadrícula y estira las de una
// fila incompleta, para que no queden huecos. `s2` es lo mismo en pantallas medianas.
function packCards(cards) {
  const fill = (size) => {
    const rows = [];
    cards.forEach((c) => { const w = size(c); let r = rows.find((x) => x.used + w <= 12); if (!r) rows.push((r = { used: 0, list: [] })); r.used += w; r.list.push([c, w]); });
    const out = new Map();
    rows.forEach((r) => { const even = r.used < 12 && 12 % r.list.length === 0 && r.list.every((x) => x[1] === r.list[0][1]); r.list.forEach(([c, w], i) => out.set(c, even ? 12 / r.list.length : i === r.list.length - 1 ? w + 12 - r.used : w)); });
    return out;
  };
  const S1 = { full: 12, lg: 8, md: 6, sm: 4 }, S2 = { full: 12, lg: 12, md: 6, sm: 6 };
  const a = fill((c) => S1[c.size] || 6), b = fill((c) => S2[c.size] || 6);
  cards.forEach((c) => { c.span = a.get(c); c.span2 = b.get(c); });
}

// Esqueletos: el título de cada tarjeta es fijo de la sección; los valores
// se reemplazan por bloques con brillo de la misma forma.
function renderKpiSkeleton(k, i) {
  return `<div class="kpi anim" style="--i:${i}"><div class="kpi-top"><div class="kpi-label">${esc(k.label)}</div><span class="kpi-ic">${svg(kIcon(k.label), 16)}</span></div><div class="sk sk-value"></div><div class="sk sk-line" style="width:60%"></div></div>`;
}

function renderCardSkeleton(c, i) {
  const t = c.type;
  const lines = (n) => `<div class="sk-rows">${Array.from({ length: n }, (_, j) => `<div class="sk sk-line" style="width:${92 - j * 9}%"></div>`).join('')}</div>`;
  let body;
  if (t === 'bars' || t === 'area') body = `<div class="plot sk-plot">${Array.from({ length: 30 }, (_, j) => `<div class="sk sk-bar" style="height:${35 + 45 * Math.abs(Math.sin(j * 0.7))}%"></div>`).join('')}</div>`;
  else if (t === 'gauge') body = `<div class="gauge"><div class="sk sk-ring"></div></div>${lines(2)}`;
  else if (t === 'tiles') body = `<div class="tiles">${Array.from({ length: Math.min(c.tiles.length, 6) }, () => `<div class="sk sk-tile"></div>`).join('')}</div>`;
  else if (t === 'rings') body = `<div class="rings">${c.rings.map(() => `<div class="ring"><div class="sk sk-circle"></div><div class="sk sk-line" style="width:70%"></div></div>`).join('')}</div>`;
  else if (t === 'mix') body = `<div class="sk sk-mix"></div>${lines(Math.min(Math.max(c.rows.length, 3), 5))}`;
  else if (t === 'table') body = lines(Math.min(Math.max(c.trs.length, 3), 6));
  else body = `<div class="rank">${Array.from({ length: Math.min(Math.max((c.rows || []).length, 3), 6) }, (_, j) => `<div class="rrow"><div class="sk sk-line" style="width:${70 - j * 7}%"></div><div class="sk sk-track"></div></div>`).join('')}</div>`;
  return `<section class="card t-${esc(t)}${c.tone ? ' tone-' + esc(c.tone) : ''} anim" style="--i:${i};--s:${c.span};--s2:${c.span2}">
    <div class="card-head"><h2 class="card-title">${esc(c.title)}</h2></div>${c.sub ? `<div class="card-sub">${esc(c.sub)}</div>` : ''}
    ${body}
  </section>`;
}

const hasDetail = (c) => c.type !== 'empty' && !!(c.detail || c.more > 0 || c.type === 'table');
// Rango en pantalla (1, 7, 30 o 90; null con fechas exactas), para avisar qué tarjetas no lo siguen.
let CUR_RANGE = 30;
const fixedWin = (m) => { const x = /^(\d+) (días|semanas)$/.exec(m || ''); return !!x && !(x[2] === 'días' && +x[1] === CUR_RANGE); };

function renderCard(c, mobile, i) {
  const can = hasDetail(c), meta = c.meta, fix = fixedWin(meta);
  // Un texto largo al lado del título lo aplastaría: va como línea encima.
  const above = meta && (mobile || meta.length > 18);
  const tag = meta ? `<span class="card-meta${fix ? ' fix' : ''}"${fix ? ' title="Esta tarjeta siempre usa esta ventana: no cambia con el rango elegido"' : ''}>${fix ? svg('clock', 13) : ''}${esc(fix ? 'Siempre ' + meta : meta)}</span>` : '';
  return `<section class="card t-${esc(c.type)}${c.tone ? ' tone-' + esc(c.tone) : ''}${c.span >= 8 ? ' wide' : ''} anim" style="--i:${i};--s:${c.span};--s2:${c.span2}" data-card="${esc(c.id)}">
    <div class="card-head"><div class="card-titles">${above ? tag : ''}<h2 class="card-title">${esc(c.title)}</h2></div>
      <div class="card-tools">${above ? '' : tag}${can ? `<button class="icon-btn" data-act="detail" data-id="${esc(c.id)}" aria-label="Ver detalle de ${esc(c.title)}" title="Ver detalle">${svg('arrow', 16)}</button>` : ''}</div>
    </div>
    ${c.sub ? `<div class="card-sub">${esc(c.sub)}</div>` : ''}${c.action ? `<div class="card-act"><button class="pill ghost small" data-act="${esc(c.action.act)}">${esc(c.action.label)}</button></div>` : ''}
    ${renderBig(c)}
    ${renderBody(c, mobile, false)}
    ${can && c.more > 0 ? `<button class="more" data-act="detail" data-id="${esc(c.id)}">Ver ${c.more} más ${svg('arrow', 14)}</button>` : ''}
  </section>`;
}

function renderBig(c) {
  return c.big && c.type !== 'empty' ? `<div class="card-big"><span>${esc(c.big)}</span>${c.bigSub ? `<em>${esc(c.bigSub)}</em>` : ''}</div>` : '';
}

// Detalle: el gráfico en grande y, debajo, la tabla completa.
function renderDetail(c, mobile, tb) {
  const isTable = c.type === 'table';
  const viz = isTable ? '' : `<div class="card dlg-viz t-${esc(c.type)}${c.tone ? ' tone-' + esc(c.tone) : ''}" data-card="${esc(c.id)}">${renderBig(c)}${renderBody(c, mobile, true)}</div>`;
  const d = tableOf(c);
  const tools = d ? `<div class="tb-tools">${d.allTrs.length > 8 ? `<input class="roster-q" type="search" data-tq value="${esc(tb.q)}" placeholder="Buscar en la tabla" aria-label="Buscar en la tabla">` : ''}<button class="pill ghost small" data-act="copy">Copiar</button><button class="pill ghost small" data-act="csv">${svg('download', 14)} CSV</button></div>` : '';
  const sec = d ? `<div class="dlg-sec"><div class="dlg-sec-head">${isTable ? '' : `<h3 class="dlg-sec-title">${esc(c.dtitle)}</h3>`}${tools}</div><div class="card dlg-table${isTable && c.tone ? ' tone-' + esc(c.tone) : ''}" data-tbl>${tableBody(d, tb, mobile)}</div></div>` : '';
  return `<div class="dlg-back" data-act="close"></div>
    <div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(c.title)}">
      <div class="dlg-head">
        <div class="card-titles"><div class="dlg-kicker">Detalle${c.meta ? ' · ' + esc(c.meta) : ''}</div><h2 class="dlg-title">${esc(c.title)}</h2>${c.sub ? `<div class="card-sub">${esc(c.sub)}</div>` : ''}</div>
        <button class="icon-btn" data-act="close" aria-label="Cerrar">${svg('close', 18)}</button>
      </div>
      <div class="dlg-body">${viz}${sec}</div>
    </div>`;
}

// ── Tabla del detalle: buscar, ordenar y exportar ──
// Una tabla se abre entera, o con su propio detalle (más columnas) si lo trae.
const tableOf = (c) => { const d = c.type === 'table' ? c.detail || c : c.detail; return d && d.type === 'table' ? d : null; };
// El valor crudo de una celda: el número si lo tiene (o si el texto es un número), si no el texto.
const cellRaw = (x) => { if (x.n != null) return x.n; const t = String(x.v == null ? '' : x.v); return /^-?[\d,]*\.?\d+$/.test(t) ? +t.replace(/,/g, '') : t === '—' ? '' : t; };
// Lo que una hoja de cálculo podría leer como fórmula, aunque venga detrás de comillas o espacios.
const FORMULA = /^[\s"']*[=+\-@＝＋－＠]/;
// Una columna para exportar: si todas sus celdas son números con unidad, van como número y la
// unidad pasa al encabezado; si no, sale el texto que se ve.
function exportCol(label, cells) {
  const U = { '%': ['%', 1], ms: ['ms', 1], s: ['ms', 1000], min: ['min', 1], KB: ['MB', 1 / 1024], MB: ['MB', 1], GB: ['MB', 1024] };
  const got = cells.map((x) => { const t = String(x.v == null ? '' : x.v).trim(); if (t === '' || t === '—' || t === '·') return null; const m = /^(-?[\d,]*\.?\d+) ?(%|ms|s|min|KB|MB|GB)?$/.exec(t); return m ? { v: +m[1].replace(/,/g, ''), u: m[2] || '' } : false; });
  const real = got.filter(Boolean), fam = new Set(real.map((g) => (g.u ? U[g.u][0] : '')));
  if (got.includes(false) || !real.length || fam.size > 1) return { label, vals: cells.map((x) => (x.v == null || x.v === '—' ? '' : x.v)) };
  const unit = [...fam][0];
  return { label: unit && !label.includes(unit) ? label + ' (' + unit + ')' : label, vals: got.map((g) => (g ? Math.round(g.v * (g.u ? U[g.u][1] : 1) * 1000) / 1000 : '')) };
}
// Clave para ordenar: números, «1.2 s» y «19 %» por su valor; «25 dic» por fecha (los 90 días pueden cruzar el año).
function sortKey(x) {
  const r = cellRaw(x);
  if (typeof r === 'number') return r;
  // «25 dic», «Lun 21 dic» o «25 dic 09:01 p. m.»
  const d = /^(?:\p{L}{3} )?(\d{1,2}) ([a-z]{3})\b(?:\D*(\d{1,2}):(\d\d)(?:\s*([ap])\.)?)?/u.exec(r), mi = d ? MES.indexOf(d[2]) : -1;
  if (mi >= 0) {
    const m0 = +limaToday().slice(5, 7) - 1, h = d[3] ? (d[5] ? (+d[3] % 12) + (d[5] === 'p' ? 12 : 0) : +d[3]) * 60 + +d[4] : 0;
    return (mi > m0 + 1 ? mi - 12 : mi) * 31 + +d[1] + h / 1440;
  }
  const u = /^(-?[\d,]*\.?\d+) ?(%|ms|s|min|h|MB|GB)$/.exec(r);
  if (u) return +u[1].replace(/,/g, '') * ({ s: 1000, min: 60000, h: 36e5, GB: 1024 }[u[2]] || 1);
  return fold(r);
}
function tableRows(t, tb) {
  const q = fold(tb.q.trim());
  const rows = q ? t.allTrs.filter((r) => r.cells.some((x) => fold(x.v).includes(q))) : t.allTrs.slice();
  if (tb.col == null) return rows;
  const k = new Map(rows.map((r) => [r, sortKey(r.cells[tb.col])]));
  // Lo vacío va siempre al final, se ordene como se ordene.
  return rows.sort((a, b) => { const x = k.get(a), y = k.get(b); if (x === '' || y === '') return x === y ? 0 : x === '' ? 1 : -1; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true })) * tb.dir; });
}
function tableBody(t, tb, mobile) {
  const rows = tableRows(t, tb);
  const sort = mobile && t.cols.length > 2 && t.allTrs.length > 4 ? `<div class="m-sort" role="group" aria-label="Ordenar por">${t.cols.map((c, j) => `<button class="kchip${tb.col === j ? ' on' : ''}" data-act="sort" data-col="${j}"${c.align === 'left' ? ' data-text="1"' : ''}>${esc(c.label)}${tb.col === j ? (tb.dir > 0 ? ' ↑' : ' ↓') : ''}</button>`).join('')}</div>` : '';
  const n = tb.q.trim() ? `<div class="tb-n" role="status">${rows.length} de ${t.allTrs.length} filas</div>` : '';
  return n + sort + (rows.length ? renderBody(Object.assign({}, t, { allTrs: rows, tb }), mobile, true) : `<div class="empty">Ninguna fila coincide con «${esc(tb.q)}».</div>`);
}

function renderLegend(c) {
  if (!c.legend.length && !c.avgLabel) return '';
  return `<div class="legend">${c.legend.map((l) => `<div><span class="sw${l.dash ? ' dash' : l.over ? ' over' : ''}" style="--c:${esc(l.c)}"></span><span>${esc(l.label)}</span></div>`).join('')}${c.avgLabel ? `<div><span class="sw avg"></span><span>${esc(c.avgLabel)}</span></div>` : ''}</div>`;
}

const yTicks = (c) => c.ticks.map((y) => `<div class="yt" style="top:${y.top}%"><span>${esc(y.label)}</span></div>`).join('');
function renderBody(c, mobile, full) {
  const t = c.type;
  if (t === 'empty') return `<div class="empty">Sin datos en este rango</div>`;

  if (t === 'bars') {
    return `<div class="chart">
      ${mobile ? `<div class="tip" data-act="tipclear" data-tip>${esc(c.hint)}</div>` : ''}
      <div class="area${full ? ' tall' : ''}"><div class="bars-in">
        ${yTicks(c)}
        <div class="plot" data-plot tabindex="0" role="slider" aria-label="${esc(c.title)}: usa las flechas para recorrerlo" aria-valuemin="0" aria-valuemax="${c.bars.length - 1}" aria-valuenow="${c.bars.length - 1}" aria-valuetext="${esc(c.bars[c.bars.length - 1].tip)}" style="gap:${esc(c.gap)}">${c.bars.map((b, i) => `<div class="bar${b.now ? ' now' : ''}" data-bar="${i}"><div class="stack" style="height:${esc(b.h)};--d:${Math.min(i * 7, 200)}ms">${b.segs.map((s) => `<div style="flex:${+s.f};background:${esc(s.c)}"></div>`).join('')}</div>${b.over.map((o) => `<i class="ov" style="bottom:${+o.y}%;--c:${esc(o.c)}"></i>`).join('')}</div>`).join('')}</div>
        ${mobile ? '' : '<div class="hv bars-hv"><div class="hv-tip"><small></small><div></div></div></div>'}
      </div></div>
      <div class="axis area-axis">${c.axis.map((x) => `<span>${esc(x)}</span>`).join('')}</div>
      ${renderLegend(c)}
    </div>`;
  }

  if (t === 'area') {
    const gid = 'g-' + esc(c.id) + (full ? '-f' : '');
    const c0 = esc(c.lines[0].c);
    return `<div class="chart">
      <div class="area${full ? ' tall' : ''}"><div class="area-in" data-area tabindex="0" role="slider" aria-label="${esc(c.title)}: usa las flechas para recorrerlo" aria-valuemin="0" aria-valuemax="${c.n - 1}" aria-valuenow="${c.n - 1}" aria-valuetext="${esc(c.tips[c.n - 1])}">
        ${yTicks(c)}
        <svg class="area-svg" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${c0};stop-opacity:.28"></stop><stop offset="1" style="stop-color:${c0};stop-opacity:0"></stop></linearGradient></defs>
          ${c.avgY != null ? `<line class="avg-line" x1="0" x2="1000" y1="${(c.avgY * 3).toFixed(1)}" y2="${(c.avgY * 3).toFixed(1)}" vector-effect="non-scaling-stroke"></line>` : ''}
          <path d="${c.areaD}" fill="url(#${gid})"></path>
          ${c.lines.map((l, j) => `<path d="${l.d}" fill="none" class="ln${l.dash ? ' dash' : ''}${j ? ' sub' : ''}" style="stroke:${esc(l.c)}" vector-effect="non-scaling-stroke"></path>`).join('')}
        </svg>
        <div class="hv"><i class="hv-line"></i>${c.lines.map((l) => `<i class="hv-dot" style="border-color:${esc(l.c)}"></i>`).join('')}<div class="hv-tip"><small></small><div></div></div></div>
      </div></div>
      <div class="axis area-axis">${c.axis.map((x) => `<span>${esc(x)}</span>`).join('')}</div>
      ${renderLegend(c)}
    </div>`;
  }

  if (t === 'rank') {
    const rows = full ? c.allRows : c.rows;
    return `<div class="rank${c.ordered ? ' ordered' : ''}" style="--n:${rows.length}">${rows.map((r, i) => `<div class="rrow">
      <div class="rhead"><span class="rlabel">${esc(r.label)}</span><span class="rval">${r.note ? `<span class="rnote">${esc(r.note)}</span>` : ''}<span class="rnum" style="color:${esc(r.tone)}">${esc(r.value)}</span></span></div>
      <div class="track"><div style="width:${+r.w}%;background:${esc(r.c)};--d:${Math.min(i * 25, 200)}ms"></div></div>
    </div>`).join('')}</div>`;
  }

  if (t === 'table') {
    const trs = full ? c.allTrs : c.trs;
    const heat = (x) => (x.heat != null ? `;background:color-mix(in srgb,var(${x.bad ? '--c-orange' : '--c-blue'}) ${Math.round(5 + x.heat * 25)}%,transparent);color:var(--text)` : '');
    const cbar = (x) => (x.bar != null ? `<i class="cbar"><i style="width:${Math.max(2, Math.round(x.bar * 100))}%"></i></i>` : '');
    if (mobile) return mobileTable(c, trs, heat, cbar);
    const tb = c.tb;
    const th = (x, j) => { const on = tb && tb.col === j; return tb ? `<div class="td" role="columnheader" aria-sort="${on ? (tb.dir > 0 ? 'ascending' : 'descending') : 'none'}" style="text-align:${esc(x.align)}"><button class="th-b${on ? ' on' : ''}" data-act="sort" data-col="${j}"${x.align === 'left' ? ' data-text="1"' : ''}>${esc(x.label)}<i>${on ? (tb.dir > 0 ? '↑' : '↓') : '↕'}</i></button></div>` : `<div class="td" role="columnheader" style="text-align:${esc(x.align)}">${esc(x.label)}</div>`; };
    return `<div class="tscroll"><div class="table" role="table" aria-label="${esc(c.title)}" style="min-width:${esc(c.minW)}">
      <div class="tr th" role="row" style="grid-template-columns:${esc(c.grid)}">${c.cols.map(th).join('')}</div>
      ${trs.map((tr) => `<div class="tr" role="row" style="grid-template-columns:${esc(tr.grid)}">${tr.cells.map((td) => `<div class="td" role="cell"${String(td.v).length > 14 ? ` title="${esc(td.v)}"` : ''} style="text-align:${esc(td.align)};color:${esc(td.color)};font-weight:${+td.fw || 400}${heat(td)}">${esc(td.v)}${cbar(td)}</div>`).join('')}</div>`).join('')}
    </div></div>`;
  }

  if (t === 'mix') {
    const rows = full ? c.segs : c.rows;
    return `<div class="mix-bar">${c.segs.map((s) => `<div style="flex:${+s.f} 1 0;background:${esc(s.c)}" title="${esc(s.label)} · ${esc(s.pct)}"></div>`).join('')}</div>
      <div class="mix-rows">${rows.map((s) => `<div class="mix-row"><span class="mix-l"><span class="dot" style="background:${esc(s.c)}"></span><span>${esc(s.label)}</span></span><span class="mix-note">${esc(s.note)}</span><span class="mix-v">${esc(s.value)}</span><span class="mix-p">${esc(s.pct)}</span></div>`).join('')}</div>`;
  }

  if (t === 'gauge') {
    return `<div class="gauge"><svg viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="104" class="g-track"></circle><circle cx="125" cy="125" r="104" class="g-val" pathLength="100" stroke-dasharray="${(+c.value).toFixed(1)} 100"></circle></svg>
      <div class="g-in"><span class="g-num">${esc(c.label)}</span><span class="g-cap">${esc(c.caption)}</span></div></div>
      <div class="g-rows">${c.rows.map((r) => `<div class="g-row"><span><span class="dot" style="background:${esc(r.c)}"></span>${esc(r.label)}</span><b>${esc(r.value)}</b></div>`).join('')}</div>`;
  }

  if (t === 'tiles') {
    const ts = full ? c.allTiles : c.tiles;
    const tag = full ? 'div' : 'button';
    // Columnas según cuántos son, para que no quede uno suelto en la última fila.
    const n = ts.length, cols = n <= 6 ? n : n <= 8 ? 4 : n === 9 ? 5 : n <= 12 ? 6 : 5;
    return `<div class="tiles" style="--cols:${cols}">${ts.map((x, i) => `<${tag} class="tile tile-${esc(x.tone || 'dark')}"${full ? '' : ` data-act="detail" data-id="${esc(c.id)}"`} style="--d:${Math.min(i * 25, 200)}ms">
      <div class="tile-top"><span>${esc(x.kicker)}</span><span class="tile-ic">${svg('arrow', 14)}</span></div>
      <div class="tile-title">${esc(x.title)}</div><div class="tile-sub">${esc(x.sub)}</div>
      <div class="tile-foot"><b>${esc(x.value)}</b><small>${esc(x.foot)}</small></div>
    </${tag}>`).join('')}</div>`;
  }

  if (t === 'rings') {
    return `<div class="rings">${c.rings.map((r) => `<div class="ring"><div class="ring-c"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="32" class="r-track"></circle><circle cx="40" cy="40" r="32" class="r-val" pathLength="100" stroke-dasharray="${r.value.toFixed(1)} 100" style="stroke:${esc(r.c)}"></circle></svg><span>${esc(r.txt)}</span></div><div class="ring-l">${esc(r.label)}</div></div>`).join('')}</div>`;
  }

  // Hipótesis: el valor contra la meta (la rayita), su estado y el desglose.
  if (t === 'hyp') {
    const w = c.value == null ? 0 : Math.max(1, Math.min(100, c.value));
    const gs = full ? c.groups : c.groups.slice(0, 4);
    return `<div class="hyp">
      <div class="hyp-top"><span class="hyp-val">${esc(c.label)}</span><span class="hyp-chip" style="--c:${esc(c.statusC)}"><i></i>${esc(c.status)}</span></div>
      <div class="hyp-metric">${esc(c.metric)}</div>
      <div class="hyp-bar"><i style="width:${w}%;background:${esc(c.statusC)}"></i><b style="left:${Math.min(100, +c.target)}%"></b></div>
      <div class="hyp-foot"><span>${esc(c.targetLabel)}</span><span>${esc(c.nLabel)}</span></div>
      ${gs.length ? `<div class="hyp-groups">${gs.map((g) => `<div class="hyp-g"><span class="hyp-gl">${esc(g.label)}</span><span class="hyp-gn">${esc(g.note)}</span><b style="color:${esc(g.c)}">${esc(g.value)}</b></div>`).join('')}${!full && c.groups.length > gs.length ? `<div class="hyp-gn">y ${c.groups.length - gs.length} grupos más en el detalle</div>` : ''}</div>` : ''}
    </div>`;
  }

  if (t === 'calendar') {
    const wd = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    return `<div class="cal">
      <div class="cal-nav"><button class="dstep" data-act="cal-move" data-n="-1" aria-label="Mes anterior">${svg('left', 16)}</button><button class="pill ghost small" data-act="cal-today">Hoy</button><button class="dstep" data-act="cal-move" data-n="1" aria-label="Mes siguiente">${svg('right', 16)}</button><button class="pill primary small cal-add" data-act="m-new">+ Anotar hito</button></div>
      <div class="cal-grid">${wd.map((d) => `<div class="cal-wd">${d}</div>`).join('')}${c.cells.map((x) => `<button class="cal-cell${x.out ? ' out' : ''}${x.today ? ' today' : ''}${x.sel ? ' sel' : ''}${x.evs.length ? ' has' : ''}" data-act="cal-day" data-d="${esc(x.d)}" aria-label="${esc(fd(x.d))}${x.evs.length ? ', ' + x.evs.length + ' hitos' : ''}"><span class="cal-n">${x.n}</span>${x.evs.slice(0, 4).map((e) => `<span class="cal-ev${e.auto ? ' auto' : ''}" style="--c:${e.c}">${esc(e.title)}</span>`).join('')}${x.evs.length > 4 ? `<span class="cal-more">+${x.evs.length - 4}</span>` : ''}</button>`).join('')}</div>
    </div>`;
  }
  if (t === 'mlist') {
    return `<div class="mlist">${c.groups.map((g) => (g.label ? `<div class="ml-h">${esc(g.label)}</div>` : '') + (g.items.length ? g.items.map((m) => msItem(m, !!c.day)).join('') : `<div class="ml-empty">${c.day ? 'Nada anotado ese día.' : 'Nada todavía.'}</div>`)).join('')}${c.day ? `<button class="pill primary small ml-add" data-act="m-new" data-d="${esc(c.day)}">+ Anotar el ${esc(fd(c.day))}</button>` : ''}</div>`;
  }
  if (t === 'timeline') {
    return `<div class="tl"><div class="tl-filters">${c.kinds.map((k) => `<button class="kchip${k.on ? ' on' : ''}" aria-pressed="${!!k.on}" data-act="cal-kind" data-k="${esc(k.k)}" style="--c:${k.c}"><i></i>${esc(k.label)}<small>${k.n}</small></button>`).join('')}<button class="kchip auto${c.auto ? ' on' : ''}" aria-pressed="${!!c.auto}" data-act="cal-auto">${c.auto ? svg('check', 12) : ''}Automáticos</button></div>
      ${c.items.length ? `<div class="tl-list">${c.items.map((m) => msItem(m, true)).join('')}</div>` : '<div class="empty">Nada con estos filtros.</div>'}</div>`;
  }
  if (t === 'roster') {
    const tf = c.people.filter((p) => p.channel === 'TestFlight' && !p.tester).length;
    return `<div class="roster">
      <div class="roster-tools"><input class="roster-q" type="search" data-q value="${esc(rosterQ)}" placeholder="Busca por ID, correo, alias o persona" aria-label="Buscar instalación">${tf ? `<button class="pill ghost" data-act="mark-tf">Marcar ${tf} de TestFlight</button>` : ''}</div>
      <div data-rlist>${rosterList(c)}</div>
    </div>`;
  }
  return '';
}

// Tabla en el teléfono: una fila corta con lo principal, y el resto al tocarla.
function mobileTable(c, trs, heat, cbar) {
  const cols = c.cols, txt = (td) => `<b style="${td.heat != null ? '' : `color:${esc(td.color)};`}font-weight:${+td.fw || 500}">${esc(td.v)}</b>`;
  // Los 14 días: una tira por persona, sin repetir la etiqueta en cada celda.
  if (c.strip) {
    const hs = cols.map((x, j) => (x.heat ? j : -1)).filter((j) => j >= 0), last = cols.length - 1;
    return `<div class="mstrip"><div class="ms-axis"><span>D1</span><span>D7</span><span>D14</span></div>${trs.map((tr) => `<div class="mstrip-r"><div class="mstrip-h">${txt(tr.cells[0])}<span>${esc(cols[last].label)} ${esc(tr.cells[last].v)}</span></div><div class="mstrip-c" style="grid-template-columns:repeat(${hs.length},1fr)">${hs.map((j) => `<i title="${esc(cols[j].label + ' · ' + tr.cells[j].v)}" class="${tr.cells[j].v === '' ? 'no' : ''}" style="${heat(tr.cells[j]).slice(1)}">${esc(tr.cells[j].v)}</i>`).join('')}</div></div>`).join('')}</div>`;
  }
  const rest = cols.map((x, j) => j).slice(1);
  const key = [rest.find((j) => cols[j].heat), rest.find((j) => cols[j].bar), rest.filter((j) => cols[j].align !== 'left').pop(), rest[rest.length - 1]].find((j) => j != null && j >= 0);
  const main = (tr) => `<span class="mtr-t">${esc(tr.cells[0].v)}</span>${key ? `<span class="mtr-k"${heat(tr.cells[key]) ? ` style="${heat(tr.cells[key]).slice(1)}"` : ''}>${txt(tr.cells[key])}<small>${esc(cols[key].label)}</small></span>` : ''}`;
  const others = rest.filter((j) => j !== key);
  if (others.length <= 2) return `<div class="mtable">${trs.map((tr) => `<div class="mtr"><div class="mtr-s">${main(tr)}${others.length ? `<span class="mtr-2">${others.map((j) => esc(cols[j].label + ' ') + txt(tr.cells[j])).join(' · ')}</span>` : ''}</div></div>`).join('')}</div>`;
  // De resumen, dos datos cortos; los textos largos se leen enteros al abrir.
  const two = others.filter((j) => cols[j].align !== 'left').slice(0, 2).concat(others.filter((j) => cols[j].align === 'left')).slice(0, 2);
  return `<div class="mtable">${trs.map((tr) => `<details class="mtr"><summary class="mtr-s">${main(tr)}<span class="mtr-2">${two.map((j) => esc(cols[j].label + ' ') + txt(tr.cells[j])).join(' · ')}</span></summary><div class="mtr-fields">${others.map((j) => { const td = tr.cells[j]; return `<div class="${cols[j].align === 'left' ? 'wide' : ''}" style="${heat(td).slice(1)}"><span>${esc(cols[j].label)}</span>${txt(td)}${cbar(td)}</div>`; }).join('')}</div></details>`).join('')}</div>`;
}

// Las filas de la lista de instalaciones que coinciden con la búsqueda.
function rosterList(c) {
  const q = fold(rosterQ.trim());
  const hit = c.people.filter((p) => !q || [p.id, p.alias, p.email, p.persona, p.cohort, p.iphone].some((v) => fold(v).includes(q)));
  const max = 200;
  if (!c.people.length && c.total) return '<div class="empty">Ninguna instalación con los filtros elegidos.</div>';
  if (!c.people.length) return `<div class="empty">Todavía no hay instalaciones. Corre sql/altanto_analytics_v22_testers.sql y toca Actualizar.</div>`;
  if (!hit.length) return `<div class="empty">Ninguna instalación coincide con «${esc(rosterQ)}»</div>`;
  return `<div class="rr-list">${hit.slice(0, max).map((p) => `<div class="rr${p.tester ? ' on' : ''}">
      <button class="chk${p.tester ? ' on' : ''}" data-act="t-toggle" data-id="${esc(p.id)}" role="switch" aria-checked="${p.tester}" aria-label="Tester ${esc(p.short)}"><i></i></button>
      <div class="rr-main"><div class="rr-title"><code>${esc(p.short)}</code>${p.alias ? `<b>${esc(p.alias)}</b>` : `<span class="rr-muted">${p.tester ? 'Sin alias' : 'No tester'}</span>`}</div><div class="rr-sub">${esc([p.email, p.persona, p.iphone, p.channel, p.cohort].filter(Boolean).join(' · ') || '—')}</div></div>
      <div class="rr-days">${esc(fd(p.first))} → ${esc(fd(p.last))}<small>${esc(N(p.days))} días con datos</small></div>
      <div class="rr-act"><button class="icon-btn" data-act="only" data-id="${esc(p.id)}" title="Ver sólo a esta persona en todo el panel" aria-label="Ver sólo a ${esc(p.alias || p.short)}">${svg('eye', 16)}</button><button class="pill ghost small" data-act="t-edit" data-id="${esc(p.id)}">Editar</button></div>
    </div>`).join('')}</div>${hit.length > max ? `<div class="rr-more">Mostrando ${max} de ${hit.length}. Busca por el inicio del ID para encontrar a alguien.</div>` : ''}`;
}

// Perfil y encuesta de una instalación, en la misma hoja del detalle.
function renderEditor(p, opts) {
  const s = p.s || {};
  const v = (k) => esc(s[k] == null ? '' : k === 'test_start' ? String(s[k]).slice(0, 10) : s[k]);
  const fld = (label, html, cls) => `<label class="fld${cls ? ' ' + cls : ''}"><span>${esc(label)}</span>${html}</label>`;
  const inp = (k, type, extra) => `<input name="${k}" type="${type || 'text'}" value="${v(k)}"${extra || ''}>`;
  const sel = (k, list) => `<select name="${k}"><option value="">—</option>${list.map(([o, l]) => `<option value="${esc(o)}"${s[k] != null && String(s[k]) === String(o) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const yn = (k) => sel(k, [['true', 'Sí'], ['false', 'No']]);
  const dl = (id, xs) => `<datalist id="${id}">${xs.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>`;
  return `<div class="dlg-back" data-act="t-close"></div>
    <div class="dlg dlg-form" role="dialog" aria-modal="true" aria-label="Editar tester">
      <div class="dlg-head">
        <div class="card-titles"><div class="dlg-kicker">Instalación ${esc(p.short)}${p.iphone ? ' · ' + esc(p.iphone) : ''}${p.channel ? ' · ' + esc(lab('channel', p.channel)) : ''}</div><div class="dlg-title">${esc(p.alias || 'Sin alias')}</div><div class="card-sub">Primer día ${esc(fd(p.first))} · último ${esc(fd(p.last))} · ${esc(N(p.days.size))} días con datos</div></div>
        <button class="icon-btn" data-act="t-close" aria-label="Cerrar">${svg('close', 18)}</button>
      </div>
      <form class="dlg-body" data-form onsubmit="return false">
        <div class="fsec">Perfil</div>
        <div class="fgrid">
          ${fld('Alias', inp('alias', 'text', ' maxlength="40" placeholder="Un alias, no el nombre completo"'))}
          <label class="fld fchk"><input type="checkbox" name="is_tester"${p.tester || !p.saved ? ' checked' : ''}><span>Es tester</span></label>
          ${fld('Grupo de prueba', inp('cohort', 'text', ' list="dl-cohort" maxlength="40" placeholder="Prueba 1"'))}
          ${fld('Día 1 de su prueba', inp('test_start', 'date'), '')}
          ${fld('Edad', inp('age', 'number', ' min="10" max="100" step="1" inputmode="numeric"'))}
          ${fld('Género', sel('gender', Object.entries(LBL.gender)))}
          ${fld('iPhone', inp('iphone', 'text', ' maxlength="40" placeholder="' + esc(devName(p.device) || 'Modelo') + '"'))}
          ${fld('User persona', inp('persona', 'text', ' list="dl-persona" maxlength="40"'))}
          ${fld('Notas', `<textarea name="notes" rows="2" maxlength="500">${v('notes')}</textarea>`, 'wide')}
        </div>
        <div class="fsec">Encuesta y entrevista</div>
        <div class="fgrid">
          ${fld('H1 · Minutos por semana revisando gastos, al empezar', inp('s_min_before', 'number', ' min="0" step="1" inputmode="numeric"'))}
          ${fld('H1 · Lo mismo, el día 14', inp('s_min_after', 'number', ' min="0" step="1" inputmode="numeric"'))}
          ${fld('H8 · ¿Los gastos cuadran con sus registros?', yn('s_matches'))}
          ${fld('H5 · ¿Reemplazó su herramienta?', yn('s_replaced'))}
          ${fld('H5 · Qué usaba antes', inp('s_tool_before', 'text', ' maxlength="60" placeholder="Excel, cuaderno, app del banco…"'))}
          ${fld('H5 · Qué usa ahora', inp('s_tool_after', 'text', ' maxlength="60"'))}
          ${fld('H4 · ¿Pagaría por Premium?', sel('s_pay', Object.entries(LBL.pay)))}
          ${fld('H4 · Cuánto al mes (S/)', inp('s_pay_amount', 'number', ' min="0" step="0.5" inputmode="decimal"'))}
          ${fld('H6 · Si la app dejara de existir…', sel('s_fatal', Object.entries(LBL.fatal)))}
          ${fld('H7 · ¿Habló de la app o la recomendó?', yn('s_recommended'))}
        </div>
        ${dl('dl-cohort', opts.cohort)}${dl('dl-persona', opts.persona)}
        <div class="dlg-err" data-err role="alert"></div>
        <div class="factions"><button type="button" class="pill ghost" data-act="t-close">Cancelar</button><button type="button" class="pill primary" data-act="t-save">Guardar</button></div>
      </form>
    </div>`;
}

// ── Bitácora ────────────────────────────────────────────────────────────
// Sección en pantalla, para que los KPI busquen su definición en la guía correcta.
let CUR_SEC = 'resumen';
// guide.js puede llegar después (caché del navegador): sin él, el panel sigue funcionando sin guía.
const G = () => (typeof GUIDE !== 'undefined' ? GUIDE : { general: { label: 'Conceptos generales', terms: [] } });
const guideDef = (label) => { const all = G(), g = all[CUR_SEC]; const x = (g && g.terms.find((t) => t.t === label)) || all.general.terms.find((t) => t.t === label); return x ? x.d : null; };
const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');

// Cómo cambió una métrica de la semana antes a la semana después.
function impTxt(label, pair, points) {
  const [a, b] = pair;
  if (a == null || b == null) return '';
  const fmt = (v) => (points ? P(r1(v)) : N(r1(v)));
  const diff = points ? b - a : a ? ((b - a) / a) * 100 : null;
  if (diff == null) return '';
  const cls = Math.abs(diff) < (points ? 1 : 3) ? 'flat' : diff > 0 ? 'up' : 'down';
  return `<span class="imp ${cls}"><em>${esc(label)}</em>${esc(fmt(a))} → ${esc(fmt(b))}<b>${diff > 0 ? '+' : ''}${esc(points ? r1(diff) + ' pts' : P(r1(diff)))}</b></span>`;
}
function msItem(m, long) {
  const imp = long && m.imp;
  const link = safeUrl(m.link);
  return `<div class="ms${m.auto ? ' auto' : ''}" style="--c:${m.c}">
    <div class="ms-date"><b>${esc(fd(m.day))}</b>${m.end ? `<span>al ${esc(fd(m.end))}</span>` : ''}</div>
    <div class="ms-main">
      <div class="ms-top"><span class="ms-kind">${esc(m.klabel)}</span>${m.auto ? '<span class="ms-auto">Automático</span>' : ''}${m.cohort ? `<span class="ms-tag">${esc(m.cohort)}</span>` : ''}${m.version && !m.auto ? `<span class="ms-tag">v${esc(m.version)}</span>` : ''}</div>
      <div class="ms-title">${esc(m.title)}</div>
      ${m.notes ? `<div class="ms-notes">${esc(m.notes)}</div>` : ''}
      ${imp ? `<div class="ms-imp">${impTxt('DAU', imp.dau, false)}${impTxt('Clasif. automática', imp.auto, true)}${imp.partial ? `<span class="ms-part">después: ${imp.days} de 7 días</span>` : ''}</div>` : ''}
      ${link || m.by ? `<div class="ms-foot">${link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Abrir enlace</a>` : ''}${m.by ? `<span>${esc(m.by)}</span>` : ''}</div>` : ''}
    </div>
    <button class="pill ghost small" data-act="m-edit" data-id="${esc(m.id)}" title="${m.auto ? 'Anotar algo sobre este hito' : 'Editar'}">${m.auto ? 'Anotar' : 'Editar'}</button>
  </div>`;
}
function renderMsEditor(m, cohorts) {
  const v = (k) => esc(m[k] == null ? '' : String(m[k]));
  const fld = (label, html, cls) => `<label class="fld${cls ? ' ' + cls : ''}"><span>${esc(label)}</span>${html}</label>`;
  const editing = !!m.id;
  return `<div class="dlg-back" data-act="m-close"></div>
    <div class="dlg dlg-form ms-dlg" role="dialog" aria-modal="true" aria-label="Hito">
      <div class="dlg-head">
        <div class="card-titles"><div class="dlg-kicker">Bitácora</div><div class="dlg-title">${editing ? 'Editar hito' : 'Anotar un hito'}</div><div class="card-sub">Lo que pasó (o va a pasar) y por qué importa. Lo ven todos los administradores del panel.</div></div>
        <button class="icon-btn" data-act="m-close" aria-label="Cerrar">${svg('close', 18)}</button>
      </div>
      <form class="dlg-body" data-mform onsubmit="return false">
        <div class="fgrid">
          ${fld('Qué pasó', `<input name="title" type="text" required maxlength="200" value="${v('title')}" placeholder="Llamada con 5 testers de Prueba 1">`, 'wide')}
          ${fld('Tipo', `<select name="kind">${MKIND_MANUAL.map((k) => `<option value="${k}"${(m.kind || 'other') === k ? ' selected' : ''}>${esc(mkLab(k))}</option>`).join('')}</select>`)}
          ${fld('Fecha', `<input name="day" type="date" required value="${v('day')}">`)}
          ${fld('Hasta (si dura varios días)', `<input name="end_day" type="date" value="${v('end')}">`)}
          ${fld('Grupo de testers', `<input name="cohort" type="text" list="dl-mcohort" maxlength="40" value="${v('cohort')}" placeholder="Prueba 1">`)}
          ${fld('Versión de la app', `<input name="version" type="text" maxlength="20" value="${v('version')}" placeholder="3.8.4">`)}
          ${fld('Enlace', `<input name="link" type="url" maxlength="500" value="${v('link')}" placeholder="https://miro.com/…">`)}
          ${fld('Notas: qué aprendimos o decidimos', `<textarea name="notes" rows="4" maxlength="2000">${v('notes')}</textarea>`, 'wide')}
        </div>
        <datalist id="dl-mcohort">${cohorts.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>
        <div class="dlg-err" data-err role="alert"></div>
        <div class="factions">${editing ? '<button type="button" class="pill ghost danger" data-act="m-del">Borrar</button>' : ''}<button type="button" class="pill ghost" data-act="m-close">Cancelar</button><button type="button" class="pill primary" data-act="m-save">Guardar</button></div>
      </form>
    </div>`;
}

// ── Guía ────────────────────────────────────────────────────────────────
function renderGuide(st) {
  const GD = G(), g = GD[st.id] || GD.general;
  const sec = SECTIONS.find((s) => s.id === st.id);
  return `<div class="dlg-back" data-act="g-close"></div>
    <div class="dlg guide-dlg" role="dialog" aria-modal="true" aria-label="Guía">
      <div class="dlg-head">
        <div class="card-titles"><div class="dlg-kicker">Guía</div><div class="dlg-title">${esc(sec ? sec.label : g.label)}</div>${g.intro ? `<div class="card-sub">${esc(g.intro)}</div>` : ''}</div>
        <button class="icon-btn" data-act="g-close" aria-label="Cerrar">${svg('close', 18)}</button>
      </div>
      <div class="pick-tools"><input class="roster-q" type="search" data-gq value="${esc(st.q)}" placeholder="Busca un término: DAU, retención, p90…" aria-label="Buscar en la guía"><button class="kchip${st.all ? ' on' : ''}" data-act="g-all">Todo el glosario</button></div>
      <div class="dlg-body" data-glist>${guideBody(st)}</div>
    </div>`;
}
function guideBody(st) {
  const q = fold((st.q || '').trim());
  const hit = (x) => !q || fold(x.t + ' ' + x.d).includes(q);
  const block = (title, terms) => { const ts = terms.filter(hit); return ts.length ? `<div class="g-sec"><div class="g-h">${esc(title)}</div><dl class="g-terms">${ts.map((x) => `<div><dt>${esc(x.t)}</dt><dd>${esc(x.d)}</dd></div>`).join('')}</dl></div>` : ''; };
  const GD = G(), g = GD[st.id];
  let html = '';
  if (!q && !st.all && g && g.how) html += `<div class="g-sec"><div class="g-h">Cómo leerla</div><ul class="g-how">${g.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (st.all || q) {
    const order = [st.id].concat(SECTIONS.map((s) => s.id).filter((id) => id !== st.id)).filter((id) => GD[id]);
    html += order.map((id) => block((SECTIONS.find((s) => s.id === id) || {}).label || id, GD[id].terms)).join('') + block(GD.general.label, GD.general.terms);
  } else {
    if (g) html += block('Conceptos de esta sección', g.terms);
    html += block(GD.general.label, GD.general.terms);
  }
  return html || `<div class="empty">Nada coincide con «${esc(st.q)}».</div>`;
}

new App(document.getElementById('app'));

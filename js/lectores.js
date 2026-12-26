// Sección «Lectores» del panel: matriz banco × tipo de movimiento, bandeja de
// plantillas y bancos no contemplados («Por revisar») e historial. Tablas en
// sql/altanto_lectores_v26.sql; revisión automática y alertas en v30.
//
// Va encerrada en una función para no pisar los nombres de panel.js / app.js.
// El panel le presta su sesión (app.token) y le da un contenedor ([data-lx]);
// el módulo dibuja en un elemento propio que se mueve a ese contenedor en cada
// dibujo del panel, así no se pierde lo que se está escribiendo en un diálogo.
// Sus botones usan data-la (no data-act) para no chocar con los del panel.
'use strict';
(function () {
  const SB = 'https://zxfeixwrruclypwjuhnl.supabase.co';
  const KEY = 'sb_publishable_wJE6quWd2Lu_4rgYvF39CA_iur9-VeT';
  const LS = 'agrupay-lectores-ui';

  const e_ = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  const addDay = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const dm = (d) => (d ? String(d).slice(8, 10) + '/' + String(d).slice(5, 7) : '');
  const Nf = (v) => Number(v || 0).toLocaleString('es-PE');
  const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30);
  const key = (b, t) => b + '|' + t;

  const ICX = {
    check: 'M20 6L9 17l-5-5',
    x: 'M18 6L6 18M6 6l12 12',
    warn: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
    plus: 'M12 5v14M5 12h14',
    copy: 'M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  };
  const ic = (k, s, w) => `<svg width="${s || 18}" height="${s || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICX[k]}"/></svg>`;

  // Estados de una celda, en el orden en que se eligen.
  const ST = {
    ok: { label: 'Se lee', long: 'La app lee este correo', ic: () => `<span class="lx-ic ok">${ic('check', 14, 3)}</span>` },
    pending: { label: 'Pendiente', long: 'Llega el correo pero la app no lo lee todavía', ic: () => `<span class="lx-ic pending">${ic('x', 20, 3)}</span>` },
    no_email: { label: 'No llega correo', long: 'El banco no manda correo de este movimiento', ic: () => `<span class="lx-ic no_email">${ic('warn', 19, 2.2)}</span>` },
    untested: { label: 'Sin probar', long: 'Todavía no sabemos', ic: () => '<span class="lx-ic untested"></span>' },
  };
  const KIND = { format_change: 'Cambió el formato', new_bank: 'Banco nuevo', template: 'Plantilla nueva' };
  const SRC = { manual: 'anotada a mano', parser_miss: 'detectada por la app', health: 'detectada por «sin monto»', activity: 'detectada por las lecturas de la app' };
  const TABS = [['bancos', 'Bancos'], ['matriz', 'Matriz'], ['bandeja', 'Por revisar'], ['historial', 'Historial']];

  // ── Datos de ejemplo: la tabla con la que el equipo venía trabajando ──
  function demoData() {
    const banks = [
      { id: 'bcp', name: 'BCP', sort: 10, active: true, email_domains: ['viabcp.com', 'bcp.com.pe'] },
      { id: 'bbva', name: 'BBVA', sort: 20, active: true, email_domains: ['bbva.pe'] },
      { id: 'interbank', name: 'Interbank', sort: 30, active: true, email_domains: ['interbank.pe', 'netinterbank.com.pe'] },
      { id: 'scotiabank', name: 'Scotiabank', sort: 40, active: true, email_domains: ['scotiabank.com.pe'] },
    ];
    const T = [['debito', 'Consumo con tarjeta de débito'], ['credito', 'Consumo con tarjeta de crédito'], ['dolares', 'Consumo en dólares'], ['yape_enviado', 'Yape / Plin enviado'], ['yape_recibido', 'Yape / Plin recibido (ingreso)'], ['transf_soles', 'Transferencia en soles'], ['transf_dolares', 'Transferencia en dólares'], ['retiro_cajero', 'Retiro de efectivo en cajero'], ['retiro_sin_tarjeta', 'Retiro sin tarjeta'], ['servicios', 'Pago de servicios'], ['debito_auto', 'Débito automático'], ['qr', 'Pago con QR'], ['devolucion', 'Devolución o anulación']];
    const types = T.map(([id, label], i) => ({ id, label, sort: (i + 1) * 10, active: true }));
    const y = new Date().getFullYear();
    const p = (d) => y + '-11-' + d;
    // [banco, tipo, estado, nota, detalle, desde]
    const cells = [
      ['bcp', 'debito', 'ok'], ['bcp', 'credito', 'ok'], ['bcp', 'dolares', 'ok'], ['bcp', 'yape_enviado', 'ok', 'Plin, cuenta como Yape'], ['bcp', 'yape_recibido', 'ok', 'Yape'], ['bcp', 'transf_soles', 'ok', 'a otros bancos'], ['bcp', 'transf_dolares', 'ok', null, 'Nota «*» de la tabla original: escribe aquí qué significa.'], ['bcp', 'retiro_cajero', 'ok'], ['bcp', 'retiro_sin_tarjeta', 'ok'], ['bcp', 'servicios', 'ok'], ['bcp', 'debito_auto', 'pending', null, 'Llega el correo de débito automático pero el lector no lo reconoce.', p(15)], ['bcp', 'qr', 'ok'], ['bcp', 'devolucion', 'ok'],
      ['bbva', 'debito', 'ok'], ['bbva', 'credito', 'ok'], ['bbva', 'dolares', 'ok', 'se transforma a soles'], ['bbva', 'yape_enviado', 'ok', 'Plin'], ['bbva', 'yape_recibido', 'no_email'], ['bbva', 'transf_soles', 'ok', 'a terceros BBVA'], ['bbva', 'transf_dolares', 'ok'], ['bbva', 'retiro_cajero', 'ok'], ['bbva', 'retiro_sin_tarjeta', 'ok'], ['bbva', 'servicios', 'ok', 'soles y dólares'], ['bbva', 'debito_auto', 'ok'], ['bbva', 'qr', 'ok'], ['bbva', 'devolucion', 'ok'],
      ['interbank', 'debito', 'ok'], ['interbank', 'credito', 'ok'], ['interbank', 'dolares', 'ok', 'se transforma a soles'], ['interbank', 'yape_enviado', 'ok'], ['interbank', 'yape_recibido', 'no_email'], ['interbank', 'transf_soles', 'ok'], ['interbank', 'transf_dolares', 'ok'], ['interbank', 'retiro_cajero', 'no_email'], ['interbank', 'retiro_sin_tarjeta', 'ok'], ['interbank', 'servicios', 'ok'], ['interbank', 'debito_auto', 'ok'], ['interbank', 'qr', 'ok'], ['interbank', 'devolucion', 'no_email'],
      ['scotiabank', 'debito', 'no_email'], ['scotiabank', 'credito', 'ok', null, 'Nota «**» de la tabla original: escribe aquí qué significa.'], ['scotiabank', 'dolares', 'ok'], ['scotiabank', 'yape_enviado', 'ok', 'Plin, sólo soles'], ['scotiabank', 'yape_recibido', 'ok'], ['scotiabank', 'transf_soles', 'ok'], ['scotiabank', 'transf_dolares', 'no_email'], ['scotiabank', 'retiro_cajero', 'no_email'], ['scotiabank', 'retiro_sin_tarjeta', 'no_email'], ['scotiabank', 'debito_auto', 'pending', null, 'Llega el correo de débito automático pero el lector no lo reconoce.', p(15)], ['scotiabank', 'qr', 'ok'], ['scotiabank', 'devolucion', 'no_email'],
    ].map(([bank_id, type_id, status, note, detail, since]) => ({ bank_id, type_id, status, note: note || null, detail: detail || null, since: since || null, app_version: null, updated_by: 'demo', updated_at: p(15) + 'T15:00:00Z' }));
    const t = today();
    const inbox = [
      { id: 'demo-1', fingerprint: 'health:interbank', source: 'health', kind: 'format_change', bank_id: 'interbank', sender_domain: null, subject: '14,2 % de sus correos sin monto en 3 días', reason: 'amount_missing', emails: 37, installs: 9, first_seen: addDay(t, -2), last_seen: t, status: 'new', type_id: null, notes: null },
      { id: 'demo-2', fingerprint: 'miss:a81f', source: 'parser_miss', kind: 'new_bank', bank_id: null, sender_domain: 'bancofalabella.pe', subject: 'Realizaste una compra por $ con tu Tarjeta CMR', reason: 'no_parser', emails: 22, installs: 6, first_seen: addDay(t, -11), last_seen: addDay(t, -1), status: 'new', type_id: null, notes: null },
      { id: 'demo-3', fingerprint: 'miss:3c09', source: 'parser_miss', kind: 'template', bank_id: 'bbva', sender_domain: 'bbva.pe', subject: 'Constancia de pago de servicio: # – $', reason: 'amount_missing', emails: 8, installs: 3, first_seen: addDay(t, -6), last_seen: addDay(t, -3), status: 'new', type_id: null, notes: null },
      { id: 'demo-4', fingerprint: 'miss:77d2', source: 'parser_miss', kind: 'template', bank_id: 'bcp', sender_domain: 'notificacionesbcp.com.pe', subject: 'Se realizó el débito automático de tu servicio #', reason: 'no_parser', emails: 12, installs: 5, first_seen: p(15), last_seen: addDay(t, -1), status: 'assigned', type_id: 'debito_auto', notes: null },
    ];
    const log = [
      { id: 2, bank_id: 'scotiabank', type_id: 'debito_auto', old_status: 'untested', new_status: 'pending', note: null, detail: null, app_version: null, changed_by: 'demo', changed_at: p(15) + 'T16:10:00Z' },
      { id: 1, bank_id: 'bcp', type_id: 'debito_auto', old_status: 'untested', new_status: 'pending', note: null, detail: null, app_version: null, changed_by: 'demo', changed_at: p(15) + 'T15:00:00Z' },
    ];
    const health = { interbank: { miss: 37, tot: 260 } };
    // Lo que la app leyó de verdad (reader_bank_activity): Yape y Plin no están en la matriz.
    const act = [['BCP', 1840, 4310, 31, 0, 92], ['BBVA', 1020, 2380, 18, 0, 51], ['Interbank', 610, 1490, 37, 0, 33], ['Scotiabank', 240, 655, 4, 0, 14], ['Yape', 980, 2210, 6, 0, 47], ['Plin', 130, 290, 1, 2, 9], ['Caja Arequipa', 0, 12, 0, 41, 1]]
      .map(([bank, i30, i, miss, ago, inst]) => ({ bank_key: bank.toLowerCase(), bank, inserted_30d: i30, inserted: i, missing_30d: miss, emails_30d: i30 + miss, installs: inst, first_day: addDay(t, -88), last_day: addDay(t, -(ago || (i30 ? 0 : 41))) }));
    // Por tipo (reader_type_activity): sólo si la app manda movement_type.
    const tact = [['scotiabank', 'servicios', 6], ['bcp', 'debito_auto', 3], ['bcp', 'debito', 410], ['bbva', 'qr', 52]].map(([bank_key, type_id, n]) => ({ bank_key, type_id, inserted_30d: n, missing_30d: 0, last_day: addDay(t, -1) }));
    return { banks, types, cells, inbox, log, health, act, tact };
  }

  // ── Supabase ──
  async function api(path, opts, tk) {
    const res = await fetch(SB + '/rest/v1/' + path, { ...opts, headers: { apikey: KEY, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json', ...((opts && opts.headers) || {}) } });
    if (res.status === 401) throw Object.assign(new Error('La sesión venció'), { code: 401 });
    if (!res.ok) {
      let msg = res.status + '';
      try { const j = await res.json(); msg = j.message || j.hint || msg; } catch (e) {}
      throw Object.assign(new Error(msg), { code: res.status });
    }
    return res.status === 204 ? null : res.json().catch(() => null);
  }

  class Lectores {
    constructor() {
      let ui = {};
      try { ui = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
      this.s = { mode: 'idle', tab: TABS.some(([v]) => v === ui.tab) ? ui.tab : 'bancos', inboxF: 'open', notice: null, dlg: null, busy: false };
      this.d = null;
      this.wantLive = null;
      this.el = document.createElement('div');
      this.el.className = 'lx';
      this.el.addEventListener('click', (e) => this.onClick(e));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.s.dlg && this.el.isConnected) this.set({ dlg: null }); });
    }

    // Lo llama el panel después de cada dibujo, con el contenedor de la sección.
    mount(host, app) {
      this.app = app;
      const live = !app.forceDemo && !!app.session();
      if (host.firstChild !== this.el) host.appendChild(this.el);
      if (live !== this.wantLive || !this.d) { this.wantLive = live; this.load(); }
      else if (!this.el.firstChild) this.render();
      // El panel apaga «noscroll» al dibujar; si hay un diálogo de Lectores abierto, se vuelve a poner.
      if (this.s.dlg) document.documentElement.classList.add('noscroll');
    }
    // «Actualizar» del panel: la próxima vez que se muestre, se vuelve a leer.
    invalidate() { this.d = null; }
    // Para el panel: cuántos casos nuevos hay (null si todavía no se leyó).
    openCount() { return this.d ? this.openInbox().length : null; }

    set(p) { Object.assign(this.s, p); this.render(); }
    saveUI() { try { localStorage.setItem(LS, JSON.stringify({ tab: this.s.tab })); } catch (e) {} }
    toast(t) { UI.toast(t, { err: /^No se pudo/.test(t) }); }
    token() { return this.app.token(); }

    async load() {
      if (!this.wantLive) { this.d = demoData(); this.set({ mode: 'demo', notice: null }); return; }
      const seq = (this._seq = (this._seq || 0) + 1);
      this.set({ mode: 'loading', notice: null });
      try {
        const tk = await this.token();
        if (!tk) throw Object.assign(new Error('La sesión venció'), { code: 401 });
        const d = await this.fetchAll(tk);
        // «Sin monto» de los últimos 3 días, por banco (la misma vista que Motor de correo).
        d.health = {};
        try {
          const ph = await api('analytics_parser_health_daily?select=bank,result,emails&day=gte.' + addDay(today(), -2), {}, tk);
          ph.forEach((x) => { const b = d.banks.find((y) => y.name.toLowerCase() === String(x.bank || '').toLowerCase() || y.id === String(x.bank || '').toLowerCase()); if (!b) return; const h = d.health[b.id] || (d.health[b.id] = { miss: 0, tot: 0 }); h.tot += +x.emails || 0; if (x.result === 'amount_missing') h.miss += +x.emails || 0; });
        } catch (e) { if (e.code === 401) throw e; }
        if (seq !== this._seq) return;
        this.d = d;
        this.set({ mode: 'live', notice: !d.banks.length && !d.types.length ? 'Las tablas existen pero vienen vacías. ¿Tu cuenta está en analytics_admins?' : null });
      } catch (e) {
        if (seq !== this._seq) return;
        this.d = demoData();
        const miss = e.code === 404 || /reader_|does not exist|schema cache/i.test(e.message);
        this.set({ mode: 'demo', notice: (e.code === 401 ? 'La sesión venció. Vuelve a entrar con Google.' : miss ? 'Faltan las tablas de lectores: corre sql/altanto_lectores_v26.sql en Supabase y toca Actualizar.' : 'No se pudo leer Supabase: ' + e.message) + ' Mostrando datos de ejemplo.' });
      }
    }
    async fetchAll(tk) {
      const opt = (p) => api(p, {}, tk).catch((e) => { if (e.code === 401) throw e; return null; });
      const [banks, types, cells, inbox, log, act, tact] = await Promise.all([
        api('reader_banks?select=*&order=sort.asc,name.asc', {}, tk),
        api('reader_movement_types?select=*&order=sort.asc,label.asc', {}, tk),
        api('reader_coverage?select=*&limit=5000', {}, tk),
        api('reader_inbox?select=*&order=last_seen.desc&limit=500', {}, tk),
        api('reader_coverage_log?select=*&order=changed_at.desc&limit=300', {}, tk),
        // Qué lee la app según sus eventos. Opcional: si falta la vista, no se muestra.
        opt('reader_bank_activity?select=*'),
        opt('reader_type_activity?select=*'),
      ]);
      return { banks, types, cells, inbox, log, act, tact };
    }
    async reload() { const tk = await this.token(); const d = await this.fetchAll(tk); d.health = this.d.health; this.d = d; }

    // Escritura: en vivo va a Supabase; en el ejemplo se queda en memoria.
    async write(fn, demoFn, ok) {
      this.set({ busy: true });
      try {
        if (this.s.mode === 'live') {
          const tk = await this.token();
          if (!tk) throw Object.assign(new Error('La sesión venció'), { code: 401 });
          await fn(tk);
          await this.reload();
        } else demoFn();
        this.set({ busy: false, dlg: null });
        if (ok) this.toast(ok + (this.s.mode === 'demo' ? ' (ejemplo: no se guarda)' : ''));
        return true;
      } catch (e) {
        this.set({ busy: false, dlg: this.s.dlg && { ...this.s.dlg, err: (e.code === 403 || e.code === 42501 ? 'Tu cuenta no puede escribir aquí (¿no está en analytics_admins?). ' : '') + e.message } });
        return false;
      }
    }

    // ── Derivados ──
    banks() { return this.d.banks.filter((b) => b.active !== false).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name)); }
    types() { return this.d.types.filter((t) => t.active !== false).sort((a, b) => a.sort - b.sort || a.label.localeCompare(b.label)); }
    cellMap() { const m = new Map(); this.d.cells.forEach((c) => m.set(key(c.bank_id, c.type_id), c)); return m; }
    cell(b, t) { return this.cellMap().get(key(b, t)) || { bank_id: b, type_id: t, status: 'untested' }; }
    bankName(id) { const b = this.d.banks.find((x) => x.id === id); return b ? b.name : id; }
    typeLabel(id) { const t = this.d.types.find((x) => x.id === id); return t ? t.label : id; }
    // Notas al pie: numeradas en el orden en que se leen (fila por fila).
    footnotes() {
      const out = [], m = this.cellMap();
      this.types().forEach((t) => this.banks().forEach((b) => { const c = m.get(key(b.id, t.id)); if (c && c.detail) out.push({ n: out.length + 1, c }); }));
      return out;
    }
    actOf(b) { return (this.d.act || []).find((a) => a.bank_key === b.id || a.bank_key === b.name.toLowerCase()) || null; }
    tActOf(b, t) { const bk = this.d.banks.find((x) => x.id === b); return (this.d.tact || []).find((a) => a.type_id === t && (a.bank_key === b || (bk && a.bank_key === bk.name.toLowerCase()))) || null; }
    // Estado de lectura de un banco según la actividad real.
    readState(a) {
      if (!a || !(+a.inserted > 0)) return { k: 'none', l: 'Sin lecturas', c: 'var(--lx-mute)' };
      if (!(+a.inserted_30d > 0)) return { k: 'stopped', l: 'Dejó de leer', c: 'var(--lx-bad)' };
      if (+a.emails_30d >= 10 && a.missing_30d / a.emails_30d >= 0.05) return { k: 'faulty', l: 'Lee con fallas', c: 'var(--lx-warn)' };
      return { k: 'ok', l: 'Lee', c: 'var(--lx-ok)' };
    }
    openInbox() { return this.d.inbox.filter((i) => i.status === 'new'); }

    // ── Acciones ──
    onClick(e) {
      const el = e.target.closest('[data-la]');
      if (!el) { if (e.target.classList.contains('lx-overlay')) this.set({ dlg: null }); return; }
      const a = el.dataset.la, ds = el.dataset;
      if (a === 'tab') { this.set({ tab: ds.v }); this.saveUI(); }
      else if (a === 'close') this.set({ dlg: null });
      else if (a === 'cell') { const c = this.cell(ds.b, ds.t); this.set({ dlg: { kind: 'cell', b: ds.b, t: ds.t, status: c.status } }); }
      else if (a === 'pick') this.set({ dlg: { ...this.s.dlg, ...this.readDlg(), status: ds.v } });
      else if (a === 'save-cell') this.saveCell();
      else if (a === 'bank') this.set({ dlg: { kind: 'bank', id: ds.b || null, name: ds.name || '' } });
      else if (a === 'save-bank') this.saveBank();
      else if (a === 'type') this.set({ dlg: { kind: 'type', id: ds.t || null } });
      else if (a === 'save-type') this.saveType();
      else if (a === 'hide') this.hideRow(ds.k, ds.id);
      else if (a === 'copy') this.copyTable();
      else if (a === 'inboxF') this.set({ inboxF: ds.v });
      else if (a === 'assign') this.set({ dlg: { kind: 'assign', id: ds.id } });
      else if (a === 'save-assign') this.saveAssign();
      else if (a === 'inbox-status') this.setInbox(ds.id, ds.v);
      else if (a === 'new-item') this.set({ dlg: { kind: 'item' } });
      else if (a === 'save-item') this.saveItem();
      else if (a === 'detect') this.detect();
      else if (a === 'bank-from-item') {
        // Desde «Asignar»: abrir el alta de banco con el dominio ya puesto.
        const it = this.d.inbox.find((i) => i.id === this.s.dlg.id);
        const name = it.sender_domain.split('.')[0].replace(/^banco/, 'Banco ');
        this.set({ dlg: { kind: 'bank', id: null, name: name.replace(/(^|\s)\S/g, (c) => c.toUpperCase()), domains: it.sender_domain, fromItem: it.id } });
      }
    }
    val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
    readDlg() { const o = {}; ['f_note', 'f_detail', 'f_since', 'f_version'].forEach((k) => { const el = document.getElementById(k); if (el) o[k] = el.value; }); return o; }

    saveCell() {
      const { b, t, status } = this.s.dlg;
      const row = { bank_id: b, type_id: t, status, note: this.val('f_note') || null, detail: this.val('f_detail') || null, since: this.val('f_since') || null, app_version: this.val('f_version') || null };
      const prev = this.cell(b, t);
      if (status === 'pending' && !row.since) row.since = today();
      // Si la celda pasa a «se lee», se cierran solas las plantillas asignadas a ella.
      const closing = status === 'ok' ? this.d.inbox.filter((i) => i.status === 'assigned' && i.bank_id === b && i.type_id === t) : [];
      this.write(async (tk) => {
        await api('reader_coverage?on_conflict=bank_id,type_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([row]) }, tk);
        for (const i of closing) await api('reader_inbox?id=eq.' + encodeURIComponent(i.id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'resolved', updated_at: new Date().toISOString() }) }, tk);
      }, () => {
        this.d.cells = this.d.cells.filter((c) => !(c.bank_id === b && c.type_id === t)).concat({ ...row, updated_by: 'demo', updated_at: new Date().toISOString() });
        if (prev.status !== status || prev.note !== row.note || prev.detail !== row.detail) this.d.log.unshift({ id: Date.now(), bank_id: b, type_id: t, old_status: prev.status, new_status: status, note: row.note, detail: row.detail, app_version: row.app_version, changed_by: 'demo', changed_at: new Date().toISOString() });
        closing.forEach((i) => (i.status = 'resolved'));
      }, 'Celda guardada' + (closing.length ? ' · ' + closing.length + ' plantilla(s) resuelta(s)' : ''));
    }
    saveBank() {
      const id0 = this.s.dlg.id, name = this.val('f_name'), doms = this.val('f_domains').split(/[\s,;]+/).map((x) => x.toLowerCase().replace(/^@/, '')).filter(Boolean);
      if (!name) { this.set({ dlg: { ...this.s.dlg, err: 'Escribe el nombre del banco.' } }); return; }
      const id = id0 || slug(name);
      if (!id0 && this.d.banks.some((b) => b.id === id)) { this.set({ dlg: { ...this.s.dlg, err: 'Ya hay un banco con ese nombre.' } }); return; }
      const sort = id0 ? this.d.banks.find((b) => b.id === id0).sort : Math.max(0, ...this.d.banks.map((b) => b.sort)) + 10;
      const row = { id, name, email_domains: doms, sort, active: true };
      const fromItem = this.s.dlg.fromItem;
      this.write(async (tk) => {
        await api('reader_banks?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([row]) }, tk);
        if (fromItem) await api('reader_inbox?id=eq.' + encodeURIComponent(fromItem), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ bank_id: id, updated_at: new Date().toISOString() }) }, tk);
      }, () => {
        this.d.banks = this.d.banks.filter((b) => b.id !== id).concat(row);
        if (fromItem) { const i = this.d.inbox.find((x) => x.id === fromItem); if (i) i.bank_id = id; }
      }, id0 ? 'Banco guardado' : 'Banco agregado: su columna empieza «sin probar»')
        // Vuelve a «Asignar» con el banco nuevo ya elegido (si se guardó bien).
        .then((ok) => { if (ok && fromItem) this.set({ dlg: { kind: 'assign', id: fromItem } }); });
    }
    saveType() {
      const id0 = this.s.dlg.id, label = this.val('f_label');
      if (!label) { this.set({ dlg: { ...this.s.dlg, err: 'Escribe el tipo de movimiento.' } }); return; }
      const id = id0 || slug(label);
      if (!id0 && this.d.types.some((t) => t.id === id)) { this.set({ dlg: { ...this.s.dlg, err: 'Ya existe ese tipo.' } }); return; }
      const sort = id0 ? this.d.types.find((t) => t.id === id0).sort : Math.max(0, ...this.d.types.map((t) => t.sort)) + 10;
      const row = { id, label, sort, active: true };
      this.write((tk) => api('reader_movement_types?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([row]) }, tk),
        () => { this.d.types = this.d.types.filter((t) => t.id !== id).concat(row); }, id0 ? 'Tipo guardado' : 'Tipo agregado');
    }
    // Ocultar no borra: las celdas y su historial se quedan.
    hideRow(k, id) {
      const table = k === 'bank' ? 'reader_banks' : 'reader_movement_types', list = k === 'bank' ? this.d.banks : this.d.types;
      this.write((tk) => api(table + '?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ active: false }) }, tk),
        () => { const x = list.find((y) => y.id === id); if (x) x.active = false; }, 'Oculto. Se vuelve a mostrar con active = true en Supabase.');
    }
    saveAssign() {
      const it = this.d.inbox.find((i) => i.id === this.s.dlg.id), b = this.val('f_bank'), t = this.val('f_type');
      if (!b || !t) { this.set({ dlg: { ...this.s.dlg, err: 'Elige banco y tipo de movimiento.' } }); return; }
      const prev = this.cell(b, t);
      const detail = (prev.detail ? prev.detail + ' · ' : '') + (it.subject ? '«' + it.subject + '»' : 'Plantilla nueva') + (it.sender_domain ? ' (' + it.sender_domain + ')' : '');
      // Si ya se leía, pasa a pendiente: el banco tiene una plantilla que no entendemos.
      const row = { bank_id: b, type_id: t, status: prev.status === 'no_email' || prev.status === 'untested' || prev.status === 'ok' ? 'pending' : prev.status, note: prev.note || null, detail: detail.slice(0, 600), since: prev.status === 'pending' && prev.since ? prev.since : today(), app_version: prev.app_version || null };
      this.write(async (tk) => {
        await api('reader_coverage?on_conflict=bank_id,type_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([row]) }, tk);
        await api('reader_inbox?id=eq.' + encodeURIComponent(it.id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'assigned', bank_id: b, type_id: t, updated_at: new Date().toISOString() }) }, tk);
      }, () => {
        this.d.cells = this.d.cells.filter((c) => !(c.bank_id === b && c.type_id === t)).concat(row);
        if (prev.status !== row.status) this.d.log.unshift({ id: Date.now(), bank_id: b, type_id: t, old_status: prev.status, new_status: row.status, note: row.note, detail: row.detail, changed_by: 'demo', changed_at: new Date().toISOString() });
        Object.assign(it, { status: 'assigned', bank_id: b, type_id: t });
      }, 'Asignada: ' + this.bankName(b) + ' · ' + this.typeLabel(t) + ' quedó pendiente');
    }
    setInbox(id, status) {
      const it = this.d.inbox.find((i) => i.id === id);
      this.write((tk) => api('reader_inbox?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status, updated_at: new Date().toISOString() }) }, tk),
        () => { it.status = status; }, { ignored: 'Ignorada', resolved: 'Marcada como resuelta', new: 'De vuelta a la bandeja' }[status]);
    }
    saveItem() {
      const b = this.val('f_bank'), dom = this.val('f_domain').toLowerCase().replace(/^.*@/, ''), subject = this.val('f_subject'), notes = this.val('f_notes');
      if (!b && !dom) { this.set({ dlg: { ...this.s.dlg, err: 'Elige el banco o escribe el dominio del remitente.' } }); return; }
      const row = { source: 'manual', kind: b ? 'template' : 'new_bank', bank_id: b || null, sender_domain: dom || null, subject: subject || null, notes: notes || null, status: 'new' };
      this.write((tk) => api('reader_inbox', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([row]) }, tk),
        () => { this.d.inbox.unshift({ ...row, id: 'demo-' + Date.now(), emails: 0, installs: 0, first_seen: today(), last_seen: today() }); }, 'Anotada en la bandeja');
    }
    async detect() {
      if (this.s.mode !== 'live') { this.toast('En el ejemplo no hay eventos que revisar. Entra con Google.'); return; }
      this.set({ busy: true });
      try {
        const tk = await this.token();
        const n = await api('rpc/reader_detect', { method: 'POST', body: '{}' }, tk);
        await this.reload();
        this.set({ busy: false });
        this.toast(n ? n + ' caso(s) nuevos o actualizados' : 'Nada nuevo: los lectores están al día');
      } catch (e) { this.set({ busy: false }); this.toast('No se pudo revisar: ' + e.message); }
    }
    copyTable() {
      const B = this.banks(), T = this.types(), notes = this.footnotes(), nOf = new Map(notes.map((f) => [key(f.c.bank_id, f.c.type_id), f.n]));
      const mark = { ok: '✅', pending: '❌', no_email: '⚠️', untested: '—' };
      const line = (xs) => '| ' + xs.join(' | ') + ' |';
      const out = [line(['Tipo de movimiento'].concat(B.map((b) => b.name))), line(['---'].concat(B.map(() => '---')))];
      T.forEach((t) => out.push(line([t.label].concat(B.map((b) => { const c = this.cell(b.id, t.id), n = nOf.get(key(b.id, t.id)); return mark[c.status] + (n ? ' (' + n + ')' : '') + (c.note ? ' (' + c.note + ')' : '') + (c.status === 'pending' && c.since ? ' ' + dm(c.since) : ''); })))));
      const tot = (s) => B.map((b) => T.filter((t) => this.cell(b.id, t.id).status === s).length);
      out.push(line(['**Movimientos que se leen**'].concat(tot('ok'))), line(['Movimientos pendientes'].concat(tot('pending'))), line(['Movimientos que no existen en correo'].concat(tot('no_email'))));
      if (notes.length) out.push('', ...notes.map((f) => '(' + f.n + ') ' + f.c.detail));
      const text = out.join('\n');
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => this.toast('Tabla copiada en Markdown (sirve para Notion)'), () => this.toast('No se pudo copiar'));
    }

    // ── Dibujo ──
    render() { UI.draw(this.el, () => this.draw()); }
    draw() {
      const S = this.s;
      const focus = document.activeElement && this.el.contains(document.activeElement) ? document.activeElement.id : null;
      if (!this.d) { this.el.innerHTML = '<div class="notice">Cargando lectores…</div>'; return; }
      const open = this.openInbox().length;
      this.el.innerHTML = `
        <div class="lx-tabs"><div class="seg" role="group" aria-label="Vista de Lectores" data-mark="lx-tab">${TABS.map(([v, l]) => `<button aria-pressed="${S.tab === v}" class="${S.tab === v ? 'on' : ''}" data-la="tab" data-v="${v}">${S.tab === v ? '<i class="pill-on"></i>' : ''}<span>${l}${v === 'bandeja' && open ? ' · ' + open : ''}</span></button>`).join('')}</div>${S.mode === 'loading' ? '<span class="lx-meta">Actualizando…</span>' : ''}</div>
        ${S.notice ? `<div class="notice">${e_(S.notice)}</div>` : ''}
        ${S.mode === 'demo' && !S.notice ? '<div class="notice">Datos de ejemplo (la tabla del equipo). Lo que cambies aquí no se guarda.</div>' : ''}
        ${this.kpis()}
        ${S.tab === 'bancos' ? this.banksView() : S.tab === 'matriz' ? this.matrix() : S.tab === 'bandeja' ? this.inbox() : this.history()}
        ${S.dlg ? this.dialog() : ''}`;
      if (S.dlg) { const f = (focus && document.getElementById(focus)) || this.el.querySelector('.lx-dialog input, .lx-dialog select, .lx-dialog textarea'); if (f && (!this._dlgOpen || focus)) f.focus({ preventScroll: true }); }
      this._dlgOpen = !!S.dlg;
      document.documentElement.classList.toggle('noscroll', !!S.dlg);
    }
    kpis() {
      const B = this.banks(), T = this.types(), m = this.cellMap();
      let ok = 0, pend = 0, ne = 0;
      B.forEach((b) => T.forEach((t) => { const s = (m.get(key(b.id, t.id)) || {}).status || 'untested'; if (s === 'ok') ok++; else if (s === 'pending') pend++; else if (s === 'no_email') ne++; }));
      const can = ok + pend; // lo que sí llega por correo
      const alerts = Object.values(this.d.health || {}).filter((h) => h.tot >= 10 && h.miss / h.tot >= 0.05).length;
      const k = (v, l, s) => `<div class="lx-kpi"><b>${v}</b><span>${l}</span><small>${s}</small></div>`;
      return `<div class="lx-kpis">
        ${k(Nf(B.length), 'Bancos en la matriz', this.d.act ? Nf(this.d.act.filter((a) => +a.inserted_30d > 0).length) + ' leídos por la app en 30 días' : Nf(T.length) + ' tipos de movimiento')}
        ${k(can ? Math.round((ok / can) * 100) + ' %' : '—', 'Cobertura', Nf(ok) + ' de ' + Nf(can) + ' que llegan por correo')}
        ${k(Nf(pend), 'Pendientes', Nf(ne) + ' sin correo del banco')}
        ${k(Nf(this.openInbox().length), 'Por revisar', alerts ? alerts + ' banco(s) con «sin monto» alto' : 'plantillas y bancos nuevos')}
      </div>`;
    }
    matrix() {
      const B = this.banks(), T = this.types(), m = this.cellMap(), notes = this.footnotes(), nOf = new Map(notes.map((f) => [key(f.c.bank_id, f.c.type_id), f.n]));
      const H = this.d.health || {};
      const head = B.map((b) => { const h = H[b.id], p = h && h.tot >= 10 ? (h.miss / h.tot) * 100 : 0; const a = this.actOf(b), rs = this.readState(a); return `<th><button class="lx-cellbtn lx-bankhead" data-la="bank" data-b="${e_(b.id)}" title="Editar ${e_(b.name)}">${e_(b.name)}${this.d.act ? `<span class="lx-read"><span class="dot" style="background:${rs.c}"></span>${rs.k === 'none' ? 'sin lecturas' : rs.k === 'stopped' ? 'última lectura ' + dm(a.last_day) : Nf(a.inserted_30d) + ' leídos · 30 d'}</span>` : ''}${p >= 5 ? `<span class="lx-flag" title="Correos sin monto en los últimos 3 días">${p.toFixed(1).replace('.', ',')} % sin monto</span>` : ''}</button></th>`; }).join('');
      const rows = T.map((t) => `<tr><th><button class="lx-cellbtn lx-rowlabel" data-la="type" data-t="${e_(t.id)}" title="Editar tipo">${e_(t.label)}</button></th>${B.map((b) => {
        const c = m.get(key(b.id, t.id)) || { status: 'untested' }, n = nOf.get(key(b.id, t.id)), st = ST[c.status] || ST.untested;
        const ta = this.tActOf(b.id, t.id);
        return `<td><button class="lx-cellbtn" data-la="cell" data-b="${e_(b.id)}" data-t="${e_(t.id)}" aria-label="${e_(b.name + ' · ' + t.label + ': ' + st.label)}">${st.ic()}${n ? `<sup class="lx-sup">(${n})</sup>` : ''}${c.note ? `<span class="lx-note">(${e_(c.note)})</span>` : ''}${c.status === 'pending' && c.since ? `<span class="lx-date">${dm(c.since)}</span>` : ''}${ta && +ta.inserted_30d > 0 && c.status !== 'ok' ? '<span class="lx-auto" title="La app leyó correos de este tipo en los últimos 30 días">la app lo lee</span>' : ''}</button></td>`;
      }).join('')}<td></td></tr>`).join('');
      const tot = (s) => B.map((b) => T.filter((t) => ((m.get(key(b.id, t.id)) || {}).status || 'untested') === s).length);
      const untested = tot('untested');
      const frow = (cls, l, xs) => `<tr class="${cls}"><th>${l}</th>${xs.map((x) => `<td>${Nf(x)}</td>`).join('')}<td></td></tr>`;
      return `<section class="card lx-card">
        <div class="lx-card-head"><div><h2>Qué lee la app, banco por banco</h2><p>Toca una celda para cambiar su estado, una nota corta o el detalle. Los totales se cuentan solos.</p></div>
          <div class="lx-actions"><button class="lx-btn" data-la="copy">${ic('copy', 15)} Copiar para Notion</button><button class="lx-btn primary" data-la="bank">${ic('plus', 15)} Banco</button></div></div>
        <div class="lx-scroll"><table class="lx-table">
          <thead><tr><th><span class="lx-cellbtn lx-bankhead" style="cursor:default">Tipo de movimiento</span></th>${head}<th style="width:1%"><button class="lx-cellbtn lx-add" data-la="bank" title="Agregar banco">${ic('plus', 16)}</button></th></tr></thead>
          <tbody>${rows}<tr class="lx-addrow"><th><button class="lx-cellbtn lx-add" data-la="type">${ic('plus', 15)} Tipo de movimiento</button></th>${B.map(() => '<td></td>').join('')}<td></td></tr></tbody>
          <tfoot>${frow('lx-total', 'Movimientos que se leen', tot('ok'))}${frow('', 'Movimientos pendientes', tot('pending'))}${frow('', 'Movimientos que no existen en correo', tot('no_email'))}${untested.some(Boolean) ? frow('', 'Sin probar', untested) : ''}</tfoot>
        </table></div>
        <div class="lx-foot">
          <div class="lx-legend">${Object.entries(ST).map(([, s]) => `<span>${s.ic()} ${s.label}</span>`).join('')}<span><span class="lx-date">15/11</span> pendiente desde</span></div>
          ${notes.length ? `<ol class="lx-notes">${notes.map((f) => `<li><b>(${f.n}) ${e_(this.bankName(f.c.bank_id))} · ${e_(this.typeLabel(f.c.type_id))}.</b> ${e_(f.c.detail)}</li>`).join('')}</ol>` : ''}
        </div></section>`;
    }
    banksView() {
      const act = this.d.act, B = this.banks();
      if (!act) return '<section class="card lx-card"><div class="lx-card-head"><div><h2>Qué bancos lee la app</h2><p>Falta la vista <code>reader_bank_activity</code>: corre sql/altanto_lectores_v26.sql y toca Actualizar.</p></div></div></section>';
      // Unión: los de la matriz y los que aparecen en los eventos.
      const rows = B.map((b) => ({ b, a: this.actOf(b) }));
      act.filter((a) => !B.some((b) => a.bank_key === b.id || a.bank_key === b.name.toLowerCase()) && !this.d.banks.some((b) => b.active === false && (a.bank_key === b.id || a.bank_key === b.name.toLowerCase()))).forEach((a) => rows.push({ b: null, a }));
      const order = { faulty: 0, stopped: 1, ok: 2, none: 3 };
      rows.forEach((r) => (r.rs = this.readState(r.a)));
      rows.sort((x, y) => (x.b ? 1 : 0) - (y.b ? 1 : 0) || order[x.rs.k] - order[y.rs.k] || (+(y.a || {}).inserted_30d || 0) - (+(x.a || {}).inserted_30d || 0));
      const cnt = (k) => rows.filter((r) => r.rs.k === k).length;
      const miss = this.d.inbox.filter((i) => i.kind === 'new_bank' && i.status === 'new' && i.source !== 'activity');
      const pct = (a) => (a && +a.emails_30d ? ((a.missing_30d / a.emails_30d) * 100).toFixed(1) + ' %' : '—');
      const row = ({ b, a, rs }) => `<tr>
        <th><span class="lx-cellbtn lx-rowlabel">${e_(b ? b.name : a.bank)}</span></th>
        <td><span class="lx-cellbtn"><span class="lx-state"><span class="dot" style="background:${rs.c}"></span>${rs.l}</span></span></td>
        <td class="lx-num">${a ? Nf(a.inserted_30d) : '0'}</td>
        <td class="lx-num">${a ? Nf(a.installs) : '—'}</td>
        <td class="lx-num">${a && a.last_day ? dm(a.last_day) : '—'}</td>
        <td class="lx-num">${pct(a)}</td>
        <td>${b ? '<span class="lx-cellbtn lx-note">Sí</span>' : `<button class="lx-cellbtn lx-add" data-la="bank" data-name="${e_(a.bank)}">${ic('plus', 14)} Agregar a la matriz</button>`}</td></tr>`;
      return `<section class="card lx-card">
        <div class="lx-card-head"><div><h2>Qué bancos lee la app</h2><p>Sale solo de los correos que la app convirtió en movimientos (eventos <code>email_parse</code> de TestFlight y App Store, 90 días; sin los de desarrollo). No hay que anotar nada.</p></div>
          <div class="lx-actions"><button class="lx-btn" data-la="detect"${this.s.busy ? ' disabled' : ''}>${ic('search', 15)} Buscar ahora</button></div></div>
        <div class="lx-card-head" style="padding-top:0"><div class="lx-legend"><span><span class="dot" style="background:var(--lx-ok)"></span> Lee · ${cnt('ok')}</span><span><span class="dot" style="background:var(--lx-warn)"></span> Lee con fallas (≥ 5 % sin monto) · ${cnt('faulty')}</span><span><span class="dot" style="background:var(--lx-bad)"></span> Dejó de leer (nada en 30 días) · ${cnt('stopped')}</span><span><span class="dot" style="background:var(--lx-mute)"></span> Sin lecturas · ${cnt('none')}</span></div></div>
        <div class="lx-scroll"><table class="lx-table lx-banks"><thead><tr><th><span class="lx-cellbtn">Banco</span></th><th><span class="lx-cellbtn">Estado</span></th><th class="lx-num">Leídos · 30 d</th><th class="lx-num">Personas</th><th class="lx-num">Última lectura</th><th class="lx-num">Sin monto · 30 d</th><th><span class="lx-cellbtn">En la matriz</span></th></tr></thead>
          <tbody>${rows.map(row).join('')}</tbody></table></div>
        <div class="lx-foot"><p class="lx-meta" style="margin:0">La revisión automática (cada hora) agrega sola a la matriz cada banco que la app lee y faltaba; «Buscar ahora» la corre en el momento.${(this.d.tact || []).length ? '' : ' Por tipo de movimiento todavía no se sabe solo: falta que la app mande <code>movement_type</code> en <code>email_parse</code>.'}</p></div>
      </section>
      <section class="card lx-card">
        <div class="lx-card-head"><div><h2>Bancos que llegan y no se leen</h2><p>Correos con pinta de banco de remitentes que ningún lector conoce (eventos <code>parser_miss</code>).</p></div></div>
        ${miss.length ? `<div class="lx-list">${miss.map((i) => `<div class="lx-item"><div class="lx-item-main"><div class="lx-item-top"><span class="lx-chip new_bank">Banco nuevo</span><span class="lx-item-title">${e_(i.sender_domain || 'Remitente desconocido')}</span></div>${i.subject ? `<div class="lx-subject">${e_(i.subject)}</div>` : ''}<div class="lx-meta">${Nf(i.installs)} personas · ${Nf(i.emails)} correos · último ${dm(i.last_seen)}</div></div><div class="lx-actions"><button class="lx-btn primary" data-la="assign" data-id="${e_(i.id)}">Asignar a una celda</button></div></div>`).join('')}</div>`
        : `<div class="lx-empty">${(this.d.inbox || []).some((i) => i.source === 'parser_miss') ? 'Ninguno nuevo.' : 'Todavía no llega ninguno: la app tiene que empezar a mandar <code>parser_miss</code> (qué mandar: arriba de sql/altanto_lectores_v26.sql).'}</div>`}
      </section>`;
    }
    inbox() {
      const F = this.s.inboxF;
      const list = this.d.inbox.filter((i) => (F === 'open' ? i.status === 'new' : F === 'assigned' ? i.status === 'assigned' : i.status === 'ignored' || i.status === 'resolved'))
        .sort((a, b) => (b.installs || 0) - (a.installs || 0) || String(b.last_seen).localeCompare(String(a.last_seen)));
      const cnt = (f) => this.d.inbox.filter(f).length;
      const item = (i) => {
        const who = i.bank_id ? this.bankName(i.bank_id) : i.sender_domain || 'Remitente desconocido';
        const cellTxt = i.type_id ? ' · ' + this.bankName(i.bank_id) + ' › ' + this.typeLabel(i.type_id) : '';
        const acts = i.status === 'new'
          ? (i.kind === 'new_bank' && i.bank_id
            ? `<button class="lx-btn primary" data-la="inbox-status" data-id="${e_(i.id)}" data-v="resolved" title="Ya revisaste su columna en la Matriz">Revisado</button><button class="lx-btn" data-la="bank" data-b="${e_(i.bank_id)}" title="Ocultar su columna si no se va a leer">Editar u ocultar</button>`
            : `<button class="lx-btn primary" data-la="assign" data-id="${e_(i.id)}">Asignar a una celda</button><button class="lx-btn" data-la="inbox-status" data-id="${e_(i.id)}" data-v="ignored" title="Promos, avisos de seguridad: no son movimientos">No es movimiento</button>`)
          : i.status === 'assigned' ? `<button class="lx-btn" data-la="cell" data-b="${e_(i.bank_id)}" data-t="${e_(i.type_id)}">Abrir celda</button><button class="lx-btn" data-la="inbox-status" data-id="${e_(i.id)}" data-v="resolved">Ya se lee</button>`
          : `<button class="lx-btn" data-la="inbox-status" data-id="${e_(i.id)}" data-v="new">Volver a revisar</button>`;
        return `<div class="lx-item"><div class="lx-item-main">
            <div class="lx-item-top"><span class="lx-chip ${e_(i.kind)}">${e_(KIND[i.kind] || i.kind)}</span><span class="lx-item-title">${e_(who)}</span>${i.bank_id && i.sender_domain ? `<span class="lx-meta">${e_(i.sender_domain)}</span>` : ''}</div>
            ${i.subject ? `<div class="lx-subject">${e_(i.subject)}</div>` : ''}
            ${i.notes ? `<div class="lx-meta">${e_(i.notes)}</div>` : ''}
            <div class="lx-meta">${i.installs ? Nf(i.installs) + ' personas · ' + Nf(i.emails) + ' correos · ' : ''}${i.first_seen === i.last_seen ? dm(i.last_seen) : dm(i.first_seen) + '–' + dm(i.last_seen)} · ${e_(SRC[i.source] || i.source)}${i.status === 'resolved' ? ' · resuelta' : i.status === 'ignored' ? ' · no es movimiento' : ''}${e_(cellTxt)}</div>
          </div><div class="lx-actions">${acts}</div></div>`;
      };
      return `<section class="card lx-card">
        <div class="lx-card-head"><div><h2>Plantillas y bancos no contemplados</h2><p>Entran solas cada hora: cuando un banco pasa del 5 % «sin monto», cuando la app lee un banco que no está en la matriz o cuando no entiende un correo con pinta de banco. Cada caso nuevo avisa por correo hasta que alguien lo toma.</p></div>
          <div class="lx-actions"><button class="lx-btn" data-la="detect"${this.s.busy ? ' disabled' : ''}>${ic('search', 15)} Buscar ahora</button><button class="lx-btn primary" data-la="new-item">${ic('plus', 15)} Anotar a mano</button></div></div>
        <div class="lx-card-head" style="padding-top:0"><div class="seg" role="group" aria-label="Casos" data-mark="lx-box">${[['open', 'Nuevas · ' + cnt((i) => i.status === 'new')], ['assigned', 'En curso · ' + cnt((i) => i.status === 'assigned')], ['closed', 'Cerradas · ' + cnt((i) => i.status === 'ignored' || i.status === 'resolved')]].map(([v, l]) => `<button class="${F === v ? 'on' : ''}" aria-pressed="${F === v}" data-la="inboxF" data-v="${v}">${F === v ? '<i class="pill-on"></i>' : ''}<span>${l}</span></button>`).join('')}</div></div>
        <div class="lx-list">${list.length ? list.map(item).join('') : `<div class="lx-empty">${F === 'open' ? 'Nada por revisar.' : 'Nada en esta lista.'}</div>`}</div>
        <div class="lx-foot"><ol class="lx-steps">
          <li><b>Cambió el formato:</b> ubicar el correo nuevo del banco (Gmail de prueba o un tester), <b>Asignar</b> a su banco y tipo (la celda queda pendiente) y pasarlo a quien mantiene el lector. Plazo: 1 día hábil.</li>
          <li><b>Banco nuevo:</b> decidir si se lee. Si sí, marcar sus celdas en la Matriz y dar <b>Revisado</b>; si no, <b>Editar u ocultar</b> su columna. Plazo: 3 días hábiles.</li>
          <li><b>Plantilla nueva:</b> si es un movimiento, <b>Asignar</b>; si es promo o aviso, <b>No es movimiento</b>.</li>
          <li>Al publicar la versión que lo arregla, marcar la celda «se lee» con la versión: el caso se cierra solo. Si vuelve a pasar, se reabre.</li>
        </ol></div>
      </section>`;
    }
    history() {
      const L = this.d.log.slice().sort((a, b) => String(b.changed_at).localeCompare(String(a.changed_at)));
      const st = (s) => (s && ST[s] ? ST[s].ic() + ' ' + ST[s].label : '—');
      return `<section class="card lx-card">
        <div class="lx-card-head"><div><h2>Historial de cambios</h2><p>Cada cambio de estado, nota o versión de una celda, con quién lo hizo.</p></div></div>
        ${L.length ? L.map((x) => `<div class="lx-log"><time>${e_(new Date(x.changed_at).toLocaleString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}</time>
          <div class="lx-log-what"><b>${e_(this.bankName(x.bank_id))} · ${e_(this.typeLabel(x.type_id))}</b>&nbsp; ${x.old_status ? st(x.old_status) + ' →' : ''} ${st(x.new_status)}</div>
          <small>${e_([x.changed_by, x.app_version && 'versión ' + x.app_version, x.note && '(' + x.note + ')', x.detail].filter(Boolean).join(' · '))}</small></div>`).join('') : '<div class="lx-empty">Todavía no hay cambios.</div>'}
      </section>`;
    }
    dialog() {
      const D = this.s.dlg, busy = this.s.busy;
      const err = D.err ? `<div class="lx-err">${e_(D.err)}</div>` : '';
      const btns = (save, extra) => `<div class="lx-dialog-actions">${extra || '<span></span>'}<div><button class="lx-btn" data-la="close">Cancelar</button><button class="lx-btn primary" data-la="${save}"${busy ? ' disabled' : ''}>${busy ? 'Guardando…' : 'Guardar'}</button></div></div>`;
      const wrap = (h) => `<div class="lx-overlay${this._dlgOpen ? '' : ' anim-in'}"><div class="lx-dialog" role="dialog" aria-modal="true" aria-label="${(/<h3>(.*?)<\/h3>/.exec(h) || [])[1] || 'Editar'}">${h}</div></div>`;
      const opt = (list, cur, v, l, ph) => `<option value="">${ph}</option>` + list.map((x) => `<option value="${e_(x[v])}"${x[v] === cur ? ' selected' : ''}>${e_(x[l])}</option>`).join('');
      if (D.kind === 'cell') {
        const c = this.cell(D.b, D.t), r = (k, f) => (D[k] != null ? D[k] : f || '');
        const ta = this.tActOf(D.b, D.t);
        return wrap(`<h3>${e_(this.bankName(D.b))} · ${e_(this.typeLabel(D.t))}</h3>
          <div class="lx-status">${Object.entries(ST).map(([k, s]) => `<button class="${D.status === k ? 'on' : ''}" aria-pressed="${D.status === k}" data-la="pick" data-v="${k}" title="${e_(s.long)}">${s.ic()} ${s.label}</button>`).join('')}</div>
          <label class="lx-field">Nota corta (sale entre paréntesis en la celda)<input id="f_note" maxlength="60" value="${e_(r('f_note', c.note))}" placeholder="Plin, sólo soles"></label>
          <label class="lx-field">Detalle (sale como nota al pie numerada)<textarea id="f_detail" maxlength="600" placeholder="Qué pasa, ejemplo del asunto, enlace al PR…">${e_(r('f_detail', c.detail))}</textarea></label>
          <div class="lx-row2"><label class="lx-field">${D.status === 'pending' ? 'Pendiente desde' : 'Fecha'}<input id="f_since" type="date" value="${e_(r('f_since', c.since || (D.status === 'pending' ? today() : '')))}"></label>
          <label class="lx-field">Versión de la app<input id="f_version" maxlength="20" value="${e_(r('f_version', c.app_version))}" placeholder="1.8.2"></label></div>
          ${ta ? `<div class="lx-meta">La app leyó ${Nf(ta.inserted_30d)} correo(s) de este tipo en 30 días · último ${dm(ta.last_day)}${+ta.missing_30d ? ' · ' + Nf(ta.missing_30d) + ' sin monto' : ''}</div>` : ''}
          ${c.updated_by ? `<div class="lx-meta">Último cambio: ${e_(c.updated_by)}${c.updated_at ? ' · ' + e_(dm(String(c.updated_at).slice(0, 10))) : ''}</div>` : ''}
          ${err}${btns('save-cell')}`);
      }
      if (D.kind === 'bank') {
        const b = D.id ? this.d.banks.find((x) => x.id === D.id) : null;
        return wrap(`<h3>${b ? 'Editar ' + e_(b.name) : 'Agregar banco'}</h3><p class="lx-sub">${b ? 'Los dominios sirven para reconocer sus correos cuando ningún lector los entiende.' : 'Su columna aparece con todo «sin probar».'}</p>
          <label class="lx-field">Nombre<input id="f_name" maxlength="40" value="${e_(b ? b.name : D.name || '')}" placeholder="Banco Falabella"></label>
          <label class="lx-field">Dominios de sus correos (separados por coma)<input id="f_domains" value="${e_(b ? (b.email_domains || []).join(', ') : D.domains || '')}" placeholder="bancofalabella.pe"></label>
          ${err}${btns('save-bank', b ? `<button class="lx-btn danger" data-la="hide" data-k="bank" data-id="${e_(b.id)}">Ocultar columna</button>` : '')}`);
      }
      if (D.kind === 'type') {
        const t = D.id ? this.d.types.find((x) => x.id === D.id) : null;
        return wrap(`<h3>${t ? 'Editar tipo de movimiento' : 'Agregar tipo de movimiento'}</h3>
          <label class="lx-field">Nombre<input id="f_label" maxlength="60" value="${e_(t ? t.label : '')}" placeholder="Pago de tarjeta de crédito"></label>
          ${err}${btns('save-type', t ? `<button class="lx-btn danger" data-la="hide" data-k="type" data-id="${e_(t.id)}">Ocultar fila</button>` : '')}`);
      }
      if (D.kind === 'assign') {
        const it = this.d.inbox.find((i) => i.id === D.id);
        return wrap(`<h3>Asignar a una celda</h3><p class="lx-sub">${e_(it.subject || it.sender_domain || '')}</p>
          <label class="lx-field">Banco<select id="f_bank">${opt(this.banks(), it.bank_id, 'id', 'name', 'Elige el banco…')}</select></label>
          ${!it.bank_id && it.sender_domain ? `<button class="lx-btn" style="align-self:flex-start" data-la="bank-from-item">${ic('plus', 15)} Es un banco nuevo: agregar «${e_(it.sender_domain)}»</button>` : ''}
          <label class="lx-field">Tipo de movimiento<select id="f_type">${opt(this.types(), it.type_id, 'id', 'label', 'Elige el tipo…')}</select></label>
          <p class="lx-sub" style="margin:0">La celda queda en pendiente desde hoy y el asunto se guarda en su detalle.</p>
          ${err}${btns('save-assign')}`);
      }
      if (D.kind === 'item') {
        return wrap(`<h3>Anotar plantilla o banco</h3><p class="lx-sub">Un correo que alguien vio y la app no leyó.</p>
          <label class="lx-field">Banco<select id="f_bank">${opt(this.banks(), '', 'id', 'name', 'Banco nuevo / no sé')}</select></label>
          <label class="lx-field">Dominio del remitente<input id="f_domain" placeholder="bancofalabella.pe"></label>
          <label class="lx-field">Asunto (sin montos ni nombres)<input id="f_subject" maxlength="200" placeholder="Realizaste una compra por $ con tu tarjeta"></label>
          <label class="lx-field">Notas<textarea id="f_notes" maxlength="600" placeholder="Quién lo reportó, qué tipo de movimiento parece…"></textarea></label>
          ${err}${btns('save-item')}`);
      }
      return '';
    }
  }

  window.LX = new Lectores();
})();

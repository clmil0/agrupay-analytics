// Sección «Caídas de banco» del panel: cuando un banco deja de mandar correos,
// anunciarlo en la app (aviso 1a / 1b), avisar por push a quien usa ese banco
// (1d) y cerrarlo cuando vuelve (1c). Sale del diseño «Caidas de banco».
//
// Tabla bank_outages y funciones outage_* en sql/altanto_caidas_v33.sql; el
// envío real del push lo hace la función bank-outage-push. Lo que este módulo
// llama por RPC:
//   outage_status()                         → filas de bank_outages de los últimos 7 días
//   outage_banks()                          → bank, name, last_email_at, emails_7d, phones, phones_old
//   outage_open(p_bank, p_from, p_kind, p_hours)
//   outage_extend(p_bank, p_hours)
//   outage_resolve(p_bank, p_at)
//   outage_cancel(p_bank)
//   outage_push(p_banks, p_dir, p_send)     → ensayo (p_send=false) o envío; devuelve
//                                             { phones, phones_old, title, body, queued_only }
// Si faltan, se muestran datos de ejemplo y nada se guarda.
//
// Mismo esquema que js/lectores.js: dibuja en un elemento propio que el panel
// muda a [data-own]; sus botones usan data-ca para no chocar con el panel.
'use strict';
(function () {
  const SB = 'https://zxfeixwrruclypwjuhnl.supabase.co';
  const KEY = 'sb_publishable_wJE6quWd2Lu_4rgYvF39CA_iur9-VeT';
  const MIN = 60000, H = 60 * MIN;
  const DEF_HOURS = 12, MAX_HOURS = 48, UP_WINDOW = 6 * H;

  const e_ = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  // Lima es UTC−5 todo el año.
  const limaDay = (t) => new Date(t - 5 * H).toISOString().slice(0, 10);
  const limaMid = (t) => Date.parse(limaDay(t) + 'T05:00:00Z');
  const hm = (t) => { const d = new Date(t - 5 * H); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); };
  const hmd = (t, now) => { const a = limaDay(t), b = limaDay(now); return hm(t) + (a > b ? ' (mañana)' : a < b ? ' (ayer)' : ''); };
  const dayLabel = (t, now) => { const a = limaDay(t); if (a === limaDay(now)) return 'Hoy'; if (a === limaDay(now - 24 * H)) return 'Ayer'; return new Date(t - 5 * H).toLocaleDateString('es-PE', { timeZone: 'UTC', day: 'numeric', month: 'short' }).replace('.', ''); };
  const dur = (ms) => { const m = Math.max(0, Math.round(ms / MIN)), h = Math.floor(m / 60), r = m % 60; return h ? h + ' h' + (r ? ' ' + pad(r) + ' min' : '') : r + ' min'; };
  const nf = (n) => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const parseHM = (s) => { const x = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return x ? +x[1] * 60 + +x[2] : null; };
  const atToday = (s, now) => { const m = parseHM(s); return m == null ? null : limaMid(now) + m * MIN; };
  const and = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);
  const q = (s) => "'" + s + "'";
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  const ts = (v) => (v == null ? null : typeof v === 'number' ? v : Date.parse(v));
  const inWindow = (t) => { const h = new Date(t - 5 * H).getUTCHours(); return h >= 7 && h < 22; };

  const ICX = {
    bell: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',
    check: 'M20 6L9 17l-5-5',
    x: 'M18 6L6 18M6 6l12 12',
  };
  const ic = (k, s, w) => `<svg width="${s || 15}" height="${s || 15}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICX[k]}"/></svg>`;
  const KIND = { down: 'No llegan', delayed: 'Llegan tarde' };

  // ── Datos de ejemplo ──
  function demoData() {
    const now = Date.now();
    const banks = [
      ['yape', 'Yape', 294, 1284, 63], ['bcp', 'BCP', 3, 2310, 118], ['interbank', 'Interbank', 84, 906, 41],
      ['bbva', 'BBVA', 11, 1172, 57], ['scotiabank', 'Scotiabank', 30, 488, 22], ['plin', 'Plin', 2, 1530, 74],
    ].map(([bank, name, lag, phones, old]) => ({ bank, name, last_email_at: now - lag * MIN, emails_7d: phones * 3, phones, phones_old: old }));
    const at = (days, h) => limaMid(now) - days * 24 * H + parseHM(h) * MIN;
    const past = (id, bank, kind, days, from, to, status, pd, pu) => ({ id, bank, kind, started_at: at(days, from), expires_at: at(days, from) + DEF_HOURS * H, status, resolved_at: to ? at(days, to) : null,
      push_down_at: pd ? at(days, pd[0]) : null, push_down_phones: pd ? pd[1] : null, push_up_at: pu ? at(days, pu[0]) : null, push_up_phones: pu ? pu[1] : null });
    const outages = [
      { id: 1, bank: 'yape', kind: 'down', started_at: now - 292 * MIN, expires_at: now - 292 * MIN + DEF_HOURS * H, status: 'open', resolved_at: null, push_down_at: now - 267 * MIN, push_down_phones: 1221, push_up_at: null, push_up_phones: null },
      { id: 2, bank: 'interbank', kind: 'delayed', started_at: now - 82 * MIN, expires_at: now - 82 * MIN + DEF_HOURS * H, status: 'open', resolved_at: null, push_down_at: null, push_down_phones: null, push_up_at: null, push_up_phones: null },
      past(-1, 'bbva', 'delayed', 2, '08:15', '10:02', 'resolved'),
      past(-2, 'bcp', 'down', 4, '18:40', '22:15', 'resolved', ['18:52', 2104], ['22:20', 2087]),
      past(-3, 'scotiabank', 'down', 5, '07:50', null, 'open'),
      past(-4, 'plin', 'delayed', 6, '12:30', '12:55', 'canceled'),
    ];
    return { banks, outages };
  }

  // ── Supabase ──
  async function rpc(fn, body, tk) {
    const res = await fetch(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    if (res.status === 401) throw Object.assign(new Error('La sesión venció'), { code: 401 });
    if (!res.ok) {
      let msg = res.status + '';
      try { const j = await res.json(); msg = j.message || j.hint || msg; } catch (e) {}
      throw Object.assign(new Error(msg), { code: res.status });
    }
    return res.status === 204 ? null : res.json().catch(() => null);
  }

  class Caidas {
    constructor() {
      this.s = { mode: 'idle', notice: null, dlg: null, busy: false, form: this.blankForm() };
      this.d = null;
      this.wantLive = null;
      this.el = document.createElement('div');
      this.el.className = 'cx';
      this.el.addEventListener('click', (e) => this.onClick(e));
      this.el.addEventListener('change', (e) => this.onChange(e));
      this.el.addEventListener('input', (e) => this.onInput(e));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.s.dlg && this.el.isConnected) this.set({ dlg: null }); });
      // El reloj avanza: «hace…», «vence en…» y la ventana del push se ponen al día cada minuto.
      setInterval(() => { if (this.el.isConnected && this.d && !this.s.dlg && !this.el.contains(document.activeElement)) this.render(); }, MIN);
    }
    blankForm() { return { banks: [], from: '', kind: 'down', hours: DEF_HOURS }; }

    mount(host, app) {
      this.app = app;
      const live = !app.forceDemo && !!app.session();
      if (host.firstChild !== this.el) host.appendChild(this.el);
      if (live !== this.wantLive || !this.d) { this.wantLive = live; this.load(); }
      else if (!this.el.firstChild) this.render();
      if (this.s.dlg) document.documentElement.classList.add('noscroll');
    }
    invalidate() { this.d = null; }
    // Para el menú del panel: cuántas caídas hay abiertas (null si todavía no se leyó).
    openCount() { return this.d ? this.open().length : null; }

    set(p) { Object.assign(this.s, p); this.render(); }
    setForm(p) { this.s.form = { ...this.s.form, ...p }; this.render(); }
    setDlg(p) { this.s.dlg = { ...this.s.dlg, ...p }; this.render(); }
    toast(t) {
      clearTimeout(this._tt);
      let el = document.querySelector('.lx-toast');
      if (!el) { el = document.createElement('div'); el.className = 'lx-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
      el.textContent = t;
      this._tt = setTimeout(() => el.remove(), 3200);
    }
    token() { return this.app.token(); }
    // El menú lateral muestra cuántas hay abiertas: se vuelve a dibujar si cambió.
    syncBadge() { const n = this.openCount(); if (n !== this._badge) { this._badge = n; if (this.app && this.app.state.section === 'caidas') this.app.render(); } }

    async load() {
      if (!this.wantLive) { this.d = demoData(); this.set({ mode: 'demo', notice: null }); this.syncBadge(); return; }
      const seq = (this._seq = (this._seq || 0) + 1);
      this.set({ mode: 'loading', notice: null });
      try {
        const tk = await this.token();
        if (!tk) throw Object.assign(new Error('La sesión venció'), { code: 401 });
        const d = await this.fetchAll(tk);
        if (seq !== this._seq) return;
        this.d = d;
        this.set({ mode: 'live', notice: !d.banks.length ? 'outage_banks() vino vacía. ¿Tu cuenta está en analytics_admins?' : null });
      } catch (e) {
        if (seq !== this._seq) return;
        this.d = demoData();
        const miss = e.code === 404 || /outage_|does not exist|schema cache/i.test(e.message);
        this.set({ mode: 'demo', notice: (e.code === 401 ? 'La sesión venció. Vuelve a entrar con Google.' : miss ? 'Faltan las funciones de caídas en Supabase: corre sql/altanto_caidas_v33.sql y toca Actualizar.' : 'No se pudo leer Supabase: ' + e.message) + ' Mostrando datos de ejemplo: nada se guarda ni se envía.' });
      }
      this.syncBadge();
    }
    async fetchAll(tk) {
      const [outages, banks] = await Promise.all([rpc('outage_status', {}, tk), rpc('outage_banks', {}, tk)]);
      return {
        outages: (outages || []).map((o) => ({ ...o, started_at: ts(o.started_at), expires_at: ts(o.expires_at), resolved_at: ts(o.resolved_at), push_down_at: ts(o.push_down_at), push_up_at: ts(o.push_up_at) })),
        banks: (banks || []).map((b) => ({ ...b, last_email_at: ts(b.last_email_at), emails_7d: +b.emails_7d || 0, phones: +b.phones || 0, phones_old: +b.phones_old || 0 })),
      };
    }

    // Escritura: en vivo va a Supabase y se vuelve a leer; en el ejemplo se queda en memoria.
    async write(fn, demoFn, ok, after) {
      this.set({ busy: true });
      try {
        if (this.s.mode === 'live') {
          const tk = await this.token();
          if (!tk) throw Object.assign(new Error('La sesión venció'), { code: 401 });
          await fn(tk);
          this.d = await this.fetchAll(tk);
        } else demoFn();
        this.s.busy = false;
        this.s.dlg = null;
        if (after) after();
        this.render();
        this.syncBadge();
        if (ok) this.toast((typeof ok === 'function' ? ok() : ok) + (this.s.mode === 'demo' ? ' (ejemplo: no se guarda)' : ''));
        return true;
      } catch (e) {
        this.set({ busy: false, dlg: this.s.dlg && { ...this.s.dlg, err: (e.code === 403 || e.code === 42501 ? 'Tu cuenta no puede hacer esto (¿no está en analytics_admins?). ' : '') + e.message } });
        return false;
      }
    }
    patchDemo(id, p) { this.d.outages = this.d.outages.map((o) => (o.id === id ? { ...o, ...p } : o)); }

    // ── Derivados ──
    now() { return Date.now(); }
    bank(id) { return this.d.banks.find((b) => b.bank === id) || { bank: id, name: id, phones: 0, phones_old: 0, last_email_at: null }; }
    name(id) { return this.bank(id).name; }
    reach(id) { const b = this.bank(id); return Math.max(0, b.phones - b.phones_old); }
    isOpen(o, now) { return o.status === 'open' && (now || this.now()) < o.expires_at; }
    open() { const now = this.now(); return this.d.outages.filter((o) => this.isOpen(o, now)).sort((a, b) => a.started_at - b.started_at); }
    upLeft(o, now) { return o.status === 'resolved' && o.push_down_at && !o.push_up_at ? UP_WINDOW - ((now || this.now()) - o.resolved_at) : -1; }
    lag(b, now) { return b.last_email_at ? now - b.last_email_at : Infinity; }
    // Atrasado: más de 1 h sin correos y, a su ritmo de los últimos 7 días, ya tendrían que haber
    // llegado al menos 3. Así un banco con pocas lecturas no parece caído sólo por estar callado.
    isLate(b, now) { const lag = this.lag(b, now); return lag >= H && (lag === Infinity || (b.emails_7d / (7 * 24 * H)) * lag >= 3); }
    // Bancos atrasados que no tienen una caída abierta: si son 3 o más, parece Gmail.
    lateCount() { const now = this.now(), ids = this.open().map((o) => o.bank); return this.d.banks.filter((b) => b.emails_7d > 0 && this.isLate(b, now) && !ids.includes(b.bank)).length; }
    openSql(F) { return F.banks.map((x) => 'select * from outage_open(' + q(x) + ', ' + q(F.from || 'HH:MM') + (F.kind !== 'down' ? ', ' + q(F.kind) : '') + (F.hours !== DEF_HOURS ? ', p_hours => ' + F.hours : '') + ');').join('\n'); }
    formState() {
      const F = this.s.form, now = this.now(), openIds = this.open().map((o) => o.bank);
      const from = atToday(F.from, now);
      let err = null;
      if (F.banks.some((b) => openIds.includes(b))) err = 'Ese banco ya tiene una caída abierta: usa Extender o Volvió.';
      else if (from != null && from > now) err = 'No puede estar en el futuro: ahora son las ' + hm(now) + '.';
      return { F, now, from, err, ok: !err && F.banks.length && from != null, openIds };
    }

    // ── Acciones ──
    onClick(e) {
      const el = e.target.closest('[data-ca]');
      if (!el) { if (e.target.classList.contains('lx-overlay')) this.set({ dlg: null }); return; }
      if (el.disabled) return;
      const a = el.dataset.ca, ds = el.dataset, D = this.s.dlg;
      const O = ds.id != null ? this.d.outages.find((o) => String(o.id) === ds.id) : null;
      if (a === 'close') this.set({ dlg: null });
      else if (a === 'f-bank') { const F = this.s.form; this.setForm({ banks: F.banks.includes(ds.b) ? F.banks.filter((x) => x !== ds.b) : F.banks.concat(ds.b) }); }
      else if (a === 'f-kind') this.setForm({ kind: ds.v });
      else if (a === 'use') { const b = this.bank(ds.b); this.setForm({ banks: [ds.b], from: b.last_email_at ? hm(b.last_email_at) : '' }); const t = this.el.querySelector('[data-anchor="form"]'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else if (a === 'announce') { if (this.formState().ok) this.set({ dlg: { type: 'announce', confirm: '' } }); }
      else if (a === 'push') this.set({ dlg: { type: 'push', dir: ds.dir, sel: ds.ids ? ds.ids.split(',') : [], step: 'pick' } });
      else if (a === 'extend') this.set({ dlg: { type: 'extend', id: O.id, hours: 6 } });
      else if (a === 'resolve') this.set({ dlg: { type: 'resolve', id: O.id, mode: 'now', time: hm(this.now()), confirm: '' } });
      else if (a === 'cancel') this.set({ dlg: { type: 'cancel', id: O.id, confirm: '' } });
      else if (a === 'd-sel') this.setDlg({ sel: D.sel.includes(ds.id) ? D.sel.filter((x) => x !== ds.id) : D.sel.concat(ds.id) });
      else if (a === 'd-mode') this.setDlg({ mode: ds.v, err: null });
      else if (a === 'd-hours') this.setDlg({ hours: +ds.v, err: null });
      else if (a === 'd-back') this.setDlg({ step: 'pick', err: null });
      else if (a === 'go') this.go();
    }
    onChange(e) {
      const t = e.target;
      if (t.id === 'cx-from') this.setForm({ from: t.value });
      else if (t.id === 'cx-hours') this.setForm({ hours: +t.value });
      else if (t.id === 'cx-time') this.setDlg({ time: t.value, err: null });
    }
    // Mientras se arrastra o se escribe, sólo se tocan los textos: volver a dibujar perdería el foco.
    onInput(e) {
      const t = e.target;
      if (t.id === 'cx-hours') {
        const h = +t.value, F = this.s.form, from = atToday(F.from, this.now());
        this.el.querySelector('[data-hours]').textContent = h + ' h';
        this.el.querySelector('[data-expiry]').textContent = from != null ? 'hasta las ' + hmd(from + h * H, this.now()) : 'desde la hora que pongas';
        this.el.querySelector('[data-sql]').textContent = F.banks.length ? this.openSql({ ...F, hours: h }) : '-- elige un banco';
      } else if (t.id === 'cx-confirm') {
        this.s.dlg.confirm = t.value;
        const go = this.el.querySelector('[data-ca="go"]');
        if (go) go.disabled = this.goDisabled();
      }
    }
    confirmWord() {
      const D = this.s.dlg;
      const word = (ids) => (ids.length > 1 ? ids.length + ' bancos' : this.name(ids[0]));
      if (D.type === 'announce') return word(this.s.form.banks);
      if (D.type === 'push' && D.step === 'dry') return word(D.sel.map((id) => this.d.outages.find((o) => String(o.id) === id).bank));
      if (D.type === 'resolve' || D.type === 'cancel') return this.name(this.d.outages.find((o) => o.id === D.id).bank);
      return null;
    }
    confirmOk() { const w = this.confirmWord(); return !w || norm(this.s.dlg.confirm) === norm(w); }
    goDisabled() {
      const D = this.s.dlg, now = this.now();
      if (this.s.busy) return true;
      if (D.type === 'push') return D.step === 'pick' ? !this.pushElig().some((o) => D.sel.includes(String(o.id))) : !inWindow(now) || !this.confirmOk();
      if (D.type === 'extend') { const O = this.d.outages.find((o) => o.id === D.id); return (O.expires_at - O.started_at) / H + D.hours > MAX_HOURS; }
      if (D.type === 'resolve') return !!this.resolveErr() || !this.confirmOk();
      return !this.confirmOk();
    }
    pushElig() { const D = this.s.dlg, now = this.now(); return this.d.outages.filter((o) => (D.dir === 'up' ? this.upLeft(o, now) > 0 : this.isOpen(o, now) && !o.push_down_at)); }
    resolveErr() {
      const D = this.s.dlg, O = this.d.outages.find((o) => o.id === D.id), now = this.now();
      if (D.mode !== 'at') return null;
      const m = atToday(D.time, now);
      return m == null || m > now || m < O.started_at ? 'Tiene que ser entre las ' + hm(O.started_at) + ' y ahora (' + hm(now) + ').' : null;
    }

    async go() {
      const D = this.s.dlg, now = this.now();
      if (this.goDisabled()) return;
      if (D.type === 'announce') {
        const { F, from } = this.formState(), names = F.banks.map((x) => this.name(x)), many = F.banks.length > 1;
        return this.write(async (tk) => { for (const b of F.banks) await rpc('outage_open', { p_bank: b, p_from: F.from, p_kind: F.kind, p_hours: F.hours }, tk); },
          () => { let id = Date.now(); F.banks.forEach((b) => this.d.outages.push({ id: id++, bank: b, kind: F.kind, started_at: from, expires_at: from + F.hours * H, status: 'open', resolved_at: null, push_down_at: null, push_down_phones: null, push_up_at: null, push_up_phones: null })); },
          'Anunciado: ' + and(names) + '. Sale el aviso ' + (many ? '1b' : '1a') + ' al abrir la app.', () => { this.s.form = this.blankForm(); });
      }
      const O = D.id != null ? this.d.outages.find((o) => o.id === D.id) : null;
      if (D.type === 'push' && D.step === 'pick') {
        // Ensayo: no manda nada; devuelve a cuántos teléfonos llegaría y el texto exacto.
        const sel = this.pushElig().filter((o) => D.sel.includes(String(o.id)));
        this.set({ busy: true });
        let dry = null;
        try {
          if (this.s.mode === 'live') dry = await rpc('outage_push', { p_banks: sel.map((o) => o.bank), p_dir: D.dir, p_send: false }, await this.token());
          this.s.busy = false;
          this.setDlg({ step: 'dry', confirm: '', dry: dry || null, err: null });
        } catch (e) { this.s.busy = false; this.setDlg({ err: e.message }); }
        return;
      }
      if (D.type === 'push') {
        const sel = this.pushElig().filter((o) => D.sel.includes(String(o.id))), up = D.dir === 'up', v = this.dryView(sel);
        // Sin la URL de bank-outage-push configurada, Supabase lo deja en cola y lo dice.
        this._queued = false;
        return this.write(async (tk) => { const r = await rpc('outage_push', { p_banks: sel.map((o) => o.bank), p_dir: D.dir, p_send: true }, tk); this._queued = !!(r && r.queued_only); },
          () => sel.forEach((o) => this.patchDemo(o.id, up ? { push_up_at: now, push_up_phones: this.reach(o.bank) } : { push_down_at: now, push_down_phones: this.reach(o.bank) })),
          () => 'Push ' + (this._queued ? 'en cola (falta configurar bank-outage-push)' : 'enviado') + ' para ' + nf(v.total) + ' teléfonos.');
      }
      if (D.type === 'extend') {
        const end = O.expires_at + D.hours * H;
        return this.write((tk) => rpc('outage_extend', { p_bank: O.bank, p_hours: D.hours }, tk), () => this.patchDemo(O.id, { expires_at: end }), this.name(O.bank) + ': vence a las ' + hmd(end, now) + '.');
      }
      if (D.type === 'resolve') {
        const at = D.mode === 'now' ? now : atToday(D.time, now);
        // Si se mandó push de caída, se ofrece el de vuelta enseguida.
        const canUp = O.push_down_at && now - at < UP_WINDOW && inWindow(now);
        return this.write((tk) => rpc('outage_resolve', { p_bank: O.bank, p_at: D.mode === 'at' ? D.time : null }, tk), () => this.patchDemo(O.id, { status: 'resolved', resolved_at: at }),
          this.name(O.bank) + ' volvió: sale el aviso 1c.', () => { if (canUp) { const again = this.d.outages.find((o) => o.bank === O.bank && o.status === 'resolved' && this.upLeft(o, now) > 0); if (again) this.s.dlg = { type: 'push', dir: 'up', sel: [String(again.id)], step: 'pick' }; } });
      }
      if (D.type === 'cancel') return this.write((tk) => rpc('outage_cancel', { p_bank: O.bank }, tk), () => this.patchDemo(O.id, { status: 'canceled', resolved_at: now }), 'Caída de ' + this.name(O.bank) + ' quitada.');
    }

    // ── Dibujo ──
    render() {
      if (!this.d) { this.el.innerHTML = `<section class="card lx-card"><div class="lx-empty" style="border-top:0">Cargando caídas…</div></section>`; return; }
      const now = this.now(), open = this.open(), late = this.lateCount();
      const win = inWindow(now);
      const active = document.activeElement && this.el.contains(document.activeElement) ? document.activeElement.id : null;
      this.el.innerHTML = `
        ${this.s.notice ? `<div class="notice">${e_(this.s.notice)}</div>` : ''}
        <div class="datasrc"><span class="ds-main"><span class="dot" style="background:var(--c-blue)"></span><b>Sólo administradores</b><span>Lo que ve y recibe la gente es fijo: aquí eliges banco, desde qué hora, si no llegan o llegan tarde, y cuánto dura como máximo.</span></span>
          <span class="cx-win"><span class="dot" style="background:${win ? 'var(--pos)' : 'var(--warn)'}"></span>Push de 7:00 a 22:00 · ahora ${win ? 'sale' : 'no sale'}</span></div>
        ${late >= 3 ? `<div class="notice cx-alert"><b>${late} bancos sin correos a la vez.</b> Puede ser Gmail o nuestro lector, no los bancos. Revisa Sistema y Motor de correo antes de anunciar.</div>` : ''}
        ${this.openCard(open, now)}
        <div class="cx-row">${this.formCard(now)}${this.banksCard(open, now, late)}</div>
        ${this.historyCard(now)}
        <div class="cx-foot">Tabla bank_outages y funciones outage_* (sql/altanto_caidas_v33.sql); el push lo entrega la función bank-outage-push. La app sólo lee outage_active(): no puede escribir en bank_outages ni llamar a las demás. Probar en el simulador: -qaFakeData con -qaCaidaBanco yape (1a), -qaCaidaBancos (1b) o -qaBancoVolvio bcp (1c), sin red.</div>
        ${this.s.dlg ? this.dialog(now) : ''}`;
      // Sólo se quita «noscroll» si lo puso un diálogo de esta sección.
      if (this.s.dlg) document.documentElement.classList.add('noscroll'); else if (this._dlgWas) document.documentElement.classList.remove('noscroll');
      this._dlgWas = !!this.s.dlg;
      if (active) { const f = document.getElementById(active); if (f) f.focus({ preventScroll: true }); }
      else if (this.s.dlg) { const c = document.getElementById('cx-confirm'); if (c) c.focus({ preventScroll: true }); }
    }

    openCard(open, now) {
      const pushable = open.filter((o) => !o.push_down_at);
      const btn = (a, label, id, cls, extra) => `<button class="lx-btn${cls ? ' ' + cls : ''}" data-ca="${a}" data-id="${e_(id)}"${extra || ''}>${label}</button>`;
      return `<section class="card lx-card">
        <div class="lx-card-head"><div><h2>Abiertas ahora · ${open.length}</h2><p>Quien usa ese banco ve el aviso al abrir la app hasta que marques «Volvió» o venza sola. Vencida, el aviso deja de salir y no se muestra «ya volvió».</p></div>
          <div class="lx-actions"><button class="lx-btn" data-ca="push" data-dir="down" data-ids="${pushable.map((o) => o.id).join(',')}"${pushable.length ? '' : ' disabled'}>${ic('bell')} Push de caída</button></div></div>
        ${open.length ? open.map((o) => {
          const left = o.expires_at - now, hours = Math.round((o.expires_at - o.started_at) / H), pct = Math.min(100, ((now - o.started_at) / (o.expires_at - o.started_at)) * 100);
          const pushText = o.push_down_at ? 'Push de caída enviado a las ' + hm(o.push_down_at) + ' a ' + nf(o.push_down_phones) + ' teléfonos.' : now - o.started_at < H ? 'Sin push. Lleva menos de 1 h: el aviso al abrir la app suele bastar.' : 'Sin push.';
          return `<div class="cx-open">
            <div class="cx-open-main">
              <div class="cx-open-top"><b>${e_(this.name(o.bank))}</b><span class="cx-chip ${e_(o.kind)}">${e_(KIND[o.kind] || o.kind)}</span>${left <= 2 * H ? `<span class="cx-chip soon">Vence en ${dur(left)}</span>` : ''}</div>
              <div class="cx-open-line"><span>Desde <b>${hmd(o.started_at, now)}</b> · hace ${dur(now - o.started_at)}</span><span class="cx-bar"><i style="width:${pct.toFixed(1)}%"></i></span><span>Vence <b>${hmd(o.expires_at, now)}</b> · máx. ${hours} h</span></div>
              <div class="lx-meta">${e_(pushText)}</div>
            </div>
            <div class="cx-open-act">
              ${o.push_down_at ? '' : `<button class="lx-btn" data-ca="push" data-dir="down" data-ids="${e_(o.id)}">Push</button>`}
              ${btn('extend', 'Extender', o.id)}${btn('cancel', 'Me equivoqué', o.id, 'danger')}${btn('resolve', ic('check') + 'Volvió', o.id, 'primary')}
            </div></div>`;
        }).join('') : '<div class="lx-empty">Ningún banco caído. Si uno deja de mandar correos, anúncialo abajo.</div>'}
      </section>`;
    }

    formCard(now) {
      const { F, from, err, ok, openIds } = this.formState();
      const one = F.banks.length === 1 ? this.bank(F.banks[0]) : null;
      const hint = one ? (one.last_email_at ? 'Último correo de ' + one.name + ': ' + hmd(one.last_email_at, now) + ' (hace ' + dur(now - one.last_email_at) + ')' : 'Sin correos de ' + one.name + ' en los últimos días.') : F.banks.length > 1 ? 'La misma hora para todos los bancos elegidos.' : 'Elige un banco para ver su último correo.';
      return `<section class="card lx-card cx-form" data-anchor="form">
        <div class="lx-card-head"><div><h2>Anunciar una caída</h2><p>Sale el aviso al abrir la app, sólo a quien usa ese banco (1a; con varios bancos, 1b). El push es aparte.</p></div></div>
        <div class="cx-form-body">
          <div class="lx-field"><span>Banco</span><div class="cx-chips">${this.d.banks.map((b) => { const on = F.banks.includes(b.bank), isOpen = openIds.includes(b.bank); return `<button class="cx-bchip${on ? ' on' : ''}" data-ca="f-bank" data-b="${e_(b.bank)}"${isOpen && !on ? ' disabled' : ''} aria-pressed="${on}">${e_(b.name)}${isOpen && !on ? '<small>abierta</small>' : ''}</button>`; }).join('')}</div></div>
          <div class="lx-row2">
            <label class="lx-field">Desde (hora de Lima, hoy)<input id="cx-from" type="time" value="${e_(F.from)}"><small class="cx-hint">${e_(hint)}</small></label>
            <div class="lx-field"><span>Qué pasa</span><div class="seg cx-seg">${Object.entries(KIND).map(([v, l]) => `<button class="${F.kind === v ? 'on' : ''}" data-ca="f-kind" data-v="${v}">${l}</button>`).join('')}</div></div>
          </div>
          <div class="lx-field"><div class="cx-between"><span>Vence sola si no la cierras</span><span class="cx-strong"><b data-hours>${F.hours} h</b> · <span data-expiry>${from != null ? 'hasta las ' + hmd(from + F.hours * H, now) : 'desde la hora que pongas'}</span></span></div>
            <input id="cx-hours" class="cx-range" type="range" min="1" max="${MAX_HOURS}" step="1" value="${F.hours}" aria-label="Horas hasta que venza">
            <div class="cx-between cx-hint"><span>1 h</span><span>${DEF_HOURS} h por defecto</span><span>${MAX_HOURS} h</span></div></div>
          <div class="cx-sqlbox"><span class="cx-kicker">Equivale a</span><code class="cx-sql" data-sql>${e_(F.banks.length ? this.openSql(F) : '-- elige un banco')}</code></div>
          ${err ? `<div class="lx-err">${e_(err)}</div>` : ''}
          <div class="cx-submit"><span class="lx-meta">El texto, a quién le llega y los botones son fijos en la app.</span><button class="lx-btn primary cx-big" data-ca="announce"${ok ? '' : ' disabled'}>${F.banks.length > 1 ? 'Anunciar ' + F.banks.length + ' bancos' : 'Anunciar'}</button></div>
        </div>
      </section>`;
    }

    banksCard(open, now, late) {
      const openIds = open.map((o) => o.bank), lateB = this.d.banks.filter((b) => b.emails_7d > 0 && this.isLate(b, now));
      const diag = late >= 3 ? ['Parece Gmail o el lector.', late + ' bancos llevan más de 1 h sin correos a la vez.']
        : lateB.length ? ['Parece del banco.', and(lateB.map((b) => b.name)) + (lateB.length > 1 ? ' llevan' : ' lleva') + ' más de 1 h sin correos, más de lo normal para su ritmo; ' + (this.d.banks.length - lateB.length) + ' bancos llegan bien.']
        : ['Todo llega.', 'Ningún banco lleva más tiempo sin correos de lo normal para su ritmo.'];
      return `<section class="card lx-card cx-banks">
        <div class="lx-card-head"><div><h2>Último correo por banco</h2><p>De <code>outage_banks()</code>. La hora del último que llegó es el «Desde».</p></div></div>
        ${this.d.banks.map((b) => { const lag = this.lag(b, now), bad = b.emails_7d > 0 && this.isLate(b, now), isOpen = openIds.includes(b.bank); return `<div class="cx-bank">
          <span class="cx-bank-name"><span class="dot" style="background:${bad ? 'var(--accent)' : 'var(--lx-ok)'}"></span><b>${e_(b.name)}</b>${isOpen ? '<span class="cx-tag">abierta</span>' : ''}</span>
          <span class="cx-bank-when"><b>${b.last_email_at ? hmd(b.last_email_at, now) : '—'}</b><small style="color:${bad ? 'var(--accent)' : 'var(--text3)'}">${b.last_email_at ? 'hace ' + (lag >= 48 * H ? Math.round(lag / (24 * H)) + ' días' : dur(lag)) : 'sin correos'} · ${nf(b.emails_7d)} en 7 días</small></span>
          <button class="lx-btn cx-use" data-ca="use" data-b="${e_(b.bank)}"${isOpen || !b.last_email_at ? ' disabled' : ''}>Usar</button></div>`; }).join('')}
        <div class="lx-foot cx-diag"><span><b>${e_(diag[0])}</b> ${e_(diag[1])}</span><span class="lx-meta">Un retraso de Gmail afecta a todos los bancos a la vez; una caída de banco, a uno.</span></div>
      </section>`;
    }

    historyCard(now) {
      const status = (o) => (o.status === 'canceled' ? ['Cancelada', 'var(--lx-mute)'] : o.status === 'resolved' ? ['Resuelta', 'var(--lx-ok)'] : this.isOpen(o, now) ? ['Abierta', 'var(--lx-bad)'] : ['Venció', 'var(--lx-mute)']);
      const rows = this.d.outages.filter((o) => now - o.started_at < 7 * 24 * H).sort((a, b) => b.started_at - a.started_at);
      const push = (at, n) => (at ? hm(at) + ' · ' + nf(n) : '—');
      return `<section class="card lx-card">
        <div class="lx-card-head"><div><h2>Última semana</h2><p>Lo mismo que <code>outage_status()</code>. El push de vuelta sale sólo si se mandó el de caída, hasta 6 h después de cerrarla.</p></div></div>
        <div class="cx-scroll"><div class="cx-hist">
          <div class="cx-hrow cx-hhead"><span>Banco</span><span>Qué</span><span>Día</span><span>Desde</span><span>Hasta</span><span>Estado</span><span>Push de caída</span><span>Push de vuelta</span></div>
          ${rows.length ? rows.map((o) => { const [st, dot] = status(o), left = this.upLeft(o, now); return `<div class="cx-hrow">
            <b>${e_(this.name(o.bank))}</b><span class="cx-mute">${KIND[o.kind] || e_(o.kind)}</span><span class="cx-mute">${dayLabel(o.started_at, now)}</span><span>${hm(o.started_at)}</span>
            <span>${o.status === 'resolved' ? hm(o.resolved_at) : st === 'Venció' ? hm(o.expires_at) : '—'}</span>
            <span class="lx-state"><span class="dot" style="background:${dot}"></span>${st}</span>
            <span class="cx-mute">${push(o.push_down_at, o.push_down_phones)}</span>
            <span class="cx-mute">${left > 0 ? `<button class="lx-btn primary cx-sm" data-ca="push" data-dir="up" data-ids="${e_(o.id)}">Mandar · quedan ${dur(left)}</button>` : push(o.push_up_at, o.push_up_phones)}</span></div>`; }).join('') : '<div class="lx-empty">Ninguna caída en los últimos 7 días.</div>'}
        </div></div>
      </section>`;
    }

    // Ensayo del push: lo que devolvió Supabase o, en el ejemplo, lo que se calcula aquí.
    dryView(sel) {
      const D = this.s.dlg, up = D.dir === 'up', names = sel.map((o) => this.name(o.bank)), r = D.dry || {};
      const sum = sel.reduce((a, o) => a + this.reach(o.bank), 0);
      const delayed = sel.every((o) => o.kind === 'delayed');
      return {
        names,
        // Con varios bancos, quien usa más de uno recibe un solo aviso: el total baja.
        total: r.phones != null ? +r.phones : sel.length > 1 ? Math.round(sum * 0.93) : sum,
        old: r.phones_old != null ? +r.phones_old : sel.reduce((a, o) => a + this.bank(o.bank).phones_old, 0),
        title: r.title || (up ? and(names) + (names.length > 1 ? ' volvieron' : ' volvió') : delayed ? 'Correos de ' + and(names) + ' con retraso' : and(names) + (names.length > 1 ? ' no están enviando correos' : ' no está enviando correos')),
        body: r.body || (up ? 'Tus movimientos ya se están registrando de nuevo.' : delayed ? 'Tus movimientos pueden tardar en aparecer. No hace falta que hagas nada.' : 'Registraremos tus movimientos apenas vuelvan a llegar. No hace falta que hagas nada.'),
      };
    }

    dialog(now) {
      const D = this.s.dlg, busy = this.s.busy;
      let kicker = '', title = '', sub = '', body = '', sql = '', go = '', goCls = 'primary', back = 'Cancelar', backAct = 'close';
      const O = D.id != null ? this.d.outages.find((o) => o.id === D.id) : null;
      if (D.type === 'push') {
        const up = D.dir === 'up', elig = this.pushElig(), sel = elig.filter((o) => D.sel.includes(String(o.id)));
        const arr = 'array[' + sel.map((o) => q(o.bank)).join(',') + '], ' + q(up ? 'up' : 'down');
        if (D.step === 'pick') {
          kicker = up ? 'Push de vuelta · 1d' : 'Push de caída · 1d'; title = up ? 'Avisar que volvió' : 'Avisar por push';
          sub = 'Primero el ensayo: no manda nada. Varios bancos van en un solo push y cada teléfono recibe un aviso con sus bancos.';
          body = `<div class="cx-pick">${elig.map((o) => { const on = D.sel.includes(String(o.id)); return `<button class="cx-opt" data-ca="d-sel" data-id="${e_(o.id)}" aria-pressed="${on}"><span class="cx-box${on ? ' on' : ''}">${on ? ic('check', 14, 2.4) : ''}</span>
            <span class="cx-opt-main"><b>${e_(this.name(o.bank))}</b><span>${up ? 'Volvió a las ' + hm(o.resolved_at) + ' · quedan ' + dur(this.upLeft(o, now)) : e_(KIND[o.kind] || o.kind) + ' desde las ' + hm(o.started_at)}</span></span>
            <span class="cx-mute">${nf(this.reach(o.bank))} tel.</span></button>`; }).join('') || '<div class="lx-meta">No hay caídas para este push.</div>'}</div>`;
          sql = sel.length ? 'select outage_push(' + arr + ');  -- ensayo, no manda nada' : '-- elige al menos un banco';
          go = busy ? 'Ensayando…' : 'Hacer ensayo';
        } else {
          const v = this.dryView(sel), warns = [];
          if (!inWindow(now)) warns.push('Son las ' + hm(now) + ': el push sólo sale de 7:00 a 22:00. El aviso al abrir la app sale igual.');
          if (!up && sel.some((o) => now - o.started_at < H)) warns.push('Lleva menos de 1 h. Si vuelve pronto, el push llega cuando ya volvió: el aviso al abrir la app suele bastar.');
          if (!up && this.lateCount() >= 3) warns.push('Varios bancos sin correos a la vez: puede ser Gmail o el lector. Revisa antes de mandar.');
          kicker = 'Ensayo · no se mandó nada'; title = up ? 'Avisar que volvió' : 'Avisar por push'; sub = and(v.names);
          body = `<div class="cx-dry"><div class="cx-total"><b>${nf(v.total)}</b><span>teléfonos recibirían el aviso</span></div>
            <div class="cx-sqlbox"><span class="cx-kicker">Texto exacto</span><div class="cx-pushcard"><b>${e_(v.title)}</b><span>${e_(v.body)}</span></div>
            <span class="lx-meta">${sel.length > 1 ? 'Cada teléfono recibe un solo aviso con sus bancos; el texto cambia según cuáles use.' : 'Fijo: lo arma outage_push().'}</span></div>
            <span class="cx-mute">${nf(v.old)} teléfonos con una versión anterior no lo reciben; verán el aviso al actualizar.</span>
            ${warns.map((w) => `<div class="cx-warn">${e_(w)}</div>`).join('')}</div>`;
          sql = 'select outage_push(' + arr + ', true);';
          go = busy ? 'Enviando…' : 'Enviar a ' + nf(v.total) + ' · una sola vez'; goCls = 'cx-hot'; back = 'Volver'; backAct = 'd-back';
        }
      } else if (D.type === 'announce') {
        const { F, from } = this.formState(), names = F.banks.map((x) => this.name(x));
        kicker = 'Anunciar · ' + (names.length > 1 ? '1b' : '1a'); title = 'Anunciar caída de ' + and(names);
        body = `<p class="cx-note">${KIND[F.kind]} desde las ${hm(from)}. Vence sola a las ${hmd(from + F.hours * H, now)} (${F.hours} h). Quien usa ${e_(and(names))} verá el aviso al abrir la app.</p>`;
        sql = this.openSql(F); go = busy ? 'Anunciando…' : 'Anunciar'; goCls = 'cx-hot';
      } else if (D.type === 'resolve') {
        const n = this.name(O.bank);
        kicker = 'Volvió · 1c'; title = n + ' volvió'; sub = 'Sale el aviso «ya volvió» a quien vio el de la caída.';
        body = `<div class="lx-status">${[['now', 'Ahora · ' + hm(now)], ['at', 'A una hora']].map(([v, l]) => `<button class="${D.mode === v ? 'on' : ''}" data-ca="d-mode" data-v="${v}">${l}</button>`).join('')}</div>
          ${D.mode === 'at' ? `<label class="lx-field">Volvió a las (hora de Lima)<input id="cx-time" type="time" value="${e_(D.time)}"></label>` : ''}
          <p class="cx-note cx-mute">${O.push_down_at ? 'Se mandó push de caída: después puedes mandar el de vuelta, hasta 6 h.' : 'No se mandó push de caída, así que no hay push de vuelta.'}</p>`;
        sql = 'select * from outage_resolve(' + q(O.bank) + (D.mode === 'at' ? ', ' + q(D.time || 'HH:MM') : '') + ');';
        go = busy ? 'Guardando…' : 'Marcar que volvió';
      } else if (D.type === 'extend') {
        const n = this.name(O.bank), hours = (O.expires_at - O.started_at) / H, over = hours + D.hours > MAX_HOURS;
        kicker = 'Extender'; title = '¿' + n + ' sigue caído?'; sub = 'Suma horas antes de que venza sola. Máximo ' + MAX_HOURS + ' h desde que empezó.';
        body = `<div class="cx-chips">${[2, 4, 6, 12].map((h) => `<button class="cx-bchip${D.hours === h ? ' on' : ''}" data-ca="d-hours" data-v="${h}">+${h} h</button>`).join('')}</div>
          <p class="cx-note">Vence a las ${hmd(O.expires_at + D.hours * H, now)} (antes ${hmd(O.expires_at, now)}).</p>${over ? `<div class="lx-err">Pasaría de ${MAX_HOURS} h.</div>` : ''}`;
        sql = 'select * from outage_extend(' + q(O.bank) + ', ' + D.hours + ');';
        go = busy ? 'Guardando…' : 'Extender ' + D.hours + ' h';
      } else if (D.type === 'cancel') {
        const n = this.name(O.bank);
        kicker = 'Me equivoqué'; title = 'Quitar la caída de ' + n;
        body = `<p class="cx-note">El aviso desaparece de la app sin mostrar «ya volvió».${O.push_down_at ? ' El push que ya salió no se puede retirar.' : ''}</p>`;
        sql = 'select * from outage_cancel(' + q(O.bank) + ');'; go = busy ? 'Quitando…' : 'Quitar sin «ya volvió»'; goCls = 'cx-danger';
      }
      const word = this.confirmWord();
      const err = D.err || (D.type === 'resolve' ? this.resolveErr() : null);
      return `<div class="lx-overlay"><div class="lx-dialog cx-dialog" role="dialog" aria-modal="true" aria-label="${e_(title)}">
        <div class="cx-dlg-head"><div><span class="cx-kicker">${e_(kicker)}</span><h3>${e_(title)}</h3>${sub ? `<span class="cx-mute">${e_(sub)}</span>` : ''}</div>
          <button class="cx-x" data-ca="close" aria-label="Cerrar">${ic('x', 18)}</button></div>
        ${body}
        <code class="cx-sql">${e_(sql)}</code>
        ${word ? `<label class="lx-field">Para confirmar, escribe <b class="cx-strong">${e_(word)}</b><input id="cx-confirm" type="text" value="${e_(D.confirm || '')}" placeholder="${e_(word)}" autocomplete="off" spellcheck="false"></label>` : ''}
        ${err ? `<div class="lx-err">${e_(err)}</div>` : ''}
        <div class="cx-dlg-actions"><button class="lx-btn cx-big" data-ca="${backAct}">${back}</button><button class="lx-btn cx-big ${goCls}" data-ca="go"${this.goDisabled() ? ' disabled' : ''}>${e_(go)}</button></div>
      </div></div>`;
    }
  }

  window.CX = new Caidas();
})();

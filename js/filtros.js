// Filtros del panel: desplegables de grupos y de quién recomendó, selector de
// fechas (relativo, absoluto y «ahora») y los filtros propios de la lista de
// Testers. Se carga antes de app.js, que suma FILTROS a la clase App.
//
// Qué le cuesta a Supabase cada uno:
// - Fechas: nada (el navegador ya tiene los 90 días), salvo en Pantallas.
// - Lista de Testers (RO): nada, se filtra lo que ya está cargado.
// - Grupos y recomendador de arriba: cada combinación nueva se calcula y se
//   mantiene en la caché 2 días. Por eso se eligen todos y se aplican una vez.

// ── Fechas ───────────────────────────────────────────────────────────────
// `range` es un número (últimos N días, con hoy), 'yesterday', 'week', 'month'
// 'lastweek', 'lastmonth' o 'custom' (desde / hasta; hasta = 'now' sigue siempre a hoy). Los datos
// vienen por día: por eso no hay «últimos 15 minutos».
const RANGE0 = 7;
const RANGES = [[1, 'Hoy'], ['yesterday', 'Ayer'], [2, 'Ayer y hoy'], ['week', 'Esta semana'], [7, 'Últimos 7 días'], [14, 'Últimos 14 días'], [30, 'Últimos 30 días'], ['month', 'Este mes'], ['lastweek', 'Semana pasada'], ['lastmonth', 'Mes pasado'], [90, 'Últimos 90 días']];
const UNITS = { d: ['días', 1], w: ['semanas', 7], m: ['meses', 30] };
function rangeSpan(r, today) {
  if (r === 'yesterday') return { from: addD(today, -1), to: addD(today, -1) };
  if (r === 'week') return { from: monday(today), to: today };
  if (r === 'month') return { from: today.slice(0, 8) + '01', to: today };
  if (r === 'lastweek') return { from: addD(monday(today), -7), to: addD(monday(today), -1) };
  if (r === 'lastmonth') { const to = addD(today.slice(0, 8) + '01', -1), lo = addD(today, -89), from = to.slice(0, 8) + '01'; return { from: from < lo ? lo : from, to }; }
  return { from: addD(today, -((+r || RANGE0) - 1)), to: today };
}
function rangeLabel(S) {
  if (S.range === 'custom') return 'Fechas elegidas';
  const x = RANGES.find((y) => y[0] === S.range);
  return x ? x[1] : 'Últimos ' + S.range + ' días';
}

// ── Lista de Testers ─────────────────────────────────────────────────────
// g, r y x vacíos = todos. `sel` son las filas elegidas para asignar en bloque.
const RO = { q: '', g: new Set(), r: new Set(), x: new Set(), dk: 'first', df: '', dt: '', sel: new Set(), bg: '', br: '' };
const RO_DK = { first: 'Empezó', last: 'Último uso', active: 'Activo' };
const isEmu = (d) => /sdk_gphone|emulator|simulator|^(arm64|x86_64|i386)$/i.test(d || '');
const RO_X = {
  emu: ['Emulador o simulador', (p) => isEmu(p.device)],
  one: ['Un solo día de uso', (p) => p.days <= 1],
  idle: ['Sin uso hace 14 días o más', (p) => !p.last || p.last < addD(limaToday(), -14)],
  store: ['Instalada de App Store', (p) => p.chan === 'appstore'],
  prof: ['Tester con perfil incompleto', (p) => p.noProfile],
};
const roFiltered = () => !!(RO.q.trim() || RO.g.size || RO.r.size || RO.x.size || RO.df || RO.dt);
function rosterHits(c, skip) {
  const q = fold(RO.q.trim());
  const inD = (d) => !!d && (!RO.df || d >= RO.df) && (!RO.dt || d <= RO.dt);
  return c.people.filter((p) => (!RO.g.size || skip === 'g' || RO.g.has(p.group))
    && (!RO.r.size || skip === 'r' || RO.r.has(p.ref))
    && [...RO.x].every((k) => skip === 'x' || RO_X[k][1](p))
    && (!(RO.df || RO.dt) || (RO.dk === 'active' ? p.dayset.some(inD) : inD(p[RO.dk])))
    && (!q || [p.id, p.alias, p.email, p.persona, p.glabel, p.rlabel, p.iphone].some((v) => fold(v).includes(q))));
}
// Grupos de prueba con fecha de inicio, en orden.
const startedGroups = (gs) => gs.filter((g) => g.is_test && g.starts_on).sort((a, b) => (a.starts_on < b.starts_on ? -1 : 1));
// En qué grupo se estaba reclutando el día que alguien empezó (sólo una pista).
function groupAt(gs, day) {
  return day ? startedGroups(gs).filter((g) => g.starts_on <= day).pop() || null : null;
}

// ── Desplegables ─────────────────────────────────────────────────────────
// El que está abierto y lo elegido sin aplicar todavía.
let MENU = null;
function popWrap(id, icon, label, on, body, cls) {
  const open = !!(MENU && MENU.id === id);
  return `<div class="popw${cls ? ' ' + cls : ''}" data-popw="${esc(id)}"><button class="pick-btn pop-btn${on ? ' on' : ''}" data-act="pop" data-id="${esc(id)}" data-fk="pop:${esc(id)}" aria-haspopup="dialog" aria-expanded="${open}">${icon ? svg(icon, 16) : ''}<span>${label}</span><i class="pop-chev"></i></button>${open ? `<div class="pop${MENU.fresh ? ' in' : ''}" role="dialog">${body()}</div>` : ''}</div>`;
}
const popItem = (v, label, n, on, c) => `<button class="po-item${on ? ' on' : ''}" data-act="po-t" data-v="${esc(v)}" data-fk="it:${esc(v)}" role="checkbox" aria-checked="${on}"><span class="pk-box">${svg('check', 13)}</span>${c ? `<i style="background:${c}"></i>` : ''}<span>${esc(label)}</span>${n == null ? '' : `<small>${n}</small>`}</button>`;
const setLabel = (all, s, name) => { const on = all.filter((x) => s.has(x)); return on.length > 2 ? on.length + ' elegidos' : on.map(name).join(', '); };

const FILTROS = {
  // El desplegable `id`, cerrado o abierto. Se usa al dibujar la página y para
  // rehacer sólo ese pedazo al tocarlo.
  popHtml(id) {
    const S = this.state, D = this.data(), all = people(D);
    const count = (f) => all.filter(f).length;
    if (id === 'aud-g') {
      const sp = audSpec(S.aud, D), pick = S.pick.length > 0;
      const full = audLabel(audKey({ g: sp.g, r: null }, D), D);
      const txt = S.aud === 'default' || audKey({ g: sp.g, r: null }, D) === 'default' ? 'por defecto' : full;
      return popWrap(id, 'layers', `Grupos: <b title="${esc(full)}">${esc(txt)}</b>`, !pick && !!sp.g && txt !== 'por defecto', () => {
        const none = !MENU.sel.size;
        const pre = [['default', 'Por defecto'], ['all', 'Todos'], ['testers', 'Solo testers']].map(([k, l]) => `<button class="aud-pre" data-act="po-pre" data-v="${k}" data-fk="pre:${k}">${l}</button>`).join('');
        const off = groupsOf(D).filter((g) => g.default_off).map((g) => g.label);
        return `<div class="po-pre">${pre}</div><div class="po-list">${allGroupIds(D).map((g) => popItem(g, gLabel(D, g), count((p) => p.group === g), MENU.sel.has(g), gColor(D, g))).join('')}</div>
          <div class="po-note">${none ? 'Elige al menos un grupo.' : 'Filtra todo el panel.' + (off.length ? ' «Por defecto» deja fuera ' + esc(off.join(' y ')) + '.' : '')}</div>
          <div class="po-foot"><button class="pill ghost small" data-act="pop-x">Cancelar</button><button class="pill primary small" data-act="po-aud"${none ? ' disabled' : ''}>Aplicar</button></div>`;
      });
    }
    if (id === 'aud-r') {
      const sp = audSpec(S.aud, D), ids = allRefIds(D);
      return popWrap(id, null, `Recomendó: <b>${esc(sp.r ? setLabel(ids, sp.r, (x) => rLabel(D, x)) : 'cualquiera')}</b>`, !S.pick.length && !!sp.r, () => `<div class="po-list">${ids.map((r) => popItem(r, rLabel(D, r), count((p) => p.ref === r), MENU.sel.has(r))).join('')}</div>
          <div class="po-note">${MENU.sel.size ? 'Filtra todo el panel.' : 'Sin marcar ninguno: cualquiera.'}</div>
          <div class="po-foot"><button class="pill ghost small" data-act="po-none">Quitar todos</button><button class="pill primary small" data-act="po-aud">Aplicar</button></div>`);
    }
    if (id === 'range') {
      const { from, to } = this.span(), today = limaToday(), lo = addD(today, -89);
      const end = to === today ? 'ahora' : fd(to);
      const txt = S.range === 'custom' ? `<b>${esc(fd(from))} → ${esc(end)}</b>` : `<b>${esc(rangeLabel(S))}</b> <em>${esc(from === to ? fd(from) : fd(from) + ' → ' + end)}</em>`;
      return popWrap(id, 'calendar', txt, false, () => {
        const M = MENU, abs = M.tab === 'abs';
        const tab = (k, l) => `<button class="${M.tab === k ? 'on' : ''}" data-act="po-tab" data-v="${k}" data-fk="tab:${k}">${l}</button>`;
        const body = abs
          ? `<div class="po-abs"><label><span>Desde</span><input type="date" data-ch="po-from" value="${esc(M.from)}" min="${lo}" max="${today}"></label>
              <label><span>Hasta</span>${M.now ? '<span class="po-now">Ahora</span>' : `<input type="date" data-ch="po-to" value="${esc(M.to)}" min="${lo}" max="${today}">`}</label>
              <button class="po-item${M.now ? ' on' : ''}" data-act="po-now" data-fk="now" role="checkbox" aria-checked="${M.now}"><span class="pk-box">${svg('check', 13)}</span><span>Hasta ahora: el final avanza solo cada día</span></button></div>
            <div class="po-foot"><button class="pill primary small" data-act="po-abs">Aplicar</button></div>`
          : `<div class="po-ranges">${RANGES.map(([v, l]) => `<button class="${v === S.range ? 'on' : ''}" data-act="po-range" data-v="${v}">${l}</button>`).join('')}</div>
            <div class="po-rel"><span>Últimos</span><input type="number" min="1" max="90" value="${esc(M.n)}" data-ch="po-n" aria-label="Cuántos"><select class="sel" data-ch="po-u" aria-label="Unidad">${Object.entries(UNITS).map(([k, u]) => `<option value="${k}"${k === M.u ? ' selected' : ''}>${u[0]}</option>`).join('')}</select><button class="pill primary small" data-act="po-rel">Aplicar</button></div>`;
        const can = !S.pick.length;
        return `<div class="seg po-seg">${tab('rel', 'Relativo')}${tab('abs', 'Absoluto')}</div>${body}
          <button class="po-item po-auto${S.auto && can ? ' on' : ''}" data-act="po-auto" data-fk="auto" role="checkbox" aria-checked="${!!(S.auto && can)}"${can ? '' : ' disabled'}><span class="pk-box">${svg('check', 13)}</span><span>Traer lo último cada 5 min</span></button>
          <div class="po-note">${can ? 'Sólo con esta pestaña a la vista y un rango que llega hasta ahora.' : 'No disponible con personas elegidas: habría que leer todo en vivo.'} El panel tiene 90 días, contados por día.</div>`;
      });
    }
    // Hipótesis: una sola fecha, la del corte.
    if (id === 'cut') {
      const { to } = this.span(), today = limaToday(), lo = addD(today, -89);
      return popWrap(id, 'calendar', `Corte al <b>${esc(fd(to))}</b>`, to < today, () => `<div class="po-ranges">${[['Hoy', 0], ['Ayer', 1], ['Hace 7 días', 7], ['Hace 14 días', 14], ['Hace 30 días', 30], ['Hace 60 días', 60]].map(([l, n]) => { const d = addD(today, -n); return `<button class="${d === to ? 'on' : ''}" data-act="cut" data-d="${d}">${l}</button>`; }).join('')}</div>
          <div class="po-abs"><label><span>Otra fecha</span><input type="date" data-ch="po-to" value="${esc(MENU.to)}" min="${lo}" max="${today}"></label></div>
          <div class="po-note">Cada hipótesis se mide como estaba ese día.</div>
          <div class="po-foot"><button class="pill primary small" data-act="po-cut">Aplicar</button></div>`);
    }
    const c = this.cards.get('roster');
    if (!c) return '';
    if (id === 'ro-g') {
      const h = rosterHits(c, 'g'), ids = c.groups.map((g) => g.id).concat(NONE);
      return popWrap(id, null, `Grupo: <b>${esc(RO.g.size ? setLabel(ids, RO.g, (x) => gLabel(D, x)) : 'todos')}</b>`, RO.g.size > 0, () => `<div class="po-list">${ids.map((g) => popItem(g, gLabel(D, g), h.filter((p) => p.group === g).length, RO.g.has(g), gColor(D, g))).join('')}</div><div class="po-foot"><button class="pill ghost small" data-act="po-none">Todos</button></div>`);
    }
    if (id === 'ro-r') {
      const h = rosterHits(c, 'r'), ids = c.refs.map((r) => r.id).concat(NONE);
      return popWrap(id, null, `Recomendó: <b>${esc(RO.r.size ? setLabel(ids, RO.r, (x) => rLabel(D, x)) : 'cualquiera')}</b>`, RO.r.size > 0, () => `<div class="po-list">${ids.map((r) => popItem(r, rLabel(D, r), h.filter((p) => p.ref === r).length, RO.r.has(r))).join('')}</div><div class="po-foot"><button class="pill ghost small" data-act="po-none">Cualquiera</button></div>`);
    }
    if (id === 'ro-x') {
      const h = rosterHits(c, 'x'), ks = Object.keys(RO_X);
      return popWrap(id, 'sliders', RO.x.size ? `<b>${esc(setLabel(ks, RO.x, (k) => RO_X[k][0]))}</b>` : 'Más filtros', RO.x.size > 0, () => `<div class="po-list">${ks.map((k) => popItem(k, RO_X[k][0], h.filter(RO_X[k][1]).length, RO.x.has(k))).join('')}</div><div class="po-note">Si marcas varios, se muestran las que cumplen todos.</div>`);
    }
    if (id === 'ro-d') {
      const on = !!(RO.df || RO.dt);
      const txt = !on ? 'cualquiera' : RO.df && RO.dt ? (RO.df === RO.dt ? fd(RO.df) : fd(RO.df) + ' → ' + fd(RO.dt)) : RO.df ? 'desde ' + fd(RO.df) : 'hasta ' + fd(RO.dt);
      return popWrap(id, 'calendar', `${on ? RO_DK[RO.dk] : 'Fechas'}: <b>${esc(txt)}</b>`, on, () => {
        const today = limaToday(), gs = startedGroups(c.groups);
        const pre = [[addD(today, -6), today, '7 días'], [addD(today, -29), today, '30 días']].concat(gs.map((g, i) => [g.starts_on, gs[i + 1] ? addD(gs[i + 1].starts_on, -1) : today, 'Etapa ' + g.label]));
        return `<div class="seg po-seg">${Object.entries(RO_DK).map(([k, l]) => `<button class="${RO.dk === k ? 'on' : ''}" data-act="po-dk" data-v="${k}" data-fk="dk:${k}">${l}</button>`).join('')}</div>
          <div class="po-abs"><label><span>Desde</span><input type="date" data-ch="ro-df" value="${esc(RO.df)}" max="${today}"></label><label><span>Hasta</span><input type="date" data-ch="ro-dt" value="${esc(RO.dt)}" max="${today}"></label></div>
          <div class="po-pre">${pre.map(([f, t, l]) => `<button class="aud-pre${RO.df === f && RO.dt === t ? ' on' : ''}" data-act="po-dp" data-f="${esc(f)}" data-t="${esc(t)}" data-fk="dp:${esc(l)}">${esc(l)}</button>`).join('')}</div>
          <div class="po-note">Sólo filtra esta lista. «Empezó»: su primer día con datos. «Activo»: usó la app algún día del rango.</div>
          <div class="po-foot"><button class="pill ghost small" data-act="po-dx">Quitar fechas</button></div>`;
      });
    }
    if (id.startsWith('st:')) {
      const g = c.groups.find((x) => 'st:' + x.id === id);
      if (!g) return '';
      return popWrap(id, null, `<i class="st-dot" style="background:${gColor(D, g.id)}"></i>${esc(g.label)} <b>${g.starts_on ? esc(fd(g.starts_on)) : 'sin fecha'}</b>`, false, () => `<div class="po-abs"><label><span>Empezó aprox.</span><input type="date" data-ch="po-start" value="${esc(MENU.start)}"></label></div><div class="po-foot"><button class="pill ghost small" data-act="pop-x">Cancelar</button><button class="pill primary small" data-act="po-start" data-id="${esc(g.id)}">Guardar</button></div>`, 'st');
    }
    return '';
  },

  // Rehace sólo un desplegable, sin perder el foco del teclado.
  paintPop(id) {
    const w = [...this.root.querySelectorAll('[data-popw]')].find((x) => x.dataset.popw === id);
    if (!w) return;
    const fk = w.contains(document.activeElement) ? document.activeElement.dataset.fk : null;
    w.outerHTML = this.popHtml(id);
    this.refocus(fk);
  },
  refocus(fk) { const n = fk && [...this.root.querySelectorAll('[data-fk]')].find((x) => x.dataset.fk === fk); if (n) n.focus({ preventScroll: true }); },
  openPop(id) {
    const old = MENU && MENU.id;
    MENU = null;
    if (old) this.paintPop(old);
    if (!id || id === old) return;
    const S = this.state, D = this.data(), sp = audSpec(S.aud, D);
    MENU = { id, fresh: true }; // sólo se anima al abrir, no en cada toque
    if (id === 'aud-g') MENU.sel = new Set(sp.g || allGroupIds(D));
    else if (id === 'aud-r') MENU.sel = new Set(sp.r || []);
    else if (id === 'cut') MENU.to = this.span().to;
    else if (id === 'range') { const { from, to } = this.span(); Object.assign(MENU, { tab: S.range === 'custom' ? 'abs' : 'rel', from, to, now: S.range === 'custom' ? S.to === 'now' : to === limaToday(), n: typeof S.range === 'number' ? S.range : RANGE0, u: 'd' }); }
    else if (id.startsWith('st:')) { const g = groupsOf(D).find((x) => 'st:' + x.id === id); MENU.start = (g && g.starts_on) || ''; }
    this.paintPop(id);
    MENU.fresh = false;
  },
  setRange(p) { this.filter(p); },

  // Devuelve true si el toque era de un filtro.
  filterClick(a, el) {
    const v = el.dataset.v, D = this.data(), M = MENU;
    // Los filtros de la lista se aplican al momento; los de arriba, con «Aplicar».
    const ro = M && { 'ro-g': RO.g, 'ro-r': RO.r, 'ro-x': RO.x }[M.id];
    const redo = () => { this.paintPop(M.id); if (ro || M.id === 'ro-d') this.paintRoster(true); };
    if (a === 'pop') this.openPop(el.dataset.id);
    else if (a === 'pop-x') this.openPop(null);
    else if (a === 'po-t' && M) { const s = ro || M.sel; if (s.has(v)) s.delete(v); else s.add(v); redo(); }
    else if (a === 'po-none' && M) { (ro || M.sel).clear(); redo(); }
    else if (a === 'po-pre' && M) { M.sel = new Set(audSpec(v, D).g || allGroupIds(D)); redo(); }
    else if (a === 'po-aud' && M) {
      const sp = audSpec(this.state.aud, D), g = M.id === 'aud-g';
      if (g && !M.sel.size) return true;
      const key = audKey(g ? { g: M.sel, r: sp.r } : { g: sp.g, r: M.sel.size ? M.sel : null }, D);
      this.openPop(null);
      this.setAud(key);
    }
    else if (a === 'po-tab' && M) { M.tab = v; redo(); }
    else if (a === 'po-now' && M) { M.now = !M.now; redo(); }
    else if (a === 'po-range') this.setRange({ range: isNaN(+v) ? v : +v });
    else if (a === 'po-rel' && M) this.setRange({ range: Math.min(90, Math.max(1, Math.round(+M.n || RANGE0) * UNITS[M.u][1])) });
    else if (a === 'po-abs' && M) { const c = this.clampSpan(M.from, M.now ? 'now' : M.to); this.setRange({ range: 'custom', from: c.from, to: M.now ? 'now' : c.to }); }
    else if (a === 'po-cut' && M) this.cutAt(M.to);
    else if (a === 'po-auto') { this.state.auto = !this.state.auto; redo(); if (this.state.auto) this.autoTick(); }
    else if (a === 'po-dk') { RO.dk = v; redo(); }
    else if (a === 'po-dp') { RO.df = el.dataset.f; RO.dt = el.dataset.t; redo(); }
    else if (a === 'po-dx') { RO.df = RO.dt = ''; redo(); }
    else if (a === 'po-start' && M) this.saveStart(el.dataset.id, M.start);
    else if (a === 'ro-clear') { Object.assign(RO, { q: '', df: '', dt: '' }); RO.g.clear(); RO.r.clear(); RO.x.clear(); MENU = null; this.render(); }
    else if (a === 'ro-sel') { const id = el.dataset.id; if (RO.sel.has(id)) RO.sel.delete(id); else RO.sel.add(id); this.paintRoster(true); }
    else if (a === 'ro-all') { rosterHits(this.cards.get('roster')).forEach((p) => RO.sel.add(p.id)); this.paintRoster(true); }
    else if (a === 'ro-none') { RO.sel.clear(); this.paintRoster(true); }
    else if (a === 'ro-bulk') this.bulkSave();
    else return false;
    return true;
  },
  filterChange(k, v) {
    if (k === 'po-from' || k === 'po-to') { if (v && MENU) MENU[k.slice(3)] = v; }
    else if (k === 'po-n' || k === 'po-u') { if (MENU) MENU[k.slice(3)] = v; }
    else if (k === 'po-start') { if (MENU) MENU.start = v; }
    else if (k === 'ro-df' || k === 'ro-dt') {
      // Al escribir el año llegan fechas a medias («0002-12-01»): se ignoran. Sólo
      // se rehace el botón, para no cortar lo que se está escribiendo.
      if (v && v < '2020') return true;
      RO[k.slice(3)] = v;
      const b = this.root.querySelector('[data-popw="ro-d"] .pop-btn'), t = document.createElement('div');
      t.innerHTML = this.popHtml('ro-d');
      if (b) b.replaceWith(t.querySelector('.pop-btn'));
      this.paintRoster(true);
    }
    else if (k === 'bk-g' || k === 'bk-r') { RO['b' + k[3]] = v; this.paintRoster(true); }
    else return false;
    return true;
  },

  // Asigna grupo o recomendador a las filas elegidas que siguen a la vista del
  // filtro, en una sola llamada.
  async bulkSave() {
    const c = this.cards.get('roster');
    const ps = c ? rosterHits(c).filter((p) => RO.sel.has(p.id)) : [];
    if (!ps.length || !(RO.bg || RO.br) || this._bulk) return;
    const had = RO.bg ? ps.filter((p) => p.group !== NONE && p.group !== RO.bg).length : 0;
    if (had && !window.confirm(had + (had === 1 ? ' de las elegidas ya tiene otro grupo.' : ' de las elegidas ya tienen otro grupo.') + ' ¿Cambiarlo?')) return;
    const val = (v) => (v === NONE ? null : v);
    this._bulk = true;
    const ok = await this.saveTesters(ps.map((p) => ({ install_id: p.id, ...(RO.bg ? { grupo: val(RO.bg) } : {}), ...(RO.br ? { recommended_by: val(RO.br) } : {}) })));
    this._bulk = false;
    if (ok) { RO.sel.clear(); RO.bg = RO.br = ''; this.paintRoster(true); }
  },
  async saveStart(id, day) {
    const S = this.state, D = this.data();
    if (S.mode === 'loading') return;
    if (S.mode === 'live') {
      try { await patchGroup(id, { starts_on: day || null }, await this.token()); }
      catch (e) { UI.toast('No se guardó la fecha: ' + e.message, { err: true }); return; }
    }
    const g = (D.analytics_groups || []).find((x) => x.id === id);
    if (g) g.starts_on = day || null;
    delete D._ms;
    MENU = null;
    this.render();
    UI.toast(S.mode === 'live' ? 'Fecha guardada' : 'Guardado sólo en el ejemplo: se pierde al recargar');
  },

  // «Traer lo último»: sólo pide lo que pg_cron ya dejó calculado, y nunca
  // mientras alguien está escribiendo o eligiendo algo.
  autoTick() {
    const S = this.state, el = document.activeElement;
    const busy = MENU || this.overlay() || RO.sel.size || (el && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName));
    if (!S.auto || S.mode !== 'live' || S.syncing || S.pick.length || document.hidden || busy || this.span().to !== limaToday()) return;
    this.load({ quiet: true, light: true });
  },
};

// ── Dibujo de la lista ───────────────────────────────────────────────────
function rosterCard(c, app) {
  const st = c.groups.some((g) => 'starts_on' in g) ? c.groups.filter((g) => g.is_test) : [];
  return `<div class="roster">
      <div class="roster-tools"><input class="roster-q" type="search" data-q value="${esc(RO.q)}" placeholder="Busca por ID, correo, alias o persona" aria-label="Buscar instalación">${['ro-g', 'ro-r', 'ro-d', 'ro-x'].map((id) => app.popHtml(id)).join('')}</div>
      ${st.length ? `<div class="ro-starts"><span>Inicio aprox. de cada grupo</span>${st.map((g) => app.popHtml('st:' + g.id)).join('')}</div>` : ''}
      <div data-rlist>${rosterList(c)}</div>
    </div>`;
}
// Cada fila: quién es, sus días y dos listas que guardan al momento: el grupo
// y quién la recomendó. La casilla la suma a la asignación en bloque.
function rosterList(c) {
  const hit = rosterHits(c), max = 200;
  if (!c.people.length) return `<div class="empty">Todavía no hay instalaciones. Corre sql/altanto_analytics_v22_testers.sql y toca Actualizar.</div>`;
  const clear = roFiltered() ? '<button class="aud-pre" data-act="ro-clear">Limpiar filtros</button>' : '';
  const nsel = hit.filter((p) => RO.sel.has(p.id)).length;
  const gList = (cur) => `<option value="${NONE}"${cur === NONE ? ' selected' : ''}>Sin clasificar</option>` + c.groups.map((g) => `<option value="${esc(g.id)}"${g.id === cur ? ' selected' : ''}>${esc(g.label)}</option>`).join('');
  const rList = (cur, none) => `<option value="${NONE}"${cur === NONE ? ' selected' : ''}>${none}</option>` + c.refs.map((r) => `<option value="${esc(r.id)}"${r.id === cur ? ' selected' : ''}>${esc(r.label)}</option>`).join('');
  const head = nsel
    ? `<div class="ro-bar on"><b>${N(nsel)} ${nsel === 1 ? 'elegida' : 'elegidas'}</b>${nsel < hit.length ? `<button class="aud-pre" data-act="ro-all">Elegir las ${N(hit.length)}</button>` : ''}<button class="aud-pre" data-act="ro-none">Ninguna</button><span class="ro-gap"></span>
        <select class="sel" data-ch="bk-g" data-fk="bk-g" aria-label="Grupo para las elegidas"><option value="">Grupo: no cambiar</option>${gList(RO.bg)}</select><select class="sel" data-ch="bk-r" data-fk="bk-r" aria-label="Quién recomendó a las elegidas"><option value="">Recomendó: no cambiar</option>${rList(RO.br, 'Sin dato')}</select><button class="pill primary small" data-act="ro-bulk"${RO.bg || RO.br ? '' : ' disabled'}>Asignar a ${N(nsel)}</button></div>`
    : `<div class="ro-bar"><span>${roFiltered() ? N(hit.length) + ' de ' + N(c.people.length) : N(hit.length)} instalaciones</span>${clear}${hit.length ? '<button class="aud-pre" data-act="ro-all">Elegir todas</button>' : ''}</div>`;
  if (!hit.length) return head + '<div class="empty">Ninguna instalación cumple estos filtros.</div>';
  return `${head}<div class="rr-list">${hit.slice(0, max).map((p) => {
    const on = RO.sel.has(p.id), era = p.group === NONE ? groupAt(c.groups, p.first) : null, who = esc(p.alias || p.short);
    return `<div class="rr${p.group === NONE ? ' none' : ''}${on ? ' sel-on' : ''}" style="--gc:${p.gc}">
      <button class="rr-chk${on ? ' on' : ''}" data-act="ro-sel" data-id="${esc(p.id)}" data-fk="sel:${esc(p.id)}" role="checkbox" aria-checked="${on}" aria-label="Elegir a ${who}"><span class="pk-box">${svg('check', 14)}</span></button>
      <div class="rr-main"><div class="rr-title"><code>${esc(p.short)}</code>${p.alias ? `<b>${esc(p.alias)}</b>` : `<span class="rr-muted">Sin alias</span>`}</div><div class="rr-sub">${esc([p.email, p.persona, p.iphone, p.channel].filter(Boolean).join(' · ') || '—')}</div></div>
      <div class="rr-days">${esc(fd(p.first))} → ${esc(fd(p.last))}<small>${esc(N(p.days))} ${p.days === 1 ? 'día' : 'días'} con datos${era ? ` · <span title="Empezó cuando ya corría ${esc(era.label)}. Es sólo una pista.">etapa ${esc(era.label)}</span>` : ''}</small></div>
      <div class="rr-sel"><select class="sel rr-g" data-ch="t-group" data-id="${esc(p.id)}" aria-label="Grupo de ${who}">${gList(p.group)}</select><select class="sel rr-r" data-ch="t-ref" data-id="${esc(p.id)}" aria-label="Quién recomendó a ${who}">${rList(p.ref, 'Recomendó: —')}</select></div>
      <div class="rr-act"><button class="icon-btn" data-act="only" data-id="${esc(p.id)}" title="Ver sólo a esta persona en todo el panel" aria-label="Ver sólo a ${who}">${svg('eye', 16)}</button><button class="pill ghost small" data-act="t-edit" data-id="${esc(p.id)}">Editar</button></div>
    </div>`;
  }).join('')}</div>${hit.length > max ? `<div class="rr-more">Mostrando ${max} de ${hit.length}. Afina los filtros para ver el resto.</div>` : ''}`;
}

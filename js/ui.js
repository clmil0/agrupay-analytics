// Piezas de interfaz que comparten el panel, Lectores, Pantallas y Caídas:
// conservar el foco y el desplazamiento al redibujar, avisos flotantes y animaciones
// que van del valor anterior al nuevo. No sabe nada de los datos.
const UI = (() => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Con «Reducir movimiento», o con la pestaña escondida, no se anima nada.
  const calm = () => mq.matches || document.hidden || !Element.prototype.animate;
  const smooth = () => (mq.matches ? 'auto' : 'smooth');
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  const isMac = /Mac|iPhone|iPad/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '');

  // ── Foco ──
  // Cada dibujo rehace los nodos: se busca el equivalente por sus data-*, id y name.
  function keyOf(root, el) {
    const at = [...el.attributes].filter((a) => a.name === 'id' || a.name === 'name' || (a.name.startsWith('data-') && a.name !== 'data-open'));
    if (!at.length) return null;
    const sel = el.tagName.toLowerCase() + at.map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
    let caret = null;
    try { if (el.selectionStart != null) caret = [el.selectionStart, el.selectionEnd]; } catch (e) {}
    return { sel, i: [...root.querySelectorAll(sel)].indexOf(el), caret };
  }
  function focusKey(root, k) {
    if (!k) return false;
    const all = root.querySelectorAll(k.sel);
    let el = all[k.i] || all[0];
    if (!el) return false;
    // «Rango siguiente» puede quedar apagado justo al tocarlo: el foco pasa a su vecino.
    if (el.disabled) el = [...el.parentElement.querySelectorAll('button:not(:disabled)')].pop() || el;
    el.focus({ preventScroll: true });
    if (k.caret) { try { el.setSelectionRange(k.caret[0], k.caret[1]); } catch (e) {} }
    return true;
  }
  const activeIn = (root) => { const a = root.activeElement || document.activeElement; return a && a !== document.body && root.contains(a) ? a : null; };
  // Dibuja con `draw` y devuelve el foco (y el cursor de texto) al mismo control.
  function keepFocus(root, draw) {
    const a = activeIn(root), k = a && keyOf(root, a);
    draw();
    if (k && !activeIn(root)) focusKey(root, k);
  }

  // Listas con desplazamiento propio: se guardan antes de dibujar y se restauran después.
  const SCROLLERS = '.rr-list,.tl-list,.tscroll,.lx-scroll,.cx-scroll,.dlg-body';
  const scrollId = (el, i) => { const c = el.closest('[data-card]'); return el.className + '|' + (c ? c.dataset.card : i); };
  function scrolls(root) {
    const m = new Map();
    root.querySelectorAll(SCROLLERS).forEach((el, i) => { if (el.scrollTop || el.scrollLeft) m.set(scrollId(el, i), [el.scrollTop, el.scrollLeft]); });
    return () => root.querySelectorAll(SCROLLERS).forEach((el, i) => { const p = m.get(scrollId(el, i)); if (p) { el.scrollTop = p[0]; el.scrollLeft = p[1]; } });
  }

  // ── Avisos flotantes ──
  // Dos zonas fijas en index.html: un lector de pantalla anuncia lo que cambia en ellas.
  function toast(text, o) {
    const opt = o || {};
    const host = document.getElementById(opt.err ? 'toast-err' : 'toast');
    if (!host) return;
    clearTimeout(host._t);
    const el = document.createElement('div');
    el.className = 'toast' + (opt.err ? ' err' : '');
    const tx = document.createElement('span');
    tx.textContent = text;
    el.appendChild(tx);
    const close = () => { if (!el.isConnected) return; if (calm()) { el.remove(); return; } const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' }); a.onfinish = () => el.remove(); };
    const btn = (label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.addEventListener('click', () => { close(); if (fn) fn(); }); el.appendChild(b); };
    if (opt.undo) btn('Deshacer', opt.undo);
    if (opt.err) btn('Cerrar');
    host.replaceChildren(el);
    if (!calm()) el.animate([{ opacity: 0, transform: 'translateY(14px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE });
    if (!opt.err) host._t = setTimeout(close, opt.undo ? 7000 : 3600);
  }

  // ── Números que cuentan ──
  const NUM = /^(-?[\d,]*\.?\d+)( ?%| ?pts| ?min| ?ms| ?s| ?MB| ?GB| ?h)?$/;
  const parse = (t) => { const m = NUM.exec(String(t || '').trim()); return m ? { v: +m[1].replace(/,/g, ''), dec: (m[1].split('.')[1] || '').length, unit: m[2] || '' } : null; };
  // El nodo ya tiene su texto final; sólo se pisa mientras corre la animación.
  function count(el, from, ms) {
    const end = el.textContent, b = parse(end);
    if (!b || calm()) return;
    const a = from == null ? { v: 0, unit: b.unit } : parse(from);
    if (!a || a.unit !== b.unit || a.v === b.v) return;
    const f = new Intl.NumberFormat('es-PE', { minimumFractionDigits: b.dec, maximumFractionDigits: b.dec });
    const dur = ms || 520;
    let t0 = null;
    const step = (t) => {
      if (!el.isConnected) return;
      if (t0 == null) t0 = t;
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = k < 1 ? f.format(a.v + (b.v - a.v) * e) + b.unit : end;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Curvas con la misma cantidad de puntos: se interpolan número a número.
  function morphPath(el, from, ms) {
    const to = el.getAttribute('d'), re = /-?\d+\.?\d*/g;
    const A = (from || '').match(re), B = (to || '').match(re);
    if (!A || !B || A.length !== B.length || from === to) return false;
    const parts = to.split(re), dur = ms || 480;
    let t0 = null;
    const step = (t) => {
      if (!el.isConnected) return;
      if (t0 == null) t0 = t;
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.setAttribute('d', k < 1 ? parts.map((p, i) => p + (i < B.length ? (+A[i] + (B[i] - A[i]) * e).toFixed(1) : '')).join('') : to);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    return true;
  }

  // ── Del dibujo anterior al nuevo ──
  const NUMS = '.kpi-value,.card-big>span,.g-num,.hyp-val';
  const pctOf = (el, prop) => parseFloat(el.style[prop]) || 0;
  const labelOf = (row) => { const l = row.querySelector('.rlabel'); return l ? l.textContent : ''; };
  // Foto de lo que se ve: valores, alturas y anchos por tarjeta, y dónde estaba cada opción elegida.
  function snapshot(root) {
    const s = { nums: new Map(), cards: new Map(), on: new Map() };
    root.querySelectorAll('.kpi').forEach((k) => { const v = k.querySelector('.kpi-value'); if (v) s.nums.set(k.dataset.k, v.dataset.v || v.textContent); });
    root.querySelectorAll('.card[data-card]').forEach((c) => s.cards.set(c.dataset.card, {
      nums: [...c.querySelectorAll(NUMS)].map((x) => x.dataset.v || x.textContent),
      stacks: [...c.querySelectorAll('.stack')].map((x) => pctOf(x, 'height')),
      tracks: new Map([...c.querySelectorAll('.rrow')].map((r) => { const t = r.querySelector('.track>div'); return [labelOf(r), t ? pctOf(t, 'width') : 0]; })),
      dash: [...c.querySelectorAll('.g-val,.r-val')].map((x) => x.getAttribute('stroke-dasharray')),
      paths: [...c.querySelectorAll('.area-svg path')].map((x) => x.getAttribute('d')),
    }));
    marks(root).forEach((el) => s.on.set(el.closest('[data-mark]').dataset.mark, el.getBoundingClientRect()));
    return s;
  }
  const marks = (root) => [...root.querySelectorAll('[data-mark] .on')].filter((el) => el.getClientRects().length);
  // La píldora de la opción elegida se desliza desde donde estaba.
  function slideMarks(root, s) {
    if (calm()) return;
    marks(root).forEach((el) => {
      const p = s.on.get(el.closest('[data-mark]').dataset.mark), pill = el.querySelector('.pill-on'), r = el.getBoundingClientRect();
      if (!p || !pill || !r.width || (Math.abs(p.left - r.left) < 1 && Math.abs(p.top - r.top) < 1)) return;
      pill.animate([{ transform: `translate(${p.left - r.left}px,${p.top - r.top}px) scale(${p.width / r.width},${p.height / r.height})` }, { transform: 'none' }], { duration: 300, easing: EASE });
    });
  }
  function morph(root, s) {
    if (calm()) return;
    const go = (el, frames, delay) => el.animate(frames, { duration: 480, easing: EASE, delay: delay || 0, fill: 'backwards' });
    root.querySelectorAll('.kpi').forEach((k) => { const v = k.querySelector('.kpi-value'), a = s.nums.get(k.dataset.k); if (v && a != null) count(v, a); });
    root.querySelectorAll('.card[data-card]').forEach((c) => {
      const p = s.cards.get(c.dataset.card);
      if (!p) { go(c, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }]); return; }
      c.querySelectorAll(NUMS).forEach((x, i) => { if (p.nums[i] != null) count(x, p.nums[i]); });
      const st = [...c.querySelectorAll('.stack')], same = st.length === p.stacks.length;
      st.forEach((x, i) => { const h = pctOf(x, 'height'), a = same ? p.stacks[i] : 0; if (h && a !== h) go(x, [{ transform: `scaleY(${a / h})` }, { transform: 'none' }], same ? 0 : Math.min(i * 6, 180)); });
      c.querySelectorAll('.rrow').forEach((r) => { const t = r.querySelector('.track>div'), w = t ? pctOf(t, 'width') : 0, a = p.tracks.get(labelOf(r)) || 0; if (w && a !== w) go(t, [{ transform: `scaleX(${a / w})` }, { transform: 'none' }]); });
      c.querySelectorAll('.g-val,.r-val').forEach((x, i) => { const b = x.getAttribute('stroke-dasharray'); if (p.dash[i] && p.dash[i] !== b) go(x, [{ strokeDasharray: p.dash[i] }, { strokeDasharray: b }]); });
      const paths = [...c.querySelectorAll('.area-svg path')];
      if (paths.length && !paths.every((x, i) => x.getAttribute('d') === p.paths[i]) && !paths.map((x, i) => morphPath(x, p.paths[i])).some(Boolean)) {
        go(c.querySelector('.area-svg'), [{ clipPath: 'inset(-10px 100% -10px 0)' }, { clipPath: 'inset(-10px 0 -10px 0)' }]);
      }
    });
  }

  // Los gráficos de cada tarjeta arrancan cuando la tarjeta asoma en pantalla, una sola vez.
  let io = null;
  function reveal(root) {
    if (io) io.disconnect();
    const cards = root.querySelectorAll('.enter .card,.enter .kpi');
    if (calm() || !('IntersectionObserver' in window)) return;
    io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add('seen');
      e.target.querySelectorAll(NUMS).forEach((x) => count(x, null, 700));
    }));
    cards.forEach((c) => io.observe(c));
  }

  // Dibujo de una sección con nodo propio (Lectores, Caídas): conserva foco y desplazamiento,
  // desliza la opción elegida y maneja el foco de sus diálogos (.lx-dialog).
  function draw(el, fn) {
    const on = new Map(), back = scrolls(el), dlg = () => el.querySelector('.lx-dialog');
    marks(el).forEach((x) => on.set(x.closest('[data-mark]').dataset.mark, x.getBoundingClientRect()));
    const a = activeIn(el), key = a && keyOf(el, a), was = !!dlg();
    keepFocus(el, fn);
    back();
    slideMarks(el, { on });
    const d = dlg();
    if (d && !was) el._from = key;
    if (d && !activeIn(d)) { const f = d.querySelector('input,select,textarea,button:not(:disabled)'); if (f) f.focus({ preventScroll: true }); }
    if (!d && was && !activeIn(el)) { focusKey(el, el._from); el._from = null; }
  }

  // Cierra un diálogo con su animación y luego llama a `done`.
  function leave(host, done) {
    const dlg = host.querySelector('.dlg,.lx-dialog'), back = host.querySelector('.dlg-back') || host.querySelector('.lx-overlay');
    if (dlg) dlg.inert = true; // un segundo toque en Guardar no vuelve a guardar mientras se cierra
    if (!dlg || calm()) { done(); return; }
    const sheet = window.innerWidth < 900;
    if (back) back.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
    const a = dlg.animate([{ opacity: 1, transform: 'none' }, sheet ? { opacity: 1, transform: 'translateY(100%)' } : { opacity: 0, transform: 'translateY(10px) scale(.985)' }], { duration: sheet ? 230 : 160, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    let ended = false;
    const end = () => { if (!ended) { ended = true; done(); } };
    a.onfinish = end;
    a.oncancel = end;
    setTimeout(end, 320);
  }

  // Tabulador dentro de un diálogo: del último control vuelve al primero.
  function trap(e, box) {
    if (e.key !== 'Tab' || !box) return;
    const f = [...box.querySelectorAll('button,a[href],input,select,textarea,summary,[tabindex="0"]')].filter((x) => !x.disabled && x.getClientRects().length);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (!box.contains(a)) { e.preventDefault(); first.focus(); } else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }

  return { calm, smooth, isMac, keyOf, focusKey, activeIn, keepFocus, scrolls, toast, count, snapshot, slideMarks, draw, morph, reveal, leave, trap };
})();

// Tema claro u oscuro. Va en el <head>, antes de los estilos, para que la página
// nunca se dibuje primero con el tema equivocado.
// Lo elegido («system», «light» o «dark») se guarda en este navegador; con «system»
// sigue al equipo y cambia solo. Los colores de cada tema están en styles.css,
// en :root y :root[data-theme="dark"].
(function () {
  const KEY = 'agrupay-panel-theme';
  const BAR = { light: '#ece9e2', dark: '#11100f' }; // igual que --bg, para la barra del navegador
  const root = document.documentElement;
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const valid = (v) => (v === 'light' || v === 'dark' ? v : 'system');
  let pref = 'system';
  try { pref = valid(localStorage.getItem(KEY)); } catch (e) {}

  const resolved = () => (pref === 'system' ? (mq.matches ? 'dark' : 'light') : pref);
  function apply() {
    const t = resolved();
    root.dataset.theme = t;
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
    m.content = BAR[t];
    window.dispatchEvent(new CustomEvent('themechange', { detail: { pref, theme: t } }));
  }

  // Cambia de tema. Con `from` (el botón tocado) el tema nuevo se abre en círculo desde ahí.
  function set(next, from) {
    const before = resolved();
    pref = valid(next);
    try { if (pref === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, pref); } catch (e) {}
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (resolved() === before || calm || !document.startViewTransition || document.hidden) { apply(); return; }
    const r = from ? from.getBoundingClientRect() : { left: innerWidth / 2, top: 0, width: 0, height: 0 };
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theme-vt');
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] }, { duration: 480, easing: 'cubic-bezier(.4,0,.1,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    vt.finished.catch(() => {}).then(() => root.classList.remove('theme-vt'));
  }

  mq.addEventListener('change', () => { if (pref === 'system') apply(); });
  // Otra pestaña del panel cambió el tema.
  window.addEventListener('storage', (e) => { if (e.key === KEY) { pref = valid(e.newValue); apply(); } });
  window.Theme = { get pref() { return pref; }, get theme() { return resolved(); }, set };
  apply();
})();

// Lógica del panel: datos de ejemplo, lectura de Supabase y armado de cada sección.
// Sale del diseño «Panel de Analítica»; la vista está en app.js.

const SB_URL = 'https://zxfeixwrruclypwjuhnl.supabase.co';
const SB_KEY = 'sb_publishable_wJE6quWd2Lu_4rgYvF39CA_iur9-VeT';
const LS_SESSION = 'agrupay-panel-session';
const LS_UI = 'agrupay-panel-ui';
// Paleta crema / negro / naranja / azul; cada color es un token de styles.css (cambia en modo oscuro).
const COL = { a: 'var(--c-orange)', ink: 'var(--c-ink)', blue: 'var(--c-blue)', gold: 'var(--c-yellow)', green: 'var(--c-green)', pur: 'var(--c-blue)', cyan: 'var(--c-green)', pos: 'var(--pos)', org: 'var(--c-ink)', neg: 'var(--neg)', warn: 'var(--warn)', mute: 'var(--c-sand)' };

const SECTIONS = [
  { id: 'resumen', label: 'Resumen', desc: 'Usuarios activos, instalaciones nuevas y qué trae a la gente de vuelta.' },
  { id: 'hipotesis', label: 'Hipótesis', desc: 'Cada hipótesis de la prueba contra su meta, persona por persona y día a día. Se mide en la fecha de corte.', asOf: true },
  { id: 'testers', label: 'Testers', desc: 'En qué grupo está cada persona y quién la recomendó, su perfil, su encuesta y cómo se mueve cada uno.' },
  { id: 'bitacora', label: 'Bitácora', desc: 'Calendario de lo que hacemos: grupos de testers, versiones, conversaciones y cambios, y cómo se movieron las métricas antes y después.', fixed: true, noAud: true },
  { id: 'activacion', label: 'Activación y retención', desc: 'Onboarding por cohorte, hitos y retención D1 / D7 / D30.' },
  { id: 'uso', label: 'Uso', desc: 'Pantallas, toques, navegación y funciones.' },
  { id: 'pantallas2', label: 'Pantallas v2', desc: 'Capturas de la app con el diseño nuevo y, encima, cuánto se toca cada zona y qué se hace después.', own: true },
  { id: 'pantallas', label: 'Pantallas (diseño anterior)', desc: 'El diseño de la 3.8: Resumen, Movimientos, Metas, Amigos y el «+» dibujados como en la app: cuánto se toca cada pieza, qué pasa después y cómo terminan las sesiones.', own: true },
  { id: 'habitos', label: 'Deudas y hábito', desc: 'Si la app ayuda a cobrar, si la Misión y la racha crean costumbre, si el plan de Metas se cumple y cuánto se queda la gente en Altantito.' },
  { id: 'correo', label: 'Motor de correo', desc: 'Lectores por banco, lecturas, latencia y cuentas conectadas.' },
  { id: 'lectores', label: 'Lectores', desc: 'Qué movimientos de cada banco lee la app, qué está pendiente y los casos por revisar: bancos que cambiaron el formato, bancos nuevos y plantillas que ningún lector entiende.', fixed: true, noAud: true, own: true },
  { id: 'caidas', label: 'Caídas de banco', desc: 'Cuando un banco deja de mandar correos: anunciarlo en la app, avisar por push a quien usa ese banco y cerrarlo cuando vuelve.', fixed: true, noAud: true, own: true },
  { id: 'clasificacion', label: 'Clasificación', desc: 'Automático contra manual, precisión de cada motor, sugerencias y Pendientes.' },
  { id: 'comercios', label: 'Comercios', desc: 'Compras con tarjeta: cuáles se clasifican solas, cuáles se corrigen y cuáles llegan sin categoría. Aparte, Yape, Plin y transferencias.' },
  { id: 'monitoreo', label: 'Monitoreo de comercios', desc: 'Dónde la gente le corrige la categoría al motor, por cadena y persona, y qué comercios conviene sumar al directorio.' },
  { id: 'suscripciones', label: 'Suscripciones', desc: 'Cuánto acierta el detector de suscripciones en los últimos 30 días.', fixed: true },
  { id: 'pro', label: 'Pro y paywall', desc: 'Qué función vende y cuánto se usa lo Pro.' },
  { id: 'calidad', label: 'Calidad', desc: 'Arranque, crashes, cuelgues, errores y Face ID.' },
  { id: 'adopcion', label: 'Adopción de ajustes', desc: 'Última foto diaria de cada instalación en los últimos 14 días.', fixed: true },
  { id: 'versiones', label: 'Versiones', desc: 'Versiones en uso en los últimos 7 días.', fixed: true },
  { id: 'sistema', label: 'Sistema', desc: 'Que los datos lleguen y se procesen: actualizaciones automáticas, llegada de eventos, velocidad del panel y espacio en la base.', fixed: true, noAud: true },
];

const LBL = {
  src: { icon: 'Ícono', notification: 'Notificación', link: 'Widget / Atajos', invite: 'Invitación' },
  step: { slide_1: 'Pantalla 1', slide_2: 'Pantalla 2', slide_3: 'Pantalla 3', login: 'Inicio de sesión', connect_tapped: 'Tocó conectar', connected: 'Conectó el correo', restore_offered: 'Se ofreció restaurar', history: 'Historial', reading: 'Leyendo', no_account: 'Sin cuenta', finished: 'Terminó' },
  ms: { first_movement: 'Primer movimiento', first_email_movement: 'Primer movimiento del correo', first_classification: 'Primera clasificación', first_rule: 'Primera regla', first_friend: 'Primer amigo' },
  engine: { rule: 'Regla de comercio', keyword: 'Palabra clave', directory: 'Directorio de comercios', context: 'Contexto', voice: 'Voz', recurring: 'Recurrente', usuario: 'Usuario' },
  sugg: { rule: 'Regla', root: 'Raíz', catalog: 'Catálogo' },
  pro: { history: 'Historial', ai: 'Asistente IA', alerts: 'Alertas', cloud: 'Nube', sync: 'Sincronización', themes: 'Temas', profile: 'Perfil', general: 'General' },
  // Ids de reader_movement_types (sql/altanto_lectores_v26.sql): lo que manda la app en email_parse.movement_type.
  mtype: { debito: 'Consumo con débito', credito: 'Consumo con crédito', dolares: 'Consumo en dólares', yape_enviado: 'Yape / Plin enviado', yape_recibido: 'Yape / Plin recibido', transf_soles: 'Transferencia en soles', transf_dolares: 'Transferencia en dólares', retiro_cajero: 'Retiro en cajero', retiro_sin_tarjeta: 'Retiro sin tarjeta', servicios: 'Pago de servicios', debito_auto: 'Débito automático', qr: 'Pago con QR', devolucion: 'Devolución o anulación' },
  acct: { account_connect_started: 'Abrió la ventana', account_connected: 'Conectó', account_connect_failed: 'Falló', account_disconnected: 'Desconectó' },
  prov: { google: 'Google', microsoft: 'Microsoft', gmail: 'Gmail', outlook: 'Outlook' },
  msrc: { form: 'Formulario', form_locked: 'Formulario (bloqueado)', quick: 'Rápido', voice: 'Voz', siri: 'Siri', recurring: 'Recurrente' },
  via: { detail: 'Detalle', pending_suggestion: 'Sugerencia en Pendientes', pending_sheet: 'Hoja en Pendientes', bulk: 'En bloque', bulk_suggestions: 'Sugerencias en bloque', selection: 'Selección', assistant: 'Asistente', quick_sheet: 'Hoja de clasificar', burst: 'Ráfaga' },
  origin: { pending: 'Pendientes', bulk: 'En bloque', detail: 'Detalle', add_form: 'Formulario', quick_sheet: 'Hoja de clasificar', burst: 'Ráfaga', selection: 'Selección' },
  msrcs: { auto: 'Solo (motor)', arrived: 'Llegó sin categoría', manual: 'A mano', reclassified: 'Reclasificado' },
  mode: { single: 'Hoja suelta', burst: 'Ráfaga', bulk: 'En bloque' },
  level: { detected: 'Detectada', suggested: 'Sugerida' },
  cadence: { weekly: 'Semanal', monthly: 'Mensual', yearly: 'Anual' },
  ctrl: { 'movements.month': 'Mes', 'movements.accounts': 'Tus cuentas', 'movements.earlier': 'Meses anteriores', 'movements.penguin': 'Pingüino', 'movements.classify': 'Clasificar ›' },
  notif: { imported: 'Importados', payment_reminder: 'Recordatorio de pago', debt_reminder: 'Recordatorio de deuda', recurring: 'Recurrente', budget: 'Presupuesto', category_limit: 'Límite de categoría', daily_summary: 'Resumen del día', payment_claim: 'Dice que ya te pagó', chat_message: 'Mensaje de chat', friend_joined: 'Un amigo se unió', debt_detected: 'Pago detectado', debt_paid: 'Deuda pagada', debt_received: 'Pago recibido', reminder_failed: 'Recordatorio sin enviar', other: 'Otro' },
  debt: { created: 'Creada', reminded: 'Recordada', paid: 'Pagada', claimed: '«Ya le pagué»', confirmed: 'Pago confirmado', rejected: '«No me llegó»', forgiven: 'Perdonada', removed: 'Ya no cobrarle', reopened: 'Vuelta a cobrar', undone: 'Pago deshecho' },
  prompt: { shown: 'Mostrado', paid: '«Ya le pagué»', later: '«Más tarde»', closed: 'Ya estaba saldada', failed: 'No se pudo avisar' },
  points: { classified: 'Clasificar', close: 'Cerrar el día', goal: 'Metas', week: 'Semana completa', month: 'Mes completo', cash: 'Anotar efectivo', detail: 'Etiquetar o detallar', payment: 'Pagos', other: 'Otros' },
  goalstep: { income: 'Ingreso', save: 'Cuánto apartar', fixed: 'Pagos fijos', review: 'Repaso' },
  medal: { oro: 'Oro', plata: 'Plata', bronce: 'Bronce', none: 'Se pasó' },
  tito: { outside: 'Isla', inside: 'Casa', snow: 'Nieve', underwater: 'Bajo el agua', duoPond: 'Poza de dos', greenhouse: 'Invernadero', abyss: 'Abismo' },
  buy: { cancelled: 'Cancelada', pending: 'Pendiente', failed: 'Falló', restored: 'Restaurada', nothing_to_restore: 'Nada que restaurar' },
  unlock: { ok: 'Correcto', cancelled: 'Cancelado', not_recognized: 'No reconocido', lockout: 'Bloqueado' },
  channel: { testflight: 'TestFlight', appstore: 'App Store', development: 'Xcode', android: 'Android', android_dev: 'Android (debug)' },
  gender: { f: 'Mujer', m: 'Hombre', otro: 'Otro' },
  pay: { si: 'Sí pagaría', tal_vez: 'Tal vez', no: 'No pagaría' },
  fatal: { muy: 'Muy decepcionado', algo: 'Algo decepcionado', nada: 'Nada decepcionado' },
  by: { persona: 'User persona', gender: 'Género', age: 'Edad', iphone: 'iPhone' },
};
const lab = (d, k) => (k == null ? '—' : (LBL[d] && LBL[d][k]) || k);

// ── Grupos y audiencia (v30) ─────────────────────────────────────────────
// Cada persona tiene un grupo (Testers 1, Testers 2, Otros, Admin…) y quién la
// recomendó. «none» es «sin clasificar» / «sin dato». Las listas llegan de
// Supabase (analytics_groups, analytics_referrers); éstas son las de partida.
const NONE = 'none';
const GROUPS0 = [['tester1', 'Testers 1', true, false], ['tester2', 'Testers 2', true, false], ['tester3', 'Testers 3', true, false], ['otros', 'Otros', false, false], ['prueba', 'Prueba', false, true], ['admin', 'Admin', false, true]].map(([id, label, is_test, default_off], i) => ({ id, label, ord: i + 1, is_test, default_off, starts_on: null }));
const REFS0 = [{ id: 'alejo', label: 'Alejo', ord: 1 }, { id: 'motto', label: 'Motto', ord: 2 }, { id: 'hugo', label: 'Hugo', ord: 3 }, { id: 'val', label: 'Val', ord: 4 }, { id: 'otro', label: 'Otro', ord: 9 }];
const byOrd = (a, b) => (+a.ord || 0) - (+b.ord || 0) || (a.id < b.id ? -1 : 1);
const groupsOf = (D) => (D && D.analytics_groups && D.analytics_groups.length ? D.analytics_groups : GROUPS0).slice().sort(byOrd);
const refsOf = (D) => (D && D.analytics_referrers && D.analytics_referrers.length ? D.analytics_referrers : REFS0).slice().sort(byOrd);
const GPAL = ['var(--c-orange)', 'var(--c-yellow)', 'var(--c-blue)', 'var(--c-ink)', 'var(--c-green)'];
// Los grupos conocidos tienen color fijo; uno nuevo toma el que le toque por orden.
const GCOL = { tester1: 'var(--c-orange)', tester2: 'var(--c-yellow)', tester3: 'var(--c-green)', otros: 'var(--c-blue)', admin: 'var(--c-ink)', prueba: '#9a7fd1' };
const gColor = (D, id) => { if (!id || id === NONE) return 'var(--c-sand)'; if (GCOL[id]) return GCOL[id]; const i = groupsOf(D).findIndex((g) => g.id === id); return GPAL[Math.max(0, i) % GPAL.length]; };
const gLabel = (D, id) => (!id || id === NONE ? 'Sin clasificar' : (groupsOf(D).find((g) => g.id === id) || { label: id }).label);
const rLabel = (D, id) => (!id || id === NONE ? 'Sin dato' : (refsOf(D).find((r) => r.id === id) || { label: id }).label);
const isTestGroup = (D, id) => !!(groupsOf(D).find((g) => g.id === id) || {}).is_test;
// Ids de todos los grupos (y «sin clasificar»), en el orden de la lista.
const allGroupIds = (D) => groupsOf(D).map((g) => g.id).concat(NONE);
const allRefIds = (D) => refsOf(D).map((r) => r.id).concat(NONE);

// Audiencia: 'all', 'default' (todos menos los grupos «fuera por defecto»,
// Prueba y Admin) o 'seg:g=tester1,tester2;r=alejo'. Es la misma forma que entiende
// Supabase (analytics_aud_norm): listas ordenadas y sin `g=` / `r=` cuando
// van todos. `audSpec` la abre en { g, r }: Set de ids o null (= todos).
function audSpec(key, D) {
  const gs = groupsOf(D);
  if (key === 'default') { const on = gs.filter((g) => !g.default_off).map((g) => g.id); return { g: on.length === gs.length ? null : new Set(on.concat(NONE)), r: null }; }
  if (key === 'testers') return { g: new Set(gs.filter((g) => g.is_test).map((g) => g.id)), r: null };
  if (!/^seg:/.test(key || '')) return { g: null, r: null };
  const part = (k) => { const x = new RegExp('[:;]' + k + '=([^;]*)').exec(key); return x ? new Set(x[1].split(',').filter(Boolean)) : null; };
  return { g: part('g'), r: part('r') };
}
function audKeyRaw(spec, D) {
  const norm = (s, all) => { if (!s) return null; const xs = [...new Set([...s].filter((x) => all.includes(x)))].sort(); return all.every((x) => xs.includes(x)) ? null : xs; };
  const g = norm(spec.g, allGroupIds(D)), r = norm(spec.r, allRefIds(D));
  if (!g && !r) return 'all';
  return 'seg:' + [g && 'g=' + g.join(','), r && 'r=' + r.join(',')].filter(Boolean).join(';');
}
function audKey(spec, D) {
  const k = audKeyRaw(spec, D);
  return k !== 'all' && k === audKeyRaw(audSpec('default', D), D) ? 'default' : k;
}
// «Todos», «Todos menos Admin», «Testers 1 + Testers 2 · recomendados por Alejo»…
function audLabel(key, D) {
  if (key === 'all') return 'Todos';
  const s = audSpec(key, D), ids = allGroupIds(D);
  let g = 'Todos';
  if (s.g) {
    const on = ids.filter((x) => s.g.has(x)), off = ids.filter((x) => !s.g.has(x));
    const list = (xs) => xs.map((x) => gLabel(D, x)).join(', ').replace(/, ([^,]*)$/, ' y $1');
    g = !on.length ? 'Nadie' : off.length < on.length ? 'Todos menos ' + list(off) : list(on);
  }
  const r = s.r ? 'recomendados por ' + allRefIds(D).filter((x) => s.r.has(x)).map((x) => rLabel(D, x)).join(' o ') : '';
  return [g, r].filter(Boolean).join(' · ');
}

const limaToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
// Día y hora de Lima de un instante: «2026-11-23» y «2026-11-23T14».
const limaDay = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date(t));
const limaHour = (t) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map((x) => [x.type, x.value])); return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour; };
// Hace cuánto: «hace 5 min», «hace 3 h», «hace 2 d».
const AGO = (t) => { if (!t) return '—'; const m = Math.max(0, (Date.now() - new Date(t)) / 60000); return m < 1 ? 'recién' : m < 60 ? 'hace ' + Math.round(m) + ' min' : m < 48 * 60 ? 'hace ' + nf.format(Math.round(m / 6) / 10) + ' h' : 'hace ' + Math.round(m / 1440) + ' d'; };
const addD = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const monday = (s) => { const d = new Date(s + 'T00:00:00Z'); return addD(s, -((d.getUTCDay() + 6) % 7)); };
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fd = (s) => { if (!s) return '—'; const p = String(s).slice(0, 10).split('-'); return (+p[2]) + ' ' + MES[+p[1] - 1]; };
const nf = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 });
const ok = (v) => v != null && v !== '' && !isNaN(v) && isFinite(v);
const N = (v) => (ok(v) ? nf.format(+v) : '—');
const N0 = (v) => (ok(v) ? nf.format(Math.round(+v)) : '—');
const P = (v) => (ok(v) ? nf.format(+v) + ' %' : '—');
const MS = (v) => (!ok(v) ? '—' : +v >= 1000 ? nf.format(Math.round(+v / 100) / 10) + ' s' : Math.round(+v) + ' ms');
const MIN = (v) => (ok(v) ? nf.format(+v) + ' min' : '—');
// Tamaños: 41 MB, 1,2 GB.
const MB = (b) => (!ok(b) ? '—' : +b >= 1024 ** 3 ? nf.format(Math.round(+b / 1024 ** 3 * 10) / 10) + ' GB' : nf.format(Math.round(+b / 1024 ** 2 * 10) / 10) + ' MB');
// Hora de Lima de un instante (02:15).
const HM = (t) => (t ? new Date(t).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' }) : '—');
const FH = (h) => (!ok(h) ? '—' : h < 1 ? Math.round(h * 60) + ' min' : h < 48 ? nf.format(Math.round(h * 10) / 10) + ' h' : nf.format(Math.round(h / 2.4) / 10) + ' d');
const num = (v) => (ok(v) ? +v : 0);
// Último día del rango elegido; lo fija build(). Con «Fechas» puede no ser hoy.
let R_END = null;
// Personas elegidas a mano (sus install_id): mandan sobre Testers / No testers.
let R_PICK = null;
const inR = (rows, start, key) => (rows || []).filter((x) => { const d = String(x[key || 'day']).slice(0, 10); return d >= start && (!R_END || d <= R_END); });
const group = (rows, kf, vf) => { const m = new Map(); (rows || []).forEach((x) => { const k = kf(x); m.set(k, (m.get(k) || 0) + num(vf(x))); }); return m; };
const sum = (rows, f) => (rows || []).reduce((a, x) => a + num(typeof f === 'function' ? f(x) : x[f]), 0);
const byDay = (rows) => { const m = new Map(); (rows || []).forEach((x) => m.set(String(x.day).slice(0, 10), x)); return m; };
const latest = (rows, key) => (rows || []).slice().sort((a, b) => (a[key] < b[key] ? 1 : -1))[0];
const wavg = (rows, k, w) => { const xs = (rows || []).filter((x) => ok(x[k])); const n = sum(xs, w); return n ? xs.reduce((a, x) => a + num(x[k]) * num(x[w]), 0) / n : null; };
const items = (m, d, extra) => [...m.entries()].map(([k, v]) => Object.assign({ label: d ? lab(d, k) : (k == null ? '—' : String(k)), value: v, key: k }, extra ? extra(k, v) : {}));
// Suma las columnas `keys` de la fila `x` en el acumulado de la clave `k`.
const tally = (m, k, keys, x) => { const o = m.get(k) || m.set(k, Object.fromEntries(keys.map((c) => [c, 0]))).get(k); keys.forEach((c) => { o[c] += num(x[c]); }); return o; };
const pct = (a, b) => (num(b) ? Math.round((num(a) / num(b)) * 1000) / 10 : null);
// Comercios: lo que va a una persona llega como `yape_persona`, `plin_persona`… o `persona`.
const mlab = (k) => { if (k == null) return '—'; const m = /^(?:(.+)_)?persona$/.exec(k); if (!m) return String(k); return m[1] ? ({ yape: 'Yape', plin: 'Plin' }[m[1]] || m[1].toUpperCase()) + ' · a persona' : 'A una persona'; };
const clab = (k) => { if (k == null || k === '') return '—'; if (k === 'sin_clasificar') return 'Sin clasificar'; const s = String(k).replace(/_/g, ' '); return s[0].toUpperCase() + s.slice(1); };
// Para porcentajes donde lo bajo es lo malo (precisión, acierto).
const pctLow = (v, bad) => (!ok(v) ? { v: '—', color: 'var(--text3)' } : { v: P(v), n: +v, color: v < bad ? 'var(--neg)' : 'var(--text)', fw: v < bad ? 600 : 400 });
// Celda numérica que guarda el valor crudo para las barras y el mapa de calor de las tablas.
const nc = (v, f) => ({ v: (f || N)(v), n: ok(v) ? +v : null });
const r1 = (v) => (ok(v) ? Math.round(+v * 10) / 10 : null);
const pctCell = (v, bad) => (!ok(v) ? { v: '—', color: 'var(--text3)' } : { v: P(Math.round(v * 10) / 10), n: +v, color: bad != null && v >= bad ? 'var(--neg)' : 'var(--text)', fw: bad != null && v >= bad ? 600 : 400 });

function makeDemo() {
  let seed = 11;
  const r = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ri = (a, b) => Math.round(a + r() * (b - a));
  const jit = (v, j) => Math.max(0, Math.round(v * (1 - j + r() * 2 * j)));
  const today = limaToday();
  const D = {};
  const push = (k, o) => (D[k] = D[k] || []).push(o);
  const ver = (i) => (i < 40 ? '1.4.0' : i < 70 ? '1.4.1' : '1.5.0');
  for (let i = 0; i < 90; i++) {
    const day = addD(today, i - 89);
    const wd = new Date(day + 'T00:00:00Z').getUTCDay();
    const dau = jit((70 + i * 0.9) * (wd === 0 || wd === 6 ? 0.86 : 1), 0.07);
    const pro = Math.round(dau * (0.15 + i * 0.0006));
    push('analytics_daily_active', { day, active_installs: dau, active_pro: pro, sessions: Math.round(dau * 2.4), opens: Math.round(dau * 3.2), events: dau * 58 });
    const inst = ri(2, 9) + (i > 60 ? ri(0, 4) : 0);
    const pre = i < 4 ? ri(20, 40) : 0;
    push('analytics_new_installs_daily', { day, installs: inst + pre, new_users: inst, existing_users_updated: pre });
    [['icon', 0.7], ['notification', 0.17], ['link', 0.1], ['invite', 0.03]].forEach(([source, f]) => push('analytics_open_sources_daily', { day, source, opens: jit(dau * 3.2 * f, 0.15), installs: jit(dau * f * 1.2, 0.15) }));
    [['summary', 3.2, 40], ['movements/Movimientos', 2.1, 35], ['movements/Pendientes', 1.4, 50], ['movements/Análisis', 0.6, 45], ['add_movement', 0.7, 18], ['expense_detail', 1.1, 12], ['category_detail', 0.5, 30], ['friends/Amigos', 0.4, 20], ['friends/Cobros', 0.25, 25], ['goals', 0.3, 22], ['settings', 0.35, 30], ['dictation', 0.2, 9], ['assistant', 0.12, 70], ['bulk_classify', 0.15, 60], ['paywall', 0.08, 14]].forEach(([screen, w, sec]) => { const v = jit(dau * w, 0.15); push('analytics_screens_daily', { day, screen, views: v, installs: jit(dau * Math.min(1, w * 0.5), 0.1), minutes: Math.round(v * sec / 6) / 10 }); });
    [['summary.card', 1.3], ['tabbar.add', 0.9], ['summary.settings', 0.3], ['summary.assistant', 0.12], ['appearance.locked_theme', 0.03], ['onboarding.skip', 0.02]].forEach(([target, w]) => push('analytics_taps_daily', { day, target, taps: jit(dau * w, 0.2), installs: jit(dau * w * 0.4, 0.2) }));
    [['tab_select', 'movements', 1.6], ['tab_select', 'summary', 0.9], ['tab_select', 'friends', 0.5], ['tab_select', 'goals', 0.3], ['section_select', 'Pendientes', 1.0], ['section_select', 'Movimientos', 0.8], ['section_select', 'Análisis', 0.5], ['section_select', 'Cobros', 0.3], ['section_select', 'Amigos', 0.2], ['section_select', 'Perfil', 0.15]].forEach(([event, target, w]) => push('analytics_navigation_daily', { day, event, target, selects: jit(dau * w, 0.2), installs: jit(dau * w * 0.4, 0.2) }));
    [['pending_inbox', 0.9], ['category_detail', 0.5], ['analysis', 0.45], ['hide_amounts', 0.3], ['dictation', 0.22], ['mic_hold', 0.12], ['bulk_classify', 0.15], ['friends', 0.2], ['receivables', 0.14], ['split', 0.1], ['assistant', 0.1], ['recurring', 0.08], ['export', 0.03], ['siri', 0.03], ['payment_reminder', 0.05], ['range_sync', 0.02]].forEach(([feature, w]) => push('analytics_feature_usage_daily', { day, feature, uses: jit(dau * w, 0.25), installs: jit(dau * w * 0.6, 0.25) }));
    const emails = dau * 1.6;
    [['BCP', 0.32], ['BBVA', 0.18], ['Interbank', 0.16], ['Scotiabank', 0.08], ['Yape', 0.18], ['Plin', 0.08]].forEach(([bank, w]) => {
      const n = emails * w;
      const miss = bank === 'Interbank' && i > 83 ? 0.14 : 0.012;
      push('analytics_parser_health_daily', { day, bank, kind: 'expense', result: 'inserted', provider: 'gmail', emails: jit(n * 0.8, 0.15), installs: jit(n * 0.3, 0.15) });
      push('analytics_parser_health_daily', { day, bank, kind: 'income', result: 'inserted', provider: 'gmail', emails: jit(n * 0.12, 0.2), installs: jit(n * 0.08, 0.2) });
      push('analytics_parser_health_daily', { day, bank, kind: 'expense', result: 'duplicate', provider: 'gmail', emails: jit(n * 0.06, 0.3), installs: jit(n * 0.03, 0.3) });
      push('analytics_parser_health_daily', { day, bank, kind: 'expense', result: 'amount_missing', provider: 'gmail', emails: Math.round(n * miss + (r() < 0.3 ? 1 : 0)), installs: 1 });
      // Por tipo de operación (v32): sólo los últimos 20 días, como si la app lo mandara desde hace poco.
      if (i > 69) (bank === 'Yape' || bank === 'Plin' ? [['yape_enviado', 0.7, 'expense'], ['yape_recibido', 0.3, 'income']] : [['debito', 0.34, 'expense'], ['credito', 0.26, 'expense'], ['dolares', 0.06, 'expense'], ['yape_enviado', 0.14, 'expense'], ['transf_soles', 0.06, 'expense'], ['retiro_cajero', 0.04, 'expense'], ['servicios', 0.04, 'expense'], ['devolucion', 0.02, 'expense'], ['yape_recibido', 0.04, 'income']]).forEach(([movement_type, w, kind]) => {
        push('analytics_parser_types_daily', { day, bank, movement_type, kind, result: 'inserted', emails: jit(n * 0.92 * w, 0.2), installs: jit(n * 0.3 * w, 0.2) });
        const m = bank === 'Interbank' && movement_type === 'credito' && i > 83 ? 0.4 : 0.01;
        if (r() < 0.5) push('analytics_parser_types_daily', { day, bank, movement_type, kind, result: 'amount_missing', emails: Math.round(n * w * m * 2), installs: 1 });
      });
      else push('analytics_parser_types_daily', { day, bank, movement_type: null, kind: 'expense', result: 'inserted', emails: jit(n * 0.92, 0.15), installs: jit(n * 0.3, 0.15) });
    });
    const runs = jit(dau * 2, 0.1), checked = runs * 3;
    push('analytics_sync_runs_daily', { day, range_sync: false, runs, checked, new_movements: Math.round(checked * 0.55), unrecognized: jit(checked * 0.08, 0.2), failed_fetch: ri(0, 3), avg_seconds: 2.1, pct_unrecognized: 8 });
    push('analytics_email_latency_daily', { day, provider: 'gmail', movements: jit(emails * 0.85, 0.1), p50_min: Math.round((3 + r() * 1.5) * 10) / 10, p90_min: Math.round((12 + r() * 5) * 10) / 10 });
    push('analytics_email_latency_daily', { day, provider: 'outlook', movements: jit(emails * 0.1, 0.2), p50_min: Math.round((5 + r() * 2) * 10) / 10, p90_min: Math.round((18 + r() * 6) * 10) / 10 });
    const started = ri(3, 10), conn = Math.round(started * 0.82);
    push('analytics_accounts_daily', { day, event: 'account_connect_started', provider: 'google', reason: null, origin: null, events: started, installs: started });
    push('analytics_accounts_daily', { day, event: 'account_connected', provider: 'google', reason: null, origin: null, events: conn, installs: conn });
    push('analytics_accounts_daily', { day, event: 'account_connect_failed', provider: 'google', reason: 'cancelled', origin: null, events: started - conn, installs: started - conn });
    if (r() < 0.25) push('analytics_accounts_daily', { day, event: 'account_connect_failed', provider: 'microsoft', reason: 'token_exchange', origin: null, events: 1, installs: 1 });
    if (r() < 0.3) push('analytics_accounts_daily', { day, event: 'account_disconnected', provider: 'google', reason: r() < 0.6 ? 'revoked' : 'user', origin: null, events: 1, installs: 1 });
    const ex = emails * 0.8, ar = Math.round(ex * (0.38 + i * 0.001)), ak = Math.round(ex * 0.18), tp = Math.round(ex - ar - ak), av = ri(1, 5), arc = ri(0, 3), mp = Math.round(tp * 0.6);
    push('analytics_auto_vs_manual_daily', { day, auto_rule: ar, auto_keyword: ak, auto_directory: ak * 2, auto_context: Math.round(ak * 0.2), auto_voice: av, auto_recurring: arc, to_pending: tp, manual_entry: ri(3, 10), manual_from_pending: mp, pct_auto: Math.round(1000 * (ar + ak + av + arc) / (ar + ak + av + arc + mp)) / 10 });
    const pm = Math.max(3, 14 - i * 0.04 + r() * 2);
    push('analytics_pending_backlog_daily', { day, installs: Math.round(dau * 0.9), avg_pending_month: Math.round(pm * 10) / 10, p50_pending_month: Math.round(pm * 0.7), p90_pending_month: Math.round(pm * 2.6), avg_pending_total: Math.round(pm * 2.2 * 10) / 10, pct_month_pending: Math.round(pm * 2.1 * 10) / 10 });
    [['pending_suggestion', 0.4], ['pending_sheet', 0.25], ['detail', 0.15], ['bulk', 0.1], ['bulk_suggestions', 0.07], ['selection', 0.03]].forEach(([via, w]) => { const m = jit(mp * w * 1.1, 0.25); push('analytics_classification_daily', { day, via, category: 'varios', actions: Math.max(1, Math.round(m * 0.7)), movements: m, from_pending: Math.round(m * 0.85), reclassified: Math.round(m * 0.1), with_rule: Math.round(m * 0.3), installs: Math.max(1, Math.round(m * 0.4)) }); });
    [['form', 0.5], ['quick', 0.2], ['voice', 0.15], ['siri', 0.05], ['recurring', 0.08], ['form_locked', 0.02]].forEach(([source, w]) => push('analytics_movements_created_daily', { day, source, kind: 'expense', movements: jit(dau * 0.12 * w * 4, 0.3), installs: jit(dau * 0.1 * w * 4, 0.3) }));
    [['pending', 0.6], ['bulk', 0.2], ['detail', 0.15], ['add_form', 0.05]].forEach(([origin, w]) => push('analytics_rules_daily', { day, origin, rules: jit(dau * 0.18 * w, 0.4), installs: jit(dau * 0.1 * w, 0.4) }));
    // Deudas y hábito (v34).
    {
      const act = (event, a, n, o) => n > 0 && push('analytics_actions_daily', Object.assign({ day, event, a, b: null, span: null, n, installs: Math.max(1, Math.round(n * 0.7)), qty: null, secs: null, hits: 0 }, o));
      const debts = jit(dau * 0.12, 0.3);
      act('debt_action', 'created', debts, { b: 'owed_to_me', qty: Math.round(debts * 1.6) });
      act('debt_action', 'reminded', jit(debts * 0.5, 0.4), { b: 'owed_to_me' });
      [['0', 0.12], ['1', 0.14], ['2-3', 0.16], ['4-7', 0.12], ['8-14', 0.07], ['15-30', 0.04], ['31+', 0.02]].forEach(([span, w]) => { const n = jit(debts * w, 0.6); act('debt_action', 'paid', n, { b: 'owed_to_me', span, hits: Math.round(n * 0.85) }); });
      act('debt_action', 'claimed', jit(debts * 0.3, 0.4), { b: 'i_owe', span: '1' });
      act('debt_action', 'confirmed', jit(debts * 0.25, 0.4), { b: 'owed_to_me', span: '1' });
      act('debt_action', 'forgiven', ri(0, 1), { b: 'owed_to_me', span: '15-30' });
      const pr = jit(dau * 0.08, 0.3); act('debt_prompt', 'shown', pr); act('debt_prompt', 'paid', Math.round(pr * 0.35)); act('debt_prompt', 'later', Math.round(pr * 0.5));
      const ms = jit(dau * 0.22, 0.2), me = Math.round(ms * 0.92);
      act('mission_started', null, ms, { qty: ms * 9 });
      act('mission_ended', 'batch', me, { qty: me * 7, secs: me * 48, hits: Math.round(me * 0.62) });
      act('habit_snapshot', 'true', dau, { installs: dau, qty: dau * ri(4, 6), hits: Math.round(dau * 0.58) });
      act('streak_lost', null, ri(0, 5), { qty: ri(3, 20) });
      act('goal_created', 'saver', ri(0, 2)); act('goal_created', 'custom', ri(0, 1));
      act('goal_setup_abandoned', ['income', 'save', 'fixed', 'review'][ri(0, 3)], ri(0, 2));
      if (day.endsWith('-01')) [['oro', 4, 1], ['plata', 5, 1], ['bronce', 3, 1], ['none', 7, 0]].forEach(([m, n, h]) => act('goal_month_closed', m, n, { hits: h * n }));
      [['outside', 380], ['inside', 210], ['snow', 90], ['underwater', 60]].forEach(([p, s]) => { const n = jit(dau * 0.07, 0.4); act('tito_place', p, n, { secs: n * s }); });
      act('league_move', 'down', ri(0, 4), { qty: 4 }); act('league_move', 'up', ri(0, 4), { qty: 4 });
      act('pro_purchase_result', ['cancelled', 'cancelled', 'pending', 'failed', 'restored'][ri(0, 4)], ri(0, 1));
      act('directory_backfilled', null, ri(0, 3), { qty: ri(4, 30) });
      [['directory', 'true', 0.02], ['directory', 'false', 0.03], ['keyword', 'false', 0.03], ['rule', 'true', 0.01]].forEach(([e, b, w]) => { const n = jit(dau * w, 0.6); act('classification_corrected', e, n, { b, qty: n }); });
      act('movement_unclassified', 'directory', ri(0, 1), { b: 'true', qty: 1 });
      [['classified', 9], ['close', 4], ['goal', 2], ['cash', 1.4], ['detail', 1], ['payment', 0.8]].forEach(([source, w]) => push('analytics_points_daily', { day, source, points: jit(dau * w, 0.2), installs: Math.round(dau * 0.4) }));
    }
    push('analytics_notifications_daily', { day, type: 'imported', sent: jit(dau * 0.8, 0.1), opened: jit(dau * 0.18, 0.2) });
    [['payment_reminder', 0.04], ['debt_reminder', 0.02], ['recurring', 0.03], ['budget', 0.02], ['category_limit', 0.015]].forEach(([type, w]) => push('analytics_notifications_daily', { day, type, sent: 0, opened: jit(dau * w, 0.4) }));
    [['history', 0.06], ['ai', 0.04], ['themes', 0.03], ['cloud', 0.02], ['alerts', 0.015], ['sync', 0.015], ['profile', 0.01], ['general', 0.02]].forEach(([feature, w]) => { const s = jit(dau * w, 0.4); push('analytics_paywall_daily', { day, feature, shown: s, installs_shown: s, trials: Math.round(s * (feature === 'history' ? 0.16 : feature === 'ai' ? 0.12 : 0.06) + (r() < 0.15 ? 1 : 0)) }); });
    [['history', 0.55], ['themes', 0.5], ['cloud', 0.45], ['ai', 0.2], ['alerts', 0.12], ['profile', 0.08]].forEach(([feature, w]) => push('analytics_pro_feature_usage_daily', { day, feature, installs: jit(pro * w, 0.2) }));
    const v = ver(i);
    push('analytics_launch_perf_daily', { day, app_version: v, launches: Math.round(dau * 1.3), p50_ms: jit(v === '1.5.0' ? 540 : 640, 0.06), p90_ms: jit(v === '1.5.0' ? 1250 : 1480, 0.08) });
    push('analytics_screen_perf_daily', { day, screen: 'dashboard_catalog', samples: Math.round(dau * 1.3), p50_ms: jit(180, 0.1), p90_ms: jit(430, 0.12) });
    push('analytics_stability_daily', { day, app_version: v, crashes: r() < 0.25 ? ri(1, 2) : 0, hangs_metrickit: r() < 0.3 ? 1 : 0, main_hangs: ri(0, 4), installs_affected: ri(0, 4) });
    push('analytics_metrickit_daily', { day, app_version: v, reports: Math.round(dau * 0.5), avg_launch_ms: jit(v === '1.5.0' ? 480 : 560, 0.05), avg_resume_ms: jit(120, 0.1), avg_hang_ms: jit(300, 0.2), avg_peak_memory_mb: jit(185, 0.05), fg_abnormal_exits: ri(0, 2) });
    [['sync_list', 'transient', 0.05], ['sync_list', 'failed', 0.015], ['sync_fetch', 'message_download', 0.03], ['payment_reminder', 'send_failed', 0.008]].forEach(([domain, code, w]) => { const e = jit(dau * w, 0.5); if (e) push('analytics_errors_daily', { day, domain, code, errors: e, installs: Math.max(1, Math.round(e * 0.7)) }); });
    [['ok', 0.3], ['cancelled', 0.025], ['not_recognized', 0.02], ['lockout', 0.002]].forEach(([result, w]) => { const a = jit(dau * w, 0.3); if (a) push('analytics_unlock_daily', { day, result, attempts: a, installs: Math.max(1, Math.round(a * 0.6)) }); });
    // v21: comercio, categoría, motor, parte automática, parte corregida, peso.
    [['RAPPI', 'delivery', 'rule', 0.92, 0.03, 3], ['WONG', 'supermercado', 'rule', 0.85, 0.02, 2.5], ['PLAZA VEA', 'supermercado', 'keyword', 0.7, 0.06, 2.2], ['TAMBO', 'comida', 'keyword', 0.6, 0.12, 2.4], ['UBER', 'transporte', 'rule', 0.9, 0.03, 2], ['NETFLIX', 'suscripciones', 'keyword', 0.96, 0.01, 0.5], ['SPOTIFY', 'suscripciones', 'keyword', 0.95, 0.01, 0.5], ['yape_persona', 'transferencias', null, 0, 0, 3.5], ['plin_persona', 'transferencias', null, 0, 0, 1.2], ['STARBUCKS', 'cafe', 'keyword', 0.5, 0.18, 1.1], ['INKAFARMA', 'salud', null, 0.15, 0.05, 0.9], ['PRIMAX', 'transporte', 'keyword', 0.55, 0.22, 1.3], ['MASS', 'supermercado', null, 0.1, 0.05, 1.4], ['CINEPLANET', 'ocio', 'keyword', 0.4, 0.1, 0.6]].forEach(([merchant, cat, engine, pa, pc, w]) => {
      const n = jit(dau * 0.025 * w, 0.4);
      const au = engine ? Math.round(n * pa) : 0, ar = n - au;
      const row = (source, eng, from, to, m) => { if (m > 0) push('analytics_merchant_daily', { day, merchant, source, engine: eng, from_category: from, to_category: to, movements: m, installs: Math.max(1, Math.round(m * 0.7)) }); };
      row('auto', engine, 'sin_clasificar', cat, au);
      row('arrived', null, 'sin_clasificar', null, ar);
      row('manual', null, 'sin_clasificar', merchant.endsWith('persona') ? (r() < 0.6 ? 'familia' : 'varios') : cat, Math.round(ar * 0.6));
      row('reclassified', engine, cat, cat === 'comida' ? 'cafe' : cat === 'transporte' ? 'auto' : 'varios', Math.round(au * pc + (engine && r() < 0.08 ? 1 : 0)));
      row('reclassified', null, cat, 'varios', r() < 0.03 ? 1 : 0);
    });
    [['single', 0.25, 1], ['burst', 0.08, 7], ['bulk', 0.04, 10]].forEach(([mode, w, per]) => {
      const s = jit(dau * w, 0.3); if (!s) return;
      const it = s * per, cl = Math.round(it * (mode === 'burst' ? 0.72 : 0.92));
      push('analytics_classify_sheet_daily', { day, mode, sheets: s, installs: Math.max(1, Math.round(s * 0.7)), items: it, classified: cl, tagged: Math.round(it * 0.07), skipped: mode === 'burst' ? it - cl : null, completed: Math.round(s * (mode === 'burst' ? 0.55 : 0.9)), bulk_with_earlier: mode === 'bulk' ? Math.round(s * 0.4) : 0, bulk_with_rule: mode === 'bulk' ? Math.round(s * 0.6) : 0 });
    });
    const qc = jit(dau * 0.9, 0.2), qu = jit(qc * 0.04, 0.6);
    push('analytics_classification_undo_daily', { day, undos: Math.round(qu * 0.7), movements_undone: qu, movements_classified: qc, pct_undone: pct(qu, qc) });
    if (r() < 0.2) push('analytics_rules_backfill_daily', { day, runs: ri(1, 3), movements: ri(5, 60) });
  }
  const da = D.analytics_daily_active;
  for (let w = 12; w >= 0; w--) {
    const wk = monday(addD(today, -7 * w));
    const xs = da.filter((x) => monday(x.day) === wk);
    const avg = xs.length ? sum(xs, 'active_installs') / xs.length : 0;
    push('analytics_weekly_active', { week: wk, active_installs: Math.round(avg * 2.3), active_pro: Math.round(avg * 2.3 * 0.2) });
  }
  for (let m = 3; m >= 0; m--) {
    const d = new Date(today + 'T00:00:00Z'); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - m);
    const month = d.toISOString().slice(0, 10);
    const xs = da.filter((x) => x.day.slice(0, 7) === month.slice(0, 7));
    const avg = xs.length ? sum(xs, 'active_installs') / xs.length : 60;
    push('analytics_monthly_active', { month, active_installs: Math.round(avg * 3.6), active_pro: Math.round(avg * 3.6 * 0.2) });
  }
  const STEPS = [['slide_1', 1, 1], ['slide_2', 2, 0.92], ['slide_3', 3, 0.87], ['login', 4, 0.78], ['connect_tapped', 5, 0.66], ['connected', 6, 0.58], ['restore_offered', 7, 0.12], ['history', 8, 0.52], ['reading', 9, 0.5], ['no_account', 10, 0.09], ['finished', 11, 0.61]];
  for (let w = 15; w >= 0; w--) {
    const cw = monday(addD(today, -7 * w));
    const n = ri(25, 60);
    STEPS.forEach(([step, step_order, f]) => push('analytics_onboarding_funnel', { cohort_week: cw, step, step_order, installs: Math.round(n * f * (0.95 + r() * 0.1)) }));
    const age = (new Date(today) - new Date(cw)) / 864e5;
    push('analytics_retention_cohorts', { cohort_week: cw, installs: Math.round(n * 0.9), d1_pct: age >= 7 ? Math.round((40 + r() * 10) * 10) / 10 : null, d7_pct: age >= 19 ? Math.round((24 + r() * 8) * 10) / 10 : null, d30_pct: age >= 65 ? Math.round((14 + r() * 6) * 10) / 10 : null });
  }
  for (let h = 0; h < 24; h++) push('analytics_open_hours_30d', { hour: h, opens: Math.round(20 + 260 * Math.exp(-((h - 8.5) ** 2) / 3) + 200 * Math.exp(-((h - 13) ** 2) / 2) + 330 * Math.exp(-((h - 21) ** 2) / 4) + r() * 30) });
  [[0, 210], [1, 64], [2, 31], [3, 22], [4, 9], [5, 6], [6, 11], [8, 3], [12, 7]].forEach(([m, n]) => push('analytics_max_months_back_30d', { max_months_back: m, installs: n }));
  [['Días', 340, 120], ['Semanas', 510, 160], ['Meses', 280, 110]].forEach(([mode, c, i]) => push('analytics_chart_modes_30d', { mode, choices: c, installs: i }));
  [['pending_inbox', 78, 0.2], ['category_detail', 61, 1.5], ['analysis', 52, 2], ['hide_amounts', 34, 3], ['dictation', 29, 4], ['friends', 24, 6], ['bulk_classify', 21, 5], ['receivables', 17, 9], ['split', 12, 11], ['assistant', 11, 8], ['recurring', 10, 14], ['app_lock', 9, 7], ['export', 4, 21], ['siri', 3, 18]].forEach(([feature, p, d]) => push('analytics_feature_discovery', { feature, installs: Math.round(p * 6.2), pct_of_installs: p, median_days_to_discover: d }));
  [['first_movement', 82.4, 0.3], ['first_email_movement', 61.2, 1.2], ['first_classification', 54.8, 4.1], ['first_rule', 31.5, 26], ['first_friend', 13.9, 72]].forEach(([milestone, p, h]) => push('analytics_activation_milestones', { milestone, installs: Math.round(p * 5), pct_of_new_installs: p, median_hours: h }));
  [['rule', 4120, 61], ['directory', 3960, 118], ['keyword', 1980, 214], ['context', 390, 9], ['voice', 210, 19], ['recurring', 96, 2]].forEach(([engine, c, k]) => push('analytics_auto_accuracy_30d', { engine, classified: c, corrected: k, pct_accuracy: Math.round(1000 * (1 - k / c)) / 10 }));
  [['rule', 1420, 980, 160], ['root', 860, 470, 190], ['catalog', 1210, 540, 330]].forEach(([kind, s, a, d]) => push('analytics_suggestions_30d', { kind, shown: s, accepted: a, dismissed: d, pct_accepted: Math.round(1000 * a / (a + d)) / 10 }));
  [['history', 118, 19], ['ai', 82, 10], ['themes', 61, 4], ['cloud', 44, 3], ['alerts', 30, 2], ['sync', 29, 2], ['profile', 18, 1], ['general', 40, 2]].forEach(([feature, s, t]) => push('analytics_paywall_30d', { feature, installs_shown: s, installs_trial: t, pct_conversion: Math.round(1000 * t / s) / 10 }));
  push('analytics_pro_engagement_30d', { pro_installs: 41, using_pro_features: 33, not_using_pro_features: 8, avg_features: 1.85 });
  [['lavender', 22, 14], ['mint', 17, 11], ['sky', 13, 9], ['peach', 9, 6], ['rose', 8, 6], ['charcoal', 6, 5]].forEach(([theme, c, i]) => push('analytics_themes_30d', { theme, changes: c, installs: i }));
  push('analytics_adoption_latest', { installs: 412, pct_gmail: 81.3, pct_outlook: 7.8, pct_pro: 10.2, pct_app_lock: 24.5, pct_notifications: 68.9, pct_widgets: 19.4, pct_budget: 27.2, pct_with_friends: 22.1, pct_with_rules: 58.6, avg_rules: 6.4 });
  [['1.5.0', 'appstore', 238], ['1.5.0', 'testflight', 14], ['1.4.1', 'appstore', 96], ['1.4.0', 'appstore', 21], ['1.5.1', 'testflight', 6]].forEach(([app_version, channel, installs]) => push('analytics_versions_7d', { app_version, channel, installs }));
  Object.assign(D, merchant30(D.analytics_merchant_daily, addD(today, -29)));
  [['movements.month', 420, 160, 1.8, 35, 0, null], ['movements.classify', 380, 150, null, 0, 120, null], ['movements.penguin', 140, 80, null, 0, 0, 62.5], ['movements.accounts', 110, 70, null, 0, 0, null], ['movements.earlier', 90, 50, null, 0, 0, null]].forEach(([control, taps, installs, avg_months_back, all_months, bursts, avg_pct_classified]) => push('analytics_movements_controls_30d', { control, taps, installs, avg_months_back, all_months, bursts, avg_pct_classified }));
  [['detected', 'monthly', 140, 22, 84, 9], ['detected', 'yearly', 18, 4, 79, 0], ['detected', 'weekly', 6, 5, 71, 0], ['suggested', 'monthly', 40, 38, 58, 6], ['suggested', 'weekly', 5, 9, 52, 0]].forEach(([level, cadence, confirmed, rejected, avg_score, as_installments]) => push('analytics_subscription_detection_30d', { level, cadence, confirmed, rejected, pct_confirmed: pct(confirmed, confirmed + rejected), avg_score, as_installments }));
  [['NETFLIX', 'suscripciones', 48, 2, 93], ['SPOTIFY', 'suscripciones', 41, 3, 91], ['SMART FIT', 'deporte', 22, 4, 82], ['MOVISTAR', 'servicios', 19, 6, 77], ['CLARO', 'servicios', 12, 5, 74], ['RAPPI', 'delivery', 3, 21, 48], ['UBER', 'transporte', 1, 14, 44], ['APPLE.COM/BILL', 'suscripciones', 27, 1, 88]].forEach(([merchant, category, confirmed, rejected, avg_score]) => push('analytics_subscription_merchants_30d', { merchant, category, confirmed, rejected, avg_score }));
  // v22: 14 testers de TestFlight que empezaron hace 6 a 18 días y 30 instalaciones de App Store.
  const DEV = ['iPhone15,2', 'iPhone14,5', 'iPhone16,1', 'iPhone13,2', 'iPhone17,3', 'iPhone14,7', 'iPhone12,1'];
  const NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elena', 'Fabio', 'Gaby', 'Hugo', 'Inés', 'Jorge', 'Kari', 'Luis', 'Mía', 'Nico'];
  const PERS = ['Controlador', 'Despistado', 'Ahorrador'];
  const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(r() * 16)]).join('');
  const pick = (xs) => xs[Math.floor(r() * xs.length)];
  for (let k = 0; k < 44; k++) {
    const tester = k < NAMES.length;
    const id = hex(8) + '-' + hex(4) + '-4' + hex(3) + '-a' + hex(3) + '-' + hex(12);
    const first = tester ? addD(today, -(6 + Math.round(k * 0.9))) : addD(today, -ri(1, 85));
    const eng = tester ? 0.45 + r() * 0.5 : 0.15 + r() * 0.6;
    const conn = r() < (tester ? 0.86 : 0.7);
    const channel = tester ? 'testflight' : 'appstore';
    let last = first;
    for (let d = first, n = 1; d <= today; d = addD(d, 1), n++) {
      if (n > 1 && r() > eng * (n <= 7 ? 0.95 : n <= 14 ? 0.75 : 0.55)) continue;
      last = d;
      const sessions = ri(1, 3), email = conn ? ri(0, 4) : 0, card = Math.round(email * 0.8), cardAuto = Math.round(card * (0.55 + r() * 0.35));
      push('analytics_install_daily', { install_id: id, day: d, channel, app_version: '1.5.0', events: sessions * 20, sessions, opens: sessions + ri(0, 2), action_sessions: Math.max(0, sessions - (r() < 0.4 ? 1 : 0)), value_actions: r() < eng ? ri(1, 6) : 0, movements_created: ri(0, 1), classified: ri(0, 4), rules: r() < 0.1 ? 1 : 0, email_movements: email, card_movements: card, card_auto: cardAuto, card_corrected: cardAuto && r() < 0.25 ? 1 : 0, connected: n === 1 && conn ? 1 : 0, onboarding_finished: n === 1 && (conn || r() < 0.5) ? 1 : 0, goals_created: 0, goals_views: r() < 0.12 ? 1 : 0, invites: r() < 0.03 ? 1 : 0, assistant: r() < 0.05 ? 1 : 0, crashes: r() < 0.01 ? 1 : 0, errors: r() < 0.05 ? 1 : 0, minutes: Math.round((2 + r() * 8) * sessions * 10) / 10 });
    }
    push('analytics_install_profile', { install_id: id, first_day: first, last_day: last, first_version: '1.5.0', last_version: '1.5.0', channel, device: pick(DEV), os: 'iOS 18.6', preexisting: false, onboarding_step_order: conn ? 11 : 5, onboarding_last_step: conn ? 'finished' : 'connect_tapped' });
    // v30: el equipo (Admin), algunos en «Otros» y el resto sin clasificar.
    if (!tester) {
      const ref = REFS0[(k - NAMES.length) % 4];
      if (k < NAMES.length + 4) push('analytics_testers', { install_id: id, alias: 'Equipo · ' + ref.label, is_tester: false, grupo: 'admin', recommended_by: ref.id });
      else if (k < NAMES.length + 8) push('analytics_testers', { install_id: id, alias: '', is_tester: false, grupo: 'otros', recommended_by: k % 2 ? 'otro' : null });
      continue;
    }
    // Responde la encuesta final quien ya pasó su día 14.
    const done = first <= addD(today, -13) && r() < 0.9, before = ri(30, 90);
    push('analytics_testers', { install_id: id, alias: NAMES[k], is_tester: true, grupo: k < 9 ? 'tester1' : 'tester2', recommended_by: REFS0[k % 4].id, test_start: first, age: ri(19, 48), gender: r() < 0.5 ? 'f' : 'm', iphone: null, persona: PERS[k % 3], notes: null, s_min_before: before, s_min_after: done ? Math.round(before * (0.25 + r() * 0.6)) : null, s_matches: done ? r() < 0.88 : null, s_tool_before: pick(['Excel', 'Cuaderno', 'App del banco', 'Nada']), s_tool_after: done ? pick(['AlTanto', 'AlTanto', 'AlTanto y Excel', 'Excel']) : null, s_replaced: done ? r() < 0.7 : null, s_pay: done ? pick(['si', 'tal_vez', 'no', 'no']) : null, s_pay_amount: done ? pick([0, 5, 10, 15]) : null, s_fatal: done ? pick(['muy', 'algo', 'algo', 'nada']) : null, s_recommended: done ? r() < 0.45 : null });
  }
  // v23: comercios por persona (sale de los consumos con tarjeta de cada día) y
  // el correo de entrada de la mayoría de los testers. Va al final para no
  // cambiar el resto de los datos de ejemplo.
  const MCAT = [
    // [cadena, nombres del banco, categoría, motor (null = llega sin categoría), cuánto se corrige, a dónde la mueven, peso]
    ['UBER', ['UBER *TRIP', 'UBER RIDES', 'PAG*UBER'], 'Transporte', 'rule', 0.02, 'Viajes', 5],
    ['DIDI', ['PAG*DIDI DRIVE', 'PYU*DIDI', 'DIDI FOOD'], 'Transporte', 'rule', 0.18, 'Comida', 4],
    ['MASS', ['748 MASS ORDONEZ1 SB', '512 MASS SURCO'], 'Supermercado', 'directory', 0.04, 'Casa', 3],
    ['TAMBO', ['TAMBO PRINCIPAL', 'TAMBO SAN-JUAN', 'TAMBO LARCO'], 'Comida', 'keyword', 0.32, 'Supermercado', 3],
    ['PLAZA VEA', ['037 PVEA JOCKEY', '048 PVEA HIGUERETA', '198 PVEA CHORRILLOS'], 'Supermercado', 'keyword', 0.03, 'Casa', 2],
    ['APPLE', ['APPLE.COM/BILL', 'APPLE: ICLOUD+'], 'Suscripciones', 'directory', 0.02, 'Servicios', 1.5],
    ['PRIMAX', ['PRIMAX JAVIER PRADO', 'PRIMAX AREQUIPA'], 'Transporte', 'keyword', 0.26, 'Auto', 1.5],
    ['STARBUCKS', ['STARBUCKS LARCOMAR', 'STARBUCKS BENAVIDES'], 'Comida', 'keyword', 0.2, 'Café', 1.2],
    ['RAPPI', ['RAPPI SAC', 'RAPPI PRIME'], 'Comida', 'rule', 0.04, 'Delivery', 1.5],
    ['MOVISTAR', ['MOVISTAR MOVIL', 'MOVISTAR FIJO'], 'Servicios', 'directory', 0.12, 'personalizada', 1],
    ['PEDIDOSYA', ['DLC*PEDIDOSYA FOOD', 'PEDIDOSYA MARKET'], 'Comida', null, 0, null, 2],
    ['PROBOCA', ['OPENPAY*PROBOCA', 'PROBOCA CHORRILLOS'], 'Comida', null, 0, null, 1.2],
    ['INKAFARMA', ['INKAFARMA 0231', 'INKAFARMA LA MOLINA'], 'Salud', null, 0, null, 1],
    ['VENDOMATICA', ['VENDOMATICA', 'VENDOMATICA SAC'], 'Comida', null, 0, null, 1.2],
    ['SODIMAC', ['SODIMAC SURCO'], 'Casa', null, 0, null, 0.6],
  ];
  const MW = MCAT.reduce((a, x) => a + x[6], 0);
  const pickM = () => { let t = r() * MW; for (const x of MCAT) { t -= x[6]; if (t <= 0) return x; } return MCAT[0]; };
  const mrow = (o) => push('analytics_merchant_person_daily', Object.assign({ engine: null, from_category: 'sin_clasificar', movements: 1, rules: 0 }, o));
  (D.analytics_install_daily || []).forEach((x) => {
    for (let j = 0; j < num(x.card_movements); j++) {
      const [chain, names, cat, eng, wrong, to] = pickM();
      const merchant = pick(names), base = { install_id: x.install_id, day: x.day, merchant, chain };
      if (eng && r() < 0.85) {
        mrow(Object.assign({ source: 'auto', engine: eng, to_category: cat }, base));
        if (r() < wrong) mrow(Object.assign({ source: 'reclassified', engine: eng, from_category: cat, to_category: to, day: r() < 0.7 ? x.day : addD(x.day, 1) }, base));
      } else {
        mrow(Object.assign({ source: 'arrived', to_category: 'sin_clasificar' }, base));
        if (r() < 0.6) mrow(Object.assign({ source: 'manual', to_category: r() < 0.8 ? cat : 'personalizada', rules: r() < 0.08 ? 1 : 0 }, base));
      }
    }
  });
  const alias = new Map((D.analytics_testers || []).filter((t) => t.is_tester).map((t) => [t.install_id, t.alias]));
  (D.analytics_install_profile || []).forEach((x) => { const a = alias.get(x.install_id); if (a && r() < 0.75) x.login_email = a.toLowerCase().replace('é', 'e').replace('í', 'i').replace('ó', 'o') + '.tester@gmail.com'; });
  // v25: versiones y hitos de ejemplo, fijos (sin el azar) para no mover el resto.
  [['1.4.0', 'testflight', -40, 6], ['1.4.1', 'testflight', -26, 9], ['1.5.0', 'testflight', -12, 14], ['1.5.0', 'appstore', -9, 30]].forEach(([version, channel, d, installs]) => push('analytics_app_releases', { version, channel, first_day: addD(today, d), last_day: today, installs }));
  [[-20, null, 'decision', 'Definimos las hipótesis H0 a H10', 'En Miro, con metas y cómo medir cada una.'],
    [-19, null, 'campaign', 'Invitación a testers por WhatsApp', '30 invitados, 14 aceptaron.'],
    [-11, null, 'tester_talk', 'Llamada con 5 de Testers 1', 'Piden ver los gastos por tarjeta y les cuesta encontrar Metas.'],
    [-8, null, 'product_change', 'Directorio de comercios más grande', '+120 comercios de Lima en el directorio.'],
    [-3, null, 'incident', 'Gmail dejó de leer BBVA por 6 horas', 'BBVA cambió el formato del correo; arreglado en el lector.'],
    [3, 7, 'interview', 'Entrevistas finales de Testers 1', 'H4 (pago) y H7 (recomendación).'],
    [6, null, 'cohort_start', 'Empieza Testers 2', '20 testers nuevos, más Despistados.']].forEach(([d, e, kind, title, notes], i) => push('analytics_milestones', { id: 'demo-' + i, day: addD(today, d), end_day: e == null ? null : addD(today, e), kind, title, notes, cohort: kind === 'cohort_start' ? 'Testers 2' : null, version: null, link: null, created_by: 'equipo@altanto.pe' }));
  // Cada grupo empieza con su primer tester; Testers 3 todavía no tiene fecha.
  D.analytics_groups = GROUPS0.map((g) => ({ ...g, starts_on: (D.analytics_testers || []).filter((t) => g.is_test && t.grupo === g.id).map((t) => t.test_start).sort()[0] || null }));
  D.analytics_referrers = REFS0.slice();
  // Estado de los datos y espacio (v27), con la forma de analytics_system().
  const MBb = 1024 * 1024;
  D._system = {
    schedule_min: 5, checked_at: new Date(Date.now() - 2 * 60000).toISOString(), refreshed_at: new Date(Date.now() - 4 * 60000).toISOString(), data_until: new Date(Date.now() - 6 * 60000).toISOString(),
    last_events: 18, last_info: { status: 'ok', events: 18, from_day: today, incremental: 92, full: 0, ms: 410 },
    db_bytes: 41 * MBb, db_limit_bytes: 500 * MBb, events_bytes: 22 * MBb, cache_bytes: 6 * MBb, events_total: 49700, events_per_day: 940, bytes_per_event: 442,
    growth_per_day: 0.53 * MBb, growth_measured: false, days_to_full: 866, cron_failed_24h: 0,
    history: Array.from({ length: 30 }, (_, i) => ({ day: addD(today, i - 29), db_bytes: Math.round((25.5 + i * 0.53) * MBb), events: 30000 + i * 940 })),
    cron_last: { at: new Date(Date.now() - 2 * 60000).toISOString(), status: 'succeeded' },
  };
  [['appearance', 'Oscuro', 58], ['appearance', 'Claro', 41], ['appearance', 'Automático', 22], ['typeface', 'Outfit', 96], ['typeface', 'Sistema', 14], ['typeface', 'Nunito', 11], ['tito_clothes', '0', 70], ['tito_clothes', '1', 21], ['tito_clothes', '3', 30]].forEach(([attribute, value, installs]) => push('analytics_look_latest', { attribute, value, installs }));
  // Detalle de la sección Sistema (v28), con la forma de analytics_system_detail().
  const hNow = Date.now();
  D._system.detail = {
    hourly: Array.from({ length: 48 }, (_, i) => { const k = limaHour(hNow - (47 - i) * 3600e3); const h = +k.slice(11, 13); const n = h >= 1 && h < 7 ? 0 : Math.round((h >= 19 ? 70 : 35) * (0.5 + r())); return { h: k, events: n, installs: n ? Math.max(1, Math.round(n / 9)) : 0 }; }),
    daily: Array.from({ length: 30 }, (_, i) => ({ day: addD(today, i - 29), events: Math.round(940 * (0.7 + r() * 0.6)), installs: Math.round(9 * (0.7 + r() * 0.6)) })),
    latency: { p50_min: 42, p90_min: 610, pct_over_1h: 38 },
    last_event_at: new Date(hNow - 6 * 60000).toISOString(), today_events: 512, today_installs: 8,
    cron_24h: { runs: 288, failed: 0, avg_ms: 35 },
    refresh_log: Array.from({ length: 12 }, (_, i) => ({ at: new Date(hNow - (i * 25 + 3) * 60000).toISOString(), origin: i % 4 === 1 ? 'panel' : 'auto', status: 'ok', events: Math.round(5 + r() * 40), from_day: today, incremental: 92, full_views: i % 3 === 0 ? 68 : 0, ms: Math.round(i % 3 === 0 ? 2400 + r() * 600 : 300 + r() * 400) })),
    alerts: { key: true, enabled: true, from: 'AlTanto Analytics <onboarding@resend.dev>', recipients: ['equipo@altanto.pe'], to_admins: false,
      thresholds: { stale_minutes: 30, ingest_hours: 18, space_pct: 80, reminder_hours: 24 }, cron_last: { at: new Date(hNow - 4 * 60000).toISOString(), status: 'succeeded' },
      alerts: [{ code: 'ingest', title: 'No llegan eventos de la app', detail: 'El último evento llegó hace 18 h 10 min.', opened_at: new Date(hNow - 3 * 864e5).toISOString(), closed_at: new Date(hNow - 3 * 864e5 + 2.5 * 3600e3).toISOString(), last_sent_at: new Date(hNow - 3 * 864e5).toISOString(), sent_count: 1 }],
      sends: [{ at: new Date(hNow - 3 * 864e5 + 2.5 * 3600e3).toISOString(), kind: 'resolved', recipient: 'equipo@altanto.pe', status: 200 }, { at: new Date(hNow - 3 * 864e5).toISOString(), kind: 'open', recipient: 'equipo@altanto.pe', status: 200 }] },
    loads: Array.from({ length: 40 }, (_, i) => { const at = new Date(hNow - i * 17 * 3600e3 * r()); const local = r() < 0.6; const data = Math.round(700 + r() * 900); return { at: at.toISOString(), source: 'cache', aud: 'all', first_ms: local ? Math.round(40 + r() * 40) : data, data_ms: data, total_ms: data + Math.round(200 + r() * 300), kb: 1780, refresh: r() < 0.5 ? 'ok' : 'fresh' }; }),
  };
  return D;
}

// Sólo para el ejemplo: arma las vistas de 30 días de comercios desde la diaria,
// con las mismas cuentas que hace v21 en SQL.
function merchant30(daily, start) {
  const md = inR(daily, start);
  const rk = new Map(), rc = new Map(), au = new Map(), ar = new Map(), ch = new Map();
  const add = (m, k, o, f) => { const x = m.get(k) || m.set(k, o).get(k); f(x); };
  md.forEach((x) => {
    const v = num(x.movements);
    add(rk, x.merchant, { merchant: x.merchant, arrived: 0, auto: 0, arrived_unclassified: 0, manual_from_pending: 0, reclassified: 0, corrected_auto: 0 }, (m) => {
      if (x.source === 'auto') { m.auto += v; m.arrived += v; }
      if (x.source === 'arrived') { m.arrived_unclassified += v; m.arrived += v; }
      if (x.source === 'manual') m.manual_from_pending += v;
      if (x.source === 'reclassified') { m.reclassified += v; if (x.engine) m.corrected_auto += v; }
    });
    if (x.source === 'reclassified') add(rc, [x.merchant, x.from_category, x.to_category, x.engine || 'usuario'].join('|'), { merchant: x.merchant, from_category: x.from_category, to_category: x.to_category, replaced: x.engine || 'usuario', movements: 0, days: new Set() }, (m) => { m.movements += v; m.days.add(x.day); });
    if (x.source === 'auto') add(au, [x.merchant, x.engine, x.to_category].join('|'), { merchant: x.merchant, engine: x.engine, category: x.to_category, movements: 0 }, (m) => { m.movements += v; });
    if (x.source === 'arrived') ar.set(x.merchant, (ar.get(x.merchant) || 0) + v);
    if (x.source === 'manual') add(ch, x.merchant, new Map(), (m) => m.set(x.to_category, (m.get(x.to_category) || 0) + v));
  });
  return {
    analytics_merchant_ranking_30d: [...rk.values()].map((m) => Object.assign(m, { pct_auto: pct(m.auto, m.arrived), pct_auto_kept: m.auto ? Math.round(1000 * (1 - m.corrected_auto / m.auto)) / 10 : null })),
    analytics_merchant_reclassified_30d: [...rc.values()].map((m) => Object.assign(m, { days: m.days.size })),
    analytics_merchant_auto_30d: [...au.values()],
    analytics_merchant_unclassified_30d: [...ar.entries()].map(([merchant, arrived]) => {
      const top = [...(ch.get(merchant) || new Map()).entries()].sort((a, b) => b[1] - a[1]);
      return { merchant, arrived, classified_by_hand: top.reduce((a, x) => a + x[1], 0), top_category: top[0] ? top[0][0] : null, top_category_movements: top[0] ? top[0][1] : null };
    }),
  };
}

const DAILY = ['analytics_daily_active', 'analytics_new_installs_daily', 'analytics_open_sources_daily', 'analytics_notifications_daily', 'analytics_screens_daily', 'analytics_taps_daily', 'analytics_navigation_daily', 'analytics_feature_usage_daily', 'analytics_parser_health_daily', 'analytics_sync_runs_daily', 'analytics_email_latency_daily', 'analytics_accounts_daily', 'analytics_classification_daily', 'analytics_auto_vs_manual_daily', 'analytics_pending_backlog_daily', 'analytics_movements_created_daily', 'analytics_rules_daily', 'analytics_paywall_daily', 'analytics_pro_feature_usage_daily', 'analytics_launch_perf_daily', 'analytics_screen_perf_daily', 'analytics_stability_daily', 'analytics_metrickit_daily', 'analytics_errors_daily', 'analytics_unlock_daily', 'analytics_merchant_daily', 'analytics_classify_sheet_daily', 'analytics_classification_undo_daily', 'analytics_rules_backfill_daily', 'analytics_parser_types_daily', 'analytics_actions_daily', 'analytics_points_daily'];
const FLAT = ['analytics_open_hours_30d', 'analytics_max_months_back_30d', 'analytics_chart_modes_30d', 'analytics_feature_discovery', 'analytics_activation_milestones', 'analytics_auto_accuracy_30d', 'analytics_suggestions_30d', 'analytics_paywall_30d', 'analytics_pro_engagement_30d', 'analytics_themes_30d', 'analytics_adoption_latest', 'analytics_versions_7d', 'analytics_merchant_ranking_30d', 'analytics_merchant_reclassified_30d', 'analytics_merchant_auto_30d', 'analytics_merchant_unclassified_30d', 'analytics_movements_controls_30d', 'analytics_subscription_detection_30d', 'analytics_subscription_merchants_30d', 'analytics_look_latest'];
// Las que agrega agrupay_analytics_v21_merchants.sql, para avisar si falta correrlo.
const V21 = ['analytics_merchant_daily', 'analytics_classify_sheet_daily', 'analytics_classification_undo_daily', 'analytics_rules_backfill_daily', 'analytics_merchant_ranking_30d', 'analytics_merchant_reclassified_30d', 'analytics_merchant_auto_30d', 'analytics_merchant_unclassified_30d', 'analytics_movements_controls_30d', 'analytics_subscription_detection_30d', 'analytics_subscription_merchants_30d'];

// Las de sql/altanto_analytics_v22_testers.sql (en este repo). Se piden sin audiencia:
// el panel separa testers del resto con analytics_testers.
const V22 = ['analytics_install_daily', 'analytics_install_profile', 'analytics_testers'];
// La que agrega sql/altanto_analytics_v23_comercios.sql (Monitoreo de comercios).
const V23 = ['analytics_merchant_person_daily'];
// Las que agrega sql/altanto_analytics_v25_bitacora.sql (Bitácora).
const V25 = ['analytics_milestones', 'analytics_app_releases'];
// Las listas de grupos y recomendadores de sql/altanto_analytics_v30_grupos.sql.
const V30 = ['analytics_groups', 'analytics_referrers'];
// Las que agrega sql/altanto_analytics_v34_habitos.sql (Deudas y hábito). Vienen vacías hasta que llegue el build que manda esos eventos.
const V34 = ['analytics_actions_daily', 'analytics_points_daily', 'analytics_look_latest'];

// La audiencia viaja en el encabezado x-audience, que analytics_ev lee para
// que cada vista cuente sólo a esa audiencia (v22, v30).
// `aud`: 'all', 'default', 'seg:…' o { ids: [install_id…] } para personas elegidas (v24).
async function fetchView(view, filter, token, aud) {
  let out = [];
  const headers = { apikey: SB_KEY, Authorization: 'Bearer ' + token };
  if (aud && typeof aud === 'object') { headers['x-audience'] = 'ids'; headers['x-audience-ids'] = aud.ids.join(','); }
  else if (aud && aud !== 'all') headers['x-audience'] = aud;
  for (let off = 0; off < 50000; off += 1000) {
    const res = await fetch(SB_URL + '/rest/v1/' + view + '?select=*' + (filter ? '&' + filter : '') + '&limit=1000&offset=' + off, { headers });
    if (res.status === 401) { const e = new Error('Sesión vencida'); e.code = 401; throw e; }
    if (!res.ok) throw new Error(view + ' respondió ' + res.status);
    const rows = await res.json();
    out = out.concat(rows);
    if (rows.length < 1000) break;
  }
  return out;
}

// v26 (sql/altanto_analytics_v26_rendimiento.sql): todo el panel en una llamada,
// desde la caché que Supabase mantiene al día. `aud`: 'all', 'default' o 'seg:…'.
// Con v30 trae `ready: false` si esa audiencia todavía no está calculada.
// Devuelve null si no se puede usar (sin v26, o la cuenta no es administradora):
// entonces el panel lee las vistas una por una y explica qué falta.
async function fetchDashboard(token, aud) {
  const res = await fetch(SB_URL + '/rest/v1/rpc/analytics_dashboard', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_aud: aud }) });
  if (res.status === 401) { const e = new Error('Sesión vencida'); e.code = 401; throw e; }
  if (!res.ok) { console.warn('analytics_dashboard respondió ' + res.status + '; se leen las vistas una por una.'); return null; }
  const txt = await res.text();
  const j = JSON.parse(txt);
  j._kb = Math.round(txt.length / 1024);
  return j;
}

// v28: guarda cuánto tardó esta carga del panel (sin quién). Si falla, no pasa nada.
function logLoad(token, p) {
  fetch(SB_URL + '/rest/v1/rpc/analytics_log_load', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ p }) }).catch(() => {});
}

// v29: manda un correo de prueba de las alertas. { status: 'sent' | 'wait' | 'no_key' | 'off', sent }.
async function testAlert(token) {
  const res = await fetch(SB_URL + '/rest/v1/rpc/analytics_alert_test', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}' });
  if (res.status === 401) { const e = new Error('Sesión vencida'); e.code = 401; throw e; }
  if (!res.ok) throw new Error('analytics_alert_test respondió ' + res.status + (res.status === 404 ? ': corre sql/altanto_analytics_v29_alertas.sql' : ''));
  return res.json();
}

// v27: cómo se están leyendo los datos y cuánto ocupa la base. null sin v27.
async function fetchSystem(token) {
  const res = await fetch(SB_URL + '/rest/v1/rpc/analytics_system', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}' });
  return res.ok ? res.json() : null;
}

// Procesa en Supabase sólo los eventos que llegaron desde la última vez, para
// Todos y para la audiencia que se está mirando (v30; la calcula si es nueva).
// { status: 'ok' } si cambió algo; 'fresh' si no había nada nuevo; 'busy' si ya corría.
async function refreshCache(token, aud) {
  const body = aud && aud !== 'all' ? JSON.stringify({ p_aud: aud }) : '{}';
  let res = await fetch(SB_URL + '/rest/v1/rpc/analytics_refresh', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body });
  // Sin v30 no existe p_aud: se pide como antes.
  if (res.status === 404 && body !== '{}') res = await fetch(SB_URL + '/rest/v1/rpc/analytics_refresh', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}' });
  if (!res.ok) throw new Error('analytics_refresh respondió ' + res.status);
  return res.json();
}

// Lo último que mostró el panel, guardado en este navegador (IndexedDB: pesa
// ~2 MB, demasiado para localStorage) para dibujarlo al instante la próxima vez.
// Se borra al cerrar sesión. Si el navegador no lo permite, simplemente no hay.
let IDB = null;
function idbOpen() {
  if (!IDB) IDB = new Promise((ok, ko) => { const r = indexedDB.open('agrupay-panel', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }).catch(() => null);
  return IDB;
}
async function idbGet(key) {
  try { const db = await idbOpen(); if (!db) return null; return await new Promise((ok) => { const q = db.transaction('kv').objectStore('kv').get(key); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); } catch (e) { return null; }
}
async function idbSet(key, val) {
  try { const db = await idbOpen(); if (db) db.transaction('kv', 'readwrite').objectStore('kv').put(val, key); } catch (e) {}
}
async function idbClear() {
  try { const db = await idbOpen(); if (db) db.transaction('kv', 'readwrite').objectStore('kv').clear(); } catch (e) {}
}

// Guarda filas de analytics_testers: crea las nuevas y, en las que ya existen,
// cambia sólo las columnas que vienen (todas las filas con las mismas columnas).
async function upsertTesters(rows, token) {
  const res = await fetch(SB_URL + '/rest/v1/analytics_testers?on_conflict=install_id', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(rows) });
  if (res.status === 401) { const e = new Error('Sesión vencida'); e.code = 401; throw e; }
  if (!res.ok) throw new Error('analytics_testers respondió ' + res.status + (res.status === 404 ? ': corre sql/altanto_analytics_v22_testers.sql' : ''));
  return res.json();
}
// Cambia un grupo (su fecha de inicio, v32).
async function patchGroup(id, patch, token) {
  const res = await fetch(SB_URL + '/rest/v1/analytics_groups?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(patch) });
  if (res.status === 401) { const e = new Error('Sesión vencida'); e.code = 401; throw e; }
  if (!res.ok) throw new Error('analytics_groups respondió ' + res.status);
  if (!(await res.json()).length) throw new Error('tu cuenta no puede cambiar los grupos');
}

// ── Tarjetas ─────────────────────────────────────────────────────────────
// Cada tarjeta tiene un tipo (bars, area, rank, table, mix, gauge, tiles, rings)
// y un tamaño en la cuadrícula de 12 columnas: full, lg (8), md (6) o sm (4).
// `detail` es lo que se abre con «Ver detalle»: otra tarjeta, casi siempre una tabla.
function base(o) {
  return { id: o.id, title: o.title, sub: o.sub || '', meta: o.meta || '', size: o.wide ? 'full' : o.size || 'md', tone: o.tone || '', big: o.big || '', bigSub: o.bigSub || '', type: 'empty', detail: o.detail || null, dtitle: o.dtitle || 'Detalle', more: 0, action: o.action || null, win: o.win || '' };
}

// Tope «redondo» del eje, con pasos cortos para que el gráfico llene su alto.
const nice = (v) => { if (!(v > 0)) return 1; const m = Math.pow(10, Math.floor(Math.log10(v))); return [1, 1.2, 1.6, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * m).find((x) => x >= v); };
const SHORT = (v) => (Math.abs(v) >= 1000 ? nf.format(Math.round(v / 100) / 10) + ' k' : nf.format(Math.round(v * 10) / 10));
// Curva suave (Catmull-Rom) por los puntos, en el lienzo de 1000 × 300 del gráfico de área.
function curve(P) {
  const cy = (y) => Math.min(300, Math.max(0, y));
  let d = 'M' + P[0][0].toFixed(1) + ',' + P[0][1].toFixed(1);
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    d += ' C' + [p1[0] + (p2[0] - p0[0]) / 6, cy(p1[1] + (p2[1] - p0[1]) / 6), p2[0] - (p3[0] - p1[0]) / 6, cy(p2[1] - (p3[1] - p1[1]) / 6), p2[0], p2[1]].map((x) => x.toFixed(1)).join(',');
  }
  return d;
}

// Serie por día (u hora, semana…). Con `area` dibuja líneas suaves sin apilar
// (la primera con relleno); si no, barras apiladas.
function bars(ctx, o) {
  const vals = o.keys.map((k) => o.series.map((s) => Math.max(0, num(s.get(k)))));
  // `over`: series que ya están contadas dentro de otra (las corregidas, dentro de las
  // clasificadas). No suman a la barra ni al total: van como una marca encima.
  const tots = vals.map((v) => v.reduce((a, b, j) => (o.series[j].over ? a : a + b), 0));
  const fmt = o.fmt || N;
  const xl = o.xlab || fd;
  const n = o.keys.length;
  const multi = o.series.length > 1;
  const stacked = o.series.filter((s) => !s.over).length > 1 && !o.area;
  const tips = o.keys.map((k, i) => (o.tipFn ? o.tipFn(k, vals[i]) : xl(k) + ' · ' + o.series.map((s, j) => (multi ? s.label + ' ' : '') + fmt(vals[i][j])).join(' · ')));
  // Hoy va incompleto: se dice en su etiqueta y su barra sale rayada.
  if (o.keys === ctx.days && o.keys[n - 1] === ctx.today) tips[n - 1] = tips[n - 1].replace(fd(ctx.today), fd(ctx.today) + ' (en curso)');
  const axis = n ? [xl(o.keys[0]), xl(o.keys[Math.floor((n - 1) / 2)]), xl(o.keys[n - 1])] : [];
  // Detalle: la tabla completa, lo más reciente arriba cuando son días.
  const rev = o.keys === ctx.days;
  const order = o.keys.map((_, i) => i);
  if (rev) order.reverse();
  const detail = o.detail !== undefined ? o.detail : table({
    id: o.id + '-d', show: Infinity,
    cols: [{ label: o.klabel || 'Día', align: 'left', w: 'minmax(96px,1.3fr)' }].concat(o.series.map((s) => ({ label: s.label, bar: !multi }))).concat(stacked ? [{ label: 'Total', bar: true }] : []),
    rows: order.map((i) => [{ v: xl(o.keys[i]), fw: 500 }].concat(vals[i].map((v) => ({ v: fmt(v), n: v }))).concat(stacked ? [{ v: fmt(tots[i]), n: tots[i], fw: 600 }] : [])),
  });
  const dtitle = o.dtitle || (rev ? 'Día por día' : 'Detalle');

  if (o.area) {
    const top = o.top || nice(Math.max(0, ...vals.flat()) * 1.12);
    const X = (i) => (n > 1 ? (i / (n - 1)) * 1000 : 500);
    const Y = (v) => 300 - (v / top) * 300;
    const lines = o.series.map((s, j) => {
      const P = vals.map((v, i) => [X(i), Y(v[j])]);
      return { c: s.c, dash: !!s.dash, d: n ? curve(n > 1 ? P : [[0, P[0][1]], [1000, P[0][1]]]) : '' };
    });
    const avg = o.avgLine && n ? vals.reduce((a, v) => a + v[0], 0) / n : null;
    const tf = o.fmt || SHORT;
    return Object.assign(base(o), {
      type: vals.flat().some((v) => v > 0) ? 'area' : 'empty', n, lines, tips, axis, detail, dtitle,
      areaD: lines[0] && lines[0].d ? lines[0].d + ' L1000,300 L0,300 Z' : '',
      avgY: avg != null ? Y(avg) / 3 : null, avgLabel: avg != null ? 'Promedio ' + fmt(r1(avg)) : '',
      ticks: [top, top / 2, 0].map((v, i) => ({ top: i * 50, label: tf(v) })),
      pts: vals.map((v, i) => ({ x: X(i) / 10, ys: v.map((x) => Y(x) / 3) })),
      legend: multi || avg != null ? o.series.map((s) => ({ label: s.label, c: s.c, dash: !!s.dash })) : [],
    });
  }

  const max = Math.max(0, ...tots, ...vals.map((v) => Math.max(0, ...v.filter((_, j) => o.series[j].over))));
  const top = nice(max), tf = o.fmt || SHORT;
  const hint = 'Toca o desliza sobre las barras';
  const list = o.keys.map((k, i) => ({
    h: tots[i] > 0 ? Math.max(1.5, (tots[i] / top) * 100).toFixed(2) + '%' : '0%', tip: tips[i], now: rev && k === ctx.today,
    segs: o.series.map((s, j) => ({ f: s.over ? 0 : vals[i][j], c: s.c })).filter((x) => x.f > 0),
    over: o.series.map((s, j) => ({ y: ((vals[i][j] / top) * 100).toFixed(2), v: vals[i][j], c: s.c, on: !!s.over })).filter((x) => x.on && x.v > 0),
  }));
  return Object.assign(base(o), { type: max === 0 ? 'empty' : 'bars', bars: list, tip: hint, hint, axis, detail, dtitle, ticks: [top, top / 2, 0].map((v, i) => ({ top: i * 50, label: tf(v) })), gap: n > 45 ? '2px' : n > 20 ? '3px' : '6px', legend: multi ? o.series.map((s) => ({ label: s.label, c: s.c, over: !!s.over })) : [] });
}

// Ranking de barras horizontales: la tarjeta muestra los primeros `show`, el detalle todos.
function rank(o) {
  const it = (o.items || []).filter((x) => ok(x.value));
  if (o.sort !== false) it.sort((a, b) => b.value - a.value);
  const max = o.max || Math.max(0, ...it.map((x) => x.value));
  const fmt = o.fmt || N;
  const rows = it.map((x, i) => ({ label: x.label, value: fmt(x.value), note: x.note || '', tone: x.tone || 'var(--text)', w: max ? Math.min(100, (x.value / max) * 100) : 0, c: x.c || o.c || COL.blue }));
  const show = o.show || 7;
  return Object.assign(base(o), { type: !rows.length || max === 0 ? 'empty' : 'rank', rows: rows.slice(0, show), allRows: rows, ordered: o.sort === false, more: Math.max(0, rows.length - show) });
}

// Tabla. Una columna con `bar` dibuja una barrita bajo cada número y una con `heat`
// tiñe la celda; ambas usan el valor crudo `n` de la celda (ver nc, pctCell). `heat: 'bad'`
// tiñe de naranja (más es peor); si no, de azul. `heatAll` compara contra toda la tabla y
// `strip` dibuja en el teléfono las columnas con calor como una tira (los 14 días).
function table(o) {
  const grid = o.cols.map((c) => c.w || 'minmax(64px,1fr)').join(' ');
  const rows = (o.rows || []).map((row) => row.map((c) => (c && typeof c === 'object' ? c : { v: c })));
  // Barras contra el máximo; calor estirado entre el mínimo y el máximo de la columna, para que se note la diferencia.
  const colN = o.cols.map((c, j) => rows.map((r) => (r[j] && ok(r[j].n) ? +r[j].n : null)).filter((v) => v != null));
  const tops = colN.map((xs) => Math.max(0, ...xs)), lows = colN.map((xs) => Math.min(...xs));
  const trs = rows.map((row) => ({ grid, cells: row.map((x, j) => {
    const c = o.cols[j];
    const has = ok(x.n);
    const bar = c.bar && has && tops[j] ? Math.max(0, +x.n) / tops[j] : null;
    const heat = c.heat && has ? (tops[j] > lows[j] ? (+x.n - lows[j]) / (tops[j] - lows[j]) : 1) : null;
    return { v: x.v == null ? '—' : x.v, align: c.align || 'right', color: x.color || 'var(--text)', fw: x.fw || 400, heat, bad: c.heat === 'bad', bar, n: has ? +x.n : null };
  }) }));
  if (o.heatAll) {
    const all = rows.flatMap((r) => r.filter((x, j) => o.cols[j].heat && ok(x.n)).map((x) => +x.n)), hi = Math.max(0, ...all);
    trs.forEach((tr, i) => tr.cells.forEach((x, j) => { if (o.cols[j].heat && ok(rows[i][j].n)) x.heat = hi ? +rows[i][j].n / hi : 0; }));
  }
  const show = o.show || 6;
  return Object.assign(base(o), { strip: !!o.strip, type: trs.length ? 'table' : 'empty', trs: trs.slice(0, show), allTrs: trs, more: Math.max(0, trs.length - show), grid, minW: o.minW || '0px', cols: o.cols.map((c) => ({ label: c.label, align: c.align || 'right', heat: !!c.heat, bar: !!c.bar })) });
}

// Mezcla: una barra partida en bloques proporcionales y la lista con su parte.
const MIXPAL = [COL.gold, COL.blue, COL.a, COL.ink, COL.green, COL.mute];
function mix(o) {
  const it = (o.items || []).filter((x) => ok(x.value) && x.value > 0);
  if (o.sort !== false) it.sort((a, b) => b.value - a.value);
  const tot = it.reduce((a, x) => a + x.value, 0);
  const fmt = o.fmt || N;
  // El color es de la categoría (por orden alfabético) y no de su puesto, así no cambia de dueño
  // al mover el rango. Con más de seis, las seis mayores tienen color propio y el resto, uno neutro.
  const own = new Map(it.length > MIXPAL.length ? it.map((x, i) => [x.label, MIXPAL[i] || 'var(--text3)']) : (o.items || []).map((x) => x.label).sort().map((l, i) => [l, MIXPAL[i % MIXPAL.length]]));
  const segs = it.map((x) => ({ label: x.label, value: fmt(x.value), f: x.value, pct: P(r1((x.value / tot) * 100)), note: x.note || '', c: x.c || own.get(x.label) }));
  const show = o.show || 6;
  return Object.assign(base(o), { type: tot ? 'mix' : 'empty', big: o.big || (tot ? fmt(tot) : ''), segs, rows: segs.slice(0, show), more: Math.max(0, segs.length - show) });
}

// Anillo grande para un porcentaje, en una tarjeta de color.
function gauge(o) {
  const v = ok(o.value) ? Math.max(0, Math.min(100, +o.value)) : null;
  return Object.assign(base(Object.assign({ size: 'sm', tone: 'blue' }, o)), { type: v == null ? 'empty' : 'gauge', value: v, label: v == null ? '—' : nf.format(r1(v)) + '%', caption: o.caption || '', rows: o.rows || [] });
}

// Mosaicos oscuros (o naranjas, para lo que hay que mirar). Tocar uno abre el detalle.
function tiles(o) {
  const it = (o.items || []).slice().sort((a, b) => (b.tone === 'orange') - (a.tone === 'orange'));
  const show = o.show || 8;
  return Object.assign(base(o), { type: it.length ? 'tiles' : 'empty', tiles: it.slice(0, show), allTiles: it, more: Math.max(0, it.length - show) });
}

// Anillos pequeños, uno por porcentaje.
function rings(o) {
  const it = (o.items || []).filter((x) => ok(x.value));
  return Object.assign(base(o), { type: it.length ? 'rings' : 'empty', rings: it.map((x) => ({ label: x.label, value: Math.max(0, Math.min(100, +x.value)), txt: P(r1(x.value)), c: x.c || COL.a })) });
}

// `raw`: el valor sin redondear, para comparar períodos cuando el texto redondea mucho.
const kpi = (label, value, sub, color, raw) => ({ label, value, sub: sub || '', color: color || 'var(--text)', raw: ok(raw) ? +raw : null });
// Los KPI que suman o promedian el rango elegido, y si subir es bueno ('up'), malo ('down') o
// ninguno ('flat'). Sólo éstos se comparan con el período anterior: DAU, WAU, MAU, retención o lo
// de «30 días» son fotos de una fecha o ventanas fijas y compararlos engañaría.
const CMP = {
  resumen: { 'Pro activos por día': 'up', 'Instalaciones nuevas': 'up', 'Sesiones por persona': 'up' },
  uso: { 'Visitas a pantallas': 'up', 'Minutos en la app': 'flat', 'Minutos por persona': 'flat', 'Funciones usadas': 'flat' },
  correo: { 'Correos reconocidos': 'up', 'Sin monto': 'down', 'Sin reconocer': 'down', 'Latencia p50': 'down', 'Permisos revocados': 'down' },
  clasificacion: { 'Clasificado automático': 'up', 'Clasificados a mano': 'flat', 'Reglas creadas': 'up', 'Deshecho tras clasificar': 'down' },
  monitoreo: { 'Cadenas con compras': 'flat', 'Se clasifican solas': 'up', 'Corregidas después': 'down', 'Cadenas en alerta': 'down', 'Personas que corrigieron': 'down' },
  comercios: { 'Comercios distintos': 'flat', 'Tarjeta: se clasifican solos': 'up', 'Precisión automática': 'up', 'Tarjeta: a mano': 'flat', 'Canales digitales': 'flat' },
  habitos: { 'Deudas nuevas': 'flat', 'Pagos que cierran': 'up', 'Misiones terminadas': 'up', 'Rachas perdidas': 'down', 'Planes creados': 'up', 'Minutos en Altantito': 'flat' },
  calidad: { 'Arranque p50': 'down', 'Arranque p90': 'down', Crashes: 'down', Cuelgues: 'down', Errores: 'down', 'Face ID fallido': 'down' },
};

// ── Personas (v22) ───────────────────────────────────────────────────────
// Una por instalación: su perfil, su fila de analytics_testers (si la tiene) y
// sus días. El día 1 de su prueba es `test_start` o, si no hay, su primer día.
const IPHONE = { 'iPhone12,1': 'iPhone 11', 'iPhone12,3': 'iPhone 11 Pro', 'iPhone12,5': 'iPhone 11 Pro Max', 'iPhone12,8': 'iPhone SE (2.ª)', 'iPhone13,1': 'iPhone 12 mini', 'iPhone13,2': 'iPhone 12', 'iPhone13,3': 'iPhone 12 Pro', 'iPhone13,4': 'iPhone 12 Pro Max', 'iPhone14,4': 'iPhone 13 mini', 'iPhone14,5': 'iPhone 13', 'iPhone14,2': 'iPhone 13 Pro', 'iPhone14,3': 'iPhone 13 Pro Max', 'iPhone14,6': 'iPhone SE (3.ª)', 'iPhone14,7': 'iPhone 14', 'iPhone14,8': 'iPhone 14 Plus', 'iPhone15,2': 'iPhone 14 Pro', 'iPhone15,3': 'iPhone 14 Pro Max', 'iPhone15,4': 'iPhone 15', 'iPhone15,5': 'iPhone 15 Plus', 'iPhone16,1': 'iPhone 15 Pro', 'iPhone16,2': 'iPhone 15 Pro Max', 'iPhone17,1': 'iPhone 16 Pro', 'iPhone17,2': 'iPhone 16 Pro Max', 'iPhone17,3': 'iPhone 16', 'iPhone17,4': 'iPhone 16 Plus', 'iPhone17,5': 'iPhone 16e' };
const devName = (d) => (d ? IPHONE[d] || d : '');
// Android manda «development» en debug y su canal de release el servidor lo guarda como «unknown»: no son Xcode.
const chOf = (x) => (/android/i.test(x.os || '') ? (x.channel === 'development' ? 'android_dev' : 'android') : x.channel || '');
const ageBand = (a) => (!ok(a) ? '' : a < 25 ? '18–24' : a < 35 ? '25–34' : a < 45 ? '35–44' : '45+');
const sd = (v) => (v ? String(v).slice(0, 10) : null);

function people(D) {
  if (D._people) return D._people;
  const tm = new Map((D.analytics_testers || []).map((t) => [t.install_id, t]));
  const dm = new Map();
  (D.analytics_install_daily || []).forEach((x) => { const m = dm.get(x.install_id) || dm.set(x.install_id, new Map()).get(x.install_id); m.set(sd(x.day), x); });
  const seen = new Set();
  const make = (x) => {
    seen.add(x.install_id);
    const t = tm.get(x.install_id) || {};
    const days = dm.get(x.install_id) || new Map();
    const ds = [...days.keys()].sort();
    const first = sd(x.first_day) || ds[0] || null;
    // Sin v30 (no hay columna grupo), lo marcado como tester cuenta como el primer grupo de prueba.
    const grp = t.grupo !== undefined ? t.grupo || NONE : t.is_tester ? (groupsOf(D).find((g) => g.is_test) || { id: NONE }).id : NONE;
    return { id: x.install_id, short: String(x.install_id).slice(0, 8), alias: t.alias || '', email: x.login_email || '', group: grp, glabel: gLabel(D, grp), gc: gColor(D, grp), ref: t.recommended_by || NONE, tester: isTestGroup(D, grp), saved: !!t.install_id, s: t, start: sd(t.test_start) || first, first, last: ds[ds.length - 1] || sd(x.last_day), channel: chOf(x), device: x.device || '', iphone: t.iphone || devName(x.device), persona: t.persona || '', gender: t.gender || '', age: t.age, step: x.onboarding_last_step || null, days };
  };
  const out = (D.analytics_install_profile || []).map(make);
  // Marcados como testers pero sin perfil (todavía no mandan nada, o sólo del simulador).
  tm.forEach((t, id) => { if (!seen.has(id)) out.push(make({ install_id: id })); });
  return (D._people = out);
}
const pname = (p) => p.alias || p.short;
// ¿Entra p en la audiencia? `spec` es { g, r } de audSpec(). Las personas elegidas mandan.
const inAud = (p, spec) => (R_PICK ? R_PICK.has(p.id) : (!spec.g || spec.g.has(p.group)) && (!spec.r || spec.r.has(p.ref)));
const byKey = (by, p) => (by === 'gender' ? lab('gender', p.gender || null) : by === 'age' ? ageBand(p.age) : by === 'iphone' ? p.iphone : p.persona) || 'Sin dato';

// Día n de la prueba de p, lo sumado de `k` entre sus días a y b (hasta `asOf`)
// y si su día b ya terminó.
const relD = (p, n) => addD(p.start, n - 1);
const span = (p, a, b, k, asOf) => { let s = 0; for (let n = a; n <= b; n++) { const d = relD(p, n); if (d > asOf) break; s += num((p.days.get(d) || {})[k]); } return s; };
const ever = (p, k, asOf) => { let s = 0; p.days.forEach((x, d) => { if (d <= asOf) s += num(x[k]); }); return s; };
const ripe = (p, b, asOf) => { const d = relD(p, b); return d <= asOf && d < limaToday(); };
const dayOf = (p, asOf) => Math.round((new Date(asOf + 'T00:00:00Z') - new Date(p.start + 'T00:00:00Z')) / 864e5) + 1;
const yes = (v) => (v == null || v === '' ? null : v === true || v === 'true');
// Logrado antes del día b: cumple ya; si no, sólo se decide al terminar ese día.
const byDay14 = (got, p, b, asOf, val) => ({ v: got ? true : ripe(p, b, asOf) ? false : null, pending: !got && !ripe(p, b, asOf), val });

// Las hipótesis de la prueba. `ev` dice, para una persona y una fecha de corte,
// si la cumple (true / false), si aún no se puede saber (v: null + pending) o
// si no hay dato (v: null). `below`: la meta es quedar por debajo.
// `trend`: se dibuja su avance día a día.
const HYP = [
  { id: 'h8', code: 'H8', name: 'Los gastos cuadran', claim: 'Al menos 9 de 10 confirman que los gastos de la app cuadran con los que registran hoy.', metric: '% que confirma que cuadran', target: 90, src: 'Encuesta final',
    ev: (p) => { const v = yes(p.s.s_matches); return { v, val: v == null ? 'Sin respuesta' : v ? 'Cuadran' : 'No cuadran' }; } },
  { id: 'h0', code: 'H0', name: 'Problema real', claim: 'Al menos 6 de 10 registran o revisan sus gastos 3 o más veces en dos semanas.', metric: '% con 3 o más sesiones con acción entre el día 1 y el 14', target: 60, src: 'App', trend: true,
    ev: (p, a) => { const s = span(p, 1, 14, 'action_sessions', a); return byDay14(s >= 3, p, 14, a, N(s) + (s === 1 ? ' sesión' : ' sesiones')); } },
  { id: 'h1', code: 'H1', name: 'Ahorro de tiempo', claim: 'Al menos 6 de 10 reducen 50 % o más el tiempo que pasan revisando sus gastos.', metric: '% que reduce su tiempo de revisión 50 % o más', target: 60, src: 'Encuesta inicial y día 14',
    ev: (p) => { const b = p.s.s_min_before, f = p.s.s_min_after; if (!ok(b) || !ok(f) || +b <= 0) return { v: null, val: ok(b) ? N0(b) + ' min al empezar · falta el día 14' : 'Sin respuesta' }; const red = ((b - f) / b) * 100; return { v: red >= 50, val: N0(b) + ' → ' + N0(f) + ' min (' + (red >= 0 ? '−' : '+') + N0(Math.abs(red)) + ' %)' }; } },
  { id: 'h2', code: 'H2', name: 'Onboarding', claim: 'Al menos 8 de 10 completan el onboarding con el correo conectado.', metric: '% que conectó su correo', target: 80, src: 'App', trend: true,
    ev: (p, a) => { const c = ever(p, 'connected', a) > 0; return byDay14(c, p, 1, a, c ? 'Conectó' : p.step ? 'Llegó a «' + lab('step', p.step) + '»' : 'No conectó'); } },
  { id: 'h3', code: 'H3', name: 'Hábito', claim: 'Al menos 6 de 10 hacen otra revisión útil en la segunda semana, sin que se lo pidan.', metric: '% con al menos una acción de valor entre el día 8 y el 14 (abrir no cuenta)', target: 60, src: 'App', trend: true,
    ev: (p, a) => { const s = span(p, 8, 14, 'value_actions', a); return byDay14(s >= 1, p, 14, a, N(s) + ' acciones en la semana 2'); } },
  { id: 'h4', code: 'H4', name: 'Disposición a pagar', claim: 'Al menos 3 de 10 están interesados en pagar por las funciones Premium.', metric: '% que respondió que sí pagaría', target: 30, src: 'Entrevista después del día 14',
    ev: (p) => { const v = p.s.s_pay; return { v: v ? v === 'si' : null, val: v ? lab('pay', v) + (ok(p.s.s_pay_amount) && +p.s.s_pay_amount > 0 ? ' · S/ ' + N(p.s.s_pay_amount) + ' al mes' : '') : 'Sin respuesta' }; } },
  { id: 'h5', code: 'H5', name: 'Resultados, no novedad', claim: 'Reemplazan su herramienta y en la semana 2 usan la app al menos 80 % de lo que la usaron en la semana 1.', metric: '% que reemplazó su herramienta y mantuvo su uso', target: 60, src: 'Encuesta y app',
    ev: (p, a) => {
      const w1 = span(p, 1, 7, 'action_sessions', a), w2 = span(p, 8, 14, 'action_sessions', a);
      const keep = w1 ? w2 >= 0.8 * w1 : w2 > 0;
      const rep = yes(p.s.s_replaced);
      const val = (rep == null ? 'Sin respuesta' : rep ? 'Reemplazó' : 'No reemplazó') + (p.s.s_tool_before ? ' (' + p.s.s_tool_before + (p.s.s_tool_after ? ' → ' + p.s.s_tool_after : '') + ')' : '') + ' · semana 2: ' + N(w2) + ' de ' + N(w1);
      if (!ripe(p, 14, a)) return { v: null, pending: true, val };
      return { v: rep == null ? null : rep && keep, val };
    } },
  { id: 'h6', code: 'H6', name: 'Market fit', claim: 'Al menos 3 de 10 se sentirían muy decepcionados si la app dejara de existir.', metric: '% que respondió «muy decepcionado»', target: 30, src: 'Encuesta final',
    ev: (p) => { const v = p.s.s_fatal; return { v: v ? v === 'muy' : null, val: v ? lab('fatal', v) : 'Sin respuesta' }; } },
  { id: 'h7', code: 'H7', name: 'Recomendación', claim: 'Al menos 3 de 10 invitan o hablan de la app con otras personas.', metric: '% que recomendó la app o mandó una invitación', target: 30, src: 'Entrevista y app',
    ev: (p, a) => { const inv = ever(p, 'invites', a), r = yes(p.s.s_recommended); const v = inv > 0 || r === true ? true : r === false ? false : null; return { v, val: (r == null ? 'Sin respuesta' : r ? 'La recomendó' : 'No la recomendó') + (inv ? ' · ' + N(inv) + ' invitaciones' : '') }; } },
  { id: 'h9', code: 'H9', name: 'Creación de metas', claim: 'Al menos 5 de 10 crean una meta en sus primeros 7 días.', metric: '% que creó una meta entre el día 1 y el 7', target: 50, src: 'App', trend: true,
    ev: (p, a, ctx) => { const s = span(p, 1, 7, ctx.goalKey, a); return byDay14(s >= 1, p, 7, a, ctx.goalKey === 'goals_created' ? N(s) + ' metas' : N(s) + ' visitas a Metas'); } },
  { id: 'h10', code: 'H10', name: 'Categorización automática', claim: 'Al menos 80 % de los consumos con tarjeta quedan bien categorizados sin que el usuario los edite.', metric: '% de lo que clasificó el motor que el usuario reclasificó después', target: 20, below: true, ratio: true, src: 'App · consumos con tarjeta',
    ev: (p, a) => { const au = span(p, 1, 14, 'card_auto', a), co = span(p, 1, 14, 'card_corrected', a); return { a: au, c: co, v: au ? (co / au) * 100 < 20 : null, val: au ? P(r1((co / au) * 100)) + ' (' + N(co) + ' de ' + N(au) + ')' : 'Sin consumos con tarjeta' }; } },
];

// El resultado de una hipótesis en un grupo de personas.
function score(h, pop, asOf, ctx) {
  const rows = pop.map((p) => Object.assign({ p }, h.ev(p, asOf, ctx)));
  const dec = rows.filter((x) => x.v != null);
  const pend = rows.filter((x) => x.v == null && x.pending).length;
  const hit = dec.filter((x) => x.v).length;
  let value, n;
  if (h.ratio) { const a = sum(rows, 'a'); value = a ? (sum(rows, 'c') / a) * 100 : null; n = rows.filter((x) => x.a > 0).length; }
  else { n = dec.length; value = n ? (hit / n) * 100 : null; }
  const pass = value == null ? null : h.below ? value < h.target : value >= h.target;
  return { rows, value, n, hit, pend, pass };
}
const ST = { pass: ['Cumple', 'var(--pos)'], fail: ['No cumple', 'var(--neg)'], pend: ['En curso', 'var(--c-blue)'], none: ['Sin datos', 'var(--text3)'] };
const stOf = (s) => (s.value == null ? (s.pend ? ST.pend : ST.none) : s.pass ? ST.pass : ST.fail);

function hypCard(h, pop, asOf, ctx) {
  const s = score(h, pop, asOf, ctx);
  const [status, statusC] = stOf(s);
  const groups = new Map();
  pop.forEach((p) => { const k = byKey(ctx.by, p); (groups.get(k) || groups.set(k, []).get(k)).push(p); });
  const g = [...groups.entries()].map(([k, ps]) => {
    const x = score(h, ps, asOf, ctx);
    return { label: k, n: x.n, value: x.value == null ? '—' : P(r1(x.value)), note: !x.n ? (x.pend ? 'en curso' : 'sin datos') : h.ratio ? N(x.n) + ' con tarjeta' : N(x.hit) + ' de ' + N(x.n), c: stOf(x)[1] };
  }).sort((a, b) => b.n - a.n);
  const order = (x) => (x.v === false ? 0 : x.pending ? 1 : x.v === true ? 2 : 3);
  const rows = s.rows.slice().sort((a, b) => order(a) - order(b) || pname(a.p).localeCompare(pname(b.p)));
  const nLabel = h.ratio ? (s.n ? N(s.n) + ' personas con consumos' : '') : s.n ? N(s.hit) + ' de ' + N(s.n) + ' personas' : '';
  return Object.assign(base({ id: 'hyp-' + h.id, title: h.code + ' · ' + h.name, sub: h.claim, meta: h.src, size: 'sm', dtitle: 'Persona por persona',
    detail: table({ id: 'hyp-' + h.id + '-d', show: Infinity, minW: '620px',
      cols: [{ label: 'Persona', align: 'left', w: 'minmax(110px,1.2fr)' }, { label: lab('by', ctx.by), align: 'left', w: 'minmax(90px,1fr)' }, { label: 'Día', w: 'minmax(48px,.5fr)' }, { label: 'Dato', align: 'left', w: 'minmax(170px,2.2fr)' }, { label: 'Resultado', align: 'left', w: 'minmax(90px,1fr)' }],
      rows: rows.map((x) => { const d = dayOf(x.p, asOf); const st = x.v === true ? ST.pass : x.v === false ? ST.fail : x.pending ? ST.pend : ST.none; return [{ v: pname(x.p), fw: 500 }, { v: byKey(ctx.by, x.p) }, d >= 1 ? 'D' + d : '—', { v: x.val }, { v: st[0], color: st[1], fw: 600 }]; }) }) }),
  { type: pop.length ? 'hyp' : 'empty', metric: h.metric, value: s.value, label: s.value == null ? '—' : P(r1(s.value)), target: h.target, targetLabel: (h.below ? 'Meta: menos de ' : 'Meta: ') + h.target + ' %', status: status + (s.value != null && s.pend ? ' · ' + s.pend + ' en curso' : ''), statusC, nLabel, groups: g, rows: g });
}

// Lista de instalaciones para marcar testers. La búsqueda y la edición viven en app.js.
// Ordenada por el último día con datos: no salta al cambiarle el grupo a alguien.
function roster(o, all, D) {
  const list = all.slice().sort((a, b) => String(b.last || '').localeCompare(String(a.last || '')) || (a.id < b.id ? -1 : 1));
  return Object.assign(base(o), { type: 'roster', groups: groupsOf(D), refs: refsOf(D), people: list.map((p) => ({ id: p.id, short: p.short, alias: p.alias, email: p.email, tester: p.tester, group: p.group, glabel: gLabel(D, p.group), gc: gColor(D, p.group), ref: p.ref, rlabel: p.ref === NONE ? '' : rLabel(D, p.ref), persona: p.persona, iphone: p.iphone, channel: lab('channel', p.channel || null), chan: p.channel, device: p.device, dayset: [...p.days.keys()], noProfile: p.tester && (!p.persona || !ok(p.age) || !p.gender), first: p.first, last: p.last, days: p.days.size, step: p.step })), rows: [] });
}

// ── Bitácora (v25) ───────────────────────────────────────────────────────
// Tipos de hito, con su color. `auto`: el panel los pone solos.
const MKIND = {
  cohort_start: { label: 'Inicio de grupo', c: 'var(--c-green)' },
  cohort_d14: { label: 'Día 14 de un grupo', c: 'var(--c-green)' },
  release: { label: 'Versión publicada', c: 'var(--c-blue)' },
  tester_talk: { label: 'Conversación con testers', c: 'var(--c-orange)' },
  interview: { label: 'Entrevista', c: 'var(--c-orange)' },
  survey: { label: 'Encuesta', c: 'var(--c-yellow)' },
  product_change: { label: 'Cambio en la app', c: 'var(--c-blue)' },
  decision: { label: 'Decisión', c: 'var(--c-ink)' },
  incident: { label: 'Incidente', c: 'var(--neg)' },
  campaign: { label: 'Campaña o difusión', c: 'var(--c-yellow)' },
  analytics: { label: 'Cambio en el panel o la analítica', c: 'var(--c-sand)' },
  other: { label: 'Otro', c: 'var(--text3)' },
};
// Los que se anotan a mano (los otros dos los pone el panel).
const MKIND_MANUAL = ['cohort_start', 'tester_talk', 'interview', 'survey', 'product_change', 'decision', 'incident', 'campaign', 'release', 'analytics', 'other'];
const mkLab = (k) => (MKIND[k] || MKIND.other).label;
const mkCol = (k) => (MKIND[k] || MKIND.other).c;

// Todos los hitos: los anotados, las versiones (una por versión: el primer
// día en cualquier canal) y el inicio y el día 14 de cada grupo de testers.
function milestones(D) {
  if (D._ms) return D._ms;
  const out = (D.analytics_milestones || []).map((m) => ({ id: m.id, day: sd(m.day), end: sd(m.end_day), kind: m.kind || 'other', title: m.title || '', notes: m.notes || '', cohort: m.cohort || '', version: m.version || '', link: m.link || '', by: m.created_by || '', auto: false, raw: m }));
  const rel = new Map();
  (D.analytics_app_releases || []).forEach((r) => {
    const o = rel.get(r.version) || rel.set(r.version, { version: r.version, day: sd(r.first_day), ch: new Map(), installs: 0 }).get(r.version);
    if (sd(r.first_day) < o.day) o.day = sd(r.first_day);
    o.ch.set(r.channel, sd(r.first_day));
    o.installs = Math.max(o.installs, num(r.installs));
  });
  // Una versión anotada a mano reemplaza a la automática del mismo número.
  const noted = new Set(out.filter((m) => m.kind === 'release' && m.version).map((m) => m.version));
  rel.forEach((o) => {
    if (noted.has(o.version)) return;
    const chans = [...o.ch.entries()].sort((a, b) => (a[1] < b[1] ? -1 : 1)).map(([c, d]) => lab('channel', c) + (o.ch.size > 1 ? ' ' + fd(d) : '')).join(' · ');
    out.push({ id: 'rel-' + o.version, day: o.day, kind: 'release', title: 'Versión ' + o.version, notes: chans + ' · ' + N(o.installs) + ' instalaciones la usaron', version: o.version, auto: true });
  });
  const groups = new Map();
  people(D).filter((p) => p.tester).forEach((p) => { const c = gLabel(D, p.group); const g = groups.get(c) || groups.set(c, []).get(c); g.push(p); });
  const notedC = new Set(out.filter((m) => m.kind === 'cohort_start' && m.cohort).map((m) => m.cohort));
  groups.forEach((ps, cohort) => {
    // La fecha que anotó el equipo (v32) o, sin ella, el primer tester del grupo.
    const start = (groupsOf(D).find((g) => g.label === cohort) || {}).starts_on || ps.map((p) => p.start).filter(Boolean).sort()[0];
    if (!start) return;
    if (!notedC.has(cohort)) out.push({ id: 'cs-' + cohort, day: start, kind: 'cohort_start', title: 'Empieza ' + cohort, notes: N(ps.length) + ' testers', cohort, auto: true });
    out.push({ id: 'c14-' + cohort, day: addD(start, 13), kind: 'cohort_d14', title: cohort + ' llega a su día 14', notes: 'Momento de la encuesta final y las entrevistas.', cohort, auto: true });
  });
  return (D._ms = out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.auto - b.auto)));
}

// Cómo estaban las métricas la semana antes del hito y la semana después.
function impact(D, day) {
  const T = limaToday();
  const win = (a, b) => { const ds = []; for (let d = a; d <= b; d = addD(d, 1)) ds.push(d); return ds; };
  const before = win(addD(day, -7), addD(day, -1)), after = win(day, addD(day, 6)).filter((d) => d <= T);
  if (!after.length) return null;
  const dam = byDay(D.analytics_daily_active || []), avm = byDay(D.analytics_auto_vs_manual_daily || []);
  const avg = (ds, f) => { const xs = ds.map(f).filter((v) => v != null); return xs.length ? xs.reduce((a, v) => a + v, 0) / xs.length : null; };
  const dau = (d) => (dam.has(d) ? num(dam.get(d).active_installs) : null);
  const autoP = (ds) => { let a = 0, m = 0; ds.forEach((d) => { const x = avm.get(d); if (!x) return; a += num(x.auto_rule) + num(x.auto_keyword) + num(x.auto_directory) + num(x.auto_context) + num(x.auto_voice) + num(x.auto_recurring); m += num(x.manual_from_pending); }); return a + m ? (a / (a + m)) * 100 : null; };
  return { partial: after.length < 7, days: after.length, dau: [avg(before, dau), avg(after, dau)], auto: [autoP(before), autoP(after)] };
}

function bitacora(ctx) {
  const D = ctx.D, T = ctx.today, cal = ctx.cal || {};
  const all = milestones(D);
  const kinds = new Set(cal.kinds || []);
  const show = all.filter((m) => (!kinds.size || kinds.has(m.kind)) && (cal.auto !== false || !m.auto));
  const month = cal.month || T.slice(0, 7);
  const sel = cal.day || null;
  // Cuadrícula del mes, de lunes a domingo.
  const first = month + '-01', start = monday(first);
  const last = addD(String(addD(first, 32)).slice(0, 7) + '-01', -1);
  const cells = [];
  for (let d = start; d <= last || cells.length % 7; d = addD(d, 1)) {
    const evs = show.filter((m) => m.day === d || (m.end && m.day < d && d <= m.end));
    cells.push({ d, n: +d.slice(8), out: d.slice(0, 7) !== month, today: d === T, sel: d === sel, future: d > T, evs: evs.map((m) => ({ id: m.id, title: m.title, c: mkCol(m.kind), auto: m.auto })) });
  }
  const [yy, mm] = month.split('-');
  const dayList = sel ? show.filter((m) => m.day === sel || (m.end && m.day < sel && sel <= m.end)) : null;
  const upcoming = show.filter((m) => m.day > T).slice(0, 6);
  const recent = show.filter((m) => m.day <= T).slice(-6).reverse();
  const item = (m, withImpact) => ({ id: m.id, day: m.day, end: m.end, kind: m.kind, klabel: mkLab(m.kind), c: mkCol(m.kind), title: m.title, notes: m.notes, link: m.link, by: m.by, auto: m.auto, cohort: m.cohort, version: m.version, imp: withImpact && m.day <= T ? impact(D, m.day) : null });
  const manual = all.filter((m) => !m.auto);
  const next = all.find((m) => m.day > T);
  const rels = all.filter((m) => m.kind === 'release');
  const lastRel = rels.filter((m) => m.day <= T).slice(-1)[0];
  const counts = new Map();
  all.forEach((m) => counts.set(m.kind, (counts.get(m.kind) || 0) + 1));
  return {
    kpis: [
      kpi('Hitos anotados', N(manual.length), (() => { const past = manual.filter((m) => m.day <= T); return past.length ? 'el último: ' + fd(past[past.length - 1].day) : manual.length ? 'todos agendados a futuro' : 'todavía ninguno'; })()),
      kpi('Versiones publicadas', N(rels.length), lastRel ? 'la última: ' + lastRel.title.replace('Versión ', '') + ' · ' + fd(lastRel.day) : '—'),
      kpi('Grupos de prueba', N(all.filter((m) => m.kind === 'cohort_start').length), 'según Testers y lo anotado'),
      kpi('Próximo hito', next ? fd(next.day) : '—', next ? next.title : 'nada agendado'),
    ],
    cards: [
      Object.assign(base({ id: 'cal', wide: true, title: MESL[+mm - 1][0].toUpperCase() + MESL[+mm - 1].slice(1) + ' ' + yy, sub: 'Toca un día para ver sus hitos o anotar uno nuevo.' }), { type: 'calendar', month, cells, today: T }),
      Object.assign(base({ id: 'cal-day', size: 'sm', title: sel ? 'El ' + fd(sel) : 'Próximos y recientes', sub: sel ? (dayList.length ? N(dayList.length) + (dayList.length === 1 ? ' hito' : ' hitos') : 'Nada anotado ese día.') : 'Lo que viene y lo último que pasó.' }),
        { type: 'mlist', day: sel, groups: sel ? [{ label: '', items: dayList.map((m) => item(m, true)) }] : [{ label: 'Próximos', items: upcoming.map((m) => item(m, false)) }, { label: 'Recientes', items: recent.map((m) => item(m, false)) }] }),
      Object.assign(base({ id: 'cal-line', size: 'lg', title: 'Línea de tiempo', sub: 'Todo, del más nuevo al más viejo. «Antes → después» compara la semana previa al hito con la semana que empieza ese día: si una versión o un cambio movió algo, se nota aquí.' }),
        { type: 'timeline', kinds: Object.keys(MKIND).filter((k) => counts.has(k)).map((k) => ({ k, label: mkLab(k), c: mkCol(k), n: counts.get(k), on: !kinds.size || kinds.has(k) })), auto: cal.auto !== false, items: show.slice().reverse().map((m) => item(m, true)) }),
    ],
  };
}

async function saveMilestone(row, token) {
  const res = await fetch(SB_URL + '/rest/v1/analytics_milestones' + (row.id ? '?on_conflict=id' : ''), { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify([row]) });
  if (res.status === 401) { const e = new Error('Sesión vencida'); e.code = 401; throw e; }
  if (!res.ok) throw new Error('analytics_milestones respondió ' + res.status + (res.status === 404 ? ': corre sql/altanto_analytics_v25_bitacora.sql' : ''));
  return (await res.json())[0];
}
async function deleteMilestone(id, token) {
  const res = await fetch(SB_URL + '/rest/v1/analytics_milestones?id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token } });
  if (res.status === 401) { const e = new Error('Sesión vencida'); e.code = 401; throw e; }
  if (!res.ok) throw new Error('analytics_milestones respondió ' + res.status);
}

// ── Sistema (v27 y v28) ──────────────────────────────────────────────────
// Espacio de la base de analítica: cuánto ocupa, a qué ritmo crece y cuándo se llenaría.
function spaceCard(ctx, sys, size) {
  const hist = Array.isArray(sys.history) ? sys.history : [];
  const hm = new Map(hist.map((x) => [String(x.day).slice(0, 10), x]));
  const used = sys.db_limit_bytes ? (num(sys.db_bytes) / num(sys.db_limit_bytes)) * 100 : null;
  const MBv = (v) => nf.format(Math.round(v * 10) / 10) + ' MB';
  return bars(ctx, {
    id: 'db-space', area: true, size, tone: used >= 80 ? 'orange' : '', title: 'Espacio en la base de analítica',
    sub: 'Lo que ocupa en Supabase, día por día. Límite del plan: ' + MB(sys.db_limit_bytes) + '.', meta: 'se mide cada ' + (sys.schedule_min || 5) + ' min',
    big: MB(sys.db_bytes), bigSub: P(r1(used)) + ' del límite · crece ' + MB(num(sys.growth_per_day) * 30) + ' al mes' + (sys.growth_measured ? '' : ' (estimado)') + ' · se llenaría hacia ' + fullWhen(sys, ctx.today),
    keys: hist.map((x) => String(x.day).slice(0, 10)), xlab: fd, fmt: MBv, klabel: 'Día',
    tipFn: (d) => { const x = hm.get(d); return fd(d) + ' · ' + MB(x && x.db_bytes) + ' · ' + N(x && x.events) + ' eventos guardados'; },
    series: [{ label: 'Tamaño', c: COL.blue, get: (d) => num(hm.get(d) && hm.get(d).db_bytes) / 1024 / 1024 }],
    detail: table({ id: 'db-space-d', show: Infinity, cols: [{ label: 'Día', align: 'left', w: 'minmax(96px,1.3fr)' }, { label: 'Tamaño', bar: true }, { label: 'Eventos guardados' }], rows: hist.slice().reverse().map((x) => [{ v: fd(x.day), fw: 500 }, { v: MB(x.db_bytes), n: num(x.db_bytes) }, N(x.events)]) }),
  });
}
// «mayo de 2029»: el mes en que se llenaría la base al ritmo actual.
function fullWhen(sys, T) {
  if (!ok(sys.days_to_full)) return '—';
  const d = addD(T, Math.min(+sys.days_to_full, 3650));
  return MESL[+d.slice(5, 7) - 1] + ' de ' + d.slice(0, 4);
}
const quant = (xs, q) => { const s = xs.filter(ok).map(Number).sort((a, b) => a - b); if (!s.length) return null; const i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
// Lo que el panel revisa solo. state: ok, warn (revisar) o bad (falla).
function sysChecks(sys, T) {
  const det = sys.detail || {};
  const out = [];
  const mins = (t) => (t ? (Date.now() - new Date(t)) / 60000 : Infinity);
  const cron = det.cron_24h || {};
  const lastRun = sys.cron_last && sys.cron_last.at;
  const cronState = num(cron.failed) > 0 || num(sys.cron_failed_24h) > 0 || (sys.cron_last && sys.cron_last.status !== 'succeeded') ? 'bad' : mins(lastRun) > 15 ? 'bad' : 'ok';
  out.push({ key: 'cron', state: cronState, title: 'Actualización automática', value: N(cron.runs) + ' pasadas', foot: 'en 24 h · ' + N(num(cron.failed)) + ' fallas', sub: cronState === 'ok' ? 'pg_cron revisa cada ' + (sys.schedule_min || 5) + ' min. Última: ' + AGO(lastRun) + '.' : lastRun ? 'La última corrió ' + AGO(lastRun) + (sys.cron_last.status !== 'succeeded' ? ' y falló' : '') + '. Revisa cron.job_run_details en Supabase.' : 'No hay registro de pg_cron. ¿Se corrió v26?' });
  const evM = mins(det.last_event_at);
  const evState = evM < 6 * 60 ? 'ok' : evM < 24 * 60 ? 'warn' : 'bad';
  out.push({ key: 'ingest', state: evState, title: 'Llegada de eventos', value: AGO(det.last_event_at), foot: 'último lote · ' + N(det.today_events) + ' eventos hoy', sub: evState === 'ok' ? N(det.today_installs) + ' instalaciones enviaron datos hoy.' : 'Puede ser normal de madrugada. Si sigue así de día, la app no está enviando: revisa la última versión.' });
  const lat = det.latency || {};
  const p50h = ok(lat.p50_min) ? lat.p50_min / 60 : null;
  const latState = p50h == null ? 'none' : p50h < 6 ? 'ok' : p50h < 24 ? 'warn' : 'bad';
  out.push({ key: 'latency', state: latState, title: 'Retraso de los eventos', value: FH(p50h), foot: 'mediana · p90 ' + FH(ok(lat.p90_min) ? lat.p90_min / 60 : null), sub: P(lat.pct_over_1h) + ' llega con más de 1 h de retraso (7 días): la app manda lo pendiente cuando se vuelve a abrir. Hasta entonces, el panel no lo ve.' });
  const used = sys.db_limit_bytes ? (num(sys.db_bytes) / num(sys.db_limit_bytes)) * 100 : null;
  const spState = used == null ? 'none' : used < 70 ? 'ok' : used < 85 ? 'warn' : 'bad';
  out.push({ key: 'space', state: spState, title: 'Espacio en la base', value: P(r1(used)), foot: MB(sys.db_bytes) + ' de ' + MB(sys.db_limit_bytes), sub: 'Crece ' + MB(num(sys.growth_per_day) * 30) + ' al mes; se llenaría hacia ' + fullWhen(sys, T) + '.' });
  const loads = (det.loads || []).filter((l) => mins(l.at) < 7 * 1440);
  const p50 = quant(loads.map((l) => l.data_ms), 0.5);
  const ldState = p50 == null ? 'none' : p50 < 3000 ? 'ok' : p50 < 6000 ? 'warn' : 'bad';
  out.push({ key: 'speed', state: ldState, title: 'Velocidad del panel', value: p50 == null ? 'Sin datos' : MS(p50), foot: p50 == null ? 'se mide en cada visita' : 'mediana 7 días · ' + N(loads.length) + ' visitas', sub: 'Hasta ver los datos de Supabase en el navegador. Antes de v26 cada visita pedía ~58 consultas de 0,6 a 4,4 s cada una.' });
  const al = det.alerts;
  if (al) {
    const th = al.thresholds || {};
    const last = (al.sends || []).find((x) => x.status != null);
    const failed = last && !(last.status >= 200 && last.status < 300);
    const cronOk = al.cron_last && al.cron_last.status === 'succeeded' && mins(al.cron_last.at) < 25;
    const open = (al.alerts || []).filter((a) => !a.closed_at).length;
    const st = !al.key || !al.enabled ? 'warn' : failed || !cronOk ? 'bad' : 'ok';
    out.push({ key: 'alerts', state: st, title: 'Alertas por correo', value: !al.key ? 'Sin activar' : !al.enabled ? 'Apagadas' : open ? N(open) + (open === 1 ? ' abierta' : ' abiertas') : 'Activas', foot: N((al.recipients || []).length) + ((al.recipients || []).length === 1 ? ' destinatario' : ' destinatarios') + ' · cada 10 min',
      sub: !al.key ? 'Falta guardar la llave de Resend en Supabase (Vault, «analytics_alert_key»). Mientras tanto, las fallas sólo se ven aquí.' : !al.enabled ? 'Están apagadas en analytics_alert_config.' : failed ? 'El último correo no salió: ' + (last.error || 'Resend respondió ' + last.status) + '.' : !cronOk ? 'El job «analytics-alerts» de pg_cron no corrió en los últimos 25 min.' : 'Avisan si se detiene la actualización, si no llega ningún evento en ' + (th.ingest_hours || 18) + ' h o si la base pasa del ' + (th.space_pct || 80) + ' %.' });
  }
  out.push({ key: 'backup', state: 'warn', title: 'Copias de seguridad', value: 'Ninguna', foot: 'plan Free de Supabase', sub: 'Supabase no guarda copias en el plan Free. Opciones: plan Pro (US$25/mes, copia diaria) o una copia semanal automática.' });
  return out;
}
const CHK = { ok: { kicker: 'Bien', tone: 'dark' }, warn: { kicker: 'Revisar', tone: 'orange' }, bad: { kicker: 'Falla', tone: 'orange' }, none: { kicker: 'Sin datos', tone: 'dark' } };

// Alertas por correo (v29): lo que se avisó y a quién.
const ALK = { open: 'Nueva falla', reminder: 'Recordatorio', resolved: 'Resuelta', test: 'Prueba' };
function alertCard(al) {
  if (!al) return tiles({ id: 'alerts', title: 'Alertas por correo', sub: 'Corre sql/altanto_analytics_v29_alertas.sql en Supabase.', items: [] });
  const list = al.alerts || [], sends = al.sends || [];
  const to = al.recipients || [];
  const sent = (x) => x.status >= 200 && x.status < 300;
  return table({ id: 'alerts', wide: true, title: 'Alertas por correo', meta: 'revisa cada 10 min', show: 6, minW: '560px',
    sub: !al.key ? 'Todavía no se mandan: falta guardar la llave de Resend en Supabase. Lo que falle igual queda anotado aquí.'
      : 'Llegan a ' + (to.length ? to.join(', ') : 'nadie') + (al.to_admins ? ' (los administradores)' : '') + '. Un correo cuando algo empieza a fallar, un recordatorio cada ' + ((al.thresholds || {}).reminder_hours || 24) + ' h si sigue y otro cuando se resuelve.',
    action: al.key ? { act: 'alert-test', label: 'Mandar correo de prueba' } : null,
    cols: [{ label: 'Empezó', align: 'left', w: 'minmax(110px,1.2fr)' }, { label: 'Qué pasó', align: 'left', w: 'minmax(180px,2.4fr)' }, { label: 'Estado', align: 'left' }, { label: 'Correos' }],
    rows: list.length ? list.map((a) => [{ v: fd(limaDay(a.opened_at)) + ' ' + HM(a.opened_at), fw: 500 }, a.title, a.closed_at ? { v: 'Resuelta · duró ' + FH((new Date(a.closed_at) - new Date(a.opened_at)) / 3600e3) } : { v: 'Abierta', color: 'var(--neg)', fw: 600 }, N(a.sent_count)])
      : [[{ v: '—', fw: 500 }, { v: 'Nada falló desde que se activaron', color: 'var(--text3)' }, '', '']],
    detail: !sends.length ? null : table({ id: 'alerts-d', show: Infinity, minW: '560px', cols: [{ label: 'Cuándo', align: 'left', w: 'minmax(110px,1.2fr)' }, { label: 'Tipo', align: 'left' }, { label: 'Para', align: 'left', w: 'minmax(150px,1.6fr)' }, { label: 'Resultado', align: 'left', w: 'minmax(150px,1.8fr)' }],
      rows: sends.map((x) => [{ v: fd(limaDay(x.at)) + ' ' + HM(x.at), fw: 500 }, ALK[x.kind] || x.kind, x.recipient, x.status == null ? 'pendiente' : sent(x) ? 'Enviado' : { v: 'No salió: ' + (x.error || x.status), color: 'var(--neg)' }]) }),
    dtitle: 'Correos enviados' });
}

function sistema(ctx) {
  const T = ctx.today, sys = ctx.D._system;
  if (!sys) return { kpis: [], cards: [tiles({ id: 'checks', wide: true, title: 'Sin datos del sistema', sub: 'Corre sql/altanto_analytics_v27_sistema.sql y v28_monitoreo.sql en Supabase y toca Actualizar.', items: [] })] };
  const det = sys.detail || {};
  const checks = sysChecks(sys, T);
  const bad = checks.filter((c) => c.state === 'bad').length, warn = checks.filter((c) => c.state === 'warn').length;
  // Últimas 48 horas y últimos 30 días, aunque no haya llegado nada.
  const hk = Array.from({ length: 48 }, (_, i) => limaHour(Date.now() - (47 - i) * 3600e3));
  const hm = new Map((det.hourly || []).map((x) => [x.h, x]));
  const hl = (k) => fd(k.slice(0, 10)) + ' ' + k.slice(11, 13) + ':00';
  const dk = Array.from({ length: 30 }, (_, i) => addD(T, i - 29));
  const dm = new Map((det.daily || []).map((x) => [String(x.day).slice(0, 10), x]));
  const loads = det.loads || [];
  const ld = new Map();
  loads.forEach((l) => { const d = limaDay(l.at); (ld.get(d) || ld.set(d, []).get(d)).push(l); });
  const ldq = (d, q) => { const xs = ld.get(d); return xs ? quant(xs.map((l) => l.data_ms), q) : null; };
  const p50_7 = quant(loads.filter((l) => Date.now() - new Date(l.at) < 7 * 864e5).map((l) => l.data_ms), 0.5);
  const local = loads.filter((l) => ok(l.first_ms) && ok(l.data_ms) && l.first_ms < l.data_ms);
  const log = det.refresh_log || [];
  const ORG = { auto: 'Automática', panel: 'Desde el panel' };
  return {
    kpis: [
      kpi('Estado', bad ? N(bad) + ' con falla' : warn ? N(warn) + ' por revisar' : 'Todo bien', bad + warn ? checks.filter((c) => c.state === 'bad' || c.state === 'warn').map((c) => c.title).join(' · ') : 'todos los chequeos', bad ? 'var(--neg)' : warn ? 'var(--accent)' : 'var(--pos)'),
      kpi('Última revisión', HM(sys.checked_at || sys.refreshed_at), AGO(sys.checked_at || sys.refreshed_at) + ' · cada ' + (sys.schedule_min || 5) + ' min'),
      kpi('Último evento recibido', AGO(det.last_event_at), HM(det.last_event_at)),
      kpi('Eventos hoy', N(det.today_events), N(det.today_installs) + ' instalaciones enviaron'),
      kpi('Carga del panel', p50_7 == null ? '—' : MS(p50_7), 'mediana 7 días'),
      kpi('Espacio usado', P(r1(sys.db_limit_bytes ? (num(sys.db_bytes) / num(sys.db_limit_bytes)) * 100 : null)), MB(sys.db_bytes) + ' de ' + MB(sys.db_limit_bytes)),
    ],
    cards: [
      tiles({ id: 'checks', wide: true, title: 'Chequeos', sub: 'Lo que el panel revisa solo cada vez que se abre. En naranja, lo que hay que mirar.', meta: N(checks.length) + ' chequeos',
        items: checks.map((c) => ({ kicker: CHK[c.state].kicker, title: c.title, sub: c.sub, value: c.value, foot: c.foot, tone: CHK[c.state].tone })),
        detail: table({ id: 'checks-d', show: Infinity, minW: '560px', cols: [{ label: 'Chequeo', align: 'left', w: 'minmax(150px,1.2fr)' }, { label: 'Estado', align: 'left' }, { label: 'Valor' }, { label: 'Qué quiere decir', align: 'left', w: 'minmax(220px,2.6fr)' }], rows: checks.map((c) => [{ v: c.title, fw: 500 }, { v: CHK[c.state].kicker, color: c.state === 'bad' ? 'var(--neg)' : c.state === 'warn' ? 'var(--c-orange)' : 'var(--text)' }, c.value, c.sub]) }) }),
      bars(ctx, { id: 'ingest-hour', size: 'lg', title: 'Eventos recibidos por hora', sub: 'Últimas 48 horas, hora de Lima. Cada barra es lo que llegó de la app en esa hora.', meta: '48 h', big: N(hk.reduce((a, k) => a + num(hm.get(k) && hm.get(k).events), 0)), bigSub: 'eventos en 48 h', klabel: 'Hora', keys: hk, xlab: hl,
        tipFn: (k) => { const x = hm.get(k); return hl(k) + ' · ' + N(x ? x.events : 0) + ' eventos · ' + N(x ? x.installs : 0) + ' instalaciones'; },
        series: [{ label: 'Eventos', c: COL.blue, get: (k) => num(hm.get(k) && hm.get(k).events) }] }),
      rank({ id: 'latency', size: 'sm', title: 'Retraso de los eventos', sub: 'De que pasa algo en la app a que llega aquí. Últimos 7 días.', fmt: (v) => FH(v / 60), sort: false,
        items: [{ label: 'Mediana', value: num(det.latency && det.latency.p50_min), c: COL.ink }, { label: 'p90', value: num(det.latency && det.latency.p90_min), c: COL.a }],
        detail: null }),
      bars(ctx, { id: 'ingest-day', title: 'Eventos recibidos por día', sub: 'Últimos 30 días. Si un día cae mucho sin razón, la app dejó de enviar.', meta: '30 días', keys: dk, xlab: fd,
        tipFn: (d) => { const x = dm.get(d); return fd(d) + ' · ' + N(x ? x.events : 0) + ' eventos · ' + N(x ? x.installs : 0) + ' instalaciones'; },
        series: [{ label: 'Eventos', c: COL.ink, get: (d) => num(dm.get(d) && dm.get(d).events) }],
        detail: table({ id: 'ingest-day-d', show: Infinity, cols: [{ label: 'Día', align: 'left', w: 'minmax(96px,1.3fr)' }, { label: 'Eventos', bar: true }, { label: 'Instalaciones' }], rows: dk.slice().reverse().map((d) => { const x = dm.get(d); return [{ v: fd(d), fw: 500 }, nc(x ? x.events : 0), N(x ? x.installs : 0)]; }) }) }),
      bars(ctx, { id: 'panel-load', title: 'Tiempo de carga del panel', sub: 'Mediana por día hasta ver los datos de Supabase, medida en el navegador de cada administrador (sin guardar quién).', meta: N(loads.length) + ' visitas', fmt: MS, keys: dk, xlab: fd,
        big: p50_7 == null ? '' : MS(p50_7), bigSub: p50_7 == null ? '' : 'mediana 7 días' + (local.length ? ' · con lo guardado en el navegador, ' + MS(quant(local.map((l) => l.first_ms), 0.5)) : ''),
        tipFn: (d) => (ld.get(d) ? fd(d) + ' · ' + N(ld.get(d).length) + ' visitas · p50 ' + MS(ldq(d, 0.5)) + ' · p90 ' + MS(ldq(d, 0.9)) : fd(d) + ' · sin visitas'),
        series: [{ label: 'Mediana', c: COL.green, get: (d) => num(ldq(d, 0.5)) }],
        detail: table({ id: 'panel-load-d', show: Infinity, minW: '560px', cols: [{ label: 'Cuándo', align: 'left', w: 'minmax(110px,1.3fr)' }, { label: 'Primer dato' }, { label: 'De Supabase', bar: true }, { label: 'Al día' }, { label: 'Tamaño' }, { label: 'Actualización', align: 'left' }],
          rows: loads.map((l) => [{ v: fd(limaDay(l.at)) + ' ' + HM(l.at), fw: 500 }, MS(l.first_ms), { v: MS(l.data_ms), n: num(l.data_ms) }, MS(l.total_ms), ok(l.kb) ? N(l.kb) + ' KB' : '—', l.refresh === 'ok' ? 'procesó eventos nuevos' : l.refresh === 'fresh' ? 'no había nada nuevo' : l.refresh || '—']) }) }),
      spaceCard(ctx, sys),
      alertCard(det.alerts),
      table({ id: 'refresh-log', wide: true, title: 'Últimas actualizaciones de la caché', sub: 'Cada vez que Supabase procesó eventos nuevos. «Desde» es el primer día que recalculó; las completas rehacen lo de 30 días y las cohortes.', meta: '30 días',
        cols: [{ label: 'Cuándo', align: 'left', w: 'minmax(110px,1.3fr)' }, { label: 'Origen', align: 'left' }, { label: 'Eventos nuevos', bar: true }, { label: 'Desde' }, { label: 'Tipo', align: 'left' }, { label: 'Duración' }], minW: '560px', show: 8,
        rows: log.map((x) => [{ v: fd(limaDay(x.at)) + ' ' + HM(x.at), fw: 500 }, ORG[x.origin] || x.origin, nc(x.events), x.from_day ? fd(x.from_day) : '—', num(x.full_views) ? 'Completa' : 'Sólo lo nuevo', MS(x.ms)]) }),
    ],
  };
}

function build(id, ctx) {
  const D = ctx.D, st = ctx.start, days = ctx.days, R = ctx.range, T = ctx.today;
  const perDay = (rows, f) => { const m = group(rows, (x) => String(x.day).slice(0, 10), f); return (d) => m.get(d) || 0; };
  R_END = ctx.end || null;
  R_PICK = ctx.pick && ctx.pick.size ? ctx.pick : null;
  ctx.spec = audSpec(ctx.aud, D);
  const audL = R_PICK ? R_PICK.size + (R_PICK.size === 1 ? ' persona elegida' : ' personas elegidas') : audLabel(ctx.aud, D);
  if (id === 'bitacora') return bitacora(ctx);
  // Lectores, Pantallas y Caídas se dibujan aparte (js/lectores.js, js/pantallas.js, js/caidas.js).
  if (id === 'lectores' || id === 'pantallas' || id === 'pantallas2' || id === 'caidas') return { kpis: [], cards: [] };
  if (id === 'sistema') return sistema(ctx);
  const surveyed = (p) => ['s_matches', 's_min_after', 's_replaced', 's_pay', 's_fatal', 's_recommended'].some((k) => p.s[k] != null && p.s[k] !== '');

  if (id === 'hipotesis') {
    // Se mide al cierre del rango. Sólo cuenta quien empezó dentro de los 90 días cargados.
    const asOf = ctx.end, lo = addD(T, -89);
    const pop = people(D).filter((p) => inAud(p, ctx.spec) && p.start && p.start <= asOf && p.start >= lo);
    const hctx = Object.assign({}, ctx, { goalKey: (D.analytics_install_daily || []).some((x) => num(x.goals_created) > 0) ? 'goals_created' : 'goals_views' });
    const sc = HYP.map((h) => score(h, pop, asOf, hctx));
    const judged = sc.filter((s) => s.value != null);
    const passN = judged.filter((s) => s.pass).length;
    const inTest = pop.filter((p) => { const d = dayOf(p, asOf); return d >= 1 && d <= 14; }).length;
    const doneN = pop.filter((p) => ripe(p, 14, asOf)).length;
    const trend = HYP.filter((h) => h.trend);
    const TC = [COL.a, COL.blue, COL.green, COL.gold];
    // El avance empieza el día en que empezó la primera persona.
    const first = pop.reduce((a, p) => (!a || p.start < a ? p.start : a), null);
    const tdays = [];
    for (let d = first; d && d <= asOf; d = addD(d, 1)) tdays.push(d);
    const series = trend.map((h, i) => {
      const m = new Map(tdays.map((d) => { const ps = pop.filter((p) => p.start <= d); return [d, ps.length ? (ps.filter((p) => h.ev(p, d, hctx).v === true).length / ps.length) * 100 : 0]; }));
      return { label: h.code + ' · ' + h.name, c: TC[i % TC.length], get: (d) => m.get(d) };
    });
    const D14 = Array.from({ length: 14 }, (_, i) => i + 1);
    const goalNote = hctx.goalKey === 'goals_views' ? ' H9 usa las visitas a Metas mientras la app no mande «goal_created».' : '';
    return {
      kpis: [
        kpi('Hipótesis que se cumplen', judged.length ? passN + ' de ' + judged.length : '—', judged.length < HYP.length ? (HYP.length - judged.length) + ' sin resultado todavía' : 'todas medidas', judged.length && passN < judged.length ? 'var(--warn)' : null),
        kpi('Personas medidas', N(pop.length), audL + ' · al ' + fd(asOf)),
        kpi('En sus 14 días', N(inTest), 'todavía en la prueba'),
        kpi('Terminaron los 14 días', N(doneN), pop.length ? P(r1((doneN / pop.length) * 100)) + ' de las personas' : '—'),
        kpi('Encuestas respondidas', N(pop.filter(surveyed).length), 'de ' + N(pop.length)),
      ],
      cards: HYP.map((h) => hypCard(h, pop, asOf, hctx)).concat([
        // Con su propio ctx.days, para que el detalle ponga lo más reciente arriba.
        bars(Object.assign({}, ctx, { days: tdays }), { id: 'h-trend', wide: true, area: true, top: 100, title: 'Cómo avanzan día a día', sub: 'De las personas que ya habían empezado, cuántas lo lograron hasta ese día. Metas: H0 60 %, H2 80 %, H3 60 %, H9 50 %.' + goalNote, keys: tdays, fmt: (v) => P(r1(v)), tipFn: (d, v) => fd(d) + ' · ' + trend.map((h, i) => h.code + ' ' + P(r1(v[i]))).join(' · '), series }),
        table({ id: 'h-days', wide: true, heatAll: true, strip: true, show: 12, minW: '860px', title: 'Sesiones con acción por día de la prueba', sub: 'Una fila por persona; D1 es su primer día. Más intenso, más sesiones; «·» es un día sin ninguna y el vacío, un día que aún no llega.',
          cols: [{ label: 'Persona', align: 'left', w: 'minmax(110px,1.6fr)' }].concat(D14.map((n) => ({ label: 'D' + n, heat: true, align: 'center', w: 'minmax(34px,.5fr)' }))).concat([{ label: 'Total', bar: true, w: 'minmax(56px,.8fr)' }]),
          rows: pop.slice().sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0)).map((p) => [{ v: pname(p), fw: 500 }].concat(D14.map((n) => { const d = relD(p, n); if (d > asOf) return { v: '' }; const v = num((p.days.get(d) || {}).action_sessions); return v ? { v: N(v), n: v } : { v: '·', color: 'var(--text3)' }; })).concat([nc(span(p, 1, 14, 'action_sessions', asOf))])) }),
      ]),
    };
  }

  if (id === 'testers') {
    // La lista de abajo muestra a todos; lo demás sigue al filtro de audiencia.
    const all = people(D);
    const pop = all.filter((p) => inAud(p, ctx.spec));
    const Ts = pop.filter((p) => p.tester), Os = pop.filter((p) => !p.tester);
    const testG = groupsOf(D).filter((g) => g.is_test);
    const unclassified = all.filter((p) => p.group === NONE).length;
    const actIn = (p, a, b) => { let n = 0; p.days.forEach((x, d) => { if (d >= a && d <= b && num(x.events) > 0) n++; }); return n; };
    const act7 = (ps) => ps.filter((p) => actIn(p, addD(ctx.end, -6), ctx.end) > 0).length;
    const perAct = (ps) => { const m = new Map(); ps.forEach((p) => p.days.forEach((x, d) => { if (num(x.events) > 0) m.set(d, (m.get(d) || 0) + 1); })); return (d) => m.get(d) || 0; };
    const inRng = (p, k) => { let s = 0; p.days.forEach((x, d) => { if (d >= st && d <= ctx.end) s += num(x[k]); }); return s; };
    const noProfile = Ts.filter((p) => !p.persona || !ok(p.age) || !p.gender).length;
    const act = pop.filter((p) => p.group !== NONE || actIn(p, st, ctx.end) > 0).map((p) => ({ p, ad: actIn(p, st, ctx.end), ses: inRng(p, 'sessions') })).sort((a, b) => b.p.tester - a.p.tester || b.ses - a.ses);
    const cnt = (f) => items(group(Ts, f, () => 1));
    const gOrder = allGroupIds(D), rOrder = allRefIds(D);
    const byGroup = gOrder.map((g) => ({ label: gLabel(D, g), value: pop.filter((p) => p.group === g).length, c: gColor(D, g) }));
    const byRef = rOrder.map((r, i) => ({ label: rLabel(D, r), value: pop.filter((p) => p.ref === r && p.group !== NONE).length, c: r === NONE ? 'var(--c-sand)' : GPAL[i % GPAL.length] }));
    return {
      kpis: [
        kpi('Sin clasificar', N(unclassified), unclassified ? 'de ' + N(all.length) + ' instalaciones · ponles grupo abajo' : 'todas las instalaciones tienen grupo', unclassified ? 'var(--warn)' : null),
        kpi('Testers', N(Ts.length), testG.map((g) => g.label + ': ' + N(Ts.filter((p) => p.group === g.id).length)).join(' · ') || 'en la audiencia'),
        kpi('Testers activos', N(act7(Ts)), '7 días al ' + fd(ctx.end)),
        kpi('Testers sin perfil', N(noProfile), 'falta persona, edad o género', noProfile ? 'var(--warn)' : null),
        kpi('Encuestas respondidas', N(Ts.filter(surveyed).length), 'de ' + N(Ts.length) + ' testers'),
      ],
      cards: [
        roster({ id: 'roster', wide: true, title: 'Instalaciones', sub: 'Elige el grupo y quién la recomendó; se guarda al momento. Editar abre su perfil y su encuesta. Cada tester ve el inicio de su ID en Configuración › Ayuda › «Enviar estadísticas ahora».' }, all, D),
        mix({ id: 't-group', size: 'sm', title: 'Por grupo', sub: audL, bigSub: 'personas', sort: false, show: 8, items: byGroup }),
        mix({ id: 't-ref', size: 'sm', title: 'Recomendados por', sub: 'Personas con grupo, en la audiencia.', bigSub: 'personas', sort: false, show: 8, items: byRef }),
        mix({ id: 't-persona', size: 'sm', title: 'Testers por user persona', bigSub: 'testers', items: cnt((p) => p.persona || 'Sin persona') }),
        bars(ctx, { id: 't-active', size: 'lg', area: true, title: 'Activos por día', sub: 'Personas de la audiencia con al menos un evento: testers contra el resto.', keys: days, tipFn: (d, v) => fd(d) + ' · ' + N(v[0]) + ' testers · ' + N(v[1]) + ' resto', series: [{ label: 'Testers', c: COL.a, get: perAct(Ts) }, { label: 'Resto', c: COL.blue, get: perAct(Os) }] }),
        mix({ id: 't-iphone', size: 'sm', title: 'Testers por iPhone', bigSub: 'testers', items: cnt((p) => p.iphone || 'Sin dato') }),
        table({ id: 't-activity', wide: true, show: 10, minW: '1080px', title: 'Actividad por persona', sub: audL + ' del ' + fd(st) + ' al ' + fd(ctx.end) + '. «Con acción»: sesiones en las que registró o revisó algo. «De valor»: clasificar, reglas, metas, asistente…',
          cols: [{ label: 'Persona', align: 'left', w: 'minmax(110px,1.4fr)' }, { label: 'Grupo', align: 'left', w: 'minmax(80px,.8fr)' }, { label: 'Recomendó', align: 'left', w: 'minmax(70px,.7fr)' }, { label: 'User persona', align: 'left', w: 'minmax(96px,1.1fr)' }, { label: 'iPhone', align: 'left', w: 'minmax(100px,1.1fr)' }, { label: 'Días activos', bar: true }, { label: 'Sesiones' }, { label: 'Con acción', heat: true }, { label: 'De valor' }, { label: 'Gastos del correo' }, { label: 'Minutos' }, { label: 'Errores' }, { label: 'Último día', w: 'minmax(70px,.8fr)' }],
          rows: act.map(({ p, ad, ses }) => [{ v: pname(p), fw: 500 }, { v: gLabel(D, p.group), color: p.group === NONE ? 'var(--text3)' : 'var(--text)' }, p.ref === NONE ? '—' : rLabel(D, p.ref), p.persona || '—', p.iphone || '—', nc(ad), N(ses), nc(inRng(p, 'action_sessions')), N(inRng(p, 'value_actions')), N(inRng(p, 'email_movements')), N(r1(inRng(p, 'minutes'))), { v: N(inRng(p, 'errors')), color: inRng(p, 'errors') ? 'var(--warn)' : 'var(--text)' }, fd(p.last)]) }),
        mix({ id: 't-age', size: 'md', title: 'Testers por edad', bigSub: 'testers', items: cnt((p) => ageBand(p.age) || 'Sin edad') }),
        mix({ id: 't-gender', size: 'md', title: 'Testers por género', bigSub: 'testers', items: cnt((p) => lab('gender', p.gender || null).replace('—', 'Sin dato')) }),
      ],
    };
  }

  if (id === 'resumen') {
    const da = inR(D.analytics_daily_active, st); const dam = byDay(da);
    const lastDay = da.map((x) => String(x.day).slice(0, 10)).sort().pop();
    const last = lastDay ? dam.get(lastDay) : null;
    const avg = da.length ? sum(da, 'active_installs') / da.length : null;
    const avgPro = da.length ? sum(da, 'active_pro') / da.length : null;
    const upTo = (rows, k) => latest((rows || []).filter((x) => String(x[k]).slice(0, 10) <= ctx.end), k);
    const wk = upTo(D.analytics_weekly_active, 'week'); const mo = upTo(D.analytics_monthly_active, 'month');
    const ni = inR(D.analytics_new_installs_daily, st); const nim = byDay(ni);
    const act = sum(da, 'active_installs');
    const weeks = (D.analytics_weekly_active || []).map((x) => String(x.week).slice(0, 10)).sort().slice(-12);
    const wkm = new Map((D.analytics_weekly_active || []).map((x) => [String(x.week).slice(0, 10), x]));
    const src = inR(D.analytics_open_sources_daily, st);
    const hours = new Map((D.analytics_open_hours_30d || []).map((x) => [num(x.hour), num(x.opens)]));
    const peak = [...hours.entries()].sort((a, b) => b[1] - a[1])[0];
    const dv = (d, k) => num(dam.get(d) && dam.get(d)[k]);
    return {
      kpis: [
        kpi('DAU', N(last && last.active_installs), last ? fd(lastDay) + (lastDay === T ? ', en curso' : '') + ' · promedio ' + N0(avg) : '—'),
        kpi('WAU', N(wk && wk.active_installs), wk ? 'semana del ' + fd(wk.week) : 'esa semana no está cargada'),
        kpi('MAU', N(mo && mo.active_installs), mo ? MESL[+String(mo.month).slice(5, 7) - 1] : 'ese mes no está cargado'),
        kpi('Pro activos por día', N0(avgPro), avg ? P(Math.round((avgPro / avg) * 1000) / 10) + ' de los activos' : '—', null, avgPro),
        kpi('Instalaciones nuevas', N(sum(ni, 'new_users')), 'en ' + R + ' días'),
        kpi('Sesiones por persona', act ? N(Math.round((sum(da, 'sessions') / act) * 10) / 10) : '—', 'por día activo', null, act ? sum(da, 'sessions') / act : null),
      ],
      cards: [
        bars(ctx, { id: 'dau', size: 'lg', area: true, avgLine: true, title: 'Usuarios activos por día', sub: 'Instalaciones distintas con al menos un evento.', big: N0(avg), bigSub: 'activos por día en promedio', keys: days, tipFn: (d, v) => fd(d) + ' · ' + N(v[0]) + ' activos · ' + N(v[1]) + ' Pro', series: [{ label: 'Activos', c: COL.a, get: (d) => dv(d, 'active_installs') }, { label: 'Pro', c: COL.gold, get: (d) => dv(d, 'active_pro') }] }),
        gauge({ id: 'pro-share', title: 'Pro entre los activos', value: avg ? (avgPro / avg) * 100 : null, caption: 'de los activos de cada día son Pro', rows: [{ label: 'Pro por día', value: N0(avgPro), c: COL.gold }, { label: 'Gratis por día', value: avg ? N0(avg - avgPro) : '—', c: '#fff' }],
          dtitle: 'Día por día', detail: table({ id: 'pro-share-d', show: Infinity, cols: [{ label: 'Día', align: 'left', w: 'minmax(96px,1.3fr)' }, { label: 'Activos', bar: true }, { label: 'Pro' }, { label: '% Pro', heat: true }], rows: days.slice().reverse().filter((d) => dam.has(d)).map((d) => [{ v: fd(d), fw: 500 }, nc(dv(d, 'active_installs')), N(dv(d, 'active_pro')), pctCell(pct(dv(d, 'active_pro'), dv(d, 'active_installs')))]) }) }),
        bars(ctx, { id: 'installs', title: 'Instalaciones nuevas', sub: 'Las que ya usaban la app antes de la analítica cuentan aparte.', big: N(sum(ni, 'new_users')), bigSub: 'nuevas · ' + N(sum(ni, 'installs')) + ' en total', keys: days, series: [{ label: 'Nuevas', c: COL.a, get: (d) => num(nim.get(d) && nim.get(d).new_users) }, { label: 'Ya la usaban', c: COL.mute, get: (d) => num(nim.get(d) && nim.get(d).existing_users_updated) }] }),
        bars(ctx, { id: 'wau', title: 'Activos por semana', sub: 'WAU. La semana empieza el lunes.', meta: '12 semanas', klabel: 'Semana', keys: weeks, xlab: (w) => fd(w), tipFn: (w, v) => 'Semana del ' + fd(w) + ' · ' + N(v[0] + v[1]) + ' activos · ' + N(v[1]) + ' Pro', series: [{ label: 'Gratis', c: COL.ink, get: (w) => { const x = wkm.get(w); return x ? num(x.active_installs) - num(x.active_pro) : 0; } }, { label: 'Pro', c: COL.gold, get: (w) => num(wkm.get(w) && wkm.get(w).active_pro) }] }),
        mix({ id: 'sources', title: 'Qué trae a la gente de vuelta', sub: 'Aperturas por origen.', bigSub: 'aperturas en ' + R + ' días', items: items(group(src, (x) => x.source, (x) => x.opens), 'src') }),
        bars(ctx, { id: 'hours', area: true, title: 'Hora de apertura', sub: 'Aperturas por hora, en hora de Lima.', meta: '30 días', big: peak ? peak[0] + ':00' : '', bigSub: 'la hora con más aperturas', klabel: 'Hora', keys: [...Array(24).keys()], xlab: (h) => h + ' h', tipFn: (h, v) => h + ':00 – ' + h + ':59 · ' + N(v[0]) + ' aperturas', series: [{ label: 'Aperturas', c: COL.blue, get: (h) => hours.get(h) || 0 }] }),
      ],
    };
  }

  if (id === 'activacion') {
    const c16 = monday(addD(T, -7 * 15));
    const rc = (D.analytics_retention_cohorts || []).filter((x) => String(x.cohort_week).slice(0, 10) >= c16).sort((a, b) => (a.cohort_week < b.cohort_week ? 1 : -1));
    const w = (k) => { const xs = rc.filter((x) => ok(x[k])); const n = sum(xs, 'installs'); return n ? Math.round((xs.reduce((a, x) => a + num(x[k]) * num(x.installs), 0) / n) * 10) / 10 : null; };
    const fun = inR(D.analytics_onboarding_funnel, monday(st), 'cohort_week');
    const steps = new Map();
    fun.forEach((x) => { const s = steps.get(x.step) || { step: x.step, o: num(x.step_order), n: 0 }; s.n += num(x.installs); steps.set(x.step, s); });
    const first = (steps.get('slide_1') || {}).n || Math.max(0, ...[...steps.values()].map((s) => s.n));
    const fin = (steps.get('finished') || {}).n;
    const stepList = [...steps.values()].sort((a, b) => a.o - b.o);
    const nt = inR(D.analytics_notifications_daily, st);
    const sent = group(nt, (x) => x.type, (x) => x.sent);
    return {
      kpis: [
        kpi('Retención D1', P(w('d1_pct')), 'volvió al día siguiente · 16 semanas'),
        kpi('Retención D7', P(w('d7_pct')), 'volvió del día 7 al 13 · 16 semanas'),
        kpi('Retención D30', P(w('d30_pct')), 'volvió del día 30 al 59 · 16 semanas'),
        kpi('Terminan el onboarding', first ? P(Math.round((fin / first) * 1000) / 10) : '—', first ? N(fin) + ' de ' + N(first) : '—'),
      ],
      cards: [
        rank({ id: 'funnel', size: 'lg', title: 'Embudo del onboarding', sub: 'Instalaciones nuevas de las cohortes del rango, por paso.', meta: 'desde el lun ' + fd(monday(st)), sort: false, show: 11, max: first, items: stepList.map((s) => ({ label: lab('step', s.step), value: s.n, note: first ? P(Math.round((s.n / first) * 1000) / 10) : '' })) }),
        gauge({ id: 'onb', title: 'Terminan el onboarding', value: first ? (fin / first) * 100 : null, caption: 'de quienes vieron la primera pantalla', rows: [{ label: 'Empezaron', value: N(first), c: '#fff' }, { label: 'Terminaron', value: N(fin), c: COL.gold }],
          detail: table({ id: 'onb-d', show: Infinity, cols: [{ label: 'Paso', align: 'left', w: 'minmax(140px,2fr)' }, { label: 'Instalaciones', bar: true }, { label: '% del inicio', heat: true }], rows: stepList.map((s) => [{ v: lab('step', s.step), fw: 500 }, nc(s.n), pctCell(pct(s.n, first))]) }) }),
        table({ id: 'retention', wide: true, show: 8, title: 'Retención por cohorte', sub: 'Por semana de instalación. Más intenso, más gente volvió. «—» cuando la cohorte aún es muy joven para medirlo.', meta: '16 semanas', cols: [{ label: 'Semana', align: 'left', w: 'minmax(90px,1.4fr)' }, { label: 'Instalaciones', bar: true }, { label: 'D1', heat: true }, { label: 'D7', heat: true }, { label: 'D30', heat: true }], rows: rc.map((x) => [{ v: 'Lun ' + fd(x.cohort_week), fw: 500 }, nc(x.installs), pctCell(x.d1_pct), pctCell(x.d7_pct), pctCell(x.d30_pct)]) }),
        rank({ id: 'milestones', title: 'Hitos de activación', sub: 'Parte de las instalaciones nuevas que llegó a cada hito y en cuánto tiempo (mediana).', meta: 'desde siempre', max: 100, fmt: P, c: COL.blue, items: (D.analytics_activation_milestones || []).map((x) => ({ label: lab('ms', x.milestone), value: num(x.pct_of_new_installs), note: FH(num(x.median_hours)) })) }),
        rank({ id: 'notifs', tone: 'dark', title: 'Notificaciones abiertas', sub: 'Sólo los avisos de importados se cuentan también al enviarse.', items: items(group(nt, (x) => x.type, (x) => x.opened), 'notif', (k) => ({ note: sent.get(k) ? 'de ' + N(sent.get(k)) + ' enviadas' : '' })) }),
      ],
    };
  }

  if (id === 'uso') {
    const sc = inR(D.analytics_screens_daily, st);
    const views = group(sc, (x) => x.screen, (x) => x.views), mins = group(sc, (x) => x.screen, (x) => x.minutes);
    const dauDays = sum(inR(D.analytics_daily_active, st), 'active_installs');
    const mmb = D.analytics_max_months_back_30d || [];
    const mbTot = sum(mmb, 'installs'), mb3 = sum(mmb.filter((x) => num(x.max_months_back) >= 3), 'installs');
    const mbm = new Map(mmb.map((x) => [num(x.max_months_back), num(x.installs)]));
    const mbKeys = [...Array(Math.max(7, ...mmb.map((x) => num(x.max_months_back) + 1))).keys()];
    const fu = inR(D.analytics_feature_usage_daily, st);
    const tapsR = inR(D.analytics_taps_daily, st), nav = inR(D.analytics_navigation_daily, st);
    return {
      kpis: [
        kpi('Visitas a pantallas', N(sum(sc, 'views')), 'sin continuaciones'),
        kpi('Minutos en la app', N0(sum(sc, 'minutes')), 'en ' + R + ' días'),
        kpi('Minutos por persona', dauDays ? N(Math.round((sum(sc, 'minutes') / dauDays) * 10) / 10) : '—', 'por día activo', null, dauDays ? sum(sc, 'minutes') / dauDays : null),
        kpi('Miran ≥ 3 meses atrás', mbTot ? P(Math.round((mb3 / mbTot) * 1000) / 10) : '—', '30 días'),
        kpi('Funciones usadas', N(new Set(fu.map((x) => x.feature)).size), 'distintas'),
      ],
      cards: [
        rank({ id: 'screens', title: 'Pantallas más vistas', sub: 'Visitas, sin contar la vuelta desde segundo plano.', items: items(views, null, (k) => ({ note: MIN(Math.round(mins.get(k) || 0)) })) }),
        rank({ id: 'screen-min', title: 'Tiempo por pantalla', sub: 'Minutos sumados, incluidas las continuaciones.', c: COL.blue, fmt: (v) => MIN(Math.round(v)), items: items(mins) }),
        rank({ id: 'taps', title: 'Dónde se toca más', sub: 'Toques por destino.', items: items(group(tapsR, (x) => x.target, (x) => x.taps), null, (k) => ({ note: N(sum(tapsR.filter((x) => x.target === k), 'installs')) + ' pers·día' })) }),
        rank({ id: 'nav', tone: 'dark', title: 'Pestañas y secciones', sub: 'Cambios de pestaña y de la píldora.', items: items(group(nav, (x) => (x.event === 'tab_select' ? 'Pestaña · ' : 'Sección · ') + x.target, (x) => x.selects)) }),
        rank({ id: 'discovery', title: 'Descubrimiento de funciones', sub: 'Parte de las instalaciones que usó cada función alguna vez, y en cuántos días (mediana).', meta: 'desde siempre', max: 100, fmt: P, c: COL.green, items: (D.analytics_feature_discovery || []).map((x) => ({ label: x.feature, value: num(x.pct_of_installs), note: ok(x.median_days_to_discover) ? N(x.median_days_to_discover) + ' d' : '' })) }),
        rank({ id: 'features', title: 'Uso de funciones', sub: 'Cada uso cuenta.', items: items(group(fu, (x) => x.feature, (x) => x.uses)) }),
        bars(ctx, { id: 'monthsback', title: 'Cuántos meses atrás se mira', sub: 'Lo más lejos que llegó cada persona.', meta: '30 días', klabel: 'Meses atrás', keys: mbKeys, xlab: (m) => (m === 0 ? 'este mes' : m + ' m'), tipFn: (m, v) => (m === 0 ? 'Sólo este mes' : m + (m === 1 ? ' mes' : ' meses') + ' atrás') + ' · ' + N(v[0]) + ' personas', series: [{ label: 'Personas', c: COL.blue, get: (m) => mbm.get(m) || 0 }] }),
        mix({ id: 'chartmode', title: 'Modo del gráfico del Resumen', sub: 'Días, Semanas o Meses.', meta: '30 días', bigSub: 'elecciones', items: (D.analytics_chart_modes_30d || []).map((x) => ({ label: x.mode, value: num(x.choices), note: N(x.installs) + ' personas' })) }),
        table({ id: 'mvcontrols', wide: true, title: 'Controles de Movimientos', sub: 'Mes, Tus cuentas, meses anteriores, pingüino y «Clasificar ›». «Todos» es elegir todos los meses; el % es lo clasificado del mes al tocar el pingüino.', meta: '30 días', cols: [{ label: 'Control', align: 'left', w: 'minmax(110px,1.4fr)' }, { label: 'Toques', bar: true }, { label: 'Personas' }, { label: 'Meses atrás' }, { label: 'Todos' }, { label: 'Ráfagas' }, { label: '% clasificado' }], minW: '600px', rows: (D.analytics_movements_controls_30d || []).slice().sort((a, b) => num(b.taps) - num(a.taps)).map((x) => [{ v: lab('ctrl', x.control), fw: 500 }, nc(x.taps), N(x.installs), N(x.avg_months_back), num(x.all_months) ? N(x.all_months) : '—', num(x.bursts) ? N(x.bursts) : '—', P(x.avg_pct_classified)]) }),
      ],
    };
  }

  if (id === 'correo') {
    const ph = inR(D.analytics_parser_health_daily, st);
    const d3 = addD(T, -2);
    const banks = new Map();
    ph.forEach((x) => { const b = banks.get(x.bank) || { ins: 0, dup: 0, miss: 0, tot: 0, miss3: 0, tot3: 0 }; const e = num(x.emails); b.tot += e; if (x.result === 'inserted') b.ins += e; if (x.result === 'duplicate') b.dup += e; if (x.result === 'amount_missing') b.miss += e; if (String(x.day).slice(0, 10) >= d3) { b.tot3 += e; if (x.result === 'amount_missing') b.miss3 += e; } banks.set(x.bank, b); });
    const bankList = [...banks.entries()].sort((a, b) => b[1].tot - a[1].tot);
    const tot = sum(ph, 'emails'), miss = sum(ph.filter((x) => x.result === 'amount_missing'), 'emails');
    const sr = inR(D.analytics_sync_runs_daily, st);
    const lat = inR(D.analytics_email_latency_daily, st);
    const latDay = new Map(); lat.forEach((x) => { const d = String(x.day).slice(0, 10); const a = latDay.get(d) || []; a.push(x); latDay.set(d, a); });
    const lp = (d, k) => { const xs = latDay.get(d); return xs ? wavg(xs, k, 'movements') : 0; };
    const acc = inR(D.analytics_accounts_daily, st);
    const revoked = sum(acc.filter((x) => x.event === 'account_disconnected' && x.reason === 'revoked'), 'events');
    const ins = perDay(ph.filter((x) => x.result === 'inserted'), (x) => x.emails), dup = perDay(ph.filter((x) => x.result === 'duplicate'), (x) => x.emails), ms = perDay(ph.filter((x) => x.result === 'amount_missing'), (x) => x.emails);
    const pctUnrec = sum(sr, 'checked') ? Math.round((sum(sr, 'unrecognized') / sum(sr, 'checked')) * 1000) / 10 : null;
    const ev = group(acc, (x) => x.event, (x) => x.events);
    const minF = (v) => MIN(r1(v));
    // Por tipo de operación (v32): sólo las lecturas en las que la app mandó movement_type.
    const pt = inR(D.analytics_parser_types_daily, st);
    const ptT = pt.filter((x) => x.movement_type);
    const ptAll = sum(pt, 'emails'), ptTyped = sum(ptT, 'emails');
    const tyAgg = (kf) => { const m = new Map(); ptT.forEach((x) => { const k = kf(x); const a = m.get(k) || { ins: 0, miss: 0, tot: 0, miss3: 0, tot3: 0, banks: new Set(), type: x.movement_type, bank: x.bank }; const e = num(x.emails); a.tot += e; if (x.result === 'inserted') a.ins += e; if (x.result === 'amount_missing') a.miss += e; if (String(x.day).slice(0, 10) >= d3) { a.tot3 += e; if (x.result === 'amount_missing') a.miss3 += e; } a.banks.add(x.bank); m.set(k, a); }); return [...m.values()].sort((p, q) => q.tot - p.tot); };
    const byType = tyAgg((x) => x.movement_type), byBankType = tyAgg((x) => x.bank + '|' + x.movement_type);
    const pm = (a) => (a.tot ? (a.miss / a.tot) * 100 : null), pm3 = (a) => (a.tot3 ? (a.miss3 / a.tot3) * 100 : null);
    const isBad = (a) => (a.tot3 >= 10 && pm3(a) >= 5) || (a.tot >= 10 && pm(a) >= 5);
    return {
      kpis: [
        kpi('Correos reconocidos', N(tot), 'en ' + R + ' días'),
        kpi('Sin monto', tot ? P(Math.round((miss / tot) * 1000) / 10) : '—', N(miss) + ' correos', tot && miss / tot >= 0.05 ? 'var(--neg)' : null),
        kpi('Sin reconocer', P(pctUnrec), 'de lo revisado en lecturas'),
        kpi('Latencia p50', MIN(lat.length ? Math.round(wavg(lat, 'p50_min', 'movements') * 10) / 10 : null), 'correo → movimiento', null, lat.length ? wavg(lat, 'p50_min', 'movements') : null),
        kpi('Permisos revocados', N(revoked), 'desconexiones «revoked»', revoked ? 'var(--warn)' : null),
      ],
      cards: [
        tiles({ id: 'banks', wide: true, title: 'Salud de los lectores por banco', sub: 'Si sube «sin monto», ese banco cambió el formato de sus correos. En naranja, los que pasan del 5 %.', meta: N(banks.size) + ' bancos',
          items: bankList.map(([bank, b]) => { const p = b.tot ? (b.miss / b.tot) * 100 : null, p3 = b.tot3 ? (b.miss3 / b.tot3) * 100 : null; const bad = Math.max(num(p), num(p3)) >= 5; return { kicker: (bad ? 'Revisar · ' : '') + 'últimos 3 días ' + P(r1(p3)), title: bank, sub: N(b.dup) + ' duplicados · ' + N(b.miss) + ' sin monto', value: N(b.ins), foot: 'insertados · ' + P(r1(p)) + ' sin monto', tone: bad ? 'orange' : 'dark' }; }),
          detail: table({ id: 'banks-d', show: Infinity, cols: [{ label: 'Banco', align: 'left', w: 'minmax(84px,1.3fr)' }, { label: 'Insertados', bar: true }, { label: 'Duplicados' }, { label: 'Sin monto' }, { label: '% sin monto' }, { label: 'Últimos 3 días' }], minW: '520px', rows: bankList.map(([bank, b]) => [{ v: bank, fw: 500 }, nc(b.ins), N(b.dup), N(b.miss), pctCell(b.tot ? (b.miss / b.tot) * 100 : null, 5), pctCell(b.tot3 ? (b.miss3 / b.tot3) * 100 : null, 5)]) }) }),
        tiles({ id: 'types', wide: true, title: 'Lecturas por tipo de operación',
          sub: ptTyped ? 'Qué correo de cada banco se lee: consumo con débito o crédito, Plin enviado, retiro… En naranja, los tipos con más de 5 % «sin monto»: ese correo cambió de formato. Toca uno para verlo banco por banco.'
            : 'Todavía ninguna lectura trae el tipo de operación: falta que la app mande movement_type en cada email_parse. Apenas llegue, sale aquí solo, sin tocar nada.',
          meta: ptAll ? P(r1((ptTyped / ptAll) * 100)) + ' de las lecturas traen el tipo' : '',
          items: byType.map((a) => ({ kicker: (isBad(a) ? 'Revisar · ' : '') + 'últimos 3 días ' + P(r1(pm3(a))) + ' sin monto', title: lab('mtype', a.type), sub: N(a.banks.size) + (a.banks.size === 1 ? ' banco · ' : ' bancos · ') + N(a.miss) + ' sin monto', value: N(a.ins), foot: 'leídos · ' + P(r1(pm(a))) + ' sin monto', tone: isBad(a) ? 'orange' : 'dark' })),
          show: 13,
          detail: table({ id: 'types-d', show: Infinity, cols: [{ label: 'Banco', align: 'left', w: 'minmax(84px,1fr)' }, { label: 'Tipo de operación', align: 'left', w: 'minmax(150px,1.8fr)' }, { label: 'Leídos', bar: true }, { label: 'Sin monto' }, { label: '% sin monto' }, { label: 'Últimos 3 días' }], minW: '620px',
            rows: byBankType.sort((p, q) => String(p.bank).localeCompare(String(q.bank)) || q.tot - p.tot).map((a) => [{ v: a.bank, fw: 500 }, { v: lab('mtype', a.type), color: isBad(a) ? 'var(--neg)' : 'var(--text)', fw: isBad(a) ? 600 : 400 }, nc(a.ins), N(a.miss), pctCell(pm(a), 5), pctCell(pm3(a), 5)]) }),
          dtitle: 'Banco por banco' }),
        bars(ctx, { id: 'emails', size: 'lg', title: 'Correos por día', sub: 'Por resultado del lector.', big: N(tot), bigSub: 'correos reconocidos', keys: days, series: [{ label: 'Insertados', c: COL.ink, get: ins }, { label: 'Duplicados', c: COL.mute, get: dup }, { label: 'Sin monto', c: COL.a, get: ms }] }),
        rank({ id: 'accounts', size: 'sm', title: 'Conexiones de correo', sub: 'De abrir la ventana de Google o Microsoft a conectar.', sort: false, max: ev.get('account_connect_started'), items: ['account_connect_started', 'account_connected', 'account_connect_failed', 'account_disconnected'].map((k) => ({ label: lab('acct', k), value: ev.get(k) || 0, c: k === 'account_connect_failed' || k === 'account_disconnected' ? COL.a : COL.ink })) }),
        bars(ctx, { id: 'latency', size: 'lg', area: true, title: 'Minutos entre correo y movimiento', sub: 'Sólo lecturas normales, sin rangos pasados.', big: MIN(lat.length ? r1(wavg(lat, 'p50_min', 'movements')) : null), bigSub: 'p50 del rango', keys: days, fmt: minF, tipFn: (d, v) => fd(d) + ' · p50 ' + minF(v[0]) + ' · p90 ' + minF(v[1]), series: [{ label: 'p50', c: COL.a, get: (d) => lp(d, 'p50_min') }, { label: 'p90', c: COL.ink, dash: true, get: (d) => lp(d, 'p90_min') }] }),
        rank({ id: 'acct-reasons', size: 'sm', tone: 'dark', title: 'Por qué falla o se desconecta', sub: '«revoked»: el permiso dejó de valer.', show: 5, items: items(group(acc.filter((x) => x.reason), (x) => lab('acct', x.event) + ' · ' + lab('prov', x.provider) + ' · ' + x.reason, (x) => x.events)) }),
        rank({ id: 'syncruns', wide: true, title: 'Lecturas del correo', sub: 'Lecturas que procesaron algo.', sort: false, items: [{ label: 'Lecturas', value: sum(sr, 'runs') }, { label: 'Correos revisados', value: sum(sr, 'checked'), c: COL.ink }, { label: 'Movimientos nuevos', value: sum(sr, 'new_movements'), c: COL.blue }, { label: 'Sin reconocer', value: sum(sr, 'unrecognized'), c: COL.warn, note: P(pctUnrec) }, { label: 'Descargas fallidas', value: sum(sr, 'failed_fetch'), c: COL.neg }] }),
      ],
    };
  }

  if (id === 'clasificacion') {
    const av = inR(D.analytics_auto_vs_manual_daily, st); const avm = byDay(av);
    const autoOf = (x) => num(x.auto_rule) + num(x.auto_keyword) + num(x.auto_directory) + num(x.auto_context) + num(x.auto_voice) + num(x.auto_recurring);
    const autoT = sum(av, autoOf);
    const man = sum(av, 'manual_from_pending');
    const cl = inR(D.analytics_classification_daily, st);
    const rules = inR(D.analytics_rules_daily, st);
    const pb = inR(D.analytics_pending_backlog_daily, st); const pbm = byDay(pb);
    const pbLast = latest(pb, 'day');
    const sg = D.analytics_suggestions_30d || [];
    const sgA = sum(sg, 'accepted'), sgD = sum(sg, 'dismissed');
    const g = (k) => (d) => num(avm.get(d) && avm.get(d)[k]);
    const mc = inR(D.analytics_movements_created_daily, st);
    const cs = inR(D.analytics_classify_sheet_daily, st);
    const modes = new Map();
    cs.forEach((x) => tally(modes, x.mode, ['sheets', 'installs', 'items', 'classified', 'tagged', 'skipped', 'completed', 'bulk_with_earlier', 'bulk_with_rule'], x));
    const ud = inR(D.analytics_classification_undo_daily, st); const udm = byDay(ud);
    const undone = sum(ud, 'movements_undone'), quick = sum(ud, 'movements_classified');
    const bf = inR(D.analytics_rules_backfill_daily, st); const bfm = byDay(bf);
    return {
      kpis: [
        kpi('Clasificado automático', autoT + man ? P(Math.round((autoT / (autoT + man)) * 1000) / 10) : '—', 'contra lo sacado a mano de Pendientes · incluye Yape y Plin'),
        kpi('Clasificados a mano', N(sum(cl, 'movements')), N(sum(cl, 'reclassified')) + ' reclasificados'),
        kpi('Reglas creadas', N(sum(rules, 'rules')), 'en ' + R + ' días'),
        kpi('Pendientes del mes', N(pbLast && pbLast.p50_pending_month), pbLast ? 'mediana · ' + fd(pbLast.day) : '—'),
        kpi('Sugerencias aceptadas', sgA + sgD ? P(Math.round((sgA / (sgA + sgD)) * 1000) / 10) : '—', '30 días'),
        kpi('Deshecho tras clasificar', P(pct(undone, quick)), N(sum(ud, 'undos')) + ' veces «Deshacer»', pct(undone, quick) >= 10 ? 'var(--warn)' : null),
      ],
      cards: [
        gauge({ id: 'auto-g', title: 'Clasificado automático', value: autoT + man ? (autoT / (autoT + man)) * 100 : null, caption: 'llegó clasificado, contra lo sacado a mano', rows: [{ label: 'Automático', value: N(autoT), c: COL.gold }, { label: 'A mano desde Pendientes', value: N(man), c: '#fff' }],
          dtitle: 'Día por día', detail: table({ id: 'auto-g-d', show: Infinity, cols: [{ label: 'Día', align: 'left', w: 'minmax(96px,1.3fr)' }, { label: 'Automático', bar: true }, { label: 'A mano' }, { label: '% automático', heat: true }], rows: days.slice().reverse().filter((d) => avm.has(d)).map((d) => { const a = autoOf(avm.get(d)), m = g('manual_from_pending')(d); return [{ v: fd(d), fw: 500 }, nc(a), N(m), pctCell(pct(a, a + m))]; }) }) }),
        bars(ctx, { id: 'automan', size: 'lg', title: 'Automático contra manual', sub: 'Movimientos que llegaron ya clasificados y los que el usuario sacó de Pendientes.', keys: days, series: [{ label: 'Regla de comercio', c: COL.a, get: g('auto_rule') }, { label: 'Directorio de comercios', c: COL.gold, get: g('auto_directory') }, { label: 'Palabra clave y contexto', c: COL.green, get: (d) => g('auto_keyword')(d) + g('auto_context')(d) }, { label: 'Voz y recurrentes', c: COL.blue, get: (d) => g('auto_voice')(d) + g('auto_recurring')(d) }, { label: 'A mano desde Pendientes', c: COL.ink, get: g('manual_from_pending') }] }),
        rank({ id: 'accuracy', title: 'Precisión de cada motor', sub: 'De lo que clasificó, cuánto no cambió después el usuario.', meta: '30 días', max: 100, fmt: P, c: COL.green, items: (D.analytics_auto_accuracy_30d || []).map((x) => ({ label: lab('engine', x.engine), value: num(x.pct_accuracy), note: N(x.corrected) + ' de ' + N(x.classified) + ' corregidos' })) }),
        table({ id: 'suggestions', title: 'Sugerencias', sub: 'Mostradas una vez al día por comercio y pantalla.', meta: '30 días', cols: [{ label: 'Tipo', align: 'left', w: 'minmax(70px,1.2fr)' }, { label: 'Mostradas', bar: true }, { label: 'Aceptadas' }, { label: 'Descartadas' }, { label: '% aceptadas', heat: true }], minW: '380px', rows: sg.slice().sort((a, b) => num(b.shown) - num(a.shown)).map((x) => [{ v: lab('sugg', x.kind), fw: 500 }, nc(x.shown), N(x.accepted), N(x.dismissed), pctCell(x.pct_accepted)]) }),
        bars(ctx, { id: 'backlog', area: true, title: 'Atasco de Pendientes', sub: 'Pendientes del mes por persona. Si crece, la gente se rinde.', big: N(pbLast && pbLast.avg_pending_month), bigSub: 'promedio del último día', keys: days, tipFn: (d) => { const x = pbm.get(d); return x ? fd(d) + ' · promedio ' + N(x.avg_pending_month) + ' · p50 ' + N(x.p50_pending_month) + ' · p90 ' + N(x.p90_pending_month) : fd(d) + ' · sin datos'; }, series: [{ label: 'Promedio', c: COL.a, get: (d) => num(pbm.get(d) && pbm.get(d).avg_pending_month) }, { label: 'Mediana', c: COL.ink, dash: true, get: (d) => num(pbm.get(d) && pbm.get(d).p50_pending_month) }] }),
        table({ id: 'backfill', title: 'Errores por motor, al llegar y hacia atrás', sub: 'Gastos que la persona corrigió o dejó sin categoría. «Hacia atrás»: los clasificó el repaso, después de llegar. El repaso clasificó ' + N(sum(inR(D.analytics_actions_daily, st).filter((x) => x.event === 'directory_backfilled'), 'qty')) + '.', cols: [{ label: 'Motor', align: 'left', w: 'minmax(110px,1.5fr)' }, { label: 'Al llegar', bar: true }, { label: 'Hacia atrás', bar: true }, { label: 'Quitadas' }],
          rows: [...inR(D.analytics_actions_daily, st).filter((x) => (x.event === 'classification_corrected' || x.event === 'movement_unclassified') && x.a && x.a !== 'none').reduce((m, x) => { const o = m.get(x.a) || m.set(x.a, [0, 0, 0]).get(x.a); o[x.b === 'true' ? 1 : 0] += num(x.qty); if (x.event === 'movement_unclassified') o[2] += num(x.qty); return m; }, new Map()).entries()].sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).map(([e, v]) => [{ v: lab('engine', e), fw: 500 }, nc(v[0]), nc(v[1]), N(v[2])]) }),
        rank({ id: 'via', title: 'Desde dónde se clasifica a mano', sub: 'Movimientos clasificados por vía.', items: items(group(cl, (x) => x.via, (x) => x.movements), 'via') }),
        mix({ id: 'msource', title: 'De dónde salen los movimientos manuales', sub: 'Movimientos que no vinieron del correo.', bigSub: 'movimientos', items: items(group(mc, (x) => x.source, (x) => x.movements), 'msrc') }),
        rank({ id: 'rules', tone: 'dark', title: 'Reglas de comercio creadas', sub: 'Por origen.', items: items(group(rules, (x) => x.origin, (x) => x.rules), 'origin') }),
        table({ id: 'sheet', wide: true, title: 'Hoja de clasificar', sub: 'Cómo terminan la hoja suelta, la ráfaga y el bloque. «Con anteriores» y «con regla» sólo existen en bloque; «saltados», en ráfaga.', cols: [{ label: 'Modo', align: 'left', w: 'minmax(96px,1.3fr)' }, { label: 'Hojas', bar: true }, { label: 'Pers·día' }, { label: 'Movimientos' }, { label: 'Clasificados' }, { label: 'Etiquetados' }, { label: 'Saltados' }, { label: 'Terminadas', heat: true }, { label: 'Con anteriores' }, { label: 'Con regla' }], minW: '760px', rows: [...modes.entries()].sort((a, b) => b[1].sheets - a[1].sheets).map(([m, x]) => [{ v: lab('mode', m), fw: 500 }, nc(x.sheets), N(x.installs), N(x.items), N(x.classified), N(x.tagged), m === 'burst' ? N(x.skipped) : '—', pctLow(pct(x.completed, x.sheets), 50), m === 'bulk' ? N(x.bulk_with_earlier) : '—', m === 'bulk' ? N(x.bulk_with_rule) : '—']) }),
        bars(ctx, { id: 'undo', area: true, title: 'Clasificaciones deshechas', sub: 'Parte de lo clasificado desde la hoja, la ráfaga o la selección que se deshizo con el aviso.', big: P(pct(undone, quick)), bigSub: 'deshecho en el rango', keys: days, fmt: P, tipFn: (d) => { const x = udm.get(d); return x ? fd(d) + ' · ' + P(x.pct_undone) + ' · ' + N(x.movements_undone) + ' de ' + N(x.movements_classified) : fd(d) + ' · sin datos'; }, series: [{ label: '% deshecho', c: COL.a, get: (d) => num(udm.get(d) && udm.get(d).pct_undone) }] }),
        bars(ctx, { id: 'backfill', title: 'Reglas puestas de golpe', sub: 'Movimientos sin categoría que se clasificaron solos al aplicar las reglas (p. ej. tras restaurar).', big: N(sum(bf, 'movements')), bigSub: 'movimientos', keys: days, tipFn: (d) => { const x = bfm.get(d); return x ? fd(d) + ' · ' + N(x.movements) + ' movimientos en ' + N(x.runs) + (num(x.runs) === 1 ? ' vez' : ' veces') : fd(d) + ' · nada'; }, series: [{ label: 'Movimientos', c: COL.green, get: (d) => num(bfm.get(d) && bfm.get(d).movements) }] }),
      ],
    };
  }

  if (id === 'monitoreo') {
    // Compras con tarjeta por persona y cadena (v23). Lo que importa: dónde la
    // gente le corrige la categoría al motor y qué comercios llegan sin ella.
    const PM = new Map(people(D).map((p) => [p.id, p]));
    const inA = (x) => inAud(PM.get(x.install_id) || { id: x.install_id, group: NONE, ref: NONE }, ctx.spec);
    const rows = inR(D.analytics_merchant_person_daily, st).filter(inA);
    const who = (iid) => { const p = PM.get(iid); return p ? p.alias || p.email || p.short : String(iid).slice(0, 8); };
    const mail = (iid) => { const p = PM.get(iid); return (p && p.email) || '—'; };
    const set = (m, k) => m.get(k) || m.set(k, new Set()).get(k);
    const bump = (m, k, v, iid) => { const o = m.get(k) || m.set(k, { m: 0, ppl: new Set() }).get(k); o.m += v; if (iid) o.ppl.add(iid); return o; };
    const CH = new Map(), ENG = new Map(), PAIRS = new Map();
    const autoDay = new Map(), corrDay = new Map(), corrP = new Set(), cardP = new Set();
    rows.forEach((x) => {
      const k = x.chain || x.merchant || '—', m = num(x.movements), d = String(x.day).slice(0, 10), iid = x.install_id;
      const c = CH.get(k) || CH.set(k, { chain: k, arrived: 0, auto: 0, none: 0, manual: 0, recl: 0, corr: 0, eng: new Map(), names: new Map(), ppl: new Set(), corrP: new Set(), manP: new Set(), pairs: new Map(), manTo: new Map(), byP: new Map(), last: '' }).get(k);
      c.names.set(x.merchant, (c.names.get(x.merchant) || 0) + m);
      c.ppl.add(iid); cardP.add(iid);
      if (d > c.last) c.last = d;
      const pp = c.byP.get(iid) || c.byP.set(iid, { arrived: 0, auto: 0, corr: 0, manual: 0, moves: new Map(), last: '' }).get(iid);
      if (d > pp.last) pp.last = d;
      if (x.source === 'auto' || x.source === 'arrived') { c.arrived += m; pp.arrived += m; }
      if (x.source === 'auto') {
        c.auto += m; pp.auto += m; c.eng.set(x.engine, (c.eng.get(x.engine) || 0) + m);
        autoDay.set(d, (autoDay.get(d) || 0) + m);
        const e = ENG.get(x.engine) || ENG.set(x.engine, { auto: 0, corr: 0, chains: new Set(), ppl: new Set() }).get(x.engine); e.auto += m; e.chains.add(k);
      }
      if (x.source === 'arrived') c.none += m;
      if (x.source === 'manual') { c.manual += m; pp.manual += m; c.manP.add(iid); bump(c.manTo, x.to_category, m, iid); }
      if (x.source === 'reclassified') {
        c.recl += m;
        if (x.engine) {
          c.corr += m; pp.corr += m; c.corrP.add(iid); corrP.add(iid);
          corrDay.set(d, (corrDay.get(d) || 0) + m);
          const mv = clab(x.from_category) + ' → ' + clab(x.to_category);
          bump(c.pairs, mv, m, iid); pp.moves.set(mv, (pp.moves.get(mv) || 0) + m);
          const e = ENG.get(x.engine) || ENG.set(x.engine, { auto: 0, corr: 0, chains: new Set(), ppl: new Set() }).get(x.engine); e.corr += m; e.ppl.add(iid);
          const pk = [x.engine, x.from_category, x.to_category].join('|');
          const o = bump(PAIRS, pk, m, iid); (o.chains || (o.chains = new Map())).set(k, (o.chains.get(k) || 0) + m);
        }
      }
    });
    const chains = [...CH.values()];
    const autoT = sum(chains, 'auto'), arrT = sum(chains, 'arrived'), corrT = sum(chains, 'corr');
    const rateOf = (c) => (c.auto ? (c.corr / c.auto) * 100 : null);
    const topOf = (m) => [...m.entries()].sort((a, b) => (b[1].m || b[1]) - (a[1].m || a[1]))[0];
    const engOf = (c) => { const t = [...c.eng.entries()].sort((a, b) => b[1] - a[1])[0]; return t ? lab('engine', t[0]) : 'Sin motor'; };
    // Alta: dos o más personas y 20 % o más. Media: 10 % o más. Vigilar: el resto con correcciones.
    const LEVEL = { alta: ['Alta', 'var(--neg)', 0], media: ['Media', 'var(--warn)', 1], vigilar: ['Vigilar', 'var(--text2)', 2] };
    const levelOf = (c) => { const r = rateOf(c), np = c.corrP.size; if (np >= 2 && (r == null || r >= 20)) return LEVEL.alta; if (r == null || r >= 10) return LEVEL.media; return LEVEL.vigilar; };
    const alerts = chains.filter((c) => c.corr > 0).sort((a, b) => levelOf(a)[2] - levelOf(b)[2] || b.corr - a.corr || b.corrP.size - a.corrP.size);
    const serious = alerts.filter((c) => levelOf(c) !== LEVEL.vigilar).length;
    const pairTxt = (c) => { const t = topOf(c.pairs); return t ? t[0] : '—'; };
    const alertRow = (c) => { const lv = levelOf(c); return [{ v: c.chain, fw: 600 }, { v: lv[0], color: lv[1], fw: 600 }, { v: engOf(c) }, nc(c.arrived), N(c.auto), { v: N(c.corr), color: 'var(--warn)', fw: 600 }, pctCell(rateOf(c), 10), N(c.corrP.size), { v: pairTxt(c) }]; };
    const alertCols = [{ label: 'Cadena', align: 'left', w: 'minmax(120px,1.4fr)' }, { label: 'Nivel', align: 'left', w: 'minmax(64px,.7fr)' }, { label: 'Motor', align: 'left', w: 'minmax(110px,1.2fr)' }, { label: 'Llegaron', bar: true }, { label: 'Solas' }, { label: 'Corregidas' }, { label: '% corregidas', heat: 'bad' }, { label: 'Personas' }, { label: 'La mueven', align: 'left', w: 'minmax(170px,1.8fr)' }];
    const engines = [...ENG.entries()].filter(([e]) => e).sort((a, b) => b[1].auto - a[1].auto);
    const pairs = [...PAIRS.entries()].sort((a, b) => b[1].m - a[1].m);
    // Candidatos para el directorio: llegan sin categoría y la gente les pone casi siempre la misma.
    const cands = chains.filter((c) => c.manual >= 2).map((c) => { const t = topOf(c.manTo); return { c, cat: t ? t[0] : null, m: t ? t[1].m : 0, ppl: t ? t[1].ppl.size : 0 }; })
      .sort((a, b) => b.c.manP.size - a.c.manP.size || b.c.manual - a.c.manual);
    const personTable = (c, show, wide) => {
      const list = [...c.byP.entries()].sort((a, b) => b[1].corr - a[1].corr || b[1].arrived - a[1].arrived);
      const cols = [{ label: 'Persona', align: 'left', w: 'minmax(110px,1.4fr)' }].concat(wide ? [{ label: 'Correo', align: 'left', w: 'minmax(170px,1.8fr)' }, { label: 'Grupo', align: 'left', w: 'minmax(80px,.8fr)' }] : [])
        .concat([{ label: 'Llegaron', bar: true, w: 'minmax(56px,.7fr)' }, { label: 'Solas', w: 'minmax(44px,.6fr)' }, { label: 'Corrigió', w: 'minmax(56px,.7fr)' }, { label: 'Cómo la movió', align: 'left', w: 'minmax(150px,2.2fr)' }]).concat(wide ? [{ label: 'Último día', align: 'left', w: 'minmax(80px,.9fr)' }] : []);
      return { cols, rows: list.map(([iid, p]) => { const mv = [...p.moves.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => k + (v > 1 ? ' ×' + v : '')).join(' · ') || '—';
        const pr = PM.get(iid);
        return [{ v: who(iid), fw: 500 }].concat(wide ? [{ v: mail(iid), color: 'var(--text2)' }, gLabel(D, pr ? pr.group : NONE)] : []).concat([nc(p.arrived), N(p.auto), p.corr ? { v: N(p.corr), color: 'var(--warn)', fw: 600 } : '0', { v: mv }]).concat(wide ? [fd(p.last)] : []); }), show };
    };
    const chainCards = alerts.slice(0, 6).map((c, i) => {
      const lv = levelOf(c), t = personTable(c, 5, false), d = personTable(c, Infinity, true);
      const names = [...c.names.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
      return table({ id: 'mon-c-' + i, size: 'md', title: c.chain, meta: lv[0], sub: N(c.corr) + ' de ' + N(c.auto) + ' corregidas (' + (rateOf(c) == null ? '—' : P(r1(rateOf(c)))) + ') · ' + engOf(c) + ' · nombres: ' + names.slice(0, 3).join(', ') + (names.length > 3 ? ' y ' + (names.length - 3) + ' más' : ''),
        cols: t.cols, rows: t.rows, show: 5, dtitle: 'Persona por persona', detail: table({ id: 'mon-c-' + i + '-d', show: Infinity, minW: '860px', cols: d.cols, rows: d.rows }) });
    });
    const nameRows = chains.filter((c) => c.arrived > 0).sort((a, b) => b.names.size - a.names.size || b.arrived - a.arrived)
      .map((c) => { const ns = [...c.names.keys()]; return [{ v: c.chain, fw: 500 }, nc(ns.length), { v: ns.slice(0, 4).join(' · ') + (ns.length > 4 ? ' …' : ''), color: 'var(--text2)' }, N(c.arrived), N(c.ppl.size)]; });
    const nameCols = [{ label: 'Cadena', align: 'left', w: 'minmax(120px,1.3fr)' }, { label: 'Nombres', bar: true, w: 'minmax(70px,.7fr)' }, { label: 'Cómo los escribe el banco', align: 'left', w: 'minmax(240px,3fr)' }, { label: 'Llegaron' }, { label: 'Personas' }];
    return {
      kpis: [
        kpi('Cadenas con compras', N(chains.filter((c) => c.arrived > 0).length), N(new Set(rows.map((x) => x.merchant)).size) + ' nombres distintos del banco'),
        kpi('Se clasifican solas', P(pct(autoT, arrT)), N(autoT) + ' de ' + N(arrT) + ' compras con tarjeta'),
        kpi('Corregidas después', autoT ? P(r1((corrT / autoT) * 100)) : '—', N(corrT) + ' de lo que puso el motor', autoT && corrT / autoT >= 0.1 ? 'var(--warn)' : null),
        kpi('Cadenas en alerta', N(serious), N(alerts.length - serious) + ' más para vigilar', serious ? 'var(--warn)' : null),
        kpi('Personas que corrigieron', N(corrP.size), 'de ' + N(cardP.size) + ' con compras con tarjeta'),
      ],
      cards: [
        table({ id: 'mon-alerts', wide: true, show: 8, minW: '900px', title: 'Alertas: dónde la gente corrige al motor', sub: 'Cadenas a las que la gente les cambió la categoría que puso el motor. Alta: 2 personas o más y 20 % o más corregidas. Media: 10 % o más. Vigilar: el resto.', cols: alertCols, rows: alerts.map(alertRow),
          dtitle: 'Todas las cadenas corregidas', detail: table({ id: 'mon-alerts-d', show: Infinity, minW: '900px', cols: alertCols, rows: alerts.map(alertRow) }) }),
        bars(ctx, { id: 'mon-days', size: 'md', title: 'Lo que clasificó el motor y lo que se corrigió', sub: 'Compras con tarjeta que llegaron con categoría y, el día en que pasó, las que la gente corrigió.', keys: days, series: [{ label: 'Clasificó el motor', c: COL.blue, get: (d) => autoDay.get(d) || 0 }, { label: 'Corregidas', c: COL.a, over: true, get: (d) => corrDay.get(d) || 0 }] }),
        table({ id: 'mon-engines', size: 'md', title: 'Por motor', sub: 'Cuánto clasifica cada motor y cuánto se le corrige.', cols: [{ label: 'Motor', align: 'left', w: 'minmax(110px,1.5fr)' }, { label: 'Clasificó', bar: true }, { label: 'Corregidas' }, { label: '% corregidas', heat: 'bad' }, { label: 'Cadenas' }],
          rows: engines.map(([e, x]) => [{ v: lab('engine', e), fw: 500 }, nc(x.auto), N(x.corr), pctCell(x.auto ? (x.corr / x.auto) * 100 : null, 10), N(x.chains.size)]) }),
      ].concat(chainCards).concat([
        table({ id: 'mon-pairs', wide: true, show: 8, minW: '760px', title: 'De qué categoría a cuál', sub: 'Las correcciones agrupadas por motor y cambio. Si un mismo cambio se repite en varias cadenas, el problema es del motor o de la categoría, no del comercio.', cols: [{ label: 'Motor', align: 'left', w: 'minmax(110px,1.1fr)' }, { label: 'De → a', align: 'left', w: 'minmax(170px,1.6fr)' }, { label: 'Movs.', bar: true }, { label: 'Personas' }, { label: 'Cadenas', align: 'left', w: 'minmax(200px,2.2fr)' }],
          rows: pairs.map(([k, x]) => { const [e, f, t] = k.split('|'); return [{ v: lab('engine', e), fw: 500 }, { v: clab(f) + ' → ' + clab(t) }, nc(x.m), N(x.ppl.size), { v: [...x.chains.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 4).join(', '), color: 'var(--text2)' }]; }) }),
        table({ id: 'mon-dir', wide: true, show: 8, minW: '760px', tone: 'dark', title: 'Candidatos para el directorio', sub: 'Cadenas que llegan sin categoría y que la gente clasifica a mano. Con mucho acuerdo y varias personas, conviene sumarlas al directorio o a una regla de fábrica.', cols: [{ label: 'Cadena', align: 'left', w: 'minmax(120px,1.4fr)' }, { label: 'Sin categoría', bar: true }, { label: 'A mano' }, { label: 'Categoría que eligen', align: 'left', w: 'minmax(130px,1.4fr)' }, { label: 'Acuerdo', heat: true }, { label: 'Personas' }],
          rows: cands.map((x) => [{ v: x.c.chain, fw: 500 }, nc(x.c.none), N(x.c.manual), { v: clab(x.cat) + (x.cat === 'personalizada' ? ' (propia)' : '') }, pctCell(x.c.manual ? (x.m / x.c.manual) * 100 : null), N(x.c.manP.size)]) }),
        table({ id: 'mon-names', wide: true, show: 8, minW: '760px', title: 'Cadenas y cómo las escribe el banco', sub: 'Los nombres que se juntaron en cada cadena. Si una cadena aparece partida o mal unida, se corrige en la tabla analytics_merchant_chains de Supabase.', cols: nameCols, rows: nameRows,
          dtitle: 'Todas las cadenas', detail: table({ id: 'mon-names-d', show: Infinity, minW: '760px', cols: nameCols, rows: nameRows }) }),
      ]),
    };
  }

  if (id === 'comercios') {
    // Dos mundos distintos: las compras con tarjeta (un comercio que el motor
    // puede reconocer) y los pagos por canales digitales a personas (Yape,
    // Plin, transferencias), que pueden ser para cualquier cosa y no se pueden
    // clasificar solos. Cada uno se mide por separado.
    const isP = (m) => /(^|_)persona$/.test(m || '');
    const all = inR(D.analytics_merchant_daily, st);
    const md = all.filter((x) => !isP(x.merchant)), dg = all.filter((x) => isP(x.merchant));
    const of = (rows, s) => rows.filter((x) => x.source === s);
    const auto = sum(of(md, 'auto'), 'movements'), arr = sum(of(md, 'arrived'), 'movements'), man = sum(of(md, 'manual'), 'movements');
    const rec = sum(of(md, 'reclassified'), 'movements'), corr = sum(of(md, 'reclassified').filter((x) => x.engine), 'movements');
    const came = auto + arr;
    const dIn = dg.filter((x) => x.source === 'auto' || x.source === 'arrived');
    const dCame = sum(dIn, 'movements'), dMan = sum(of(dg, 'manual'), 'movements');
    const src = (rows, s) => perDay(of(rows, s), (x) => x.movements);
    const rk = (D.analytics_merchant_ranking_30d || []).filter((x) => !isP(x.merchant)).sort((a, b) => num(b.arrived) + num(b.manual_from_pending) - num(a.arrived) - num(a.manual_from_pending));
    const rc = (D.analytics_merchant_reclassified_30d || []).filter((x) => !isP(x.merchant)).sort((a, b) => num(b.movements) - num(a.movements));
    const unAll = (D.analytics_merchant_unclassified_30d || []).slice().sort((a, b) => num(b.arrived) - num(a.arrived));
    const un = unAll.filter((x) => !isP(x.merchant)), dun = unAll.filter((x) => isP(x.merchant));
    // Las categorías que la gente les pone a mano a sus Yapes y Plines.
    const dcat = new Map();
    of(dg, 'manual').concat(of(dg, 'reclassified')).forEach((x) => dcat.set(x.to_category, (dcat.get(x.to_category) || 0) + num(x.movements)));
    return {
      kpis: [
        kpi('Comercios distintos', N(new Set(md.map((x) => x.merchant)).size), 'con tarjeta, en ' + R + ' días'),
        kpi('Tarjeta: se clasifican solos', P(pct(auto, came)), N(auto) + ' de ' + N(came) + ' compras con tarjeta'),
        kpi('Precisión automática', auto ? P(Math.round(1000 * (1 - corr / auto)) / 10) : '—', N(corr) + ' corregidas después', auto && corr / auto >= 0.1 ? 'var(--warn)' : null),
        kpi('Tarjeta: a mano', N(man), N(rec) + ' reclasificadas'),
        kpi('Canales digitales', N(dCame), P(pct(dCame, dCame + came)) + ' de los gastos del correo · ' + N(dMan) + ' a mano'),
      ],
      cards: [
        gauge({ id: 'm-auto', tone: 'green', title: 'Compras con tarjeta que llegan clasificadas', value: pct(auto, came), caption: 'sin contar Yape, Plin ni transferencias', rows: [{ label: lab('msrcs', 'auto'), value: N(auto), c: COL.gold }, { label: lab('msrcs', 'arrived'), value: N(arr), c: '#fff' }, { label: 'Corregidas después', value: N(corr), c: 'var(--c-orange)' }] }),
        bars(ctx, { id: 'merchant-src', size: 'lg', title: 'Compras con tarjeta por día', sub: 'Las que llegaron con categoría o sin ella, y encima, como marca, lo que después se clasificó o cambió a mano.', keys: days, series: [{ label: lab('msrcs', 'auto'), c: COL.blue, get: src(md, 'auto') }, { label: lab('msrcs', 'arrived'), c: COL.mute, get: src(md, 'arrived') }, { label: lab('msrcs', 'manual'), c: COL.ink, over: true, get: src(md, 'manual') }, { label: lab('msrcs', 'reclassified'), c: COL.a, over: true, get: src(md, 'reclassified') }] }),
        table({ id: 'merchant-rank', wide: true, show: 8, title: 'Comercios (tarjeta)', sub: '«Solos»: llegaron con categoría. «Precisión»: de lo que se clasificó solo, cuánto no se corrigió después.', meta: '30 días', cols: [{ label: 'Comercio', align: 'left', w: 'minmax(130px,1.8fr)' }, { label: 'Llegaron', bar: true }, { label: 'Solos' }, { label: '% solos', heat: true }, { label: 'Sin categoría' }, { label: 'A mano' }, { label: 'Reclasificados' }, { label: 'Precisión' }], minW: '700px', rows: rk.map((x) => [{ v: mlab(x.merchant), fw: 500 }, nc(x.arrived), N(x.auto), pctLow(ok(x.pct_auto) ? +x.pct_auto : null, -1), N(x.arrived_unclassified), N(x.manual_from_pending), num(x.reclassified) ? { v: N(x.reclassified), color: 'var(--warn)' } : N(x.reclassified), pctLow(ok(x.pct_auto_kept) ? +x.pct_auto_kept : null, 90)]) }),
        table({ id: 'merchant-reclass', title: 'Los más reclasificados', sub: 'Compras con tarjeta: de qué categoría a cuál y quién había puesto la primera.', meta: '30 días', cols: [{ label: 'Comercio', align: 'left', w: 'minmax(110px,1.4fr)' }, { label: 'De → a', align: 'left', w: 'minmax(140px,1.8fr)' }, { label: 'La puso', align: 'left', w: 'minmax(104px,1.2fr)' }, { label: 'Movs.', bar: true, w: 'minmax(50px,.6fr)' }, { label: 'Días', w: 'minmax(38px,.4fr)' }], wide: true, rows: rc.map((x) => [{ v: mlab(x.merchant), fw: 500 }, { v: clab(x.from_category) + ' → ' + clab(x.to_category) }, { v: lab('engine', x.replaced), color: x.replaced === 'usuario' ? 'var(--text2)' : 'var(--warn)' }, nc(x.movements), N(x.days)]) }),
        rank({ id: 'merchant-auto', title: 'Los que se clasifican solos', sub: 'Con el motor y la categoría que les tocó.', meta: '30 días', c: COL.green, items: (D.analytics_merchant_auto_30d || []).filter((x) => !isP(x.merchant)).map((x) => ({ label: mlab(x.merchant), value: num(x.movements), note: lab('engine', x.engine) + ' · ' + clab(x.category) })) }),
        table({ id: 'merchant-unclassified', wide: true, tone: 'dark', title: 'Comercios que llegan sin categoría', sub: 'Y la que la gente termina poniéndoles: candidatos a palabra clave o regla de fábrica.', meta: '30 días', cols: [{ label: 'Comercio', align: 'left', w: 'minmax(130px,1.6fr)' }, { label: 'Sin categoría', bar: true }, { label: 'Clasificados a mano' }, { label: 'Categoría que eligen', align: 'left', w: 'minmax(130px,1.6fr)' }, { label: 'Veces' }], minW: '560px', rows: un.map((x) => [{ v: mlab(x.merchant), fw: 500 }, nc(x.arrived), N(x.classified_by_hand), { v: clab(x.top_category) }, N(x.top_category_movements)]) }),
        bars(ctx, { id: 'digital-src', title: 'Canales digitales por día', sub: 'Yape, Plin y transferencias a personas. Pueden ser para cualquier cosa, así que no se miden en la clasificación automática.', keys: days, series: [{ label: 'Llegaron', c: COL.mute, get: perDay(dIn, (x) => x.movements) }, { label: lab('msrcs', 'manual'), c: COL.ink, over: true, get: src(dg, 'manual') }] }),
        table({ id: 'digital-chan', title: 'Canales digitales', sub: 'Cuánto llega por cada canal y qué categoría le pone la gente.', meta: '30 días', cols: [{ label: 'Canal', align: 'left', w: 'minmax(120px,1.4fr)' }, { label: 'Llegaron', bar: true }, { label: 'A mano' }, { label: 'Categoría que eligen', align: 'left', w: 'minmax(120px,1.4fr)' }], minW: '480px', rows: dun.map((x) => [{ v: mlab(x.merchant), fw: 500 }, nc(x.arrived), N(x.classified_by_hand), { v: clab(x.top_category) }]) }),
        rank({ id: 'digital-cat', title: 'Para qué usan Yape y Plin', sub: 'Las categorías que la gente les pone a mano, en el rango elegido.', c: COL.blue, items: [...dcat.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: clab(k), value: v })) }),
      ],
    };
  }

  if (id === 'habitos') {
    const all = inR(D.analytics_actions_daily, st);
    const ev = (e, a) => all.filter((x) => x.event === e && (a === undefined || x.a === a));
    // Quien cobra y quien paga mandan cada uno lo suyo: las deudas se cuentan sólo del lado de quien cobra.
    const mine = ev('debt_action').filter((x) => x.b === 'owed_to_me');
    const dn = (a) => sum(mine.filter((x) => x.a === a), 'n');
    const paid = mine.filter((x) => x.a === 'paid' || x.a === 'confirmed');
    const SPANS = ['0', '1', '2-3', '4-7', '8-14', '15-30', '31+'];
    const spans = group(mine.filter((x) => x.a === 'paid' && x.span), (x) => x.span, (x) => x.n);
    const fast = sum([...spans.entries()].filter(([k]) => ['0', '1', '2-3', '4-7'].includes(k)).map(([, n]) => ({ n })), 'n'), spanT = sum([...spans.values()].map((n) => ({ n })), 'n');
    const pr = (a) => sum(ev('debt_prompt', a), 'n');
    const me = ev('mission_ended'), started = sum(ev('mission_started'), 'n'), ended = sum(me, 'n'), done = sum(me, 'hits');
    const doneD = perDay(me, (x) => x.hits), startD = perDay(ev('mission_started'), (x) => x.n);
    const hb = ev('habit_snapshot', 'true'), hbN = sum(hb, 'n'), hbD = byDay(hb);
    const made = sum(ev('goal_created'), 'n'), left = sum(ev('goal_setup_abandoned'), 'n');
    const mc = ev('goal_month_closed'), mcN = sum(mc, 'n');
    const tito = ev('tito_place'), tMin = sum(tito, 'secs') / 60;
    const lg = (a) => perDay(ev('league_move', a), (x) => x.n);
    const look = D.analytics_look_latest || [];
    const lk = (k, f) => look.filter((x) => x.attribute === k).map((x) => ({ label: f ? f(x.value) : x.value, value: num(x.installs) }));
    return {
      kpis: [
        kpi('Deudas nuevas', N(dn('created')), 'repartos con alguien nuevo'),
        kpi('Pagos que cierran', N(sum(paid, 'hits')), 'de ' + N(sum(paid, 'n')) + ' pagos registrados o confirmados'),
        kpi('Misiones terminadas', P(pct(done, ended)), N(done) + ' de ' + N(ended) + ' cerradas'),
        kpi('Rachas perdidas', N(sum(ev('streak_lost'), 'n')), 'racha media: ' + N(hbN ? r1(sum(hb, 'qty') / hbN) : null) + ' días'),
        kpi('Planes creados', N(made), N(left) + ' veces se dejó a medias'),
        kpi('Minutos en Altantito', N0(tito.length ? tMin : null), 'suma de todos en ' + R + ' días'),
      ],
      cards: [
        gauge({ id: 'debt-fast', tone: 'green', title: 'Deudas pagadas en una semana', value: pct(fast, spanT), caption: 'de los pagos registrados, contando desde que se creó la deuda', rows: [{ label: '7 días o menos', value: N(fast), c: COL.gold }, { label: 'Más de 7 días', value: N(spanT - fast), c: '#fff' }] }),
        bars(ctx, { id: 'debt-days', size: 'lg', title: 'Deudas por día', sub: 'Lado de quien cobra: creadas, recordadas y pagos registrados.', keys: days, series: [['created', COL.blue], ['reminded', COL.gold], ['paid', COL.green]].map(([a, c]) => ({ label: a === 'created' ? 'Creadas' : a === 'reminded' ? 'Recordadas' : 'Pagadas', c, get: perDay(mine.filter((x) => x.a === a), (x) => x.n) })) }),
        rank({ id: 'debt-span', title: 'Cuánto tardan en pagar', sub: 'Días desde que se creó la deuda hasta el pago.', sort: false, show: 7, c: COL.green, items: spanT ? SPANS.map((k) => ({ label: k === '0' ? 'El mismo día' : k === '1' ? '1 día' : k + ' días', value: spans.get(k) || 0 })) : [] }),
        rank({ id: 'debt-actions', title: 'Qué se hace con una deuda', sub: 'Lado de quien cobra.', show: 10, items: items(group(mine, (x) => x.a, (x) => x.n), 'debt') }),
        rank({ id: 'debt-prompt', title: 'El cobro que sale al abrir', sub: P(pct(pr('paid'), pr('shown'))) + ' de las veces que se muestra termina en «Ya le pagué».', sort: false, c: COL.a, items: ['shown', 'paid', 'later', 'closed', 'failed'].map((k) => ({ label: lab('prompt', k), value: pr(k) })) }),
        bars(ctx, { id: 'mission-day', size: 'lg', title: 'Misión por día', sub: 'Empezadas y, como marca, las que se terminaron. Si iOS cierra la app a la mitad, la Misión no llega a contarse como cerrada.', keys: days, series: [{ label: 'Empezadas', c: COL.ink, get: startD }, { label: 'Terminadas', c: COL.a, over: true, get: doneD }] }),
        table({ id: 'mission-mode', title: 'Cómo va la Misión', sub: 'Por tanda o en modo libre.', cols: [{ label: 'Modo', align: 'left', w: 'minmax(90px,1.2fr)' }, { label: 'Cerradas', bar: true }, { label: '% terminadas', heat: true }, { label: 'Gastos' }, { label: 'Seg. por gasto' }], rows: ['batch', 'free'].map((m) => [m, ev('mission_ended', m)]).filter(([, x]) => x.length).map(([m, x]) => [{ v: m === 'batch' ? 'Tanda' : 'Libre', fw: 500 }, nc(sum(x, 'n')), pctCell(pct(sum(x, 'hits'), sum(x, 'n'))), N(sum(x, 'qty')), N(sum(x, 'qty') ? r1(sum(x, 'secs') / sum(x, 'qty')) : null)]) }),
        bars(ctx, { id: 'streak-day', area: true, title: 'Personas con racha viva', sub: 'De quienes abrieron la app ese día, qué parte lleva al menos un día de racha.', fmt: P, top: 100, keys: days, series: [{ label: 'Con racha', c: COL.a, get: (d) => { const x = hbD.get(d); return x ? pct(x.hits, x.n) : 0; } }] }),
        mix({ id: 'points', title: 'De dónde salen los puntos', sub: 'Hasta los últimos 7 días de cada persona.', bigSub: 'puntos', items: items(group(inR(D.analytics_points_daily, st), (x) => x.source, (x) => x.points), 'points') }),
        rank({ id: 'goal-left', title: 'Dónde se abandona el plan', sub: 'Paso en que se cerró «Ordenar mi mes» sin terminarlo. Se crearon ' + N(made) + '.', c: COL.a, items: items(group(ev('goal_setup_abandoned'), (x) => x.a, (x) => x.n), 'goalstep') }),
        mix({ id: 'goal-months', title: 'Meses cerrados', sub: P(pct(sum(mc, 'hits'), mcN)) + ' dentro del plan. Sólo de quien tiene la racha encendida.', bigSub: 'meses', items: items(group(mc, (x) => x.a, (x) => x.n), 'medal') }),
        rank({ id: 'tito', title: 'Altantito: minutos por lugar', sub: 'Desde este build su tiempo ya no se suma a Amigos.', fmt: (v) => MIN(r1(v)), c: COL.blue, items: items(group(tito, (x) => x.a, (x) => num(x.secs) / 60), 'tito') }),
        bars(ctx, { id: 'league', title: 'Liga: te pasan y pasas', sub: 'Se nota al abrir Social, no en el momento.', keys: days, series: [{ label: 'Le pasaron', c: COL.a, get: lg('down') }, { label: 'Pasó a alguien', c: COL.green, get: lg('up') }] }),
        mix({ id: 'look-mode', title: 'Tema', sub: 'Última foto de cada persona.', meta: '14 días', bigSub: 'personas', items: lk('appearance') }),
        mix({ id: 'look-font', title: 'Letra', sub: 'Última foto de cada persona.', meta: '14 días', bigSub: 'personas', items: lk('typeface') }),
        mix({ id: 'look-tito', title: 'Tito vestido', sub: 'Cuántas prendas lleva puestas.', meta: '14 días', bigSub: 'personas', items: lk('tito_clothes', (v) => (v === '0' ? 'Sin ropa' : v === '1' ? '1 prenda' : v + ' prendas')) }),
      ],
    };
  }

  if (id === 'suscripciones') {
    const sd = (D.analytics_subscription_detection_30d || []).map((x) => Object.assign({}, x, { n: num(x.confirmed) + num(x.rejected) }));
    const sm = (D.analytics_subscription_merchants_30d || []).slice().sort((a, b) => num(b.confirmed) + num(b.rejected) - num(a.confirmed) - num(a.rejected));
    const conf = sum(sd, 'confirmed'), tot = sum(sd, 'n');
    const rate = (m) => items(new Map([...m.entries()].map(([k, v]) => [k, pct(v.confirmed, v.n)])), null, (k) => ({ note: N(m.get(k).confirmed) + ' de ' + N(m.get(k).n) }));
    const byLevel = new Map(), byCad = new Map();
    sd.forEach((x) => { tally(byLevel, x.level, ['confirmed', 'n'], x); tally(byCad, x.cadence, ['confirmed', 'n'], x); });
    const withLabels = (list, d) => list.map((x) => Object.assign(x, { label: lab(d, x.key) }));
    return {
      kpis: [
        kpi('Respondidas', N(tot), 'confirmadas o descartadas'),
        kpi('Confirmadas', P(pct(conf, tot)), N(conf) + ' de ' + N(tot), ok(pct(conf, tot)) && pct(conf, tot) < 50 ? 'var(--warn)' : null),
        kpi('Puntaje promedio', N0(wavg(sd, 'avg_score', 'n')), 'de 0 a 100'),
        kpi('Como cuotas', N(sum(sd, 'as_installments')), 'marcadas en cuotas'),
      ],
      cards: [
        gauge({ id: 'sub-g', tone: 'green', title: 'Detecciones confirmadas', value: pct(conf, tot), caption: 'de lo que el usuario respondió', rows: [{ label: 'Confirmadas', value: N(conf), c: COL.gold }, { label: 'Descartadas', value: N(tot - conf), c: '#fff' }] }),
        rank({ id: 'sub-level', size: 'sm', title: 'Acierto por nivel', sub: '«Detectada» se muestra como suscripción; «sugerida» sólo se propone.', max: 100, fmt: P, c: COL.green, items: withLabels(rate(byLevel), 'level') }),
        rank({ id: 'sub-cadence', size: 'sm', title: 'Acierto por ritmo', sub: 'Parte de las detecciones que el usuario confirmó.', max: 100, fmt: P, c: COL.blue, items: withLabels(rate(byCad), 'cadence') }),
        table({ id: 'sub-detection', wide: true, title: 'Detector por nivel y ritmo', sub: 'Si «sugerida» se descarta mucho, el umbral está bajo.', cols: [{ label: 'Nivel', align: 'left', w: 'minmax(90px,1.2fr)' }, { label: 'Ritmo', align: 'left', w: 'minmax(80px,1fr)' }, { label: 'Confirmadas', bar: true }, { label: 'Descartadas' }, { label: '% confirmadas', heat: true }, { label: 'Puntaje' }, { label: 'En cuotas' }], minW: '560px', rows: sd.slice().sort((a, b) => b.n - a.n).map((x) => [{ v: lab('level', x.level), fw: 500 }, { v: lab('cadence', x.cadence) }, nc(x.confirmed), N(x.rejected), pctLow(ok(x.pct_confirmed) ? +x.pct_confirmed : null, 50), N(x.avg_score), N(x.as_installments)]) }),
        table({ id: 'sub-merchants', wide: true, show: 8, title: 'Por comercio', sub: 'Cuáles se confirman y cuáles se descartan.', cols: [{ label: 'Comercio', align: 'left', w: 'minmax(130px,1.6fr)' }, { label: 'Categoría', align: 'left', w: 'minmax(100px,1.2fr)' }, { label: 'Confirmadas', bar: true }, { label: 'Descartadas' }, { label: '% confirmadas', heat: true }, { label: 'Puntaje' }], minW: '560px', rows: sm.map((x) => [{ v: mlab(x.merchant), fw: 500 }, { v: clab(x.category) }, nc(x.confirmed), N(x.rejected), pctLow(pct(x.confirmed, num(x.confirmed) + num(x.rejected)), 50), N(x.avg_score)]) }),
      ],
    };
  }

  if (id === 'pro') {
    const p30 = D.analytics_paywall_30d || [];
    const sh = sum(p30, 'installs_shown'), tr = sum(p30, 'installs_trial');
    const eng = (D.analytics_pro_engagement_30d || [])[0] || {};
    const pd = inR(D.analytics_paywall_daily, st);
    const shown = perDay(pd, (x) => x.shown), trials = perDay(pd, (x) => x.trials);
    const pw = p30.slice().sort((a, b) => num(b.installs_shown) - num(a.installs_shown));
    const best = Math.max(0, ...p30.map((x) => num(x.pct_conversion)));
    return {
      kpis: [
        kpi('Vieron el paywall', N(sh), '30 días'),
        kpi('Iniciaron la prueba', N(tr), '30 días'),
        kpi('Conversión', sh ? P(Math.round((tr / sh) * 1000) / 10) : '—', 'paywall → prueba, 30 días'),
        kpi('Pro sin usar nada Pro', N(eng.not_using_pro_features), ok(eng.pro_installs) ? 'de ' + N(eng.pro_installs) + ' Pro, 30 días' : '—', num(eng.not_using_pro_features) ? 'var(--warn)' : null),
        kpi('Funciones Pro por persona', N(eng.avg_features), 'promedio, 30 días'),
      ],
      cards: [
        gauge({ id: 'conv-g', title: 'Paywall → prueba', value: sh ? (tr / sh) * 100 : null, caption: 'de quienes vieron el paywall lo probaron', rows: [{ label: 'Vieron el paywall', value: N(sh), c: '#fff' }, { label: 'Iniciaron la prueba', value: N(tr), c: COL.gold }] }),
        bars(ctx, { id: 'paywall-day', size: 'lg', title: 'Paywall por día', sub: 'Veces mostrado y pruebas iniciadas.', keys: days, tipFn: (d) => fd(d) + ' · ' + N(shown(d)) + ' mostrado · ' + N(trials(d)) + ' pruebas', series: [{ label: 'Mostrado sin prueba', c: COL.ink, get: (d) => Math.max(0, shown(d) - trials(d)) }, { label: 'Pruebas', c: COL.a, get: trials }] }),
        tiles({ id: 'paywall', wide: true, title: 'Qué función vende', sub: 'Personas que vieron el paywall por cada función y cuántas probaron. En azul, la que mejor convierte.', meta: '30 días',
          items: pw.map((x) => ({ kicker: N(x.installs_shown) + ' vieron', title: lab('pro', x.feature), sub: N(x.installs_trial) + ' probaron', value: P(x.pct_conversion), foot: 'conversión a prueba', tone: best > 0 && num(x.pct_conversion) === best ? 'blue' : 'dark' })),
          detail: table({ id: 'paywall-d', show: Infinity, cols: [{ label: 'Función', align: 'left', w: 'minmax(96px,1.4fr)' }, { label: 'Vieron', bar: true }, { label: 'Probaron' }, { label: 'Conversión', heat: true }], rows: pw.map((x) => [{ v: lab('pro', x.feature), fw: 500 }, nc(x.installs_shown), N(x.installs_trial), pctCell(x.pct_conversion)]) }) }),
        rank({ id: 'prouse', title: 'Uso de funciones Pro', sub: 'Una vez al día por función, sólo siendo Pro. En personas·día.', c: COL.gold, items: items(group(inR(D.analytics_pro_feature_usage_daily, st), (x) => x.feature, (x) => x.installs), 'pro') }),
        rank({ id: 'buy-result', title: 'Compras que no se completaron', sub: 'Y lo que pasó con «Restaurar compras».', tone: 'dark', items: items(group(inR(D.analytics_actions_daily, st).filter((x) => x.event === 'pro_purchase_result'), (x) => x.a, (x) => x.n), 'buy') }),
        mix({ id: 'themes', title: 'Temas elegidos', sub: 'Personas que eligieron cada tema.', meta: '30 días', bigSub: 'personas', items: (D.analytics_themes_30d || []).map((x) => ({ label: x.theme, value: num(x.installs), note: N(x.changes) + ' cambios' })) }),
      ],
    };
  }

  if (id === 'calidad') {
    const lp = inR(D.analytics_launch_perf_daily, st);
    const lpd = new Map(); lp.forEach((x) => { const d = String(x.day).slice(0, 10); (lpd.get(d) || lpd.set(d, []).get(d)).push(x); });
    const lv = (d, k) => { const xs = lpd.get(d); return xs ? wavg(xs, k, 'launches') : 0; };
    const sb = inR(D.analytics_stability_daily, st);
    const er = inR(D.analytics_errors_daily, st);
    const un = inR(D.analytics_unlock_daily, st);
    const unT = sum(un, 'attempts'), unOk = sum(un.filter((x) => x.result === 'ok'), 'attempts');
    const sp = inR(D.analytics_screen_perf_daily, st); const spm = byDay(sp);
    const mk = inR(D.analytics_metrickit_daily, st);
    const mkv = new Map(); mk.forEach((x) => { const a = mkv.get(x.app_version) || []; a.push(x); mkv.set(x.app_version, a); });
    const crashes = sum(sb, 'crashes'), hangs = sum(sb, (x) => num(x.hangs_metrickit) + num(x.main_hangs));
    const erg = new Map(); er.forEach((x) => { const k = x.domain + ' · ' + x.code; const a = erg.get(k) || { e: 0, i: 0 }; a.e += num(x.errors); a.i += num(x.installs); erg.set(k, a); });
    return {
      kpis: [
        kpi('Arranque p50', MS(lp.length ? wavg(lp, 'p50_ms', 'launches') : null), 'toque → primer dibujo', null, lp.length ? wavg(lp, 'p50_ms', 'launches') : null),
        kpi('Arranque p90', MS(lp.length ? wavg(lp, 'p90_ms', 'launches') : null), 'ponderado por arranques', null, lp.length ? wavg(lp, 'p90_ms', 'launches') : null),
        kpi('Crashes', N(crashes), 'MetricKit', crashes ? 'var(--neg)' : null),
        kpi('Cuelgues', N(hangs), 'MetricKit + hilo principal ≥ 2 s', hangs ? 'var(--warn)' : null),
        kpi('Errores', N(sum(er, 'errors')), 'como mucho uno cada 10 min'),
        kpi('Face ID fallido', unT ? P(Math.round(((unT - unOk) / unT) * 1000) / 10) : '—', N(unT) + ' intentos'),
      ],
      cards: [
        bars(ctx, { id: 'launch', size: 'lg', area: true, title: 'Arranque', sub: 'Del toque en el ícono al primer dibujo.', big: MS(lp.length ? wavg(lp, 'p50_ms', 'launches') : null), bigSub: 'p50 del rango', keys: days, fmt: MS, tipFn: (d, v) => fd(d) + ' · p50 ' + MS(v[0]) + ' · p90 ' + MS(v[1]), series: [{ label: 'p50', c: COL.a, get: (d) => lv(d, 'p50_ms') }, { label: 'p90', c: COL.ink, dash: true, get: (d) => lv(d, 'p90_ms') }] }),
        gauge({ id: 'faceid', tone: 'green', title: 'Face ID', value: pct(unOk, unT), caption: 'de los intentos de desbloqueo salen bien', rows: [{ label: 'Correctos', value: N(unOk), c: COL.gold }, { label: 'Fallidos o cancelados', value: N(unT - unOk), c: '#fff' }] }),
        bars(ctx, { id: 'stability', title: 'Crashes y cuelgues', sub: 'Por día, todas las versiones.', big: N(crashes), bigSub: 'crashes · ' + N(hangs) + ' cuelgues', keys: days, series: [{ label: 'Crashes', c: COL.a, get: perDay(sb, (x) => x.crashes) }, { label: 'Cuelgues (MetricKit)', c: COL.gold, get: perDay(sb, (x) => x.hangs_metrickit) }, { label: 'Hilo principal', c: COL.ink, get: perDay(sb, (x) => x.main_hangs) }] }),
        table({ id: 'errors', tone: 'dark', title: 'Errores', sub: 'Por dominio y código.', cols: [{ label: 'Dominio · código', align: 'left', w: 'minmax(150px,2fr)' }, { label: 'Errores', bar: true }, { label: 'Pers·día' }], rows: [...erg.entries()].sort((a, b) => b[1].e - a[1].e).map(([k, a]) => [{ v: k }, nc(a.e), N(a.i)]) }),
        mix({ id: 'unlock', title: 'Face ID por resultado', sub: 'Intentos de desbloqueo.', bigSub: 'intentos', items: items(group(un, (x) => x.result, (x) => x.attempts), 'unlock', (k) => (k === 'ok' ? { c: COL.green } : {})) }),
        bars(ctx, { id: 'screenperf', area: true, title: 'Carga del Resumen', sub: 'Lo más pesado del Resumen (dashboard_catalog), una vez por arranque.', keys: days, fmt: MS, tipFn: (d) => { const x = spm.get(d); return x ? fd(d) + ' · p50 ' + MS(x.p50_ms) + ' · p90 ' + MS(x.p90_ms) : fd(d) + ' · sin datos'; }, series: [{ label: 'p50', c: COL.green, get: (d) => num(spm.get(d) && spm.get(d).p50_ms) }, { label: 'p90', c: COL.ink, dash: true, get: (d) => num(spm.get(d) && spm.get(d).p90_ms) }] }),
        table({ id: 'metrickit', wide: true, title: 'Informe diario de iOS por versión', sub: 'Promedios de MetricKit.', cols: [{ label: 'Versión', align: 'left', w: 'minmax(70px,1fr)' }, { label: 'Informes', bar: true }, { label: 'Arranque' }, { label: 'Reanudar' }, { label: 'Cuelgue' }, { label: 'Memoria pico' }, { label: 'Salidas anómalas' }], minW: '620px', rows: [...mkv.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([v, xs]) => [{ v, fw: 500 }, nc(sum(xs, 'reports')), MS(wavg(xs, 'avg_launch_ms', 'reports')), MS(wavg(xs, 'avg_resume_ms', 'reports')), MS(wavg(xs, 'avg_hang_ms', 'reports')), N0(wavg(xs, 'avg_peak_memory_mb', 'reports')) + ' MB', N(sum(xs, 'fg_abnormal_exits'))]) }),
      ],
    };
  }

  if (id === 'adopcion') {
    const a = (D.analytics_adoption_latest || [])[0] || {};
    const F = [['pct_gmail', 'Gmail conectado'], ['pct_outlook', 'Outlook conectado'], ['pct_notifications', 'Notificaciones'], ['pct_with_rules', 'Con reglas de comercio'], ['pct_budget', 'Presupuesto'], ['pct_app_lock', 'Face ID'], ['pct_with_friends', 'Con amigos'], ['pct_widgets', 'Widgets'], ['pct_pro', 'Pro']];
    const RC = [COL.a, COL.blue, COL.ink, COL.green, COL.gold];
    const list = F.filter(([k]) => a[k] != null).map(([k, l]) => ({ label: l, value: num(a[k]) })).sort((x, y) => y.value - x.value);
    return {
      kpis: [kpi('Instalaciones con foto', N(a.installs), 'últimos 14 días'), kpi('Reglas por persona', N(a.avg_rules), 'promedio'), kpi('Gmail conectado', P(a.pct_gmail), ''), kpi('Pro', P(a.pct_pro), '')],
      cards: [rings({ id: 'adoption', wide: true, title: 'Adopción de ajustes', sub: 'Parte de las instalaciones con cada ajuste activo en su foto diaria más reciente.', items: list.map((x, i) => Object.assign(x, { c: RC[i % RC.length] })),
        detail: table({ id: 'adoption-d', show: Infinity, cols: [{ label: 'Ajuste', align: 'left', w: 'minmax(140px,2fr)' }, { label: '% de instalaciones', heat: true }, { label: 'Instalaciones aprox.' }], rows: list.map((x) => [{ v: x.label, fw: 500 }, pctCell(x.value), ok(a.installs) ? N0((x.value / 100) * num(a.installs)) : '—']) }) })],
    };
  }

  if (id === 'versiones') {
    const v = D.analytics_versions_7d || [];
    const tot = sum(v, 'installs');
    const byV = group(v, (x) => x.app_version, (x) => x.installs);
    const top = [...byV.entries()].sort((a, b) => b[1] - a[1])[0];
    const as = sum(v.filter((x) => x.channel === 'appstore'), 'installs');
    return {
      kpis: [kpi('Versión más usada', top ? top[0] : '—', top && tot ? P(Math.round((top[1] / tot) * 1000) / 10) : ''), kpi('Instalaciones', N(tot), '7 días'), kpi('En App Store', tot ? P(Math.round((as / tot) * 1000) / 10) : '—', 'el resto en TestFlight')],
      cards: [
        mix({ id: 'versions', title: 'Por versión', sub: 'Instalaciones activas en 7 días.', bigSub: 'instalaciones', items: items(byV) }),
        table({ id: 'versions-ch', title: 'Por versión y canal', sub: 'Una instalación puede aparecer en dos versiones si actualizó.', cols: [{ label: 'Versión', align: 'left', w: 'minmax(70px,1fr)' }, { label: 'Canal', align: 'left', w: 'minmax(90px,1fr)' }, { label: 'Instalaciones', bar: true }, { label: '%' }], rows: v.slice().sort((a, b) => num(b.installs) - num(a.installs)).map((x) => [{ v: x.app_version, fw: 500 }, { v: lab('channel', x.channel) }, nc(x.installs), pctCell(tot ? (num(x.installs) / tot) * 100 : null)]) }),
      ],
    };
  }
  return { kpis: [], cards: [] };
}

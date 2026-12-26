// Sección «Pantallas» del panel: Resumen, Movimientos, Metas, Amigos y el «+» dibujados como en la app,
// con un mapa de calor de cuánto se toca cada pieza, el ranking, qué pasa después de los toques clave
// y cómo terminan las sesiones. Datos: `analytics_screens(p_from, p_to)` (sql/altanto_analytics_v31_pantallas.sql),
// con el mismo rango y la misma audiencia del panel.
//
// Igual que Lectores, va encerrada en una función y dibuja en su propio elemento, que el panel muda a
// [data-own="pantallas"] en cada dibujo. Usa shadow DOM: sus estilos (pantallas.css) no se cruzan con
// los del panel. Sin sesión, o si falta v31, muestra la foto del 30 de noviembre de 2026 (TestFlight sin
// el equipo, 3.8.3 y 3.8.4 hasta la build 12) con la misma forma que la función.
'use strict';
(function () {
  const SB = 'https://zxfeixwrruclypwjuhnl.supabase.co';
  const KEY = 'sb_publishable_wJE6quWd2Lu_4rgYvF39CA_iur9-VeT';
  const LS = 'agrupay-pantallas-ui';
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const N = (v) => Number(v || 0).toLocaleString('es-PE');
  const D1 = (v) => (Math.round(Number(v || 0) * 10) / 10).toLocaleString('es-PE');
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const of = (a, b) => N(a) + ' de ' + N(b);
  const C = (s) => '<code>' + esc(s) + '</code>';

  const PHONES = {
 "summary": "<div class=\"scr\">\n<div class=\"sb\"><span>9:41</span><span>●●● 100 %</span></div>\n<div class=\"row\">\n<div class=\"hs pill\" data-k=\"pref\">Preferencias ⌄</div>\n<span class=\"sp\"></span>\n<div class=\"hs circ\" data-k=\"asis\">✦</div>\n<div class=\"hs circ\" data-k=\"cuenta\">J</div>\n</div>\n<div class=\"hero\">\n<div class=\"row\"><div class=\"hs pill\" data-k=\"mes\">Noviembre ⌄</div><div class=\"hs row\" data-k=\"flechas\" style=\"gap:4px;padding:2px 6px 2px 2px;border-radius:999px;flex:none\"><span class=\"circ sm\">‹</span><span class=\"circ sm\">›</span></div><span class=\"sp\"></span><div class=\"hs circ\" data-k=\"ojo\">◉</div></div>\n<div class=\"amt\">S/ 2,340<span style=\"font-size:20px\">.50</span></div>\n<div class=\"row\" style=\"flex-wrap:wrap;margin-top:6px\"><div class=\"hs chip dk\" data-k=\"meta\">● S/ 80 para hoy</div><span class=\"chip\">Ingresaste S/ 3.1k</span></div>\n</div>\n<div class=\"card\">\n<div class=\"row\" style=\"align-items:flex-start\">\n<div class=\"hs\" data-k=\"barra\" style=\"flex:1;padding:2px 4px\"><b style=\"font-size:21px;font-weight:600;letter-spacing:-.02em\">S/ 42.90</b><br><small style=\"color:var(--ink2)\">Hoy, 30 nov · Ver detalle ›</small></div>\n<div class=\"hs chip\" data-k=\"modo\">Días ⌄</div>\n</div>\n<div class=\"hs\" data-k=\"barsel\" style=\"padding:2px\"><div class=\"bars\"><i style=\"height:67%\"></i><i style=\"height:42%\"></i><i style=\"height:92%\"></i><i style=\"height:33%\"></i><i style=\"height:75%\"></i><i style=\"height:58%\"></i><i class=\"x\" style=\"height:100%\"></i></div><div class=\"days\"><span>24</span><span>25</span><span>26</span><span>27</span><span>28</span><span>29</span><span class=\"x\">30</span></div></div>\n<div class=\"row\" style=\"margin-top:8px\"><span class=\"chip\">↑ S/ 8 sobre tu promedio</span></div>\n<div class=\"row\" style=\"margin-top:6px\"><div class=\"hs\" data-k=\"desliz\" style=\"flex:1;text-align:center;color:var(--ink2);font-size:11.5px;padding:3px\">‹ desliza para otra semana ›</div><div class=\"hs chip\" data-k=\"hoy\">Hoy ›</div></div>\n</div>\n<div class=\"sech\">Noviembre · Estadísticas</div>\n<div class=\"hs g2\" data-k=\"stats\" style=\"margin-top:0\">\n<div class=\"st\"><small>Neto del mes</small><b>S/ 760</b></div>\n<div class=\"st\"><small>Ritmo del mes</small><b>72%</b></div>\n<div class=\"st\"><small>Por día</small><b>S/ 78</b></div>\n<div class=\"st\"><small>Gasto más grande</small><b>S/ 420</b></div>\n</div>\n<div class=\"sech\">Atajos</div>\n<div class=\"hs pend\" data-k=\"pend\" style=\"margin-top:0\"><span class=\"num\">12</span><div style=\"flex:1\"><b style=\"font-size:13px\">Por clasificar</b><br><small style=\"color:var(--ink2)\">12 de este mes</small></div><span class=\"cta\">Clasificar</span></div>\n<div class=\"g2\">\n<div class=\"hs tile\" data-k=\"cat\"><b>Categorías</b><small>Comida S/ 640<br>Transporte S/ 380<br>Supermercado S/ 310</small></div>\n<div class=\"hs tile\" data-k=\"amig\"><b>Amigos</b><small>Te deben S/ 85<br>2 pendientes</small></div>\n</div>\n<div class=\"hs tile\" data-k=\"rec\" style=\"margin-top:8px;min-height:0\"><b>Recurrentes</b><small>Netflix, Spotify y 3 más · S/ 214 al mes</small></div>\n<div class=\"tabbar\"><b>Resumen</b><span>Movimientos</span><span>＋</span><span>Metas</span><span>Amigos</span></div>\n</div>",
 "movements": "<div class=\"scr\">\n<div class=\"sb\"><span>9:41</span><span>●●● 100 %</span></div>\n<div class=\"top3\"><div class=\"hs\" data-k=\"secmov\">Movimientos</div><div class=\"hs\" data-k=\"seccat\">Categorías</div><div class=\"hs\" data-k=\"sectag\">Etiquetas</div></div>\n<div class=\"row\" style=\"align-items:flex-end\"><div style=\"flex:1\"><div class=\"ttl\">Movimientos</div><div class=\"sub\" style=\"padding-bottom:6px\">48 movimientos</div></div><div class=\"hs row\" data-k=\"flechas\" style=\"gap:4px;padding:2px 6px 2px 2px;border-radius:999px;margin-bottom:8px;flex:none\"><span class=\"circ sm\">‹</span><span class=\"circ sm\">›</span></div></div>\n<div class=\"row\">\n<div class=\"hs srch\" data-k=\"buscar\">⌕ Buscar</div>\n<div class=\"hs fbtn\" data-k=\"filtros\">☰ Filtros</div>\n<div class=\"hs circ\" data-k=\"selec\" style=\"border-radius:12px\">☑</div>\n</div>\n<div class=\"hs short\" data-k=\"solo\"><span class=\"n\">12</span><span style=\"flex:1;font-weight:500\">Sin clasificar este mes</span><b style=\"font-size:12px\">Ver</b></div>\n<div class=\"dh\"><b>30</b><small>Hoy · domingo</small><span style=\"font-weight:600;font-size:12px\">S/ 61.40</span></div>\n<div class=\"list\">\n<div class=\"hs mv\" data-k=\"fila\"><span class=\"ic\">🍔</span><div class=\"tx\">Rappi<small>Comida · BCP</small></div><span class=\"m\">S/ 42.90</span></div>\n<div class=\"mv\"><span class=\"ic\">?</span><div class=\"tx\">Plin a Juan<small>Sin categoría</small></div><span class=\"hs clb\" data-k=\"clasif\">Clasificar ›</span></div>\n<div class=\"hs mv\" data-k=\"menu\"><span class=\"ic\">🚕</span><div class=\"tx\">Cabify<small>Transporte · mantener: menú</small></div><span class=\"m\">S/ 18.50</span></div>\n</div>\n<div class=\"dh\"><b>29</b><small>Ayer · sábado</small><span style=\"font-weight:600;font-size:12px\">S/ 96.20</span></div>\n<div class=\"list\">\n<div class=\"mv\"><span class=\"ic\">?</span><div class=\"tx\">Tambo<small>Sin categoría</small></div><span class=\"hs clb\" data-k=\"rafaga\">Clasificar ›</span></div>\n</div>\n<div class=\"mini\">con «Sin clasificar» puesto, tocar abre la ráfaga</div>\n<div class=\"hs more\" data-k=\"earlier\">Mostrar resultados en meses anteriores</div>\n<div class=\"tabbar\"><span>Resumen</span><b>Movimientos</b><span>＋</span><span>Metas</span><span>Amigos</span></div>\n</div>\n<div class=\"fsheet\">\n<h4>Hoja de Filtros <small>se abre con «Filtros»</small></h4>\n<div class=\"seg3\" style=\"margin-top:0\"><div class=\"hs\" data-k=\"todo\">Todo</div><div class=\"hs cur\" data-k=\"gastos\">Gastos</div><div class=\"hs\" data-k=\"ingresos\">Ingresos</div></div>\n<div class=\"hs frow\" data-k=\"mesf\"><span>Mes y fechas</span><small>Noviembre ›</small></div>\n<div class=\"hs frow\" data-k=\"cuentas\"><span>Cuentas</span><small>Todas ›</small></div>\n<div class=\"hs frow\" data-k=\"refine\"><span>Ordenar, monto, categorías, etiquetas, comercios</span><small>›</small></div>\n</div>",
 "goals": "<div class=\"scr\">\n<div class=\"sb\"><span>9:41</span><span>●●● 100 %</span></div>\n<div class=\"row\"><span class=\"sp\"></span><div class=\"top3\" style=\"margin:0;width:118px\"><div class=\"hs\" data-k=\"plan\">◎</div><div class=\"hs\" data-k=\"hist\">◷</div></div></div>\n<div class=\"ttl\">Metas</div>\n<div class=\"sub\">Noviembre</div>\n<div class=\"sech\" style=\"margin-top:6px\">¿Qué quieres hacer?</div>\n<div class=\"hs obj\" data-k=\"orden\"><span class=\"ic\">▦</span><div style=\"flex:1\"><b>Ordenar mi mes</b><small>Cuánto gastar y cuánto apartar</small></div>›</div>\n<div class=\"hs obj\" data-k=\"bajar\"><span class=\"ic\">≡</span><div style=\"flex:1\"><b>Bajar un gasto</b><small>Tope para una categoría</small></div>›</div>\n<div class=\"hs obj\" data-k=\"recup\"><span class=\"ic\">↑</span><div style=\"flex:1\"><b>Recuperar margen</b><small>Si el mes se complicó</small></div>›</div>\n<div class=\"note\">Aún no tienes presupuesto. Lo defines en Ordenar mi mes y Resumen lo usará para su Ritmo.</div>\n<div class=\"tabbar\"><span>Resumen</span><span>Movimientos</span><span>＋</span><b>Metas</b><span>Amigos</span></div>\n</div>\n<div class=\"panel\">\n<h4>Con un plan armado <small>4 de 24 tienen presupuesto</small></h4>\n<div class=\"row\"><div class=\"hs pill\" data-k=\"ajustes\">S/ 2,400 al mes ⌄</div><span class=\"sp\"></span><div class=\"hs row\" data-k=\"flechas\" style=\"gap:4px;padding:2px 6px 2px 2px;border-radius:999px;flex:none\"><span class=\"circ sm\">‹</span><span class=\"circ sm\">›</span></div></div>\n<div class=\"hero2\"><small>Hoy puedes gastar</small><b>S/ 80</b><small>Vas S/ 120 bajo el plan del mes</small></div>\n<div class=\"row\" style=\"margin-top:8px\"><div class=\"hs chip\" data-k=\"lente\">◐ Contar extraordinarios</div><span class=\"sp\"></span><div class=\"hs chip\" data-k=\"como\">¿Cómo se calcula?</div></div>\n<div class=\"hs card\" data-k=\"semana\" style=\"margin-top:8px\"><b style=\"font-size:13px\">Esta semana</b><div class=\"days\" style=\"display:flex;gap:4px;margin-top:6px;font-size:10.5px;color:var(--ink2)\"><span style=\"flex:1\">L ●</span><span style=\"flex:1\">M ●</span><span style=\"flex:1\">M ○</span><span style=\"flex:1\">J ●</span><span style=\"flex:1\">V ○</span><span style=\"flex:1\">S</span><span style=\"flex:1\">D</span></div></div>\n<div class=\"hs card\" data-k=\"presup\" style=\"margin-top:8px\"><b style=\"font-size:13px\">Partes del mes</b><br><small style=\"color:var(--ink2)\">Día a día · Fijos · Extraordinarios</small></div>\n</div>",
 "friends": "<div class=\"scr\">\n<div class=\"sb\"><span>9:41</span><span>●●● 100 %</span></div>\n<div class=\"row\"><div class=\"hs circ\" data-k=\"perfil\">J</div><span class=\"sp\"></span><div class=\"top3\" style=\"margin:0;width:150px\"><div class=\"hs\" data-k=\"deudas\">◑</div><div class=\"hs\" data-k=\"chats\">◌</div><div class=\"hs\" data-k=\"social\">☺</div></div></div>\n<div class=\"ttl\">Deudas</div>\n<div class=\"sub\">Te deben S/ 85 · debes S/ 20</div>\n<div class=\"hs short\" data-k=\"revisar\"><span class=\"n\">2</span><span style=\"flex:1;font-weight:500\">Pagos por confirmar</span><b style=\"font-size:12px\">Revisar</b></div>\n<div class=\"list\" style=\"margin-top:10px\">\n<div class=\"prow\"><div class=\"hs row\" data-k=\"persona\" style=\"flex:1;gap:8px\"><span class=\"ic\">A</span><div class=\"tx\" style=\"line-height:1.2\">Ana<br><small style=\"color:var(--ink2);font-size:10.5px\">Te debe S/ 45 · Cena</small></div></div><span class=\"hs clb\" data-k=\"recordar\">WhatsApp</span></div>\n<div class=\"prow\"><span class=\"ic\">L</span><div class=\"tx\" style=\"flex:1;line-height:1.2\">Luis<br><small style=\"color:var(--ink2);font-size:10.5px\">Te debe S/ 40 · Taxi</small></div><span class=\"clb\">WhatsApp</span></div>\n<div class=\"prow\"><span class=\"ic\">?</span><div class=\"tx\" style=\"flex:1;line-height:1.2\">Cena del sábado<br><small style=\"color:var(--hot);font-size:10.5px\">Por repartir</small></div><span class=\"hs clb\" data-k=\"repartir\">Repartir</span></div>\n</div>\n<div class=\"hs more\" data-k=\"cerradas\">Cerradas</div>\n<div class=\"btns\"><div class=\"hs lite\" data-k=\"registrar\">Registrar pago</div><div class=\"hs dark\" data-k=\"cobrar\">Cobrar un gasto</div></div>\n<div class=\"tabbar\"><span>Resumen</span><span>Movimientos</span><span>＋</span><span>Metas</span><b>Amigos</b></div>\n</div>\n<div class=\"panel\">\n<h4>Social <small>la tercera píldora</small></h4>\n<div class=\"obj\"><span class=\"ic\">☺</span><div style=\"flex:1\"><b>Amigos</b><small>4 amigos · 1 solicitud</small></div></div>\n<div class=\"row\" style=\"margin-top:8px\"><div class=\"hs pill\" data-k=\"invitar\" style=\"flex:1;text-align:center\">Invitar</div><div class=\"hs pill\" data-k=\"aceptar\" style=\"flex:1;text-align:center\">Aceptar</div></div>\n</div>",
 "add": "<div class=\"scr\">\n<div class=\"sb\"><span>9:41</span><span>●●● 100 %</span></div>\n<div class=\"row\"><span class=\"circ\">✕</span><span class=\"sp\"></span><div class=\"hs pill\" data-k=\"moneda\">S/ ⌄</div></div>\n<div class=\"big\">S/ 0</div>\n<div class=\"cap\" style=\"justify-content:center\"><div class=\"hs pill\" data-k=\"fuente\">💵 Efectivo</div><div class=\"hs pill\" data-k=\"tipo\">↘ Gasto</div><div class=\"hs pill\" data-k=\"fecha\">📅 Hoy</div></div>\n<div class=\"hs pill\" data-k=\"detalle\" style=\"margin-top:10px;display:inline-block\">+ Detalle</div>\n<div class=\"sech\">Atajos</div>\n<div class=\"hs qk\" data-k=\"atajos\"><span>🚌<br>Pasaje<br>S/ 2.50</span><span>☕<br>Café<br>S/ 9</span><span style=\"display:grid;place-items:center\">＋</span></div>\n<div class=\"mini\" style=\"text-align:left\">Un toque rellena · dos toques guardan</div>\n<div class=\"sech\">Categoría</div>\n<div class=\"hs grid4\" data-k=\"cat\"><span>Comida</span><span>Transporte</span><span>Super</span><span>Más ›</span></div>\n<div class=\"hs pill\" data-k=\"tags\" style=\"margin-top:8px;display:inline-block;font-size:12px\">Comida · #oficina</div>\n<div class=\"row\" style=\"margin-top:10px\"><div class=\"hs pill\" data-k=\"repetir\" style=\"flex:1\">↻ Repetir</div><div class=\"hs pill\" data-k=\"guardaratajo\" style=\"flex:1\">☆ Guardar como atajo</div></div>\n<div class=\"row\" style=\"margin-top:12px\"><div class=\"hs circ\" data-k=\"mic\" style=\"width:44px;height:44px\">🎤</div><div class=\"hs pill\" data-k=\"anadir\" style=\"flex:1;text-align:center;background:var(--ink);color:var(--phone);padding:12px\">Añadir S/ 0</div></div>\n<div class=\"tabbar\"><span>Resumen</span><span>Movimientos</span><b class=\"hs\" data-k=\"mas\" style=\"padding:0 8px;border-radius:999px\">＋</b><span>Metas</span><span>Amigos</span></div>\n<div class=\"mini\" style=\"text-align:center\"><span class=\"hs\" data-k=\"hold\" style=\"padding:2px 6px;border-radius:8px\">mantener «＋» abre la voz</span></div>\n</div>"
};
  const DEMO = {"from": "2026-10-21", "to": "2026-11-29", "active": 24, "new_sessions": 0, "all_sessions": 353, "el": {"summary:modo": {"p": 19, "t": 165}, "summary:pref": {"p": 18, "t": 142}, "summary:stats": {"p": 13, "t": 33}, "summary:barra": {"p": 11, "t": 75}, "summary:cuenta": {"p": 11, "t": 25}, "summary:pend": {"p": 11, "t": 32}, "summary:cat": {"p": 11, "t": 35}, "summary:asis": {"p": 10, "t": 18}, "summary:mes": {"p": 5, "t": 26}, "summary:ojo": {"p": 8, "t": 64}, "summary:amig": {"p": 8, "t": 12}, "summary:desliz": {"p": 5, "t": 38}, "summary:meta": {"p": 1, "t": 2}, "summary:rec": {"p": 1, "t": 1}, "movements:fila": {"p": 12, "t": 112}, "movements:clasif": {"p": 10, "t": 75}, "movements:rafaga": {"p": 9, "t": 45}, "movements:todo": {"p": 11, "t": 26}, "movements:ingresos": {"p": 9, "t": 19}, "movements:cuentas": {"p": 9, "t": 18}, "movements:gastos": {"p": 7, "t": 15}, "movements:solo": {"p": 7, "t": 19}, "movements:seccat": {"p": 6, "t": 25}, "movements:secmov": {"p": 5, "t": 21}, "movements:sectag": {"p": 5, "t": 15}, "movements:mesf": {"p": 4, "t": 6}, "movements:earlier": {"p": 4, "t": 5}, "movements:filtros": {"p": 2, "t": 2}, "goals:orden": {"p": 3, "t": 3}, "goals:hist": {"p": 2, "t": 2}, "goals:plan": {"p": 2, "t": 2}, "goals:ajustes": {"p": 1, "t": 1}, "friends:social": {"p": 15, "t": 143}, "friends:deudas": {"p": 11, "t": 18}, "friends:recordar": {"p": 4, "t": 18}, "friends:cobrar": {"p": 4, "t": 11}, "friends:repartir": {"p": 2, "t": 4}, "friends:invitar": {"p": 1, "t": 2}, "add:mas": {"p": 8, "t": 57}, "add:anadir": {"p": 1, "t": 8}, "add:cat": {"p": 1, "t": 7}, "add:mic": {"p": 2, "t": 5}, "add:hold": {"p": 1, "t": 1}}, "visits": {"summary": {"visits": 651, "people": 23, "sessions": 342, "med": 9.4, "b": [0, 0, 0, 0], "mins": 0}, "movements": {"visits": 410, "people": 20, "sessions": 200, "med": 8.1, "b": [0, 0, 0, 0], "mins": 0}, "goals": {"visits": 124, "people": 14, "sessions": 62, "med": 1.6, "b": [72, 41, 11, 0], "mins": 7}, "friends": {"visits": 184, "people": 15, "sessions": 83, "med": 3.9, "b": [65, 87, 23, 9], "mins": 32}, "add": {"visits": 33, "people": 3, "sessions": 25, "med": 10.4, "b": [0, 0, 0, 0], "mins": 0}}, "outcomes": {"summary": {"touched": 164, "left": 98, "only": 80}, "movements": {"touched": 124, "left": 39, "only": 37}, "goals": {"touched": 6, "left": 0, "only": 56}}, "flows": {"period": {"opened": 75, "sheets": 69, "med": 2.8}, "arrivals": {"show_all": {"n": 15, "p": 7, "did": 6, "opened": 4, "classified": 1}, "pend": {"n": 32, "p": 11, "did": 18, "opened": 15, "classified": 11}, "cat": {"n": 35, "p": 11, "did": 18, "opened": null, "classified": 7}}, "stats": {"sheets": 33, "p": 13, "med": 4, "followed": 5}, "classify": {"single": {"taps": 75, "p": 10, "done": 72, "classified_any": 57, "classified": 57, "items": 72, "completed": 0, "skipped": 0, "tagged": 6}, "burst": {"taps": 45, "p": 9, "done": 45, "classified_any": 41, "classified": 91, "items": 273, "completed": 17, "skipped": 38, "tagged": 1}}, "detail": {"views": 112, "p": 12, "med": 7.2, "acted": 39, "classified": 19, "shared": 11, "reminded": 6}, "goals": {"plan_sheets": 6, "plan_people": 4, "plan_med": 22.6, "order_taps": 3, "plan_start": 1, "plan_update": 1, "history_months": 0}, "friends": {"sessions": 78, "acted": 8, "remind": 6, "share": 6, "split": 1, "invite": 1}, "cobros": {"visits": 41, "ge2": 25, "ge10": 8}, "add": {"plus": 57, "plus_people": 8, "write": 31, "sheets": 33, "created_form": 8, "created_form_people": 1, "created_voice": 2, "created_voice_people": 1, "created_quick": 0, "created_siri": 0, "incomes": 0, "incomes_debt": 0, "dictations": 5, "discarded": 0, "precise": 0}}, "cats": {"base": 20, "people": {"clasifico": 16, "categorias": 13, "nueva": 9, "detalle": 8, "regla": 7, "usa_tags": 7, "etiquetas": 5, "etiqueto": 4, "limite": 2}, "counts": {"clasificados": 216, "cat_views": 103, "tag_views": 26, "detail_views": 37, "nueva_taps": 30, "reglas": 21, "corregidas": 3, "propias_people": 8}, "closures": {"solo_cat": 135, "cat_tag": 12, "solo_tag": 5}, "sugg": {"shown": 63, "accepted": 31, "dismissed": 38, "people": 8}, "cats": [{"c": "personalizada", "n": 76}, {"c": "Transporte", "n": 54}, {"c": "Comida", "n": 36}, {"c": "Compras", "n": 10}, {"c": "Salud", "n": 8}, {"c": "Casa", "n": 7}, {"c": "Educación", "n": 6}, {"c": "Otros", "n": 6}, {"c": "Servicios", "n": 5}, {"c": "Supermercado", "n": 4}, {"c": "Entretenimiento", "n": 2}, {"c": "Suscripciones", "n": 2}]}, "snapshot": {"people": 24, "budget": 4, "friends": 5, "max_friends": 4}};

  const TABS = [['summary', 'Resumen'], ['movements', 'Movimientos'], ['goals', 'Metas'], ['friends', 'Amigos'], ['add', 'Añadir («+»)']];

  // ── Cada pantalla: textos y piezas. `n` nombre, `s` dónde está, `o` qué hace, `note(D)` el detalle.
  // `nw`: su evento llega con la build nueva (rama analiticas-precisas); sin sesiones nuevas se muestra «s/d».
  const SCREENS = {
    summary(D) {
      const v = D.visits.summary || {}, o = D.outcomes.summary || {}, f = D.flows, a = f.arrivals || {}, st = f.stats || {};
      const ses = (o.touched || 0) + (o.left || 0) + (o.only || 0);
      const per = f.period || {}, sa = a.show_all || {}, pe = a.pend || {}, ca = a.cat || {};
      const el = (k) => D.el['summary:' + k] || { p: 0, t: 0 };
      return {
        h1: pc(o.touched, ses) + ' % de las sesiones toca algo en Resumen; casi nadie sigue hacia Movimientos',
        lede: `${of(v.people, D.active)} personas activas vieron Resumen: ${N(v.visits)} visitas en ${N(v.sessions)} sesiones, ${D1(v.med)} s de mediana por visita.`,
        kpis: [[pc(o.touched, ses) + ' %', 'de las sesiones toca algo en Resumen'], [pc(o.only, ses) + ' %', 'solo mira Resumen y no toca nada'],
          [of(sa.n || 0, per.sheets || 0), 'hojas del periodo terminan en Movimientos'], [of(pe.classified || 0, pe.n || 0), 'toques en «Por clasificar» terminan clasificando']],
        principal: [
          ['Cuánto se toca.', `${pc(o.touched, ses)} % de las sesiones toca algo, ${pc(o.left, ses)} % se va a otra pestaña sin tocar y ${pc(o.only, ses)} % solo mira.`],
          ['El periodo se abre y se cierra.', `${N(per.opened)} toques abrieron ${N(per.sheets)} hojas del periodo, ${D1(per.med)} s de mediana; ${N(sa.n)} siguieron a Movimientos y ${N(sa.opened)} abrieron un movimiento.`],
          ['Las estadísticas se miran, no se exploran.', `${N(st.p)} personas abrieron alguna, ${D1(st.med)} s de mediana, y ${of(st.followed, st.sheets)} siguieron a otra pantalla.`],
          ['«Por clasificar» es el atajo que más rinde.', `${of(pe.classified, pe.n)} toques terminaron en una clasificación en menos de 5 minutos.`],
          ['Categorías.', `${N(ca.n)} toques de ${N(ca.p)} personas; ${N(ca.classified)} terminaron clasificando.`],
          ['Casi sin uso desde Resumen.', `Amigos (${N(el('amig').t)} toques), Recurrentes (${N(el('rec').t)}) y el chip de la meta (${N(el('meta').t)}).`],
        ],
        el: [
          { k: 'modo', n: 'Modo del gráfico', s: 'Menú «Días ⌄»', o: 'Cambia entre Días, Semanas y Meses.', note: () => 'Sin los duplicados que mandaban las copias del Resumen al deslizar pestañas.' },
          { k: 'pref', n: 'Preferencias y Ajustes', s: 'Menú del encabezado', o: 'Abre el menú con Ajustes, tema y acento.' },
          { k: 'stats', n: 'Estadísticas', s: 'Tiras del mes', o: 'Abre la hoja de esa estadística.', note: () => `${D1(st.med)} s de mediana abierta; ${of(st.followed, st.sheets)} siguieron a otra pantalla.` },
          { k: 'barra', n: 'Abrir el periodo', s: 'Monto y «Ver detalle ›», o volver a tocar la barra', o: 'Abre la hoja del periodo, con «Ver en Movimientos».', note: () => `${N(per.sheets)} hojas, ${D1(per.med)} s de mediana; ${N(sa.n)} siguieron a Movimientos.` },
          { k: 'cuenta', n: 'Tu cuenta', s: 'Avatar', o: 'Abre la hoja de la cuenta.' },
          { k: 'pend', n: 'Por clasificar', s: 'Primera tira de Atajos', o: 'Lleva a Movimientos con «Sin clasificar» puesto.', note: () => `${N(pe.did)} abrieron algo en 5 minutos y ${N(pe.classified)} clasificaron. Incluye la tira «Hoy».` },
          { k: 'cat', n: 'Categorías', s: 'Tarjeta de Atajos', o: 'Lleva a la sección Categorías de Movimientos.', note: () => `${N(ca.did)} abrieron algo en 5 minutos y ${N(ca.classified)} clasificaron.` },
          { k: 'asis', n: 'Asistente', s: 'Botón ✦', o: 'Abre la hoja del asistente.' },
          { k: 'mes', n: 'Menú de meses', s: 'Cápsula del mes', o: 'Cambia el mes de todo Resumen.' },
          { k: 'flechas', n: 'Flechas de mes', s: '‹ › junto al mes', o: 'Mes anterior o siguiente, y «Volver a este mes».', nw: 1 },
          { k: 'ojo', n: 'Ocultar montos', s: 'Ojito', o: 'Tapa o muestra las cifras.' },
          { k: 'amig', n: 'Amigos', s: 'Tarjeta de Atajos', o: 'Lleva a Deudas o a Amigos según lo pendiente.' },
          { k: 'desliz', n: 'Deslizar el gráfico', s: 'Gesto', o: 'Pasa a la semana o al periodo anterior.' },
          { k: 'meta', n: 'Chip de la meta', s: 'Bajo el monto', o: 'Abre Metas en el límite de hoy.' },
          { k: 'rec', n: 'Recurrentes', s: 'Tarjeta de Atajos', o: 'Abre la lista, un recurrente o la revisión.', note: () => 'Las builds anteriores sólo contaban la vista de la lista: puede estar subcontado.' },
          { k: 'barsel', n: 'Elegir una barra', s: 'Primer toque en un día', o: 'Muestra el monto de ese día arriba.', nw: 1 },
          { k: 'hoy', n: '«Hoy ›»', s: 'Aparece al deslizar atrás', o: 'Vuelve el gráfico al periodo actual.', nw: 1 },
        ],
        flows: [
          { h: 'Barra del gráfico', p: 'La hoja del periodo se mira un instante.', steps: [['Toques para abrir el periodo', per.opened], ['Hoja del periodo abierta', per.sheets], ['«Ver en Movimientos»', sa.n], ['Abrió un movimiento', sa.opened]] },
          { h: 'Estadísticas', p: 'Un dato para mirar, no una puerta.', steps: [['Hojas de estadística', st.sheets], ['Siguió a otra pantalla', st.followed]] },
          { h: 'Por clasificar', p: 'El atajo que más termina en acción.', steps: [['Toques en la tira', pe.n], ['Abrió algo en 5 minutos', pe.did], ['Clasificó en 5 minutos', pe.classified]] },
          { h: 'Categorías', p: '', steps: [['Toques en la tarjeta', ca.n], ['Abrió algo en 5 minutos', ca.did], ['Clasificó en 5 minutos', ca.classified]] },
        ],
        sesh2: 'Cómo terminan las sesiones con Resumen', sesunit: 'sesiones', sesnote: 'De {n} sesiones con Resumen.',
        ses: [['Tocó algo en Resumen', o.touched, 'var(--hot)'], ['Se fue a otra pestaña sin tocar', o.left, 'var(--blue)'], ['Solo miró Resumen', o.only, 'var(--mid)']],
        recos: [['Hacer útil la hoja del periodo.', 'Mostrar ahí los movimientos del día, para que no haga falta «Ver en Movimientos».'], ['Subir «Por clasificar».', 'Es el atajo que más termina en una acción.'], ['Las estadísticas sirven como dato rápido.', 'No conviene sumarles más profundidad.'], ['Amigos, Recurrentes y la meta casi no se tocan desde Resumen.', 'Pueden achicarse sin que nadie lo extrañe.']],
        visits: v.visits,
      };
    },

    movements(D) {
      const v = D.visits.movements || {}, o = D.outcomes.movements || {}, f = D.flows, cs = (f.classify || {}).single || {}, cb = (f.classify || {}).burst || {};
      const dt = f.detail || {}, a = f.arrivals || {}, pe = a.pend || {}, sa = a.show_all || {};
      const ses = (o.touched || 0) + (o.left || 0) + (o.only || 0);
      const el = (k) => D.el['movements:' + k] || { p: 0, t: 0 };
      const ct = D.cats || { people: {}, counts: {}, closures: {}, sugg: {}, cats: [] };
      const closed = (ct.closures.solo_cat || 0) + (ct.closures.cat_tag || 0) + (ct.closures.solo_tag || 0);
      const propias = (ct.cats.find((x) => x.c === 'personalizada') || {}).n || 0;
      return {
        h1: 'En Movimientos se clasifica fila por fila; casi nadie cambia de mes ni filtra',
        lede: `${of(v.people, D.active)} personas activas abrieron Movimientos: ${N(v.visits)} visitas a la lista en ${N(v.sessions)} sesiones, ${D1(v.med)} s de mediana por visita.`,
        kpis: [[pc(o.touched, ses) + ' %', 'de las sesiones con Movimientos toca algo ahí'], [of(cs.classified_any, cs.taps), '«Clasificar ›» en una fila terminan en una categoría'],
          [of(cb.classified, cb.items), 'movimientos en cola de la ráfaga se clasifican'], [pc((dt.views || 0) - (dt.acted || 0), dt.views) + ' %', 'de los movimientos abiertos se cierran sin hacer nada']],
        principal: [
          ['«Clasificar ›» en la fila es lo que mejor funciona.', `${of(cs.classified_any, cs.taps)} toques terminan en una categoría (${pc(cs.classified_any, cs.taps)} %), de ${N(cs.p)} personas.`],
          ['La ráfaga rinde poco.', `${N(cb.taps)} ráfagas pusieron ${N(cb.items)} movimientos en cola y se clasificaron ${N(cb.classified)} (${pc(cb.classified, cb.items)} %); ${N(cb.completed)} llegaron al final.`],
          ['El detalle se abre para mirar.', `${N(dt.views)} aperturas de ${N(dt.p)} personas, ${D1(dt.med)} s de mediana; en ${of((dt.views || 0) - (dt.acted || 0), dt.views)} no pasó nada más.`],
          ['Mes, cuentas y filtros.', `${N(el('mesf').t + el('flechas').t)} cambios de mes, ${N(el('cuentas').t)} toques en Cuentas, «Filtros» abierto ${N(el('filtros').t)} veces y ${N(el('refine').t)} filtros finos.`],
          ['Llegar desde Resumen.', `De ${N(pe.n)} llegadas por «Por clasificar», ${N(pe.classified)} clasificaron; desde la hoja del periodo, ${of(sa.classified, sa.n)}.`],
          ['Categorías propias y casi sin etiquetas.', `${pc(propias, ct.counts.clasificados)} % de lo clasificado va a una categoría propia; ${of(ct.closures.cat_tag + ct.closures.solo_tag, closed)} cierres llevaron etiqueta.`],
        ],
        el: [
          { k: 'fila', n: 'Abrir un movimiento', s: 'Tocar una fila', o: 'Abre el detalle del movimiento.', note: () => `${D1(dt.med)} s de mediana. Dentro: clasificar o corregir ${N(dt.classified)}, compartir o dividir ${N(dt.shared)}, recordar un cobro ${N(dt.reminded)}.` },
          { k: 'clasif', n: '«Clasificar ›» en una fila', s: 'Fila sin categoría', o: 'Abre la hoja de clasificar con ese movimiento.', note: () => `${of(cs.done, cs.taps)} cerraron la hoja y ${N(cs.classified_any)} eligieron categoría; ${N(cs.tagged)} con etiqueta.` },
          { k: 'rafaga', n: 'Ráfaga de clasificar', s: 'Fila con «Sin clasificar» puesto', o: 'Abre la hoja con toda la cola de pendientes.', note: () => `${N(cb.items)} en cola, ${N(cb.classified)} clasificados, ${N(cb.skipped)} saltados; ${N(cb.completed)} llegaron al final.` },
          { k: 'todo', n: 'Todo', s: 'Hoja de Filtros', o: 'Gastos e ingresos juntos.', note: () => 'Solo cambios a mano: los que hace la app al entrar quedan fuera.' },
          { k: 'ingresos', n: 'Ingresos', s: 'Hoja de Filtros', o: 'Solo ingresos.', note: () => 'Solo cambios a mano.' },
          { k: 'gastos', n: 'Gastos', s: 'Hoja de Filtros', o: 'Solo gastos.', note: () => 'Solo cambios a mano.' },
          { k: 'cuentas', n: 'Cuentas', s: 'Hoja de Filtros', o: 'Filtra por una cuenta o tarjeta.' },
          { k: 'solo', n: '«Sin clasificar este mes · Ver»', s: 'Acceso sobre la lista', o: 'Pone el filtro de pendientes.', note: () => 'Solo puesto a mano (acceso o Filtros), no al llegar desde Resumen.' },
          { k: 'seccat', n: 'Pestaña Categorías', s: 'Arriba', o: 'Cambia a la vista de Categorías.', note: () => `${N(ct.counts.cat_views)} visitas de ${N(ct.people.categorias)} personas en total.` },
          { k: 'secmov', n: 'Volver a Movimientos', s: 'Arriba', o: 'Vuelve a la lista.' },
          { k: 'sectag', n: 'Pestaña Etiquetas', s: 'Arriba', o: 'Cambia a la vista de Etiquetas.', note: () => `${N(ct.counts.tag_views)} visitas de ${N(ct.people.etiquetas)} personas.` },
          { k: 'mesf', n: 'Mes y fechas', s: 'Hoja de Filtros', o: 'Elige un mes o un rango.' },
          { k: 'earlier', n: 'Meses anteriores', s: 'Al final de la lista', o: 'Sigue la búsqueda en meses anteriores.' },
          { k: 'filtros', n: 'Botón Filtros', s: 'Junto a la búsqueda', o: 'Abre la hoja de Filtros.' },
          { k: 'flechas', n: 'Flechas de mes', s: 'Junto al título', o: 'Mes anterior o siguiente.' },
          { k: 'refine', n: 'Ordenar y filtros finos', s: 'Hoja de Filtros', o: 'Orden, monto, categorías, etiquetas y comercios.' },
          { k: 'buscar', n: 'Buscar', s: 'Campo de búsqueda', o: 'Filtra la lista por texto (no se manda el texto).', nw: 1 },
          { k: 'selec', n: 'Seleccionar', s: 'Ícono ☑', o: 'Marca varios para categorizar, etiquetar o borrar.', nw: 1 },
          { k: 'menu', n: 'Menú de la fila', s: 'Mantener presionado', o: 'Repartir, categorizar, extraordinario o eliminar.', nw: 1 },
        ],
        flows: [
          { h: '«Clasificar ›» en una fila', p: '', steps: [['Toques', cs.taps], ['Cerró la hoja', cs.done], ['Eligió categoría', cs.classified_any], ['Puso etiqueta', cs.tagged]] },
          { h: 'Ráfaga', p: `${N(cb.items)} movimientos en cola.`, steps: [['Ráfagas iniciadas', cb.taps], ['Clasificó al menos uno', cb.classified_any], ['Llegó al final', cb.completed]] },
          { h: 'Abrir un movimiento', p: `${D1(dt.med)} s de mediana.`, steps: [['Detalles abiertos', dt.views], ['Hizo algo dentro', dt.acted], ['Clasificó o corrigió', dt.classified], ['Compartió o dividió', dt.shared]] },
          { h: 'Desde «Por clasificar» en Resumen', p: '', steps: [['Llegadas', pe.n], ['Hizo algo en 5 minutos', pe.did], ['Abrió un movimiento', pe.opened], ['Clasificó', pe.classified]] },
          { h: 'Desde la hoja del periodo en Resumen', p: '', steps: [['Llegadas', sa.n], ['Hizo algo en 5 minutos', sa.did], ['Abrió un movimiento', sa.opened], ['Clasificó', sa.classified]] },
        ],
        sesh2: 'Cómo terminan las sesiones con Movimientos', sesunit: 'sesiones', sesnote: 'De {n} sesiones con Movimientos.',
        ses: [['Tocó algo en Movimientos', o.touched, 'var(--hot)'], ['Se fue a otra pestaña sin tocar', o.left, 'var(--blue)'], ['Solo miró Movimientos', o.only, 'var(--mid)']],
        extra: catsBlock(ct),
        recos: [['«Clasificar ›» en la fila es lo que funciona.', 'Que sea la acción principal de cada fila pendiente.'], ['Revisar la ráfaga.', 'Colas más cortas o «saltar todos los de este comercio».'], ['El detalle se abre para mirar.', 'Mostrar categoría y monto completos en la fila ahorraría viajes.'], ['Llegar desde Resumen no basta.', 'Llegar con la hoja de clasificar ya abierta acortaría el camino.']],
        visits: v.visits,
      };
    },

    goals(D) {
      const v = D.visits.goals || {}, o = D.outcomes.goals || {}, g = D.flows.goals || {}, sn = D.snapshot || {};
      const b = v.b || [0, 0, 0, 0], ses = (o.touched || 0) + (o.left || 0) + (o.only || 0);
      return {
        h1: 'Metas se abre de paso: casi nadie arma su plan',
        lede: `${of(v.people, D.active)} personas activas abrieron Metas: ${N(v.visits)} visitas en ${N(v.sessions)} sesiones, ${D1(v.med)} s de mediana. ${of(sn.budget, sn.people)} tienen presupuesto en su último resumen diario.`,
        kpis: [[pc(b[0], v.visits) + ' %', 'de las visitas a Metas duran menos de 2 s'], [of(o.touched, ses), 'sesiones en Metas tocan algo'],
          [N((D.el['goals:orden'] || {}).p), 'personas tocaron «Ordenar mi mes»'], [N(g.plan_start), 'planes creados en el rango']],
        principal: [
          ['Se cruza, no se visita.', `${pc(b[0], v.visits)} % de las visitas dura menos de 2 s y ${of(o.touched, ses)} sesiones tocan algo.`],
          ['Armar el plan es la única puerta.', `${N(g.plan_sheets)} hojas del plan abiertas (${N(g.plan_people)} personas, ${D1(g.plan_med)} s); ${N(g.plan_start)} planes creados y ${N(g.plan_update)} ajustados.`],
          ['Quién tiene presupuesto.', `${of(sn.budget, sn.people)} en su último resumen diario.`],
        ],
        el: [
          { k: 'orden', n: 'Ordenar mi mes', s: 'Primer camino', o: 'Abre la hoja del plan: ingreso, fijos y cuánto apartar.' },
          { k: 'hist', n: 'Historial', s: 'Píldora de arriba', o: 'Meses pasados con sus días verdes.', note: () => `${N(g.history_months)} meses pasados abiertos.` },
          { k: 'plan', n: 'Plan', s: 'Píldora de arriba', o: 'Vuelve a la vista del mes.' },
          { k: 'ajustes', n: 'Presupuesto del mes', s: 'Cápsula del encabezado', o: 'Ajustes del plan.' },
          { k: 'bajar', n: 'Bajar un gasto', s: 'Segundo camino', o: 'Pone un tope a una categoría.', nw: 1 },
          { k: 'recup', n: 'Recuperar margen', s: 'Tercer camino', o: 'Propone cómo cerrar un mes complicado.', nw: 1 },
          { k: 'flechas', n: 'Flechas de mes', s: 'Con plan', o: 'Mes anterior o siguiente.' },
          { k: 'lente', n: 'Contar extraordinarios', s: 'Con plan', o: 'Muestra el día contando o no lo extraordinario.' },
          { k: 'como', n: '¿Cómo se calcula?', s: 'Con plan', o: 'Explica el monto de hoy.' },
          { k: 'semana', n: 'Semana', s: 'Con plan', o: 'Un día de la semana con su gasto.' },
          { k: 'presup', n: 'Partes del mes', s: 'Con plan', o: 'Fijos y extraordinarios.' },
        ],
        flows: [
          { h: 'Entrar a Metas', p: '', steps: [['Visitas', v.visits], ['Duró 2 s o más', b[1] + b[2] + b[3]], ['Duró 10 s o más', b[2] + b[3]]] },
          { h: 'Armar el plan', p: '', steps: [['Hojas del plan abiertas', g.plan_sheets], ['«Ordenar mi mes»', g.order_taps], ['Plan creado', g.plan_start], ['Plan ajustado', g.plan_update]] },
        ],
        sesh2: 'Cuánto dura cada visita a Metas', sesunit: 'visitas', sesnote: 'De {n} visitas a Metas.',
        ses: [['Menos de 2 s', b[0], 'var(--mid)'], ['2 a 10 s', b[1], 'var(--blue)'], ['10 a 60 s', b[2], 'var(--hot)'], ['Más de 1 min', b[3], 'var(--deep)']],
        recos: [['Darle un número propio sin plan.', 'Cuánto se podría gastar hoy con el promedio del mes haría que la visita sirva.'], ['Un plan en un toque.', 'Con el gasto del mes pasado, ajustable después.'], ['Medir la vista con plan.', 'Hasta dónde bajan antes de sumarle tarjetas.']],
        visits: v.visits,
      };
    },

    friends(D) {
      const v = D.visits.friends || {}, fr = D.flows.friends || {}, cb = D.flows.cobros || {}, sn = D.snapshot || {};
      const b = v.b || [0, 0, 0, 0], el = (k) => D.el['friends:' + k] || { p: 0, t: 0 };
      return {
        h1: 'Amigos se mira; cobrar y repartir lo usan pocas personas',
        lede: `${of(v.people, D.active)} personas activas abrieron Amigos: ${N(v.visits)} visitas en ${N(v.sessions)} sesiones. ${of(sn.friends, sn.people)} tienen al menos un amigo (máximo ${N(sn.max_friends)}).`,
        kpis: [[of(fr.acted, fr.sessions), 'sesiones en Amigos hacen algo ahí'], [N(el('recordar').t), 'recordatorios de cobro, de ' + N(el('recordar').p) + ' personas'],
          [of(sn.friends, sn.people), 'tienen al menos un amigo'], [N((D.el['summary:amig'] || {}).t), 'llegadas desde la tarjeta Amigos de Resumen']],
        principal: [
          ['Se cobra, casi no se socializa.', `${of(fr.acted, fr.sessions)} sesiones hicieron algo: recordatorios en ${N(fr.remind)}, compartir un gasto en ${N(fr.share)}, dividir en ${N(fr.split)} e invitar en ${N(fr.invite)}.`],
          ['Pocos con amigos.', `${of(sn.friends, sn.people)} tienen al menos un amigo.`],
          ['Cobros se visita poco y corto.', `${N(cb.visits)} visitas; ${N(cb.ge10)} duraron 10 s o más.`],
        ],
        el: [
          { k: 'social', n: 'Social (lista de amigos)', s: 'Píldora de arriba', o: 'Amigos y solicitudes.', note: () => 'Cuenta visitas: en las builds anteriores era la entrada de la pestaña.' },
          { k: 'deudas', n: 'Deudas (Cobros)', s: 'Píldora de arriba', o: 'Lo que te deben y debes, por persona.' },
          { k: 'recordar', n: 'Recordar por WhatsApp', s: 'En cada persona', o: 'Arma el mensaje de cobro.' },
          { k: 'cobrar', n: 'Cobrar un gasto', s: 'Botón de abajo', o: 'Elige un gasto y con quién compartirlo.' },
          { k: 'repartir', n: 'Repartir', s: 'Gasto por repartir', o: 'Divide un gasto entre varias personas.' },
          { k: 'invitar', n: 'Invitar', s: 'Social', o: 'Comparte tu código o QR.' },
          { k: 'chats', n: 'Chats', s: 'Píldora de arriba', o: 'Conversaciones con amigos.' },
          { k: 'perfil', n: 'Perfil', s: 'Cápsula de la izquierda', o: 'Tu foto, nombre y código.', nw: 1 },
          { k: 'revisar', n: 'Pagos por confirmar', s: 'Tarjeta «Revisar»', o: 'Confirma abonos que llegaron.', nw: 1 },
          { k: 'persona', n: 'Abrir una persona', s: 'Fila', o: 'El historial con esa persona.', nw: 1 },
          { k: 'registrar', n: 'Registrar pago', s: 'Botón de abajo', o: 'Anota que te pagaron o pagaste.', nw: 1 },
          { k: 'cerradas', n: 'Cerradas', s: 'Al final', o: 'Las deudas ya saldadas.', nw: 1 },
          { k: 'aceptar', n: 'Aceptar solicitud', s: 'Social', o: 'Acepta a un amigo.', nw: 1 },
        ],
        flows: [
          { h: 'Sesiones en Amigos', p: '', steps: [['Sesiones', fr.sessions], ['Con alguna acción', fr.acted], ['Recordatorio de cobro', fr.remind], ['Compartir un gasto', fr.share], ['Dividir', fr.split], ['Invitar', fr.invite]] },
          { h: 'Visitas a Cobros', p: '', steps: [['Visitas', cb.visits], ['2 s o más', cb.ge2], ['10 s o más', cb.ge10]] },
        ],
        sesh2: 'Cuánto dura cada visita a Amigos', sesunit: 'visitas', sesnote: 'De {n} visitas a Amigos y Cobros.',
        ses: [['Menos de 2 s', b[0], 'var(--mid)'], ['2 a 10 s', b[1], 'var(--blue)'], ['10 a 60 s', b[2], 'var(--hot)'], ['Más de 1 min', b[3], 'var(--deep)']],
        recos: [['Deudas primero.', 'Lo que se hace en Amigos es cobrar.'], ['El recordatorio por WhatsApp es la acción estrella.', 'Medir cuántas deudas se cierran después.'], ['La red no arranca sola.', 'La invitación debería aparecer donde nace un gasto compartido.']],
        visits: v.visits,
      };
    },

    add(D) {
      const a = D.flows.add || {}, el = (k) => D.el['add:' + k] || { p: 0, t: 0 };
      const closed = Math.max(0, (a.sheets || 0) - (a.created_form || 0) - (a.discarded || 0));
      return {
        h1: 'El «+» se abre, pero casi nadie registra a mano',
        lede: `${of(a.plus_people, D.active)} personas activas tocaron el «+» (${N(a.plus)} veces). Se guardaron ${N(a.created_form)} movimientos con el formulario (${N(a.created_form_people)} personas) y ${N(a.created_voice)} por voz (${N(a.created_voice_people)}).`,
        kpis: [[of(a.plus_people, D.active), 'tocaron el «+»'], [N(a.created_form), 'movimientos creados con el formulario'],
          [N(el('atajos').t), 'gastos guardados desde un atajo'], [a.precise ? N(el('detalle').t) : 's/d', a.precise ? 'con título o descripción' : 'descripción y etiquetas: llega con la build nueva']],
        principal: [
          ['El registro manual es marginal.', `${N(a.created_form)} movimientos con el formulario de ${N(a.created_form_people)} personas, en ${N(a.sheets)} hojas abiertas.`],
          ['Voz.', `${N(a.dictations)} dictados abiertos y ${N(a.created_voice)} movimientos guardados por voz (${N(a.created_voice_people)} personas).`],
          ['Atajos y recurrentes.', `${N(el('atajos').t)} gastos desde un atajo, ${N(el('guardaratajo').t)} atajos guardados y ${N(el('repetir').t)} marcados como recurrentes.`],
          ['Ingresos a mano.', `${N(a.incomes)} ingresos, ${N(a.incomes_debt)} saldaban una deuda.`],
          ['Qué se llena del formulario.', a.precise ? `${N(el('detalle').t)} con título o descripción, ${N(el('tags').t)} con etiquetas, ${N(el('fecha').t)} con otra fecha, ${N(el('fuente').t)} con otra cuenta y ${N(el('moneda').t)} en dólares (de ${N(a.precise)} con el dato).` : 'Llega con la build nueva: título, descripción, etiquetas, fecha, cuenta y moneda.'],
        ],
        el: [
          { k: 'mas', n: 'Tocar «+»', s: 'Barra de pestañas', o: 'Abre la hoja de añadir.', note: () => `${N(a.sheets)} hojas abiertas.` },
          { k: 'anadir', n: 'Añadir (guardar)', s: 'Botón principal', o: 'Guarda el movimiento.' },
          { k: 'cat', n: 'Elegir categoría', s: 'Tarjeta Categoría', o: 'Pone la categoría al guardar.' },
          { k: 'mic', n: 'Dictar', s: 'Micrófono', o: 'Abre el dictado.', note: () => `${N(a.created_voice)} movimientos guardados por voz.` },
          { k: 'hold', n: 'Mantener «+»', s: 'Gesto', o: 'Va directo a la voz.' },
          { k: 'tipo', n: 'Gasto o Ingreso', s: 'Cápsula del medio', o: 'Guardado como ingreso.', note: () => `${N(a.incomes_debt)} de ${N(a.incomes)} saldaban una deuda.` },
          { k: 'atajos', n: 'Usar un atajo', s: 'Fila Atajos', o: 'Rellena con un toque y guarda con dos.' },
          { k: 'guardaratajo', n: 'Guardar como atajo', s: 'Al final', o: 'Crea un atajo con este gasto.' },
          { k: 'repetir', n: 'Repetir', s: 'Al final', o: 'Lo vuelve recurrente.' },
          { k: 'detalle', n: 'Título y descripción', s: '«+ Detalle»', o: 'Dónde, qué y una nota (no se manda el texto).', nw: 1 },
          { k: 'tags', n: 'Etiquetas', s: 'Hoja de categoría', o: 'Agrega #etiquetas.', nw: 1 },
          { k: 'fuente', n: 'Cuenta o efectivo', s: 'Primera cápsula', o: 'Con qué se pagó.', nw: 1 },
          { k: 'fecha', n: 'Fecha', s: 'Tercera cápsula', o: 'Para un gasto de otro día.', nw: 1 },
          { k: 'moneda', n: 'Moneda', s: 'Arriba', o: 'Soles o dólares.', nw: 1 },
        ],
        flows: [
          { h: 'Formulario', p: '', steps: [['Toques en «+»', a.plus], ['Hoja abierta', a.sheets], ['Movimiento guardado', a.created_form]] },
          { h: 'Voz', p: '', steps: [['Dictados abiertos', a.dictations], ['Movimientos guardados', a.created_voice]] },
        ],
        sesh2: 'Qué pasa con cada hoja de añadir', sesunit: 'hojas', sesnote: 'De {n} hojas abiertas. «Descartó» se mide desde la build nueva.',
        ses: [['Guardó', a.created_form, 'var(--hot)'], ['Descartó', a.discarded, 'var(--blue)'], ['Cerró sin guardar', closed, 'var(--mid)']],
        recos: [['El «+» tiene que ser rápido, no completo.', 'El correo hace el trabajo.'], ['La voz convierte a más gente.', 'Enseñar una vez que mantener «+» abre la voz.'], ['Los atajos no se usan.', 'Sacarlos del primer plano o explicarlos con el primer gasto en efectivo.']],
        visits: a.plus,
      };
    },
  };

  function catsBlock(ct) {
    if (!ct || !ct.base) return '';
    const P = ct.people, K = ct.counts, cl = ct.closures, sg = ct.sugg, base = ct.base;
    const closed = (cl.solo_cat || 0) + (cl.cat_tag || 0) + (cl.solo_tag || 0);
    const LAB = { personalizada: 'Categorías propias', sin_clasificar: 'Sin categoría' };
    const bars = (rows, top, alt) => rows.map((r) => `<div class="cbar${alt ? ' alt' : ''}"><span>${esc(r[0])}</span><span class="trk"><i style="width:${Math.max(1.5, top ? (r[1] / top) * 100 : 0).toFixed(1)}%"></i></span><b>${N(r[1])}</b></div>`).join('');
    const ppl = [['Clasificó algo', P.clasifico], ['Abrió Categorías', P.categorias], ['Creó una categoría desde la hoja', P.nueva], ['Abrió el detalle de una categoría', P.detalle], ['Creó una regla de comercio', P.regla], ['Usó etiquetas', P.usa_tags], ['Abrió Etiquetas', P.etiquetas], ['Puso etiqueta al clasificar', P.etiqueto], ['Abrió un límite de categoría', P.limite]];
    const cats = (ct.cats || []).slice(0, 12).map((x) => [LAB[x.c] || x.c, x.n]);
    const propias = (ct.cats.find((x) => x.c === 'personalizada') || {}).n || 0;
    return `<section class="band"><div class="wrap">
<h2>Categorías y etiquetas, entre los ${N(base)} que entran a Movimientos</h2>
<div class="kpis"><div class="kpi hot"><b>${of(P.clasifico, base)}</b><span>clasificaron algo: ${N(K.clasificados)} movimientos</span></div>
<div class="kpi"><b>${pc(propias, K.clasificados)} %</b><span>de lo clasificado fue a una categoría propia (${N(K.propias_people)} personas)</span></div>
<div class="kpi"><b>${of((cl.cat_tag || 0) + (cl.solo_tag || 0), closed)}</b><span>cierres de la hoja de clasificar llevaron etiqueta</span></div>
<div class="kpi"><b>${N(P.categorias)} y ${N(P.etiquetas)}</b><span>personas abrieron Categorías y Etiquetas</span></div></div>
<div class="cols"><div><h3 style="margin:22px 0 8px;font-size:16px;font-weight:500">Cuántas personas de ${N(base)} hicieron cada cosa</h3>${bars(ppl, base)}</div>
<div><h3 style="margin:22px 0 8px;font-size:16px;font-weight:500">A qué categoría fue cada movimiento clasificado</h3>${bars(cats, cats.length ? cats[0][1] : 0, true)}<p class="src" style="margin-top:8px">Las categorías propias van en una sola fila: el evento no manda su nombre.</p></div></div>
<div class="cols"><div><h3 style="margin:18px 0 8px;font-size:16px;font-weight:500">Cómo se cierra la hoja de clasificar</h3>${bars([['Solo categoría', cl.solo_cat], ['Categoría y etiqueta', cl.cat_tag], ['Solo etiqueta', cl.solo_tag]], cl.solo_cat || 1)}</div>
<div><h3 style="margin:18px 0 8px;font-size:16px;font-weight:500">Sugerencias de categoría</h3>${bars([['Mostradas', sg.shown], ['Aceptadas', sg.accepted], ['Rechazadas', sg.dismissed]], sg.shown || 1, true)}</div></div>
</div></section>`;
  }

  class Pantallas {
    constructor() {
      let ui = {};
      try { ui = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
      this.tab = TABS.some(([k]) => k === ui.tab) ? ui.tab : 'summary';
      this.mode = {}; this.sel = {};
      this.d = null; this.key = null; this.status = 'idle'; this.notice = null;
      this.el = document.createElement('div');
      this.root = this.el.attachShadow({ mode: 'open' });
      this.root.addEventListener('click', (e) => this.onClick(e));
      this.root.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('hs')) { e.preventDefault(); this.pick(e.target.dataset.k); }
      });
    }

    // Lo llama el panel después de cada dibujo, con el contenedor de la sección.
    mount(host, app) {
      this.app = app;
      if (host.firstChild !== this.el) host.appendChild(this.el);
      const live = !app.forceDemo && !!app.session();
      const S = app.state, span = app.span();
      const key = [live, span.from, span.to, S.aud, (S.pick || []).join(',')].join('|');
      if (key !== this.key || !this.d) { this.key = key; this.load(live, span, S); }
      else if (!this.root.firstChild) this.render();
    }
    invalidate() { this.d = null; }

    async load(live, span, S) {
      if (!live) { this.d = DEMO; this.status = 'demo'; this.notice = null; this.render(); return; }
      const seq = (this._seq = (this._seq || 0) + 1);
      this.status = 'loading'; this.render();
      try {
        const tk = await this.app.token();
        if (!tk) throw Object.assign(new Error('La sesión venció'), { code: 401 });
        const headers = { apikey: KEY, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' };
        if (S.pick && S.pick.length) { headers['x-audience'] = 'ids'; headers['x-audience-ids'] = S.pick.join(','); }
        else if (S.aud && S.aud !== 'all') headers['x-audience'] = S.aud;
        const res = await fetch(SB + '/rest/v1/rpc/analytics_screens', { method: 'POST', headers, body: JSON.stringify({ p_from: span.from, p_to: span.to }) });
        if (res.status === 401) throw Object.assign(new Error('La sesión venció'), { code: 401 });
        if (!res.ok) { const t = await res.text(); throw Object.assign(new Error(t.slice(0, 200)), { code: res.status }); }
        const d = await res.json();
        if (seq !== this._seq) return;
        this.d = d; this.status = 'live'; this.notice = null;
      } catch (e) {
        if (seq !== this._seq) return;
        this.d = DEMO; this.status = 'demo';
        const miss = e.code === 404 || /analytics_screens|PGRST202|schema cache/i.test(e.message);
        this.notice = (e.code === 401 ? 'La sesión venció. Vuelve a entrar con Google.' : miss ? 'Falta correr sql/altanto_analytics_v31_pantallas.sql en Supabase.' : 'No se pudo leer Supabase: ' + e.message) + ' Mostrando la foto del 30 de noviembre.';
      }
      this.render();
    }

    onClick(e) {
      const t = e.target.closest('[data-tab],[data-m],.hs,.rk');
      if (!t) return;
      if (t.dataset.tab) { this.tab = t.dataset.tab; this.fresh = true; try { localStorage.setItem(LS, JSON.stringify({ tab: this.tab })); } catch (x) {} this.render(); return; }
      if (t.dataset.m) { this.mode[this.tab] = t.dataset.m; this.render(); return; }
      if (t.dataset.k) this.pick(t.dataset.k);
    }
    pick(k) { this.sel[this.tab] = k; this.render(); }

    // Conserva el foco dentro del shadow DOM al redibujar.
    render() { UI.keepFocus(this.root, () => this.draw()); }
    draw() {
      const D = this.d || DEMO, tab = this.tab, cfg = SCREENS[tab](D);
      const fresh = D.new_sessions > 0;
      const mode = this.mode[tab] || 'p';
      const items = cfg.el.map((x) => {
        const r = D.el[tab + ':' + x.k];
        const nd = !r && x.nw && !fresh;
        return Object.assign({}, x, { p: nd ? null : (r ? r.p : 0), t: nd ? null : (r ? r.t : 0) });
      });
      const sel = this.sel[tab] && items.some((x) => x.k === this.sel[tab]) ? this.sel[tab] : items[0].k;
      const val = (x) => (x.p == null ? 0 : mode === 'p' ? x.p : x.t);
      const max = Math.max(1, ...items.map(val));
      const total = D.active || 0;
      const byK = Object.fromEntries(items.map((x) => [x.k, x]));
      // Teléfono con el calor de cada pieza.
      const tpl = document.createElement('template');
      tpl.innerHTML = PHONES[tab];
      tpl.content.querySelectorAll('.hs').forEach((n) => {
        const x = byK[n.dataset.k];
        if (!x) { n.classList.remove('hs'); return; }
        const r = val(x) / max;
        n.style.setProperty('--h', x.p == null ? 0 : (0.08 + r * 0.42).toFixed(2));
        if (x.k === sel) n.classList.add('on');
        const b = document.createElement('span');
        b.className = 'bd' + (x.p == null ? ' nd' : r < 0.2 ? ' lo' : '');
        b.textContent = x.p == null ? 's/d' : mode === 'p' ? x.p + ' p' : x.t;
        n.appendChild(b);
        n.setAttribute('tabindex', '0'); n.setAttribute('role', 'button');
        n.setAttribute('aria-label', x.n + ': ' + (x.p == null ? 'sin dato' : x.p + ' personas, ' + x.t + ' toques'));
      });
      const phone = tpl.innerHTML;
      const list = items.slice().sort((a, b) => val(b) - val(a) || (b.p || 0) - (a.p || 0));
      const fmt = (x) => (x.p == null ? 'sin dato' : mode === 'p' ? of(x.p, total) : N(x.t));
      const rank = list.map((x) => `<button type="button" class="rk${x.k === sel ? ' on' : ''}" data-k="${x.k}"><span class="nm">${esc(x.n)}<small>${esc(x.s)}</small></span><span class="trk"><i style="width:${((val(x) / max) * 100).toFixed(1)}%"></i></span><span class="v"${x.p == null ? ' style="color:var(--ink3);font-weight:400"' : ''}>${fmt(x)}</span></button>`).join('');
      const e = byK[sel];
      const note = e.p == null ? 'Su evento llega con la build nueva de la app (rama analiticas-precisas).' : e.note ? e.note(D) : '';
      const figs = e.p == null ? '<div><b>—</b><span>sin datos todavía</span></div>' :
        `<div><b>${N(e.p)}</b><span>personas de ${N(total)}</span></div><div><b>${pc(e.p, total)} %</b><span>de las activas</span></div><div><b>${N(e.t)}</b><span>toques</span></div><div><b>${cfg.visits ? D1((e.t / cfg.visits) * 100) : '—'}</b><span>por cada 100 visitas</span></div>`;
      const det = `<h3>${esc(e.n)}</h3><div style="color:var(--ink2);font-size:15px">${esc(e.o)}</div><div class="fig3">${figs}</div><p>${note}</p>`;
      const flows = cfg.flows.map((f) => {
        const steps = f.steps.filter((s) => s[1] != null);
        const top = Math.max(1, steps.length ? steps[0][1] : 1);
        return `<div class="fl"><h3>${esc(f.h)}</h3>${f.p ? `<p>${esc(f.p)}</p>` : '<p></p>'}${steps.map((s) => `<div class="step"><span>${esc(s[0])}</span><span class="trk"><i style="width:${Math.max(1.5, Math.min(100, (s[1] / top) * 100)).toFixed(1)}%"></i></span><b>${N(s[1])}</b></div>`).join('')}</div>`;
      }).join('');
      const tot = cfg.ses.reduce((a, s) => a + (s[1] || 0), 0);
      const sesBar = tot ? cfg.ses.filter((s) => s[1]).map((s) => `<div style="width:${((s[1] / tot) * 100).toFixed(1)}%;background:${s[2]}">${pc(s[1], tot)} %</div>`).join('') : '';
      const sesLeg = cfg.ses.map((s) => `<span><i style="background:${s[2]}"></i>${esc(s[0])}: ${N(s[1])} ${esc(cfg.sesunit)}</span>`).join('') + `<span>${esc(cfg.sesnote.replace('{n}', N(tot)))}</span>`;
      const src = this.status === 'live' ? `En vivo desde analytics_screens · ${esc(D.from)} a ${esc(D.to)} · ${N(D.new_sessions)} de ${N(D.all_sessions)} sesiones ya traen los eventos nuevos.` :
        this.status === 'loading' ? 'Leyendo Supabase…' : 'Foto del 30 de noviembre de 2026: TestFlight sin el equipo, 3.8.3 y 3.8.4 hasta la build 12. Entra con una cuenta de analytics_admins para ver el rango y la audiencia elegidos.';
      this.root.innerHTML = `<link rel="stylesheet" href="pantallas.css">
<div class="${this.status === 'loading' ? 'px-load' : this.fresh !== false ? 'in' : ''}">
<div class="px-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${esc(l)}</button>`).join('')}</div>
${this.notice ? `<div class="px-note">${esc(this.notice)}</div>` : ''}
<p class="px-meta">${src}</p>
<section class="band"><div class="wrap">
<h1>${esc(cfg.h1)}</h1><p class="lede">${esc(cfg.lede)}</p>
<div class="kpis">${cfg.kpis.map((k, i) => `<div class="kpi${i ? '' : ' hot'}"><b>${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join('')}</div>
<div class="sum"><h2>Lo principal</h2><ul>${cfg.principal.map((p) => `<li><b>${esc(p[0])}</b> ${esc(p[1])}</li>`).join('')}</ul></div>
</div></section>
<section class="band"><div class="wrap main">
<div class="phone" aria-label="Maqueta con el mapa de calor">${phone}</div>
<div class="side">
<div class="tools"><h2 style="margin:0">Cuánto se usa cada cosa</h2><div class="tog" role="group" aria-label="Medida"><button type="button" data-m="p" aria-pressed="${mode === 'p'}">Personas</button><button type="button" data-m="t" aria-pressed="${mode === 't'}">Toques</button></div></div>
<div class="rank">${rank}</div>
<div class="det" aria-live="polite">${det}</div>
<p class="src">La maqueta es la pantalla en main; los montos son de ejemplo. «s/d» marca lo que se mide desde la build nueva. Toca una zona del teléfono o una fila para ver su detalle.</p>
</div></div></section>
<section class="band"><div class="wrap"><h2>Qué pasa después del toque</h2><div class="flows">${flows}</div></div></section>
${cfg.extra || ''}
<section class="band"><div class="wrap"><h2>${esc(cfg.sesh2)}</h2><div class="stack3">${sesBar}</div><div class="leg">${sesLeg}</div>
<div class="cols"><div><h2 style="margin-top:26px">Qué reforzar</h2><ol>${cfg.recos.map((r) => `<li><b>${esc(r[0])}</b> ${esc(r[1])}</li>`).join('')}</ol><p class="src">Lectura del 30 de noviembre de 2026.</p></div></div>
</div></section>
</div>`;
      // La entrada se anima al abrir la sección o cambiar de pantalla, no al tocar una pieza.
      if (this.status !== 'loading') this.fresh = false;
    }
  }

  window.PX = new Pantallas();
})();

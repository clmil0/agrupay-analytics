// Sección «Pantallas v2»: capturas de la app con el diseño 3.9 y, encima, cuánto se toca cada zona.
// Datos: `analytics_screen_map(p_from, p_to, p_os)` (sql/altanto_analytics_v35_pantallas2.sql), sólo de las
// versiones con ese diseño, con el rango y la audiencia del panel. La sección Pantallas sigue para el anterior.
//
// Las capturas (img/pantallas/) salen del simulador con datos inventados (`-qaFakeData`). Las zonas están en
// puntos de esa captura (721 × 1568), tomadas del árbol de accesibilidad de la app: si una pantalla cambia,
// se vuelve a capturar y se ajustan aquí.
//
// Cada zona junta una o más acciones (`k`). `nw`: su evento llega con el build siguiente al 42.
// `none`: la app todavía no manda nada al tocarla. Lo que llega y no tiene zona sale en «Otros toques».
'use strict';
(function () {
  const SB = 'https://zxfeixwrruclypwjuhnl.supabase.co';
  const KEY = 'sb_publishable_wJE6quWd2Lu_4rgYvF39CA_iur9-VeT';
  const LS = 'agrupay-pantallas2-ui';
  const W = 721, H = 1568;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const N = (v) => Number(v || 0).toLocaleString('es-PE');
  const D1 = (v) => (Math.round(Number(v || 0) * 10) / 10).toLocaleString('es-PE');
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const t = (s) => 'tap:' + s;

  // La barra de abajo es la misma en las cuatro pestañas: sus toques se cuentan desde cualquier pantalla.
  const BAR = [
    { id: 'b1', n: 'Pestaña Resumen', k: ['tab:summary'], r: [45, 1426, 139, 97] }, { id: 'b2', n: 'Pestaña Movimientos', k: ['tab:movements'], r: [186, 1426, 121, 97] },
    { id: 'b3', n: 'Pestaña Metas', k: ['tab:goals'], r: [310, 1426, 129, 97] }, { id: 'b4', n: 'Pestaña Amigos', k: ['tab:friends'], r: [442, 1426, 109, 97] },
    { id: 'b5', n: '«+» Registrar', k: [t('tabbar.add')], r: [572, 1419, 111, 111] },
  ].map((x) => Object.assign(x, { bar: true, o: x.id === 'b5' ? 'Abre la hoja de añadir.' : 'Cambia de pestaña. Cuenta desde cualquier pantalla, también al deslizar.' }));

  const PREF = { id: 'pref', n: 'Preferencias', o: 'Abre la hoja con tu cuenta, tema, recurrentes y Configuración.', k: [t('summary.preferences')], r: [36, 111, 125, 79] };
  const ASK = { id: 'ask', n: '«Pregunta»', o: 'Abre el asistente.', k: [t('summary.assistant')], r: [491, 111, 194, 79] };
  const SCREENS = [
    { id: 'summary', l: 'Resumen', views: ['summary'], pre: ['summary.', 'streak.'], shots: [
      { img: 'resumen-1', l: 'Arriba', z: [PREF, ASK,
        { id: 'streak', n: 'Racha', o: 'Abre la hoja de la racha y los puntos.', k: [t('summary.streak')], r: [176, 111, 118, 79] },
        { id: 'month', n: 'Mes', o: 'Abre la hoja para elegir el mes.', k: [t('summary.month_sheet'), t('summary.month_menu')], r: [181, 222, 205, 79] },
        { id: 'step', n: 'Flechas de mes', o: 'Mes anterior o siguiente.', k: [t('summary.month_step')], r: [506, 222, 172, 79] },
        { id: 'eye', n: 'Ocultar montos', o: 'Tapa o muestra las cifras.', k: ['feature:hide_amounts'], r: [463, 333, 64, 79] },
        { id: 'tito', n: 'Tito y su mensaje', o: 'Abre el límite del día o, sin plan, lleva a Metas.', k: [t('summary.penguin'), t('summary.goal_chip')], r: [39, 465, 512, 150] },
        { id: 'mission', n: 'Misión de hoy', o: 'Abre la Misión con lo que falta clasificar.', k: [t('summary.mission')], r: [570, 475, 115, 117] },
        { id: 'mode', n: 'Día · Sem · Mes', o: 'Cambia el periodo del gráfico.', k: ['chart:Días', 'chart:Semanas', 'chart:Meses'], r: [417, 633, 257, 79] },
        { id: 'detail', n: '«Ver detalle ›» o la barra elegida', o: 'Abre la hoja del periodo.', k: [t('summary.chart_period')], r: [79, 752, 305, 97] },
        { id: 'limit', n: 'Ritmo · cambiar', o: 'Cambia el límite de ese día.', k: [t('summary.limit_chip'), t('summary.chart_limit')], r: [402, 743, 240, 79] },
        { id: 'swipe', n: 'Deslizar el gráfico', o: 'Pasa a los días anteriores.', k: [t('summary.chart_swipe'), t('summary.chart_income')], r: [79, 875, 563, 336], none2: 'Elegir una barra con un toque no se mide; deslizar y abrir un ingreso, sí.' },
        { id: 'stat', n: 'Estadísticas', o: 'Abre la hoja de esa estadística.', k: ['screen:stat_sheet'], r: [39, 1353, 582, 62] }] },
      { img: 'resumen-2', l: 'Abajo', z: [
        { id: 'stat', n: 'Estadísticas', o: 'Abre la hoja de esa estadística.', k: ['screen:stat_sheet'], r: [39, 337, 643, 135] },
        { id: 'cats', n: 'Categorías · «Ver todas»', o: 'Lleva a la pila de categorías.', k: [t('summary.card:categories')], r: [559, 523, 123, 72] },
        { id: 'cat', n: 'Una categoría', o: 'Abre esa categoría.', k: [t('summary.category')], r: [39, 607, 643, 304] },
        { id: 'rec', n: 'Recurrentes', o: 'Abre la lista de recurrentes.', k: ['screen:recurring_list'], r: [39, 1038, 643, 223] }] }] },
    { id: 'movements', l: 'Movimientos', views: ['movements/movements', 'movements'], pre: ['movements.', 'classify.', 'analysis.'], shots: [
      { img: 'movimientos-1', l: 'La lista', z: [
        { id: 'mail', n: 'Correo leído', o: 'Muestra cuándo se leyó el correo.', none: true, r: [36, 111, 333, 79] },
        { id: 'ask', n: 'Asistente', o: 'Abre el asistente.', k: [t('movements.assistant')], r: [606, 111, 79, 79] },
        { id: 'month', n: 'Mes', o: 'Abre la hoja para elegir el mes.', k: [t('movements.month_sheet')], r: [43, 219, 303, 77] },
        { id: 'step', n: 'Flechas de mes', o: 'Mes anterior o siguiente.', k: [t('movements.month_step')], r: [506, 222, 172, 79] },
        { id: 'search', n: 'Buscar', o: 'Filtra la lista por texto.', none: true, r: [39, 363, 458, 79] },
        { id: 'filters', n: 'Filtros', o: 'Abre la hoja de filtros.', k: [t('movements.filters')], r: [509, 363, 80, 79] },
        { id: 'select', n: 'Seleccionar', o: 'Marca varios para clasificar o borrar.', none: true, r: [602, 363, 80, 79] },
        { id: 'row', n: 'Abrir un movimiento', o: 'Abre su detalle.', k: ['screen:expense_detail', 'screen:income_detail'], r: [39, 560, 643, 610] }] },
      { img: 'movimientos-2', l: 'Sin clasificar', z: [
        { id: 'chip', n: 'Quitar un filtro', o: 'Quita el filtro puesto.', k: [t('movements.filter_chip_clear')], r: [39, 458, 234, 79] },
        { id: 'assign', n: '«Asignar categoría»', o: 'Abre la Misión con la cola, o la hoja de ese gasto.', k: [t('movements.classify')], r: [161, 699, 223, 80] },
        { id: 'accept', n: 'Aceptar la sugerencia', o: 'Clasifica con un toque lo que propone Tino.', k: ['accepted:movements_row'], r: [161, 1221, 241, 80] },
        { id: 'row', n: 'Abrir un movimiento', o: 'Abre su detalle.', k: ['screen:expense_detail', 'screen:income_detail'], r: [400, 930, 282, 230] }] }] },
    { id: 'filters', l: 'Filtros', views: [], pre: ['movements.filter', 'movements.sort', 'movements.date'], shots: [
      { img: 'filtros', l: 'Filtros', z: [
        { id: 'clear', n: 'Limpiar', o: 'Quita todos los filtros.', k: [t('movements.filters_clear')], r: [532, 565, 133, 62] },
        { id: 'preset', n: 'Atajos de fecha', o: 'Todos los meses, hoy, ayer, esta semana o todo el mes.', k: [t('movements.date_preset')], r: [63, 751, 595, 69] },
        { id: 'pick', n: 'Un día o un rango', o: 'Un toque, un día; dos, un rango.', k: [t('movements.date_pick')], r: [63, 872, 595, 372] },
        { id: 'kind', n: 'Todo · Gastos · Ingresos', o: 'Qué tipo de movimientos ver. «Gastos» también lo pone la app al entrar.', k: ['section:movements/todo', 'section:movements/ingresos'], r: [49, 1330, 623, 56] },
        { id: 'show', n: '«Ver N movimientos»', o: 'Cierra la hoja.', none: true, r: [42, 1392, 637, 90] }] }] },
    { id: 'detail', l: 'Detalle', views: ['expense_detail', 'income_detail'], pre: ['expense_detail.', 'classify.'], shots: [
      { img: 'detalle', l: 'Detalle de un gasto', z: [
        { id: 'edit', n: 'Editar', o: 'Cambia monto, nombre o fecha.', none: true, r: [563, 147, 122, 65] },
        { id: 'cat', n: 'Categoría', o: 'Abre la hoja de categorías.', k: ['screen:category_choice_sheet'], r: [29, 657, 663, 104] },
        { id: 'tags', n: 'Etiquetas', o: 'Abre la hoja de etiquetas.', k: ['screen:tag_choice_sheet'], r: [29, 762, 663, 90] },
        { id: 'count', n: 'Cuenta en', o: 'Día a día, fijo o extraordinario.', k: [t('goals.plan_count_day'), t('goals.plan_count_fixed'), t('goals.plan_count_extraordinary')], r: [29, 852, 663, 104] },
        { id: 'desc', n: 'Descripción', o: 'Agrega una nota.', none: true, r: [29, 957, 663, 90] },
        { id: 'rec', n: 'Recurrente', o: 'Lo une a un pago que se repite.', k: ['screen:recurring/link'], r: [29, 1137, 663, 90] },
        { id: 'share', n: 'Repartir con amigos', o: 'Anota quién te debe.', k: ['screen:share_expense'], r: [57, 1275, 486, 98] },
        { id: 'back', n: 'Me devolvieron', o: 'Anota cuánto te pagaron.', none: true, r: [29, 1386, 663, 122] }] }] },
    { id: 'mission', l: 'Misión', views: ['mission'], pre: ['mission.'], shots: [
      { img: 'mision', l: 'Una tarjeta', z: [
        { id: 'pause', n: 'Cerrar', o: 'Pausa la Misión y muestra cómo vas.', k: [t('mission.pause')], r: [39, 126, 79, 79] },
        { id: 'mode', n: 'Cómo clasificar', o: 'De 5 en 5 o sin parar.', k: [t('mission.mode_picker'), t('mission.mode')], r: [136, 126, 434, 79] },
        { id: 'tag', n: 'Extraordinario y etiquetas', o: 'Marca la tarjeta antes de clasificarla.', none: true, r: [39, 736, 643, 78] },
        { id: 'cat', n: 'Elegir categoría', o: 'Guarda y pasa a la siguiente tarjeta.', k: ['classified:burst'], r: [39, 904, 643, 406] },
        { id: 'dunno', n: '«No me acuerdo»', o: 'Lo manda a Otros, sin crear regla.', k: [t('mission.dont_remember')], r: [39, 1414, 256, 79] },
        { id: 'rule', n: 'Recordar para el comercio', o: 'Clasifica igual los que vengan.', none: true, r: [313, 1414, 369, 79] }] }] },
    { id: 'goals', l: 'Metas', views: ['goals'], pre: ['goals.'], shots: [
      { img: 'metas-1', l: 'Arriba', z: [
        { id: 'ach', n: 'Logros', o: 'Abre los logros.', k: [t('goals.achievements')], r: [36, 111, 174, 79] },
        { id: 'med', n: 'Medallas', o: 'Abre las medallas.', k: [t('goals.medals')], r: [407, 111, 278, 79] },
        { id: 'day', n: 'Día', o: 'Ve el plan por día.', k: [t('goals.lens:Día')], r: [47, 361, 209, 72] },
        { id: 'week', n: 'Semana', o: 'Ve el plan por semana.', k: [t('goals.lens:Semana')], r: [256, 361, 209, 72] },
        { id: 'mon', n: 'Mes', o: 'Ve el plan por mes.', k: [t('goals.lens:Mes')], r: [465, 361, 209, 72] },
        { id: 'pace', n: '«Cambiar ritmo»', o: 'Ajusta cuánto gastar por día.', k: [t('goals.pace_open'), t('goals.pace_save')], r: [75, 827, 571, 86] },
        { id: 'days', n: 'Un día', o: 'Abre el detalle de ese día.', k: [t('goals.day_detail')], r: [68, 1328, 585, 88] }] },
      { img: 'metas-2', l: 'Abajo', z: [
        { id: 'days', n: 'Un día', o: 'Abre el detalle de ese día.', k: [t('goals.day_detail')], r: [68, 981, 585, 141] },
        { id: 'budget', n: '«Cambiar presupuesto»', o: 'Abre el presupuesto del mes.', k: [t('goals.budget_edit')], r: [39, 1276, 643, 86] }] }] },
    { id: 'social', l: 'Social', views: ['friends/friends', 'friends'], pre: ['social.', 'friends.', 'chats.'], shots: [
      { img: 'social-1', l: 'Arriba', z: [
        { id: 'me', n: 'Tu perfil', o: 'Abre tu perfil.', none: true, r: [35, 111, 214, 79] },
        { id: 'bell', n: 'Notificaciones', o: 'Abre los avisos de Social.', none: true, r: [606, 111, 79, 79] },
        { id: 'debts', n: 'Deudas con amigos', o: 'Abre Deudas: todas, lo que te deben o lo que debes.', k: [t('social.debts_open')], r: [39, 304, 643, 289] },
        { id: 'rules', n: 'Cómo funciona', o: 'Explica la isla.', k: [t('social.island_rules')], r: [476, 670, 202, 79] },
        { id: 'visit', n: 'La isla', o: 'Entra a la isla o visita a quien está en la suya.', k: [t('social.island_visit'), t('social.island_create'), t('social.island_connect')], r: [39, 762, 643, 283] },
        { id: 'play', n: '«Jugar»', o: 'Abre Altantito.', k: [t('social.island_play')], r: [533, 1076, 123, 79] },
        { id: 'rank', n: 'Alguien de tu liga', o: 'Abre su ficha.', k: ['screen:social/league_person'], nw: true, r: [39, 1317, 643, 100] }] },
      { img: 'social-2', l: 'Abajo', z: [
        { id: 'league', n: '«Ver liga completa»', o: 'Abre la tabla del mes.', k: [t('social.league_all'), 'screen:social/league'], r: [39, 370, 643, 86] },
        { id: 'ppl', n: 'Amigos y Sin app', o: 'Abre la lista de personas.', none: true, r: [39, 652, 643, 216] },
        { id: 'chats', n: 'Chats', o: 'Abre los chats.', k: ['section:chats'], r: [39, 868, 643, 107] },
        { id: 'add', n: '«Agregar amigo»', o: 'Comparte tu código o tu QR.', k: [t('friends.invite')], r: [39, 997, 643, 93] },
        { id: 'group', n: 'Grupos', o: 'Crea un grupo. Cuenta los creados, no los toques.', k: [t('social.group_created')], r: [39, 1154, 643, 165] }] }] },
    { id: 'debts', l: 'Deudas', views: ['friends/receivables'], pre: ['social.debts', 'social.pay'], shots: [
      { img: 'deudas', l: 'Personas', z: [
        { id: 'side', n: 'Todas · Te deben · Debes', o: 'Qué deudas ver.', none: true, r: [128, 111, 387, 80] },
        { id: 'find', n: 'Buscar y ordenar', o: 'Busca o cambia el orden.', none: true, r: [509, 228, 173, 79] },
        { id: 'people', n: 'Personas', o: 'Ve las deudas por persona.', k: [t('social.debts_mode:people')], nw: true, r: [47, 351, 314, 72] },
        { id: 'cal', n: 'Calendario', o: 'Ve las deudas por fecha.', k: [t('social.debts_mode:calendar')], nw: true, r: [361, 351, 313, 72] },
        { id: 'who', n: 'Elegir a alguien', o: 'Cambia la persona de la tarjeta.', none: true, r: [39, 462, 643, 115] },
        { id: 'remind', n: '«Recordarle»', o: 'Le manda un recordatorio.', k: ['screen:reminder_composer', 'debt:reminded'], r: [68, 889, 316, 90] },
        { id: 'pay', n: '«Registrar pago»', o: 'Anota que te pagó o que le pagaste.', k: ['screen:register_payment'], nw: true, r: [398, 889, 255, 90] },
        { id: 'one', n: 'Abrir una deuda', o: 'Muestra su detalle.', k: ['screen:debt_detail'], nw: true, r: [39, 1026, 643, 376] }] }] },
    { id: 'add', l: 'Añadir («+»)', views: ['add_movement'], pre: ['add.', 'tabbar.', 'dictation.'], shots: [
      { img: 'anadir', l: 'Añadir', z: [
        { id: 'cur', n: 'Soles o dólares', o: 'Cambia la moneda.', none: true, r: [493, 140, 178, 72] },
        { id: 'meta', n: 'Cuenta, tipo y fecha', o: 'Con qué se pagó, gasto o ingreso, y qué día.', none: true, r: [28, 423, 600, 83] },
        { id: 'quick', n: 'Atajos', o: 'Guarda un gasto que se repite.', k: ['created:quick:expense'], r: [29, 670, 663, 109] },
        { id: 'mic', n: 'Dictar', o: 'Abre el dictado. Incluye mantener presionado el «+».', k: [t('add.dictate'), 'screen:dictation', 'feature:mic_hold'], r: [29, 908, 93, 93] },
        { id: 'save', n: 'Guardar', o: 'Guarda el movimiento escrito a mano.', k: ['created:form:expense', 'created:form:income', 'created:form_locked:expense', 'created:form_locked:income'], r: [140, 908, 552, 93] }] }] },
  ];

  // Nombres de lo que llega sin zona propia y de lo que se hace después.
  const NAMES = {
    'summary.settings': 'Configuración (desde Preferencias)', 'summary.accent': 'Color del tema (desde Preferencias)', 'summary.theme': 'Claro u oscuro (desde Preferencias)', 'summary.your_account': 'Tu cuenta (desde Preferencias)',
    'summary.card:movements': '«Ver en Movimientos»', 'summary.card:receivables': 'Ir a Deudas', 'summary.card:friends': 'Ir a Amigos', 'summary.past_stat': 'Estadística de un mes pasado', 'summary.period_limit': 'Límite, desde la hoja del periodo',
    'summary.empty.dictate': 'Mes vacío: dictar', 'summary.empty.read_mail': 'Mes vacío: leer correos', 'summary.empty.plan': 'Mes vacío: armar el plan', 'streak.past_play': 'Racha: clasificar días pasados', 'summary.today_strip': 'Tira «Hoy»',
    'movements.week_day': 'Día de la semana (builds anteriores)', 'movements.week_step': 'Cambiar de semana (builds anteriores)', 'movements.load_more': 'Mostrar más', 'movements.earlier': 'Buscar en meses anteriores', 'movements.mark_extraordinary': 'Marcar extraordinario (menú de la fila)',
    'movements.extraordinary_suggestion_yes': 'Sugerencia de extraordinario: sí', 'movements.extraordinary_suggestion_no': 'Sugerencia de extraordinario: no', 'movements.withdrawal_cash_spending': 'Gasto en efectivo de un retiro', 'movements.pending_shortcut': 'Acceso a lo pendiente',
    'movements.sort': 'Ordenar', 'movements.filter_amount': 'Filtrar por monto', 'movements.filter_category': 'Filtrar por categoría', 'movements.filter_tag': 'Filtrar por etiqueta', 'movements.filter_merchant': 'Filtrar por comercio', 'movements.filter_debts': 'Filtrar deudas', 'movements.filters_clear': 'Limpiar filtros',
    'classify.done': 'Terminar de clasificar', 'classify.detail': 'Ver el detalle al clasificar', 'classify.new_category': 'Crear una categoría', 'classify.clear_category': 'Quitar categoría', 'analysis.row': 'Una fila de Categorías o Etiquetas',
    'expense_detail.own_account.yes': '«¿Es tu cuenta?» Sí', 'expense_detail.own_account.no': '«¿Es tu cuenta?» No', 'expense_detail.own_account.undo': '«¿Es tu cuenta?» Deshacer', 'expense_detail.withdrawal_cash_spending': 'Gasto en efectivo de un retiro', 'expense_detail.withdrawal_cash_spending.remove': 'Quitar el gasto en efectivo',
    'mission.more': '«Hacer 5 más»', 'mission.back': 'Volver a corregir', 'goals.start': 'Empezar un camino (sin plan)', 'goals.plan_start': 'Empezar mi plan', 'goals.plan_update': 'Rehacer mi plan', 'goals.plan_delete': 'Borrar mi plan', 'goals.budget_save': 'Guardar el presupuesto',
    'goals.day_limit': 'Límite de un día', 'goals.day_limit_save': 'Guardar el límite de un día', 'goals.day_limit_reset': 'Quitar el límite de un día', 'goals.pace_remove': 'Quitar el ritmo', 'goals.heavy_expense': 'Decidir cómo cuenta un gasto grande', 'goals.history_month': 'Un mes del historial',
    'goals.plan_count_day': 'Cuenta como día a día', 'goals.plan_count_fixed': 'Cuenta como fijo', 'goals.plan_count_extraordinary': 'Cuenta como extraordinario',
    'social.profile_setup_open': 'Perfil inicial: se mostró', 'social.profile_setup_configure': 'Perfil inicial: configurar', 'social.profile_setup_save': 'Perfil inicial: guardar', 'social.wardrobe': 'Ropero de Tito', 'social.streak_join': 'Unirse a la liga', 'social.pay_in_app': 'Pagar con Yape o Plin',
    'friends.invite_share': 'Compartir la invitación', 'friends.invite_qr': 'Mostrar el QR', 'friends.code_copy': 'Copiar el código', 'friends.invite_joined': 'Se unió con una invitación', 'friends.invite_offline': 'Invitar a alguien sin app', 'chats.new': 'Chat nuevo', 'add.dictate': 'Dictar', 'dictation.undo': 'Deshacer el dictado', 'tabbar.add.write': 'Escribir (desde el «+»)',
  };
  const KINDS = { 'classified:burst': 'Clasificó en la Misión', 'classified:quick_sheet': 'Clasificó en la hoja', 'classified:selection': 'Clasificó varios', 'classified:detail': 'Clasificó desde el detalle', 'classified:notification': 'Clasificó desde el aviso', 'classified:assistant': 'Clasificó con el asistente', 'feature:hide_amounts': 'Ocultar montos', 'feature:mic_hold': 'Mantener el «+» para dictar', 'feature:payment_reminder': 'Recordar un pago', 'feature:invite': 'Invitar' };
  const zones = SCREENS.flatMap((s) => s.shots.flatMap((h) => h.z)).concat(BAR);
  const owner = new Map();
  zones.forEach((z) => (z.k || []).forEach((k) => { if (!owner.has(k)) owner.set(k, z.n); }));
  const nameOf = (k) => {
    if (KINDS[k]) return KINDS[k];
    const s = k.replace(/^tap:/, '');
    if (NAMES[s]) return NAMES[s];
    if (owner.has(k)) return owner.get(k);
    if (k.startsWith('accepted:')) return 'Aceptó una sugerencia';
    if (k.startsWith('created:')) return 'Guardó un movimiento';
    return s;
  };

  // Números inventados para ver la sección sin sesión: siempre los mismos y con la misma forma que la función.
  function demo() {
    const keys = {}, all = new Set(zones.filter((z) => !z.nw).flatMap((z) => z.k || []).concat(['tap:mission.more', 'tap:summary.settings', 'tap:movements.sort', 'tap:goals.day_limit', 'tap:friends.invite_share']));
    const list = [...all];
    list.forEach((k, i) => {
      let h = 7; for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 9973;
      const p = 2 + (h % 19), u = Array.from({ length: p }, (_, j) => ((h + j * 7) % 24) + 1);
      keys[k] = { n: p * (1 + (h % 6)), u: [...new Set(u)], next: [1, 2, 3].map((j) => [list[(i + j * 5) % list.length], Math.max(1, Math.round((p * 2) / j))]) };
    });
    const views = {}; SCREENS.forEach((s, i) => s.views.forEach((v) => { views[v] = { n: 320 - i * 28, p: 24 - i, med: 6 + i * 2.5 }; }));
    return { from: '', to: '', active: 24, sessions: 410, keys, views };
  }
  const DEMO = demo();

  class Pantallas2 {
    constructor() {
      let ui = {};
      try { ui = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
      this.tab = SCREENS.some((s) => s.id === ui.tab) ? ui.tab : 'summary';
      this.os = ui.os === 'android' ? 'android' : 'ios';
      this.mode = ui.mode === 'p' ? 'p' : 't';
      this.sel = null; this.d = null; this.key = null; this.status = 'idle'; this.notice = null;
      this.el = document.createElement('div');
      this.root = this.el.attachShadow({ mode: 'open' });
      this.root.addEventListener('click', (e) => this.onClick(e));
    }
    save() { try { localStorage.setItem(LS, JSON.stringify({ tab: this.tab, os: this.os, mode: this.mode })); } catch (e) {} }

    mount(host, app) {
      this.app = app;
      if (host.firstChild !== this.el) host.appendChild(this.el);
      const live = !app.forceDemo && !!app.session(), S = app.state, span = app.span();
      const key = [live, span.from, span.to, S.aud, (S.pick || []).join(','), this.os].join('|');
      if (key !== this.key || !this.d) { this.key = key; this.load(live, span, S); }
      else if (!this.root.firstChild) this.render();
    }
    invalidate() { this.d = null; }

    async load(live, span, S) {
      const seq = (this._seq = (this._seq || 0) + 1);
      if (!live) { this.d = DEMO; this.status = 'demo'; this.notice = null; this.render(); return; }
      this.status = 'loading'; this.render();
      try {
        const tk = await this.app.token();
        if (!tk) throw Object.assign(new Error('La sesión venció'), { code: 401 });
        const headers = { apikey: KEY, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' };
        if (S.pick && S.pick.length) { headers['x-audience'] = 'ids'; headers['x-audience-ids'] = S.pick.join(','); }
        else if (S.aud && S.aud !== 'all') headers['x-audience'] = S.aud;
        const res = await fetch(SB + '/rest/v1/rpc/analytics_screen_map', { method: 'POST', headers, body: JSON.stringify({ p_from: span.from, p_to: span.to, p_os: this.os }) });
        if (!res.ok) { const x = await res.text(); throw Object.assign(new Error(x.slice(0, 200)), { code: res.status }); }
        const d = await res.json();
        if (seq !== this._seq) return;
        this.d = d; this.status = 'live'; this.notice = null;
      } catch (e) {
        if (seq !== this._seq) return;
        this.d = DEMO; this.status = 'demo';
        const miss = e.code === 404 || /analytics_screen_map|PGRST202|schema cache/i.test(e.message);
        this.notice = (e.code === 401 ? 'La sesión venció. Vuelve a entrar con Google.' : miss ? 'Falta correr sql/altanto_analytics_v35_pantallas2.sql en Supabase.' : 'No se pudo leer Supabase: ' + e.message) + ' Los números de abajo son inventados.';
      }
      this.render();
    }

    onClick(e) {
      const b = e.target.closest('[data-tab],[data-os],[data-m],[data-z]');
      if (!b) return;
      if (b.dataset.tab) { this.tab = b.dataset.tab; this.sel = null; }
      else if (b.dataset.m) this.mode = b.dataset.m;
      else if (b.dataset.z) this.sel = b.dataset.z;
      else if (b.dataset.os !== this.os) { this.os = b.dataset.os; this.d = null; this.save(); if (this.app) this.mount(this.el.parentNode, this.app); return; }
      this.save(); this.render();
    }

    // Suma las acciones de una zona; las personas se unen sin contar dos veces a nadie.
    count(ks) {
      const K = (this.d || DEMO).keys, u = new Set(), next = new Map(); let n = 0, any = false;
      (ks || []).forEach((k) => { const x = K[k]; if (!x) return; any = true; n += x.n; x.u.forEach((i) => u.add(i)); x.next.forEach(([a, c]) => { if (!ks.includes(a)) { const m = nameOf(a); next.set(m, (next.get(m) || 0) + c); } }); });
      return { any, t: n, p: u.size, next: [...next.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5) };
    }

    render() { UI.keepFocus(this.root, () => this.draw()); }
    draw() {
      const D = this.d || DEMO, scr = SCREENS.find((s) => s.id === this.tab), M = this.mode;
      const bar = ['summary', 'movements', 'goals', 'social', 'debts'].includes(scr.id) ? BAR : [];
      const seen = new Map();
      const put = (z) => { if (!seen.has(z.id)) seen.set(z.id, Object.assign({}, z, z.none ? { nd: 'none', t: 0, p: 0, next: [] } : (() => { const c = this.count(z.k); return Object.assign(c, { nd: z.nw && !c.any ? 'nw' : null }); })())); };
      scr.shots.forEach((h) => h.z.forEach(put)); bar.forEach(put);
      // Lo que llega de esta pantalla y no tiene zona.
      const mapped = new Set(zones.flatMap((z) => z.k || []));
      const other = Object.keys(D.keys).filter((k) => k.startsWith('tap:') && !mapped.has(k) && scr.pre.some((p) => k.slice(4).startsWith(p)) && !(scr.id === 'movements' && /^tap:movements\.(filter|sort|date)/.test(k)))
        .map((k) => Object.assign({ id: k, n: nameOf(k), o: 'No tiene un lugar fijo en la captura: está en una hoja, un menú o un estado que no se ve.', other: true }, this.count([k])));
      const all = [...seen.values(), ...other];
      const own = all.filter((z) => !z.bar), val = (z) => (M === 'p' ? z.p : z.t);
      const max = Math.max(1, ...own.map(val)), maxBar = Math.max(1, ...all.filter((z) => z.bar).map(val));
      const heat = (z) => (z.nd ? 0 : val(z) / (z.bar ? maxBar : max));
      const ranked = own.filter((z) => !z.nd).sort((a, b) => val(b) - val(a));
      const blind = own.filter((z) => z.nd);
      const cur = all.find((z) => z.id === this.sel) || ranked[0] || own[0];
      const vs = scr.views.map((v) => D.views[v]).filter(Boolean), visits = vs.reduce((a, v) => a + v.n, 0);
      const vp = vs.reduce((a, v) => Math.max(a, v.p), 0), med = visits ? vs.reduce((a, v) => a + v.med * v.n, 0) / visits : 0;
      const top = ranked.filter((z) => z.t > 0)[0], cold = ranked.filter((z) => z.t === 0);

      const shot = (h, i) => `<figure class="shot"><div class="dev"><img src="img/pantallas/${h.img}.webp" alt="" width="540" height="1174" loading="${i ? 'lazy' : 'eager'}">${h.z.concat(bar).map((z0) => {
        const z = seen.get(z0.id), r = heat(z), [x, y, w, hh] = z0.r;
        const txt = z.nd === 'none' ? '—' : z.nd === 'nw' ? 's/d' : N(val(z));
        return `<button type="button" class="z${z.nd ? ' nd' : ''}${z.id === cur.id ? ' on' : ''}${r < 0.15 ? ' lo' : ''}${z.bar ? ' bar' : ''}" data-z="${esc(z.id)}" style="left:${(x / W * 100).toFixed(2)}%;top:${(y / H * 100).toFixed(2)}%;width:${(w / W * 100).toFixed(2)}%;height:${(hh / H * 100).toFixed(2)}%;--h:${z.nd || !val(z) ? 0 : (0.14 + r * 0.5).toFixed(2)}" aria-label="${esc(z.n)}: ${z.nd ? 'sin dato' : N(z.t) + ' toques, ' + N(z.p) + ' personas'}"><span>${txt}</span></button>`;
      }).join('')}</div>${scr.shots.length > 1 ? `<figcaption>${esc(h.l)}</figcaption>` : ''}</figure>`;
      const row = (z) => `<button type="button" class="rk${z.id === cur.id ? ' on' : ''}" data-z="${esc(z.id)}"><span class="nm">${esc(z.n)}${z.other ? '<small>Fuera de la captura</small>' : ''}</span><span class="trk"><i style="width:${((val(z) / max) * 100).toFixed(1)}%"></i></span><span class="v">${N(val(z))}</span></button>`;
      const nextMax = cur.next && cur.next.length ? cur.next[0][1] : 1;
      const det = `<div class="det" aria-live="polite"><h3>${esc(cur.n)}</h3><div class="o">${esc(cur.o)}</div>${cur.nd ? `<p>${cur.nd === 'none' ? 'La app todavía no manda nada al tocarla.' : 'Su evento llega con el build siguiente al 42.'}</p>` : `
<div class="fig3"><div><b>${N(cur.t)}</b><span>toques</span></div><div><b>${N(cur.p)}</b><span>personas de ${N(D.active)}</span></div>${visits && !cur.bar ? `<div><b>${D1((cur.t / visits) * 100)}</b><span>por cada 100 visitas</span></div>` : ''}</div>
${cur.none2 ? `<p>${esc(cur.none2)}</p>` : ''}<h4>Lo siguiente que hacen</h4>${cur.next.length ? cur.next.map(([k, c]) => `<div class="step"><span>${esc(k)}</span><span class="trk"><i style="width:${Math.max(2, (c / nextMax) * 100).toFixed(1)}%"></i></span><b>${N(c)}</b></div>`).join('') : `<p>${(cur.k || []).every((k) => k.startsWith('screen:') || k.startsWith('section:')) && !cur.other ? 'No se sabe: esta zona se cuenta por la pantalla que abre.' : 'Nada más en los 5 minutos siguientes.'}</p>`}`}</div>`;
      const src = this.status === 'live' ? `Sólo versiones con este diseño: ${this.os === 'ios' ? 'iPhone 3.9 en adelante' : 'Android 0.369 en adelante'}. ${N(D.active)} personas y ${N(D.sessions)} sesiones, del ${esc(D.from)} al ${esc(D.to)}.`
        : this.status === 'loading' ? 'Leyendo Supabase…' : 'Números inventados. Entra con una cuenta de administrador para ver los reales.';
      const tog = (attr, cur2, opts) => opts.map(([v, l]) => `<button type="button" data-${attr}="${v}" aria-pressed="${v === cur2}">${l}</button>`).join('');
      this.root.innerHTML = `<link rel="stylesheet" href="pantallas.css"><link rel="stylesheet" href="pantallas2.css">
<div class="${this.status === 'loading' ? 'px-load' : ''}">
<div class="px-tabs" role="group" aria-label="Pantalla">${SCREENS.map((s) => `<button type="button" data-tab="${s.id}" aria-pressed="${s.id === scr.id}">${esc(s.l)}</button>`).join('')}</div>
<div class="p2-tools"><div class="tog" role="group" aria-label="Medida">${tog('m', M, [['t', 'Toques'], ['p', 'Personas']])}</div><div class="tog" role="group" aria-label="Sistema">${tog('os', this.os, [['ios', 'iPhone'], ['android', 'Android']])}</div></div>
${this.notice ? `<div class="px-note">${esc(this.notice)}</div>` : ''}
<p class="px-meta" style="margin-top:0">${src}${this.os === 'android' ? ' Las capturas son del iPhone; Android manda menos eventos y puede faltar alguna zona.' : ''}</p>
<div class="kpis"><div class="kpi hot"><b>${top ? esc(top.n) : '—'}</b><span>lo más tocado${top ? `: ${N(top.t)} toques de ${N(top.p)} personas` : ''}</span></div>
<div class="kpi"><b>${visits ? N(visits) : '—'}</b><span>${visits ? `visitas de ${N(vp)} personas · ${D1(med)} s de mediana` : 'esta hoja no se cuenta como pantalla'}</span></div>
<div class="kpi"><b>${N(cold.length)}</b><span>${cold.length ? 'zonas que nadie tocó: ' + esc(cold.slice(0, 3).map((z) => z.n).join(', ')) + (cold.length > 3 ? '…' : '') : 'zonas sin ningún toque'}</span></div>
<div class="kpi"><b>${N(blind.length)}</b><span>${blind.length ? 'zonas que aún no se miden' : 'todo lo visible se mide'}</span></div></div>
<div class="p2-main"><div class="shots n${scr.shots.length}">${scr.shots.map(shot).join('')}</div>
<div class="side">${det}<div><h2>De más a menos ${M === 'p' ? 'personas' : 'toques'}</h2><div class="rank">${ranked.map(row).join('') || '<p class="src">Todavía no llega ningún toque.</p>'}</div></div>
${blind.length ? `<div><h2>Sin medir</h2><p class="src">${blind.map((z) => esc(z.n) + (z.nd === 'nw' ? ' (llega con el próximo build)' : '')).join(' · ')}</p></div>` : ''}
<p class="src">Toca una zona de la captura o una fila. Más naranja es más uso y «—» es una zona que no se mide; la barra de abajo tiene su propia escala. Los datos de las capturas son inventados.</p></div></div>
</div>`;
    }
  }
  window.PX2 = new Pantallas2();
})();

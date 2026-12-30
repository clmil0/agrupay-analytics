# AlTanto Analytics

Panel web de la analítica de uso de AlTanto. Lee las vistas `analytics_*` de Supabase
(`supabase/sql/agrupay_analytics_v16.sql` y, para Comercios, la hoja de clasificar y Suscripciones,
`agrupay_analytics_v21_merchants.sql`, ambos en el repo de la app) con la sesión de Google
de un administrador. Sin sesión muestra datos de ejemplo con la misma forma.

**En vivo:** https://clmil0.github.io/agrupay-analytics/ · `?demo` fuerza los datos de ejemplo.

## Piezas

| Archivo | Qué hace |
|---|---|
| `index.html`, `styles.css` | Página y estilos (tema claro y oscuro, responsive). |
| `js/theme.js` | Tema Claro / Sistema / Oscuro: se aplica antes de dibujar y se guarda en el navegador. |
| `js/ui.js` | Piezas de interfaz compartidas: conservar foco y desplazamiento, avisos flotantes y animaciones. |
| `js/panel.js` | Datos de ejemplo, lectura de Supabase y armado de cada sección. |
| `js/app.js` | Estado, sesión de Google y dibujo en el DOM (escritorio ≥ 900 px; debajo, app de iPhone con pestañas). |
| `sql/altanto_analytics_v22_testers.sql` | Testers, audiencia y las vistas por persona de Hipótesis y Testers. |
| `sql/altanto_analytics_v25_bitacora.sql` | Bitácora: hitos que anota el equipo y versiones de la app detectadas solas. |
| `js/guide.js` | La guía del «?»: para qué sirve cada sección y qué significa cada número. |
| `sql/altanto_analytics_v24_personas.sql` | Filtro por personas elegidas (ID o correo) en todas las secciones. |
| `sql/altanto_analytics_v26_rendimiento.sql` | Caché incremental: el panel carga en una llamada y Supabase procesa sólo los eventos nuevos. |
| `sql/altanto_analytics_v27_sistema.sql` | Estado de los datos y espacio de la base, para el Resumen. |
| `sql/altanto_analytics_v28_monitoreo.sql` | Sección Sistema: pasadas de la caché, tiempos de carga del panel y llegada de eventos. |
| `sql/altanto_analytics_v29_alertas.sql` | Alertas por correo (Resend) cuando algo de Sistema falla. |
| `sql/altanto_analytics_v30_grupos.sql` | Grupos (Testers 1, Testers 2, Otros, Admin) y «recomendado por» de cada persona; filtro por grupos en todo el panel (por defecto sin Admin) y caché por audiencia. |
| `sql/altanto_analytics_v32_grupos_inicio.sql` | Grupos Testers 3 y Prueba, y fecha de inicio de cada grupo (`analytics_groups.starts_on`). |
| `js/filtros.js`, `filtros.css` | Filtros: desplegables de grupos y recomendador, selector de fechas y filtros de la lista de Testers. |
| `sql/altanto_analytics_v23_comercios.sql` | Cadenas de comercios, comercios por persona (Monitoreo de comercios) y el correo de entrada en el perfil. |
| `js/pantallas.js`, `pantallas.css` | Sección Pantallas: Resumen, Movimientos, Metas, Amigos y el «+» dibujados como en la app, con mapa de calor, ranking, embudos y lo principal. |
| `sql/altanto_analytics_v31_pantallas.sql` | `analytics_screens(p_from, p_to)`: lo que dibuja la sección Pantallas, en vivo, con el rango y la audiencia del panel. |
| `js/lectores.js`, `lectores.css` | Sección Lectores: cobertura por banco, bandeja de plantillas y bancos no contemplados, historial. |
| `sql/altanto_lectores_v26.sql` | Tablas `reader_*` y `reader_detect()` de la sección Lectores. |
| `sql/altanto_lectores_v30_control.sql` | `reader_detect()` cada hora con pg_cron y alertas por correo de casos nuevos en «Por revisar». |
| `sql/altanto_lectores_v32_tipos.sql` | Lecturas por tipo de operación (`analytics_parser_types_daily`), «sin monto» por banco × tipo y aviso de tipos que la matriz no conoce. Se llena cuando la app mande `movement_type` en `email_parse`. |
| `sql/altanto_caidas_v33.sql` | Caídas de banco: tabla `bank_outages`, funciones `outage_*` del panel (sólo administradores), `outage_active()` para la app y la cola de pushes `bank_outage_pushes`. Correr después de v26 de lectores. |
| `sql/altanto_analytics_v34_habitos.sql` | Sección Deudas y hábito: `analytics_actions_daily`, `analytics_points_daily` y `analytics_look_latest`. También alimenta «Errores por motor» en Clasificación y las compras sin completar en Pro. |
| `js/pantallas2.js`, `pantallas2.css`, `img/pantallas/` | Sección Pantallas v2: capturas de la 3.9 con cuánto se toca cada zona y qué se hace después. Las capturas salen del simulador con `-qaFakeData`; si cambia una pantalla, se recaptura y se ajustan sus zonas en `SCREENS`. |
| `sql/altanto_analytics_v35_pantallas2.sql` | `analytics_screen_map(p_from, p_to, p_os)`: lo que dibuja Pantallas v2, en vivo, sólo de iPhone 3.9+ o Android 0.369+. |
| `sql/altanto_analytics_v36_motores.sql` | «Clasificado automático» y la precisión suman el directorio de comercios y el contexto, que v16 dejaba fuera. |
| `PROCEDIMIENTO_LECTORES.md` | Qué hacer con cada plantilla o banco no contemplado, plazos y revisión semanal. |
| `manifest.webmanifest`, `icons/` | Ícono del panel, de la pestaña del navegador y de «Añadir a inicio». |

Sin dependencias ni compilación: GitHub Pages sirve la rama `main` tal cual.

## Conexión con Supabase

Proyecto propio de analítica: `Agrupay_Analytics` (`https://zxfeixwrruclypwjuhnl.supabase.co`),
separado de la base de la app.

1. **Authentication › URL Configuration › Redirect URLs** (o `scripts/supabase-redirect.sh`): agrega
   `https://clmil0.github.io/agrupay-analytics/` (y `http://localhost:8765/` para probar en local).
   Si falta, Google vuelve al *Site URL* del proyecto en lugar del panel.
2. Hazte administrador (editor SQL):
   ```sql
   insert into public.analytics_admins (user_id)
   select id from auth.users where email = 'tu-correo@gmail.com';
   ```
   La cuenta tiene que haber entrado al panel al menos una vez para existir en `auth.users`.

3. Corre [`sql/altanto_analytics_v22_testers.sql`](sql/altanto_analytics_v22_testers.sql) (después de v16 y v21) para
   Hipótesis, Testers y el filtro de audiencia.
4. Corre [`sql/altanto_analytics_v23_comercios.sql`](sql/altanto_analytics_v23_comercios.sql) (después de v22) para
   Monitoreo de comercios y el correo de cada instalación.
5. Corre [`sql/altanto_analytics_v24_personas.sql`](sql/altanto_analytics_v24_personas.sql) para filtrar por personas
   elegidas.
6. Corre [`sql/altanto_analytics_v25_bitacora.sql`](sql/altanto_analytics_v25_bitacora.sql) para la Bitácora.
7. Corre [`sql/altanto_analytics_v26_rendimiento.sql`](sql/altanto_analytics_v26_rendimiento.sql) para que el panel
   cargue rápido (caché incremental). Sin ella el panel funciona igual, leyendo vista por vista.
   Si vuelves a correr v22, corre v26 otra vez después: v22 rehace `analytics_ev` con el filtro lento.
8. Corre [`sql/altanto_analytics_v27_sistema.sql`](sql/altanto_analytics_v27_sistema.sql) (después de v26) para
   que el Resumen muestre cómo se leen los datos y cuánto ocupa la base.
9. Corre [`sql/altanto_analytics_v28_monitoreo.sql`](sql/altanto_analytics_v28_monitoreo.sql) (después de v27) para
   la sección Sistema.
10. Corre [`sql/altanto_analytics_v29_alertas.sql`](sql/altanto_analytics_v29_alertas.sql) (después de v28) para
    las alertas por correo y actívalas como dice «Alertas por correo (v29)».
11. Corre [`sql/altanto_analytics_v31_pantallas.sql`](sql/altanto_analytics_v31_pantallas.sql) (después de v26) para
    la sección Pantallas. Sin ella, la sección muestra la foto del 30 de noviembre.
12. Corre [`sql/altanto_analytics_v32_grupos_inicio.sql`](sql/altanto_analytics_v32_grupos_inicio.sql) (después de v30)
    para los grupos Testers 3 y Prueba y el inicio de cada grupo.
13. Corre [`sql/altanto_analytics_v34_habitos.sql`](sql/altanto_analytics_v34_habitos.sql) (después de v30) para la
    sección Deudas y hábito. Sale vacía hasta que llegue el build de la app que manda esos eventos.
14. Corre [`sql/altanto_analytics_v35_pantallas2.sql`](sql/altanto_analytics_v35_pantallas2.sql) para Pantallas v2 y
    [`sql/altanto_analytics_v36_motores.sql`](sql/altanto_analytics_v36_motores.sql) para que «Clasificado automático»
    cuente todos los motores.

La llave del panel es la **publicable**: sólo puede llamar `ingest_analytics`; leer exige una sesión
que esté en `analytics_admins`. Nunca pongas aquí la `service_role`.

## Testers e hipótesis (v22)

- **Testers**: marca cada instalación como tester y guarda su alias, grupo, día 1 de la prueba, perfil
  (edad, género, iPhone, user persona) y lo que respondió en la encuesta o la entrevista. Queda en la
  tabla `analytics_testers`. Cada tester encuentra el inicio de su ID en la app, en Configuración ›
  Ayuda › «Enviar estadísticas ahora». Usa un alias, no el nombre completo.
- **Audiencia**: «Grupos» y «Recomendó» son desplegables de varias opciones que filtran todo el panel al
  tocar Aplicar. Por defecto, todos menos Prueba y Admin. El panel manda el encabezado `x-audience` y
  `analytics_ev`, de la que salen todas las vistas, se queda sólo con esa audiencia. Cada combinación nueva
  se calcula y se mantiene en la caché 2 días: por eso se aplica una vez y no en cada clic.
- **Rango**: al entrar, siempre los últimos 7 días. Relativo (hoy, ayer, esta semana, últimos N…), absoluto
  (desde y hasta, o hasta ahora) y «Traer lo último cada 5 min», apagado por defecto. Todo dentro de los 90
  días cargados y por día: la caché no guarda horas. Cambiarlo no consulta Supabase, salvo en Pantallas.
  Hipótesis usa una sola fecha de corte.
- **Lista de Testers**: filtros propios por grupo, recomendador, fechas (empezó, último uso, activo) y
  «Más filtros» (emulador, un solo día, sin uso, App Store, perfil incompleto), que corren en el navegador.
  Con las casillas se asigna grupo o recomendador a varias en una llamada. El inicio de cada grupo se
  edita ahí mismo.
- **Personas**: el botón «Personas» filtra todas las secciones por una o varias instalaciones, buscadas por
  ID, correo, alias o user persona (se puede pegar una lista). Manda sobre los grupos.
- **Menú**: en computadora, un menú lateral con las secciones agrupadas (se achica a sólo íconos con
  «Achicar menú»; en pantallas medianas empieza achicado) y un buscador (Ctrl K o ⌘ K) de secciones, métricas de la guía,
  personas y acciones. En el celular, el buscador y las secciones agrupadas están en «Más».
- **Hipótesis**: cada una contra su meta, con el desglose por user persona, género, edad o iPhone, el
  detalle persona por persona, su avance día a día y un mapa de las sesiones de cada tester del día 1
  al 14. Se miden al último día del rango; quien no llegó a su día 14 cuenta como «en curso». Las
  metas y definiciones están en `HYP`, en `js/panel.js`.

## Interfaz: tema, filtros y gráficos

- **Tema**: Claro, Sistema u Oscuro, arriba a la derecha (en el celular, en Cuenta). `js/theme.js` pone
  `data-theme` en `<html>`; los colores de cada tema son los tokens de `:root` y `:root[data-theme="dark"]`
  en `styles.css`. Un color nuevo va como token en los dos, nunca con `prefers-color-scheme`: esa regla
  sigue al equipo y no a lo elegido. Los textos deben pasar 4,5:1 sobre `--bg`, `--card` y `--sel`.
- **La vista en la dirección**: sección, rango, grupos y desglose (`?s=calidad&r=30&aud=all`). Sin `r`, los
  últimos 7 días; sin `aud`, los grupos por defecto. «Copiar enlace» la comparte; las personas elegidas no
  van, porque son datos personales.
- **Contra el período anterior**: los KPI que suman o promedian el rango muestran cuánto cambiaron contra los
  mismos días anteriores (sin contar hoy, que va incompleto). Cuáles y si subir es bueno o malo: `CMP`, en
  `js/panel.js`. No sale si el período anterior no está cargado entero (rangos de más de 45 días).
- **Gráficos**: una serie que ya está contada dentro de otra lleva `over: true` y se dibuja como marca, sin
  sumar a la barra ni al total. En las tablas, `heat: 'bad'` tiñe de naranja (más es peor) y `heat: true`, de azul.
- **Tablas**: el detalle de cada una se ordena, se busca, se copia y se baja en CSV.
- **Animaciones**: la entrada completa sólo corre al cambiar de sección; con otro filtro, los números y las
  barras van del valor anterior al nuevo. Con «Reducir movimiento» del equipo no se anima nada.

## Rendimiento (v26)

Antes, cada visita pedía ~58 vistas y cada una recorría todos los eventos desde cero. Ahora:

- **Caché incremental** (`analytics_cache`): el resultado de cada vista, ya calculado para Todos,
  Testers y No testers. `analytics_refresh()` mira sólo los eventos que llegaron desde la última vez
  (`received_at`) y recalcula sólo los días a los que pertenecen. Las vistas de «últimos 30 días» y
  las cohortes se rehacen enteras como mucho cada 15 minutos. pg_cron la corre cada 5 minutos y el
  panel también al abrir y al tocar Actualizar.
- **Una llamada**: `analytics_dashboard(aud)` devuelve todo el panel. El panel muestra primero lo
  último guardado en el navegador (IndexedDB, se borra al cerrar sesión) y luego lo pone al día.
- **Testers y cadenas**: al cambiar `analytics_testers` o `analytics_merchant_chains`, la próxima
  actualización rehace lo que depende de ellos.
- **Personas elegidas** siguen leyendo las vistas en vivo (no se pueden precalcular), pero
  `analytics_ev` ahora filtra la audiencia una vez por consulta y no una vez por evento.
- **Vista nueva**: créala como siempre, agrégala a `analytics_cache_views` (modo `inc` si cada fila
  depende sólo de los eventos de su día/semana/mes; `full` si depende de «hoy» o de toda la historia)
  y corre `select analytics_refresh(true);`. Para ver el estado: `select * from analytics_cache_state;`.

## Estado de los datos y espacio (v27)

- **Cómo se leen los datos**: una franja en el Resumen (y en la pantalla de carga de cualquier
  sección) dice de dónde salen los números (caché incremental, lo guardado en el navegador, en vivo
  por personas elegidas o datos de ejemplo), cuándo revisó Supabase por última vez, cuándo llegó el
  último evento, qué procesó la última pasada y si falló alguna actualización automática en 24 h.
- **Espacio en la base**: en la franja del Resumen y, completo, en una tarjeta de Sistema con el tamaño día por día
  (`analytics_db_size_daily`, lo anota `analytics_refresh()`), el ritmo al que crece y el mes en que
  se llenaría. Medirlo cuesta milisegundos. El límite está en `analytics_cache_state.db_limit_bytes`
  (500 MB, plan Free); al pasar a Pro: `update analytics_cache_state set db_limit_bytes = 8 * 1024^3;`.
- **Bitácora**: tipo nuevo «Cambio en el panel o la analítica» para anotar cambios como estos.

## Sistema (v28)

Sección del menú (grupo Panel) para vigilar que todo funcione:

- **Chequeos** que el panel revisa solo: actualización automática (pg_cron), llegada de eventos,
  retraso con que llegan, espacio en la base, velocidad del panel y copias de seguridad. En naranja,
  lo que hay que mirar; el Resumen avisa «N por revisar en Sistema».
- **Eventos recibidos** por hora (48 h) y por día (30 días), y el **retraso** de los eventos (la app
  manda lo pendiente al abrirse).
- **Tiempo de carga del panel**, medido en el navegador de cada administrador sin guardar quién
  (`analytics_panel_loads`, 90 días). Sirve para mostrar el efecto de los cambios al panel.
- **Últimas actualizaciones de la caché** (`analytics_refresh_log`, 30 días): cuándo, si fue
  automática o desde el panel, cuántos eventos nuevos y cuánto tardó.

## Alertas por correo (v29)

Cada 10 minutos pg_cron corre `analytics_alerts_run()`, que revisa:

- que la actualización de la caché no lleve más de 30 min sin correr, ni falle 2 veces en una hora;
- que haya llegado algún evento en las últimas 18 h (el hueco más largo de los 30 días previos fue de 14,5 h);
- que la base no pase del 80 % del límite.

Cuando algo empieza a fallar manda un correo, un recordatorio cada 24 h mientras siga y otro cuando se
resuelve. Todo queda en `analytics_alerts` y `analytics_alert_sends` y se ve en Sistema › Alertas por correo,
que también tiene «Mandar correo de prueba». El correo sale por [Resend](https://resend.com) (gratis hasta
3.000 al mes) con `pg_net`.

Para activarlas, una vez, en el editor SQL de Supabase:

```sql
-- 1. La llave de Resend (resend.com › API Keys), guardada cifrada en Vault:
select vault.create_secret('re_...', 'analytics_alert_key');
-- 2. Sin dominio verificado en Resend sólo se puede escribir al correo de la cuenta de Resend:
update analytics_alert_config set recipients = array['correo-de-la-cuenta-de-resend'];
```

Con un dominio verificado en Resend, `from_addr = 'AlTanto Analytics <alertas@tu-dominio>'` y
`recipients = '{}'` (vacío = todos los de `analytics_admins`). Umbrales (`stale_minutes`, `ingest_hours`,
`space_pct`, `reminder_hours`) y `enabled` también están en `analytics_alert_config`. Si pg_cron entero se
detiene, tampoco corre esta revisión: eso sólo se ve abriendo el panel.

## Bitácora (v25) y guía

- **Bitácora**: calendario y línea de tiempo de lo que hace el equipo. Los hitos se anotan desde el panel
  (tabla `analytics_milestones`, sólo administradores) con tipo, fechas, grupo, versión, enlace y notas.
  Solos aparecen: cada versión de la app (primer día en TestFlight o App Store, vista
  `analytics_app_releases`) y el inicio y el día 14 de cada grupo de testers. Cada hito muestra
  «antes → después»: DAU y % de clasificación automática la semana previa contra la semana desde ese día.
- **Guía**: el «?» junto al título abre para qué sirve la sección, cómo leerla y qué significa cada
  número, con buscador en todo el glosario. Los KPI muestran su definición al pasar el cursor. El texto
  vive en `js/guide.js`.

## Monitoreo de comercios (v23)

- **Cadenas**: el banco escribe el mismo comercio de muchas formas («037 PVEA JOCKEY», «048 PVEA
  HIGUERETA»…). `analytics_merchant_chain` quita el número de tienda y el procesador («PAG*», «PYU*»…) y
  busca la cadena en la tabla `analytics_merchant_chains` (patrón → cadena). Si una cadena sale partida o
  mal unida, agrega o corrige un patrón ahí: el panel lo toma al actualizar.
- **Alertas**: cadenas a las que la gente les corrige la categoría que puso el motor. Alta: 2 personas o
  más y 20 % o más corregidas; Media: 10 % o más; Vigilar: el resto. Cada una abre el detalle persona por
  persona, con correo, si es tester y cómo la movió.
- **Candidatos para el directorio**: cadenas que llegan sin categoría y que la gente clasifica casi
  siempre igual.
- Sin pagos a personas (Yape, Plin, transferencias) ni retiros. El correo de entrada (`login_email`) sólo
  llega desde las versiones nuevas de la app y sólo lo ven los administradores.

## Local

```bash
python3 -m http.server 8765
```

## Lectores (sección, v26 + v30)

Sección del panel en *Correo y clasificación › Lectores* (`?s=lectores`). Se dibuja aparte
([`js/lectores.js`](js/lectores.js)): lee sus propias tablas `reader_*` (no pasa por la caché) con la
misma sesión, y no usa el rango de fechas ni la audiencia. Motor de correo tiene un acceso directo.
Corre [`sql/altanto_lectores_v26.sql`](sql/altanto_lectores_v26.sql) (crea sólo tablas `reader_*`) y
después [`sql/altanto_lectores_v30_control.sql`](sql/altanto_lectores_v30_control.sql).

- **Bancos**: qué bancos lee la app, sin anotar nada. Sale de los eventos `email_parse` que la app ya
  manda (vista `reader_bank_activity`): lee · lee con fallas (≥ 5 % sin monto) · dejó de leer (nada en
  30 días) · sin lecturas. Los que la app lee y faltan en la matriz se agregan solos con
  `reader_detect()`. Debajo, los bancos que llegan y ningún lector conoce (`parser_miss`).
- **Matriz**: banco × tipo de movimiento con estado (se lee · pendiente · no llega correo · sin
  probar), nota corta, detalle como nota al pie, fecha y versión. Los totales se cuentan solos.
  Arranca con la tabla del equipo de noviembre. Cada banco muestra cuántos correos leyó en 30 días.
  Por tipo de movimiento se vuelve automático cuando la app mande `props.movement_type` en
  `email_parse` (con el id de `reader_movement_types`): las celdas «sin probar» con lecturas pasan
  solas a «se lee», y las demás muestran «la app lo lee». «Copiar para Notion» la copia en Markdown.
- **Por revisar**: plantillas y bancos no contemplados. Entran a mano o con `reader_detect()` («Buscar
  ahora», o cada hora con pg_cron desde v30), que lee (a) bancos con «sin monto» ≥ 5 % en 3
  días y (b) eventos `parser_miss` que la app todavía no manda (qué debe mandar: arriba del SQL).
  Asignar una plantilla deja su celda pendiente; al marcar la celda «se lee», se cierra sola.
- **Historial**: cada cambio de celda, con quién lo hizo (trigger en `reader_coverage`).
- **Control automático (v30)**: [`sql/altanto_lectores_v30_control.sql`](sql/altanto_lectores_v30_control.sql)
  programa `reader_detect()` cada hora y suma a las alertas por correo de v29 un aviso por cada caso
  «Nuevo» de la bandeja (se cierra al asignarlo, ignorarlo o resolverlo). Qué hacer con cada caso:
  [`PROCEDIMIENTO_LECTORES.md`](PROCEDIMIENTO_LECTORES.md).

## Pantallas (sección, v31)

Sección del panel en *Uso del producto › Pantallas* (`?s=pantallas`). Cada pantalla de la app (Resumen,
Movimientos, Metas, Amigos y el «+») se dibuja como en `main`, con un mapa de calor de cuánto se toca cada
pieza (Personas / Toques), el ranking con el detalle de cada una, los embudos de lo que pasa después,
cómo terminan las sesiones y lo principal en frases armadas con los números del rango. Movimientos suma
el uso de categorías y etiquetas entre quienes entran.

- **Datos**: `analytics_screens(p_from, p_to)` lee los eventos en vivo (no pasa por la caché) con el rango
  y la audiencia del panel. Sólo administradores; a lo sumo 92 días.
- **Dos diseños de la app**: desde la rama `analiticas-precisas` de la app cada `tap` trae `screen`, y
  `section_select`, `pending_inbox` y `chart_mode` traen `source`; las piezas nuevas (buscar, seleccionar,
  menú de la fila, flechas, qué cuenta, título, descripción, etiquetas, fecha y cuenta del «+», caminos
  de Metas, botones de Deudas) se cuentan desde esa build y antes salen «s/d». En las builds anteriores
  lo automático se separa por tiempo (1,5 s) y se quitan los `chart_mode` duplicados.
- Se dibuja en su propio shadow DOM ([`js/pantallas.js`](js/pantallas.js), [`pantallas.css`](pantallas.css)),
  como Lectores en su contenedor `[data-own]`. Los «Qué reforzar» son la lectura del 30 de noviembre de 2026.

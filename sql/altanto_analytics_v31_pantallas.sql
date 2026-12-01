-- AlTanto Analytics v31: sección Pantallas.
-- Correr después de v26 (usa `analytics_ev`, con la audiencia del encabezado x-audience).
--
-- `analytics_screens(p_from, p_to)` devuelve, para Resumen, Movimientos, Metas, Amigos y el «+»:
-- cuánto se toca cada pieza de la pantalla (personas y toques), visitas y su duración, qué pasa
-- después de los toques clave (embudos) y cómo terminan las sesiones. La sección Pantallas del panel
-- (js/pantallas.js) la dibuja sobre una maqueta de cada pantalla con un mapa de calor.
--
-- Lee los eventos en vivo (no pasa por la caché de v26): son pocos y cambian de forma con cada build.
-- Entiende los dos diseños:
--   · Builds nuevas (rama `analiticas-precisas` de la app): cada `tap` trae `screen`, y `section_select`,
--     `pending_inbox` y `chart_mode` traen `source`. Se cuentan tal cual.
--   · Builds anteriores: lo automático se separa por tiempo (un cambio de sección a menos de 1,5 s de
--     cambiar de pestaña o de venir del Resumen lo hizo la app) y los duplicados de `chart_mode` (las
--     copias del Resumen al deslizar pestañas) se quitan si llegan a menos de 1,5 s del anterior.
-- Una sesión es «nueva» si alguno de sus toques trae `screen`.
--
-- Segundos por vista con tope de 300: hasta la build 14 la vista del Resumen armado en segundo plano
-- contaba horas.

create or replace function public.analytics_screens_data(p_from date, p_to date)
returns jsonb
language sql
stable
set search_path = public
as $$
with ev as materialized (
  select e.install_id, e.session_id, e.event, e.props, e.occurred_at as ts
  from public.analytics_ev e
  where e.day between p_from and p_to
    and e.event in ('screen_view', 'tap', 'section_select', 'tab_select', 'feature_used', 'chart_mode',
                    'movement_classified', 'movement_created', 'classification_corrected', 'rule_created',
                    'suggestion_shown', 'suggestion_accepted', 'suggestion_dismissed', 'milestone',
                    'scroll_depth', 'period_change', 'daily_snapshot')
),
sess as materialized (
  select session_id, bool_or(event = 'tap' and props ? 'screen') as nb
  from ev group by session_id
),
e as materialized (
  select ev.*, coalesce(s.nb, false) as nb,
         ev.props ->> 'target' as tg, ev.props ->> 'screen' as sc,
         ev.props ->> 'section' as sn, ev.props ->> 'feature' as ft,
         least(coalesce((ev.props ->> 'seconds')::float, 0), 300) as secs
  from ev left join sess s using (session_id)
),
-- Cambios hechos por la app en builds anteriores: a menos de 1,5 s de otro paso de navegación.
auto_old as materialized (
  select c.session_id, c.ts, c.event, coalesce(c.sn, c.ft) as what
  from e c
  where not c.nb
    and ((c.event = 'section_select') or (c.event = 'feature_used' and c.ft = 'pending_inbox'))
    and exists (select 1 from e a
                where a.session_id = c.session_id and a.ts <= c.ts and a.ts >= c.ts - interval '1.5 seconds'
                  and (a.ts < c.ts or a.event <> c.event)
                  and (a.event = 'tab_select'
                       or (a.event = 'tap' and a.tg in ('summary.card', 'summary.chart_period'))
                       or (a.event = 'feature_used' and a.ft = 'pending_inbox')
                       or (a.event = 'section_select' and a.sn like 'movements/%')))
),
-- `chart_mode` repetido por las copias del Resumen (builds anteriores).
mode_dup as materialized (
  select c.session_id, c.ts
  from e c
  where c.event = 'chart_mode' and not (c.props ? 'source')
    and exists (select 1 from e a where a.install_id = c.install_id and a.event = 'chart_mode'
                and a.ts < c.ts and a.ts >= c.ts - interval '1.5 seconds')
),
-- La vista de un detalle que se abrió desde la hoja de clasificar, no desde la lista.
det as materialized (
  select d.*, exists (select 1 from e x where x.session_id = d.session_id and x.event = 'tap'
                      and x.tg = 'classify.detail'
                      and x.ts between d.ts - make_interval(secs => d.secs + 2) and d.ts) as from_sheet,
         exists (select 1 from e x where x.session_id = d.session_id and x.event = 'screen_view'
                 and x.sc like 'movements/%' and x.ts > d.ts - interval '30 minutes') as near_mov
  from e d
  where d.event = 'screen_view' and d.sc in ('expense_detail', 'income_detail')
),
-- Cada evento, a la pieza de la pantalla que toca: «pantalla:pieza».
el as materialized (
  select x.install_id, x.session_id, x.ts, x.k from (
    select e.install_id, e.session_id, e.ts, case
      -- Resumen
      when e.event = 'chart_mode' and not exists (select 1 from mode_dup m where m.session_id = e.session_id and m.ts = e.ts)
                                  and coalesce(e.props ->> 'source', 'user') = 'user'            then 'summary:modo'
      when e.event = 'tap' and e.tg in ('summary.preferences', 'summary.settings', 'summary.theme', 'summary.accent') then 'summary:pref'
      when e.event = 'screen_view' and e.sc = 'stat_sheet'                                     then 'summary:stats'
      when e.event = 'tap' and e.tg = 'summary.chart_period'                                   then 'summary:barra'
      when e.event = 'tap' and e.tg = 'summary.your_account'                                   then 'summary:cuenta'
      when e.event = 'tap' and e.tg in ('summary.pending_strip', 'summary.today_strip')         then 'summary:pend'
      when e.event = 'tap' and not e.nb and e.tg = 'summary.card' and e.sn = 'movements'
           and not exists (select 1 from e c where c.session_id = e.session_id and c.event = 'tap'
                           and c.tg = 'summary.chart_period' and c.ts between e.ts - interval '3 minutes' and e.ts) then 'summary:pend'
      when e.event = 'tap' and e.tg = 'summary.categories_tile'                                then 'summary:cat'
      when e.event = 'tap' and not e.nb and e.tg = 'summary.card' and e.sn = 'categories'       then 'summary:cat'
      when e.event = 'tap' and e.tg = 'summary.friends_tile'                                   then 'summary:amig'
      when e.event = 'tap' and not e.nb and e.tg = 'summary.card' and e.sn in ('receivables', 'social', 'friends') then 'summary:amig'
      when e.event = 'tap' and e.tg = 'summary.assistant'                                      then 'summary:asis'
      when e.event = 'tap' and e.tg = 'summary.month_menu'                                     then 'summary:mes'
      when e.event = 'tap' and e.tg in ('summary.month_arrow', 'summary.month_reset')           then 'summary:flechas'
      when e.event = 'feature_used' and e.ft = 'hide_amounts'                                  then 'summary:ojo'
      when e.event = 'tap' and e.tg = 'summary.chart_swipe'                                    then 'summary:desliz'
      when e.event = 'tap' and e.tg = 'summary.goal_chip'                                      then 'summary:meta'
      when e.event = 'tap' and e.tg = 'recurring_card.open'                                    then 'summary:rec'
      when e.event = 'screen_view' and not e.nb and e.sc = 'recurring_list'                    then 'summary:rec'
      when e.event = 'tap' and e.tg = 'summary.chart_select'                                   then 'summary:barsel'
      when e.event = 'tap' and e.tg = 'summary.chart_today'                                    then 'summary:hoy'
      -- Movimientos
      when e.event = 'tap' and e.tg = 'movements.open_row'                                     then 'movements:fila'
      when e.event = 'tap' and e.tg = 'movements.classify' and e.props ->> 'burst' = 'true'    then 'movements:rafaga'
      when e.event = 'tap' and e.tg = 'movements.classify'                                     then 'movements:clasif'
      when e.event = 'section_select' and e.sn in ('movements/todo', 'movements/gastos', 'movements/ingresos')
           and (case when e.nb then coalesce(e.props ->> 'source', 'user') = 'user'
                     else not exists (select 1 from auto_old a where a.session_id = e.session_id and a.ts = e.ts and a.event = e.event) end)
                                                                                               then 'movements:' || split_part(e.sn, '/', 2)
      when e.event = 'section_select' and e.sn in ('movements', 'categories', 'tags')
           and (case when e.nb then coalesce(e.props ->> 'source', 'user') = 'user'
                     else not exists (select 1 from auto_old a where a.session_id = e.session_id and a.ts = e.ts and a.event = e.event) end)
                                                                                               then 'movements:sec' || case e.sn when 'movements' then 'mov' when 'categories' then 'cat' else 'tag' end
      when e.event = 'tap' and e.tg = 'movements.accounts'                                     then 'movements:cuentas'
      when e.event = 'feature_used' and e.ft = 'account_filter' and e.sc = 'movements'          then 'movements:cuentas'
      when e.event = 'feature_used' and e.ft = 'pending_inbox'
           and (case when e.nb then coalesce(e.props ->> 'source', 'user') <> 'auto'
                     else not exists (select 1 from auto_old a where a.session_id = e.session_id and a.ts = e.ts and a.event = e.event) end)
                                                                                               then 'movements:solo'
      when e.event = 'tap' and e.tg in ('movements.month', 'movements.month_sheet', 'movements.date_preset', 'movements.date_pick') then 'movements:mesf'
      when e.event = 'tap' and e.tg = 'movements.month_step'                                   then 'movements:flechas'
      when e.event = 'tap' and e.tg = 'movements.earlier'                                      then 'movements:earlier'
      when e.event = 'tap' and e.tg = 'movements.filters'                                      then 'movements:filtros'
      when e.event = 'tap' and (e.tg = 'movements.sort' or (e.tg like 'movements.filter\_%' and e.tg <> 'movements.filter_chip_clear')) then 'movements:refine'
      when e.event = 'tap' and e.tg = 'movements.search'                                       then 'movements:buscar'
      when e.event = 'tap' and e.tg = 'movements.select' and e.props ->> 'on' = 'true'         then 'movements:selec'
      when e.event = 'tap' and (e.tg like 'movement\_menu.%' or e.tg = 'movements.mark_extraordinary') then 'movements:menu'
      -- Metas
      when e.event = 'tap' and e.tg = 'goals.order_month'                                      then 'goals:orden'
      when e.event = 'tap' and e.tg = 'goals.objective' and e.props ->> 'objective' = 'lower_expense'   then 'goals:bajar'
      when e.event = 'tap' and e.tg = 'goals.objective' and e.props ->> 'objective' = 'recover_margin'  then 'goals:recup'
      when e.event = 'section_select' and e.sn = 'goals/history'                               then 'goals:hist'
      when e.event = 'section_select' and e.sn = 'goals/plan'                                  then 'goals:plan'
      when e.event = 'tap' and e.tg in ('goals.plan_settings', 'goals.budget_edit_open')       then 'goals:ajustes'
      when e.event = 'tap' and e.tg = 'goals.month_nav'                                        then 'goals:flechas'
      when e.event = 'tap' and e.tg in ('goals.extra_lens_on', 'goals.extra_lens_off')         then 'goals:lente'
      when e.event = 'tap' and e.tg = 'goals.how_daily'                                        then 'goals:como'
      when e.event = 'tap' and e.tg = 'goals.day_detail'                                       then 'goals:semana'
      when e.event = 'screen_view' and e.sc in ('goals/fixed', 'goals/extraordinary')          then 'goals:presup'
      -- Amigos
      when e.event = 'screen_view' and e.sc = 'friends/friends'                                then 'friends:social'
      when e.event = 'section_select' and e.sn = 'receivables'                                 then 'friends:deudas'
      when e.event = 'feature_used' and e.ft = 'payment_reminder'                              then 'friends:recordar'
      when e.event = 'screen_view' and e.sc = 'share_expense'                                  then 'friends:cobrar'
      when e.event = 'feature_used' and e.ft = 'split'                                         then 'friends:repartir'
      when e.event = 'feature_used' and e.ft = 'invite'                                        then 'friends:invitar'
      when e.event = 'tap' and e.tg in ('friends.profile')                                     then 'friends:perfil'
      when e.event = 'section_select' and e.sn = 'chats'                                       then 'friends:chats'
      when e.event = 'tap' and e.tg = 'friends.review'                                         then 'friends:revisar'
      when e.event = 'tap' and e.tg = 'friends.open_person'                                    then 'friends:persona'
      when e.event = 'tap' and e.tg = 'friends.register_payment'                               then 'friends:registrar'
      when e.event = 'tap' and e.tg = 'friends.closed'                                         then 'friends:cerradas'
      when e.event = 'tap' and e.tg = 'friends.accept'                                         then 'friends:aceptar'
      -- El «+»
      when e.event = 'tap' and e.tg = 'tabbar.add'                                             then 'add:mas'
      when e.event = 'movement_created' and e.props ->> 'source' in ('form', 'form_locked')    then 'add:anadir'
      when e.event = 'screen_view' and e.sc = 'dictation'                                      then 'add:mic'
      when e.event = 'feature_used' and e.ft = 'mic_hold'                                      then 'add:hold'
      else null end as k
    from e
  ) x where x.k is not null
  union all
  -- Abrir un movimiento en builds anteriores: la vista del detalle cerca de Movimientos.
  select d.install_id, d.session_id, d.ts, 'movements:fila'
  from det d where not d.nb and not d.from_sheet and d.near_mov
  union all
  -- Piezas del «+» que salen de las propiedades del movimiento creado.
  select c.install_id, c.session_id, c.ts, 'add:' || f.k
  from e c
  cross join lateral (values
    ('cat',          c.props ->> 'category_source' in ('user', 'prefilled')),
    ('tipo',         c.props ->> 'kind' = 'income'),
    ('atajos',       c.props ->> 'used_quick' = 'true'),
    ('guardaratajo', c.props ->> 'saved_quick' = 'true'),
    ('repetir',      c.props ->> 'recurring' = 'true'),
    ('detalle',      c.props ->> 'has_title' = 'true' or c.props ->> 'has_note' = 'true'),
    ('tags',         coalesce((c.props ->> 'tags')::int, 0) > 0),
    ('fuente',       c.props ->> 'account_changed' = 'true'),
    ('fecha',        c.props ->> 'date_changed' = 'true'),
    ('moneda',       c.props ->> 'currency' = 'USD')
  ) as f(k, ok)
  where c.event = 'movement_created' and c.props ->> 'source' in ('form', 'form_locked') and f.ok
),
els as (
  select k, count(*) as t, count(distinct install_id) as p from el group by k
),
-- Visitas a la vista principal de cada pantalla.
roots(scr, names) as (values
  ('summary', array['summary']), ('movements', array['movements/movements']), ('goals', array['goals']),
  ('friends', array['friends/friends', 'friends/receivables']), ('add', array['add_movement'])),
vis as (
  select r.scr, count(*) as visits, count(distinct e.install_id) as people, count(distinct e.session_id) as sessions,
         coalesce(percentile_cont(0.5) within group (order by e.secs), 0) as med,
         count(*) filter (where e.secs < 2) as b1, count(*) filter (where e.secs >= 2 and e.secs < 10) as b2,
         count(*) filter (where e.secs >= 10 and e.secs < 60) as b3, count(*) filter (where e.secs >= 60) as b4,
         round(sum(e.secs)::numeric / 60) as mins
  from roots r join e on e.event = 'screen_view' and e.sc = any (r.names)
  group by r.scr
),
-- Cómo terminan las sesiones que vieron la pantalla.
outc as (
  select r.scr,
         count(*) filter (where t.touched) as touched,
         count(*) filter (where not t.touched and t.left_tab) as left_tab,
         count(*) filter (where not t.touched and not t.left_tab) as only_looked
  from roots r
  join lateral (
    select s.session_id,
           -- Abrir la pantalla no es tocar algo: la lista de amigos (era la entrada) y el «+» mismo.
           exists (select 1 from el where el.session_id = s.session_id and split_part(el.k, ':', 1) = r.scr
                   and el.k not in ('friends:social', 'add:mas')) as touched,
           exists (select 1 from e t2 where t2.session_id = s.session_id and t2.event = 'tab_select'
                   and t2.props ->> 'tab' <> case r.scr when 'friends' then 'friends' else r.scr end) as left_tab
    from (select distinct session_id from e where event = 'screen_view' and sc = any (r.names)) s
  ) t on true
  group by r.scr
),
-- ── Embudos ──
f_period as (
  select count(*) filter (where event = 'tap' and tg = 'summary.chart_period') as opened,
         count(*) filter (where event = 'screen_view' and sc = 'period_sheet') as sheets,
         coalesce(percentile_cont(0.5) within group (order by secs) filter (where event = 'screen_view' and sc = 'period_sheet'), 0) as sheet_med
  from e
),
show_all as materialized (
  select e.session_id, e.install_id, e.ts from e
  where (e.event = 'tap' and e.tg = 'period_sheet.show_all')
     or (not e.nb and e.event = 'tap' and e.tg = 'summary.card' and e.sn = 'movements'
         and exists (select 1 from e c where c.session_id = e.session_id and c.event = 'tap'
                     and c.tg = 'summary.chart_period' and c.ts between e.ts - interval '3 minutes' and e.ts))
),
pend_arr as materialized (
  select el.session_id, el.install_id, el.ts from el where el.k = 'summary:pend'
),
cat_arr as materialized (
  select el.session_id, el.install_id, el.ts from el where el.k = 'summary:cat'
),
after5 as (
  select a.src, count(*) as arrivals, count(distinct a.install_id) as people,
         count(*) filter (where exists (select 1 from e c where c.session_id = a.session_id and c.ts > a.ts and c.ts < a.ts + interval '5 minutes'
                                        and ((c.event = 'tap' and c.tg like 'movements.%')
                                             or (c.event = 'screen_view' and c.sc in ('expense_detail', 'income_detail', 'classify_sheet', 'category_detail'))))) as did,
         count(*) filter (where exists (select 1 from e c where c.session_id = a.session_id and c.ts > a.ts and c.ts < a.ts + interval '5 minutes'
                                        and c.event = 'screen_view' and c.sc in ('expense_detail', 'income_detail'))) as opened,
         count(*) filter (where exists (select 1 from e c where c.session_id = a.session_id and c.ts > a.ts and c.ts < a.ts + interval '5 minutes'
                                        and c.event = 'movement_classified')) as classified
  from (select 'show_all' as src, * from show_all union all select 'pend', * from pend_arr union all select 'cat', * from cat_arr) a
  group by a.src
),
stat_next as (
  select count(*) as sheets, count(distinct s.install_id) as people,
         coalesce(percentile_cont(0.5) within group (order by s.secs), 0) as med,
         count(*) filter (where exists (select 1 from e c where c.session_id = s.session_id and c.ts >= s.ts and c.ts < s.ts + interval '30 seconds'
                                        and ((c.event = 'tap' and c.tg in ('summary.card', 'stat_sheet.button'))
                                             or (c.event = 'screen_view' and c.sc in ('expense_detail', 'period_sheet'))))) as followed
  from e s where s.event = 'screen_view' and s.sc = 'stat_sheet'
),
cls as (
  select t.props ->> 'burst' = 'true' as burst, count(*) as taps, count(distinct t.install_id) as people,
         count(d.props) as done, count(*) filter (where (d.props ->> 'classified')::int > 0) as classified_any,
         coalesce(sum((d.props ->> 'classified')::int), 0) as classified, coalesce(sum((d.props ->> 'items')::int), 0) as items,
         count(*) filter (where d.props ->> 'completed' = 'true') as completed,
         coalesce(sum((d.props ->> 'skipped')::int), 0) as skipped,
         count(*) filter (where (d.props ->> 'tagged')::int > 0) as tagged
  from e t
  left join lateral (select x.props from e x where x.session_id = t.session_id and x.event = 'tap' and x.tg = 'classify.done'
                     and x.ts >= t.ts and x.ts < t.ts + interval '10 minutes' order by x.ts limit 1) d on true
  where t.event = 'tap' and t.tg = 'movements.classify'
  group by 1
),
dets as materialized (
  select d.* from det d where d.sc = 'expense_detail' and not d.from_sheet and d.near_mov
),
det_in as (
  select count(*) as views, count(distinct d.install_id) as people,
         coalesce(percentile_cont(0.5) within group (order by d.secs), 0) as med,
         count(*) filter (where i.any_act) as acted, count(*) filter (where i.cls) as classified,
         count(*) filter (where i.shared) as shared, count(*) filter (where i.remind) as reminded
  from dets d
  cross join lateral (
    select bool_or(true) filter (where x.event in ('movement_classified', 'classification_corrected')
                                    or (x.event = 'screen_view' and x.sc in ('classify_sheet', 'share_expense', 'split', 'recurring/link', 'reminder_composer'))
                                    or (x.event = 'feature_used' and x.ft in ('payment_reminder', 'split', 'tags', 'classify_sheet'))
                                    or (x.event = 'tap' and x.tg like 'expense_detail.%')) as any_act,
           bool_or(true) filter (where x.event in ('movement_classified', 'classification_corrected')) as cls,
           bool_or(true) filter (where x.event = 'screen_view' and x.sc in ('share_expense', 'split')) as shared,
           bool_or(true) filter (where x.event = 'feature_used' and x.ft = 'payment_reminder') as remind
    from e x where x.session_id = d.session_id and x.ts between d.ts - make_interval(secs => d.secs) and d.ts - interval '0.2 seconds'
  ) i
),
-- ── Categorías y etiquetas, entre quienes entran a Movimientos ──
mov_people as (select distinct install_id from e where event = 'screen_view' and sc like 'movements/%'),
ct as (
  select jsonb_build_object(
    'base', (select count(*) from mov_people),
    'people', jsonb_build_object(
      'clasifico', (select count(distinct install_id) from e where event = 'movement_classified' and install_id in (select * from mov_people)),
      'categorias', (select count(distinct install_id) from e where event = 'screen_view' and sc = 'movements/categories'),
      'nueva', (select count(distinct install_id) from e where event = 'tap' and tg = 'classify.new_category' and install_id in (select * from mov_people)),
      'detalle', (select count(distinct install_id) from e where event = 'screen_view' and sc = 'category_detail' and install_id in (select * from mov_people)),
      'regla', (select count(distinct install_id) from e where event = 'rule_created' and install_id in (select * from mov_people)),
      'usa_tags', (select count(distinct install_id) from e where event = 'feature_used' and ft = 'tags' and install_id in (select * from mov_people)),
      'etiquetas', (select count(distinct install_id) from e where event = 'screen_view' and sc = 'movements/tags'),
      'etiqueto', (select count(distinct install_id) from e where event = 'tap' and tg = 'classify.done' and (props ->> 'tagged')::int > 0 and install_id in (select * from mov_people)),
      'limite', (select count(distinct install_id) from e where event = 'screen_view' and sc = 'category_limit' and install_id in (select * from mov_people))),
    'counts', jsonb_build_object(
      'clasificados', (select count(*) from e where event = 'movement_classified'),
      'cat_views', (select count(*) from e where event = 'screen_view' and sc = 'movements/categories'),
      'tag_views', (select count(*) from e where event = 'screen_view' and sc = 'movements/tags'),
      'detail_views', (select count(*) from e where event = 'screen_view' and sc = 'category_detail'),
      'nueva_taps', (select count(*) from e where event = 'tap' and tg = 'classify.new_category'),
      'reglas', (select count(*) from e where event = 'rule_created'),
      'corregidas', (select count(*) from e where event = 'classification_corrected'),
      'propias_people', (select count(distinct install_id) from e where event = 'movement_classified' and props ->> 'category' = 'personalizada')),
    'closures', (select jsonb_build_object(
        'solo_cat', count(*) filter (where (props ->> 'classified')::int > 0 and coalesce((props ->> 'tagged')::int, 0) = 0),
        'cat_tag',  count(*) filter (where (props ->> 'classified')::int > 0 and (props ->> 'tagged')::int > 0),
        'solo_tag', count(*) filter (where coalesce((props ->> 'classified')::int, 0) = 0 and (props ->> 'tagged')::int > 0))
      from e where event = 'tap' and tg = 'classify.done'),
    'sugg', (select jsonb_build_object('shown', count(*) filter (where event = 'suggestion_shown'),
                                       'accepted', count(*) filter (where event = 'suggestion_accepted'),
                                       'dismissed', count(*) filter (where event = 'suggestion_dismissed'),
                                       'people', count(distinct install_id) filter (where event = 'suggestion_shown'))
             from e where event like 'suggestion\_%'),
    'cats', (select coalesce(jsonb_agg(jsonb_build_object('c', c, 'n', n) order by n desc), '[]'::jsonb)
             from (select coalesce(props ->> 'category', '?') as c, count(*) as n from e where event = 'movement_classified' group by 1) z)
  ) as j
),
-- ── Metas, Amigos y el «+» ──
goals_f as (
  select jsonb_build_object(
    'plan_sheets', count(*) filter (where event = 'screen_view' and sc = 'goals/plan'),
    'plan_people', count(distinct install_id) filter (where event = 'screen_view' and sc = 'goals/plan'),
    'plan_med', coalesce(percentile_cont(0.5) within group (order by secs) filter (where event = 'screen_view' and sc = 'goals/plan'), 0),
    'order_taps', count(*) filter (where event = 'tap' and tg = 'goals.order_month'),
    'plan_start', count(*) filter (where event = 'tap' and tg = 'goals.plan_start'),
    'plan_update', count(*) filter (where event = 'tap' and tg = 'goals.plan_update'),
    'history_months', count(*) filter (where event = 'tap' and tg = 'goals.history_month')) as j
  from e
),
snap as (
  select distinct on (install_id) install_id, props from e where event = 'daily_snapshot' order by install_id, ts desc
),
snap_j as (
  select jsonb_build_object('people', count(*),
                            'budget', count(*) filter (where props ->> 'budget' = 'true' or (props ->> 'budget') ~ '^[1-9]'),
                            'friends', count(*) filter (where coalesce((props ->> 'friends')::int, 0) > 0),
                            'max_friends', coalesce(max((props ->> 'friends')::int), 0)) as j
  from snap
),
friends_s as (
  select count(distinct s.session_id) as sessions,
         count(distinct s.session_id) filter (where a.k is not null) as acted,
         count(distinct s.session_id) filter (where a.k = 'friends:recordar') as remind,
         count(distinct s.session_id) filter (where a.k = 'friends:cobrar') as share,
         count(distinct s.session_id) filter (where a.k = 'friends:repartir') as split,
         count(distinct s.session_id) filter (where a.k = 'friends:invitar') as invite
  from (select distinct session_id from e where event = 'screen_view' and sc like 'friends/%') s
  left join el a on a.session_id = s.session_id
       and a.k in ('friends:recordar', 'friends:cobrar', 'friends:repartir', 'friends:invitar', 'friends:registrar', 'friends:revisar', 'friends:aceptar')
),
cobros_v as (
  select count(*) as visits, count(*) filter (where secs >= 2) as ge2, count(*) filter (where secs >= 10) as ge10
  from e where event = 'screen_view' and sc = 'friends/receivables'
),
add_f as (
  select jsonb_build_object(
    'plus', count(*) filter (where event = 'tap' and tg = 'tabbar.add'),
    'plus_people', count(distinct install_id) filter (where event = 'tap' and tg = 'tabbar.add'),
    'write', count(*) filter (where event = 'tap' and tg = 'tabbar.add.write'),
    'sheets', count(*) filter (where event = 'screen_view' and sc = 'add_movement'),
    'created_form', count(*) filter (where event = 'movement_created' and props ->> 'source' in ('form', 'form_locked')),
    'created_form_people', count(distinct install_id) filter (where event = 'movement_created' and props ->> 'source' in ('form', 'form_locked')),
    'created_voice', count(*) filter (where event = 'movement_created' and props ->> 'source' = 'voice'),
    'created_voice_people', count(distinct install_id) filter (where event = 'movement_created' and props ->> 'source' = 'voice'),
    'created_quick', count(*) filter (where event = 'movement_created' and props ->> 'source' = 'quick'),
    'created_siri', count(*) filter (where event = 'movement_created' and props ->> 'source' = 'siri'),
    'incomes', count(*) filter (where event = 'movement_created' and props ->> 'kind' = 'income'),
    'incomes_debt', count(*) filter (where event = 'movement_created' and props ->> 'kind' = 'income' and props ->> 'pays_debt' = 'true'),
    'dictations', count(*) filter (where event = 'screen_view' and sc = 'dictation'),
    'discarded', count(*) filter (where event = 'tap' and tg = 'add.discard'),
    'precise', count(*) filter (where event = 'movement_created' and props ? 'has_note')) as j
  from e
)
select jsonb_build_object(
  'from', p_from, 'to', p_to,
  'active', (select count(distinct install_id) from e),
  'new_sessions', (select count(*) filter (where nb) from sess),
  'all_sessions', (select count(*) from sess),
  'el', (select coalesce(jsonb_object_agg(k, jsonb_build_object('p', p, 't', t)), '{}'::jsonb) from els),
  'visits', (select coalesce(jsonb_object_agg(scr, jsonb_build_object('visits', visits, 'people', people, 'sessions', sessions,
                    'med', round(med::numeric, 1), 'b', jsonb_build_array(b1, b2, b3, b4), 'mins', mins)), '{}'::jsonb) from vis),
  'outcomes', (select coalesce(jsonb_object_agg(scr, jsonb_build_object('touched', touched, 'left', left_tab, 'only', only_looked)), '{}'::jsonb) from outc),
  'flows', jsonb_build_object(
    'period', (select jsonb_build_object('opened', opened, 'sheets', sheets, 'med', round(sheet_med::numeric, 1)) from f_period),
    'arrivals', (select coalesce(jsonb_object_agg(src, jsonb_build_object('n', arrivals, 'p', people, 'did', did, 'opened', opened, 'classified', classified)), '{}'::jsonb) from after5),
    'stats', (select jsonb_build_object('sheets', sheets, 'p', people, 'med', round(med::numeric, 1), 'followed', followed) from stat_next),
    'classify', (select coalesce(jsonb_object_agg(case when burst then 'burst' else 'single' end,
                   jsonb_build_object('taps', taps, 'p', people, 'done', done, 'classified_any', classified_any, 'classified', classified,
                                      'items', items, 'completed', completed, 'skipped', skipped, 'tagged', tagged)), '{}'::jsonb) from cls),
    'detail', (select jsonb_build_object('views', views, 'p', people, 'med', round(med::numeric, 1), 'acted', acted,
                                         'classified', classified, 'shared', shared, 'reminded', reminded) from det_in),
    'goals', (select j from goals_f),
    'friends', (select jsonb_build_object('sessions', sessions, 'acted', acted, 'remind', remind, 'share', share, 'split', split, 'invite', invite) from friends_s),
    'cobros', (select jsonb_build_object('visits', visits, 'ge2', ge2, 'ge10', ge10) from cobros_v),
    'add', (select j from add_f)),
  'cats', (select j from ct),
  'snapshot', (select j from snap_j)
);
$$;

revoke all on function public.analytics_screens_data(date, date) from public, anon, authenticated;

-- Lo que llama el panel: sólo administradores, a lo sumo 90 días.
create or replace function public.analytics_screens(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.analytics_is_admin() then
    raise exception 'sólo administradores' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 92 then
    raise exception 'rango inválido' using errcode = '22023';
  end if;
  return public.analytics_screens_data(p_from, p_to);
end;
$$;

revoke all on function public.analytics_screens(date, date) from public, anon;
grant execute on function public.analytics_screens(date, date) to authenticated;

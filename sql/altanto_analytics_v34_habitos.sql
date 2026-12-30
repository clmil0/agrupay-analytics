-- ============================================================
-- AlTanto · Deudas y hábito v34
-- ============================================================
-- Corre esto en el proyecto de analítica (`Agrupay_Analytics`), después de
-- v26 (rendimiento) y v30 (grupos). Idempotente. Sólo agrega vistas.
--
-- Lee los eventos que la app manda desde el build siguiente al 42 de iOS
-- (catálogo en `supabase/ANALYTICS.md` del repo de la app). Mientras no
-- lleguen, las vistas vienen vacías y el panel lo dice.
--
-- 1. `analytics_actions_daily`: por día y evento, qué se hizo (`a`), un
--    detalle (`b`) y el rango de días de una deuda (`span`), con:
--      n         eventos
--      installs  personas distintas ese día (no se suma entre días)
--      qty       la cantidad del evento: gastos clasificados, racha…
--      secs      segundos (Misión, Altantito)
--      hits      cuántos cumplieron: deuda cerrada, Misión terminada, mes
--                dentro del plan, racha viva
-- 2. `analytics_points_daily`: puntos por día y origen.
-- 3. `analytics_look_latest`: apariencia y ropero, la última foto de cada
--    instalación en 14 días.

create or replace view public.analytics_actions_daily
with (security_invoker = true) as
select day, event,
       case event
         when 'debt_action'              then props ->> 'action'
         when 'debt_prompt'              then props ->> 'action'
         when 'mission_ended'            then props ->> 'mode'
         when 'habit_snapshot'           then props ->> 'enabled'
         when 'goal_created'             then props ->> 'guide'
         when 'goal_setup_abandoned'     then props ->> 'step'
         when 'goal_month_closed'        then props ->> 'medal'
         when 'tito_place'               then props ->> 'place'
         when 'league_move'              then props ->> 'direction'
         when 'pro_purchase_result'      then props ->> 'result'
         when 'classification_corrected' then props ->> 'engine'
         when 'movement_unclassified'    then props ->> 'engine'
       end as a,
       case
         when event = 'debt_action' then props ->> 'side'
         when event in ('classification_corrected', 'movement_unclassified') then coalesce(props ->> 'backfill', 'false')
       end as b,
       case when event = 'debt_action' then coalesce(props ->> 'days', props ->> 'waited') end as span,
       count(*)                   as n,
       count(distinct install_id) as installs,
       sum(case event
             when 'debt_action'         then public.analytics_num(props, 'people')
             when 'mission_started'     then public.analytics_num(props, 'items')
             when 'mission_ended'       then public.analytics_num(props, 'classified')
             when 'habit_snapshot'      then public.analytics_num(props, 'streak')
             when 'streak_lost'         then public.analytics_num(props, 'length')
             when 'league_move'         then public.analytics_num(props, 'friends')
             when 'pro_purchase_result' then null
             else public.analytics_num(props, 'count')
           end)                   as qty,
       sum(case when event in ('mission_ended', 'tito_place') then public.analytics_num(props, 'seconds') end) as secs,
       count(*) filter (where case event
             when 'debt_action'       then props ->> 'closes' = 'true'
             when 'mission_ended'     then props ->> 'completed' = 'true'
             when 'goal_month_closed' then props ->> 'inside' = 'true'
             when 'habit_snapshot'    then public.analytics_num(props, 'streak') > 0
             else false
           end)                   as hits
from public.analytics_ev
where event in ('debt_action', 'debt_prompt', 'mission_started', 'mission_ended', 'habit_snapshot', 'streak_lost',
                'goal_created', 'goal_setup_abandoned', 'goal_month_closed', 'tito_place', 'league_move',
                'pro_purchase_result', 'directory_backfilled', 'classification_corrected', 'movement_unclassified')
group by 1, 2, 3, 4, 5;

create or replace view public.analytics_points_daily
with (security_invoker = true) as
select e.day, substr(k.key, 5) as source,
       sum(public.analytics_num(e.props, k.key)) as points,
       count(distinct e.install_id)              as installs
from public.analytics_ev e
cross join lateral jsonb_object_keys(e.props) as k(key)
where e.event = 'habit_snapshot' and k.key like 'pts\_%'
group by 1, 2;

create or replace view public.analytics_look_latest
with (security_invoker = true) as
with last as (
  select distinct on (install_id) install_id, props
  from public.analytics_ev
  where event = 'look_snapshot' and occurred_at > now() - interval '14 days'
  order by install_id, occurred_at desc
)
select k.key as attribute, last.props ->> k.key as value, count(*) as installs
from last
cross join lateral jsonb_object_keys(last.props) as k(key)
group by 1, 2;

revoke all on public.analytics_actions_daily, public.analytics_points_daily, public.analytics_look_latest from anon;
grant select on public.analytics_actions_daily, public.analytics_points_daily, public.analytics_look_latest
  to authenticated, service_role;

-- A la caché del panel (v26).
insert into public.analytics_cache_views (view, key_col, gran, mode, aud_free, chains, win_days, win_week) values
  ('analytics_actions_daily', 'day', 'day', 'inc',  false, false, 89,   false),
  ('analytics_points_daily',  'day', 'day', 'inc',  false, false, 89,   false),
  ('analytics_look_latest',   null,  null,  'full', false, false, null, false)
on conflict (view) do update set
  key_col = excluded.key_col, gran = excluded.gran, mode = excluded.mode, aud_free = excluded.aud_free,
  chains = excluded.chains, win_days = excluded.win_days, win_week = excluded.win_week;

select public.analytics_refresh(true);

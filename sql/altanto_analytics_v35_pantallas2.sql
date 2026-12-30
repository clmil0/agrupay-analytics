-- ============================================================
-- AlTanto · Pantallas v2 (diseño 3.9) v35
-- ============================================================
-- Corre esto en el proyecto de analítica (`Agrupay_Analytics`), después de
-- v26 y v30. Idempotente. Sólo agrega una función.
--
-- `analytics_screen_map(p_from, p_to, p_os)` cuenta cada toque de las versiones
-- con el diseño nuevo (iPhone 3.9 en adelante; Android 0.369 en adelante) y qué
-- se hizo después. La sección Pantallas v2 (js/pantallas2.js) lo pone sobre
-- capturas de la app. La v31 sigue igual, para el diseño anterior.
--
-- Cada fila de `keys` es una acción con su nombre: `tap:<target>`,
-- `feature:<función>`, `screen:<pantalla>`, `tab:<pestaña>`, `section:<sección>`,
-- `chart:<modo>`, `classified:<vía>`, `created:<origen>:<tipo>`,
-- `accepted:<pantalla>` (sugerencia) y `debt:<acción>`.
--   n     veces (la misma acción repetida en menos de 1 s cuenta una vez)
--   u     quiénes, como números sueltos sin significado fuera de esta respuesta:
--         así el panel junta varias acciones sin contar dos veces a nadie
--   next  las cinco cosas que más se hicieron después, en la misma sesión y
--         antes de 5 minutos
-- Nada queda guardado: lee los eventos en vivo, con la audiencia del panel.

create or replace function public.analytics_screen_map_data(p_from date, p_to date, p_os text)
returns jsonb
language sql
stable
set search_path = public
as $$
with ev as materialized (
  select e.install_id, e.session_id, e.event, e.props, e.occurred_at as ts, e.id
  from public.analytics_ev e
  where e.day between p_from and p_to
    and e.event in ('tap', 'feature_used', 'screen_view', 'tab_select', 'section_select', 'chart_mode',
                    'movement_classified', 'movement_created', 'suggestion_accepted', 'debt_action')
    -- El `case` garantiza que sólo se convierta a número una versión con números.
    and case
          when e.app_version !~ '^[0-9]+\.[0-9]+' then false
          when p_os = 'android' then coalesce(e.os, '') ilike 'android%' and split_part(e.app_version, '.', 1) = '0'
               and split_part(e.app_version, '.', 2)::int >= 369
          else coalesce(e.os, '') not ilike 'android%'
               and (split_part(e.app_version, '.', 1)::int, split_part(e.app_version, '.', 2)::int) >= (3, 9)
        end
),
k as materialized (
  select install_id, session_id, ts, id, event,
         least(coalesce(public.analytics_num(props, 'seconds'), 0), 300) as secs,
         case event
           when 'tap' then 'tap:' || (props ->> 'target') || case props ->> 'target'
                when 'summary.card'       then ':' || coalesce(props ->> 'section', '')
                when 'goals.lens'         then ':' || coalesce(props ->> 'lens', '')
                when 'social.debts_mode'  then ':' || coalesce(props ->> 'mode', '')
                else '' end
           when 'feature_used'        then 'feature:' || (props ->> 'feature')
           when 'screen_view'         then 'screen:' || (props ->> 'screen')
           when 'tab_select'          then 'tab:' || (props ->> 'tab')
           when 'section_select'      then 'section:' || (props ->> 'section')
           when 'chart_mode'          then 'chart:' || (props ->> 'mode')
           when 'movement_classified' then 'classified:' || (props ->> 'via')
           when 'movement_created'    then 'created:' || (props ->> 'source') || ':' || coalesce(props ->> 'kind', '')
           when 'suggestion_accepted' then 'accepted:' || coalesce(props ->> 'screen', '')
           when 'debt_action'         then 'debt:' || (props ->> 'action')
         end as key
  from ev
  where not (event = 'screen_view' and props ->> 'cont' = 'true')
),
d as materialized (
  select *, dense_rank() over (order by install_id) as who
  from (select *, lag(ts) over (partition by session_id, key order by ts, id) as same_before from k where key is not null) x
  where same_before is null or ts - same_before >= interval '1 second'
),
-- Lo que hizo la persona, sin lo que la app cuenta al cerrar una pantalla ni los cambios de sección automáticos.
act as (
  select session_id, key, ts,
         lead(key) over w as nk, lead(ts) over w as nt
  from d
  where event not in ('screen_view', 'section_select')
    -- De las funciones, sólo las que son un gesto: las demás salen solas al abrir una hoja.
    and (event <> 'feature_used' or key in ('feature:hide_amounts', 'feature:mic_hold', 'feature:payment_reminder', 'feature:invite'))
  window w as (partition by session_id order by ts, id)
),
nx as (
  select key, nk, count(*) as n, row_number() over (partition by key order by count(*) desc, nk) as r
  from act where nk is not null and nt - ts < interval '5 minutes' group by key, nk
),
ks as (
  select key, count(*) as n, jsonb_agg(distinct who) as u from d group by key
)
select jsonb_build_object(
  'from', p_from, 'to', p_to, 'os', p_os,
  'active',   (select count(distinct who) from d),
  'sessions', (select count(distinct session_id) from d),
  'keys', coalesce((select jsonb_object_agg(ks.key, jsonb_build_object('n', ks.n, 'u', ks.u, 'next',
            coalesce((select jsonb_agg(jsonb_build_array(nx.nk, nx.n) order by nx.r) from nx where nx.key = ks.key and nx.r <= 5), '[]'::jsonb)))
          from ks), '{}'::jsonb),
  'views', coalesce((select jsonb_object_agg(v.key, v.o) from (
            select substr(key, 8) as key, jsonb_build_object('n', count(*), 'p', count(distinct who),
                   'med', round((percentile_cont(0.5) within group (order by secs))::numeric, 1)) as o
            from d where event = 'screen_view' group by 1) v), '{}'::jsonb))
$$;

-- Lo que llama el panel: sólo administradores, a lo sumo 90 días.
create or replace function public.analytics_screen_map(p_from date, p_to date, p_os text default 'ios')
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
  return public.analytics_screen_map_data(p_from, p_to, p_os);
end;
$$;

revoke all on function public.analytics_screen_map_data(date, date, text) from public, anon, authenticated;
revoke all on function public.analytics_screen_map(date, date, text) from public, anon;
grant execute on function public.analytics_screen_map(date, date, text) to authenticated;

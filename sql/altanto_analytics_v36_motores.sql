-- ============================================================
-- AlTanto · Todos los motores en «Clasificado automático» v36
-- ============================================================
-- Corre esto en el proyecto de analítica (`Agrupay_Analytics`), después de v26
-- y de v34. Idempotente.
--
-- Dos vistas de v16 sólo contaban la regla y la palabra clave. Desde que la app
-- clasifica con el directorio de comercios y por contexto, el panel dejaba fuera
-- la mayor parte de lo automático (del 30 nov al 30 dic de 2026: 1 019 de 1 371
-- correos clasificados). Se suman esos dos motores.
--
-- `analytics_auto_vs_manual_daily` gana dos columnas al final (`auto_directory`,
-- `auto_context`). En `analytics_auto_accuracy_30d`, lo corregido no cuenta lo que
-- se clasificó hacia atrás, porque tampoco está en lo clasificado.

create or replace view public.analytics_auto_vs_manual_daily
with (security_invoker = true) as
with auto as (
  select day,
         count(*) filter (where event = 'email_parse' and props ->> 'auto' = 'rule')    as auto_rule,
         count(*) filter (where event = 'email_parse' and props ->> 'auto' = 'keyword') as auto_keyword,
         count(*) filter (where event = 'email_parse' and props ->> 'auto' = 'directory') as auto_directory,
         count(*) filter (where event = 'email_parse' and props ->> 'auto' = 'context')   as auto_context,
         count(*) filter (where event = 'movement_created' and props ->> 'category_source' = 'voice')     as auto_voice,
         count(*) filter (where event = 'movement_created' and props ->> 'category_source' = 'recurring') as auto_recurring,
         count(*) filter (where event = 'email_parse' and props ->> 'auto' = 'none')    as to_pending,
         count(*) filter (where event = 'movement_created' and props ->> 'category_source' in ('user', 'prefilled')) as manual_entry
  from public.analytics_ev
  where (event = 'email_parse' and props ->> 'result' = 'inserted' and props ->> 'kind' = 'expense')
     or event = 'movement_created'
  group by day
), manual as (
  select day, sum(public.analytics_num(props, 'from_pending')) as manual
  from public.analytics_ev
  where event = 'movement_classified'
  group by day
)
select coalesce(a.day, m.day) as day,
       coalesce(a.auto_rule, 0)      as auto_rule,
       coalesce(a.auto_keyword, 0)   as auto_keyword,
       coalesce(a.auto_voice, 0)     as auto_voice,
       coalesce(a.auto_recurring, 0) as auto_recurring,
       coalesce(a.to_pending, 0)     as to_pending,
       coalesce(a.manual_entry, 0)   as manual_entry,
       coalesce(m.manual, 0)         as manual_from_pending,
       round(100 * x.auto / nullif(x.auto + coalesce(m.manual, 0), 0), 1) as pct_auto,
       coalesce(a.auto_directory, 0) as auto_directory,
       coalesce(a.auto_context, 0)   as auto_context
from auto a
full join manual m on m.day = a.day
cross join lateral (select coalesce(a.auto_rule + a.auto_keyword + a.auto_directory + a.auto_context
                                    + a.auto_voice + a.auto_recurring, 0)::numeric as auto) x;

create or replace view public.analytics_auto_accuracy_30d
with (security_invoker = true) as
with auto as (
  select case when event = 'email_parse' then props ->> 'auto'
              else props ->> 'category_source' end as engine,
         count(*) as classified
  from public.analytics_ev
  where occurred_at > now() - interval '30 days'
    and ((event = 'email_parse' and props ->> 'result' = 'inserted'
          and props ->> 'auto' in ('rule', 'keyword', 'directory', 'context'))
      or (event = 'movement_created' and props ->> 'category_source' in ('voice', 'recurring')))
  group by 1
), corrected as (
  select props ->> 'engine' as engine, sum(public.analytics_num(props, 'count')) as corrected
  from public.analytics_ev
  where event = 'classification_corrected' and coalesce(props ->> 'backfill', 'false') <> 'true' and occurred_at > now() - interval '30 days'
  group by 1
)
select a.engine,
       a.classified,
       coalesce(c.corrected, 0) as corrected,
       round(100 * (1 - coalesce(c.corrected, 0) / nullif(a.classified, 0)), 1) as pct_accuracy
from auto a
left join corrected c on c.engine = a.engine;

-- Rehace la caché del panel con las vistas nuevas.
select public.analytics_refresh(true);

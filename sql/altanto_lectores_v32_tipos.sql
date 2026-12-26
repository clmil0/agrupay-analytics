-- ============================================================
-- AlTanto · Lecturas por tipo de operación v32
-- ============================================================
-- Corre esto en el proyecto de analítica (`Agrupay_Analytics`), después de
-- v26 (rendimiento), altanto_lectores_v26 y v30. Idempotente.
--
-- Hasta ahora cada lectura de correo (`email_parse`) trae el banco, gasto o
-- ingreso, devolución y comercio, pero NO qué tipo de correo era (consumo
-- con débito, Plin enviado, retiro…). Esto deja todo listo para cuando la app
-- mande `props.movement_type`; mientras no lo mande, nada cambia y las
-- vistas nuevas vienen vacías.
--
-- Lo que la app debe mandar en `email_parse` (además de lo que ya manda):
--   props.movement_type  id de `reader_movement_types`:
--     debito · credito · dolares · yape_enviado · yape_recibido ·
--     transf_soles · transf_dolares · retiro_cajero · retiro_sin_tarjeta ·
--     servicios · debito_auto · qr · devolucion
--   También cuando result = 'amount_missing' o 'duplicate': así «sin monto»
--   se ve por tipo y se sabe QUÉ correo del banco cambió.
--
-- Qué añade
-- 1. `analytics_parser_types_daily`: lecturas por día × banco × tipo ×
--    resultado (con la audiencia del panel). Entra a la caché de v26 y el
--    panel la dibuja en Motor de correo › «Lecturas por tipo de operación».
--    Las lecturas sin tipo salen con movement_type null (para ver cuánto de
--    lo leído ya trae el dato).
-- 2. `reader_type_activity` con dos columnas más (emails_30d, installs).
-- 3. `reader_detect()` con dos revisiones más:
--    (a2) «Cambió el formato» por banco × tipo (≥ 5 % sin monto en 3 días,
--         con al menos 10 correos), con el tipo ya puesto en el caso.
--    (e)  Tipos que la app manda y no están en la matriz (id mal escrito o
--         tipo nuevo): caso en «Por revisar».

-- ── 1. Vista diaria por tipo ─────────────────────────────────
create or replace view public.analytics_parser_types_daily
with (security_invoker = true) as
select day,
       props ->> 'bank'                           as bank,
       nullif(props ->> 'movement_type', '')      as movement_type,
       props ->> 'kind'                           as kind,
       props ->> 'result'                         as result,
       count(*)                                   as emails,
       count(distinct install_id)                 as installs
from public.analytics_ev
where event = 'email_parse'
group by 1, 2, 3, 4, 5;

revoke all on public.analytics_parser_types_daily from anon;
grant select on public.analytics_parser_types_daily to authenticated, service_role;

-- A la caché del panel (por día, incremental, 90 días).
insert into public.analytics_cache_views (view, key_col, gran, mode, aud_free, chains, win_days, win_week)
values ('analytics_parser_types_daily', 'day', 'day', 'inc', false, false, 89, false)
on conflict (view) do update set
  key_col = excluded.key_col, gran = excluded.gran, mode = excluded.mode, aud_free = excluded.aud_free,
  chains = excluded.chains, win_days = excluded.win_days, win_week = excluded.win_week;

-- ── 2. Actividad por banco × tipo (Lectores) ─────────────────
create or replace view public.reader_type_activity
with (security_invoker = true) as
select lower(e.props ->> 'bank')                                       as bank_key,
       e.props ->> 'movement_type'                                     as type_id,
       count(*) filter (where e.props ->> 'result' = 'inserted')       as inserted_30d,
       count(*) filter (where e.props ->> 'result' = 'amount_missing') as missing_30d,
       (max(e.occurred_at) filter (where e.props ->> 'result' = 'inserted') at time zone 'America/Lima')::date as last_day,
       count(*)                                                        as emails_30d,
       count(distinct e.install_id) filter (where e.props ->> 'result' = 'inserted') as installs
from public.analytics_events e
where e.event = 'email_parse'
  and e.channel in ('testflight', 'appstore')
  and e.occurred_at >= now() - interval '30 days'
  and nullif(e.props ->> 'bank', '') is not null
  and nullif(e.props ->> 'movement_type', '') is not null
group by 1, 2;

revoke all on public.reader_type_activity from anon;
grant select on public.reader_type_activity to authenticated, service_role;

-- ── 3. Detección automática, ahora también por tipo ──────────
create or replace function public.reader_detect()
returns int language plpgsql security definer
set search_path = public as $$
declare
  today date := (now() at time zone 'America/Lima')::date;
  n int := 0;
  k int;
begin
  -- Desde el panel sólo la puede llamar un administrador; pg_cron corre sin JWT.
  if auth.role() is not null and auth.role() <> 'service_role'
     and not public.analytics_is_admin() then
    raise exception 'sólo administradores';
  end if;
  perform set_config('reader.actor', 'automático', true);

  -- (a) Formato cambiado: «sin monto» ≥ 5 % en los últimos 3 días, con al menos 10 correos.
  insert into public.reader_inbox as i
    (fingerprint, source, kind, bank_id, reason, emails, installs, first_seen, last_seen, subject)
  select 'health:' || h.bank_id || ':' || to_char(today, 'IYYY-IW'),
         'health', 'format_change', h.bank_id, 'amount_missing', h.miss, h.inst, today, today,
         round(100.0 * h.miss / h.tot, 1) || ' % de sus correos sin monto en 3 días'
  from (
    select b.id as bank_id,
           count(*) filter (where e.props ->> 'result' = 'amount_missing') as miss,
           count(*) as tot,
           count(distinct e.install_id) filter (where e.props ->> 'result' = 'amount_missing') as inst
    from public.analytics_events e
    join public.reader_banks b on lower(b.name) = lower(e.props ->> 'bank') or b.id = lower(e.props ->> 'bank')
    where e.event = 'email_parse'
      and e.channel in ('testflight', 'appstore')
      and e.occurred_at >= now() - interval '3 days'
    group by b.id
  ) h
  where h.tot >= 10 and h.miss::numeric / h.tot >= 0.05
  on conflict (fingerprint) do update
    set emails = excluded.emails, installs = excluded.installs, last_seen = excluded.last_seen,
        subject = excluded.subject, updated_at = now(),
        status = case when i.status = 'resolved' then 'new' else i.status end;
  get diagnostics k = row_count; n := n + k;

  -- (a2) Lo mismo por banco × tipo de operación (v32), cuando la app manda
  -- props.movement_type: dice QUÉ correo del banco cambió, no sólo qué banco.
  insert into public.reader_inbox as i
    (fingerprint, source, kind, bank_id, type_id, reason, emails, installs, first_seen, last_seen, subject)
  select 'health:' || h.bank_id || ':' || h.type_id || ':' || to_char(today, 'IYYY-IW'),
         'health', 'format_change', h.bank_id, h.type_id, 'amount_missing', h.miss, h.inst, today, today,
         round(100.0 * h.miss / h.tot, 1) || ' % de sus correos de este tipo sin monto en 3 días'
  from (
    select b.id as bank_id, t.id as type_id,
           count(*) filter (where e.props ->> 'result' = 'amount_missing') as miss,
           count(*) as tot,
           count(distinct e.install_id) filter (where e.props ->> 'result' = 'amount_missing') as inst
    from public.analytics_events e
    join public.reader_banks b on lower(b.name) = lower(e.props ->> 'bank') or b.id = lower(e.props ->> 'bank')
    join public.reader_movement_types t on t.id = e.props ->> 'movement_type'
    where e.event = 'email_parse'
      and e.channel in ('testflight', 'appstore')
      and e.occurred_at >= now() - interval '3 days'
    group by b.id, t.id
  ) h
  where h.tot >= 10 and h.miss::numeric / h.tot >= 0.05
  on conflict (fingerprint) do update
    set emails = excluded.emails, installs = excluded.installs, last_seen = excluded.last_seen,
        subject = excluded.subject, updated_at = now(),
        status = case when i.status = 'resolved' then 'new' else i.status end;
  get diagnostics k = row_count; n := n + k;

  -- (b) Plantillas que ningún lector entendió (eventos `parser_miss`, últimos 30 días).
  insert into public.reader_inbox as i
    (fingerprint, source, kind, bank_id, sender_domain, subject, reason, emails, installs, first_seen, last_seen)
  select 'miss:' || m.fp, 'parser_miss',
         case when b.id is null then 'new_bank' else 'template' end,
         b.id, m.domain, m.subject, m.reason, m.emails, m.inst, m.first_seen, m.last_seen
  from (
    select e.props ->> 'fingerprint'                         as fp,
           lower(max(e.props ->> 'sender_domain'))           as domain,
           left(max(e.props ->> 'subject'), 200)             as subject,
           max(e.props ->> 'reason')                         as reason,
           max(e.props ->> 'bank')                           as bank_guess,
           count(*)                                          as emails,
           count(distinct e.install_id)                      as inst,
           min((e.occurred_at at time zone 'America/Lima')::date) as first_seen,
           max((e.occurred_at at time zone 'America/Lima')::date) as last_seen
    from public.analytics_events e
    where e.event = 'parser_miss'
      and nullif(e.props ->> 'fingerprint', '') is not null
      and e.channel in ('testflight', 'appstore')
      and e.occurred_at >= now() - interval '30 days'
    group by e.props ->> 'fingerprint'
  ) m
  left join lateral (
    select rb.id from public.reader_banks rb
    where m.domain = any (rb.email_domains)
       or exists (select 1 from unnest(rb.email_domains) d where m.domain like '%.' || d)
       or lower(rb.name) = lower(m.bank_guess)
    order by rb.sort limit 1
  ) b on true
  on conflict (fingerprint) do update
    set emails = excluded.emails, installs = excluded.installs, last_seen = excluded.last_seen,
        bank_id = coalesce(i.bank_id, excluded.bank_id), updated_at = now(),
        -- Si vuelve a aparecer algo ya resuelto, el lector se volvió a romper.
        status = case when i.status = 'resolved' and excluded.last_seen > i.updated_at::date
                      then 'new' else i.status end;
  get diagnostics k = row_count; n := n + k;

  -- (c) Bancos que la app ya lee pero no están en la matriz: se agregan solos
  -- (su columna empieza «sin probar») y queda un aviso en la bandeja.
  with seen as (
    select a.bank_key, a.bank, a.inserted, a.installs, a.first_day, a.last_day
    from public.reader_bank_activity a
    where a.inserted > 0
      and not exists (select 1 from public.reader_banks b
                      where b.id = a.bank_key or lower(b.name) = a.bank_key
                         or b.id = regexp_replace(a.bank_key, '[^a-z0-9]+', '_', 'g'))
  ), added as (
    insert into public.reader_banks (id, name, sort)
    select left(trim(both '_' from regexp_replace(s.bank_key, '[^a-z0-9]+', '_', 'g')), 30), s.bank,
           (select coalesce(max(sort), 0) + 10 from public.reader_banks)
    from seen s
    on conflict (id) do nothing
    returning id
  )
  insert into public.reader_inbox (fingerprint, source, kind, bank_id, subject, emails, installs, first_seen, last_seen, notes)
  select 'auto-bank:' || a.id, 'activity', 'new_bank', a.id,
         'La app ya lee correos de este banco y no estaba en la matriz', s.inserted, s.installs,
         coalesce(s.first_day, today), coalesce(s.last_day, today),
         'Columna agregada sola. Revisa qué tipos de movimiento lee y marca sus celdas.'
  from added a
  join seen s on left(trim(both '_' from regexp_replace(s.bank_key, '[^a-z0-9]+', '_', 'g')), 30) = a.id
  on conflict (fingerprint) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- (d) Celdas «sin probar» de las que la app ya leyó correos en 30 días:
  -- pasan solas a «se lee». Nunca cambia una celda que alguien marcó a mano.
  insert into public.reader_coverage as c (bank_id, type_id, status, since)
  select b.id, t.id, 'ok', ta.last_day
  from public.reader_type_activity ta
  join public.reader_banks b on b.id = ta.bank_key or lower(b.name) = ta.bank_key
  join public.reader_movement_types t on t.id = ta.type_id
  where ta.inserted_30d > 0
  on conflict (bank_id, type_id) do update
    set status = 'ok', since = excluded.since
    where c.status = 'untested';
  get diagnostics k = row_count; n := n + k;

  -- (e) La app manda un movement_type que no existe en la matriz (v32): o
  -- falta agregar el tipo (con ese mismo id) o la app manda un id mal escrito.
  insert into public.reader_inbox as i
    (fingerprint, source, kind, reason, subject, emails, installs, first_seen, last_seen, notes)
  select 'type:' || u.type_id, 'activity', 'template', 'unknown_type',
         left('La app manda el tipo «' || u.type_id || '», que no está en la matriz', 200),
         u.emails, u.inst, u.first_seen, u.last_seen,
         'Agrégalo en la Matriz (+ Tipo de movimiento) con este mismo id, o pide corregir el id en la app. Bancos: ' || u.banks
  from (
    select e.props ->> 'movement_type'                         as type_id,
           count(*)                                            as emails,
           count(distinct e.install_id)                        as inst,
           left(string_agg(distinct e.props ->> 'bank', ', '), 300) as banks,
           min((e.occurred_at at time zone 'America/Lima')::date) as first_seen,
           max((e.occurred_at at time zone 'America/Lima')::date) as last_seen
    from public.analytics_events e
    where e.event = 'email_parse'
      and e.channel in ('testflight', 'appstore')
      and e.occurred_at >= now() - interval '30 days'
      and nullif(e.props ->> 'movement_type', '') is not null
      and not exists (select 1 from public.reader_movement_types t where t.id = e.props ->> 'movement_type')
    group by e.props ->> 'movement_type'
  ) u
  on conflict (fingerprint) do update
    set emails = excluded.emails, installs = excluded.installs, last_seen = excluded.last_seen,
        notes = excluded.notes, updated_at = now(),
        status = case when i.status = 'resolved' then 'new' else i.status end;
  get diagnostics k = row_count; n := n + k;

  return n;
end $$;

revoke all on function public.reader_detect() from public, anon;
grant execute on function public.reader_detect() to authenticated, service_role;

-- ── Llenar la caché con la vista nueva ───────────────────────
-- (Rehace la caché desde los eventos que existen; tarda unos segundos.)
select public.analytics_refresh(true);

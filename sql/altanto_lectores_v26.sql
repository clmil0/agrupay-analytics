-- ============================================================
-- AlTanto · Cobertura de lectores v26 (página /lectores/)
-- ============================================================
-- Corre esto en el proyecto de analítica (`Agrupay_Analytics`), después
-- de v22. Idempotente: se puede volver a correr entero. Sólo CREA cosas
-- nuevas con el prefijo `reader_`: no cambia ninguna vista del panel.
--
-- Qué añade
-- 1. `reader_banks` y `reader_movement_types`: las columnas y filas de la
--    matriz. `email_domains` de cada banco sirve para reconocer de quién
--    es un correo que ningún lector entendió.
-- 2. `reader_coverage`: una celda por banco × tipo de movimiento con su
--    estado (ok · pending · no_email · untested), nota corta, detalle
--    (sale como nota al pie numerada), fecha y versión de la app.
-- 3. `reader_coverage_log`: historial de cada cambio de celda (lo llena
--    un trigger, nadie lo escribe a mano).
-- 4. `reader_inbox`: la bandeja «Por revisar»: plantillas y bancos no
--    contemplados. Entran a mano o solas con `reader_detect()`.
-- 5. `reader_bank_activity` / `reader_type_activity`: qué bancos (y, si la
--    app manda props.movement_type, qué tipos) lee la app de verdad, según
--    sus eventos `email_parse`.
-- 6. `reader_detect()`: revisa los eventos de la app y deja en la bandeja
--    (a) los bancos cuyo «sin monto» pasó del 5 % en los últimos 3 días
--    (cambió el formato del correo) y (b) los eventos `parser_miss`
--    (correo con pinta de banco que ningún lector entendió), agrupados por
--    huella de plantilla; además (c) agrega a la matriz los bancos que la
--    app ya lee y faltaban y (d) pasa a «se lee» las celdas «sin probar»
--    con lecturas reales. Al final hay un bloque para correrla sola cada día.
--
-- Lo que la app debería mandar en `parser_miss` (sólo la huella, nunca el
-- cuerpo, montos, tarjetas ni nombres):
--   props.sender_domain  'bcp.com.pe'
--   props.subject        asunto con números → #, montos → $ («Consumo de $ en #»)
--   props.fingerprint    hash de la estructura del correo (agrupa la plantilla)
--   props.reason         'no_parser' | 'amount_missing' | 'date_missing'
--   props.bank           banco que adivinó la app, si alguno

-- ── 1. Bancos y tipos de movimiento ──────────────────────────
create table if not exists public.reader_banks (
  id            text primary key check (id ~ '^[a-z0-9_]{1,30}$'),
  name          text not null check (char_length(name) between 1 and 40),
  sort          int  not null default 100,
  active        boolean not null default true,
  email_domains text[] not null default '{}',
  notes         text,
  created_at    timestamptz not null default now()
);

create table if not exists public.reader_movement_types (
  id          text primary key check (id ~ '^[a-z0-9_]{1,40}$'),
  label       text not null check (char_length(label) between 1 and 60),
  sort        int  not null default 100,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ── 2. Celdas de la matriz ───────────────────────────────────
create table if not exists public.reader_coverage (
  bank_id     text not null references public.reader_banks(id) on delete cascade,
  type_id     text not null references public.reader_movement_types(id) on delete cascade,
  status      text not null default 'untested'
              check (status in ('ok', 'pending', 'no_email', 'untested')),
  note        text check (char_length(note) <= 60),     -- «(Plin, sólo soles)»
  detail      text check (char_length(detail) <= 600),  -- nota al pie numerada
  since       date,                                     -- desde cuándo está así (el 15/11 de un pendiente)
  app_version text,                                     -- versión que lo arregló o lo detectó
  updated_by  text default (auth.jwt() ->> 'email'),
  updated_at  timestamptz not null default now(),
  primary key (bank_id, type_id)
);

-- ── 3. Historial ─────────────────────────────────────────────
create table if not exists public.reader_coverage_log (
  id          bigint generated always as identity primary key,
  bank_id     text not null,
  type_id     text not null,
  old_status  text,
  new_status  text not null,
  note        text,
  detail      text,
  app_version text,
  changed_by  text,
  changed_at  timestamptz not null default now()
);

create or replace function public.reader_coverage_touch()
returns trigger language plpgsql
set search_path = public as $$
begin
  new.updated_at := now();
  -- reader_detect() y la carga inicial firman con `reader.actor`; el panel, con el correo.
  new.updated_by := coalesce(nullif(current_setting('reader.actor', true), ''),
                             auth.jwt() ->> 'email', new.updated_by);
  if tg_op = 'INSERT'
     or new.status is distinct from old.status
     or new.note is distinct from old.note
     or new.detail is distinct from old.detail
     or new.app_version is distinct from old.app_version then
    insert into public.reader_coverage_log
      (bank_id, type_id, old_status, new_status, note, detail, app_version, changed_by)
    values (new.bank_id, new.type_id, case when tg_op = 'UPDATE' then old.status end,
            new.status, new.note, new.detail, new.app_version, new.updated_by);
  end if;
  return new;
end $$;

drop trigger if exists reader_coverage_touch on public.reader_coverage;
create trigger reader_coverage_touch before insert or update on public.reader_coverage
  for each row execute function public.reader_coverage_touch();

-- ── 4. Bandeja «Por revisar» ─────────────────────────────────
create table if not exists public.reader_inbox (
  id             uuid primary key default gen_random_uuid(),
  fingerprint    text unique,                 -- null en las que se anotan a mano
  source         text not null default 'manual'
                 check (source in ('manual', 'parser_miss', 'health', 'activity')),
  kind           text not null default 'template'
                 check (kind in ('template', 'new_bank', 'format_change')),
  bank_id        text references public.reader_banks(id) on delete set null,
  sender_domain  text,
  subject        text check (char_length(subject) <= 200),
  reason         text,
  emails         int not null default 0,
  installs       int not null default 0,
  first_seen     date not null default (now() at time zone 'America/Lima')::date,
  last_seen      date not null default (now() at time zone 'America/Lima')::date,
  status         text not null default 'new'
                 check (status in ('new', 'assigned', 'ignored', 'resolved')),
  type_id        text references public.reader_movement_types(id) on delete set null,
  notes          text check (char_length(notes) <= 600),
  created_by     text default (auth.jwt() ->> 'email'),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ── Permisos: sólo administradores ───────────────────────────
do $$
declare t text;
begin
  foreach t in array array['reader_banks', 'reader_movement_types', 'reader_coverage',
                           'reader_coverage_log', 'reader_inbox'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin_all', t);
    execute format('create policy %I on public.%I for all to authenticated
                    using ((select public.analytics_is_admin()))
                    with check ((select public.analytics_is_admin()))', t || '_admin_all', t);
  end loop;
end $$;
-- El historial no se edita a mano.
revoke insert, update, delete on public.reader_coverage_log from authenticated;

-- ── 5. Qué lee la app, según sus propios eventos ─────────────
-- Por banco: sale de `email_parse` (props.bank y props.result), que la app
-- ya manda. Funciona desde hoy, sin cambiar la app.
create or replace view public.reader_bank_activity
with (security_invoker = true) as
select lower(e.props ->> 'bank')                                                   as bank_key,
       max(e.props ->> 'bank')                                                     as bank,
       count(*) filter (where e.props ->> 'result' = 'inserted')                   as inserted,
       count(*) filter (where e.props ->> 'result' = 'inserted'
                          and e.occurred_at >= now() - interval '30 days')         as inserted_30d,
       count(*) filter (where e.props ->> 'result' = 'amount_missing'
                          and e.occurred_at >= now() - interval '30 days')         as missing_30d,
       count(*) filter (where e.occurred_at >= now() - interval '30 days')         as emails_30d,
       count(*) filter (where e.props ->> 'kind' = 'expense' and e.props ->> 'result' = 'inserted') as expenses,
       count(*) filter (where e.props ->> 'kind' = 'income'  and e.props ->> 'result' = 'inserted') as incomes,
       count(distinct e.install_id) filter (where e.props ->> 'result' = 'inserted') as installs,
       (min(e.occurred_at) filter (where e.props ->> 'result' = 'inserted') at time zone 'America/Lima')::date as first_day,
       (max(e.occurred_at) filter (where e.props ->> 'result' = 'inserted') at time zone 'America/Lima')::date as last_day
from public.analytics_events e
where e.event = 'email_parse'
  and e.channel in ('testflight', 'appstore')
  and e.occurred_at >= now() - interval '90 days'
  and nullif(e.props ->> 'bank', '') is not null
group by lower(e.props ->> 'bank');

-- Por banco × tipo: necesita que la app mande props.movement_type en
-- `email_parse` con el id de `reader_movement_types` ('debito', 'credito',
-- 'yape_enviado'…). Mientras no lo mande, viene vacía y no pasa nada.
create or replace view public.reader_type_activity
with (security_invoker = true) as
select lower(e.props ->> 'bank')                                       as bank_key,
       e.props ->> 'movement_type'                                     as type_id,
       count(*) filter (where e.props ->> 'result' = 'inserted')       as inserted_30d,
       count(*) filter (where e.props ->> 'result' = 'amount_missing') as missing_30d,
       (max(e.occurred_at) filter (where e.props ->> 'result' = 'inserted') at time zone 'America/Lima')::date as last_day
from public.analytics_events e
where e.event = 'email_parse'
  and e.channel in ('testflight', 'appstore')
  and e.occurred_at >= now() - interval '30 days'
  and nullif(e.props ->> 'bank', '') is not null
  and nullif(e.props ->> 'movement_type', '') is not null
group by 1, 2;

revoke all on public.reader_bank_activity, public.reader_type_activity from anon;
grant select on public.reader_bank_activity, public.reader_type_activity to authenticated, service_role;

-- ── 6. Detección automática ──────────────────────────────────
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

  return n;
end $$;

revoke all on function public.reader_detect() from public, anon;
grant execute on function public.reader_detect() to authenticated, service_role;

-- ── Datos iniciales (sólo si la matriz está vacía) ───────────
insert into public.reader_banks (id, name, sort, email_domains) values
  ('bcp', 'BCP', 10, '{viabcp.com,bcp.com.pe}'),
  ('bbva', 'BBVA', 20, '{bbva.pe,bbva.com}'),
  ('interbank', 'Interbank', 30, '{interbank.pe,netinterbank.com.pe}'),
  ('scotiabank', 'Scotiabank', 40, '{scotiabank.com.pe}')
on conflict (id) do nothing;

insert into public.reader_movement_types (id, label, sort) values
  ('debito', 'Consumo con tarjeta de débito', 10),
  ('credito', 'Consumo con tarjeta de crédito', 20),
  ('dolares', 'Consumo en dólares', 30),
  ('yape_enviado', 'Yape / Plin enviado', 40),
  ('yape_recibido', 'Yape / Plin recibido (ingreso)', 50),
  ('transf_soles', 'Transferencia en soles', 60),
  ('transf_dolares', 'Transferencia en dólares', 70),
  ('retiro_cajero', 'Retiro de efectivo en cajero', 80),
  ('retiro_sin_tarjeta', 'Retiro sin tarjeta', 90),
  ('servicios', 'Pago de servicios', 100),
  ('debito_auto', 'Débito automático', 110),
  ('qr', 'Pago con QR', 120),
  ('devolucion', 'Devolución o anulación', 130)
on conflict (id) do nothing;

-- La tabla con la que venía trabajando el equipo (noviembre). Sólo llena
-- celdas que todavía no existen: no pisa nada que ya se haya editado.
select set_config('reader.actor', 'tabla inicial', false);
insert into public.reader_coverage (bank_id, type_id, status, note, detail, since)
select v.bank_id, v.type_id, v.status, v.note, v.detail, v.since::date
from (values
  ('bcp','debito','ok',null,null,null), ('bcp','credito','ok',null,null,null), ('bcp','dolares','ok',null,null,null),
  ('bcp','yape_enviado','ok','Plin, cuenta como Yape',null,null), ('bcp','yape_recibido','ok','Yape',null,null),
  ('bcp','transf_soles','ok','a otros bancos',null,null), ('bcp','transf_dolares','ok',null,'Nota «*» de la tabla original: completar.',null),
  ('bcp','retiro_cajero','ok',null,null,null), ('bcp','retiro_sin_tarjeta','ok',null,null,null), ('bcp','servicios','ok',null,null,null),
  ('bcp','debito_auto','pending',null,'Nota (1) de la tabla original.','2026-11-15'), ('bcp','qr','ok',null,null,null), ('bcp','devolucion','ok',null,null,null),
  ('bbva','debito','ok',null,null,null), ('bbva','credito','ok',null,null,null), ('bbva','dolares','ok','se transforma a soles',null,null),
  ('bbva','yape_enviado','ok','Plin',null,null), ('bbva','yape_recibido','no_email',null,null,null), ('bbva','transf_soles','ok','a terceros BBVA',null,null),
  ('bbva','transf_dolares','ok',null,null,null), ('bbva','retiro_cajero','ok',null,null,null), ('bbva','retiro_sin_tarjeta','ok',null,null,null),
  ('bbva','servicios','ok','soles y dólares',null,null), ('bbva','debito_auto','ok',null,null,null), ('bbva','qr','ok',null,null,null), ('bbva','devolucion','ok',null,null,null),
  ('interbank','debito','ok',null,null,null), ('interbank','credito','ok',null,null,null), ('interbank','dolares','ok','se transforma a soles',null,null),
  ('interbank','yape_enviado','ok',null,null,null), ('interbank','yape_recibido','no_email',null,null,null), ('interbank','transf_soles','ok',null,null,null),
  ('interbank','transf_dolares','ok',null,null,null), ('interbank','retiro_cajero','no_email',null,null,null), ('interbank','retiro_sin_tarjeta','ok',null,null,null),
  ('interbank','servicios','ok',null,null,null), ('interbank','debito_auto','ok',null,null,null), ('interbank','qr','ok',null,null,null), ('interbank','devolucion','no_email',null,null,null),
  ('scotiabank','debito','no_email',null,null,null), ('scotiabank','credito','ok',null,'Nota «**» de la tabla original: completar.',null), ('scotiabank','dolares','ok',null,null,null),
  ('scotiabank','yape_enviado','ok','Plin, sólo soles',null,null), ('scotiabank','yape_recibido','ok',null,null,null), ('scotiabank','transf_soles','ok',null,null,null),
  ('scotiabank','transf_dolares','no_email',null,null,null), ('scotiabank','retiro_cajero','no_email',null,null,null), ('scotiabank','retiro_sin_tarjeta','no_email',null,null,null),
  ('scotiabank','debito_auto','pending',null,'Nota (2) de la tabla original.','2026-11-15'), ('scotiabank','qr','ok',null,null,null), ('scotiabank','devolucion','no_email',null,null,null)
) as v(bank_id, type_id, status, note, detail, since)
on conflict (bank_id, type_id) do nothing;
select set_config('reader.actor', '', false);

-- ── Correrla sola cada día (opcional) ────────────────────────
-- Activa la extensión pg_cron en Database › Extensions y descomenta:
-- select cron.schedule('reader-detect', '0 12 * * *', $$select public.reader_detect()$$);
-- (12:00 UTC = 7:00 en Lima.)

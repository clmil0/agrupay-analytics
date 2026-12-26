-- ============================================================
-- AlTanto · Caídas de banco v33 (sección «Caídas de banco» del panel)
-- ============================================================
-- Corre esto en el proyecto de analítica (`Agrupay_Analytics`), después de
-- `altanto_lectores_v26.sql` (usa `reader_banks`). Idempotente: se puede
-- volver a correr entero. Sólo CREA cosas nuevas con el prefijo `outage_` o
-- `bank_outage`: no cambia ninguna vista del panel ni de lectores.
--
-- Qué añade
-- 1. `bank_outages`: una fila por caída anunciada. Sólo la leen y escriben
--    los administradores (analytics_admins), y sólo a través de las funciones.
-- 2. Para el panel (sólo administradores):
--      outage_status()                               caídas de los últimos 7 días + las abiertas
--      outage_banks()                                último correo, correos en 7 días y teléfonos por banco
--      outage_open(p_bank, p_from, p_kind, p_hours)  anunciar (aviso 1a / 1b)
--      outage_extend(p_bank, p_hours)                sumar horas (máx. 48 desde que empezó)
--      outage_resolve(p_bank, p_at)                  volvió (aviso 1c)
--      outage_cancel(p_bank)                         me equivoqué (sin «ya volvió»)
--      outage_push(p_banks, p_dir, p_send)           ensayo (p_send = false) o envío del push 1d
-- 3. Para la app (con la llave pública, como `ingest_analytics`):
--      outage_active()   las caídas que hay que mostrar ahora: abiertas sin vencer
--                        (aviso 1a / 1b) y las que volvieron en las últimas 24 h (1c).
--    La app filtra por los bancos que usa. No puede escribir ni llamar a lo demás.
-- 4. `bank_outage_pushes`: cada push enviado (cola para el envío real) y
--    `bank_outage_config`: a dónde se manda y desde qué versión lo recibe la app.
--
-- Cómo se cuentan los teléfonos
--   Una instalación «usa» un banco si leyó al menos un correo suyo (`email_parse`,
--   canales testflight / appstore) en los últimos 30 días. «Con versión anterior»:
--   su última versión es menor que `bank_outage_config.min_push_version`. Mientras
--   esa versión esté vacía, se cuentan todas como que lo reciben.
--
-- Envío real del push
--   Este proyecto no guarda tokens de APNs. `outage_push(..., true)` deja el push en
--   `bank_outage_pushes` (status = 'queued') y, si `bank_outage_config.push_url`
--   tiene la URL de la función `bank-outage-push`, la llama con pg_net y el id del
--   push. Esa función (con los tokens) es la que manda y luego pone status = 'sent'.
--   Llave para llamarla, una sola vez en el editor SQL:
--     select vault.create_secret('...llave...', 'bank_outage_push_key');
--     update public.bank_outage_config set push_url = 'https://.../functions/v1/bank-outage-push';

-- ── 1. Tabla de caídas ───────────────────────────────────────
create table if not exists public.bank_outages (
  id               bigint generated always as identity primary key,
  bank             text not null references public.reader_banks(id) on update cascade,
  kind             text not null default 'down' check (kind in ('down', 'delayed')),
  started_at       timestamptz not null,
  expires_at       timestamptz not null,
  status           text not null default 'open' check (status in ('open', 'resolved', 'canceled')),
  resolved_at      timestamptz,
  push_down_at     timestamptz,
  push_down_phones int,
  push_up_at       timestamptz,
  push_up_phones   int,
  created_by       text default (auth.jwt() ->> 'email'),
  created_at       timestamptz not null default now(),
  updated_by       text,
  updated_at       timestamptz not null default now(),
  check (expires_at > started_at and expires_at <= started_at + interval '48 hours'),
  check ((status = 'open') = (resolved_at is null))
);
create index if not exists bank_outages_bank_idx on public.bank_outages (bank, started_at desc);
create index if not exists bank_outages_open_idx on public.bank_outages (expires_at) where status = 'open';

-- ── 2. Pushes y configuración ────────────────────────────────
create table if not exists public.bank_outage_config (
  id               boolean primary key default true check (id),
  push_url         text,            -- URL de la función bank-outage-push; vacía = sólo se encola
  min_push_version text,            -- primera versión de la app que recibe el push (p. ej. '1.9.0')
  window_from      int not null default 7  check (window_from between 0 and 23),
  window_to        int not null default 22 check (window_to between 1 and 24),
  updated_at       timestamptz not null default now()
);
insert into public.bank_outage_config (id) values (true) on conflict do nothing;

create table if not exists public.bank_outage_pushes (
  id          bigint generated always as identity primary key,
  dir         text not null check (dir in ('down', 'up')),
  banks       text[] not null,
  outage_ids  bigint[] not null,
  phones      int not null,
  phones_old  int not null,
  title       text not null,
  body        text not null,
  status      text not null default 'queued' check (status in ('queued', 'sent', 'failed')),
  request_id  bigint,           -- id de pg_net, si se llamó a la función
  error       text,
  created_by  text default (auth.jwt() ->> 'email'),
  created_at  timestamptz not null default now(),
  sent_at     timestamptz
);

-- Sólo administradores leen directo; nadie escribe a mano salvo la config.
do $$
declare t text;
begin
  foreach t in array array['bank_outages', 'bank_outage_pushes', 'bank_outage_config'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin_read', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select public.analytics_is_admin()))', t || '_admin_read', t);
  end loop;
end $$;
grant update (push_url, min_push_version, window_from, window_to) on public.bank_outage_config to authenticated;
drop policy if exists bank_outage_config_admin_update on public.bank_outage_config;
create policy bank_outage_config_admin_update on public.bank_outage_config for update to authenticated
  using ((select public.analytics_is_admin())) with check ((select public.analytics_is_admin()));

-- ── 3. Ayudas internas ───────────────────────────────────────
create or replace function public.outage_admin_only()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.analytics_is_admin() then
    raise exception 'Sólo administradores (analytics_admins).' using errcode = '42501';
  end if;
end $$;

-- 'HH:MM' de hoy en Lima → timestamptz.
create or replace function public.outage_lima_time(p text)
returns timestamptz language plpgsql stable set search_path = public as $$
begin
  if p is null or p !~ '^\d{1,2}:\d{2}$' then
    raise exception 'Hora inválida: «%». Usa HH:MM.', coalesce(p, '') using errcode = '22007';
  end if;
  return ((now() at time zone 'America/Lima')::date + p::time) at time zone 'America/Lima';
end $$;

-- '1.10.2' → {1,10,2} para comparar versiones.
create or replace function public.outage_ver(p text)
returns int[] language sql immutable set search_path = public as $$
  select coalesce(array_agg(nullif(regexp_replace(x, '\D', '', 'g'), '')::int order by o), '{}')
  from unnest(string_to_array(coalesce(p, ''), '.')) with ordinality as t(x, o);
$$;

-- Instalaciones que usan cada banco (últimos 30 días) y si su versión recibe el push.
create or replace function public.outage_installs(p_banks text[])
returns table (install_id uuid, bank text, can_push boolean)
language sql stable security definer set search_path = public as $$
  with cfg as (select min_push_version from public.bank_outage_config where id),
  ev as (
    select e.install_id, b.id as bank,
           (array_agg(e.app_version order by e.occurred_at desc))[1] as app_version
    from public.analytics_events e
    join public.reader_banks b on lower(e.props ->> 'bank') in (b.id, lower(b.name))
    where e.event = 'email_parse'
      and e.channel in ('testflight', 'appstore')
      and e.occurred_at >= now() - interval '30 days'
      and b.id = any (p_banks)
    group by 1, 2
  ),
  latest as (   -- la versión más nueva que mandó cada instalación, de cualquier evento
    select e.install_id, (array_agg(e.app_version order by e.occurred_at desc))[1] as app_version
    from public.analytics_events e
    where e.install_id in (select ev.install_id from ev) and e.occurred_at >= now() - interval '30 days'
    group by 1
  )
  select ev.install_id, ev.bank,
         (select min_push_version from cfg) is null
           or public.outage_ver(coalesce(l.app_version, ev.app_version)) >= public.outage_ver((select min_push_version from cfg))
  from ev left join latest l using (install_id);
$$;

-- Texto fijo del push (el mismo que arma la app para cada teléfono con sus bancos).
create or replace function public.outage_push_text(p_names text[], p_dir text, p_delayed boolean)
returns table (title text, body text) language sql immutable set search_path = public as $$
  with n as (
    select case when cardinality(p_names) < 2 then coalesce(p_names[1], '')
                else array_to_string(p_names[1:cardinality(p_names) - 1], ', ') || ' y ' || p_names[cardinality(p_names)] end as names,
           cardinality(p_names) > 1 as many
  )
  select case when p_dir = 'up' then names || case when many then ' volvieron' else ' volvió' end
              when p_delayed then 'Correos de ' || names || ' con retraso'
              else names || case when many then ' no están enviando correos' else ' no está enviando correos' end end,
         case when p_dir = 'up' then 'Tus movimientos ya se están registrando de nuevo.'
              when p_delayed then 'Tus movimientos pueden tardar en aparecer. No hace falta que hagas nada.'
              else 'Registraremos tus movimientos apenas vuelvan a llegar. No hace falta que hagas nada.' end
  from n;
$$;

-- La caída abierta y sin vencer de un banco (bloqueada para escribir).
create or replace function public.outage_current(p_bank text)
returns public.bank_outages language plpgsql security definer set search_path = public as $$
declare o public.bank_outages;
begin
  select * into o from public.bank_outages
  where bank = p_bank and status = 'open' and expires_at > now()
  order by started_at desc limit 1 for update;
  if o.id is null then
    raise exception 'No hay una caída abierta de «%».', p_bank using errcode = 'P0002';
  end if;
  return o;
end $$;

-- ── 4. Panel ─────────────────────────────────────────────────
create or replace function public.outage_status()
returns setof public.bank_outages
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.outage_admin_only();
  return query
    select * from public.bank_outages
    where started_at >= now() - interval '7 days' or (status = 'open' and expires_at > now())
    order by started_at desc;
end $$;

create or replace function public.outage_banks()
returns table (bank text, name text, last_email_at timestamptz, emails_7d int, phones int, phones_old int)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform public.outage_admin_only();
  return query
    with ins as (select * from public.outage_installs(array(select id from public.reader_banks where active)))
    select b.id, b.name,
           (select max(e.occurred_at) from public.analytics_events e
             where e.event = 'email_parse' and e.channel in ('testflight', 'appstore')
               and e.props ->> 'result' in ('inserted', 'duplicate')
               and lower(e.props ->> 'bank') in (b.id, lower(b.name))
               and e.occurred_at >= now() - interval '30 days'),
           (select count(*)::int from public.analytics_events e
             where e.event = 'email_parse' and e.channel in ('testflight', 'appstore')
               and lower(e.props ->> 'bank') in (b.id, lower(b.name))
               and e.occurred_at >= now() - interval '7 days'),
           count(i.install_id)::int,
           count(i.install_id) filter (where not i.can_push)::int
    from public.reader_banks b
    join ins i on i.bank = b.id
    where b.active
    group by b.id, b.name, b.sort
    order by count(i.install_id) desc, b.sort, b.name;
end $$;

create or replace function public.outage_open(p_bank text, p_from text, p_kind text default 'down', p_hours int default 12)
returns public.bank_outages
language plpgsql security definer set search_path = public as $$
declare
  v_from timestamptz;
  o public.bank_outages;
begin
  perform public.outage_admin_only();
  if not exists (select 1 from public.reader_banks where id = p_bank) then
    raise exception 'No existe el banco «%».', p_bank using errcode = '23503';
  end if;
  if p_kind not in ('down', 'delayed') then raise exception 'Qué pasa: «down» o «delayed».' using errcode = '22023'; end if;
  if p_hours is null or p_hours not between 1 and 48 then raise exception 'Entre 1 y 48 horas.' using errcode = '22023'; end if;
  v_from := public.outage_lima_time(p_from);
  if v_from > now() then raise exception 'No puede estar en el futuro.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('bank_outage:' || p_bank));
  if exists (select 1 from public.bank_outages where bank = p_bank and status = 'open' and expires_at > now()) then
    raise exception 'Ese banco ya tiene una caída abierta: usa Extender o Volvió.' using errcode = '23505';
  end if;
  insert into public.bank_outages (bank, kind, started_at, expires_at, updated_by)
  values (p_bank, p_kind, v_from, v_from + make_interval(hours => p_hours), auth.jwt() ->> 'email')
  returning * into o;
  return o;
end $$;

create or replace function public.outage_extend(p_bank text, p_hours int)
returns public.bank_outages
language plpgsql security definer set search_path = public as $$
declare o public.bank_outages;
begin
  perform public.outage_admin_only();
  if p_hours is null or p_hours < 1 then raise exception 'Suma al menos 1 hora.' using errcode = '22023'; end if;
  o := public.outage_current(p_bank);
  if o.expires_at + make_interval(hours => p_hours) > o.started_at + interval '48 hours' then
    raise exception 'Pasaría de 48 h desde que empezó.' using errcode = '22023';
  end if;
  update public.bank_outages
     set expires_at = expires_at + make_interval(hours => p_hours), updated_by = auth.jwt() ->> 'email', updated_at = now()
   where id = o.id returning * into o;
  return o;
end $$;

create or replace function public.outage_resolve(p_bank text, p_at text default null)
returns public.bank_outages
language plpgsql security definer set search_path = public as $$
declare
  o public.bank_outages;
  v_at timestamptz := now();
begin
  perform public.outage_admin_only();
  o := public.outage_current(p_bank);
  if p_at is not null then
    v_at := public.outage_lima_time(p_at);
    if v_at > now() or v_at < o.started_at then
      raise exception 'Tiene que ser entre el inicio de la caída y ahora.' using errcode = '22023';
    end if;
  end if;
  update public.bank_outages
     set status = 'resolved', resolved_at = v_at, updated_by = auth.jwt() ->> 'email', updated_at = now()
   where id = o.id returning * into o;
  return o;
end $$;

create or replace function public.outage_cancel(p_bank text)
returns public.bank_outages
language plpgsql security definer set search_path = public as $$
declare o public.bank_outages;
begin
  perform public.outage_admin_only();
  o := public.outage_current(p_bank);
  update public.bank_outages
     set status = 'canceled', resolved_at = now(), updated_by = auth.jwt() ->> 'email', updated_at = now()
   where id = o.id returning * into o;
  return o;
end $$;

-- Ensayo (p_send = false): no cambia nada, dice a cuántos teléfonos llegaría y el texto.
-- Envío (p_send = true): una sola vez por caída y dirección, de 7:00 a 22:00 de Lima.
create or replace function public.outage_push(p_banks text[], p_dir text default 'down', p_send boolean default false)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  cfg     public.bank_outage_config;
  v_ids   bigint[];
  v_names text[];
  v_del   boolean;
  v_tot   int;
  v_old   int;
  v_title text;
  v_body  text;
  v_hour  int := extract(hour from now() at time zone 'America/Lima');
  v_push  public.bank_outage_pushes;
  v_key   text;
  v_req   bigint;
  r       record;
begin
  perform public.outage_admin_only();
  if p_dir not in ('down', 'up') then raise exception 'Dirección: «down» o «up».' using errcode = '22023'; end if;
  if coalesce(cardinality(p_banks), 0) = 0 then raise exception 'Elige al menos un banco.' using errcode = '22023'; end if;
  select * into cfg from public.bank_outage_config where id;

  -- La caída de cada banco que puede recibir este push.
  for r in
    select distinct on (o.bank) o.* from public.bank_outages o
    where o.bank = any (p_banks)
      and case when p_dir = 'down' then o.status = 'open' and o.expires_at > now() and o.push_down_at is null
               else o.status = 'resolved' and o.push_down_at is not null and o.push_up_at is null
                    and o.resolved_at > now() - interval '6 hours' end
    order by o.bank, o.started_at desc
  loop
    v_ids := v_ids || r.id;
  end loop;
  if coalesce(cardinality(v_ids), 0) <> cardinality(array(select distinct unnest(p_banks))) then
    raise exception '%', case when p_dir = 'down' then 'Alguno de esos bancos no tiene una caída abierta sin push.'
                              else 'Alguno de esos bancos no puede recibir el push de vuelta (sin push de caída o pasaron 6 h).' end
      using errcode = '22023';
  end if;

  select array_agg(b.name order by b.sort, b.name) into v_names
  from public.reader_banks b where b.id = any (p_banks);
  select bool_and(kind = 'delayed') into v_del from public.bank_outages where id = any (v_ids);
  -- Cada teléfono cuenta una vez aunque use varios de esos bancos.
  select count(distinct install_id) filter (where can_push), count(distinct install_id) filter (where not can_push)
    into v_tot, v_old
  from public.outage_installs(p_banks);
  select t.title, t.body into v_title, v_body from public.outage_push_text(v_names, p_dir, v_del) t;

  if not p_send then
    return jsonb_build_object('phones', v_tot, 'phones_old', v_old, 'title', v_title, 'body', v_body, 'sent', false);
  end if;

  if v_hour < cfg.window_from or v_hour >= cfg.window_to then
    raise exception 'El push sólo sale de %:00 a %:00 (hora de Lima).', cfg.window_from, cfg.window_to using errcode = '22023';
  end if;

  insert into public.bank_outage_pushes (dir, banks, outage_ids, phones, phones_old, title, body)
  values (p_dir, p_banks, v_ids, v_tot, v_old, v_title, v_body)
  returning * into v_push;

  -- Teléfonos de cada caída, para el historial.
  update public.bank_outages o
     set push_down_at     = case when p_dir = 'down' then now() else o.push_down_at end,
         push_down_phones = case when p_dir = 'down' then c.n else o.push_down_phones end,
         push_up_at       = case when p_dir = 'up' then now() else o.push_up_at end,
         push_up_phones   = case when p_dir = 'up' then c.n else o.push_up_phones end,
         updated_by = auth.jwt() ->> 'email', updated_at = now()
    from (select x.id, coalesce((select count(*) filter (where i.can_push) from public.outage_installs(array[x.bank]) i), 0)::int as n
            from public.bank_outages x where x.id = any (v_ids)) c
   where o.id = c.id;

  if cfg.push_url is not null then
    select decrypted_secret into v_key from vault.decrypted_secrets where name = 'bank_outage_push_key' limit 1;
    v_req := net.http_post(
      url     := cfg.push_url,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || coalesce(v_key, '')),
      body    := jsonb_build_object('push_id', v_push.id, 'dir', p_dir, 'banks', p_banks, 'title', v_title, 'body', v_body)
    );
    update public.bank_outage_pushes set request_id = v_req where id = v_push.id;
  end if;

  return jsonb_build_object('phones', v_tot, 'phones_old', v_old, 'title', v_title, 'body', v_body,
                            'sent', true, 'push_id', v_push.id, 'queued_only', cfg.push_url is null);
end $$;

-- ── 5. Para la app ───────────────────────────────────────────
-- Lo que hay que mostrar ahora. La app elige las filas de los bancos que usa:
--   status 'open'     → aviso 1a (un banco) o 1b (varios) hasta expires_at.
--   status 'resolved' → aviso 1c «ya volvió», sólo si mostró el de la caída.
-- Las canceladas y las vencidas no salen.
create or replace function public.outage_active()
returns table (id bigint, bank text, bank_name text, kind text, status text,
               started_at timestamptz, expires_at timestamptz, resolved_at timestamptz)
language sql stable security definer set search_path = public as $$
  select o.id, o.bank, b.name, o.kind, o.status, o.started_at, o.expires_at, o.resolved_at
  from public.bank_outages o join public.reader_banks b on b.id = o.bank
  where (o.status = 'open' and o.expires_at > now())
     or (o.status = 'resolved' and o.resolved_at > now() - interval '24 hours')
  order by o.started_at;
$$;

-- ── Permisos de las funciones ────────────────────────────────
do $$
declare f text;
begin
  foreach f in array array[
    'outage_admin_only()', 'outage_lima_time(text)', 'outage_installs(text[])', 'outage_current(text)',
    'outage_status()', 'outage_banks()', 'outage_open(text, text, text, int)', 'outage_extend(text, int)',
    'outage_resolve(text, text)', 'outage_cancel(text)', 'outage_push(text[], text, boolean)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
  end loop;
  -- Internas: nadie las llama directo.
  foreach f in array array['outage_admin_only()', 'outage_lima_time(text)', 'outage_installs(text[])', 'outage_current(text)',
                           'outage_ver(text)', 'outage_push_text(text[], text, boolean)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('revoke all on function public.%s from authenticated', f);
  end loop;
  foreach f in array array['outage_status()', 'outage_banks()', 'outage_open(text, text, text, int)', 'outage_extend(text, int)',
                           'outage_resolve(text, text)', 'outage_cancel(text)', 'outage_push(text[], text, boolean)'] loop
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
end $$;
revoke all on function public.outage_active() from public;
grant execute on function public.outage_active() to anon, authenticated, service_role;

-- ============================================================
-- AlTanto · Analítica de uso v30: grupos y «recomendado por»
-- ============================================================
-- Corre esto DESPUÉS de v29, en el proyecto de analítica
-- (`Agrupay_Analytics`). Idempotente: se puede volver a correr entero.
--
-- Qué cambia
-- 1. Cada persona de `analytics_testers` tiene un grupo (Testers 1,
--    Testers 2, Otros, Admin…) y quién la recomendó (Alejo, Motto, Hugo,
--    Val, Otro). Las dos listas viven en `analytics_groups` y
--    `analytics_referrers`: para sumar «Testers 3» o un recomendador nuevo
--    basta una fila. `is_tester` queda como copia del grupo: es verdadero si
--    el grupo es de prueba (`is_test`).
--    La primera vez, lo marcado hasta hoy se pasa solo: quien era tester va a
--    Testers 1 y quien estaba desmarcado (el equipo) a Admin; el recomendador
--    sale del paréntesis del alias («Andrea (Alejo)» → Alejo).
-- 2. Audiencia por segmento. El panel manda en `x-audience` (y a
--    `analytics_dashboard`):
--      all                      todos
--      default                  todos menos los grupos con `default_off` (Admin)
--      seg:g=tester1,tester2;r=alejo
--                               esos grupos y esos recomendadores; `none` es
--                               «sin clasificar» / «sin dato». Sin `g=` o sin
--                               `r=`, todos.
--      ids                      personas elegidas (v24)
--    `testers` y `others` siguen funcionando (panel anterior).
-- 3. Caché por audiencia. `all` y `default` se mantienen siempre al día;
--    cualquier otra combinación se calcula la primera vez que el panel la pide
--    (un par de segundos) y pg_cron la mantiene al día mientras se use. Tras
--    2 días sin pedirla se borra.

-- ── 1. Grupos y recomendadores ───────────────────────────────────────────

create table if not exists public.analytics_groups (
  id          text primary key check (id ~ '^[a-z0-9_]{1,24}$' and id not in ('none', 'all', 'default')),
  label       text not null,
  ord         integer not null default 100,
  is_test     boolean not null default false,  -- cuenta como tester (Hipótesis, encuestas…)
  default_off boolean not null default false   -- fuera del filtro por defecto del panel
);
insert into public.analytics_groups (id, label, ord, is_test, default_off) values
  ('tester1', 'Testers 1', 1, true,  false),
  ('tester2', 'Testers 2', 2, true,  false),
  ('otros',   'Otros',     3, false, false),
  ('admin',   'Admin',     4, false, true)
on conflict (id) do nothing;

create table if not exists public.analytics_referrers (
  id    text primary key check (id ~ '^[a-z0-9_]{1,24}$' and id <> 'none'),
  label text not null,
  ord   integer not null default 100
);
insert into public.analytics_referrers (id, label, ord) values
  ('alejo', 'Alejo', 1), ('motto', 'Motto', 2), ('hugo', 'Hugo', 3), ('val', 'Val', 4), ('otro', 'Otro', 9)
on conflict (id) do nothing;

alter table public.analytics_groups    enable row level security;
alter table public.analytics_referrers enable row level security;
revoke all on public.analytics_groups, public.analytics_referrers from anon, authenticated;
grant select, insert, update, delete on public.analytics_groups, public.analytics_referrers to authenticated;
drop policy if exists analytics_groups_admin_all on public.analytics_groups;
create policy analytics_groups_admin_all on public.analytics_groups
  for all to authenticated
  using ((select public.analytics_is_admin())) with check ((select public.analytics_is_admin()));
drop policy if exists analytics_referrers_admin_all on public.analytics_referrers;
create policy analytics_referrers_admin_all on public.analytics_referrers
  for all to authenticated
  using ((select public.analytics_is_admin())) with check ((select public.analytics_is_admin()));

-- Las columnas nuevas y, sólo la primera vez, el paso de lo marcado hasta hoy.
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'analytics_testers' and column_name = 'grupo') then
    alter table public.analytics_testers
      add column grupo          text references public.analytics_groups(id) on update cascade on delete set null,
      add column recommended_by text references public.analytics_referrers(id) on update cascade on delete set null;
    update public.analytics_testers set grupo = case when is_tester then 'tester1' else 'admin' end;
    update public.analytics_testers t set recommended_by = r.id
    from public.analytics_referrers r
    where t.alias ~* ('\(\s*' || r.label || '\s*\)\s*$');
  end if;
end $$;

-- Una fila nueva sin grupo es «sin clasificar», no tester.
alter table public.analytics_testers alter column is_tester set default false;

-- `is_tester` sale del grupo. Si un panel anterior sólo cambia `is_tester`,
-- se traduce: marcar = primer grupo de prueba; desmarcar = sin grupo.
create or replace function public.analytics_testers_sync()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.grupo is null and new.is_tester then
      new.grupo := (select g.id from public.analytics_groups g where g.is_test order by g.ord, g.id limit 1);
    end if;
  elsif new.grupo is not distinct from old.grupo and new.is_tester is distinct from old.is_tester then
    new.grupo := case when new.is_tester
                      then (select g.id from public.analytics_groups g where g.is_test order by g.ord, g.id limit 1) end;
  end if;
  new.is_tester := coalesce((select g.is_test from public.analytics_groups g where g.id = new.grupo), false);
  return new;
end;
$$;

drop trigger if exists analytics_testers_sync on public.analytics_testers;
create trigger analytics_testers_sync
  before insert or update on public.analytics_testers
  for each row execute function public.analytics_testers_sync();

-- ── 2. Audiencia por segmento ────────────────────────────────────────────

-- Grupos y recomendadores de una clave de audiencia. null = todos.
-- Las listas van ordenadas en «C» (igual que el sort() del panel).
create or replace function public.analytics_aud_parts(p_key text, out groups text[], out refs text[])
language plpgsql
stable
set search_path = public
as $$
declare
  k text := coalesce(nullif(btrim(p_key), ''), 'all');
begin
  if k = 'default' then
    if exists (select 1 from public.analytics_groups where default_off) then
      groups := array(select x from (select id as x from public.analytics_groups where not default_off
                                     union all select 'none') s order by x collate "C");
    end if;
  elsif k = 'testers' then
    groups := array(select id from public.analytics_groups where is_test order by id collate "C");
  elsif k = 'others' then
    groups := array(select x from (select id as x from public.analytics_groups where not is_test
                                   union all select 'none') s order by x collate "C");
  elsif k like 'seg:%' then
    if k ~ '[:;]g=' then
      groups := array(select x from unnest(string_to_array(substring(k from '[:;]g=([^;]*)'), ',')) x
                      where x <> '' group by x order by x collate "C");
    end if;
    if k ~ '[:;]r=' then
      refs := array(select x from unnest(string_to_array(substring(k from '[:;]r=([^;]*)'), ',')) x
                    where x <> '' group by x order by x collate "C");
    end if;
  end if;
  -- 'all' o cualquier otra cosa: todos (null, null).
end;
$$;

-- La forma única de cada audiencia, la que usa la caché: 'all',
-- 'seg:g=…;r=…' o 'ids'. «default» y los nombres viejos se traducen; los
-- grupos o recomendadores que no existen se ignoran.
create or replace function public.analytics_aud_norm(p_key text)
returns text
language plpgsql
stable
set search_path = public
as $$
declare
  g    text[];
  r    text[];
  allg text[] := array(select id from public.analytics_groups) || array['none'];
  allr text[] := array(select id from public.analytics_referrers) || array['none'];
begin
  if p_key = 'ids' then return 'ids'; end if;
  select x.groups, x.refs into g, r from public.analytics_aud_parts(p_key) x;
  if g is not null then
    g := array(select x from unnest(g) x where x = any (allg) order by x collate "C");
    if g @> allg then g := null; end if;
  end if;
  if r is not null then
    r := array(select x from unnest(r) x where x = any (allr) order by x collate "C");
    if r @> allr then r := null; end if;
  end if;
  if g is null and r is null then return 'all'; end if;
  return 'seg:' || concat_ws(';', 'g=' || array_to_string(g, ','), 'r=' || array_to_string(r, ','));
end;
$$;

-- Cómo filtrar: 'all'; 'in' (sólo las de `list`) u 'out' (todas menos las de
-- `list`). Las instalaciones que no están en analytics_testers son «sin
-- clasificar» y «sin dato»: si entran, se listan las que quedan fuera.
create or replace function public.analytics_aud_split(p_key text, out mode text, out list uuid[])
language plpgsql
stable
set search_path = public
as $$
declare
  g text[];
  r text[];
begin
  if p_key = 'ids' then
    mode := 'in';
    list := public.analytics_audience_ids();
    return;
  end if;
  select x.groups, x.refs into g, r from public.analytics_aud_parts(p_key) x;
  if g is null and r is null then
    mode := 'all';
    list := '{}';
  elsif (g is null or 'none' = any (g)) and (r is null or 'none' = any (r)) then
    mode := 'out';
    list := array(select t.install_id from public.analytics_testers t
                  where not ((g is null or coalesce(t.grupo, 'none') = any (g))
                         and (r is null or coalesce(t.recommended_by, 'none') = any (r))));
  else
    mode := 'in';
    list := array(select t.install_id from public.analytics_testers t
                  where (g is null or coalesce(t.grupo, 'none') = any (g))
                    and (r is null or coalesce(t.recommended_by, 'none') = any (r)));
  end if;
end;
$$;

create or replace function public.analytics_audience_mode()
returns text
language sql
stable
set search_path = public
as $$
  select (public.analytics_aud_split(public.analytics_audience())).mode;
$$;

create or replace function public.analytics_audience_list()
returns uuid[]
language sql
stable
set search_path = public
as $$
  select (public.analytics_aud_split(public.analytics_audience())).list;
$$;

create or replace function public.analytics_in_audience(p_install uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  select case public.analytics_audience_mode()
           when 'in'  then p_install =  any (public.analytics_audience_list())
           when 'out' then p_install <> all (public.analytics_audience_list())
           else true
         end;
$$;

grant execute on function public.analytics_aud_parts(text), public.analytics_aud_norm(text),
  public.analytics_aud_split(text), public.analytics_audience_mode(), public.analytics_audience_list(),
  public.analytics_in_audience(uuid) to authenticated, service_role;

-- Mismas columnas que en v26; la audiencia se calcula una vez por consulta.
create or replace view public.analytics_ev
with (security_invoker = true) as
select e.*,
       (e.occurred_at at time zone 'America/Lima')                          as local_ts,
       (e.occurred_at at time zone 'America/Lima')::date                    as day,
       date_trunc('week',  e.occurred_at at time zone 'America/Lima')::date as week,
       date_trunc('month', e.occurred_at at time zone 'America/Lima')::date as month
from public.analytics_events e
where e.channel <> 'debug'
  and case (select public.analytics_audience_mode())
        when 'in'  then e.install_id =  any (coalesce((select public.analytics_audience_list()), '{}'::uuid[]))
        when 'out' then e.install_id <> all (coalesce((select public.analytics_audience_list()), '{}'::uuid[]))
        else true
      end;

-- ── 3. Caché por audiencia ───────────────────────────────────────────────

-- Hasta dónde se procesó cada audiencia y cuándo se pidió por última vez.
create table if not exists public.analytics_cache_auds (
  aud           text primary key,
  last_used     timestamptz not null default now(),
  last_received timestamptz not null default '-infinity',
  full_at       timestamptz,
  built_at      timestamptz,
  dirty         boolean not null default true,
  ms            integer
);
alter table public.analytics_cache_auds enable row level security;
revoke all on public.analytics_cache_auds from anon, authenticated;

-- `all` sigue con lo que ya tenía; Testers y No testers se reemplazan.
insert into public.analytics_cache_auds (aud, last_received, full_at, built_at, dirty)
select 'all', last_received, full_at, refreshed_at, false
from public.analytics_cache_state where id = 1
on conflict (aud) do nothing;
delete from public.analytics_cache where aud in ('testers', 'others');

alter table public.analytics_cache drop constraint if exists analytics_cache_aud_check;
alter table public.analytics_cache add constraint analytics_cache_aud_check
  check (aud = 'all' or (aud like 'seg:%' and length(aud) <= 400));

-- Si cambian los grupos de alguien (o las listas), las audiencias por
-- segmento se rehacen; si cambian las cadenas de comercios, Monitoreo.
create or replace function public.analytics_cache_mark_dirty()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name in ('analytics_testers', 'analytics_groups', 'analytics_referrers') then
    update public.analytics_cache_auds set dirty = true where aud <> 'all' and not dirty;
    update public.analytics_cache_state set dirty_aud = true where id = 1;
  else
    update public.analytics_cache_state set dirty_chains = true where id = 1;
  end if;
  return null;
end;
$$;
revoke all on function public.analytics_cache_mark_dirty() from public, anon, authenticated;

drop trigger if exists analytics_groups_cache_dirty on public.analytics_groups;
create trigger analytics_groups_cache_dirty
  after insert or update or delete on public.analytics_groups
  for each statement execute function public.analytics_cache_mark_dirty();
drop trigger if exists analytics_referrers_cache_dirty on public.analytics_referrers;
create trigger analytics_referrers_cache_dirty
  after insert or update or delete on public.analytics_referrers
  for each statement execute function public.analytics_cache_mark_dirty();

-- Pone al día una audiencia (ya normalizada). Igual que la pasada de v26,
-- pero con su propio «hasta dónde»: una audiencia nueva o marcada se rehace
-- entera. Devuelve { inc, full, events, from_day }.
create or replace function public.analytics_refresh_aud(p_aud text, p_force boolean, p_chains boolean, p_min_day date)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s          public.analytics_cache_auds;
  t0         timestamptz := clock_timestamp();
  v_maxrec   timestamptz;
  v_new      integer;
  v_start    date;
  v_fresh    boolean;
  v_full_due boolean;
  v_from     date;
  v_rebuild  boolean;
  c          public.analytics_cache_views;
  n_inc      integer := 0;
  n_full     integer := 0;
begin
  insert into public.analytics_cache_auds (aud) values (p_aud) on conflict (aud) do nothing;
  select * into s from public.analytics_cache_auds where aud = p_aud for update;
  v_fresh := s.built_at is null;
  if v_fresh then
    delete from public.analytics_cache where aud = p_aud;
  end if;

  select max(received_at), count(*) into v_maxrec, v_new
  from public.analytics_events where received_at > s.last_received;
  if v_maxrec is not null then
    select min((occurred_at at time zone 'America/Lima')::date) into v_start
    from public.analytics_events
    where received_at > s.last_received - interval '10 minutes' and channel <> 'debug';
  end if;

  v_full_due := p_force or v_fresh or (s.dirty and p_aud <> 'all') or (p_chains and p_aud = 'all')
             or s.full_at is null
             or s.full_at < now() - interval '1 hour'
             or (v_maxrec is not null and s.full_at < now() - interval '15 minutes');

  if v_maxrec is null and not v_full_due then
    return jsonb_build_object('inc', 0, 'full', 0, 'events', 0);
  end if;

  perform set_config('request.headers', json_build_object('x-audience', p_aud)::text, true);
  for c in select * from public.analytics_cache_views order by view loop
    continue when c.aud_free and p_aud <> 'all';

    if c.mode = 'inc' then
      v_rebuild := p_force or v_fresh or (s.dirty and p_aud <> 'all') or (p_chains and c.chains);
      v_from := case when v_rebuild then p_min_day else v_start end;
      continue when v_from is null or (not v_rebuild and v_maxrec is null);
      v_from := case c.gran when 'week'  then date_trunc('week',  v_from)::date
                            when 'month' then date_trunc('month', v_from)::date
                            else v_from end;
      delete from public.analytics_cache where view = c.view and aud = p_aud and k >= v_from;
      execute format(
        'insert into public.analytics_cache (view, aud, k, ord, data)
         select %L, %L, (r.%I)::date, row_number() over (), to_jsonb(r)
         from (select * from public.%I where %I >= %L order by %I) r',
        c.view, p_aud, c.key_col, c.view, c.key_col, v_from, c.key_col);
      n_inc := n_inc + 1;

    elsif v_full_due then
      delete from public.analytics_cache where view = c.view and aud = p_aud;
      execute format(
        'insert into public.analytics_cache (view, aud, k, ord, data)
         select %L, %L, %s, row_number() over (), to_jsonb(r)
         from public.%I r',
        c.view, p_aud,
        case when c.key_col is null then 'null::date' else format('(r.%I)::date', c.key_col) end,
        c.view);
      n_full := n_full + 1;
    end if;
  end loop;

  update public.analytics_cache_auds set
    last_received = coalesce(v_maxrec, s.last_received),
    full_at       = case when v_full_due then now() else s.full_at end,
    built_at      = now(),
    dirty         = false,
    ms            = round(extract(epoch from clock_timestamp() - t0) * 1000)
  where aud = p_aud;

  return jsonb_build_object('inc', n_inc, 'full', n_full, 'events', coalesce(v_new, 0), 'from_day', v_start);
end;
$$;
revoke all on function public.analytics_refresh_aud(text, boolean, boolean, date) from public, anon, authenticated;

-- p_aud: desde el panel, la audiencia que se está mirando: se ponen al día
-- sólo `all` y esa (cabe en los 8 s que da Supabase a una llamada del panel).
-- Sin p_aud (pg_cron), todas: `all`, `default` y las que se pidieron en los
-- últimos 2 días; las demás se borran.
drop function if exists public.analytics_refresh(boolean);
create or replace function public.analytics_refresh(p_force boolean default false, p_aud text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  st        public.analytics_cache_state;
  t0        timestamptz := clock_timestamp();
  v_min_day date;
  v_def     text := public.analytics_aud_norm('default');
  v_req     text := case when p_aud is null then null else public.analytics_aud_norm(p_aud) end;
  v_auds    text[];
  a         text;
  r         jsonb;
  r_all     jsonb;
  n_inc     integer := 0;
  n_full    integer := 0;
  v_all     public.analytics_cache_auds;
  v_info    jsonb;
begin
  if auth.uid() is not null and not public.analytics_is_admin() then
    raise exception 'sólo administradores' using errcode = '42501';
  end if;
  if not pg_try_advisory_xact_lock(hashtext('analytics_refresh')) then
    return jsonb_build_object('status', 'busy');
  end if;

  select * into st from public.analytics_cache_state where id = 1 for update;

  if v_req is not null then
    v_auds := array['all'] || case when v_req in ('all', 'ids') then '{}'::text[] else array[v_req] end;
  else
    delete from public.analytics_cache c
    using public.analytics_cache_auds x
    where c.aud = x.aud and x.aud not in ('all', v_def) and x.last_used < now() - interval '2 days';
    delete from public.analytics_cache_auds
    where aud not in ('all', v_def) and last_used < now() - interval '2 days';
    v_auds := array['all'] || case when v_def = 'all' then '{}'::text[] else array[v_def] end
           || array(select aud from public.analytics_cache_auds
                    where aud not in ('all', v_def) order by last_used desc);
  end if;

  select min((occurred_at at time zone 'America/Lima')::date) into v_min_day
  from public.analytics_events where channel <> 'debug';

  foreach a in array v_auds loop
    r := public.analytics_refresh_aud(a, p_force, st.dirty_chains, v_min_day);
    if a = 'all' then r_all := r; end if;
    n_inc  := n_inc  + (r ->> 'inc')::integer;
    n_full := n_full + (r ->> 'full')::integer;
  end loop;

  if n_inc + n_full = 0 then
    update public.analytics_cache_state set checked_at = now() where id = 1;
    perform public.analytics_record_size();
    return jsonb_build_object('status', 'fresh', 'refreshed_at', st.refreshed_at, 'checked_at', now());
  end if;

  select * into v_all from public.analytics_cache_auds where aud = 'all';
  v_info := jsonb_build_object(
    'status', 'ok',
    'events', coalesce((r_all ->> 'events')::integer, 0),
    'from_day', r_all ->> 'from_day',
    'incremental', n_inc,
    'full', n_full,
    'audiences', coalesce(array_length(v_auds, 1), 0),
    'ms', round(extract(epoch from clock_timestamp() - t0) * 1000));

  update public.analytics_cache_state set
    last_received = v_all.last_received,
    full_at       = v_all.full_at,
    dirty_aud     = case when v_req is null then false else dirty_aud end,
    dirty_chains  = false,
    refreshed_at  = now(),
    checked_at    = now(),
    last_events   = (v_info ->> 'events')::integer,
    last_ms       = (v_info ->> 'ms')::integer,
    last_info     = v_info
  where id = 1;
  perform public.analytics_record_size();

  return v_info || jsonb_build_object('refreshed_at', now(), 'checked_at', now());
end;
$$;
revoke all on function public.analytics_refresh(boolean, text) from public, anon;
grant execute on function public.analytics_refresh(boolean, text) to authenticated, service_role;

-- Todo el panel en una llamada, para cualquier audiencia. `ready: false`
-- cuando esa audiencia todavía no está en la caché: el panel llama a
-- analytics_refresh(p_aud => …) y vuelve a pedir. `aud` es la forma única.
-- Trae también las listas de grupos y recomendadores.
create or replace function public.analytics_dashboard(p_aud text default 'all')
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'America/Lima')::date;
  v_aud   text := public.analytics_aud_norm(coalesce(p_aud, 'all'));
  v_ready boolean;
  v_views jsonb;
  st      public.analytics_cache_state;
begin
  if not public.analytics_is_admin() then
    raise exception 'sólo administradores' using errcode = '42501';
  end if;
  if v_aud = 'ids' then v_aud := 'all'; end if;

  update public.analytics_cache_auds set last_used = now() where aud = v_aud
  returning built_at is not null into v_ready;
  v_ready := coalesce(v_ready, false);

  select coalesce(jsonb_object_agg(v.view, coalesce(x.rows, '[]'::jsonb)), '{}'::jsonb) into v_views
  from public.analytics_cache_views v
  left join lateral (
    select jsonb_agg(c.data order by c.k nulls first, c.ord) as rows
    from public.analytics_cache c
    where c.view = v.view
      and c.aud = case when v.aud_free then 'all' else v_aud end
      and (v.win_days is null
           or c.k >= case when v.win_week then date_trunc('week', v_today - v.win_days)::date
                          else v_today - v.win_days end)
  ) x on true;

  v_views := v_views || jsonb_build_object(
    'analytics_testers',
      (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from public.analytics_testers t),
    'analytics_groups',
      (select coalesce(jsonb_agg(to_jsonb(g) order by g.ord, g.id), '[]'::jsonb) from public.analytics_groups g),
    'analytics_referrers',
      (select coalesce(jsonb_agg(to_jsonb(r) order by r.ord, r.id), '[]'::jsonb) from public.analytics_referrers r),
    'analytics_milestones',
      (select coalesce(jsonb_agg(to_jsonb(m) order by m.day), '[]'::jsonb) from public.analytics_milestones m));

  select * into st from public.analytics_cache_state where id = 1;
  return jsonb_build_object('views', v_views, 'aud', v_aud, 'ready', v_ready,
                            'refreshed_at', st.refreshed_at, 'data_until', st.last_received,
                            'system', public.analytics_system());
end;
$$;
revoke all on function public.analytics_dashboard(text) from public, anon;
grant execute on function public.analytics_dashboard(text) to authenticated, service_role;

-- Primera pasada: arma `default` (todos menos Admin).
select public.analytics_refresh();

-- ============================================================
-- AlTanto · Control automático de lectores v30
-- ============================================================
-- Correr después de `altanto_lectores_v26.sql` y `altanto_analytics_v29_alertas.sql`.
-- Idempotente: se puede volver a correr entero.
--
-- Qué añade
-- 1. pg_cron corre `reader_detect()` cada hora (minuto 5). Deja en «Por revisar» los bancos que
--    cambiaron el formato (≥ 5 % «sin monto» en 3 días), los bancos que la app lee y no estaban en
--    la matriz y, cuando la app los mande, los `parser_miss` (plantillas que ningún lector entiende).
-- 2. Las alertas por correo de v29 suman:
--    · un aviso por cada caso nuevo de «Por revisar» (se cierra solo cuando alguien lo pasa a
--      asignado, ignorado o resuelto; mientras siga nuevo, recordatorio cada 24 h);
--    · un aviso si `reader_detect()` falla 2 veces seguidas.
-- El procedimiento de qué hacer con cada caso está en `PROCEDIMIENTO_LECTORES.md`; la pantalla es la
-- sección «Lectores» del panel (?s=lectores).

-- ── 1. Detección automática cada hora ───────────────────────
select cron.unschedule(jobid) from cron.job where jobname = 'reader-detect';
select cron.schedule('reader-detect', '5 * * * *', 'select public.reader_detect()');

-- ── 2. Alertas: lo de v29 + lectores ────────────────────────
create or replace function public.reader_alert_esc(p text)
returns text
language sql
immutable
set search_path = public
as $$
  select replace(replace(replace(coalesce(p, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
$$;

create or replace function public.analytics_alert_checks()
returns table (code text, title text, detail text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  cfg     public.analytics_alert_config;
  st      public.analytics_cache_state;
  v_chk   timestamptz;
  v_fail  integer;
  v_msg   text;
  v_last  timestamptz;
  v_db    bigint := pg_database_size(current_database());
  v_pct   numeric;
  lima    text := 'America/Lima';
  r       record;
  v_url   text;
begin
  select * into cfg from public.analytics_alert_config where id;
  select * into st  from public.analytics_cache_state where id = 1;

  v_chk := coalesce(st.checked_at, st.refreshed_at);
  if v_chk is null or v_chk < now() - make_interval(mins => cfg.stale_minutes) then
    code := 'refresh_stale';
    title := 'La actualización automática está detenida';
    detail := 'Supabase no revisa si llegaron eventos nuevos desde hace '
              || coalesce(public.analytics_alert_ago(now() - v_chk), 'mucho')
              || ' (debería hacerlo cada 5 min). El panel muestra datos viejos. Revisa en Supabase que el job '
              || '«analytics-refresh» de pg_cron siga activo (cron.job y cron.job_run_details).';
    return next;
  end if;

  select count(*), (array_agg(left(d.return_message, 200) order by d.start_time desc))[1]
    into v_fail, v_msg
  from cron.job_run_details d join cron.job j using (jobid)
  where j.jobname = 'analytics-refresh' and d.status = 'failed' and d.start_time > now() - interval '1 hour';
  if v_fail >= 2 then
    code := 'refresh_failed';
    title := 'La actualización automática está fallando';
    detail := v_fail || ' pasadas fallaron en la última hora. Último error: ' || coalesce(v_msg, 'sin mensaje') || '.';
    return next;
  end if;

  select max(received_at) into v_last from public.analytics_events where channel <> 'debug';
  if v_last is null or v_last < now() - make_interval(hours => cfg.ingest_hours) then
    code := 'ingest';
    title := 'No llegan eventos de la app';
    detail := 'El último evento llegó hace ' || coalesce(public.analytics_alert_ago(now() - v_last), 'mucho')
              || ' (' || coalesce(to_char(v_last at time zone lima, 'DD/MM HH24:MI'), '—') || ', hora de Lima). '
              || 'Lo normal es que no pase de ' || cfg.ingest_hours || ' h. Puede que la última versión de la app '
              || 'no esté enviando o que ingest_analytics esté rechazando los envíos.';
    return next;
  end if;

  v_pct := 100.0 * v_db / nullif(st.db_limit_bytes, 0);
  if v_pct >= cfg.space_pct then
    code := 'space';
    title := 'La base de analítica se está llenando';
    detail := 'Usa ' || round(v_pct, 1) || ' % del límite (' || round(v_db / 1048576.0, 1) || ' MB de '
              || round(st.db_limit_bytes / 1048576.0) || ' MB). Al llegar al 100 % Supabase la deja sólo de lectura '
              || 'y se dejan de guardar eventos. Opciones: pasar a Pro o borrar eventos viejos.';
    return next;
  end if;

  -- ── Lectores (v30) ──
  if to_regclass('public.reader_inbox') is null then
    return;
  end if;
  v_url := rtrim(cfg.panel_url, '/') || '/?s=lectores';

  select count(*), (array_agg(left(d.return_message, 200) order by d.start_time desc))[1]
    into v_fail, v_msg
  from cron.job_run_details d join cron.job j using (jobid)
  where j.jobname = 'reader-detect' and d.status = 'failed' and d.start_time > now() - interval '3 hours';
  if v_fail >= 2 then
    code := 'reader_detect_failed';
    title := 'La revisión automática de lectores está fallando';
    detail := v_fail || ' pasadas de reader_detect() fallaron en 3 h. Último error: '
              || public.reader_alert_esc(coalesce(v_msg, 'sin mensaje')) || '.';
    return next;
  end if;

  -- Un aviso por caso nuevo de «Por revisar».
  for r in
    select i.id, i.kind, i.subject, i.sender_domain, i.emails, i.installs, i.first_seen, i.last_seen,
           coalesce(b.name, i.sender_domain, 'Banco sin identificar') as bank
    from public.reader_inbox i
    left join public.reader_banks b on b.id = i.bank_id
    where i.status = 'new'
    order by i.last_seen desc
    limit 25
  loop
    code := 'reader:' || r.id;
    title := case r.kind
               when 'format_change' then r.bank || ': cambió el formato de sus correos'
               when 'new_bank'      then 'Banco no contemplado: ' || r.bank
               else r.bank || ': plantilla de correo que ningún lector entiende' end;
    detail := coalesce(nullif(public.reader_alert_esc(r.subject), '') || '. ', '')
              || r.emails || ' correos de ' || r.installs || ' personas ('
              || to_char(r.first_seen, 'DD/MM') || ' – ' || to_char(r.last_seen, 'DD/MM') || '). '
              || '<a href="' || v_url || '" style="color:#0a66c2">Abrir Por revisar</a>';
    return next;
  end loop;
end;
$$;
revoke all on function public.analytics_alert_checks() from public, anon, authenticated;

-- Para ver qué avisaría ahora mismo (sin mandar nada):
--   select * from public.analytics_alert_checks();

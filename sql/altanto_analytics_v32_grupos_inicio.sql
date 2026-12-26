-- ============================================================
-- AlTanto · Analítica de uso v32: Testers 3, Prueba e inicio de cada grupo
-- ============================================================
-- Corre esto DESPUÉS de v30, en el proyecto de analítica
-- (`Agrupay_Analytics`). Idempotente: se puede volver a correr entero y no
-- pisa una fecha de inicio ya cambiada desde el panel.
--
-- Qué cambia
-- 1. Grupos nuevos: «Testers 3» (de prueba, cuenta en Hipótesis) y «Prueba»
--    (sesiones raras, emuladores, instalaciones viejas del equipo), que queda
--    fuera del filtro por defecto, igual que Admin. Nadie se mueve solo.
-- 2. `analytics_groups.starts_on`: cuándo empezó cada grupo. Es una
--    referencia aproximada para la lista de Testers y la Bitácora; el día 1 de
--    cada persona sigue siendo `analytics_testers.test_start` o su primer día.

alter table public.analytics_groups add column if not exists starts_on date;

insert into public.analytics_groups (id, label, ord, is_test, default_off) values
  ('tester3', 'Testers 3', 3, true,  false),
  ('prueba',  'Prueba',    5, false, true)
on conflict (id) do nothing;

-- Orden: Testers 1, 2, 3, Otros, Prueba, Admin.
update public.analytics_groups set ord = 4 where id = 'otros' and ord = 3;
update public.analytics_groups set ord = 6 where id = 'admin' and ord = 4;

-- Fechas aproximadas que dio el equipo; Testers 3 todavía no tiene.
update public.analytics_groups set starts_on = date '2026-10-21' where id = 'tester1' and starts_on is null;
update public.analytics_groups set starts_on = date '2026-12-03' where id = 'tester2' and starts_on is null;

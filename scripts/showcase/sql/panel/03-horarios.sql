-- Demo del panel «Aura Estética» (fase 17, D35) · 3/4: horarios.
-- Ventanas `open` con RRULE en hora de pared de Europe/Madrid (fase 08, D26). La primera
-- ocurrencia es de hace ~7 meses: así el Inicio calcula la ocupación de todo el historial.
-- Uso e idempotencia: como 01-empresa.sql; borra y vuelve a crear los horarios.
--
--   Empresa (Salamanca y Chamberí)   L–V 10:00–20:00 · S 10:00–14:00
--   Pozuelo (horario propio)          M–S 9:30–19:00, con pausa de 14:00 a 15:00
--   Cierres                           festivos y una formación del equipo hace 3 semanas

begin;

delete from public.availability_events where company_id = '80000000-0000-4000-a000-000000000001';

with start as (
  -- Lunes de hace unos 210 días (la simulación de reservas empieza hace 180).
  select date_trunc('week', (now() at time zone 'Europe/Madrid')::date - 210)::date as monday
)
insert into public.availability_events (
  id, company_id, branch_id, kind, title, notes, color, starts_at, ends_at, all_day, timezone, rrule, service_ids, capacity_override
)
select e.id::uuid, '80000000-0000-4000-a000-000000000001', e.branch::uuid, e.kind::public.availability_kind, e.title, null, e.color,
       ((start.monday + e.day_offset) + e.t_from) at time zone 'Europe/Madrid',
       ((start.monday + e.day_offset) + e.t_to) at time zone 'Europe/Madrid',
       false, 'Europe/Madrid', e.rrule, null, null
from start, (values
  ('86000000-0000-4000-a000-000000000001', null, 'open', 'Horario de lunes a viernes', '#8a5a44', 0,
   time '10:00', time '20:00', 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'),
  ('86000000-0000-4000-a000-000000000002', null, 'open', 'Sábados', '#c99a7d', 5,
   time '10:00', time '14:00', 'FREQ=WEEKLY;BYDAY=SA'),
  ('86000000-0000-4000-a000-000000000003', '81000000-0000-4000-a000-000000000003', 'open', 'Pozuelo', '#8a5a44', 1,
   time '09:30', time '19:00', 'FREQ=WEEKLY;BYDAY=TU,WE,TH,FR,SA'),
  ('86000000-0000-4000-a000-000000000004', '81000000-0000-4000-a000-000000000003', 'closed', 'Pausa de mediodía', null, 1,
   time '14:00', time '15:00', 'FREQ=WEEKLY;BYDAY=TU,WE,TH,FR,SA')
) e(id, branch, kind, title, color, day_offset, t_from, t_to, rrule);

-- Cierres puntuales: festivos fijos y una formación del equipo (relativa a hoy).
insert into public.availability_events (
  id, company_id, branch_id, kind, title, notes, color, starts_at, ends_at, all_day, timezone, rrule, service_ids, capacity_override
)
values
  ('86000000-0000-4000-a000-000000000011', '80000000-0000-4000-a000-000000000001', null, 'closed', 'Navidad', null, null,
   timestamp '2026-12-25 00:00' at time zone 'Europe/Madrid', timestamp '2026-12-26 00:00' at time zone 'Europe/Madrid',
   true, 'Europe/Madrid', null, null, null),
  ('86000000-0000-4000-a000-000000000012', '80000000-0000-4000-a000-000000000001', null, 'closed', 'Año Nuevo', null, null,
   timestamp '2027-01-01 00:00' at time zone 'Europe/Madrid', timestamp '2027-01-02 00:00' at time zone 'Europe/Madrid',
   true, 'Europe/Madrid', null, null, null),
  ('86000000-0000-4000-a000-000000000013', '80000000-0000-4000-a000-000000000001', '81000000-0000-4000-a000-000000000003',
   'closed', 'Formación del equipo', 'Curso de aparatología láser.', null,
   ((now() at time zone 'Europe/Madrid')::date - 21)::timestamp at time zone 'Europe/Madrid',
   ((now() at time zone 'Europe/Madrid')::date - 20)::timestamp at time zone 'Europe/Madrid',
   true, 'Europe/Madrid', null, null, null);

commit;

select kind, title, rrule from public.availability_events
where company_id = '80000000-0000-4000-a000-000000000001' order by kind desc, starts_at;

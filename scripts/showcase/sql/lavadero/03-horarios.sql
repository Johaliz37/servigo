-- Sitio de muestra «Brillo Car Wash» (fase 16, D34) · 3/4: horarios.
-- Ventanas `open` con RRULE en hora de pared de Europe/Madrid (fase 08, D26) y festivos.
-- Uso e idempotencia: como 01-empresa.sql; este script borra y vuelve a crear los horarios.
--
--   Lunes a viernes   8:30 – 14:00 y 16:00 – 20:00 (todos los servicios)
--   Sábado            9:00 – 14:00
--   El tratamiento cerámico (5 h) solo cabe en las mañanas: el motor no ofrece cupos que no
--   quepan enteros en una ventana.

begin;

delete from public.availability_events where company_id = '60000000-0000-4000-a000-000000000001';

insert into public.availability_events (
  id, company_id, branch_id, kind, title, notes, color, starts_at, ends_at, all_day, timezone, rrule, service_ids, capacity_override
)
values
  ('66000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', null, 'open',
   'Mañanas', null, '#0ea5e9',
   timestamp '2026-01-05 08:30' at time zone 'Europe/Madrid', timestamp '2026-01-05 14:00' at time zone 'Europe/Madrid',
   false, 'Europe/Madrid', 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', null, null),
  ('66000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', null, 'open',
   'Tardes', null, '#0ea5e9',
   timestamp '2026-01-05 16:00' at time zone 'Europe/Madrid', timestamp '2026-01-05 20:00' at time zone 'Europe/Madrid',
   false, 'Europe/Madrid', 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', null, null),
  ('66000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000001', null, 'open',
   'Sábados', null, '#f97316',
   timestamp '2026-01-10 09:00' at time zone 'Europe/Madrid', timestamp '2026-01-10 14:00' at time zone 'Europe/Madrid',
   false, 'Europe/Madrid', 'FREQ=WEEKLY;BYDAY=SA', null, null),
  -- Festivos.
  ('66000000-0000-4000-a000-000000000011', '60000000-0000-4000-a000-000000000001', null, 'closed',
   'Navidad', null, null,
   timestamp '2026-12-25 00:00' at time zone 'Europe/Madrid', timestamp '2026-12-26 00:00' at time zone 'Europe/Madrid',
   true, 'Europe/Madrid', null, null, null),
  ('66000000-0000-4000-a000-000000000012', '60000000-0000-4000-a000-000000000001', null, 'closed',
   'Año Nuevo', null, null,
   timestamp '2027-01-01 00:00' at time zone 'Europe/Madrid', timestamp '2027-01-02 00:00' at time zone 'Europe/Madrid',
   true, 'Europe/Madrid', null, null, null),
  ('66000000-0000-4000-a000-000000000013', '60000000-0000-4000-a000-000000000001', null, 'closed',
   'Reyes', null, null,
   timestamp '2027-01-06 00:00' at time zone 'Europe/Madrid', timestamp '2027-01-07 00:00' at time zone 'Europe/Madrid',
   true, 'Europe/Madrid', null, null, null);

commit;

select kind, title, rrule from public.availability_events
where company_id = '60000000-0000-4000-a000-000000000001' order by kind desc, starts_at;

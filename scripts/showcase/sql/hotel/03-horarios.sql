-- Sitio de muestra «Hotel Mirador del Turia» (fase 16, D34) · 3/4: horarios.
-- Ventanas `open` con RRULE en hora de pared de Europe/Madrid (fase 08, D26), una por servicio
-- (`service_ids`), más cierres puntuales. Uso e idempotencia: como 01-empresa.sql; este script
-- borra y vuelve a crear los horarios de la empresa.
--
--   Habitaciones   todos los días, entrada 15:00 → salida 11:00 del día siguiente (un solo cupo
--                  por día: la estancia dura 20 h y la ventana termina a las 11:00).
--   Spa            todos los días, 10:00 – 21:00.
--   Restaurante    martes a sábado, 20:00 – 23:00.

begin;

delete from public.availability_events where company_id = '50000000-0000-4000-a000-000000000001';

insert into public.availability_events (
  id, company_id, branch_id, kind, title, notes, color, starts_at, ends_at, all_day, timezone, rrule, service_ids, capacity_override
)
values
  ('56000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000001', null, 'open',
   'Habitaciones: check-in 15:00, check-out 11:00', null, '#c8a165',
   timestamp '2026-01-05 15:00' at time zone 'Europe/Madrid', timestamp '2026-01-06 11:00' at time zone 'Europe/Madrid',
   false, 'Europe/Madrid', 'FREQ=DAILY',
   array['52000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000002']::uuid[], null),
  ('56000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000001', null, 'open',
   'Spa', null, '#2bb3c0',
   timestamp '2026-01-05 10:00' at time zone 'Europe/Madrid', timestamp '2026-01-05 21:00' at time zone 'Europe/Madrid',
   false, 'Europe/Madrid', 'FREQ=DAILY',
   array['52000000-0000-4000-a000-000000000003']::uuid[], null),
  ('56000000-0000-4000-a000-000000000003', '50000000-0000-4000-a000-000000000001', null, 'open',
   'Restaurante', null, '#8e2f3c',
   timestamp '2026-01-06 20:00' at time zone 'Europe/Madrid', timestamp '2026-01-06 23:00' at time zone 'Europe/Madrid',
   false, 'Europe/Madrid', 'FREQ=WEEKLY;BYDAY=TU,WE,TH,FR,SA',
   array['52000000-0000-4000-a000-000000000004']::uuid[], null),
  -- Cierres puntuales.
  ('56000000-0000-4000-a000-000000000011', '50000000-0000-4000-a000-000000000001', null, 'closed',
   'Nochebuena: restaurante cerrado', null, null,
   timestamp '2026-12-24 00:00' at time zone 'Europe/Madrid', timestamp '2026-12-25 00:00' at time zone 'Europe/Madrid',
   true, 'Europe/Madrid', null, array['52000000-0000-4000-a000-000000000004']::uuid[], null),
  ('56000000-0000-4000-a000-000000000012', '50000000-0000-4000-a000-000000000001', null, 'closed',
   'Revisión anual del spa', 'Mantenimiento de la piscina y la sauna.', null,
   timestamp '2027-01-12 00:00' at time zone 'Europe/Madrid', timestamp '2027-01-14 00:00' at time zone 'Europe/Madrid',
   true, 'Europe/Madrid', null, array['52000000-0000-4000-a000-000000000003']::uuid[], null);

commit;

select kind, title, rrule from public.availability_events
where company_id = '50000000-0000-4000-a000-000000000001' order by kind desc, title;

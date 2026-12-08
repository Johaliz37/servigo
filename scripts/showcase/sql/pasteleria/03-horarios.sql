-- Sitio de muestra «Dulce Arte Pastelería» (fase 16, D34) · 3/4: horarios.
-- Ventanas `open` con RRULE en hora de pared de America/Bogota (fase 08, D26), una por servicio
-- (`service_ids`), y festivos. Uso e idempotencia: como 01-empresa.sql; este script borra y
-- vuelve a crear los horarios.
--
--   Recogida de tortas   martes a sábado 10:00 – 19:00, domingo 10:00 – 14:00 (cada 15 min)
--   Taller               sábado 10:00 – 12:00 y miércoles 18:00 – 20:00 (8 cupos)
--   Degustación          jueves y viernes 15:00 – 18:00 (una pareja a la vez)
--   Lunes cerrado.

begin;

delete from public.availability_events where company_id = '70000000-0000-4000-a000-000000000001';

insert into public.availability_events (
  id, company_id, branch_id, kind, title, notes, color, starts_at, ends_at, all_day, timezone, rrule, service_ids, capacity_override
)
values
  ('76000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001', null, 'open',
   'Recogida de pedidos', null, '#9d174d',
   timestamp '2026-01-06 10:00' at time zone 'America/Bogota', timestamp '2026-01-06 19:00' at time zone 'America/Bogota',
   false, 'America/Bogota', 'FREQ=WEEKLY;BYDAY=TU,WE,TH,FR,SA',
   array['72000000-0000-4000-a000-000000000001']::uuid[], null),
  ('76000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', null, 'open',
   'Recogida de pedidos (domingo)', null, '#9d174d',
   timestamp '2026-01-11 10:00' at time zone 'America/Bogota', timestamp '2026-01-11 14:00' at time zone 'America/Bogota',
   false, 'America/Bogota', 'FREQ=WEEKLY;BYDAY=SU',
   array['72000000-0000-4000-a000-000000000001']::uuid[], null),
  ('76000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000000001', null, 'open',
   'Taller del sábado', null, '#f4a6b8',
   timestamp '2026-01-10 10:00' at time zone 'America/Bogota', timestamp '2026-01-10 12:00' at time zone 'America/Bogota',
   false, 'America/Bogota', 'FREQ=WEEKLY;BYDAY=SA',
   array['72000000-0000-4000-a000-000000000002']::uuid[], null),
  ('76000000-0000-4000-a000-000000000004', '70000000-0000-4000-a000-000000000001', null, 'open',
   'Taller del miércoles', null, '#f4a6b8',
   timestamp '2026-01-07 18:00' at time zone 'America/Bogota', timestamp '2026-01-07 20:00' at time zone 'America/Bogota',
   false, 'America/Bogota', 'FREQ=WEEKLY;BYDAY=WE',
   array['72000000-0000-4000-a000-000000000002']::uuid[], null),
  ('76000000-0000-4000-a000-000000000005', '70000000-0000-4000-a000-000000000001', null, 'open',
   'Degustaciones', null, '#7a5c66',
   timestamp '2026-01-08 15:00' at time zone 'America/Bogota', timestamp '2026-01-08 18:00' at time zone 'America/Bogota',
   false, 'America/Bogota', 'FREQ=WEEKLY;BYDAY=TH,FR',
   array['72000000-0000-4000-a000-000000000003']::uuid[], null),
  -- Festivos.
  ('76000000-0000-4000-a000-000000000011', '70000000-0000-4000-a000-000000000001', null, 'closed',
   'Navidad', null, null,
   timestamp '2026-12-25 00:00' at time zone 'America/Bogota', timestamp '2026-12-26 00:00' at time zone 'America/Bogota',
   true, 'America/Bogota', null, null, null),
  ('76000000-0000-4000-a000-000000000012', '70000000-0000-4000-a000-000000000001', null, 'closed',
   'Año Nuevo', null, null,
   timestamp '2027-01-01 00:00' at time zone 'America/Bogota', timestamp '2027-01-02 00:00' at time zone 'America/Bogota',
   true, 'America/Bogota', null, null, null);

commit;

select kind, title, rrule from public.availability_events
where company_id = '70000000-0000-4000-a000-000000000001' order by kind desc, starts_at;

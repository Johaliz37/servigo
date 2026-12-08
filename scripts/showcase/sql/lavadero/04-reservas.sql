-- Sitio de muestra «Brillo Car Wash» (fase 16, D34) · 4/4: simulación de reservas.
-- Borra TODAS las reservas y clientes de la muestra (también las de prueba de los visitantes)
-- y crea unas 28 reservas relativas a hoy: las de los últimos 13 días como completadas, no
-- presentadas o canceladas, y las de los próximos 13 días como confirmadas o pendientes
-- (sin domingos). Ejecútalo de nuevo para limpiar y renovar la simulación.
--
-- Las reservas pasan por `create_booking_core` (precios de effective_catalog, descuentos y
-- complementos, D24); luego se ajustan el estado, el origen y la fecha de creación. Los clientes
-- son inventados: teléfonos con el prefijo +999 (sin asignar), correos en example.com y
-- matrículas inventadas. Uso: como 01-empresa.sql. Respeta el tope diario (como mucho 3 por día).

begin;

delete from public.bookings where company_id = '60000000-0000-4000-a000-000000000001';
delete from public.customers where company_id = '60000000-0000-4000-a000-000000000001';

-- Crea una reserva y la deja en su estado final. `p.day` = días desde hoy (zona de la empresa);
-- si cae en un día cerrado (`p.closed`, 0 = domingo), pasa al siguiente día abierto.
create or replace function pg_temp.sim_booking(p jsonb) returns void
language plpgsql as $$
declare
  v_company public.companies;
  v_day date;
  v_start timestamptz;
  v_status text := p ->> 'status';
  v_source text := coalesce(p ->> 'source', 'web');
  v_res jsonb;
begin
  select * into v_company from public.companies where id = (p ->> 'company')::uuid;
  v_day := (now() at time zone v_company.timezone)::date + (p ->> 'day')::int;
  while coalesce(p -> 'closed', '[]'::jsonb) @> to_jsonb(extract(dow from v_day)::int) loop
    v_day := v_day + 1;
  end loop;
  v_start := (v_day + (p ->> 'time')::time) at time zone v_company.timezone;
  v_res := public.create_booking_core(
    jsonb_build_object(
      'company_id', p ->> 'company', 'branch_id', p ->> 'branch', 'service_id', p ->> 'service',
      'starts_at', v_start, 'capacity', 1000,
      'customer', p -> 'customer', 'items', coalesce(p -> 'items', '[]'::jsonb),
      'answers', coalesce(p -> 'answers', '[]'::jsonb),
      'status', case when v_status = 'pending' then 'pending' else 'confirmed' end),
    'admin', null, true);
  update public.bookings set
    status = v_status::public.booking_status,
    cancelled_at = case when v_status = 'cancelled' then least(now(), v_start - interval '2 days') end,
    cancel_reason = case when v_status = 'cancelled' then 'El cliente cambió de planes' end,
    source = v_source,
    privacy_consent_at = case when v_source = 'web' then least(now(), v_start - make_interval(days => 3 + abs((p ->> 'day')::int) % 9)) end,
    created_at = least(now(), v_start - make_interval(days => 3 + abs((p ->> 'day')::int) % 9))
  where id = (v_res ->> 'id')::uuid;
  update public.booking_events set created_at = (select b.created_at from public.bookings b where b.id = (v_res ->> 'id')::uuid)
  where booking_id = (v_res ->> 'id')::uuid;
end;
$$;

-- Servicios: E = express, C = completo, I = integral, K = cerámico. Complementos: SUV,
-- TAP tapicería, AMB ambientador, CER cera. Respuestas obligatorias: matrícula y tipo de vehículo.
with
  svc(k, id) as (values
    ('E', '62000000-0000-4000-a000-000000000001'), ('C', '62000000-0000-4000-a000-000000000002'),
    ('I', '62000000-0000-4000-a000-000000000003'), ('K', '62000000-0000-4000-a000-000000000004')),
  prod(k, id) as (values
    ('SUV', '62000000-0000-4000-a000-000000000011'), ('TAP', '62000000-0000-4000-a000-000000000012'),
    ('AMB', '62000000-0000-4000-a000-000000000013'), ('CER', '62000000-0000-4000-a000-000000000014')),
  cust(n, name, email, plate, model, kind) as (values
    (1, 'Antonio Romero', 'antonio.romero@example.com', '4821 KLM', 'Seat León', 'turismo'),
    (2, 'Rocío Jiménez', 'rocio.jimenez@example.com', '7310 HBD', 'Toyota RAV4', 'suv'),
    (3, 'Manuel Vázquez', 'manuel.vazquez@example.com', '2958 JTR', 'Volkswagen Golf', 'turismo'),
    (4, 'Lucía Benítez', 'lucia.benitez@example.com', '6604 LPX', 'Peugeot 3008', 'suv'),
    (5, 'Francisco Muñoz', 'francisco.munoz@example.com', '1187 GZN', 'Renault Clio', 'turismo'),
    (6, 'Carmen Ortiz', 'carmen.ortiz@example.com', '9042 MCV', 'Citroën Berlingo', 'furgoneta'),
    (7, 'Álvaro Delgado', 'alvaro.delgado@example.com', '3375 KFS', 'BMW Serie 3', 'turismo'),
    (8, 'Pilar Castro', 'pilar.castro@example.com', '5529 JXW', 'Kia Sportage', 'suv'),
    (9, 'José Luis Prieto', 'joseluis.prieto@example.com', '8816 LBR', 'Mercedes Clase C', 'turismo'),
    (10, 'Inés Molina', 'ines.molina@example.com', '2240 HNP', 'Ford S-Max', 'monovolumen'),
    (11, 'Raúl Herrera', 'raul.herrera@example.com', '6693 KDT', 'Audi A4', 'turismo'),
    (12, 'Marta Reyes', 'marta.reyes@example.com', '4407 MGS', 'Dacia Duster', 'suv')),
  plan(day, at, s, c, status, source, items) as (values
    (-13, '09:00', 'C', 1, 'completed', 'web', 'AMB:1'),
    (-13, '17:00', 'E', 2, 'completed', 'web', 'SUV:1'),
    (-12, '08:30', 'I', 3, 'completed', 'web', 'TAP:1'),
    (-11, '10:00', 'E', 5, 'completed', 'admin', ''),
    (-11, '18:00', 'C', 4, 'completed', 'web', 'SUV:1'),
    (-10, '09:00', 'K', 7, 'completed', 'web', ''),
    (-9, '16:30', 'C', 6, 'no_show', 'web', ''),
    (-8, '11:00', 'E', 9, 'completed', 'web', 'CER:1'),
    (-7, '09:30', 'C', 8, 'completed', 'web', 'SUV:1,AMB:2'),
    (-7, '17:30', 'E', 10, 'cancelled', 'web', ''),
    (-6, '08:30', 'I', 11, 'completed', 'admin', ''),
    (-5, '12:00', 'C', 12, 'completed', 'web', 'SUV:1,TAP:1'),
    (-4, '16:00', 'E', 1, 'completed', 'web', ''),
    (-3, '10:30', 'C', 3, 'completed', 'web', 'AMB:1'),
    (-2, '09:00', 'E', 2, 'completed', 'web', 'SUV:1'),
    (-1, '17:00', 'C', 5, 'completed', 'web', ''),
    (1, '09:00', 'C', 4, 'confirmed', 'web', 'SUV:1'),
    (1, '16:30', 'E', 7, 'pending', 'web', ''),
    (2, '08:30', 'K', 9, 'confirmed', 'web', ''),
    (3, '10:00', 'C', 11, 'confirmed', 'web', 'TAP:1'),
    (3, '18:00', 'E', 6, 'pending', 'web', ''),
    (4, '09:30', 'I', 8, 'confirmed', 'admin', 'SUV:1'),
    (5, '11:00', 'E', 12, 'cancelled', 'web', 'SUV:1'),
    (6, '17:00', 'C', 10, 'pending', 'web', 'AMB:1'),
    (8, '09:00', 'C', 1, 'confirmed', 'web', ''),
    (9, '16:00', 'E', 3, 'confirmed', 'web', 'CER:2'),
    (11, '08:30', 'I', 2, 'pending', 'web', 'SUV:1,TAP:1'),
    (13, '10:30', 'C', 5, 'confirmed', 'web', '')
  )
select count(*) as reservas_creadas from (
select pg_temp.sim_booking(jsonb_build_object(
  'company', '60000000-0000-4000-a000-000000000001',
  'branch', '61000000-0000-4000-a000-000000000001',
  'closed', jsonb_build_array(0),
  'service', svc.id, 'day', plan.day, 'time', plan.at, 'status', plan.status, 'source', plan.source,
  'customer', jsonb_build_object('name', cust.name, 'email', cust.email,
                                 'phone', '+99900001' || lpad(cust.n::text, 3, '0')),
  'answers', jsonb_build_array(
    jsonb_build_object('field_id', '65000000-0000-4000-a000-000000000001', 'value', cust.plate),
    jsonb_build_object('field_id', '65000000-0000-4000-a000-000000000002', 'value', cust.model),
    jsonb_build_object('field_id', '65000000-0000-4000-a000-000000000003', 'value', cust.kind)),
  'items', coalesce((
    select jsonb_agg(jsonb_build_object('product_id', prod.id, 'quantity', split_part(x, ':', 2)::int))
    from unnest(string_to_array(nullif(plan.items, ''), ',')) x
    join prod on prod.k = split_part(x, ':', 1)), '[]'::jsonb)
))
from plan join svc on svc.k = plan.s join cust on cust.n = plan.c
order by plan.day, plan.at
) created;

commit;

select status, count(*) from public.bookings
where company_id = '60000000-0000-4000-a000-000000000001' group by status order by status;

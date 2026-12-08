-- Sitio de muestra «Hotel Mirador del Turia» (fase 16, D34) · 4/4: simulación de reservas.
-- Borra TODAS las reservas y clientes de la muestra (también las de prueba de los visitantes)
-- y crea unas 28 reservas relativas a hoy: las de los últimos 13 días como completadas, no
-- presentadas o canceladas, y las de los próximos 13 días como confirmadas o pendientes.
-- Ejecútalo de nuevo para limpiar y renovar la simulación (se recomienda una vez al mes).
--
-- Las reservas pasan por `create_booking_core` (precios de effective_catalog y complementos,
-- D24); luego se ajustan el estado, el origen y la fecha de creación. Los clientes son
-- inventados: teléfonos con el prefijo +999 (sin asignar) y correos en example.com.
-- Uso: como 01-empresa.sql. Respeta el tope diario de la muestra (como mucho 3 por día).

begin;

delete from public.bookings where company_id = '50000000-0000-4000-a000-000000000001';
delete from public.customers where company_id = '50000000-0000-4000-a000-000000000001';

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

-- Servicios: D = doble, S = suite, P = spa, C = cena. Complementos: DES desayuno, PAR parking,
-- LAT late check-out, CAM cama supletoria, CAV cava. `n` = número de personas (campo obligatorio).
with
  svc(k, id) as (values
    ('D', '52000000-0000-4000-a000-000000000001'), ('S', '52000000-0000-4000-a000-000000000002'),
    ('P', '52000000-0000-4000-a000-000000000003'), ('C', '52000000-0000-4000-a000-000000000004')),
  prod(k, id) as (values
    ('DES', '52000000-0000-4000-a000-000000000011'), ('PAR', '52000000-0000-4000-a000-000000000012'),
    ('LAT', '52000000-0000-4000-a000-000000000013'), ('CAM', '52000000-0000-4000-a000-000000000014'),
    ('CAV', '52000000-0000-4000-a000-000000000015')),
  cust(n, name, email) as (values
    (1, 'Laura Martínez', 'laura.martinez@example.com'), (2, 'Pablo Ortega', 'pablo.ortega@example.com'),
    (3, 'Claire Dubois', 'claire.dubois@example.com'), (4, 'Marco Rossi', 'marco.rossi@example.com'),
    (5, 'Elena Navarro', 'elena.navarro@example.com'), (6, 'Javier Ruiz', 'javier.ruiz@example.com'),
    (7, 'Sofía Herrera', 'sofia.herrera@example.com'), (8, 'Thomas Becker', 'thomas.becker@example.com'),
    (9, 'Irene Castillo', 'irene.castillo@example.com'), (10, 'David Moreno', 'david.moreno@example.com'),
    (11, 'Nuria Vidal', 'nuria.vidal@example.com'), (12, 'Hugo Sanz', 'hugo.sanz@example.com')),
  plan(day, at, s, c, status, source, n, items) as (values
    (-13, '15:00', 'D', 1, 'completed', 'web', 2, 'DES:2'),
    (-12, '10:30', 'P', 2, 'completed', 'web', 2, ''),
    (-12, '15:00', 'S', 3, 'completed', 'web', 2, 'CAV:1'),
    (-11, '20:30', 'C', 4, 'completed', 'admin', 2, ''),
    (-10, '15:00', 'D', 5, 'completed', 'web', 2, 'PAR:1'),
    (-9, '11:00', 'P', 6, 'no_show', 'web', 1, ''),
    (-8, '15:00', 'D', 7, 'cancelled', 'web', 2, ''),
    (-7, '15:00', 'D', 8, 'completed', 'web', 2, 'DES:2,LAT:1'),
    (-7, '20:00', 'C', 9, 'completed', 'admin', 4, ''),
    (-6, '17:00', 'P', 10, 'completed', 'web', 2, ''),
    (-5, '15:00', 'S', 11, 'completed', 'web', 2, 'DES:2'),
    (-4, '15:00', 'D', 12, 'completed', 'web', 3, 'CAM:1'),
    (-3, '20:30', 'C', 1, 'completed', 'web', 2, ''),
    (-2, '15:00', 'D', 2, 'completed', 'web', 2, ''),
    (-1, '12:00', 'P', 3, 'completed', 'web', 2, ''),
    (1, '15:00', 'D', 5, 'confirmed', 'web', 2, 'DES:2'),
    (1, '18:00', 'P', 6, 'confirmed', 'web', 2, ''),
    (2, '15:00', 'S', 7, 'confirmed', 'web', 2, 'CAV:1,PAR:1'),
    (3, '20:00', 'C', 8, 'pending', 'admin', 6, ''),
    (4, '15:00', 'D', 9, 'confirmed', 'web', 2, ''),
    (5, '10:30', 'P', 10, 'cancelled', 'web', 1, ''),
    (6, '15:00', 'D', 11, 'confirmed', 'web', 2, 'PAR:1'),
    (7, '15:00', 'S', 12, 'pending', 'web', 2, ''),
    (9, '15:00', 'D', 1, 'confirmed', 'web', 2, 'DES:2'),
    (10, '19:00', 'P', 4, 'confirmed', 'web', 2, ''),
    (12, '15:00', 'D', 3, 'confirmed', 'web', 3, 'CAM:1'),
    (13, '20:30', 'C', 2, 'confirmed', 'web', 2, '')
  )
select count(*) as reservas_creadas from (
select pg_temp.sim_booking(jsonb_build_object(
  'company', '50000000-0000-4000-a000-000000000001',
  'branch', '51000000-0000-4000-a000-000000000001',
  'service', svc.id, 'day', plan.day, 'time', plan.at, 'status', plan.status, 'source', plan.source,
  'customer', jsonb_build_object('name', cust.name, 'email', cust.email,
                                 'phone', '+99900000' || lpad(cust.n::text, 4, '0')),
  'answers', jsonb_build_array(jsonb_build_object('field_id', '55000000-0000-4000-a000-000000000001', 'value', plan.n)),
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
where company_id = '50000000-0000-4000-a000-000000000001' group by status order by status;

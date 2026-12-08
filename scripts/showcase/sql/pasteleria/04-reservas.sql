-- Sitio de muestra «Dulce Arte Pastelería» (fase 16, D34) · 4/4: simulación de reservas.
-- Borra TODAS las reservas y clientes de la muestra (también las de prueba de los visitantes)
-- y crea unas 27 reservas relativas a hoy: las de los últimos 13 días como completadas, no
-- presentadas o canceladas, y las de los próximos 13 días como confirmadas o pendientes
-- (sin lunes). Ejecútalo de nuevo para limpiar y renovar la simulación.
--
-- Las reservas pasan por `create_booking_core` (precios de effective_catalog, descuentos y
-- complementos, D24); luego se ajustan el estado, el origen y la fecha de creación. Los clientes
-- son inventados: teléfonos con el prefijo +999 (sin asignar) y correos en example.com.
-- Uso: como 01-empresa.sql. Respeta el tope diario (como mucho 3 por día).

begin;

delete from public.bookings where company_id = '70000000-0000-4000-a000-000000000001';
delete from public.customers where company_id = '70000000-0000-4000-a000-000000000001';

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

-- Servicios: T = torta (recogida), W = taller, G = degustación. Complementos: CUP cupcakes,
-- MAC macarons, BRO brownie, VEL velas, TAR tarjeta. `ans` según el servicio:
--   T → «sabor|porciones|mensaje»   W → nivel   G → días hasta el evento.
with
  svc(k, id) as (values
    ('T', '72000000-0000-4000-a000-000000000001'), ('W', '72000000-0000-4000-a000-000000000002'),
    ('G', '72000000-0000-4000-a000-000000000003')),
  prod(k, id) as (values
    ('BRO', '72000000-0000-4000-a000-000000000011'), ('CUP', '72000000-0000-4000-a000-000000000012'),
    ('VEL', '72000000-0000-4000-a000-000000000013'), ('TAR', '72000000-0000-4000-a000-000000000014'),
    ('MAC', '72000000-0000-4000-a000-000000000015')),
  cust(n, name, email) as (values
    (1, 'Juliana Restrepo', 'juliana.restrepo@example.com'), (2, 'Santiago Álvarez', 'santiago.alvarez@example.com'),
    (3, 'Manuela Cardona', 'manuela.cardona@example.com'), (4, 'Andrés Zapata', 'andres.zapata@example.com'),
    (5, 'Isabella Mejía', 'isabella.mejia@example.com'), (6, 'Felipe Londoño', 'felipe.londono@example.com'),
    (7, 'Sara Henao', 'sara.henao@example.com'), (8, 'Camilo Vélez', 'camilo.velez@example.com'),
    (9, 'Laura Echeverri', 'laura.echeverri@example.com'), (10, 'Mateo Ríos', 'mateo.rios@example.com'),
    (11, 'Natalia Uribe', 'natalia.uribe@example.com'), (12, 'Tomás Correa', 'tomas.correa@example.com')),
  plan(day, at, s, c, status, source, items, ans) as (values
    (-13, '11:00', 'T', 1, 'completed', 'web', 'VEL:1', 'chocolate|20|¡Feliz cumpleaños, Mati!'),
    (-12, '10:00', 'W', 2, 'completed', 'web', '', 'principiante'),
    (-12, '10:00', 'W', 3, 'completed', 'web', '', 'principiante'),
    (-11, '16:00', 'G', 4, 'completed', 'admin', 'MAC:1', '120'),
    (-10, '15:30', 'T', 5, 'completed', 'web', 'CUP:1,TAR:1', 'red-velvet|30|Felices 15, Sara'),
    (-9, '18:00', 'W', 6, 'no_show', 'web', '', 'intermedio'),
    (-8, '12:15', 'T', 7, 'completed', 'web', '', 'tres-leches|15|'),
    (-7, '17:45', 'T', 8, 'cancelled', 'web', 'VEL:1', 'vainilla|20|Feliz día, papá'),
    (-6, '11:30', 'T', 9, 'completed', 'admin', 'BRO:2', 'zanahoria|25|'),
    (-5, '10:00', 'W', 10, 'completed', 'web', '', 'principiante'),
    (-4, '16:30', 'T', 11, 'completed', 'web', 'MAC:1,TAR:1', 'chocolate|40|Feliz aniversario'),
    (-3, '15:00', 'G', 12, 'completed', 'web', '', '90'),
    (-2, '13:00', 'T', 1, 'completed', 'web', 'CUP:2', 'vainilla|15|Bienvenido, Emi'),
    (-1, '10:45', 'T', 3, 'completed', 'web', '', 'tres-leches|20|'),
    (2, '11:00', 'T', 2, 'confirmed', 'web', 'VEL:1,TAR:1', 'chocolate|25|¡Felices 30, Caro!'),
    (2, '16:00', 'G', 5, 'confirmed', 'web', '', '150'),
    (3, '18:00', 'W', 7, 'confirmed', 'web', '', 'intermedio'),
    (3, '18:00', 'W', 4, 'confirmed', 'web', '', 'principiante'),
    (4, '14:30', 'T', 6, 'pending', 'admin', 'CUP:1', 'red-velvet|30|'),
    (5, '10:00', 'W', 8, 'confirmed', 'web', '', 'principiante'),
    (5, '10:00', 'W', 9, 'confirmed', 'web', '', 'principiante'),
    (6, '12:00', 'T', 10, 'cancelled', 'web', '', 'zanahoria|15|'),
    (7, '17:00', 'T', 11, 'confirmed', 'web', 'MAC:2', 'vainilla|60|Feliz boda, Ana y Luis'),
    (9, '15:00', 'G', 12, 'pending', 'web', '', '200'),
    (10, '11:15', 'T', 1, 'confirmed', 'web', 'BRO:4', 'chocolate|20|'),
    (12, '10:00', 'W', 3, 'confirmed', 'web', '', 'intermedio'),
    (13, '15:45', 'T', 5, 'confirmed', 'web', 'VEL:1', 'tres-leches|25|Feliz cumple, abuela')
  )
select count(*) as reservas_creadas from (
select pg_temp.sim_booking(jsonb_build_object(
  'company', '70000000-0000-4000-a000-000000000001',
  'branch', '71000000-0000-4000-a000-000000000001',
  'closed', jsonb_build_array(1),
  'service', svc.id, 'day', plan.day, 'time', plan.at, 'status', plan.status, 'source', plan.source,
  'customer', jsonb_build_object('name', cust.name, 'email', cust.email,
                                 'phone', '+99900002' || lpad(cust.n::text, 3, '0')),
  'answers', case plan.s
    when 'T' then jsonb_build_array(
      jsonb_build_object('field_id', '75000000-0000-4000-a000-000000000001', 'value', split_part(plan.ans, '|', 1)),
      jsonb_build_object('field_id', '75000000-0000-4000-a000-000000000002', 'value', split_part(plan.ans, '|', 2)::int))
      || case when split_part(plan.ans, '|', 3) <> '' then jsonb_build_array(
           jsonb_build_object('field_id', '75000000-0000-4000-a000-000000000003', 'value', split_part(plan.ans, '|', 3)))
         else '[]'::jsonb end
    when 'W' then jsonb_build_array(
      jsonb_build_object('field_id', '75000000-0000-4000-a000-000000000005', 'value', plan.ans))
    else jsonb_build_array(
      jsonb_build_object('field_id', '75000000-0000-4000-a000-000000000006',
                         'value', to_char(current_date + plan.ans::int, 'YYYY-MM-DD')))
  end,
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
where company_id = '70000000-0000-4000-a000-000000000001' group by status order by status;

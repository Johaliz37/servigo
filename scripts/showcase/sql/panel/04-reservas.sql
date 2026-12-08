-- Demo del panel «Aura Estética» (fase 17, D35) · 4/4: historial de reservas para el Inicio.
-- Borra las reservas y clientes de la demo y genera ~2.000 reservas desde hace 180 días hasta
-- dentro de 14, relativas a hoy, para que todas las gráficas del Inicio tengan datos:
--   · crecimiento: los últimos 30 días ~15 % por encima de los 30 anteriores (flechas al alza);
--   · 3 sedes con volúmenes distintos (Salamanca > Chamberí > Pozuelo); sin domingos y Pozuelo
--     sin lunes; picos a media mañana y por la tarde (mapa de calor);
--   · servicios desiguales y complementos en ~25 % de las reservas (más vendidos);
--   · pasado: ~85 % completadas, ~7 % canceladas, ~3 % no presentadas; hoy y futuro:
--     confirmadas y pendientes (próximas de hoy y pendientes por confirmar);
--   · 350 clientes: 120 recurrentes desde el inicio y el resto nuevos a lo largo del periodo.
-- Determinista (setseed): el mismo día da los mismos datos. Las reservas se insertan directo
-- (sin create_booking_core) por velocidad; los precios salen del catálogo, sin descuentos.
-- Uso e idempotencia: como 01-empresa.sql.

begin;

delete from public.bookings where company_id = '80000000-0000-4000-a000-000000000001';
delete from public.customers where company_id = '80000000-0000-4000-a000-000000000001';

-- Clientes ficticios: teléfonos con el prefijo +999 (sin asignar) y correos en example.com.
insert into public.customers (id, company_id, name, phone, email)
select ('87000000-0000-4000-a000-' || lpad(i::text, 12, '0'))::uuid, '80000000-0000-4000-a000-000000000001',
       f.name || ' ' || l.name,
       '+9990003' || lpad(i::text, 4, '0'),
       lower(translate(f.name || '.' || l.name || i, 'áéíóúñÁÉÍÓÚÑ ', 'aeiounAEIOUN')) || '@example.com'
from generate_series(1, 350) i
join lateral (select (array['Lucía','María','Paula','Laura','Marta','Sara','Carmen','Ana','Julia','Elena','Irene',
  'Alba','Noelia','Cristina','Raquel','Silvia','Patricia','Beatriz','Rocío','Andrea','Claudia','Natalia','Sofía',
  'Inés','Teresa','Pilar','Javier','Carlos','David','Pablo'])[1 + (i % 30)] as name) f on true
join lateral (select (array['García','Martínez','López','Sánchez','Pérez','Gómez','Martín','Jiménez','Ruiz',
  'Hernández','Díaz','Moreno','Álvarez','Muñoz','Romero','Alonso','Gutiérrez','Navarro','Torres','Domínguez',
  'Vázquez','Ramos','Gil','Ramírez','Serrano','Blanco','Molina','Morales','Suárez','Ortega','Delgado','Castro',
  'Ortiz','Rubio','Marín','Sanz','Iglesias','Medina','Garrido','Cortés'])[1 + ((i * 7) % 40)] as name) l on true;

do $$
declare
  c_company constant uuid := '80000000-0000-4000-a000-000000000001';
  c_tz constant text := 'Europe/Madrid';
  v_today date := (now() at time zone c_tz)::date;
  -- Peso de cada servicio (repetido = más reservado).
  v_services uuid[] := array[
    '82000000-0000-4000-a000-000000000006','82000000-0000-4000-a000-000000000006','82000000-0000-4000-a000-000000000006',
    '82000000-0000-4000-a000-000000000006','82000000-0000-4000-a000-000000000001','82000000-0000-4000-a000-000000000001',
    '82000000-0000-4000-a000-000000000001','82000000-0000-4000-a000-000000000004','82000000-0000-4000-a000-000000000004',
    '82000000-0000-4000-a000-000000000004','82000000-0000-4000-a000-000000000007','82000000-0000-4000-a000-000000000007',
    '82000000-0000-4000-a000-000000000007','82000000-0000-4000-a000-000000000005','82000000-0000-4000-a000-000000000005',
    '82000000-0000-4000-a000-000000000009','82000000-0000-4000-a000-000000000009','82000000-0000-4000-a000-000000000002',
    '82000000-0000-4000-a000-000000000003','82000000-0000-4000-a000-000000000008']::uuid[];
  v_week text[] := array['10:00','10:30','11:00','11:00','11:30','11:30','12:00','12:30','13:00','16:00','16:30',
    '17:00','17:30','17:30','18:00','18:00','18:30','19:00'];
  v_sat text[] := array['10:00','10:30','11:00','11:00','11:30','12:00','12:30','13:00'];
  v_poz text[] := array['09:30','10:00','10:30','11:00','11:30','12:00','12:30','13:00','15:00','15:30','16:00',
    '16:30','17:00','17:30','18:00'];
  v_d int;
  v_day date;
  v_dow int;
  v_growth numeric;
  v_n int;
  v_b record;
  v_s record;
  v_service uuid;
  v_p record;
  v_time text;
  v_start timestamptz;
  v_created timestamptz;
  v_status public.booking_status;
  v_source text;
  v_cust public.customers;
  v_cust_idx int;
  v_new_max int;
  v_items_total numeric;
  v_qty int;
  v_id uuid;
  v_r double precision;
begin
  perform setseed(0.4217);
  for v_d in -180..14 loop
    v_day := v_today + v_d;
    v_dow := extract(dow from v_day)::int;
    continue when v_dow = 0;
    -- Crecimiento cuadrático: ~0,7 hace 6 meses → ~1,2 hoy (sin pasar de ahí en el futuro).
    v_growth := 0.7 + 0.5 * power(least(v_d + 180, 180) / 180.0, 2);
    -- Clientes nuevos que ya «existen» ese día (los 120 primeros son recurrentes desde el inicio).
    v_new_max := 120 + ceil(230 * (v_d + 180) / 194.0)::int;

    for v_b in
      select * from (values
        ('81000000-0000-4000-a000-000000000001'::uuid, 10.5, 'empresa'),
        ('81000000-0000-4000-a000-000000000002'::uuid, 7.0, 'empresa'),
        ('81000000-0000-4000-a000-000000000003'::uuid, 5.0, 'pozuelo')) x(id, base, horario)
    loop
      continue when v_b.horario = 'pozuelo' and v_dow = 1;
      continue when v_b.horario = 'pozuelo' and v_d = -21; -- formación del equipo (03-horarios.sql)
      v_n := floor(v_b.base * v_growth
                   * (case v_dow when 6 then 0.6 when 1 then 0.8 when 5 then 1.15 else 1 end)
                   * (0.75 + random() * 0.5))::int;
      -- El futuro se va llenando: cuanto más lejos, menos reservas hechas.
      if v_d > 0 then v_n := floor(v_n * greatest(0.2, 1 - v_d * 0.06))::int; end if;

      for k in 1..v_n loop
        v_time := case
          when v_b.horario = 'pozuelo' then v_poz[1 + floor(random() * array_length(v_poz, 1))::int]
          when v_dow = 6 then v_sat[1 + floor(random() * array_length(v_sat, 1))::int]
          else v_week[1 + floor(random() * array_length(v_week, 1))::int]
        end;
        v_start := (v_day + v_time::time) at time zone c_tz;

        -- El servicio se elige antes: un random() dentro del WHERE se evaluaría en cada fila.
        v_service := v_services[1 + floor(random() * array_length(v_services, 1))::int];
        select i.id, i.name, i.price, i.duration_minutes, i.buffer_before_minutes, i.buffer_after_minutes
          into v_s
        from public.catalog_items i
        where i.id = v_service;

        -- Cliente: 55 % recurrente, el resto entre los nuevos que ya llegaron.
        v_cust_idx := case when random() < 0.55 then 1 + floor(random() * 120)::int
                           else 121 + floor(random() * greatest(v_new_max - 120, 1))::int end;
        select * into v_cust from public.customers
        where id = ('87000000-0000-4000-a000-' || lpad(least(v_cust_idx, 350)::text, 12, '0'))::uuid;

        v_r := random();
        if v_start < now() then
          v_status := case when v_r < 0.07 then 'cancelled' when v_r < 0.10 then 'no_show'
                           when v_r < 0.11 and v_d > -3 then 'confirmed' else 'completed' end;
        else
          v_status := case when v_r < 0.06 then 'cancelled' when v_r < 0.32 then 'pending' else 'confirmed' end;
        end if;
        v_source := case when random() < 0.8 then 'web' else 'admin' end;
        v_created := least(now() - interval '5 minutes', v_start - make_interval(hours => 2 + floor(random() * 300)::int));

        v_id := gen_random_uuid();
        v_items_total := 0;
        -- Complemento en ~25 % de las reservas (si el servicio admite alguno).
        if random() < 0.25 then
          select p.id, p.name, p.price into v_p
          from public.service_products sp join public.catalog_items p on p.id = sp.product_id
          where sp.service_id = v_s.id
          order by random() limit 1;
          if found then
            v_qty := case when random() < 0.85 then 1 else 2 end;
            v_items_total := v_p.price * v_qty;
          end if;
        else
          v_p := null;
        end if;

        insert into public.bookings (
          id, company_id, branch_id, service_id, customer_id, status,
          starts_at, ends_at, block_starts_at, block_ends_at,
          customer_name, customer_phone, customer_email,
          service_name, service_price, service_discount, products_total, discount_total, total, currency, source,
          cancelled_at, cancel_reason, privacy_consent_at, created_at
        ) values (
          v_id, c_company, v_b.id, v_s.id, v_cust.id, v_status,
          v_start, v_start + make_interval(mins => v_s.duration_minutes),
          v_start - make_interval(mins => v_s.buffer_before_minutes),
          v_start + make_interval(mins => v_s.duration_minutes + v_s.buffer_after_minutes),
          v_cust.name, v_cust.phone, v_cust.email,
          v_s.name, v_s.price, 0, v_items_total, 0, v_s.price + v_items_total, 'EUR', v_source,
          case when v_status = 'cancelled' then least(now(), v_start - interval '1 day') end,
          case when v_status = 'cancelled' then 'La clienta no podía asistir' end,
          case when v_source = 'web' then v_created end,
          v_created
        );
        if v_items_total > 0 then
          insert into public.booking_items (company_id, booking_id, product_id, name, unit_price, discount, quantity, line_total)
          values (c_company, v_id, v_p.id, v_p.name, v_p.price, 0, v_qty, v_items_total);
        end if;
        insert into public.booking_events (company_id, booking_id, actor, action, payload, created_at)
        values (c_company, v_id, null, 'created', jsonb_build_object('source', v_source, 'status', v_status), v_created);
      end loop;
    end loop;
  end loop;
end;
$$;

commit;

select status, count(*) as reservas, sum(total) as importe from public.bookings
where company_id = '80000000-0000-4000-a000-000000000001' group by status order by status;

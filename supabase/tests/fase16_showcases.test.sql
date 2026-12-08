-- Fase 16 (D34): sitios de muestra de la landing. Tope diario de reservas (sin vencimiento),
-- lecturas públicas, consola, RLS y las 3 muestras que carga la semilla (scripts/showcase/sql).
begin;
select plan(23);

create temp table fx on commit drop as select tests.create_tenant('vitrina-co') as a;
alter table fx add column superadmin uuid, add column other jsonb, add column day date;
update fx set superadmin = tests.create_user('super16@test.local'),
              other = tests.create_tenant('demo16-demo'),
              day = current_date + 20;
insert into public.platform_admins (user_id) select superadmin from fx;
grant select on fx to authenticated, anon;

create function pg_temp.fx(p_key text) returns uuid language sql as $$ select (a ->> p_key)::uuid from fx $$;
grant execute on function pg_temp.fx(text) to authenticated, anon;

-- Reserva del panel forzada (sin cupos) a las `p_hour` del día de prueba, hora de la empresa.
create function pg_temp.book(p_hour int, p_phone text) returns jsonb language sql as $$
  select public.create_booking_core(jsonb_build_object(
    'company_id', pg_temp.fx('company'), 'branch_id', pg_temp.fx('b1'), 'service_id', pg_temp.fx('service'),
    'starts_at', ((select day from fx) + make_time(p_hour, 0, 0)) at time zone 'America/Bogota', 'capacity', 1,
    'customer', jsonb_build_object('name', 'Visitante', 'phone', p_phone)), 'admin', null, true) $$;

-- Antes de ser muestra ------------------------------------------------------------------------
select is(public.get_company_by_slug('vitrina-co') -> 'is_showcase', 'false'::jsonb, 'empresa normal: is_showcase = false');
select is(public.demo_limits(pg_temp.fx('b1'), current_date, current_date + 30), null, 'empresa normal: sin límites');

insert into public.platform_showcases (company_id, niche, description, daily_booking_limit, sort_order)
select pg_temp.fx('company'), 'Barbería', 'De prueba', 2, 99 from fx;

select is(public.get_company_by_slug('vitrina-co') -> 'is_showcase', 'true'::jsonb, 'muestra: is_showcase = true');
select ok(
  exists (select 1 from jsonb_array_elements(public.get_public_plans() -> 'showcases') s
          where s ->> 'slug' = 'vitrina-co' and s ->> 'niche' = 'Barbería'),
  'get_public_plans incluye la muestra');
select is(public.demo_limits(pg_temp.fx('b1'), current_date, current_date + 30) -> 'expires_at', 'null'::jsonb,
  'demo_limits: la muestra no vence');
select is((public.demo_limits(pg_temp.fx('b1'), current_date, current_date + 30) ->> 'max_daily')::int, 2,
  'demo_limits: tope diario de la muestra');

-- Tope diario --------------------------------------------------------------------------------
select lives_ok($$ select pg_temp.book(10, '+573001600001') $$, '1.ª reserva del día');
select lives_ok($$ select pg_temp.book(11, '+573001600002') $$, '2.ª reserva del día');
select throws_ok($$ select pg_temp.book(12, '+573001600003') $$, 'SV007',
  'Este sitio de ejemplo admite como máximo 2 reservas por día', 'la 3.ª reserva del día se rechaza');
select ok(
  public.demo_limits(pg_temp.fx('b1'), current_date, current_date + 30) -> 'full_days'
    ? to_char((select day from fx), 'YYYY-MM-DD'),
  'demo_limits: el día lleno sale en full_days');
update public.bookings set status = 'cancelled', cancelled_at = now()
where company_id = pg_temp.fx('company') and customer_phone = '+573001600002';
select lives_ok($$ select pg_temp.book(12, '+573001600006') $$, 'las canceladas no cuentan');
select lives_ok(
  $$ select public.create_booking_core(jsonb_build_object(
       'company_id', pg_temp.fx('company'), 'branch_id', pg_temp.fx('b1'), 'service_id', pg_temp.fx('service'),
       'starts_at', ((select day from fx) + 400 + time '10:00') at time zone 'America/Bogota', 'capacity', 1,
       'customer', jsonb_build_object('name', 'Lejos', 'phone', '+573001600008')), 'admin', null, true) $$,
  'sin vencimiento: se reserva dentro de más de un año');

-- Muestra inactiva: sin tope y fuera de la landing.
update public.platform_showcases set is_active = false where company_id = pg_temp.fx('company');
select lives_ok($$ select pg_temp.book(13, '+573001600009') $$, 'muestra inactiva: sin tope');
select ok(
  not exists (select 1 from jsonb_array_elements(public.get_public_plans() -> 'showcases') s
              where s ->> 'slug' = 'vitrina-co'),
  'muestra inactiva: fuera de get_public_plans');
update public.platform_showcases set is_active = true where company_id = pg_temp.fx('company');

-- Reglas de la tabla -------------------------------------------------------------------------
update public.companies set demo_expires_at = now() + interval '7 days'
where id = (select (other ->> 'company')::uuid from fx);
select throws_ok(
  $$ insert into public.platform_showcases (company_id, niche) select (other ->> 'company')::uuid, 'X' from fx $$,
  'P0001', 'Un demo no puede ser sitio de muestra: formalízalo primero', 'un demo no puede ser muestra');
select throws_ok(
  $$ update public.platform_showcases set cover_path = 'otra-empresa/site/a.webp' where company_id = pg_temp.fx('company') $$,
  '23514', null, 'cover_path: debe ser una imagen de la propia empresa');

-- RLS y consola ------------------------------------------------------------------------------
select tests.authenticate_as((select (a ->> 'owner')::uuid from fx));
select is_empty($$ select 1 from public.platform_showcases $$, 'el owner no lee platform_showcases');
select is(tests.affected_rows($$ update public.platform_showcases set niche = 'x' $$), 0, 'el owner no edita su muestra');
select throws_ok($$ select public.showcase_daily_limit(pg_temp.fx('company')) $$, '42501', null,
  'showcase_daily_limit: no es para authenticated');
select tests.authenticate_as((select superadmin from fx));
select is((select is_showcase from public.console_companies() where slug = 'vitrina-co'), true,
  'console_companies marca la muestra');
select tests.clear_authentication();

-- Semilla: las 3 muestras de scripts/showcase/sql --------------------------------------------
select is(
  (select array_agg(s ->> 'slug') from jsonb_array_elements(public.get_public_plans() -> 'showcases') s
    where s ->> 'slug' in ('hotel-mirador', 'brillo-carwash', 'dulce-arte')),
  array['hotel-mirador', 'brillo-carwash', 'dulce-arte'], 'semilla: hotel, lavadero y pastelería, en orden');
select is(
  (select count(*)::int from public.companies c join public.platform_showcases s on s.company_id = c.id
    where c.slug in ('hotel-mirador', 'brillo-carwash', 'dulce-arte') and c.site_plan = 'pro' and c.demo_expires_at is null),
  3, 'semilla: las 3 son Pro y no vencen');
-- Las imágenes de site_config que no cumplen el patrón se ignoran al publicar (parse.ts).
select is(
  (select count(*)::int
     from public.companies c
     cross join lateral jsonb_array_elements(c.site_config -> 'sections') sec
     cross join lateral (
       select sec ->> 'image' as p where sec ->> 'image' is not null
       union all select jsonb_array_elements_text(sec -> 'images')) img
    where c.slug in ('hotel-mirador', 'brillo-carwash', 'dulce-arte')
      and img.p !~ ('^' || c.id || '/site/[0-9a-f-]{36}-[0-9a-f]{12}\.webp$')),
  0, 'semilla: toda imagen de site_config cumple el patrón de Storage');

select * from finish();
rollback;

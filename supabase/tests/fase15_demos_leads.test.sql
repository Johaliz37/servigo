-- Fase 15 (D33): demos, límites de reserva del demo, catálogo comercial y solicitudes.
begin;
select plan(48);

create temp table fx on commit drop as select tests.create_tenant('real-co') as a;
alter table fx add column superadmin uuid, add column demo jsonb, add column demo_branch uuid,
  add column demo_service uuid, add column day date;
update fx set superadmin = tests.create_user('super@test.local');
insert into public.platform_admins (user_id) select superadmin from fx;
grant select, update on fx to authenticated, anon;

-- Catálogo comercial (el mismo que scripts/sql/platform-plans.sql) ----------------------------
select is(jsonb_array_length(public.get_public_plans() -> 'plans'), 3, 'get_public_plans: 3 planes de la semilla');
select is(
  public.get_public_plans() #>> '{plans,1,prices,EUR,monthly}', '39', 'get_public_plans: Pro a 39 EUR al mes');
update public.platform_plans set is_active = false where code = 'multi';
select is(jsonb_array_length(public.get_public_plans() -> 'plans'), 2, 'get_public_plans: solo planes activos');
update public.platform_plans set is_active = true where code = 'multi';
select is((public.platform_currency_for('CO')).code::text, 'COP', 'Colombia ve COP');
select is((public.platform_currency_for('ES')).code::text, 'EUR', 'España ve la moneda por defecto');
select is((public.platform_currency_for(null)).code::text, 'EUR', 'Sin país: la moneda por defecto');

select throws_ok(
  $$ update public.platform_plans set prices = '{"USD": {"monthly": 1}}' where code = 'pro' $$,
  'P0001', 'La moneda «USD» no existe; créala primero en Monedas', 'precios: moneda inexistente');
select throws_ok(
  $$ update public.platform_plans set prices = '{"EUR": {"monthly": -1}}' where code = 'pro' $$,
  'P0001', null, 'precios: no negativos');
select throws_ok(
  $$ update public.platform_plans set prices = '{"EUR": {"annual": 10}}' where code = 'pro' $$,
  'P0001', 'Falta el precio mensual en EUR', 'precios: el mensual es obligatorio');
select throws_ok(
  $$ update public.platform_extras set prices = '{"EUR": "gratis"}' where code = 'setup' $$,
  'P0001', 'Precio no válido en EUR', 'extras: precio numérico');
select throws_ok(
  $$ insert into public.platform_currencies (code, locale, is_default) values ('USD', 'en-US', true) $$,
  '23505', null, 'monedas: una sola por defecto');
select throws_ok(
  $$ insert into public.platform_currencies (code, locale, countries) values ('USD', 'en-US', '{usa}') $$,
  'P0001', null, 'monedas: países ISO de 2 letras');

-- RLS: solo el superadmin
select tests.authenticate_as((select (a ->> 'owner')::uuid from fx));
select is_empty($$ select 1 from public.platform_plans $$, 'un owner no lee los planes');
select is(tests.affected_rows($$ update public.platform_plans set name = 'x' $$), 0, 'un owner no edita los planes');
select throws_ok($$ select public.get_public_plans() $$, '42501', null, 'get_public_plans: no es para authenticated');
select throws_ok($$ select public.console_demos() $$, '42501', null, 'console_demos: solo superadmin');
select tests.authenticate_as_anon();
select throws_ok($$ select 1 from public.platform_leads $$, '42501', null, 'anon no toca platform_leads');
select throws_ok($$ select public.create_demo('{}') $$, '42501', null, 'create_demo: no es para anon');
select tests.authenticate_as((select superadmin from fx));
select isnt_empty($$ select 1 from public.platform_plans $$, 'el superadmin lee los planes');
select tests.clear_authentication();

-- platform_slug_check ---------------------------------------------------------------------------
select is(public.platform_slug_check('libre'), '{"base": "available", "demo": "available"}'::jsonb, 'slug libre');
select is(public.platform_slug_check('real-co') ->> 'base', 'taken', 'slug en uso');
select is(public.platform_slug_check('console') ->> 'base', 'taken', 'reservado se muestra como no disponible');
select is(public.platform_slug_check(repeat('a', 28)) ->> 'demo', 'invalid', 'base de 28: el demo no cabe');

-- create_demo -----------------------------------------------------------------------------------
select throws_ok(
  $$ select public.create_demo('{"slug":"real-co","business_name":"X","contact_name":"Y","email":"y@x.co","privacy_consent":true}') $$,
  'P0001', 'El subdominio «real-co» no está disponible; prueba con otro', 'create_demo: base en uso');
select throws_ok(
  format($$ select public.create_demo('{"slug":"%s","business_name":"X","contact_name":"Y","email":"y@x.co","privacy_consent":true}') $$,
         repeat('a', 28)),
  'P0001', null, 'create_demo: base de más de 27 caracteres');
select throws_ok(
  $$ select public.create_demo('{"slug":"nuevo","business_name":"X","contact_name":"Y","email":"y@x.co"}') $$,
  'P0001', 'Debes aceptar la política de privacidad', 'create_demo: exige el consentimiento');

update fx set demo = public.create_demo(
  '{"slug":"prueba","business_name":"Prueba","contact_name":"Ana","email":"Ana@Example.com","phone":"+573001234567","country":"CO","privacy_consent":true}');
select is((select demo ->> 'slug' from fx), 'prueba-demo', 'create_demo: slug con -demo');
select is(
  (select concat_ws('|', c.site_plan, c.currency, c.timezone, c.contact_email)
   from public.companies c where c.slug = 'prueba-demo'),
  'pro|COP|America/Bogota|ana@example.com', 'create_demo: plan Pro y moneda del país');
select ok(
  (select c.demo_expires_at between now() + interval '7 days' - interval '1 minute' and now() + interval '7 days'
   from public.companies c where c.slug = 'prueba-demo'), 'create_demo: vence en 7 días');
select is(
  (select count(*)::int from public.catalog_items i join public.companies c on c.id = i.company_id
   where c.slug = 'prueba-demo')
  + (select count(*)::int from public.availability_events e join public.companies c on c.id = e.company_id
     where c.slug = 'prueba-demo'),
  2, 'create_demo: servicio y horario de ejemplo');
select is(
  (select concat_ws('|', l.kind, l.status, l.desired_slug) from public.platform_leads l
   where l.converted_company_id = (select (demo ->> 'company_id')::uuid from fx)),
  'demo|new|prueba', 'create_demo: deja la solicitud del demo');
select throws_ok(
  $$ select public.create_demo('{"slug":"otro","business_name":"X","contact_name":"Y","email":"ana@example.com","privacy_consent":true}') $$,
  'P0001', 'Ya tienes un demo activo con este correo (prueba-demo). Revisa tu bandeja de entrada',
  'create_demo: un demo vigente por correo');

-- Límites del demo en las reservas ---------------------------------------------------------------
update fx set
  demo_branch = (select b.id from public.branches b where b.company_id = (demo ->> 'company_id')::uuid),
  demo_service = (select i.id from public.catalog_items i where i.company_id = (demo ->> 'company_id')::uuid),
  day = (now() at time zone 'America/Bogota')::date + 2;

create temp table bk (n int, starts timestamptz) on commit drop;
insert into bk select n, ((select day from fx)::timestamp + make_interval(hours => 9 + n)) at time zone 'America/Bogota'
from generate_series(1, 4) n;

create function pg_temp.book(p_starts timestamptz) returns jsonb language sql as $$
  select public.create_booking_core(jsonb_build_object(
    'company_id', (select demo ->> 'company_id' from fx), 'branch_id', (select demo_branch from fx),
    'service_id', (select demo_service from fx), 'starts_at', p_starts, 'capacity', 1,
    'customer', jsonb_build_object('name', 'Cliente', 'phone', '+573001112233')), 'web', null, true);
$$;

select lives_ok(
  $$ select pg_temp.book(starts) from bk where n <= 3 $$, 'demo: 3 reservas el mismo día');
select throws_ok(
  $$ select pg_temp.book(starts) from bk where n = 4 $$,
  'SV007', 'El demo admite como máximo 3 reservas por día', 'demo: la 4.ª del mismo día se rechaza');
select lives_ok(
  $$ select pg_temp.book(starts + interval '1 day') from bk where n = 4 $$, 'demo: otro día sí');
select throws_ok(
  $$ select pg_temp.book((select c.demo_expires_at + interval '1 hour' from public.companies c where c.slug = 'prueba-demo')) $$,
  'SV007', null, 'demo: nada después del vencimiento');
select is(
  public.demo_limits((select demo_branch from fx), (select day from fx), (select day + 3 from fx)) -> 'full_days',
  jsonb_build_array(to_char((select day from fx), 'YYYY-MM-DD')), 'demo_limits: el día lleno');
select is(
  public.demo_limits((select demo_branch from fx), (select day from fx), (select day + 3 from fx),
    (select k.id from public.bookings k where k.branch_id = (select demo_branch from fx)
       and k.starts_at = (select starts from bk where n = 1))) -> 'full_days',
  '[]'::jsonb, 'demo_limits: la reserva que se reprograma no cuenta');
select is(
  public.demo_limits((select (a ->> 'b1')::uuid from fx), current_date, current_date + 3), null,
  'demo_limits: null en una empresa real');

-- Vencido: fuera del sitio público
update public.companies set demo_expires_at = now() - interval '1 minute' where slug = 'prueba-demo';
select is(public.get_public_site('prueba-demo'), null, 'demo vencido: el sitio público no lo sirve');

-- Consola: ampliar, formalizar, eliminar -----------------------------------------------------------
select tests.authenticate_as((select superadmin from fx));
select is((select count(*)::int from public.console_demos() d where d.slug = 'prueba-demo'), 1, 'console_demos lista el demo');
select ok(
  (public.extend_demo((select (demo ->> 'company_id')::uuid from fx), 7) ->> 'demo_expires_at')::timestamptz
    > now() + interval '6 days', 'extend_demo: suma días desde hoy si ya venció');
select throws_ok(
  $$ select public.delete_demo((select (a ->> 'company')::uuid from fx)) $$,
  'P0001', 'Solo se pueden eliminar demos', 'delete_demo: nunca una empresa real');
select is(
  public.formalize_demo((select (demo ->> 'company_id')::uuid from fx), 'multi') ->> 'slug',
  'prueba', 'formalize_demo: quita -demo');
select is(
  (select concat_ws('|', c.site_plan, coalesce(c.demo_expires_at::text, 'sin demo'),
     (select l.status from public.platform_leads l where l.converted_company_id = c.id))
   from public.companies c where c.slug = 'prueba'),
  'pro|sin demo|converted', 'formalize_demo: empresa real con el plan y la solicitud convertida');

-- Solicitudes «Quiero mi empresa» ------------------------------------------------------------------
select tests.clear_authentication();
select isnt(
  public.create_lead('{"business_name":"Taller","contact_name":"Luis","email":"luis@x.co","plan_code":"pro","billing":"annual","extras":["setup","setup"],"privacy_consent":true}'),
  null, 'create_lead crea la solicitud');
select throws_ok(
  $$ select public.create_lead('{"business_name":"T","contact_name":"L","email":"l@x.co","extras":["nada"],"privacy_consent":true}') $$,
  'P0001', 'Uno de los servicios opcionales ya no está disponible', 'create_lead: extras existentes');
select throws_ok(
  $$ delete from public.platform_extras where code = 'setup' $$,
  'P0001', null, 'un extra pedido no se borra');

select * from finish();
rollback;

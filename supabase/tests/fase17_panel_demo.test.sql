-- Fase 17 (D35): demo del panel «Aura Estética» (la carga la semilla: scripts/showcase/sql/panel).
-- Entrada solo por el Worker, bloqueos del usuario compartido, datos del Inicio y reposición.
begin;
select plan(24);

create function pg_temp.c() returns uuid language sql as $$ select '80000000-0000-4000-a000-000000000001'::uuid $$;
create function pg_temp.demo_user() returns uuid language sql as $$ select '8b000000-0000-4000-a000-000000000001'::uuid $$;
grant execute on function pg_temp.c(), pg_temp.demo_user() to authenticated, anon;

-- Lecturas públicas ---------------------------------------------------------------------------
select is(public.get_public_plans() -> 'panel_demo', 'true'::jsonb, 'get_public_plans: hay demo del panel');
select ok(
  not exists (select 1 from jsonb_array_elements(public.get_public_plans() -> 'showcases') s
              where s ->> 'slug' = 'aura-estetica'),
  'la demo del panel no sale entre los sitios de muestra');
select is(public.get_company_by_slug('aura-estetica') -> 'is_panel_demo', 'true'::jsonb, 'get_company_by_slug: is_panel_demo');
select is(public.get_company_by_slug('aura-estetica') -> 'is_showcase', 'false'::jsonb, 'y no es sitio de muestra');
select is(public.get_company_by_slug('hotel-mirador') -> 'is_panel_demo', 'false'::jsonb, 'una muestra no es la demo del panel');
select is(public.panel_demo_login(), '{"slug": "aura-estetica", "email": "visitante@aura-estetica.example"}'::jsonb,
  'panel_demo_login: slug y correo del usuario compartido');
select is(
  public.demo_limits('81000000-0000-4000-a000-000000000001', current_date, current_date + 30), null,
  'sin tope diario de reservas (es de los sitios de muestra)');

-- Reglas de la tabla
select throws_ok(
  $$ insert into public.platform_showcases (company_id, kind, niche)
     select id, 'panel', 'Otra' from public.companies where slug = 'spa' $$,
  '23514', null, 'kind panel exige login_email');
select throws_ok(
  $$ insert into public.platform_showcases (company_id, kind, niche, login_email)
     select id, 'panel', 'Otra', 'x@example.com' from public.companies where slug = 'spa' $$,
  '23505', null, 'una sola demo del panel');

-- El usuario compartido (admin) --------------------------------------------------------------
select tests.authenticate_as(pg_temp.demo_user());
select throws_ok($$ select public.panel_demo_login() $$, '42501', null, 'panel_demo_login: no es para authenticated');
select throws_ok(
  $$ insert into public.company_invitations (company_id, email, role) values (pg_temp.c(), 'nuevo@example.com', 'staff') $$,
  'SV008', 'No disponible en la demostración', 'no invita (enviaría un correo)');
select throws_ok(
  $$ update public.company_members set branch_ids = null
     where company_id = pg_temp.c() and user_id = '8b000000-0000-4000-a000-000000000003' $$,
  'SV008', null, 'no cambia a un miembro');
select throws_ok(
  $$ delete from public.company_members where company_id = pg_temp.c() and user_id = '8b000000-0000-4000-a000-000000000003' $$,
  'SV008', null, 'no quita a un miembro');
select throws_ok(
  $$ update public.companies set contact_email = 'otro@example.com' where id = pg_temp.c() $$,
  'SV008', null, 'no cambia el correo de contacto');
select is(
  tests.affected_rows($$ update public.companies set name = 'Aura Estética Madrid' where id = '80000000-0000-4000-a000-000000000001' $$),
  1, 'sí edita el perfil de la empresa');
select is(
  tests.affected_rows($$ update public.catalog_items set price = 60 where id = '82000000-0000-4000-a000-000000000001' $$),
  1, 'sí edita el catálogo');
select throws_ok($$ select public.anonymize_customer('87000000-0000-4000-a000-000000000001') $$,
  '42501', null, 'no borra datos de clientes (solo owner)');

-- El Inicio tiene datos y crece frente al periodo anterior
create temp table kpi on commit drop as
  select public.dashboard_kpis(pg_temp.c(), null, now() - interval '30 days', now()) as k;
select ok(((select k from kpi) #>> '{current,bookings_total}')::int > 200, 'Inicio: más de 200 reservas en 30 días');
select ok(((select k from kpi) #>> '{current,bookings_total}')::int > ((select k from kpi) #>> '{previous,bookings_total}')::int,
  'Inicio: crecen frente a los 30 días anteriores');
select ok(((select k from kpi) #>> '{current,by_status,cancelled}')::int > 0
          and ((select k from kpi) #>> '{current,by_status,no_show}')::int > 0
          and ((select k from kpi) #>> '{current,by_status,completed}')::int > 0,
  'Inicio: completadas, canceladas y no presentadas');
select is(
  jsonb_array_length(public.dashboard_by_branch(pg_temp.c(), now() - interval '30 days', now())), 3,
  'Inicio: comparación entre las 3 sedes');
select tests.clear_authentication();

-- Reposición ---------------------------------------------------------------------------------
select throws_ok(
  $$ select public.reset_panel_demo((select id from public.companies where slug = 'hotel-mirador')) $$,
  'P0001', 'Esa empresa es un sitio de muestra, no la demo del panel', 'reset: no toca un sitio de muestra');
select public.reset_panel_demo(pg_temp.c());
select is((select count(*)::int from public.companies where id = pg_temp.c()), 0, 'reset: borra la empresa');
select is((select count(*)::int from public.bookings where company_id = pg_temp.c()), 0, 'reset: y sus reservas');

select * from finish();
rollback;

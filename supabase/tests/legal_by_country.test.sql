-- D36: titular de la plataforma (platform_legal) y razón social / NIT de cada empresa.
begin;
select plan(13);

create temp table fx on commit drop as select tests.create_tenant('legal-co') as a;
alter table fx add column superadmin uuid;
update fx set superadmin = tests.create_user('super-legal@test.local');
insert into public.platform_admins (user_id) select superadmin from fx;
grant select on fx to authenticated, anon;

-- Una sola fila, con valores vacíos y Colombia por defecto ---------------------------------------
select is((select count(*)::int from public.platform_legal), 1, 'platform_legal: una fila');
select is(public.get_public_plans() #>> '{legal,country}', 'CO', 'get_public_plans: legal con país por defecto');
select throws_ok($$ insert into public.platform_legal (id) values (false) $$, '23514', null, 'solo la fila true');
select throws_ok(
  $$ update public.platform_legal set country = 'MX' $$, '23514', null, 'país: Colombia o España');
select throws_ok(
  $$ update public.platform_legal set email = 'no-es-correo' $$, '23514', null, 'correo con forma de correo');

update public.platform_legal set legal_name = 'Roquintech S.L.', country = 'ES', tax_id = 'B00000000';
select is(public.get_public_plans() #>> '{legal,tax_id}', 'B00000000', 'get_public_plans: lleva el NIF');

-- RLS: solo el superadmin ----------------------------------------------------------------------
select tests.authenticate_as((select (a ->> 'owner')::uuid from fx));
select is_empty($$ select 1 from public.platform_legal $$, 'un owner no lee platform_legal');
select is(tests.affected_rows($$ update public.platform_legal set legal_name = 'x' $$), 0, 'un owner no lo edita');
select tests.authenticate_as_anon();
select throws_ok($$ select 1 from public.platform_legal $$, '42501', null, 'anon no toca platform_legal');
select tests.authenticate_as((select superadmin from fx));
select is(
  tests.affected_rows($$ update public.platform_legal set address = 'Madrid' $$), 1, 'el superadmin lo edita');
select is(tests.affected_rows($$ delete from public.platform_legal $$), 0, 'nadie borra la fila');
select tests.clear_authentication();

-- Privacidad pública de la empresa: razón social y NIT (vacíos = null) ----------------------------
update public.companies set legal_name = '  ', tax_id = '900123'
  where id = (select (a ->> 'company')::uuid from fx);
select is(public.get_public_privacy('legal-co') ->> 'tax_id', '900123', 'get_public_privacy: NIT');
select ok(public.get_public_privacy('legal-co') -> 'legal_name' = 'null'::jsonb, 'razón social en blanco = null');

select * from finish();
rollback;

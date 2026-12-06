-- Fase 14: constructor de sitios (companies.site_config y site_plan, D32).
begin;
select plan(15);

create temp table fx on commit drop as select tests.create_tenant('site-co') as a;
alter table fx add column superadmin uuid;
update fx set superadmin = tests.create_user('super-site@test.local');
insert into public.platform_admins (user_id) select superadmin from fx;
grant select on fx to authenticated, anon;

-- Valores por defecto y forma --------------------------------------------------------
select is(
  (select site_config from public.companies where slug = 'site-co'),
  null,
  'sin configuración, el sitio usa la de por defecto'
);
select is((select site_plan from public.companies where slug = 'site-co'), 'basic', 'el plan por defecto es basic');

select throws_ok(
  $$update public.companies set site_config = '[]' where slug = 'site-co'$$,
  '23514', null, 'site_config debe ser un objeto'
);
select throws_ok(
  $$update public.companies set site_config = jsonb_build_object('x', repeat('a', 70000)) where slug = 'site-co'$$,
  '23514', null, 'site_config no puede pasar de 64 KB'
);
select throws_ok(
  $$update public.companies set site_plan = 'gold' where slug = 'site-co'$$,
  '23514', null, 'el plan es basic o pro'
);

-- Permisos ------------------------------------------------------------------------
select tests.authenticate_as((select (a ->> 'owner')::uuid from fx));
select lives_ok(
  $$update public.companies set site_config = '{"version": 1, "theme": "marea"}' where slug = 'site-co'$$,
  'el owner guarda la configuración de su sitio'
);
select throws_ok(
  $$update public.companies set site_plan = 'pro' where slug = 'site-co'$$,
  '42501', null, 'el owner no puede cambiar su plan'
);

select tests.authenticate_as((select superadmin from fx));
select lives_ok(
  $$update public.companies set site_plan = 'pro' where slug = 'site-co'$$,
  'el superadmin cambia el plan'
);

select is(
  (select site_plan from public.console_companies() where slug = 'site-co'),
  'pro',
  'la consola muestra el plan de cada empresa'
);

select tests.authenticate_as((select (a ->> 'owner')::uuid from fx));
select lives_ok(
  $$update public.companies set name = 'Empresa renombrada' where slug = 'site-co'$$,
  'el owner sigue pudiendo editar la empresa sin tocar el plan'
);

-- Lectura pública -------------------------------------------------------------------
select tests.authenticate_as_anon();
select is(
  public.get_public_site('site-co') -> 'config' ->> 'theme',
  'marea',
  'get_public_site devuelve la configuración'
);
select is(public.get_public_site('site-co') ->> 'plan', 'pro', 'get_public_site devuelve el plan');
select is(
  public.get_public_site('demo') -> 'config',
  'null'::jsonb,
  'una empresa sin configuración devuelve config null'
);
select ok(
  not (public.get_company_by_slug('site-co') -> 'branding' ? 'site_theme'),
  'get_company_by_slug ya no expone plantillas'
);

select tests.authenticate_as((select (a ->> 'owner')::uuid from fx));
select throws_ok($$ select * from public.console_companies() $$, '42501', null, 'console_companies: solo superadmin');

select tests.clear_authentication();
select * from finish();
rollback;

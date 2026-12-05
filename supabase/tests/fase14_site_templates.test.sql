-- Fase 14: plantillas del sitio (companies.site_theme).
begin;
select plan(6);

select is(
  (select site_theme ->> 'template' from public.companies where slug = 'demo'),
  'classic',
  'por defecto, la plantilla clásica'
);

select lives_ok(
  $$update public.companies set site_theme = '{"template": "bold"}' where slug = 'demo'$$,
  'acepta una plantilla conocida'
);

select throws_ok(
  $$update public.companies set site_theme = '{"template": "neon"}' where slug = 'demo'$$,
  '23514',
  null,
  'rechaza una plantilla desconocida'
);

select throws_ok(
  $$update public.companies set site_theme = '[]' where slug = 'demo'$$,
  '23514',
  null,
  'site_theme debe ser un objeto'
);

select is(
  public.get_company_by_slug('demo') -> 'branding' -> 'site_theme' ->> 'template',
  'bold',
  'get_company_by_slug expone la plantilla al Worker'
);

update public.companies set logo_wide_path = 'x/company/w.webp' where slug = 'demo';
select is(
  public.get_company_by_slug('demo') -> 'branding' ->> 'logo_wide_path',
  'x/company/w.webp',
  'get_company_by_slug expone el logo horizontal'
);

select * from finish();
rollback;

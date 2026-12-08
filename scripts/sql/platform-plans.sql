-- Catálogo comercial de la landing (fase 15, D33): monedas, planes, comparativa y extras.
--
-- Uso: después de que `deploy` aplique la migración 20261207140156_platform_leads_and_demos.
--   Producción: Supabase → SQL Editor, pegar y ejecutar el archivo completo.
--   Local:      docker exec -i supabase_db_servigo psql -U postgres < scripts/sql/platform-plans.sql
--               (supabase/seed.sql ya lo carga con `db reset`).
--
-- Es idempotente: se puede ejecutar varias veces. Inserta lo que falta y deja los valores de
-- este archivo en lo que ya existe (mismo `code`, o mismo `id` en la comparativa). Lo que se
-- haya creado aparte desde /console/planes no se toca.
-- Precios sin impuestos. Las cifras en COP son una propuesta: revísalas antes de ejecutarlo.
-- Después, cualquier cambio se hace desde /console/planes (sin desplegar).

begin;

-- Monedas ---------------------------------------------------------------------------------
-- Primero se quita el «por defecto» de las demás: el índice único admite una sola.
update public.platform_currencies set is_default = false where code <> 'EUR' and is_default;

insert into public.platform_currencies (code, locale, countries, is_default, tax_note, is_active, sort_order)
values
  ('EUR', 'es-ES', '{}', true, 'Precios sin IVA (21 %).', true, 1),
  ('COP', 'es-CO', '{CO}', false, 'Precios sin IVA (19 %).', true, 2)
on conflict (code) do update set
  locale = excluded.locale,
  countries = excluded.countries,
  is_default = excluded.is_default,
  tax_note = excluded.tax_note,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;

-- Planes (anual = 10 meses: 2 meses gratis) -----------------------------------------------
insert into public.platform_plans (code, name, tagline, site_plan, is_featured, is_active, sort_order, cta_label, prices)
values
  ('basic', 'Básico', 'Para autónomos: tu web y tu agenda de reservas en un solo lugar.', 'basic', false, true, 1,
   'Lo quiero',
   '{"EUR": {"monthly": 19, "annual": 190, "extra_branch": null},
     "COP": {"monthly": 79000, "annual": 790000, "extra_branch": null}}'),
  ('pro', 'Pro', 'El más elegido: web completa con todas las secciones y tu equipo.', 'pro', true, true, 2,
   'Lo quiero',
   '{"EUR": {"monthly": 39, "annual": 390, "extra_branch": null},
     "COP": {"monthly": 159000, "annual": 1590000, "extra_branch": null}}'),
  ('multi', 'Multisede', 'Varias sedes, cada una con su catálogo, su horario y su equipo.', 'pro', false, true, 3,
   'Lo quiero',
   '{"EUR": {"monthly": 69, "annual": 690, "extra_branch": 12},
     "COP": {"monthly": 279000, "annual": 2790000, "extra_branch": 49000}}')
on conflict (code) do update set
  name = excluded.name,
  tagline = excluded.tagline,
  site_plan = excluded.site_plan,
  is_featured = excluded.is_featured,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  cta_label = excluded.cta_label,
  prices = excluded.prices;

-- Comparativa (ids fijos para poder repetir el script) --------------------------------------
insert into public.platform_plan_features (id, label, "values", is_active, sort_order)
values
  ('f1500000-0000-4000-a000-000000000001', 'Web propia con constructor de sitios',
   '{"basic": "Básica", "pro": "Pro", "multi": "Pro"}', true, 1),
  ('f1500000-0000-4000-a000-000000000002', 'Sedes',
   '{"basic": "1", "pro": "1", "multi": "Hasta 5"}', true, 2),
  ('f1500000-0000-4000-a000-000000000003', 'Miembros del equipo',
   '{"basic": "Hasta 2", "pro": "Hasta 6", "multi": "Ilimitados"}', true, 3),
  ('f1500000-0000-4000-a000-000000000004', 'Servicios, productos y reservas',
   '{"basic": "Ilimitados", "pro": "Ilimitados", "multi": "Ilimitados"}', true, 4),
  ('f1500000-0000-4000-a000-000000000005', 'Calendario, campos adicionales y bandeja de reservas',
   '{"basic": "✓", "pro": "✓", "multi": "✓"}', true, 5),
  ('f1500000-0000-4000-a000-000000000006', 'Dashboard',
   '{"basic": "KPIs", "pro": "KPIs e ingresos", "multi": "KPIs, ingresos y comparación entre sedes"}', true, 6),
  ('f1500000-0000-4000-a000-000000000007', 'Secciones Pro, galería de 9 fotos y WhatsApp flotante',
   '{"basic": "—", "pro": "✓", "multi": "✓"}', true, 7),
  ('f1500000-0000-4000-a000-000000000008', '0 % de comisión por reserva',
   '{"basic": "✓", "pro": "✓", "multi": "✓"}', true, 8),
  ('f1500000-0000-4000-a000-000000000009', 'Soporte',
   '{"basic": "Email", "pro": "Email y WhatsApp", "multi": "Prioritario y puesta en marcha incluida"}', true, 9)
on conflict (id) do update set
  label = excluded.label,
  "values" = excluded."values",
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;

-- Servicios opcionales -------------------------------------------------------------------------
insert into public.platform_extras (code, name, description, price_mode, prices, note, is_active, sort_order)
values
  ('setup', 'Puesta en marcha guiada',
   'Cargamos tu catálogo y tus horarios y dejamos tu sitio listo para recibir reservas.',
   'fixed', '{"EUR": 149, "COP": 590000}', 'Gratis con Pro o Multisede en pago anual.', true, 1),
  ('custom_design', 'Diseño del sitio a medida',
   'Diseñamos tu web con tu marca: colores, fotos, textos y secciones.',
   'from', '{"EUR": 290, "COP": 1190000}', '', true, 2),
  ('data_migration', 'Carga o migración de datos',
   'Pasamos tus clientes, servicios y reservas desde otra herramienta o desde tus hojas de cálculo.',
   'quote', '{}', 'Te enviamos un presupuesto según el volumen.', true, 3)
on conflict (code) do update set
  name = excluded.name,
  description = excluded.description,
  price_mode = excluded.price_mode,
  prices = excluded.prices,
  note = excluded.note,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;

commit;

-- Revisión: lo que verá la landing.
select jsonb_pretty(public.get_public_plans());

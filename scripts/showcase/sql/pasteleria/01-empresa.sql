-- Sitio de muestra «Dulce Arte Pastelería» (fase 16, D34) · 1/4: empresa, sede y catálogo.
-- Negocio ficticio en Medellín (America/Bogota, COP, es-CO).
--
-- Uso: después de la migración 20261208112107_showcase_sites y de subir las imágenes
-- (scripts/showcase/upload-images.mjs). Ejecuta 01 → 02 → 03 → 04 (ver scripts/showcase/README.md).
--   Producción: Supabase → SQL Editor, pegar y ejecutar el archivo completo.
--   Local:      docker exec -i supabase_db_servigo psql -U postgres -v ON_ERROR_STOP=1 < scripts/showcase/sql/pasteleria/01-empresa.sql
--               (`pnpm db:reset` ya lo carga: supabase/config.toml → [db.seed]).
--
-- Es idempotente: ids fijos (prefijo 7) e `insert … on conflict do update`.
-- La «reserva» de la torta es la hora de recogida en tienda (15 min, 4 a la vez); el taller y
-- la degustación tienen su propio horario (ventanas con `service_ids`, 03-horarios.sql).

begin;

-- Empresa ------------------------------------------------------------------------------------
insert into public.companies (
  id, slug, name, timezone, currency, locale, contact_email, contact_phone, whatsapp,
  footer, seo, booking_settings, site_plan, privacy_policy, privacy_updated_at
)
values (
  '70000000-0000-4000-a000-000000000001', 'dulce-arte', 'Dulce Arte Pastelería',
  'America/Bogota', 'COP', 'es-CO', 'hola@dulce-arte.example', null, null,
  '{"text": "Tortas por encargo, postres y talleres en Medellín. Sitio de ejemplo creado con Servigo.",
    "address": "Carrera 70, Laureles, Medellín", "links": [{"label": "Privacidad", "url": "/privacidad"}],
    "show_socials": true, "show_powered_by": true}',
  '{"title": "Dulce Arte Pastelería · Medellín", "description": "Tortas personalizadas, cupcakes y talleres de repostería en Laureles. Encarga en línea y recoge a tu hora."}',
  '{"auto_confirm": true, "min_lead_minutes": 2880, "max_days_ahead": 45, "slot_step_minutes": 15,
    "allow_customer_cancel": true, "cancel_limit_hours": 24, "require_email": false, "staff_can_see_revenue": true,
    "terms_text": "Las tortas personalizadas se encargan con 48 horas. El precio final depende del diseño: te escribimos para confirmarlo."}',
  'pro',
  $privacy$# Política de tratamiento de datos personales

**Este es un sitio de ejemplo.** Dulce Arte Pastelería no existe: es una muestra de lo que se puede hacer con
[Servigo](https://servigo.roquintech.com). Las reservas que hagas aquí son de prueba y nadie las va a atender.

## Responsable

Roquintech, la empresa que ofrece Servigo. Para cualquier consulta sobre tus datos, usa el contacto que
aparece en la [política de privacidad de Servigo](https://servigo.roquintech.com/privacidad).

## Qué datos tratamos y para qué

Si haces una reserva de prueba, guardamos el nombre, el teléfono, el correo y las respuestas que escribas
solo para que veas cómo funciona el sistema. No los usamos para nada más ni los compartimos.

## Cuánto tiempo

Borramos las reservas de este sitio de ejemplo cada pocas semanas.

## Tus derechos

Conforme a la Ley 1581 de 2012, puedes conocer, actualizar, rectificar y suprimir tus datos, y revocar tu
autorización, en el contacto de Servigo. También puedes acudir a la Superintendencia de Industria y Comercio.

**Consejo:** para probar, usa datos inventados.$privacy$,
  now()
)
on conflict (id) do update set
  slug = excluded.slug,
  name = excluded.name,
  timezone = excluded.timezone,
  currency = excluded.currency,
  locale = excluded.locale,
  contact_email = excluded.contact_email,
  contact_phone = excluded.contact_phone,
  whatsapp = excluded.whatsapp,
  footer = excluded.footer,
  seo = excluded.seo,
  booking_settings = excluded.booking_settings,
  site_plan = excluded.site_plan,
  privacy_policy = excluded.privacy_policy,
  privacy_updated_at = excluded.privacy_updated_at,
  status = 'active',
  demo_expires_at = null;

insert into public.platform_showcases (company_id, niche, description, cover_path, daily_booking_limit, is_active, sort_order)
values (
  '70000000-0000-4000-a000-000000000001', 'Pastelería',
  'Encargos con hora de recogida, talleres con cupo y degustaciones, con sabor y porciones en el formulario.',
  '70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000001-0c655e0a9e33.webp',
  8, true, 3
)
on conflict (company_id) do update set
  niche = excluded.niche,
  description = excluded.description,
  cover_path = excluded.cover_path,
  daily_booking_limit = excluded.daily_booking_limit,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;

-- Sede --------------------------------------------------------------------------------------
insert into public.branches (
  id, company_id, slug, name, address, city, phone, email, maps_url, timezone,
  cover_image_path, header, own_availability, own_catalog, is_active, sort_order, show_sponsors
)
values (
  '71000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001', 'laureles',
  'Dulce Arte Laureles', 'Carrera 70, Laureles', 'Medellín', null, 'hola@dulce-arte.example', null, null,
  '70000000-0000-4000-a000-000000000001/branches/78000000-0000-4000-a000-000000000010-4f6e17436fd4.webp',
  '{"title": "Dulce Arte", "subtitle": "Laureles · Martes a domingo"}',
  false, false, true, 1, false
)
on conflict (id) do update set
  slug = excluded.slug,
  name = excluded.name,
  address = excluded.address,
  city = excluded.city,
  email = excluded.email,
  cover_image_path = excluded.cover_image_path,
  header = excluded.header,
  is_active = true;

insert into public.social_links (id, company_id, branch_id, network, label, url, is_visible, sort_order)
values
  ('79000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001', null, 'instagram', null,
   'https://www.instagram.com/', true, 1),
  ('79000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', null, 'facebook', null,
   'https://www.facebook.com/', true, 2),
  ('79000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000000001', null, 'email', null,
   'mailto:hola@dulce-arte.example', true, 3)
on conflict (id) do update set network = excluded.network, url = excluded.url, sort_order = excluded.sort_order;

-- Catálogo (COP, sin decimales) -------------------------------------------------------------
insert into public.catalog_items (
  id, company_id, kind, name, reference, short_description, description, price, duration_minutes,
  buffer_before_minutes, buffer_after_minutes, capacity, allow_in_booking, stock, is_active, is_featured, sort_order
)
values
  ('72000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001', 'service',
   'Torta personalizada (recogida en tienda)', 'TOR-PERSONAL', 'Elige sabor, porciones y mensaje; tú escoges la hora de recogida.',
   $d$Tu torta, a tu gusto: bizcocho de vainilla, chocolate, red velvet, zanahoria o tres leches, relleno de arequipe, frutos rojos o ganache.

- El precio es desde 15 porciones. Te escribimos para confirmar el diseño y el valor final.
- Encárgala con al menos 48 horas.
- Agrega cupcakes, velas o una tarjeta al reservar.$d$,
   120000, 15, 0, 0, 4, false, null, true, true, 1),
  ('72000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', 'service',
   'Taller de repostería', 'TALLER-REPO', 'Dos horas con nuestra pastelera; te llevas lo que hagas.',
   $d$Aprende a hacer cupcakes decorados, macarons o una torta de tres capas (cada mes cambia el tema). Incluye ingredientes, delantal y una caja para llevar lo que prepares.

Grupos de máximo 8 personas. Desde los 12 años.$d$,
   150000, 120, 0, 0, 8, false, null, true, true, 2),
  ('72000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000000001', 'service',
   'Degustación para bodas y eventos', 'DEG-EVENTOS', 'Prueba 4 sabores y diseñemos juntos tu torta o tu mesa de postres.',
   $d$Una hora con nuestra jefa de pastelería para probar cuatro combinaciones de sabores y bocetar la torta o la mesa de postres de tu evento. Si haces el pedido, te descontamos el valor de la degustación.$d$,
   80000, 60, 0, 0, 1, false, null, true, true, 3),
  ('72000000-0000-4000-a000-000000000011', '70000000-0000-4000-a000-000000000001', 'product',
   'Brownie con helado', 'POS-BROWNIE', 'Brownie tibio de chocolate con helado de vainilla.', null, 14000, null, 0, 0, 1, true, null, true, false, 10),
  ('72000000-0000-4000-a000-000000000012', '70000000-0000-4000-a000-000000000001', 'product',
   'Caja de 6 cupcakes', 'POS-CUPCAKES', 'Sabores surtidos de la semana.', null, 48000, null, 0, 0, 1, true, null, true, false, 11),
  ('72000000-0000-4000-a000-000000000013', '70000000-0000-4000-a000-000000000001', 'product',
   'Velas de colores', 'ACC-VELAS', 'Paquete de 12 velas y una vela de número.', null, 8000, null, 0, 0, 1, true, null, true, false, 12),
  ('72000000-0000-4000-a000-000000000014', '70000000-0000-4000-a000-000000000001', 'product',
   'Tarjeta con dedicatoria', 'ACC-TARJETA', 'Escrita a mano por nuestro equipo.', null, 5000, null, 0, 0, 1, true, null, true, false, 13),
  ('72000000-0000-4000-a000-000000000015', '70000000-0000-4000-a000-000000000001', 'product',
   'Caja de 12 macarons', 'POS-MACARONS', 'Pistacho, frambuesa, maracuyá y café.', null, 54000, null, 0, 0, 1, true, null, true, false, 14)
on conflict (id) do update set
  name = excluded.name,
  reference = excluded.reference,
  short_description = excluded.short_description,
  description = excluded.description,
  price = excluded.price,
  duration_minutes = excluded.duration_minutes,
  buffer_before_minutes = excluded.buffer_before_minutes,
  buffer_after_minutes = excluded.buffer_after_minutes,
  capacity = excluded.capacity,
  allow_in_booking = excluded.allow_in_booking,
  stock = excluded.stock,
  is_active = excluded.is_active,
  is_featured = excluded.is_featured,
  sort_order = excluded.sort_order;

insert into public.catalog_item_details (id, company_id, item_id, label, value, sort_order)
values
  ('73000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001', 'Porciones', 'Desde 15', 1),
  ('73000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001', 'Encargo', 'Con 48 horas', 2),
  ('73000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000002', 'Duración', '2 horas', 1),
  ('73000000-0000-4000-a000-000000000004', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000002', 'Cupo', 'Máximo 8 personas', 2),
  ('73000000-0000-4000-a000-000000000005', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000003', 'Incluye', '4 sabores y boceto del diseño', 1)
on conflict (id) do update set label = excluded.label, value = excluded.value, sort_order = excluded.sort_order;

insert into public.catalog_item_photos (id, company_id, item_id, path, thumb_path, alt, is_cover, sort_order)
values
  ('74000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000011-4c9547f3ac49.webp',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000011-4c9547f3ac49.thumb.webp',
   'Torta blanca con salsa de chocolate', true, 1),
  ('74000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001',
   '70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000007-d70a1e82010b.webp',
   '70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000007-d70a1e82010b.thumb.webp',
   'Torta rosada y blanca recién terminada', false, 2),
  ('74000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000002',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000012-e6f31ad0320f.webp',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000012-e6f31ad0320f.thumb.webp',
   'Manos amasando en el taller', true, 1),
  ('74000000-0000-4000-a000-000000000004', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000003',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000013-9aa8eb041654.webp',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000013-9aa8eb041654.thumb.webp',
   'Torta de bodas de tres pisos con flores', true, 1),
  ('74000000-0000-4000-a000-000000000005', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000011',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000014-eec95081397e.webp',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000014-eec95081397e.thumb.webp',
   'Brownie con helado y salsa de chocolate', true, 1),
  ('74000000-0000-4000-a000-000000000006', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000012',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000015-6857540a1b31.webp',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000015-6857540a1b31.thumb.webp',
   'Caja con seis cupcakes surtidos', true, 1),
  ('74000000-0000-4000-a000-000000000007', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000013',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000016-46b3bf0a3037.webp',
   '70000000-0000-4000-a000-000000000001/catalog/78000000-0000-4000-a000-000000000016-46b3bf0a3037.thumb.webp',
   'Torta con velas encendidas', true, 1),
  ('74000000-0000-4000-a000-000000000008', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000015',
   '70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000005-a74dce027929.webp',
   '70000000-0000-4000-a000-000000000001/site/78000000-0000-4000-a000-000000000005-a74dce027929.thumb.webp',
   'Macarons de colores', true, 1)
on conflict (id) do update set
  item_id = excluded.item_id, path = excluded.path, thumb_path = excluded.thumb_path, alt = excluded.alt,
  is_cover = excluded.is_cover, sort_order = excluded.sort_order;

-- Complementos del encargo; la degustación admite llevarse una caja de macarons.
insert into public.service_products (company_id, service_id, product_id, max_quantity, sort_order)
values
  ('70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000012', 4, 1),
  ('70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000015', 3, 2),
  ('70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000011', 6, 3),
  ('70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000013', 2, 4),
  ('70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000014', 1, 5),
  ('70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000003', '72000000-0000-4000-a000-000000000015', 2, 1)
on conflict (service_id, product_id) do update set max_quantity = excluded.max_quantity, sort_order = excluded.sort_order;

-- Promoción vigente (se renueva cada vez que se ejecuta el script).
insert into public.discounts (id, company_id, item_id, label, type, value, starts_at, ends_at, branch_id, is_active)
values ('7a000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001',
        '72000000-0000-4000-a000-000000000012', 'Promo de temporada', 'percent', 15,
        now() - interval '1 day', now() + interval '60 days', null, true)
on conflict (id) do update set
  label = excluded.label, type = excluded.type, value = excluded.value,
  starts_at = excluded.starts_at, ends_at = excluded.ends_at, is_active = true;

-- Información adicional --------------------------------------------------------------------
insert into public.booking_fields (id, company_id, service_id, label, help_text, placeholder, type, options, required, validation, is_active, sort_order)
values
  ('75000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001',
   'Sabor del bizcocho', null, null, 'select',
   '[{"value": "vainilla", "label": "Vainilla"}, {"value": "chocolate", "label": "Chocolate"},
     {"value": "red-velvet", "label": "Red velvet"}, {"value": "zanahoria", "label": "Zanahoria"},
     {"value": "tres-leches", "label": "Tres leches"}]',
   true, '{}', true, 1),
  ('75000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001',
   'Porciones', 'Mínimo 15.', null, 'number', '[]', true, '{"min": 15, "max": 120}', true, 2),
  ('75000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000001',
   'Mensaje en la torta', 'Hasta 40 caracteres.', '¡Feliz cumpleaños, Sofi!', 'text', '[]', false, '{"maxLength": 40}', true, 3),
  ('75000000-0000-4000-a000-000000000004', '70000000-0000-4000-a000-000000000001', null,
   'Alergias', null, null, 'multiselect',
   '[{"value": "gluten", "label": "Gluten"}, {"value": "lactosa", "label": "Lactosa"},
     {"value": "frutos-secos", "label": "Frutos secos"}, {"value": "huevo", "label": "Huevo"}]',
   false, '{}', true, 4),
  ('75000000-0000-4000-a000-000000000005', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000002',
   'Nivel', null, null, 'radio',
   '[{"value": "principiante", "label": "Nunca he hecho repostería"}, {"value": "intermedio", "label": "Ya he horneado antes"}]',
   true, '{}', true, 5),
  ('75000000-0000-4000-a000-000000000006', '70000000-0000-4000-a000-000000000001', '72000000-0000-4000-a000-000000000003',
   'Fecha del evento', null, null, 'date', '[]', true, '{}', true, 6)
on conflict (id) do update set
  service_id = excluded.service_id, label = excluded.label, help_text = excluded.help_text, placeholder = excluded.placeholder,
  options = excluded.options, required = excluded.required, validation = excluded.validation,
  is_active = excluded.is_active, sort_order = excluded.sort_order;

-- Owner opcional: correo de una cuenta existente entre las comillas (vacío = no hace nada).
insert into public.company_members (company_id, user_id, role)
select '70000000-0000-4000-a000-000000000001', u.id, 'owner'
from auth.users u
where lower(u.email) = lower(btrim(''))
on conflict (company_id, user_id) do nothing;

commit;

select c.slug, c.name, c.site_plan, s.daily_booking_limit,
       (select count(*) from public.catalog_items i where i.company_id = c.id) as items
from public.companies c join public.platform_showcases s on s.company_id = c.id
where c.id = '70000000-0000-4000-a000-000000000001';

-- Sitio de muestra «Brillo Car Wash» (fase 16, D34) · 1/4: empresa, sede y catálogo.
-- Negocio ficticio en Sevilla (Europe/Madrid, EUR, precios con IVA incluido).
--
-- Uso: después de la migración 20261208112107_showcase_sites y de subir las imágenes
-- (scripts/showcase/upload-images.mjs). Ejecuta 01 → 02 → 03 → 04 (ver scripts/showcase/README.md).
--   Producción: Supabase → SQL Editor, pegar y ejecutar el archivo completo.
--   Local:      docker exec -i supabase_db_servigo psql -U postgres -v ON_ERROR_STOP=1 < scripts/showcase/sql/lavadero/01-empresa.sql
--               (`pnpm db:reset` ya lo carga: supabase/config.toml → [db.seed]).
--
-- Es idempotente: ids fijos (prefijo 6) e `insert … on conflict do update`.
-- Modelo de lavadero (como el de un cliente real): la capacidad es por servicio y el tamaño del
-- vehículo es un suplemento, no un servicio aparte, para no multiplicar los cupos.

begin;

-- Empresa ------------------------------------------------------------------------------------
insert into public.companies (
  id, slug, name, timezone, currency, locale, contact_email, contact_phone, whatsapp,
  footer, seo, booking_settings, site_plan, privacy_policy, privacy_updated_at
)
values (
  '60000000-0000-4000-a000-000000000001', 'brillo-carwash', 'Brillo Car Wash',
  'Europe/Madrid', 'EUR', 'es-ES', 'hola@brillo-carwash.example', null, null,
  '{"text": "Lavado a mano y detallado en Sevilla. Sitio de ejemplo creado con Servigo.",
    "address": "Avenida de la Innovación, Sevilla", "links": [{"label": "Privacidad", "url": "/privacidad"}],
    "show_socials": true, "show_powered_by": true}',
  '{"title": "Brillo Car Wash · Sevilla", "description": "Lavado a mano, detallado y tratamiento cerámico en Sevilla. Reserva tu hora en línea."}',
  '{"auto_confirm": false, "min_lead_minutes": 60, "max_days_ahead": 30, "slot_step_minutes": 30,
    "allow_customer_cancel": true, "cancel_limit_hours": 12, "require_email": false, "staff_can_see_revenue": true,
    "terms_text": "Confirmamos tu cita en menos de una hora. Si llegas más de 15 minutos tarde, puede que tengamos que moverte de hora."}',
  'pro',
  $privacy$# Política de privacidad

**Este es un sitio de ejemplo.** Brillo Car Wash no existe: es una muestra de lo que se puede hacer con
[Servigo](https://servigo.roquintech.com). Las reservas que hagas aquí son de prueba y nadie las va a atender.

## Responsable

Roquintech, la empresa que ofrece Servigo. Para cualquier consulta sobre tus datos, usa el contacto que
aparece en la [política de privacidad de Servigo](https://servigo.roquintech.com/privacidad).

## Qué datos tratamos y para qué

Si haces una reserva de prueba, guardamos el nombre, el teléfono, el correo y las respuestas que escribas
(por ejemplo, la matrícula) solo para que veas cómo funciona el sistema. No los usamos para nada más ni los
compartimos.

## Cuánto tiempo

Borramos las reservas de este sitio de ejemplo cada pocas semanas.

## Tus derechos

Puedes pedir el acceso, la rectificación o la supresión de tus datos, y oponerte a su tratamiento, en el
contacto de Servigo. Si estás en la Unión Europea, también puedes reclamar ante la autoridad de protección
de datos de tu país (en España, la AEPD).

**Consejo:** para probar, usa datos inventados (también una matrícula inventada).$privacy$,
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
  '60000000-0000-4000-a000-000000000001', 'Lavadero de coches',
  'Lavados y detallado con cupos por servicio, suplemento para SUV y la matrícula en el formulario de reserva.',
  '60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000001-c0efe67865a5.webp',
  8, true, 2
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
  '61000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', 'sevilla-este',
  'Brillo Car Wash Sevilla Este', 'Avenida de la Innovación', 'Sevilla', null, 'hola@brillo-carwash.example', null, null,
  '60000000-0000-4000-a000-000000000001/branches/68000000-0000-4000-a000-000000000010-8b5da52811b0.webp',
  '{"title": "Brillo Car Wash", "subtitle": "Sevilla Este · Lunes a sábado"}',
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
  ('69000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', null, 'instagram', null,
   'https://www.instagram.com/', true, 1),
  ('69000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', null, 'tiktok', null,
   'https://www.tiktok.com/', true, 2),
  ('69000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000001', null, 'email', null,
   'mailto:hola@brillo-carwash.example', true, 3)
on conflict (id) do update set network = excluded.network, url = excluded.url, sort_order = excluded.sort_order;

-- Catálogo ----------------------------------------------------------------------------------
-- Capacidad = puestos de trabajo a la vez para ese servicio.
insert into public.catalog_items (
  id, company_id, kind, name, reference, short_description, description, price, duration_minutes,
  buffer_before_minutes, buffer_after_minutes, capacity, allow_in_booking, stock, is_active, is_featured, sort_order
)
values
  ('62000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', 'service',
   'Lavado exterior express', 'LAV-EXPRESS', 'Prelavado con espuma activa, lavado a mano y secado con microfibra.',
   $d$El lavado de siempre, bien hecho: prelavado con espuma activa, lavado a mano con dos cubos, llantas y secado con microfibra para no rayar la pintura.

Para turismos. Si tu coche es SUV o monovolumen, añade el suplemento al reservar.$d$,
   15, 30, 0, 0, 2, false, null, true, true, 1),
  ('62000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', 'service',
   'Lavado completo', 'LAV-COMPLETO', 'Exterior a mano más aspirado, salpicadero y cristales por dentro.',
   $d$Todo lo del express y, por dentro, aspirado de asientos, alfombrillas y maletero, limpieza del salpicadero y los plásticos, y cristales sin marcas.$d$,
   32, 60, 0, 0, 3, false, null, true, true, 2),
  ('62000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000001', 'service',
   'Detallado integral', 'DET-INTEGRAL', 'Descontaminado, pulido en un paso, tapicería y protección de plásticos.',
   $d$Para cuando el coche necesita volver a parecer nuevo:

- Descontaminado de la pintura con arcilla.
- Pulido en un paso para quitar marcas ligeras.
- Limpieza de tapicería y protección de plásticos interiores.
- Sellante de 3 meses.$d$,
   149, 180, 0, 0, 1, false, null, true, true, 3),
  ('62000000-0000-4000-a000-000000000004', '60000000-0000-4000-a000-000000000001', 'service',
   'Tratamiento cerámico', 'TRAT-CERAMICO', 'Pulido y protección cerámica con 1 año de garantía.',
   $d$Pulido de corrección y una capa de protección cerámica que repele el agua y la suciedad durante un año. Incluye el lavado de mantenimiento al mes.$d$,
   290, 300, 0, 0, 1, false, null, true, false, 4),
  ('62000000-0000-4000-a000-000000000011', '60000000-0000-4000-a000-000000000001', 'product',
   'Suplemento SUV / monovolumen', 'SUP-SUV', 'Más carrocería, más trabajo.', null, 8, null, 0, 0, 1, true, null, true, false, 10),
  ('62000000-0000-4000-a000-000000000012', '60000000-0000-4000-a000-000000000001', 'product',
   'Limpieza de tapicería', 'EXT-TAPICERIA', 'Inyección-extracción en asientos de tela o limpieza de cuero.', null, 45, null, 0, 0, 1, true, null, true, false, 11),
  ('62000000-0000-4000-a000-000000000013', '60000000-0000-4000-a000-000000000001', 'product',
   'Ambientador premium', 'EXT-AMBIENTADOR', 'Frasco de cristal para el retrovisor: cuero, cítricos o coco.', null, 6, null, 0, 0, 1, true, null, true, false, 12),
  ('62000000-0000-4000-a000-000000000014', '60000000-0000-4000-a000-000000000001', 'product',
   'Cera en spray 500 ml', 'TIE-CERA', 'Para mantener el brillo entre lavados.', null, 14.90, null, 0, 0, 1, true, null, true, false, 13),
  ('62000000-0000-4000-a000-000000000015', '60000000-0000-4000-a000-000000000001', 'product',
   'Kit de 3 microfibras', 'TIE-MICRO', 'Las mismas que usamos en el taller.', null, 9.90, null, 0, 0, 1, true, null, true, false, 14)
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
  ('63000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000001', 'Duración', '30 minutos', 1),
  ('63000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000002', 'Duración', '1 hora', 1),
  ('63000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000003', 'Duración', '3 horas', 1),
  ('63000000-0000-4000-a000-000000000004', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000003', 'Protección', 'Sellante de 3 meses', 2),
  ('63000000-0000-4000-a000-000000000005', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000004', 'Garantía', '12 meses', 1),
  ('63000000-0000-4000-a000-000000000006', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000004', 'Entrega', 'El mismo día, a partir de las 18:00', 2)
on conflict (id) do update set label = excluded.label, value = excluded.value, sort_order = excluded.sort_order;

insert into public.catalog_item_photos (id, company_id, item_id, path, thumb_path, alt, is_cover, sort_order)
values
  ('64000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000001',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000011-883ca941ce25.webp',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000011-883ca941ce25.thumb.webp',
   'Lavado exterior de un deportivo rojo', true, 1),
  ('64000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000002',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000012-36e5eac8f40b.webp',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000012-36e5eac8f40b.thumb.webp',
   'Interior impecable tras el lavado completo', true, 1),
  ('64000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000003',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000013-bed5d3e92c06.webp',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000013-bed5d3e92c06.thumb.webp',
   'Detallado a mano de la carrocería', true, 1),
  ('64000000-0000-4000-a000-000000000004', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000003',
   '60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000005-3c0e7d241c82.webp',
   '60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000005-3c0e7d241c82.thumb.webp',
   'Pulido del capó con máquina orbital', false, 2),
  ('64000000-0000-4000-a000-000000000005', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000004',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000014-b30a518ede20.webp',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000014-b30a518ede20.thumb.webp',
   'Coche rojo con acabado brillante', true, 1),
  ('64000000-0000-4000-a000-000000000006', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000011',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000015-5fd6283fd935.webp',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000015-5fd6283fd935.thumb.webp',
   'SUV blanco', true, 1),
  ('64000000-0000-4000-a000-000000000007', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000012',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000016-6ff4d4d5fd6f.webp',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000016-6ff4d4d5fd6f.thumb.webp',
   'Asiento de cuero limpio', true, 1),
  ('64000000-0000-4000-a000-000000000008', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000013',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000017-5456ba810025.webp',
   '60000000-0000-4000-a000-000000000001/catalog/68000000-0000-4000-a000-000000000017-5456ba810025.thumb.webp',
   'Ambientador de cristal colgado del retrovisor', true, 1),
  ('64000000-0000-4000-a000-000000000009', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000014',
   '60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000009-68132622d9c7.webp',
   '60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000009-68132622d9c7.thumb.webp',
   'Encerado a mano', true, 1),
  ('64000000-0000-4000-a000-000000000010', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000015',
   '60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000007-ddc57424cf9c.webp',
   '60000000-0000-4000-a000-000000000001/site/68000000-0000-4000-a000-000000000007-ddc57424cf9c.thumb.webp',
   'Paño de microfibra sobre el capó', true, 1)
on conflict (id) do update set
  item_id = excluded.item_id, path = excluded.path, thumb_path = excluded.thumb_path, alt = excluded.alt,
  is_cover = excluded.is_cover, sort_order = excluded.sort_order;

-- Suplementos y venta: el SUV y el ambientador en todos los servicios; la tapicería en el
-- completo y el integral; la tienda (cera, microfibras) en los lavados.
insert into public.service_products (company_id, service_id, product_id, max_quantity, sort_order)
select '60000000-0000-4000-a000-000000000001'::uuid, s.id::uuid, p.id::uuid, p.max_q, p.sort
from (values ('62000000-0000-4000-a000-000000000001'), ('62000000-0000-4000-a000-000000000002'),
             ('62000000-0000-4000-a000-000000000003'), ('62000000-0000-4000-a000-000000000004')) s(id)
cross join (values ('62000000-0000-4000-a000-000000000011', 1, 1), ('62000000-0000-4000-a000-000000000013', 3, 3)) p(id, max_q, sort)
union all
select '60000000-0000-4000-a000-000000000001'::uuid, s.id::uuid, '62000000-0000-4000-a000-000000000012'::uuid, 1, 2
from (values ('62000000-0000-4000-a000-000000000002'), ('62000000-0000-4000-a000-000000000003')) s(id)
union all
select '60000000-0000-4000-a000-000000000001'::uuid, s.id::uuid, p.id::uuid, 2, p.sort
from (values ('62000000-0000-4000-a000-000000000001'), ('62000000-0000-4000-a000-000000000002')) s(id)
cross join (values ('62000000-0000-4000-a000-000000000014', 4), ('62000000-0000-4000-a000-000000000015', 5)) p(id, sort)
on conflict (service_id, product_id) do update set max_quantity = excluded.max_quantity, sort_order = excluded.sort_order;

-- Promoción vigente (se renueva cada vez que se ejecuta el script).
insert into public.discounts (id, company_id, item_id, label, type, value, starts_at, ends_at, branch_id, is_active)
values ('6a000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001',
        '62000000-0000-4000-a000-000000000002', 'Oferta de lanzamiento', 'fixed', 5,
        now() - interval '1 day', now() + interval '60 days', null, true)
on conflict (id) do update set
  label = excluded.label, type = excluded.type, value = excluded.value,
  starts_at = excluded.starts_at, ends_at = excluded.ends_at, is_active = true;

-- Información adicional --------------------------------------------------------------------
insert into public.booking_fields (id, company_id, service_id, label, help_text, placeholder, type, options, required, validation, is_active, sort_order)
values
  ('65000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', null,
   'Matrícula', 'Así reconocemos tu coche al llegar.', '1234 ABC', 'text', '[]', true,
   '{"minLength": 4, "maxLength": 12}', true, 1),
  ('65000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', null,
   'Marca y modelo', null, 'Seat León', 'text', '[]', false, '{"maxLength": 60}', true, 2),
  ('65000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000001', null,
   'Tipo de vehículo', 'Si es SUV o monovolumen, añade el suplemento.', null, 'radio',
   '[{"value": "turismo", "label": "Turismo"}, {"value": "suv", "label": "SUV"},
     {"value": "monovolumen", "label": "Monovolumen"}, {"value": "furgoneta", "label": "Furgoneta"}]',
   true, '{}', true, 3),
  ('65000000-0000-4000-a000-000000000004', '60000000-0000-4000-a000-000000000001', '62000000-0000-4000-a000-000000000003',
   '¿Algo que debamos saber?', null, 'Pelo de mascota, manchas en la tapicería…', 'textarea', '[]', false,
   '{"maxLength": 500}', true, 4)
on conflict (id) do update set
  service_id = excluded.service_id, label = excluded.label, help_text = excluded.help_text, placeholder = excluded.placeholder,
  options = excluded.options, required = excluded.required, validation = excluded.validation,
  is_active = excluded.is_active, sort_order = excluded.sort_order;

-- Owner opcional: correo de una cuenta existente entre las comillas (vacío = no hace nada).
insert into public.company_members (company_id, user_id, role)
select '60000000-0000-4000-a000-000000000001', u.id, 'owner'
from auth.users u
where lower(u.email) = lower(btrim(''))
on conflict (company_id, user_id) do nothing;

commit;

select c.slug, c.name, c.site_plan, s.daily_booking_limit,
       (select count(*) from public.catalog_items i where i.company_id = c.id) as items
from public.companies c join public.platform_showcases s on s.company_id = c.id
where c.id = '60000000-0000-4000-a000-000000000001';

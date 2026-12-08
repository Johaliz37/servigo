-- Sitio de muestra «Hotel Mirador del Turia» (fase 16, D34) · 1/4: empresa, sede y catálogo.
-- Negocio ficticio en Valencia (Europe/Madrid, EUR, precios con IVA incluido).
--
-- Uso: después de la migración 20261208112107_showcase_sites y de subir las imágenes
-- (scripts/showcase/upload-images.mjs). Ejecuta 01 → 02 → 03 → 04 (ver scripts/showcase/README.md).
--   Producción: Supabase → SQL Editor, pegar y ejecutar el archivo completo.
--   Local:      docker exec -i supabase_db_servigo psql -U postgres -v ON_ERROR_STOP=1 < scripts/showcase/sql/hotel/01-empresa.sql
--               (`pnpm db:reset` ya lo carga: supabase/config.toml → [db.seed]).
--
-- Es idempotente: ids fijos (prefijo 5) e `insert … on conflict do update`. Repetirlo deja los
-- valores de este archivo; lo que se haya creado aparte desde el panel no se toca.
-- Sin datos reales: el correo usa el dominio reservado `.example` y no hay teléfono ni WhatsApp.

begin;

-- Empresa ------------------------------------------------------------------------------------
insert into public.companies (
  id, slug, name, legal_name, timezone, currency, locale, contact_email, contact_phone, whatsapp,
  footer, seo, booking_settings, site_plan, privacy_policy, privacy_updated_at
)
values (
  '50000000-0000-4000-a000-000000000001', 'hotel-mirador', 'Hotel Mirador del Turia', null,
  'Europe/Madrid', 'EUR', 'es-ES', 'hola@hotel-mirador.example', null, null,
  '{"text": "Hotel boutique junto al antiguo cauce del Turia. Sitio de ejemplo creado con Servigo.",
    "address": "Paseo de la Alameda, Valencia", "links": [{"label": "Privacidad", "url": "/privacidad"}],
    "show_socials": true, "show_powered_by": true}',
  '{"title": "Hotel Mirador del Turia · Valencia", "description": "Hotel boutique en Valencia: habitaciones con vistas, spa y cena degustación. Reserva en línea."}',
  '{"auto_confirm": true, "min_lead_minutes": 120, "max_days_ahead": 90, "slot_step_minutes": 30,
    "allow_customer_cancel": true, "cancel_limit_hours": 48, "require_email": true, "staff_can_see_revenue": true,
    "terms_text": "Cancelación gratuita hasta 48 horas antes. El check-in es a partir de las 15:00 y el check-out hasta las 11:00."}',
  'pro',
  $privacy$# Política de privacidad

**Este es un sitio de ejemplo.** Hotel Mirador del Turia no existe: es una muestra de lo que se puede
hacer con [Servigo](https://servigo.roquintech.com). Las reservas que hagas aquí son de prueba y nadie
las va a atender.

## Responsable

Roquintech, la empresa que ofrece Servigo. Para cualquier consulta sobre tus datos, usa el contacto que
aparece en la [política de privacidad de Servigo](https://servigo.roquintech.com/privacidad).

## Qué datos tratamos y para qué

Si haces una reserva de prueba, guardamos el nombre, el teléfono, el correo y las respuestas que escribas
solo para que veas cómo funciona el sistema. No los usamos para nada más ni los compartimos.

## Cuánto tiempo

Borramos las reservas de este sitio de ejemplo cada pocas semanas.

## Tus derechos

Puedes pedir el acceso, la rectificación o la supresión de tus datos, y oponerte a su tratamiento, en el
contacto de Servigo. Si estás en la Unión Europea, también puedes reclamar ante la autoridad de protección
de datos de tu país (en España, la AEPD).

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

-- Muestra de la landing: tope de 8 reservas por día para los visitantes.
insert into public.platform_showcases (company_id, niche, description, cover_path, daily_booking_limit, is_active, sort_order)
values (
  '50000000-0000-4000-a000-000000000001', 'Hotel',
  'Habitaciones con check-in a las 15:00, spa y cena degustación, con complementos como desayuno o parking.',
  '50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000001-dd1bf36390e5.webp',
  8, true, 1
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
  '51000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000001', 'valencia',
  'Hotel Mirador del Turia', 'Paseo de la Alameda', 'Valencia', null, 'hola@hotel-mirador.example', null, null,
  '50000000-0000-4000-a000-000000000001/branches/58000000-0000-4000-a000-000000000010-0f6dd44fc3cc.webp',
  '{"title": "Hotel Mirador del Turia", "subtitle": "Valencia · Recepción 24 horas"}',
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

-- Redes (genéricas: el negocio no existe) --------------------------------------------------
insert into public.social_links (id, company_id, branch_id, network, label, url, is_visible, sort_order)
values
  ('59000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000001', null, 'instagram', null,
   'https://www.instagram.com/', true, 1),
  ('59000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000001', null, 'email', null,
   'mailto:hola@hotel-mirador.example', true, 2)
on conflict (id) do update set network = excluded.network, url = excluded.url, sort_order = excluded.sort_order;

-- Catálogo ----------------------------------------------------------------------------------
-- Las habitaciones son una noche: check-in 15:00, 20 h hasta el check-out de las 11:00. La
-- capacidad es el número de habitaciones de ese tipo (cupo por servicio, fase 08).
insert into public.catalog_items (
  id, company_id, kind, name, reference, short_description, description, price, duration_minutes,
  buffer_before_minutes, buffer_after_minutes, capacity, allow_in_booking, stock, is_active, is_featured, sort_order
)
values
  ('52000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000001', 'service',
   'Habitación Doble Superior · 1 noche', 'HAB-DOBLE', 'Cama de 180, balcón y vistas al jardín del Turia.',
   $d$Nuestra habitación más pedida: 28 m², cama de 180 × 200, balcón con vistas al antiguo cauce del Turia y baño con ducha de lluvia.

- Check-in desde las 15:00 y check-out hasta las 11:00.
- Wifi, aire acondicionado y cafetera de cápsulas.
- Añade el desayuno buffet o el parking al reservar.$d$,
   119, 1200, 0, 0, 6, false, null, true, true, 1),
  ('52000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000001', 'service',
   'Suite Mirador · 1 noche', 'HAB-SUITE', 'Salón con ventanal, bañera exenta y vistas a la ciudad.',
   $d$La suite de la última planta: 45 m² con salón independiente, bañera exenta junto al ventanal y vistas a la Ciudad de las Artes.

- Incluye botella de agua y bombones de bienvenida.
- Acceso gratuito al circuito spa durante la estancia.$d$,
   189, 1200, 0, 0, 2, false, null, true, true, 2),
  ('52000000-0000-4000-a000-000000000003', '50000000-0000-4000-a000-000000000001', 'service',
   'Circuito spa 90 minutos', 'SPA-90', 'Piscina climatizada, sauna, baño turco y zona de relajación.',
   $d$Noventa minutos para desconectar: piscina climatizada con chorros, sauna finlandesa, baño turco y zona de relajación con infusiones.

Abierto también a quien no se aloja en el hotel. Te damos albornoz, toalla y zapatillas.$d$,
   35, 90, 0, 15, 8, false, null, true, true, 3),
  ('52000000-0000-4000-a000-000000000004', '50000000-0000-4000-a000-000000000001', 'service',
   'Cena degustación', 'REST-DEGUST', 'Siete pases de cocina mediterránea de temporada.',
   $d$Siete pases que cambian con la temporada y el mercado de Russafa. Cuéntanos tus alergias al reservar y adaptamos el menú.$d$,
   65, 150, 0, 0, 10, false, null, true, false, 4),
  ('52000000-0000-4000-a000-000000000011', '50000000-0000-4000-a000-000000000001', 'product',
   'Desayuno buffet', 'EXT-DESAYUNO', 'Por persona: bollería del día, fruta, huevos al momento y café.',
   null, 16, null, 0, 0, 1, true, null, true, false, 10),
  ('52000000-0000-4000-a000-000000000012', '50000000-0000-4000-a000-000000000001', 'product',
   'Parking cubierto', 'EXT-PARKING', 'Plaza en el aparcamiento del hotel, por noche.',
   null, 18, null, 0, 0, 1, true, null, true, false, 11),
  ('52000000-0000-4000-a000-000000000013', '50000000-0000-4000-a000-000000000001', 'product',
   'Late check-out (14:00)', 'EXT-LATE', 'Quédate en la habitación hasta las 14:00.',
   null, 30, null, 0, 0, 1, true, null, true, false, 12),
  ('52000000-0000-4000-a000-000000000014', '50000000-0000-4000-a000-000000000001', 'product',
   'Cama supletoria', 'EXT-CAMA', 'Para un niño o un adulto, por noche.',
   null, 25, null, 0, 0, 1, true, null, true, false, 13),
  ('52000000-0000-4000-a000-000000000015', '50000000-0000-4000-a000-000000000001', 'product',
   'Cava de bienvenida', 'EXT-CAVA', 'Botella de cava valenciano fría en la habitación.',
   null, 28, null, 0, 0, 1, true, null, true, false, 14)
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
  ('53000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001', 'Tamaño', '28 m²', 1),
  ('53000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001', 'Ocupación', 'Hasta 2 adultos y 1 niño', 2),
  ('53000000-0000-4000-a000-000000000003', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000002', 'Tamaño', '45 m²', 1),
  ('53000000-0000-4000-a000-000000000004', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000002', 'Incluye', 'Circuito spa para dos', 2),
  ('53000000-0000-4000-a000-000000000005', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000003', 'Edad mínima', '16 años', 1),
  ('53000000-0000-4000-a000-000000000006', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000004', 'Bebida', 'Maridaje opcional en la mesa', 1)
on conflict (id) do update set label = excluded.label, value = excluded.value, sort_order = excluded.sort_order;

insert into public.catalog_item_photos (id, company_id, item_id, path, thumb_path, alt, is_cover, sort_order)
values
  ('54000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000011-81408dc7cbcd.webp',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000011-81408dc7cbcd.thumb.webp',
   'Habitación doble superior', true, 1),
  ('54000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001',
   '50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000006-90f934e72dca.webp',
   '50000000-0000-4000-a000-000000000001/site/58000000-0000-4000-a000-000000000006-90f934e72dca.thumb.webp',
   'Cama con ropa blanca recién preparada', false, 2),
  ('54000000-0000-4000-a000-000000000003', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000002',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000012-265e89558cf2.webp',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000012-265e89558cf2.thumb.webp',
   'Suite con vistas a la ciudad', true, 1),
  ('54000000-0000-4000-a000-000000000004', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000003',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000013-983b0efa717d.webp',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000013-983b0efa717d.thumb.webp',
   'Piscina interior del spa', true, 1),
  ('54000000-0000-4000-a000-000000000005', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000004',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000014-f26cfc1cc880.webp',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000014-f26cfc1cc880.thumb.webp',
   'Plato de la cena degustación', true, 1),
  ('54000000-0000-4000-a000-000000000006', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000011',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000015-58b3485b4eb1.webp',
   '50000000-0000-4000-a000-000000000001/catalog/58000000-0000-4000-a000-000000000015-58b3485b4eb1.thumb.webp',
   'Desayuno buffet', true, 1)
on conflict (id) do update set
  item_id = excluded.item_id, path = excluded.path, thumb_path = excluded.thumb_path, alt = excluded.alt,
  is_cover = excluded.is_cover, sort_order = excluded.sort_order;

-- Complementos: las habitaciones admiten todos; la cena, el cava.
insert into public.service_products (company_id, service_id, product_id, max_quantity, sort_order)
values
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000011', 4, 1),
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000012', 1, 2),
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000013', 1, 3),
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000014', 1, 4),
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000015', 2, 5),
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000002', '52000000-0000-4000-a000-000000000011', 4, 1),
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000002', '52000000-0000-4000-a000-000000000012', 1, 2),
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000002', '52000000-0000-4000-a000-000000000013', 1, 3),
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000002', '52000000-0000-4000-a000-000000000015', 2, 4),
  ('50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000004', '52000000-0000-4000-a000-000000000015', 2, 1)
on conflict (service_id, product_id) do update set max_quantity = excluded.max_quantity, sort_order = excluded.sort_order;

-- Promoción vigente (se renueva cada vez que se ejecuta el script).
insert into public.discounts (id, company_id, item_id, label, type, value, starts_at, ends_at, branch_id, is_active)
values ('5a000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000001',
        '52000000-0000-4000-a000-000000000002', 'Escapada a Valencia', 'percent', 10,
        now() - interval '1 day', now() + interval '60 days', null, true)
on conflict (id) do update set
  label = excluded.label, type = excluded.type, value = excluded.value,
  starts_at = excluded.starts_at, ends_at = excluded.ends_at, is_active = true;

-- Información adicional --------------------------------------------------------------------
insert into public.booking_fields (id, company_id, service_id, label, help_text, placeholder, type, options, required, validation, is_active, sort_order)
values
  ('55000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000001', null,
   'Número de personas', null, null, 'number', '[]', true, '{"min": 1, "max": 6}', true, 1),
  ('55000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000001',
   'Hora estimada de llegada', 'Así tenemos la habitación lista.', null, 'select',
   '[{"value": "15-17", "label": "Entre las 15:00 y las 17:00"}, {"value": "17-20", "label": "Entre las 17:00 y las 20:00"},
     {"value": "20-23", "label": "Entre las 20:00 y las 23:00"}, {"value": "tarde", "label": "Después de las 23:00"}]',
   false, '{}', true, 2),
  ('55000000-0000-4000-a000-000000000003', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000002',
   'Hora estimada de llegada', 'Así tenemos la suite lista.', null, 'select',
   '[{"value": "15-17", "label": "Entre las 15:00 y las 17:00"}, {"value": "17-20", "label": "Entre las 17:00 y las 20:00"},
     {"value": "20-23", "label": "Entre las 20:00 y las 23:00"}, {"value": "tarde", "label": "Después de las 23:00"}]',
   false, '{}', true, 3),
  ('55000000-0000-4000-a000-000000000004', '50000000-0000-4000-a000-000000000001', '52000000-0000-4000-a000-000000000004',
   'Alergias o intolerancias', null, null, 'multiselect',
   '[{"value": "gluten", "label": "Gluten"}, {"value": "lactosa", "label": "Lactosa"},
     {"value": "frutos-secos", "label": "Frutos secos"}, {"value": "marisco", "label": "Marisco"}]',
   false, '{}', true, 4),
  ('55000000-0000-4000-a000-000000000005', '50000000-0000-4000-a000-000000000001', null,
   'Peticiones especiales', 'Cuna, habitación alta, celebración…', null, 'textarea', '[]', false, '{"maxLength": 500}', true, 5)
on conflict (id) do update set
  service_id = excluded.service_id, label = excluded.label, help_text = excluded.help_text, options = excluded.options,
  required = excluded.required, validation = excluded.validation, is_active = excluded.is_active, sort_order = excluded.sort_order;

-- Owner opcional -----------------------------------------------------------------------------
-- Para entrar a /admin de la muestra, pon entre las comillas el correo de una cuenta que ya
-- exista (p. ej. la del superadmin). Vacío, no hace nada.
insert into public.company_members (company_id, user_id, role)
select '50000000-0000-4000-a000-000000000001', u.id, 'owner'
from auth.users u
where lower(u.email) = lower(btrim(''))
on conflict (company_id, user_id) do nothing;

commit;

select c.slug, c.name, c.site_plan, s.daily_booking_limit,
       (select count(*) from public.catalog_items i where i.company_id = c.id) as items
from public.companies c join public.platform_showcases s on s.company_id = c.id
where c.id = '50000000-0000-4000-a000-000000000001';

-- Demo del panel «Aura Estética» (fase 17, D35) · 1/4: empresa, usuarios, sedes y catálogo.
-- Centro de estética ficticio con 3 sedes en Madrid (Europe/Madrid, EUR, IVA incluido).
-- NO tiene sitio público: se entra al panel desde la landing («Ver el panel por dentro») con el
-- usuario compartido `visitante@aura-estetica.example` (rol admin), por enlace mágico sin correo.
--
-- Uso: después de la migración 20261208195659_panel_demo y de subir las imágenes
-- (scripts/showcase/upload-images.mjs --site aura-estetica). Orden: 00-reset → 01 → 02 → 03 → 04.
--   Producción: lo ejecuta cada noche .github/workflows/panel-demo-reset.yml; a mano, en el
--               SQL Editor, cada archivo completo y en orden.
--   Local:      `pnpm db:reset` ya lo carga (supabase/config.toml → [db.seed]).
--
-- Es idempotente (ids fijos con prefijo 8). Los usuarios no tienen una contraseña conocida:
-- nadie entra con contraseña, solo con el enlace que genera el Worker.

begin;

-- Usuarios -----------------------------------------------------------------------------------
-- 8b…01 es el usuario compartido (admin). 8b…02 es la dueña ficticia (owner: la regla «siempre
-- un owner» y que el admin no pueda tocarla). 8b…03-05 son staff ficticios, uno por sede.
with u (id, email, name) as (
  values
    ('8b000000-0000-4000-a000-000000000001'::uuid, 'visitante@aura-estetica.example', 'Visitante de la demo'),
    ('8b000000-0000-4000-a000-000000000002'::uuid, 'elena.marin@aura-estetica.example', 'Elena Marín'),
    ('8b000000-0000-4000-a000-000000000003'::uuid, 'carla.ruiz@aura-estetica.example', 'Carla Ruiz'),
    ('8b000000-0000-4000-a000-000000000004'::uuid, 'nuria.gil@aura-estetica.example', 'Nuria Gil'),
    ('8b000000-0000-4000-a000-000000000005'::uuid, 'irene.soto@aura-estetica.example', 'Irene Soto')
),
ins as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  select
    '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
    extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}',
    -- `password_set`: el panel no le pide crear contraseña (session.ts → needsPassword).
    jsonb_build_object('name', u.name, 'password_set', true), now(), now(),
    '', '', '', ''
  from u
  on conflict (id) do update set
    email = excluded.email,
    encrypted_password = excluded.encrypted_password,
    raw_user_meta_data = excluded.raw_user_meta_data,
    email_change = '',
    email_change_token_new = '',
    banned_until = null,
    updated_at = now()
  returning id, email
)
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), ins.id, ins.id::text,
  jsonb_build_object('sub', ins.id::text, 'email', ins.email, 'email_verified', true), 'email', now(), now(), now()
from ins
on conflict (provider_id, provider) do update set identity_data = excluded.identity_data;

-- Empresa ------------------------------------------------------------------------------------
insert into public.companies (
  id, slug, name, legal_name, tax_id, timezone, currency, locale, contact_email, contact_phone, whatsapp,
  footer, seo, booking_settings, site_plan
)
values (
  '80000000-0000-4000-a000-000000000001', 'aura-estetica', 'Aura Estética', 'Aura Estética S.L. (ficticia)', null,
  'Europe/Madrid', 'EUR', 'es-ES', 'hola@aura-estetica.example', null, null,
  '{"text": "Centro de estética en Madrid. Panel de demostración de Servigo.", "address": "Calle de Velázquez, Madrid",
    "links": [], "show_socials": true, "show_powered_by": true}',
  '{"title": "Aura Estética · Madrid", "description": "Tratamientos faciales, láser, manicura y masajes en Madrid."}',
  '{"auto_confirm": false, "min_lead_minutes": 120, "max_days_ahead": 60, "slot_step_minutes": 15,
    "allow_customer_cancel": true, "cancel_limit_hours": 24, "require_email": true, "staff_can_see_revenue": false,
    "terms_text": "Cancelación gratuita hasta 24 horas antes. Llega 5 minutos antes de tu cita."}',
  'pro'
)
on conflict (id) do update set
  slug = excluded.slug, name = excluded.name, legal_name = excluded.legal_name, timezone = excluded.timezone,
  currency = excluded.currency, locale = excluded.locale, contact_email = excluded.contact_email,
  contact_phone = excluded.contact_phone, whatsapp = excluded.whatsapp, footer = excluded.footer, seo = excluded.seo,
  booking_settings = excluded.booking_settings, site_plan = excluded.site_plan, status = 'active', demo_expires_at = null;

insert into public.platform_showcases (company_id, kind, niche, description, login_email, is_active, sort_order)
values ('80000000-0000-4000-a000-000000000001', 'panel', 'Centro de estética',
        'Panel de demostración: 3 sedes, equipo y 6 meses de reservas.', 'visitante@aura-estetica.example', true, 0)
on conflict (company_id) do update set
  kind = excluded.kind, niche = excluded.niche, description = excluded.description,
  login_email = excluded.login_email, is_active = true;

-- Sedes --------------------------------------------------------------------------------------
-- Pozuelo tiene horario propio (03-horarios.sql); las otras dos usan el de la empresa.
insert into public.branches (
  id, company_id, slug, name, address, city, phone, email, timezone, cover_image_path, header,
  own_availability, own_catalog, is_active, sort_order, show_sponsors
)
values
  ('81000000-0000-4000-a000-000000000001', '80000000-0000-4000-a000-000000000001', 'salamanca', 'Aura Salamanca',
   'Calle de Velázquez', 'Madrid', null, 'salamanca@aura-estetica.example', null,
   '80000000-0000-4000-a000-000000000001/branches/88000000-0000-4000-a000-000000000010-4c50764b16fd.webp',
   '{"title": "Aura Salamanca", "subtitle": "Lunes a sábado"}', false, false, true, 1, false),
  ('81000000-0000-4000-a000-000000000002', '80000000-0000-4000-a000-000000000001', 'chamberi', 'Aura Chamberí',
   'Calle de Fuencarral', 'Madrid', null, 'chamberi@aura-estetica.example', null,
   '80000000-0000-4000-a000-000000000001/branches/88000000-0000-4000-a000-000000000011-bb04f449f4ca.webp',
   '{"title": "Aura Chamberí", "subtitle": "Lunes a sábado"}', false, false, true, 2, false),
  ('81000000-0000-4000-a000-000000000003', '80000000-0000-4000-a000-000000000001', 'pozuelo', 'Aura Pozuelo',
   'Avenida de Europa', 'Pozuelo de Alarcón', null, 'pozuelo@aura-estetica.example', null,
   '80000000-0000-4000-a000-000000000001/branches/88000000-0000-4000-a000-000000000012-82aa0b130ef5.webp',
   '{"title": "Aura Pozuelo", "subtitle": "Martes a sábado"}', true, false, true, 3, false)
on conflict (id) do update set
  slug = excluded.slug, name = excluded.name, address = excluded.address, city = excluded.city, email = excluded.email,
  cover_image_path = excluded.cover_image_path, header = excluded.header,
  own_availability = excluded.own_availability, is_active = true, sort_order = excluded.sort_order;

-- Miembros: el admin compartido ve todas las sedes; cada staff, la suya.
insert into public.company_members (company_id, user_id, role, branch_ids)
values
  ('80000000-0000-4000-a000-000000000001', '8b000000-0000-4000-a000-000000000002', 'owner', null),
  ('80000000-0000-4000-a000-000000000001', '8b000000-0000-4000-a000-000000000001', 'admin', null),
  ('80000000-0000-4000-a000-000000000001', '8b000000-0000-4000-a000-000000000003', 'staff',
   array['81000000-0000-4000-a000-000000000001'::uuid]),
  ('80000000-0000-4000-a000-000000000001', '8b000000-0000-4000-a000-000000000004', 'staff',
   array['81000000-0000-4000-a000-000000000002'::uuid]),
  ('80000000-0000-4000-a000-000000000001', '8b000000-0000-4000-a000-000000000005', 'staff',
   array['81000000-0000-4000-a000-000000000003'::uuid])
on conflict (company_id, user_id) do update set role = excluded.role, branch_ids = excluded.branch_ids;

insert into public.social_links (id, company_id, branch_id, network, label, url, is_visible, sort_order)
values
  ('89000000-0000-4000-a000-000000000001', '80000000-0000-4000-a000-000000000001', null, 'instagram', null,
   'https://www.instagram.com/', true, 1),
  ('89000000-0000-4000-a000-000000000002', '80000000-0000-4000-a000-000000000001', null, 'email', null,
   'mailto:hola@aura-estetica.example', true, 2)
on conflict (id) do update set network = excluded.network, url = excluded.url, sort_order = excluded.sort_order;

-- Catálogo -----------------------------------------------------------------------------------
insert into public.catalog_items (
  id, company_id, kind, name, reference, short_description, description, price, duration_minutes,
  buffer_before_minutes, buffer_after_minutes, capacity, allow_in_booking, stock, is_active, is_featured, sort_order
)
values
  ('82000000-0000-4000-a000-000000000001', '80000000-0000-4000-a000-000000000001', 'service',
   'Higiene facial profunda', 'FAC-HIGIENE', 'Limpieza, extracción, mascarilla y masaje facial.',
   $d$Nuestro tratamiento estrella: limpieza con vapor, extracción, exfoliación, mascarilla según tu tipo de piel y un masaje facial relajante.$d$,
   55, 60, 0, 10, 1, false, null, true, true, 1),
  ('82000000-0000-4000-a000-000000000002', '80000000-0000-4000-a000-000000000001', 'service',
   'Peeling químico', 'FAC-PEELING', 'Renueva la piel y unifica el tono.', null,
   70, 45, 0, 10, 1, false, null, true, false, 2),
  ('82000000-0000-4000-a000-000000000003', '80000000-0000-4000-a000-000000000001', 'service',
   'Fototerapia LED', 'FAC-LED', 'Luz roja para estimular el colágeno.', null,
   40, 30, 0, 0, 1, false, null, true, false, 3),
  ('82000000-0000-4000-a000-000000000004', '80000000-0000-4000-a000-000000000001', 'service',
   'Depilación láser (zona media)', 'LAS-MEDIA', 'Axilas, ingles o medio brazo.', null,
   49, 30, 0, 10, 1, false, null, true, true, 4),
  ('82000000-0000-4000-a000-000000000005', '80000000-0000-4000-a000-000000000001', 'service',
   'Depilación con cera (piernas)', 'CERA-PIERNAS', 'Piernas completas con cera tibia.', null,
   32, 45, 0, 0, 1, false, null, true, false, 5),
  ('82000000-0000-4000-a000-000000000006', '80000000-0000-4000-a000-000000000001', 'service',
   'Manicura semipermanente', 'MAN-SEMI', 'Hasta 3 semanas de color.', null,
   25, 45, 0, 0, 2, false, null, true, true, 6),
  ('82000000-0000-4000-a000-000000000007', '80000000-0000-4000-a000-000000000001', 'service',
   'Masaje relajante', 'MAS-RELAX', '60 minutos de masaje con aceites calientes.', null,
   58, 60, 0, 15, 1, false, null, true, true, 7),
  ('82000000-0000-4000-a000-000000000008', '80000000-0000-4000-a000-000000000001', 'service',
   'Masaje con piedras calientes', 'MAS-PIEDRAS', 'Basalto caliente para soltar tensiones.', null,
   72, 75, 0, 15, 1, false, null, true, false, 8),
  ('82000000-0000-4000-a000-000000000009', '80000000-0000-4000-a000-000000000001', 'service',
   'Diseño de cejas', 'CEJ-DISENO', 'Visagismo, depilación y tinte.', null,
   18, 30, 0, 0, 1, false, null, true, false, 9),
  ('82000000-0000-4000-a000-000000000021', '80000000-0000-4000-a000-000000000001', 'product',
   'Sérum hidratante 30 ml', 'PRD-SERUM', 'Ácido hialurónico para casa.', null, 29.90, null, 0, 0, 1, true, null, true, false, 20),
  ('82000000-0000-4000-a000-000000000022', '80000000-0000-4000-a000-000000000001', 'product',
   'Mascarilla extra', 'PRD-MASCARILLA', 'Añádela a tu facial.', null, 12, null, 0, 0, 1, true, null, true, false, 21),
  ('82000000-0000-4000-a000-000000000023', '80000000-0000-4000-a000-000000000001', 'product',
   'Aceite de masaje 100 ml', 'PRD-ACEITE', 'El mismo de la cabina, para casa.', null, 18, null, 0, 0, 1, true, null, true, false, 22),
  ('82000000-0000-4000-a000-000000000024', '80000000-0000-4000-a000-000000000001', 'product',
   'Esmalte de regalo', 'PRD-ESMALTE', 'Para retocar en casa.', null, 9.50, null, 0, 0, 1, true, null, true, false, 23),
  ('82000000-0000-4000-a000-000000000025', '80000000-0000-4000-a000-000000000001', 'product',
   'Crema post-depilación', 'PRD-POST', 'Calma la piel tras el láser o la cera.', null, 14, null, 0, 0, 1, true, null, true, false, 24)
on conflict (id) do update set
  name = excluded.name, reference = excluded.reference, short_description = excluded.short_description,
  description = excluded.description, price = excluded.price, duration_minutes = excluded.duration_minutes,
  buffer_before_minutes = excluded.buffer_before_minutes, buffer_after_minutes = excluded.buffer_after_minutes,
  capacity = excluded.capacity, allow_in_booking = excluded.allow_in_booking, stock = excluded.stock,
  is_active = excluded.is_active, is_featured = excluded.is_featured, sort_order = excluded.sort_order;

insert into public.catalog_item_details (id, company_id, item_id, label, value, sort_order)
values
  ('83000000-0000-4000-a000-000000000001', '80000000-0000-4000-a000-000000000001', '82000000-0000-4000-a000-000000000001', 'Duración', '60 minutos', 1),
  ('83000000-0000-4000-a000-000000000002', '80000000-0000-4000-a000-000000000001', '82000000-0000-4000-a000-000000000004', 'Sesiones', 'Entre 6 y 8, cada 6 semanas', 1),
  ('83000000-0000-4000-a000-000000000003', '80000000-0000-4000-a000-000000000001', '82000000-0000-4000-a000-000000000006', 'Duración del color', 'Hasta 3 semanas', 1)
on conflict (id) do update set label = excluded.label, value = excluded.value, sort_order = excluded.sort_order;

insert into public.catalog_item_photos (id, company_id, item_id, path, thumb_path, alt, is_cover, sort_order)
select ('84000000-0000-4000-a000-0000000000' || lpad(n::text, 2, '0'))::uuid, '80000000-0000-4000-a000-000000000001',
       item::uuid, path, replace(path, '.webp', '.thumb.webp'), alt, true, 1
from (values
  (1, '82000000-0000-4000-a000-000000000001', '80000000-0000-4000-a000-000000000001/catalog/88000000-0000-4000-a000-000000000013-d67abcb55864.webp', 'Higiene facial profunda'),
  (2, '82000000-0000-4000-a000-000000000002', '80000000-0000-4000-a000-000000000001/catalog/88000000-0000-4000-a000-000000000018-de4046379a00.webp', 'Peeling químico facial'),
  (3, '82000000-0000-4000-a000-000000000003', '80000000-0000-4000-a000-000000000001/catalog/88000000-0000-4000-a000-000000000019-453a5bd1569a.webp', 'Fototerapia LED'),
  (4, '82000000-0000-4000-a000-000000000004', '80000000-0000-4000-a000-000000000001/catalog/88000000-0000-4000-a000-000000000014-e640b4786c1c.webp', 'Depilación láser'),
  (5, '82000000-0000-4000-a000-000000000005', '80000000-0000-4000-a000-000000000001/catalog/88000000-0000-4000-a000-000000000017-02f7e53bc551.webp', 'Depilación con cera'),
  (6, '82000000-0000-4000-a000-000000000006', '80000000-0000-4000-a000-000000000001/catalog/88000000-0000-4000-a000-000000000015-6b296609b293.webp', 'Manicura semipermanente'),
  (7, '82000000-0000-4000-a000-000000000007', '80000000-0000-4000-a000-000000000001/catalog/88000000-0000-4000-a000-000000000016-d284fceaf2e9.webp', 'Masaje relajante'),
  (8, '82000000-0000-4000-a000-000000000008', '80000000-0000-4000-a000-000000000001/site/88000000-0000-4000-a000-000000000005-bb4735541722.webp', 'Masaje con piedras calientes'),
  (9, '82000000-0000-4000-a000-000000000009', '80000000-0000-4000-a000-000000000001/catalog/88000000-0000-4000-a000-000000000020-5bf2cb0eea3d.webp', 'Diseño de cejas'),
  (10, '82000000-0000-4000-a000-000000000021', '80000000-0000-4000-a000-000000000001/catalog/88000000-0000-4000-a000-000000000021-7eb4d2049439.webp', 'Sérum hidratante')
) p(n, item, path, alt)
on conflict (id) do update set item_id = excluded.item_id, path = excluded.path, thumb_path = excluded.thumb_path, alt = excluded.alt;

-- Complementos: faciales → sérum y mascarilla; masajes → aceite; manicura → esmalte;
-- depilación → crema post-depilación.
insert into public.service_products (company_id, service_id, product_id, max_quantity, sort_order)
select '80000000-0000-4000-a000-000000000001'::uuid, s::uuid, p::uuid, 2, o
from (values
  ('82000000-0000-4000-a000-000000000001', '82000000-0000-4000-a000-000000000021', 1),
  ('82000000-0000-4000-a000-000000000001', '82000000-0000-4000-a000-000000000022', 2),
  ('82000000-0000-4000-a000-000000000002', '82000000-0000-4000-a000-000000000021', 1),
  ('82000000-0000-4000-a000-000000000003', '82000000-0000-4000-a000-000000000021', 1),
  ('82000000-0000-4000-a000-000000000004', '82000000-0000-4000-a000-000000000025', 1),
  ('82000000-0000-4000-a000-000000000005', '82000000-0000-4000-a000-000000000025', 1),
  ('82000000-0000-4000-a000-000000000006', '82000000-0000-4000-a000-000000000024', 1),
  ('82000000-0000-4000-a000-000000000007', '82000000-0000-4000-a000-000000000023', 1),
  ('82000000-0000-4000-a000-000000000008', '82000000-0000-4000-a000-000000000023', 1)
) x(s, p, o)
on conflict (service_id, product_id) do update set max_quantity = excluded.max_quantity, sort_order = excluded.sort_order;

insert into public.discounts (id, company_id, item_id, label, type, value, starts_at, ends_at, branch_id, is_active)
values ('8a000000-0000-4000-a000-000000000001', '80000000-0000-4000-a000-000000000001',
        '82000000-0000-4000-a000-000000000003', 'Lanzamiento LED', 'percent', 20,
        now() - interval '3 days', now() + interval '30 days', null, true)
on conflict (id) do update set
  label = excluded.label, value = excluded.value, starts_at = excluded.starts_at, ends_at = excluded.ends_at, is_active = true;

-- Información adicional (todas opcionales: la simulación no las responde) ---------------------
insert into public.booking_fields (id, company_id, service_id, label, help_text, placeholder, type, options, required, validation, is_active, sort_order)
values
  ('85000000-0000-4000-a000-000000000001', '80000000-0000-4000-a000-000000000001', null,
   '¿Es tu primera visita?', null, null, 'radio',
   '[{"value": "si", "label": "Sí"}, {"value": "no", "label": "No, ya he venido"}]', false, '{}', true, 1),
  ('85000000-0000-4000-a000-000000000002', '80000000-0000-4000-a000-000000000001', '82000000-0000-4000-a000-000000000004',
   'Fototipo de piel', 'Si no lo sabes, lo vemos en cabina.', null, 'select',
   '[{"value": "i-ii", "label": "Muy clara (I-II)"}, {"value": "iii-iv", "label": "Media (III-IV)"}, {"value": "v-vi", "label": "Oscura (V-VI)"}]',
   false, '{}', true, 2),
  ('85000000-0000-4000-a000-000000000003', '80000000-0000-4000-a000-000000000001', null,
   'Alergias o tratamientos recientes', null, 'Retinol, antibióticos, alergia al látex…', 'textarea', '[]', false,
   '{"maxLength": 500}', true, 3)
on conflict (id) do update set
  service_id = excluded.service_id, label = excluded.label, help_text = excluded.help_text, placeholder = excluded.placeholder,
  type = excluded.type, options = excluded.options, required = excluded.required, validation = excluded.validation,
  is_active = true, sort_order = excluded.sort_order;

commit;

select c.slug, s.kind, s.login_email,
       (select count(*) from public.branches b where b.company_id = c.id) as sedes,
       (select count(*) from public.catalog_items i where i.company_id = c.id) as items,
       (select count(*) from public.company_members m where m.company_id = c.id) as miembros
from public.companies c join public.platform_showcases s on s.company_id = c.id
where c.id = '80000000-0000-4000-a000-000000000001';

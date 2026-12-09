-- Textos legales por país (D36): Colombia (Ley 1581 de 2012) o España (RGPD, LOPDGDD y LSSI).
-- La landing elige por el país de la visita y cada empresa por su zona horaria
-- (src/shared/legal.ts). Aquí: los datos del titular de Servigo (Roquintech), que edita el
-- superadmin en la consola, y la razón social y el NIT/NIF de cada empresa para su aviso legal.

-- ---------------------------------------------------------------------------
-- Titular de la plataforma: una sola fila (la consola la edita; la landing la lee).
-- ---------------------------------------------------------------------------
create table public.platform_legal (
  id boolean primary key default true check (id),
  legal_name text not null default '' check (length(legal_name) <= 160),
  tax_id text not null default '' check (length(tax_id) <= 40),
  -- País donde está constituida Roquintech: decide la ley para visitas de fuera de CO y la UE.
  country char(2) not null default 'CO' check (country in ('CO', 'ES')),
  address text not null default '' check (length(address) <= 240),
  email text not null default '' check (email = '' or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null default '' check (length(phone) <= 40),
  -- Inscripción registral: Registro Mercantil (España) o matrícula mercantil (Colombia).
  registry text not null default '' check (length(registry) <= 300),
  -- Representante en la UE (art. 27 RGPD), solo si Roquintech no está establecida en la UE.
  eu_representative text not null default '' check (length(eu_representative) <= 300),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.platform_legal
  for each row execute function public.set_updated_at();

insert into public.platform_legal (id) values (true);

alter table public.platform_legal enable row level security;
create policy platform_legal_select on public.platform_legal
  for select to authenticated using (public.is_platform_admin());
create policy platform_legal_update on public.platform_legal
  for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

-- ---------------------------------------------------------------------------
-- get_public_plans: añade `legal` (misma caché y versión que el catálogo, D33).
-- ---------------------------------------------------------------------------
create or replace function public.get_public_plans()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'currencies', coalesce((
      select jsonb_agg(jsonb_build_object(
        'code', c.code, 'locale', c.locale, 'countries', to_jsonb(c.countries),
        'is_default', c.is_default, 'tax_note', c.tax_note
      ) order by c.sort_order, c.code)
      from public.platform_currencies c where c.is_active
    ), '[]'::jsonb),
    'plans', coalesce((
      select jsonb_agg(jsonb_build_object(
        'code', p.code, 'name', p.name, 'tagline', p.tagline, 'site_plan', p.site_plan,
        'is_featured', p.is_featured, 'cta_label', p.cta_label, 'prices', p.prices
      ) order by p.sort_order, p.name)
      from public.platform_plans p where p.is_active
    ), '[]'::jsonb),
    'features', coalesce((
      select jsonb_agg(jsonb_build_object('label', f.label, 'values', f."values") order by f.sort_order, f.label)
      from public.platform_plan_features f where f.is_active
    ), '[]'::jsonb),
    'extras', coalesce((
      select jsonb_agg(jsonb_build_object(
        'code', e.code, 'name', e.name, 'description', e.description, 'price_mode', e.price_mode,
        'prices', e.prices, 'note', e.note
      ) order by e.sort_order, e.name)
      from public.platform_extras e where e.is_active
    ), '[]'::jsonb),
    'showcases', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', c.slug::text, 'name', c.name, 'niche', s.niche, 'description', s.description,
        'cover_path', s.cover_path, 'currency', c.currency,
        'city', (select b.city from public.branches b
                  where b.company_id = c.id and b.is_active
                  order by b.sort_order, b.created_at limit 1)
      ) order by s.sort_order, c.name)
      from public.platform_showcases s
      join public.companies c on c.id = s.company_id
      where s.is_active and s.kind = 'site' and c.status = 'active' and c.demo_expires_at is null
    ), '[]'::jsonb),
    'panel_demo', exists (
      select 1 from public.platform_showcases s join public.companies c on c.id = s.company_id
      where s.kind = 'panel' and s.is_active and c.status = 'active'
    ),
    'legal', (
      select jsonb_build_object(
        'legal_name', l.legal_name, 'tax_id', l.tax_id, 'country', l.country, 'address', l.address,
        'email', l.email, 'phone', l.phone, 'registry', l.registry, 'eu_representative', l.eu_representative,
        'updated_at', l.updated_at
      )
      from public.platform_legal l
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- Privacidad y aviso legal de cada empresa: razón social y NIT/NIF (ya eran datos del perfil).
-- ---------------------------------------------------------------------------
create or replace function public.get_public_privacy(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'policy', c.privacy_policy,
    'updated_at', c.privacy_updated_at,
    'legal_name', nullif(btrim(c.legal_name), ''),
    'tax_id', nullif(btrim(c.tax_id), '')
  )
  from public.public_company(p_slug) c
  where c.id is not null;
$$;

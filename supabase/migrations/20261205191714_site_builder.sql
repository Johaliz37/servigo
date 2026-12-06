-- Fase 14: constructor de sitios (D32).
-- `site_config` guarda el diseño del portal público de la empresa: tema, colores (c3 y neutros),
-- tipografía, encabezado, pie, secciones ordenadas e imágenes (rutas del bucket `media`). Nulo
-- mientras la empresa no use el constructor: el sitio usa entonces `defaultSiteConfig`
-- (src/shared/site-builder). Nombre, logo, contacto, colores c1/c2 y el pie siguen en sus columnas.
-- La forma completa la valida el panel (Zod) y la lectura tolerante de `parseSiteConfig`; aquí solo
-- se acota el tipo y el tamaño.

alter table public.companies
  add column site_config jsonb
    constraint companies_site_config_valid check (
      site_config is null
      or (jsonb_typeof(site_config) = 'object' and octet_length(site_config::text) <= 65536)
    ),
  add column site_plan text not null default 'basic'
    constraint companies_site_plan_valid check (site_plan in ('basic', 'pro'));

comment on column public.companies.site_config is
  'Constructor de sitios (fase 14, D32). Nulo = configuración por defecto.';
comment on column public.companies.site_plan is
  'Plan del sitio público: basic | pro. Solo lo cambia el superadmin (companies_guard_platform_fields).';

-- El plan, como el slug y el estado, solo lo cambia el superadmin.
create or replace function public.companies_guard_platform_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.slug is distinct from old.slug
      or new.status is distinct from old.status
      or new.site_plan is distinct from old.site_plan)
     and coalesce(auth.role(), '') = 'authenticated'
     and not public.is_platform_admin() then
    raise exception 'Solo el superadmin puede cambiar el slug, el estado o el plan de la empresa'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

-- El sitio público lee el diseño y el plan junto con el resto de la empresa (una sola lectura
-- cacheada, D27). Misma forma que en la fase 09 más `config` y `plan`.
create or replace function public.get_public_site(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'company', jsonb_build_object(
      'name', c.name,
      'logo_path', c.logo_path,
      'hero_image_path', c.hero_image_path,
      'primary_color', c.primary_color,
      'secondary_color', c.secondary_color,
      'footer', c.footer,
      'seo', c.seo,
      'contact', jsonb_build_object('email', c.contact_email, 'phone', c.contact_phone, 'whatsapp', c.whatsapp)
    ),
    'config', c.site_config,
    'plan', c.site_plan,
    'branches', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', b.slug, 'name', b.name, 'city', b.city, 'cover_image_path', b.cover_image_path,
        'sort_order', b.sort_order
      ) order by b.sort_order, b.name)
      from public.branches b
      where b.company_id = c.id and b.is_active
    ), '[]'::jsonb),
    'socials_company', public.public_socials(c.id, null)
  )
  from public.public_company(p_slug) c
  where c.id is not null;
$$;

-- La consola muestra el plan de cada empresa (y lo cambia por el Worker, como el estado).
-- Cambia la forma de lo que devuelve: hay que borrarla y crearla de nuevo.
drop function public.console_companies();
create function public.console_companies()
returns table (
  id uuid,
  name text,
  slug text,
  status public.company_status,
  site_plan text,
  branches_count int,
  bookings_this_month int,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Solo el superadmin puede ver la consola' using errcode = '42501';
  end if;
  return query
    select
      c.id,
      c.name,
      c.slug::text,
      c.status,
      c.site_plan,
      (select count(*)::int from public.branches b where b.company_id = c.id),
      -- "Del mes" en la zona horaria de la empresa.
      (select count(*)::int from public.bookings k
        where k.company_id = c.id
          and k.starts_at >= (date_trunc('month', now() at time zone c.timezone) at time zone c.timezone)
          and k.starts_at < ((date_trunc('month', now() at time zone c.timezone) + interval '1 month') at time zone c.timezone)),
      c.created_at
    from public.companies c
    order by c.created_at desc;
end;
$$;

revoke execute on function public.console_companies() from public, anon;
grant execute on function public.console_companies() to authenticated, service_role;

-- «Acerca de» se retira del sitio público: su texto general pasa a la sección «Sobre nosotros»
-- del constructor. La tabla about_sections se conserva (sus datos siguen disponibles) y se
-- borrará en una migración posterior.
create or replace function public.get_public_branch(p_slug text, p_branch_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'branch', jsonb_build_object(
      'id', b.id,
      'slug', b.slug,
      'name', b.name,
      'city', b.city,
      'header', b.header,
      'cover_image_path', b.cover_image_path,
      'address', b.address,
      'phone', b.phone,
      'whatsapp', b.whatsapp,
      'maps_url', b.maps_url,
      'timezone', coalesce(b.timezone, c.timezone)
    ),
    'services', coalesce((
      select jsonb_agg(pc.item order by pc.sort_order, pc.name)
      from public.public_catalog(b.id) pc where pc.kind = 'service'
    ), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(pc.item order by pc.sort_order, pc.name)
      from public.public_catalog(b.id) pc where pc.kind = 'product'
    ), '[]'::jsonb),
    'sponsors', case when b.show_sponsors then coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', s.name, 'description', s.description, 'image_path', s.image_path, 'url', s.url
      ) order by s.sort_order, s.created_at)
      from public.sponsors s
      where s.branch_id = b.id and s.is_visible
    ), '[]'::jsonb) else '[]'::jsonb end,
    'socials', public.public_socials(c.id, b.id)
  )
  from public.public_company(p_slug) c
  join lateral public.public_branch(c.id, p_branch_slug) b on b.id is not null
  where c.id is not null;
$$;

create or replace function public.get_public_sitemap(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'branches', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', b.slug,
        'items', coalesce((
          select jsonb_agg(jsonb_build_object('id', pc.item_id, 'kind', pc.kind) order by pc.kind, pc.sort_order, pc.name)
          from public.public_catalog(b.id) pc
        ), '[]'::jsonb)
      ) order by b.sort_order, b.name)
      from public.branches b
      where b.company_id = c.id and b.is_active
    ), '[]'::jsonb)
  )
  from public.public_company(p_slug) c
  where c.id is not null;
$$;

drop function public.get_public_about(text, text);
drop function public.public_about_visible(uuid, uuid);

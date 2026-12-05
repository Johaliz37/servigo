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
    'socials_company', public.public_socials(c.id, null),
    'about_visible', public.public_about_visible(c.id)
  )
  from public.public_company(p_slug) c
  where c.id is not null;
$$;

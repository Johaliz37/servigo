-- Fase 14: plantillas del sitio público, diseño de portada y logo horizontal (D32).
-- `site_theme` guarda la presentación elegida por la empresa: {"template": "classic" | "bold" |
-- "elegant" | "fresh"}. Los colores siguen en primary_color/secondary_color y las imágenes en
-- logo_path, favicon_path, hero_image_path y las de cada sede e ítem.

alter table public.companies
  add column site_theme jsonb not null default '{"template": "classic"}'
    constraint companies_site_theme_valid check (
      jsonb_typeof(site_theme) = 'object'
      and site_theme ->> 'template' in ('classic', 'bold', 'elegant', 'fresh')
    );

comment on column public.companies.site_theme is
  'Sitio público (fase 14, D32): {"template": classic|bold|elegant|fresh, "hero": {diseño de la portada del inicio}}.';

-- Logo horizontal (con el nombre dentro): si existe, el header lo muestra en lugar del logo
-- cuadrado y el nombre. El diseño de la portada de cada sede vive en branches.header (jsonb).
alter table public.companies add column logo_wide_path text;

-- El Worker necesita la plantilla antes de pintar (atributo data-template y esqueleto).
create or replace function public.get_company_by_slug(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id,
    'slug', c.slug,
    'name', c.name,
    'status', c.status,
    'timezone', c.timezone,
    'currency', c.currency,
    'locale', c.locale,
    'branding', jsonb_build_object(
      'logo_path', c.logo_path,
      'logo_wide_path', c.logo_wide_path,
      'favicon_path', c.favicon_path,
      'primary_color', c.primary_color,
      'secondary_color', c.secondary_color,
      'site_theme', c.site_theme
    ),
    'seo', c.seo
  )
  from public.companies c
  -- Con search_path = '' hay que calificar el operador de citext; un `=` a secas
  -- compara como text y distingue mayúsculas.
  where c.slug operator(extensions.=) btrim(p_slug)::extensions.citext;
$$;

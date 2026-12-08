-- Fase 17 (D35): demo del panel. Una empresa sin sitio público («solo panel») a la que se entra
-- desde la landing con un usuario compartido (rol admin). Es una fila de `platform_showcases`
-- con `kind = 'panel'`; las muestras de la fase 16 pasan a ser `kind = 'site'`.
-- Los datos no van aquí: los cargan los scripts de `scripts/showcase/sql/panel/`, que un
-- workflow repone cada noche con `reset_panel_demo()`.

alter table public.platform_showcases
  add column kind text not null default 'site' check (kind in ('site', 'panel')),
  -- Correo del usuario compartido con el que entra la landing (solo `panel`).
  add column login_email extensions.citext,
  add constraint platform_showcases_panel_login check ((kind = 'panel') = (login_email is not null));

-- Una sola demo del panel.
create unique index platform_showcases_one_panel on public.platform_showcases (kind) where kind = 'panel';

-- El tope diario de reservas (fase 16) es de los sitios de muestra, no de la demo del panel.
create or replace function public.showcase_daily_limit(p_company uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select s.daily_booking_limit from public.platform_showcases s
  where s.company_id = p_company and s.is_active and s.kind = 'site';
$$;

-- ¿Es la demo del panel (activa)?
create function public.is_panel_demo(p_company uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_showcases s
    where s.company_id = p_company and s.kind = 'panel' and s.is_active
  );
$$;

-- ---------------------------------------------------------------------------
-- Bloqueos para el usuario compartido: nada de correos, miembros ni contacto. El superadmin y
-- los scripts (postgres, service_role) no se bloquean.
-- ---------------------------------------------------------------------------

create function public.panel_demo_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company uuid := case when tg_op = 'DELETE' then old.company_id else new.company_id end;
begin
  if coalesce(auth.role(), '') = 'authenticated'
     and not public.is_platform_admin()
     and public.is_panel_demo(v_company) then
    raise exception 'No disponible en la demostración' using errcode = 'SV008';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger panel_demo_guard
  before insert or update or delete on public.company_invitations
  for each row execute function public.panel_demo_guard();
create trigger panel_demo_guard
  before update or delete on public.company_members
  for each row execute function public.panel_demo_guard();

create function public.panel_demo_guard_company()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.contact_email is distinct from old.contact_email
     and coalesce(auth.role(), '') = 'authenticated'
     and not public.is_platform_admin()
     and public.is_panel_demo(new.id) then
    raise exception 'No disponible en la demostración' using errcode = 'SV008';
  end if;
  return new;
end;
$$;

create trigger panel_demo_guard_company
  before update of contact_email on public.companies
  for each row execute function public.panel_demo_guard_company();

-- ---------------------------------------------------------------------------
-- Entrada desde la landing y reposición
-- ---------------------------------------------------------------------------

-- El Worker crea la sesión con generateLink (magic link sin correo) para este correo.
create function public.panel_demo_login()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('slug', c.slug::text, 'email', s.login_email::text)
  from public.platform_showcases s
  join public.companies c on c.id = s.company_id
  where s.kind = 'panel' and s.is_active and c.status = 'active';
$$;

-- Borra la demo del panel (cascade) y las sesiones de sus usuarios. Los scripts la recrean.
-- Los archivos de Storage los limpia `upload-images.mjs --prune` (por la API).
create function public.reset_panel_demo(p_company uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_users uuid[];
begin
  if exists (select 1 from public.companies c where c.id = p_company and c.demo_expires_at is not null) then
    raise exception 'Esa empresa es un demo, no la demo del panel';
  end if;
  if exists (select 1 from public.platform_showcases s where s.company_id = p_company and s.kind <> 'panel') then
    raise exception 'Esa empresa es un sitio de muestra, no la demo del panel';
  end if;
  select array_agg(m.user_id) into v_users from public.company_members m where m.company_id = p_company;
  delete from public.companies where id = p_company;
  if v_users is not null then
    delete from auth.sessions where user_id = any (v_users);
    delete from auth.refresh_tokens where user_id::uuid = any (v_users);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lecturas
-- ---------------------------------------------------------------------------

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
      'favicon_path', c.favicon_path,
      'primary_color', c.primary_color,
      'secondary_color', c.secondary_color
    ),
    'seo', c.seo,
    'demo_expires_at', c.demo_expires_at,
    'is_showcase', exists (
      select 1 from public.platform_showcases s where s.company_id = c.id and s.is_active and s.kind = 'site'
    ),
    'is_panel_demo', public.is_panel_demo(c.id)
  )
  from public.companies c
  where c.slug operator(extensions.=) btrim(p_slug)::extensions.citext;
$$;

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
    )
  );
$$;

drop function public.console_companies();
create function public.console_companies()
returns table (
  id uuid,
  name text,
  slug text,
  status public.company_status,
  site_plan text,
  is_showcase boolean,
  is_panel_demo boolean,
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
      exists (select 1 from public.platform_showcases s where s.company_id = c.id and s.is_active and s.kind = 'site'),
      public.is_panel_demo(c.id),
      (select count(*)::int from public.branches b where b.company_id = c.id),
      (select count(*)::int from public.bookings k
        where k.company_id = c.id
          and k.starts_at >= (date_trunc('month', now() at time zone c.timezone) at time zone c.timezone)
          and k.starts_at < ((date_trunc('month', now() at time zone c.timezone) + interval '1 month') at time zone c.timezone)),
      c.created_at
    from public.companies c
    where c.demo_expires_at is null
    order by c.created_at desc;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privilegios
-- ---------------------------------------------------------------------------

revoke execute on function
  public.panel_demo_guard(),
  public.panel_demo_guard_company(),
  public.is_panel_demo(uuid),
  public.panel_demo_login(),
  public.reset_panel_demo(uuid)
from public, anon, authenticated;
grant execute on function public.is_panel_demo(uuid), public.panel_demo_login(), public.reset_panel_demo(uuid)
  to service_role;

revoke execute on function public.console_companies() from public, anon;
grant execute on function public.console_companies() to authenticated, service_role;

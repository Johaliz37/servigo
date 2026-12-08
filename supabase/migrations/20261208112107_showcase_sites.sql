-- Fase 16 (D34): sitios de muestra que la landing enseña (hotel, lavadero, pastelería…).
-- Una muestra es una empresa normal (sin `demo_expires_at`) con una fila en
-- `platform_showcases`: sale en la landing, su sitio avisa que es de ejemplo y sus reservas
-- tienen un tope diario para que los visitantes prueben el flujo sin llenar la agenda.
-- Los datos de cada muestra no van aquí: los cargan los scripts de `scripts/showcase/sql/`.

create table public.platform_showcases (
  company_id uuid primary key references public.companies (id) on delete cascade,
  -- Nicho que ve el visitante, p. ej. «Hotel».
  niche text not null check (length(btrim(niche)) between 1 and 40),
  description text not null default '' check (length(description) <= 200),
  -- Foto de la tarjeta en la landing: una imagen de la propia empresa (Storage `media`).
  cover_path text check (cover_path is null or cover_path like company_id::text || '/%.webp'),
  daily_booking_limit int not null default 5 check (daily_booking_limit between 1 and 50),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.platform_showcases
  for each row execute function public.set_updated_at();

-- Un demo no puede ser muestra: el demo vence y tiene su propio tope.
create function public.platform_showcases_check()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.companies c where c.id = new.company_id and c.demo_expires_at is not null) then
    raise exception 'Un demo no puede ser sitio de muestra: formalízalo primero';
  end if;
  return new;
end;
$$;

create trigger platform_showcases_check
  before insert or update of company_id on public.platform_showcases
  for each row execute function public.platform_showcases_check();

alter table public.platform_showcases enable row level security;
create policy platform_showcases_admin on public.platform_showcases
  for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

-- Tope diario de la muestra activa (null si la empresa no es muestra).
create function public.showcase_daily_limit(p_company uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select s.daily_booking_limit from public.platform_showcases s
  where s.company_id = p_company and s.is_active;
$$;

-- ---------------------------------------------------------------------------
-- Límites de reservas: los del demo (D33) y, ahora, el tope diario de las muestras.
-- ---------------------------------------------------------------------------

create or replace function public.bookings_demo_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expires timestamptz;
  v_max int;
  v_tz text;
  v_day date;
  v_count int;
begin
  if new.status = 'cancelled' then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.starts_at = old.starts_at then
    return new;
  end if;

  select c.demo_expires_at into v_expires from public.companies c where c.id = new.company_id;
  if v_expires is not null then
    v_max := 3;
  else
    v_max := public.showcase_daily_limit(new.company_id);
    if v_max is null then
      return new;
    end if;
  end if;

  select coalesce(b.timezone, c.timezone) into v_tz
  from public.branches b join public.companies c on c.id = b.company_id
  where b.id = new.branch_id;

  if v_expires is not null and new.starts_at >= v_expires then
    raise exception 'El demo solo admite reservas hasta el %',
      to_char(v_expires at time zone v_tz, 'DD/MM/YYYY HH24:MI') using errcode = 'SV007';
  end if;

  -- Una reserva a la vez por empresa: el conteo del día es atómico.
  perform pg_advisory_xact_lock(hashtext('demo:' || new.company_id::text));

  v_day := (new.starts_at at time zone v_tz)::date;
  select count(*) into v_count
  from public.bookings k
  where k.company_id = new.company_id
    and k.id <> new.id
    and k.status <> 'cancelled'
    and k.starts_at >= (v_day::timestamp at time zone v_tz)
    and k.starts_at < ((v_day + 1)::timestamp at time zone v_tz);
  if v_count >= v_max then
    if v_expires is not null then
      raise exception 'El demo admite como máximo 3 reservas por día' using errcode = 'SV007';
    end if;
    raise exception 'Este sitio de ejemplo admite como máximo % reservas por día', v_max using errcode = 'SV007';
  end if;
  return new;
end;
$$;

-- Para el motor de cupos: `expires_at` es null en las muestras (no vencen).
create or replace function public.demo_limits(p_branch uuid, p_from date, p_to date, p_exclude uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_company public.companies;
  v_max int;
  v_tz text;
begin
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 62 then
    raise exception 'Rango no válido (máximo 62 días)' using errcode = '22023';
  end if;
  select c.* into v_company from public.companies c join public.branches b on b.company_id = c.id
  where b.id = p_branch;
  if not found then return null; end if;

  if v_company.demo_expires_at is not null then
    v_max := 3;
  else
    v_max := public.showcase_daily_limit(v_company.id);
    if v_max is null then return null; end if;
  end if;

  select coalesce(b.timezone, v_company.timezone) into v_tz from public.branches b where b.id = p_branch;
  return jsonb_build_object(
    'expires_at', v_company.demo_expires_at,
    'max_daily', v_max,
    'full_days', coalesce((
      select jsonb_agg(d order by d)
      from (
        select to_char((k.starts_at at time zone v_tz)::date, 'YYYY-MM-DD') as d
        from public.bookings k
        where k.company_id = v_company.id
          and k.status <> 'cancelled'
          and k.id is distinct from p_exclude
          and k.starts_at >= (p_from::timestamp at time zone v_tz)
          and k.starts_at < ((p_to + 1)::timestamp at time zone v_tz)
        group by 1
        having count(*) >= v_max
      ) x
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Lecturas públicas
-- ---------------------------------------------------------------------------

-- El Worker necesita saber si es muestra (franja «Sitio de ejemplo» y noindex).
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
      select 1 from public.platform_showcases s where s.company_id = c.id and s.is_active
    )
  )
  from public.companies c
  where c.slug operator(extensions.=) btrim(p_slug)::extensions.citext;
$$;

-- La landing lista las muestras activas de empresas activas junto con el catálogo comercial.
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
      where s.is_active and c.status = 'active' and c.demo_expires_at is null
    ), '[]'::jsonb)
  );
$$;

-- La consola marca las muestras con una insignia (cambia el tipo de retorno: drop + create).
drop function public.console_companies();
create function public.console_companies()
returns table (
  id uuid,
  name text,
  slug text,
  status public.company_status,
  site_plan text,
  is_showcase boolean,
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
      exists (select 1 from public.platform_showcases s where s.company_id = c.id and s.is_active),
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
-- Privilegios (create or replace conserva los de las funciones reemplazadas)
-- ---------------------------------------------------------------------------

revoke execute on function public.console_companies() from public, anon;
grant execute on function public.console_companies() to authenticated, service_role;

revoke execute on function public.platform_showcases_check() from public, anon, authenticated;
revoke execute on function public.showcase_daily_limit(uuid) from public, anon, authenticated;
grant execute on function public.showcase_daily_limit(uuid) to service_role;

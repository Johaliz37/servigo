-- Fase 15: landing comercial (D33).
--   · Demos: empresas con `demo_expires_at` (7 días, plan Pro, slug `{base}-demo`). El vencimiento
--     se evalúa al leer; el trigger `bookings_demo_limits` (SV007) limita las reservas.
--   · Catálogo comercial (planes, precios por moneda, comparativa, extras y monedas), que solo
--     edita el superadmin y la landing lee con `get_public_plans`. Sin datos: los carga
--     `scripts/sql/platform-plans.sql`.
--   · Solicitudes de la landing (`platform_leads`): demos y «Quiero mi empresa».
-- Errores de negocio: P0001 con mensaje en español (el Worker y la consola lo muestran tal cual),
-- y SV007 para los límites del demo en las reservas.

-- ---------------------------------------------------------------------------
-- Demo en la empresa
-- ---------------------------------------------------------------------------

alter table public.companies add column demo_expires_at timestamptz;

comment on column public.companies.demo_expires_at is
  'Fase 15 (D33): no nulo = demo que vence en esa fecha. Solo lo cambia el superadmin.';

create index companies_demo_expires_idx on public.companies (demo_expires_at) where demo_expires_at is not null;

-- El vencimiento del demo, como el slug, el estado y el plan, solo lo cambia el superadmin.
create or replace function public.companies_guard_platform_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.slug is distinct from old.slug
      or new.status is distinct from old.status
      or new.site_plan is distinct from old.site_plan
      or new.demo_expires_at is distinct from old.demo_expires_at)
     and coalesce(auth.role(), '') = 'authenticated'
     and not public.is_platform_admin() then
    raise exception 'Solo el superadmin puede cambiar el slug, el estado, el plan o el demo de la empresa'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

-- El Worker necesita saber si es un demo y cuándo vence (página «Demo vencido», aviso del panel).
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
    'demo_expires_at', c.demo_expires_at
  )
  from public.companies c
  where c.slug operator(extensions.=) btrim(p_slug)::extensions.citext;
$$;

-- Las RPC públicas no sirven demos vencidos.
create or replace function public.public_company(p_slug text)
returns public.companies
language sql
stable
security definer
set search_path = ''
as $$
  select c.*
  from public.companies c
  where c.slug operator(extensions.=) btrim(p_slug)::extensions.citext
    and c.status = 'active'
    and (c.demo_expires_at is null or c.demo_expires_at > now());
$$;

-- La lista de empresas de la consola no incluye los demos (tienen su propia pestaña).
create or replace function public.console_companies()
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
-- Límites del demo en las reservas (web, panel y reprogramar): la cita empieza antes del
-- vencimiento y hay como máximo 3 reservas no canceladas por día de cita (zona de la sede).
-- ---------------------------------------------------------------------------

create function public.bookings_demo_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expires timestamptz;
  v_tz text;
  v_day date;
  v_count int;
begin
  select c.demo_expires_at into v_expires from public.companies c where c.id = new.company_id;
  if v_expires is null or new.status = 'cancelled' then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.starts_at = old.starts_at then
    return new;
  end if;

  select coalesce(b.timezone, c.timezone) into v_tz
  from public.branches b join public.companies c on c.id = b.company_id
  where b.id = new.branch_id;

  if new.starts_at >= v_expires then
    raise exception 'El demo solo admite reservas hasta el %',
      to_char(v_expires at time zone v_tz, 'DD/MM/YYYY HH24:MI') using errcode = 'SV007';
  end if;

  -- Una reserva a la vez por empresa demo: el conteo del día es atómico.
  perform pg_advisory_xact_lock(hashtext('demo:' || new.company_id::text));

  v_day := (new.starts_at at time zone v_tz)::date;
  select count(*) into v_count
  from public.bookings k
  where k.company_id = new.company_id
    and k.id <> new.id
    and k.status <> 'cancelled'
    and k.starts_at >= (v_day::timestamp at time zone v_tz)
    and k.starts_at < ((v_day + 1)::timestamp at time zone v_tz);
  if v_count >= 3 then
    raise exception 'El demo admite como máximo 3 reservas por día' using errcode = 'SV007';
  end if;
  return new;
end;
$$;

create trigger bookings_demo_limits
  before insert or update of starts_at on public.bookings
  for each row execute function public.bookings_demo_limits();

revoke execute on function public.bookings_demo_limits() from public, anon, authenticated;

-- Límites del demo para el motor de cupos (Worker y panel): null si la empresa no es demo.
-- `full_days`: días locales (zona de la sede) que ya tienen 3 reservas no canceladas.
-- `p_exclude`: reserva que se está reprogramando (no cuenta, igual que en el trigger).
create function public.demo_limits(p_branch uuid, p_from date, p_to date, p_exclude uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_company public.companies;
  v_tz text;
begin
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 62 then
    raise exception 'Rango no válido (máximo 62 días)' using errcode = '22023';
  end if;
  select c.* into v_company from public.companies c join public.branches b on b.company_id = c.id
  where b.id = p_branch;
  if not found or v_company.demo_expires_at is null then return null; end if;

  select coalesce(b.timezone, v_company.timezone) into v_tz from public.branches b where b.id = p_branch;
  return jsonb_build_object(
    'expires_at', v_company.demo_expires_at,
    'max_daily', 3,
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
        having count(*) >= 3
      ) x
    ), '[]'::jsonb)
  );
end;
$$;

-- Para el panel: lo mismo, solo si el usuario tiene acceso a la sede.
create function public.admin_demo_limits(p_branch uuid, p_from date, p_to date, p_exclude uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_company uuid;
begin
  select company_id into v_company from public.branches where id = p_branch;
  if v_company is null or not public.can_access_branch(v_company, p_branch) then
    raise exception 'No tienes acceso a esta sede' using errcode = '42501';
  end if;
  return public.demo_limits(p_branch, p_from, p_to, p_exclude);
end;
$$;

-- ---------------------------------------------------------------------------
-- Catálogo comercial (solo superadmin; la landing lo lee con get_public_plans)
-- ---------------------------------------------------------------------------

create table public.platform_currencies (
  code char(3) primary key check (code ~ '^[A-Z]{3}$'),
  locale text not null check (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  -- Países ISO 3166-1 alfa-2 que ven esta moneda (por la IP, `request.cf.country`).
  countries text[] not null default '{}',
  is_default boolean not null default false,
  tax_note text not null default '' check (length(tax_note) <= 160),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Una sola moneda por defecto.
create unique index platform_currencies_one_default on public.platform_currencies (is_default) where is_default;

create function public.platform_currencies_check()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_cc text;
begin
  foreach v_cc in array new.countries loop
    if v_cc !~ '^[A-Z]{2}$' then
      raise exception 'País no válido: «%». Usa el código ISO de 2 letras (p. ej. CO)', v_cc;
    end if;
  end loop;
  if new.is_default and not new.is_active then
    raise exception 'La moneda por defecto debe estar activa';
  end if;
  return new;
end;
$$;

create trigger platform_currencies_check
  before insert or update on public.platform_currencies
  for each row execute function public.platform_currencies_check();

create table public.platform_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9][a-z0-9_-]{0,31}$'),
  name text not null check (length(btrim(name)) between 1 and 60),
  tagline text not null default '' check (length(tagline) <= 200),
  -- Plan del sitio que se aplica al crear o formalizar la empresa (fase 14).
  site_plan text not null default 'basic' check (site_plan in ('basic', 'pro')),
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order int not null default 0,
  cta_label text not null default 'Lo quiero' check (length(btrim(cta_label)) between 1 and 40),
  -- {"EUR": {"monthly": 19, "annual": 190, "extra_branch": null}, "COP": {...}}
  prices jsonb not null default '{}' check (jsonb_typeof(prices) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_plan_features (
  id uuid primary key default gen_random_uuid(),
  label text not null check (length(btrim(label)) between 1 and 120),
  -- {"basic": "✓", "pro": "Hasta 6", "multi": "—"}
  "values" jsonb not null default '{}' check (jsonb_typeof("values") = 'object'),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_extras (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9][a-z0-9_-]{0,31}$'),
  name text not null check (length(btrim(name)) between 1 and 80),
  description text not null default '' check (length(description) <= 400),
  -- fixed = precio cerrado · from = «desde» · quote = presupuesto (sin precio)
  price_mode text not null default 'fixed' check (price_mode in ('fixed', 'from', 'quote')),
  -- {"EUR": 149, "COP": 590000}
  prices jsonb not null default '{}' check (jsonb_typeof(prices) = 'object'),
  note text not null default '' check (length(note) <= 160),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- La forma de los precios la exige la BD: monedas existentes y números ≥ 0.
create function public.platform_prices_check()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_key text;
  v_val jsonb;
  v_field text;
begin
  for v_key, v_val in select key, value from jsonb_each(new.prices) loop
    if not exists (select 1 from public.platform_currencies c where c.code = v_key) then
      raise exception 'La moneda «%» no existe; créala primero en Monedas', v_key;
    end if;
    if tg_table_name = 'platform_plans' then
      if jsonb_typeof(v_val) <> 'object' then
        raise exception 'Precio no válido en %', v_key;
      end if;
      foreach v_field in array array['monthly', 'annual', 'extra_branch'] loop
        if v_val ? v_field and jsonb_typeof(v_val -> v_field) <> 'null'
           and (jsonb_typeof(v_val -> v_field) <> 'number' or (v_val ->> v_field)::numeric < 0) then
          raise exception 'Precio no válido en % (%)', v_key, v_field;
        end if;
      end loop;
      if jsonb_typeof(v_val -> 'monthly') is distinct from 'number' then
        raise exception 'Falta el precio mensual en %', v_key;
      end if;
    else
      if jsonb_typeof(v_val) <> 'null' and (jsonb_typeof(v_val) <> 'number' or v_val::text::numeric < 0) then
        raise exception 'Precio no válido en %', v_key;
      end if;
    end if;
  end loop;
  return new;
end;
$$;

create trigger platform_plans_prices_check
  before insert or update of prices on public.platform_plans
  for each row execute function public.platform_prices_check();
create trigger platform_extras_prices_check
  before insert or update of prices on public.platform_extras
  for each row execute function public.platform_prices_check();

create trigger set_updated_at before update on public.platform_currencies
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.platform_plans
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.platform_plan_features
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.platform_extras
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Solicitudes de la landing
-- ---------------------------------------------------------------------------

create table public.platform_leads (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('demo', 'signup')),
  status text not null default 'new' check (status in ('new', 'contacted', 'converted', 'discarded')),
  business_name text not null check (length(btrim(business_name)) between 1 and 120),
  desired_slug text check (desired_slug is null or desired_slug ~ '^(?!.*--)[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$'),
  contact_name text not null check (length(btrim(contact_name)) between 1 and 120),
  email extensions.citext not null check (email::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$'),
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  city text check (city is null or length(city) <= 80),
  sector text check (sector is null or length(sector) <= 80),
  plan_code text references public.platform_plans (code) on update cascade on delete restrict,
  billing text check (billing is null or billing in ('monthly', 'annual')),
  extras text[] not null default '{}',
  currency char(3),
  branches_count int check (branches_count is null or branches_count between 1 and 500),
  message text check (message is null or length(message) <= 2000),
  -- Slug del demo que ya tiene quien pide formalizar (texto libre: el demo puede no existir ya).
  demo_slug text check (demo_slug is null or length(demo_slug) <= 32),
  privacy_consent_at timestamptz not null,
  -- Empresa creada o demo asociado. No se llama company_id: no es una tabla de tenant.
  converted_company_id uuid references public.companies (id) on delete set null,
  notes text check (notes is null or length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index platform_leads_status_idx on public.platform_leads (status, created_at desc);
create index platform_leads_company_idx on public.platform_leads (converted_company_id)
  where converted_company_id is not null;

create trigger set_updated_at before update on public.platform_leads
  for each row execute function public.set_updated_at();

-- Un extra que ya pidió alguien no se borra (se desactiva).
create function public.platform_extras_keep_used()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.platform_leads l where old.code = any (l.extras)) then
    raise exception 'El extra «%» ya aparece en solicitudes; desactívalo en lugar de borrarlo', old.name;
  end if;
  return old;
end;
$$;

create trigger platform_extras_keep_used
  before delete on public.platform_extras
  for each row execute function public.platform_extras_keep_used();

create function public.platform_extras_rename_code()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.code is distinct from old.code then
    update public.platform_leads set extras = array_replace(extras, old.code, new.code)
    where old.code = any (extras);
  end if;
  return new;
end;
$$;

create trigger platform_extras_rename_code
  after update of code on public.platform_extras
  for each row execute function public.platform_extras_rename_code();

-- ---------------------------------------------------------------------------
-- RLS: todo el catálogo comercial y las solicitudes, solo para el superadmin.
-- ---------------------------------------------------------------------------

alter table public.platform_currencies enable row level security;
alter table public.platform_plans enable row level security;
alter table public.platform_plan_features enable row level security;
alter table public.platform_extras enable row level security;
alter table public.platform_leads enable row level security;

create policy platform_currencies_admin on public.platform_currencies
  for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy platform_plans_admin on public.platform_plans
  for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy platform_plan_features_admin on public.platform_plan_features
  for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy platform_extras_admin on public.platform_extras
  for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
-- Las solicitudes solo entran por create_demo / create_lead (Worker): la consola lee y actualiza.
create policy platform_leads_select on public.platform_leads
  for select to authenticated using (public.is_platform_admin());
create policy platform_leads_update on public.platform_leads
  for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy platform_leads_delete on public.platform_leads
  for delete to authenticated using (public.is_platform_admin());

-- ---------------------------------------------------------------------------
-- Lectura pública del catálogo (Worker, secret key): solo lo activo y ordenado.
-- ---------------------------------------------------------------------------

create function public.get_public_plans()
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
    ), '[]'::jsonb)
  );
$$;

-- ---------------------------------------------------------------------------
-- Formularios de la landing (Worker, secret key)
-- ---------------------------------------------------------------------------

-- Disponibilidad de un slug para la landing: 'invalid' | 'taken' | 'available' para el slug
-- base y para su demo. «Reservado» se muestra como «no disponible» (no se revela la lista).
create function public.platform_slug_check(p_base text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'base', case public.slug_status(p_base) when 'reserved' then 'taken' else public.slug_status(p_base) end,
    'demo', case
      when length(coalesce(p_base, '')) > 27 then 'invalid'
      when public.slug_status(p_base || '-demo') = 'reserved' then 'taken'
      else public.slug_status(p_base || '-demo')
    end
  );
$$;

-- Moneda de la landing para un país (la de `countries` o la de por defecto).
create function public.platform_currency_for(p_country text)
returns public.platform_currencies
language sql
stable
security definer
set search_path = ''
as $$
  select c.* from public.platform_currencies c
  where c.is_active and (upper(coalesce(p_country, '')) = any (c.countries) or c.is_default)
  order by (upper(coalesce(p_country, '')) = any (c.countries)) desc, c.sort_order
  limit 1;
$$;

-- Alta de un demo: empresa (plan Pro, 7 días) + sede principal + servicio y horario de ejemplo
-- + invitación al owner + solicitud `demo`. Devuelve lo que necesita el Worker para el correo.
create function public.create_demo(p_payload jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_base text := lower(btrim(p_payload ->> 'slug'));
  v_slug text := v_base || '-demo';
  v_name text := btrim(p_payload ->> 'business_name');
  v_contact text := btrim(p_payload ->> 'contact_name');
  v_email text := lower(btrim(p_payload ->> 'email'));
  v_phone text := nullif(btrim(coalesce(p_payload ->> 'phone', '')), '');
  v_country text := nullif(upper(btrim(coalesce(p_payload ->> 'country', ''))), '');
  v_currency public.platform_currencies;
  v_code text;
  v_locale text;
  v_tz text;
  v_company uuid;
  v_branch uuid;
  v_service uuid;
  v_invitation public.company_invitations;
  v_expires timestamptz := now() + interval '7 days';
  v_existing text;
  v_open timestamptz;
begin
  if coalesce((p_payload ->> 'privacy_consent')::boolean, false) is not true then
    raise exception 'Debes aceptar la política de privacidad';
  end if;
  if v_name is null or length(v_name) not between 1 and 120 then
    raise exception 'Escribe el nombre del negocio';
  end if;
  if v_contact is null or length(v_contact) not between 1 and 120 then
    raise exception 'Escribe tu nombre';
  end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'El correo no es válido';
  end if;
  if v_phone is not null and v_phone !~ '^\+[1-9][0-9]{6,14}$' then
    raise exception 'El teléfono no es válido';
  end if;
  if v_base is null or length(v_base) > 27 or public.slug_status(v_base) = 'invalid' then
    raise exception 'El subdominio no es válido: 3 a 27 caracteres, minúsculas, números y guiones';
  end if;
  if public.slug_status(v_base) <> 'available' or public.slug_status(v_slug) <> 'available' then
    raise exception 'El subdominio «%» no está disponible; prueba con otro', v_base;
  end if;

  -- Un demo vigente por correo y un tope diario global (los correos de Resend Free son 100/día).
  select c.slug::text into v_existing from public.companies c
  where c.demo_expires_at > now() and c.contact_email operator(extensions.=) v_email::extensions.citext
  limit 1;
  if v_existing is not null then
    raise exception 'Ya tienes un demo activo con este correo (%). Revisa tu bandeja de entrada', v_existing;
  end if;
  if (select count(*) from public.companies c
      where c.demo_expires_at is not null and c.created_at > now() - interval '1 day') >= 20 then
    raise exception 'Hoy ya se crearon muchos demos. Inténtalo mañana o pide tu empresa directamente';
  end if;

  v_currency := public.platform_currency_for(v_country);
  v_code := coalesce(v_currency.code, 'EUR');
  v_locale := coalesce(v_currency.locale, 'es-ES');
  v_tz := case when v_country = 'CO' or v_code = 'COP' then 'America/Bogota' else 'Europe/Madrid' end;

  insert into public.companies (
    name, slug, timezone, currency, locale, contact_email, contact_phone, whatsapp, site_plan, demo_expires_at
  )
  values (v_name, v_slug, v_tz, v_code, v_locale, v_email, v_phone, v_phone, 'pro', v_expires)
  returning id into v_company;

  insert into public.branches (company_id, slug, name)
  values (v_company, 'principal', 'Sede principal')
  returning id into v_branch;

  -- Servicio y horario de ejemplo: el demo se puede reservar desde el primer minuto.
  insert into public.catalog_items (company_id, kind, name, short_description, price, duration_minutes, capacity, is_featured)
  values (v_company, 'service', 'Servicio de ejemplo', 'Cámbialo o bórralo desde el panel, en Catálogo.',
          case when v_code = 'COP' then 50000 else 25 end, 60, 1, true)
  returning id into v_service;

  v_open := (current_date::timestamp + time '09:00') at time zone v_tz;
  insert into public.availability_events (company_id, branch_id, kind, title, starts_at, ends_at, timezone, rrule)
  values (v_company, null, 'open', 'Horario de atención', v_open, v_open + interval '9 hours', v_tz,
          'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR,SA');

  insert into public.company_invitations (company_id, email, role, invited_by)
  values (v_company, v_email, 'owner', null)
  returning * into v_invitation;

  insert into public.platform_leads (
    kind, business_name, desired_slug, contact_name, email, phone, country, sector, currency,
    privacy_consent_at, converted_company_id
  )
  values (
    'demo', v_name, v_base, v_contact, v_email, v_phone, v_country,
    nullif(btrim(coalesce(p_payload ->> 'sector', '')), ''), v_code, now(), v_company
  );

  return jsonb_build_object(
    'company_id', v_company,
    'slug', v_slug,
    'expires_at', v_expires,
    'invitation_token', v_invitation.token,
    'owner_email', v_invitation.email
  );
end;
$$;

-- Solicitud «Quiero mi empresa con Servigo».
create function public.create_lead(p_payload jsonb)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_plan text := nullif(btrim(coalesce(p_payload ->> 'plan_code', '')), '');
  v_extras text[] := coalesce(
    (select array_agg(distinct x) from jsonb_array_elements_text(coalesce(p_payload -> 'extras', '[]'::jsonb)) x),
    '{}');
  v_slug text := nullif(lower(btrim(coalesce(p_payload ->> 'desired_slug', ''))), '');
  v_id uuid;
begin
  if coalesce((p_payload ->> 'privacy_consent')::boolean, false) is not true then
    raise exception 'Debes aceptar la política de privacidad';
  end if;
  if v_plan is not null and not exists (select 1 from public.platform_plans p where p.code = v_plan and p.is_active) then
    raise exception 'El plan elegido ya no está disponible';
  end if;
  if exists (select 1 from unnest(v_extras) x
             where not exists (select 1 from public.platform_extras e where e.code = x and e.is_active)) then
    raise exception 'Uno de los servicios opcionales ya no está disponible';
  end if;
  if v_slug is not null and public.slug_status(v_slug) = 'invalid' then
    raise exception 'El subdominio no es válido: 3 a 32 caracteres, minúsculas, números y guiones';
  end if;

  insert into public.platform_leads (
    kind, business_name, desired_slug, contact_name, email, phone, country, city, sector,
    plan_code, billing, extras, currency, branches_count, message, demo_slug, privacy_consent_at,
    converted_company_id
  )
  values (
    'signup',
    btrim(p_payload ->> 'business_name'),
    v_slug,
    btrim(p_payload ->> 'contact_name'),
    lower(btrim(p_payload ->> 'email')),
    nullif(btrim(coalesce(p_payload ->> 'phone', '')), ''),
    nullif(upper(btrim(coalesce(p_payload ->> 'country', ''))), ''),
    nullif(btrim(coalesce(p_payload ->> 'city', '')), ''),
    nullif(btrim(coalesce(p_payload ->> 'sector', '')), ''),
    v_plan,
    nullif(p_payload ->> 'billing', ''),
    v_extras,
    nullif(upper(coalesce(p_payload ->> 'currency', '')), ''),
    (p_payload ->> 'branches_count')::int,
    nullif(btrim(coalesce(p_payload ->> 'message', '')), ''),
    nullif(lower(btrim(coalesce(p_payload ->> 'demo_slug', ''))), ''),
    now(),
    (select c.id from public.companies c
     where c.demo_expires_at is not null
       and c.slug operator(extensions.=) nullif(lower(btrim(coalesce(p_payload ->> 'demo_slug', ''))), '')::extensions.citext)
  )
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Consola: demos
-- ---------------------------------------------------------------------------

create function public.console_demos()
returns table (
  id uuid,
  name text,
  slug text,
  status public.company_status,
  demo_expires_at timestamptz,
  owner_email text,
  owner_joined boolean,
  contact_name text,
  phone text,
  bookings_count int,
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
      c.demo_expires_at,
      c.contact_email::text,
      exists (select 1 from public.company_members m where m.company_id = c.id and m.role = 'owner'),
      (select l.contact_name from public.platform_leads l
        where l.converted_company_id = c.id and l.kind = 'demo' order by l.created_at limit 1),
      c.contact_phone,
      (select count(*)::int from public.bookings k where k.company_id = c.id),
      c.created_at
    from public.companies c
    where c.demo_expires_at is not null
    order by c.demo_expires_at;
end;
$$;

create function public.extend_demo(p_company uuid, p_days int)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_row public.companies;
begin
  if not public.is_platform_admin() then
    raise exception 'Solo el superadmin puede gestionar demos' using errcode = '42501';
  end if;
  if p_days is null or p_days not between 1 and 90 then
    raise exception 'Elige entre 1 y 90 días';
  end if;
  update public.companies
  set demo_expires_at = greatest(now(), demo_expires_at) + make_interval(days => p_days)
  where id = p_company and demo_expires_at is not null
  returning * into v_row;
  if not found then
    raise exception 'El demo no existe o ya se formalizó';
  end if;
  return jsonb_build_object('id', v_row.id, 'slug', v_row.slug, 'demo_expires_at', v_row.demo_expires_at);
end;
$$;

-- Convierte el demo en empresa real: conserva los datos, quita el vencimiento, fija el plan del
-- sitio según el plan comercial y cambia el slug (por defecto, el base sin `-demo`).
create function public.formalize_demo(p_company uuid, p_plan_code text, p_slug text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_company public.companies;
  v_plan public.platform_plans;
  v_slug text;
begin
  if not public.is_platform_admin() then
    raise exception 'Solo el superadmin puede gestionar demos' using errcode = '42501';
  end if;
  select * into v_company from public.companies where id = p_company and demo_expires_at is not null for update;
  if not found then
    raise exception 'El demo no existe o ya se formalizó';
  end if;
  select * into v_plan from public.platform_plans where code = p_plan_code;
  if not found then
    raise exception 'Elige un plan';
  end if;

  v_slug := lower(btrim(coalesce(nullif(p_slug, ''), regexp_replace(v_company.slug::text, '-demo$', ''))));
  if v_slug <> v_company.slug::text then
    case public.slug_status(v_slug)
      when 'invalid' then raise exception 'El slug «%» no es válido', v_slug;
      when 'reserved' then raise exception 'El slug «%» está reservado', v_slug;
      when 'taken' then raise exception 'El slug «%» ya está en uso', v_slug;
      else null;
    end case;
  end if;

  update public.companies
  set slug = v_slug, demo_expires_at = null, site_plan = v_plan.site_plan, status = 'active'
  where id = p_company;

  update public.platform_leads
  set status = 'converted', plan_code = coalesce(plan_code, v_plan.code)
  where converted_company_id = p_company;

  return jsonb_build_object(
    'id', p_company, 'old_slug', v_company.slug, 'slug', v_slug, 'site_plan', v_plan.site_plan
  );
end;
$$;

-- Borra un demo (nunca una empresa real). Devuelve las cuentas de owner que quedan sin empresa
-- (y no son superadmin) para que el Worker las elimine de Auth, y el id para borrar su Storage.
create function public.delete_demo(p_company uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_company public.companies;
  v_orphans uuid[];
begin
  if not public.is_platform_admin() then
    raise exception 'Solo el superadmin puede gestionar demos' using errcode = '42501';
  end if;
  select * into v_company from public.companies where id = p_company and demo_expires_at is not null for update;
  if not found then
    raise exception 'Solo se pueden eliminar demos';
  end if;

  select coalesce(array_agg(m.user_id), '{}') into v_orphans
  from public.company_members m
  where m.company_id = p_company
    and not exists (select 1 from public.company_members o where o.user_id = m.user_id and o.company_id <> p_company)
    and not exists (select 1 from public.platform_admins a where a.user_id = m.user_id);

  update public.platform_leads set status = 'discarded' where converted_company_id = p_company and status = 'new';
  delete from public.companies where id = p_company;

  return jsonb_build_object('id', p_company, 'slug', v_company.slug, 'orphan_user_ids', to_jsonb(v_orphans));
end;
$$;

-- ---------------------------------------------------------------------------
-- Privilegios
-- ---------------------------------------------------------------------------

revoke execute on function
  public.platform_currencies_check(),
  public.platform_prices_check(),
  public.platform_extras_keep_used(),
  public.platform_extras_rename_code(),
  public.platform_currency_for(text)
from public, anon, authenticated;

revoke execute on function
  public.get_public_plans(),
  public.platform_slug_check(text),
  public.create_demo(jsonb),
  public.create_lead(jsonb),
  public.demo_limits(uuid, date, date, uuid),
  public.console_demos(),
  public.extend_demo(uuid, int),
  public.formalize_demo(uuid, text, text),
  public.delete_demo(uuid)
from public, anon;

-- Landing (Worker con la secret key).
grant execute on function
  public.get_public_plans(),
  public.platform_slug_check(text),
  public.create_demo(jsonb),
  public.create_lead(jsonb)
to service_role;
revoke execute on function
  public.get_public_plans(),
  public.platform_slug_check(text),
  public.create_demo(jsonb),
  public.create_lead(jsonb)
from authenticated;

-- Motor de cupos: Worker (secret key) y panel.
revoke execute on function public.demo_limits(uuid, date, date, uuid) from authenticated;
grant execute on function public.demo_limits(uuid, date, date, uuid) to service_role;
revoke execute on function public.admin_demo_limits(uuid, date, date, uuid) from public, anon;
grant execute on function public.admin_demo_limits(uuid, date, date, uuid) to authenticated, service_role;

-- Consola.
grant execute on function
  public.console_demos(),
  public.extend_demo(uuid, int),
  public.formalize_demo(uuid, text, text),
  public.delete_demo(uuid)
to authenticated, service_role;

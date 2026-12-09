-- Cambia el correo del owner de una empresa.
--
-- Uso: Supabase → SQL Editor (o `docker exec -i supabase_db_servigo psql -U postgres` en local).
-- Edita las tres variables de abajo y ejecuta el bloque completo. Es atómico: si algo
-- falla no se cambia nada. No guardes aquí correos reales (el repo es público, D17).
--
-- Qué hace:
--   1. Si el owner ya tiene cuenta (miembro con rol owner): cambia el correo de su usuario
--      en auth.users y en su identidad de tipo email. Conserva contraseña, sesiones y
--      membresías. OJO: si ese usuario pertenece a otras empresas, el cambio también le
--      afecta allí (es la misma cuenta); el bloque lo avisa con un NOTICE.
--   2. Si la invitación de owner sigue pendiente: le pone el correo nuevo y renueva la
--      caducidad. Si `inviteUserByEmail` ya había creado el usuario (sin confirmar), también
--      lo renombra. Después usa «Reenviar invitación» en /console.
--   3. Si companies.contact_email era el correo viejo, lo actualiza.

do $$
declare
  -- ▼▼▼ Edita estos valores ▼▼▼
  v_slug      text := 'demo';
  v_old_email text := 'owner@demo.local';
  v_new_email text := 'nuevo-owner@demo.local';
  -- ▲▲▲

  v_company uuid;
  v_user uuid;
  v_other_companies int;
  v_invitations int;
begin
  v_old_email := lower(btrim(v_old_email));
  v_new_email := lower(btrim(v_new_email));

  if v_new_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'El correo nuevo "%" no es válido', v_new_email;
  end if;
  if v_new_email = v_old_email then
    raise exception 'El correo nuevo es igual al actual';
  end if;

  select id into v_company from public.companies where slug = v_slug::extensions.citext;
  if v_company is null then
    raise exception 'No existe la empresa con slug "%"', v_slug;
  end if;

  -- Usuario con el correo viejo (puede ser owner aceptado o invitado sin confirmar).
  select u.id into v_user from auth.users u where lower(u.email) = v_old_email;

  if v_user is not null and not exists (
    select 1 from public.company_members m
    where m.company_id = v_company and m.user_id = v_user and m.role = 'owner'
  ) and not exists (
    select 1 from public.company_invitations i
    where i.company_id = v_company and i.email = v_old_email::extensions.citext
      and i.role = 'owner' and i.accepted_at is null
  ) then
    raise exception '% no es owner de "%" ni tiene una invitación de owner pendiente', v_old_email, v_slug;
  end if;

  if v_user is not null then
    if exists (select 1 from auth.users u where lower(u.email) = v_new_email) then
      raise exception 'Ya existe una cuenta con el correo %', v_new_email;
    end if;

    select count(distinct m.company_id) into v_other_companies
    from public.company_members m
    where m.user_id = v_user and m.company_id <> v_company;
    if v_other_companies > 0 then
      raise notice 'La cuenta también es miembro de % empresa(s) más: el correo cambia en todas', v_other_companies;
    end if;

    update auth.users
    set email = v_new_email,
        email_change = '',
        email_change_token_new = '',
        email_change_token_current = '',
        email_change_confirm_status = 0,
        updated_at = now()
    where id = v_user;

    update auth.identities
    set identity_data = jsonb_set(identity_data, '{email}', to_jsonb(v_new_email)),
        updated_at = now()
    where user_id = v_user and provider = 'email';

    raise notice 'Usuario % → %', v_old_email, v_new_email;
  end if;

  -- Invitaciones de owner pendientes de esta empresa.
  update public.company_invitations
  set email = v_new_email,
      expires_at = greatest(expires_at, now() + interval '7 days'),
      updated_at = now()
  where company_id = v_company
    and email = v_old_email::extensions.citext
    and role = 'owner'
    and accepted_at is null;
  get diagnostics v_invitations = row_count;

  if v_user is null and v_invitations = 0 then
    raise exception 'No hay ningún owner ni invitación de owner con el correo % en "%"', v_old_email, v_slug;
  end if;
  if v_invitations > 0 then
    raise notice 'Invitación pendiente actualizada: reenvíala desde /console';
  end if;

  update public.companies
  set contact_email = v_new_email
  where id = v_company and contact_email = v_old_email::extensions.citext;
end;
$$;

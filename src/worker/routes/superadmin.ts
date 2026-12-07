import { Hono } from 'hono';
import { z } from 'zod';
import { extendDemoSchema, formalizeDemoSchema } from '@shared/platform';
import { createCompanySchema, type CreateCompanyResult, type InviteResult } from '@shared/schemas';
import { SITE_PLANS } from '@shared/site-builder/types';
import { companyOrigin } from '@shared/tenant';
import type { AppEnv } from '../env';
import { apiError, bearerToken, dbError, parseBody } from '../http';
import { adminClient, sendInvitationEmail, userClient } from '../supabase';
import { purgePlatformPlans } from './platform';
import { purgePublic } from '../public-cache';
import { purgeCompany } from '../tenant';

/** `/api/superadmin/*`: consola de la plataforma. Solo en el host de la plataforma. */
export const superadminRoutes = new Hono<AppEnv>();

superadminRoutes.use('*', async (c, next) => {
  if (c.get('tenant').type !== 'platform') return apiError(c, 404, 'not_found', 'Solo disponible en la consola');
  const jwt = bearerToken(c);
  if (!jwt) return apiError(c, 401, 'unauthorized', 'Inicia sesión');
  // Se comprueba aquí para responder 403 claro; las RPC lo vuelven a validar en la BD.
  const { data, error } = await userClient(c.env, jwt).rpc('is_platform_admin');
  if (error) return dbError(c, error);
  if (data !== true) return apiError(c, 403, 'forbidden', 'Solo el superadmin puede usar la consola');
  return next();
});

const acceptUrl = (requestUrl: string, rootDomain: string, slug: string, token: string) =>
  `${companyOrigin(requestUrl, rootDomain, slug)}/admin/aceptar-invitacion?token=${encodeURIComponent(token)}`;

const createdSchema = z.object({
  company_id: z.string(),
  slug: z.string(),
  invitation_id: z.string(),
  invitation_token: z.string(),
  owner_email: z.string(),
});

/** Alta: empresa + sede principal + invitación al owner (RPC atómica) y correo. */
superadminRoutes.post('/companies', async (c) => {
  const jwt = bearerToken(c) as string;
  const body = await parseBody(c, createCompanySchema);
  if ('response' in body) return body.response;
  const input = body.data;

  const { data, error } = await userClient(c.env, jwt).rpc('create_company', {
    p_name: input.name,
    p_slug: input.slug,
    p_owner_email: input.ownerEmail,
    p_timezone: input.timezone,
    p_currency: input.currency,
  });
  if (error) return dbError(c, error);
  const created = createdSchema.parse(data);
  await purgeCompany(created.slug); // por si se consultó antes de existir (404 cacheado)

  const emailSent = await sendInvitationEmail(
    c.env,
    created.owner_email,
    acceptUrl(c.req.url, c.env.ROOT_DOMAIN, created.slug, created.invitation_token),
  );
  const result: CreateCompanyResult = {
    companyId: created.company_id,
    slug: created.slug,
    url: companyOrigin(c.req.url, c.env.ROOT_DOMAIN, created.slug),
    invitationId: created.invitation_id,
    email: created.owner_email,
    emailSent,
  };
  return c.json(result, 201);
});

const statusSchema = z.object({ status: z.enum(['active', 'suspended']) });

/** Suspender / reactivar. Pasa por el Worker para invalidar la caché del tenant. */
superadminRoutes.patch('/companies/:id/status', async (c) => {
  const jwt = bearerToken(c) as string;
  const body = await parseBody(c, statusSchema);
  if ('response' in body) return body.response;

  const { data, error } = await userClient(c.env, jwt)
    .from('companies')
    .update({ status: body.data.status })
    .eq('id', c.req.param('id'))
    .select('id, slug, status')
    .maybeSingle();
  if (error) return dbError(c, error);
  if (!data) return apiError(c, 404, 'not_found', 'La empresa no existe');
  await purgeCompany(data.slug);
  return c.json(data);
});

const planSchema = z.object({ plan: z.enum(SITE_PLANS) });

/**
 * Plan del sitio público (fase 14, D32): solo el superadmin (también lo exige el trigger
 * `companies_guard_platform_fields`). Purga la caché pública: el plan viaja con `get_public_site`.
 */
superadminRoutes.patch('/companies/:id/plan', async (c) => {
  const jwt = bearerToken(c) as string;
  const body = await parseBody(c, planSchema);
  if ('response' in body) return body.response;

  const { data, error } = await userClient(c.env, jwt)
    .from('companies')
    .update({ site_plan: body.data.plan })
    .eq('id', c.req.param('id'))
    .select('id, slug, site_plan')
    .maybeSingle();
  if (error) return dbError(c, error);
  if (!data) return apiError(c, 404, 'not_found', 'La empresa no existe');
  await Promise.all([purgeCompany(data.slug), purgePublic(data.id)]);
  return c.json(data);
});

/** Reenvía la invitación pendiente del owner (si el primer correo no llegó). */
superadminRoutes.post('/companies/:id/resend-owner-invite', async (c) => {
  const jwt = bearerToken(c) as string;
  const db = userClient(c.env, jwt);
  const pending = await db
    .from('company_invitations')
    .select('id')
    .eq('company_id', c.req.param('id'))
    .eq('role', 'owner')
    .is('accepted_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (pending.error) return dbError(c, pending.error);
  if (!pending.data) return apiError(c, 404, 'not_found', 'No hay invitación de owner pendiente');

  const { data: invitation, error } = await db
    .from('company_invitations')
    .update({ expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString() })
    .eq('id', pending.data.id)
    .select('id, token, email, companies(slug)')
    .single();
  if (error) return dbError(c, error);
  if (!invitation.companies) return apiError(c, 404, 'not_found', 'La empresa no existe');

  const emailSent = await sendInvitationEmail(
    c.env,
    invitation.email,
    acceptUrl(c.req.url, c.env.ROOT_DOMAIN, invitation.companies.slug, invitation.token),
  );
  return c.json({ invitationId: invitation.id, email: invitation.email, emailSent } satisfies InviteResult);
});

// ---------------------------------------------------------------------------
// Demos (fase 15, D33)
// ---------------------------------------------------------------------------

/** Amplía el demo N días (desde hoy si ya venció). */
superadminRoutes.patch('/companies/:id/demo', async (c) => {
  const jwt = bearerToken(c) as string;
  const body = await parseBody(c, extendDemoSchema);
  if ('response' in body) return body.response;
  const { data, error } = await userClient(c.env, jwt).rpc('extend_demo', {
    p_company: c.req.param('id'),
    p_days: body.data.days,
  });
  if (error) return dbError(c, error);
  const row = data as { slug: string; demo_expires_at: string };
  await purgeCompany(row.slug);
  return c.json(row);
});

/** Formaliza el demo: conserva los datos, quita el `-demo` y el vencimiento y fija el plan. */
superadminRoutes.post('/companies/:id/formalize', async (c) => {
  const jwt = bearerToken(c) as string;
  const body = await parseBody(c, formalizeDemoSchema);
  if ('response' in body) return body.response;
  const { data, error } = await userClient(c.env, jwt).rpc('formalize_demo', {
    p_company: c.req.param('id'),
    p_plan_code: body.data.plan,
    ...(body.data.slug ? { p_slug: body.data.slug } : {}),
  });
  if (error) return dbError(c, error);
  const row = data as { id: string; old_slug: string; slug: string };
  await Promise.all([purgeCompany(row.old_slug), purgeCompany(row.slug), purgePublic(row.id)]);
  return c.json({ ...row, url: companyOrigin(c.req.url, c.env.ROOT_DOMAIN, row.slug) });
});

/** Borra los archivos de la empresa en Storage (`media/{company}/{entidad}/…`). */
async function removeCompanyMedia(env: Env, companyId: string): Promise<void> {
  const storage = adminClient(env).storage.from('media');
  const { data: folders } = await storage.list(companyId, { limit: 1000 });
  for (const folder of folders ?? []) {
    const prefix = `${companyId}/${folder.name}`;
    // Carpetas: `id` nulo. Archivos sueltos en la raíz de la empresa: se borran directo.
    if (folder.id) {
      await storage.remove([prefix]);
      continue;
    }
    for (;;) {
      const { data: files } = await storage.list(prefix, { limit: 1000 });
      if (!files?.length) break;
      await storage.remove(files.map((f) => `${prefix}/${f.name}`));
      if (files.length < 1000) break;
    }
  }
}

/** Elimina un demo (nunca una empresa real): datos, archivos y la cuenta del owner si queda sola. */
superadminRoutes.delete('/companies/:id', async (c) => {
  const jwt = bearerToken(c) as string;
  const { data, error } = await userClient(c.env, jwt).rpc('delete_demo', { p_company: c.req.param('id') });
  if (error) return dbError(c, error);
  const row = data as { id: string; slug: string; orphan_user_ids: string[] };
  await purgeCompany(row.slug);
  try {
    await removeCompanyMedia(c.env, row.id);
    const auth = adminClient(c.env).auth.admin;
    await Promise.all(row.orphan_user_ids.map((id) => auth.deleteUser(id)));
  } catch (err) {
    // La empresa ya no existe: lo que quede en Storage o Auth no es accesible desde ningún sitio.
    console.error(JSON.stringify({ msg: 'demo_cleanup_failed', error: String(err) }));
  }
  return c.json({ id: row.id, slug: row.slug });
});

// ---------------------------------------------------------------------------
// Catálogo comercial (fase 15): la consola lo edita con RLS y luego purga la caché de la landing.
// ---------------------------------------------------------------------------

superadminRoutes.post('/plans/purge', async (c) => {
  await purgePlatformPlans();
  return c.json({ ok: true });
});

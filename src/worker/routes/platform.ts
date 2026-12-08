import { Hono } from 'hono';
import { z } from 'zod';
import { demoRequestSchema, leadRequestSchema, type DemoCreated, type PlatformSlugCheck } from '@shared/platform';
import { parsePublicPlans, type PlatformBoot, type PublicPlans } from '@shared/plans';
import { companyOrigin } from '@shared/tenant';
import type { AppEnv } from '../env';
import { clientIp, limited, rpc, tooMany, turnstileFailed, turnstileOk } from '../guards';
import { apiError, parseBody, type Ctx } from '../http';
import { adminClient, rpcJson, sendInvitationEmail, UpstreamError } from '../supabase';
import { edgeCache, purgeCompany } from '../tenant';

// ---------------------------------------------------------------------------
// Catálogo comercial de la landing (D33): Cache API 60 s con versión, como D27.
// ---------------------------------------------------------------------------

const ORIGIN = 'https://platform-cache.servigo.internal';
const TTL_SECONDS = 60;
const VERSION_TTL_SECONDS = 86_400;
const versionKey = () => new Request(`${ORIGIN}/plans-version`);

async function plansVersion(cache: Cache): Promise<string> {
  const hit = await cache.match(versionKey());
  return hit ? await hit.text() : '0';
}

/** Invalida el catálogo de la landing (tras guardar en /console/planes). */
export async function purgePlatformPlans(): Promise<void> {
  await edgeCache()?.put(
    versionKey(),
    new Response(String(Date.now()), { headers: { 'cache-control': `max-age=${VERSION_TTL_SECONDS}` } }),
  );
}

/** `get_public_plans` normalizado y cacheado. `null` si la BD no responde. */
export async function loadPlatformPlans(env: Env): Promise<PublicPlans | null> {
  const cache = edgeCache();
  const key = new Request(`${ORIGIN}/v${cache ? await plansVersion(cache) : '0'}/plans`);
  const hit = await cache?.match(key);
  if (hit) return (await hit.json()) as PublicPlans;
  try {
    const plans = parsePublicPlans(await rpcJson<unknown>(env, 'get_public_plans', {}));
    await cache?.put(
      key,
      new Response(JSON.stringify(plans), {
        headers: { 'content-type': 'application/json', 'cache-control': `max-age=${TTL_SECONDS}` },
      }),
    );
    return plans;
  } catch (err) {
    if (!(err instanceof UpstreamError) && !(err instanceof TypeError)) throw err;
    console.error(JSON.stringify({ msg: 'plans_load_failed', error: String(err) }));
    return null;
  }
}

/**
 * País de la visita: `request.cf.country` (Cloudflare, gratis, sin pedir la ubicación). En local
 * no existe; `?pais=CO` lo simula solo si `ROOT_DOMAIN` es `localhost`.
 */
export function visitorCountry(c: Ctx): string | null {
  if (c.env.ROOT_DOMAIN === 'localhost') {
    const forced = c.req.query('pais');
    if (forced && /^[a-z]{2}$/i.test(forced)) return forced.toUpperCase();
  }
  const cf = (c.req.raw as Request & { cf?: { country?: unknown } }).cf;
  const country = typeof cf?.country === 'string' ? cf.country.toUpperCase() : null;
  // `XX` = desconocido; `T1` = Tor.
  return country && /^[A-Z]{2}$/.test(country) && country !== 'XX' && country !== 'T1' ? country : null;
}

/** Lo que la landing recibe en `window.__PLATFORM__`. */
export async function platformBoot(c: Ctx): Promise<PlatformBoot> {
  return { country: visitorCountry(c), plans: await loadPlatformPlans(c.env) };
}

// ---------------------------------------------------------------------------
// `/api/platform/*`: formularios de la landing (solo en el host de la plataforma).
// ---------------------------------------------------------------------------

export const platformRoutes = new Hono<AppEnv>();

platformRoutes.use('*', async (c, next) => {
  if (c.get('tenant').type !== 'platform') return apiError(c, 404, 'not_found', 'Solo disponible en Servigo');
  return next();
});

const slugQuery = z.object({
  slug: z.string().trim().toLowerCase().max(32),
});

/** Disponibilidad del subdominio (en vivo, mientras se escribe). */
platformRoutes.get('/slug', async (c) => {
  if (await limited(c.env.PLATFORM_SLUG_LIMITER, `slug:${clientIp(c)}`)) return tooMany(c);
  const parsed = slugQuery.safeParse(c.req.query());
  if (!parsed.success) return apiError(c, 400, 'invalid_query', 'Consulta no válida');
  const data = await rpcJson<PlatformSlugCheck>(c.env, 'platform_slug_check', { p_base: parsed.data.slug });
  return c.json(data ?? { base: 'invalid', demo: 'invalid' }, 200, { 'cache-control': 'no-store' });
});

const businessError = (c: Ctx, error: { code?: string; message?: string } | null) => {
  if (error?.code === 'P0001') return apiError(c, 422, 'invalid_request', error.message ?? 'Datos no válidos');
  console.error(JSON.stringify({ msg: 'platform_rpc_failed', code: error?.code, message: error?.message }));
  return apiError(c, 500, 'db_error', 'No pudimos guardar tu solicitud. Intenta de nuevo.');
};

const demoSchema = z.object({
  company_id: z.string(),
  slug: z.string(),
  expires_at: z.string(),
  invitation_token: z.string(),
  owner_email: z.string(),
});

/** Demo gratis: empresa de 7 días, plan Pro, `{slug}-demo`, e invitación al correo. */
platformRoutes.post('/demos', async (c) => {
  if (await limited(c.env.PLATFORM_FORM_LIMITER, `form:${clientIp(c)}`)) return tooMany(c);
  const parsed = await parseBody(c, demoRequestSchema);
  if ('response' in parsed) return parsed.response;
  const { turnstile, ...body } = parsed.data;
  if (!(await turnstileOk(c, turnstile))) return turnstileFailed(c);

  const { data, error } = await rpc<unknown>(c.env, 'create_demo', {
    p_payload: { ...body, country: body.country ?? visitorCountry(c) },
  });
  if (error || !data) return businessError(c, error);
  const created = demoSchema.parse(data);
  await purgeCompany(created.slug); // por si se consultó antes de existir (404 cacheado)

  const origin = companyOrigin(c.req.url, c.env.ROOT_DOMAIN, created.slug);
  const emailSent = await sendInvitationEmail(
    c.env,
    created.owner_email,
    `${origin}/admin/aceptar-invitacion?token=${encodeURIComponent(created.invitation_token)}`,
  );
  const result: DemoCreated = {
    slug: created.slug,
    url: origin,
    expiresAt: created.expires_at,
    email: created.owner_email,
    emailSent,
  };
  return c.json(result, 201);
});

const panelDemoSchema = z.object({ slug: z.string(), email: z.string() });

/**
 * «Ver el panel por dentro» (fase 17, D35): enlace mágico de un solo uso para el usuario
 * compartido de la demo del panel. `generateLink` no envía correo ni usa la contraseña; al
 * abrirlo, Supabase redirige a `{slug}/admin#access_token=…` y la SPA guarda la sesión en ese
 * origen (`detectSessionInUrl`).
 */
platformRoutes.post('/panel-demo', async (c) => {
  if (await limited(c.env.PANEL_DEMO_LIMITER, `panel:${clientIp(c)}`)) return tooMany(c);
  const { data, error } = await rpc<unknown>(c.env, 'panel_demo_login', {});
  if (error) return businessError(c, error);
  const demo = panelDemoSchema.safeParse(data);
  if (!demo.success) return apiError(c, 404, 'not_found', 'La demostración del panel no está disponible ahora');

  const redirectTo = `${companyOrigin(c.req.url, c.env.ROOT_DOMAIN, demo.data.slug)}/admin`;
  const { data: link, error: linkError } = await adminClient(c.env).auth.admin.generateLink({
    type: 'magiclink',
    email: demo.data.email,
    options: { redirectTo },
  });
  if (linkError || !link.properties?.action_link) {
    console.error(JSON.stringify({ msg: 'panel_demo_link_failed', error: linkError?.message }));
    return apiError(c, 500, 'auth_error', 'No pudimos abrir la demostración. Intenta de nuevo.');
  }
  return c.json({ url: link.properties.action_link }, 200, { 'cache-control': 'no-store' });
});

/** «Quiero mi empresa con Servigo»: la solicitud queda para revisarla en la consola. */
platformRoutes.post('/leads', async (c) => {
  if (await limited(c.env.PLATFORM_FORM_LIMITER, `form:${clientIp(c)}`)) return tooMany(c);
  const parsed = await parseBody(c, leadRequestSchema);
  if ('response' in parsed) return parsed.response;
  const { turnstile, ...body } = parsed.data;
  if (!(await turnstileOk(c, turnstile))) return turnstileFailed(c);

  const { data, error } = await rpc<string>(c.env, 'create_lead', {
    p_payload: { ...body, country: body.country ?? visitorCountry(c) },
  });
  if (error || !data) return businessError(c, error);
  return c.json({ id: data }, 201);
});

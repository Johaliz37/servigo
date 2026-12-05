/**
 * Caché de las lecturas públicas (fase 09 §2): Cache API del edge, 60 s, con clave por empresa
 * y una **versión** por empresa. Purgar = cambiar la versión: las claves viejas dejan de
 * usarse sin tener que enumerarlas (la Cache API no borra por prefijo).
 */
import { parseSiteConfig, parseSitePlan } from '@shared/site-builder/parse';
import type { TenantCompany } from '@shared/tenant';
import { withBranchHero, withSiteHero } from './hero';
import { rpcJson } from './supabase';
import { edgeCache } from './tenant';

export const PUBLIC_TTL_SECONDS = 60;
/** Lo que no existe se cachea menos: un ítem recién publicado aparece pronto. */
const MISSING_TTL_SECONDS = 10;
/** La versión vive más que cualquier entrada; si se pierde, se vuelve a '0' sin riesgo. */
const VERSION_TTL_SECONDS = 86_400;

export const PUBLIC_CACHE_CONTROL = `public, max-age=${PUBLIC_TTL_SECONDS}, stale-while-revalidate=300`;

const ORIGIN = 'https://public-cache.servigo.internal';
/**
 * Forma de lo guardado. Subirla cuando cambie lo que el Worker añade o normaliza en las RPC
 * (fase 14: `config` y `plan` del constructor), para que tras un despliegue no se sirvan
 * entradas viejas.
 */
const SCHEMA = 's3';

/**
 * El sitio sale con la configuración del constructor ya normalizada (D32): el navegador del
 * visitante no carga el parser, y una fila vieja o rota nunca llega al renderizador.
 */
function withSiteConfig<T extends { config?: unknown; plan?: unknown; company?: { name?: string } }>(
  company: TenantCompany,
  data: T,
): T {
  return {
    ...data,
    config: parseSiteConfig(data.config, { companyId: company.id, name: data.company?.name ?? company.name }),
    plan: parseSitePlan(data.plan),
  };
}
const versionKey = (companyId: string) => new Request(`${ORIGIN}/${companyId}/version`);

async function publicVersion(cache: Cache, companyId: string): Promise<string> {
  const hit = await cache.match(versionKey(companyId));
  return hit ? await hit.text() : '0';
}

/** Invalida toda la caché pública de la empresa (tras guardar en el panel). */
export async function purgePublic(companyId: string): Promise<void> {
  await edgeCache()?.put(
    versionKey(companyId),
    new Response(String(Date.now()), { headers: { 'cache-control': `max-age=${VERSION_TTL_SECONDS}` } }),
  );
}

export interface PublicRead<T> {
  data: T | null;
  /** JSON listo para responder (evita volver a serializar en un acierto de caché). */
  body: string;
}

/**
 * Lee una RPC pública con caché. `key` identifica la consulta dentro de la empresa
 * (p. ej. `branch/centro`). `transform` completa los datos de la RPC antes de guardarlos.
 */
export async function readPublic<T>(
  env: Env,
  company: TenantCompany,
  key: string,
  fn: string,
  args: Record<string, unknown>,
  transform?: (data: T) => T | Promise<T>,
): Promise<PublicRead<T>> {
  const cache = edgeCache();
  const version = cache ? await publicVersion(cache, company.id) : '0';
  const request = new Request(`${ORIGIN}/${company.id}/v${version}/${SCHEMA}/${key}`);
  const hit = await cache?.match(request);
  if (hit) {
    const body = await hit.text();
    return { data: JSON.parse(body) as T | null, body };
  }

  const raw = await rpcJson<T>(env, fn, args);
  const data = raw !== null && transform ? await transform(raw) : raw;
  const body = JSON.stringify(data);
  const ttl = data === null ? MISSING_TTL_SECONDS : PUBLIC_TTL_SECONDS;
  await cache?.put(
    request,
    new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': `max-age=${ttl}` } }),
  );
  return { data, body };
}

/** Lecturas públicas con nombre (la misma clave sirve al endpoint y a los meta del HTML). */
export const publicReads = {
  site: <T>(env: Env, company: TenantCompany) =>
    readPublic<T>(
      env,
      company,
      'site',
      'get_public_site',
      { p_slug: company.slug },
      (d) => withSiteHero(company, withSiteConfig(company, d as never)) as T,
    ),
  branch: <T>(env: Env, company: TenantCompany, branchSlug: string) =>
    readPublic<T>(
      env,
      company,
      `branch/${encodeURIComponent(branchSlug)}`,
      'get_public_branch',
      {
        p_slug: company.slug,
        p_branch_slug: branchSlug,
      },
      async (d) => {
        // Sin imagen propia, la sede usa la de la portada de la empresa (lectura cacheada).
        const site = await publicReads.site<{ company: { hero_image_path: string | null } }>(env, company);
        return withBranchHero(company, d as never, site.data?.company.hero_image_path) as T;
      },
    ),
  item: <T>(env: Env, company: TenantCompany, branchSlug: string, id: string) =>
    readPublic<T>(env, company, `item/${encodeURIComponent(branchSlug)}/${id}`, 'get_public_item', {
      p_slug: company.slug,
      p_branch_slug: branchSlug,
      p_item_id: id,
    }),
  about: <T>(env: Env, company: TenantCompany, branchSlug: string | null) =>
    readPublic<T>(env, company, `about/${branchSlug ? encodeURIComponent(branchSlug) : ''}`, 'get_public_about', {
      p_slug: company.slug,
      p_branch_slug: branchSlug,
    }),
  bookingForm: <T>(env: Env, company: TenantCompany, branchSlug: string, serviceId: string) =>
    readPublic<T>(env, company, `booking-form/${encodeURIComponent(branchSlug)}/${serviceId}`, 'get_booking_form', {
      p_slug: company.slug,
      p_branch_slug: branchSlug,
      p_service_id: serviceId,
    }),
  privacy: <T>(env: Env, company: TenantCompany) =>
    readPublic<T>(env, company, 'privacy', 'get_public_privacy', { p_slug: company.slug }),
  sitemap: <T>(env: Env, company: TenantCompany) =>
    readPublic<T>(env, company, 'sitemap', 'get_public_sitemap', { p_slug: company.slug }),
};

// ---------------------------------------------------------------------------
// Versión de los cupos por sede y servicio (fase 10): crear o cancelar una reserva la cambia,
// así el horario recién ocupado deja de ofrecerse al instante y no al vencer los 30 s.
// ---------------------------------------------------------------------------

const slotsVersionKey = (companyId: string, branchId: string, serviceId: string) =>
  new Request(`${ORIGIN}/${companyId}/slots-version/${branchId}/${serviceId}`);

export async function slotsVersion(companyId: string, branchId: string, serviceId: string): Promise<string> {
  const hit = await edgeCache()?.match(slotsVersionKey(companyId, branchId, serviceId));
  return hit ? await hit.text() : '0';
}

export async function bumpSlotsVersion(companyId: string, branchId: string, serviceId: string): Promise<void> {
  await edgeCache()?.put(
    slotsVersionKey(companyId, branchId, serviceId),
    new Response(String(Date.now()), { headers: { 'cache-control': `max-age=${VERSION_TTL_SECONDS}` } }),
  );
}

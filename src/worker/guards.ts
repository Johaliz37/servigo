/**
 * Guardas de los endpoints anónimos (reserva, landing): IP, rate limit, Turnstile y RPC con la
 * secret key que devuelve el error de negocio en lugar de lanzarlo (00 §3, regla 2).
 */
import { apiError, type Ctx } from './http';
import { UpstreamError } from './supabase';

export const clientIp = (c: Ctx) => c.req.header('cf-connecting-ip') ?? c.req.header('x-forwarded-for') ?? 'local';

export async function limited(binding: RateLimit | undefined, key: string): Promise<boolean> {
  if (!binding) return false;
  const { success } = await binding.limit({ key });
  return !success;
}

const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Verifica el token de Turnstile con Cloudflare (gratis). */
export async function turnstileOk(c: Ctx, token: string): Promise<boolean> {
  const body = new FormData();
  body.append('secret', c.env.TURNSTILE_SECRET_KEY);
  body.append('response', token);
  const ip = c.req.header('cf-connecting-ip');
  if (ip) body.append('remoteip', ip);
  try {
    const res = await fetch(TURNSTILE_URL, { method: 'POST', body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export const turnstileFailed = (c: Ctx) =>
  apiError(
    c,
    403,
    'turnstile_failed',
    'No pudimos verificar que eres una persona. Recarga la página e intenta de nuevo.',
  );

export const tooMany = (c: Ctx) =>
  apiError(c, 429, 'rate_limited', 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.');

/** Error de PostgREST con nuestros códigos (`SV00x`, `P0001`…). */
export interface RpcErrorBody {
  code?: string;
  message?: string;
}

/**
 * RPC con la secret key. Los errores 4xx (de negocio) vuelven en `error`; los 5xx lanzan
 * `UpstreamError`.
 */
export async function rpc<T>(
  env: Env,
  fn: string,
  args: Record<string, unknown>,
): Promise<{ data: T | null; error: RpcErrorBody | null }> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_SECRET_KEY, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (res.ok) return { data: (await res.json()) as T | null, error: null };
  if (res.status >= 500) throw new UpstreamError(`${fn} ${res.status}`);
  return { data: null, error: (await res.json().catch(() => ({}))) as RpcErrorBody };
}

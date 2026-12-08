import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CompanyBySlugRow } from '@shared/tenant';
import app from './index';
import { platformBoot, visitorCountry } from './routes/platform';

const env = {
  ROOT_DOMAIN: 'localhost',
  PLATFORM_SUBDOMAIN: 'servigo',
  SUPABASE_URL: 'http://sb.test',
  SUPABASE_SECRET_KEY: 'sb_secret_test',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  TURNSTILE_SECRET_KEY: 'x',
  ASSETS: {
    fetch: () =>
      Promise.resolve(
        new Response('<html><head><title>Servigo</title></head><body></body></html>', {
          headers: { 'content-type': 'text/html' },
        }),
      ),
  },
} as unknown as Env;

const req = (url: string, init?: RequestInit, e: Env = env) => app.request(url, init, e);

const PLANS = {
  currencies: [
    { code: 'EUR', locale: 'es-ES', countries: [], is_default: true, tax_note: '' },
    { code: 'COP', locale: 'es-CO', countries: ['CO'], is_default: false, tax_note: '' },
  ],
  plans: [{ code: 'pro', name: 'Pro', site_plan: 'pro', prices: { EUR: { monthly: 39, annual: 390 } } }],
  features: [],
  extras: [],
};

const demoRow = (expires: string | null): CompanyBySlugRow => ({
  id: 'c1',
  slug: 'prueba-demo',
  name: 'Prueba',
  status: 'active',
  timezone: 'America/Bogota',
  currency: 'COP',
  locale: 'es-CO',
  branding: { logo_path: null, favicon_path: null, primary_color: null, secondary_color: null },
  seo: {},
  demo_expires_at: expires,
});

type Handler = (body: Record<string, unknown>, method?: string) => Response | Promise<Response>;

/**
 * PostgREST y Turnstile simulados: `rpc[fn]` responde a `/rest/v1/rpc/{fn}`; una clave que empieza
 * por `/` responde a cualquier URL que la contenga (tablas, Storage, Auth admin).
 */
function mockFetch(rpc: Record<string, Handler>, turnstile = true) {
  const calls: { fn: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes('challenges.cloudflare.com')) return Response.json({ success: turnstile });
      const fn = /\/rest\/v1\/rpc\/(\w+)/.exec(url)?.[1];
      const raw = input instanceof Request ? await input.text() : String(init?.body ?? '{}');
      const body = (raw ? JSON.parse(raw) : {}) as Record<string, unknown>;
      if (fn && rpc[fn]) {
        calls.push({ fn, body });
        return rpc[fn](body);
      }
      const route = Object.keys(rpc).find((k) => k.startsWith('/') && url.includes(k));
      if (route) {
        const method = (input instanceof Request ? input.method : init?.method) ?? 'GET';
        calls.push({ fn: `${method} ${route}`, body });
        return rpc[route]!(body, method);
      }
      if (url.includes('/auth/v1/invite')) return Response.json({ id: 'u1' });
      return Response.json({ message: `unexpected ${url}` }, { status: 500 });
    }),
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

const demoBody = {
  business_name: 'Prueba',
  slug: 'prueba',
  contact_name: 'Ana',
  email: 'ana@x.co',
  privacy_consent: true,
  turnstile: 'tok',
};
const post = (path: string, body: unknown, host = 'localhost:5273') =>
  req(`http://${host}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('landing: __PLATFORM__', () => {
  // El HTML usa HTMLRewriter (solo en workerd): la inyección la prueba e2e/fase15.spec.ts.
  const ctx = (url: string, cf: unknown, rootDomain = 'localhost') =>
    ({
      env: { ...env, ROOT_DOMAIN: rootDomain },
      req: { query: (k: string) => new URL(url).searchParams.get(k) ?? undefined, raw: { cf } },
    }) as never;

  it('lleva el catálogo normalizado y el país', async () => {
    mockFetch({ get_public_plans: () => Response.json(PLANS) });
    const boot = await platformBoot(ctx('http://localhost/?pais=co', undefined));
    expect(boot.country).toBe('CO');
    expect(boot.plans?.plans[0]).toMatchObject({ code: 'pro', prices: { EUR: { monthly: 39, annual: 390 } } });
  });

  it('sin BD los planes son null', async () => {
    mockFetch({ get_public_plans: () => Response.json({}, { status: 503 }) });
    expect(await platformBoot(ctx('http://localhost/', undefined))).toEqual({ country: null, plans: null });
  });

  it('el país sale de request.cf y ?pais solo vale en local', () => {
    expect(visitorCountry(ctx('http://x/', { country: 'es' }))).toBe('ES');
    expect(visitorCountry(ctx('http://x/', { country: 'XX' }))).toBeNull();
    expect(visitorCountry(ctx('http://x/', undefined))).toBeNull();
    expect(visitorCountry(ctx('http://x/?pais=CO', { country: 'ES' }, 'roquintech.com'))).toBe('ES');
  });
});

describe('/api/platform', () => {
  it('solo existe en la plataforma', async () => {
    mockFetch({ get_company_by_slug: () => Response.json(demoRow(null)) });
    expect((await post('/api/platform/demos', demoBody, 'prueba-demo.localhost:5273')).status).toBe(404);
  });

  it('consulta el slug', async () => {
    mockFetch({ platform_slug_check: () => Response.json({ base: 'available', demo: 'taken' }) });
    const res = await req('http://localhost:5273/api/platform/slug?slug=Prueba');
    expect(await res.json()).toEqual({ base: 'available', demo: 'taken' });
  });

  it('crea el demo: Zod, Turnstile, RPC con el país y correo de invitación', async () => {
    const calls = mockFetch({
      create_demo: () =>
        Response.json({
          company_id: 'c1',
          slug: 'prueba-demo',
          expires_at: '2026-12-14T00:00:00Z',
          invitation_token: 't1',
          owner_email: 'ana@x.co',
        }),
    });
    expect((await post('/api/platform/demos', { ...demoBody, slug: 'A B' })).status).toBe(400);
    const res = await post('/api/platform/demos', { ...demoBody, country: 'co' });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({
      slug: 'prueba-demo',
      url: 'http://prueba-demo.localhost:5273',
      emailSent: 'invite',
    });
    expect(calls[0]?.body).toMatchObject({ p_payload: { slug: 'prueba', country: 'CO' } });
    expect(calls[0]?.body).not.toHaveProperty('p_payload.turnstile');
  });

  it('errores de negocio → 422 con el mensaje; Turnstile falla → 403', async () => {
    mockFetch({
      create_demo: () => Response.json({ code: 'P0001', message: 'El subdominio no está disponible' }, { status: 400 }),
    });
    const res = await post('/api/platform/demos', demoBody);
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ message: 'El subdominio no está disponible' });

    mockFetch({}, false);
    expect((await post('/api/platform/demos', demoBody)).status).toBe(403);
  });

  it('respeta el rate limit', async () => {
    mockFetch({});
    const limitedEnv = { ...env, PLATFORM_FORM_LIMITER: { limit: async () => ({ success: false }) } } as Env;
    const res = await req(
      'http://localhost:5273/api/platform/leads',
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' },
      limitedEnv,
    );
    expect(res.status).toBe(429);
  });

  it('crea la solicitud «Quiero mi empresa»', async () => {
    const calls = mockFetch({ create_lead: () => Response.json('l1') });
    const res = await post('/api/platform/leads', {
      ...demoBody,
      phone: '+573001234567',
      plan_code: 'pro',
      billing: 'annual',
      extras: ['setup'],
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: 'l1' });
    expect(calls[0]?.body).toMatchObject({ p_payload: { plan_code: 'pro', billing: 'annual', extras: ['setup'] } });
  });
});

describe('demo vencido', () => {
  const past = '2020-01-01T00:00:00Z';

  it('el sitio y la API públicos muestran «Demo vencido»; el panel sigue abierto', async () => {
    mockFetch({ get_company_by_slug: () => Response.json(demoRow(past)) });
    const site = await req('http://prueba-demo.localhost:5273/');
    expect(site.status).toBe(503);
    const html = await site.text(); // página de estado: sin HTMLRewriter
    expect(html).toContain('Este demo ya venció');
    expect(html).toContain('http://localhost:5273/?quiero=empresa');
    const api = await req('http://prueba-demo.localhost:5273/api/public/site');
    expect(await api.json()).toMatchObject({ error: 'demo_expired' });
    // El panel no se corta: la API de administración responde (aquí, sin sesión, 401).
    expect((await req('http://prueba-demo.localhost:5273/api/admin/purge-tenant', { method: 'POST' })).status).toBe(
      401,
    );
  });

  it('un demo vigente funciona y llega a la SPA con su vencimiento', async () => {
    mockFetch({
      get_company_by_slug: () => Response.json(demoRow('2999-01-01T00:00:00Z')),
    });
    const res = await req('http://prueba-demo.localhost:5273/api/public/tenant');
    expect(await res.text()).toContain('"demoExpiresAt":"2999-01-01T00:00:00Z"');
  });
});

describe('superadmin: demos y catálogo', () => {
  const asAdmin = (extra: Record<string, Handler>) =>
    mockFetch({ is_platform_admin: () => Response.json(true), ...extra });
  const call = (method: string, path: string, body?: unknown) =>
    req(`http://localhost:5273/api/superadmin${path}`, {
      method,
      headers: { authorization: 'Bearer jwt', 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  it('amplía y formaliza', async () => {
    const calls = asAdmin({
      extend_demo: () => Response.json({ slug: 'prueba-demo', demo_expires_at: 'x' }),
      formalize_demo: () => Response.json({ id: 'c1', old_slug: 'prueba-demo', slug: 'prueba' }),
    });
    expect((await call('PATCH', '/companies/c1/demo', { days: 0 })).status).toBe(400);
    expect((await call('PATCH', '/companies/c1/demo', { days: 7 })).status).toBe(200);
    const formal = await call('POST', '/companies/c1/formalize', { plan: 'pro' });
    expect(await formal.json()).toMatchObject({ slug: 'prueba', url: 'http://prueba.localhost:5273', invite: null });
    expect(calls.find((c) => c.fn === 'formalize_demo')?.body).toEqual({ p_company: 'c1', p_plan_code: 'pro' });
  });

  it('al formalizar reenvía la invitación pendiente con el subdominio nuevo', async () => {
    const calls = asAdmin({
      formalize_demo: () => Response.json({ id: 'c1', old_slug: 'prueba-demo', slug: 'prueba' }),
      // GET (maybeSingle) busca la pendiente; PATCH (single) la renueva.
      '/rest/v1/company_invitations': (_b, method) =>
        method === 'GET'
          ? Response.json([{ id: 'i1' }])
          : Response.json({ id: 'i1', token: 't1', email: 'ana@x.co', companies: { slug: 'prueba' } }),
    });
    const res = await call('POST', '/companies/c1/formalize', { plan: 'pro' });
    expect(await res.json()).toMatchObject({ invite: { invitationId: 'i1', email: 'ana@x.co', emailSent: 'invite' } });
    expect(calls.map((c) => c.fn)).toContain('PATCH /rest/v1/company_invitations');
  });

  it('si falla la limpieza de Auth al eliminar, lo registra', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    asAdmin({
      delete_demo: () =>
        Response.json({ id: 'c1', slug: 'prueba-demo', orphan_user_ids: ['00000000-0000-4000-8000-000000000009'] }),
      '/storage/v1/object/list/media': () => Response.json([]),
      '/auth/v1/admin/users/00000000-0000-4000-8000-000000000009': () =>
        Response.json({ msg: 'boom' }, { status: 500 }),
    });
    expect((await call('DELETE', '/companies/c1')).status).toBe(200);
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/demo_cleanup_failed.*auth 00000000-0000-4000-8000-000000000009/),
    );
    log.mockRestore();
  });

  it('elimina un demo y limpia Storage y la cuenta huérfana', async () => {
    const calls = asAdmin({
      delete_demo: () => Response.json({ id: 'c1', slug: 'prueba-demo', orphan_user_ids: [] }),
    });
    const res = await call('DELETE', '/companies/c1');
    expect(res.status).toBe(200);
    expect(calls.map((c) => c.fn)).toContain('delete_demo');
  });

  it('purga el catálogo de la landing', async () => {
    asAdmin({});
    expect(await (await call('POST', '/plans/purge')).json()).toEqual({ ok: true });
  });
});

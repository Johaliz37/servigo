import { afterEach, describe, expect, it, vi } from 'vitest';
import { toTenantCompany, type CompanyBySlugRow } from '@shared/tenant';
import { buildHead } from './html';
import app from './index';
import { panelDemoClosed } from './tenant';

// Fase 17 (D35): demo del panel. Sin sitio público, entrada por enlace mágico desde la landing
// y sin invitaciones para la cuenta compartida.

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

const panelRow: CompanyBySlugRow = {
  id: 'c8',
  slug: 'aura-estetica',
  name: 'Aura Estética',
  status: 'active',
  timezone: 'Europe/Madrid',
  currency: 'EUR',
  locale: 'es-ES',
  branding: { logo_path: null, favicon_path: null, primary_color: null, secondary_color: null },
  seo: {},
  demo_expires_at: null,
  is_showcase: false,
  is_panel_demo: true,
};

/** Supabase simulado: RPC por nombre y Auth admin (`generate_link`). */
function mockSupabase(rpc: Record<string, () => unknown>) {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      calls.push(url);
      const fn = /\/rest\/v1\/rpc\/(\w+)/.exec(url)?.[1];
      if (fn === 'get_company_by_slug') {
        const raw = input instanceof Request ? await input.text() : String(init?.body ?? '{}');
        const { p_slug } = JSON.parse(raw) as { p_slug: string };
        return Response.json(p_slug === 'aura-estetica' ? panelRow : null);
      }
      if (fn && rpc[fn]) return Response.json(rpc[fn]());
      if (url.includes('/auth/v1/admin/generate_link')) {
        return Response.json({
          id: 'u1',
          email: 'visitante@aura-estetica.example',
          action_link: 'http://sb.test/auth/v1/verify?token=abc&type=magiclink',
          email_otp: '',
          hashed_token: 'abc',
          redirect_to: 'http://aura-estetica.localhost:5273/admin',
          verification_type: 'magiclink',
        });
      }
      return Response.json({ message: `unexpected ${url}` }, { status: 500 });
    }),
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

const HTML = { accept: 'text/html,application/xhtml+xml' };
const req = (url: string, init?: RequestInit, e: Env = env) => app.request(url, init, e);

describe('panelDemoClosed', () => {
  it('cierra las páginas, las reservas, el sitemap y robots; deja el panel, las lecturas y los recursos', () => {
    expect(panelDemoClosed('/', HTML.accept)).toBe('redirect');
    expect(panelDemoClosed('/s/salamanca', HTML.accept)).toBe('redirect');
    expect(panelDemoClosed('/reserva/K7M2', HTML.accept)).toBe('redirect');
    expect(panelDemoClosed('/api/bookings', '*/*')).toBe('not_found');
    expect(panelDemoClosed('/sitemap.xml', '*/*')).toBe('not_found');
    expect(panelDemoClosed('/robots.txt', '*/*')).toBe('robots');
    expect(panelDemoClosed('/admin', HTML.accept)).toBeNull();
    expect(panelDemoClosed('/admin/sitio', HTML.accept)).toBeNull();
    expect(panelDemoClosed('/api/admin/purge-public', '*/*')).toBeNull();
    expect(panelDemoClosed('/api/public/site', '*/*')).toBeNull(); // vista previa del editor
    expect(panelDemoClosed('/@vite/client', '*/*')).toBeNull(); // módulos de Vite en local
  });
});

describe('demo del panel en el Worker', () => {
  it('el sitio público lleva al panel y robots lo cierra entero', async () => {
    mockSupabase({});
    const home = await req('http://aura-estetica.localhost:5273/', { headers: HTML });
    expect(home.status).toBe(302);
    expect(home.headers.get('location')).toBe('/admin');
    expect(await (await req('http://aura-estetica.localhost:5273/robots.txt')).text()).toContain('Disallow: /');
    expect((await req('http://aura-estetica.localhost:5273/api/bookings/lookup', { method: 'POST' })).status).toBe(404);
  });

  it('el panel lleva noindex y la marca de demo del panel', () => {
    const company = toTenantCompany(panelRow, env.SUPABASE_URL);
    const { tags } = buildHead({ type: 'company', slug: company.slug, company }, '/admin');
    expect(tags).toContain('noindex');
    expect(tags).toContain('"isPanelDemo":true');
  });

  it('la cuenta compartida no invita ni reenvía invitaciones', async () => {
    const calls = mockSupabase({});
    const headers = { authorization: 'Bearer jwt', 'content-type': 'application/json' };
    const invite = await req('http://aura-estetica.localhost:5273/api/admin/invite', {
      method: 'POST',
      headers,
      body: JSON.stringify({ email: 'x@example.com', role: 'staff', branchIds: [] }),
    });
    expect(invite.status).toBe(403);
    const resend = await req('http://aura-estetica.localhost:5273/api/admin/invitations/i1/resend', {
      method: 'POST',
      headers,
    });
    expect(resend.status).toBe(403);
    expect(calls.some((u) => u.includes('company_invitations') || u.includes('/auth/v1/invite'))).toBe(false);
  });
});

describe('POST /api/platform/panel-demo', () => {
  const post = (host: string, e: Env = env) => req(`http://${host}/api/platform/panel-demo`, { method: 'POST' }, e);

  it('devuelve el enlace mágico hacia el panel de la demo', async () => {
    const calls = mockSupabase({
      panel_demo_login: () => ({ slug: 'aura-estetica', email: 'visitante@aura-estetica.example' }),
    });
    const res = await post('localhost:5273');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ url: 'http://sb.test/auth/v1/verify?token=abc&type=magiclink' });
    expect(calls.some((u) => u.includes('/auth/v1/admin/generate_link'))).toBe(true);
  });

  it('404 si no hay demo del panel activa', async () => {
    mockSupabase({ panel_demo_login: () => null });
    expect((await post('localhost:5273')).status).toBe(404);
  });

  it('solo en el host de la plataforma y con límite por IP', async () => {
    mockSupabase({ panel_demo_login: () => ({ slug: 'aura-estetica', email: 'visitante@aura-estetica.example' }) });
    expect((await post('aura-estetica.localhost:5273')).status).toBe(404);
    const limited = { ...env, PANEL_DEMO_LIMITER: { limit: async () => ({ success: false }) } } as unknown as Env;
    expect((await post('localhost:5273', limited)).status).toBe(429);
  });
});

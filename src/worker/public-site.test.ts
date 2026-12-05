import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CompanyBySlugRow, TenantCompany } from '@shared/tenant';
import { buildHead } from './html';
import app from './index';
import { lookupPage } from './seo';
import { defaultSiteConfig } from '@shared/site-builder/defaults';
import type { PublicBranch, PublicSite } from '@shared/public-site';
import { SECTION_TYPES } from '@shared/site-builder/types';
import { brandStyle, publicShell } from './shell';

// Fase 09: endpoints del sitio público, robots/sitemap y meta por ruta.

const env = {
  ROOT_DOMAIN: 'localhost',
  PLATFORM_SUBDOMAIN: 'servigo',
  SUPABASE_URL: 'http://sb.test',
  SUPABASE_SECRET_KEY: 'sb_secret_test',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  ASSETS: { fetch: () => Promise.resolve(new Response('<html></html>')) },
} as unknown as Env;

const demoRow: CompanyBySlugRow = {
  id: '10000000-0000-4000-a000-000000000001',
  slug: 'demo',
  name: 'Barbería Demo',
  status: 'active',
  timezone: 'America/Bogota',
  currency: 'COP',
  locale: 'es-CO',
  branding: { logo_path: null, favicon_path: null, primary_color: '#1F4E79', secondary_color: null },
  seo: {},
};

const company: TenantCompany = {
  id: '10000000-0000-4000-a000-000000000001',
  slug: 'demo',
  name: 'Barbería Demo',
  status: 'active',
  timezone: 'America/Bogota',
  currency: 'COP',
  locale: 'es-CO',
  logoUrl: null,
  faviconUrl: null,
  primaryColor: '#1F4E79',
  secondaryColor: null,
  seo: {},
};

const ITEM_ID = '30000000-0000-4000-a000-000000000001';
const item = {
  id: ITEM_ID,
  kind: 'service',
  name: 'Corte <clásico>',
  short_description: 'A tijera',
  description: null,
  photos: [{ path: 'c1/catalog/a.webp', thumb_path: null, alt: null }],
  cover: null,
};
const branch = {
  branch: {
    name: 'Sede Centro',
    slug: 'centro',
    address: 'Calle 10',
    city: 'Bogotá',
    header: { subtitle: 'Lunes a sábado' },
    cover_image_path: 'c1/branches/c.webp',
  },
};

/** PostgREST simulado: devuelve `responses[fn]` (o null) y registra las llamadas. */
function mockSupabase(responses: Record<string, unknown>, status = 200) {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      const fn = url.split('/rest/v1/rpc/')[1] ?? '';
      const args = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      if (fn === 'get_company_by_slug') return Response.json(args.p_slug === 'demo' ? demoRow : null);
      calls.push({ fn, args });
      if (status !== 200) return new Response('down', { status });
      return Response.json(responses[fn] ?? null);
    }),
  );
  return calls;
}

const req = (path: string, host = 'demo.localhost:5273') => app.request(`http://${host}${path}`, undefined, env);

afterEach(() => vi.unstubAllGlobals());

/** Lo que el Worker añade a `get_public_site`: diseño normalizado y plan. */
const SITE_EXTRAS = {
  config: expect.objectContaining({ version: 1, sections: expect.any(Array) }),
  plan: 'basic',
};

describe('API pública del sitio', () => {
  it('/site responde el JSON de la RPC con caché pública de 60 s', async () => {
    const calls = mockSupabase({ get_public_site: { company: { name: 'Barbería Demo' }, branches: [] } });
    const res = await req('/api/public/site');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=60, stale-while-revalidate=300');
    // El Worker añade la portada resuelta y normaliza el diseño del constructor (fase 14).
    expect(await res.json()).toEqual({
      company: { name: 'Barbería Demo' },
      branches: [],
      ...SITE_EXTRAS,
    });
    expect(calls).toEqual([{ fn: 'get_public_site', args: { p_slug: 'demo' } }]);
  });

  it('/site normaliza el diseño del constructor: sin imágenes ajenas, plan válido', async () => {
    const own = `${company.id}/site/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee-0123456789ab.webp`;
    const foreign = own.replace(company.id, '99999999-2222-4333-8444-555555555555');
    mockSupabase({
      get_public_site: {
        company: { name: 'Barbería Demo' },
        branches: [],
        plan: 'gold',
        config: {
          theme: 'marea',
          colors: { background: 'red' },
          sections: [
            { type: 'hero', enabled: true, title: 'Hola', image: foreign },
            { type: 'gallery', images: [own, foreign] },
          ],
        },
      },
    });
    const body = (await (await req('/api/public/site')).json()) as PublicSite;
    expect(body.plan).toBe('basic');
    expect(body.config.theme).toBe('marea');
    expect(body.config.colors.background).toMatch(/^#[0-9a-f]{6}$/);
    expect(body.config.sections[0]).toMatchObject({ type: 'hero', title: 'Hola', image: null });
    expect(body.config.sections[1]!.images).toEqual([own]);
    // Las secciones que faltan se añaden apagadas: el renderizador siempre las tiene todas.
    expect(body.config.sections).toHaveLength(SECTION_TYPES.length);
  });

  it('/branch normaliza el slug y responde 404 si la sede no existe', async () => {
    const calls = mockSupabase({});
    const res = await req('/api/public/branch/CENTRO');
    expect(res.status).toBe(404);
    expect(calls[0]).toEqual({ fn: 'get_public_branch', args: { p_slug: 'demo', p_branch_slug: 'centro' } });
  });

  it('rechaza slugs e ids mal formados sin consultar la BD', async () => {
    const calls = mockSupabase({});
    expect((await req('/api/public/branch/a--b')).status).toBe(404);
    expect((await req('/api/public/item/centro/no-es-uuid')).status).toBe(404);
    expect((await req('/api/public/about?branch=-x')).status).toBe(404);
    expect(calls).toEqual([]);
  });

  it('/item y /about pasan la sede y el ítem', async () => {
    const calls = mockSupabase({ get_public_item: item, get_public_about: [] });
    expect((await req(`/api/public/item/centro/${ITEM_ID.toUpperCase()}`)).status).toBe(200);
    expect((await req('/api/public/about?branch=norte')).status).toBe(200);
    expect(calls).toEqual([
      { fn: 'get_public_item', args: { p_slug: 'demo', p_branch_slug: 'centro', p_item_id: ITEM_ID } },
      { fn: 'get_public_about', args: { p_slug: 'demo', p_branch_slug: 'norte' } },
    ]);
  });

  it('BD caída → 503; en la plataforma → 404', async () => {
    mockSupabase({}, 502);
    expect((await req('/api/public/site')).status).toBe(503);
    expect((await req('/api/public/site', 'localhost:5273')).status).toBe(404);
  });
});

describe('SEO por tenant', () => {
  it('robots.txt: el sitio de una empresa apunta a su sitemap; la plataforma oculta la consola', async () => {
    mockSupabase({});
    const robots = await (await req('/robots.txt')).text();
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Sitemap: http://demo.localhost:5273/sitemap.xml');
    const platform = await (await req('/robots.txt', 'localhost:5273')).text();
    expect(platform).toContain('Disallow: /console');
    expect(platform).not.toContain('Sitemap');
  });

  it('sitemap.xml lista inicio, sedes y fichas', async () => {
    mockSupabase({
      get_public_sitemap: {
        about_visible: false,
        branches: [{ slug: 'centro', items: [{ id: ITEM_ID, kind: 'service' }] }],
      },
    });
    const res = await req('/sitemap.xml');
    expect(res.headers.get('content-type')).toContain('application/xml');
    const xml = await res.text();
    expect(xml).toContain('<loc>http://demo.localhost:5273/s/centro</loc>');
    expect(xml).toContain(`<loc>http://demo.localhost:5273/s/centro/servicios/${ITEM_ID}</loc>`);
    expect(xml).not.toContain('/acerca');
    expect((await req('/sitemap.xml', 'localhost:5273')).status).toBe(404);
  });

  it('la ficha de un servicio da título e imagen para compartir y sus datos iniciales', async () => {
    const site = { company: { name: 'Barbería Demo' }, branches: [] };
    mockSupabase({ get_public_item: item, get_public_site: site });
    const page = await lookupPage(env, company, `/s/Centro/servicios/${ITEM_ID}`);
    expect(page).toEqual({
      status: 200,
      meta: {
        title: 'Corte <clásico> · Barbería Demo',
        description: 'A tijera',
        image: 'http://sb.test/storage/v1/object/public/media/c1/catalog/a.webp',
      },
      data: {
        site: { ...site, ...SITE_EXTRAS },
        [`item:centro:${ITEM_ID}`]: item,
      },
      shell: { type: 'item', site: { ...site, ...SITE_EXTRAS }, item, branch: null },
    });
    const head = buildHead({ type: 'company', slug: 'demo', company }, '/s/centro', page.meta, page.data);
    expect(head.title).toBe('Corte <clásico> · Barbería Demo');
    expect(head.tags).toContain('<meta property="og:title" content="Corte &lt;clásico&gt; · Barbería Demo">');
    expect(head.tags).toContain('summary_large_image');
    // Los datos van escapados: ningún "<" puede cerrar el <script>.
    expect(head.tags).toContain('window.__PUBLIC__={');
    expect(head.tags).toContain('Corte \\u003cclásico\\u003e');
  });

  it('ruta de producto con id de servicio, sede o ítem inexistente → 404; otras rutas llevan el sitio', async () => {
    mockSupabase({ get_public_item: item });
    expect((await lookupPage(env, company, `/s/centro/productos/${ITEM_ID}`)).status).toBe(404);
    mockSupabase({ get_public_site: { company: { hero_image_path: null }, branches: [] } });
    expect((await lookupPage(env, company, '/s/nada')).status).toBe(404);
    expect(await lookupPage(env, company, '/acerca')).toEqual({
      meta: null,
      status: 200,
      data: {
        site: {
          company: { hero_image_path: null },
          branches: [],
          ...SITE_EXTRAS,
        },
      },
      shell: null,
    });
  });

  it('el panel no lleva datos públicos ni consulta la BD', async () => {
    const calls = mockSupabase({});
    expect(await lookupPage(env, company, '/admin/catalogo')).toEqual({
      meta: null,
      status: 200,
      data: {},
      shell: null,
    });
    expect(calls).toEqual([]);
  });

  it('la página de sede usa su encabezado; si la BD falla quedan los meta de la empresa', async () => {
    mockSupabase({ get_public_branch: branch });
    const page = await lookupPage(env, company, '/s/centro/');
    expect(page.meta?.title).toBe('Sede Centro · Barbería Demo');
    expect(page.meta?.description).toBe('Lunes a sábado');
    expect(page.meta?.image).toContain('/c1/branches/c.webp');
    expect(page.data).toEqual({ 'branch:centro': branch });
    // Sin el sitio (la RPC no lo devolvió) no hay esqueleto: la SPA pinta su carga.
    expect(page.shell).toBeNull();
    mockSupabase({}, 500);
    expect(await lookupPage(env, company, '/s/centro')).toEqual({ meta: null, status: 200, data: {}, shell: null });
  });

  it('los meta de página no se aplican al panel', () => {
    const head = buildHead({ type: 'company', slug: 'demo', company }, '/admin', { title: 'X' });
    expect(head.title).toBe('Administración · Barbería Demo');
  });
});

/** Sitio público completo como lo deja el Worker (configuración normalizada). */
function siteFixture(branches: number, over: Partial<PublicSite> = {}): PublicSite {
  return {
    company: {
      name: 'Barbería Demo',
      logo_path: null,
      hero_image_path: null,
      primary_color: '#1F4E79',
      secondary_color: '#F2A93B',
      footer: {},
      seo: {},
      contact: { email: 'hola@demo.co', phone: '+573001112233', whatsapp: null },
    },
    branches: Array.from({ length: branches }, (_, i) => ({
      slug: `sede-${i + 1}`,
      name: `Sede ${i + 1}`,
      city: null,
      cover_image_path: null,
      sort_order: i,
    })),
    socials_company: [],
    about_visible: false,
    config: defaultSiteConfig({ name: 'Barbería Demo', description: 'Cortes clásicos' }),
    plan: 'basic',
    ...over,
  };
}

const fullBranch = {
  branch: {
    id: 'b1',
    slug: 'centro',
    name: 'Sede Centro',
    city: 'Bogotá',
    header: { title: '<script>x</script>', subtitle: 'Lunes' },
    cover_image_path: 'c1/branches/c.webp',
    address: 'Calle 10',
    phone: null,
    whatsapp: null,
    maps_url: null,
    timezone: 'America/Bogota',
  },
  services: [{ ...item, is_featured: false, duration_minutes: 30, price: 1, final_price: 1, discount: null }],
  products: [],
  sponsors: [],
  socials: [],
  about_branch_visible: false,
} as unknown as PublicBranch;

describe('esqueleto estático', () => {
  it('la sede adelanta el encabezado y la portada del constructor, todo escapado', () => {
    const html = publicShell('http://sb.test', company, {
      type: 'branch',
      site: siteFixture(2, { company: { ...siteFixture(2).company, name: 'A&B <Barbería>' } }),
      data: fullBranch,
    })!;
    expect(html).toMatch(/^<div class="site header-compact mode-light" style="--w-fondo:#ffffff;/);
    expect(html).toContain('<b>A&amp;B &lt;Barbería&gt;</b>');
    // Con varias sedes, la portada de la sede usa su título y su imagen.
    expect(html).toContain('<h1 id="s-hero-title">&lt;script&gt;x&lt;/script&gt;</h1>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('fetchpriority="high"');
    expect(html).toContain('c1/branches/c.thumb.webp 400w');
    // Menú con anclas de la página y botón que lleva a reservar en la sede.
    expect(html).toContain('<a href="#s-services">Servicios</a>');
    expect(html).toContain('href="/s/centro/reservar"');
  });

  it('inicio con una sola sede: página completa con su contexto; con varias, la de sedes', () => {
    const one = publicShell('http://sb.test', company, { type: 'home', site: siteFixture(1), branch: fullBranch })!;
    expect(one).toContain('<h1 id="s-hero-title">Barbería Demo</h1>');
    expect(one).toContain('<p class="w-kicker">Cortes clásicos</p>');
    expect(one).toContain('href="/s/centro/reservar"');
    const many = publicShell('http://sb.test', company, { type: 'home', site: siteFixture(2), branch: null })!;
    expect(many).toContain('<a href="#s-branches">Sedes</a>');
    expect(many).not.toContain('#s-services');
    // Sin foto, la portada usa el fondo de respaldo con los colores de marca.
    expect(many).toContain('<div class="w-photo" style="background-image:radial-gradient(');
    expect(publicShell('http://sb.test', company, null)).toBeNull();
  });

  it('sin portada visible, solo el encabezado; el transparente pasa a compacto', () => {
    const config = defaultSiteConfig({ name: 'X' });
    config.header.style = 'transparent';
    config.sections = config.sections.map((s) => (s.type === 'hero' ? { ...s, enabled: false } : s));
    const html = publicShell('http://sb.test', company, {
      type: 'home',
      site: siteFixture(2, { config }),
      branch: null,
    })!;
    expect(html).toContain('class="site header-compact');
    expect(html).toContain('<main></main>');
  });

  it('la ficha adelanta la primera foto y el título, con el menú apuntando a la sede', () => {
    const html = publicShell('http://sb.test', company, {
      type: 'item',
      site: siteFixture(2),
      branch: fullBranch,
      item: { ...item, branch: { id: 'b', slug: 'centro', name: 'Sede Centro' } } as never,
    })!;
    expect(html).toContain('c1/catalog/a.webp');
    expect(html).toContain('Corte &lt;clásico&gt;</h1>');
    expect(html).toContain('<a href="/s/centro#s-services">Servicios</a>');
  });

  it('la marca va en el style de <html> (sin destello del color por defecto)', () => {
    expect(brandStyle(company)).toMatch(/^--primary:oklch\(/);
    expect(brandStyle({ ...company, primaryColor: null, secondaryColor: null })).toBe('');
  });
});

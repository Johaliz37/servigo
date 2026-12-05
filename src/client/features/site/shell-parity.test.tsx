/**
 * Criterio 6 de la espec. (fase 14): el sitio publicado es idéntico a la vista previa. React
 * (sitio y editor) y el esqueleto del Worker pintan el encabezado y la portada desde el mismo
 * modelo (`buildSitePage`); aquí se comprueba que también escriben el mismo HTML.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PublicBranch, PublicSite } from '@shared/public-site';
import { applyTheme, defaultSiteConfig } from '@shared/site-builder/defaults';
import { buildSitePage, type SitePageInput } from '@shared/site-builder/page';
import { THEME_IDS, type SiteConfig } from '@shared/site-builder/types';
import { mediaUrl } from '@shared/tenant';
import { headerHtml, heroHtml } from '../../../worker/shell';
import { SiteHeader, SiteHero, type MediaFn } from './chrome';

const SB = 'http://sb.test';
const COMPANY = '10000000-0000-4000-a000-000000000001';
const media: MediaFn = (path, variant) =>
  mediaUrl(SB, variant === 'thumb' ? path.replace(/\.webp$/, '.thumb.webp') : path);

/**
 * Diferencias de serialización que no cambian el DOM: `<img/>`, apóstrofos escapados, nombres
 * de atributo en mayúsculas (`srcSet`) y las sugerencias `<link rel="preload">` que React añade
 * al pintar en el servidor sin `<head>` (en el navegador no se insertan en el contenedor).
 */
const normalize = (html: string) =>
  html
    .replace(/<link rel="preload"[^>]*>/g, '')
    .replace(/\s*\/>/g, '>')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/ ([a-zA-Z-]+)=/g, (_, name: string) => ` ${name.toLowerCase()}=`);

function site(config: SiteConfig, branches = 1, name = 'Barbería "Demo" & Co'): PublicSite {
  return {
    company: {
      name,
      logo_path: null,
      hero_image_path: null,
      primary_color: '#1F4E79',
      secondary_color: '#F2A93B',
      footer: {},
      seo: {},
      contact: { email: null, phone: '+573001112233', whatsapp: '+573001112233' },
    },
    branches: Array.from({ length: branches }, (_, i) => ({
      slug: `s${i}`,
      name: `S${i}`,
      city: null,
      cover_image_path: null,
      sort_order: i,
    })),
    socials_company: [],
    about_visible: false,
    config,
    plan: 'pro',
  };
}

const branch = {
  branch: {
    id: 'b',
    slug: 'centro',
    name: 'Centro',
    city: 'Bogotá',
    header: { title: '', subtitle: '' },
    cover_image_path: null,
    address: 'Calle 1 <2>',
    phone: null,
    whatsapp: null,
    maps_url: null,
    timezone: 'America/Bogota',
  },
  services: [{ id: 'x', kind: 'service', name: 'Corte', is_featured: true, price: 1, final_price: 1 }],
  products: [],
  sponsors: [],
  socials: [],
  about_branch_visible: false,
} as unknown as PublicBranch;

function both(input: SitePageInput, logoUrl: string | null) {
  const page = buildSitePage(input);
  return {
    react: normalize(
      renderToStaticMarkup(
        <>
          <SiteHeader page={page} logoUrl={logoUrl} landingPath={input.landingPath} />
          <SiteHero page={page} media={media} />
        </>,
      ),
    ),
    shell: normalize(headerHtml(page, logoUrl, input.landingPath) + heroHtml(page, SB)),
  };
}

describe('fase 14: el esqueleto del Worker pinta lo mismo que React', () => {
  it.each(THEME_IDS)('tema %s, con sede, sin logo ni foto', (id) => {
    const { config } = applyTheme(defaultSiteConfig({ name: 'Demo', description: 'Cortes <clásicos>' }), id);
    const { react, shell } = both({ site: site(config), branch, landingPath: '/', onLanding: true }, null);
    expect(shell).toBe(react);
  });

  it('con logo, lema, foto de portada, centrado y sin nombre junto al logo', () => {
    const config = defaultSiteConfig({ name: 'Demo' });
    config.header = { ...config.header, tagline: 'Spa & bienestar', heroAlign: 'center', showNameWithLogo: false };
    config.sections = config.sections.map((s) =>
      s.type === 'hero' ? { ...s, image: `${COMPANY}/site/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee-0123456789ab.webp` } : s,
    );
    const { react, shell } = both(
      { site: site(config), branch, landingPath: '/s/centro', onLanding: false },
      'http://sb.test/logo.webp',
    );
    expect(react).toContain('srcset=');
    expect(shell).toBe(react);
  });

  it('con logo y nombre, sin sede (varias sedes), sin botón de acción', () => {
    const config = defaultSiteConfig({ name: 'Demo' });
    config.header = { ...config.header, showCta: false, tagline: 'Barbería' };
    const { react, shell } = both(
      { site: site(config, 3), branch: null, landingPath: '/', onLanding: true },
      'http://x/l.png',
    );
    expect(react).toContain('#s-branches');
    expect(shell).toBe(react);
  });
});

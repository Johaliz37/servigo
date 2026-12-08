import { describe, expect, it } from 'vitest';
import type { ClientTenant, TenantCompany } from '@shared/tenant';
import { buildHead } from './html';

// Fase 16 (D34): los sitios de muestra son negocios ficticios y no se indexan.

const company: TenantCompany = {
  id: 'c1',
  slug: 'hotel-mirador',
  name: 'Hotel Mirador',
  status: 'active',
  timezone: 'Europe/Madrid',
  currency: 'EUR',
  locale: 'es-ES',
  logoUrl: null,
  faviconUrl: null,
  primaryColor: null,
  secondaryColor: null,
  seo: {},
};
const tenant = (c: TenantCompany): ClientTenant => ({ type: 'company', slug: c.slug, company: c });

describe('sitio de muestra: SEO', () => {
  it('noindex en todas las páginas públicas de una muestra', () => {
    const head = buildHead(tenant({ ...company, isShowcase: true }), '/');
    expect(head.tags).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(head.tags).toContain('"isShowcase":true');
  });

  it('una empresa normal se sigue indexando', () => {
    expect(buildHead(tenant({ ...company, isShowcase: false }), '/').tags).not.toContain('noindex');
  });
});

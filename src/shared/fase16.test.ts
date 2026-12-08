import { describe, expect, it } from 'vitest';
import type { DaySlots } from './availability';
import { applyDemoLimits } from './demo';
import { EMPTY_PLANS, parsePublicPlans } from './plans';
import { toTenantCompany, type CompanyBySlugRow } from './tenant';

// Fase 16 (D34): sitios de muestra de la landing.

describe('parsePublicPlans: showcases', () => {
  it('lee las muestras y descarta las que no tienen slug, nombre o nicho válidos', () => {
    const { showcases } = parsePublicPlans({
      showcases: [
        {
          slug: 'hotel-mirador',
          name: 'Hotel Mirador',
          niche: 'Hotel',
          description: 'd',
          cover_path: 'c1/site/a.webp',
          currency: 'EUR',
          city: 'Valencia',
        },
        { slug: 'sin-cover', name: 'X', niche: 'Y', cover_path: null },
        { slug: 'Mal Slug', name: 'X', niche: 'Y' },
        { slug: 'sin-nicho', name: 'X' },
        'basura',
      ],
    });
    expect(showcases).toEqual([
      {
        slug: 'hotel-mirador',
        name: 'Hotel Mirador',
        niche: 'Hotel',
        description: 'd',
        coverPath: 'c1/site/a.webp',
        currency: 'EUR',
        city: 'Valencia',
      },
      { slug: 'sin-cover', name: 'X', niche: 'Y', description: '', coverPath: null, currency: '', city: '' },
    ]);
  });

  it('sin la clave (catálogo anterior a la fase 16) la lista queda vacía', () => {
    expect(parsePublicPlans({ plans: [] }).showcases).toEqual([]);
    expect(EMPTY_PLANS.showcases).toEqual([]);
  });
});

describe('applyDemoLimits: muestra (sin vencimiento)', () => {
  const days: DaySlots[] = [
    { date: '2030-01-01', slots: [{ start: '2030-01-01T15:00:00.000Z', end: 'x', remaining: 1, capacity: 1 }] },
    { date: '2030-01-02', slots: [{ start: '2030-01-02T15:00:00.000Z', end: 'x', remaining: 1, capacity: 1 }] },
  ];

  it('solo vacía los días llenos', () => {
    const out = applyDemoLimits(days, { expires_at: null, max_daily: 8, full_days: ['2030-01-02'] });
    expect(out[0]!.slots).toHaveLength(1);
    expect(out[1]!.slots).toEqual([]);
  });
});

describe('toTenantCompany: is_showcase', () => {
  const row: CompanyBySlugRow = {
    id: 'c1',
    slug: 'hotel-mirador',
    name: 'Hotel',
    status: 'active',
    timezone: 'Europe/Madrid',
    currency: 'EUR',
    locale: 'es-ES',
    branding: { logo_path: null, favicon_path: null, primary_color: null, secondary_color: null },
    seo: null,
  };

  it('pasa la marca de muestra a la SPA (false si falta)', () => {
    expect(toTenantCompany({ ...row, is_showcase: true }, 'http://sb').isShowcase).toBe(true);
    expect(toTenantCompany(row, 'http://sb').isShowcase).toBe(false);
  });
});

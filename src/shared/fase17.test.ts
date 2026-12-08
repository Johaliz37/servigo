import { describe, expect, it } from 'vitest';
import { EMPTY_PLANS, parsePublicPlans } from './plans';
import { toTenantCompany, type CompanyBySlugRow } from './tenant';

// Fase 17 (D35): demo del panel.

describe('parsePublicPlans: panel_demo', () => {
  it('solo `true` muestra el botón de la landing', () => {
    expect(parsePublicPlans({ panel_demo: true }).panelDemo).toBe(true);
    expect(parsePublicPlans({ panel_demo: 'true' }).panelDemo).toBe(false);
    expect(parsePublicPlans({}).panelDemo).toBe(false);
    expect(EMPTY_PLANS.panelDemo).toBe(false);
  });
});

describe('toTenantCompany: is_panel_demo', () => {
  const row: CompanyBySlugRow = {
    id: 'c8',
    slug: 'aura-estetica',
    name: 'Aura',
    status: 'active',
    timezone: 'Europe/Madrid',
    currency: 'EUR',
    locale: 'es-ES',
    branding: { logo_path: null, favicon_path: null, primary_color: null, secondary_color: null },
    seo: null,
  };

  it('pasa la marca a la SPA (false si falta)', () => {
    expect(toTenantCompany({ ...row, is_panel_demo: true }, 'http://sb').isPanelDemo).toBe(true);
    expect(toTenantCompany(row, 'http://sb').isPanelDemo).toBe(false);
  });
});

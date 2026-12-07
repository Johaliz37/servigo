import { describe, expect, it } from 'vitest';
import {
  annualSavings,
  annualWithFreeMonths,
  currencyForCountry,
  EMPTY_PLANS,
  extraPriceLabel,
  featureCell,
  formatPlanPrice,
  freeMonths,
  parsePublicPlans,
} from './plans';
import { applyDemoLimits, baseSlugFromDemo, demoDaysLeft, demoSlug, isDemoExpired } from './demo';
import { demoRequestSchema, extraFormSchema, leadRequestSchema, planFormSchema } from './platform';

const RAW = {
  currencies: [
    { code: 'EUR', locale: 'es-ES', countries: [], is_default: true, tax_note: 'Sin IVA' },
    { code: 'COP', locale: 'es-CO', countries: ['CO'], is_default: false, tax_note: '' },
    { code: 'bad', locale: 'x' },
  ],
  plans: [
    {
      code: 'pro',
      name: 'Pro',
      tagline: 't',
      site_plan: 'pro',
      is_featured: true,
      cta_label: '',
      prices: { EUR: { monthly: 39, annual: 390, extra_branch: null }, COP: { annual: 1 }, USD: 'x' },
    },
    { code: '', name: 'sin código' },
    'basura',
  ],
  features: [{ label: 'Sedes', values: { pro: '1', basic: 2 } }, { label: '' }],
  extras: [
    { code: 'setup', name: 'Puesta en marcha', price_mode: 'fixed', prices: { EUR: 149, COP: -1 } },
    { code: 'mig', name: 'Migración', price_mode: 'quote', prices: {} },
    { code: 'design', name: 'Diseño', price_mode: 'from', prices: { EUR: 290 } },
  ],
};

describe('parsePublicPlans', () => {
  const plans = parsePublicPlans(RAW);

  it('descarta lo que no tiene la forma esperada', () => {
    expect(plans.currencies.map((c) => c.code)).toEqual(['EUR', 'COP']);
    expect(plans.plans).toHaveLength(1);
    expect(plans.plans[0]?.prices).toEqual({ EUR: { monthly: 39, annual: 390, extraBranch: null } });
    expect(plans.plans[0]?.ctaLabel).toBe('Lo quiero');
    expect(plans.features).toEqual([{ label: 'Sedes', values: { pro: '1' } }]);
    expect(plans.extras[0]?.prices).toEqual({ EUR: 149 });
  });

  it('entradas hostiles dan un catálogo vacío', () => {
    expect(parsePublicPlans(null)).toBe(EMPTY_PLANS);
    expect(parsePublicPlans([])).toBe(EMPTY_PLANS);
    expect(parsePublicPlans({ plans: 'x' }).plans).toEqual([]);
  });
});

describe('moneda y precios', () => {
  const { currencies, extras } = parsePublicPlans(RAW);
  const eur = currencies[0]!;
  const cop = currencies[1]!;

  it('elige la moneda por país o la de por defecto', () => {
    expect(currencyForCountry(currencies, 'co')?.code).toBe('COP');
    expect(currencyForCountry(currencies, 'ES')?.code).toBe('EUR');
    expect(currencyForCountry(currencies, null)?.code).toBe('EUR');
    expect(currencyForCountry([cop], 'MX')?.code).toBe('COP');
    expect(currencyForCountry([], 'CO')).toBeNull();
  });

  it('formatea sin decimales los importes enteros', () => {
    expect(formatPlanPrice(19, eur)).toMatch(/^19\s€$/);
    expect(formatPlanPrice(79000, cop)).toMatch(/79\.000/);
    expect(formatPlanPrice(19.5, eur)).toMatch(/19,50/);
  });

  it('calcula el ahorro anual', () => {
    expect(annualSavings({ monthly: 39, annual: 390, extraBranch: null })).toBe(78);
    expect(freeMonths({ monthly: 39, annual: 390, extraBranch: null })).toBe(2);
    expect(annualSavings({ monthly: 39, annual: null, extraBranch: null })).toBe(0);
    expect(freeMonths({ monthly: 0, annual: 0, extraBranch: null })).toBe(0);
    expect(annualWithFreeMonths(19)).toBe(190);
  });

  it('etiqueta el precio de los extras según su modo', () => {
    expect(extraPriceLabel(extras[0]!, eur)).toMatch(/^149\s€$/);
    expect(extraPriceLabel(extras[0]!, cop)).toBe('Presupuesto');
    expect(extraPriceLabel(extras[1]!, eur)).toBe('Presupuesto');
    expect(extraPriceLabel(extras[2]!, eur)).toMatch(/^Desde 290\s€$/);
  });

  it('interpreta las celdas de la comparativa', () => {
    expect(featureCell('✓')).toEqual({ kind: 'yes' });
    expect(featureCell('Sí')).toEqual({ kind: 'yes' });
    expect(featureCell('—')).toEqual({ kind: 'no' });
    expect(featureCell(undefined)).toEqual({ kind: 'no' });
    expect(featureCell(' Hasta 5 ')).toEqual({ kind: 'text', text: 'Hasta 5' });
  });
});

describe('demo', () => {
  it('slug con y sin -demo', () => {
    expect(demoSlug('miempresa')).toBe('miempresa-demo');
    expect(baseSlugFromDemo('miempresa-demo')).toBe('miempresa');
    expect(baseSlugFromDemo('miempresa')).toBe('miempresa');
  });

  it('quita los cupos de días llenos y posteriores al vencimiento', () => {
    const days = [
      { date: '2026-12-08', slots: [{ start: '2026-12-08T14:00:00.000Z', end: '', remaining: 1, capacity: 1 }] },
      { date: '2026-12-09', slots: [{ start: '2026-12-09T14:00:00.000Z', end: '', remaining: 1, capacity: 1 }] },
      {
        date: '2026-12-10',
        slots: [
          { start: '2026-12-10T14:00:00.000Z', end: '', remaining: 1, capacity: 1 },
          { start: '2026-12-10T20:00:00.000Z', end: '', remaining: 1, capacity: 1 },
        ],
      },
    ];
    const out = applyDemoLimits(days, {
      expires_at: '2026-12-10T15:00:00.000Z',
      max_daily: 3,
      full_days: ['2026-12-09'],
    });
    expect(out.map((d) => d.slots.length)).toEqual([1, 0, 1]);
    expect(applyDemoLimits(days, null)).toBe(days);
  });

  it('días restantes y vencimiento', () => {
    const now = new Date('2026-12-07T12:00:00Z');
    expect(demoDaysLeft('2026-12-14T12:00:00Z', now)).toBe(7);
    expect(demoDaysLeft('2026-12-07T13:00:00Z', now)).toBe(1);
    expect(demoDaysLeft('2026-12-06T12:00:00Z', now)).toBe(0);
    expect(isDemoExpired('2026-12-06T12:00:00Z', now)).toBe(true);
    expect(isDemoExpired(null, now)).toBe(false);
  });
});

describe('esquemas de la plataforma', () => {
  const demo = {
    business_name: 'Mi Empresa',
    slug: 'mi-empresa',
    contact_name: 'Ana',
    email: 'ANA@x.co ',
    phone: '',
    country: 'co',
    privacy_consent: true,
    turnstile: 't',
  };

  it('valida la solicitud de demo', () => {
    const ok = demoRequestSchema.parse(demo);
    expect(ok).toMatchObject({ email: 'ana@x.co', phone: undefined, country: 'CO' });
    expect(demoRequestSchema.safeParse({ ...demo, slug: 'a'.repeat(28) }).success).toBe(false);
    expect(demoRequestSchema.safeParse({ ...demo, privacy_consent: false }).success).toBe(false);
  });

  it('valida la solicitud de empresa', () => {
    const ok = leadRequestSchema.parse({
      ...demo,
      phone: '+34600111222',
      desired_slug: '',
      branches_count: '2',
      extras: ['setup'],
    });
    expect(ok).toMatchObject({ billing: 'monthly', branches_count: 2, desired_slug: undefined });
    expect(leadRequestSchema.safeParse({ ...demo }).success).toBe(false);
  });

  it('valida los editores del catálogo', () => {
    const plan = planFormSchema.parse({
      code: 'Pro',
      name: 'Pro',
      tagline: '',
      site_plan: 'pro',
      is_featured: true,
      is_active: true,
      cta_label: 'Lo quiero',
      prices: { EUR: { monthly: '39', annual: '', extra_branch: null } },
    });
    expect(plan.code).toBe('pro');
    expect(plan.prices.EUR).toEqual({ monthly: 39, annual: null, extra_branch: null });
    const extra = extraFormSchema.safeParse({
      code: 'setup',
      name: 'X',
      description: '',
      price_mode: 'fixed',
      prices: { EUR: '-1' },
      note: '',
      is_active: true,
    });
    expect(extra.success).toBe(false);
  });
});

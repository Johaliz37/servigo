/**
 * Catálogo comercial de la landing (fase 15, D33): forma de `get_public_plans`, lectura
 * tolerante, moneda por país y formato de precios. Sin zod: lo carga la landing.
 * Los datos viven en la BD (tablas `platform_*`) y se editan en /console/planes.
 */
import { EMPTY_PLATFORM_LEGAL, parsePlatformLegal, type PlatformLegal } from './legal';
import { currencyDigits } from './pricing';
import { SLUG_REGEX } from './tenant';

export type SitePlanCode = 'basic' | 'pro';
export type ExtraPriceMode = 'fixed' | 'from' | 'quote';
export type Billing = 'monthly' | 'annual';

export interface PlanCurrency {
  code: string;
  locale: string;
  countries: string[];
  isDefault: boolean;
  taxNote: string;
}

export interface PlanPrice {
  monthly: number;
  annual: number | null;
  extraBranch: number | null;
}

export interface PublicPlan {
  code: string;
  name: string;
  tagline: string;
  sitePlan: SitePlanCode;
  isFeatured: boolean;
  ctaLabel: string;
  prices: Record<string, PlanPrice>;
}

export interface PlanFeature {
  label: string;
  values: Record<string, string>;
}

export interface PublicExtra {
  code: string;
  name: string;
  description: string;
  priceMode: ExtraPriceMode;
  prices: Record<string, number>;
  note: string;
}

/** Sitio de muestra que la landing enseña (fase 16, D34). */
export interface PublicShowcase {
  slug: string;
  name: string;
  niche: string;
  description: string;
  /** Ruta de Storage de la foto de la tarjeta (`null` si no tiene). */
  coverPath: string | null;
  currency: string;
  city: string;
}

export interface PublicPlans {
  currencies: PlanCurrency[];
  plans: PublicPlan[];
  features: PlanFeature[];
  extras: PublicExtra[];
  showcases: PublicShowcase[];
  /** Hay demo del panel (fase 17, D35): la landing muestra «Ver el panel por dentro». */
  panelDemo: boolean;
  /** Titular de la plataforma para la privacidad y el aviso legal de la landing (D36). */
  legal: PlatformLegal;
}

export const EMPTY_PLANS: PublicPlans = {
  currencies: [],
  plans: [],
  features: [],
  extras: [],
  showcases: [],
  panelDemo: false,
  legal: EMPTY_PLATFORM_LEGAL,
};

type Raw = Record<string, unknown>;

const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function parsePrices(raw: unknown): Record<string, PlanPrice> {
  const out: Record<string, PlanPrice> = {};
  if (!isObj(raw)) return out;
  for (const [code, value] of Object.entries(raw)) {
    if (!isObj(value)) continue;
    const monthly = num(value.monthly);
    if (monthly === null) continue;
    out[code] = { monthly, annual: num(value.annual), extraBranch: num(value.extra_branch) };
  }
  return out;
}

function parseAmounts(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObj(raw)) return out;
  for (const [code, value] of Object.entries(raw)) {
    const n = num(value);
    if (n !== null) out[code] = n;
  }
  return out;
}

function parseValues(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!isObj(raw)) return out;
  for (const [code, value] of Object.entries(raw)) if (typeof value === 'string') out[code] = value;
  return out;
}

/** Lectura tolerante de `get_public_plans`: lo que no tenga la forma esperada se descarta. */
export function parsePublicPlans(raw: unknown): PublicPlans {
  if (!isObj(raw)) return EMPTY_PLANS;
  return {
    currencies: list(raw.currencies)
      .filter(isObj)
      .filter((c) => /^[A-Z]{3}$/.test(str(c.code)))
      .map((c) => ({
        code: str(c.code),
        locale: str(c.locale, 'es'),
        countries: list(c.countries).filter((x): x is string => typeof x === 'string'),
        isDefault: c.is_default === true,
        taxNote: str(c.tax_note),
      })),
    plans: list(raw.plans)
      .filter(isObj)
      .filter((p) => str(p.code) && str(p.name))
      .map((p) => ({
        code: str(p.code),
        name: str(p.name),
        tagline: str(p.tagline),
        sitePlan: p.site_plan === 'pro' ? 'pro' : 'basic',
        isFeatured: p.is_featured === true,
        ctaLabel: str(p.cta_label, 'Lo quiero') || 'Lo quiero',
        prices: parsePrices(p.prices),
      })),
    features: list(raw.features)
      .filter(isObj)
      .filter((f) => str(f.label))
      .map((f) => ({ label: str(f.label), values: parseValues(f.values) })),
    extras: list(raw.extras)
      .filter(isObj)
      .filter((e) => str(e.code) && str(e.name))
      .map((e) => ({
        code: str(e.code),
        name: str(e.name),
        description: str(e.description),
        priceMode: e.price_mode === 'from' || e.price_mode === 'quote' ? e.price_mode : 'fixed',
        prices: parseAmounts(e.prices),
        note: str(e.note),
      })),
    // Un slug que no cumple el patrón no llega a un enlace de la landing.
    showcases: list(raw.showcases)
      .filter(isObj)
      .filter((s) => SLUG_REGEX.test(str(s.slug)) && str(s.name) && str(s.niche))
      .map((s) => ({
        slug: str(s.slug),
        name: str(s.name),
        niche: str(s.niche),
        description: str(s.description),
        coverPath: str(s.cover_path) || null,
        currency: str(s.currency),
        city: str(s.city),
      })),
    panelDemo: raw.panel_demo === true,
    legal: parsePlatformLegal(raw.legal),
  };
}

/** Moneda para el país de la visita (ISO 3166-1 alfa-2): la que lo lista, o la de por defecto. */
export function currencyForCountry(currencies: readonly PlanCurrency[], country: string | null | undefined) {
  const cc = (country ?? '').toUpperCase();
  return (
    (cc ? currencies.find((c) => c.countries.includes(cc)) : undefined) ??
    currencies.find((c) => c.isDefault) ??
    currencies[0] ??
    null
  );
}

/** Ahorro del pago anual frente a 12 mensualidades (0 si no hay anual o no ahorra). */
export function annualSavings(price: PlanPrice): number {
  if (price.annual === null) return 0;
  return Math.max(0, price.monthly * 12 - price.annual);
}

/** Meses gratis que equivale el pago anual (redondeado), p. ej. 2. */
export function freeMonths(price: PlanPrice): number {
  return price.monthly > 0 ? Math.round(annualSavings(price) / price.monthly) : 0;
}

/** Anual con N meses gratis (ayuda del editor de la consola). */
export function annualWithFreeMonths(monthly: number, free = 2): number {
  return Math.max(0, monthly * (12 - free));
}

/** `19 €`, `$ 79.000`: sin decimales si la moneda no los usa o el importe es entero. */
export function formatPlanPrice(amount: number, currency: Pick<PlanCurrency, 'code' | 'locale'>): string {
  const digits = Number.isInteger(amount) ? 0 : currencyDigits(currency.code);
  return new Intl.NumberFormat(currency.locale || 'es', {
    style: 'currency',
    currency: currency.code,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

/** Texto del precio de un extra según su modo: «149 €», «Desde 290 €» o «Presupuesto». */
export function extraPriceLabel(extra: PublicExtra, currency: Pick<PlanCurrency, 'code' | 'locale'>): string {
  const amount = extra.prices[currency.code];
  if (extra.priceMode === 'quote' || amount === undefined) return 'Presupuesto';
  const price = formatPlanPrice(amount, currency);
  return extra.priceMode === 'from' ? `Desde ${price}` : price;
}

/** Valor de una celda de la comparativa: ✓, — o texto libre. */
export type FeatureCell = { kind: 'yes' } | { kind: 'no' } | { kind: 'text'; text: string };

export function featureCell(value: string | undefined): FeatureCell {
  const v = (value ?? '').trim();
  if (v === '✓' || v === '✔' || v.toLowerCase() === 'si' || v.toLowerCase() === 'sí') return { kind: 'yes' };
  if (v === '' || v === '—' || v === '-' || v.toLowerCase() === 'no') return { kind: 'no' };
  return { kind: 'text', text: v };
}

/** Lo que el Worker incrusta en la landing (`window.__PLATFORM__`). */
export interface PlatformBoot {
  /** País de la visita (`request.cf.country`), o `null` si no se conoce. */
  country: string | null;
  /** Catálogo comercial; `null` si no se pudo leer (la landing oculta los planes). */
  plans: PublicPlans | null;
}

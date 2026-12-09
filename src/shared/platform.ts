/**
 * Esquemas Zod de la plataforma (fase 15): formularios de la landing (validados también en el
 * Worker) y editores del catálogo comercial en la consola.
 */
import { z } from 'zod';
import { phoneSchema } from './booking';
import { DEMO_BASE_MAX } from './demo';
import { emailSchema, slugSchema } from './schemas';

const text = (max: number, error = 'Campo obligatorio') => z.string().trim().min(1, { error }).max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || undefined);

const consent = z.literal(true, { error: 'Debes aceptar la política de privacidad' });
const country = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/)
  .optional()
  .or(z.literal('').transform(() => undefined));

// ---------------------------------------------------------------------------
// Landing
// ---------------------------------------------------------------------------

export const demoRequestSchema = z.object({
  business_name: text(120, 'Escribe el nombre del negocio'),
  slug: slugSchema.max(DEMO_BASE_MAX, { error: `Máximo ${DEMO_BASE_MAX} caracteres` }),
  contact_name: text(120, 'Escribe tu nombre'),
  email: emailSchema,
  phone: phoneSchema.optional().or(z.literal('').transform(() => undefined)),
  sector: optionalText(80),
  country,
  privacy_consent: consent,
  turnstile: z.string().min(1, { error: 'Completa la verificación' }),
});
export type DemoRequest = z.input<typeof demoRequestSchema>;

export const leadRequestSchema = z.object({
  business_name: text(120, 'Escribe el nombre del negocio'),
  desired_slug: slugSchema.optional().or(z.literal('').transform(() => undefined)),
  contact_name: text(120, 'Escribe tu nombre'),
  email: emailSchema,
  phone: phoneSchema,
  country,
  city: optionalText(80),
  sector: optionalText(80),
  plan_code: z.string().trim().max(32).optional(),
  billing: z.enum(['monthly', 'annual']).default('monthly'),
  extras: z.array(z.string().max(32)).max(20).default([]),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .optional(),
  branches_count: z.coerce.number().int().min(1).max(500).optional(),
  message: optionalText(2000),
  demo_slug: optionalText(32),
  privacy_consent: consent,
  turnstile: z.string().min(1, { error: 'Completa la verificación' }),
});
export type LeadRequest = z.input<typeof leadRequestSchema>;

/** `GET /api/platform/slug`: disponibilidad del slug base y de su demo. */
export type PlatformSlugState = 'invalid' | 'taken' | 'available';
export interface PlatformSlugCheck {
  base: PlatformSlugState;
  demo: PlatformSlugState;
}

export interface DemoCreated {
  slug: string;
  url: string;
  expiresAt: string;
  email: string;
  emailSent: 'invite' | 'magic_link' | 'none';
}

// ---------------------------------------------------------------------------
// Consola
// ---------------------------------------------------------------------------

export const extendDemoSchema = z.object({ days: z.coerce.number().int().min(1).max(90) });
export const formalizeDemoSchema = z.object({
  plan: z.string().trim().min(1, { error: 'Elige un plan' }),
  slug: slugSchema.optional(),
});

export const LEAD_STATUSES = ['new', 'contacted', 'converted', 'discarded'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'Nueva',
  contacted: 'Contactada',
  converted: 'Convertida',
  discarded: 'Descartada',
};

const code = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]{0,31}$/, { error: 'Minúsculas, números, - o _ (máx. 32)' });
const money = z.coerce.number({ error: 'Número' }).min(0, { error: 'No puede ser negativo' });
const optionalMoney = z.preprocess((v) => (v === '' || v === null || v === undefined ? null : v), money.nullable());

export const planPriceSchema = z.object({
  monthly: money,
  annual: optionalMoney,
  extra_branch: optionalMoney,
});

export const planFormSchema = z.object({
  code,
  name: text(60, 'Escribe el nombre'),
  tagline: z.string().trim().max(200),
  site_plan: z.enum(['basic', 'pro']),
  is_featured: z.boolean(),
  is_active: z.boolean(),
  cta_label: text(40),
  prices: z.record(z.string().regex(/^[A-Z]{3}$/), planPriceSchema),
});
export type PlanForm = z.input<typeof planFormSchema>;

export const featureFormSchema = z.object({
  label: text(120, 'Escribe el rasgo'),
  is_active: z.boolean(),
  values: z.record(z.string(), z.string().trim().max(80)),
});
export type FeatureForm = z.input<typeof featureFormSchema>;

export const extraFormSchema = z.object({
  code,
  name: text(80, 'Escribe el nombre'),
  description: z.string().trim().max(400),
  price_mode: z.enum(['fixed', 'from', 'quote']),
  prices: z.record(z.string().regex(/^[A-Z]{3}$/), optionalMoney),
  note: z.string().trim().max(160),
  is_active: z.boolean(),
});
export type ExtraForm = z.input<typeof extraFormSchema>;

export const currencyFormSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, { error: 'Código ISO 4217 (p. ej. COP)' }),
  locale: z
    .string()
    .trim()
    .regex(/^[a-z]{2}(-[A-Z]{2})?$/, { error: 'Formato es-CO' }),
  countries: z.array(z.string().regex(/^[A-Z]{2}$/)),
  tax_note: z.string().trim().max(160),
  is_default: z.boolean(),
  is_active: z.boolean(),
});
export type CurrencyForm = z.input<typeof currencyFormSchema>;

/** Titular de la plataforma (D36): datos del aviso legal y de la privacidad de la landing. */
export const platformLegalFormSchema = z.object({
  legal_name: z.string().trim().max(160),
  tax_id: z.string().trim().max(40),
  country: z.enum(['CO', 'ES']),
  address: z.string().trim().max(240),
  email: z
    .string()
    .trim()
    .pipe(z.union([z.literal(''), emailSchema])),
  phone: z.string().trim().max(40),
  registry: z.string().trim().max(300),
  eu_representative: z.string().trim().max(300),
});
export type PlatformLegalForm = z.input<typeof platformLegalFormSchema>;

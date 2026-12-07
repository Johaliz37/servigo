/**
 * Demos de la landing (fase 15, D33). La regla vive en la BD (`create_demo` y el trigger
 * `bookings_demo_limits`); esto la refleja en el motor de cupos y en la UI.
 */
import type { DaySlots } from './availability';

export const DEMO_DAYS = 7;
export const DEMO_MAX_DAILY = 3;
export const DEMO_SUFFIX = '-demo';
/** 32 (máximo del slug) − 5 (`-demo`). */
export const DEMO_BASE_MAX = 27;

export const demoSlug = (base: string) => `${base}${DEMO_SUFFIX}`;

/** Slug base de un demo (`miempresa-demo` → `miempresa`); el mismo si no termina en `-demo`. */
export const baseSlugFromDemo = (slug: string) =>
  slug.endsWith(DEMO_SUFFIX) ? slug.slice(0, -DEMO_SUFFIX.length) : slug;

/** Lo que devuelve `demo_limits` / `admin_demo_limits` (null si la empresa no es demo). */
export interface DemoLimits {
  expires_at: string;
  max_daily: number;
  /** Días locales de la sede (YYYY-MM-DD) que ya tienen el máximo de reservas. */
  full_days: string[];
}

/**
 * Quita los cupos que el demo no admite: los que empiezan en o después del vencimiento y los
 * de días llenos. Los días se conservan (vacíos) para que el calendario no cambie de forma.
 */
export function applyDemoLimits(days: DaySlots[], limits: DemoLimits | null | undefined): DaySlots[] {
  if (!limits) return days;
  const expires = Date.parse(limits.expires_at);
  const full = new Set(limits.full_days);
  return days.map((day) => ({
    ...day,
    slots: full.has(day.date) ? [] : day.slots.filter((s) => Date.parse(s.start) < expires),
  }));
}

/** Días completos que le quedan al demo (0 si ya venció). */
export function demoDaysLeft(expiresAt: string, now: Date = new Date()): number {
  const ms = Date.parse(expiresAt) - now.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000);
}

export const isDemoExpired = (expiresAt: string | null | undefined, now: Date = new Date()) =>
  !!expiresAt && Date.parse(expiresAt) <= now.getTime();

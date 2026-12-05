/**
 * Paleta del sitio (espec. §6): de c1, c2, c3 y los neutros salen las variables `--w-*` que usa
 * el CSS fijo del sitio. Los colores ya vienen validados (`#rrggbb`) por `parseSiteConfig`.
 */
import { contrastRatio, parseHex, relativeLuminance } from '../color';
import { fontStack } from './fonts';
import type { SiteBrandColors, SiteConfig } from './types';

const HEX6 = /^#[0-9a-f]{6}$/i;

/** `#rrggbb` en minúsculas, o `null`. Acepta `#rgb`. */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (HEX6.test(v)) return v.toLowerCase();
  const m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v);
  return m ? `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}`.toLowerCase() : null;
}

const toHex = (rgb: number[]) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** Mezcla lineal en sRGB: `t = 0` → `a`, `t = 1` → `b`. */
export function mix(a: string, b: string, t: number): string {
  const x = parseHex(a) ?? [0, 0, 0];
  const y = parseHex(b) ?? [0, 0, 0];
  return toHex(x.map((v, i) => v + (y[i]! - v) * t));
}

export function luminance(hex: string): number {
  return relativeLuminance(hex) ?? 0;
}

const DARK_TEXT = '#1c1b19';

/**
 * Texto encima de un color de marca: blanco o casi negro, el de mayor contraste. La espec. (§6)
 * usa un umbral fijo (luminancia > 0,42 → oscuro), pero con colores medios como el naranja de
 * Nocturno o el turquesa de Marea dejaba texto blanco a ~2,6:1; así se cumple la §10 (contraste
 * automático) y WCAG AA siempre que el color lo permita.
 */
export function onColor(hex: string): string {
  return (contrastRatio(hex, '#ffffff') ?? 0) >= (contrastRatio(hex, DARK_TEXT) ?? 0) ? '#ffffff' : DARK_TEXT;
}

export interface ColorScale {
  base: string;
  dark: string;
  light: string;
  soft: string;
  softDark: string;
}

export function colorScale(base: string, background: string): ColorScale {
  return {
    base,
    dark: mix(base, '#000000', 0.4),
    light: mix(base, '#ffffff', 0.35),
    soft: mix(base, '#ffffff', 0.92),
    softDark: mix(base, background, 0.8),
  };
}

/** Fondo del pie: derivado del secundario. */
export function footerColor(secondary: string, mode: SiteConfig['colors']['mode']): string {
  if (mode === 'dark') return mix(secondary, '#000000', 0.5);
  return luminance(secondary) < 0.2 ? secondary : mix(secondary, '#000000', 0.55);
}

/**
 * Variables CSS del contenedor `.site` (espec. §6). Lo usan el sitio público, la vista previa
 * del editor y el esqueleto del Worker, así que el sitio publicado es idéntico a la vista previa.
 */
export function siteVars(config: SiteConfig, brand: SiteBrandColors): Record<string, string> {
  const c = config.colors;
  const t = config.typography;
  const dark = c.mode === 'dark';
  const vars: Record<string, string> = {
    '--w-fondo': c.background,
    '--w-fondo-2': c.background2,
    '--w-fondo-tarjeta': c.card,
    '--w-texto': c.text,
    '--w-tenue': c.muted,
    '--w-linea': c.line,
    '--w-radio': `${t.radiusCard}px`,
    '--w-radio-btn': `${t.radiusButton}px`,
    '--w-radio-foto': `${t.radiusPhoto}px`,
    '--w-fuente': fontStack(t.body),
    '--w-fuente-titulo': fontStack(t.heading),
    '--w-peso-titulo': String(t.headingWeight),
    '--w-tracking-titulo': `${t.headingTracking}em`,
  };
  const bases = { c1: brand.primary, c2: brand.secondary, c3: c.accent };
  for (const [key, base] of Object.entries(bases)) {
    const s = colorScale(base, c.background);
    vars[`--w-${key}`] = s.base;
    vars[`--w-sobre-${key}`] = onColor(s.base);
    vars[`--w-${key}-oscura`] = s.dark;
    vars[`--w-${key}-clara`] = s.light;
    vars[`--w-${key}-suave`] = s.soft;
    vars[`--w-${key}-suave-oscura`] = s.softDark;
  }
  vars['--w-c1-texto'] = dark ? vars['--w-c1-clara']! : vars['--w-c1-oscura']!;
  vars['--w-c1-fondo'] = dark ? vars['--w-c1-suave-oscura']! : vars['--w-c1-suave']!;
  const footer = footerColor(brand.secondary, c.mode);
  vars['--w-pie'] = footer;
  vars['--w-sobre-pie'] = onColor(footer);
  return vars;
}

/** Las mismas variables como atributo `style` (esqueleto del Worker). */
export function siteVarsStyle(vars: Record<string, string>): string {
  // Los valores salen de colores validados y listas cerradas; aun así, nada que cierre el atributo.
  return Object.entries(vars)
    .map(([k, v]) => `${k}:${v.replace(/[";<>]/g, '')}`)
    .join(';');
}

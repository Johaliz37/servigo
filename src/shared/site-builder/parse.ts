/**
 * Lectura tolerante de `companies.site_config` (o de un JSON importado): lo desconocido o
 * inválido toma el valor por defecto, nunca falla. Garantiza lo que el renderizador da por hecho:
 * colores `#rrggbb`, números acotados, listas cerradas, cada tipo de sección una sola vez y
 * todas presentes (las que faltan, al final y apagadas), e imágenes solo de la propia empresa.
 */
import { normalizeHex } from './colors';
import { defaultSiteConfig, emptySection } from './defaults';
import {
  COLOR_MODES,
  FONT_IDS,
  FOOTER_STYLES,
  HEADER_STYLES,
  HERO_ALIGNS,
  SECTION_TYPES,
  SITE_PLANS,
  THEME_IDS,
  type SectionType,
  type SiteConfig,
  type SitePlan,
  type SiteSection,
} from './types';

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback;
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
const num = (v: unknown, min: number, max: number, fallback: number, digits = 0) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  const f = 10 ** digits;
  return Math.round(Math.min(max, Math.max(min, n)) * f) / f;
};
// Sin caracteres de control salvo saltos de línea (el texto se escapa al pintarlo; esto es higiene).
const text = (v: unknown, max: number, fallback = '') =>
  typeof v === 'string'
    ? v
        .replace(/\r\n?/g, '\n')
        .replace(/\p{Cc}/gu, (ch) => (ch === '\n' ? ch : ''))
        .slice(0, max)
    : fallback;

export const TEXT_LIMITS = { menu: 30, title: 140, subtitle: 300, button: 40, body: 5000, tagline: 40 } as const;
export const MAX_GALLERY = 9;

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const SITE_IMAGE = new RegExp(`^(${UUID})/site/${UUID}-[0-9a-f]{12}\\.webp$`);

/** Ruta de una imagen del constructor (`{company}/site/{uuid}-{hash}.webp`) de esa empresa. */
export function isSiteImagePath(path: unknown, companyId?: string): path is string {
  if (typeof path !== 'string') return false;
  const m = SITE_IMAGE.exec(path);
  return !!m && (companyId === undefined || m[1] === companyId);
}

export function parseSitePlan(v: unknown): SitePlan {
  return pick(SITE_PLANS, v, 'basic');
}

function parseSection(raw: Obj, base: SiteSection, companyId?: string): SiteSection {
  const image = isSiteImagePath(raw.image, companyId) ? raw.image : null;
  const images = Array.isArray(raw.images)
    ? raw.images.filter((p): p is string => isSiteImagePath(p, companyId)).slice(0, MAX_GALLERY)
    : [];
  return {
    type: base.type,
    enabled: bool(raw.enabled, base.enabled),
    // La portada nunca va en el menú.
    menu: base.type === 'hero' ? '' : text(raw.menu, TEXT_LIMITS.menu, base.menu).trim(),
    title: text(raw.title, TEXT_LIMITS.title, base.title),
    subtitle: text(raw.subtitle, TEXT_LIMITS.subtitle, base.subtitle),
    button: text(raw.button, TEXT_LIMITS.button, base.button),
    body: text(raw.body, TEXT_LIMITS.body, base.body),
    image,
    images,
  };
}

export interface ParseOptions {
  /** Solo se aceptan imágenes de esta empresa. */
  companyId?: string;
  /** Para los textos de las secciones que falten (nombre de la empresa en la portada). */
  name?: string;
}

export function parseSiteConfig(raw: unknown, opts: ParseOptions = {}): SiteConfig {
  const d = defaultSiteConfig({ name: opts.name ?? '' });
  const r = obj(raw);
  const c = obj(r.colors);
  const t = obj(r.typography);
  const h = obj(r.header);
  const f = obj(r.footer);
  const color = (key: keyof typeof d.colors) => normalizeHex(c[key]) ?? (d.colors[key] as string);

  const defaults = new Map(d.sections.map((s) => [s.type, s]));
  const seen = new Set<SectionType>();
  const sections: SiteSection[] = [];
  for (const item of Array.isArray(r.sections) ? r.sections : []) {
    const s = obj(item);
    const type = s.type;
    if (typeof type !== 'string' || !(SECTION_TYPES as readonly string[]).includes(type)) continue;
    if (seen.has(type as SectionType)) continue;
    seen.add(type as SectionType);
    sections.push(parseSection(s, defaults.get(type as SectionType)!, opts.companyId));
  }
  // Una configuración sin secciones (o de otra forma) parte de las de por defecto.
  if (sections.length === 0) sections.push(...d.sections);
  else
    for (const type of SECTION_TYPES)
      if (!seen.has(type)) sections.push({ ...emptySection(type), ...defaults.get(type), enabled: false });

  const isTheme = r.theme === null ? null : pick(THEME_IDS, r.theme, d.theme!);
  return {
    version: 1,
    theme: isTheme,
    colors: {
      mode: pick(COLOR_MODES, c.mode, d.colors.mode),
      accent: color('accent'),
      background: color('background'),
      background2: color('background2'),
      card: color('card'),
      text: color('text'),
      muted: color('muted'),
      line: color('line'),
    },
    typography: {
      heading: pick(FONT_IDS, t.heading, d.typography.heading),
      body: pick(FONT_IDS, t.body, d.typography.body),
      headingWeight: Math.round(num(t.headingWeight, 300, 900, d.typography.headingWeight) / 100) * 100,
      headingTracking: num(t.headingTracking, -0.05, 0.2, d.typography.headingTracking, 2),
      uppercaseH2: bool(t.uppercaseH2, d.typography.uppercaseH2),
      radiusCard: num(t.radiusCard, 0, 40, d.typography.radiusCard),
      radiusButton: t.radiusButton === 999 ? 999 : num(t.radiusButton, 0, 40, d.typography.radiusButton),
      radiusPhoto: num(t.radiusPhoto, 0, 40, d.typography.radiusPhoto),
    },
    header: {
      style: pick(HEADER_STYLES, h.style, d.header.style),
      showCta: bool(h.showCta, d.header.showCta),
      ctaLabel: text(h.ctaLabel, TEXT_LIMITS.button, d.header.ctaLabel),
      heroAlign: pick(HERO_ALIGNS, h.heroAlign, d.header.heroAlign),
      tagline: text(h.tagline, TEXT_LIMITS.tagline, d.header.tagline),
      showNameWithLogo: bool(h.showNameWithLogo, d.header.showNameWithLogo),
    },
    footer: {
      style: pick(FOOTER_STYLES, f.style, d.footer.style),
      showLegal: bool(f.showLegal, d.footer.showLegal),
    },
    sections,
  };
}

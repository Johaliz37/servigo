/**
 * Plantillas del sitio público (fase 14, D32). TS puro: lo usan el Worker (esqueleto y
 * `data-template`), el sitio público y el panel.
 *
 * Una plantilla cambia tipografía, forma (radios, botones), fondo y la disposición del
 * encabezado; los colores salen siempre de la marca de la empresa (primario y secundario) y
 * las imágenes de su logo, ícono y fotos. El CSS de cada plantilla vive en `index.css`
 * (`.public-site[data-template=…]`) y las clases del encabezado aquí, para que el esqueleto
 * del Worker y React pinten lo mismo. Sin zod: lo carga la ruta pública (D27); el esquema
 * del formulario está en `content.ts`.
 */

export const SITE_TEMPLATES = ['classic', 'bold', 'elegant', 'fresh'] as const;
export type SiteTemplate = (typeof SITE_TEMPLATES)[number];
export const DEFAULT_SITE_TEMPLATE: SiteTemplate = 'classic';

export function isSiteTemplate(value: unknown): value is SiteTemplate {
  return typeof value === 'string' && (SITE_TEMPLATES as readonly string[]).includes(value);
}

/** `companies.site_theme` (jsonb). Claves desconocidas o inválidas → valores por defecto. */
export interface SiteTheme {
  template: SiteTemplate;
  /** Diseño de la portada del inicio (con varias sedes). */
  hero: HeroStyle;
}

export function parseSiteTheme(raw: unknown): SiteTheme {
  const r = (raw && typeof raw === 'object' ? raw : {}) as { template?: unknown; hero?: unknown };
  return {
    template: isSiteTemplate(r.template) ? r.template : DEFAULT_SITE_TEMPLATE,
    hero: parseHeroStyle(r.hero),
  };
}

// ---------------------------------------------------------------------------
// Diseño de la portada (fase 14 §6): imagen, velo y texto, elegidos por la empresa
// ---------------------------------------------------------------------------

export const HERO_IMAGE_EFFECTS = ['sharp', 'zoom', 'blur'] as const;
export const HERO_OVERLAYS = ['none', 'dark', 'white', 'brand', 'custom'] as const;
export const HERO_OVERLAY_MODES = ['solid', 'fade'] as const;
export const HERO_TEXT_STYLES = ['plain', 'card', 'glass'] as const;
export const HERO_ALIGNS = ['auto', 'left', 'center', 'right'] as const;
export const HERO_POSITIONS = ['auto', 'top', 'center', 'bottom'] as const;
export const HERO_LAYOUTS = ['auto', 'background', 'split'] as const;

/**
 * Diseño de una portada. Vive plano en `branches.header` (junto a título, subtítulo e imagen)
 * y en `companies.site_theme.hero` (portada del inicio). `auto` = lo que trae la plantilla.
 */
export interface HeroStyle {
  /** `background`: foto de fondo con el texto encima; `split`: foto a un lado. */
  layout: (typeof HERO_LAYOUTS)[number];
  image_effect: (typeof HERO_IMAGE_EFFECTS)[number];
  overlay: (typeof HERO_OVERLAYS)[number];
  /** Solo con `overlay: 'custom'`. */
  overlay_color: string | null;
  /** 0–0.9. Con texto directo se sube hasta el mínimo legible (`minVeilOpacity`). */
  overlay_opacity: number;
  /** `fade`: el velo se desvanece desde el lado del texto y el resto de la foto queda nítido. */
  overlay_mode: (typeof HERO_OVERLAY_MODES)[number];
  text_style: (typeof HERO_TEXT_STYLES)[number];
  text_align: (typeof HERO_ALIGNS)[number];
  text_position: (typeof HERO_POSITIONS)[number];
  /** `null` = lo de siempre (logo en el inicio, sin logo en la sede). */
  show_logo: boolean | null;
}

export const DEFAULT_HERO_STYLE: HeroStyle = {
  layout: 'auto',
  image_effect: 'sharp',
  overlay: 'dark',
  overlay_color: null,
  overlay_opacity: 0.4,
  overlay_mode: 'solid',
  text_style: 'plain',
  text_align: 'auto',
  text_position: 'auto',
  show_logo: null,
};

const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback;

/** Lee un diseño guardado (jsonb). Lo desconocido o inválido toma el valor por defecto. */
export function parseHeroStyle(raw: unknown): HeroStyle {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_HERO_STYLE;
  const opacity = Number(r.overlay_opacity);
  return {
    layout: pick(HERO_LAYOUTS, r.layout, d.layout),
    image_effect: pick(HERO_IMAGE_EFFECTS, r.image_effect, d.image_effect),
    overlay: pick(HERO_OVERLAYS, r.overlay, d.overlay),
    overlay_color:
      typeof r.overlay_color === 'string' && /^#[0-9a-f]{6}$/i.test(r.overlay_color) ? r.overlay_color : null,
    overlay_opacity: Number.isFinite(opacity) ? Math.min(0.9, Math.max(0, opacity)) : d.overlay_opacity,
    overlay_mode: pick(HERO_OVERLAY_MODES, r.overlay_mode, d.overlay_mode),
    text_style: pick(HERO_TEXT_STYLES, r.text_style, d.text_style),
    text_align: pick(HERO_ALIGNS, r.text_align, d.text_align),
    text_position: pick(HERO_POSITIONS, r.text_position, d.text_position),
    show_logo: typeof r.show_logo === 'boolean' ? r.show_logo : null,
  };
}

export interface ResolvedHero {
  section: string;
  /** Contenedor: tamaño, alineación y posición del bloque de texto. */
  inner: string;
  /** Bloque de texto (con tarjeta o cristal si se eligió). */
  text: string;
  h1: string;
  sub: string;
  actions: string;
  eyebrow: string | null;
  split: boolean;
  /** Los botones secundarios toman el color del texto (van sobre foto, color o cristal). */
  overlay: boolean;
  /** El botón principal se invierte porque el fondo ya es el primario (Clásica sin foto). */
  invertCta: boolean;
  /** Clases de la foto (efecto). */
  image: string;
  /** `background` CSS del velo, o `null` sin velo. */
  veil: string | null;
  showLogo: boolean;
}

/** Marco de la foto a un lado (esquinas en arco en pantallas grandes); la foto lo llena. */
export const SPLIT_FRAME_CLASS =
  'aspect-[4/3] w-full overflow-hidden rounded-2xl lg:aspect-[4/5] lg:max-h-[34rem] lg:rounded-t-[12rem]';

/**
 * Constructor de sitios (fase 14, D32): forma de `companies.site_config`. TS puro y sin zod,
 * porque lo carga el sitio público (D27). El esquema Zod del editor vive en `schema.ts`.
 *
 * Un sitio = esta configuración + las columnas de marca de la empresa (nombre, logo, contacto,
 * `primary_color` = c1, `secondary_color` = c2, `footer`). La apariencia sale de `siteVars`.
 */

export const SITE_PLANS = ['basic', 'pro'] as const;
export type SitePlan = (typeof SITE_PLANS)[number];

export const THEME_IDS = ['nocturno', 'marea', 'claro', 'huerta'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const FONT_IDS = [
  'sans',
  'humanist',
  'geometric',
  'rounded',
  'serif',
  'transitional',
  'didone',
  'heavy',
  'condensed',
  'mono',
] as const;
export type FontId = (typeof FONT_IDS)[number];

export const COLOR_MODES = ['dark', 'light'] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

export const HEADER_STYLES = ['compact', 'transparent', 'centered'] as const;
export type HeaderStyle = (typeof HEADER_STYLES)[number];

export const HERO_ALIGNS = ['left', 'center'] as const;
export type HeroAlign = (typeof HERO_ALIGNS)[number];

export const FOOTER_STYLES = ['columns', 'simple'] as const;
export type FooterStyle = (typeof FOOTER_STYLES)[number];

/** Radios de botón que ofrece el editor (999 = píldora). */
export const BUTTON_RADII = [0, 8, 12, 999] as const;

export const SECTION_TYPES = [
  'hero',
  'about',
  'services',
  'featured',
  'cta',
  'products',
  'gallery',
  'hours',
  'booking',
  'events',
  'team',
  'sponsors',
  'branches',
  'map',
  'contact',
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

/** Colores propios del sitio. c1 y c2 son las columnas `primary_color` y `secondary_color`. */
export interface SiteColors {
  mode: ColorMode;
  /** c3: detalle (brillos, sellos). */
  accent: string;
  background: string;
  background2: string;
  card: string;
  text: string;
  muted: string;
  line: string;
}

export interface SiteTypography {
  heading: FontId;
  body: FontId;
  /** 300–900. */
  headingWeight: number;
  /** letter-spacing de los titulares, en em (-0.05…0.2). */
  headingTracking: number;
  /** H2 de sección en mayúsculas. */
  uppercaseH2: boolean;
  /** Radios en px. */
  radiusCard: number;
  radiusButton: number;
  radiusPhoto: number;
}

export interface SiteHeader {
  style: HeaderStyle;
  showCta: boolean;
  ctaLabel: string;
  /** Alineación del H1 de la portada. */
  heroAlign: HeroAlign;
  /** Texto pequeño bajo el nombre (p. ej. «Barbería», «Spa»). */
  tagline: string;
  /** Mostrar el nombre junto al logo subido. */
  showNameWithLogo: boolean;
}

/** El texto, la dirección, las redes y el crédito del pie siguen en `companies.footer`. */
export interface SiteFooter {
  style: FooterStyle;
  /** Enlaces propios del pie (`companies.footer.links`). La política de privacidad va siempre (D31). */
  showLegal: boolean;
}

export interface SiteSection {
  type: SectionType;
  enabled: boolean;
  /** Etiqueta en el menú del encabezado; vacía = no aparece. La portada nunca aparece. */
  menu: string;
  title: string;
  subtitle: string;
  /** Texto del botón (portada, CTA, destacados). */
  button: string;
  /** Contenido de texto libre; su formato depende del tipo (ver `SECTION_INFO`). */
  body: string;
  /** Imagen de portada, «Sobre nosotros» o CTA (ruta de Storage). */
  image: string | null;
  /** Galería (rutas de Storage). */
  images: string[];
}

export interface SiteConfig {
  version: 1;
  /** Tema base aplicado, o `null` si se personalizó el modo de color. */
  theme: ThemeId | null;
  colors: SiteColors;
  typography: SiteTypography;
  header: SiteHeader;
  footer: SiteFooter;
  /** El orden es el orden en la página. Un tipo aparece una sola vez. */
  sections: SiteSection[];
}

/** Colores de marca que vienen de las columnas de la empresa. */
export interface SiteBrandColors {
  primary: string;
  secondary: string;
}

interface SectionInfo {
  /** Nombre en el editor. */
  label: string;
  pro: boolean;
  /** Necesita una sede como contexto (en `/` con varias sedes se oculta). */
  branch: boolean;
  /** Ayuda del campo `body`, si la sección lo usa. */
  bodyHelp?: string;
  hasButton?: boolean;
  /** Etiqueta del campo de imagen, si la sección tiene una. */
  imageLabel?: string;
}

export const SECTION_INFO: Record<SectionType, SectionInfo> = {
  hero: { label: 'Portada', pro: false, branch: false, hasButton: true, imageLabel: 'Foto de portada' },
  about: {
    label: 'Sobre nosotros',
    pro: false,
    branch: false,
    bodyHelp: 'Párrafos separados por una línea en blanco.',
    imageLabel: 'Foto de la sección',
  },
  services: { label: 'Servicios', pro: false, branch: true },
  featured: { label: 'Destacados', pro: true, branch: true, hasButton: true },
  cta: { label: 'Llamado a la acción', pro: true, branch: false, hasButton: true, imageLabel: 'Foto de fondo' },
  products: { label: 'Productos', pro: false, branch: true },
  gallery: { label: 'Galería de fotos', pro: false, branch: false },
  hours: { label: 'Horario', pro: false, branch: false, bodyHelp: 'Una línea por día: Día | horas (o Cerrado).' },
  booking: { label: 'Reservas', pro: false, branch: true },
  events: {
    label: 'Eventos',
    pro: true,
    branch: false,
    bodyHelp: 'Una línea por evento: Fecha | Título | descripción.',
  },
  team: { label: 'Equipo', pro: true, branch: false, bodyHelp: 'Una línea por persona: Nombre | cargo.' },
  sponsors: { label: 'Patrocinadores', pro: false, branch: true },
  branches: { label: 'Sedes', pro: false, branch: false },
  map: { label: 'Cómo llegar', pro: false, branch: true },
  contact: { label: 'Contacto', pro: false, branch: false },
};

/** Fotos de la galería según el plan. */
export function galleryLimit(plan: SitePlan): number {
  return plan === 'pro' ? 9 : 6;
}

/** Máximo de destacados. */
export const FEATURED_LIMIT = 6;

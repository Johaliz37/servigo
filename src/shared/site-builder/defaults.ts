/**
 * Configuración inicial de una empresa que aún no ha usado el constructor (`site_config` nulo),
 * y las operaciones del editor que reemplazan varios valores a la vez (tema, modo de color).
 */
import { normalizeHex } from './colors';
import { NEUTRALS, THEMES } from './themes';
import type { ColorMode, SectionType, SiteBrandColors, SiteConfig, SiteSection, ThemeId } from './types';

export const DEFAULT_THEME: ThemeId = 'claro';

/** Colores de marca de la empresa; si faltan, los del tema por defecto. */
export function resolveBrand(
  primary: string | null | undefined,
  secondary: string | null | undefined,
): SiteBrandColors {
  const fallback = THEMES[DEFAULT_THEME].brand;
  const p = normalizeHex(primary) ?? fallback.primary;
  return { primary: p, secondary: normalizeHex(secondary) ?? fallback.secondary };
}

export function emptySection(type: SectionType, enabled = false): SiteSection {
  return { type, enabled, menu: '', title: '', subtitle: '', button: '', body: '', image: null, images: [] };
}

export interface DefaultSiteInput {
  name: string;
  /** Descripción SEO de la empresa: bajada de la portada. */
  description?: string | null;
  /** Sección general de «Acerca de» (fase 05), si la empresa la tenía. */
  about?: { title?: string | null; body?: string | null } | null;
}

/** Secciones por defecto, pensadas para un negocio de servicios con reserva. */
export function defaultSections(input: DefaultSiteInput): SiteSection[] {
  const s = (type: SectionType, enabled: boolean, fields: Partial<SiteSection>): SiteSection => ({
    ...emptySection(type, enabled),
    ...fields,
  });
  const aboutBody = input.about?.body?.trim() ?? '';
  return [
    s('hero', true, {
      title: input.name,
      subtitle: input.description?.trim() || 'Reserva tu cita en línea en menos de un minuto.',
      button: 'Reservar cita',
    }),
    s('about', aboutBody !== '', {
      menu: 'Nosotros',
      title: input.about?.title?.trim() || 'Sobre nosotros',
      body: aboutBody,
    }),
    s('services', true, { menu: 'Servicios', title: 'Nuestros servicios' }),
    s('featured', false, {
      title: 'Lo más pedido',
      subtitle: 'Lo que más eligen nuestros clientes.',
      button: 'Ver todos los servicios',
    }),
    s('cta', false, {
      title: 'Tu próxima cita, a un clic',
      subtitle: 'Elige el día y la hora que mejor te queden.',
      button: 'Reservar ahora',
    }),
    s('products', true, { menu: 'Productos', title: 'Productos' }),
    s('gallery', false, { menu: 'Fotos', title: 'Galería' }),
    s('hours', false, {
      menu: 'Horario',
      title: 'Horario',
      body: 'Lunes | 9:00 – 18:00\nMartes | 9:00 – 18:00\nMiércoles | 9:00 – 18:00\nJueves | 9:00 – 18:00\nViernes | 9:00 – 18:00\nSábado | 9:00 – 14:00\nDomingo | Cerrado',
    }),
    s('booking', true, {
      menu: 'Reservar',
      title: 'Reserva tu cita',
      subtitle: 'Elige el servicio y te mostramos los horarios disponibles.',
    }),
    s('events', false, { menu: 'Eventos', title: 'Próximos eventos' }),
    s('team', false, { menu: 'Equipo', title: 'Nuestro equipo' }),
    s('sponsors', true, { title: 'Nos acompañan' }),
    s('branches', true, { menu: 'Sedes', title: 'Elige tu sede' }),
    s('map', true, { menu: 'Cómo llegar', title: 'Dónde estamos' }),
    s('contact', true, { menu: 'Contacto', title: 'Contacto' }),
  ];
}

export function defaultSiteConfig(input: DefaultSiteInput): SiteConfig {
  const theme = THEMES[DEFAULT_THEME];
  return {
    version: 1,
    theme: DEFAULT_THEME,
    colors: { ...theme.colors },
    typography: { ...theme.typography },
    header: {
      style: theme.header,
      showCta: true,
      ctaLabel: 'Reservar',
      heroAlign: 'left',
      tagline: '',
      showNameWithLogo: true,
    },
    footer: { style: 'columns', showLegal: true },
    sections: defaultSections(input),
  };
}

/** Aplica un tema: colores (c1 y c2 incluidos, que el editor guarda en sus columnas), tipo y encabezado. */
export function applyTheme(config: SiteConfig, id: ThemeId): { config: SiteConfig; brand: SiteBrandColors } {
  const t = THEMES[id];
  return {
    config: {
      ...config,
      theme: id,
      colors: { ...t.colors },
      typography: { ...t.typography },
      header: { ...config.header, style: t.header },
    },
    brand: { ...t.brand },
  };
}

/** Cambiar de modo pone los neutros por defecto de ese modo y deja de seguir un tema. */
export function setColorMode(config: SiteConfig, mode: ColorMode): SiteConfig {
  return { ...config, theme: null, colors: { ...config.colors, mode, ...NEUTRALS[mode] } };
}

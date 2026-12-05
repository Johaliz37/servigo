/**
 * Temas base (espec. §7). Aplicar un tema reemplaza colores (c1 y c2 incluidos), tipografía y
 * estilo de encabezado; después la empresa puede cambiar cada valor. Las fuentes de la referencia
 * (Google Fonts) se cambian por la pila del sistema más parecida (D32).
 */
import { normalizeHex } from './colors';
import type { ColorMode, HeaderStyle, SiteBrandColors, SiteColors, SiteTypography, ThemeId } from './types';

export const NEUTRALS: Record<ColorMode, Omit<SiteColors, 'mode' | 'accent'>> = {
  dark: {
    background: '#121212',
    background2: '#181818',
    card: '#1f1f1f',
    text: '#f1ede6',
    muted: '#a39d94',
    line: '#2e2e2e',
  },
  light: {
    background: '#ffffff',
    background2: '#f5f3ef',
    card: '#ffffff',
    text: '#1c1b19',
    muted: '#6b6760',
    line: '#e6e2dc',
  },
};

export interface SiteTheme {
  label: string;
  description: string;
  brand: SiteBrandColors;
  colors: SiteColors;
  typography: SiteTypography;
  header: HeaderStyle;
}

export const THEMES: Record<ThemeId, SiteTheme> = {
  nocturno: {
    label: 'Nocturno',
    description: 'Oscuro cálido, titulares serif',
    brand: { primary: '#d98c3a', secondary: '#8e2f3c' },
    colors: { mode: 'dark', accent: '#e4ac71', ...NEUTRALS.dark },
    typography: {
      heading: 'didone',
      body: 'sans',
      headingWeight: 500,
      headingTracking: 0,
      uppercaseH2: false,
      radiusCard: 12,
      radiusButton: 8,
      radiusPhoto: 10,
    },
    header: 'compact',
  },
  marea: {
    label: 'Marea',
    description: 'Azul profundo, botones píldora',
    brand: { primary: '#2bb3c0', secondary: '#0b2a3f' },
    colors: {
      mode: 'dark',
      accent: '#f4d58d',
      background: '#071c2a',
      background2: '#0a2536',
      card: '#0f3044',
      text: '#eaf4f6',
      muted: '#9dbac4',
      line: '#1d4358',
    },
    typography: {
      heading: 'serif',
      body: 'sans',
      headingWeight: 400,
      headingTracking: 0.04,
      uppercaseH2: true,
      radiusCard: 18,
      radiusButton: 999,
      radiusPhoto: 18,
    },
    header: 'transparent',
  },
  claro: {
    label: 'Clásico claro',
    description: 'Blanco limpio, sans firme',
    brand: { primary: '#1f6feb', secondary: '#0f172a' },
    colors: { mode: 'light', accent: '#f59e0b', ...NEUTRALS.light },
    typography: {
      heading: 'geometric',
      body: 'sans',
      headingWeight: 800,
      headingTracking: -0.01,
      uppercaseH2: false,
      radiusCard: 14,
      radiusButton: 12,
      radiusPhoto: 14,
    },
    header: 'compact',
  },
  huerta: {
    label: 'Huerta',
    description: 'Claro natural, verde y tierra',
    brand: { primary: '#3f7d3a', secondary: '#5c3a21' },
    colors: {
      mode: 'light',
      accent: '#e9b949',
      background: '#fbfaf5',
      background2: '#f1efe4',
      card: '#ffffff',
      text: '#1f2a1c',
      muted: '#5f6b5a',
      line: '#e2e0d2',
    },
    typography: {
      heading: 'transitional',
      body: 'rounded',
      headingWeight: 400,
      headingTracking: 0,
      uppercaseH2: false,
      radiusCard: 16,
      radiusButton: 12,
      radiusPhoto: 16,
    },
    header: 'centered',
  },
};

export const DEFAULT_THEME: ThemeId = 'claro';

/** Colores de marca de la empresa; si faltan, los del tema por defecto. */
export function resolveBrand(
  primary: string | null | undefined,
  secondary: string | null | undefined,
): SiteBrandColors {
  const fallback = THEMES[DEFAULT_THEME].brand;
  return {
    primary: normalizeHex(primary) ?? fallback.primary,
    secondary: normalizeHex(secondary) ?? fallback.secondary,
  };
}

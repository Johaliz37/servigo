/**
 * Tipografías del constructor: solo pilas del sistema (D32), sin descargar fuentes ni abrir la
 * CSP. Cada pila elige la mejor fuente instalada de su familia en Windows, macOS, Android y Linux.
 */
import type { FontId } from './types';

interface FontInfo {
  label: string;
  stack: string;
}

export const FONTS: Record<FontId, FontInfo> = {
  sans: {
    label: 'Sans moderna',
    stack: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  humanist: {
    label: 'Sans humanista',
    stack: "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif",
  },
  geometric: {
    label: 'Sans geométrica',
    stack: "Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, sans-serif",
  },
  rounded: {
    label: 'Redondeada',
    stack:
      "ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, Comfortaa, Manjari, 'Arial Rounded MT', 'Arial Rounded MT Bold', Calibri, source-sans-pro, sans-serif",
  },
  serif: {
    label: 'Serif clásica',
    stack: "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, Cambria, serif",
  },
  transitional: {
    label: 'Serif de lectura',
    stack: "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, Georgia, serif",
  },
  didone: {
    label: 'Serif elegante',
    stack: "Didot, 'Bodoni MT', 'Bodoni 72', 'Noto Serif Display', 'Times New Roman', Georgia, serif",
  },
  heavy: {
    label: 'Gruesa',
    stack: "'Arial Black', 'Helvetica Neue', Arial, system-ui, sans-serif",
  },
  condensed: {
    label: 'Condensada',
    stack: "'Bahnschrift Condensed', 'Avenir Next Condensed', 'Arial Narrow', 'Roboto Condensed', Impact, sans-serif",
  },
  mono: {
    label: 'Monoespaciada',
    stack: "ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, 'DejaVu Sans Mono', monospace",
  },
};

export function fontStack(id: FontId): string {
  return FONTS[id].stack;
}

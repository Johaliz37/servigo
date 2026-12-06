/**
 * Esquema Zod de la configuración del sitio y del JSON que el editor exporta e importa. Solo lo
 * usa el panel (el sitio público lee con `parseSiteConfig`, sin zod, D27).
 */
import { z } from 'zod';
import { isSiteImagePath, MAX_GALLERY, TEXT_LIMITS } from './parse';
import {
  COLOR_MODES,
  FONT_IDS,
  FOOTER_STYLES,
  HEADER_STYLES,
  HERO_ALIGNS,
  SECTION_TYPES,
  THEME_IDS,
  type SiteConfig,
} from './types';

const hex = z.string().regex(/^#[0-9a-f]{6}$/i, 'Color no válido (usa #rrggbb).');
const imagePath = z.string().refine((p) => isSiteImagePath(p), 'Imagen no válida.');

const sectionSchema = z.object({
  type: z.enum(SECTION_TYPES),
  enabled: z.boolean(),
  menu: z.string().max(TEXT_LIMITS.menu),
  title: z.string().max(TEXT_LIMITS.title),
  subtitle: z.string().max(TEXT_LIMITS.subtitle),
  button: z.string().max(TEXT_LIMITS.button),
  body: z.string().max(TEXT_LIMITS.body),
  image: imagePath.nullable(),
  images: z.array(imagePath).max(MAX_GALLERY),
});

export const siteConfigSchema = z.object({
  version: z.literal(1),
  theme: z.enum(THEME_IDS).nullable(),
  colors: z.object({
    mode: z.enum(COLOR_MODES),
    accent: hex,
    background: hex,
    background2: hex,
    card: hex,
    text: hex,
    muted: hex,
    line: hex,
  }),
  typography: z.object({
    heading: z.enum(FONT_IDS),
    body: z.enum(FONT_IDS),
    headingWeight: z.number().int().min(300).max(900),
    headingTracking: z.number().min(-0.05).max(0.2),
    uppercaseH2: z.boolean(),
    radiusCard: z.number().int().min(0).max(40),
    radiusButton: z.union([z.number().int().min(0).max(40), z.literal(999)]),
    radiusPhoto: z.number().int().min(0).max(40),
  }),
  header: z.object({
    style: z.enum(HEADER_STYLES),
    showCta: z.boolean(),
    ctaLabel: z.string().max(TEXT_LIMITS.button),
    heroAlign: z.enum(HERO_ALIGNS),
    tagline: z.string().max(TEXT_LIMITS.tagline),
    showNameWithLogo: z.boolean(),
  }),
  footer: z.object({ style: z.enum(FOOTER_STYLES), showLegal: z.boolean() }),
  sections: z
    .array(sectionSchema)
    .max(SECTION_TYPES.length)
    .refine((list) => new Set(list.map((s) => s.type)).size === list.length, 'Hay secciones repetidas.'),
}) satisfies z.ZodType<SiteConfig>;

/** JSON que exporta el editor: la configuración más los colores y el nombre de la empresa. */
export const siteExportSchema = z.object({
  format: z.literal('servigo-site'),
  version: z.literal(1),
  brand: z.object({
    name: z.string().trim().min(1).max(120),
    primaryColor: hex,
    secondaryColor: hex,
  }),
  config: siteConfigSchema,
});
export type SiteExport = z.infer<typeof siteExportSchema>;

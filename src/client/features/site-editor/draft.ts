/**
 * Borrador del constructor de sitios (fase 14, D32): la configuración (`companies.site_config`)
 * más los datos de marca que viven en sus columnas (nombre, logo, contacto, c1/c2, pie). El
 * editor solo cambia el borrador; «Guardar» lo escribe todo de una vez y purga la caché.
 */
import { z } from 'zod';
import { companyProfileSchema, footerSchema, parseFooter, type Footer } from '@shared/content';
import { defaultSiteConfig } from '@shared/site-builder/defaults';
import { parseSiteConfig, parseSitePlan } from '@shared/site-builder/parse';
import { siteConfigSchema, siteExportSchema, type SiteExport } from '@shared/site-builder/schema';
import { resolveBrand } from '@shared/site-builder/themes';
import type { SiteConfig, SitePlan } from '@shared/site-builder/types';
import type { CompanyRow, CompanyUpdate } from '@client/features/content/api';

export interface SiteDraft {
  config: SiteConfig;
  name: string;
  primary: string;
  secondary: string;
  logoPath: string | null;
  /**
   * Imagen de portada anterior (`companies.hero_image_path`, fases 05–09): el sitio la usa si la
   * portada del constructor no tiene foto. El editor la muestra y permite quitarla.
   */
  legacyHeroPath: string | null;
  email: string;
  phone: string;
  whatsapp: string;
  footer: Footer;
}

export interface DraftSource {
  row: CompanyRow;
  /** Texto general de «Acerca de» (fase 05): pasa a «Sobre nosotros» en la configuración inicial. */
  about: { title: string | null; body: string | null } | null;
}

export function planOf(row: CompanyRow): SitePlan {
  return parseSitePlan(row.site_plan);
}

/** Configuración inicial (sin `site_config`): la de por defecto con los datos de la empresa. */
export function initialConfig({ row, about }: DraftSource): SiteConfig {
  const seo = (row.seo ?? {}) as { description?: unknown };
  return defaultSiteConfig({
    name: row.name,
    description: typeof seo.description === 'string' ? seo.description : null,
    about,
  });
}

export function draftFromRecord(source: DraftSource): SiteDraft {
  const { row } = source;
  const brand = resolveBrand(row.primary_color, row.secondary_color);
  return {
    config: row.site_config
      ? parseSiteConfig(row.site_config, { companyId: row.id, name: row.name })
      : initialConfig(source),
    name: row.name,
    primary: brand.primary,
    secondary: brand.secondary,
    logoPath: row.logo_path,
    legacyHeroPath: row.hero_image_path,
    email: row.contact_email ?? '',
    phone: row.contact_phone ?? '',
    whatsapp: row.whatsapp ?? '',
    footer: parseFooter(row.footer),
  };
}

/** Lo que el formulario valida antes de guardar: las mismas reglas que Empresa y Pie. */
const brandSchema = companyProfileSchema.pick({
  name: true,
  contact_email: true,
  contact_phone: true,
  whatsapp: true,
  primary_color: true,
  secondary_color: true,
});

export type DraftCheck = { ok: true; patch: CompanyUpdate } | { ok: false; message: string };

const firstIssue = (error: z.ZodError, where: string) => {
  const issue = error.issues[0];
  return `${where}: ${issue?.message ?? 'dato no válido'}${issue?.path.length ? ` (${issue.path.join(' › ')})` : ''}`;
};

export function draftToPatch(draft: SiteDraft): DraftCheck {
  const brand = brandSchema.safeParse({
    name: draft.name,
    contact_email: draft.email,
    contact_phone: draft.phone,
    whatsapp: draft.whatsapp,
    primary_color: draft.primary,
    secondary_color: draft.secondary,
  });
  if (!brand.success) return { ok: false, message: firstIssue(brand.error, 'Marca') };
  const config = siteConfigSchema.safeParse(draft.config);
  if (!config.success) return { ok: false, message: firstIssue(config.error, 'Diseño') };
  const footer = footerSchema.safeParse(draft.footer);
  if (!footer.success) return { ok: false, message: firstIssue(footer.error, 'Pie de página') };
  return {
    ok: true,
    patch: {
      ...brand.data,
      logo_path: draft.logoPath,
      hero_image_path: draft.legacyHeroPath,
      footer: footer.data,
      site_config: config.data,
    },
  };
}

/** Imágenes del borrador (para borrar del Storage las que se quitaron al guardar). */
export function draftImages(draft: Pick<SiteDraft, 'config' | 'logoPath' | 'legacyHeroPath'>): string[] {
  const paths = draft.config.sections.flatMap((s) => [s.image, ...s.images]);
  return [draft.logoPath, draft.legacyHeroPath, ...paths].filter((p): p is string => Boolean(p));
}

export function recordImages(row: CompanyRow): string[] {
  const sections = row.site_config ? parseSiteConfig(row.site_config, { companyId: row.id }).sections : [];
  return [row.logo_path, row.hero_image_path, ...sections.flatMap((s) => [s.image, ...s.images])].filter(
    (p): p is string => Boolean(p),
  );
}

// ---------------------------------------------------------------------------
// Exportar e importar (criterio 5)
// ---------------------------------------------------------------------------

export function exportJson(draft: SiteDraft): string {
  const data: SiteExport = {
    format: 'servigo-site',
    version: 1,
    brand: { name: draft.name, primaryColor: draft.primary, secondaryColor: draft.secondary },
    config: draft.config,
  };
  return JSON.stringify(data, null, 2);
}

export type ImportResult = { ok: true; draft: SiteDraft } | { ok: false; message: string };

/**
 * Aplica un JSON pegado: el exportado (con marca) o solo la configuración. Las imágenes de otra
 * empresa se descartan (no se puede usar un archivo ajeno del Storage).
 */
export function importJson(text: string, draft: SiteDraft, companyId: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, message: 'El texto no es un JSON válido.' };
  }
  const full = siteExportSchema.safeParse(raw);
  const bare = full.success ? null : siteConfigSchema.safeParse(raw);
  if (!full.success && !bare?.success) {
    return { ok: false, message: firstIssue((bare ?? full).error!, 'El JSON no tiene la forma esperada') };
  }
  const config = parseSiteConfig(full.success ? full.data.config : bare!.data, { companyId, name: draft.name });
  return {
    ok: true,
    draft: full.success
      ? {
          ...draft,
          config,
          name: full.data.brand.name,
          primary: full.data.brand.primaryColor.toLowerCase(),
          secondary: full.data.brand.secondaryColor.toLowerCase(),
        }
      : { ...draft, config },
  };
}

// ---------------------------------------------------------------------------
// Respaldo local del borrador (si se cierra la pestaña sin guardar)
// ---------------------------------------------------------------------------

const backupKey = (companyId: string) => `servigo:site-draft:${companyId}`;

export function readBackup(companyId: string): SiteDraft | null {
  try {
    const raw = localStorage.getItem(backupKey(companyId));
    if (!raw) return null;
    const value = JSON.parse(raw) as SiteDraft;
    return {
      ...value,
      // Un respaldo anterior a este campo no lo trae.
      legacyHeroPath: value.legacyHeroPath ?? null,
      config: parseSiteConfig(value.config, { companyId, name: value.name }),
      footer: parseFooter(value.footer),
    };
  } catch {
    return null;
  }
}

export function writeBackup(companyId: string, draft: SiteDraft | null): void {
  try {
    if (draft) localStorage.setItem(backupKey(companyId), JSON.stringify(draft));
    else localStorage.removeItem(backupKey(companyId));
  } catch {
    // Sin localStorage: no hay respaldo.
  }
}

export const sameDraft = (a: SiteDraft, b: SiteDraft) => JSON.stringify(a) === JSON.stringify(b);

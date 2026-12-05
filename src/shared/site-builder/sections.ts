/**
 * Qué secciones se pintan y cómo (espec. §3 y §4): plan, contexto de sede, datos disponibles,
 * menú del encabezado, alternancia de fondos y estilo efectivo del encabezado.
 */
import {
  SECTION_INFO,
  type HeaderStyle,
  type SectionType,
  type SiteConfig,
  type SitePlan,
  type SiteSection,
} from './types';

export interface SectionContext {
  plan: SitePlan;
  /** Hay una sede como contexto: `/s/:sede`, o `/` con una sola sede. */
  hasBranch: boolean;
  /** Sedes activas de la empresa. */
  branchCount: number;
  /**
   * Secciones conectadas sin datos que mostrar (sin servicios, sin productos, sin destacados,
   * sin patrocinadores…). Se ocultan para no dejar huecos ni entradas de menú muertas.
   */
  empty?: ReadonlySet<SectionType>;
}

/** La sección existe en el plan (las Pro se ocultan en Básica sin perder su contenido). */
export function sectionAllowed(type: SectionType, plan: SitePlan): boolean {
  return plan === 'pro' || !SECTION_INFO[type].pro;
}

export function isSectionVisible(s: SiteSection, ctx: SectionContext): boolean {
  if (!s.enabled || !sectionAllowed(s.type, ctx.plan)) return false;
  if (SECTION_INFO[s.type].branch && !ctx.hasBranch) return false;
  if (s.type === 'branches' && ctx.branchCount < 2) return false;
  return !ctx.empty?.has(s.type);
}

export function visibleSections(config: SiteConfig, ctx: SectionContext): SiteSection[] {
  return config.sections.filter((s) => isSectionVisible(s, ctx));
}

/** `id` del elemento de la sección en la página (ancla del menú). */
export function sectionAnchor(type: SectionType): string {
  return `s-${type}`;
}

export interface MenuItem {
  type: SectionType;
  label: string;
  href: string;
}

/** Menú del encabezado: secciones visibles con etiqueta, sin la portada. */
export function menuItems(visible: readonly SiteSection[]): MenuItem[] {
  return visible
    .filter((s) => s.type !== 'hero' && s.menu.trim() !== '')
    .map((s) => ({ type: s.type, label: s.menu.trim(), href: `#${sectionAnchor(s.type)}` }));
}

/** Portada y CTA tienen fondo propio y no cuentan para la alternancia. */
const OWN_BACKGROUND: ReadonlySet<SectionType> = new Set(['hero', 'cta']);

export interface LaidOutSection {
  section: SiteSection;
  /** Fondo alterno (`--w-fondo-2`). */
  alt: boolean;
}

export function layoutSections(visible: readonly SiteSection[]): LaidOutSection[] {
  let k = 0;
  return visible.map((section) => ({
    section,
    alt: !OWN_BACKGROUND.has(section.type) && k++ % 2 === 1,
  }));
}

/** El encabezado transparente solo tiene sentido sobre la portada. */
export function effectiveHeaderStyle(style: HeaderStyle, visible: readonly SiteSection[]): HeaderStyle {
  return style === 'transparent' && visible[0]?.type !== 'hero' ? 'compact' : style;
}

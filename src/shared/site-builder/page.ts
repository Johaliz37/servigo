/**
 * Modelo de una página del sitio (fase 14, D32): de la configuración del constructor y los datos
 * públicos (`get_public_site` y, si hay sede, `get_public_branch`) sale todo lo que pintan el
 * renderizador React, la vista previa del editor y el esqueleto del Worker: variables `--w-*`,
 * clases del contenedor, secciones visibles con su fondo, menú, portada, contacto y redes.
 * Una sola función para los tres garantiza que el sitio publicado sea idéntico a la vista previa.
 */
import {
  bookingPath,
  mapsUrl,
  telUrl,
  whatsappUrl,
  type PublicBranch,
  type PublicItem,
  type PublicSite,
  type PublicSocial,
} from '../public-site';
import { siteVars } from './colors';
import { resolveBrand } from './themes';
import {
  effectiveHeaderStyle,
  layoutSections,
  menuItems,
  sectionAnchor,
  visibleSections,
  type LaidOutSection,
  type MenuItem,
} from './sections';
import { lines } from './text';
import {
  FEATURED_LIMIT,
  type HeaderStyle,
  type HeroAlign,
  type SectionType,
  type SiteBrandColors,
  type SiteConfig,
  type SitePlan,
  type SiteSection,
} from './types';

export interface SitePageInput {
  site: PublicSite;
  /** Sede de contexto: `/s/:sede`, o la única sede en `/`. */
  branch: PublicBranch | null;
  /** Ruta de la página con las secciones (`/` o `/s/:sede`). */
  landingPath: string;
  /** La página actual es esa: el menú usa anclas locales (`#s-…`). */
  onLanding: boolean;
  /** Borrador del editor; si falta, la configuración publicada. */
  config?: SiteConfig;
  plan?: SitePlan;
  /** Colores c1/c2 del borrador; si faltan, las columnas de la empresa. */
  brand?: SiteBrandColors;
  /** Nombre del borrador; si falta, el de la empresa. */
  name?: string;
}

export interface SiteHero {
  title: string;
  subtitle: string;
  button: string;
  /** Ruta de Storage de la foto, o `null` (fondo de marca). */
  image: string | null;
  align: HeroAlign;
}

export interface SiteContact {
  phone: string | null;
  phoneUrl: string | null;
  whatsapp: string | null;
  whatsappUrl: string | null;
  email: string | null;
  address: string | null;
  mapsUrl: string | null;
}

export interface SitePage {
  config: SiteConfig;
  plan: SitePlan;
  name: string;
  brand: SiteBrandColors;
  vars: Record<string, string>;
  /** Clases del contenedor `.site`. */
  className: string;
  headerStyle: HeaderStyle;
  sections: LaidOutSection[];
  menu: MenuItem[];
  /** Destino del botón de acción (encabezado, portada, CTA): reservar o elegir sede. */
  ctaHref: string | null;
  hero: SiteHero;
  contact: SiteContact;
  socials: PublicSocial[];
  branch: PublicBranch | null;
  /** Ítems de «Destacados» (marcados como destacados en el catálogo). */
  featured: PublicItem[];
}

function contactOf(site: PublicSite, branch: PublicBranch | null): SiteContact {
  const c = site.company.contact;
  const b = branch?.branch;
  const phone = b?.phone ?? c.phone ?? null;
  const whatsapp = b?.whatsapp ?? c.whatsapp ?? null;
  const address = b
    ? [b.address, b.city].filter(Boolean).join(', ') || null
    : site.company.footer.address?.trim() || null;
  const maps = b
    ? mapsUrl(b)
    : address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
      : null;
  return {
    phone,
    phoneUrl: telUrl(phone),
    whatsapp,
    whatsappUrl: whatsappUrl(whatsapp, `Hola, quiero información${b ? ` de ${b.name}` : ''}`),
    email: c.email ?? null,
    address,
    mapsUrl: maps,
  };
}

/** Secciones conectadas o de texto sin nada que mostrar: se ocultan (y salen del menú). */
function emptySections(
  config: SiteConfig,
  branch: PublicBranch | null,
  featured: PublicItem[],
  contact: SiteContact,
  socials: PublicSocial[],
): Set<SectionType> {
  const empty = new Set<SectionType>();
  const text = (s: SiteSection) => lines(s.body).length === 0;
  for (const s of config.sections) {
    if ((s.type === 'hours' || s.type === 'events' || s.type === 'team') && text(s)) empty.add(s.type);
    if (s.type === 'about' && text(s) && !s.title.trim()) empty.add(s.type);
  }
  if (branch) {
    if (!branch.services.length) empty.add('services').add('booking');
    if (!branch.products.length) empty.add('products');
    if (!branch.sponsors.length) empty.add('sponsors');
  }
  if (!featured.length) empty.add('featured');
  if (!contact.address && !contact.mapsUrl) empty.add('map');
  if (!contact.phone && !contact.whatsapp && !contact.email && !contact.address && !socials.length)
    empty.add('contact');
  return empty;
}

export function buildSitePage(input: SitePageInput): SitePage {
  const { site, branch } = input;
  const config = input.config ?? site.config;
  const plan = input.plan ?? site.plan;
  const brand = input.brand ?? resolveBrand(site.company.primary_color, site.company.secondary_color);
  const name = input.name ?? site.company.name;
  const contact = contactOf(site, branch);
  const socials = branch?.socials ?? site.socials_company;
  const featured = branch
    ? [...branch.services, ...branch.products].filter((i) => i.is_featured).slice(0, FEATURED_LIMIT)
    : [];

  const visible = visibleSections(config, {
    plan,
    hasBranch: branch !== null,
    branchCount: site.branches.length,
    empty: emptySections(config, branch, featured, contact, socials),
  });
  const headerStyle = effectiveHeaderStyle(config.header.style, visible);
  const anchor = (type: SectionType) => (input.onLanding ? '' : input.landingPath) + `#${sectionAnchor(type)}`;
  const menu = menuItems(visible).map((m) => ({ ...m, href: anchor(m.type) }));
  const ctaHref = branch
    ? bookingPath(branch.branch.slug)
    : visible.some((s) => s.type === 'branches')
      ? anchor('branches')
      : null;

  const heroSection = config.sections.find((s) => s.type === 'hero')!;
  // Con varias sedes, cada página de sede puede tener su propia portada (Sedes en el panel).
  // Con una sola, la portada es la del constructor.
  const header = site.branches.length > 1 ? branch?.branch.header : undefined;
  const hero: SiteHero = {
    title: header?.title?.trim() || heroSection.title.trim() || name,
    subtitle: header?.subtitle?.trim() || heroSection.subtitle,
    button: heroSection.button,
    // La foto propia de la sede manda en su página; luego la del constructor, la portada de la
    // empresa y la foto de la tarjeta de la sede.
    image:
      header?.image_path ??
      heroSection.image ??
      site.company.hero_image_path ??
      branch?.branch.cover_image_path ??
      null,
    align: config.header.heroAlign,
  };

  return {
    config,
    plan,
    name,
    brand,
    vars: siteVars(config, brand),
    className: [
      'site',
      `header-${headerStyle}`,
      `mode-${config.colors.mode}`,
      config.typography.uppercaseH2 ? 'h2-upper' : '',
    ]
      .filter(Boolean)
      .join(' '),
    headerStyle,
    sections: layoutSections(visible),
    menu,
    ctaHref,
    hero,
    contact,
    socials,
    branch,
    featured,
  };
}

/**
 * Fondo de respaldo sin foto (espec. §3, `ph()`): degradados con los colores de marca, distintos
 * según `i`. Solo usa variables, nunca texto de la empresa.
 */
export function placeholderBackground(i = 0): string {
  return (
    `radial-gradient(circle at ${20 + ((i * 23) % 60)}% ${25 + ((i * 31) % 50)}%,var(--w-c1-clara) 0,transparent 36%),` +
    `radial-gradient(circle at ${80 - ((i * 17) % 50)}% 85%,var(--w-c3) 0,transparent 30%),` +
    `linear-gradient(${120 + i * 40}deg,var(--w-c2),var(--w-c1-oscura))`
  );
}

/**
 * Esqueleto estático del sitio público (fase 09 §4): el Worker lo pone dentro de `#root` para
 * que el encabezado y el título (el elemento LCP) se vean antes de que llegue y se ejecute el
 * JS. React lo reemplaza al montar (`createRoot` borra el contenido), sin desplazar nada: son
 * nodos nuevos. Usa las mismas clases que `PublicLayout`, `Hero` (ui.tsx), `ItemPage` y
 * `AboutPage`; si esas pantallas cambian de forma, hay que ajustar esto. Las clases del
 * encabezado vienen de `resolveHero` (plantilla + diseño de la empresa, fase 14), igual que en React.
 */
import { brandCssVariables } from '@shared/color';
import type { PublicBranch, PublicHero, PublicItemDetail, PublicSite } from '@shared/public-site';
import { SPLIT_FRAME_CLASS } from '@shared/site-theme';
import { mediaUrl, type TenantCompany } from '@shared/tenant';
import { withBranchHero, withSiteHero } from './hero';
import { escapeHtml as e } from './html';

export type ShellPage =
  | { type: 'home'; site: PublicSite }
  | { type: 'branch'; data: PublicBranch; companyHero?: string | null }
  | { type: 'item'; item: PublicItemDetail }
  | { type: 'about' };

/** `style` de `<html>` con la marca: evita el destello del color por defecto antes del JS. */
export function brandStyle(company: TenantCompany): string {
  return Object.entries(brandCssVariables(company.primaryColor, company.secondaryColor))
    .map(([name, value]) => `${name}:${value}`)
    .join(';');
}

/** Marca del header como `Brand` (PublicLayout): logo horizontal solo, o logo + nombre. */
function headerBar(company: TenantCompany): string {
  if (company.logoWideUrl) {
    return `<header class="site-header sticky top-0 z-40 border-b bg-background/90"><div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4"><a href="/" class="flex min-w-0 items-center gap-2"><img src="${e(company.logoWideUrl)}" alt="" width="240" height="40" class="brand-wide h-9 w-auto max-w-[11rem] object-contain sm:h-10 sm:max-w-[15rem]"><span class="sr-only">${e(company.name)}</span></a></div></header>`;
  }
  const logoUrl = company.logoUrl ?? company.faviconUrl;
  const logo = logoUrl
    ? `<img src="${e(logoUrl)}" alt="" width="36" height="36" class="size-9 shrink-0 rounded-md object-contain">`
    : `<span aria-hidden="true" class="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary font-semibold text-primary-foreground">${e(company.name.charAt(0).toUpperCase())}</span>`;
  return `<header class="site-header sticky top-0 z-40 border-b bg-background/90"><div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4"><a href="/" class="flex min-w-0 items-center gap-2">${logo}<span class="truncate font-semibold">${e(company.name)}</span></a></div></header>`;
}

/** `<img>` de portada como `PublicImg` (miniatura + grande) con prioridad alta. */
function coverImg(
  supabaseUrl: string,
  path: string,
  width: number,
  height: number,
  sizes: string,
  cls: string,
): string {
  const main = mediaUrl(supabaseUrl, path)!;
  const thumb = path.endsWith('.webp') ? mediaUrl(supabaseUrl, path.replace(/\.webp$/, '.thumb.webp')) : null;
  const srcset = thumb ? ` srcset="${e(thumb)} 400w, ${e(main)} 1600w" sizes="${sizes}"` : '';
  return `<img src="${e(main)}"${srcset} alt="" width="${width}" height="${height}" fetchpriority="high" class="${cls}">`;
}

/** Logo de la portada como `HeroLogo` (ui.tsx). */
function heroLogo(company: TenantCompany): string {
  const wide = company.logoWideUrl;
  const logo = wide ?? company.logoUrl;
  if (!logo) return '';
  const size = wide ? 'h-16 w-auto max-w-[min(18rem,100%)] px-3' : 'size-20';
  return `<img src="${e(logo)}" alt="" width="${wide ? 240 : 80}" height="80" class="mb-2 inline-block rounded-2xl bg-white/90 object-contain p-1.5 shadow-sm ${size}">`;
}

/** Portada como `Hero` (ui.tsx), sin los botones (llegan con React). */
function hero(
  supabaseUrl: string,
  company: TenantCompany,
  h: PublicHero,
  opts: { imageHeight: number; title: string; sub?: string },
): string {
  const image = h.image_path;
  const imgClass = (base: string) => (h.image ? `${base} ${h.image}` : base);
  const veil = h.veil
    ? `<div aria-hidden="true" class="absolute inset-0 -z-10" style="background:${e(h.veil)}"></div>`
    : '';
  const background =
    image && !h.split
      ? `${coverImg(supabaseUrl, image, 1600, opts.imageHeight, '100vw', imgClass('absolute inset-0 -z-10 size-full object-cover'))}${veil}`
      : '';
  const side =
    image && h.split
      ? `<div class="${SPLIT_FRAME_CLASS}">${coverImg(supabaseUrl, image, 1200, 1500, '(min-width: 1024px) 45vw, 100vw', imgClass('size-full object-cover'))}</div>`
      : '';
  const logo = h.showLogo ? heroLogo(company) : '';
  const eyebrow = h.eyebrow ? `<span aria-hidden="true" class="${h.eyebrow}"></span>` : '';
  const sub = opts.sub ? `<p class="${h.sub}">${e(opts.sub)}</p>` : '';
  return `<section class="${h.section}">${background}<div class="${h.inner}"><div class="${h.text}">${logo}${eyebrow}<h1 class="${h.h1}">${e(opts.title)}</h1>${sub}</div>${side}</div></section>`;
}

function branchHero(
  supabaseUrl: string,
  company: TenantCompany,
  data: PublicBranch,
  companyHero: string | null | undefined,
): string {
  const b = data.branch;
  // El Worker ya la resolvió al leer la sede (hero.ts); si falta, se calcula igual.
  const h = (data.hero as PublicHero | undefined) ?? withBranchHero(company, data, companyHero).hero;
  return hero(supabaseUrl, company, h, {
    imageHeight: 900,
    title: b.header.title?.trim() || b.name,
    sub: b.header.subtitle?.trim(),
  });
}

function homeHero(supabaseUrl: string, company: TenantCompany, site: PublicSite): string {
  const h = (site.hero as PublicHero | undefined) ?? withSiteHero(company, site).hero;
  return hero(supabaseUrl, company, h, {
    imageHeight: 700,
    title: company.name,
    sub: company.seo.description?.trim(),
  });
}

/** Logo (o ícono) en placa clara, como `BrandPlaceholder` con `kind`. */
function placeholderLogo(company: TenantCompany): string {
  const logo = company.logoUrl ?? company.faviconUrl;
  return logo
    ? `<img src="${e(logo)}" alt="" width="96" height="96" class="size-[28%] max-h-24 max-w-24 min-w-12 rounded-2xl bg-white/90 object-contain p-2 shadow-sm">`
    : '';
}

/** Ficha: ruta, primera foto (o el fondo de marca) y título, como en `ItemPage`. */
function itemMain(supabaseUrl: string, company: TenantCompany, item: PublicItemDetail): string {
  const photo = item.photos[0];
  let gallery: string;
  if (photo) {
    const main = mediaUrl(supabaseUrl, photo.path)!;
    const thumb = photo.path.endsWith('.webp')
      ? mediaUrl(supabaseUrl, photo.path.replace(/.webp$/, '.thumb.webp'))
      : null;
    const srcset = thumb ? ` srcset="${e(thumb)} 400w, ${e(main)} 1600w" sizes="(min-width: 1024px) 50vw, 100vw"` : '';
    gallery = `<div class="overflow-hidden rounded-2xl bg-muted"><img src="${e(main)}"${srcset} alt="${e(photo.alt ?? '')}" width="1600" height="1200" fetchpriority="high" class="aspect-[4/3] w-full object-cover"></div>`;
  } else {
    gallery = `<div aria-hidden="true" class="brand-pattern flex items-center justify-center text-4xl font-semibold text-primary-foreground/90 aspect-[4/3] w-full rounded-2xl">${placeholderLogo(company)}</div>`;
  }
  const sub = item.short_description ? `<p class="text-lg text-muted-foreground">${e(item.short_description)}</p>` : '';
  return `<nav aria-label="Ruta" class="mx-auto max-w-6xl px-4 pt-6 text-sm text-muted-foreground"><ol class="flex flex-wrap items-center gap-1"><li>${e(item.branch.name)}</li></ol></nav><div class="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-2 lg:gap-12">${gallery}<div class="space-y-6"><div class="space-y-3"><h1 class="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">${e(item.name)}</h1>${sub}</div></div></div>`;
}

/** HTML del esqueleto, o `null` si la página no tiene uno (la SPA pinta su propia carga). */
export function publicShell(supabaseUrl: string, company: TenantCompany, page: ShellPage | null): string | null {
  if (!page) return null;
  let main: string;
  if (page.type === 'branch') main = branchHero(supabaseUrl, company, page.data, page.companyHero);
  else if (page.type === 'item') main = itemMain(supabaseUrl, company, page.item);
  else if (page.type === 'about')
    main = `<div class="mx-auto max-w-3xl px-4 py-10 sm:py-14"><h1 class="mb-8 text-3xl font-semibold tracking-tight sm:text-4xl">Acerca de ${e(company.name)}</h1></div>`;
  else if (page.site.branches.length > 1) main = homeHero(supabaseUrl, company, page.site);
  else return null; // Con una sola sede el inicio redirige: no hay nada que adelantar.
  return `<div data-template="${company.siteTemplate}" class="public-site flex min-h-svh flex-col bg-background text-foreground">${headerBar(company)}<main class="flex-1">${main}</main></div>`;
}

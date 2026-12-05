/**
 * Esqueleto estático del sitio público (fase 09 §4, fase 14): el Worker lo pone dentro de `#root`
 * para que el encabezado y la portada (el elemento LCP) se vean antes de que llegue y se ejecute
 * el JS. React lo reemplaza al montar (`createRoot` borra el contenido), sin desplazar nada.
 *
 * Sale del mismo modelo que pinta React (`buildSitePage`) y escribe el mismo HTML que
 * `SiteHeader` y `SiteHero` (src/client/features/site/chrome.tsx): `shell-parity.test.tsx`
 * compara los dos. Las variables `--w-*` van en el `style` del contenedor, sin destello de color.
 */
import { brandCssVariables } from '@shared/color';
import { branchPath, type PublicBranch, type PublicItemDetail, type PublicSite } from '@shared/public-site';
import { buildSitePage, placeholderBackground, type SitePage } from '@shared/site-builder/page';
import { siteVarsStyle } from '@shared/site-builder/colors';
import { mediaUrl, type TenantCompany } from '@shared/tenant';
import { escapeHtml as e } from './html';

export type ShellPage =
  | { type: 'home'; site: PublicSite; branch: PublicBranch | null }
  | { type: 'branch'; site: PublicSite; data: PublicBranch }
  | { type: 'item'; site: PublicSite; item: PublicItemDetail; branch: PublicBranch | null };

/** `style` de `<html>` con la marca (panel y estados fuera del sitio): sin destello de color. */
export function brandStyle(company: TenantCompany): string {
  return Object.entries(brandCssVariables(company.primaryColor, company.secondaryColor))
    .map(([name, value]) => `${name}:${value}`)
    .join(';');
}

const MY_BOOKINGS_PATH = '/mis-reservas';

/** Como `SiteHeader` (cerrado y sin el selector de sede, que llega con React). */
export function headerHtml(page: SitePage, logoUrl: string | null, landingPath: string): string {
  const h = page.config.header;
  const showName = !logoUrl || h.showNameWithLogo;
  const logo = logoUrl ? `<img src="${e(logoUrl)}" alt="" width="170" height="46">` : '';
  const name = showName
    ? `<span><b>${e(page.name)}</b>${h.tagline ? `<small>${e(h.tagline)}</small>` : ''}</span>`
    : `<span class="w-sr">${e(page.name)}</span>`;
  const menu = page.menu.map((m) => `<a href="${e(m.href)}">${e(m.label)}</a>`).join('');
  const cta =
    h.showCta && h.ctaLabel && page.ctaHref
      ? `<a class="w-btn w-cta-header" href="${e(page.ctaHref)}">${e(h.ctaLabel)}</a>`
      : '';
  return (
    `<header class="w-header"><a class="w-logo" href="${e(landingPath)}">${logo}${name}</a>` +
    `<nav class="w-nav" id="w-nav" aria-label="Principal">${menu}<a href="${MY_BOOKINGS_PATH}">Mis reservas</a></nav>` +
    `<div class="w-actions">${cta}<button class="w-burger" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="w-nav"><i></i><i></i><i></i></button></div></header>`
  );
}

/** Como `SiteHero`. */
export function heroHtml(page: SitePage, supabaseUrl: string): string {
  const h = page.hero;
  const main = h.image ? mediaUrl(supabaseUrl, h.image) : null;
  const thumb = h.image?.endsWith('.webp') ? mediaUrl(supabaseUrl, h.image.replace(/\.webp$/, '.thumb.webp')) : null;
  const photo = main
    ? `<img class="w-photo" src="${e(main)}"${thumb ? ` srcset="${e(`${thumb} 400w, ${main} 1600w`)}" sizes="100vw"` : ''} alt="" width="1600" height="900" fetchpriority="high">`
    : `<div class="w-photo" style="background-image:${e(placeholderBackground(0))}"></div>`;
  const sub = h.subtitle ? `<p class="w-kicker">${e(h.subtitle)}</p>` : '';
  const button = h.button && page.ctaHref ? `<a class="w-btn" href="${e(page.ctaHref)}">${e(h.button)}</a>` : '';
  return (
    `<section class="w-hero align-${h.align}" id="s-hero" data-section="hero" aria-labelledby="s-hero-title">${photo}` +
    `<div class="w-in"><h1 id="s-hero-title">${e(h.title)}</h1>${sub}${button}</div></section>`
  );
}

/** Ficha: ruta, primera foto (o el fondo de marca) y título, como en `ItemPage`. */
function itemMain(supabaseUrl: string, item: PublicItemDetail): string {
  const photo = item.photos[0];
  let gallery: string;
  if (photo) {
    const main = mediaUrl(supabaseUrl, photo.path)!;
    const thumb = photo.path.endsWith('.webp')
      ? mediaUrl(supabaseUrl, photo.path.replace(/\.webp$/, '.thumb.webp'))
      : null;
    const srcset = thumb ? ` srcset="${e(thumb)} 400w, ${e(main)} 1600w" sizes="(min-width: 1024px) 50vw, 100vw"` : '';
    gallery = `<div class="overflow-hidden rounded-2xl bg-muted"><img src="${e(main)}"${srcset} alt="${e(photo.alt ?? '')}" width="1600" height="1200" fetchpriority="high" class="aspect-[4/3] w-full object-cover"></div>`;
  } else {
    gallery = `<div aria-hidden="true" class="aspect-[4/3] w-full rounded-2xl" style="background-image:${e(placeholderBackground(1))}"></div>`;
  }
  const sub = item.short_description ? `<p class="text-lg text-muted-foreground">${e(item.short_description)}</p>` : '';
  return `<nav aria-label="Ruta" class="mx-auto max-w-6xl px-4 pt-6 text-sm text-muted-foreground"><ol class="flex flex-wrap items-center gap-1"><li>${e(item.branch.name)}</li></ol></nav><div class="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-2 lg:gap-12">${gallery}<div class="space-y-6"><div class="space-y-3"><h1 class="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">${e(item.name)}</h1>${sub}</div></div></div>`;
}

/** HTML del esqueleto, o `null` si la página no tiene uno (la SPA pinta su propia carga). */
export function publicShell(supabaseUrl: string, company: TenantCompany, page: ShellPage | null): string | null {
  if (!page) return null;
  const branch = page.type === 'branch' ? page.data : page.branch;
  const routeSlug =
    page.type === 'branch' ? page.data.branch.slug : page.type === 'item' ? page.item.branch.slug : null;
  const landingPath = routeSlug ? branchPath(routeSlug) : '/';
  const model = buildSitePage({
    site: page.site,
    branch,
    landingPath,
    onLanding: page.type !== 'item',
  });
  let main = '';
  if (page.type === 'item') main = itemMain(supabaseUrl, page.item);
  else if (model.sections[0]?.section.type === 'hero') main = heroHtml(model, supabaseUrl);
  return (
    `<div class="${e(model.className)}" style="${e(siteVarsStyle(model.vars))}">` +
    `${headerHtml(model, company.logoUrl, landingPath)}<main>${main}</main></div>`
  );
}

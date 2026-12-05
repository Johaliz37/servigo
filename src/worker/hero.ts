/**
 * Portadas resueltas en el Worker (fase 14 §6, D32): `get_public_site` y `get_public_branch`
 * salen con `hero` ya calculado (clases, velo legible e imagen), antes de guardarse en la caché.
 * El esqueleto del HTML usa lo mismo, así React y el primer pintado coinciden.
 */
import { branchHeroImage, type PublicBranch, type PublicHero, type PublicSite } from '@shared/public-site';
import { resolveHero } from '@shared/site-hero';
import { parseHeroStyle, type HeroStyle } from '@shared/site-theme';
import type { TenantCompany } from '@shared/tenant';

export function publicHero(
  company: TenantCompany,
  image: string | null,
  style: HeroStyle,
  defaultShowLogo: boolean,
): PublicHero {
  return {
    ...resolveHero(company.siteTemplate, {
      image: Boolean(image),
      style,
      primary: company.primaryColor,
      defaultShowLogo,
    }),
    image_path: image,
  };
}

export function withSiteHero(company: TenantCompany, site: Omit<PublicSite, 'hero'>): PublicSite {
  return { ...site, hero: publicHero(company, site.company.hero_image_path, company.siteHero, true) };
}

export function withBranchHero(
  company: TenantCompany,
  data: Omit<PublicBranch, 'hero'>,
  companyHero: string | null | undefined,
): PublicBranch {
  const image = branchHeroImage(data.branch, companyHero);
  return { ...data, hero: publicHero(company, image, parseHeroStyle(data.branch.header), false) };
}

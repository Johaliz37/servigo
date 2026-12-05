import { describe, expect, it } from 'vitest';
import { brandCssVariables } from './color';
import { companyProfileSchema } from './content';
import {
  DEFAULT_HERO_STYLE,
  DEFAULT_SITE_TEMPLATE,
  isSiteTemplate,
  parseHeroStyle,
  parseSiteTheme,
  SITE_TEMPLATES,
  type HeroStyle,
} from './site-theme';
import { minVeilOpacity, resolveHero } from './site-hero';
import { SITE_TEMPLATE_INFO } from './site-theme-info';
import { toTenantCompany, type CompanyBySlugRow } from './tenant';

describe('fase 14: plantillas del sitio', () => {
  it('hay al menos 3 plantillas, cada una con nombre y descripción', () => {
    expect(SITE_TEMPLATES.length).toBeGreaterThanOrEqual(3);
    for (const t of SITE_TEMPLATES) {
      expect(SITE_TEMPLATE_INFO[t].label).not.toBe('');
      expect(SITE_TEMPLATE_INFO[t].description).not.toBe('');
    }
  });

  it('parseSiteTheme acepta las plantillas conocidas y cae en la clásica con cualquier otra cosa', () => {
    expect(parseSiteTheme({ template: 'bold' }).template).toBe('bold');
    expect(parseSiteTheme({ template: 'neon' }).template).toBe(DEFAULT_SITE_TEMPLATE);
    expect(parseSiteTheme(null)).toEqual({ template: 'classic', hero: DEFAULT_HERO_STYLE });
    expect(parseSiteTheme('bold').template).toBe('classic');
    expect(isSiteTemplate('elegant')).toBe(true);
    expect(isSiteTemplate('Elegant')).toBe(false);
  });

  it('el tenant lleva la plantilla; filas antiguas sin site_theme usan la clásica', () => {
    const row: CompanyBySlugRow = {
      id: 'c1',
      slug: 'demo',
      name: 'Demo',
      status: 'active',
      timezone: 'America/Bogota',
      currency: 'COP',
      locale: 'es-CO',
      branding: { logo_path: null, favicon_path: null, primary_color: null, secondary_color: null },
      seo: null,
    };
    expect(toTenantCompany(row, 'http://sb').siteTemplate).toBe('classic');
    const fresh = { ...row, branding: { ...row.branding, site_theme: { template: 'fresh' } } };
    expect(toTenantCompany(fresh, 'http://sb').siteTemplate).toBe('fresh');
    expect(toTenantCompany(row, 'http://sb').logoWideUrl).toBeNull();
    const wide = { ...row, branding: { ...row.branding, logo_wide_path: 'c1/company/w.webp' } };
    expect(toTenantCompany(wide, 'http://sb').logoWideUrl).toBe(
      'http://sb/storage/v1/object/public/media/c1/company/w.webp',
    );
  });

  it('el formulario del perfil valida la plantilla', () => {
    const field = companyProfileSchema.shape.site_theme;
    expect(field.safeParse({ template: 'elegant' }).success).toBe(true);
    expect(field.safeParse({ template: 'neon' }).success).toBe(false);
    expect(field.safeParse(undefined).success).toBe(true);
  });

  it('portada: sin foto el fondo es de marca; Elegante pone la foto a un lado', () => {
    const r = (t: Parameters<typeof resolveHero>[0], image: boolean, style?: Partial<HeroStyle>) =>
      resolveHero(t, { image, style: { ...DEFAULT_HERO_STYLE, ...style }, primary: '#1A56B0' });
    expect(r('classic', false).section).toContain('hero-brand');
    expect(r('classic', false).invertCta).toBe(true);
    expect(r('classic', true).section).not.toContain('hero-brand');
    expect(r('bold', true).h1).toContain('uppercase');
    expect(r('elegant', true).split).toBe(true);
    expect(r('elegant', true, { layout: 'background' }).split).toBe(false);
    expect(r('classic', true, { layout: 'split' }).split).toBe(true);
    expect(r('fresh', false).actions).toContain('justify-center');
    // Alineación y posición elegidas ganan a las de la plantilla.
    const custom = r('classic', true, { text_align: 'right', text_position: 'top' });
    expect(custom.inner).toContain('items-end');
    expect(custom.inner).toContain('justify-start');
    expect(r('bold', true, { image_effect: 'zoom' }).image).toBe('hero-zoom');
  });

  it('velo mínimo: el texto directo llega a 4.5:1 sobre el peor píxel posible', () => {
    // Velo negro con texto blanco sobre una foto blanca: hace falta algo más de la mitad.
    const black = minVeilOpacity('#000000', '#ffffff');
    expect(black).toBeGreaterThan(0.45);
    expect(black).toBeLessThan(0.6);
    // Velo blanco con texto oscuro sobre una foto negra.
    expect(minVeilOpacity('#ffffff', '#0a0a0a')).toBeGreaterThan(0.4);
    // Un color medio que no llega nunca: tope 0.9.
    expect(minVeilOpacity('#777777', '#ffffff')).toBe(0.9);
  });

  it('texto directo: el velo nunca baja del mínimo; con tarjeta se respeta lo elegido', () => {
    const style = { ...DEFAULT_HERO_STYLE, overlay_opacity: 0.1 };
    const plain = resolveHero('classic', { image: true, style });
    expect(plain.veil).toBe(`rgb(0 0 0 / ${minVeilOpacity('#000000', '#ffffff')})`);
    expect(plain.text).toContain('text-shadow');

    const card = resolveHero('classic', { image: true, style: { ...style, text_style: 'card' } });
    expect(card.veil).toBe('rgb(0 0 0 / 0.1)');
    expect(card.text).toContain('bg-background/95');
    expect(card.overlay).toBe(false);

    // Sin velo y texto directo: velo desvanecido solo detrás del texto.
    const none = resolveHero('classic', { image: true, style: { ...style, overlay: 'none' } });
    expect(none.veil).toMatch(/^linear-gradient\(to top, rgb\(0 0 0 \//);
    // Sin velo y cristal: la foto queda nítida, sin velo.
    expect(
      resolveHero('classic', { image: true, style: { ...style, overlay: 'none', text_style: 'glass' } }).veil,
    ).toBeNull();
  });

  it('velo blanco → texto oscuro; color de marca → el texto que más contrasta', () => {
    const white = resolveHero('classic', { image: true, style: { ...DEFAULT_HERO_STYLE, overlay: 'white' } });
    expect(white.section).toContain('text-neutral-950');
    const brand = resolveHero('classic', {
      image: true,
      style: { ...DEFAULT_HERO_STYLE, overlay: 'brand', overlay_mode: 'fade' },
      primary: '#1A56B0',
    });
    expect(brand.section).toContain('text-white');
    expect(brand.veil).toContain('rgb(26 86 176 /');
  });

  it('parseHeroStyle: valores desconocidos → por defecto; opacidad acotada', () => {
    expect(parseHeroStyle(null)).toEqual(DEFAULT_HERO_STYLE);
    const s = parseHeroStyle({
      overlay: 'neon',
      overlay_opacity: 3,
      overlay_color: 'red',
      show_logo: true,
      text_style: 'card',
    });
    expect(s.overlay).toBe('dark');
    expect(s.overlay_opacity).toBe(0.9);
    expect(s.overlay_color).toBeNull();
    expect(s.show_logo).toBe(true);
    expect(s.text_style).toBe('card');
    // El encabezado antiguo de una sede (solo overlay_opacity) sigue valiendo.
    expect(parseHeroStyle({ title: 'X', overlay_opacity: 0.6 }).overlay_opacity).toBe(0.6);
  });

  it('--brand-accent: el secundario si hay, si no el primario; nada sin colores', () => {
    expect(brandCssVariables('#1A56B0', '#E3262E')['--brand-accent']).toBe(
      brandCssVariables('#E3262E', null)['--primary'],
    );
    expect(brandCssVariables('#1A56B0', null)['--brand-accent']).toBe(brandCssVariables('#1A56B0', null)['--primary']);
    expect(brandCssVariables(null, null)).toEqual({});
  });
});

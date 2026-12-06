import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../color';
import { colorScale, footerColor, mix, normalizeHex, onColor, siteVars, siteVarsStyle } from './colors';
import { applyTheme, defaultSiteConfig, resolveBrand, setColorMode } from './defaults';
import { FONTS, fontStack } from './fonts';
import { isSiteImagePath, parseSiteConfig, parseSitePlan, TEXT_LIMITS } from './parse';
import { siteConfigSchema, siteExportSchema } from './schema';
import {
  effectiveHeaderStyle,
  isSectionVisible,
  layoutSections,
  menuItems,
  sectionAnchor,
  visibleSections,
  type SectionContext,
} from './sections';
import { markdownToPlain } from './markdown';
import { daysOf, initials, paragraphs, parseEvents, parseHours, parseTeam, weekdayIn } from './text';
import { NEUTRALS, THEMES } from './themes';
import { FONT_IDS, galleryLimit, SECTION_INFO, SECTION_TYPES, THEME_IDS, type SiteConfig } from './types';

// --- Copia literal de las funciones de color de docs/constructor/constructor-referencia.html ---
const refRgb = (h: string) => {
  h = String(h).replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const n = parseInt(h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const refHex = (a: number[]) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const refMix = (a: string, b: string, t: number) => {
  const x = refRgb(a),
    y = refRgb(b);
  return refHex(x.map((v, i) => v + (y[i]! - v) * t));
};
const refLum = (h: string) => {
  const [r, g, b] = refRgb(h).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const refEscalas = (b: string, fondo: string) => ({
  base: b,
  oscura: refMix(b, '#000', 0.4),
  clara: refMix(b, '#fff', 0.35),
  suave: refMix(b, '#fff', 0.92),
  suaveOscura: refMix(b, fondo, 0.8),
});
const refPie = (c2: string, oscuro: boolean) =>
  oscuro ? refMix(c2, '#000', 0.5) : refLum(c2) < 0.2 ? c2 : refMix(c2, '#000', 0.55);
// ------------------------------------------------------------------------------------------------

const SAMPLE_COLORS = [
  '#2bb3c0',
  '#0b2a3f',
  '#f4d58d',
  '#d98c3a',
  '#8e2f3c',
  '#1f6feb',
  '#0f172a',
  '#3f7d3a',
  '#5c3a21',
  '#e9b949',
  '#ffffff',
  '#000000',
  '#777777',
];

const ctx = (over: Partial<SectionContext> = {}): SectionContext => ({
  plan: 'pro',
  hasBranch: true,
  branchCount: 1,
  ...over,
});

const COMPANY = '11111111-2222-4333-8444-555555555555';
const OTHER = '99999999-2222-4333-8444-555555555555';
const img = (company = COMPANY) => `${company}/site/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee-0123456789ab.webp`;

describe('fase 14: colores del constructor (espec. §6)', () => {
  it('mezcla, escalas, texto encima y pie coinciden con la referencia', () => {
    for (const c of SAMPLE_COLORS) {
      expect(mix(c, '#ffffff', 0.35)).toBe(refMix(c, '#fff', 0.35));
      const ref = refEscalas(c, '#071c2a');
      expect(colorScale(c, '#071c2a')).toEqual({
        base: ref.base,
        dark: ref.oscura,
        light: ref.clara,
        soft: ref.suave,
        softDark: ref.suaveOscura,
      });
      expect(footerColor(c, 'dark')).toBe(refPie(c, true));
      expect(footerColor(c, 'light')).toBe(refPie(c, false));
    }
  });

  it('valores conocidos del tema Marea', () => {
    const s = colorScale('#2bb3c0', '#071c2a');
    expect(s.dark).toBe('#1a6b73');
    expect(s.light).toBe('#75ced6');
    // Turquesa de Marea: la referencia ponía texto blanco (2,6:1); el más legible es el oscuro.
    expect(onColor('#2bb3c0')).toBe('#1c1b19');
    expect(onColor('#0b2a3f')).toBe('#ffffff');
    expect(onColor('#f4d58d')).toBe('#1c1b19');
    expect(footerColor('#0b2a3f', 'dark')).toBe('#061520');
  });

  it('el texto sobre un color es el de mayor contraste (≥ 4,5:1 en los colores de los temas)', () => {
    for (const c of SAMPLE_COLORS) {
      const fg = onColor(c);
      const other = fg === '#ffffff' ? '#1c1b19' : '#ffffff';
      expect(contrastRatio(c, fg)!).toBeGreaterThanOrEqual(contrastRatio(c, other)!);
    }
    for (const t of Object.values(THEMES)) {
      for (const c of [t.brand.primary, t.brand.secondary, t.colors.accent]) {
        expect(contrastRatio(c, onColor(c))!).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('normalizeHex acepta #rgb y #rrggbb, y rechaza lo demás', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex(' #2BB3C0 ')).toBe('#2bb3c0');
    for (const bad of ['red', '#12345', 'url(x)', '#1234567', 12, null]) expect(normalizeHex(bad)).toBeNull();
  });

  it('siteVars emite todas las variables de la espec. y depende del modo', () => {
    const { config, brand } = applyTheme(defaultSiteConfig({ name: 'X' }), 'marea');
    const v = siteVars(config, brand);
    const expected = [
      '--w-fondo',
      '--w-fondo-2',
      '--w-fondo-tarjeta',
      '--w-texto',
      '--w-tenue',
      '--w-linea',
      '--w-radio',
      '--w-radio-btn',
      '--w-radio-foto',
      '--w-fuente',
      '--w-fuente-titulo',
      '--w-peso-titulo',
      '--w-tracking-titulo',
      '--w-c1-texto',
      '--w-c1-fondo',
      '--w-pie',
      '--w-sobre-pie',
    ];
    for (const k of ['c1', 'c2', 'c3'])
      expected.push(
        `--w-${k}`,
        `--w-sobre-${k}`,
        `--w-${k}-oscura`,
        `--w-${k}-clara`,
        `--w-${k}-suave`,
        `--w-${k}-suave-oscura`,
      );
    expect(Object.keys(v).sort()).toEqual(expected.sort());
    expect(v['--w-c1']).toBe('#2bb3c0');
    expect(v['--w-c3']).toBe('#f4d58d');
    expect(v['--w-radio-btn']).toBe('999px');
    expect(v['--w-tracking-titulo']).toBe('0.04em');
    expect(v['--w-c1-texto']).toBe(v['--w-c1-clara']);
    expect(v['--w-c1-fondo']).toBe(v['--w-c1-suave-oscura']);
    expect(v['--w-pie']).toBe('#061520');
    expect(v['--w-fuente-titulo']).toBe(fontStack('serif'));

    const light = siteVars(setColorMode(config, 'light'), brand);
    expect(light['--w-c1-texto']).toBe(light['--w-c1-oscura']);
    expect(light['--w-c1-fondo']).toBe(light['--w-c1-suave']);
    // Secundario oscuro (luminancia < 0.2) en modo claro: el pie es el secundario.
    expect(light['--w-pie']).toBe('#0b2a3f');
  });

  it('siteVarsStyle no deja cerrar el atributo style', () => {
    expect(siteVarsStyle({ '--a': '#fff', '--b': 'x";<script>' })).toBe('--a:#fff;--b:xscript');
  });
});

describe('fase 14: temas y fuentes', () => {
  it('los 4 temas de la espec. pasan el esquema y usan fuentes del sistema', () => {
    expect(THEME_IDS).toEqual(['nocturno', 'marea', 'claro', 'huerta']);
    for (const id of THEME_IDS) {
      const { config, brand } = applyTheme(defaultSiteConfig({ name: 'X' }), id);
      expect(siteConfigSchema.safeParse(config).success).toBe(true);
      expect(config.theme).toBe(id);
      expect(config.header.style).toBe(THEMES[id].header);
      expect(brand).toEqual(THEMES[id].brand);
    }
    expect(THEMES.marea.typography.uppercaseH2).toBe(true);
    expect(THEMES.huerta.header).toBe('centered');
    for (const id of FONT_IDS) {
      expect(FONTS[id].label).not.toBe('');
      // Nada de fuentes web: ninguna URL ni @import.
      expect(FONTS[id].stack).not.toMatch(/url\(|@import|https?:/);
      expect(FONTS[id].stack).toMatch(/(sans-serif|serif|monospace)$/);
    }
  });

  it('cambiar el modo pone los neutros de ese modo y suelta el tema', () => {
    const c = setColorMode(defaultSiteConfig({ name: 'X' }), 'dark');
    expect(c.theme).toBeNull();
    expect(c.colors).toMatchObject({ mode: 'dark', ...NEUTRALS.dark });
  });

  it('resolveBrand usa los colores de la empresa o, si faltan, los del tema por defecto', () => {
    expect(resolveBrand('#1F4E79', '#F2A93B')).toEqual({ primary: '#1f4e79', secondary: '#f2a93b' });
    expect(resolveBrand(null, 'nope')).toEqual(THEMES.claro.brand);
  });
});

describe('fase 14: configuración por defecto y parser', () => {
  it('la configuración por defecto trae todas las secciones una vez y pasa el esquema', () => {
    const c = defaultSiteConfig({ name: 'Barbería Demo', description: 'Cortes clásicos' });
    expect(c.sections.map((s) => s.type).sort()).toEqual([...SECTION_TYPES].sort());
    expect(c.sections[0]).toMatchObject({ type: 'hero', title: 'Barbería Demo', subtitle: 'Cortes clásicos' });
    expect(c.sections.find((s) => s.type === 'about')?.enabled).toBe(false);
    expect(siteConfigSchema.safeParse(c).success).toBe(true);
  });

  it('el texto general de «Acerca de» pasa a «Sobre nosotros»', () => {
    const c = defaultSiteConfig({ name: 'Spa', about: { title: 'Quiénes somos', body: 'Hola.' } });
    expect(c.sections.find((s) => s.type === 'about')).toMatchObject({
      enabled: true,
      title: 'Quiénes somos',
      body: 'Hola.',
    });
  });

  it('una configuración válida sobrevive el viaje de ida y vuelta', () => {
    const { config } = applyTheme(defaultSiteConfig({ name: 'X' }), 'huerta');
    const withImages: SiteConfig = {
      ...config,
      sections: config.sections.map((s) =>
        s.type === 'gallery' ? { ...s, images: [img(), img()] } : s.type === 'hero' ? { ...s, image: img() } : s,
      ),
    };
    expect(parseSiteConfig(JSON.parse(JSON.stringify(withImages)), { companyId: COMPANY })).toEqual(withImages);
  });

  it('entradas hostiles o rotas caen en valores seguros', () => {
    for (const raw of [null, undefined, 'x', 42, [], { sections: 'no' }]) {
      const c = parseSiteConfig(raw, { name: 'Demo' });
      expect(siteConfigSchema.safeParse(c).success).toBe(true);
      expect(c.sections[0]?.title).toBe('Demo');
    }
    const c = parseSiteConfig(
      {
        theme: 'neon',
        colors: { mode: 'sepia', background: 'red;}</style>', text: '#FFF', accent: 'url(javascript:1)' },
        typography: {
          heading: 'Comic Sans',
          headingWeight: 1234,
          headingTracking: '0.5',
          radiusCard: -3,
          radiusButton: 999,
          radiusPhoto: '12',
        },
        header: { style: 'flotante', ctaLabel: 'x'.repeat(500), tagline: 'Spa\u0000\u0007' },
        footer: { style: 'columns', showLegal: 'si' },
        sections: [
          { type: 'hero', menu: 'Inicio', title: '<b>Hola</b>', image: 'https://evil.example/x.png' },
          { type: 'hero', title: 'duplicada' },
          { type: 'script', title: 'no existe' },
          { type: 'gallery', enabled: true, images: [img(), img(OTHER), 'data:image/png;base64,xx', 7] },
          { type: 'about', image: img(OTHER), body: 'a\r\nb' },
        ],
      },
      { companyId: COMPANY },
    );
    expect(c.theme).toBe('claro');
    expect(c.colors.mode).toBe('light');
    expect(c.colors.background).toBe('#ffffff');
    expect(c.colors.text).toBe('#ffffff');
    expect(c.colors.accent).toBe(THEMES.claro.colors.accent);
    expect(c.typography).toMatchObject({
      heading: THEMES.claro.typography.heading,
      headingWeight: 900,
      headingTracking: 0.2,
      radiusCard: 0,
      radiusButton: 999,
      radiusPhoto: 12,
    });
    expect(c.header.style).toBe('compact');
    expect(c.header.ctaLabel).toHaveLength(TEXT_LIMITS.button);
    expect(c.header.tagline).toBe('Spa');
    expect(c.footer.showLegal).toBe(true);
    const types = c.sections.map((s) => s.type);
    expect(types.slice(0, 3)).toEqual(['hero', 'gallery', 'about']);
    expect(new Set(types).size).toBe(SECTION_TYPES.length);
    const hero = c.sections[0]!;
    expect(hero).toMatchObject({ menu: '', title: '<b>Hola</b>', image: null });
    expect(c.sections[1]!.images).toEqual([img()]);
    expect(c.sections[2]).toMatchObject({ image: null, body: 'a\nb' });
    // Las que faltaban se añaden apagadas.
    expect(c.sections.slice(3).every((s) => !s.enabled)).toBe(true);
    expect(siteConfigSchema.safeParse(c).success).toBe(true);
  });

  it('el tema puede quedar en null (personalizado)', () => {
    expect(parseSiteConfig({ theme: null }).theme).toBeNull();
  });

  it('isSiteImagePath solo acepta imágenes del constructor de la empresa', () => {
    expect(isSiteImagePath(img(), COMPANY)).toBe(true);
    expect(isSiteImagePath(img(), OTHER)).toBe(false);
    expect(isSiteImagePath(img())).toBe(true);
    expect(isSiteImagePath(img().replace('/site/', '/catalog/'))).toBe(false);
    expect(isSiteImagePath(`../${img()}`)).toBe(false);
  });

  it('plan: basic por defecto', () => {
    expect(parseSitePlan('pro')).toBe('pro');
    expect(parseSitePlan('gold')).toBe('basic');
    expect(galleryLimit('basic')).toBe(6);
    expect(galleryLimit('pro')).toBe(9);
  });

  it('el JSON exportado se valida con su esquema', () => {
    const data = {
      format: 'servigo-site',
      version: 1,
      brand: { name: 'Demo', primaryColor: '#1f4e79', secondaryColor: '#f2a93b' },
      config: defaultSiteConfig({ name: 'Demo' }),
    };
    expect(siteExportSchema.safeParse(data).success).toBe(true);
    expect(siteExportSchema.safeParse({ ...data, brand: { ...data.brand, primaryColor: 'blue' } }).success).toBe(false);
    const dup = { ...data.config, sections: [data.config.sections[0], data.config.sections[0]] };
    expect(siteConfigSchema.safeParse(dup).success).toBe(false);
  });
});

describe('fase 14: secciones visibles, menú y encabezado (espec. §3–4)', () => {
  const base = defaultSiteConfig({ name: 'X' });
  const all: SiteConfig = { ...base, sections: base.sections.map((s) => ({ ...s, enabled: true })) };

  it('las secciones Pro se ocultan en Básica sin perder su contenido', () => {
    const pro = visibleSections(all, ctx()).map((s) => s.type);
    const basic = visibleSections(all, ctx({ plan: 'basic' })).map((s) => s.type);
    for (const t of SECTION_TYPES.filter((t) => SECTION_INFO[t].pro)) {
      expect(pro).toContain(t);
      expect(basic).not.toContain(t);
    }
    expect(all.sections.find((s) => s.type === 'cta')?.title).not.toBe('');
  });

  it('sin sede como contexto se ocultan las secciones de sede; «Sedes» solo con 2 o más', () => {
    const home = visibleSections(all, ctx({ hasBranch: false, branchCount: 3 })).map((s) => s.type);
    for (const t of ['services', 'products', 'featured', 'booking', 'sponsors', 'map'] as const)
      expect(home).not.toContain(t);
    expect(home).toContain('branches');
    expect(visibleSections(all, ctx({ branchCount: 1 })).map((s) => s.type)).not.toContain('branches');
  });

  it('las secciones conectadas sin datos no se muestran', () => {
    const s = all.sections.find((x) => x.type === 'sponsors')!;
    expect(isSectionVisible(s, ctx({ empty: new Set(['sponsors']) }))).toBe(false);
    expect(isSectionVisible(s, ctx())).toBe(true);
    expect(isSectionVisible({ ...s, enabled: false }, ctx())).toBe(false);
  });

  it('el menú sigue el orden y la visibilidad, sin la portada ni etiquetas vacías', () => {
    const reordered: SiteConfig = {
      ...all,
      sections: [
        { ...all.sections.find((s) => s.type === 'hero')!, menu: 'Inicio' },
        all.sections.find((s) => s.type === 'contact')!,
        { ...all.sections.find((s) => s.type === 'services')!, menu: '  ' },
        { ...all.sections.find((s) => s.type === 'hours')!, enabled: false },
        all.sections.find((s) => s.type === 'team')!,
      ],
    };
    expect(menuItems(visibleSections(reordered, ctx()))).toEqual([
      { type: 'contact', label: 'Contacto', href: '#s-contact' },
      { type: 'team', label: 'Equipo', href: '#s-team' },
    ]);
    expect(menuItems(visibleSections(reordered, ctx({ plan: 'basic' })))).toEqual([
      { type: 'contact', label: 'Contacto', href: '#s-contact' },
    ]);
    expect(sectionAnchor('map')).toBe('s-map');
  });

  it('los fondos alternan sin contar la portada ni el CTA', () => {
    const v = visibleSections(all, ctx()).filter((s) =>
      ['hero', 'about', 'cta', 'services', 'products'].includes(s.type),
    );
    expect(layoutSections(v).map((x) => [x.section.type, x.alt])).toEqual([
      ['hero', false],
      ['about', false],
      ['services', true],
      ['cta', false],
      ['products', false],
    ]);
  });

  it('el encabezado transparente pasa a compacto si la página no empieza por la portada', () => {
    const v = visibleSections(all, ctx());
    expect(effectiveHeaderStyle('transparent', v)).toBe('transparent');
    expect(effectiveHeaderStyle('transparent', v.slice(1))).toBe('compact');
    expect(effectiveHeaderStyle('centered', v.slice(1))).toBe('centered');
  });
});

describe('fase 14: textos de las secciones', () => {
  it('párrafos, eventos y equipo', () => {
    expect(paragraphs('Uno\nsigue\n\n  \nDos\n')).toEqual(['Uno\nsigue', 'Dos']);
    expect(parseEvents('14 feb | Cena | Menú para dos\nViernes | Parrillada')).toEqual([
      { date: '14 feb', title: 'Cena', description: 'Menú para dos' },
      { date: 'Viernes', title: 'Parrillada', description: '' },
    ]);
    expect(parseTeam('Rosa Valencia | Fundadora\nándrés')).toEqual([
      { name: 'Rosa Valencia', role: 'Fundadora', initials: 'RV' },
      { name: 'ándrés', role: '', initials: 'Á' },
    ]);
    expect(initials('  ')).toBe('');
  });

  it('el horario reconoce días sueltos, abreviados y rangos, y marca hoy y cerrado', () => {
    expect(daysOf('Miércoles')).toEqual([3]);
    expect(daysOf('Sáb')).toEqual([6]);
    expect(daysOf('Lunes a viernes')).toEqual([1, 2, 3, 4, 5]);
    expect(daysOf('Lun - Vie')).toEqual([1, 2, 3, 4, 5]);
    expect(daysOf('Viernes a lunes')).toEqual([5, 6, 0, 1]);
    expect(daysOf('Sábados y domingos')).toEqual([6, 0]);
    expect(daysOf('Festivos')).toEqual([]);
    const rows = parseHours('Lunes | Cerrado\nMartes a sábado | 9:00 – 18:00\nDomingo', 3);
    expect(rows).toEqual([
      { label: 'Lunes', hours: 'Cerrado', closed: true, today: false },
      { label: 'Martes a sábado', hours: '9:00 – 18:00', closed: false, today: true },
      { label: 'Domingo', hours: '', closed: false, today: false },
    ]);
    expect(parseHours('Lunes | 8–5', null)[0]!.today).toBe(false);
  });

  it('el Markdown de «Acerca de» pasa a texto plano conservando los párrafos', () => {
    const md = [
      '## Desde 2010',
      '',
      'Somos **expertos** en [spa](https://x.test) y _calma_.',
      '',
      '- Masajes',
      '- `Faciales`',
      '',
      '![foto](a.png)',
      '',
      '',
      '> Cita',
    ].join(String.fromCharCode(13, 10));
    const expected = ['Desde 2010', '', 'Somos expertos en spa y calma.', '', '• Masajes', '• Faciales', '', 'Cita'];
    expect(markdownToPlain(md).split(String.fromCharCode(10))).toEqual(expected);
  });

  it('weekdayIn usa la zona horaria de la empresa', () => {
    // 2026-12-07 03:00 UTC = domingo 6 en Bogotá (UTC-5) y lunes 7 en UTC.
    const d = new Date('2026-12-07T03:00:00Z');
    expect(weekdayIn('America/Bogota', d)).toBe(0);
    expect(weekdayIn('UTC', d)).toBe(1);
    expect(weekdayIn('No/Existe', d)).toBeNull();
  });
});

/**
 * Cálculo de las portadas (fase 14 §6, D32): `resolveHero` y el velo mínimo legible. Lo usan
 * el Worker (esqueleto y `hero` de las lecturas públicas) y la vista previa del panel. Va
 * aparte de `site-theme.ts` para que no viaje en el JS del sitio público (presupuesto D27):
 * el navegador recibe la portada ya resuelta.
 */
import { contrastRatio, parseHex, readableForeground, relativeLuminance, WHITE } from './color';
import { DEFAULT_HERO_STYLE, type HeroStyle, type ResolvedHero, type SiteTemplate } from './site-theme';

/** Contraste mínimo del texto sobre la portada (WCAG AA, texto normal: subtítulo y dirección). */
export const HERO_MIN_CONTRAST = 4.5;

/**
 * Opacidad mínima del velo `veil` para que el texto `text` cumpla 4.5:1 sobre **cualquier** foto:
 * se calcula contra el peor píxel posible (blanco bajo texto claro, negro bajo texto oscuro).
 * Si ni con 0.9 se llega (colores medios), devuelve 0.9.
 */
export function minVeilOpacity(veil: string, text: string): number {
  const v = parseHex(veil);
  if (!v || !parseHex(text)) return 0.9;
  const worst = (relativeLuminance(text) ?? 0) > 0.5 ? 255 : 0;
  for (let i = 0; i <= 90; i++) {
    const a = i / 100;
    const mix = v.map((c) => Math.round(a * c + (1 - a) * worst));
    const hex = '#' + mix.map((c) => c.toString(16).padStart(2, '0')).join('');
    if ((contrastRatio(text, hex) ?? 0) >= HERO_MIN_CONTRAST) return a;
  }
  return 0.9;
}

interface TemplateHero {
  frame: string;
  align: 'left' | 'center' | 'right';
  position: 'top' | 'center' | 'bottom';
  text: string;
  h1: string;
  eyebrow: string | null;
  split: boolean;
}

const TEMPLATE_HERO: Record<SiteTemplate, TemplateHero> = {
  classic: {
    frame: 'mx-auto flex min-h-[22rem] max-w-6xl flex-col gap-5 px-4 py-12 sm:min-h-[28rem] sm:py-16',
    align: 'left',
    position: 'bottom',
    text: 'max-w-2xl space-y-3',
    h1: 'font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl',
    eyebrow: null,
    split: false,
  },
  bold: {
    frame: 'mx-auto flex min-h-[26rem] max-w-6xl flex-col gap-6 px-4 py-14 sm:min-h-[34rem] sm:py-20',
    align: 'left',
    position: 'bottom',
    text: 'max-w-3xl space-y-4',
    h1: 'font-display text-5xl leading-[0.95] font-black tracking-tight text-balance uppercase sm:text-7xl lg:text-8xl',
    eyebrow: 'block h-1.5 w-16 bg-[var(--brand-accent-or-primary)]',
    split: false,
  },
  elegant: {
    frame: 'mx-auto flex min-h-[22rem] max-w-6xl flex-col gap-5 px-4 py-12 sm:min-h-[28rem] sm:py-16',
    align: 'center',
    position: 'center',
    text: 'max-w-2xl space-y-4',
    h1: 'font-display text-4xl leading-tight font-normal tracking-tight text-balance sm:text-6xl lg:text-7xl',
    eyebrow: 'block h-px w-14 bg-current',
    split: true,
  },
  fresh: {
    frame: 'mx-auto flex min-h-[22rem] max-w-5xl flex-col gap-6 px-4 py-14 sm:min-h-[28rem]',
    align: 'center',
    position: 'center',
    text: 'max-w-2xl space-y-3',
    h1: 'font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl',
    eyebrow: null,
    split: false,
  },
};

// Clases literales (Tailwind las encuentra al escanear este archivo).
const ALIGN = {
  left: { inner: 'items-start', text: 'text-left', actions: 'justify-start', eyebrow: '' },
  center: { inner: 'items-center', text: 'text-center', actions: 'justify-center', eyebrow: 'mx-auto' },
  right: { inner: 'items-end', text: 'text-right', actions: 'justify-end', eyebrow: 'ml-auto' },
} as const;
const POSITION = { top: 'justify-start', center: 'justify-center', bottom: 'justify-end' } as const;
const EFFECT = { sharp: '', zoom: 'hero-zoom', blur: 'hero-blur' } as const;
const ROW = 'flex flex-wrap gap-3 pt-2';
const CARD = 'rounded-[calc(var(--radius)+0.5rem)] p-6 shadow-lg sm:p-8';

function rgba(hex: string, a: number): string {
  const [r, g, b] = parseHex(hex) ?? [0, 0, 0];
  return `rgb(${r} ${g} ${b} / ${Number(a.toFixed(2))})`;
}

function veilBackground(
  color: string,
  a: number,
  mode: HeroStyle['overlay_mode'],
  align: keyof typeof ALIGN,
  position: keyof typeof POSITION,
): string {
  const full = rgba(color, a);
  if (mode === 'solid') return full;
  const clear = rgba(color, 0);
  if (position === 'center' && align === 'center') {
    return `radial-gradient(ellipse at center, ${full} 0%, ${full} 35%, ${clear} 85%)`;
  }
  const dir =
    position === 'bottom' ? 'to top' : position === 'top' ? 'to bottom' : align === 'right' ? 'to left' : 'to right';
  return `linear-gradient(${dir}, ${full} 0%, ${full} 35%, ${clear} 90%)`;
}

/**
 * Clases y velo de una portada: la plantilla da los valores por defecto y `style` (lo que
 * eligió la empresa) los ajusta. Lo usan `Hero` (React), el esqueleto del Worker y la vista
 * previa del panel. Garantía de lectura: con texto directo el velo nunca baja del mínimo para
 * 4.5:1 sobre cualquier foto; con tarjeta o cristal, el fondo del texto ya la da.
 */
export function resolveHero(
  template: SiteTemplate,
  opts: { image: boolean; style?: HeroStyle | null; primary?: string | null; defaultShowLogo?: boolean },
): ResolvedHero {
  const s = opts.style ?? DEFAULT_HERO_STYLE;
  const t = TEMPLATE_HERO[template];
  const align = s.text_align === 'auto' ? t.align : s.text_align;
  const position = s.text_position === 'auto' ? t.position : s.text_position;
  const split = opts.image && (s.layout === 'auto' ? t.split : s.layout === 'split');
  const showLogo = s.show_logo ?? opts.defaultShowLogo ?? false;
  const a = ALIGN[align];
  const image = EFFECT[s.image_effect];
  const base = 'hero relative isolate overflow-hidden';

  // Foto a un lado: el texto va sobre el fondo de la página, sin velo.
  if (split) {
    return {
      section: cn(base, 'bg-background text-foreground'),
      inner: 'mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-14',
      text: cn('max-w-xl', t.text.replace(/max-w-\S+/, ''), a.text, align === 'center' && 'mx-auto'),
      h1: t.h1,
      sub: 'text-lg text-muted-foreground',
      actions: cn(ROW, a.actions),
      eyebrow: t.eyebrow && cn(t.eyebrow.replace('bg-current', 'bg-primary'), a.eyebrow),
      split: true,
      overlay: false,
      invertCta: false,
      image,
      veil: null,
      showLogo,
    };
  }

  const inner = cn(t.frame, a.inner, POSITION[position]);

  // Sin foto: fondo de marca de la plantilla (Elegante: claro).
  if (!opts.image) {
    const light = template === 'elegant' || template === 'fresh';
    return {
      section: cn(
        base,
        template === 'elegant' ? 'bg-background text-foreground' : 'hero-brand',
        template === 'classic' && 'text-primary-foreground',
        template === 'bold' && 'text-white',
        template === 'fresh' && 'text-foreground',
      ),
      inner,
      text: cn(t.text, a.text),
      h1: t.h1,
      sub: light ? 'text-lg text-muted-foreground' : 'text-lg opacity-90',
      actions: cn(ROW, a.actions),
      eyebrow: t.eyebrow && cn(t.eyebrow, a.eyebrow),
      split: false,
      overlay: !light,
      invertCta: template === 'classic',
      image,
      veil: null,
      showLogo,
    };
  }

  // Foto de fondo con el texto encima.
  let overlay = s.overlay;
  let mode = s.overlay_mode;
  if (s.text_style === 'plain' && overlay === 'none') {
    // Texto directo sobre una foto sin velo no se lee siempre: velo suave solo detrás del texto.
    overlay = 'dark';
    mode = 'fade';
  }
  const color =
    overlay === 'dark'
      ? '#000000'
      : overlay === 'white'
        ? '#ffffff'
        : overlay === 'brand'
          ? (opts.primary ?? '#000000')
          : overlay === 'custom'
            ? (s.overlay_color ?? opts.primary ?? '#000000')
            : null;
  const textHex = color ? readableForeground(color) : WHITE;
  const darkText = textHex !== WHITE;
  let opacity = s.overlay_opacity;
  if (color && s.text_style === 'plain') opacity = Math.max(opacity, minVeilOpacity(color, textHex));
  const veil = color && opacity > 0 ? veilBackground(color, opacity, mode, align, position) : null;

  const tone = darkText ? 'text-neutral-950' : 'text-white';
  let text = cn(t.text, a.text);
  let sub = darkText ? 'text-lg text-neutral-800' : 'text-lg text-white/90';
  let buttonsOnOverlay = true;
  if (s.text_style === 'card') {
    text = cn(text, CARD, 'bg-background/95 text-foreground');
    sub = 'text-lg text-muted-foreground';
    buttonsOnOverlay = false;
  } else if (s.text_style === 'glass') {
    text = cn(text, CARD, 'bg-black/60 text-white backdrop-blur-sm');
    sub = 'text-lg text-white/90';
  } else if (!darkText) {
    text = cn(text, '[text-shadow:0_1px_3px_rgb(0_0_0/45%)]');
  }

  return {
    section: cn(base, template === 'bold' ? 'bg-neutral-950' : 'bg-neutral-800', tone),
    inner,
    text,
    h1: t.h1,
    sub,
    actions: cn(ROW, a.actions),
    eyebrow: t.eyebrow && cn(t.eyebrow, a.eyebrow),
    split: false,
    overlay: buttonsOnOverlay,
    invertCta: false,
    image,
    veil,
    showLogo,
  };
}

function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/**
 * Selector de plantilla del sitio público (fase 14, D32). Cada opción se dibuja como una
 * miniatura con los colores y el logo que la empresa está editando (sin guardar), para que
 * compare cómo quedaría su marca en cada una.
 */
import type { CSSProperties } from 'react';
import { CheckIcon } from 'lucide-react';
import { readableForeground } from '@shared/color';
import { SITE_TEMPLATES, type SiteTemplate } from '@shared/site-theme';
import { SITE_TEMPLATE_INFO } from '@shared/site-theme-info';
import { cn } from '@client/lib/utils';

interface Brand {
  primary: string;
  accent: string;
  name: string;
  logoUrl: string | null;
}

const SERIF = "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif";
const BLACK = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";
const ROUNDED = "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Segoe UI', sans-serif";

function Logo({ brand, size = 14, radius = 3 }: { brand: Brand; size?: number; radius?: number }) {
  return brand.logoUrl ? (
    <img
      src={brand.logoUrl}
      alt=""
      style={{ width: size, height: size, borderRadius: radius }}
      className="object-contain"
    />
  ) : (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: brand.primary,
        color: readableForeground(brand.primary),
        fontSize: size * 0.6,
      }}
      className="flex items-center justify-center font-bold"
    >
      {brand.name.charAt(0).toUpperCase()}
    </span>
  );
}

/** Miniatura: header, encabezado y dos tarjetas, con la forma de cada plantilla. */
function Thumb({ template, brand }: { template: SiteTemplate; brand: Brand }) {
  const p = brand.primary;
  const fg = readableForeground(p);
  const card = (style: CSSProperties) => (
    <div style={style} className="flex flex-1 flex-col overflow-hidden">
      <div style={{ height: 26, background: `linear-gradient(135deg, ${p}, ${brand.accent})`, opacity: 0.85 }} />
      <div className="space-y-1 p-1.5">
        <div style={{ height: 4, width: '70%', background: 'currentColor', opacity: 0.7 }} />
        <div style={{ height: 3, width: '45%', background: 'currentColor', opacity: 0.3 }} />
      </div>
    </div>
  );

  if (template === 'bold') {
    const darkCard = (n: string) => (
      <div
        style={{ background: '#222', boxShadow: '0 0 0 1px #fff2' }}
        className="flex flex-1 flex-col overflow-hidden"
      >
        <div style={{ height: 22, background: `linear-gradient(135deg, ${p}, ${brand.accent})`, opacity: 0.85 }} />
        <div className="space-y-1 p-1.5">
          <div style={{ fontSize: 5, color: brand.accent, letterSpacing: '0.1em' }}>{n}</div>
          <div style={{ height: 4, width: '70%', background: '#fff', opacity: 0.8 }} />
        </div>
      </div>
    );
    return (
      <div className="flex h-full flex-col text-white" style={{ background: '#151515' }}>
        <div className="flex items-center gap-1 px-2 py-1.5" style={{ borderBottom: `2px solid ${brand.accent}` }}>
          <Logo brand={brand} radius={0} />
          <span style={{ fontFamily: BLACK, fontSize: 7 }} className="truncate uppercase">
            {brand.name}
          </span>
        </div>
        <div
          className="mx-1.5 mt-1.5 space-y-1 rounded-md px-2 py-2.5"
          style={{ background: `radial-gradient(80% 100% at 90% 0%, ${p}cc, transparent 70%), #0b0b0b` }}
        >
          <div style={{ height: 3, width: 16, background: brand.accent }} />
          <div style={{ fontFamily: BLACK, fontSize: 13, lineHeight: 1 }} className="uppercase">
            Tu sede
          </div>
          <div
            style={{ background: p, color: fg, fontSize: 6, width: 'fit-content', boxShadow: '0 0 0 1px #fff4' }}
            className="px-1.5 py-0.5 font-bold uppercase"
          >
            Reservar
          </div>
        </div>
        <div className="flex gap-1.5 p-2">
          {darkCard('01')}
          {darkCard('02')}
        </div>
      </div>
    );
  }

  if (template === 'elegant') {
    return (
      <div className="flex h-full flex-col text-neutral-800" style={{ background: '#faf7f2' }}>
        <div className="flex items-center gap-1 border-b px-2 py-1.5" style={{ borderColor: '#e8e1d6' }}>
          <Logo brand={brand} />
          <span style={{ fontFamily: SERIF, fontSize: 8 }} className="truncate">
            {brand.name}
          </span>
        </div>
        <div className="grid grid-cols-[1.2fr_1fr] items-center gap-2 px-2 py-2.5">
          <div className="space-y-1">
            <div style={{ height: 1, width: 14, background: p }} />
            <div style={{ fontFamily: SERIF, fontSize: 11, lineHeight: 1.1 }}>Tu sede</div>
            <div
              style={{ background: p, color: fg, fontSize: 5, letterSpacing: '0.12em', width: 'fit-content' }}
              className="rounded-sm px-1.5 py-0.5 uppercase"
            >
              Reservar
            </div>
          </div>
          <div
            style={{
              height: 40,
              borderRadius: '24px 24px 4px 4px',
              background: `linear-gradient(160deg, ${p}, ${brand.accent})`,
              opacity: 0.8,
            }}
          />
        </div>
        <div className="flex flex-1 gap-1.5 px-2 pb-1.5">
          {card({ borderRadius: 4 })}
          {card({ borderRadius: 4 })}
        </div>
        <div style={{ height: 10, background: p }} />
      </div>
    );
  }

  if (template === 'fresh') {
    return (
      <div className="flex h-full flex-col text-neutral-800" style={{ background: `${p}0d` }}>
        <div
          className="m-1.5 mb-1 flex items-center gap-1 rounded-full bg-white px-2 py-1"
          style={{ boxShadow: `0 3px 10px -5px ${p}88` }}
        >
          <Logo brand={brand} radius={7} />
          <span style={{ fontFamily: ROUNDED, fontSize: 8 }} className="truncate font-bold">
            {brand.name}
          </span>
        </div>
        <div
          className="mx-1.5 flex flex-col items-center gap-1 rounded-xl py-3"
          style={{
            background: `radial-gradient(50% 70% at 15% 20%, ${brand.accent}44, transparent 70%), radial-gradient(50% 70% at 90% 90%, ${p}40, transparent 70%), ${p}12`,
          }}
        >
          <div style={{ background: `${p}22`, fontSize: 5 }} className="rounded-full px-1.5 py-px font-bold">
            Servicios
          </div>
          <div style={{ fontFamily: ROUNDED, fontSize: 11 }} className="font-bold">
            Tu sede
          </div>
          <div style={{ background: p, color: fg, fontSize: 6 }} className="rounded-full px-2 py-0.5 font-semibold">
            Reservar
          </div>
        </div>
        <div className="flex gap-1.5 p-2">
          {card({ borderRadius: 10, boxShadow: `0 3px 10px -4px ${p}66` })}
          {card({ borderRadius: 10, boxShadow: `0 3px 10px -4px ${p}66` })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-white text-neutral-800">
      <div className="flex items-center gap-1 border-b px-2 py-1.5">
        <Logo brand={brand} />
        <span style={{ fontSize: 8 }} className="truncate font-semibold">
          {brand.name}
        </span>
      </div>
      <div
        className="space-y-1 px-2 py-3"
        style={{
          color: fg,
          background: `radial-gradient(90% 120% at 100% 0%, ${brand.accent}88, transparent 60%), linear-gradient(135deg, ${p}, ${p})`,
        }}
      >
        <div style={{ fontSize: 11 }} className="font-semibold">
          Tu sede
        </div>
        <div
          style={{ background: fg, color: p, fontSize: 6, width: 'fit-content' }}
          className="rounded px-1.5 py-0.5 font-medium"
        >
          Reservar
        </div>
      </div>
      <div className="flex gap-1.5 p-2">
        {card({ borderRadius: 5, border: '1px solid #e5e5e5' })}
        {card({ borderRadius: 5, border: '1px solid #e5e5e5' })}
      </div>
    </div>
  );
}

export function SiteTemplatePicker({
  value,
  onChange,
  brand,
}: {
  value: SiteTemplate;
  onChange: (template: SiteTemplate) => void;
  brand: Brand;
}) {
  return (
    <div role="radiogroup" aria-label="Plantilla del sitio" className="grid gap-3 sm:grid-cols-2">
      {SITE_TEMPLATES.map((t) => {
        const info = SITE_TEMPLATE_INFO[t];
        const checked = value === t;
        return (
          <label
            key={t}
            className={cn(
              'flex cursor-pointer flex-col overflow-hidden rounded-lg border transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              checked ? 'border-primary ring-1 ring-primary' : 'hover:border-foreground/30',
            )}
          >
            <input
              type="radio"
              name="site_template"
              value={t}
              checked={checked}
              onChange={() => onChange(t)}
              className="sr-only"
            />
            <div aria-hidden className="pointer-events-none h-40 overflow-hidden border-b">
              <Thumb template={t} brand={brand} />
            </div>
            <div className="flex items-start gap-2 p-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-medium">{info.label}</p>
                <p className="text-xs text-muted-foreground">{info.description}</p>
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground/80">Ideal para:</span> {info.goodFor}
                </p>
              </div>
              <span
                aria-hidden
                className={cn(
                  'flex size-5 shrink-0 items-center justify-center rounded-full border',
                  checked && 'border-primary bg-primary text-primary-foreground',
                )}
              >
                {checked && <CheckIcon className="size-3.5" />}
              </span>
            </div>
          </label>
        );
      })}
    </div>
  );
}

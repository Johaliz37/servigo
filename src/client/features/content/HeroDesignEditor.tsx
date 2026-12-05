/**
 * Editor del diseño de una portada (fase 14 §6): imagen (nítida, zoom, desenfocada), velo
 * (ninguno, oscuro, blanco, color de marca u otro; uniforme o desvanecido) y texto (directo,
 * tarjeta o cristal; alineación y posición). La vista previa es el mismo `Hero` del sitio
 * público, con las mismas reglas de lectura (`resolveHero`).
 */
import type { ReactNode } from 'react';
import { readableForeground } from '@shared/color';
import { minVeilOpacity, resolveHero } from '@shared/site-hero';
import type { HeroStyle, SiteTemplate } from '@shared/site-theme';
import { useCompany } from '@client/app/tenant-context';
import { Hero } from '@client/features/public/ui';
import { cn } from '@client/lib/utils';

type Option<T extends string> = [T, string];

function Choice<T extends string>({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string;
  name: string;
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, text]) => (
          <label
            key={v}
            className={cn(
              'cursor-pointer rounded-md border px-2.5 py-1.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              value === v ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            <input
              type="radio"
              name={name}
              value={v}
              checked={value === v}
              onChange={() => onChange(v)}
              className="sr-only"
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

export function HeroDesignEditor({
  name,
  value,
  onChange,
  image,
  title,
  subtitle,
  template,
  defaultShowLogo,
}: {
  /** Prefijo único para los grupos de radios (hay más de un editor por página). */
  name: string;
  value: HeroStyle;
  onChange: (next: HeroStyle) => void;
  image: string | null;
  title: string;
  subtitle?: string;
  template?: SiteTemplate;
  defaultShowLogo: boolean;
}) {
  const company = useCompany();
  const tpl = template ?? company.siteTemplate;
  const set = (patch: Partial<HeroStyle>) => onChange({ ...value, ...patch });
  const resolved = resolveHero(tpl, {
    image: Boolean(image),
    style: value,
    primary: company.primaryColor,
    defaultShowLogo,
  });
  const onImage = Boolean(image) && !resolved.split;

  const veilColor =
    value.overlay === 'dark'
      ? '#000000'
      : value.overlay === 'white'
        ? '#ffffff'
        : value.overlay === 'brand'
          ? (company.primaryColor ?? '#000000')
          : value.overlay === 'custom'
            ? (value.overlay_color ?? company.primaryColor ?? '#000000')
            : null;
  const minimum =
    value.text_style === 'plain' && veilColor ? minVeilOpacity(veilColor, readableForeground(veilColor)) : 0;
  const effective = Math.max(value.overlay_opacity, minimum);

  return (
    <div className="space-y-5">
      <div
        aria-label="Vista previa de la portada"
        data-template={tpl}
        className="public-site pointer-events-none overflow-hidden rounded-lg border [&_.hero>div]:min-h-64 [&_.hero>div]:py-8"
      >
        <Hero
          hero={resolved}
          image={image}
          title={title}
          actions={({ primary, secondary }) => (
            <>
              <span
                className={cn(
                  'inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground',
                  primary,
                )}
              >
                Reservar
              </span>
              <span
                className={cn('inline-flex h-10 items-center rounded-md border px-5 text-sm font-medium', secondary)}
              >
                WhatsApp
              </span>
            </>
          )}
        >
          {({ sub }) => subtitle && <p className={sub}>{subtitle}</p>}
        </Hero>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Choice
          label="Disposición"
          name={`${name}-layout`}
          value={value.layout}
          onChange={(layout) => set({ layout })}
          options={[
            ['auto', 'Según la plantilla'],
            ['background', 'Foto de fondo'],
            ['split', 'Foto a un lado'],
          ]}
        />
        <Choice
          label="Imagen"
          name={`${name}-effect`}
          value={value.image_effect}
          onChange={(image_effect) => set({ image_effect })}
          options={[
            ['sharp', 'Nítida'],
            ['zoom', 'Zoom lento'],
            ['blur', 'Desenfocada'],
          ]}
        />
      </div>
      {!image && <Note>Sube una imagen para usar el velo y los estilos de texto sobre la foto.</Note>}

      {onImage && (
        <div className="space-y-4 rounded-lg border p-3">
          <Choice
            label="Velo sobre la imagen"
            name={`${name}-overlay`}
            value={value.overlay}
            onChange={(overlay) => set({ overlay })}
            options={[
              ['none', 'Ninguno'],
              ['dark', 'Oscuro'],
              ['white', 'Blanco'],
              ['brand', 'Color de marca'],
              ['custom', 'Otro color'],
            ]}
          />
          {value.overlay === 'custom' && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="color"
                value={value.overlay_color ?? company.primaryColor ?? '#000000'}
                onChange={(e) => set({ overlay_color: e.target.value.toUpperCase() })}
                className="h-9 w-12 cursor-pointer rounded-md border bg-transparent p-1"
              />
              Color del velo
            </label>
          )}
          {value.overlay !== 'none' && (
            <>
              <Choice
                label="Forma del velo"
                name={`${name}-mode`}
                value={value.overlay_mode}
                onChange={(overlay_mode) => set({ overlay_mode })}
                options={[
                  ['solid', 'Uniforme'],
                  ['fade', 'Desvanecido desde el texto'],
                ]}
              />
              <div className="space-y-1.5">
                <label htmlFor={`${name}-opacity`} className="text-sm font-medium">
                  Intensidad del velo ({Math.round(effective * 100)} %)
                </label>
                <input
                  id={`${name}-opacity`}
                  type="range"
                  min={0}
                  max={0.9}
                  step={0.05}
                  value={value.overlay_opacity}
                  onChange={(e) => set({ overlay_opacity: Number(e.target.value) })}
                  className="w-full accent-primary"
                />
                {minimum > value.overlay_opacity && (
                  <Note>
                    Con texto directo el velo no baja de {Math.round(minimum * 100)} % para que se lea sobre cualquier
                    foto. Para un velo más suave, pon el texto en tarjeta o cristal.
                  </Note>
                )}
              </div>
            </>
          )}
          {value.overlay === 'none' && value.text_style === 'plain' && (
            <Note>
              Sin velo, el texto directo lleva una sombra suave detrás para que se lea. Si quieres la foto totalmente
              nítida, pon el texto en tarjeta o cristal.
            </Note>
          )}
          <Choice
            label="Texto sobre la imagen"
            name={`${name}-text`}
            value={value.text_style}
            onChange={(text_style) => set({ text_style })}
            options={[
              ['plain', 'Directo'],
              ['card', 'En tarjeta'],
              ['glass', 'Cristal oscuro'],
            ]}
          />
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Choice
          label="Alineación del texto"
          name={`${name}-align`}
          value={value.text_align}
          onChange={(text_align) => set({ text_align })}
          options={[
            ['auto', 'Auto'],
            ['left', 'Izquierda'],
            ['center', 'Centro'],
            ['right', 'Derecha'],
          ]}
        />
        {!resolved.split && (
          <Choice
            label="Posición del texto"
            name={`${name}-position`}
            value={value.text_position}
            onChange={(text_position) => set({ text_position })}
            options={[
              ['auto', 'Auto'],
              ['top', 'Arriba'],
              ['center', 'Centro'],
              ['bottom', 'Abajo'],
            ]}
          />
        )}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={value.show_logo ?? defaultShowLogo}
          onChange={(e) => set({ show_logo: e.target.checked })}
          className="size-4 accent-primary"
        />
        Mostrar el logo sobre el título
      </label>
    </div>
  );
}

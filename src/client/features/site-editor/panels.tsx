/** Pestañas del constructor (espec. §8): Marca, Tema y colores, Tipografía, Encabezado y Pie. */
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { Link } from 'react-router';
import { colorScale } from '@shared/site-builder/colors';
import { applyTheme, setColorMode } from '@shared/site-builder/defaults';
import { FONTS, fontStack } from '@shared/site-builder/fonts';
import { TEXT_LIMITS } from '@shared/site-builder/parse';
import { THEMES } from '@shared/site-builder/themes';
import {
  FONT_IDS,
  THEME_IDS,
  type ColorMode,
  type FooterStyle,
  type HeaderStyle,
  type HeroAlign,
  type SiteConfig,
} from '@shared/site-builder/types';
import { Button } from '@client/components/ui/button';
import { Input } from '@client/components/ui/input';
import { ImageUploader } from '@client/components/media/ImageUploader';
import { cn } from '@client/lib/utils';
import type { SiteDraft } from './draft';
import { AreaField, ColorField, Heading, Hint, RangeField, SelectField, TextField, ToggleField } from './fields';

export type Update = (fn: (d: SiteDraft) => SiteDraft) => void;

export interface PanelProps {
  draft: SiteDraft;
  update: Update;
}

const configUpdater = (update: Update) => (fn: (c: SiteConfig) => SiteConfig) =>
  update((d) => ({ ...d, config: fn(d.config) }));

// ---------------------------------------------------------------------------
// Marca
// ---------------------------------------------------------------------------

export function BrandPanel({ draft, update }: PanelProps) {
  const cfg = configUpdater(update);
  const header = draft.config.header;
  return (
    <>
      <Heading>Identidad</Heading>
      <TextField
        label="Nombre de la empresa"
        value={draft.name}
        maxLength={120}
        onChange={(name) => update((d) => ({ ...d, name }))}
      />
      <TextField
        label="Texto bajo el nombre"
        value={header.tagline}
        maxLength={TEXT_LIMITS.tagline}
        placeholder="Ej.: Barbería, Spa, Consultorio"
        onChange={(tagline) => cfg((c) => ({ ...c, header: { ...c.header, tagline } }))}
      />
      <div className="mb-4">
        <ImageUploader
          value={draft.logoPath}
          onChange={(logoPath) => update((d) => ({ ...d, logoPath }))}
          entity="site"
          label="Logo"
          hint="PNG con fondo transparente. Se ve a 46 px de alto en el encabezado."
        />
      </div>
      {draft.logoPath && (
        <ToggleField
          label="Mostrar el nombre junto al logo"
          checked={header.showNameWithLogo}
          onChange={(showNameWithLogo) => cfg((c) => ({ ...c, header: { ...c.header, showNameWithLogo } }))}
        />
      )}

      <Heading>Datos de contacto</Heading>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <TextField
          label="Teléfono"
          type="tel"
          value={draft.phone}
          onChange={(phone) => update((d) => ({ ...d, phone }))}
        />
        <TextField
          label="WhatsApp"
          type="tel"
          value={draft.whatsapp}
          placeholder="+57 300 123 4567"
          onChange={(whatsapp) => update((d) => ({ ...d, whatsapp }))}
        />
      </div>
      <TextField
        label="Correo"
        type="email"
        value={draft.email}
        onChange={(email) => update((d) => ({ ...d, email }))}
      />
      <Hint>
        Cada sede puede tener su propio teléfono y dirección en{' '}
        <Link to="/admin/sedes" className="underline">
          Sedes
        </Link>
        ; la dirección general está en la pestaña Pie de página.
      </Hint>

      <Heading>Redes sociales</Heading>
      <Hint>
        Se administran en{' '}
        <Link to="/admin/contenido/redes" className="underline">
          Redes sociales
        </Link>{' '}
        y aparecen en Contacto y en el pie.
      </Hint>
    </>
  );
}

// ---------------------------------------------------------------------------
// Tema y colores
// ---------------------------------------------------------------------------

const NEUTRAL_LABELS: [keyof SiteConfig['colors'], string][] = [
  ['background', 'Fondo'],
  ['background2', 'Fondo alterno'],
  ['card', 'Tarjetas'],
  ['line', 'Líneas'],
  ['text', 'Texto'],
  ['muted', 'Texto suave'],
];

export function ThemePanel({ draft, update }: PanelProps) {
  const cfg = configUpdater(update);
  const c = draft.config.colors;
  const scale = colorScale(draft.primary, c.background);
  const setColor = (key: keyof SiteConfig['colors'], value: string) =>
    cfg((conf) => ({ ...conf, colors: { ...conf.colors, [key]: value } }));
  return (
    <>
      <Heading>Tema base</Heading>
      <Hint className="mb-3">
        Un tema fija colores, tipografía, esquinas y encabezado. Después puedes cambiar cada valor.
      </Hint>
      <div className="grid grid-cols-2 gap-2.5">
        {THEME_IDS.map((id) => {
          const t = THEMES[id];
          const on = draft.config.theme === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() =>
                update((d) => {
                  const next = applyTheme(d.config, id);
                  return { ...d, config: next.config, primary: next.brand.primary, secondary: next.brand.secondary };
                })
              }
              className={cn(
                'overflow-hidden rounded-xl border-2 text-left transition-colors',
                on ? 'border-foreground' : 'border-border hover:border-muted-foreground',
              )}
            >
              <span className="flex h-10" aria-hidden>
                {[t.colors.background, t.brand.primary, t.brand.secondary, t.colors.accent].map((color, i) => (
                  <i key={i} className="flex-1" style={{ background: color }} />
                ))}
              </span>
              <b className="block px-2.5 pt-2 text-sm" style={{ fontFamily: fontStack(t.typography.heading) }}>
                {t.label}
              </b>
              <small className="block px-2.5 pb-2.5 text-xs leading-snug text-muted-foreground">{t.description}</small>
            </button>
          );
        })}
      </div>

      <Heading>Modo</Heading>
      <SelectField<ColorMode>
        label="Fondo general"
        value={c.mode}
        onChange={(mode) => cfg((conf) => setColorMode(conf, mode))}
        options={[
          { value: 'light', label: 'Claro' },
          { value: 'dark', label: 'Oscuro' },
        ]}
        hint="Cambiar el modo pone los colores neutros de ese modo."
      />

      <Heading>Colores de marca</Heading>
      <ColorField
        label="Principal · botones y acentos"
        value={draft.primary}
        onChange={(primary) => update((d) => ({ ...d, primary }))}
      />
      <div className="mb-4 flex h-7 overflow-hidden rounded-md" title="Escala derivada automáticamente" aria-hidden>
        {[scale.dark, scale.base, scale.light, scale.soft, scale.softDark].map((color, i) => (
          <i key={i} className="flex-1" style={{ background: color }} />
        ))}
      </div>
      <ColorField
        label="Secundario · bandas y pie"
        value={draft.secondary}
        onChange={(secondary) => update((d) => ({ ...d, secondary }))}
      />
      <ColorField label="Detalle · brillos y sellos" value={c.accent} onChange={(v) => setColor('accent', v)} />

      <Heading>Neutros</Heading>
      <div className="grid gap-x-2 sm:grid-cols-2">
        {NEUTRAL_LABELS.map(([key, label]) => (
          <ColorField key={key} label={label} value={c[key] as string} onChange={(v) => setColor(key, v)} />
        ))}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Tipografía y esquinas
// ---------------------------------------------------------------------------

const FONT_OPTIONS = FONT_IDS.map((id) => ({
  value: id,
  label: FONTS[id].label,
  style: { fontFamily: FONTS[id].stack },
}));

export function TypographyPanel({ draft, update }: PanelProps) {
  const cfg = configUpdater(update);
  const t = draft.config.typography;
  const set = <K extends keyof SiteConfig['typography']>(key: K, value: SiteConfig['typography'][K]) =>
    cfg((c) => ({ ...c, typography: { ...c.typography, [key]: value } }));
  return (
    <>
      <Heading>Fuentes</Heading>
      <Hint className="mb-3">Fuentes del sistema: cargan al instante y no tienen costo.</Hint>
      <SelectField label="Titulares" value={t.heading} onChange={(v) => set('heading', v)} options={FONT_OPTIONS} />
      <SelectField label="Texto" value={t.body} onChange={(v) => set('body', v)} options={FONT_OPTIONS} />
      <RangeField
        label="Grosor de titulares"
        value={t.headingWeight}
        min={300}
        max={900}
        step={100}
        onChange={(v) => set('headingWeight', v)}
      />
      <RangeField
        label="Espaciado de titulares"
        value={t.headingTracking}
        min={-0.05}
        max={0.2}
        step={0.01}
        unit="em"
        onChange={(v) => set('headingTracking', v)}
      />
      <ToggleField
        label="Títulos de sección en mayúsculas"
        checked={t.uppercaseH2}
        onChange={(v) => set('uppercaseH2', v)}
      />

      <Heading>Esquinas</Heading>
      <RangeField
        label="Tarjetas"
        value={t.radiusCard}
        min={0}
        max={40}
        step={1}
        unit=" px"
        onChange={(v) => set('radiusCard', v)}
      />
      <RangeField
        label="Fotos"
        value={t.radiusPhoto}
        min={0}
        max={40}
        step={1}
        unit=" px"
        onChange={(v) => set('radiusPhoto', v)}
      />
      <SelectField
        label="Botones"
        value={t.radiusButton}
        onChange={(v) => set('radiusButton', v)}
        options={[
          { value: 0, label: 'Rectos' },
          { value: 8, label: 'Suaves' },
          { value: 12, label: 'Redondeados' },
          { value: 999, label: 'Píldora' },
          ...([0, 8, 12, 999].includes(t.radiusButton)
            ? []
            : [{ value: t.radiusButton, label: `${t.radiusButton} px` }]),
        ]}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Encabezado
// ---------------------------------------------------------------------------

export function HeaderPanel({ draft, update }: PanelProps) {
  const cfg = configUpdater(update);
  const h = draft.config.header;
  const set = <K extends keyof SiteConfig['header']>(key: K, value: SiteConfig['header'][K]) =>
    cfg((c) => ({ ...c, header: { ...c.header, [key]: value } }));
  return (
    <>
      <Heading>Encabezado</Heading>
      <SelectField<HeaderStyle>
        label="Estilo"
        value={h.style}
        onChange={(v) => set('style', v)}
        options={[
          { value: 'compact', label: 'Compacto, fijo arriba' },
          { value: 'transparent', label: 'Transparente sobre la portada' },
          { value: 'centered', label: 'Logo centrado arriba del menú' },
        ]}
        hint="El transparente solo se usa si la página empieza con la portada."
      />
      <ToggleField label="Mostrar botón de acción" checked={h.showCta} onChange={(v) => set('showCta', v)} />
      <TextField
        label="Texto del botón"
        value={h.ctaLabel}
        maxLength={TEXT_LIMITS.button}
        onChange={(v) => set('ctaLabel', v)}
      />
      <Hint className="mb-4">
        El botón lleva a reservar en la sede (o a elegir sede si hay varias). El menú se arma solo con las secciones
        visibles que tienen etiqueta (pestaña Secciones), más «Mis reservas».
      </Hint>

      <Heading>Portada</Heading>
      <SelectField<HeroAlign>
        label="Alineación del titular"
        value={h.heroAlign}
        onChange={(v) => set('heroAlign', v)}
        options={[
          { value: 'left', label: 'A la izquierda' },
          { value: 'center', label: 'Centrado' },
        ]}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Pie de página
// ---------------------------------------------------------------------------

export function FooterPanel({ draft, update }: PanelProps) {
  const cfg = configUpdater(update);
  const f = draft.footer;
  const setFooter = (patch: Partial<SiteDraft['footer']>) =>
    update((d) => ({ ...d, footer: { ...d.footer, ...patch } }));
  const links = f.links;
  return (
    <>
      <Heading>Pie de página</Heading>
      <SelectField<FooterStyle>
        label="Estilo"
        value={draft.config.footer.style}
        onChange={(style) => cfg((c) => ({ ...c, footer: { ...c.footer, style } }))}
        options={[
          { value: 'columns', label: 'Tres columnas' },
          { value: 'simple', label: 'Centrado, simple' },
        ]}
      />
      <AreaField label="Frase corta" value={f.text} rows={3} maxLength={500} onChange={(text) => setFooter({ text })} />
      <TextField
        label="Dirección general"
        value={f.address}
        maxLength={200}
        onChange={(address) => setFooter({ address })}
        hint="Se usa en el inicio cuando hay varias sedes; cada sede muestra la suya."
      />
      <ToggleField
        label="Mostrar redes sociales"
        checked={f.show_socials}
        onChange={(show_socials) => setFooter({ show_socials })}
      />
      <ToggleField
        label="Mostrar «Hecho con Servigo»"
        checked={f.show_powered_by}
        onChange={(show_powered_by) => setFooter({ show_powered_by })}
      />

      <Heading>Enlaces</Heading>
      <ToggleField
        label="Mostrar mis enlaces"
        checked={draft.config.footer.showLegal}
        onChange={(showLegal) => cfg((c) => ({ ...c, footer: { ...c.footer, showLegal } }))}
        hint="La política de privacidad aparece siempre (Ley 1581)."
      />
      <ul className="mb-3 space-y-2">
        {links.map((l, i) => (
          <li key={i} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
            <Input
              aria-label={`Texto del enlace ${i + 1}`}
              placeholder="Texto"
              value={l.label}
              maxLength={40}
              onChange={(e) =>
                setFooter({ links: links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })
              }
            />
            <Input
              aria-label={`URL del enlace ${i + 1}`}
              placeholder="https://… o /ruta"
              value={l.url}
              onChange={(e) => setFooter({ links: links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Quitar el enlace ${i + 1}`}
              onClick={() => setFooter({ links: links.filter((_, j) => j !== i) })}
            >
              <Trash2Icon aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={links.length >= 10}
        onClick={() => setFooter({ links: [...links, { label: '', url: '' }] })}
      >
        <PlusIcon aria-hidden /> Añadir enlace
      </Button>
    </>
  );
}

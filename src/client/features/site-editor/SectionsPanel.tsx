/**
 * Pestaña Secciones (espec. §8): interruptor de visibilidad, orden (flechas o arrastre), etiqueta
 * Pro y los campos de cada sección. Las secciones Pro quedan deshabilitadas en Básica, pero su
 * contenido se conserva.
 */
import { useState } from 'react';
import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { Link } from 'react-router';
import { TEXT_LIMITS } from '@shared/site-builder/parse';
import { sectionAllowed } from '@shared/site-builder/sections';
import {
  galleryLimit,
  SECTION_INFO,
  type SectionType,
  type SitePlan,
  type SiteSection,
} from '@shared/site-builder/types';
import { Badge } from '@client/components/ui/badge';
import { Button } from '@client/components/ui/button';
import { Switch } from '@client/components/ui/switch';
import { SortableList } from '@client/components/common/SortableList';
import { ImageUploader } from '@client/components/media/ImageUploader';
import { mediaUrl } from '@client/lib/media';
import { cn } from '@client/lib/utils';
import { AreaField, Hint, TextField } from './fields';
import type { PanelProps } from './panels';

/** De dónde salen los datos de las secciones conectadas. */
const SOURCE: Partial<Record<SectionType, { text: string; to: string; link: string }>> = {
  services: { text: 'Los servicios salen de', to: '/admin/catalogo/servicios', link: 'Catálogo › Servicios' },
  products: { text: 'Los productos salen de', to: '/admin/catalogo/productos', link: 'Catálogo › Productos' },
  featured: {
    text: 'Muestra hasta 6 servicios o productos marcados como «Destacado» en',
    to: '/admin/catalogo/servicios',
    link: 'Catálogo',
  },
  booking: {
    text: 'Abre el asistente de reserva con los servicios de',
    to: '/admin/catalogo/servicios',
    link: 'Catálogo',
  },
  sponsors: {
    text: 'Los patrocinadores de cada sede salen de',
    to: '/admin/contenido/patrocinadores',
    link: 'Patrocinadores',
  },
  branches: { text: 'Solo aparece con 2 o más sedes. Las tarjetas salen de', to: '/admin/sedes', link: 'Sedes' },
  map: { text: 'Usa la dirección y el enlace de mapas de la sede, de', to: '/admin/sedes', link: 'Sedes' },
  contact: {
    text: 'Usa los datos de la pestaña Marca, de cada sede y las redes de',
    to: '/admin/contenido/redes',
    link: 'Redes sociales',
  },
};

const IMAGE_ASPECT: Partial<Record<SectionType, number>> = { hero: 16 / 9, about: 4 / 5, cta: 16 / 9 };

type SectionItem = SiteSection & { id: SectionType };

export function SectionsPanel({ draft, update, plan }: PanelProps & { plan: SitePlan }) {
  const [open, setOpen] = useState<SectionType | null>(null);
  const sections = draft.config.sections;
  const setSections = (fn: (list: SiteSection[]) => SiteSection[]) =>
    update((d) => ({ ...d, config: { ...d.config, sections: fn(d.config.sections) } }));
  const patch = (type: SectionType, value: Partial<SiteSection>) =>
    setSections((list) => list.map((s) => (s.type === type ? { ...s, ...value } : s)));
  const move = (i: number, j: number) =>
    setSections((list) => {
      const next = [...list];
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });

  const items: SectionItem[] = sections.map((s) => ({ ...s, id: s.type }));
  return (
    <>
      <Hint className="mb-3">
        Activa, ordena y edita cada sección. El orden de la lista es el de la página.
        {plan === 'basic' && ' Las marcadas Pro se publican solo en el plan Pro.'}
      </Hint>
      <SortableList
        items={items}
        label={(s) => SECTION_INFO[s.type].label}
        onReorder={(ids) => setSections((list) => ids.map((id) => list.find((s) => s.type === id)!))}
        className="space-y-2"
        renderItem={(s, handle) => {
          const i = sections.findIndex((x) => x.type === s.type);
          const info = SECTION_INFO[s.type];
          const locked = !sectionAllowed(s.type, plan);
          const expanded = open === s.type;
          return (
            <div className={cn('rounded-xl border bg-card', (!s.enabled || locked) && 'bg-muted/40')}>
              <div className="flex items-center gap-1.5 p-1.5 pl-1">
                {handle}
                <Switch
                  checked={s.enabled}
                  disabled={locked}
                  onCheckedChange={(enabled) => patch(s.type, { enabled })}
                  aria-label={`Mostrar ${info.label}`}
                />
                <b
                  className={cn(
                    'ml-1 flex-1 truncate text-sm font-medium',
                    (!s.enabled || locked) && 'text-muted-foreground',
                  )}
                >
                  {info.label}
                </b>
                {info.pro && <Badge variant={locked ? 'outline' : 'secondary'}>Pro</Badge>}
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  disabled={i === 0}
                  aria-label={`Subir ${info.label}`}
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUpIcon aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  disabled={i === sections.length - 1}
                  aria-label={`Bajar ${info.label}`}
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDownIcon aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-expanded={expanded}
                  aria-label={`Editar ${info.label}`}
                  onClick={() => setOpen(expanded ? null : s.type)}
                >
                  {expanded ? <ChevronDownIcon aria-hidden /> : <PencilIcon aria-hidden />}
                </Button>
              </div>
              {expanded && (
                <div className="border-t p-3">
                  {locked && <Hint className="mb-3">Disponible en el plan Pro. Su contenido se guarda igual.</Hint>}
                  <SectionFields
                    s={s}
                    plan={plan}
                    onChange={(value) => patch(s.type, value)}
                    legacyHero={s.type === 'hero' ? draft.legacyHeroPath : null}
                    onClearLegacyHero={() => update((d) => ({ ...d, legacyHeroPath: null }))}
                  />
                </div>
              )}
            </div>
          );
        }}
      />
    </>
  );
}

function SectionFields({
  s,
  plan,
  onChange,
  legacyHero,
  onClearLegacyHero,
}: {
  s: SiteSection;
  plan: SitePlan;
  onChange: (value: Partial<SiteSection>) => void;
  /** Imagen de portada anterior a la fase 14: se usa mientras la portada no tenga foto propia. */
  legacyHero: string | null;
  onClearLegacyHero: () => void;
}) {
  const info = SECTION_INFO[s.type];
  const hero = s.type === 'hero';
  const source = SOURCE[s.type];
  return (
    <>
      {!hero && (
        <TextField
          label="Etiqueta en el menú"
          value={s.menu}
          maxLength={TEXT_LIMITS.menu}
          placeholder="Vacío: no aparece en el menú"
          onChange={(menu) => onChange({ menu })}
        />
      )}
      <TextField
        label={hero ? 'Titular principal' : 'Título de la sección'}
        value={s.title}
        maxLength={TEXT_LIMITS.title}
        onChange={(title) => onChange({ title })}
        hint={hero ? 'Con varias sedes, cada sede puede tener su propia portada en Sedes.' : undefined}
      />
      <TextField
        label={hero ? 'Bajada bajo el titular' : 'Subtítulo'}
        value={s.subtitle}
        maxLength={TEXT_LIMITS.subtitle}
        onChange={(subtitle) => onChange({ subtitle })}
      />
      {info.hasButton && (
        <TextField
          label="Texto del botón"
          value={s.button}
          maxLength={TEXT_LIMITS.button}
          onChange={(button) => onChange({ button })}
        />
      )}
      {info.bodyHelp && (
        <AreaField
          label="Contenido"
          value={s.body}
          maxLength={TEXT_LIMITS.body}
          onChange={(body) => onChange({ body })}
          hint={info.bodyHelp}
        />
      )}
      {info.imageLabel && (
        <div className="mb-3">
          <ImageUploader
            value={s.image}
            onChange={(image) => onChange({ image })}
            entity="site"
            label={info.imageLabel}
            aspect={IMAGE_ASPECT[s.type]}
            hint={
              hero && legacyHero
                ? 'Sin imagen se usa tu imagen de portada anterior.'
                : 'Sin imagen se usa un fondo con los colores de tu marca.'
            }
          />
          {hero && legacyHero && !s.image && (
            <div className="mt-2 flex items-center gap-3 rounded-lg border p-2">
              <img src={mediaUrl(legacyHero, 'thumb') ?? undefined} alt="" className="h-12 w-20 rounded object-cover" />
              <Hint className="flex-1">Imagen de portada anterior: se ve mientras no subas una aquí.</Hint>
              <Button type="button" variant="outline" size="sm" onClick={onClearLegacyHero}>
                Quitar
              </Button>
            </div>
          )}
        </div>
      )}
      {s.type === 'gallery' && (
        <GalleryFields images={s.images} limit={galleryLimit(plan)} onChange={(images) => onChange({ images })} />
      )}
      {source && (
        <Hint>
          {source.text}{' '}
          <Link to={source.to} className="underline">
            {source.link}
          </Link>
          .
        </Hint>
      )}
    </>
  );
}

function GalleryFields({
  images,
  limit,
  onChange,
}: {
  images: string[];
  limit: number;
  onChange: (images: string[]) => void;
}) {
  return (
    <div className="mb-3 space-y-3">
      <Hint>
        Hasta {limit} fotos{limit < 9 ? ' (9 en el plan Pro)' : ''}. Las que falten se ven como fondos con los colores
        de tu marca.
        {images.length > limit &&
          ` Las ${images.length - limit} de más se conservan para el plan Pro, pero no se publican.`}
      </Hint>
      {images.map((path, i) => (
        <div key={path} className="flex items-start gap-2">
          <ImageUploader
            className="flex-1"
            value={path}
            onChange={(next) =>
              onChange(next ? images.map((p, j) => (j === i ? next : p)) : images.filter((_, j) => j !== i))
            }
            entity="site"
            label={`Foto ${i + 1}`}
            aspect={4 / 3}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Quitar la foto ${i + 1}`}
            onClick={() => onChange(images.filter((_, j) => j !== i))}
          >
            <Trash2Icon aria-hidden />
          </Button>
        </div>
      ))}
      {images.length < limit && (
        <ImageUploader
          key={images.length}
          value={null}
          onChange={(next) => next && onChange([...images, next])}
          entity="site"
          label={`Añadir foto ${images.length + 1}`}
          aspect={4 / 3}
        />
      )}
    </div>
  );
}

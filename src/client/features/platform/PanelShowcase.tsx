import { useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  CalendarDaysIcon,
  ChartColumnIcon,
  InboxIcon,
  PaletteIcon,
  SparklesIcon,
  TagsIcon,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@client/lib/utils';
import { PanelDemoButton } from './PanelDemoButton';
import calendario from './img/panel-calendario.webp';
import inicio from './img/panel-inicio.webp';
import inicioDetalle from './img/panel-inicio-detalle.webp';
import movil from './img/panel-movil.webp';
import reservas from './img/panel-reservas.webp';
import servicios from './img/panel-servicios.webp';
import sitio from './img/panel-sitio.webp';

// Capturas reales de la demo del panel (Aura Estética), generadas con
// scripts/landing/panel-screenshots.mjs (1440×900 a 2x → 1600×1000).
interface Feature {
  id: string;
  icon: LucideIcon;
  title: string;
  text: string;
  image: string;
  alt: string;
}

const FEATURES: Feature[] = [
  {
    id: 'inicio',
    icon: ChartColumnIcon,
    title: 'Las cifras de tu negocio',
    text: 'Reservas, ingresos, ocupación y cancelaciones frente al mes anterior, de un vistazo.',
    image: inicio,
    alt: 'Inicio del panel con reservas, ingresos, ocupación y reservas pendientes por confirmar',
  },
  {
    id: 'detalle',
    icon: SparklesIcon,
    title: 'Qué funciona y cuándo',
    text: 'Servicios y productos más vendidos, horas punta y la comparación entre tus sedes.',
    image: inicioDetalle,
    alt: 'Gráficas de reservas e ingresos, servicios más reservados, productos más vendidos y mapa de horas punta',
  },
  {
    id: 'calendario',
    icon: CalendarDaysIcon,
    title: 'Tu agenda por sede',
    text: 'Horarios, cierres y citas en un calendario como el de Google, con capacidad por servicio.',
    image: calendario,
    alt: 'Calendario semanal de una sede con sus horarios y citas',
  },
  {
    id: 'reservas',
    icon: InboxIcon,
    title: 'Todas las reservas en una bandeja',
    text: 'Confirma, reprograma o cancela; filtra por sede o servicio y exporta a CSV.',
    image: reservas,
    alt: 'Bandeja de reservas con filtros y estados',
  },
  {
    id: 'sitio',
    icon: PaletteIcon,
    title: 'Tu web, sin saber de código',
    text: 'Colores, tipografía, secciones y fotos, con vista previa en vivo antes de publicar.',
    image: sitio,
    alt: 'Editor del sitio web con la vista previa de la portada',
  },
  {
    id: 'servicios',
    icon: TagsIcon,
    title: 'Tu catálogo con fotos y precios',
    text: 'Servicios y productos con duración, descuentos con fecha límite y complementos para vender más.',
    image: servicios,
    alt: 'Lista de servicios con fotos, precios, duración y descuentos',
  },
];

/**
 * «Así se ve tu panel» (fase 17): capturas de las mejores partes del panel de administración y
 * acceso a la demo del panel. Pestañas accesibles (flechas ← →, Inicio y Fin).
 */
export function PanelShowcase({ demoAvailable }: { demoAvailable: boolean }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const feature = FEATURES[active]!;

  const onKeyDown = (e: KeyboardEvent) => {
    const last = FEATURES.length - 1;
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? active === last
          ? 0
          : active + 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? active === 0
            ? last
            : active - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="panel" aria-labelledby="panel-title" className="scroll-mt-16 border-t bg-muted/50 py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">Panel de administración</p>
          <h2 id="panel-title" className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Todo tu negocio en un solo panel
          </h2>
          <p className="mt-4 text-lg text-pretty text-muted-foreground">
            Lo que ve tu cliente es tu web. Lo que ves tú es esto: agenda, reservas, catálogo, tu sitio y las cifras que
            te dicen cómo va el negocio.
          </p>
        </div>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <div role="tablist" aria-label="Partes del panel" aria-orientation="vertical" className="grid gap-2">
            {FEATURES.map((f, i) => {
              const selected = i === active;
              return (
                <button
                  key={f.id}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${base}-tab-${f.id}`}
                  aria-selected={selected}
                  aria-controls={`${base}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(i)}
                  onKeyDown={onKeyDown}
                  className={cn(
                    'flex gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    selected ? 'border-primary bg-background shadow-md' : 'border-transparent hover:bg-muted/40',
                  )}
                >
                  <f.icon
                    className={cn('mt-0.5 size-5 shrink-0', selected ? 'text-primary' : 'text-muted-foreground')}
                    aria-hidden
                  />
                  <span>
                    <span className="block font-medium">{f.title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{f.text}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            id={`${base}-panel`}
            aria-labelledby={`${base}-tab-${feature.id}`}
            className="relative pb-10 lg:sticky lg:top-24 lg:pr-16"
          >
            {/* Marco de navegador con la captura de la pestaña elegida. */}
            <figure className="overflow-hidden rounded-xl border bg-background shadow-2xl shadow-primary/10">
              <div aria-hidden className="flex items-center gap-1.5 border-b bg-muted/60 px-3 py-2">
                <span className="size-2.5 rounded-full bg-red-400/80" />
                <span className="size-2.5 rounded-full bg-amber-400/80" />
                <span className="size-2.5 rounded-full bg-green-400/80" />
                <span className="ml-3 truncate rounded bg-background px-2 py-0.5 text-xs text-muted-foreground">
                  tuempresa.roquintech.com/admin
                </span>
              </div>
              <img
                key={feature.id}
                src={feature.image}
                alt={feature.alt}
                width={1600}
                height={1000}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full animate-in duration-300 fade-in"
              />
            </figure>
            {/* El mismo panel en el celular. */}
            <figure className="absolute right-0 bottom-0 hidden w-36 overflow-hidden rounded-[1.6rem] border-4 border-neutral-900 bg-neutral-900 shadow-2xl sm:block xl:w-44">
              <img
                src={movil}
                alt="Inicio del panel en un celular"
                width={780}
                height={1328}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full rounded-[1.3rem]"
              />
            </figure>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center gap-2 text-center">
          {demoAvailable ? (
            <>
              <PanelDemoButton />
              <p className="max-w-md text-sm text-muted-foreground">
                Entra al panel de un centro de estética de ejemplo, sin registrarte. Toca lo que quieras: todo vuelve a
                su estado cada noche.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Imágenes reales del panel de Servigo.</p>
          )}
        </div>
      </div>
    </section>
  );
}

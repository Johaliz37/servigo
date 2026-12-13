import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, XIcon, type LucideIcon } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { Button } from '@client/components/ui/button';
import { cn } from '@client/lib/utils';
import { findTargetRect, PAD, placeCard, sameRect, spotlightHole, type Box } from './spotlight';

export interface WizardStep {
  icon: LucideIcon;
  title: string;
  content: ReactNode;
  /**
   * Zona de la pantalla que se ilumina: valor (o valores) de `data-tour` de los elementos. Sin
   * destino, o si no está en pantalla (p. ej. una lista vacía), la tarjeta sale centrada.
   */
  target?: string | string[];
}

interface StepWizardProps {
  /** Se llama al cerrar por cualquier vía (terminar, omitir, Esc o clic fuera). */
  onClose: () => void;
  /** Rótulo pequeño sobre el título (p. ej. «Guía · Reservas»). */
  eyebrow: string;
  steps: WizardStep[];
  /** Franja superior opcional (la bienvenida pone ahí la marca de Servigo). */
  banner?: ReactNode;
  finishLabel?: string;
  /** Acción secundaria al pie, a la izquierda (p. ej. «No abrir las guías solas»). */
  extraAction?: ReactNode;
}

const SHADE = 'rgb(0 0 0 / 0.6)';
/** Alto de la barra superior fija del panel (`h-14`): lo que quede debajo no se ve. */
const HEADER = 56;

const fitsBelowHeader = (r: Box, vh: number) => r.height + 2 * PAD <= (vh - HEADER) * 0.85;

/**
 * La zona está tapada por la barra superior o fuera de la ventana (si es más alta que la ventana,
 * basta con que empiece arriba). Lo que vive en la barra o en el menú lateral está siempre a la vista.
 */
function needsScroll(el: Element, r: Box, vh: number): boolean {
  if (el.closest('header, [data-slot="sidebar"]')) return false;
  if (r.top < HEADER) return true;
  return fitsBelowHeader(r, vh) ? r.top + r.height > vh : r.top > vh * 0.4;
}

/** Rectángulo del destino del paso, seguido cuadro a cuadro (scroll, carga de datos, redimensión). */
function useTargetRect(target: WizardStep['target'], stepIndex: number): Box | null {
  const [rect, setRect] = useState<Box | null>(null);
  const key = target === undefined ? '' : ([] as string[]).concat(target).join(' ');

  useEffect(() => {
    const keys = key ? key.split(' ') : [];
    let frame = 0;
    let tries = 0;
    let lastScroll = 0;
    let last: Box | null = null;
    const tick = () => {
      const r = keys.length ? findTargetRect(document, keys) : null;
      // La zona se trae a la vista (centrada si cabe, si no desde arriba). Se reintenta mientras
      // siga fuera: un desplazamiento suave del paso anterior puede seguir en curso.
      const now = performance.now();
      const el = r && document.querySelector<HTMLElement>(`[data-tour~="${keys[0]}"]`);
      if (el && r && tries < 4 && now - lastScroll > 450 && needsScroll(el, r, window.innerHeight)) {
        tries++;
        lastScroll = now;
        el.style.scrollMarginTop = `${HEADER + PAD + 8}px`;
        el.scrollIntoView({ block: fitsBelowHeader(r, window.innerHeight) ? 'center' : 'start', behavior: 'smooth' });
      }
      if (!sameRect(r, last)) {
        last = r;
        setRect(r);
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [key, stepIndex]);

  return rect;
}

/**
 * Recorrido paso a paso: oscurece la pantalla salvo la zona que explica cada paso y pone la
 * tarjeta a su lado. Es un diálogo modal de Radix (foco atrapado, Esc cierra, clic fuera cierra).
 */
export function StepWizard({
  onClose,
  eyebrow,
  steps,
  banner,
  finishLabel = 'Entendido',
  extraAction,
}: StepWizardProps) {
  const [index, setIndex] = useState(0);
  const step = steps[Math.min(index, steps.length - 1)];
  const rect = useTargetRect(step?.target, index);
  // El portal de Radix monta la tarjeta después del primer render: se mide con un callback ref.
  const [card, setCard] = useState<HTMLDivElement | null>(null);
  const [cardSize, setCardSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!card) return;
    const update = () => setCardSize({ width: card.offsetWidth, height: card.offsetHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(card);
    return () => ro.disconnect();
  }, [card]);

  if (!step) return null;
  const last = index >= steps.length - 1;
  const Icon = step.icon;
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  const hole = rect ? spotlightHole(rect, viewport) : null;
  const pos = hole ? placeCard(hole, cardSize, viewport) : null;

  // Sin zona: el «hueco» se encoge al centro y toda la pantalla queda oscura.
  const holeStyle: CSSProperties = hole
    ? { top: hole.top, left: hole.left, width: hole.width, height: hole.height }
    : { top: '50%', left: '50%', width: 0, height: 0 };
  const cardStyle: CSSProperties = pos
    ? { top: pos.top, left: pos.left }
    : { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };

  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        {/* Sin zona, una capa oscura entera (la sombra de un elemento de tamaño 0 no se pinta). */}
        <div
          aria-hidden
          className={cn(
            'pointer-events-none fixed inset-0 z-50 bg-black/60 transition-opacity duration-300 motion-reduce:transition-none',
            hole ? 'opacity-0' : 'opacity-100',
          )}
        />
        <div
          aria-hidden
          data-testid="onboarding-spotlight"
          className={cn(
            'pointer-events-none fixed z-50 rounded-lg transition-all duration-300 ease-out motion-reduce:transition-none',
            hole && 'ring-2 ring-primary/80',
          )}
          style={{ ...holeStyle, boxShadow: `0 0 0 9999px ${SHADE}`, opacity: hole ? 1 : 0 }}
        />
        <DialogPrimitive.Content
          ref={setCard}
          data-testid="onboarding-wizard"
          data-target={hole ? 'on' : 'off'}
          className={cn(
            'fixed z-50 flex max-h-[calc(100svh-1.5rem)] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-xl border bg-background shadow-2xl outline-none',
            'transition-[top,left] duration-300 ease-out motion-reduce:transition-none',
            hole ? 'max-w-sm' : banner ? 'max-w-xl' : 'max-w-lg',
          )}
          style={cardStyle}
        >
          {!hole && banner}
          <div className="grid min-h-0 gap-4 overflow-y-auto p-5">
            <div className="flex items-start gap-3 pr-6">
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
              >
                <Icon className="size-5" />
              </span>
              <div className="grid gap-1">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {eyebrow} · Paso {index + 1} de {steps.length}
                </p>
                <DialogPrimitive.Title className="text-lg leading-snug font-semibold">
                  {step.title}
                </DialogPrimitive.Title>
              </div>
            </div>
            <DialogPrimitive.Description asChild>
              <div className="grid gap-3 text-sm text-foreground/90">{step.content}</div>
            </DialogPrimitive.Description>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t bg-muted/40 px-5 py-3">
            <div className="flex items-center gap-1.5" aria-hidden>
              {steps.map((s, i) => (
                <span
                  key={s.title}
                  className={cn('h-1.5 rounded-full', i === index ? 'w-5 bg-primary' : 'w-1.5 bg-muted-foreground/30')}
                />
              ))}
            </div>
            {extraAction}
            <div className="ml-auto flex gap-2">
              {index > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setIndex((i) => i - 1)}>
                  <ArrowLeftIcon aria-hidden /> Anterior
                </Button>
              )}
              {last ? (
                <Button size="sm" onClick={onClose}>
                  <CheckIcon aria-hidden /> {finishLabel}
                </Button>
              ) : (
                <Button size="sm" onClick={() => setIndex((i) => i + 1)}>
                  Siguiente <ArrowRightIcon aria-hidden />
                </Button>
              )}
            </div>
          </div>

          <DialogPrimitive.Close
            className={cn(
              'absolute top-3 right-3 rounded-sm p-1 opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              banner && !hole && 'text-white',
            )}
          >
            <XIcon className="size-4" aria-hidden />
            <span className="sr-only">Cerrar</span>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

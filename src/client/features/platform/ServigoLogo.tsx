import { cn } from '@client/lib/utils';

/** Trazo de la «S» de Servigo y el punto coral (docs/landing/new design/Servigo · Logo). */
export function ServigoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('shrink-0', className)}>
      <g transform="translate(-2 -2)">
        <path
          d="M36 14 H26 A10 10 0 0 0 26 34 H38 A10 10 0 0 1 38 54 H18"
          fill="none"
          stroke="#0CA678"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="50" cy="14" r="5.5" fill="#FF7A59" />
      </g>
    </svg>
  );
}

/** Logo completo: símbolo + «servigo» con «go» en verde. `inverted` para fondos tinta. */
export function ServigoLogo({ inverted = false, className }: { inverted?: boolean; className?: string }) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <ServigoMark className="size-8" />
      <span
        className={cn(
          'text-[1.6rem] leading-none font-extrabold tracking-[-0.04em]',
          inverted ? 'text-white' : 'text-sg-ink',
        )}
      >
        {/* Los logotipos no exigen contraste (WCAG 1.4.3): mismo verde que el diseño en ambos fondos. */}
        servi<span className="text-sg-green">go</span>
      </span>
    </span>
  );
}

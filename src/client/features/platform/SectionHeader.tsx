import { cn } from '@client/lib/utils';

/** Encabezado común de las secciones: antetítulo, título y entradilla. */
export function SectionHeader({
  id,
  eyebrow,
  title,
  text,
  inverted = false,
}: {
  id: string;
  eyebrow: string;
  title: string;
  text?: string;
  inverted?: boolean;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p
        className={cn(
          'inline-flex items-center gap-2 text-sm font-bold tracking-[0.18em] uppercase',
          inverted ? 'text-sg-green-light' : 'text-sg-green-text',
        )}
      >
        <span aria-hidden className="size-1.5 rounded-full bg-sg-coral" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className={cn(
          'mt-3 text-3xl font-extrabold tracking-[-0.03em] text-balance sm:text-[2.6rem] sm:leading-[1.1]',
          inverted && 'text-white',
        )}
      >
        {title}
      </h2>
      {text && (
        <p className={cn('mt-4 text-lg text-pretty', inverted ? 'text-sg-mist' : 'text-muted-foreground')}>{text}</p>
      )}
    </div>
  );
}

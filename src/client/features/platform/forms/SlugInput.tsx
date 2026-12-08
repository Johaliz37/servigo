import { CheckCircle2Icon, XCircleIcon } from 'lucide-react';
import type { PlatformSlugCheck } from '@shared/platform';
import { Input } from '@client/components/ui/input';
import { ROOT_DOMAIN } from '@client/lib/platform';
import { cn } from '@client/lib/utils';

/** Subdominio con la URL resultante y su disponibilidad en vivo. */
export function SlugInput({
  value,
  onChange,
  suffix = '',
  status,
  which,
  ...rest
}: {
  value: string;
  onChange: (value: string) => void;
  /** `-demo` en el formulario de demo. */
  suffix?: string;
  status: PlatformSlugCheck | 'checking' | null;
  /** Qué disponibilidad importa: el demo exige las dos (D33). */
  which: 'demo' | 'base';
  id?: string;
  onBlur?: () => void;
  name?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}) {
  const ok =
    status && status !== 'checking'
      ? which === 'demo'
        ? status.base === 'available' && status.demo === 'available'
        : status.base === 'available'
      : null;
  return (
    <>
      <div className="flex items-center gap-1">
        <Input
          {...rest}
          value={value}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
        />
        <span className="shrink-0 text-sm text-muted-foreground">
          {suffix}.{ROOT_DOMAIN}
        </span>
      </div>
      {status === 'checking' && <p className="text-sm text-muted-foreground">Verificando…</p>}
      {ok !== null && (
        <p
          aria-live="polite"
          className={cn(
            'flex items-center gap-1 text-sm',
            ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive',
          )}
        >
          {ok ? <CheckCircle2Icon className="size-4" aria-hidden /> : <XCircleIcon className="size-4" aria-hidden />}
          {ok ? `${value}${suffix}.${ROOT_DOMAIN} está disponible` : 'No está disponible; prueba con otro'}
        </p>
      )}
    </>
  );
}

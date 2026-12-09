import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router';
import { LEGAL_NOTICE_PATH, REGIME_NAMES, type LegalRegime, type PlatformLegal } from '@shared/legal';
import { PRIVACY_PATH } from '@shared/privacy';
import { Skeleton } from '@client/components/ui/skeleton';
import { useDocumentTitle } from '@client/features/public/hooks';
import { platformLegal, visitorRegime } from '@client/lib/platform';

const Markdown = lazy(async () => ({ default: (await import('@client/components/common/Markdown')).Markdown }));

const REGIMES: LegalRegime[] = ['CO', 'ES'];

/**
 * Página legal de la landing (D36): el texto sale del país de la visita, con un selector por
 * si la IP no acierta (VPN, viaje) o alguien quiere leer la otra versión.
 */
export function LegalDocument({
  title,
  build,
}: {
  title: string;
  build: (legal: PlatformLegal, regime: LegalRegime) => string;
}) {
  const legal = platformLegal();
  const [regime, setRegime] = useState<LegalRegime>(visitorRegime);
  useDocumentTitle(`${title} · Servigo`);
  const updated = legal.updatedAt
    ? new Intl.DateTimeFormat(regime === 'ES' ? 'es-ES' : 'es-CO', { dateStyle: 'long' }).format(
        new Date(legal.updatedAt),
      )
    : null;

  return (
    <div className="min-h-svh bg-background">
      <header className="mx-auto flex h-16 max-w-3xl items-center px-4">
        <Link to="/" className="text-lg font-semibold">
          Servigo
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-20">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
          <span>Versión para</span>
          <div role="group" aria-label="País" className="inline-flex rounded-md border p-0.5">
            {REGIMES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={regime === r}
                onClick={() => setRegime(r)}
                className={
                  regime === r
                    ? 'rounded bg-primary px-3 py-1 font-medium text-primary-foreground'
                    : 'rounded px-3 py-1 hover:bg-muted'
                }
              >
                {REGIME_NAMES[r]}
              </button>
            ))}
          </div>
          {updated && <span>· Actualizada el {updated}</span>}
        </div>
        <Suspense fallback={<Skeleton className="mt-8 h-64 w-full" />}>
          <Markdown className="mt-8 text-sm leading-relaxed">{build(legal, regime)}</Markdown>
        </Suspense>
        <nav aria-label="Textos legales" className="mt-10 flex flex-wrap gap-4 border-t pt-6 text-sm">
          <Link to="/" className="underline">
            Volver a Servigo
          </Link>
          <Link to={PRIVACY_PATH} className="underline">
            Política de privacidad
          </Link>
          <Link to={LEGAL_NOTICE_PATH} className="underline">
            Aviso legal
          </Link>
        </nav>
      </main>
    </div>
  );
}

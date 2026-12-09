import { lazy, Suspense } from 'react';
import { regimeForTimezone } from '@shared/legal';
import { companyLegalNotice } from '@shared/legal-texts';
import { Skeleton } from '@client/components/ui/skeleton';
import { useCompany } from '@client/app/tenant-context';
import { usePublicPrivacy, usePublicSite } from './api';
import { useDocumentTitle } from './hooks';
import { QueryError } from './ui';

const Markdown = lazy(async () => ({ default: (await import('@client/components/common/Markdown')).Markdown }));

/**
 * Aviso legal de la empresa (D36): datos del titular y condiciones de uso, según el país de la
 * empresa. En España lo exige la LSSI (art. 10); en Colombia, el Estatuto del Consumidor (art. 50).
 */
export function Component() {
  const company = useCompany();
  const privacy = usePublicPrivacy();
  const site = usePublicSite();
  useDocumentTitle(`Aviso legal · ${company.name}`);

  const error = privacy.error ?? site.error;
  if (error) {
    return (
      <QueryError
        error={error}
        onRetry={() => {
          void privacy.refetch();
          void site.refetch();
        }}
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <h1 className="mb-8 text-3xl font-semibold tracking-tight sm:text-4xl">Aviso legal</h1>
      {privacy.data && site.data ? (
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <Markdown className="text-base">
            {companyLegalNotice(
              {
                name: site.data.company.name,
                legalName: privacy.data.legal_name,
                taxId: privacy.data.tax_id,
                address: site.data.company.footer.address ?? null,
                email: site.data.company.contact.email,
                phone: site.data.company.contact.phone,
              },
              regimeForTimezone(company.timezone),
            )}
          </Markdown>
        </Suspense>
      ) : (
        <div className="space-y-3" aria-busy="true" aria-label="Cargando">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-40 w-full" />
        </div>
      )}
    </div>
  );
}

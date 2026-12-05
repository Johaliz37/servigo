import { useParams } from 'react-router';
import { useCompany } from '@client/app/tenant-context';
import { LandingSkeleton, SiteLanding } from '@client/features/site/SiteLanding';
import { useSiteOutlet } from '@client/features/site/outlet';
import { isNotFound, usePublicBranch } from './api';
import { useDocumentTitle } from './hooks';
import { PublicNotFound, QueryError } from './ui';

/** Página de una sede (fase 14, D32): la misma página del constructor con esa sede como contexto. */
export function Component() {
  const { branchSlug = '' } = useParams();
  const company = useCompany();
  const { page, site } = useSiteOutlet();
  const query = usePublicBranch(branchSlug.toLowerCase());
  useDocumentTitle(query.data ? `${query.data.branch.name} · ${company.name}` : null);

  if (query.isPending) return <LandingSkeleton />;
  if (query.isError) {
    return isNotFound(query.error) ? (
      <PublicNotFound
        title="Esta sede no existe"
        message="Puede que haya cambiado de dirección o ya no esté disponible."
      />
    ) : (
      <QueryError error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  return <SiteLanding page={page} site={site} />;
}

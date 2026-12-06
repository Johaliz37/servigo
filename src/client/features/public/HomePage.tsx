import { useCompany } from '@client/app/tenant-context';
import { LandingSkeleton, SiteLanding } from '@client/features/site/SiteLanding';
import { useSiteOutlet } from '@client/features/site/outlet';
import { useDocumentTitle } from './hooks';
import { QueryError } from './ui';

/**
 * Inicio (fase 14, D32): la página que diseñó la empresa en el constructor. Con una sola sede
 * lleva sus servicios, reservas y contacto; con varias, las secciones generales y «Sedes».
 */
export function HomePage() {
  const company = useCompany();
  const { page, site, branchPending, branchError, retryBranch } = useSiteOutlet();
  useDocumentTitle(company.seo.title?.trim() || company.name);
  if (branchPending) return <LandingSkeleton />;
  // Con una sola sede, el inicio es su página: sin ella faltarían servicios y reservas.
  if (branchError) return <QueryError error={branchError} onRetry={retryBranch} />;
  return <SiteLanding page={page} site={site} />;
}

import { useCompany } from '@client/app/tenant-context';
import { LandingSkeleton, SiteLanding } from '@client/features/site/SiteLanding';
import { useSiteOutlet } from '@client/features/site/outlet';
import { useDocumentTitle } from './hooks';

/**
 * Inicio (fase 14, D32): la página que diseñó la empresa en el constructor. Con una sola sede
 * lleva sus servicios, reservas y contacto; con varias, las secciones generales y «Sedes».
 */
export function HomePage() {
  const company = useCompany();
  const { page, site, branchPending } = useSiteOutlet();
  useDocumentTitle(company.seo.title?.trim() || company.name);
  if (branchPending) return <LandingSkeleton />;
  return <SiteLanding page={page} site={site} />;
}

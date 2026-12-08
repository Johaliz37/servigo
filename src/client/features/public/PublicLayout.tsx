import { lazy, Suspense } from 'react';
import { CheckIcon, ChevronDownIcon, MapPinIcon } from 'lucide-react';
import { Link, Outlet, useLocation, useParams } from 'react-router';
import { branchPath, type PublicSite } from '@shared/public-site';
import { buildSitePage } from '@shared/site-builder/page';
import { buttonVariants } from '@client/components/ui/button';
import { Skeleton } from '@client/components/ui/skeleton';
import { useCompany } from '@client/app/tenant-context';
import { cn } from '@client/lib/utils';
import { SiteFrame } from '@client/features/site/SiteFrame';
import type { SiteOutlet } from '@client/features/site/outlet';
import { usePublicBranch, usePublicSite } from './api';
import { Disclosure } from './Disclosure';
import { QueryError } from './ui';

// Solo los sitios de muestra (fase 16) lo usan: fuera del JS que carga toda empresa.
const ShowcaseBar = lazy(() => import('./ShowcaseBar'));

/** Selector de sede (solo con varias sedes). Muestra la sede actual si se está dentro de una. */
function BranchSwitcher({ site, current }: { site: PublicSite; current: string | null }) {
  if (site.branches.length < 2) return null;
  const active = site.branches.find((b) => b.slug === current);
  return (
    <Disclosure
      buttonClassName={cn(
        buttonVariants({ variant: 'outline', size: 'sm' }),
        'max-w-44 gap-1.5 bg-transparent text-inherit',
      )}
      panelClassName="w-64 text-foreground"
      label={
        <>
          <MapPinIcon aria-hidden />
          <span className="truncate">{active?.name ?? 'Elegir sede'}</span>
          <ChevronDownIcon aria-hidden className="opacity-60" />
          <span className="sr-only"> (cambiar de sede)</span>
        </>
      }
    >
      <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Nuestras sedes</p>
      <ul>
        {site.branches.map((b) => (
          <li key={b.slug}>
            <Link
              to={branchPath(b.slug)}
              aria-current={b.slug === current ? 'page' : undefined}
              className="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{b.name}</span>
                {b.city && <span className="truncate text-xs text-muted-foreground">{b.city}</span>}
              </span>
              {b.slug === current && <CheckIcon aria-hidden className="size-4" />}
            </Link>
          </li>
        ))}
      </ul>
    </Disclosure>
  );
}

/**
 * Layout del sitio público (fase 14, D32): el contenedor del constructor de sitios con el
 * encabezado y el pie que diseñó la empresa. La sede de contexto es la de la ruta o, con una
 * sola sede, esa: así el inicio muestra la página completa sin redirigir. Las páginas reciben
 * el modelo de página por el contexto del `Outlet` (`useSiteOutlet`).
 */
export function Component() {
  const params = useParams();
  const location = useLocation();
  const company = useCompany();
  const site = usePublicSite();
  const routeSlug = params.branchSlug?.toLowerCase() ?? null;
  const branches = site.data?.branches ?? [];
  const branchSlug = routeSlug ?? (branches.length === 1 ? branches[0]!.slug : null);
  const branch = usePublicBranch(branchSlug);

  if (!site.data) {
    return site.isError ? (
      <QueryError error={site.error} onRetry={() => void site.refetch()} />
    ) : (
      <div aria-busy="true" aria-label="Cargando" className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-80" />
      </div>
    );
  }

  const landingPath = routeSlug ? branchPath(routeSlug) : '/';
  const page = buildSitePage({
    site: site.data,
    branch: branch.data ?? null,
    landingPath,
    onLanding: location.pathname.toLowerCase() === landingPath,
  });
  const outlet: SiteOutlet = {
    site: site.data,
    page,
    branchSlug,
    branch: branch.data,
    branchPending: branchSlug !== null && branch.isPending,
    branchError: branchSlug !== null && branch.isError ? branch.error : null,
    retryBranch: () => void branch.refetch(),
  };

  return (
    <>
      <SiteFrame
        page={page}
        logoUrl={company.logoUrl}
        landingPath={landingPath}
        footer={site.data.company.footer}
        mode="live"
        headerExtra={<BranchSwitcher site={site.data} current={branchSlug} />}
      >
        <Outlet context={outlet} />
      </SiteFrame>
      {company.isShowcase && (
        <Suspense fallback={null}>
          <ShowcaseBar />
        </Suspense>
      )}
    </>
  );
}

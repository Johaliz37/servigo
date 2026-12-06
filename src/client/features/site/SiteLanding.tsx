import { useEffect } from 'react';
import { useLocation } from 'react-router';
import type { PublicSite } from '@shared/public-site';
import type { SitePage } from '@shared/site-builder/page';
import { Skeleton } from '@client/components/ui/skeleton';
import { publicMedia } from './outlet';
import { SiteSections } from './sections';

/** Página con las secciones del constructor (inicio o sede). Al llegar con `#s-…`, va a esa sección. */
export function SiteLanding({ page, site }: { page: SitePage; site: PublicSite }) {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash.length > 1) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash]);
  return <SiteSections page={page} media={publicMedia} branches={site.branches} />;
}

export function LandingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-[30rem] rounded-none" />
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-60" />
      </div>
    </div>
  );
}

/** Lo que `PublicLayout` pasa a las páginas públicas (sin componentes, para Fast Refresh). */
import { useOutletContext } from 'react-router';
import type { PublicBranch, PublicSite } from '@shared/public-site';
import type { SitePage } from '@shared/site-builder/page';
import { mediaUrl } from '@client/lib/media-url';
import type { MediaFn } from './chrome';

export interface SiteOutlet {
  site: PublicSite;
  page: SitePage;
  /** Sede de contexto: la de la ruta o, con una sola sede, esa. */
  branchSlug: string | null;
  branch: PublicBranch | undefined;
  branchPending: boolean;
  /** Error al leer la sede de contexto (con su reintento): sin ella faltarían servicios y reservas. */
  branchError: unknown;
  retryBranch: () => void;
}

export const useSiteOutlet = () => useOutletContext<SiteOutlet>();

export const publicMedia: MediaFn = (path, variant) => mediaUrl(path, variant);

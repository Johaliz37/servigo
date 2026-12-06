/**
 * Contenedor `.site` del constructor (fase 14, D32): variables `--w-*`, encabezado, contenido,
 * pie y botones flotantes. Lo usan el sitio público (`mode="live"`) y la vista previa del editor
 * (`mode="preview"`).
 *
 * Los enlaces del sitio son `<a>` normales (así el esqueleto del Worker pinta lo mismo):
 * - en el sitio, los internos navegan dentro del SPA sin recargar;
 * - en la vista previa no navega ninguno (tampoco los `Link` del router) y las anclas `#s-…`
 *   desplazan solo la vista previa.
 */
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { Footer } from '@shared/content';
import type { SitePage } from '@shared/site-builder/page';
import { SiteFloating, SiteFooter, SiteHeader } from './chrome';
import './site.css';

export type SiteMode = 'live' | 'preview';

function linkOf(e: MouseEvent<HTMLElement>): HTMLAnchorElement | null {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  return (e.target as Element).closest('a');
}

export function SiteFrame({
  page,
  logoUrl,
  landingPath,
  footer,
  mode,
  headerExtra,
  className,
  children,
}: {
  page: SitePage;
  logoUrl: string | null;
  landingPath: string;
  footer: Partial<Footer>;
  mode: SiteMode;
  headerExtra?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();

  function onLiveClick(e: MouseEvent<HTMLDivElement>) {
    const a = linkOf(e);
    if (!a || e.defaultPrevented || a.target === '_blank' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href') ?? '';
    if (!href || href.startsWith('#')) return;
    const url = new URL(a.href);
    if (url.origin !== window.location.origin) return;
    e.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  }

  function onPreviewClick(e: MouseEvent<HTMLDivElement>) {
    const a = (e.target as Element).closest('a');
    if (!a) return;
    e.preventDefault();
    const href = a.getAttribute('href') ?? '';
    const hash = href.slice(href.indexOf('#'));
    if (href.includes('#') && hash.length > 1) {
      e.currentTarget
        .querySelector(hash.replace(/[^#\w-]/g, ''))
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    // Delegación de clics de enlaces (`<a>`): con teclado, Enter sobre un enlace también dispara
    // `click`, así que no hace falta un manejador de teclas.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <div
      className={[page.className, className].filter(Boolean).join(' ')}
      style={page.vars as CSSProperties}
      onClick={mode === 'live' ? onLiveClick : undefined}
      onClickCapture={mode === 'preview' ? onPreviewClick : undefined}
    >
      {mode === 'live' && (
        <a
          href="#contenido"
          className="sr-only z-50 rounded-md bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Saltar al contenido
        </a>
      )}
      <SiteHeader page={page} logoUrl={logoUrl} landingPath={landingPath} extra={headerExtra} />
      <main id={mode === 'live' ? 'contenido' : undefined}>{children}</main>
      <SiteFooter page={page} footer={footer} />
      <SiteFloating page={page} />
    </div>
  );
}

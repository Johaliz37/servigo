import { ExternalLinkIcon } from 'lucide-react';
import { companyOrigin } from '@shared/tenant';
import type { PublicShowcase } from '@shared/plans';
import { mediaUrl } from '@client/lib/media-url';
import { ROOT_DOMAIN } from '@client/lib/platform';

/**
 * Sitios de muestra (fase 16, D34): un sitio real de Servigo por nicho, para ver cómo luce
 * antes de crear el demo. La lista sale de la BD (`platform_showcases`, vía `get_public_plans`).
 */
export function Showcases({ showcases }: { showcases: PublicShowcase[] }) {
  if (showcases.length === 0) return null;
  return (
    <section id="ejemplos" aria-labelledby="ejemplos-title" className="scroll-mt-16 py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">Ejemplos</p>
          <h2 id="ejemplos-title" className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Mira Servigo en acción
          </h2>
          <p className="mt-4 text-lg text-pretty text-muted-foreground">
            Así ven tus clientes tu web. Sitios de ejemplo con el plan Pro: navégalos y prueba a reservar (las reservas
            son de prueba).
          </p>
        </div>
        <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {showcases.map((s) => {
            const href = companyOrigin(window.location.href, ROOT_DOMAIN, s.slug);
            const full = mediaUrl(s.coverPath);
            const thumb = mediaUrl(s.coverPath, 'thumb');
            return (
              <li key={s.slug} className="group relative flex flex-col overflow-hidden rounded-xl border bg-background">
                <div className="aspect-[4/3] overflow-hidden bg-muted">
                  {full && thumb && (
                    <img
                      src={thumb}
                      srcSet={`${thumb} 400w, ${full} 1600w`}
                      sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={400}
                      height={300}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs font-medium tracking-wide text-primary uppercase">
                    {s.niche}
                    {s.city && <span className="text-muted-foreground"> · {s.city}</span>}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold">{s.name}</h3>
                  {s.description && <p className="mt-2 flex-1 text-sm text-muted-foreground">{s.description}</p>}
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
                  >
                    Ver sitio
                    <ExternalLinkIcon className="size-4" aria-hidden />
                    <span className="sr-only"> de {s.name} (se abre en otra pestaña)</span>
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

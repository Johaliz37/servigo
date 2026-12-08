/**
 * Dominio raíz visto desde la plataforma: la consola vive en `servigo.<raíz>`
 * (en local, en el host raíz `localhost`).
 */
export const ROOT_DOMAIN =
  window.location.hostname === 'localhost' ? 'localhost' : window.location.hostname.split('.').slice(1).join('.');

declare global {
  interface Window {
    /** Landing (fase 15, D33): país de la visita y catálogo comercial, inyectados por el Worker. */
    __PLATFORM__?: import('@shared/plans').PlatformBoot;
  }
}

/** País de la visita según Cloudflare (ISO 3166-1 alfa-2), o `null`. */
export const visitorCountry = (): string | null => window.__PLATFORM__?.country ?? null;

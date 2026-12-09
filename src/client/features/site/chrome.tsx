/**
 * Encabezado, portada, pie y botones flotantes del sitio del constructor (fase 14, D32).
 * Componentes sin router ni contexto: solo props. Los enlaces son `<a>` normales; `SiteFrame`
 * los convierte en navegación del SPA (sitio publicado) o los anula (vista previa del editor).
 *
 * El esqueleto del Worker (`src/worker/shell.ts`) escribe el mismo HTML del encabezado y la
 * portada; `src/worker/shell-parity.test.tsx` compara ambos. Si cambias el marcado aquí, cámbialo allí.
 */
import { useState, type ReactNode } from 'react';
import { LEGAL_NOTICE_PATH } from '@shared/legal';
import { PRIVACY_PATH } from '@shared/privacy';
import { placeholderBackground, type SitePage } from '@shared/site-builder/page';
import type { Footer } from '@shared/content';
import { SocialIcon } from '@client/components/common/SocialIcon';

export type MediaFn = (path: string, variant?: 'thumb') => string | null;

export const MY_BOOKINGS_PATH = '/mis-reservas';

export function SiteHeader({
  page,
  logoUrl,
  landingPath,
  extra,
}: {
  page: SitePage;
  logoUrl: string | null;
  landingPath: string;
  /** Selector de sede (solo React, con varias sedes). */
  extra?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { header } = page.config;
  const showName = !logoUrl || header.showNameWithLogo;
  return (
    <header className="w-header" data-open={open ? '' : undefined}>
      <a className="w-logo" href={landingPath}>
        {logoUrl && <img src={logoUrl} alt="" width={170} height={46} />}
        {showName ? (
          <span>
            <b>{page.name}</b>
            {header.tagline && <small>{header.tagline}</small>}
          </span>
        ) : (
          <span className="w-sr">{page.name}</span>
        )}
      </a>
      <nav className="w-nav" id="w-nav" aria-label="Principal">
        {page.menu.map((m) => (
          <a key={m.type} href={m.href} onClick={() => setOpen(false)}>
            {m.label}
          </a>
        ))}
        <a href={MY_BOOKINGS_PATH} onClick={() => setOpen(false)}>
          Mis reservas
        </a>
      </nav>
      <div className="w-actions">
        {extra}
        {header.showCta && header.ctaLabel && page.ctaHref && (
          <a className="w-btn w-cta-header" href={page.ctaHref}>
            {header.ctaLabel}
          </a>
        )}
        <button
          className="w-burger"
          type="button"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={open}
          aria-controls="w-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <i></i>
          <i></i>
          <i></i>
        </button>
      </div>
    </header>
  );
}

export function SiteHero({ page, media }: { page: SitePage; media: MediaFn }) {
  const h = page.hero;
  const main = h.image ? media(h.image) : null;
  const thumb = h.image?.endsWith('.webp') ? media(h.image, 'thumb') : null;
  return (
    <section className={`w-hero align-${h.align}`} id="s-hero" data-section="hero" aria-labelledby="s-hero-title">
      {main ? (
        <img
          className="w-photo"
          src={main}
          srcSet={thumb ? `${thumb} 400w, ${main} 1600w` : undefined}
          sizes={thumb ? '100vw' : undefined}
          alt=""
          width={1600}
          height={900}
          fetchPriority="high"
        />
      ) : (
        <div className="w-photo" style={{ backgroundImage: placeholderBackground(0) }}></div>
      )}
      <div className="w-in">
        <h1 id="s-hero-title">{h.title}</h1>
        {h.subtitle && <p className="w-kicker">{h.subtitle}</p>}
        {h.button && page.ctaHref && (
          <a className="w-btn" href={page.ctaHref}>
            {h.button}
          </a>
        )}
      </div>
    </section>
  );
}

const WA_PATH =
  'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z';

/** Barra «Reservar» en pantallas estrechas (con sede) y botón flotante de WhatsApp (Pro). */
export function SiteFloating({ page }: { page: SitePage }) {
  const wa = page.contact.whatsappUrl;
  return (
    <>
      {page.branch && page.ctaHref && (
        <div className="w-bar">
          <a className="w-btn" href={page.ctaHref}>
            Reservar cita
          </a>
          {wa && (
            <a className="w-btn w-ghost" href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              <SocialIcon network="whatsapp" />
            </a>
          )}
        </div>
      )}
      {page.plan === 'pro' && wa && (
        <a className="w-wa" href={wa} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={WA_PATH} />
          </svg>
        </a>
      )}
    </>
  );
}

function Socials({ page }: { page: SitePage }) {
  if (!page.socials.length) return null;
  return (
    <ul className="w-socials">
      {page.socials.map((s) => (
        <li key={s.url}>
          <a
            className="w-social"
            href={s.url}
            {...(/^https?:/.test(s.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            <SocialIcon network={s.network} />
            {s.label?.trim() || socialName(s.network)}
          </a>
        </li>
      ))}
    </ul>
  );
}

const NETWORK_NAMES: Record<string, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  x: 'X',
  youtube: 'YouTube',
  linkedin: 'LinkedIn',
  whatsapp: 'WhatsApp',
  website: 'Sitio web',
  email: 'Correo',
  phone: 'Teléfono',
};
const socialName = (network: string) => NETWORK_NAMES[network] ?? 'Enlace';
export { Socials as SiteSocials };

export function SiteFooter({ page, footer }: { page: SitePage; footer: Partial<Footer> }) {
  const style = page.config.footer.style;
  const c = page.contact;
  // Privacidad y aviso legal van siempre (D31, D36); `showLegal` decide los enlaces propios.
  const links = page.config.footer.showLegal ? (footer.links ?? []) : [];
  return (
    <footer className={`w-footer footer-${style}`} data-section="footer">
      <div className="w-in">
        <div className="w-footer-grid">
          <div>
            <span className="w-footer-name">{page.name}</span>
            {footer.text && <p>{footer.text}</p>}
            {footer.show_socials !== false && <Socials page={page} />}
          </div>
          {style === 'columns' && c.address && (
            <div>
              <h2>Visítanos</h2>
              <p>{c.address}</p>
            </div>
          )}
          {style === 'columns' && (c.phone || c.email) && (
            <div>
              <h2>Contacto</h2>
              {c.phone && (
                <p>
                  <a href={c.phoneUrl ?? undefined}>{c.phone}</a>
                </p>
              )}
              {c.email && (
                <p>
                  <a href={`mailto:${c.email}`}>{c.email}</a>
                </p>
              )}
            </div>
          )}
        </div>
        <nav className="w-legal" aria-label="Enlaces del sitio">
          {links.map((l) => (
            <a
              key={l.url + l.label}
              href={l.url}
              {...(/^https?:/.test(l.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {l.label}
            </a>
          ))}
          <a href={PRIVACY_PATH}>Política de privacidad</a>
          <a href={LEGAL_NOTICE_PATH}>Aviso legal</a>
        </nav>
        <p className="w-legal">
          © {new Date().getFullYear()} {page.name}
          {footer.show_powered_by !== false && (
            <>
              {' · '}
              <a href="https://servigo.roquintech.com">Hecho con Servigo</a>
            </>
          )}
        </p>
      </div>
    </footer>
  );
}

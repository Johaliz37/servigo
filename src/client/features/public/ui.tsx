/**
 * Piezas del sitio público (fase 09): imágenes con `srcset`, precio con descuento, tarjetas de
 * ítem, redes y estados (carga, vacío, error, 404). Sin supabase-js ni zod.
 */
import type { ReactNode } from 'react';
import {
  ClockIcon,
  RefreshCwIcon,
  SearchXIcon,
  ShoppingBagIcon,
  SparklesIcon,
  StoreIcon,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import {
  bookingPath,
  discountDeadline,
  discountOff,
  formatDuration,
  itemPath,
  type PublicItem,
  type PublicSocial,
} from '@shared/public-site';
import { SPLIT_FRAME_CLASS, type ResolvedHero } from '@shared/site-theme';
import { SocialIcon } from '@client/components/common/SocialIcon';
import { Badge } from '@client/components/ui/badge';
import { Button } from '@client/components/ui/button';
import { Skeleton } from '@client/components/ui/skeleton';
import { useCompany } from '@client/app/tenant-context';
import { messageOf } from '@client/lib/messages';
import { mediaUrl } from '@client/lib/media-url';
import { cn } from '@client/lib/utils';
import { socialLabel, useMoney } from './hooks';

// ---------------------------------------------------------------------------
// Imágenes
// ---------------------------------------------------------------------------

/**
 * Imagen del bucket con miniatura (400 px) y versión grande (1600 px) en `srcset`. `priority`
 * para la primera imagen visible (encabezado): carga inmediata y `fetchpriority="high"`.
 */
export function PublicImg({
  path,
  alt,
  width,
  height,
  sizes,
  priority = false,
  className,
}: {
  path: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const main = mediaUrl(path)!;
  const thumb = path.endsWith('.webp') ? mediaUrl(path, 'thumb') : null;
  return (
    <img
      src={main}
      srcSet={thumb ? `${thumb} 400w, ${main} 1600w` : undefined}
      sizes={thumb ? sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
      className={className}
    />
  );
}

const PLACEHOLDER_ICON: Record<'service' | 'product' | 'branch', LucideIcon> = {
  service: SparklesIcon,
  product: ShoppingBagIcon,
  branch: StoreIcon,
};

/**
 * Fondo de marca cuando no hay foto (fase 14): trama sobre el primario con el logo de la
 * empresa (o su ícono de pestaña) en una placa clara; sin logo, un ícono según el tipo.
 * `label` solo se usa para patrocinadores (inicial del nombre).
 */
export function BrandPlaceholder({
  label,
  kind,
  className,
}: {
  label?: string;
  kind?: 'service' | 'product' | 'branch';
  className?: string;
}) {
  const company = useCompany();
  const logo = company.logoUrl ?? company.faviconUrl;
  const Icon = kind ? PLACEHOLDER_ICON[kind] : null;
  return (
    <div
      aria-hidden
      className={cn(
        'brand-pattern flex items-center justify-center text-4xl font-semibold text-primary-foreground/90',
        className,
      )}
    >
      {kind && logo ? (
        <img
          src={logo}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          className="size-[28%] max-h-24 max-w-24 min-w-12 rounded-2xl bg-white/90 object-contain p-2 shadow-sm"
        />
      ) : Icon ? (
        <Icon className="size-[22%] max-h-16 min-h-8 max-w-16 min-w-8 opacity-90" strokeWidth={1.5} />
      ) : (
        (label ?? '').charAt(0).toUpperCase()
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Encabezado (hero) según la plantilla
// ---------------------------------------------------------------------------

/** Logo de la empresa en la portada: el horizontal si hay, si no el cuadrado. */
export function HeroLogo({ className }: { className?: string }) {
  const company = useCompany();
  const wide = company.logoWideUrl;
  const logo = wide ?? company.logoUrl;
  if (!logo) return null;
  return (
    <img
      src={logo}
      alt=""
      width={wide ? 240 : 80}
      height={80}
      className={cn(
        'mb-2 inline-block rounded-2xl bg-white/90 object-contain p-1.5 shadow-sm',
        wide ? 'h-16 w-auto max-w-[min(18rem,100%)] px-3' : 'size-20',
        className,
      )}
    />
  );
}

/**
 * Portada de inicio y sede. `hero` llega resuelto (`resolveHero`): del Worker en el sitio
 * público (`PublicSite.hero`, `PublicBranch.hero`) y calculado en el panel para la vista previa.
 * Así el cálculo no viaja en el JS público. `actions` recibe las clases de los botones.
 */
export function Hero({
  hero: h,
  image,
  imageHeight = 900,
  title,
  titleId,
  section,
  children,
  actions,
}: {
  hero: ResolvedHero;
  image: string | null | undefined;
  imageHeight?: number;
  title: string;
  titleId?: string;
  section?: string;
  children?: (h: { sub: string }) => ReactNode;
  actions?: (h: { primary: string; secondary: string }) => ReactNode;
}) {
  const primary = h.invertCta ? 'bg-primary-foreground text-primary hover:bg-primary-foreground/90' : '';
  const secondary = h.overlay
    ? 'border-current/50 bg-transparent text-inherit hover:bg-current/10 hover:text-inherit'
    : '';
  return (
    <section data-section={section} aria-labelledby={titleId} className={h.section}>
      {image && !h.split && (
        <>
          <PublicImg
            path={image}
            alt=""
            width={1600}
            height={imageHeight}
            sizes="100vw"
            priority
            className={cn('absolute inset-0 -z-10 size-full object-cover', h.image)}
          />
          {h.veil && <div aria-hidden className="absolute inset-0 -z-10" style={{ background: h.veil }} />}
        </>
      )}
      <div className={h.inner}>
        <div className={h.text}>
          {h.showLogo && <HeroLogo />}
          {h.eyebrow && <span aria-hidden className={h.eyebrow} />}
          <h1 id={titleId} className={h.h1}>
            {title}
          </h1>
          {children?.({ sub: h.sub })}
          {actions && <div className={h.actions}>{actions({ primary, secondary })}</div>}
        </div>
        {image && h.split && (
          <div className={SPLIT_FRAME_CLASS}>
            <PublicImg
              path={image}
              alt=""
              width={1200}
              height={1500}
              sizes="(min-width: 1024px) 45vw, 100vw"
              priority
              className={cn('size-full object-cover', h.image)}
            />
          </div>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Precio
// ---------------------------------------------------------------------------

/** Precio final, el base tachado si hay descuento y el badge con la fecha límite. */
export function ItemPrice({
  item,
  size = 'sm',
  className,
}: {
  item: Pick<PublicItem, 'price' | 'final_price' | 'discount'>;
  size?: 'sm' | 'lg';
  className?: string;
}) {
  const company = useCompany();
  const money = useMoney();
  const d = item.discount;
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1', className)}>
      <span className={cn('font-semibold tabular-nums', size === 'lg' ? 'text-2xl' : 'text-base')}>
        {money(item.final_price)}
      </span>
      {d && (
        <>
          <s className={cn('text-muted-foreground tabular-nums', size === 'lg' ? 'text-base' : 'text-sm')}>
            <span className="sr-only">Antes: </span>
            {money(item.price)}
          </s>
          <Badge className="bg-primary/10 text-primary hover:bg-primary/10" title={d.label ?? undefined}>
            {discountOff(d, money, company.locale)} · {discountDeadline(d, company.timezone, company.locale)}
          </Badge>
        </>
      )}
    </div>
  );
}

export function Duration({ minutes, className }: { minutes: number | null; className?: string }) {
  const text = formatDuration(minutes);
  if (!text) return null;
  return (
    <span className={cn('inline-flex items-center gap-1 text-sm text-muted-foreground', className)}>
      <ClockIcon aria-hidden className="size-3.5" />
      {text}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Tarjeta de ítem
// ---------------------------------------------------------------------------

/** Tarjeta de servicio o producto: toda la parte superior lleva al detalle. */
export function ItemCard({
  item,
  branchSlug,
  className,
}: {
  item: PublicItem;
  branchSlug: string;
  className?: string;
}) {
  const href = itemPath(branchSlug, item);
  return (
    <article
      className={cn(
        'item-card group flex h-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs',
        className,
      )}
    >
      <Link to={href} className="flex flex-1 flex-col focus-visible:outline-none">
        <div className="item-media relative aspect-[4/3] overflow-hidden bg-muted">
          {item.cover ? (
            <PublicImg
              path={item.cover.path}
              alt={item.cover.alt ?? ''}
              width={400}
              height={300}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 85vw"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <BrandPlaceholder kind={item.kind} className="size-full" />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <h3 className="leading-snug font-semibold group-hover:underline group-focus-visible:underline">
            {item.name}
          </h3>
          {item.short_description && (
            <p className="line-clamp-2 text-sm text-muted-foreground">{item.short_description}</p>
          )}
          <Duration minutes={item.duration_minutes} />
          <ItemPrice item={item} className="mt-auto pt-2" />
        </div>
      </Link>
      {item.kind === 'service' && (
        <div className="px-4 pb-4">
          <Button asChild className="w-full">
            <Link to={bookingPath(branchSlug, item.id)} aria-label={`Reservar ${item.name}`}>
              Reservar
            </Link>
          </Button>
        </div>
      )}
    </article>
  );
}

export function ItemCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-2 p-4">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-5 w-1/3" />
      </div>
    </div>
  );
}

/**
 * Lista de precios compacta (fase 14): para productos o complementos sin foto, donde una
 * tarjeta grande con un fondo vacío solo estorba.
 */
export function PriceList({ items, branchSlug }: { items: PublicItem[]; branchSlug: string }) {
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card text-card-foreground">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            to={itemPath(branchSlug, item)}
            className="group flex items-start justify-between gap-4 px-4 py-4 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none sm:px-5"
          >
            <span className="min-w-0 space-y-0.5">
              <span className="block font-medium group-hover:underline">{item.name}</span>
              {item.short_description && (
                <span className="block text-sm text-muted-foreground">{item.short_description}</span>
              )}
              <Duration minutes={item.duration_minutes} />
            </span>
            <ItemPrice item={item} className="shrink-0 justify-end text-right" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Redes
// ---------------------------------------------------------------------------

const externalProps = (url: string) =>
  /^https?:\/\//.test(url) ? { target: '_blank', rel: 'noopener noreferrer' } : {};

/** Iconos con etiqueta (`large`) o solo iconos (footer). */
export function SocialLinks({ links, large = false }: { links: PublicSocial[]; large?: boolean }) {
  if (!links.length) return null;
  return (
    <ul className={cn('flex flex-wrap', large ? 'justify-center gap-3 sm:gap-4' : 'gap-1')}>
      {links.map((s) => (
        <li key={s.url}>
          {large ? (
            <a
              href={s.url}
              {...externalProps(s.url)}
              className="flex min-w-28 flex-col items-center gap-2 rounded-xl border bg-card px-4 py-4 text-sm font-medium transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <SocialIcon network={s.network} className="size-7" />
              {socialLabel(s)}
            </a>
          ) : (
            <a
              href={s.url}
              {...externalProps(s.url)}
              aria-label={socialLabel(s)}
              title={socialLabel(s)}
              className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <SocialIcon network={s.network} className="size-4" />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Secciones y estados
// ---------------------------------------------------------------------------

export function Section({
  id,
  title,
  description,
  children,
  className,
  section,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Marca para las pruebas E2E (orden 3.1–3.5). */
  section?: string;
}) {
  return (
    <section aria-labelledby={`${id}-title`} id={id} data-section={section} className={cn('py-10 sm:py-14', className)}>
      <div className="mx-auto max-w-6xl px-4">
        <div className="section-head mb-6 space-y-1">
          <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h2>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

export function QueryError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">No pudimos cargar esta página</h1>
      <p className="text-muted-foreground">{messageOf(error)}</p>
      <Button onClick={onRetry}>
        <RefreshCwIcon aria-hidden /> Reintentar
      </Button>
    </div>
  );
}

export function PublicNotFound({
  title,
  message,
  icon: Icon = SearchXIcon,
}: {
  title: string;
  message: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <Icon aria-hidden className="size-12 text-muted-foreground" />
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">{message}</p>
      <Button asChild variant="outline">
        <Link to="/">Ir al inicio</Link>
      </Button>
    </div>
  );
}

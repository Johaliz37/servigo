import { useEffect } from 'react';
import { CalendarCheckIcon, MailIcon, MapPinIcon, NavigationIcon, PhoneIcon, SparklesIcon } from 'lucide-react';
import { Link, useParams } from 'react-router';
import {
  bookingPath,
  mapsUrl,
  telUrl,
  whatsappUrl,
  type PublicBranch,
  type PublicItem,
  type PublicSponsor,
} from '@shared/public-site';
import { EmptyState } from '@client/components/common/EmptyState';
import { SocialIcon } from '@client/components/common/SocialIcon';
import { Button } from '@client/components/ui/button';
import { Skeleton } from '@client/components/ui/skeleton';
import { useCompany } from '@client/app/tenant-context';
import { cn } from '@client/lib/utils';
import { SnapCarousel } from './SnapCarousel';
import { isNotFound, usePublicBranch, usePublicSite } from './api';
import { rememberBranch, useDocumentTitle } from './hooks';
import {
  BrandPlaceholder,
  Hero,
  ItemCard,
  ItemCardSkeleton,
  PriceList,
  PublicImg,
  PublicNotFound,
  QueryError,
  Section,
  SocialLinks,
} from './ui';

// ---------------------------------------------------------------------------
// 3.1 Encabezado
// ---------------------------------------------------------------------------

function useWhatsapp(data: PublicBranch) {
  const site = usePublicSite();
  return whatsappUrl(
    data.branch.whatsapp ?? site.data?.company.contact.whatsapp,
    `Hola, quiero información de ${data.branch.name}`,
  );
}

function BranchHeader({ data }: { data: PublicBranch }) {
  const { branch } = data;
  const title = branch.header.title?.trim() || branch.name;
  const subtitle = branch.header.subtitle?.trim();
  const whatsapp = useWhatsapp(data);
  const phone = telUrl(branch.phone);
  const maps = mapsUrl(branch);
  const address = [branch.address, branch.city].filter(Boolean).join(', ');

  return (
    <Hero
      hero={data.hero}
      image={data.hero.image_path}
      title={title}
      titleId="sede-title"
      section="header"
      actions={({ primary, secondary }) => (
        <>
          <Button asChild size="lg" className={primary}>
            <Link to={bookingPath(branch.slug)}>
              <CalendarCheckIcon aria-hidden /> Reservar
            </Link>
          </Button>
          {whatsapp && (
            <Button asChild size="lg" variant="outline" className={secondary}>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                <SocialIcon network="whatsapp" /> WhatsApp
              </a>
            </Button>
          )}
          {phone && (
            <Button asChild size="lg" variant="outline" className={secondary}>
              <a href={phone}>
                <PhoneIcon aria-hidden /> Llamar
              </a>
            </Button>
          )}
        </>
      )}
    >
      {({ sub }) => (
        <>
          {subtitle && <p className={sub}>{subtitle}</p>}
          {address &&
            (maps ? (
              <a
                href={maps}
                target="_blank"
                rel="noopener noreferrer"
                className={cn('inline-flex items-center gap-1.5 text-sm underline-offset-4 hover:underline', sub)}
              >
                <MapPinIcon aria-hidden className="size-4 shrink-0" />
                {address}
                <span className="sr-only"> (abre Google Maps)</span>
              </a>
            ) : (
              <p className={cn('inline-flex items-center gap-1.5 text-sm', sub)}>
                <MapPinIcon aria-hidden className="size-4 shrink-0" />
                {address}
              </p>
            ))}
        </>
      )}
    </Hero>
  );
}

// ---------------------------------------------------------------------------
// Visítanos (fase 14): dirección, cómo llegar y contacto antes del footer
// ---------------------------------------------------------------------------

function VisitSection({ data }: { data: PublicBranch }) {
  const site = usePublicSite();
  const { branch } = data;
  const address = [branch.address, branch.city].filter(Boolean).join(', ');
  const maps = mapsUrl(branch);
  const phoneText = branch.phone ?? site.data?.company.contact.phone;
  const phone = telUrl(phoneText);
  const whatsapp = whatsappUrl(
    branch.whatsapp ?? site.data?.company.contact.whatsapp,
    `Hola, quiero información de ${branch.name}`,
  );
  const email = site.data?.company.contact.email;
  if (!address && !phone && !whatsapp && !email) return null;

  const row = 'flex items-start gap-3 rounded-xl border bg-card p-4 text-sm';
  const icon = 'mt-0.5 size-5 shrink-0 text-primary';
  return (
    <Section id="visitanos" title="Visítanos" className="bg-muted/40">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {address && (
          <div className={row}>
            <MapPinIcon aria-hidden className={icon} />
            <div className="min-w-0 space-y-2">
              <p className="font-medium">Dirección</p>
              <p className="text-muted-foreground">{address}</p>
              {maps && (
                <Button asChild size="sm" variant="outline">
                  <a href={maps} target="_blank" rel="noopener noreferrer">
                    <NavigationIcon aria-hidden /> Cómo llegar
                    <span className="sr-only"> (abre Google Maps)</span>
                  </a>
                </Button>
              )}
            </div>
          </div>
        )}
        {(phone || whatsapp) && (
          <div className={row}>
            <PhoneIcon aria-hidden className={icon} />
            <div className="min-w-0 space-y-2">
              <p className="font-medium">Teléfono</p>
              {phone && (
                <a href={phone} className="block text-muted-foreground underline-offset-4 hover:underline">
                  {phoneText}
                </a>
              )}
              {whatsapp && (
                <Button asChild size="sm" variant="outline">
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                    <SocialIcon network="whatsapp" /> Escríbenos
                  </a>
                </Button>
              )}
            </div>
          </div>
        )}
        {email && (
          <div className={row}>
            <MailIcon aria-hidden className={icon} />
            <div className="min-w-0 space-y-2">
              <p className="font-medium">Correo</p>
              <a
                href={`mailto:${email}`}
                className="block break-all text-muted-foreground underline-offset-4 hover:underline"
              >
                {email}
              </a>
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}

/** Botón «Reservar» siempre a mano en móvil (la ficha tiene el suyo). */
function MobileBookingBar({ data }: { data: PublicBranch }) {
  const whatsapp = useWhatsapp(data);
  return (
    <>
      <div aria-hidden className="h-20 sm:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t bg-background/95 p-3 backdrop-blur sm:hidden">
        <Button asChild size="lg" className="flex-1">
          <Link to={bookingPath(data.branch.slug)}>
            <CalendarCheckIcon aria-hidden /> Reservar cita
          </Link>
        </Button>
        {whatsapp && (
          <Button asChild size="lg" variant="outline" className="px-3">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              <SocialIcon network="whatsapp" />
            </a>
          </Button>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// 3.2 Servicios (carrusel) y productos
// ---------------------------------------------------------------------------

function ServicesCarousel({ items, branchSlug }: { items: PublicItem[]; branchSlug: string }) {
  // Con uno o dos servicios el carrusel deja media pantalla vacía: rejilla. La foto conserva el
  // 4:3 con que se recorta al subirla (catálogo); otra proporción cortaría textos de la imagen.
  if (items.length <= 2) {
    return (
      <ul className={cn('grid gap-6', items.length === 2 ? 'sm:grid-cols-2' : 'max-w-xl')}>
        {items.map((item) => (
          <li key={item.id}>
            <ItemCard item={item} branchSlug={branchSlug} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <SnapCarousel
      items={items}
      label="Carrusel de servicios"
      itemKey={(item) => item.id}
      itemLabel={(item) => item.name}
      renderItem={(item) => <ItemCard item={item} branchSlug={branchSlug} />}
    />
  );
}

// ---------------------------------------------------------------------------
// 3.3 Patrocinadores
// ---------------------------------------------------------------------------

function SponsorCard({ sponsor }: { sponsor: PublicSponsor }) {
  const body = (
    <>
      <div className="flex h-20 w-full items-center justify-center">
        {sponsor.image_path ? (
          <PublicImg
            path={sponsor.image_path}
            alt={sponsor.name}
            width={160}
            height={80}
            sizes="160px"
            className="max-h-20 w-auto max-w-full object-contain"
          />
        ) : (
          <BrandPlaceholder label={sponsor.name} className="size-16 rounded-full text-2xl" />
        )}
      </div>
      <p className="font-medium">{sponsor.name}</p>
      {sponsor.description && <p className="text-sm text-muted-foreground">{sponsor.description}</p>}
    </>
  );
  const className = 'flex h-full flex-col items-center gap-2 rounded-xl border bg-card p-5 text-center';
  return (
    <li>
      {sponsor.url ? (
        <a
          href={sponsor.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className={cn(
            className,
            'transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          )}
        >
          {body}
        </a>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------

function BranchSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-[22rem] rounded-none sm:h-[28rem]" />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <Skeleton className="mb-6 h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ItemCardSkeleton />
          <ItemCardSkeleton />
          <ItemCardSkeleton />
        </div>
      </div>
    </div>
  );
}

/** Página de la sede (fase 09 §3): 3.1 encabezado · 3.2 servicios · 3.3 patrocinadores · 3.4 redes. */
export function Component() {
  const { branchSlug = '' } = useParams();
  const company = useCompany();
  const query = usePublicBranch(branchSlug.toLowerCase());
  const data = query.data;
  useDocumentTitle(data ? `${data.branch.name} · ${company.name}` : null);

  useEffect(() => {
    if (data) rememberBranch(company.id, data.branch.slug);
  }, [data, company.id]);

  if (query.isPending) return <BranchSkeleton />;
  if (query.isError) {
    return isNotFound(query.error) ? (
      <PublicNotFound
        title="Esta sede no existe"
        message="Puede que haya cambiado de dirección o ya no esté disponible."
      />
    ) : (
      <QueryError error={query.error} onRetry={() => void query.refetch()} />
    );
  }

  const slug = data!.branch.slug;
  const { services, products, sponsors, socials } = data!;

  return (
    <>
      <BranchHeader data={data!} />

      <Section id="servicios" section="services" title="Servicios" description="Elige un servicio y reserva en línea.">
        {services.length ? (
          <ServicesCarousel items={services} branchSlug={slug} />
        ) : (
          <EmptyState icon={SparklesIcon} title="Pronto publicaremos nuestros servicios" />
        )}
      </Section>

      {products.length > 0 && (
        <Section id="productos" section="products" title="Productos" className="pt-0 sm:pt-0">
          {products.some((p) => p.cover) ? (
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {products.map((p) => (
                <li key={p.id}>
                  <ItemCard item={p} branchSlug={slug} />
                </li>
              ))}
            </ul>
          ) : (
            <PriceList items={products} branchSlug={slug} />
          )}
        </Section>
      )}

      {sponsors.length > 0 && (
        <Section id="patrocinadores" section="sponsors" title="Patrocinadores" className="bg-muted/30">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {sponsors.map((s) => (
              <SponsorCard key={s.name + (s.url ?? '')} sponsor={s} />
            ))}
          </ul>
        </Section>
      )}

      {socials.length > 0 && (
        <Section id="redes" section="socials" title="Síguenos" className="text-center [&_h2]:text-center">
          <SocialLinks links={socials} large />
        </Section>
      )}

      <VisitSection data={data!} />
      <MobileBookingBar data={data!} />
    </>
  );
}

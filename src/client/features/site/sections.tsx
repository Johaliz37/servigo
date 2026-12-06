/**
 * Secciones del sitio del constructor (fase 14, D32), en el orden y con la visibilidad que
 * calcula `buildSitePage`. Las conectadas reutilizan las piezas del portal público (tarjetas de
 * ítem, carrusel, precios); las de texto libre interpretan su formato con `site-builder/text`.
 */
import type { ReactNode } from 'react';
import { ArrowRightIcon, MapPinIcon } from 'lucide-react';
import {
  bookingPath,
  branchPath,
  formatDuration,
  type PublicBranchCard,
  type PublicItem,
  type PublicSponsor,
} from '@shared/public-site';
import { placeholderBackground, type SitePage } from '@shared/site-builder/page';
import { sectionAnchor, type LaidOutSection } from '@shared/site-builder/sections';
import { paragraphs, parseEvents, parseHours, parseTeam, weekdayIn } from '@shared/site-builder/text';
import { galleryLimit, type SectionType, type SiteSection } from '@shared/site-builder/types';
import { useCompany } from '@client/app/tenant-context';
import { cn } from '@client/lib/utils';
import { MY_BOOKINGS_PATH, SiteHero, SiteSocials, type MediaFn } from './chrome';
import { SnapCarousel } from '../public/SnapCarousel';
import { BrandPlaceholder, ItemCard, ItemPrice, PriceList, PublicImg } from '../public/ui';
import { useMoney } from '../public/hooks';

interface SectionProps {
  s: SiteSection;
  page: SitePage;
  media: MediaFn;
}

function Head({ s }: { s: SiteSection }) {
  return (
    <>
      <h2 className="w-h2" id={`${sectionAnchor(s.type)}-title`}>
        {s.title}
      </h2>
      {s.subtitle && <p className="w-sub">{s.subtitle}</p>}
    </>
  );
}

function Wrap({ s, alt, children }: { s: SiteSection; alt: boolean; children: ReactNode }) {
  const id = sectionAnchor(s.type);
  return (
    <section className={cn('w-section', alt && 'w-alt')} id={id} data-section={s.type} aria-labelledby={`${id}-title`}>
      <div className="w-in">
        <Head s={s} />
        {children}
      </div>
    </section>
  );
}

/** Foto del constructor o, sin ella, el fondo de respaldo con los colores de marca. */
function Photo({ path, i, className }: { path: string | null | undefined; i: number; className?: string }) {
  return path ? (
    <PublicImg
      path={path}
      alt=""
      width={800}
      height={600}
      sizes="(min-width: 768px) 50vw, 100vw"
      className={cn('w-img', className)}
    />
  ) : (
    <div aria-hidden className={cn('w-img', className)} style={{ backgroundImage: placeholderBackground(i) }} />
  );
}

function About({ s, alt }: SectionProps & { alt: boolean }) {
  const id = sectionAnchor(s.type);
  return (
    <section className={cn('w-section', alt && 'w-alt')} id={id} data-section={s.type} aria-labelledby={`${id}-title`}>
      <div className="w-in w-two">
        <Photo path={s.image} i={2} />
        <div>
          <Head s={s} />
          {paragraphs(s.body).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cta({ s, page }: SectionProps) {
  const id = sectionAnchor(s.type);
  return (
    <section className="w-cta" id={id} data-section={s.type} aria-labelledby={`${id}-title`}>
      <Photo path={s.image} i={3} className="w-photo" />
      <div className="w-in">
        <h2 className="w-h2" id={`${id}-title`}>
          {s.title}
        </h2>
        {s.subtitle && <p>{s.subtitle}</p>}
        {s.button && page.ctaHref && (
          <a className="w-btn" href={page.ctaHref}>
            {s.button}
          </a>
        )}
      </div>
    </section>
  );
}

function Services({ page }: SectionProps) {
  const branch = page.branch!;
  const items = branch.services;
  const slug = branch.branch.slug;
  // Con uno o dos servicios el carrusel deja media pantalla vacía: rejilla.
  if (items.length <= 2) {
    return (
      <ul className={cn('grid gap-6', items.length === 2 ? '@xl:grid-cols-2' : 'max-w-xl')}>
        {items.map((item) => (
          <li key={item.id}>
            <ItemCard item={item} branchSlug={slug} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <SnapCarousel
      items={items}
      label="Carrusel de servicios"
      // Medidas por contenedor: la vista móvil del editor se ve como un móvil.
      itemClassName="basis-[85%] @xl:basis-[calc((100%-1rem)/2)] @4xl:basis-[calc((100%-2rem)/3)]"
      itemKey={(item) => item.id}
      itemLabel={(item) => item.name}
      renderItem={(item) => <ItemCard item={item} branchSlug={slug} />}
    />
  );
}

function Products({ page }: SectionProps) {
  const branch = page.branch!;
  const items = branch.products;
  if (!items.some((p) => p.cover)) return <PriceList items={items} branchSlug={branch.branch.slug} />;
  return (
    <ul className="w-grid">
      {items.map((p) => (
        <li key={p.id}>
          <ItemCard item={p} branchSlug={branch.branch.slug} />
        </li>
      ))}
    </ul>
  );
}

function FeaturedCard({ item, i }: { item: PublicItem; i: number }) {
  return (
    <article className="w-card">
      {item.cover ? (
        <PublicImg
          path={item.cover.path}
          alt={item.cover.alt ?? ''}
          width={400}
          height={300}
          sizes="(min-width: 768px) 33vw, 100vw"
          className="w-img"
        />
      ) : (
        <div aria-hidden className="w-img" style={{ backgroundImage: placeholderBackground(i + 1) }} />
      )}
      <div className="w-card-body">
        <h3>{item.name}</h3>
        {item.short_description && <p>{item.short_description}</p>}
        <ItemPrice item={item} className="pt-2" />
      </div>
    </article>
  );
}

function Featured({ s, page }: SectionProps) {
  return (
    <>
      <ul className="w-grid">
        {page.featured.map((item, i) => (
          <li key={item.id}>
            <FeaturedCard item={item} i={i} />
          </li>
        ))}
      </ul>
      {s.button && (
        <div className="w-center">
          <a className="w-btn w-ghost" href={`#${sectionAnchor('services')}`}>
            {s.button}
          </a>
        </div>
      )}
    </>
  );
}

function Gallery({ s, page }: SectionProps) {
  const n = galleryLimit(page.plan);
  return (
    <div className="w-gallery">
      {Array.from({ length: n }, (_, i) => (
        <Photo key={i} path={s.images[i]} i={i} />
      ))}
    </div>
  );
}

function Hours({ s, page }: SectionProps) {
  const company = useCompany();
  const rows = parseHours(s.body, weekdayIn(page.branch?.branch.timezone ?? company.timezone));
  return (
    <div className="w-table">
      {rows.map((r, i) => (
        <div key={i} className={cn('w-row', r.closed && 'closed', r.today && 'today')}>
          <span>
            {r.label}
            {r.today && <span className="w-badge">Hoy</span>}
          </span>
          <span>{r.hours}</span>
        </div>
      ))}
    </div>
  );
}

function Booking({ page }: SectionProps) {
  const branch = page.branch!;
  const money = useMoney();
  return (
    <div className="w-booking">
      <ul>
        {branch.services.map((item) => {
          const duration = formatDuration(item.duration_minutes);
          return (
            <li key={item.id}>
              <span>
                <b>{item.name}</b>
                <small>{[duration, money(item.final_price)].filter(Boolean).join(' · ')}</small>
              </span>
              <a
                className="w-btn"
                href={bookingPath(branch.branch.slug, item.id)}
                aria-label={`Reservar cita: ${item.name}`}
              >
                Reservar
              </a>
            </li>
          );
        })}
      </ul>
      <a className="w-btn w-ghost" href={MY_BOOKINGS_PATH}>
        Consultar mi reserva
      </a>
    </div>
  );
}

function Events({ s }: SectionProps) {
  return (
    <div className="w-events">
      {parseEvents(s.body).map((e, i) => (
        <article key={i} className="w-event">
          <div className="w-date">{e.date}</div>
          <div>
            <h3>{e.title}</h3>
            {e.description && <p>{e.description}</p>}
          </div>
        </article>
      ))}
    </div>
  );
}

function Team({ s }: SectionProps) {
  return (
    <ul className="w-grid">
      {parseTeam(s.body).map((p, i) => (
        <li key={i} className="w-person">
          <div aria-hidden className="w-avatar">
            {p.initials}
          </div>
          <h3>{p.name}</h3>
          {p.role && <p>{p.role}</p>}
        </li>
      ))}
    </ul>
  );
}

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
          className={cn(className, 'transition-colors hover:border-primary')}
        >
          {body}
        </a>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}

function Sponsors({ page }: SectionProps) {
  return (
    <ul className="grid grid-cols-2 gap-4 @2xl:grid-cols-4">
      {page.branch!.sponsors.map((s) => (
        <SponsorCard key={s.name + (s.url ?? '')} sponsor={s} />
      ))}
    </ul>
  );
}

function BranchCard({ branch }: { branch: PublicBranchCard }) {
  return (
    <li>
      <a
        href={branchPath(branch.slug)}
        className="group relative flex aspect-[16/9] overflow-hidden rounded-[var(--w-radio-foto)] bg-muted"
      >
        {branch.cover_image_path ? (
          <PublicImg
            path={branch.cover_image_path}
            alt=""
            width={800}
            height={500}
            sizes="(min-width: 640px) 50vw, 100vw"
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <BrandPlaceholder kind="branch" className="absolute inset-0" />
        )}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
        <span className="relative mt-auto flex w-full items-end justify-between gap-3 p-5 text-white">
          <span className="min-w-0">
            <span className="block truncate text-xl font-semibold">{branch.name}</span>
            {branch.city && (
              <span className="mt-0.5 flex items-center gap-1 text-sm text-white/85">
                <MapPinIcon aria-hidden className="size-3.5" />
                {branch.city}
              </span>
            )}
          </span>
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/20 group-hover:bg-white group-hover:text-black"
          >
            <ArrowRightIcon className="size-5" />
          </span>
        </span>
      </a>
    </li>
  );
}

function Branches({ branches }: { branches: PublicBranchCard[] }) {
  return (
    <ul className="grid gap-6 @2xl:grid-cols-2">
      {branches.map((b) => (
        <BranchCard key={b.slug} branch={b} />
      ))}
    </ul>
  );
}

function MapSection({ page }: SectionProps) {
  const c = page.contact;
  return (
    <div className="w-map">
      <div className="w-plan" role="img" aria-label="Mapa de ubicación">
        <span className="w-pin"></span>
      </div>
      <div>
        {c.address && <p className="w-address">{c.address}</p>}
        {c.mapsUrl && (
          <a className="w-btn" href={c.mapsUrl} target="_blank" rel="noopener noreferrer">
            Cómo llegar<span className="w-sr"> (abre Google Maps)</span>
          </a>
        )}
      </div>
    </div>
  );
}

function Contact({ page }: SectionProps) {
  const c = page.contact;
  const data: [string, string | null, string | null][] = [
    ['Teléfono', c.phone, c.phoneUrl],
    ['WhatsApp', c.whatsapp, c.whatsappUrl],
    ['Correo', c.email, c.email ? `mailto:${c.email}` : null],
    ['Dirección', c.address, c.mapsUrl],
  ];
  return (
    <>
      <div className="w-contact">
        {data
          .filter(([, value]) => value)
          .map(([label, value, href]) => (
            <a
              key={label}
              className="w-datum"
              href={href ?? undefined}
              {...(href && /^https?:/.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              <small>{label}</small>
              <span>{value}</span>
            </a>
          ))}
      </div>
      <SiteSocials page={page} />
    </>
  );
}

const INNER: Partial<Record<SectionType, (p: SectionProps) => ReactNode>> = {
  services: Services,
  products: Products,
  featured: Featured,
  gallery: Gallery,
  hours: Hours,
  booking: Booking,
  events: Events,
  team: Team,
  sponsors: Sponsors,
  map: MapSection,
  contact: Contact,
};

function SectionView({
  item,
  page,
  media,
  branches,
}: {
  item: LaidOutSection;
  page: SitePage;
  media: MediaFn;
  branches: PublicBranchCard[];
}) {
  const { section: s, alt } = item;
  const props = { s, page, media };
  if (s.type === 'hero') return <SiteHero page={page} media={media} />;
  if (s.type === 'about') return <About {...props} alt={alt} />;
  if (s.type === 'cta') return <Cta {...props} />;
  if (s.type === 'branches')
    return (
      <Wrap s={s} alt={alt}>
        <Branches branches={branches} />
      </Wrap>
    );
  const Inner = INNER[s.type]!;
  return (
    <Wrap s={s} alt={alt}>
      <Inner {...props} />
    </Wrap>
  );
}

/** Todas las secciones visibles de la página, en orden. */
export function SiteSections({
  page,
  media,
  branches,
}: {
  page: SitePage;
  media: MediaFn;
  branches: PublicBranchCard[];
}) {
  return (
    <>
      {page.sections.map((item) => (
        <SectionView key={item.section.type} item={item} page={page} media={media} branches={branches} />
      ))}
    </>
  );
}

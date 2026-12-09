import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowRightIcon,
  BellRingIcon,
  Building2Icon,
  CakeSliceIcon,
  CalendarCheckIcon,
  CarIcon,
  CheckIcon,
  ClipboardListIcon,
  DumbbellIcon,
  GlobeIcon,
  HotelIcon,
  LayoutDashboardIcon,
  LockKeyholeIcon,
  PawPrintIcon,
  ScissorsIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  SparklesIcon,
  StethoscopeIcon,
  TagIcon,
  UsersIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import { DEMO_DAYS, DEMO_MAX_DAILY } from '@shared/demo';
import { currencyForCountry, formatPlanPrice } from '@shared/plans';
import { Button } from '@client/components/ui/button';
import heroPanel from './img/panel-inicio.webp';
import heroPhone from './img/panel-movil.webp';
import { PanelShowcase } from './PanelShowcase';
import { Pricing, type LeadIntent } from './Pricing';
import { SectionHeader } from './SectionHeader';
import { ServigoLogo, ServigoMark } from './ServigoLogo';
import { Showcases } from './Showcases';

// Los formularios (react-hook-form, zod, Turnstile) van en un chunk aparte: no frenan el primer pintado.
const DemoDialog = lazy(() => import('./forms/DemoDialog'));
const LeadDialog = lazy(() => import('./forms/LeadDialog'));

const NICHES = [
  { icon: ScissorsIcon, label: 'Barberías y peluquerías' },
  { icon: SparklesIcon, label: 'Centros de estética y spas' },
  { icon: StethoscopeIcon, label: 'Consultorios' },
  { icon: HotelIcon, label: 'Hoteles y alojamientos' },
  { icon: CarIcon, label: 'Lavaderos y talleres' },
  { icon: CakeSliceIcon, label: 'Pastelerías por encargo' },
  { icon: DumbbellIcon, label: 'Entrenadores y estudios' },
  { icon: PawPrintIcon, label: 'Peluquerías caninas' },
];

const FEATURES = [
  {
    icon: GlobeIcon,
    title: 'Tu web profesional',
    text: 'Con tu marca, tus colores y tus fotos. Elige secciones y diseño desde el panel, sin saber de código.',
  },
  {
    icon: CalendarCheckIcon,
    title: 'Reservas las 24 horas',
    text: 'Tus clientes eligen servicio, sede y hora sin crear cuenta, y consultan o cancelan con un código.',
  },
  {
    icon: LayoutDashboardIcon,
    title: 'Agenda y panel de gestión',
    text: 'Calendario por sede, bandeja de reservas y las cifras de tu negocio en tiempo real.',
  },
  {
    icon: TagIcon,
    title: 'Catálogo que vende',
    text: 'Servicios y productos con fotos, descuentos con fecha límite y complementos al reservar.',
  },
  {
    icon: Building2Icon,
    title: 'Varias sedes, un solo panel',
    text: 'Cada sede con su horario, su catálogo y su equipo. Compara cómo va cada una.',
  },
  {
    icon: UsersIcon,
    title: 'Tu equipo, con permisos',
    text: 'Invita a tu personal y decide qué ve cada uno: solo su sede, sin ingresos, o todo.',
  },
  {
    icon: ClipboardListIcon,
    title: 'Los datos que necesitas',
    text: 'Pide al reservar lo que te importa: matrícula, alergias, número de personas…',
  },
  {
    icon: SmartphoneIcon,
    title: 'Hecho para el celular',
    text: 'Tu web y tu panel funcionan rápido y cómodos en cualquier pantalla, del móvil al ordenador.',
  },
];

const STEPS = [
  {
    title: 'Crea tu demo',
    text: `Elige el nombre de tu negocio y tu dirección web. En un minuto tienes el plan Pro durante ${DEMO_DAYS} días.`,
  },
  {
    title: 'Configura tu negocio',
    text: 'Sube tus servicios y fotos, define tus horarios y dale a tu web tus colores. Si quieres, lo hacemos contigo.',
  },
  {
    title: 'Comparte tu enlace',
    text: 'Ponlo en Instagram, WhatsApp o Google. Las reservas llegan solas a tu panel, de día y de noche.',
  },
];

const TRUST = [
  {
    icon: ShieldCheckIcon,
    title: 'Privacidad de tus clientes',
    text: 'Política de privacidad, autorización al reservar y borrado de datos a petición (RGPD y Ley 1581).',
  },
  {
    icon: LockKeyholeIcon,
    title: 'Seguridad de verdad',
    text: 'Cada empresa ve solo sus datos, conexión cifrada, protección contra bots y copias de seguridad cifradas.',
  },
  {
    icon: CheckIcon,
    title: 'Tus datos son tuyos',
    text: 'Exporta tus reservas cuando quieras. Sin permanencia: si te vas, te los llevas.',
  },
];

const FAQ = [
  {
    q: '¿Cobran comisión por reserva?',
    a: 'No. La cuota es fija: 0 % de comisión, tengas 10 o 1.000 reservas.',
  },
  {
    q: '¿Hay permanencia?',
    a: 'No. Pagas mes a mes (o el año, con 2 meses gratis) y puedes irte cuando quieras, con tus datos.',
  },
  {
    q: '¿Mis clientes tienen que crear una cuenta?',
    a: 'No. Reservan con su nombre y su teléfono y reciben un código para consultar o cancelar su reserva.',
  },
  {
    q: '¿Necesito saber de tecnología?',
    a: 'No. Todo se configura desde el panel, con vista previa. Si prefieres, te lo dejamos listo con la puesta en marcha guiada.',
  },
  {
    q: '¿Cómo funciona el demo?',
    a: `Creas tu empresa de prueba en un minuto, con el plan Pro, durante ${DEMO_DAYS} días y hasta ${DEMO_MAX_DAILY} reservas por día. Si te convence, la formalizamos y conservas todo lo que configuraste.`,
  },
  {
    q: '¿Qué pasa cuando vence el demo?',
    a: 'Tu sitio de prueba deja de recibir reservas, pero tu panel sigue abierto. Pide tu empresa y la activamos sin perder nada.',
  },
  {
    q: '¿Sirve si tengo varias sedes?',
    a: 'Sí. Con el plan Multisede cada sede tiene su horario, su catálogo y su equipo, y en el panel comparas cómo va cada una.',
  },
  {
    q: '¿Cuál será la dirección de mi web?',
    a: 'Tu negocio tendrá su propia dirección, como tunegocio.roquintech.com, lista para compartir en redes y en Google.',
  },
];

type Dialog = { kind: 'demo' } | { kind: 'lead'; intent: LeadIntent } | null;

/** Diálogo inicial según la URL: `?quiero=empresa` (página de demo vencido, aviso del panel) o `?demo=`. */
function initialDialog(): Dialog {
  const params = new URLSearchParams(window.location.search);
  if (params.get('quiero') === 'empresa') return { kind: 'lead', intent: {} };
  if (params.get('quiero') === 'demo') return { kind: 'demo' };
  return null;
}

/** Botones sobre fondo tinta: verde claro con texto en tinta, y contorno blanco. */
const DARK_PRIMARY = 'h-12 bg-sg-green-light px-6 font-semibold text-sg-ink hover:bg-sg-green-light/90';
const DARK_OUTLINE =
  'h-12 border-white/25 bg-transparent px-6 font-semibold text-white hover:bg-white/10 hover:text-white';

/** Landing comercial de Servigo (fases 15–17): producto, ejemplos, panel, planes, demo y solicitud. */
export function Component() {
  const boot = window.__PLATFORM__;
  const plans = boot?.plans ?? null;
  const currency = plans ? currencyForCountry(plans.currencies, boot?.country) : null;
  // `?? []`: una caché del catálogo anterior a la fase 16 no trae la lista.
  const showcases = plans?.showcases ?? [];
  const [dialog, setDialog] = useState<Dialog>(initialDialog);
  // Montados después del primer uso: así se descargan solo si hacen falta.
  const [loaded, setLoaded] = useState({ demo: dialog?.kind === 'demo', lead: dialog?.kind === 'lead' });
  // Última intención elegida: el formulario conserva lo escrito al cerrarlo y solo se reinicia
  // si se abre con otro plan o servicio.
  const [leadIntent, setLeadIntent] = useState<LeadIntent>(dialog?.kind === 'lead' ? dialog.intent : {});

  // Identidad de la landing (index.css → .landing-theme), también para sus diálogos.
  useEffect(() => {
    document.documentElement.classList.add('landing-theme');
    return () => document.documentElement.classList.remove('landing-theme');
  }, []);

  const openDemo = () => {
    setLoaded((l) => ({ ...l, demo: true }));
    setDialog({ kind: 'demo' });
  };
  const openLead = (intent: LeadIntent = {}) => {
    setLoaded((l) => ({ ...l, lead: true }));
    setLeadIntent((prev) => (JSON.stringify(prev) === JSON.stringify(intent) ? prev : intent));
    setDialog({ kind: 'lead', intent });
  };
  const close = (open: boolean) => !open && setDialog(null);

  // Precio de entrada para las cifras clave (el plan más barato en la moneda de la visita).
  const fromPrice =
    plans && currency
      ? plans.plans
          .map((p) => p.prices[currency.code]?.monthly)
          .filter((n): n is number => typeof n === 'number')
          .sort((a, b) => a - b)[0]
      : undefined;

  const stats = [
    { value: '0 %', label: 'de comisión por reserva' },
    { value: '24/7', label: 'tu agenda abierta a reservas' },
    { value: `${DEMO_DAYS} días`, label: 'de prueba gratis con el plan Pro' },
    fromPrice !== undefined && currency
      ? { value: formatPlanPrice(fromPrice, currency), label: 'al mes, sin permanencia' }
      : { value: 'Sin', label: 'permanencia ni letra pequeña' },
  ];

  const nav = [
    { href: '#funciones', label: 'Funciones', show: true },
    { href: '#ejemplos', label: 'Ejemplos', show: showcases.length > 0 },
    { href: '#panel', label: 'Panel', show: true },
    { href: '#planes', label: 'Planes', show: !!plans && plans.plans.length > 0 },
    { href: '#preguntas', label: 'Preguntas', show: true },
  ].filter((n) => n.show);

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-sg-ink/95 text-white backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4">
          <a
            href="#inicio"
            aria-label="Servigo, ir al inicio"
            className="rounded-md focus-visible:ring-2 focus-visible:ring-sg-green-light focus-visible:outline-none"
          >
            <ServigoLogo inverted />
          </a>
          <nav aria-label="Principal" className="hidden gap-6 text-sm font-medium text-sg-mist md:flex">
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="transition-colors hover:text-white">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="hidden text-sg-mist hover:bg-white/10 hover:text-white sm:inline-flex"
              onClick={() => openLead()}
            >
              Hablar con ventas
            </Button>
            <Button
              size="sm"
              className="bg-sg-green-light font-semibold text-sg-ink hover:bg-sg-green-light/90"
              onClick={openDemo}
            >
              Prueba gratis
            </Button>
          </div>
        </div>
      </header>

      <main id="inicio">
        {/* Hero ------------------------------------------------------------------------------- */}
        <section className="relative overflow-hidden bg-sg-ink text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(55rem_28rem_at_85%_-10%,rgb(12_166_120/0.32),transparent),radial-gradient(35rem_22rem_at_0%_105%,rgb(255_122_89/0.14),transparent)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)] bg-[size:24px_24px]"
          />
          {/* La «S» de la marca, como marca de agua. */}
          <ServigoMark className="pointer-events-none absolute -right-24 -bottom-32 hidden size-[34rem] opacity-[0.05] lg:block" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-24 lg:grid-cols-[1fr_1.1fr] lg:pt-24 lg:pb-32">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1 pr-3 pl-1 text-sm text-sg-mist">
                <span className="rounded-full bg-sg-coral px-2 py-0.5 text-xs font-bold text-sg-ink">Nuevo</span>
                Reservas en línea para tu negocio
              </p>
              <h1 className="mt-6 text-4xl font-extrabold tracking-[-0.035em] text-balance sm:text-5xl lg:text-[3.6rem] lg:leading-[1.05]">
                Tu web y tus reservas, <span className="text-sg-green-light">en piloto automático</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-pretty text-sg-mist">
                Muestra tus servicios, publica tus horarios y recibe reservas las 24 horas desde tu propia web. Tú
                gestionas todo desde un panel claro, con las cifras de tu negocio al día.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" className={DARK_PRIMARY} onClick={openDemo}>
                  Prueba un demo gratis
                  <ArrowRightIcon aria-hidden />
                </Button>
                <Button size="lg" variant="outline" className={DARK_OUTLINE} onClick={() => openLead()}>
                  Quiero mi empresa con Servigo
                </Button>
              </div>
              <ul className="mt-8 grid gap-2 text-sm text-sg-mist sm:grid-cols-3">
                {['0 % de comisión', 'Sin permanencia', `${DEMO_DAYS} días gratis, sin tarjeta`].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-sg-green/20">
                      <CheckIcon className="size-3.5 text-sg-green-light" aria-hidden />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm">
                <a
                  href="#panel"
                  className="font-medium text-sg-green-light underline-offset-4 hover:text-white hover:underline"
                >
                  ¿Quieres verlo antes? Mira el panel por dentro ↓
                </a>
              </p>
            </div>

            {/* Producto: el panel real (escritorio y móvil) y un aviso de reserva. */}
            <div className="relative lg:pl-6">
              <div
                aria-hidden
                className="absolute -inset-6 rounded-[2rem] bg-[radial-gradient(closest-side,rgb(47_211_156/0.22),transparent)] blur-2xl"
              />
              <div className="relative overflow-hidden rounded-xl border border-white/10 bg-sg-ink-soft shadow-2xl ring-1 shadow-black/40 ring-white/10">
                <div aria-hidden className="flex items-center gap-1.5 border-b border-white/10 bg-white/5 px-3 py-2">
                  <span className="size-2.5 rounded-full bg-sg-coral/80" />
                  <span className="size-2.5 rounded-full bg-amber-300/80" />
                  <span className="size-2.5 rounded-full bg-sg-green-light/80" />
                  <span className="ml-3 truncate rounded bg-sg-ink/70 px-2 py-0.5 text-xs text-sg-mist">
                    tunegocio.roquintech.com/admin
                  </span>
                </div>
                <img
                  src={heroPanel}
                  alt="Panel de Servigo con las reservas, los ingresos y la ocupación de un negocio"
                  width={1600}
                  height={1000}
                  fetchPriority="high"
                  className="block h-auto w-full"
                />
              </div>
              <div className="absolute -bottom-8 -left-2 hidden w-32 overflow-hidden rounded-[1.4rem] border-4 border-sg-ink-soft bg-sg-ink-soft shadow-2xl sm:block lg:-left-4 lg:w-40">
                <img
                  src={heroPhone}
                  alt="El mismo panel en un celular"
                  width={780}
                  height={1328}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full rounded-[1.1rem]"
                />
              </div>
              {/* Ilustrativo: cómo llega una reserva al panel. */}
              <div
                aria-hidden
                className="absolute -top-5 right-2 hidden items-center gap-3 rounded-xl bg-white py-2.5 pr-4 pl-3 text-sg-ink shadow-xl shadow-black/30 sm:flex lg:-right-4"
              >
                <span className="grid size-9 place-items-center rounded-lg bg-sg-mint">
                  <BellRingIcon className="size-4.5 text-sg-green-text" />
                </span>
                <span className="text-left">
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    Nueva reserva <span className="size-1.5 rounded-full bg-sg-coral" />
                  </span>
                  <span className="block text-xs text-muted-foreground">Hoy · 17:30 · Corte y barba</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Cifras clave: tarjeta que monta sobre el borde del hero. -------------------------------- */}
        <section aria-label="Servigo en cifras" className="relative z-10 -mt-12 px-4">
          <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-y-8 rounded-2xl border bg-card px-4 py-8 text-center shadow-xl shadow-sg-ink/10 md:grid-cols-4 md:divide-x">
            {stats.map((s) => (
              // La cifra se ve arriba, pero el lector de pantalla lee «etiqueta: cifra».
              <div key={s.label} className="flex flex-col-reverse px-2">
                <dt className="mt-1 text-sm text-muted-foreground">{s.label}</dt>
                <dd className="text-3xl font-extrabold tracking-[-0.03em] text-sg-ink sm:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Para quién -------------------------------------------------------------------------- */}
        <section aria-labelledby="nichos-title" className="py-14">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="nichos-title" className="text-center text-sm font-semibold text-muted-foreground">
              Hecho para negocios que viven de su agenda
            </h2>
            <ul className="mt-6 flex flex-wrap justify-center gap-2 sm:gap-3">
              {NICHES.map((n) => (
                <li
                  key={n.label}
                  className="flex items-center gap-2 rounded-full border border-sg-mint-border bg-sg-mint px-3 py-1.5 text-xs font-medium sm:px-4 sm:py-2 sm:text-sm"
                >
                  <n.icon className="size-4 text-sg-green-text" aria-hidden />
                  {n.label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Funciones --------------------------------------------------------------------------- */}
        <section id="funciones" aria-labelledby="funciones-title" className="scroll-mt-16 py-20">
          <div className="mx-auto max-w-6xl px-4">
            <SectionHeader
              id="funciones-title"
              eyebrow="Funciones"
              title="Todo lo que necesitas para vender tus servicios en línea"
              text="Una sola herramienta para tu web, tu agenda y tus clientes. Sin instalar nada y sin pagar comisiones."
            />
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((f) => (
                <div
                  key={f.title}
                  className="group grid grid-cols-[auto_1fr] gap-x-4 rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-sg-green/50 hover:shadow-lg hover:shadow-sg-green/10 sm:block sm:p-6"
                >
                  <span className="row-span-2 grid size-11 place-items-center rounded-xl bg-sg-mint text-sg-green-text transition-colors group-hover:bg-sg-green group-hover:text-sg-ink">
                    <f.icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="self-end font-bold sm:mt-5">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground sm:mt-2">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Cómo funciona ----------------------------------------------------------------------- */}
        <section aria-labelledby="pasos-title" className="bg-sg-mint py-20">
          <div className="mx-auto max-w-6xl px-4">
            <SectionHeader id="pasos-title" eyebrow="Cómo funciona" title="De cero a recibir reservas, hoy mismo" />
            <ol className="relative mt-14 grid gap-8 md:grid-cols-3">
              {/* Línea que une los pasos. */}
              <span
                aria-hidden
                className="absolute top-12 right-[16%] left-[16%] hidden border-t-2 border-dashed border-sg-green/40 md:block"
              />
              {STEPS.map((s, i) => (
                <li
                  key={s.title}
                  className="relative grid grid-cols-[auto_1fr] gap-x-4 rounded-2xl border border-sg-mint-border bg-card p-6 shadow-sm md:block md:p-8 md:text-center"
                >
                  <span
                    aria-hidden
                    className="row-span-2 grid size-10 place-items-center rounded-full bg-sg-ink text-sm font-extrabold text-sg-green-light ring-4 ring-sg-mint md:mx-auto"
                  >
                    {i + 1}
                  </span>
                  <h3 className="self-center text-lg font-bold md:mt-5">{s.title}</h3>
                  <p className="mt-1 text-muted-foreground md:mt-2">{s.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 text-center">
              <Button size="lg" onClick={openDemo} className="h-12 px-6 font-semibold">
                Crear mi demo en un minuto
                <ArrowRightIcon aria-hidden />
              </Button>
            </div>
          </div>
        </section>

        <Showcases showcases={showcases} />

        <PanelShowcase demoAvailable={plans?.panelDemo === true} />

        {plans && currency && <Pricing plans={plans} currency={currency} onChoose={openLead} />}

        {/* Confianza --------------------------------------------------------------------------- */}
        <section aria-labelledby="confianza-title" className="bg-sg-ink py-20 text-white">
          <div className="mx-auto max-w-6xl px-4">
            <SectionHeader
              id="confianza-title"
              eyebrow="Confianza"
              title="Seguridad y privacidad, de serie"
              text="Tus clientes te confían sus datos. Servigo te ayuda a cuidarlos desde el primer día."
              inverted
            />
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {TRUST.map((t) => (
                <div key={t.title} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sg-green/15">
                    <t.icon className="size-5 text-sg-green-light" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-bold">{t.title}</h3>
                    <p className="mt-1 text-sm text-sg-mist">{t.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Preguntas --------------------------------------------------------------------------- */}
        <section id="preguntas" aria-labelledby="faq-title" className="scroll-mt-16 py-20">
          <div className="mx-auto max-w-6xl px-4">
            <SectionHeader id="faq-title" eyebrow="Preguntas" title="Preguntas frecuentes" />
            <div className="mx-auto mt-12 grid max-w-5xl gap-4 md:grid-cols-2">
              {FAQ.map((item) => (
                <details
                  key={item.q}
                  className="group h-fit rounded-xl border bg-card p-5 transition-colors open:border-sg-green/40 open:bg-sg-mint/40"
                >
                  <summary className="cursor-pointer list-none font-semibold marker:hidden">
                    <span className="flex items-center justify-between gap-4">
                      {item.q}
                      <span
                        aria-hidden
                        className="grid size-6 shrink-0 place-items-center rounded-full bg-sg-mint font-bold text-sg-green-text transition-transform group-open:rotate-45 group-open:bg-sg-green group-open:text-sg-ink"
                      >
                        +
                      </span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Llamada final ----------------------------------------------------------------------- */}
        <section aria-labelledby="cta-title" className="px-4 pb-20">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-sg-ink px-6 py-16 text-white sm:px-12">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_22rem_at_50%_120%,rgb(12_166_120/0.45),transparent),radial-gradient(20rem_14rem_at_100%_0%,rgb(255_122_89/0.18),transparent)]"
            />
            <ServigoMark className="pointer-events-none absolute -top-10 -left-10 size-56 opacity-[0.07]" />
            <div className="relative mx-auto max-w-3xl text-center">
              <h2 id="cta-title" className="text-3xl font-extrabold tracking-[-0.03em] text-balance sm:text-[2.6rem]">
                Empieza hoy a recibir reservas en línea
              </h2>
              <p className="mt-4 text-lg text-sg-mist">
                Pruébalo {DEMO_DAYS} días con el plan Pro, sin tarjeta. Si te convence, conservas todo lo que
                configuraste.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Button size="lg" className={DARK_PRIMARY} onClick={openDemo}>
                  Crear mi demo gratis
                  <ArrowRightIcon aria-hidden />
                </Button>
                <Button size="lg" variant="outline" className={DARK_OUTLINE} onClick={() => openLead()}>
                  Quiero mi empresa con Servigo
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-sg-ink text-sg-mist">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-4 py-14 lg:grid-cols-4">
          <div className="col-span-2">
            <ServigoLogo inverted />
            <p className="mt-3 text-xs font-semibold tracking-[0.25em] text-sg-mist uppercase">
              Reservas en línea para tu negocio
            </p>
            <p className="mt-4 max-w-sm text-sm">
              Tu web y tu agenda de reservas en un solo lugar. Un producto de Roquintech.
            </p>
          </div>
          <nav aria-label="Producto">
            <h2 className="text-sm font-bold text-white">Producto</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {nav.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="hover:text-white">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Empresa">
            <h2 className="text-sm font-bold text-white">Empresa</h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => openLead()} className="hover:text-white">
                  Contratar Servigo
                </button>
              </li>
              <li>
                <Link to="/privacidad" className="hover:text-white">
                  Privacidad
                </Link>
              </li>
              <li>
                <Link to="/aviso-legal" className="hover:text-white">
                  Aviso legal
                </Link>
              </li>
              <li>
                <Link to="/console" className="hover:text-white">
                  Acceso de administración
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <p className="border-t border-white/10 py-6 text-center text-xs">
          © {new Date().getFullYear()} Roquintech. Todos los derechos reservados.
        </p>
      </footer>

      <Suspense fallback={null}>
        {loaded.demo && <DemoDialog open={dialog?.kind === 'demo'} onOpenChange={close} />}
        {loaded.lead && (
          <LeadDialog
            // Se monta de nuevo solo si cambia la intención: los valores iniciales salen de ella.
            key={JSON.stringify(leadIntent)}
            open={dialog?.kind === 'lead'}
            onOpenChange={close}
            plans={plans}
            currency={currency}
            intent={leadIntent}
          />
        )}
      </Suspense>
    </div>
  );
}

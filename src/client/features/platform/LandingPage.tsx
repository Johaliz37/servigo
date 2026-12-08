import { lazy, Suspense, useState } from 'react';
import { CalendarCheckIcon, GlobeIcon, LayoutDashboardIcon, SmartphoneIcon } from 'lucide-react';
import { Link } from 'react-router';
import { DEMO_DAYS, DEMO_MAX_DAILY } from '@shared/demo';
import { currencyForCountry } from '@shared/plans';
import { Button } from '@client/components/ui/button';
import { Pricing, type LeadIntent } from './Pricing';
import { PanelShowcase } from './PanelShowcase';
import { Showcases } from './Showcases';

// Los formularios (react-hook-form, zod, Turnstile) van en un chunk aparte: no frenan el primer pintado.
const DemoDialog = lazy(() => import('./forms/DemoDialog'));
const LeadDialog = lazy(() => import('./forms/LeadDialog'));

const FEATURES = [
  {
    icon: GlobeIcon,
    title: 'Tu sitio propio',
    text: 'Cada negocio tiene su página con su marca, sedes, servicios y productos.',
  },
  {
    icon: CalendarCheckIcon,
    title: 'Reservas en línea',
    text: 'Tus clientes reservan sin crear cuenta y consultan su reserva con un código.',
  },
  {
    icon: LayoutDashboardIcon,
    title: 'Panel de gestión',
    text: 'Agenda tipo calendario, horarios por sede y control de reservas.',
  },
  { icon: SmartphoneIcon, title: 'Hecho para el celular', text: 'Rápido y cómodo en cualquier pantalla.' },
];

const FAQ = [
  {
    q: '¿Hay permanencia?',
    a: 'No. Pagas mes a mes (o el año, con 2 meses gratis) y puedes irte cuando quieras, con tus datos.',
  },
  {
    q: '¿Cobran comisión por reserva?',
    a: 'No. La cuota es fija: 0 % de comisión, tengas 10 o 1.000 reservas.',
  },
  {
    q: '¿Cómo funciona el demo?',
    a: `Creas tu empresa de prueba en un minuto, con el plan Pro, durante ${DEMO_DAYS} días y hasta ${DEMO_MAX_DAILY} reservas por día. Si te convence, la formalizamos y conservas todo lo que configuraste.`,
  },
  {
    q: '¿Qué pasa cuando vence el demo?',
    a: 'Tu sitio de prueba deja de recibir reservas, pero tu panel sigue abierto. Pide tu empresa y la activamos sin perder nada.',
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

/** Landing comercial de Servigo (fase 15): planes, demo y solicitud de empresa. */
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

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <span className="text-lg font-semibold">Servigo</span>
          <nav aria-label="Principal" className="hidden gap-5 text-sm text-muted-foreground sm:flex">
            {showcases.length > 0 && (
              <a href="#ejemplos" className="hover:text-foreground">
                Ejemplos
              </a>
            )}
            <a href="#panel" className="hover:text-foreground">
              Panel
            </a>
            {plans && plans.plans.length > 0 && (
              <a href="#planes" className="hover:text-foreground">
                Planes
              </a>
            )}
            <a href="#preguntas" className="hover:text-foreground">
              Preguntas
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/console">Consola</Link>
            </Button>
            <Button size="sm" onClick={openDemo}>
              Prueba gratis
            </Button>
          </div>
        </div>
      </header>
      <main>
        <section className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Reservas en línea para tu negocio de servicios
          </h1>
          <p className="mt-6 text-lg text-pretty text-muted-foreground">
            Barberías, spas, consultorios y más: muestra tu catálogo, publica tus horarios y recibe reservas las 24
            horas. Tu web y tus reservas, 0 % de comisión, sin permanencia.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" onClick={openDemo}>
              Prueba un demo gratis
            </Button>
            <Button size="lg" variant="outline" onClick={() => openLead()}>
              Quiero mi empresa con Servigo
            </Button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{DEMO_DAYS} días con el plan Pro, sin tarjeta.</p>
          <p className="mt-6 text-sm">
            <a href="#panel" className="font-medium text-primary underline-offset-4 hover:underline">
              ¿Quieres verlo antes? Mira el panel por dentro ↓
            </a>
          </p>
        </section>
        <section aria-label="Funciones" className="mx-auto grid max-w-5xl gap-6 px-4 pb-20 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-lg border p-6">
              <f.icon className="size-6 text-primary" aria-hidden />
              <h2 className="mt-4 font-semibold">{f.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </section>

        <Showcases showcases={showcases} />

        <PanelShowcase demoAvailable={plans?.panelDemo === true} />

        {plans && currency && <Pricing plans={plans} currency={currency} onChoose={openLead} />}

        <section id="preguntas" aria-labelledby="faq-title" className="mx-auto max-w-3xl scroll-mt-16 px-4 py-20">
          <h2 id="faq-title" className="text-center text-3xl font-semibold tracking-tight">
            Preguntas frecuentes
          </h2>
          <div className="mt-8 divide-y rounded-xl border">
            {FAQ.map((item) => (
              <details key={item.q} className="group p-5">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {item.q}
                    <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Button size="lg" onClick={() => openLead()}>
              Quiero mi empresa con Servigo
            </Button>
          </div>
        </section>
      </main>
      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        Servigo · un producto de Roquintech ·{' '}
        <Link to="/privacidad" className="underline">
          Privacidad
        </Link>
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

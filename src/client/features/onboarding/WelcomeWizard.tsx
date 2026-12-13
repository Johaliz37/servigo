import { Link } from 'react-router';
import {
  BarChart3Icon,
  BuildingIcon,
  CalendarCheckIcon,
  CompassIcon,
  GlobeIcon,
  HeartHandshakeIcon,
  LayersIcon,
  ListTodoIcon,
  type LucideIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  SparklesIcon,
} from 'lucide-react';
import type { Action } from '@shared/permissions';
import { useCompany } from '@client/app/tenant-context';
import { useMembership } from '@client/features/auth/membership';
import { ServigoLogo } from '@client/features/platform/ServigoLogo';
import { ADMIN_NAV } from '@client/features/admin/nav';
import { SCREEN_GUIDES } from './guides';
import { StepWizard, type WizardStep } from './StepWizard';

const BENEFITS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: CalendarCheckIcon,
    title: 'Reservas las 24 horas',
    text: 'Tus clientes reservan desde tu sitio a cualquier hora, sin llamadas ni mensajes de ida y vuelta.',
  },
  {
    icon: LayersIcon,
    title: 'Todo en un solo lugar',
    text: 'Reservas, clientes, horarios, catálogo y sitio web, sin hojas de cálculo sueltas.',
  },
  {
    icon: GlobeIcon,
    title: 'Tu propio sitio web',
    text: 'Con tu marca y tus colores, listo para compartir por WhatsApp y redes.',
  },
  {
    icon: BarChart3Icon,
    title: 'Decisiones con datos',
    text: 'Ingresos, ocupación y tendencias para saber qué funciona y cuándo.',
  },
  {
    icon: BuildingIcon,
    title: 'Una o varias sedes',
    text: 'Cada sede con su horario y catálogo, todo desde el mismo panel.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Equipo y datos protegidos',
    text: 'Cada persona con su rol y la información de tu empresa aislada y segura.',
  },
  {
    icon: SmartphoneIcon,
    title: 'Desde cualquier lugar',
    text: 'El panel funciona en el computador, la tableta y el celular.',
  },
];

interface FirstStep {
  path: string;
  label: string;
  action: Action;
  text: string;
}

const FIRST_STEPS: FirstStep[] = [
  {
    path: 'configuracion/empresa',
    label: 'Empresa',
    action: 'company.edit',
    text: 'Revisa los datos, la moneda y la zona horaria de tu empresa.',
  },
  { path: 'sedes', label: 'Sedes', action: 'company.edit', text: 'Confirma tus sedes y sus direcciones.' },
  {
    path: 'catalogo/servicios',
    label: 'Servicios',
    action: 'catalog.edit',
    text: 'Crea tus servicios con precio, duración y fotos.',
  },
  {
    path: 'calendario',
    label: 'Calendario',
    action: 'availability.edit_branch',
    text: 'Marca tus horarios de atención en el calendario.',
  },
  {
    path: 'configuracion/reservas',
    label: 'Configuración › Reservas',
    action: 'company.edit',
    text: 'Ajusta las reglas de confirmación y cancelación.',
  },
  {
    path: 'sitio',
    label: 'Mi sitio web',
    action: 'company.edit',
    text: 'Diseña tu sitio y compártelo con tus clientes.',
  },
  { path: 'reservas', label: 'Reservas', action: 'bookings.manage', text: 'Atiende las reservas que lleguen.' },
];

interface WelcomeWizardProps {
  onClose: () => void;
}

/** Bienvenida de Servigo y Roquintech la primera vez que el usuario entra al panel de su empresa. */
export function WelcomeWizard({ onClose }: WelcomeWizardProps) {
  const company = useCompany();
  const { can } = useMembership();
  const panelDemo = company.isPanelDemo === true;

  const groups = ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(i.action)) })).filter(
    (g) => g.items.length > 0,
  );
  const firstSteps = FIRST_STEPS.filter((s) => can(s.action));

  const banner = (
    <div className="relative overflow-hidden bg-sg-ink px-6 py-5 text-white">
      <span aria-hidden className="absolute -top-10 -right-8 size-32 rounded-full bg-sg-green/25 blur-2xl" />
      <span aria-hidden className="absolute -bottom-12 left-1/3 size-28 rounded-full bg-sg-coral/20 blur-2xl" />
      <div className="relative flex flex-wrap items-end justify-between gap-2">
        <ServigoLogo inverted />
        <span className="text-xs tracking-wide text-sg-mist">
          una solución de <strong className="font-semibold text-white">Roquintech</strong>
        </span>
      </div>
    </div>
  );

  const steps: WizardStep[] = [
    {
      icon: HeartHandshakeIcon,
      title: '¡Te damos la bienvenida a tu panel!',
      content: (
        <>
          <p>
            Hola, <strong>{company.name}</strong>. En nombre de todo el equipo de <strong>Servigo</strong> y de{' '}
            <strong>Roquintech</strong>, gracias por confiar en nosotros.
          </p>
          <p>
            Desde hoy tienes un panel administrativo para gestionar las reservas, los horarios, el catálogo y el sitio
            web de tu negocio, en un solo lugar y desde cualquier dispositivo.
          </p>
          {panelDemo && (
            <p className="rounded-md border border-dashed p-3 text-muted-foreground">
              Esta es una demo con datos de ejemplo: explora con libertad, nada de lo que hagas afecta a un negocio
              real.
            </p>
          )}
          <p>En este breve recorrido te mostramos lo que ganas con él y por dónde empezar.</p>
          <p className="text-muted-foreground italic">— El equipo de Servigo y Roquintech</p>
        </>
      ),
    },
    {
      icon: SparklesIcon,
      title: 'Lo que ganas con tu panel',
      content: (
        <ul className="grid gap-3 sm:grid-cols-2">
          {BENEFITS.map((b) => (
            <li key={b.title} className="flex gap-2.5 rounded-md border p-3">
              <b.icon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              <span className="grid gap-0.5">
                <span className="font-medium">{b.title}</span>
                <span className="text-muted-foreground">{b.text}</span>
              </span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      icon: CompassIcon,
      title: 'Lo que puedes hacer aquí',
      target: 'admin-menu',
      content: (
        <>
          <p>El menú lateral reúne todo en {groups.length === 1 ? 'un grupo' : `${groups.length} grupos`}:</p>
          <div className="grid gap-4">
            {groups.map((g) => (
              <section key={g.label} className="grid gap-1.5">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g.label}</h3>
                <ul className="grid gap-1.5">
                  {g.items.map((item) => (
                    <li key={item.path} className="flex items-start gap-2">
                      <item.icon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        <span className="font-medium">{item.label}:</span>{' '}
                        <span className="text-muted-foreground">{SCREEN_GUIDES[item.path]?.summary}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      ),
    },
    {
      icon: ListTodoIcon,
      title: panelDemo ? 'Ideas para explorar la demo' : 'Tus primeros pasos',
      content: (
        <>
          <p>
            {panelDemo
              ? 'La demo ya tiene datos. Te sugerimos este recorrido:'
              : 'Te recomendamos este orden para dejar tu negocio listo para recibir reservas:'}
          </p>
          <ol className="grid gap-2">
            {firstSteps.map((s, i) => (
              <li key={s.path} className="flex items-start gap-2.5">
                <span
                  aria-hidden
                  className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                >
                  {i + 1}
                </span>
                <span>
                  {s.text}{' '}
                  <Link
                    to={`/admin/${s.path}`}
                    onClick={onClose}
                    className="font-medium whitespace-nowrap text-primary underline-offset-4 hover:underline"
                  >
                    Ir a {s.label}
                  </Link>
                </span>
              </li>
            ))}
          </ol>
          <p className="rounded-md bg-muted p-3">
            Cada pantalla del menú trae su propia guía: se abre la primera vez que entras y puedes volver a verla cuando
            quieras con el botón <strong>Guía</strong> de la barra superior.
          </p>
        </>
      ),
    },
  ];

  return <StepWizard onClose={onClose} eyebrow="Bienvenida" banner={banner} steps={steps} finishLabel="Empezar" />;
}

import {
  ArrowDownUpIcon,
  BellRingIcon,
  BuildingIcon,
  CalendarCheckIcon,
  CalendarClockIcon,
  CalendarDaysIcon,
  CalendarOffIcon,
  CalendarPlusIcon,
  CalendarRangeIcon,
  ChartColumnIcon,
  CircleHelpIcon,
  ClipboardListIcon,
  CogIcon,
  ContactIcon,
  EyeIcon,
  FileTextIcon,
  FilterIcon,
  HandshakeIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  type LucideIcon,
  MailPlusIcon,
  MonitorSmartphoneIcon,
  PackageIcon,
  PaletteIcon,
  PlusIcon,
  RocketIcon,
  ScissorsIcon,
  SearchIcon,
  ShieldCheckIcon,
  Share2Icon,
  SlidersHorizontalIcon,
  StoreIcon,
  TimerIcon,
  ToggleRightIcon,
  UserCogIcon,
  UsersIcon,
} from 'lucide-react';

export interface GuideStep {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Viñetas opcionales bajo el texto. */
  points?: string[];
  /**
   * Zona que se ilumina en este paso: valor de `data-tour` del elemento (o varios, y se ilumina el
   * rectángulo que los abarca). Sin zona, o si no está en pantalla, la tarjeta sale centrada.
   */
  target?: string | string[];
}

export interface ScreenGuide {
  /** Nombre de la pantalla, tal como sale en el menú. */
  screen: string;
  /** Una línea para el resumen de la bienvenida. */
  summary: string;
  steps: GuideStep[];
}

/** Último paso de toda guía: dónde volver a verla. */
const AGAIN: GuideStep = {
  icon: CircleHelpIcon,
  title: '¿Quieres repasarlo?',
  body: 'Vuelve a ver esta guía cuando quieras con el botón «Guía».',
  target: 'guide-button',
};

/**
 * Guía de cada pantalla del menú del panel, por su ruta relativa a `/admin` (la misma clave que
 * `ADMIN_NAV`; '' = Inicio). Se abre sola la primera vez que el usuario entra a la pantalla y
 * siempre desde el botón «Guía» de la barra superior. Cada paso ilumina su zona (`data-tour`).
 */
export const SCREEN_GUIDES: Record<string, ScreenGuide> = {
  '': {
    screen: 'Inicio',
    summary: 'Indicadores y gráficas de tu negocio.',
    steps: [
      {
        icon: LayoutDashboardIcon,
        title: 'Tu negocio de un vistazo',
        body: 'Estos indicadores resumen el periodo: reservas, ingresos, ticket promedio, ocupación y cancelaciones, comparados con el periodo anterior.',
        target: 'dashboard-kpis',
      },
      {
        icon: CalendarRangeIcon,
        title: 'Elige el periodo',
        body: 'Cambia el rango (hoy, 7 días, 30 días, este mes o fechas a tu medida) y todo el Inicio se recalcula.',
        target: 'dashboard-range',
      },
      {
        icon: BuildingIcon,
        title: 'Una sede o todas',
        body: 'Con este selector filtras el panel por sede: Inicio, Reservas y Calendario muestran solo la que elijas.',
        target: 'branch-selector',
      },
      {
        icon: BellRingIcon,
        title: 'Lo urgente, primero',
        body: 'Aquí ves las reservas de hoy y las pendientes por confirmar, para atenderlas sin buscar.',
        target: 'dashboard-today',
      },
      {
        icon: ChartColumnIcon,
        title: 'Gráficas que te ayudan a decidir',
        body: 'Evolución de reservas e ingresos, servicios y productos más pedidos, y los días y horas con más movimiento.',
        target: 'dashboard-charts',
      },
      AGAIN,
    ],
  },
  reservas: {
    screen: 'Reservas',
    summary: 'Confirma, reprograma y registra reservas.',
    steps: [
      {
        icon: CalendarCheckIcon,
        title: 'Tu bandeja de reservas',
        body: 'Aquí llegan las reservas que hacen tus clientes desde tu sitio, en tiempo real. Haz clic en una para ver su detalle e historial.',
        target: 'bookings-table',
      },
      {
        icon: FilterIcon,
        title: 'Encuentra lo que buscas',
        body: 'Usa las pestañas (Hoy, Próximas, Pendientes, Pasadas…), filtra por estado y servicio, o busca por código, nombre, teléfono o correo.',
        target: ['bookings-tabs', 'bookings-filters'],
      },
      {
        icon: ListChecksIcon,
        title: 'Confirma, reprograma o cancela',
        body: 'Cambia el estado desde cada fila: pendiente, confirmada, completada, no asistió o cancelada. Marca varias para aplicar una acción a todas.',
        target: 'bookings-table',
      },
      {
        icon: CalendarPlusIcon,
        title: 'Reservas por teléfono y agenda impresa',
        body: '«Nueva reserva» registra a quien llama o llega sin reservar. «Agenda del día» la deja lista para imprimir y «Exportar CSV» lleva los datos a una hoja de cálculo.',
        target: 'page-actions',
      },
      AGAIN,
    ],
  },
  clientes: {
    screen: 'Clientes',
    summary: 'Historial y notas de cada cliente.',
    steps: [
      {
        icon: ContactIcon,
        title: 'Tu base de clientes, sin esfuerzo',
        body: 'Cada cliente se crea solo con su primera reserva, identificado por su teléfono. Ves sus reservas, cuánto ha gastado y su última visita.',
        target: 'customers-table',
      },
      {
        icon: SearchIcon,
        title: 'Búscalo en segundos',
        body: 'Escribe su nombre, teléfono o correo.',
        target: 'customers-search',
      },
      {
        icon: FileTextIcon,
        title: 'Notas y privacidad',
        body: 'Abre un cliente para ver su historial y guardar notas internas (preferencias, alergias…) que solo ve tu equipo. Si te lo pide, puedes eliminar sus datos personales.',
        target: 'customers-table',
      },
      AGAIN,
    ],
  },
  calendario: {
    screen: 'Calendario',
    summary: 'Tus horarios de atención y días libres.',
    steps: [
      {
        icon: CalendarDaysIcon,
        title: 'Tus horarios, como en Google Calendar',
        body: 'El calendario define cuándo se puede reservar. Lo que marques aquí es lo que tus clientes ven disponible en tu sitio. Arrastra sobre el calendario para crear un bloque.',
        target: 'calendar-grid',
      },
      {
        icon: CalendarClockIcon,
        title: 'Ventanas de atención',
        body: 'Crea bloques de atención con los días y horas en que atiendes. Pueden repetirse cada semana y tener una capacidad propia. Las plantillas rápidas te arman un horario típico en un clic.',
        target: ['calendar-create', 'calendar-templates'],
      },
      {
        icon: CalendarOffIcon,
        title: 'Días y horas no disponibles',
        body: 'Usa «No disponible» para festivos, almuerzos, vacaciones o mantenimiento: se restan de tus horarios sin tener que editarlos. Aquí eliges qué capas ver.',
        target: 'calendar-layers',
      },
      {
        icon: BuildingIcon,
        title: 'Horario general o por sede',
        body: 'El horario general vale para todas las sedes. Si una sede atiende distinto, elígela aquí y actívale un horario propio.',
        target: 'calendar-scope',
      },
      AGAIN,
    ],
  },
  'catalogo/servicios': {
    screen: 'Servicios',
    summary: 'Lo que se reserva: precio, duración y fotos.',
    steps: [
      {
        icon: PlusIcon,
        title: 'Crea lo que tus clientes reservan',
        body: 'Cada servicio tiene nombre, fotos, descripción, precio y duración (cuánto tiempo ocupa en tu calendario). También puedes añadir descuentos con fecha límite y complementos.',
        target: 'page-actions',
      },
      {
        icon: ScissorsIcon,
        title: 'Tu lista de servicios',
        body: 'Arrastra para ordenarlos como aparecerán en tu sitio. Desde cada fila puedes editarlos, duplicarlos o desactivarlos para ocultarlos sin perderlos.',
        target: 'catalog-list',
      },
      {
        icon: FilterIcon,
        title: 'Busca y filtra',
        body: 'Encuentra un servicio por nombre o referencia, o filtra por sede y estado.',
        target: 'catalog-filters',
      },
      AGAIN,
    ],
  },
  'catalogo/productos': {
    screen: 'Productos',
    summary: 'Lo que vendes y sumas a las reservas.',
    steps: [
      {
        icon: PlusIcon,
        title: 'Publica lo que vendes',
        body: 'Crea tus productos con fotos, precio y descripción. Un producto puede ofrecerse como complemento de un servicio: el cliente lo añade al reservar y el total se calcula solo.',
        target: 'page-actions',
      },
      {
        icon: PackageIcon,
        title: 'Tu lista de productos',
        body: 'Ordénalos arrastrando, lleva su inventario si lo necesitas y desactiva los que ya no ofreces.',
        target: 'catalog-list',
      },
      {
        icon: FilterIcon,
        title: 'Busca y filtra',
        body: 'Encuentra un producto por nombre o referencia, o filtra por sede y estado.',
        target: 'catalog-filters',
      },
      AGAIN,
    ],
  },
  formularios: {
    screen: 'Información adicional',
    summary: 'Preguntas para el cliente al reservar.',
    steps: [
      {
        icon: SlidersHorizontalIcon,
        title: 'Para todas las reservas o por servicio',
        body: 'Elige aquí si las preguntas aplican a todas las reservas o solo a un servicio.',
        target: 'forms-groups',
      },
      {
        icon: ClipboardListIcon,
        title: 'Pregunta lo que necesitas saber',
        body: 'Añade preguntas como placa del vehículo, alergias o número de personas: elige el tipo de campo y si es obligatoria. Las respuestas quedan en el detalle de cada reserva.',
        target: 'forms-builder',
      },
      {
        icon: EyeIcon,
        title: 'Así lo verá tu cliente',
        body: 'La vista previa muestra el formulario tal como aparece al reservar.',
        target: 'forms-preview',
      },
      AGAIN,
    ],
  },
  sitio: {
    screen: 'Mi sitio web',
    summary: 'Diseña tu sitio con tu marca.',
    steps: [
      {
        icon: PaletteIcon,
        title: 'Diseña tu sitio sin programar',
        body: 'En estas pestañas eliges marca, colores, tema y tipografía, y armas tu encabezado, secciones y pie de página.',
        target: 'site-panel',
      },
      {
        icon: MonitorSmartphoneIcon,
        title: 'Vista previa en vivo',
        body: 'Cada cambio se ve al instante aquí. Cambia entre escritorio y móvil para ver cómo queda en cada uno.',
        target: ['site-preview', 'site-device'],
      },
      {
        icon: RocketIcon,
        title: 'Guarda y publica',
        body: 'Tus clientes verán el diseño cuando lo guardes. Si sales sin guardar, el borrador queda en este navegador para retomarlo.',
        target: 'site-save',
      },
      AGAIN,
    ],
  },
  sedes: {
    screen: 'Sedes',
    summary: 'Tus ubicaciones, con horario y catálogo propios.',
    steps: [
      {
        icon: BuildingIcon,
        title: 'Tus ubicaciones',
        body: 'Cada sede tiene su dirección, imágenes y zona horaria. Tus clientes eligen la sede antes de reservar. Arrástralas para ordenarlas.',
        target: 'branches-list',
      },
      {
        icon: StoreIcon,
        title: 'Horario y catálogo propios',
        body: 'Si una sede atiende distinto u ofrece otros servicios, actívale su catálogo propio y su horario en el Calendario. Una sede con reservas no se borra: se inactiva.',
        target: 'branches-list',
      },
      {
        icon: PlusIcon,
        title: 'Abre una nueva sede',
        body: 'Crea tantas sedes como tengas, todas desde este mismo panel.',
        target: 'page-actions',
      },
      AGAIN,
    ],
  },
  'contenido/patrocinadores': {
    screen: 'Patrocinadores',
    summary: 'Las marcas aliadas en tu sitio.',
    steps: [
      {
        icon: HandshakeIcon,
        title: 'Muestra a tus aliados',
        body: 'Añade las marcas con las que trabajas, con su logo y su enlace. Se muestran en la página de cada sede.',
        target: 'sponsors-add',
      },
      {
        icon: ToggleRightIcon,
        title: 'Tú decides si se ve',
        body: 'Enciende o apaga la sección de patrocinadores en cada sede. Elige la sede con el selector de arriba.',
        target: ['sponsors-toggle', 'branch-selector'],
      },
      AGAIN,
    ],
  },
  'contenido/redes': {
    screen: 'Redes sociales',
    summary: 'Tus redes en el sitio.',
    steps: [
      {
        icon: Share2Icon,
        title: 'Conecta tus redes',
        body: 'Agrega tus perfiles de Instagram, Facebook, TikTok, WhatsApp y más. Aparecen en el pie de página y en cada sede.',
        target: 'social-add',
      },
      {
        icon: ArrowDownUpIcon,
        title: 'De la empresa o de cada sede',
        body: 'Las redes de la empresa valen para todas las sedes; una sede puede tener las suyas. Arrastra los enlaces para decidir cuál se ve primero.',
        target: 'social-content',
      },
      AGAIN,
    ],
  },
  'contenido/privacidad': {
    screen: 'Privacidad',
    summary: 'Tu política de datos personales.',
    steps: [
      {
        icon: ShieldCheckIcon,
        title: 'Cumple con la ley sin complicarte',
        body: 'Tu sitio publica una política de privacidad y cada reserva pide la autorización del cliente para tratar sus datos. Aquí ves cuál estás usando.',
        target: 'privacy-status',
      },
      {
        icon: FileTextIcon,
        title: 'Plantilla o texto propio',
        body: 'Usa la plantilla que armamos con tus datos de contacto o escribe tu propio texto si ya tienes uno.',
        target: 'privacy-editor',
      },
      AGAIN,
    ],
  },
  'configuracion/empresa': {
    screen: 'Empresa',
    summary: 'Datos, moneda, zona horaria e ícono.',
    steps: [
      {
        icon: CogIcon,
        title: 'Los datos de tu negocio',
        body: 'Nombre, contacto, moneda, zona horaria e idioma. Son la base de tu sitio y de los correos a tus clientes.',
        target: 'company-data',
      },
      {
        icon: Share2Icon,
        title: 'Cómo se ve al compartir',
        body: 'Define la imagen y el texto que aparecen cuando compartes el enlace de tu sitio por WhatsApp o redes.',
        target: 'company-share',
      },
      AGAIN,
    ],
  },
  'configuracion/reservas': {
    screen: 'Reservas (configuración)',
    summary: 'Reglas de confirmación, horarios y cancelación.',
    steps: [
      {
        icon: CalendarCheckIcon,
        title: 'Confirmación',
        body: 'Elige si las reservas se confirman solas o quedan pendientes hasta que las revises, y si el personal ve los ingresos.',
        target: 'settings-confirm',
      },
      {
        icon: TimerIcon,
        title: 'Cuándo se puede reservar',
        body: 'Define el paso entre horarios (cada 15, 30 o 60 minutos), la anticipación mínima y hasta cuántos días adelante se puede reservar.',
        target: 'settings-schedule',
      },
      {
        icon: CalendarOffIcon,
        title: 'Cancelación',
        body: 'Decide si el cliente puede cancelar desde «Mis reservas» y hasta cuántas horas antes de la cita.',
        target: 'settings-cancel',
      },
      {
        icon: FileTextIcon,
        title: 'Términos y condiciones',
        body: 'Si tienes condiciones (anticipos, puntualidad…), escríbelas aquí: el cliente las acepta al reservar.',
        target: 'settings-terms',
      },
      AGAIN,
    ],
  },
  'configuracion/miembros': {
    screen: 'Miembros',
    summary: 'Invita a tu equipo y asigna roles.',
    steps: [
      {
        icon: UsersIcon,
        title: 'Tu equipo',
        body: 'Cada persona entra con su propia cuenta a este mismo panel.',
        target: 'members-list',
      },
      {
        icon: UserCogIcon,
        title: 'Cada quien con su rol',
        body: 'Dueño y administrador gestionan todo; el personal atiende las reservas y horarios de las sedes que le asignes.',
        target: 'members-list',
      },
      {
        icon: MailPlusIcon,
        title: 'Invita y gestiona invitaciones',
        body: 'Invita por correo; las invitaciones pendientes se pueden reenviar o revocar, y quitas el acceso cuando alguien deja el equipo.',
        target: ['page-actions', 'members-invitations'],
      },
      AGAIN,
    ],
  },
};

/** Clave de la guía para una ruta del panel, o `null` si la ruta no es una pantalla del menú. */
export function guideKeyFor(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, '');
  if (path === '/admin') return '';
  if (!path.startsWith('/admin/')) return null;
  const key = path.slice('/admin/'.length);
  return key in SCREEN_GUIDES ? key : null;
}

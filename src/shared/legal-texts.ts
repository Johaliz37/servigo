/**
 * Textos legales largos (D36): plantillas de privacidad y avisos legales por país. Van aparte
 * de `legal.ts` y `privacy.ts` para que solo los carguen las páginas legales y el panel, no el
 * JS inicial del sitio público (presupuesto de 150 KiB, D31).
 */
import { taxIdLabel, type LegalRegime, type PlatformLegal } from './legal';
import type { PrivacyCompany } from './privacy';

// ---------------------------------------------------------------------------
// Piezas comunes
// ---------------------------------------------------------------------------

/** Quien responde por un sitio: el titular de la plataforma o una empresa. */
export interface LegalParty {
  /** Nombre comercial. */
  name: string;
  legalName?: string | null;
  taxId?: string | null;
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  registry?: string | null;
}

/** Lista Markdown con los datos que haya (los vacíos no salen). */
function identification(p: LegalParty, regime: LegalRegime): string {
  const holder = p.legalName && p.legalName !== p.name ? `${p.legalName} (${p.name})` : p.legalName || p.name;
  return [
    `- **Titular:** ${holder}`,
    p.taxId && `- **${taxIdLabel(regime)}:** ${p.taxId}`,
    p.address && `- **Domicilio:** ${p.address}`,
    p.email && `- **Correo:** ${p.email}`,
    p.phone && `- **Teléfono:** ${p.phone}`,
    p.registry && `- **Registro:** ${p.registry}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** «correo x, teléfono y» o, sin datos, una remisión al sitio. */
export function contactChannels(p: Pick<LegalParty, 'email' | 'phone' | 'address'>): string {
  const contact = [
    p.email && `correo ${p.email}`,
    p.phone && `teléfono ${p.phone}`,
    p.address && `dirección ${p.address}`,
  ];
  const list = contact.filter(Boolean);
  return list.length ? list.join(', ') : 'los datos de contacto publicados en este sitio';
}

// ---------------------------------------------------------------------------
// Aviso legal del sitio de cada empresa
// ---------------------------------------------------------------------------

/**
 * Aviso legal de una empresa. España: LSSI art. 10 (titular, NIF, domicilio, correo). Colombia:
 * información del proveedor (Estatuto del Consumidor, art. 50) y condiciones de uso.
 */
export function companyLegalNotice(p: LegalParty, regime: LegalRegime): string {
  const law =
    regime === 'ES'
      ? 'En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI), estos son los datos del titular de este sitio:'
      : 'En cumplimiento de la Ley 527 de 1999 y del artículo 50 de la Ley 1480 de 2011 (Estatuto del Consumidor), estos son los datos del titular de este sitio:';
  const consumer =
    regime === 'ES'
      ? 'Como consumidor tienes los derechos que reconoce el Real Decreto Legislativo 1/2007 (Ley General para la Defensa de los Consumidores y Usuarios). Puedes presentar una reclamación ante nosotros o ante los servicios de consumo de tu comunidad autónoma.'
      : 'Como consumidor tienes los derechos que reconoce la Ley 1480 de 2011. Puedes presentar peticiones, quejas o reclamos ante nosotros o ante la Superintendencia de Industria y Comercio.';
  const jurisdiction =
    regime === 'ES'
      ? 'Estas condiciones se rigen por la ley española. Si eres consumidor, los conflictos se resolverán en los juzgados de tu domicilio.'
      : 'Estas condiciones se rigen por la ley colombiana.';
  return `## Datos del titular

${law}

${identification(p, regime)}

## Uso del sitio

Este sitio informa de los servicios y productos de ${p.name} y permite reservar en línea. Las reservas están sujetas a la disponibilidad que se muestra en el momento de hacerlas y a las condiciones de cada servicio. Los precios son los publicados al reservar; si hay impuestos o cargos adicionales, se indican en la ficha del servicio.

## Tus derechos como consumidor

${consumer}

## Propiedad intelectual

Los textos, imágenes, marcas y logotipos de este sitio son de ${p.name} o se usan con permiso de sus titulares. No puedes copiarlos ni reutilizarlos sin autorización.

## Responsabilidad

Procuramos que la información sea exacta y esté al día, pero puede contener errores puntuales que corregiremos en cuanto los detectemos. No respondemos de los sitios de terceros a los que enlacemos.

## Plataforma

Este sitio funciona con Servigo, un servicio de Roquintech, que actúa como proveedor tecnológico y encargado del tratamiento de los datos. ${p.name} es el único responsable de sus servicios, precios y reservas.

## Ley aplicable

${jurisdiction}`;
}

// ---------------------------------------------------------------------------
// Landing (servigo.roquintech.com): privacidad y aviso legal de Roquintech
// ---------------------------------------------------------------------------

const PLATFORM_NAME = 'Roquintech';

const platformParty = (l: PlatformLegal): LegalParty => ({
  name: PLATFORM_NAME,
  legalName: l.legalName || null,
  taxId: l.taxId || null,
  address: l.address || null,
  email: l.email || null,
  phone: l.phone || null,
  registry: l.registry || null,
});

const platformContact = (l: PlatformLegal) =>
  l.email ? `el correo ${l.email}` : 'el formulario de contacto de esta página';

/** Casilla de los formularios de la landing (demo y solicitud). */
export function platformConsentLabel(regime: LegalRegime): string {
  return regime === 'ES'
    ? `He leído la política de privacidad y acepto que ${PLATFORM_NAME} trate mis datos para atender esta solicitud.`
    : `Autorizo a ${PLATFORM_NAME} a tratar mis datos para atender esta solicitud, según su política de privacidad.`;
}

/** Política de privacidad de la landing (formularios de demo y de solicitud). */
export function platformPrivacyText(l: PlatformLegal, regime: LegalRegime): string {
  const party = platformParty(l);
  const contact = platformContact(l);
  const scope = `Esta política cubre los datos que envías en servigo.roquintech.com al pedir un demo o solicitar tu empresa. Los datos de las reservas de cada negocio los trata ese negocio, según la política publicada en su propio sitio; ${PLATFORM_NAME} los aloja solo como encargado del tratamiento.`;
  const data =
    'Nombre del negocio, tu nombre, correo, teléfono, país y ciudad, y lo que nos cuentes en el formulario. Si pides un demo, además los datos que cargues en él.';
  const processors =
    'Alojamos los datos en Supabase (base de datos), usamos Cloudflare (red y protección contra bots, Turnstile) y enviamos los correos con Resend. Solo tratan los datos para prestarnos esos servicios, con contratos de encargo.';
  const storage =
    'No usamos cookies de analítica ni de publicidad. Cloudflare Turnstile usa datos técnicos del navegador para distinguir personas de bots, y el acceso a la consola guarda la sesión en el almacenamiento local del navegador. Son técnicos y necesarios para el servicio, por eso no pedimos consentimiento para ellos.';

  if (regime === 'ES') {
    const rep =
      l.country !== 'ES' && l.euRepresentative
        ? `\n\n**Representante en la Unión Europea** (art. 27 RGPD): ${l.euRepresentative}`
        : '';
    return `## Responsable del tratamiento

${identification(party, 'ES')}${rep}

${scope}

## Qué datos tratamos

${data}

## Para qué y con qué base jurídica

- **Atender tu solicitud y crear tu demo**: aplicación de medidas precontractuales que pides (art. 6.1.b RGPD).
- **Activar y prestar el servicio si lo contratas**: ejecución del contrato (art. 6.1.b RGPD).
- **Proteger los formularios contra abusos**: interés legítimo (art. 6.1.f RGPD).

No tomamos decisiones automatizadas ni hacemos perfiles. No vendemos tus datos ni los usamos para publicidad de terceros. Darnos tus datos es voluntario, pero sin ellos no podemos atender la solicitud.

## Cuánto tiempo los conservamos

Las solicitudes, mientras sean útiles para atenderte y como máximo 2 años desde el último contacto. Un demo eliminado se borra con todos sus datos. Si contratas, los datos del contrato se conservan durante la relación y, después, bloqueados durante los plazos legales de prescripción (art. 32 LOPDGDD).

## Destinatarios y transferencias internacionales

No cedemos tus datos a terceros salvo obligación legal. ${processors} Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo; en ese caso lo hacen al amparo de una decisión de adecuación de la Comisión Europea (como el Marco de Privacidad de Datos UE-EE. UU.) o de cláusulas contractuales tipo (art. 46 RGPD).

## Tus derechos

Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad escribiendo a ${contact}. Respondemos en el plazo de un mes. Si crees que no hemos atendido bien tu petición, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).

## Cookies y almacenamiento local

${storage}

## Cambios

Publicaremos aquí cualquier cambio de esta política.`;
  }

  return `## Responsable del tratamiento

${identification(party, 'CO')}

${scope}

## Qué datos tratamos y para qué

${data} Los usamos para crear tu demo y darte acceso, para estudiar tu solicitud y contactarte, y para activar tu empresa si la contratas. No los vendemos ni los usamos para publicidad de terceros.

## Autorización

Tratamos tus datos con la autorización previa, expresa e informada que das al marcar la casilla del formulario (Ley 1581 de 2012 y Decreto 1074 de 2015). No pedimos datos sensibles; no estás obligado a darlos.

## Encargados y transferencias

${processors} Algunos de estos proveedores están fuera de Colombia y aplican medidas de seguridad equivalentes o superiores a las de la ley colombiana; al autorizar el tratamiento aceptas esta transmisión.

## Tus derechos

Como titular (art. 8 de la Ley 1581 de 2012) puedes conocer, actualizar y rectificar tus datos; pedir prueba de la autorización; saber qué uso les hemos dado; revocar la autorización o pedir que los suprimamos, si no hay un deber legal o contractual de conservarlos; acceder a ellos gratis y presentar quejas ante la Superintendencia de Industria y Comercio.

## Cómo ejercerlos

Escribe a ${contact} con tu nombre y el correo con el que hiciste la solicitud. Respondemos las consultas en un máximo de 10 días hábiles y los reclamos en un máximo de 15 días hábiles.

## Conservación y vigencia

Conservamos las solicitudes mientras sean útiles para atenderte y como máximo 2 años desde el último contacto. Un demo eliminado se borra con todos sus datos. Esta política rige desde su publicación; publicaremos aquí cualquier cambio.

## Cookies y almacenamiento local

${storage}`;
}

/** Aviso legal y condiciones de uso de la landing. */
export function platformLegalNotice(l: PlatformLegal, regime: LegalRegime): string {
  const party = platformParty(l);
  const law =
    regime === 'ES'
      ? 'En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI), estos son los datos del titular de servigo.roquintech.com:'
      : 'En cumplimiento de la Ley 527 de 1999 y del artículo 50 de la Ley 1480 de 2011 (Estatuto del Consumidor), estos son los datos del titular de servigo.roquintech.com:';
  const governing =
    l.country === 'ES'
      ? 'Estas condiciones se rigen por la ley española.'
      : 'Estas condiciones se rigen por la ley colombiana.';
  return `## Datos del titular

${law}

${identification(party, regime)}

## Objeto

Servigo es un servicio de ${PLATFORM_NAME} para que negocios de servicios publiquen su catálogo y reciban reservas en línea. En esta página explicamos el servicio, mostramos sus planes y precios y recogemos solicitudes de demo y de contratación. Servigo se dirige a empresas y profesionales: el contrato del servicio se firma aparte y prevalece sobre este aviso.

## Precios

Los precios se muestran en la moneda de tu país cuando la conocemos. Pueden cambiar sin previo aviso, pero el precio que contrates es el que figure en tu contrato.

## Demos

Un demo dura el tiempo indicado al crearlo y sirve para probar Servigo, no para atender clientes reales. Al vencer puedes contratarlo y conservar los datos; si no, podemos eliminarlo con todos sus datos.

## Propiedad intelectual

La marca Servigo, el software, los textos y el diseño de este sitio son de ${PLATFORM_NAME}. Las fotos de los sitios de ejemplo tienen licencia de uso gratuita. No puedes copiar ni reutilizar el contenido sin autorización.

## Responsabilidad

Procuramos que la información sea exacta y esté al día. Los sitios de cada empresa los gestiona esa empresa, que responde de sus contenidos, precios y reservas.

## Ley aplicable

${governing} Si contratas como consumidor, conservas los derechos que te reconozca la ley de tu país de residencia.`;
}

// ---------------------------------------------------------------------------
// Política de privacidad de cada empresa (fase 13, D31)
// ---------------------------------------------------------------------------

/** «Spa Luna (Spa Luna S.A.S., NIT 900…)»: el nombre con la razón social y el NIT/NIF si los hay. */
function holder(c: PrivacyCompany, regime: LegalRegime): string {
  const legal = [
    c.legalName && c.legalName !== c.name ? c.legalName : null,
    c.taxId && `${taxIdLabel(regime)} ${c.taxId}`,
  ]
    .filter(Boolean)
    .join(', ');
  return legal ? `**${c.name}** (${legal})` : `**${c.name}**`;
}

/** Plantilla en Markdown con los datos de la empresa. */
export function privacyTemplate(c: PrivacyCompany, regime: LegalRegime = 'CO'): string {
  return regime === 'ES' ? spainTemplate(c) : colombiaTemplate(c);
}

const STORAGE = `Este sitio no usa cookies de analítica ni de publicidad. Al reservar, Cloudflare Turnstile usa datos técnicos de tu navegador para distinguir personas de bots, y el navegador guarda en su almacenamiento local el acceso a tus reservas. Son técnicos y necesarios para el servicio que pides.`;

function colombiaTemplate(c: PrivacyCompany): string {
  const channels = contactChannels(c);
  return `## Responsable del tratamiento

${holder(c, 'CO')}, contacto: ${channels}.

## Datos que recogemos

Cuando reservas en línea pedimos tu nombre, teléfono, correo (opcional u obligatorio según el servicio), tus notas y las respuestas a la información adicional del servicio. También guardamos el historial de tus reservas.

Si alguna pregunta del servicio pide datos sensibles (por ejemplo, sobre tu salud), responderla es facultativo y solo la usamos para prestarte el servicio con seguridad.

## Para qué los usamos

- Agendar, confirmar, reprogramar o cancelar tus reservas.
- Contactarte por teléfono, WhatsApp o correo sobre tus reservas.
- Llevar estadísticas internas del negocio, sin publicarlas.

No vendemos ni cedemos tus datos a terceros para publicidad.

## Tus derechos

Como titular de los datos (artículo 8 de la Ley 1581 de 2012) puedes:

- Conocer, actualizar y rectificar tus datos.
- Pedir prueba de la autorización que nos diste.
- Saber qué uso les hemos dado.
- Revocar la autorización o pedir que eliminemos tus datos, si no hay un deber legal o contractual de conservarlos.
- Presentar quejas ante la Superintendencia de Industria y Comercio.
- Acceder a tus datos gratuitamente.

## Cómo ejercerlos

Escríbenos por ${channels} indicando tu nombre y el teléfono con el que reservaste. Respondemos las consultas en un máximo de 10 días hábiles y los reclamos en un máximo de 15 días hábiles, como fija la ley.

## Quién más trata los datos

La plataforma de reservas Servigo (Roquintech) aloja la información como encargada del tratamiento, con proveedores de infraestructura que pueden estar fuera de Colombia y que aplican medidas de seguridad equivalentes.

## Cookies y almacenamiento local

${STORAGE}

## Vigencia

Conservamos tus datos mientras tengas reservas con nosotros o hasta que pidas su eliminación. Esta política rige desde su publicación y te avisaremos aquí de cualquier cambio.`;
}

function spainTemplate(c: PrivacyCompany): string {
  const channels = contactChannels(c);
  return `## Responsable del tratamiento

${holder(c, 'ES')}, contacto: ${channels}.

## Datos que tratamos

Cuando reservas en línea pedimos tu nombre, teléfono, correo (opcional u obligatorio según el servicio), tus notas y las respuestas a la información adicional del servicio. También guardamos el historial de tus reservas.

Si alguna pregunta del servicio pide datos de salud u otras categorías especiales, responderla es voluntario: al hacerlo nos das tu consentimiento explícito (art. 9.2.a RGPD) para usarlos solo en la prestación del servicio, y puedes retirarlo cuando quieras.

## Para qué y con qué base jurídica

- **Gestionar tus reservas** (agendar, confirmar, reprogramar o cancelar) y **contactarte sobre ellas** por teléfono, WhatsApp o correo: ejecución del contrato o de las medidas precontractuales que pides (art. 6.1.b RGPD).
- **Estadísticas internas del negocio**, sin publicarlas: interés legítimo (art. 6.1.f RGPD).

No tomamos decisiones automatizadas ni hacemos perfiles, y no usamos tus datos para publicidad. Sin los datos obligatorios no podemos tramitar la reserva.

## Cuánto tiempo los conservamos

Mientras tengas reservas con nosotros o hasta que pidas su supresión. Después, los datos necesarios se conservan bloqueados durante los plazos legales de prescripción (art. 32 LOPDGDD), por ejemplo los de facturación.

## Destinatarios

No cedemos tus datos a terceros salvo obligación legal. La plataforma de reservas Servigo (Roquintech) los trata por nuestra cuenta como encargada del tratamiento (art. 28 RGPD), con proveedores de infraestructura (Supabase, Cloudflare y Resend). Si alguno trata datos fuera del Espacio Económico Europeo, lo hace al amparo de una decisión de adecuación de la Comisión Europea o de cláusulas contractuales tipo (art. 46 RGPD).

## Tus derechos

Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, y retirar el consentimiento que hayas dado, escribiéndonos por ${channels} con tu nombre y el teléfono con el que reservaste. Respondemos en el plazo de un mes. Si crees que no hemos atendido bien tu petición, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).

## Menores

Si tienes menos de 14 años, la reserva debe hacerla tu padre, madre o tutor (art. 7 LOPDGDD).

## Cookies y almacenamiento local

${STORAGE} Por eso no pedimos consentimiento para ellos (art. 22.2 LSSI).

## Cambios

Esta política rige desde su publicación y te avisaremos aquí de cualquier cambio.`;
}

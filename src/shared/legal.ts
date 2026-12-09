/**
 * Textos legales por país (D36). Servigo vende en Colombia y en España, y cada uno pide cosas
 * distintas: Colombia, la Ley 1581 de 2012 (Decreto 1074 de 2015) y el Estatuto del Consumidor
 * (Ley 1480 de 2011); España, el RGPD, la LOPDGDD (LO 3/2018) y la LSSI (Ley 34/2002), cuyo
 * art. 10 exige un aviso legal con los datos del titular.
 *
 * - **Landing**: decide el país de la visita (`request.cf.country`). Una visita de fuera de
 *   Colombia y del Espacio Económico Europeo ve la ley del país donde está constituida Roquintech.
 * - **Sitio de cada empresa**: decide el país de la empresa (su zona horaria), no el de quien lo
 *   visita: una empresa de Bogotá no pasa a regirse por la AEPD porque alguien la abra en Madrid.
 *
 * Los textos son orientativos: cada empresa debe revisarlos con su asesor.
 */

export type LegalRegime = 'CO' | 'ES';

export const LEGAL_NOTICE_PATH = '/aviso-legal';

export const REGIME_NAMES: Record<LegalRegime, string> = { CO: 'Colombia', ES: 'España' };

/** Espacio Económico Europeo: ahí se aplica el RGPD (y la versión española del texto). */
const EEA: readonly string[] = [
  'AT',
  'BE',
  'BG',
  'CY',
  'CZ',
  'DE',
  'DK',
  'EE',
  'ES',
  'FI',
  'FR',
  'GR',
  'HR',
  'HU',
  'IE',
  'IS',
  'IT',
  'LI',
  'LT',
  'LU',
  'LV',
  'MT',
  'NL',
  'NO',
  'PL',
  'PT',
  'RO',
  'SE',
  'SI',
  'SK',
];

/** País de una empresa según su zona horaria: España peninsular, Canarias, Ceuta y Melilla. */
export function regimeForTimezone(timezone: string | null | undefined): LegalRegime {
  const tz = timezone ?? '';
  return tz.startsWith('Europe/') || tz === 'Atlantic/Canary' || tz === 'Africa/Ceuta' ? 'ES' : 'CO';
}

/** Ley que ve una visita de la landing: Colombia, el EEE o, si no, la del titular. */
export function regimeForVisitor(country: string | null | undefined, fallback: LegalRegime): LegalRegime {
  const cc = (country ?? '').toUpperCase();
  if (cc === 'CO') return 'CO';
  if (EEA.includes(cc)) return 'ES';
  return fallback;
}

/** Nombre del identificador fiscal: NIT en Colombia, NIF en España. */
export const taxIdLabel = (regime: LegalRegime) => (regime === 'ES' ? 'NIF' : 'NIT');

// ---------------------------------------------------------------------------
// Titular de la plataforma (tabla `platform_legal`, la edita el superadmin)
// ---------------------------------------------------------------------------

export interface PlatformLegal {
  legalName: string;
  taxId: string;
  /** País donde está constituida Roquintech. */
  country: LegalRegime;
  address: string;
  email: string;
  phone: string;
  registry: string;
  euRepresentative: string;
  updatedAt: string | null;
}

export const EMPTY_PLATFORM_LEGAL: PlatformLegal = {
  legalName: '',
  taxId: '',
  country: 'CO',
  address: '',
  email: '',
  phone: '',
  registry: '',
  euRepresentative: '',
  updatedAt: null,
};

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Lectura tolerante de `get_public_plans.legal`. */
export function parsePlatformLegal(raw: unknown): PlatformLegal {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return EMPTY_PLATFORM_LEGAL;
  const r = raw as Record<string, unknown>;
  return {
    legalName: text(r.legal_name),
    taxId: text(r.tax_id),
    country: r.country === 'ES' ? 'ES' : 'CO',
    address: text(r.address),
    email: text(r.email),
    phone: text(r.phone),
    registry: text(r.registry),
    euRepresentative: text(r.eu_representative),
    updatedAt: text(r.updated_at) || null,
  };
}

/** Datos que la ley pide y faltan (la consola los avisa; el aviso legal español los exige). */
export function missingPlatformLegal(l: PlatformLegal): string[] {
  const missing: string[] = [];
  if (!l.legalName) missing.push('razón social');
  if (!l.taxId) missing.push(taxIdLabel(l.country));
  if (!l.address) missing.push('domicilio');
  if (!l.email) missing.push('correo');
  return missing;
}

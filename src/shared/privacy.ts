/**
 * Fase 13 (D31) y D36: ruta de la política, casilla de la reserva y marcador de anonimizado.
 * Hay una plantilla por país: Colombia (Ley 1581 de 2012 y Decreto 1074 de 2015) y España (RGPD y
 * LO 3/2018, LOPDGDD). El país lo da la zona horaria de la empresa (`regimeForTimezone`). Son
 * orientativas: cada empresa debe revisarlas con su asesor y puede reemplazarlas por un texto propio.
 */
import type { LegalRegime } from './legal';

export const PRIVACY_PATH = '/privacidad';
export const MAX_PRIVACY_LENGTH = 20_000;

/** Marcador del teléfono de un cliente anonimizado (`anonymize_customer`). */
export const isAnonymizedPhone = (phone: string | null | undefined) => !!phone && phone.startsWith('anon-');

export interface PrivacyCompany {
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  legalName?: string | null;
  taxId?: string | null;
}

/**
 * Texto de la casilla obligatoria del paso de datos. En Colombia es la autorización previa y
 * expresa (Ley 1581, art. 9); en España la base es el contrato (art. 6.1.b RGPD), así que la
 * casilla confirma que se leyó la política.
 */
export const consentLabel = (companyName: string, regime: LegalRegime = 'CO') =>
  regime === 'ES'
    ? `He leído la política de privacidad y acepto que ${companyName} trate mis datos para gestionar mi reserva.`
    : `Autorizo a ${companyName} a tratar mis datos personales para gestionar mi reserva, según su política de privacidad.`;

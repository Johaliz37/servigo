import { platformPrivacyText } from '@shared/legal-texts';
import { LegalDocument } from './LegalDocument';

/**
 * Privacidad de la plataforma (fase 15, D36): datos de los formularios de la landing (demo y
 * solicitud de empresa), en la versión del país de la visita. Cada empresa tiene la suya (D31).
 */
export function Component() {
  return <LegalDocument title="Política de privacidad de Servigo" build={platformPrivacyText} />;
}

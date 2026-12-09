import { platformLegalNotice } from '@shared/legal-texts';
import { LegalDocument } from './LegalDocument';

/** Aviso legal y condiciones de uso de la landing (D36; en España, LSSI art. 10). */
export function Component() {
  return <LegalDocument title="Aviso legal" build={platformLegalNotice} />;
}

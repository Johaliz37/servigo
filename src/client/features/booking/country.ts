import type { Country } from 'react-phone-number-input/min';
import { useTenant } from '@client/app/tenant-context';
import { visitorCountry } from '@client/lib/platform';

/**
 * País por defecto del teléfono: en una empresa, el de su configuración regional («es-CO» → CO);
 * en la landing, el de la visita (fase 15). Si no se conoce, CO.
 */
export function useDefaultCountry(): Country {
  const tenant = useTenant();
  const region = tenant.type === 'company' ? tenant.company.locale.split('-')[1]?.toUpperCase() : visitorCountry();
  return (region && region.length === 2 ? region : 'CO') as Country;
}

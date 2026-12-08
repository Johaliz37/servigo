import { MonitorSmartphoneIcon } from 'lucide-react';
import { platformOrigin } from '@shared/demo';
import { Button } from '@client/components/ui/button';
import { useCompany } from '@client/app/tenant-context';

/**
 * Aviso de la demo del panel (fase 17, D35): la cuenta es compartida y todo vuelve a su estado
 * cada noche. Lleva a «Quiero mi empresa» en la landing.
 */
export function PanelDemoBanner() {
  const company = useCompany();
  if (!company.isPanelDemo) return null;
  // En el subdominio de la empresa, la raíz es el host sin su primera etiqueta.
  const root = window.location.hostname.split('.').slice(1).join('.');
  const url = `${platformOrigin(window.location.href, root)}/?quiero=empresa`;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 border-b bg-primary/10 px-4 py-2 text-sm print:hidden"
    >
      <MonitorSmartphoneIcon className="size-4 shrink-0 text-primary" aria-hidden />
      <p className="flex-1">
        <strong>Panel de demostración de {company.name}.</strong> Cambia lo que quieras: es una cuenta compartida y todo
        vuelve a su estado cada noche.
      </p>
      <Button size="sm" asChild>
        <a href={url} target="_blank" rel="noopener">
          Quiero mi empresa
        </a>
      </Button>
    </div>
  );
}

import { SparklesIcon } from 'lucide-react';
import { DEMO_MAX_DAILY, demoDaysLeft } from '@shared/demo';
import { platformOrigin } from '@shared/tenant';
import { Button } from '@client/components/ui/button';
import { useCompany } from '@client/app/tenant-context';

/** Aviso del demo (fase 15, D33): días restantes, tope diario y acceso a «Quiero mi empresa». */
export function DemoBanner() {
  const company = useCompany();
  if (!company.demoExpiresAt) return null;
  const left = demoDaysLeft(company.demoExpiresAt);
  // En el subdominio de la empresa, la raíz es el host sin su primera etiqueta.
  const root = window.location.hostname.split('.').slice(1).join('.');
  const url = `${platformOrigin(window.location.href, root)}/?quiero=empresa&demo=${encodeURIComponent(company.slug)}`;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 border-b bg-primary/10 px-4 py-2 text-sm print:hidden"
    >
      <SparklesIcon className="size-4 shrink-0 text-primary" aria-hidden />
      <p className="flex-1">
        {left > 0 ? (
          <>
            <strong>Demo:</strong> {left === 1 ? 'queda 1 día' : `quedan ${left} días`} · máximo {DEMO_MAX_DAILY}{' '}
            reservas por día.
          </>
        ) : (
          <>
            <strong>Tu demo venció.</strong> Tu sitio ya no recibe reservas, pero tus datos siguen aquí.
          </>
        )}
      </p>
      <Button size="sm" asChild>
        <a href={url} target="_blank" rel="noopener">
          Quiero mi empresa
        </a>
      </Button>
    </div>
  );
}

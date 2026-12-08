import { useState } from 'react';
import { XIcon } from 'lucide-react';
import { platformOrigin } from '@shared/demo';
import { useCompany } from '@client/app/tenant-context';

/**
 * Aviso de los sitios de muestra (fase 16, D34): el negocio es ficticio y las reservas son de
 * prueba. Va fijo abajo y fuera del marco del sitio, así no cambia el esqueleto del Worker
 * (D27) ni mueve el contenido al montar. Se puede cerrar (solo en esta visita).
 * Va en un chunk diferido (PublicLayout): las empresas normales no lo descargan (presupuesto de
 * JS del sitio público, D31).
 */
export default function ShowcaseBar() {
  const company = useCompany();
  const [open, setOpen] = useState(true);
  if (!company.isShowcase || !open) return null;
  // En el subdominio de la empresa, la raíz es el host sin su primera etiqueta.
  const root = window.location.hostname.split('.').slice(1).join('.');
  const landing = `${platformOrigin(window.location.href, root)}/`;
  return (
    <aside
      aria-label="Sitio de ejemplo"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-full bg-neutral-900/95 py-2 pr-2 pl-4 text-sm text-white shadow-lg print:hidden"
    >
      <p className="min-w-0 flex-1 leading-snug">
        <strong>Sitio de ejemplo</strong> creado con Servigo. Las reservas son de prueba.{' '}
        <a href={landing} className="font-semibold whitespace-nowrap underline underline-offset-2">
          Crea el tuyo →
        </a>
      </p>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        aria-label="Cerrar aviso"
      >
        <XIcon className="size-4" aria-hidden />
      </button>
    </aside>
  );
}

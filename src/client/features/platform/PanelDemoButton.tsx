import { useState } from 'react';
import { LayoutDashboardIcon, LoaderCircleIcon } from 'lucide-react';
import { Button } from '@client/components/ui/button';

/**
 * «Ver el panel por dentro» (fase 17, D35): pide al Worker un enlace de acceso de un solo uso a
 * la demo del panel y navega a él. Supabase crea la sesión en el subdominio de la demo.
 */
export function PanelDemoButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enter = async () => {
    setPending(true);
    setError(null);
    try {
      const res = await fetch('/api/platform/panel-demo', { method: 'POST' });
      const body = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
      if (!res.ok || !body.url) throw new Error(body.message ?? 'No pudimos abrir la demostración.');
      window.location.assign(body.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos abrir la demostración.');
      setPending(false);
    }
  };

  return (
    <div className={className}>
      <Button size="lg" onClick={() => void enter()} disabled={pending}>
        {pending ? <LoaderCircleIcon className="animate-spin" aria-hidden /> : <LayoutDashboardIcon aria-hidden />}
        Ver el panel por dentro
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

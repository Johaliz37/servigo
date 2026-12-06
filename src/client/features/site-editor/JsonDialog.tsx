/** «Configuración JSON» (espec. §8, criterio 5): ver, copiar, pegar y aplicar. */
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@client/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/components/ui/dialog';
import { Textarea } from '@client/components/ui/textarea';
import { exportJson, importJson, type SiteDraft } from './draft';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: SiteDraft;
  companyId: string;
  onApply: (draft: SiteDraft) => void;
}

export function JsonDialog({ open, onOpenChange, ...rest }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        {/* El contenido se monta al abrir: siempre muestra el borrador actual. */}
        <JsonEditor {...rest} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function JsonEditor({
  draft,
  companyId,
  onApply,
  close,
}: Omit<Props, 'open' | 'onOpenChange'> & { close: () => void }) {
  const [text, setText] = useState(() => exportJson(draft));
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Configuración copiada');
    } catch {
      toast.error('No se pudo copiar: selecciona el texto y usa Ctrl+C.');
    }
  }

  function apply() {
    const result = importJson(text, draft, companyId);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onApply(result.draft);
    close();
    toast.success('Configuración aplicada. Revisa la vista previa y guarda para publicarla.');
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Configuración JSON</DialogTitle>
        <DialogDescription>
          Así se guarda el diseño de tu sitio. Puedes copiarlo como respaldo o pegar otro y aplicarlo. Las imágenes de
          otra empresa no se importan.
        </DialogDescription>
      </DialogHeader>
      <Textarea
        aria-label="Configuración JSON"
        spellCheck={false}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
        className="h-[50vh] font-mono text-xs"
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => void copy()}>
          Copiar
        </Button>
        <Button type="button" onClick={apply}>
          Aplicar cambios
        </Button>
      </DialogFooter>
    </>
  );
}

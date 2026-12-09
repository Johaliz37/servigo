import { useState } from 'react';
import { AlertTriangleIcon, ExternalLinkIcon } from 'lucide-react';
import { toast } from 'sonner';
import { LEGAL_NOTICE_PATH, missingPlatformLegal, parsePlatformLegal, taxIdLabel } from '@shared/legal';
import { platformLegalFormSchema, type PlatformLegalForm } from '@shared/platform';
import { PRIVACY_PATH } from '@shared/privacy';
import { Alert, AlertDescription, AlertTitle } from '@client/components/ui/alert';
import { Button } from '@client/components/ui/button';
import { Label } from '@client/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@client/components/ui/select';
import { Skeleton } from '@client/components/ui/skeleton';
import { Textarea } from '@client/components/ui/textarea';
import { messageOf } from '@client/lib/errors';
import { usePlatformLegal, useSavePlatformLegal, type LegalRow } from './api';
import { TextField } from './editors';

/** Primer error de Zod por campo. */
const zodErrors = (issues: readonly { path: PropertyKey[]; message: string }[]) => {
  const out: Record<string, string> = {};
  for (const i of issues) out[i.path.map(String).join('.')] ??= i.message;
  return out;
};

/** Pestaña «Datos legales» (D36): el titular que citan la privacidad y el aviso legal de la landing. */
export function LegalTab() {
  const legal = usePlatformLegal();
  if (legal.isPending) return <Skeleton className="h-96 w-full" />;
  if (legal.isError) return <p className="text-destructive">{messageOf(legal.error)}</p>;
  return <LegalForm key={legal.data.updated_at} row={legal.data} />;
}

const toForm = (r: LegalRow): PlatformLegalForm => ({
  legal_name: r.legal_name,
  tax_id: r.tax_id,
  country: r.country === 'ES' ? 'ES' : 'CO',
  address: r.address,
  email: r.email,
  phone: r.phone,
  registry: r.registry,
  eu_representative: r.eu_representative,
});

function LegalForm({ row }: { row: LegalRow }) {
  const save = useSavePlatformLegal();
  const [values, setValues] = useState<PlatformLegalForm>(() => toForm(row));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof PlatformLegalForm>(k: K, v: PlatformLegalForm[K]) =>
    setValues((s) => ({ ...s, [k]: v }));
  const missing = missingPlatformLegal(parsePlatformLegal(row));

  function submit() {
    const parsed = platformLegalFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    save.mutate(parsed.data, {
      onSuccess: () => toast.success('Datos legales guardados. La landing ya los muestra.'),
      onError: (e) => toast.error(messageOf(e)),
    });
  }

  return (
    <div className="max-w-3xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Roquintech es el titular de la landing. Estos datos salen en su{' '}
        <a href={PRIVACY_PATH} target="_blank" rel="noopener" className="underline">
          política de privacidad <ExternalLinkIcon className="inline size-3" aria-hidden />
        </a>{' '}
        y en su{' '}
        <a href={LEGAL_NOTICE_PATH} target="_blank" rel="noopener" className="underline">
          aviso legal <ExternalLinkIcon className="inline size-3" aria-hidden />
        </a>
        , que se muestran en la versión de Colombia o de España según el país de la visita.
      </p>
      {missing.length > 0 && (
        <Alert className="border-destructive">
          <AlertTriangleIcon className="text-destructive" aria-hidden />
          <AlertTitle className="text-destructive">Faltan datos obligatorios</AlertTitle>
          <AlertDescription>
            Falta: {missing.join(', ')}. En España la LSSI (art. 10) exige identificar al titular, y en Colombia el
            Decreto 1377 de 2013 (art. 13) pide los datos del responsable en la política de privacidad.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="legal-name"
          label="Razón social"
          value={values.legal_name}
          onChange={(v) => set('legal_name', v)}
          error={errors.legal_name}
          hint="Roquintech S.A.S., Roquintech S.L.…"
        />
        <div className="space-y-1.5">
          <Label htmlFor="legal-country">País de constitución</Label>
          <Select value={values.country} onValueChange={(v) => set('country', v === 'ES' ? 'ES' : 'CO')}>
            <SelectTrigger id="legal-country" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CO">Colombia</SelectItem>
              <SelectItem value="ES">España</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Decide la ley aplicable y la versión que ven las visitas de fuera de Colombia y de Europa.
          </p>
        </div>
        <TextField
          id="legal-tax"
          label={taxIdLabel(values.country)}
          value={values.tax_id}
          onChange={(v) => set('tax_id', v)}
          error={errors.tax_id}
        />
        <TextField
          id="legal-email"
          label="Correo para privacidad y contacto"
          value={values.email}
          onChange={(v) => set('email', v)}
          error={errors.email}
        />
        <TextField
          id="legal-address"
          label="Domicilio"
          value={values.address}
          onChange={(v) => set('address', v)}
          error={errors.address}
        />
        <TextField
          id="legal-phone"
          label="Teléfono"
          value={values.phone}
          onChange={(v) => set('phone', v)}
          error={errors.phone}
        />
      </div>
      <TextField
        id="legal-registry"
        label="Inscripción registral (opcional)"
        value={values.registry}
        onChange={(v) => set('registry', v)}
        error={errors.registry}
        hint={
          values.country === 'ES'
            ? 'Registro Mercantil de …, tomo, folio, hoja.'
            : 'Matrícula mercantil n.º … de la Cámara de Comercio de …'
        }
      />
      {values.country === 'CO' && (
        <div className="space-y-1.5">
          <Label htmlFor="legal-rep">Representante en la Unión Europea (opcional)</Label>
          <Textarea
            id="legal-rep"
            rows={2}
            value={values.eu_representative}
            onChange={(e) => set('eu_representative', e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Art. 27 del RGPD: una empresa de fuera de la UE que ofrece servicios en España debe designarlo, salvo que el
            tratamiento sea ocasional y de bajo riesgo. Sale en la versión española de la privacidad.
          </p>
        </div>
      )}
      <Button onClick={submit} disabled={save.isPending}>
        {save.isPending ? 'Guardando…' : 'Guardar'}
      </Button>
    </div>
  );
}

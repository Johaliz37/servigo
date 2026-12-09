import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { Json } from '@shared/database.types';
import { annualWithFreeMonths } from '@shared/plans';
import { currencyFormSchema, extraFormSchema, planFormSchema } from '@shared/platform';
import { Button } from '@client/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/components/ui/dialog';
import { Input } from '@client/components/ui/input';
import { Label } from '@client/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@client/components/ui/select';
import { Switch } from '@client/components/ui/switch';
import { Textarea } from '@client/components/ui/textarea';
import { messageOf } from '@client/lib/errors';
import { useSaveRow, type CurrencyRow, type ExtraRow, type PlanRow } from './api';

type Errors = Record<string, string>;

/** Primer error de Zod por campo (`prices.EUR.monthly`, `name`…). */
function zodErrors(issues: readonly { path: PropertyKey[]; message: string }[]): Errors {
  const out: Errors = {};
  for (const i of issues) out[i.path.map(String).join('.')] ??= i.message;
  return out;
}

function FieldError({ error }: { error?: string }) {
  return error ? <p className="text-sm text-destructive">{error}</p> : null;
}

export function TextField({
  id,
  label,
  value,
  onChange,
  error,
  disabled,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        disabled={disabled}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError error={error} />
    </div>
  );
}

function ToggleField({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
}

const num = (v: Json | undefined): string => (typeof v === 'number' ? String(v) : '');

function EditorShell({
  title,
  description,
  pending,
  onClose,
  onSave,
  children,
}: {
  title: string;
  description?: string;
  pending: boolean;
  onClose: () => void;
  onSave: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form
          id="catalog-editor"
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
          }}
        >
          {children}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="catalog-editor" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------

type RawPrice = { monthly: string; annual: string; extra_branch: string };

export function PlanEditor({
  plan,
  currencies,
  nextOrder,
  onClose,
}: {
  plan: PlanRow | null;
  currencies: CurrencyRow[];
  nextOrder: number;
  onClose: () => void;
}) {
  const save = useSaveRow('platform_plans');
  const stored = (plan?.prices ?? {}) as Record<string, Record<string, Json> | undefined>;
  const [values, setValues] = useState({
    code: plan?.code ?? '',
    name: plan?.name ?? '',
    tagline: plan?.tagline ?? '',
    site_plan: (plan?.site_plan ?? 'basic') as 'basic' | 'pro',
    is_featured: plan?.is_featured ?? false,
    is_active: plan?.is_active ?? true,
    cta_label: plan?.cta_label ?? 'Lo quiero',
  });
  const [prices, setPrices] = useState<Record<string, RawPrice>>(() =>
    Object.fromEntries(
      currencies.map((c) => [
        c.code,
        {
          monthly: num(stored[c.code]?.monthly),
          annual: num(stored[c.code]?.annual),
          extra_branch: num(stored[c.code]?.extra_branch),
        },
      ]),
    ),
  );
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof typeof values>(k: K, v: (typeof values)[K]) => setValues((s) => ({ ...s, [k]: v }));
  const setPrice = (code: string, field: keyof RawPrice, v: string) =>
    setPrices((p) => ({ ...p, [code]: { ...p[code]!, [field]: v } }));

  function submit() {
    // Una moneda sin precio mensual no se guarda: la landing muestra «Consúltanos».
    const filled = Object.fromEntries(Object.entries(prices).filter(([, p]) => p.monthly.trim() !== ''));
    const parsed = planFormSchema.safeParse({ ...values, prices: filled });
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    const { code, ...rest } = parsed.data;
    save.mutate(
      {
        match: plan ? { id: plan.id } : undefined,
        values: { ...rest, code, ...(plan ? {} : { sort_order: nextOrder }), prices: parsed.data.prices },
      },
      {
        onSuccess: () => {
          toast.success(`Plan ${parsed.data.name} guardado`);
          onClose();
        },
        onError: (e) => toast.error(messageOf(e)),
      },
    );
  }

  return (
    <EditorShell
      title={plan ? `Editar ${plan.name}` : 'Nuevo plan'}
      description="Los cambios se ven en la landing al instante."
      pending={save.isPending}
      onClose={onClose}
      onSave={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="plan-name"
          label="Nombre"
          value={values.name}
          onChange={(v) => set('name', v)}
          error={errors.name}
        />
        <TextField
          id="plan-code"
          label="Código"
          value={values.code}
          onChange={(v) => set('code', v.toLowerCase())}
          error={errors.code}
          disabled={!!plan}
          hint={plan ? 'No se cambia: lo usan la comparativa y las solicitudes.' : 'p. ej. pro (no se podrá cambiar)'}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="plan-tagline">Lema</Label>
        <Textarea id="plan-tagline" rows={2} value={values.tagline} onChange={(e) => set('tagline', e.target.value)} />
        <FieldError error={errors.tagline} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="plan-site">Plan del sitio</Label>
          <Select value={values.site_plan} onValueChange={(v) => set('site_plan', v as 'basic' | 'pro')}>
            <SelectTrigger id="plan-site" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="basic">Básica</SelectItem>
              <SelectItem value="pro">Pro</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Se aplica al crear o formalizar la empresa.</p>
        </div>
        <TextField
          id="plan-cta"
          label="Texto del botón"
          value={values.cta_label}
          onChange={(v) => set('cta_label', v)}
          error={errors.cta_label}
        />
      </div>
      <div className="flex flex-wrap gap-6">
        <ToggleField
          id="plan-featured"
          label="Destacado"
          checked={values.is_featured}
          onChange={(v) => set('is_featured', v)}
        />
        <ToggleField
          id="plan-active"
          label="Visible en la landing"
          checked={values.is_active}
          onChange={(v) => set('is_active', v)}
        />
      </div>
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">Precios (sin impuestos)</legend>
        {currencies.length === 0 && (
          <p className="text-sm text-muted-foreground">Crea primero una moneda en la pestaña Monedas.</p>
        )}
        {currencies.map((c) => {
          const p = prices[c.code]!;
          return (
            <div key={c.code} className="grid items-end gap-3 rounded-lg border p-3 sm:grid-cols-[3rem_1fr_1fr_1fr]">
              <span className="pb-2 font-medium">{c.code}</span>
              <div className="space-y-1">
                <Label htmlFor={`m-${c.code}`} className="text-xs">
                  Mensual
                </Label>
                <Input
                  id={`m-${c.code}`}
                  inputMode="decimal"
                  value={p.monthly}
                  onChange={(e) => setPrice(c.code, 'monthly', e.target.value)}
                  aria-invalid={!!errors[`prices.${c.code}.monthly`]}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`a-${c.code}`} className="text-xs">
                  Anual{' '}
                  <button
                    type="button"
                    className="text-primary underline"
                    onClick={() => setPrice(c.code, 'annual', String(annualWithFreeMonths(Number(p.monthly) || 0)))}
                  >
                    (2 meses gratis)
                  </button>
                </Label>
                <Input
                  id={`a-${c.code}`}
                  inputMode="decimal"
                  value={p.annual}
                  onChange={(e) => setPrice(c.code, 'annual', e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`b-${c.code}`} className="text-xs">
                  Sede adicional/mes
                </Label>
                <Input
                  id={`b-${c.code}`}
                  inputMode="decimal"
                  value={p.extra_branch}
                  onChange={(e) => setPrice(c.code, 'extra_branch', e.target.value)}
                />
              </div>
              <div className="sm:col-span-4">
                <FieldError
                  error={
                    errors[`prices.${c.code}.monthly`] ??
                    errors[`prices.${c.code}.annual`] ??
                    errors[`prices.${c.code}.extra_branch`]
                  }
                />
              </div>
            </div>
          );
        })}
        <p className="text-xs text-muted-foreground">
          Deja vacío el mensual de una moneda para no mostrar precio en ella.
        </p>
      </fieldset>
    </EditorShell>
  );
}

// ---------------------------------------------------------------------------
// Extra
// ---------------------------------------------------------------------------

export function ExtraEditor({
  extra,
  currencies,
  nextOrder,
  onClose,
}: {
  extra: ExtraRow | null;
  currencies: CurrencyRow[];
  nextOrder: number;
  onClose: () => void;
}) {
  const save = useSaveRow('platform_extras');
  const stored = (extra?.prices ?? {}) as Record<string, Json | undefined>;
  const [values, setValues] = useState({
    code: extra?.code ?? '',
    name: extra?.name ?? '',
    description: extra?.description ?? '',
    price_mode: (extra?.price_mode ?? 'fixed') as 'fixed' | 'from' | 'quote',
    note: extra?.note ?? '',
    is_active: extra?.is_active ?? true,
  });
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(currencies.map((c) => [c.code, num(stored[c.code])])),
  );
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof typeof values>(k: K, v: (typeof values)[K]) => setValues((s) => ({ ...s, [k]: v }));

  function submit() {
    const filled =
      values.price_mode === 'quote'
        ? {}
        : Object.fromEntries(Object.entries(prices).filter(([, v]) => v.trim() !== ''));
    const parsed = extraFormSchema.safeParse({ ...values, prices: filled });
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    const { code, ...rest } = parsed.data;
    save.mutate(
      {
        match: extra ? { id: extra.id } : undefined,
        values: { ...rest, ...(extra ? {} : { sort_order: nextOrder }), code },
      },
      {
        onSuccess: () => {
          toast.success(`${parsed.data.name} guardado`);
          onClose();
        },
        onError: (e) => toast.error(messageOf(e)),
      },
    );
  }

  return (
    <EditorShell
      title={extra ? `Editar ${extra.name}` : 'Nuevo servicio opcional'}
      pending={save.isPending}
      onClose={onClose}
      onSave={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="extra-name"
          label="Nombre"
          value={values.name}
          onChange={(v) => set('name', v)}
          error={errors.name}
        />
        <TextField
          id="extra-code"
          label="Código"
          value={values.code}
          onChange={(v) => set('code', v.toLowerCase())}
          error={errors.code}
          hint="Lo guardan las solicitudes; al cambiarlo se actualizan."
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="extra-desc">Descripción</Label>
        <Textarea
          id="extra-desc"
          rows={2}
          value={values.description}
          onChange={(e) => set('description', e.target.value)}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="extra-mode">Precio</Label>
          <Select value={values.price_mode} onValueChange={(v) => set('price_mode', v as typeof values.price_mode)}>
            <SelectTrigger id="extra-mode" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fixed">Precio cerrado</SelectItem>
              <SelectItem value="from">Desde…</SelectItem>
              <SelectItem value="quote">Presupuesto</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <TextField
          id="extra-note"
          label="Nota destacada"
          value={values.note}
          onChange={(v) => set('note', v)}
          hint="p. ej. Gratis con Pro anual"
        />
      </div>
      {values.price_mode !== 'quote' && (
        <div className="grid gap-3 sm:grid-cols-3">
          {currencies.map((c) => (
            <div key={c.code} className="space-y-1">
              <Label htmlFor={`x-${c.code}`}>{c.code}</Label>
              <Input
                id={`x-${c.code}`}
                inputMode="decimal"
                value={prices[c.code] ?? ''}
                onChange={(e) => setPrices((p) => ({ ...p, [c.code]: e.target.value }))}
              />
              <FieldError error={errors[`prices.${c.code}`]} />
            </div>
          ))}
        </div>
      )}
      <ToggleField
        id="extra-active"
        label="Visible en la landing"
        checked={values.is_active}
        onChange={(v) => set('is_active', v)}
      />
    </EditorShell>
  );
}

// ---------------------------------------------------------------------------
// Moneda
// ---------------------------------------------------------------------------

export function CurrencyEditor({ currency, onClose }: { currency: CurrencyRow | null; onClose: () => void }) {
  const save = useSaveRow('platform_currencies');
  const [values, setValues] = useState({
    code: currency?.code ?? '',
    locale: currency?.locale ?? 'es-ES',
    countries: (currency?.countries ?? []).join(', '),
    tax_note: currency?.tax_note ?? '',
    is_active: currency?.is_active ?? true,
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof typeof values>(k: K, v: (typeof values)[K]) => setValues((s) => ({ ...s, [k]: v }));

  function submit() {
    const parsed = currencyFormSchema.safeParse({
      ...values,
      is_default: currency?.is_default ?? false,
      countries: values.countries
        .split(/[\s,;]+/)
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean),
    });
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    const { code, locale, countries, tax_note, is_active } = parsed.data;
    save.mutate(
      {
        match: currency ? { code: currency.code } : undefined,
        values: { code, locale, countries, tax_note, is_active },
      },
      {
        onSuccess: () => {
          toast.success(`Moneda ${parsed.data.code} guardada`);
          onClose();
        },
        onError: (e) => toast.error(messageOf(e)),
      },
    );
  }

  return (
    <EditorShell
      title={currency ? `Editar ${currency.code}` : 'Nueva moneda'}
      description="La landing elige la moneda por el país de la visita; si no está en ninguna lista, usa la de por defecto."
      pending={save.isPending}
      onClose={onClose}
      onSave={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="cur-code"
          label="Código ISO 4217"
          value={values.code}
          onChange={(v) => set('code', v.toUpperCase())}
          error={errors.code}
          disabled={!!currency}
        />
        <TextField
          id="cur-locale"
          label="Formato (locale)"
          value={values.locale}
          onChange={(v) => set('locale', v)}
          error={errors.locale}
          hint="es-CO, es-ES, es-MX…"
        />
      </div>
      <TextField
        id="cur-countries"
        label="Países que la ven"
        value={values.countries}
        onChange={(v) => set('countries', v)}
        error={errors['countries.0'] ?? errors.countries}
        hint="Códigos ISO de 2 letras separados por comas (p. ej. CO, PA)."
      />
      <TextField
        id="cur-tax"
        label="Nota de impuestos"
        value={values.tax_note}
        onChange={(v) => set('tax_note', v)}
        error={errors.tax_note}
        hint="Se muestra bajo los planes, p. ej. «Precios sin IVA (19 %)»."
      />
      <ToggleField id="cur-active" label="Activa" checked={values.is_active} onChange={(v) => set('is_active', v)} />
    </EditorShell>
  );
}

import { useState, type ReactNode } from 'react';
import { ExternalLinkIcon, PencilIcon, PlusIcon, StarIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import type { Json } from '@shared/database.types';
import { formatPlanPrice } from '@shared/plans';
import { Badge } from '@client/components/ui/badge';
import { Button } from '@client/components/ui/button';
import { Input } from '@client/components/ui/input';
import { Switch } from '@client/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@client/components/ui/tabs';
import { ConfirmDialog } from '@client/components/common/ConfirmDialog';
import { PageHeader } from '@client/components/common/PageHeader';
import { SortableList } from '@client/components/common/SortableList';
import { messageOf } from '@client/lib/errors';
import {
  useCatalog,
  useDeleteRow,
  useReorder,
  useSaveRow,
  useSetDefaultCurrency,
  type Catalog,
  type CurrencyRow,
  type ExtraRow,
  type FeatureRow,
  type PlanRow,
} from './api';
import { CurrencyEditor, ExtraEditor, PlanEditor } from './editors';
import { LegalTab } from './LegalTab';

/** Un plan o extra que ya pidió alguien no se borra (FK o trigger): se explica qué hacer. */
function deleteError(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  return code === '23503' ? 'Ya aparece en solicitudes: desactívalo en lugar de borrarlo.' : messageOf(error);
}

const priceSummary = (prices: Json, currencies: CurrencyRow[]) => {
  const p = (prices ?? {}) as Record<string, { monthly?: number } | undefined>;
  return currencies
    .filter((c) => typeof p[c.code]?.monthly === 'number')
    .map((c) => `${formatPlanPrice(p[c.code]!.monthly!, c)}/mes`)
    .join(' · ');
};

// ---------------------------------------------------------------------------
// Planes
// ---------------------------------------------------------------------------

function PlansTab({ catalog }: { catalog: Catalog }) {
  const reorder = useReorder('platform_plans');
  const save = useSaveRow('platform_plans');
  const remove = useDeleteRow('platform_plans');
  const [editing, setEditing] = useState<PlanRow | 'new' | null>(null);
  const [deleting, setDeleting] = useState<PlanRow | null>(null);

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing('new')}>
          <PlusIcon aria-hidden /> Nuevo plan
        </Button>
      </div>
      <SortableList
        items={catalog.plans}
        label={(p) => p.name}
        onReorder={(ids) => reorder.mutate(ids, { onError: (e) => toast.error(messageOf(e)) })}
        renderItem={(plan, handle) => (
          <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
            {handle}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {plan.name}
                <span className="text-xs font-normal text-muted-foreground">{plan.code}</span>
                {plan.is_featured && (
                  <Badge variant="secondary">
                    <StarIcon aria-hidden /> Destacado
                  </Badge>
                )}
                <Badge variant="outline">Sitio {plan.site_plan === 'pro' ? 'Pro' : 'Básica'}</Badge>
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {priceSummary(plan.prices, catalog.currencies) || 'Sin precios'}
              </p>
            </div>
            <Switch
              checked={plan.is_active}
              aria-label={`${plan.name} visible en la landing`}
              onCheckedChange={(v) =>
                save.mutate(
                  { match: { id: plan.id }, values: { code: plan.code, name: plan.name, is_active: v } },
                  { onError: (e) => toast.error(messageOf(e)) },
                )
              }
            />
            <Button variant="ghost" size="icon" aria-label={`Editar ${plan.name}`} onClick={() => setEditing(plan)}>
              <PencilIcon />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Borrar ${plan.name}`} onClick={() => setDeleting(plan)}>
              <Trash2Icon />
            </Button>
          </div>
        )}
      />
      {catalog.plans.length === 0 && <p className="text-sm text-muted-foreground">Aún no hay planes.</p>}
      {editing && (
        <PlanEditor
          plan={editing === 'new' ? null : editing}
          currencies={catalog.currencies}
          nextOrder={catalog.plans.length + 1}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`¿Borrar el plan ${deleting?.name ?? ''}?`}
        description="Si ya aparece en solicitudes no se puede borrar: desactívalo para ocultarlo de la landing."
        confirmLabel="Borrar"
        destructive
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await remove.mutateAsync({ id: deleting.id });
          } catch (error) {
            throw new Error(deleteError(error));
          }
          toast.success('Plan borrado');
        }}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Comparativa: matriz rasgo × plan, con edición en línea
// ---------------------------------------------------------------------------

function FeatureRowEditor({ feature, plans, handle }: { feature: FeatureRow; plans: PlanRow[]; handle: ReactNode }) {
  const save = useSaveRow('platform_plan_features');
  const remove = useDeleteRow('platform_plan_features');
  const stored = (feature.values ?? {}) as Record<string, string>;
  const [label, setLabel] = useState(feature.label);
  const [values, setValues] = useState<Record<string, string>>(stored);
  const dirty = label !== feature.label || plans.some((p) => (values[p.code] ?? '') !== (stored[p.code] ?? ''));

  return (
    <div className="flex items-center gap-2 rounded-lg border bg-card p-2">
      {handle}
      <Input aria-label="Rasgo" className="min-w-48 flex-1" value={label} onChange={(e) => setLabel(e.target.value)} />
      {plans.map((p) => (
        <Input
          key={p.code}
          aria-label={`${label} en ${p.name}`}
          className="w-36"
          placeholder="✓ / — / texto"
          value={values[p.code] ?? ''}
          onChange={(e) => setValues((v) => ({ ...v, [p.code]: e.target.value }))}
        />
      ))}
      <Switch
        checked={feature.is_active}
        aria-label={`${feature.label} visible`}
        onCheckedChange={(v) =>
          save.mutate({ match: { id: feature.id }, values: { label: feature.label, is_active: v } })
        }
      />
      <Button
        size="sm"
        disabled={!dirty || !label.trim() || save.isPending}
        onClick={() =>
          save.mutate(
            {
              match: { id: feature.id },
              values: {
                label: label.trim(),
                values: Object.fromEntries(
                  Object.entries(values)
                    .map(([k, v]) => [k, v.trim()])
                    .filter(([, v]) => v),
                ),
              },
            },
            { onSuccess: () => toast.success('Rasgo guardado'), onError: (e) => toast.error(messageOf(e)) },
          )
        }
      >
        Guardar
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Borrar ${feature.label}`}
        onClick={() => remove.mutate({ id: feature.id }, { onError: (e) => toast.error(messageOf(e)) })}
      >
        <Trash2Icon />
      </Button>
    </div>
  );
}

function FeaturesTab({ catalog }: { catalog: Catalog }) {
  const reorder = useReorder('platform_plan_features');
  const save = useSaveRow('platform_plan_features');
  const plans = catalog.plans.filter((p) => p.is_active);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Escribe ✓ para «incluido», — para «no incluido» o un texto (p. ej. «Hasta 5»). Solo se ven los planes
          visibles.
        </p>
        <Button
          onClick={() =>
            save.mutate(
              { values: { label: 'Nuevo rasgo', sort_order: catalog.features.length + 1 } },
              { onError: (e) => toast.error(messageOf(e)) },
            )
          }
        >
          <PlusIcon aria-hidden /> Agregar rasgo
        </Button>
      </div>
      <div className="overflow-x-auto">
        {/* Mismas columnas que las filas: asa (size-8), rasgo, un campo por plan y acciones. */}
        <div aria-hidden className="mb-2 flex gap-2 px-2 text-xs font-medium text-muted-foreground">
          <span className="w-8 shrink-0" />
          <span className="min-w-48 flex-1">Rasgo</span>
          {plans.map((p) => (
            <span key={p.code} className="w-36">
              {p.name}
            </span>
          ))}
          <span className="w-[8.75rem] shrink-0" />
        </div>
        <SortableList
          items={catalog.features}
          label={(f) => f.label}
          onReorder={(ids) => reorder.mutate(ids, { onError: (e) => toast.error(messageOf(e)) })}
          renderItem={(f, handle) => (
            // Se monta de nuevo cuando cambia en la BD (tras guardar): el estado local parte de lo guardado.
            <FeatureRowEditor key={f.updated_at} feature={f} plans={plans} handle={handle} />
          )}
        />
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Extras
// ---------------------------------------------------------------------------

const MODE_LABEL = { fixed: 'Precio cerrado', from: 'Desde', quote: 'Presupuesto' } as const;

function ExtrasTab({ catalog }: { catalog: Catalog }) {
  const reorder = useReorder('platform_extras');
  const save = useSaveRow('platform_extras');
  const remove = useDeleteRow('platform_extras');
  const [editing, setEditing] = useState<ExtraRow | 'new' | null>(null);
  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing('new')}>
          <PlusIcon aria-hidden /> Nuevo servicio opcional
        </Button>
      </div>
      <SortableList
        items={catalog.extras}
        label={(e) => e.name}
        onReorder={(ids) => reorder.mutate(ids, { onError: (e) => toast.error(messageOf(e)) })}
        renderItem={(extra, handle) => {
          const prices = (extra.prices ?? {}) as Record<string, number>;
          return (
            <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
              {handle}
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {extra.name} <span className="text-xs font-normal text-muted-foreground">{extra.code}</span>
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {MODE_LABEL[extra.price_mode as keyof typeof MODE_LABEL]}
                  {extra.price_mode !== 'quote' &&
                    catalog.currencies
                      .filter((c) => typeof prices[c.code] === 'number')
                      .map((c) => ` · ${formatPlanPrice(prices[c.code]!, c)}`)
                      .join('')}
                </p>
              </div>
              <Switch
                checked={extra.is_active}
                aria-label={`${extra.name} visible en la landing`}
                onCheckedChange={(v) =>
                  save.mutate({ match: { id: extra.id }, values: { code: extra.code, name: extra.name, is_active: v } })
                }
              />
              <Button variant="ghost" size="icon" aria-label={`Editar ${extra.name}`} onClick={() => setEditing(extra)}>
                <PencilIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Borrar ${extra.name}`}
                onClick={() => remove.mutate({ id: extra.id }, { onError: (e) => toast.error(deleteError(e)) })}
              >
                <Trash2Icon />
              </Button>
            </div>
          );
        }}
      />
      {editing && (
        <ExtraEditor
          extra={editing === 'new' ? null : editing}
          currencies={catalog.currencies}
          nextOrder={catalog.extras.length + 1}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Monedas
// ---------------------------------------------------------------------------

function CurrenciesTab({ catalog }: { catalog: Catalog }) {
  const setDefault = useSetDefaultCurrency();
  const remove = useDeleteRow('platform_currencies');
  const [editing, setEditing] = useState<CurrencyRow | 'new' | null>(null);
  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setEditing('new')}>
          <PlusIcon aria-hidden /> Nueva moneda
        </Button>
      </div>
      <ul className="space-y-2">
        {catalog.currencies.map((c) => (
          <li key={c.code} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-medium">
                {c.code} <span className="text-xs font-normal text-muted-foreground">{c.locale}</span>
                {c.is_default && <Badge>Por defecto</Badge>}
                {!c.is_active && <Badge variant="outline">Inactiva</Badge>}
              </p>
              <p className="text-sm text-muted-foreground">
                {c.countries.length ? `Países: ${c.countries.join(', ')}` : 'Sin países asignados'}
                {c.tax_note ? ` · ${c.tax_note}` : ''}
              </p>
            </div>
            {!c.is_default && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDefault.mutate(c.code, { onError: (e) => toast.error(messageOf(e)) })}
              >
                Usar por defecto
              </Button>
            )}
            <Button variant="ghost" size="icon" aria-label={`Editar ${c.code}`} onClick={() => setEditing(c)}>
              <PencilIcon />
            </Button>
            {!c.is_default && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Borrar ${c.code}`}
                onClick={() => remove.mutate({ code: c.code }, { onError: (e) => toast.error(messageOf(e)) })}
              >
                <Trash2Icon />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {editing && <CurrencyEditor currency={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

/** `/console/planes`: catálogo comercial de la landing (fase 15, D33). */
export function Component() {
  const catalog = useCatalog();
  return (
    <>
      <PageHeader
        title="Planes de la landing"
        description="Planes, precios por moneda, comparativa y servicios opcionales. Los cambios se publican al guardar."
        actions={
          <Button variant="outline" asChild>
            <a href="/" target="_blank" rel="noopener">
              <ExternalLinkIcon aria-hidden /> Ver la landing
            </a>
          </Button>
        }
      />
      {catalog.isPending ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : catalog.isError ? (
        <p className="text-sm text-destructive">{messageOf(catalog.error)}</p>
      ) : (
        <Tabs defaultValue="plans">
          <TabsList>
            <TabsTrigger value="plans">Planes</TabsTrigger>
            <TabsTrigger value="features">Comparativa</TabsTrigger>
            <TabsTrigger value="extras">Servicios opcionales</TabsTrigger>
            <TabsTrigger value="currencies">Monedas</TabsTrigger>
            <TabsTrigger value="legal">Datos legales</TabsTrigger>
          </TabsList>
          <TabsContent value="plans" className="mt-4">
            <PlansTab catalog={catalog.data} />
          </TabsContent>
          <TabsContent value="features" className="mt-4">
            <FeaturesTab catalog={catalog.data} />
          </TabsContent>
          <TabsContent value="extras" className="mt-4">
            <ExtrasTab catalog={catalog.data} />
          </TabsContent>
          <TabsContent value="currencies" className="mt-4">
            <CurrenciesTab catalog={catalog.data} />
          </TabsContent>
          <TabsContent value="legal" className="mt-4">
            <LegalTab />
          </TabsContent>
        </Tabs>
      )}
    </>
  );
}

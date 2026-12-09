/**
 * Catálogo comercial de la landing (fase 15, D33): la consola lo edita directo con supabase-js
 * (RLS: solo el superadmin) y después purga la caché de la landing en el Worker.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Tables, TablesInsert, TablesUpdate } from '@shared/database.types';
import { apiFetch } from '@client/lib/api';
import { supabase } from '@client/lib/supabase';

export type PlanRow = Tables<'platform_plans'>;
export type FeatureRow = Tables<'platform_plan_features'>;
export type ExtraRow = Tables<'platform_extras'>;
export type CurrencyRow = Tables<'platform_currencies'>;

export type CatalogTable = 'platform_plans' | 'platform_plan_features' | 'platform_extras' | 'platform_currencies';

const KEY = ['console', 'catalog'];

export interface Catalog {
  plans: PlanRow[];
  features: FeatureRow[];
  extras: ExtraRow[];
  currencies: CurrencyRow[];
}

export function useCatalog() {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<Catalog> => {
      const [plans, features, extras, currencies] = await Promise.all([
        supabase.from('platform_plans').select('*').order('sort_order').order('name'),
        supabase.from('platform_plan_features').select('*').order('sort_order').order('label'),
        supabase.from('platform_extras').select('*').order('sort_order').order('name'),
        supabase.from('platform_currencies').select('*').order('sort_order').order('code'),
      ]);
      for (const r of [plans, features, extras, currencies]) if (r.error) throw r.error;
      return {
        plans: plans.data ?? [],
        features: features.data ?? [],
        extras: extras.data ?? [],
        currencies: currencies.data ?? [],
      };
    },
  });
}

/** Invalida la caché de la landing (el Worker cambia la versión del catálogo). */
const purgeLanding = () => apiFetch('/api/superadmin/plans/purge', { method: 'POST' });

function useCatalogMutation<V>(fn: (v: V) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (v: V) => {
      await fn(v);
      await purgeLanding();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

type Row<T extends CatalogTable> = TablesInsert<T>;

/** Crea o actualiza una fila (con `id`/`code` = actualizar). */
export function useSaveRow<T extends CatalogTable>(table: T) {
  return useCatalogMutation(async ({ match, values }: { match?: Record<string, string>; values: Row<T> }) => {
    const query = supabase.from(table as CatalogTable);
    const { error } = match ? await query.update(values as never).match(match) : await query.insert(values as never);
    if (error) throw error;
  });
}

export function useDeleteRow(table: CatalogTable) {
  return useCatalogMutation(async (match: Record<string, string>) => {
    const { error } = await supabase.from(table).delete().match(match);
    if (error) throw error;
  });
}

/** Guarda el orden (sort_order = posición) de una lista arrastrada. */
export function useReorder(table: 'platform_plans' | 'platform_plan_features' | 'platform_extras') {
  return useCatalogMutation(async (ids: string[]) => {
    const results = await Promise.all(
      ids.map((id, i) =>
        supabase
          .from(table)
          .update({ sort_order: i + 1 })
          .eq('id', id),
      ),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  });
}

/** Cambia la moneda por defecto en dos pasos (el índice único admite una sola). */
export function useSetDefaultCurrency() {
  return useCatalogMutation(async (code: string) => {
    const off = await supabase.from('platform_currencies').update({ is_default: false }).neq('code', code);
    if (off.error) throw off.error;
    const on = await supabase
      .from('platform_currencies')
      .update({ is_default: true, is_active: true })
      .eq('code', code);
    if (on.error) throw on.error;
  });
}

// ---------------------------------------------------------------------------
// Titular de la plataforma (D36): una sola fila, la lee la landing con el catálogo.
// ---------------------------------------------------------------------------

export type LegalRow = Tables<'platform_legal'>;
const LEGAL_KEY = ['console', 'legal'];

export function usePlatformLegal() {
  return useQuery({
    queryKey: LEGAL_KEY,
    queryFn: async (): Promise<LegalRow> => {
      const { data, error } = await supabase.from('platform_legal').select('*').single();
      if (error) throw error;
      return data;
    },
  });
}

export function useSavePlatformLegal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: Omit<TablesUpdate<'platform_legal'>, 'id' | 'updated_at'>) => {
      const { error } = await supabase.from('platform_legal').update(values).eq('id', true);
      if (error) throw error;
      await purgeLanding();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: LEGAL_KEY }),
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateCompanyInput, CreateCompanyResult, InviteResult } from '@shared/schemas';
import { parseSitePlan } from '@shared/site-builder/parse';
import type { SitePlan } from '@shared/site-builder/types';
import type { Tables } from '@shared/database.types';
import { apiFetch } from '@client/lib/api';
import { supabase } from '@client/lib/supabase';

export interface ConsoleCompany {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended';
  /** Plan del sitio público (fase 14). */
  plan: SitePlan;
  /** Sitio de muestra de la landing (fase 16, D34). */
  isShowcase: boolean;
  /** Demo del panel (fase 17, D35). */
  isPanelDemo: boolean;
  branchesCount: number;
  bookingsThisMonth: number;
  createdAt: string;
}

const KEY = ['console', 'companies'];

export function useConsoleCompanies() {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<ConsoleCompany[]> => {
      const { data, error } = await supabase.rpc('console_companies');
      if (error) throw error;
      return data.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        status: c.status,
        plan: parseSitePlan(c.site_plan),
        isShowcase: c.is_showcase,
        isPanelDemo: c.is_panel_demo,
        branchesCount: c.branches_count,
        bookingsThisMonth: c.bookings_this_month,
        createdAt: c.created_at,
      }));
    },
  });
}

export type SlugStatus = 'invalid' | 'reserved' | 'taken' | 'available';

export async function checkSlug(slug: string): Promise<SlugStatus> {
  const { data, error } = await supabase.rpc('check_slug', { p_slug: slug });
  if (error) throw error;
  return data as SlugStatus;
}

export function useCreateCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCompanyInput) =>
      apiFetch<CreateCompanyResult>('/api/superadmin/companies', { body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSetCompanyStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ConsoleCompany['status'] }) =>
      apiFetch(`/api/superadmin/companies/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSetCompanyPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, plan }: { id: string; plan: SitePlan }) =>
      apiFetch(`/api/superadmin/companies/${encodeURIComponent(id)}/plan`, { method: 'PATCH', body: { plan } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useResendOwnerInvite() {
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<InviteResult>(`/api/superadmin/companies/${encodeURIComponent(id)}/resend-owner-invite`, {
        method: 'POST',
      }),
  });
}

// ---------------------------------------------------------------------------
// Demos (fase 15, D33)
// ---------------------------------------------------------------------------

export interface ConsoleDemo {
  id: string;
  name: string;
  slug: string;
  expiresAt: string;
  ownerEmail: string | null;
  ownerJoined: boolean;
  contactName: string | null;
  phone: string | null;
  bookingsCount: number;
  createdAt: string;
}

const DEMOS_KEY = ['console', 'demos'];
const LEADS_KEY = ['console', 'leads'];

export function useConsoleDemos() {
  return useQuery({
    queryKey: DEMOS_KEY,
    queryFn: async (): Promise<ConsoleDemo[]> => {
      const { data, error } = await supabase.rpc('console_demos');
      if (error) throw error;
      return data.map((d) => ({
        id: d.id,
        name: d.name,
        slug: d.slug,
        expiresAt: d.demo_expires_at,
        ownerEmail: d.owner_email,
        ownerJoined: d.owner_joined,
        contactName: d.contact_name,
        phone: d.phone,
        bookingsCount: d.bookings_count,
        createdAt: d.created_at,
      }));
    },
  });
}

function useDemoMutation<V, R>(fn: (v: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: DEMOS_KEY }),
        queryClient.invalidateQueries({ queryKey: KEY }),
        queryClient.invalidateQueries({ queryKey: LEADS_KEY }),
      ]),
  });
}

export const useExtendDemo = () =>
  useDemoMutation(({ id, days }: { id: string; days: number }) =>
    apiFetch(`/api/superadmin/companies/${encodeURIComponent(id)}/demo`, { method: 'PATCH', body: { days } }),
  );

export const useFormalizeDemo = () =>
  useDemoMutation(({ id, plan, slug }: { id: string; plan: string; slug?: string }) =>
    apiFetch<{ slug: string; url: string; invite: InviteResult | null }>(
      `/api/superadmin/companies/${encodeURIComponent(id)}/formalize`,
      { body: { plan, ...(slug ? { slug } : {}) } },
    ),
  );

export const useDeleteDemo = () =>
  useDemoMutation((id: string) =>
    apiFetch(`/api/superadmin/companies/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  );

// ---------------------------------------------------------------------------
// Solicitudes de la landing (fase 15)
// ---------------------------------------------------------------------------

export type ConsoleLead = Tables<'platform_leads'>;

export function useConsoleLeads() {
  return useQuery({
    queryKey: LEADS_KEY,
    queryFn: async (): Promise<ConsoleLead[]> => {
      const { data, error } = await supabase
        .from('platform_leads')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...patch
    }: { id: string } & Partial<Pick<ConsoleLead, 'status' | 'notes' | 'converted_company_id'>>) => {
      const { error } = await supabase.from('platform_leads').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: LEADS_KEY }),
  });
}

/**
 * Formularios de la landing (fase 15): `fetch` al Worker, sin supabase-js. El Worker aplica
 * rate limit, Turnstile y la validación de la BD.
 */
import { useEffect, useState } from 'react';
import type { DemoCreated, DemoRequest, LeadRequest, PlatformSlugCheck } from '@shared/platform';
import { isValidSlug } from '@shared/tenant';
import { ApiRequestError } from '@client/lib/api-error';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { accept: 'application/json', 'content-type': 'application/json', ...init?.headers },
  });
  const payload: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (payload ?? {}) as { error?: string; message?: string };
    throw new ApiRequestError(
      res.status,
      err.error ?? 'http_error',
      err.message ?? 'Algo salió mal. Intenta de nuevo.',
    );
  }
  return payload as T;
}

export const createDemo = (body: DemoRequest) =>
  request<DemoCreated>('/api/platform/demos', { method: 'POST', body: JSON.stringify(body) });

export const createLead = (body: LeadRequest) =>
  request<{ id: string }>('/api/platform/leads', { method: 'POST', body: JSON.stringify(body) });

export const checkPlatformSlug = (slug: string) =>
  request<PlatformSlugCheck>(`/api/platform/slug?slug=${encodeURIComponent(slug)}`);

/**
 * Disponibilidad del slug con espera de 350 ms. `null` sin slug válido o si la consulta falla
 * (p. ej. 429): el formulario se envía igual y la BD vuelve a validar el slug.
 */
export function usePlatformSlug(slug: string): PlatformSlugCheck | 'checking' | null {
  const [result, setResult] = useState<{ slug: string; check: PlatformSlugCheck | null } | null>(null);
  const valid = isValidSlug(slug);

  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      checkPlatformSlug(slug)
        .then((check) => !cancelled && setResult({ slug, check }))
        .catch(() => !cancelled && setResult({ slug, check: null }));
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug, valid]);

  if (!slug || !valid) return null;
  return result?.slug === slug ? result.check : 'checking';
}

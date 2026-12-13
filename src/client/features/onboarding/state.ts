/**
 * Progreso de la bienvenida y de las guías del panel, por empresa y usuario, en `localStorage`
 * (cada empresa es su propio origen, D12). No va a la BD: la demo del panel comparte una cuenta
 * entre todos los visitantes (D35) y cada uno debe ver su bienvenida.
 */
export interface OnboardingState {
  /** Ya vio (o cerró) la bienvenida. */
  welcomed: boolean;
  /** Claves de las guías de pantalla ya vistas (ver `SCREEN_GUIDES`). */
  seen: string[];
  /** Apagó las guías automáticas; siguen disponibles desde el botón «Guía». */
  muted: boolean;
}

export const EMPTY_STATE: OnboardingState = { welcomed: false, seen: [], muted: false };

export const storageKey = (companyId: string, userId: string) => `servigo:onboarding:${companyId}:${userId}`;

export function parseState(raw: string | null): OnboardingState {
  if (!raw) return EMPTY_STATE;
  try {
    const v = JSON.parse(raw) as Partial<OnboardingState> | null;
    return {
      welcomed: v?.welcomed === true,
      seen: Array.isArray(v?.seen) ? v.seen.filter((s): s is string => typeof s === 'string') : [],
      muted: v?.muted === true,
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function markSeen(state: OnboardingState, key: string): OnboardingState {
  return state.seen.includes(key) ? state : { ...state, seen: [...state.seen, key] };
}

/** Guía que se abre sola al entrar a la pantalla `key`, si corresponde. */
export function autoGuide(state: OnboardingState, key: string | null): string | null {
  if (key === null || !state.welcomed || state.muted || state.seen.includes(key)) return null;
  return key;
}

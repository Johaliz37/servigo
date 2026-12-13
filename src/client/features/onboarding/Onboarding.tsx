import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { CircleHelpIcon } from 'lucide-react';
import { Button } from '@client/components/ui/button';
import { useCompany } from '@client/app/tenant-context';
import { useSession } from '@client/features/auth/session';
import { guideKeyFor, SCREEN_GUIDES } from './guides';
import { autoGuide, markSeen, parseState, storageKey, type OnboardingState } from './state';
import { StepWizard } from './StepWizard';
import { WelcomeWizard } from './WelcomeWizard';

type Shown = { kind: 'welcome' } | { kind: 'guide'; key: string };

interface OnboardingContextValue {
  /** Clave de la guía de la pantalla actual, o `null` si no es una pantalla del menú. */
  screenKey: string | null;
  openGuide: () => void;
  openWelcome: () => void;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

function readState(key: string): OnboardingState {
  try {
    return parseState(localStorage.getItem(key));
  } catch {
    return parseState(null);
  }
}

/**
 * Las pruebas E2E (Playwright marca `navigator.webdriver`) no ven nada que se abra solo: un diálogo
 * modal taparía el panel en todas ellas. El botón «Guía» sigue funcionando.
 */
const automated = () => typeof navigator !== 'undefined' && navigator.webdriver === true;

/**
 * Bienvenida del panel (primera entrada) y guía de cada pantalla del menú (primera visita a la
 * pantalla). El progreso vive en `localStorage` por empresa y usuario (ver `state.ts`).
 */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const company = useCompany();
  const { session } = useSession();
  const key = storageKey(company.id, session?.user.id ?? 'anon');
  const [stored, setStored] = useState(() => ({ key, state: readState(key) }));
  // Otro usuario o empresa en la misma pestaña: se relee su progreso.
  const state = stored.key === key ? stored.state : readState(key);
  const [manual, setManual] = useState<Shown | null>(null);
  const screenKey = guideKeyFor(useLocation().pathname);

  const persist = useCallback(
    (next: OnboardingState) => {
      setStored({ key, state: next });
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // localStorage no disponible (modo privado estricto): el progreso dura la sesión.
      }
    },
    [key],
  );

  let shown: Shown | null = manual;
  if (!shown && !automated()) {
    if (!state.welcomed) shown = { kind: 'welcome' };
    else {
      const g = autoGuide(state, screenKey);
      if (g !== null) shown = { kind: 'guide', key: g };
    }
  }

  const close = (mute = false) => {
    let next = state;
    if (shown?.kind === 'welcome') next = { ...next, welcomed: true };
    if (shown?.kind === 'guide') next = markSeen(next, shown.key);
    if (mute) next = { ...next, muted: true };
    if (next !== state) persist(next);
    setManual(null);
  };

  const value = useMemo<OnboardingContextValue>(
    () => ({
      screenKey,
      openGuide: () => {
        if (screenKey !== null) setManual({ kind: 'guide', key: screenKey });
      },
      openWelcome: () => setManual({ kind: 'welcome' }),
    }),
    [screenKey],
  );

  const guide = shown?.kind === 'guide' ? SCREEN_GUIDES[shown.key] : undefined;

  return (
    <OnboardingContext.Provider value={value}>
      {children}
      {shown?.kind === 'welcome' && <WelcomeWizard key="welcome" onClose={() => close()} />}
      {guide && shown?.kind === 'guide' && (
        <StepWizard
          key={`guide:${shown.key}`}
          onClose={() => close()}
          eyebrow={`Guía · ${guide.screen}`}
          steps={guide.steps.map((s) => ({
            icon: s.icon,
            target: s.target,
            title: s.title,
            content: (
              <>
                <p>{s.body}</p>
                {s.points && (
                  <ul className="grid list-disc gap-1 pl-5 text-muted-foreground">
                    {s.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
              </>
            ),
          }))}
          extraAction={
            !state.muted && (
              <button
                type="button"
                onClick={() => close(true)}
                className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                No abrir las guías solas
              </button>
            )
          }
        />
      )}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding fuera de OnboardingProvider');
  return ctx;
}

/** Botón «Guía» de la barra superior: abre la guía de la pantalla actual. */
export function GuideButton() {
  const { screenKey, openGuide } = useOnboarding();
  if (screenKey === null) return null;
  return (
    <Button variant="ghost" size="sm" onClick={openGuide} aria-label="Guía de esta pantalla" data-tour="guide-button">
      <CircleHelpIcon aria-hidden />
      <span className="hidden sm:inline">Guía</span>
    </Button>
  );
}

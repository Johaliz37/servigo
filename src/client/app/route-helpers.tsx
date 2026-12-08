import type { RouteObject } from 'react-router';
import { FullPageSpinner } from '@client/components/common/Spinner';
import { RouteError } from '@client/components/common/RouteError';

export const HydrateFallback = () => <FullPageSpinner />;

/** Acceso (login y recuperación) del panel de la empresa o de la consola. */
export const authRoutes = (base: 'admin' | 'console'): RouteObject => ({
  path: base,
  lazy: () => import('@client/features/auth/AuthLayout'),
  ErrorBoundary: RouteError,
  HydrateFallback,
  children: [
    { path: 'login', lazy: () => import('@client/features/auth/LoginPage') },
    { path: 'recuperar', lazy: () => import('@client/features/auth/ForgotPasswordPage') },
    { path: 'nueva-contrasena', lazy: () => import('@client/features/auth/NewPasswordPage') },
    ...(base === 'admin'
      ? [{ path: 'aceptar-invitacion', lazy: () => import('@client/features/auth/AcceptInvitationPage') }]
      : []),
  ],
});

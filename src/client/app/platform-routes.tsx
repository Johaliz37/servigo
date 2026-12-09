import { Navigate, type RouteObject } from 'react-router';
import { NotFoundPage, RouteError } from '@client/components/common/RouteError';
import { authRoutes, HydrateFallback } from './route-helpers';

/**
 * Rutas de la plataforma: landing y consola. Módulo aparte que `createRouter` descarga solo en
 * el host de la plataforma, así el sitio de cada empresa no carga sus imports ni la lista de
 * dependencias de cada página (presupuesto de JS, fase 09 §4 / fase 15).
 */
export const platformRoutes: RouteObject[] = [
  {
    path: '/',
    lazy: () => import('@client/features/platform/LandingPage'),
    ErrorBoundary: RouteError,
    HydrateFallback,
  },
  {
    path: 'privacidad',
    lazy: () => import('@client/features/platform/PrivacyPage'),
    ErrorBoundary: RouteError,
    HydrateFallback,
  },
  {
    path: 'aviso-legal',
    lazy: () => import('@client/features/platform/LegalNoticePage'),
    ErrorBoundary: RouteError,
    HydrateFallback,
  },
  authRoutes('console'),
  {
    path: 'console',
    lazy: () => import('@client/features/console/ConsoleLayout'),
    ErrorBoundary: RouteError,
    HydrateFallback,
    children: [
      { index: true, element: <Navigate to="companies" replace /> },
      { path: 'companies', lazy: () => import('@client/features/console/CompaniesPage'), ErrorBoundary: RouteError },
      { path: 'demos', lazy: () => import('@client/features/console/DemosPage'), ErrorBoundary: RouteError },
      { path: 'solicitudes', lazy: () => import('@client/features/console/LeadsPage'), ErrorBoundary: RouteError },
      { path: 'planes', lazy: () => import('@client/features/console/plans/PlansPage'), ErrorBoundary: RouteError },
      { path: '*', Component: NotFoundPage },
    ],
  },
  { path: '*', Component: NotFoundPage },
];

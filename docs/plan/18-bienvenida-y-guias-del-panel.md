# Fase 18 — Bienvenida y guías del panel

## Objetivo

Que quien entra por primera vez al panel de su empresa sepa qué gana con él y por dónde empezar, y que cada pantalla del menú se explique sola la primera vez que la abre.

## Prerrequisitos

- Las pantallas del menú (`src/client/features/admin/nav.ts`) de las fases 05 a 14.
- Decisión D38 en `00`.

## Decisiones

- **Bienvenida** (`WelcomeWizard.tsx`), con la marca de Servigo («una solución de Roquintech»), en 4 pasos:
  1. Saludo a la empresa de parte de los equipos de Servigo y Roquintech (y aviso de datos de ejemplo en la demo del panel).
  2. Bondades del panel.
  3. Lo que se puede hacer, por grupo del menú, solo con las pantallas que permite el rol.
  4. Primeros pasos recomendados, con enlaces (filtrados por permiso).
- **Guía por pantalla** (`guides.ts`): de 3 a 6 pasos por cada ruta de `ADMIN_NAV`, el último señala el botón «Guía». Solo las pantallas del menú, no sus subrutas (`/admin/reservas/nueva`, editores…).
- **Recorrido con foco** (`StepWizard.tsx`, geometría en `spotlight.ts`): cada paso nombra su zona por `data-tour` (uno o varios elementos; se ilumina el rectángulo que los abarca). Se oscurece el resto con la sombra de un «hueco» que se desliza de zona en zona, la zona se trae a la vista (respetando la barra superior fija) y la tarjeta va debajo, encima o al lado, lo primero que quepa. Si la zona no está en pantalla (lista vacía, móvil sin menú lateral), la tarjeta sale centrada con todo oscuro. Sigue siendo un diálogo modal de Radix: foco atrapado, Esc y clic fuera cierran. La bienvenida ilumina el menú lateral en «Lo que puedes hacer aquí».
- **Cuándo se abren:** la bienvenida en la primera entrada; al cerrarla, la guía de la pantalla actual; cada guía, la primera vez que se visita su pantalla. «No abrir las guías solas» las apaga; el botón «Guía» de la barra superior y «Ver bienvenida» (menú de usuario) las reabren siempre.
- **Progreso** en `localStorage` (`servigo:onboarding:{company}:{user}`), ver D38.

## Tareas

- [x] Contenido de la bienvenida y de las 15 guías.
- [x] `StepWizard`: diálogo paso a paso con progreso, Anterior / Siguiente y Terminar.
- [x] Recorrido con foco: zonas `data-tour` en las 15 pantallas, hueco animado y tarjeta junto a la zona.
- [x] `OnboardingProvider` en `AdminLayout`, botón «Guía» y «Ver bienvenida».
- [x] Pruebas: `onboarding.test.ts` (una guía por pantalla, rutas, estado) y `e2e/onboarding.spec.ts`.

## Criterios de aceptación

- Un usuario nuevo ve la bienvenida al entrar a `/admin`, y no la vuelve a ver al recargar.
- Cada pantalla del menú abre su guía la primera vez y la reabre con «Guía».
- Cada paso ilumina su zona y oscurece el resto (en Reservas: bandeja → pestañas y filtros → acciones).
- El personal (staff) solo ve en la bienvenida las pantallas que puede usar.
- Las E2E existentes no ven ningún diálogo.

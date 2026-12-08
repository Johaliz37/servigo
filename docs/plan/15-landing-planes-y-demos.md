# Fase 15 — Landing comercial: planes, demos y solicitudes

## Objetivo

Que la landing de Servigo (`servigo.roquintech.com`) venda el producto:

- **Planes y precios.** Básico, Pro y Multisede, con la diferencia entre ellos a la vista, más los servicios opcionales: puesta en marcha, diseño a medida y carga o migración de datos. La moneda se elige sola según el país de la visita, que se sabe por la IP gracias a Cloudflare: COP en Colombia y EUR en el resto.
- **Demo gratis.** Se crea al instante, dura 7 días, usa el plan Pro y su subdominio es `{slug}-demo`. Admite como máximo 3 reservas por día de cita y solo se reservan días dentro de su vigencia.
- **«Quiero mi empresa con Servigo».** Formulario con los datos necesarios para validar la solicitud desde la consola.

En la consola, el superadmin:

- ve los demos y decide qué hacer con cada uno: **formalizarlo** (conserva los datos y quita el `-demo`), **eliminarlo** o **darle más días**;
- revisa las solicitudes;
- **configura el catálogo comercial**: planes, precios por moneda, comparativa, extras y monedas. Nada de eso está fijo en el código.

Origen: `docs/landing/contexto`. Los precios iniciales son los de la propuesta de planes aprobada. La justificación de precios no está en el repo (D17), pero las cifras sí, porque la landing es pública.

## Prerrequisitos

Fases 03 (consola, alta de empresas e invitaciones), 10 (reserva), 13 (CSP, Turnstile y rate limit) y 14 (`site_plan`). Decisión D33 en `00`.

## Decisiones

- **Un demo es una empresa normal** con `companies.demo_expires_at` no nulo. Lo crea el Worker (Turnstile, rate limit y Zod) con la RPC `create_demo` y la secret key. El owner recibe la invitación por correo, como en el alta de la consola.
- **El vencimiento se evalúa al leer, sin cron.**
  - El Worker trata un demo vencido como no disponible y muestra la página «Demo vencido». El panel `/admin` sigue abierto para que el dueño vea su trabajo y pida formalizarlo.
  - `public_company()` excluye los demos vencidos.
  - El trigger `bookings_demo_limits` rechaza las reservas.
- **Tope del demo** en la BD (trigger `before insert or update of starts_at` sobre `bookings`, error `SV007`):
  - la cita debe empezar antes de `demo_expires_at`;
  - como máximo 3 reservas no canceladas por día de cita, en la zona de la sede.
  - Vale para la web, el panel y reprogramar. El motor de cupos oculta los días llenos y los posteriores al vencimiento (`applyDemoLimits`).
- **Formalizar** cambia el slug de `x-demo` a `x` (el demo exige al crearse que `x` esté libre), quita el vencimiento y fija `site_plan` según el plan comercial elegido. Los datos se conservan.
- **Eliminar** solo se permite en demos: borra la empresa (cascade), sus archivos de Storage y la cuenta del owner si no pertenece a otra empresa.
- **Catálogo comercial en la BD** (`platform_currencies`, `platform_plans`, `platform_plan_features` y `platform_extras`), editable solo por el superadmin.
  - El Worker lo lee con `get_public_plans` (secret key), lo guarda 60 s en la Cache API con una versión, y lo incrusta en el HTML de la landing (`window.__PLATFORM__`) junto con el país (`request.cf.country`).
  - Guardar en la consola cambia esa versión.
  - Los datos de producción se cargan con `scripts/sql/platform-plans.sql`, que es idempotente. La migración no trae precios.
- **Anti-abuso:**
  - Turnstile en los dos formularios;
  - `PLATFORM_FORM_LIMITER` (3 por minuto e IP);
  - un demo vigente por correo;
  - 20 demos al día en total, para proteger los 100 correos diarios de Resend.
- **Fuera de alcance:** cobro y facturación (00 §9), avisos por correo al superadmin (la consola muestra el contador de solicitudes nuevas) y borrado automático de demos vencidos.

## Modelo

- `companies.demo_expires_at timestamptz` (nulo = empresa real), protegido por `companies_guard_platform_fields`.
- `platform_currencies`: `code` (PK), `locale`, `countries text[]`, `is_default` (uno solo), `tax_note`, `is_active`, `sort_order`.
- `platform_plans`: `code` (único), `name`, `tagline`, `site_plan` (`basic`/`pro`), `is_featured`, `is_active`, `sort_order`, `cta_label`, `prices jsonb` (`{EUR: {monthly, annual, extra_branch}}`, validado por trigger).
- `platform_plan_features`: `label`, `values jsonb {plan_code: texto}`, `is_active`, `sort_order`.
- `platform_extras`: `code` (único), `name`, `description`, `price_mode` (`fixed`/`from`/`quote`), `prices jsonb {EUR: n}`, `note`, `is_active`, `sort_order`.
- `platform_leads`: `kind` (`demo`/`signup`), `status` (`new`/`contacted`/`converted`/`discarded`), datos del negocio y del contacto, `plan_code`, `billing`, `extras`, `currency`, `branches_count`, `message`, `demo_slug`, `privacy_consent_at`, `company_id` y `notes`.
- RPC:
  - `get_public_plans`, `create_demo`, `create_lead`, `platform_slug_status` y `demo_full_days`;
  - `console_demos`, `console_leads`, `extend_demo`, `formalize_demo` y `delete_demo`.

## Tareas

### Etapa 0 — Documentación
- [x] Este archivo, la fila en `README.md` y D33 en `00`.

### Etapa 1 — Base de datos
- [x] Migración `platform_leads_and_demos`: columna `demo_expires_at`, catálogo comercial, leads, trigger de límites del demo y las RPC.
- [x] `get_company_by_slug` devuelve `demo_expires_at`, y `public_company` excluye los demos vencidos.
- [x] `scripts/sql/platform-plans.sql` (idempotente) y la misma carga en `supabase/seed.sql`.
- [x] pgTAP `fase15_demos_leads.test.sql`; permisos en las pruebas de privilegios.

### Etapa 2 — Núcleo compartido
- [x] `src/shared/plans.ts`: tipos, parser tolerante, moneda por país y formato de precio.
- [x] `src/shared/demo.ts`: slug del demo y `applyDemoLimits`.
- [x] Esquemas Zod: solicitud de demo, solicitud de empresa y catálogo de la consola.

### Etapa 3 — Worker
- [x] `window.__PLATFORM__` con país y catálogo, con caché y purga.
- [x] `/api/platform/*`: slug, demos y solicitudes (rate limit y Turnstile); guardas compartidas en `guards.ts`.
- [x] Demo vencido en `tenantMiddleware`; `SV007` en la reserva; límites del demo en `/api/public/slots`.
- [x] Superadmin: ampliar, formalizar y eliminar demos, estado de los leads y purga del catálogo.

### Etapa 4 — Landing
- [x] Planes (mensual/anual), comparativa, extras y FAQ.
- [x] Diálogos de demo y de solicitud (chunk diferido) y privacidad de la plataforma.

### Etapa 5 — Consola y panel
- [x] Demos, Solicitudes y Planes (CRUD del catálogo).
- [x] Aviso del demo en `/admin` y límites del demo en la reserva manual.

### Etapa 6 — Pruebas y cierre
- [x] Vitest (shared y Worker) y E2E `fase15.spec.ts`.
- [ ] Ejecutar `scripts/sql/platform-plans.sql` en producción tras el despliegue (runbook §6).

## Criterios de aceptación

- La landing muestra los planes con precios en EUR, y en COP si la visita viene de Colombia (en local, `?pais=CO`). El interruptor anual cambia las cifras, y la comparativa y los extras salen de la BD.
- Cambiar un precio o un extra en `/console/planes` se ve en la landing tras recargar.
- Un visitante crea `prueba-demo` y recibe el correo. El sitio es Pro y tiene un servicio de ejemplo; solo ofrece días hasta el vencimiento, y la 4.ª reserva de un mismo día se rechaza.
- El demo vencido muestra «Demo vencido». Ampliarlo lo reactiva, formalizarlo lo deja en `prueba` con sus datos y eliminarlo lo borra.
- Una solicitud «Quiero mi empresa» aparece en la consola y se puede convertir en empresa.
- `pnpm lint && pnpm typecheck && pnpm test`, `pnpm db:test` y E2E en verde.

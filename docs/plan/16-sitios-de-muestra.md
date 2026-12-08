# Fase 16 — Sitios de muestra en la landing

## Objetivo

Que quien visita la landing de Servigo vea, antes de crear su demo, cómo queda un sitio real en tres nichos de negocio:

- un **hotel** en Europa: Hotel Mirador del Turia, en Valencia (EUR);
- un **lavadero de coches** en Europa: Brillo Car Wash, en Sevilla (EUR);
- una **pastelería** en Colombia: Dulce Arte Pastelería, en Medellín (COP).

Los tres usan el plan Pro, tienen catálogo, horarios y reservas simuladas, y se pueden navegar y reservar como cliente. Las reservas son de prueba.

Origen: `docs/demos/contexto`.

## Prerrequisitos

Fases 14 (constructor y `site_plan`) y 15 (landing, `get_public_plans` y límites del demo). Decisión D34 en `00`.

## Decisiones

- **Una muestra es una empresa normal**, no un demo:
  - `demo_expires_at` es nulo y `site_plan` es `pro`;
  - tiene una fila en `platform_showcases`, la tabla de la plataforma que solo edita el superadmin;
  - nunca vence y no aparece en la pestaña Demos de la consola.
- **La reserva es real, con tope diario.** El trigger `bookings_demo_limits` también aplica `platform_showcases.daily_booking_limit` (8 en las semillas) por día de cita, en la zona de la sede. Usa el mismo error `SV007`, con su propio mensaje. `demo_limits` devuelve `expires_at: null` y el motor de cupos oculta los días llenos (`applyDemoLimits`).
- **Aviso y SEO:**
  - `get_company_by_slug` devuelve `is_showcase`;
  - el sitio muestra una franja fija «Sitio de ejemplo… Crea el tuyo», fuera del marco del constructor para no tocar el esqueleto del Worker (D27);
  - todas sus páginas llevan `noindex`, porque son negocios ficticios.
- **Landing:** `get_public_plans` añade `showcases`, así que va en la misma caché y versión que el catálogo comercial. La sección «Mira Servigo en acción» (`#ejemplos`) muestra una tarjeta por muestra y no aparece si la lista está vacía.
- **Datos fuera de la migración.**
  - Cada muestra tiene 4 scripts SQL idempotentes en `scripts/showcase/sql/<nicho>/`:
    1. empresa y catálogo;
    2. diseño;
    3. horarios;
    4. simulación de reservas.
  - En local, `pnpm db:reset` los carga (`[db.seed]`). En producción se ejecutan en el SQL Editor.
- **Imágenes:**
  - Son fotos de Unsplash con la licencia gratuita (sin Unsplash+), con sus créditos en `scripts/showcase/CREDITS.md`.
  - `prepare-images.mjs` las convierte como el panel (D22) y se versionan, unos 7 MB.
  - Las rutas de Storage llevan uuid fijo y hash, para que el SQL las conozca de antemano.
  - `upload-images.mjs` las sube con la secret key del entorno.
- **Sin datos reales:**
  - los correos usan el dominio reservado `.example`;
  - las muestras no tienen teléfono ni WhatsApp;
  - los clientes simulados usan el prefijo `+999`, que no está asignado;
  - la política de privacidad de cada muestra explica que es un sitio de ejemplo y que Roquintech es el responsable.
- **Fuera de alcance:**
  - editar las muestras desde la consola: allí solo aparece la insignia «Muestra»;
  - la limpieza automática de las reservas de visitantes: se vuelve a ejecutar `04-reservas.sql`.

## Tareas

### Etapa 0 — Documentación
- [x] Este archivo, la fila en `README.md` y D34 en `00`.

### Etapa 1 — Base de datos
- [x] Migración `showcase_sites`:
  - `platform_showcases` con RLS y la regla «un demo no puede ser muestra»;
  - tope diario en `bookings_demo_limits` y `demo_limits`;
  - `is_showcase` en `get_company_by_slug` y `console_companies`;
  - `showcases` en `get_public_plans`.
- [x] pgTAP `fase16_showcases.test.sql`. `tests.tenant_tables()` excluye las tablas `platform_*`.

### Etapa 2 — Código
- [x] `src/shared`: `PublicShowcase` y su lectura tolerante, `DemoLimits.expires_at` nulo e `isShowcase` en el tenant.
- [x] Worker: `noindex` en las muestras y mensaje de `SV007`.
- [x] Sitio público: franja `ShowcaseBar`.
- [x] Landing: sección `Showcases` y enlace «Ejemplos» en el menú.
- [x] Consola: insignia «Muestra».

### Etapa 3 — Contenido
- [x] `scripts/showcase/sources.json`, `prepare-images.mjs`, `images/`, `manifest.json` y `CREDITS.md`.
- [x] `upload-images.mjs`.
- [x] Scripts `01-empresa`, `02-diseno`, `03-horarios` y `04-reservas` de hotel, lavadero y pastelería.
- [x] `supabase/config.toml` carga las muestras en `db reset`.

### Etapa 4 — Pruebas y cierre
- [x] Vitest:
  - `src/shared/fase16.test.ts`;
  - `src/worker/fase16.test.ts`;
  - `scripts/showcase/showcase.test.ts`: hashes, rutas del SQL y `site_config` válido.
- [x] E2E `fase16.spec.ts`.
- [ ] Publicar las muestras en producción tras el despliegue (runbook §6).

## Criterios de aceptación

- **Landing:** muestra las 3 tarjetas, con su foto, y «Ver sitio» abre `{slug}.roquintech.com`.
- **Cada sitio:**
  - se ve con su diseño Pro;
  - enseña la franja de ejemplo;
  - lleva `noindex`;
  - permite reservar.
- **Hotel:** ofrece un único check-in diario, a las 15:00.
- **Tope diario:** con 8 reservas no canceladas en un día, ese día deja de ofrecerse y la BD rechaza la siguiente (`SV007`).
- **Simulación:** ejecutar `04-reservas.sql` borra las reservas de los visitantes y repone la simulación alrededor de la fecha de hoy.
- **Verificación:** `pnpm lint && pnpm typecheck && pnpm test`, `pnpm db:test` y E2E en verde.

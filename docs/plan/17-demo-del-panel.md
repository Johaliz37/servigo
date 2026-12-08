# Fase 17 — Demo del panel (sin sitio público)

## Objetivo

Que un posible cliente vea **por dentro** el panel de administración de Servigo: cuánto puede configurar y, sobre todo, el **Inicio**, con las gráficas del comportamiento del negocio. Lo hace sin registrarse, desde un botón de la landing.

- **Negocio:** «Aura Estética», un centro de estética ficticio con 3 sedes en Madrid (Salamanca, Chamberí y Pozuelo), en EUR y Europe/Madrid.
- **Slug:** `aura-estetica`.
- **Sin sitio público:** solo existe el panel.

## Prerrequisitos

- La fase 16: `platform_showcases`, `scripts/showcase/`, `prepare-images.mjs` y `upload-images.mjs`.
- La fase 12: el Inicio.
- Decisión D35 en `00`.

## Decisiones

- **La demo es una fila de `platform_showcases` con `kind = 'panel'`**, la única que puede haber, con el correo del usuario compartido (`login_email`). Las muestras de la fase 16 son `kind = 'site'`. El tope diario de reservas solo se aplica a las muestras.
- **Entrada:**
  1. La landing hace `POST /api/platform/panel-demo`, con un rate limit `PANEL_DEMO_LIMITER` de 10 por minuto e IP.
  2. El Worker llama a `panel_demo_login()` (solo `service_role`) y a `auth.admin.generateLink({ type: 'magiclink' })`.
  3. El enlace no envía correo ni depende de la contraseña. Al abrirlo, Supabase redirige a `aura-estetica.{dominio}/admin#access_token=…` y la SPA guarda la sesión en ese origen (`detectSessionInUrl`).
- **Cuenta compartida:**
  - El usuario `visitante@aura-estetica.example` tiene rol **admin**. Así la BD ya le impide anonimizar clientes y gestionar owners y admins.
  - La dueña ficticia es otra cuenta, a la que nadie entra.
  - El trigger `panel_demo_guard` (`SV008`) bloquea invitar, cambiar o quitar miembros, revocar invitaciones y cambiar el correo de contacto. El Worker responde 403 en `/api/admin/invite` y `/resend`.
  - El panel oculta «Cambiar contraseña», «Ver sitio público» y las acciones de Miembros.
  - `signOut` usa `scope: 'local'`, porque un cierre global echaría a todos los visitantes.
  - El usuario puede cambiar la contraseña desde las herramientas del navegador, pero no importa: nadie entra con ella. El correo tampoco se puede cambiar, porque la doble confirmación exige un buzón `.example` que no existe.
- **Solo panel**, en `tenant.ts`:
  - las navegaciones HTML fuera de `/admin` → 302 a `/admin`;
  - `/api/bookings/*` y `/sitemap.xml` → 404;
  - `robots.txt` → `Disallow: /`;
  - `/api/public/*` sigue abierto, porque lo lee la vista previa del editor del sitio y los datos son ficticios;
  - todas las páginas llevan `noindex`.
- **Datos:** en `scripts/showcase/sql/panel/`, con 22 imágenes.
  - `00-reset` borra la empresa (cascade) y las sesiones con `reset_panel_demo()`;
  - `01` recrea la empresa, los usuarios, las sedes, el catálogo y los campos;
  - `02` el diseño;
  - `03` los horarios;
  - `04` unas 2.400 reservas desde hace 180 días hasta dentro de 14, deterministas (`setseed`), con un crecimiento de alrededor del 15 % en los últimos 30 días, 3 sedes con volúmenes distintos, picos horarios, complementos y clientes nuevos y recurrentes.
- **Reposición nocturna:** `.github/workflows/panel-demo-reset.yml` (cron a las 02:00 UTC) ejecuta 00–04 con `psql` contra el pooler en modo sesión. Después ejecuta `upload-images.mjs --site aura-estetica --prune`, que borra de Storage lo que subieron los visitantes.

## Tareas

### Etapa 0 — Documentación
- [x] Este archivo, la fila en `README.md` y D35 en `00`.

### Etapa 1 — Base de datos
- [x] Migración `panel_demo`:
  - `kind` y `login_email` en `platform_showcases`;
  - `is_panel_demo()`, `panel_demo_guard` y `panel_demo_guard_company`, `panel_demo_login()` y `reset_panel_demo()`;
  - `is_panel_demo` en `get_company_by_slug` y `console_companies`;
  - `panel_demo` en `get_public_plans`.
- [x] pgTAP `fase17_panel_demo.test.sql`.

### Etapa 2 — Worker y cliente
- [x] Modo solo panel, `noindex`, `POST /api/platform/panel-demo` y 403 en las invitaciones.
- [x] Botón «Ver el panel por dentro» en la landing.
- [x] Sección «Todo tu negocio en un solo panel» (`PanelShowcase`, bajo los ejemplos): 6 pestañas con capturas reales del panel (`scripts/landing/panel-screenshots.mjs` → `src/client/features/platform/img/`), una del móvil y el botón de entrada. El hero enlaza a ella.
- [x] En el panel:
  - el aviso `PanelDemoBanner`;
  - ocultar el sitio público, la contraseña y las acciones de Miembros;
  - `signOut` local;
  - la insignia en la consola.

### Etapa 3 — Datos y reposición
- [x] Scripts `00`–`04` e imágenes de `aura-estetica`.
- [x] `upload-images.mjs --prune` y el workflow `panel-demo-reset.yml`.

### Etapa 4 — Pruebas y cierre
- [x] Vitest (`src/worker/fase17.test.ts` y `src/shared/fase17.test.ts`) y E2E `fase17.spec.ts`.
- [ ] Producción (runbook §6):
  - la variable `SUPABASE_DB_POOLER_HOST`;
  - la URL de redirección de Auth;
  - la primera ejecución del workflow.

## Criterios de aceptación

- **Entrada:** el botón de la landing abre `aura-estetica.roquintech.com/admin` con la sesión iniciada y el aviso de demostración.
- **Inicio:** KPI con cifras y flechas frente al periodo anterior, reservas e ingresos en el tiempo, servicios y productos más vendidos, mapa de calor, estados, ocupación y comparación entre las 3 sedes.
- **Sin sitio público:** cualquier página que no sea del panel lleva a `/admin`, y no se puede reservar.
- **Cuenta compartida:**
  - no se puede invitar, quitar ni cambiar miembros, ni cambiar la contraseña desde el panel;
  - todo lo demás se puede configurar;
  - cerrar la sesión no echa a otros visitantes.
- **Reposición:** cada noche la demo vuelve a su estado, con las fechas al día.
- **Verificación:** `pnpm lint && pnpm typecheck && pnpm test`, `pnpm db:test` y E2E en verde.

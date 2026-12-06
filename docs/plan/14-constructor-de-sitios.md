# Fase 14 — Constructor de sitios

## Objetivo

Que el dueño de cada empresa diseñe el portal público de su subdominio desde el panel, sin tocar código y viendo el resultado al instante. Puede cambiar la marca, el tema y los colores, la tipografía, el encabezado, las secciones (cuáles, en qué orden y con qué contenido) y el pie de página. Especificación funcional: `docs/constructor/ESPEC-CONSTRUCTOR-SITIOS.md`. Implementación de referencia, que no se copia: `docs/constructor/constructor-referencia.html`.

**La arquitectura no cambia.** Siguen igual el subdominio por cliente, el panel en `/admin` con inicio de sesión, el portal público sin login, las rutas, la reserva, las RPC, la caché, el SEO y la CSP. Solo cambia la **presentación** del portal público, y el panel gana una página: `/admin/sitio`.

> Esta fase reemplaza a la versión anterior de la fase 14 (cuatro plantillas fijas: Clásica, Impacto, Elegante y Fresca, más un editor de portada `HeroStyle`). Esa versión nunca se fusionó a `main` y su migración no llegó a producción. De ella se conservan:
> - el chunk `core` de `vite.config.ts`;
> - las mejoras de UX comunes: respaldo de marca sin foto, rejilla con 1 o 2 servicios, lista de precios sin fotos y barra «Reservar» en móvil.

## Prerrequisitos

Fases 09 (portal público), 10 (reserva) y 13 (CSP, axe, presupuesto de JS). Decisión D32 en `00`.

## Decisiones

- **Contenido híbrido.** Unas secciones leen datos reales: servicios, productos, destacados (`is_featured`), sedes, reservas (abre el asistente), patrocinadores, mapa y contacto. Otras son texto libre guardado en la configuración: portada, sobre nosotros, CTA, galería, horario, eventos y equipo.
- **Plan Básica/Pro.** Se guarda en `companies.site_plan` (`basic` o `pro`) y solo lo cambia el superadmin desde `/console`. No hay cobro: la facturación sigue fuera de alcance. Cambiar de plan oculta o muestra las secciones Pro sin perder su contenido.
- **Solo fuentes del sistema** (D32). El selector ofrece pilas del sistema, sin Google Fonts, y la CSP no cambia.
- **Fuera de alcance:**
  - el selector ES·EN, porque el multi-idioma está fuera de alcance (00 §9);
  - el sitio multipágina del plan Pro;
  - «Copiar HTML»: el sitio ya se publica en su subdominio, así que en su lugar va «Ver mi sitio».
- **Mapa sin iframe** (CSP): se dibuja un plano con los colores de marca y un botón «Cómo llegar».

## Modelo

- `companies.site_config jsonb`: nulo mientras la empresa no lo configura; entonces se usa `defaultSiteConfig`. Guarda tema, colores c3 y neutros, tipografía, encabezado, pie, secciones e imágenes, estas como rutas de Storage `{company}/site/…webp` (D22).
- Varios datos de la marca usan columnas que ya existen, para no duplicarlos:
  - `name`, `contact_email`, `contact_phone` y `whatsapp`;
  - `footer.address`;
  - `primary_color` (c1) y `secondary_color` (c2);
  - `logo_path`.
- Las redes vienen de `social_links` y los patrocinadores, de `sponsors`.
- Núcleo en TS puro, `src/shared/site-builder/`. Sin zod, porque lo carga el sitio público:
  - tipos y parser tolerante;
  - temas (Nocturno, Marea, Clásico claro y Huerta) y pilas de fuentes;
  - derivación de colores a las variables `--w-*` (espec. §6);
  - visibilidad de secciones por plan y por sede, menú y parsers de los textos.
- **Contexto de sede:**
  - en `/` con una sola sede se pinta la página completa;
  - con varias sedes, `/` oculta las secciones que dependen de una sede y muestra «Sedes»;
  - `/s/:sede` pinta la misma página con esa sede como contexto.

## Tareas

### Etapa 0 — Documentación
- [x] Este archivo (antes `14-plantillas-del-sitio.md`), README del plan y D32 en `00`.

### Etapa 1 — Núcleo compartido
- [x] `src/shared/site-builder/`: tipos, `parseSiteConfig`, `defaultSiteConfig`, temas, fuentes, `siteVars`, secciones, menú y parsers.
- [x] Unitarias (`src/shared/site-builder/site-builder.test.ts`): colores contra los valores de la referencia, entradas hostiles, visibilidad por plan y sede, menú, alternancia de fondos y estilo de encabezado. Cobertura: 100 % de líneas y 96,5 % de ramas. El esquema Zod del editor y de la importación JSON está en `schema.ts`, que solo carga el panel.

### Etapa 2 — Base de datos y Worker
- [x] Migración `20261205191714_site_builder.sql`, que reemplaza `20261126192941_site_templates.sql` (nunca aplicada en producción; se borró):
  - columnas `site_config` (objeto, ≤ 64 KB, nulo = configuración por defecto) y `site_plan` (`basic` | `pro`, por defecto `basic`);
  - el plan, como el slug y el estado, solo lo cambia el superadmin: lo impide el trigger `companies_guard_platform_fields`, así que no hace falta una RPC nueva (la consola lo cambiará por el Worker, como el estado);
  - `get_public_site` con `config` y `plan`;
  - `get_company_by_slug` vuelve a su forma de la fase 02, sin campos de plantillas.
- [x] Storage: las políticas del bucket solo exigen la carpeta de la empresa, así que la entidad `site` no necesita migración.
- [x] Seed: `demo` en Básica y sin configuración (usa la de por defecto); `spa` en Pro con el tema Huerta y secciones Pro (CTA, equipo).
- [x] `pnpm db:types` y pgTAP `fase14_site_builder.test.sql` (13 pruebas). `supabase db advisors` sin avisos.
- [x] Worker: `get_public_site` sale con `config` normalizada por `parseSiteConfig` (imágenes solo de la empresa) y `plan` válido, así el navegador del visitante no carga el parser. Caché pública con esquema `s3`.
- [x] Empresa (panel): fuera el logo horizontal, «Plantilla del sitio» y el editor de diseño de la portada (se borró `SiteTemplatePicker.tsx`). Por ahora solo queda la imagen de portada.

### Etapa 3 — Renderizador público
- [x] `src/shared/site-builder/page.ts`: `buildSitePage` arma el modelo de la página (variables, clases, secciones visibles con su fondo, menú, portada, contacto, redes, destacados) para React, la vista previa y el esqueleto. Las secciones conectadas sin datos se ocultan y salen del menú.
- [x] `src/client/features/site/`:
  - `chrome.tsx`: encabezado compacto, transparente o centrado, con hamburguesa; portada; pie en columnas o simple; barra «Reservar cita» en pantallas estrechas; WhatsApp flotante en Pro;
  - `sections.tsx`: una componente por sección, que reutiliza `ItemCard`, `PriceList`, `SnapCarousel`, `ItemPrice` y `PublicImg`;
  - `SiteFrame.tsx`, `SiteLanding.tsx` y `site.css` (*container queries*).
- [x] Portal público: `PublicLayout` calcula el modelo y lo pasa por el `Outlet`. Con una sola sede, `/` pinta la página completa sin redirigir. Ficha, reserva, «Mis reservas» y privacidad van dentro del mismo `.site` con variables puente hacia shadcn.
- [x] Worker: el esqueleto (`shell.ts`) pinta el encabezado y la portada desde `buildSitePage`, con las variables `--w-*` en el `style`. El inicio con una sola sede y la ficha leen también la sede (cacheada) para que el esqueleto y React coincidan. Se borró `hero.ts`.
- [x] Prueba de paridad `src/client/features/site/shell-parity.test.tsx`: `renderToStaticMarkup` de `SiteHeader` y `SiteHero` contra `headerHtml` y `heroHtml` del Worker, con los 4 temas, con y sin logo, foto y sede.
- [x] Se retiraron las plantillas: `site-theme.ts`, `site-hero.ts`, `site-theme-info.ts`, `fase14.test.ts`, `e2e/fase14.spec.ts`, `HeroDesignEditor.tsx`, `Hero`/`HeroLogo`, `VisitSection` (la cubren Contacto y Cómo llegar), «Continuar en…», `--brand-accent`, los campos de velo de `branches.header` y el bloque de plantillas de `index.css`.
- [x] JS inicial: 147,9 KiB de 150 (antes 144,9).
- [x] E2E `public-site.spec.ts` y `fase03.spec.ts` ajustadas. La suite completa pasa (axe sin violaciones serias en las páginas públicas).

### Etapa 4 — Editor en el panel
- [x] `/admin/sitio` («Mi sitio web», owner/admin, primera entrada de «Sitio público»), en `src/client/features/site-editor/`:
  - pestañas Marca, Tema y colores, Tipografía, Encabezado, Secciones y Pie de página (`panels.tsx`, `SectionsPanel.tsx`);
  - vista previa en vivo con el mismo `SiteFrame` del sitio, en Escritorio o Móvil (390 px), y selector Inicio/Sede con varias sedes; en pantallas estrechas se alterna Editar/Ver;
  - «Configuración JSON» (ver, copiar, pegar y aplicar con Zod; descarta imágenes de otra empresa), «Restablecer» (con confirmación), «Ver mi sitio», «Descartar» y «Guardar».
- [x] Guardar escribe en una sola actualización `site_config`, nombre, contacto, colores c1/c2, logo y `footer`, y purga la caché (`purge-tenant`). Las imágenes quitadas o subidas y no usadas se borran del Storage (D22).
- [x] Borrador respaldado en `localStorage` («Tienes cambios sin guardar de una sesión anterior»), con aviso al salir sin guardar (`useBlocker` y `beforeunload`).
- [x] Imágenes en la entidad `site` (`MediaEntity`): logo, portada, «Sobre nosotros», CTA y galería.
- [x] Se retiraron `FooterPage.tsx` y su ruta (el pie está en el constructor), y de Empresa el logo, los colores y la portada (queda el ícono de pestaña; el formulario ya no guarda esos campos).
- [x] E2E `constructor.spec.ts`:
  - editar nombre, tema y secciones con la vista previa al instante;
  - escritorio y móvil;
  - guardar, y que un visitante nuevo vea el mismo menú y tema;
  - exportar el JSON e importarlo para restaurar;
  - JSON inválido;
  - secciones Pro bloqueadas en Básica;
  - axe del editor.
- [x] `fase05.spec.ts` cambia color y logo en el constructor.

### Etapa 5 — Consola y plan
- [x] Columna «Plan del sitio» (Básica/Pro) en `/console`. Cambia por `PATCH /api/superadmin/companies/:id/plan`, como el estado. El trigger `companies_guard_platform_fields` lo restringe al superadmin, y la ruta purga la caché del tenant y la pública, porque el plan viaja con `get_public_site`.
- [x] `console_companies` devuelve `site_plan` (recreada en la migración de la fase, que no está en producción).
- [x] En el editor, las secciones Pro quedan bloqueadas en Básica (con su contenido) y la galería muestra 6 o 9 fotos según el plan. El botón flotante de WhatsApp es solo de Pro.
- [x] Pruebas:
  - pgTAP: la consola muestra el plan y es solo del superadmin (15 pruebas en `fase14_site_builder.test.sql`);
  - Worker: la ruta valida, exige superadmin y actualiza;
  - E2E: el superadmin cambia demo a Pro; el editor lo muestra y habilita las secciones Pro; al volver a Básica, el sitio no muestra secciones Pro.

### Etapa 6 — «Acerca de» y calidad
- [x] Se retiró «Acerca de» del sitio público:
  - `/acerca`, `public/AboutPage.tsx` y `content/AboutPage.tsx` del panel;
  - `/api/public/about` y `publicReads.about`;
  - en la migración de la fase: `get_public_about` y `public_about_visible`, y los campos `about_visible` y `about_branch_visible` de `get_public_site`, `get_public_branch` y `get_public_sitemap`;
  - `aboutPath` y `/acerca` en el sitemap.
- [x] Su texto general pasa a «Sobre nosotros» en la configuración inicial del editor. La tabla `about_sections` se conserva y se borrará en una migración posterior.
- [x] Una empresa sin diseño guardado: el Worker usa la configuración inicial con su descripción SEO en la portada. En el editor, «Guardar» queda habilitado, con el aviso «Tu diseño aún no está publicado», para publicarla con el texto de «Acerca de».
- [x] Calidad:
  - E2E `constructor.spec.ts` (6 pruebas): axe sin violaciones serias con los 4 temas en la vista previa con el contenido real de spa;
  - `fase13.spec.ts` revisa también spa (Pro) en el sitio público, en otra pestaña por un fallo de Playwright con WebKit;
  - `public-site.spec.ts`, `fase05.spec.ts` y las pgTAP `fase09`/`anon` ajustadas.
- [x] Contraste: `onColor` elige entre blanco y casi negro el de mayor contraste. Sustituye al umbral fijo de la espec. §6 para cumplir la §10. La bajada de la portada va más clara sobre la foto.
- [x] Manual de empresa (§8 «Tu sitio web», capturas regeneradas con `scripts/manual-screenshots.mjs`), `docs/arquitectura.md` y `docs/er.md`.

## Criterios de aceptación (espec. §11)

- [x] Una empresa parte de un tema y cambia nombre, logo, colores, fuentes, secciones, encabezado y pie sin tocar código (`constructor.spec.ts`, `fase05.spec.ts`).
- [x] Cada cambio se ve al instante en la vista previa, en escritorio y en móvil.
- [x] Cambiar de plan oculta o muestra las secciones Pro, sin perder su contenido (consola → editor → sitio).
- [x] Reordenar o desactivar secciones actualiza el menú del encabezado.
- [x] La configuración se guarda por empresa en el backend y se puede exportar e importar como JSON.
- [x] El sitio publicado es idéntico a la vista previa: un solo renderizador; esqueleto del Worker comparado con React (`shell-parity.test.tsx`); un visitante nuevo ve el mismo menú y tema que la vista previa (E2E).
- [x] Sin violaciones serias de axe ni de la CSP; JS inicial ≤ 150 KiB (148,2).
- [ ] Lighthouse CI (4G) en verde: se comprueba en el PR.

## Notas de ejecución

- **Sin router en el encabezado, la portada ni el pie.** Son `<a>` normales: así el Worker escribe el mismo HTML. `SiteFrame` convierte los clics internos en navegación del SPA (sitio) o los anula (vista previa, en fase de captura, para que tampoco naveguen los `Link` de las tarjetas).
- **Capas de CSS.** `site.css` va en `@layer components` y declara antes el orden de capas de Tailwind. Fuera de capa pisaba las utilidades (botones con texto oscuro sobre el primario: axe). Y si solo declaraba `components`, al cargar antes que `index.css` el reset (`base`) quedaba encima (logo a tamaño natural).
- **Portada por sede.** Solo con varias sedes, cada sede usa su título, subtítulo e imagen (Sedes en el panel). Con una sola, la portada es la del constructor.
- **Privacidad.** El enlace a la política va siempre en el pie (Ley 1581, D31). `footer.showLegal` solo decide los enlaces propios del pie.
- **Diálogo JSON.** El contenido se monta al abrir (`JsonEditor`) para mostrar siempre el borrador actual: Radix no llama a `onOpenChange` cuando el padre abre el diálogo.
- **Pie con Markdown.** El texto del pie se muestra como texto plano (sin cargar el Markdown en el sitio). Un pie antiguo con `**negrita**` mostrará los asteriscos hasta que se edite.
- **Contraste del texto sobre la marca.** La regla de la espec. §6 (luminancia > 0,42 → texto oscuro) dejaba texto blanco a ~2,6:1 sobre el naranja de Nocturno y el turquesa de Marea (axe). `onColor` elige el de mayor contraste, y una prueba exige ≥ 4,5:1 en los colores de los 4 temas.
- **Playwright con WebKit** falla (`_WKPage._onTargetCreated`) si una misma pestaña pasa de `demo.localhost` a `spa.localhost`: la prueba de axe abre spa en otra pestaña.
- **Revisión del PR #19** (`/code-review`). Correcciones:
  - «Acerca de» solo pasa a «Sobre nosotros» si estaba visible, y como texto plano (`markdownToPlain`, en su propio módulo `site-builder/markdown.ts`: en `text.ts` viajaba en el JS público y Lighthouse midió 64 bytes por encima de 150 KiB).
  - La galería solo deja subir las fotos del plan; las de más, tras bajar de Pro, se conservan con un aviso.
  - La imagen de portada anterior (`companies.hero_image_path`) se ve en la portada y se puede quitar desde el editor.
  - Con una sola sede, si falla su lectura, el inicio muestra el error con reintento.
  - Al descartar un respaldo se borran sus imágenes.
  - «Sobre nosotros» respeta el fondo alterno.
  - D32 describe el cambio de plan real.
- **Se mantienen tal cual tras la revisión:**
  - Las variables `--w-*` conservan los nombres en español, porque la espec. §6 los fija.
  - En la vista previa, el respaldo sin foto de las tarjetas usa el logo guardado, no el del borrador, hasta que se guarda.
- **Llamado a la acción.** El texto usa el color calculado sobre el secundario (`--w-sobre-c2`): con un secundario claro, como el de spa, el blanco no se leía.

- **Chunk `core`** (`vite.config.ts`): lo que el sitio público carga siempre va en un solo archivo. Rolldown lo repartía en 18 y Lighthouse, que suma ~0,5 KiB de cabeceras por archivo, medía 157,8 KiB. Con `core` son 3 archivos y 144,9 KiB de código.

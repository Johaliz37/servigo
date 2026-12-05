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
- [ ] `src/client/features/site/`: `SiteRenderer`, encabezado (compacto, transparente o centrado, con hamburguesa), pie (columnas o simple), una componente por sección y `site.css` con *container queries*.
- [ ] Portal público con `SiteRenderer`. Ficha de ítem, reserva, «Mis reservas» y privacidad van dentro del mismo `.site`, con variables puente hacia shadcn.
- [ ] Worker: el esqueleto (`shell.ts`) pinta el encabezado y la portada del constructor, con las mismas clases y variables `--w-*` que React (se movió aquí desde la Etapa 2 porque depende del marcado del renderizador). Fuera `hero.ts` y la portada resuelta (`hero`).
- [ ] Se retiran las plantillas: `site-theme.ts`, `site-hero.ts`, `site-theme-info.ts`, `fase14.test.ts`, `Hero`/`HeroLogo`, `VisitSection`, `HeroDesignEditor` en Sedes y el bloque de plantillas de `index.css`.
- [ ] JS inicial ≤ 150 KiB (`check-bundle.mjs`).

### Etapa 4 — Editor en el panel
- [ ] `/admin/sitio` («Mi sitio web», owner/admin), con:
  - pestañas Marca, Tema y colores, Tipografía, Encabezado, Secciones y Pie;
  - vista previa Escritorio/Móvil;
  - configuración JSON (ver, copiar, importar), Restablecer, Guardar con purga de caché, y aviso de cambios sin guardar.
- [ ] Se retiran `SiteTemplatePicker`, `HeroDesignEditor`, `FooterPage` y las tarjetas «Plantilla» y «Portada» de Empresa.

### Etapa 5 — Consola y plan
- [ ] Selector Básica/Pro en `/console`. En el editor, las secciones Pro quedan bloqueadas en Básica. La galería tiene 6 o 9 fotos y el botón flotante de WhatsApp es de Pro.

### Etapa 6 — «Acerca de» y calidad
- [ ] Retirar «Acerca de»: `/acerca`, su página del panel, `get_public_about`, el enlace y su entrada en el sitemap. Su texto general pasa a «Sobre nosotros» en la configuración inicial. La tabla `about_sections` se borra en una migración posterior.
- [ ] E2E `constructor.spec.ts` y `public-site.spec.ts` ajustada. Axe sin violaciones serias con los 4 temas.
- [ ] Manual de empresa («Mi sitio web») y `docs/arquitectura.md`.

## Criterios de aceptación (espec. §11)

- [ ] Una empresa parte de un tema y cambia nombre, logo, colores, fuentes, secciones, encabezado y pie sin tocar código.
- [ ] Cada cambio se ve al instante en la vista previa, en escritorio y en móvil.
- [ ] Cambiar de plan oculta o muestra las secciones Pro, sin perder su contenido.
- [ ] Reordenar o desactivar secciones actualiza el menú del encabezado.
- [ ] La configuración se guarda por empresa en el backend y se puede exportar e importar como JSON.
- [ ] El sitio publicado es idéntico a la vista previa.
- [ ] Sin violaciones serias de axe ni de la CSP; JS inicial ≤ 150 KiB; Lighthouse CI (4G) en verde.

## Notas de ejecución

- **Chunk `core`** (`vite.config.ts`): lo que el sitio público carga siempre va en un solo archivo. Rolldown lo repartía en 18 y Lighthouse, que suma ~0,5 KiB de cabeceras por archivo, medía 157,8 KiB. Con `core` son 3 archivos y 144,9 KiB de código.

# Fase 14 — Plantillas del sitio público y mejoras de UX

## Objetivo

Que cada empresa elija entre varias plantillas para su sitio público y las adapte a su marca (paleta, logo, ícono e imágenes) sin tocar código, y mejorar la experiencia del visitante en todas ellas. Referencia de estilos: las plantillas de negocios de servicios con reserva de Wix (`es.wix.com/website/templates`), de las que se toman los arquetipos, no los diseños.

## Prerrequisitos

Fases 09 (portal público) y 13 (calidad: CSP, axe, presupuesto de JS). Decisión D32 en `00`.

## Tareas

### 1. Datos
- [x] `companies.site_theme jsonb` con `check` (`template` ∈ `classic`, `bold`, `elegant`, `fresh`), por defecto `classic` (`20261126192941_site_templates.sql`).
- [x] `get_company_by_slug` devuelve `branding.site_theme` → `TenantCompany.siteTemplate` (`parseSiteTheme`, con la clásica si falta o es inválida).
- [x] Seed: `spa` usa «Elegante» para cubrirla en E2E; `demo` sigue en «Clásica».
- [x] pgTAP `fase14_site_templates.test.sql`.

### 2. Plantillas (al menos 3)
- [x] **Clásica**: encabezado de marca (degradado del primario con brillo del acento) o foto; tarjetas claras.
- [x] **Impacto** (`bold`): header y footer oscuros con línea del color de acento, títulos en mayúsculas muy gruesos, esquinas rectas, botones en mayúsculas. Para talleres, lavaderos, barberías, gimnasios.
- [x] **Elegante**: serifa del sistema, fondo cálido, títulos de sección centrados con filete, foto del encabezado a un lado con esquinas en arco. Para spas, estética, consultorios.
- [x] **Fresca**: formas redondeadas, botones y etiquetas tipo píldora, fondos teñidos con el primario. Para peluquerías, mascotas, bienestar.
- [x] Todas usan los colores de la empresa (`--primary`, `--secondary`, `--brand-accent`) y sus imágenes; solo fuentes del sistema (D32).
- [x] El esqueleto del Worker (`shell.ts`) pinta la plantilla desde el primer byte con las mismas clases (`heroClasses`).

### 3. Panel
- [x] Empresa → «Plantilla del sitio»: selector con miniaturas dibujadas con los colores y el logo del formulario (sin guardar), descripción y «Ideal para». Radios nativos (teclado con flechas).
- [x] «Ver mi sitio» en una pestaña nueva; al guardar se purga la caché (D23/D27).

### 4. Mejoras de UX comunes
- [x] Sin foto: trama de marca con el logo (o el ícono de pestaña) en una placa clara, o un ícono según el tipo (servicio, producto, sede), en lugar de una letra gigante.
- [x] Con 1 o 2 servicios, rejilla en lugar de un carrusel medio vacío; las fotos conservan el 4:3 del recorte al subirlas (otra proporción cortaba textos de la imagen). «Acerca de» y la tarjeta de sede del inicio también muestran la proporción con que se recortan (4:3 y 16:9).
- [x] Productos sin fotos → lista de precios compacta.
- [x] Sección «Visítanos» (dirección y «Cómo llegar», teléfono y WhatsApp, correo) antes del footer.
- [x] Barra fija «Reservar cita» + WhatsApp en móvil; botón «Reservar cita» en el header de escritorio dentro de una sede.
- [x] Footer con columna de contacto; header con el ícono de pestaña si no hay logo.

### 5. Logo horizontal y diseño de la portada
- [x] `companies.logo_wide_path` (en la misma migración, aún no aplicada en producción) y `TenantCompany.logoWideUrl`. Con logo horizontal, el header muestra solo ese logo y el nombre queda `sr-only`; sin él, logo pequeño + nombre. En Impacto el logo va sobre una placa clara (cabecera oscura).
- [x] Diseño de portada (`HeroStyle`): disposición (según plantilla, foto de fondo, foto a un lado), imagen (nítida, zoom lento, desenfocada), velo (ninguno, oscuro, blanco, color de marca, otro color; uniforme o desvanecido desde el texto) e intensidad, texto (directo, tarjeta, cristal oscuro), alineación, posición y logo sobre el título.
- [x] Se guarda plano en `branches.header` (portada de la sede) y en `companies.site_theme.hero` (portada del inicio). Panel: editor con vista previa en vivo en Sedes y en Empresa → «Portada».
- [x] **Legibilidad garantizada**: con texto directo, el velo nunca baja del mínimo (`minVeilOpacity`) para 4.5:1 sobre el peor píxel posible (blanco bajo texto claro, negro bajo oscuro). Sin velo y texto directo se añade un velo desvanecido solo detrás del texto. Tarjeta y cristal garantizan el contraste por sí mismos y permiten la foto totalmente nítida.
- [x] Una sede sin imagen propia usa la de su tarjeta o, si no, la imagen de la portada de la empresa (`branchHeroImage`): con una sola sede el inicio no se ve.
- [x] `resolveHero` vive en `site-hero.ts` y lo ejecuta el Worker: `get_public_site` y `get_public_branch` salen con `hero` resuelto antes de cachearse (clave con esquema `s2`), y React solo lo pinta.

### 6b. Refinamiento con las plantillas de Wix (27-nov)
- [x] Revisadas en Wix «Barbero (Urbano)», «Salón de Peluquería (Sencillo)» y «Servicios de Salud (Fresco)» (categorías Belleza y Salud y bienestar); se toman patrones, no diseños.
- [x] **Impacto**: página entera oscura (también reserva y «Mis reservas»), portada enmarcada con margen, títulos más grandes, servicios numerados 01, 02… en el color de acento, filo claro en los botones por si el primario es negro y `.text-primary` aclarado sobre negro.
- [x] **Elegante**: en escritorio, título de Servicios fijo a la izquierda y tarjetas a la derecha; navegación en versalitas espaciadas; nombre con serifa; footer del color primario; portada más grande.
- [x] **Fresca**: cabecera en píldora flotante; con descripción, el título pasa a etiqueta píldora y la frase a titular; foto con margen dentro de la tarjeta; «Visítanos» en banda del primario.
- [x] **Clásica**: línea de acento sobre los títulos de sección y bordes de tarjeta más suaves.
- [x] Miniaturas del selector y descripciones actualizadas. Todo en CSS y en el Worker: el JS público sigue en 149,5 KiB.

### 6. Calidad
- [x] Unitarias `src/shared/fase14.test.ts` y esqueleto en `public-site.test.ts`.
- [x] E2E `fase14.spec.ts`: el owner elige plantilla, un visitante nuevo la ve al instante y axe no encuentra violaciones serias en Impacto, Fresca y Elegante (inicio y sede).
- [x] E2E: logo horizontal (nombre oculto, enlace accesible) y portada con cristal; sede sin imagen usa la de la empresa; axe sin violaciones serias.
- [x] JS inicial ≤ 150 KiB (149,5 KiB).

## Criterios de aceptación

- [x] La empresa elige una de 4 plantillas en el panel y el sitio público cambia al guardar.
- [x] Cada plantilla usa la paleta, el logo y las imágenes de la empresa.
- [x] Con logo horizontal, el header no repite el nombre; la portada admite imagen de fondo con efectos, velo y estilos de texto, y el texto se lee sobre cualquier imagen.
- [x] Sin violaciones serias de axe ni de la CSP; presupuesto de JS respetado.
- [ ] Lighthouse CI (perfil 4G) en verde con las cuatro plantillas: se comprueba en el PR.

## Notas de ejecución

- **CSS en lugar de componentes por plantilla.** Cada plantilla redefine variables de shadcn (`--radius`, `--background`, `--muted`…) y unas pocas reglas sobre clases de gancho (`site-header`, `site-footer`, `section-head`, `item-card`, `item-media`, `hero-brand`, `brand-pattern`) dentro de `.public-site[data-template]`. El panel no se ve afectado.
- **Encabezado.** `heroClasses(template, hayFoto)` devuelve las clases y si los botones van sobre foto o color (`overlay`) o si el principal se invierte (`invertCta`, Clásica sin foto: el fondo ya es el primario). Lo usan `Hero` (ui.tsx) y `shell.ts`.
- **Presupuesto.** El cambio sumó ~5 KiB gzip: las secciones nuevas, comunes a todas las plantillas, y las clases del encabezado. Los textos del selector viven en `site-theme-info.ts` para no viajar en el JS público. Cargar «Visítanos» en diferido solo ahorraba 0,2 KiB y se descartó. Quedan ~0,6 KiB de margen: la próxima función del sitio público tendrá que recortar algo.
- **Peso.** `resolveHero` sumaba ~1,6 KiB al JS público por compartir módulo con lo que sí usa el sitio: Rolldown no reparte las exportaciones de un módulo entre chunks. Se separó en `site-hero.ts` y el cálculo pasó al Worker.
- **Contraste.** En Fresca el gris secundario (`--muted-foreground`) es más oscuro porque los fondos teñidos lo dejaban por debajo de 4,5:1 (lo detectó la E2E con axe).

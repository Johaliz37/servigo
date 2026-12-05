# Especificación: constructor de sitios para clientes

Este documento describe un módulo con el que **cualquier cliente puede configurar la página web de su empresa** desde un panel y verla en vivo. Está basado en el análisis de dos plantillas de referencia de BuenaCarta:

- Básica, tema "Nocturno": https://w-basica-nocturno.buenacarta.com/
- Pro, tema "Marea": https://w-pro-marea.buenacarta.com/

El archivo `constructor-referencia.html` (junto a este documento) es una **implementación funcional de referencia** en un solo HTML con JavaScript sin dependencias. Úsalo para ver el comportamiento esperado, los textos de la interfaz, el CSS del sitio generado y los algoritmos. **No hay que copiarlo tal cual:** adáptalo a la arquitectura, el framework y las convenciones de este proyecto.

---

## 1. Idea central

Un sitio de cliente = **configuración JSON** + **tema** + **lista ordenada de secciones**.

- El editor modifica solo el JSON.
- Un único renderizador convierte ese JSON en HTML. Se usa tanto para la vista previa como para el sitio publicado.
- Toda la apariencia sale de **variables CSS `--w-*`** calculadas a partir del JSON. El CSS del sitio es fijo y común a todos los clientes.

## 2. Modelo de datos (por cliente)

```jsonc
{
  "plan": "pro",                // "basica" | "pro"
  "tema": "marea",              // tema base aplicado (o "" si se personalizó el modo)
  "marca": {
    "nombre": "Casa Brasa",
    "lema": "Asadero",          // texto pequeño bajo el logo
    "tel": "602 555 0148",
    "wa": "315 555 0192",       // WhatsApp
    "email": "hola@casabrasa.co",
    "dir": "Calle 9 # 4-21, San Antonio · Cali",
    "fb": "casabrasa", "ig": "casabrasa", "tt": ""   // solo usuarios
  },
  "color": {
    "modo": "oscuro",           // "oscuro" | "claro"
    "c1": "#2BB3C0",            // principal: botones y acentos
    "c2": "#0B2A3F",            // secundario: bandas y pie
    "c3": "#F4D58D",            // detalle
    "fondo": "#071c2a", "fondo2": "#0a2536", "tarjeta": "#0f3044",
    "texto": "#eaf4f6", "tenue": "#9dbac4", "linea": "#1d4358"
  },
  "tipo": {
    "titulo": "Marcellus", "cuerpo": "Inter",
    "peso": 400,                // grosor de titulares
    "track": 0.04,              // letter-spacing de titulares en em
    "may": true,                // H2 de sección en mayúsculas
    "rTarj": 18, "rBtn": 999, "rFoto": 18   // radios en px (999 = píldora)
  },
  "cab": {
    "estilo": "trans",          // "compacta" | "trans" | "centrada"
    "cta": "Reservar", "ctaOn": true,
    "idiomas": true,            // solo plan Pro
    "alinear": "izq",           // alineación del H1 de portada: "izq" | "centro"
    "logoTexto": true           // mostrar el nombre junto al logo subido
  },
  "pie": {
    "estilo": "columnas",       // "columnas" | "simple"
    "texto": "Carnes a la brasa en el corazón de San Antonio.",
    "legal": true, "redes": true,
    "credito": "Creada con VLOKI"
  },
  "img": {                      // en producción: URLs de almacenamiento, no data URIs
    "logo": "...", "portada": "...", "texto": "...", "cta": "...",
    "foto0": "...", "foto8": "...", "d0": "...", "d5": "..."
  },
  "secs": [                     // ORDEN = orden en la página
    { "t": "portada", "on": true, "menu": "", "title": "…", "sub": "…", "btn": "Reservar mesa" },
    { "t": "texto", "on": true, "menu": "Nosotros", "title": "…", "sub": "", "body": "párrafo\n\npárrafo" }
    // … ver catálogo
  ]
}
```

La función `defecto()` del archivo de referencia contiene una configuración de ejemplo completa.

## 3. Catálogo de secciones

| Tipo `t` | Nombre | Plan | Campos | Formato de `body` |
|---|---|---|---|---|
| `portada` | Portada (hero) | Básica | title (H1), sub, btn, imagen `portada` | — |
| `texto` | Sobre nosotros | Básica | menu, title, sub, body, imagen `texto` | párrafos separados por línea en blanco |
| `cta` | Llamado a la acción | **Pro** | title, sub, btn, imagen `cta` | — |
| `destacados` | Destacados | **Pro** | menu, title, sub, btn, body, imágenes `d0..d5` | `Nombre \| precio \| descripción` (máx. 6) |
| `fotos` | Galería | Básica | menu, title, sub, imágenes `foto0..` | — (6 fotos en Básica, 9 en Pro) |
| `carta` | Carta / catálogo | Básica | menu, title, sub, body | `# Grupo` y luego `Nombre \| precio \| descripción` |
| `horario` | Horario | Básica | menu, title, sub, body | `Día \| horas` (o `Cerrado`); resalta el día de hoy |
| `reservas` | Reservas | Básica | menu, title, sub | formulario: personas, hora, fecha, nombre, teléfono |
| `eventos` | Eventos | **Pro** | menu, title, sub, body | `Fecha \| Título \| descripción` |
| `equipo` | Equipo | **Pro** | menu, title, sub, body | `Nombre \| cargo` (avatar con iniciales) |
| `mapa` | Cómo llegar | Básica | menu, title, sub | usa `marca.dir`; botón a Google Maps |
| `contacto` | Contacto | Básica | menu, title, sub | usa los datos de `marca` + redes |

Reglas:
- Una sección se muestra si `on === true` **y** (`plan === "pro"` o la sección no es Pro).
- El **menú del encabezado** se genera solo, con las secciones visibles que tienen `menu` no vacío (la portada nunca aparece en él).
- Las secciones normales alternan fondo (`--w-fondo` / `--w-fondo-2`). La portada y el CTA no cuentan para esa alternancia.
- Sin imagen subida, cada bloque muestra un **fondo de respaldo con degradados de los colores de marca** (función `ph()`), nunca un hueco.

## 4. Encabezado

- **compacta:** fijo arriba (`position: sticky`), fondo del sitio con un 90 % de opacidad y desenfoque, línea inferior.
- **trans:** superpuesto a la portada, texto blanco y degradado negro arriba. Si la primera sección visible no es la portada, se usa `compacta`.
- **centrada:** logo centrado en una fila y el menú debajo.
- **Contenido:** logo (imagen o texto con nombre y lema en mayúsculas espaciadas), menú, selector ES·EN (solo Pro), botón de acción y hamburguesa.
- Por debajo de ~1040 px de ancho del contenedor, el menú se vuelve **hamburguesa** con un desplegable.

## 5. Pie de página

- **columnas:** nombre + frase + redes | "Visítanos" + dirección | "Contacto" + teléfono y correo.
- **simple:** todo centrado.
- Debajo: enlaces legales opcionales (aviso legal, privacidad, cookies) y `© año · nombre · crédito`.
- Color de fondo `--w-pie` derivado del secundario (ver §6).
- **Plan Pro:** botón flotante de WhatsApp (`position: sticky` al final del contenido, abajo a la derecha).

## 6. Paleta y derivación de colores

Cada color de marca (c1, c2, c3) genera su escala de forma automática:

```
base         = c
oscura       = mezcla(c, #000, 0.40)
clara        = mezcla(c, #fff, 0.35)
suave        = mezcla(c, #fff, 0.92)
suave-oscura = mezcla(c, fondo, 0.80)
sobre-c      = luminancia(c) > 0.42 ? #1c1b19 : #ffffff   // texto encima del color
```

Según el modo:
- `--w-c1-texto` = clara en modo oscuro, oscura en modo claro.
- `--w-c1-fondo` = suave-oscura en modo oscuro, suave en modo claro.
- `--w-pie`: en modo oscuro, mezcla(c2, #000, 0.5). En modo claro, c2 si ya es oscuro (luminancia < 0.2) o, si no, mezcla(c2, #000, 0.55). `--w-sobre-pie` se calcula por contraste.

**Neutros por defecto al cambiar de modo:**
- oscuro: fondo #121212, fondo2 #181818, tarjeta #1f1f1f, texto #f1ede6, tenue #a39d94, línea #2e2e2e
- claro: fondo #ffffff, fondo2 #f5f3ef, tarjeta #ffffff, texto #1c1b19, tenue #6b6760, línea #e6e2dc

**Variables CSS que emite el renderizador** (en el `style` del contenedor `.site`):
`--w-fondo, --w-fondo-2, --w-fondo-tarjeta, --w-texto, --w-tenue, --w-linea, --w-radio, --w-radio-btn, --w-radio-foto, --w-fuente, --w-fuente-titulo, --w-peso-titulo, --w-tracking-titulo, --w-c{1,2,3}, --w-sobre-c{1,2,3}, --w-c{1,2,3}-oscura, --w-c{1,2,3}-clara, --w-c{1,2,3}-suave, --w-c{1,2,3}-suave-oscura, --w-c1-texto, --w-c1-fondo, --w-pie, --w-sobre-pie`

## 7. Temas base (presets)

Al aplicar un tema se reemplazan `color`, `tipo` y `cab.estilo`. Después el cliente puede cambiar cada valor por separado.

| Tema | Modo | c1 | c2 | c3 | Fondo | Títulos | Peso | Tracking | Radios (tarj/btn/foto) | Encabezado |
|---|---|---|---|---|---|---|---|---|---|---|
| Nocturno | oscuro | #D98C3A | #8E2F3C | #e4ac71 | #121212 | Playfair Display | 500 | 0 | 12/8/10 | compacta |
| Marea | oscuro | #2BB3C0 | #0B2A3F | #F4D58D | #071c2a | Marcellus, H2 en mayúsculas | 400 | .04em | 18/999/18 | trans |
| Clásico claro | claro | #1F6FEB | #0F172A | #F59E0B | #ffffff | Montserrat | 800 | -.01em | 14/12/14 | compacta |
| Huerta | claro | #3F7D3A | #5C3A21 | #E9B949 | #fbfaf5 | DM Serif Display | 400 | 0 | 16/12/16 | centrada |

Neutros completos en el objeto `TEMAS` de la referencia. Fuentes desde Google Fonts (mapa `GF` con los pesos válidos de cada familia).

## 8. Editor (panel)

Pestañas: **Marca · Tema y colores · Tipografía · Encabezado · Secciones · Pie de página**.

- Cada campo está enlazado a una ruta del JSON (en la referencia: `data-k="secs.3.title"`). Cualquier cambio vuelve a renderizar la vista previa al momento.
- **Secciones:** interruptor de visibilidad, flechas ↑/↓ para reordenar, botón ✎ para desplegar sus campos. Las secciones Pro muestran una etiqueta "Pro" y quedan deshabilitadas en Básica.
- **Imágenes:** al subirlas se reducen en el cliente (máx. 1600 px, 600 px para el logo, JPEG 0.82). Los SVG se dejan intactos. **En producción hay que subirlas al almacenamiento del proyecto y guardar la URL**, no el data URI.
- **Barra superior:** selector de plan (Básica/Pro), vista Escritorio/Móvil (390 px), "Configuración JSON" (ver, copiar y pegar), "Copiar HTML" y "Restablecer" (con doble confirmación).
- **Vista previa responsive:** el CSS del sitio usa *container queries* (`container-type: inline-size` en `.site`), así que la vista móvil funciona dentro del editor sin iframe.

## 9. Publicación

- El HTML publicado = la salida del mismo renderizador + el CSS fijo del sitio + el `<link>` de Google Fonts + un script mínimo (hamburguesa y selección en los formularios). Ver `exportar()`.
- `<title>` = `nombre · lema`. `meta description` = la bajada de la portada.
- Subdominio por cliente: `<slug-del-nombre>.<dominio>` (en la referencia: `casabrasa.vloki.site`).
- Plan Pro, multipágina: se agrupan las secciones en páginas (Inicio, Carta, La casa, Eventos, Contacto), cada una con su ruta, más una versión `/en/`. **La referencia no lo implementa.** Hay que agregar el campo `pagina` a cada sección y el enrutado.

## 10. Seguridad y calidad

- **Todo texto del cliente se escapa** antes de insertarlo en HTML (función `esc()`). Las URLs de redes se construyen con `encodeURIComponent`.
- Los valores de color se limpian antes de escribirlos en `style`.
- El formulario de reservas de la vista previa no envía nada. En producción hay que conectarlo al backend de reservas del proyecto.
- Accesibilidad: botones de al menos 44 px, `aria-label` en los controles de icono, foco visible, contraste automático del texto sobre los colores de marca.

## 11. Criterios de aceptación

1. Un cliente nuevo parte de un tema y puede cambiar nombre, logo, colores, fuentes, secciones, encabezado y pie sin tocar código.
2. Cada cambio se ve en la vista previa al instante, en escritorio y en móvil.
3. Cambiar de plan oculta o muestra las secciones Pro y el selector de idioma, sin perder su contenido.
4. Reordenar o desactivar secciones actualiza también el menú del encabezado.
5. La configuración se guarda por cliente en el backend y se puede exportar e importar como JSON.
6. El sitio publicado es idéntico a la vista previa.

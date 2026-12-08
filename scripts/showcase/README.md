# Sitios de muestra (fase 16, D34) y demo del panel (fase 17, D35)

Son empresas ficticias con plan Pro.

**Sitios de muestra:** la landing los enseña en «Mira Servigo en acción».

| Nicho              | Slug             | Ciudad                    | Moneda | Carpeta SQL       |
| ------------------ | ---------------- | ------------------------- | ------ | ----------------- |
| Hotel              | `hotel-mirador`  | Valencia (Europe/Madrid)  | EUR    | `sql/hotel/`      |
| Lavadero de coches | `brillo-carwash` | Sevilla (Europe/Madrid)   | EUR    | `sql/lavadero/`   |
| Pastelería         | `dulce-arte`     | Medellín (America/Bogota) | COP    | `sql/pasteleria/` |

**Demo del panel:** no tiene sitio público. Se entra desde «Ver el panel por dentro» con una cuenta compartida, y se repone cada noche.

| Nicho                       | Slug            | Ciudad                 | Moneda | Carpeta SQL  |
| --------------------------- | --------------- | ---------------------- | ------ | ------------ |
| Centro de estética, 3 sedes | `aura-estetica` | Madrid (Europe/Madrid) | EUR    | `sql/panel/` |

## Archivos

| Archivo                       | Para qué                                                                                                                                                                                           |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sql/<nicho>/01-empresa.sql`  | La empresa: datos, ajustes de reserva, privacidad, fila en `platform_showcases`, sedes, redes, catálogo con fotos, complementos, descuento y campos de reserva. En el panel, también los usuarios. |
| `sql/<nicho>/02-diseno.sql`   | El diseño del sitio: colores de marca, logo y `site_config` con todas las secciones Pro.                                                                                                           |
| `sql/<nicho>/03-horarios.sql` | Los horarios: ventanas con RRULE y festivos.                                                                                                                                                       |
| `sql/<nicho>/04-reservas.sql` | Las reservas simuladas. En las muestras, unas 27, de hace 13 días a dentro de 13. En el panel, unas 2.400 de los últimos 6 meses, para el Inicio.                                                  |
| `sql/panel/00-reset.sql`      | Borra la demo del panel antes de recrearla. Lo usa el workflow `panel-demo-reset`.                                                                                                                 |
| `sources.json`                | Las fotos de Unsplash de cada sitio (licencia gratuita, sin Unsplash+) y los datos del logo.                                                                                                       |
| `prepare-images.mjs`          | Descarga y convierte las fotos: WebP ≤ 1600 px y ≤ 400 KB, más una miniatura de 400 px. Genera `images/`, `manifest.json` y `CREDITS.md`.                                                          |
| `upload-images.mjs`           | Sube las imágenes al bucket `media`; es idempotente. Con `--site X --prune`, además borra lo que no esté en el manifest.                                                                           |
| `showcase.test.ts`            | Prueba de Vitest: los hashes del manifest, que exista toda ruta del SQL y que `site_config` sea válido.                                                                                            |

Todos los scripts SQL son idempotentes. Usan ids fijos con un prefijo por empresa (5 hotel, 6 lavadero, 7 pastelería, 8 panel) e `insert … on conflict do update`. Los horarios y las reservas se borran y se vuelven a crear.

## Subir las imágenes

Se ejecuta desde la carpeta del repo y necesita dos datos:

- **La URL de la API:** solo el dominio, `https://<id>.supabase.co`. No sirve la del dashboard ni lleva `/rest/v1/` al final; el script avisa o lo corrige.
- **La secret key** (`sb_secret_…`): Dashboard → Project Settings → API Keys. Va solo en tu terminal, nunca en el repo ni en un chat.

En PowerShell:

```powershell
$env:SUPABASE_URL = "https://<id>.supabase.co"
$env:SUPABASE_SECRET_KEY = "<secret key>"
node scripts/showcase/upload-images.mjs
Remove-Item Env:SUPABASE_SECRET_KEY
```

En Git Bash:

```sh
SUPABASE_URL=https://<id>.supabase.co SUPABASE_SECRET_KEY=<secret key> node scripts/showcase/upload-images.mjs
```

En local, la URL es `http://127.0.0.1:54421` y la clave es el `SECRET_KEY` que muestra `pnpm exec supabase status`. Hay que volver a subirlas después de cada `pnpm db:reset`, porque el reset vacía el Storage.

## Local

`pnpm db:reset` ya carga los scripts `01`–`04` de cada carpeta (`supabase/config.toml` → `[db.seed]`). Para ejecutar uno suelto:

```sh
docker exec -i supabase_db_servigo psql -U postgres -v ON_ERROR_STOP=1 < scripts/showcase/sql/hotel/04-reservas.sql
```

Direcciones:

- **Sitios de muestra:** `http://hotel-mirador.localhost:5273`, `http://brillo-carwash.localhost:5273` y `http://dulce-arte.localhost:5273`.
- **Demo del panel:** entra desde el botón de `http://localhost:5273`.

## Producción

Sigue el runbook, §6: «Sitios de muestra» y «Demo del panel».

## Cambiar una foto

1. Cambia su id de Unsplash en `sources.json` y borra `images/<slug>/<key>.*`.
2. Ejecuta `node scripts/showcase/prepare-images.mjs`. La ruta de Storage cambia, porque lleva el hash.
3. Actualiza esa ruta en el SQL; `pnpm test` avisa de las que no existen.
4. Vuelve a subir las imágenes y a ejecutar el script afectado.

Añade las fotos nuevas al final de la lista de su sitio: el orden fija el uuid de cada imagen.

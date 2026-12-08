# Sitios de muestra (fase 16, D34)

Hay tres empresas ficticias con plan Pro, que la landing enseña en «Mira Servigo en acción»:

| Nicho              | Slug             | Ciudad                    | Moneda | Carpeta SQL       |
| ------------------ | ---------------- | ------------------------- | ------ | ----------------- |
| Hotel              | `hotel-mirador`  | Valencia (Europe/Madrid)  | EUR    | `sql/hotel/`      |
| Lavadero de coches | `brillo-carwash` | Sevilla (Europe/Madrid)   | EUR    | `sql/lavadero/`   |
| Pastelería         | `dulce-arte`     | Medellín (America/Bogota) | COP    | `sql/pasteleria/` |

## Archivos

| Archivo                       | Para qué                                                                                                                                                                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sql/<nicho>/01-empresa.sql`  | Configura la empresa y su sitio: datos, ajustes de reserva, privacidad, fila en `platform_showcases` (tope de 8 reservas por día), sede, redes, catálogo con fotos, complementos, descuento, campos de reserva y owner opcional. |
| `sql/<nicho>/02-diseno.sql`   | Diseño del sitio: colores de marca, logo y `site_config` con todas las secciones Pro.                                                                                                                                            |
| `sql/<nicho>/03-horarios.sql` | Horarios: ventanas con RRULE por servicio y festivos.                                                                                                                                                                            |
| `sql/<nicho>/04-reservas.sql` | Simulación de las primeras reservas: borra las de la muestra y crea unas 27, de hace 13 días a dentro de 13.                                                                                                                     |
| `sources.json`                | Fotos de Unsplash por sitio (licencia gratuita, sin Unsplash+) y datos del logo.                                                                                                                                                 |
| `prepare-images.mjs`          | Descarga y convierte las fotos (WebP ≤ 1600 px y ≤ 400 KB, más miniatura de 400 px). Genera `images/`, `manifest.json` y `CREDITS.md`.                                                                                           |
| `upload-images.mjs`           | Sube las imágenes al bucket `media` (idempotente).                                                                                                                                                                               |
| `showcase.test.ts`            | Vitest: hashes del manifest, que toda ruta del SQL exista y que `site_config` sea válido.                                                                                                                                        |

Todos los scripts SQL son idempotentes. Usan ids fijos con un prefijo por empresa (5 hotel, 6 lavadero, 7 pastelería) e `insert … on conflict do update`. Los horarios y las reservas se borran y se vuelven a crear.

## Local

`pnpm db:reset` ya carga los 12 scripts (`supabase/config.toml` → `[db.seed]`). Después, sube las imágenes:

```sh
SUPABASE_URL=http://127.0.0.1:54421 SUPABASE_SECRET_KEY=<SECRET_KEY de `pnpm exec supabase status`> \
  node scripts/showcase/upload-images.mjs
```

Para ejecutar un script suelto:

```sh
docker exec -i supabase_db_servigo psql -U postgres -v ON_ERROR_STOP=1 < scripts/showcase/sql/hotel/04-reservas.sql
```

Los sitios quedan en `http://hotel-mirador.localhost:5273`, `http://brillo-carwash.localhost:5273` y `http://dulce-arte.localhost:5273`.

## Producción

Sigue el runbook, §6 «Sitios de muestra».

## Cambiar una foto

1. Cambia su id de Unsplash en `sources.json` y borra `images/<slug>/<key>.*`.
2. Ejecuta `node scripts/showcase/prepare-images.mjs`. La ruta de Storage cambia, porque lleva el hash.
3. Actualiza esa ruta en el SQL; `pnpm test` avisa de las que no existen.
4. Vuelve a subir las imágenes y a ejecutar el script afectado.

Añade fotos nuevas al final de la lista de su sitio: el orden fija el uuid de cada imagen.

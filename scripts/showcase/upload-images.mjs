// Sube las imágenes de los sitios de muestra (fase 16, D34) al bucket `media`.
//
// Uso (las claves van por el entorno, nunca en el repo):
//   Local:       SUPABASE_URL=http://127.0.0.1:54421 SUPABASE_SECRET_KEY=<SECRET_KEY de `pnpm exec supabase status`> \
//                  node scripts/showcase/upload-images.mjs
//   Producción:  la URL del proyecto y su secret key (Dashboard → Project Settings → API Keys).
//   En PowerShell:
//     $env:SUPABASE_URL = "https://<id>.supabase.co"; $env:SUPABASE_SECRET_KEY = "<secret key>"
//     node scripts/showcase/upload-images.mjs
//   Opcional: --site hotel-mirador  para subir solo un sitio.
//   Opcional: --site aura-estetica --prune  borra además lo que no esté en el manifest (lo que
//             subieron los visitantes de la demo del panel; lo usa panel-demo-reset.yml).
//
// Es idempotente (upsert): repetirlo no duplica nada. Comprueba antes que cada archivo tenga el
// hash del manifest, porque la ruta de Storage lo incluye y los scripts SQL la usan tal cual.
// Sube como el panel (src/client/lib/media.ts): image/webp y caché de 1 año (rutas inmutables).
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const rawUrl = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!rawUrl || !key) {
  console.error('Faltan SUPABASE_URL y SUPABASE_SECRET_KEY en el entorno.');
  process.exit(1);
}

// Solo vale el origen de la API del proyecto (`https://<id>.supabase.co` o el local). Se quita
// cualquier ruta pegada de más (p. ej. `/rest/v1/`) y se rechaza la URL del dashboard.
let url;
try {
  const parsed = new URL(rawUrl.trim());
  if (parsed.hostname.endsWith('supabase.com')) {
    const id = /\/project\/([a-z0-9]+)/.exec(parsed.pathname)?.[1];
    throw new Error(
      `Esa es la URL del dashboard. Usa la de la API del proyecto${id ? `: https://${id}.supabase.co` : ' (https://<id>.supabase.co)'}.`,
    );
  }
  url = parsed.origin;
} catch (e) {
  console.error(e instanceof TypeError ? `SUPABASE_URL no es una URL válida: ${rawUrl}` : e.message);
  process.exit(1);
}
if (url !== rawUrl.trim().replace(/\/+$/, '')) console.log(`Usando ${url}`);
if (!key.startsWith('sb_secret_') && !key.startsWith('eyJ')) {
  console.error('SUPABASE_SECRET_KEY no parece la clave secreta (empieza por sb_secret_).');
  process.exit(1);
}
const siteArg = process.argv.indexOf('--site');
const only = siteArg > -1 ? process.argv[siteArg + 1] : null;

const manifest = JSON.parse(await readFile(join(ROOT, 'manifest.json'), 'utf8')).filter(
  (m) => !only || m.site === only,
);
if (manifest.length === 0) {
  console.error(only ? `No hay imágenes del sitio «${only}».` : 'El manifest está vacío.');
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const sha12 = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 12);

let failed = 0;
for (const m of manifest) {
  const main = await readFile(join(ROOT, m.file));
  if (sha12(main) !== m.hash) {
    console.error(`✗ ${m.file}: el hash no coincide con el manifest (vuelve a ejecutar prepare-images.mjs)`);
    failed++;
    continue;
  }
  const thumb = await readFile(join(ROOT, m.thumb));
  for (const [path, body] of [
    [m.path, main],
    [m.path.replace(/\.webp$/, '.thumb.webp'), thumb],
  ]) {
    const { error } = await supabase.storage
      .from('media')
      .upload(path, body, { contentType: 'image/webp', cacheControl: '31536000', upsert: true });
    if (error) {
      console.error(`✗ ${path}: ${error.message}`);
      failed++;
    }
  }
  if (!failed) console.log(`✓ ${m.site}/${m.key}`);
}

if (failed) {
  console.error(`${failed} errores.`);
  process.exit(1);
}
console.log(`Listo: ${manifest.length} imágenes (con sus miniaturas).`);

// --prune (con --site): borra de la carpeta de la empresa lo que no está en el manifest, es
// decir, lo que subieron los visitantes de la demo del panel (fase 17). Por la API de Storage:
// borrar filas de storage.objects por SQL dejaría los archivos.
if (process.argv.includes('--prune')) {
  if (!only) {
    console.error('--prune necesita --site <slug>.');
    process.exit(1);
  }
  const companyId = manifest[0].path.split('/')[0];
  const keep = new Set(manifest.flatMap((m) => [m.path, m.path.replace(/\.webp$/, '.thumb.webp')]));
  const bucket = supabase.storage.from('media');

  /** Archivos bajo `prefix`, recorriendo subcarpetas (las carpetas no tienen `id`). */
  async function listAll(prefix) {
    const out = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await bucket.list(prefix, { limit: 1000, offset });
      if (error) throw new Error(`${prefix}: ${error.message}`);
      for (const item of data) {
        const path = `${prefix}/${item.name}`;
        if (item.id === null) out.push(...(await listAll(path)));
        else out.push(path);
      }
      if (data.length < 1000) return out;
    }
  }

  const extra = (await listAll(companyId)).filter((p) => !keep.has(p));
  for (let i = 0; i < extra.length; i += 1000) {
    const { error } = await bucket.remove(extra.slice(i, i + 1000));
    if (error) {
      console.error(`✗ No se pudieron borrar archivos: ${error.message}`);
      process.exit(1);
    }
  }
  console.log(`Limpieza: ${extra.length} archivos ajenos al manifest borrados en ${companyId}/.`);
}

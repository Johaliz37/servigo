// Sube las imágenes de los sitios de muestra (fase 16, D34) al bucket `media`.
//
// Uso (las claves van por el entorno, nunca en el repo):
//   Local:       SUPABASE_URL=http://127.0.0.1:54421 SUPABASE_SECRET_KEY=<SECRET_KEY de `pnpm exec supabase status`> \
//                  node scripts/showcase/upload-images.mjs
//   Producción:  la URL del proyecto y su secret key (Dashboard → Project Settings → API Keys).
//   Opcional: --site hotel-mirador  para subir solo un sitio.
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
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error('Faltan SUPABASE_URL y SUPABASE_SECRET_KEY en el entorno.');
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

// Prepara las imágenes de los sitios de muestra (fase 16, D34). Se ejecuta una vez y su
// resultado se versiona: images/<slug>/*.webp, manifest.json y CREDITS.md.
//
// Uso: node scripts/showcase/prepare-images.mjs [--force]
//   Descarga cada foto de `sources.json` (Unsplash, licencia gratuita; descarta Unsplash+),
//   la convierte como el panel (D22): WebP ≤ 1600 px y ≤ 400 KB más miniatura de 400 px, y
//   genera el logo de cada sitio a partir de un SVG. Las descargas quedan en `.cache/`
//   (ignorada por git). Sin --force, no vuelve a convertir lo que ya existe.
//
// Cada imagen tiene un uuid fijo (prefijo de la empresa + «8» + orden) y su ruta en Storage es
// `{companyId}/{entity}/{uuid}-{sha256[0:12]}.webp` (src/shared/content.ts → mediaObjectPath).
// Los scripts SQL usan esas rutas: si cambias una foto, cambia su hash y hay que actualizar el SQL
// (la prueba `scripts/showcase/showcase.test.ts` lo vigila).
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = dirname(fileURLToPath(import.meta.url));
const CACHE = join(ROOT, '.cache');
const FORCE = process.argv.includes('--force');

const MAX_SIDE = 1600;
const THUMB_SIDE = 400;
const MAX_BYTES = 400 * 1024;
/** Objetivo más bajo que el máximo del panel: el repo es público y las imágenes se versionan. */
const TARGET_BYTES = 260 * 1024;
const THUMB_BYTES = 60 * 1024;

const sha12 = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 12);
const imageId = (companyId, n) => `${companyId[0]}8000000-0000-4000-a000-${String(n).padStart(12, '0')}`;

async function toWebp(input, side, target, max) {
  let last;
  for (const quality of [80, 72, 64, 56, 48]) {
    last = await sharp(input)
      .rotate()
      .resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 6 })
      .toBuffer();
    if (last.length <= target) return last;
  }
  if (last.length > max) throw new Error(`No baja de ${Math.round(max / 1024)} KB`);
  return last;
}

async function download(id) {
  const file = join(CACHE, `${id}.jpg`);
  if (existsSync(file)) return { buf: await readFile(file), meta: JSON.parse(await readFile(`${file}.json`, 'utf8')) };
  const info = await (await fetch(`https://unsplash.com/napi/photos/${id}`)).json();
  if (info.premium || info.plus || String(info.urls?.raw).includes('plus.unsplash')) {
    throw new Error(`${id} es Unsplash+ (de pago): elige otra foto`);
  }
  const res = await fetch(`${info.urls.raw}&w=2000&q=85&fm=jpg`);
  if (!res.ok) throw new Error(`${id}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const meta = { author: info.user.name, authorUrl: info.user.links.html, url: info.links.html };
  await mkdir(CACHE, { recursive: true });
  await writeFile(file, buf);
  await writeFile(`${file}.json`, JSON.stringify(meta));
  return { buf, meta };
}

/** Monograma cuadrado (logo y favicon): fondo de marca, inicial grande y una línea fina. */
function logoSvg({ text, bg, fg }) {
  const initial = text.trim()[0].toUpperCase();
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="${bg}"/>
  <circle cx="256" cy="256" r="178" fill="none" stroke="${fg}" stroke-width="10" opacity="0.55"/>
  <text x="256" y="262" text-anchor="middle" dominant-baseline="middle" font-family="Georgia, 'Times New Roman', serif"
    font-size="250" font-weight="700" fill="${fg}">${initial}</text>
</svg>`);
}

const { sites } = JSON.parse(await readFile(join(ROOT, 'sources.json'), 'utf8'));
const manifest = [];
const credits = [];

for (const site of sites) {
  const dir = join(ROOT, 'images', site.slug);
  await mkdir(dir, { recursive: true });
  const entries = [{ key: 'logo', entity: 'site', alt: `Logo de ${site.logo.text}` }, ...site.images];
  for (const [n, img] of entries.entries()) {
    const mainFile = join(dir, `${img.key}.webp`);
    const thumbFile = join(dir, `${img.key}.thumb.webp`);
    let meta = null;
    if (FORCE || !existsSync(mainFile)) {
      let source;
      if (img.key === 'logo') {
        source = await sharp(logoSvg(site.logo)).png().toBuffer();
      } else {
        const got = await download(img.unsplash);
        source = got.buf;
        meta = got.meta;
      }
      await writeFile(mainFile, await toWebp(source, MAX_SIDE, TARGET_BYTES, MAX_BYTES));
      await writeFile(thumbFile, await toWebp(source, THUMB_SIDE, THUMB_BYTES, THUMB_BYTES * 2));
      console.log(`✓ ${site.slug}/${img.key}`);
    } else if (img.unsplash) {
      meta = (await download(img.unsplash)).meta;
    }
    const main = await readFile(mainFile);
    const id = imageId(site.companyId, n);
    const hash = sha12(main);
    manifest.push({
      site: site.slug,
      key: img.key,
      entity: img.entity,
      file: `images/${site.slug}/${img.key}.webp`,
      thumb: `images/${site.slug}/${img.key}.thumb.webp`,
      id,
      hash,
      path: `${site.companyId}/${img.entity}/${id}-${hash}.webp`,
      alt: img.alt,
      ...(img.unsplash ? { unsplash: img.unsplash } : {}),
    });
    if (meta)
      credits.push(`| ${site.slug} | ${img.key} | [${meta.author}](${meta.authorUrl}) | [Unsplash](${meta.url}) |`);
  }
}

await writeFile(join(ROOT, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
await writeFile(
  join(ROOT, 'CREDITS.md'),
  `# Créditos de las fotos de los sitios de muestra

Todas las fotos son de [Unsplash](https://unsplash.com) y se usan con la
[licencia de Unsplash](https://unsplash.com/license) (uso comercial gratuito, sin atribución obligatoria;
la damos igual). Ninguna es de Unsplash+. Los logos son monogramas generados por \`prepare-images.mjs\`.
Archivo generado: no lo edites a mano.

| Sitio | Imagen | Autor | Foto |
|---|---|---|---|
${credits.join('\n')}
`,
);
console.log(`manifest.json: ${manifest.length} imágenes`);

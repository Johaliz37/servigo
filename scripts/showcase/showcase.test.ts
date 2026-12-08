// Fase 16 (D34): coherencia entre las imágenes versionadas, su manifest y los scripts SQL de
// los sitios de muestra. Si falla, vuelve a ejecutar prepare-images.mjs y actualiza las rutas
// del SQL (la ruta de Storage lleva el hash del archivo).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseSiteConfig } from '../../src/shared/site-builder/parse';

const ROOT = dirname(fileURLToPath(import.meta.url));

interface Entry {
  site: string;
  key: string;
  entity: string;
  file: string;
  thumb: string;
  id: string;
  hash: string;
  path: string;
  alt: string;
}
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8')) as Entry[];
const sources = JSON.parse(readFileSync(join(ROOT, 'sources.json'), 'utf8')) as {
  sites: { slug: string; companyId: string; images: unknown[] }[];
};
const sqlDir = join(ROOT, 'sql');
/** Carpeta de los scripts de cada sitio. */
const FOLDER: Record<string, string> = {
  'hotel-mirador': 'hotel',
  'brillo-carwash': 'lavadero',
  'dulce-arte': 'pasteleria',
  'aura-estetica': 'panel',
};
const sqlFiles = readdirSync(sqlDir).flatMap((d) =>
  readdirSync(join(sqlDir, d))
    .filter((f) => f.endsWith('.sql'))
    .map((f) => join(sqlDir, d, f)),
);

describe('imágenes de las muestras', () => {
  it('cada sitio tiene su logo y todas sus fotos en el manifest', () => {
    for (const site of sources.sites) {
      expect(manifest.filter((m) => m.site === site.slug)).toHaveLength(site.images.length + 1);
    }
  });

  it.each(manifest.map((m) => [`${m.site}/${m.key}`, m] as const))('%s: hash, ruta y tamaño', (_, m) => {
    const main = readFileSync(join(ROOT, m.file));
    expect(createHash('sha256').update(main).digest('hex').slice(0, 12)).toBe(m.hash);
    const site = sources.sites.find((s) => s.slug === m.site)!;
    expect(m.path).toBe(`${site.companyId}/${m.entity}/${m.id}-${m.hash}.webp`);
    // Como el panel (D22): principal ≤ 400 KB y miniatura aparte.
    expect(main.length).toBeLessThanOrEqual(400 * 1024);
    expect(statSync(join(ROOT, m.thumb)).size).toBeLessThanOrEqual(120 * 1024);
  });
});

describe('scripts SQL de las muestras', () => {
  const known = new Set(manifest.flatMap((m) => [m.path, m.path.replace(/\.webp$/, '.thumb.webp')]));

  it.each(sqlFiles.map((f) => [f.slice(sqlDir.length + 1), f]))('%s: toda ruta de imagen existe', (_, file) => {
    const sql = readFileSync(file, 'utf8');
    expect(sql).not.toMatch(/_HASH/);
    const paths = sql.match(/[0-9a-f-]{36}\/[a-z]+\/[0-9a-f-]{36}-[0-9a-f]{12}(?:\.thumb)?\.webp/g) ?? [];
    for (const p of paths) expect(known, p).toContain(p);
  });

  it.each(sources.sites.map((s) => [s.slug, s] as const))('%s: site_config válido y con sus imágenes', (_, site) => {
    const file = join(sqlDir, FOLDER[site.slug]!, '02-diseno.sql');
    const json = /\$json\$([\s\S]*?)\$json\$/.exec(readFileSync(file, 'utf8'))![1]!;
    const raw = JSON.parse(json) as { sections: { image: string | null; images: string[] }[] };
    const parsed = parseSiteConfig(raw, { companyId: site.companyId });
    // Ninguna imagen se pierde al leerla como el sitio publicado.
    const count = (s: { image: string | null; images: string[] }[]) =>
      s.reduce((n, x) => n + (x.image ? 1 : 0) + x.images.length, 0);
    expect(count(parsed.sections)).toBe(count(raw.sections));
    expect(count(raw.sections)).toBeGreaterThanOrEqual(9);
  });
});

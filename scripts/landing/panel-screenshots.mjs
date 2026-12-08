// Capturas del panel para la sección «Así se ve tu panel» de la landing (fase 17, D35).
// Entra a la demo del panel (Aura Estética) por el botón de la landing, como un visitante, y
// guarda WebP en src/client/features/platform/img/ (Vite las publica en /assets con hash).
//
// Requiere `pnpm db:start` (con seed), las imágenes subidas (scripts/showcase/upload-images.mjs)
// y `pnpm dev`. Mejor ejecutarlo con el centro abierto (de día) para que «Próximas de hoy» tenga
// citas. Uso: node scripts/landing/panel-screenshots.mjs
// En Windows sin Chromium de Playwright: PW_CHANNEL=msedge node scripts/landing/panel-screenshots.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';
import sharp from 'sharp';

const PLATFORM = 'http://localhost:5273';
const PANEL = 'http://aura-estetica.localhost:5273';
const OUT = 'src/client/features/platform/img';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});

async function enter(context) {
  const page = await context.newPage();
  await page.goto(`${PLATFORM}/`);
  await page.getByRole('button', { name: 'Ver el panel por dentro' }).click();
  await page.waitForURL(`${PANEL}/admin**`);
  await page.getByText('Panel de demostración').waitFor();
  return page;
}

/** Captura → WebP de `width` px de ancho (el doble de lo que ocupa en pantalla, para retina). */
async function save(page, name, width, clip) {
  // Que no quede nada cargando: ni peticiones ni esqueletos (KPI, gráficas diferidas).
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => !globalThis.document.querySelector('[data-slot="skeleton"]'), null, {
    timeout: 20_000,
  });
  await page.waitForTimeout(1200); // animaciones de las gráficas y fuentes
  const png = await page.screenshot({ type: 'png', ...(clip ? { clip } : {}) });
  const webp = await sharp(png).resize({ width, withoutEnlargement: true }).webp({ quality: 78, effort: 6 }).toBuffer();
  writeFileSync(`${OUT}/${name}.webp`, webp);
  console.log(`${OUT}/${name}.webp  ${Math.round(webp.length / 1024)} KB`);
}

// Escritorio, tema claro (como la landing), 1440×900 a 2x.
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  colorScheme: 'light',
  locale: 'es-ES',
});
const page = await enter(desktop);
// Sin el aviso de la demo: la captura muestra el panel como lo verá el cliente.
await page.addStyleTag({ content: '[role="status"]{display:none!important}' });

const shots = [
  ['panel-inicio', '/admin', null],
  ['panel-calendario', '/admin/calendario', null],
  ['panel-reservas', '/admin/reservas', null],
  ['panel-sitio', '/admin/sitio', null],
  ['panel-servicios', '/admin/catalogo/servicios', null],
];
for (const [name, path] of shots) {
  await page.goto(`${PANEL}${path}`);
  await page.addStyleTag({ content: '[role="status"]{display:none!important}' });
  await page.getByRole('heading').first().waitFor();
  await save(page, name, 1600);
}

// Inicio: la parte baja (mapa de calor, ocupación y sedes).
await page.goto(`${PANEL}/admin`);
await page.addStyleTag({ content: '[role="status"]{display:none!important}' });
await page.getByText('Comparación entre sedes').scrollIntoViewIfNeeded();
await page.getByText('Días y horas con más reservas').scrollIntoViewIfNeeded();
await save(page, 'panel-inicio-detalle', 1600);

// Móvil: el Inicio en un iPhone.
const mobile = await browser.newContext({ ...devices['iPhone 13'], colorScheme: 'light', locale: 'es-ES' });
const phone = await enter(mobile);
await phone.goto(`${PANEL}/admin`);
await phone.addStyleTag({ content: '[role="status"]{display:none!important}' });
await phone.getByRole('heading').first().waitFor();
await save(phone, 'panel-movil', 780);

await browser.close();

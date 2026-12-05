import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';

// Fase 14: plantillas del sitio público. Requiere `pnpm db:start` (con seed) y `pnpm dev`.
// demo empieza en «Clásica» y spa en «Elegante» (seed).
const DEMO = 'http://demo.localhost:5273';

test.describe.configure({ mode: 'serial' });

async function login(page: Page) {
  await page.goto(`${DEMO}/admin/login`);
  await page.getByLabel('Correo').fill('owner@demo.local');
  await page.getByLabel('Contraseña', { exact: true }).fill('Servigo123!');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(`${DEMO}/admin`);
}

async function chooseTemplate(page: Page, label: string) {
  await page.goto(`${DEMO}/admin/configuracion/empresa`);
  const group = page.getByRole('radiogroup', { name: 'Plantilla del sitio' });
  await group.getByText(label, { exact: true }).click();
  await expect(group.getByRole('radio', { name: new RegExp(`^${label} `) })).toBeChecked();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Cambios guardados')).toBeVisible();
}

/** Visitante nuevo (sin caché del navegador): ve la plantilla al instante gracias a la purga. */
async function visit(browser: Browser, path: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${DEMO}${path}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.waitForTimeout(400);
  return { page, close: () => context.close() };
}

/** Imagen generada en el navegador: mitad blanca y mitad con detalle (peor caso para el texto). */
async function makePng(page: Page, width: number, height: number): Promise<Buffer> {
  const dataUrl = await page.evaluate(
    ([w, h]) => {
      const c = document.createElement('canvas');
      c.width = w!;
      c.height = h!;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w!, h!);
      g.fillStyle = '#1f4e79';
      g.fillRect(w! / 2, 0, w! / 2, h!);
      g.fillStyle = '#f2a93b';
      g.font = `bold ${Math.round(h! * 0.5)}px Arial`;
      g.fillText('DEMO', w! * 0.05, h! * 0.7);
      return c.toDataURL('image/png');
    },
    [width, height],
  );
  return Buffer.from(dataUrl.split(',')[1]!, 'base64');
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function uploadImage(page: Page, label: string, width: number, height: number) {
  await page.locator(`input[type=file][aria-label="${label}"]`).setInputFiles({
    name: 'e2e.png',
    mimeType: 'image/png',
    buffer: await makePng(page, width, height),
  });
  const dialog = page.getByRole('dialog', { name: new RegExp(`Recortar ${escape(label)}`, 'i') });
  await dialog.getByRole('button', { name: 'Usar imagen', exact: true }).click();
  await expect(dialog).toBeHidden({ timeout: 30_000 });
}

async function seriousAxe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

test('el owner elige plantilla y el sitio la aplica, sin violaciones serias de axe', async ({ page, browser }) => {
  test.setTimeout(180_000);
  await login(page);

  try {
    for (const [label, template] of [
      ['Impacto', 'bold'],
      ['Fresca', 'fresh'],
      ['Elegante', 'elegant'],
    ] as const) {
      await test.step(`elegir ${label}`, () => chooseTemplate(page, label));
      for (const path of ['/', '/s/centro']) {
        const visitor = await visit(browser, path);
        // El HTML del Worker ya trae la plantilla (esqueleto) y React la mantiene.
        await expect(visitor.page.locator('.public-site')).toHaveAttribute('data-template', template);
        expect(await seriousAxe(visitor.page), `${template} ${path}`).toEqual([]);
        await visitor.close();
      }
    }
  } finally {
    await chooseTemplate(page, 'Clásica');
  }
  const visitor = await visit(browser, '/s/centro');
  await expect(visitor.page.locator('.public-site')).toHaveAttribute('data-template', 'classic');
  // Sección «Visítanos» con dirección y cómo llegar (fase 14).
  await expect(
    visitor.page.getByRole('region', { name: 'Visítanos' }).getByRole('link', { name: /Cómo llegar/ }),
  ).toBeVisible();
  await visitor.close();
});

test('logo horizontal y portada con cristal: el header oculta el nombre y el texto se lee', async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000);
  await login(page);
  await page.goto(`${DEMO}/admin/configuracion/empresa`);
  await uploadImage(page, 'Logo horizontal (opcional)', 900, 200);
  await uploadImage(page, 'Imagen de la portada', 1600, 900);
  await page.getByRole('group', { name: 'Texto sobre la imagen' }).getByText('Cristal oscuro', { exact: true }).click();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Cambios guardados')).toBeVisible();

  try {
    const home = await visit(browser, '/');
    // Header: solo el logo horizontal; el nombre sigue para lectores de pantalla.
    const banner = home.page.getByRole('banner');
    await expect(banner.locator('img.brand-wide')).toBeVisible();
    await expect(banner.getByRole('link', { name: 'Barbería Demo' })).toBeVisible();
    await expect(banner.getByText('Barbería Demo')).toHaveClass(/sr-only/);
    // Portada del inicio con cristal oscuro detrás del texto.
    await expect(home.page.locator('.hero [class~="bg-black/60"]')).toBeVisible();
    expect(await seriousAxe(home.page), 'inicio').toEqual([]);
    await home.close();

    // Sede sin imagen propia: usa la imagen de la portada de la empresa.
    const centro = await visit(browser, '/s/centro');
    await expect(centro.page.locator('.hero img').first()).toHaveAttribute('src', /\/company\//);
    expect(await seriousAxe(centro.page), 'sede').toEqual([]);
    await centro.close();
  } finally {
    await page.goto(`${DEMO}/admin/configuracion/empresa`);
    await page.getByRole('group', { name: 'Texto sobre la imagen' }).getByText('Directo', { exact: true }).click();
    await page.getByRole('button', { name: 'Quitar logo horizontal (opcional)' }).click();
    await page.getByRole('button', { name: 'Quitar imagen de la portada' }).click();
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByText('Cambios guardados')).toBeVisible();
  }
});

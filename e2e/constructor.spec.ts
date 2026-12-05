import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';

// Fase 14: constructor de sitios (/admin/sitio). Criterios de aceptación de la espec. §11.
// Requiere `pnpm db:start` (con seed) y `pnpm dev`. spa = plan Pro (tema Huerta); demo = Básica.
const DEMO = 'http://demo.localhost:5273';
const SPA = 'http://spa.localhost:5273';

test.describe.configure({ mode: 'serial' });

async function login(page: Page, origin: string, email: string) {
  await page.goto(`${origin}/admin/login`);
  await page.getByLabel('Correo').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('Servigo123!');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(`${origin}/admin`);
}

async function openEditor(page: Page, origin: string, email: string) {
  await login(page, origin, email);
  await page.getByRole('link', { name: 'Mi sitio web' }).click();
  await expect(page.getByRole('heading', { name: 'Mi sitio web', level: 1 })).toBeVisible();
}

/** Etiquetas del menú de la vista previa (también las ocultas tras la hamburguesa). */
const previewMenu = (page: Page) => page.getByTestId('site-preview').locator('#w-nav a').allTextContents();

/** Lo que ve un visitante nuevo, sin la caché del navegador del editor. */
async function visitor<T>(browser: Browser, url: string, read: (p: Page) => Promise<T>): Promise<T> {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(url);
  const value = await read(p);
  await ctx.close();
  return value;
}

test('editar, ver al instante, guardar y que el sitio publicado coincida; exportar e importar JSON', async ({
  page,
  browser,
}) => {
  await openEditor(page, SPA, 'owner@spa.local');

  // Respaldo de la configuración publicada (criterio 5): se restaura al final.
  await page.getByRole('button', { name: 'Configuración JSON' }).click();
  const dialog = page.getByRole('dialog', { name: 'Configuración JSON' });
  const original = await dialog.getByRole('textbox', { name: 'Configuración JSON' }).inputValue();
  expect(JSON.parse(original)).toMatchObject({ format: 'servigo-site', brand: { name: 'Spa Luna' } });
  await page.keyboard.press('Escape');

  try {
    // Criterio 1 y 2: el nombre y el tema cambian la vista previa al instante.
    await page.getByLabel('Nombre de la empresa').fill('Spa Luna Editado');
    const preview = page.getByTestId('site-preview');
    await expect(preview.locator('.w-logo b')).toHaveText('Spa Luna Editado');
    await page.getByRole('tab', { name: 'Tema y colores' }).click();
    await page.getByRole('button', { name: /^Nocturno/ }).click();
    await expect(preview.locator('.site')).toHaveClass(/mode-dark/);

    // Criterio 4: desactivar y reordenar secciones actualiza el menú.
    await page.getByRole('tab', { name: 'Secciones' }).click();
    expect(await previewMenu(page)).toContain('Horario');
    await page.getByRole('switch', { name: 'Mostrar Horario' }).click();
    await expect.poll(() => previewMenu(page)).not.toContain('Horario');
    const before = await previewMenu(page);
    await page.getByRole('button', { name: 'Subir Contacto' }).click();
    await expect.poll(() => previewMenu(page)).not.toEqual(before);
    const menu = await previewMenu(page);

    // Escritorio y móvil.
    await page.getByRole('button', { name: 'Móvil' }).click();
    await expect(preview.locator('.w-burger')).toBeVisible();
    await page.getByRole('button', { name: 'Escritorio' }).click();

    // Guardar: un visitante nuevo ve lo mismo que la vista previa (criterio 6).
    await page.getByRole('button', { name: 'Guardar', exact: true }).click();
    await expect(page.getByText('Sitio guardado')).toBeVisible();
    const published = await visitor(browser, `${SPA}/`, async (p) => {
      await expect(p.locator('.w-logo b')).toHaveText('Spa Luna Editado');
      return {
        menu: await p.locator('#w-nav a').allTextContents(),
        dark: await p.locator('.site').getAttribute('class'),
      };
    });
    expect(published.menu).toEqual([...menu]);
    expect(published.dark).toContain('mode-dark');
  } finally {
    // Importar el respaldo y guardar deja el seed como estaba.
    await page.getByRole('button', { name: 'Configuración JSON' }).click();
    const box = page
      .getByRole('dialog', { name: 'Configuración JSON' })
      .getByRole('textbox', { name: 'Configuración JSON' });
    await box.fill(original);
    await page.getByRole('button', { name: 'Aplicar cambios' }).click();
    await expect(page.getByTestId('site-preview').locator('.w-logo b')).toHaveText('Spa Luna');
    const save = page.getByRole('button', { name: 'Guardar', exact: true });
    if (await save.isEnabled()) {
      await save.click();
      await expect(page.getByText('Sitio guardado').last()).toBeVisible();
    }
  }
  expect(await visitor(browser, `${SPA}/`, (p) => p.locator('.w-logo b').textContent())).toBe('Spa Luna');
});

test('un JSON inválido no se aplica y explica el error', async ({ page }) => {
  await openEditor(page, SPA, 'owner@spa.local');
  await page.getByRole('button', { name: 'Configuración JSON' }).click();
  const dialog = page.getByRole('dialog', { name: 'Configuración JSON' });
  await dialog.getByRole('textbox', { name: 'Configuración JSON' }).fill('{"version": 1, "sections": 3');
  await dialog.getByRole('button', { name: 'Aplicar cambios' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('El texto no es un JSON válido.');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeDisabled();
});

test('plan Básica: las secciones Pro quedan bloqueadas en el editor y no salen en la vista previa', async ({
  page,
}) => {
  await openEditor(page, DEMO, 'owner@demo.local');
  await expect(page.getByText('Plan Básica')).toBeVisible();
  await page.getByRole('tab', { name: 'Secciones' }).click();
  await expect(page.getByRole('switch', { name: 'Mostrar Llamado a la acción' })).toBeDisabled();
  await expect(page.getByRole('switch', { name: 'Mostrar Servicios' })).toBeEnabled();
  await expect(page.getByTestId('site-preview').locator('[data-section="cta"]')).toHaveCount(0);
});

test('editor: 0 violaciones serias de axe', async ({ page }) => {
  await openEditor(page, SPA, 'owner@spa.local');
  await page.waitForTimeout(500);
  // La vista previa es el sitio público, que ya revisa fase13.spec.ts; aquí, el panel del editor.
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .exclude('[data-testid="site-preview"]')
    .analyze();
  const serious = result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  expect(serious).toEqual([]);
});

test('el superadmin cambia el plan en la consola: el editor y el sitio de la empresa lo reflejan al instante', async ({
  page,
  browser,
}) => {
  const platform = await browser.newContext();
  const admin = await platform.newPage();
  await admin.goto('http://localhost:5273/console/login');
  await admin.getByLabel('Correo').fill('superadmin@servigo.local');
  await admin.getByLabel('Contraseña', { exact: true }).fill('Servigo123!');
  await admin.getByRole('button', { name: 'Entrar' }).click();
  await expect(admin.getByRole('heading', { name: 'Empresas' })).toBeVisible();

  const setPlan = async (label: 'Pro' | 'Básica') => {
    const plan = admin.getByRole('combobox', { name: 'Plan del sitio de Barbería Demo' });
    await plan.click();
    await admin.getByRole('option', { name: label, exact: true }).click();
    await expect(admin.getByText(`Barbería Demo: plan ${label}`)).toBeVisible();
    await expect(plan).toHaveText(label);
  };

  try {
    await setPlan('Pro');
    // El dueño ve el plan Pro y puede activar las secciones Pro.
    await openEditor(page, DEMO, 'owner@demo.local');
    await expect(page.getByText('Plan Pro')).toBeVisible();
    await page.getByRole('tab', { name: 'Secciones' }).click();
    await expect(page.getByRole('switch', { name: 'Mostrar Llamado a la acción' })).toBeEnabled();
  } finally {
    await setPlan('Básica');
    await platform.close();
  }
  // De vuelta en Básica, el sitio no muestra secciones Pro (la caché pública se purgó).
  const proSections = await visitor(browser, `${DEMO}/s/centro`, async (p) => {
    await expect(p.getByRole('heading', { level: 1 })).toBeVisible();
    return p.locator('[data-section="cta"], [data-section="featured"], .w-wa').count();
  });
  expect(proSections).toBe(0);
});

test('los 4 temas: 0 violaciones serias de axe en el sitio (vista previa con el contenido real de spa)', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await openEditor(page, SPA, 'owner@spa.local');
  await page.getByRole('tab', { name: 'Tema y colores' }).click();
  const found: string[] = [];
  // La vista previa usa el mismo renderizador que el sitio publicado (criterio 6).
  for (const theme of ['Nocturno', 'Marea', 'Clásico claro', 'Huerta']) {
    await page.getByRole('button', { name: new RegExp(`^${theme}`) }).click();
    await page.waitForTimeout(300);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .include('[data-testid="site-preview"]')
      .analyze();
    for (const v of result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')) {
      found.push(`${theme} → ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
    }
  }
  expect(found).toEqual([]);
  // No se guarda nada: el borrador se descarta.
  await page.getByRole('button', { name: 'Descartar' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Descartar' }).click();
  await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeDisabled();
});

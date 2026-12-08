import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Criterios de aceptación de la fase 15. Requieren `pnpm db:start` (con seed) y `pnpm dev`.
const PASSWORD = 'Servigo123!';
const PLATFORM = 'http://localhost:5273';

async function consoleLogin(page: Page, next: string) {
  await page.goto(`${PLATFORM}/console/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Correo').fill('superadmin@servigo.local');
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

test('la landing muestra los planes en EUR y en COP según el país', async ({ page }) => {
  await page.goto(`${PLATFORM}/`);
  const plans = page.locator('#planes');
  await expect(plans.getByRole('heading', { name: 'Pro', exact: true })).toBeVisible();
  await expect(plans.getByText(/^39\s€$/)).toBeVisible();
  await plans.getByRole('button', { name: /Anual/ }).click();
  await expect(plans.getByText(/^390\s€$/)).toBeVisible();
  await expect(plans.getByRole('table')).toContainText('Miembros del equipo');
  await expect(plans.getByText('Puesta en marcha guiada')).toBeVisible();

  await page.goto(`${PLATFORM}/?pais=CO`);
  await expect(page.locator('#planes').getByText(/159\.000/)).toBeVisible();
});

test('la landing no tiene violaciones serias de accesibilidad', async ({ page }) => {
  await page.goto(`${PLATFORM}/`);
  await expect(page.locator('#planes')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
});

test('un visitante crea un demo y el superadmin lo amplía, formaliza y ve la solicitud', async ({ page }) => {
  const base = `e2e-${Date.now().toString(36)}`;
  await page.goto(`${PLATFORM}/`);
  await page.getByRole('button', { name: 'Prueba un demo gratis' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nombre de tu negocio').fill(`Negocio ${base}`);
  await dialog.getByLabel('Subdominio del demo').fill(base);
  await expect(dialog.getByText(`${base}-demo.localhost está disponible`)).toBeVisible();
  await dialog.getByLabel('Tu nombre').fill('Ana');
  await dialog.getByLabel('Correo').fill(`${base}@example.test`);
  await dialog.getByRole('checkbox').click();
  await dialog.getByRole('button', { name: `Crear ${base}-demo` }).click();
  await expect(dialog.getByRole('heading', { name: 'Tu demo está listo' })).toBeVisible();

  // El sitio del demo existe y es reservable.
  await page.goto(`http://${base}-demo.localhost:5273/`);
  await expect(page.getByRole('heading', { level: 1, name: `Negocio ${base}` })).toBeVisible();

  await consoleLogin(page, '/console/demos');
  const row = page.getByRole('row', { name: new RegExp(`${base}-demo`) });
  await expect(row).toContainText('Quedan 7 días');
  await row.getByRole('button', { name: /Acciones/ }).click();
  await page.getByRole('menuitem', { name: 'Ampliar días' }).click();
  await page.getByRole('button', { name: '+3', exact: true }).click();
  await page.getByRole('button', { name: 'Ampliar' }).click();
  await expect(row).toContainText('Quedan 10 días');

  await row.getByRole('button', { name: /Acciones/ }).click();
  await page.getByRole('menuitem', { name: 'Formalizar' }).click();
  await expect(page.getByLabel('Subdominio')).toHaveValue(base);
  await page.getByRole('button', { name: 'Formalizar' }).click();
  await expect(page.getByText(`Negocio ${base} ya es empresa`)).toBeVisible();

  await page.goto(`${PLATFORM}/console/solicitudes`);
  await page.getByRole('combobox', { name: 'Filtrar por estado' }).click();
  await page.getByRole('option', { name: 'Todas' }).click();
  await expect(page.getByRole('row', { name: new RegExp(`Negocio ${base}`) })).toContainText('Convertida');
});

test('una solicitud «Quiero mi empresa» llega a la consola', async ({ page }) => {
  const name = `Taller ${Date.now().toString(36)}`;
  await page.goto(`${PLATFORM}/?quiero=empresa`);
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nombre del negocio').fill(name);
  await dialog.getByLabel('Nombre', { exact: true }).fill('Luis');
  await dialog.getByLabel('Correo').fill('luis@example.test');
  await dialog.getByLabel('Teléfono o WhatsApp').fill('3001234567');
  await dialog.getByRole('checkbox', { name: /Autorizo/ }).click();
  await dialog.getByRole('button', { name: 'Enviar solicitud' }).click();
  await expect(dialog.getByRole('heading', { name: '¡Recibimos tu solicitud!' })).toBeVisible();

  await consoleLogin(page, '/console/solicitudes');
  await expect(page.getByRole('row', { name: new RegExp(name) })).toContainText('Nueva');
});

test('los formularios se pueden reintentar tras un error y conservan lo escrito al cerrarse', async ({ page }) => {
  // El POST se simula: no gasta el rate limit de la landing (3/min por IP) ni crea demos.
  const sent: unknown[] = [];
  await page.route('**/api/platform/demos', (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({
      status: 422,
      json: { error: 'business_rule', message: 'Ya tienes un demo activo con este correo' },
    });
  });

  const base = `e2r-${Date.now().toString(36)}`;
  await page.goto(`${PLATFORM}/`);
  await page.getByRole('button', { name: 'Prueba un demo gratis' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nombre de tu negocio').fill(`Negocio ${base}`);
  await dialog.getByLabel('Subdominio del demo').fill(base);
  await expect(dialog.getByText(`${base}-demo.localhost está disponible`)).toBeVisible();
  await dialog.getByLabel('Tu nombre').fill('Ana');
  await dialog.getByLabel('Correo').fill(`${base}@example.test`);
  await dialog.getByRole('checkbox').click();
  const submit = dialog.getByRole('button', { name: `Crear ${base}-demo` });
  await submit.click();
  await expect(dialog.getByText('Ya tienes un demo activo con este correo')).toBeVisible();

  // Tras el error el widget pide un token nuevo (cada token de Turnstile vale una vez) y se reintenta.
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1]).toMatchObject({ slug: base, turnstile: expect.any(String) });
  await page.keyboard.press('Escape');

  // «Quiero mi empresa»: cerrar sin querer no borra lo escrito.
  const lead = page.getByRole('button', { name: 'Quiero mi empresa con Servigo' }).first();
  await lead.click();
  await page.getByRole('dialog').getByLabel('Nombre del negocio').fill('Taller conservado');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await lead.click();
  await expect(page.getByRole('dialog').getByLabel('Nombre del negocio')).toHaveValue('Taller conservado');
});

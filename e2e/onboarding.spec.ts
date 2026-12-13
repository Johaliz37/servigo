import { expect, test, type Page } from '@playwright/test';

// Bienvenida y guías del panel. Requieren `pnpm db:start` (con seed) y `pnpm dev`. El resto de
// las pruebas no las ve: se apagan solas con `navigator.webdriver`, que aquí se desactiva.
const DEMO = 'http://demo.localhost:5273';
const SHOTS = process.env.ONBOARDING_SHOTS;

/** Captura (con ONBOARDING_SHOTS) cuando el foco termina de moverse. */
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
});

async function login(page: Page, email: string) {
  await page.goto(`${DEMO}/admin/login`);
  await page.getByLabel('Correo').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('Servigo123!');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(`${DEMO}/admin`);
}

/** El hueco iluminado abarca los elementos dados (con su aire alrededor). */
async function expectSpotlightOn(page: Page, ...selectors: string[]) {
  const spot = page.getByTestId('onboarding-spotlight');
  await expect(page.getByTestId('onboarding-wizard')).toHaveAttribute('data-target', 'on');
  await expect(async () => {
    const hole = (await spot.boundingBox())!;
    for (const sel of selectors) {
      const box = (await page.locator(sel).first().boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(hole.y - 1);
      expect(box.x).toBeGreaterThanOrEqual(hole.x - 1);
      expect(Math.min(box.y + box.height, 716)).toBeLessThanOrEqual(hole.y + hole.height + 1);
      expect(box.x + box.width).toBeLessThanOrEqual(hole.x + hole.width + 1);
    }
  }).toPass({ timeout: 5000 });
}

test('bienvenida la primera vez y guía de cada pantalla', async ({ page }) => {
  await login(page, 'owner@demo.local');
  const wizard = page.getByRole('dialog');

  // Bienvenida de Servigo y Roquintech.
  await expect(wizard.getByRole('heading', { name: '¡Te damos la bienvenida a tu panel!' })).toBeVisible();
  await expect(wizard).toContainText('Servigo');
  await expect(wizard).toContainText('Roquintech');
  await shot(page, 'bienvenida-1');
  await wizard.getByRole('button', { name: 'Siguiente' }).click();
  await expect(wizard.getByRole('heading', { name: 'Lo que ganas con tu panel' })).toBeVisible();
  await shot(page, 'bienvenida-2');
  await wizard.getByRole('button', { name: 'Siguiente' }).click();
  await expect(wizard.getByRole('heading', { name: 'Lo que puedes hacer aquí' })).toBeVisible();
  await expect(wizard).toContainText('Miembros');
  await shot(page, 'bienvenida-3');
  await wizard.getByRole('button', { name: 'Siguiente' }).click();
  await expect(wizard.getByRole('heading', { name: 'Tus primeros pasos' })).toBeVisible();
  await shot(page, 'bienvenida-4');
  await wizard.getByRole('button', { name: 'Empezar' }).click();

  // Al terminar, la guía de Inicio.
  await expect(wizard).toContainText('Guía · Inicio');
  await shot(page, 'guia-inicio');
  await page.keyboard.press('Escape');
  await expect(wizard).toBeHidden();

  // Otra pantalla del menú: su guía se abre sola una vez.
  await page.getByRole('link', { name: 'Sedes' }).click();
  await expect(wizard).toContainText('Guía · Sedes');
  for (let i = 0; i < 3; i++) await wizard.getByRole('button', { name: 'Siguiente' }).click();
  await wizard.getByRole('button', { name: 'Entendido' }).click();
  await expect(wizard).toBeHidden();

  // Cada paso ilumina su zona: en Reservas, la bandeja, luego los filtros y luego las acciones.
  await page.locator('a[href="/admin/reservas"]').click();
  await expect(wizard).toContainText('Guía · Reservas');
  await expectSpotlightOn(page, '[data-tour="bookings-table"]');
  await shot(page, 'foco-reservas-1');
  await wizard.getByRole('button', { name: 'Siguiente' }).click();
  await expectSpotlightOn(page, '[data-tour="bookings-tabs"]', '[data-tour="bookings-filters"]');
  await shot(page, 'foco-reservas-2');
  await wizard.getByRole('button', { name: 'Siguiente' }).click();
  await wizard.getByRole('button', { name: 'Siguiente' }).click();
  await expectSpotlightOn(page, '[data-tour="page-actions"]');
  await shot(page, 'foco-reservas-4');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Sedes' }).click();

  // Ni la bienvenida ni las guías vistas vuelven al recargar.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sedes', exact: true })).toBeVisible();
  await expect(wizard).toBeHidden();

  // El botón «Guía» la reabre cuando se quiera.
  await page.getByRole('button', { name: 'Guía de esta pantalla' }).click();
  await expect(wizard).toContainText('Guía · Sedes');
  await page.keyboard.press('Escape');

  // Las subpantallas no traen guía propia.
  await page.goto(`${DEMO}/admin/reservas/nueva`);
  await expect(page.getByRole('heading', { name: 'Nueva reserva' })).toBeVisible();
  await expect(wizard).toBeHidden();
  await expect(page.getByRole('button', { name: 'Guía de esta pantalla' })).toHaveCount(0);

  // «No abrir las guías solas» las apaga.
  await page.goto(`${DEMO}/admin/clientes`);
  await expect(wizard).toContainText('Guía · Clientes');
  await wizard.getByRole('button', { name: 'No abrir las guías solas' }).click();
  await page.getByRole('link', { name: 'Productos' }).click();
  await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible();
  await expect(wizard).toBeHidden();

  // La bienvenida se puede volver a ver desde el menú de usuario.
  await page.getByRole('button', { name: /owner@demo\.local/ }).click();
  await page.getByRole('menuitem', { name: 'Ver bienvenida' }).click();
  await expect(wizard.getByRole('heading', { name: '¡Te damos la bienvenida a tu panel!' })).toBeVisible();
});

test('el personal solo ve en la bienvenida lo que puede usar', async ({ page }) => {
  await login(page, 'staff@demo.local');
  const wizard = page.getByRole('dialog');
  await expect(wizard.getByRole('heading', { name: '¡Te damos la bienvenida a tu panel!' })).toBeVisible();
  await wizard.getByRole('button', { name: 'Siguiente' }).click();
  await wizard.getByRole('button', { name: 'Siguiente' }).click();
  await expect(wizard).toContainText('Calendario');
  await expect(wizard).not.toContainText('Miembros');
  await expect(wizard).not.toContainText('Mi sitio web');
});

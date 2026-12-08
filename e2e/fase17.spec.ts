import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Criterios de aceptación de la fase 17 (D35): demo del panel «Aura Estética». Requieren
// `pnpm db:start` (con seed, que carga scripts/showcase/sql/panel) y `pnpm dev`.
const PLATFORM = 'http://localhost:5273';
const PANEL = 'http://aura-estetica.localhost:5273';

/** Variable del `.env.local` de la app (la API local de Supabase y su clave publicable). */
function localEnv(name: string): string {
  const line = readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${name}=`));
  return line?.slice(name.length + 1).trim() ?? '';
}
const SUPABASE_URL = localEnv('VITE_SUPABASE_URL') || 'http://127.0.0.1:54421';
const PUBLISHABLE_KEY = localEnv('VITE_SUPABASE_PUBLISHABLE_KEY');

test('la landing promociona el panel con capturas por pestañas y su botón', async ({ page }) => {
  await page.goto(`${PLATFORM}/`);
  const section = page.locator('#panel');
  await expect(section.getByRole('heading', { name: 'Todo tu negocio en un solo panel' })).toBeVisible();
  const tabs = section.getByRole('tab');
  await expect(tabs).toHaveCount(6);
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  await expect(section.getByRole('tabpanel').getByRole('img').first()).toHaveAttribute('alt', /Inicio del panel/);

  // Teclado: la flecha lleva a la siguiente pestaña y cambia la captura.
  await tabs.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.nth(1)).toBeFocused();
  await tabs.nth(4).click();
  await expect(section.getByRole('tabpanel').getByRole('img').first()).toHaveAttribute('alt', /Editor del sitio/);

  await expect(section.getByRole('button', { name: 'Ver el panel por dentro' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include('#panel').analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
});

test('desde la landing se entra al panel de la demo, con el Inicio lleno de datos', async ({ page }) => {
  await page.goto(`${PLATFORM}/`);
  await page.getByRole('button', { name: 'Ver el panel por dentro' }).click();
  await page.waitForURL(`${PANEL}/admin**`);

  await expect(page.getByText('Panel de demostración de Aura Estética.')).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Hola/ })).toBeVisible();
  // KPI con cifras y comparación entre las 3 sedes.
  await expect(page.getByText('Ingresos esperados')).toBeVisible();
  await expect(page.getByText(/vs\. periodo anterior/).first()).toBeVisible();
  await expect(page.getByText('Comparación entre sedes')).toBeVisible({ timeout: 15_000 });
  for (const sede of ['Aura Salamanca', 'Aura Chamberí', 'Aura Pozuelo']) {
    await expect(page.getByText(sede).first()).toBeVisible();
  }
  // Sin sitio público ni cambio de contraseña.
  await expect(page.getByRole('link', { name: 'Ver sitio público' })).toHaveCount(0);
});

test('la demo no tiene sitio público: las páginas llevan al panel', async ({ page }) => {
  await page.goto(`${PANEL}/s/salamanca`);
  await expect(page).toHaveURL(new RegExp(`${PANEL}/admin`));
});

test('en Miembros no se puede invitar ni quitar a nadie', async ({ page }) => {
  await page.goto(`${PLATFORM}/`);
  await page.getByRole('button', { name: 'Ver el panel por dentro' }).click();
  await page.waitForURL(`${PANEL}/admin**`);
  await expect(page.getByText('Panel de demostración de Aura Estética.')).toBeVisible();
  await page.goto(`${PANEL}/admin/configuracion/miembros`);
  await expect(page.getByText('En la demostración no se puede invitar ni quitar miembros.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Invitar' })).toHaveCount(0);
});

test('cerrar sesión en una pestaña no echa a los demás visitantes', async ({ browser }) => {
  const enter = async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${PLATFORM}/`);
    await page.getByRole('button', { name: 'Ver el panel por dentro' }).click();
    await page.waitForURL(`${PANEL}/admin**`);
    await expect(page.getByText('Panel de demostración de Aura Estética.')).toBeVisible();
    return { context, page };
  };
  const a = await enter();
  const b = await enter();

  await a.page.getByRole('button', { name: /visitante@aura-estetica.example/ }).click();
  await a.page.getByRole('menuitem', { name: 'Cerrar sesión' }).click();
  await a.page.waitForURL(/\/admin\/login/);

  // La sesión de B se sigue pudiendo renovar: un signOut global habría revocado su refresh token.
  const refreshToken = await b.page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith('-auth-token'));
    return key
      ? (JSON.parse(localStorage.getItem(key) ?? '{}') as { refresh_token?: string }).refresh_token
      : undefined;
  });
  expect(refreshToken).toBeTruthy();
  const res = await b.page.request.post(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    headers: { apikey: PUBLISHABLE_KEY },
    data: { refresh_token: refreshToken },
  });
  expect(res.status()).toBe(200);
  await a.context.close();
  await b.context.close();
});

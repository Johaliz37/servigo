import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Criterios de aceptación de la fase 16 (D34). Requieren `pnpm db:start` (con seed, que carga
// scripts/showcase/sql) y `pnpm dev`. Las imágenes no hacen falta: sin subirlas, las tarjetas
// y el sitio se ven igual salvo las fotos. El tope diario de reservas lo cubre
// supabase/tests/fase16_showcases.test.sql.
const PLATFORM = 'http://localhost:5273';

test('la landing enseña los 3 sitios de muestra y enlaza a cada uno', async ({ page }) => {
  await page.goto(`${PLATFORM}/`);
  const section = page.locator('#ejemplos');
  await expect(section.getByRole('heading', { name: 'Mira Servigo en acción' })).toBeVisible();
  for (const [name, slug] of [
    ['Hotel Mirador del Turia', 'hotel-mirador'],
    ['Brillo Car Wash', 'brillo-carwash'],
    ['Dulce Arte Pastelería', 'dulce-arte'],
  ] as const) {
    await expect(section.getByRole('heading', { name })).toBeVisible();
    await expect(section.getByRole('link', { name: new RegExp(`Ver sitio de ${name}`) })).toHaveAttribute(
      'href',
      `http://${slug}.localhost:5273`,
    );
  }
  await expect(
    page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Ejemplos' }),
  ).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).include('#ejemplos').analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
});

test('un sitio de muestra avisa que es de ejemplo y no se indexa', async ({ page }) => {
  await page.goto('http://hotel-mirador.localhost:5273/');
  await expect(page.getByRole('heading', { name: 'Despierta frente al jardín del Turia' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

  const bar = page.getByRole('complementary', { name: 'Sitio de ejemplo' });
  await expect(bar).toContainText('Las reservas son de prueba');
  await expect(bar.getByRole('link', { name: /Crea el tuyo/ })).toHaveAttribute('href', `${PLATFORM}/`);
  await bar.getByRole('button', { name: 'Cerrar aviso' }).click();
  await expect(bar).toBeHidden();
});

test('una empresa normal no muestra el aviso de ejemplo', async ({ page }) => {
  await page.goto('http://spa.localhost:5273/');
  await expect(page.locator('main')).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Sitio de ejemplo' })).toHaveCount(0);
});

test('el hotel de muestra ofrece un único check-in diario, a las 15:00', async ({ page }) => {
  // Desde el navegador: el DNS de Node no resuelve `*.localhost`.
  await page.goto('http://hotel-mirador.localhost:5273/');
  const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const url =
    `/api/public/slots?branch=51000000-0000-4000-a000-000000000001` +
    `&service=52000000-0000-4000-a000-000000000001&from=${day(3)}&to=${day(9)}`;
  const { days } = await page.evaluate(async (u) => {
    const res = await fetch(u);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as { days: { slots: { start: string }[] }[] };
  }, url);
  const withSlots = days.filter((d) => d.slots.length > 0);
  expect(withSlots.length).toBeGreaterThan(0);
  for (const d of withSlots) {
    expect(d.slots).toHaveLength(1);
    const local = new Intl.DateTimeFormat('es-ES', {
      timeZone: 'Europe/Madrid',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(d.slots[0]!.start));
    expect(local).toBe('15:00');
  }
});

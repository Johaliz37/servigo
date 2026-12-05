import { expect, test, type Page } from '@playwright/test';

// Fases 09 y 14: sitio público hecho con el constructor. Requiere `pnpm db:start` (con seed) y
// `pnpm dev`. demo = 2 sedes (Centro con 3 servicios, 2 patrocinadores y las redes de la empresa),
// plan Básica y configuración por defecto; spa = 1 sede, plan Pro, tema Huerta.
const DEMO = 'http://demo.localhost:5273';
const SPA = 'http://spa.localhost:5273';
const CORTE = '30000000-0000-4000-a000-000000000001';

test.describe.configure({ mode: 'serial' });

/** Posición vertical de cada sección marcada con `data-section`, en orden de aparición. */
async function sectionOrder(page: Page): Promise<string[]> {
  const order = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-section]')]
      .map((el) => ({ name: el.dataset.section!, top: el.getBoundingClientRect().top + window.scrollY }))
      .sort((a, b) => a.top - b.top)
      .map((s) => s.name),
  );
  // «Sobre nosotros» aparece o no según si fase05.spec.ts ya guardó la configuración de demo
  // desde el constructor (que trae el texto de «Acerca de»): no cuenta para el orden.
  return order.filter((name) => name !== 'about');
}

test(
  'empresa con 2 sedes: elige sede y ve sus secciones en el orden del constructor',
  { tag: '@mobile' },
  async ({ page }) => {
    // demo no ha usado el constructor: secciones por defecto en el plan Básica.
    await page.goto(`${DEMO}/`);
    await expect(page.getByRole('heading', { level: 1, name: 'Barbería Demo' })).toBeVisible();
    // Sin sede de contexto, el inicio muestra las secciones generales y las sedes.
    expect(await sectionOrder(page)).toEqual(['hero', 'branches', 'contact', 'footer']);
    const cards = page.getByRole('region', { name: 'Elige tu sede' }).getByRole('link');
    await expect(cards).toHaveCount(2);

    await cards.filter({ hasText: 'Sede Centro' }).click();
    await expect(page).toHaveURL(`${DEMO}/s/centro`);

    // Portada de la sede (con varias sedes, su título y subtítulo propios) y botón de reserva.
    await expect(page.getByRole('heading', { level: 1, name: 'Sede Centro' })).toBeVisible();
    await expect(page.getByText('Lunes a sábado')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Reservar cita' }).first()).toHaveAttribute(
      'href',
      '/s/centro/reservar',
    );
    // Carrusel con los 3 servicios.
    const carousel = page.getByRole('region', { name: 'Carrusel de servicios' });
    await expect(carousel.getByRole('group', { name: /de 3:/ })).toHaveCount(3);
    await expect(carousel.getByRole('heading', { name: 'Corte de cabello' })).toBeVisible();
    // Patrocinadores, redes de la empresa en Contacto y pie.
    await expect(page.getByRole('region', { name: 'Nos acompañan' }).getByRole('listitem')).toHaveCount(2);
    const contact = page.getByRole('region', { name: 'Contacto' });
    await expect(contact.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
      'href',
      'https://instagram.com/barberiademo',
    );
    await expect(page.getByRole('contentinfo')).toContainText('Hecho con Servigo');
    // Las secciones Pro (destacados, CTA) no salen en Básica.
    expect(await sectionOrder(page)).toEqual([
      'hero',
      'services',
      'products',
      'booking',
      'sponsors',
      'branches',
      'map',
      'contact',
      'footer',
    ]);
    // El menú se arma con las secciones visibles (en móvil está detrás de la hamburguesa).
    await expect(page.locator('#w-nav a', { hasText: 'Servicios' })).toHaveAttribute('href', '#s-services');

    // Selector de sede del encabezado.
    await page.getByRole('button', { name: /cambiar de sede/ }).click();
    await page
      .getByRole('banner')
      .getByRole('link', { name: /Sede Norte/ })
      .click();
    await expect(page).toHaveURL(`${DEMO}/s/norte`);
    // Norte tiene redes propias (seed): reemplazan a las de la empresa.
    await expect(page.getByRole('region', { name: 'Contacto' }).getByRole('listitem')).toHaveCount(1);
    // Norte no tiene patrocinadores: la sección no aparece.
    await expect(page.getByRole('region', { name: 'Nos acompañan' })).toHaveCount(0);
  },
);

test('empresa con 1 sede: el inicio es la página completa (Pro, tema Huerta)', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(`${SPA}/`);
  await expect(page).toHaveURL(`${SPA}/`);
  await expect(page.getByRole('heading', { level: 1, name: 'Un respiro en medio de la ciudad' })).toBeVisible();
  // Sin selector de sede con una sola.
  await expect(page.getByRole('button', { name: /cambiar de sede/ })).toHaveCount(0);
  // Secciones Pro del seed (CTA, equipo) y el horario con el día de hoy.
  await expect(page.getByRole('region', { name: 'Regala una tarde de calma' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Nuestro equipo' }).getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('region', { name: 'Horario' })).toContainText('Hoy');
  // Descuento vigente: precio final, base tachado y fecha límite.
  const masaje = page
    .getByRole('region', { name: 'Nuestros servicios' })
    .getByRole('article')
    .filter({ hasText: 'Masaje relajante' });
  await expect(masaje).toContainText('$ 102.000');
  await expect(masaje).toContainText('−15 % · Hasta el');
  // Pro: botón flotante de WhatsApp (en móvil lo reemplaza la barra de reserva, que también lo trae).
  await expect(page.locator('a.w-wa')).toHaveAttribute('href', /wa\.me/);
});

test('ficha de servicio: detalles, complementos y meta para compartir', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(`${DEMO}/s/centro`);
  await page
    .getByRole('region', { name: 'Nuestros servicios' })
    .getByRole('link', { name: /^Corte de cabello/ })
    .click();
  await expect(page).toHaveURL(`${DEMO}/s/centro/servicios/${CORTE}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Corte de cabello' })).toBeVisible();
  await expect(page.getByRole('term').filter({ hasText: 'Incluye' })).toBeVisible();
  const addons = page.getByRole('region', { name: 'Complementos' });
  await expect(addons.getByRole('link')).toHaveCount(2);
  await expect(page).toHaveTitle('Corte de cabello · Barbería Demo');

  // El HTML que recibe WhatsApp ya trae el título del servicio (HTMLRewriter).
  const html = (await (await page.goto(`${DEMO}/s/centro/servicios/${CORTE}`))?.text()) ?? '';
  expect(html).toContain('<meta property="og:title" content="Corte de cabello · Barbería Demo">');
  expect(html).toContain('<meta property="og:description" content="Corte a tijera o máquina">');

  // Ruta con el tipo equivocado o sede inexistente → 404.
  const wrong = await page.goto(`${DEMO}/s/centro/productos/${CORTE}`);
  expect(wrong?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Este producto no está disponible' })).toBeVisible();
  const missing = await page.goto(`${DEMO}/s/no-existe`);
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Esta sede no existe' })).toBeVisible();
});

test('«Acerca de», robots.txt y sitemap.xml', async ({ page }) => {
  // «Acerca de» se retira en la etapa 6 del constructor; mientras, la página sigue en su ruta.
  await page.goto(`${DEMO}/acerca`);
  // El texto lo edita la E2E de la fase 05: basta con que la sección visible aparezca.
  await expect(page.getByRole('heading', { level: 1, name: 'Acerca de Barbería Demo' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('region')).toHaveCount(1);

  const robots = (await (await page.goto(`${DEMO}/robots.txt`))?.text()) ?? '';
  expect(robots).toContain(`Sitemap: ${DEMO}/sitemap.xml`);
  const sitemap = (await (await page.goto(`${DEMO}/sitemap.xml`))?.text()) ?? '';
  expect(sitemap).toContain(`${DEMO}/s/norte`);
  expect(sitemap).toContain(`${DEMO}/s/centro/servicios/${CORTE}`);
});

test('ocultar un patrocinador en el panel: un visitante nuevo lo deja de ver al instante (purga)', async ({
  page,
  browser,
}) => {
  /** Visitante sin sesión ni caché del navegador: lo que ve sale de la caché del edge. */
  const visitorSponsors = async () => {
    const context = await browser.newContext();
    const visitor = await context.newPage();
    await visitor.goto(`${DEMO}/s/centro`);
    await expect(visitor.getByRole('heading', { level: 1, name: 'Sede Centro' })).toBeVisible();
    const names = await visitor.getByRole('region', { name: 'Nos acompañan' }).getByRole('listitem').allInnerTexts();
    await context.close();
    // La tarjeta sin logo muestra la inicial antes del nombre.
    return names.map((n) => n.trim().split('\n').pop()!.trim());
  };

  // Primera visita: la sede queda en la caché pública (60 s).
  expect(await visitorSponsors()).toEqual(['Navajas Pro', 'Café del Barrio']);

  await page.goto(`${DEMO}/admin/login`);
  await page.getByLabel('Correo').fill('owner@demo.local');
  await page.getByLabel('Contraseña', { exact: true }).fill('Servigo123!');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(`${DEMO}/admin`);

  const setVisible = async (visible: boolean) => {
    await page.goto(`${DEMO}/admin/contenido/patrocinadores`);
    const toggle = page.getByRole('switch', { name: 'Navajas Pro visible' });
    await expect(toggle).toBeVisible();
    if ((await toggle.isChecked()) !== visible) {
      const purge = page.waitForResponse((r) => r.url().endsWith('/api/admin/purge-public'));
      await toggle.click();
      expect((await purge).status()).toBe(204);
    }
  };

  try {
    await setVisible(false);
    // Sin purga seguiría saliendo durante 60 s.
    expect(await visitorSponsors()).toEqual(['Café del Barrio']);
  } finally {
    await setVisible(true);
  }
  expect(await visitorSponsors()).toEqual(['Navajas Pro', 'Café del Barrio']);
});

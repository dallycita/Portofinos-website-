import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import { preview } from 'vite';

const engines = { chromium, firefox, webkit };
const selected = (process.env.PORTOFINO_QA_ENGINES || 'chromium,firefox,webkit').split(
  ','
);
const resultsDir = resolve(process.env.PORTOFINO_QA_OUTPUT || 'artifacts/responsive');
const viewports = [
  ['telefono-320', 320, 640, true],
  ['telefono-360', 360, 740, true],
  ['telefono-375', 375, 667, true],
  ['telefono-390', 390, 844, true],
  ['telefono-393', 393, 852, true],
  ['telefono-414', 414, 896, true],
  ['telefono-430', 430, 932, true],
  ['telefono-horizontal', 844, 390, true],
  ['telefono-corto-horizontal', 640, 320, true],
  ['tablet-600', 600, 960, true],
  ['ipad-mini', 744, 1133, true],
  ['tablet-768', 768, 1024, true],
  ['android-tablet', 800, 1280, true],
  ['android-horizontal', 1280, 800, true],
  ['ipad', 820, 1180, true],
  ['ipad-834', 834, 1194, true],
  ['tablet-900', 900, 1280, true],
  ['ipad-1024', 1024, 768, true],
  ['ipad-horizontal', 1194, 834, true],
  ['laptop', 1280, 720],
  ['laptop-1366', 1366, 768],
  ['ipad-1366', 1366, 1024, true],
  ['escritorio', 1440, 900],
  ['escritorio-1536', 1536, 864],
  ['escritorio-1920', 1920, 1080],
  ['escritorio-2560', 2560, 1440],
  ['escritorio-3840', 3840, 2160],
];
const representative = new Set([
  'escritorio',
  'ipad',
  'ipad-horizontal',
  'android-tablet',
  'android-horizontal',
  'telefono-390',
  'telefono-horizontal',
]);
const cases = process.env.PORTOFINO_QA_CASES?.split(',');

async function checkWidth(page, width) {
  const size = await page.evaluate(() => ({
    root: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  assert(size.scroll <= width + 1 && size.viewport <= width + 1, JSON.stringify(size));
  return size;
}

async function open(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('#contacto').waitFor({ state: 'attached' });
  await page.evaluate(() =>
    Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 1200))])
  );
}

async function scroll(page, selector, offset = 0) {
  await page
    .locator(selector)
    .first()
    .evaluate((element, shift) => {
      window.scrollTo({
        top: scrollY + element.getBoundingClientRect().top + shift,
        behavior: 'instant',
      });
    }, offset);
}

async function capture(page, destination) {
  for (const section of [
    '#fases-portofino',
    '#que-hay-cerca',
    '#seguridad',
    '#beneficios',
    '#lineas',
    '#bodegas',
    '#contacto',
  ]) {
    await scroll(page, section);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(500);
  await scroll(page, '#inicio');
  const options = { type: 'jpeg', quality: 76, scale: 'css', timeout: 15000 };
  try {
    await page.screenshot({ ...options, path: destination, fullPage: true });
    return 'página completa';
  } catch {
    // Algunos navegadores limitan el alto de la superficie al emular un teléfono.
    const sections = [
      '#inicio',
      '#fases-portofino',
      '#que-hay-cerca',
      '#seguridad',
      '#beneficios',
      '#lineas',
      '#bodegas',
      '#contacto',
      '.site-footer',
    ];
    for (const [index, section] of sections.entries()) {
      await scroll(page, section);
      await page.screenshot({
        ...options,
        path: destination.replace(/\.jpg$/, `-${index + 1}.jpg`),
      });
    }
    return 'vistas por sección';
  }
}

async function interact(page, url, engine, touch) {
  await page.addInitScript(() => {
    window.openedContact = '';
    window.open = (target) => {
      window.openedContact = String(target);
      return null;
    };
  });
  await open(page, url);

  const activate = touch ? 'tap' : 'click';
  const menu = page.locator('.site-header__menu-toggle');
  await menu[activate]();
  assert.equal(await menu.getAttribute('aria-expanded'), 'true');
  await page.waitForFunction(
    () => document.activeElement?.matches('#menu-principal .site-menu__link'),
    {},
    { timeout: 3000 }
  );
  await page.keyboard.press('Escape');
  assert.equal(await menu.getAttribute('aria-expanded'), 'false');
  assert(
    await menu.evaluate((el) => el === document.activeElement),
    'Foco al cerrar el menú'
  );

  const intro = page.locator('[data-entorno-action="times"]');
  await scroll(page, '#que-hay-cerca');
  await intro[activate]();
  const options = page.locator('[data-travel-destination]');
  assert.equal(await options.count(), 8);
  for (const option of await options.all()) {
    await option[activate]();
    assert.equal(await option.getAttribute('aria-pressed'), 'true');
    assert(
      (await page.locator('[data-travel-value]').textContent()).trim(),
      'Tiempo del destino'
    );
  }
  const map = page.locator('[data-entorno-map]');
  const zoom = map.locator('.maplibregl-ctrl-zoom-in');
  await map.scrollIntoViewIfNeeded();
  const interactiveMap = await zoom
    .waitFor({ state: 'visible', timeout: 18000 })
    .then(() => true)
    .catch(() => false);
  if (interactiveMap) {
    const control = await zoom.boundingBox();
    if (touch) assert(control.width >= 44 && control.height >= 44);
    for (const selector of [
      '.maplibregl-ctrl-zoom-in',
      '.maplibregl-ctrl-zoom-out',
      '.maplibregl-ctrl-compass',
    ]) {
      await map.locator(selector)[activate]();
    }
  }
  await page.locator('[data-entorno-action="back"]')[activate]();
  await page.locator('[data-entorno-action="location"]')[activate]();
  const directions = new URL(
    await page.locator('a.entorno-location__directions').getAttribute('href')
  );
  assert.equal(directions.searchParams.get('dir_action'), 'navigate');
  assert.match(directions.searchParams.get('destination'), /^-?[\d.]+,-?[\d.]+$/);
  await page.locator('.entorno-location__arrow').last()[activate]();
  await page
    .locator('.entorno-location__count[aria-label="Fotografía 2 de 3"]')
    .waitFor();
  await page.locator('.entorno-location__frame').press('ArrowLeft');
  await page
    .locator('.entorno-location__count[aria-label="Fotografía 1 de 3"]')
    .waitFor();
  await page.locator('[data-entorno-location-back]')[activate]();

  assert.equal(
    await page.locator('.product-card__name').filter({ hasText: 'Sells' }).count(),
    1
  );
  await page.getByRole('link', { name: 'Consultar Sells' })[activate]();
  await page.waitForURL('**/#contacto');
  await page.getByRole('link', { name: 'Explorar Logistic' })[activate]();
  await page.waitForURL('**/#bodegas');
  assert.equal(await page.locator('.logistic__unit').count(), 4);
  assert.equal(await page.locator('.logistic__feature-list > li').count(), 6);
  await scroll(page, '#contacto');
  const name = page.getByLabel('Nombre');
  const submit = page.locator('.contact-form [type="submit"]');
  await submit[activate]();
  assert.equal(await name.evaluate((el) => el.validity.valueMissing), true);
  assert.equal(await page.evaluate(() => window.openedContact), '');
  await name.fill('Prueba responsive');
  await page.getByLabel('Teléfono', { exact: false }).first().fill('+502 5555 0100');
  await page.getByLabel('Correo', { exact: false }).first().fill('test@example.com');
  await submit[activate]();
  const contact = new URL(await page.evaluate(() => window.openedContact));
  assert.equal(contact.hostname, 'wa.me');
  assert.match(
    contact.searchParams.get('text'),
    /Prueba responsive[\s\S]*test@example\.com/
  );

  if (engine !== 'firefox' && touch) {
    const { width, height } = page.viewportSize();
    await page.setViewportSize({ width: height, height: width });
    await checkWidth(page, height);
    await page.setViewportSize({ width, height });
    await checkWidth(page, width);
  }
  return interactiveMap ? 'controles accionados' : 'controles no disponibles';
}

await mkdir(resultsDir, { recursive: true });
const server = await preview({
  build: { outDir: process.env.PORTOFINO_QA_BUILD || 'dist' },
  preview: { host: '127.0.0.1', port: Number(process.env.PORTOFINO_QA_PORT || 4198) },
});
const address = server.httpServer.address();
const url = `http://127.0.0.1:${address.port}/`;
const results = [];

try {
  for (const engine of selected) {
    let browser;
    try {
      const args =
        engine === 'chromium'
          ? [
              '--enable-webgl',
              '--use-gl=angle',
              '--use-angle=swiftshader',
              '--enable-unsafe-swiftshader',
            ]
          : [];
      browser = await engines[engine].launch({ args });
      for (const [name, width, height, touch = false] of viewports) {
        if (cases && !cases.includes(name)) continue;
        if (engine !== 'chromium' && !representative.has(name) && name !== 'telefono-320')
          continue;
        const details = [];
        const page = await browser.newPage({
          viewport: { width, height },
          deviceScaleFactor: 1,
          hasTouch: touch,
          isMobile: touch && engine !== 'firefox',
          ignoreHTTPSErrors: true,
          reducedMotion: 'reduce',
        });
        page.setDefaultTimeout(8000);
        page.on('pageerror', (error) => details.push(error.message));
        const result = { engine, name, width, height, errors: details };
        try {
          await open(page, url);
          result.size = await checkWidth(page, width);
          assert.equal(await page.locator('h1').count(), 1);
          assert.equal(await page.locator('#hero-video').getAttribute('src'), null);
          if (name === 'telefono-320' || name === 'telefono-corto-horizontal') {
            const actions = await page.locator('.hero__actions').boundingBox();
            assert(
              actions.y + actions.height <= height + 1,
              'Acciones de portada en la primera vista'
            );
          }
          if (
            representative.has(name) &&
            (engine === 'chromium' ||
              (engine === 'firefox' && name === 'telefono-390')) &&
            process.env.PORTOFINO_QA_CAPTURE !== '0'
          ) {
            const filename = engine === 'firefox' ? `${name}-firefox.jpg` : `${name}.jpg`;
            result.capture = await capture(page, resolve(resultsDir, filename));
          }
          if (name === 'telefono-390' || name === 'escritorio') {
            result.map = await interact(page, url, engine, touch);
          }
        } catch (error) {
          details.push(error.message);
          process.exitCode = 1;
        } finally {
          if (details.length) process.exitCode = 1;
          results.push(result);
          console.log(JSON.stringify(result));
          await page.close();
        }
      }
    } catch (error) {
      results.push({ engine, errors: [error.message] });
      process.exitCode = 1;
    } finally {
      await browser?.close();
    }
  }
} finally {
  await writeFile(
    resolve(resultsDir, 'resultados.json'),
    JSON.stringify(results, null, 2) + '\n'
  );
  await new Promise((done) => server.httpServer.close(done));
}

import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox, webkit, devices } from 'playwright';
import { preview } from 'vite';

const engines = { chromium, firefox, webkit };
const profiles = [
  ['iphone', 'webkit', devices['iPhone 13'], 390, 844],
  ['iphone-horizontal', 'webkit', devices['iPhone 13 landscape'], 844, 390],
  ['android', 'chromium', devices['Pixel 7'], 412, 915],
  ['android-estrecho', 'chromium', devices['Pixel 7'], 320, 640],
  ['ipad-mini', 'webkit', devices['iPad Mini'], 744, 1133],
  ['ipad-air-horizontal', 'webkit', devices['iPad (gen 11) landscape'], 1180, 820],
  ['ipad-pro-horizontal', 'webkit', devices['iPad Pro 11 landscape'], 1366, 1024],
  ['tablet-android', 'chromium', devices['Pixel 7'], 800, 1280],
  ['tablet-android-horizontal', 'chromium', devices['Pixel 7 landscape'], 1280, 800],
  ['macbook', 'webkit', {}, 1440, 900],
  ['windows-intermedio', 'firefox', {}, 1100, 700],
  ['windows-2k', 'firefox', {}, 2560, 1440],
  ['escritorio-4k', 'chromium', {}, 3840, 2160],
];
const sections = [
  ['01-portada', '#inicio', 0],
  ['01c-cinematic-credits', '#fases-portofino', 0],
  ['02-masterplan', '#desarrollo', 0.95],
  ['03-conectividad', '#que-hay-cerca', 0],
  ['04-mapa', '[data-entorno-map]', 0],
  ['05-ventajas', '#seguridad', 0.42],
  ['06-beneficios', '#beneficios', 0.28],
  ['07-sells', '[data-product-line="sells"]', -0.12],
  ['07b-logistic-panorama', '[data-product-line="logistic"]', -0.12],
  ['08-logistic', '#bodegas', 0],
  ['09-unidades-y-caracteristicas', '.logistic__distribution', -0.05],
  ['09b-caracteristicas', '.logistic__features', -0.1],
  ['10-contacto', '#contacto', 0],
  ['11-pie', '.site-footer', 0],
];
const requested = process.env.PORTOFINO_VISUAL_CASES?.split(',');
const requestedSections = process.env.PORTOFINO_VISUAL_SECTIONS?.split(',');
const phase =
  process.env.PORTOFINO_VISUAL_STAGE || new Date().toISOString().replace(/[:.]/g, '-');
const output = resolve(
  process.env.PORTOFINO_VISUAL_OUTPUT || 'artifacts/validacion-final',
  phase
);
const recording = process.env.PORTOFINO_VISUAL_RECORD === '1';

const server = await preview({
  build: { outDir: process.env.PORTOFINO_QA_BUILD || 'dist' },
  preview: { host: '127.0.0.1', port: Number(process.env.PORTOFINO_QA_PORT || 4218) },
});
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;

async function go(page, selector, screens = 0) {
  await page
    .locator(selector)
    .first()
    .evaluate((element, offset) => {
      const target = scrollY + element.getBoundingClientRect().top + offset * innerHeight;
      window.scrollTo({ top: target, behavior: 'instant' });
    }, screens);
}

async function waitForPanel(page, selector) {
  await page.waitForFunction(
    (target) => {
      const node = document.querySelector(target);
      if (!node || !node.getClientRects().length) return false;
      for (let parent = node; parent; parent = parent.parentElement) {
        const styles = getComputedStyle(parent);
        if (styles.visibility !== 'visible' || Number(styles.opacity) < 0.95)
          return false;
      }
      return true;
    },
    selector,
    { timeout: 12000 }
  );
}

async function checkLayout(page, width) {
  return page.evaluate(
    (expected) => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
      expected,
      heroActions: [...document.querySelectorAll('.hero__actions a')].map((button) => {
        const { left, right, top, bottom } = button.getBoundingClientRect();
        return { left, right, top, bottom };
      }),
      masterplanPhases: document.querySelectorAll('.masterplan__chapter').length,
      warehouseUnits: document.querySelectorAll('.logistic__unit').length,
      constructionFeatures: document.querySelectorAll('.logistic__feature-list > li')
        .length,
      video: document.querySelector('#hero-video').currentSrc.split('/').at(-1),
    }),
    width
  );
}

async function capture(profile, browser) {
  const [name, engine, descriptor, width, height] = profile;
  const folder = resolve(output, name);
  await mkdir(folder, { recursive: true });
  const recordVideo = recording ? { dir: folder } : undefined;
  const context = await browser.newContext({
    ...descriptor,
    viewport: { width, height },
    deviceScaleFactor: 1,
    ignoreHTTPSErrors: true,
    recordVideo,
  });
  const page = await context.newPage();
  const result = {
    name,
    engine,
    width,
    height,
    touch: Boolean(descriptor?.hasTouch),
    errors: [],
    consoleErrors: [],
    shots: [],
    states: {},
  };
  const touch = result.touch ? 'tap' : 'click';
  const shot = async (key) => {
    await page.screenshot({
      path: resolve(folder, `${key}.jpg`),
      type: 'jpeg',
      quality: 86,
      scale: 'css',
      timeout: 30000,
    });
    result.shots.push(key);
  };
  page.setDefaultTimeout(12000);
  page.on('pageerror', (error) => result.errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error')
      result.consoleErrors.push(message.text().slice(0, 400));
  });

  try {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('#contacto').waitFor({ state: 'attached' });
    await page.evaluate(() =>
      Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 1200))])
    );
    await page
      .waitForFunction(
        () => !document.querySelector('.hero__content--preparing'),
        {},
        { timeout: 4000 }
      )
      .catch(() => {});
    await page.waitForTimeout(recording ? 1400 : 500);
    result.states.top = await checkLayout(page, width);

    for (const [filename, selector, offset] of sections) {
      if (requestedSections && !requestedSections.includes(filename)) continue;
      await go(page, selector, offset);
      if (filename === '01-portada' && recording) {
        await shot(filename);
        const menu = page.locator('.site-header__menu-toggle');
        await menu[touch]();
        await page.locator('.site-menu--open').waitFor();
        await page.waitForTimeout(2500);
        await shot('01b-menu');
        await menu[touch]();
        await page.waitForTimeout(760);
        await go(page, '#inicio', 1.1);
        await page.waitForTimeout(1000);
        await shot('01c-portada-anclada');
        continue;
      }
      if (filename === '02-masterplan') {
        const compact = width <= 1024 && height > width;
        const distance = compact ? 2.35 : 3;
        const phases = [
          ['panorama', 0.36],
          ['fase-1', 0.6],
          ['fase-2', 0.91],
        ];
        for (const [phaseName, progress] of phases) {
          await go(page, selector, progress * distance);
          await page.waitForTimeout(recording ? 1500 : 880);
          await shot(`${filename}-${phaseName}`);
        }
        continue;
      }
      if (filename === '04-mapa') {
        const map = page.locator(selector);
        const zoom = map.locator('.maplibregl-ctrl-zoom-in');
        result.states.map = await zoom
          .waitFor({ state: 'visible', timeout: 13000 })
          .then(() => 'interactivo')
          .catch(() => 'sin controles al vencer la espera');
        await shot(filename);
        if (result.states.map === 'interactivo') {
          for (const control of [
            '.maplibregl-ctrl-zoom-in',
            '.maplibregl-ctrl-zoom-out',
            '.maplibregl-ctrl-compass',
          ]) {
            try {
              await map.locator(control)[touch]({ timeout: 9000 });
              await page.waitForTimeout(recording ? 650 : 100);
            } catch (error) {
              result.errors.push(`Mapa ${control}: ${error.message}`);
            }
          }
        } else {
          result.errors.push('El mapa no mostró controles en el tiempo de espera.');
        }
        try {
          await go(page, '#que-hay-cerca');
          await page.locator('[data-entorno-action="times"]')[touch]();
          await page.locator('[data-travel-destination]').nth(3)[touch]();
          await go(page, '#que-hay-cerca');
          await waitForPanel(page, '[data-travel-value]');
          await shot('04b-tiempos');
          await page.locator('[data-entorno-action="back"]')[touch]();
          await page.locator('[data-entorno-action="location"]')[touch]();
          await go(page, '#que-hay-cerca');
          await waitForPanel(page, '#entorno-location-title');
          await shot('04c-ubicacion');
          await page.locator('.entorno-location__arrow').last()[touch]();
          await page.locator('[data-entorno-location-back]')[touch]();
          result.states.destinations = await page
            .locator('[data-travel-destination]')
            .count();
        } catch (error) {
          result.errors.push(`Panel de conectividad: ${error.message.split('\n')[0]}`);
        }
        continue;
      }
      if (filename === '06-beneficios') {
        await go(page, selector);
        await page.waitForTimeout(240);
        await shot('06-beneficios-encabezado');
        for (const [index, entry] of (
          await page.locator('.benefits__entry').all()
        ).entries()) {
          if (height < 1000 || index === 0) {
            await entry.evaluate((element) =>
              window.scrollTo({
                top: scrollY + element.getBoundingClientRect().top - innerHeight * 0.22,
                behavior: 'instant',
              })
            );
            await page.waitForTimeout(recording ? 2050 : 780);
            await shot(`${filename}-${index + 1}`);
          }
        }
        continue;
      }
      if (filename === '03-conectividad') {
        await waitForPanel(page, '#que-hay-cerca-title');
      } else if (filename === '01c-cinematic-credits') {
        await page.waitForTimeout(420);
        await shot('01c-cinematic-credits-entrada');
        await page.waitForTimeout(1050);
      } else if (filename === '08-logistic') {
        await page.waitForTimeout(480);
        await shot('08-logistic-trazado');
        await page.waitForTimeout(2800);
      } else {
        await page.waitForTimeout(540);
      }
      await shot(filename);
    }
    result.states.bottom = await checkLayout(page, width);
    for (const state of [result.states.top, result.states.bottom]) {
      if (state.scroll > width + 1) {
        result.errors.push(
          `Desbordamiento horizontal: ${state.scroll} px en ${width} px.`
        );
      }
    }
  } catch (error) {
    result.errors.push(error.message);
  } finally {
    const video = page.video();
    await context.close();
    if (video) {
      await video.saveAs(resolve(folder, 'recorrido.webm'));
      await video.delete();
    }
    await writeFile(
      resolve(folder, 'resultados.json'),
      JSON.stringify(result, null, 2) + '\n'
    );
    console.log(
      JSON.stringify({
        name,
        engine,
        shots: result.shots.length,
        errors: result.errors.length,
        consoleErrors: result.consoleErrors.length,
        map: result.states.map,
      })
    );
  }
  return result;
}

try {
  const matrix = [];
  for (const [engine, browserType] of Object.entries(engines)) {
    const cases = profiles.filter(
      ([name, browser]) => browser === engine && (!requested || requested.includes(name))
    );
    if (!cases.length) continue;
    const args =
      engine === 'chromium'
        ? [
            '--enable-webgl',
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
          ]
        : [];
    const browser = await browserType.launch({ args });
    try {
      for (const profile of cases) matrix.push(await capture(profile, browser));
    } finally {
      await browser.close();
    }
  }
  await writeFile(
    resolve(output, 'resultados.json'),
    JSON.stringify(matrix, null, 2) + '\n'
  );
  if (matrix.some((profile) => profile.errors.length || profile.consoleErrors.length)) {
    process.exitCode = 1;
  }
} finally {
  await new Promise((done) => server.httpServer.close(done));
}

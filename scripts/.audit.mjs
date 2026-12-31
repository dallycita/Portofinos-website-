import { chromium } from 'playwright';
const URL = 'http://localhost:4173/';
const b = await chromium.launch();
const perfiles = [
  { nombre: 'Mac sin limitar', cpu: 1, red: null, w: 1440, h: 900 },
  {
    nombre: 'Movil 4x CPU + 3G rapido',
    cpu: 4,
    red: { down: (1.6 * 1024 * 1024) / 8, up: (750 * 1024) / 8, lat: 150 },
    w: 390,
    h: 844,
  },
];
const salida = {};
for (const p of perfiles) {
  const ctx = await b.newContext({
    viewport: { width: p.w, height: p.h },
    isMobile: p.w < 500,
    hasTouch: p.w < 500,
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  if (p.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
  if (p.red) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: p.red.down,
      uploadThroughput: p.red.up,
      latency: p.red.lat,
    });
  }
  let bytes = 0,
    peticiones = 0,
    errores = [],
    fallos = [];
  page.on('response', (r) => {
    peticiones++;
    const h = r.headers();
    bytes += parseInt(h['content-length'] || '0', 10);
    if (r.status() >= 400) fallos.push(`${r.status()} ${r.url().split('/').pop()}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text().slice(0, 120));
  });
  page.on('pageerror', (e) => errores.push('pageerror: ' + String(e).slice(0, 120)));
  await page.addInitScript(() => {
    window.__lcp = 0;
    window.__cls = 0;
    window.__long = [];
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__lcp = e.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__long.push(Math.round(e.duration));
    }).observe({ type: 'longtask', buffered: true });
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  const carga = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      lcp: Math.round(window.__lcp),
      cls: +window.__cls.toFixed(3),
      largas: window.__long.filter((d) => d > 50),
      fcp: Math.round(
        performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0
      ),
      load: Math.round(nav.loadEventEnd),
    };
  });
  // Desplazamiento con rueda real: genera evento de entrada, como una persona.
  await page.evaluate(() => {
    window.__m = [];
    let u = performance.now();
    const t = (x) => {
      window.__m.push(x - u);
      u = x;
      requestAnimationFrame(t);
    };
    requestAnimationFrame(t);
  });
  const alto = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < alto; y += 400) {
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(500);
  const fps = await page.evaluate(() => {
    const d = window.__m.slice(5).sort((a, b) => a - b);
    const q = (x) => d[Math.floor(d.length * x)] || 0;
    return {
      n: d.length,
      mediana: +q(0.5).toFixed(1),
      p95: +q(0.95).toFixed(1),
      peor: +d[d.length - 1].toFixed(1),
      perdidos: d.filter((x) => x > 32).length,
    };
  });
  const tras = await page.evaluate(() => ({
    cls: +window.__cls.toFixed(3),
    largas: window.__long.filter((d) => d > 50).length,
  }));
  const mem = (await cdp.send('Performance.getMetrics')).metrics.find(
    (x) => x.name === 'JSHeapUsedSize'
  );
  salida[p.nombre] = {
    carga,
    fps,
    tras,
    mb: +(bytes / 1048576).toFixed(2),
    peticiones,
    mem: +(mem.value / 1048576).toFixed(1),
  };
  console.log(`\n--- ${p.nombre} (${p.w}x${p.h}) ---`);
  console.log(
    ` LCP ${carga.lcp}ms | FCP ${carga.fcp}ms | load ${carga.load}ms | CLS al cargar ${carga.cls} | CLS tras recorrer ${tras.cls}`
  );
  console.log(
    ` tareas>50ms: ${carga.largas.length} al cargar ${JSON.stringify(carga.largas)} | ${tras.largas} en total`
  );
  console.log(
    ` scroll con rueda: mediana ${fps.mediana}ms, p95 ${fps.p95}ms, peor ${fps.peor}ms, fotogramas>32ms ${fps.perdidos}/${fps.n}`
  );
  console.log(
    ` ${peticiones} peticiones, ${(bytes / 1048576).toFixed(2)} MB | memoria JS ${(mem.value / 1048576).toFixed(1)} MB`
  );
  console.log(
    ` errores: ${errores.length ? errores.slice(0, 3).join(' || ') : 'ninguno'} | fallos de red: ${fallos.length ? fallos.slice(0, 3).join(', ') : 'ninguno'}`
  );
  await ctx.close();
}
await b.close();
import { writeFileSync } from 'fs';
writeFileSync(
  'artifacts/auditoria/medicion-inicial.json',
  JSON.stringify(salida, null, 2)
);

import { chromium } from 'playwright';
const b = await chromium.launch();
// A) LCP movil: que elemento y que bloquea
let ctx = await b.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
let page = await ctx.newPage();
let cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await cdp.send('Network.enable');
await cdp.send('Network.emulateNetworkConditions', {
  offline: false,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
  latency: 150,
});
await page.addInitScript(() => {
  window.__e = null;
  new PerformanceObserver((l) => {
    for (const e of l.getEntries())
      window.__e = {
        url: e.url,
        tag: e.element
          ? e.element.tagName + '.' + (e.element.className || '').toString().split(' ')[0]
          : '?',
        t: Math.round(e.startTime),
        size: e.size,
      };
  }).observe({ type: 'largest-contentful-paint', buffered: true });
});
await page.goto('http://localhost:4173/', { waitUntil: 'load' });
await page.waitForTimeout(2500);
console.log('LCP movil:', JSON.stringify(await page.evaluate(() => window.__e)));
console.log(
  'recursos criticos:',
  JSON.stringify(
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((r) => r.startTime < 7000 && r.duration > 120)
        .map((r) => ({
          f: r.name.split('/').pop().slice(0, 38),
          ini: Math.round(r.startTime),
          dur: Math.round(r.duration),
          kb: Math.round((r.transferSize || 0) / 1024),
        }))
        .sort((a, b) => b.dur - a.dur)
        .slice(0, 8)
    ),
    null,
    1
  )
);
await ctx.close();
// B) Saltos y fotogramas largos durante el scroll en Mac
ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
page = await ctx.newPage();
await page.addInitScript(() => {
  window.__s = [];
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (e.hadRecentInput) continue;
      window.__s.push({
        v: +e.value.toFixed(3),
        t: Math.round(e.startTime),
        f: (e.sources || [])
          .map((s) =>
            s.node
              ? s.node.tagName + '.' + String(s.node.className || '').split(' ')[0]
              : '?'
          )
          .join(','),
      });
    }
  }).observe({ type: 'layout-shift', buffered: true });
});
await page.goto('http://localhost:4173/', { waitUntil: 'load' });
await page.waitForTimeout(1500);
const alto = await page.evaluate(() => document.body.scrollHeight);
for (let y = 0; y < alto; y += 400) {
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(80);
}
const s = await page.evaluate(() => {
  const m = {};
  for (const x of window.__s) {
    m[x.f] = (m[x.f] || 0) + x.v;
  }
  return Object.entries(m)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, v]) => `${v.toFixed(3)}  ${k}`);
});
console.log('\nsaltos durante el scroll (acumulado por elemento):');
s.forEach((x) => console.log('  ' + x));
await ctx.close();
await b.close();

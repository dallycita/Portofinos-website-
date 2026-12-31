import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [w, h, cpu] of [
  [1440, 900, 1],
  [390, 844, 4],
]) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    isMobile: w < 500,
    hasTouch: w < 500,
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await page.addInitScript(() => {
    window.__shifts = [];
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.hadRecentInput) continue;
        window.__shifts.push({
          v: +e.value.toFixed(3),
          t: Math.round(e.startTime),
          fuentes: (e.sources || []).map((s) => ({
            nodo: s.node
              ? s.node.tagName + '.' + (s.node.className || '').toString().split(' ')[0]
              : '?',
            de: [Math.round(s.previousRect.y), Math.round(s.previousRect.height)],
            a: [Math.round(s.currentRect.y), Math.round(s.currentRect.height)],
          })),
        });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('http://localhost:4173/', { waitUntil: 'load' });
  await page.waitForTimeout(3500);
  const s = await page.evaluate(() =>
    window.__shifts.sort((a, b) => b.v - a.v).slice(0, 6)
  );
  console.log(`\n=== ${w}x${h} ===`);
  for (const x of s)
    console.log(
      ` ${String(x.v).padStart(6)} @${String(x.t).padStart(5)}ms  ${x.fuentes.map((f) => `${f.nodo} y:${f.de[0]}->${f.a[0]} h:${f.de[1]}->${f.a[1]}`).join(' | ')}`
    );
  await ctx.close();
}
await b.close();

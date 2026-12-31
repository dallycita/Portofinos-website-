import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.addInitScript(() => {
  window.__s = [];
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (e.value < 0.05) continue;
      window.__s.push({
        v: +e.value.toFixed(3),
        t: Math.round(e.startTime),
        y: Math.round(window.scrollY),
        input: e.hadRecentInput,
        f: (e.sources || []).map((s) => ({
          n: s.node ? s.node.tagName : '?',
          de: [
            Math.round(s.previousRect.x),
            Math.round(s.previousRect.y),
            Math.round(s.previousRect.width),
            Math.round(s.previousRect.height),
          ],
          a: [
            Math.round(s.currentRect.x),
            Math.round(s.currentRect.y),
            Math.round(s.currentRect.width),
            Math.round(s.currentRect.height),
          ],
        })),
      });
    }
  }).observe({ type: 'layout-shift', buffered: true });
});
await page.goto('http://localhost:4173/', { waitUntil: 'load' });
await page.waitForTimeout(1200);
const alto = await page.evaluate(() => document.body.scrollHeight);
for (let y = 0; y < alto; y += 400) {
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(80);
}
const s = await page.evaluate(() => window.__s);
for (const x of s)
  console.log(
    `${String(x.v).padStart(6)} @${x.t}ms scrollY=${x.y} input=${x.input} ::`,
    x.f.map((f) => `${f.n} ${f.de.join(',')} -> ${f.a.join(',')}`).join(' | ')
  );
await b.close();

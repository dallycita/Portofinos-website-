import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.addInitScript(() => {
  window.__s = [];
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (e.value < 0.05) continue;
      for (const s of e.sources || []) {
        const n = s.node;
        if (!n) continue;
        window.__s.push({
          v: +e.value.toFixed(3),
          tag: n.tagName,
          cls: String(n.getAttribute ? n.getAttribute('class') : '') || '',
          id: n.id || '',
          padre: n.parentElement
            ? n.parentElement.tagName +
              '.' +
              String(n.parentElement.className || '').slice(0, 30)
            : '',
          seccion: (n.closest ? n.closest('section')?.id : '') || '',
          disp: getComputedStyle(n).display,
          pos: getComputedStyle(n).position,
          de: [Math.round(s.previousRect.width), Math.round(s.previousRect.height)],
          a: [Math.round(s.currentRect.width), Math.round(s.currentRect.height)],
        });
      }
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
console.log(JSON.stringify(await page.evaluate(() => window.__s), null, 1));
await b.close();

import { chromium } from 'playwright';
const b = await chromium.launch();
const c = await b.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
const p = await c.newPage();
await p.goto('http://localhost:5173/', { waitUntil: 'load' });
await p.waitForTimeout(400);
await p.evaluate(() => document.querySelector('#beneficios').scrollIntoView());
await p.waitForTimeout(700);
await p.locator('.benefits__name').nth(2).click();
for (const ms of [500, 1200, 1900, 2600, 3600]) {
  await p.waitForTimeout(ms === 500 ? 500 : 700);
  await p.screenshot({ path: `artifacts/infraestructura/trazado-${ms}ms.png` });
}
await b.close();

import { chromium } from 'playwright';
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await c.newPage();
await p.goto('http://localhost:5173/', { waitUntil: 'load' });
await p.waitForTimeout(400);
await p.evaluate(() => document.querySelector('#beneficios').scrollIntoView());
await p.waitForTimeout(800);
await p.locator('.benefits__name').nth(2).click();
await p.waitForTimeout(5000);
console.log(
  JSON.stringify(
    await p.evaluate(() => {
      const art = [...document.querySelectorAll('svg')].find((s) =>
        s.querySelector('.infra-base')
      );
      const mal = [...art.querySelectorAll('path')]
        .filter((x) => {
          const o = getComputedStyle(x).strokeDashoffset;
          return o && parseFloat(o) > 1;
        })
        .map((x) => ({
          d: x.getAttribute('d')?.slice(0, 30),
          off: getComputedStyle(x).strokeDashoffset,
          padre:
            x.parentElement.getAttribute('class') ||
            x.parentElement.parentElement.getAttribute('class'),
        }));
      const icono = [
        ...document.querySelectorAll('.benefits__entry'),
      ][2].querySelectorAll('svg');
      return { pendientes: mal, iconosEnFicha: icono.length };
    }),
    null,
    1
  )
);
await b.close();

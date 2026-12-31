import { chromium } from 'playwright';
const b = await chromium.launch();
try {
  for (const [n, w, h, t] of [
    ['mac-1440x900', 1440, 900, 0],
    ['ipad-vertical-820x1180', 820, 1180, 1],
    ['ipad-horizontal-1180x820', 1180, 820, 1],
    ['telefono-390x844', 390, 844, 1],
  ]) {
    const c = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: 2,
      hasTouch: !!t,
      isMobile: !!t,
      reducedMotion: 'reduce',
    });
    const p = await c.newPage();
    await p.goto('http://localhost:5173/', { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#beneficios').scrollIntoView());
    await p.waitForTimeout(1300);
    const r = await p.evaluate(() => {
      const s = document.querySelector('#beneficios');
      const fichas = [...s.querySelectorAll('.benefits__entry')];
      return {
        fichas: fichas.length,
        titulos: fichas.map((f) =>
          f.querySelector('h3,.benefits__name')?.textContent.trim()
        ),
        desborde: document.documentElement.scrollWidth - window.innerWidth,
        alto: Math.round(s.getBoundingClientRect().height),
      };
    });
    await p.screenshot({
      path: `artifacts/beneficios-contenido/${n}.png`,
      fullPage: false,
    });
    console.log(n.padEnd(24), JSON.stringify(r));
    await c.close();
  }
} finally {
  await b.close();
}

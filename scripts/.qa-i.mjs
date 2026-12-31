import { chromium } from 'playwright';
const b = await chromium.launch();
try {
  for (const [n, w, h, t] of [
    ['mac-1440x900', 1440, 900, 0],
    ['ipad-820x1180', 820, 1180, 1],
    ['telefono-390x844', 390, 844, 1],
  ]) {
    const c = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: 2,
      hasTouch: !!t,
      isMobile: !!t,
    });
    const p = await c.newPage();
    await p.goto('http://localhost:5173/', { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#beneficios').scrollIntoView());
    await p.waitForTimeout(700);
    await p.locator('.benefits__name').nth(2).click();
    await p.waitForTimeout(3200);
    const r = await p.evaluate(() => {
      const svg = [...document.querySelectorAll('svg')].find((s) =>
        s.querySelector('.infra-base')
      );
      if (!svg) return { error: 'el dibujo de infraestructura no esta en el DOM' };
      const g = (s) => [...svg.querySelectorAll(s)];
      const op = (e) => (e ? +getComputedStyle(e).opacity : null);
      const sinTrazar = g('path').filter((x) => {
        const o = getComputedStyle(x).strokeDashoffset;
        return o && parseFloat(o) > 1;
      });
      return {
        viewBox: svg.getAttribute('viewBox'),
        paths: g('path').length,
        modulos: g('.infra-shell').length,
        portones: g('.infra-gate').length,
        ventanas: g('.infra-window').length,
        cubiertas: g('.infra-roof').length,
        opBase: op(g('.infra-base path')[0]),
        opEnlaces: op(g('.infra-links')[0]),
        dashEnlaces: g('.infra-links path')[0]?.getAttribute('stroke-dasharray'),
        dashCentro: g('.infra-center')[0]?.getAttribute('stroke-dasharray'),
        mascara: getComputedStyle(g('.infra-center-mask')[0]).transform,
        opParqueo: op(g('.infra-parking')[0]),
        opAux: op(g('.infra-aux')[0]),
        pendientes: sinTrazar.length,
      };
    });
    console.log(n.padEnd(18), JSON.stringify(r));
    if (n === 'mac-1440x900') {
      const el = p.locator('.benefits__gallery-reference svg, .benefit-drawing').last();
      await el
        .screenshot({ path: 'artifacts/infraestructura/final-mac.png' })
        .catch((e) => console.log('captura:', e.message.slice(0, 60)));
    }
    await c.close();
  }
} finally {
  await b.close();
}

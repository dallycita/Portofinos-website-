import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://localhost:4173/', { waitUntil: 'load' });
await page.waitForTimeout(1200);
console.log(
  'video masterplan:',
  JSON.stringify(
    await page.evaluate(() => {
      const v = document.querySelector('.masterplan__video');
      if (!v) return null;
      const c = getComputedStyle(v);
      const r = v.getBoundingClientRect();
      return {
        w: v.getAttribute('width'),
        h: v.getAttribute('height'),
        poster: !!v.getAttribute('poster'),
        preload: v.getAttribute('preload'),
        css: { aspect: c.aspectRatio, h: c.height, pos: c.position, obj: c.objectFit },
        rect: [Math.round(r.width), Math.round(r.height)],
      };
    })
  )
);
console.log(
  'svgs sin dimension:',
  JSON.stringify(
    await page.evaluate(() =>
      [...document.querySelectorAll('svg')]
        .filter((s) => {
          const r = s.getBoundingClientRect();
          return r.height > 80;
        })
        .slice(0, 6)
        .map((s) => ({
          cls: String(s.getAttribute('class') || '').slice(0, 40),
          vb: s.getAttribute('viewBox'),
          w: s.getAttribute('width'),
          h: Math.round(s.getBoundingClientRect().height),
          par: s.parentElement.className.toString().slice(0, 30),
        }))
    )
  )
);
console.log(
  '\nimagenes sin lazy / sin dimensiones:',
  JSON.stringify(
    await page.evaluate(() =>
      [...document.querySelectorAll('img')].map((i) => ({
        src: i.currentSrc.split('/').pop().slice(0, 34),
        lazy: i.loading,
        w: i.getAttribute('width') || '-',
        h: i.getAttribute('height') || '-',
        fetch: i.getAttribute('fetchpriority') || '-',
      }))
    ),
    null,
    1
  )
);
console.log(
  '\nvideos:',
  JSON.stringify(
    await page.evaluate(() =>
      [...document.querySelectorAll('video')].map((v) => ({
        cls: v.className.slice(0, 28),
        preload: v.preload,
        autoplay: v.autoplay,
        src: (v.currentSrc || '').split('/').pop(),
        w: v.getAttribute('width') || '-',
        h: v.getAttribute('height') || '-',
      }))
    )
  )
);
await b.close();

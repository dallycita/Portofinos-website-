// @ts-check

import gsap from 'gsap';

const EASE = 'power3.out';

/** @param {SVGSVGElement} svg */
function parts(svg) {
  /** @param {string} selector */
  return (selector) => [...svg.querySelectorAll(selector)];
}

/** @param {Element[]} elements */
function prepareStroke(elements) {
  for (const element of elements) {
    if (!(element instanceof SVGGeometryElement)) continue;
    const length = element.getTotalLength();
    gsap.set(element, {
      strokeDasharray: `${length} ${length}`,
      strokeDashoffset: length,
    });
  }
}

function timeline() {
  return gsap.timeline({ paused: true, defaults: { ease: EASE } });
}

/** @param {SVGSVGElement} svg */
function security(svg) {
  const part = parts(svg);
  const base = part('.security-base path');
  const building = part('.security-building path');
  const windows = part('.security-windows');
  const perimeter = part('.security-perimeter');
  const support = part('.barrier-support');
  const barrier = part('.security-barrier');
  const dimensions = part('.security-dimensions');

  prepareStroke([...base, ...building]);
  gsap.set(building, { fillOpacity: 0 });
  gsap.set([...windows, ...perimeter, ...support, ...dimensions], { opacity: 0 });
  // La traslación exterior ubica la bisagra. El giro usa su origen local.
  gsap.set(barrier, { attr: { transform: 'rotate(-55)' }, opacity: 0 });

  return timeline()
    .to(base, { strokeDashoffset: 0, duration: 1.3 }, 0.25)
    .to(
      building,
      { strokeDashoffset: 0, fillOpacity: 1, duration: 1.5, stagger: 0.08 },
      0.4
    )
    .to(windows, { opacity: 1, duration: 0.7 }, 1)
    .to(support, { opacity: 1, duration: 0.5 }, 1.15)
    .to(perimeter, { opacity: 1, duration: 0.7 }, 1.2)
    .to(barrier, { opacity: 1, duration: 0.2 }, 1.4)
    .to(
      barrier,
      { attr: { transform: 'rotate(0)' }, duration: 1, ease: 'power2.inOut' },
      1.4
    )
    .to(dimensions, { opacity: 0.5, duration: 0.6 }, 1.7);
}

/** @param {SVGSVGElement} svg */
function logistic(svg) {
  const part = parts(svg);
  const base = part('.logistic-base path');
  const frame = part('.logistic-frame path');
  const shelves = part('.logistic-shelves path');
  const divisions = part('.logistic-divisions path');
  const cargo = part('.logistic-cargo');
  const dimensions = part('.logistic-dimensions');

  prepareStroke([...base, ...frame, ...shelves, ...divisions]);
  gsap.set(cargo, { attr: { transform: 'translate(14 -10)' }, opacity: 0 });
  gsap.set(dimensions, { opacity: 0 });
  return timeline()
    .to(base, { strokeDashoffset: 0, duration: 1.2 }, 0.25)
    .to(frame, { strokeDashoffset: 0, duration: 1.6 }, 0.35)
    .to(shelves, { strokeDashoffset: 0, duration: 1.5 }, 0.6)
    .to(divisions, { strokeDashoffset: 0, duration: 1.5 }, 0.8)
    .to(
      cargo,
      { attr: { transform: 'translate(0 0)' }, opacity: 1, duration: 0.8, stagger: 0.2 },
      1
    )
    .to(dimensions, { opacity: 0.5, duration: 0.6 }, 1.8);
}

/** @param {SVGSVGElement} svg */
function flexibility(svg) {
  const part = parts(svg);
  const center = part('.flex-center');
  const front = part('.flex-left');
  const rear = part('.flex-right');
  const outline = part('.flex-outline path');
  const dimensions = part('.flex-dimensions');

  gsap.set([...center, ...dimensions], { opacity: 0 });
  gsap.set(front, { attr: { transform: 'translate(-28 15)' }, opacity: 0 });
  gsap.set(rear, { attr: { transform: 'translate(28 -15)' }, opacity: 0 });
  prepareStroke(outline);
  return timeline()
    .to(center, { opacity: 1, duration: 0.7 }, 0.35)
    .to(front, { attr: { transform: 'translate(0 0)' }, opacity: 1, duration: 1.3 }, 0.8)
    .to(rear, { attr: { transform: 'translate(0 0)' }, opacity: 1, duration: 1.3 }, 1.05)
    .to(outline, { strokeDashoffset: 0, duration: 0.9 }, 1.55)
    .to(dimensions, { opacity: 0.6, duration: 0.6 }, 1.9);
}

/** @param {SVGSVGElement} svg */
function efficiency(svg) {
  const part = parts(svg);
  const base = part('.infra-base path');
  const modules = part('.infra-module');
  const connections = part('.infra-connections path:not(.infra-dashed)');
  const roads = part('.infra-roads path:not(.infra-dashed)');
  const parking = part('.infra-parking path');
  // Las discontinuas conservan su patrón: entran por opacidad, nunca con
  // `stroke-dasharray`, que borraría sus guiones.
  const dashed = part('.infra-dashed');

  /** @param {Element} module @returns {Element[]} Contornos en orden de dibujo. */
  const outlines = (module) => [...module.querySelectorAll('.infra-outlines path')];
  /** @param {Element} module @returns {Element[]} Superficies de relleno. */
  const surfaces = (module) => [...module.querySelectorAll('.infra-surfaces path')];

  const todosLosContornos = modules.flatMap(outlines);
  prepareStroke([...base, ...todosLosContornos, ...connections, ...roads, ...parking]);
  gsap.set([...modules.flatMap(surfaces), ...dashed], { opacity: 0 });

  const linea = timeline().to(base, { strokeDashoffset: 0, duration: 0.9 }, 0.2);

  // Los módulos se solapan: el siguiente arranca antes de que acabe el anterior.
  modules.forEach((module, i) => {
    const t = 0.5 + i * 0.45;
    linea
      .to(outlines(module), { strokeDashoffset: 0, duration: 0.75, stagger: 0.05 }, t)
      .to(surfaces(module), { opacity: 1, duration: 0.5, stagger: 0.04 }, t + 0.5);
  });

  return linea
    .to(connections, { strokeDashoffset: 0, duration: 0.45, stagger: 0.05 }, 1.95)
    .to(dashed, { opacity: 1, duration: 0.5 }, 2.05)
    .to(roads, { strokeDashoffset: 0, duration: 0.7, stagger: 0.08 }, 2.15)
    .to(parking, { strokeDashoffset: 0, duration: 0.6, stagger: 0.05 }, 2.4);
}

/** @param {string} name @param {SVGSVGElement} svg */
export function prepareBenefitIllustration(name, svg) {
  if (name === 'shield') return security(svg);
  if (name === 'racks') return logistic(svg);
  if (name === 'modules') return flexibility(svg);
  return efficiency(svg);
}

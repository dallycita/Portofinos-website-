// @ts-check

import gsap from 'gsap';
import { createLogisticFocusSurfaces } from '../components/logistic-drawings.js';
import { createElement } from '../utils/dom.js';
import { formatSquareMeters } from '../utils/format.js';
import { warehouses, phaseTwoSummary } from '../data/warehouses.js';
import { legalNotice } from '../data/site-content.js';
import {
  createIntegratedEdge,
  mountTechnicalSheet,
} from '../components/logistic-technical-sheet.js';
import '../styles/sections/logistic-editorial.css';

const PHONE_VIEW =
  '(max-width: 40rem), (max-width: 58rem) and (max-height: 31rem) and (orientation: landscape) and (pointer: coarse)';
const KEYS = ['A', 'B', 'C'];

/** @param {number} squareMeters @param {boolean} [total] */
function area(squareMeters, total = false) {
  const [value, unit] = formatSquareMeters(squareMeters).split(' ');
  return createElement('p', {
    className: total
      ? 'logistic-editorial__area logistic-editorial__area--total'
      : 'logistic-editorial__area',
    children: [value, ' ', createElement('span', { text: unit })],
  });
}

/** @param {string | undefined} year */
function createCompactDistribution(year) {
  return createElement('div', {
    className: 'logistic-editorial__distribution',
    children: [
      createElement('h3', {
        className: 'logistic__label',
        text: 'Distribución de unidades',
      }),
      createElement('p', {
        className: 'logistic-editorial__description',
        text: `Superficie total · ${phaseTwoSummary.warehouseCount} unidades`,
      }),
      area(phaseTwoSummary.totalAreaSquareMeters, true),
      createElement('ul', {
        className: 'logistic-editorial__units',
        children: warehouses.map((unit) =>
          createElement('li', {
            children: [
              createElement('p', {
                className: 'logistic-editorial__description',
                text: unit.name,
              }),
              area(unit.areaSquareMeters),
            ],
          })
        ),
      }),
      createElement('dl', {
        className: 'logistic-editorial__terms',
        children: [
          createElement('div', {
            children: [
              createElement('dt', { text: 'Modalidad' }),
              createElement('dd', { text: 'Renta' }),
            ],
          }),
          ...(year
            ? [
                createElement('div', {
                  children: [
                    createElement('dt', { text: 'Entrega estimada' }),
                    createElement('dd', {
                      className: 'logistic-editorial__delivery',
                      text: year,
                    }),
                  ],
                }),
              ]
            : []),
        ],
      }),
    ],
  });
}

/**
 * Reutiliza los trazos y centros de anotación de la lámina original.
 * @param {SVGSVGElement} drawing
 * @param {HTMLElement} architecture
 * @param {string[][]} annotations
 * @returns {() => void}
 */
function mountExplorer(drawing, architecture, annotations) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const events = { signal: controller.signal };
  const originalViewBox = drawing.getAttribute('viewBox') ?? '';
  drawing.setAttribute('viewBox', '56 12 788 467');

  const rows = annotations.map(([name, value], index) =>
    createElement('button', {
      className: 'logistic-explorer__row',
      attrs: { type: 'button', 'aria-pressed': 'false' },
      children: [
        createElement('span', {
          className: 'logistic-explorer__key',
          attrs: { 'aria-hidden': 'true' },
          text: KEYS[index],
        }),
        createElement('span', { text: name }),
        createElement('span', { className: 'logistic-explorer__value', text: value }),
      ],
    })
  );
  const explorer = createElement('div', {
    className: 'logistic-explorer',
    attrs: { role: 'group', 'aria-label': 'Especificaciones del plano' },
    children: rows,
  });
  architecture.append(explorer);

  const annotationsInPlan = rows.map((_, index) => [
    ...drawing.querySelectorAll(
      `.logistic__dimensions [data-note="${index + 1}"], [data-explorer-note="${index + 1}"]`
    ),
  ]);
  const focusLayer = createLogisticFocusSurfaces();
  drawing.prepend(focusLayer);
  const surfaces = [...focusLayer.children];
  const outline = [
    ...drawing.querySelectorAll('.logistic__structure path, .logistic__details path'),
  ];
  const hits = [...drawing.querySelectorAll('.logistic__dimensions circle')].map(
    (marker, index) => {
      const hit = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      hit.setAttribute('class', 'logistic-explorer__hit');
      hit.setAttribute('cx', marker.getAttribute('cx') ?? '0');
      hit.setAttribute('cy', marker.getAttribute('cy') ?? '0');
      hit.setAttribute('r', '48');
      drawing.append(hit);
      hit.addEventListener('click', () => select(index), events);
      return hit;
    }
  );

  /** @type {gsap.core.Tween | null} */
  let entrance = null;

  /** @param {number} index */
  function select(index) {
    for (const [position, row] of rows.entries()) {
      const active = position === index;
      row.setAttribute('aria-pressed', String(active));
      surfaces[position].classList.toggle('logistic-explorer__surface--active', active);
      for (const marker of annotationsInPlan[position])
        marker.classList.toggle('logistic-explorer__mark--active', active);
    }
  }

  select(0);
  for (const [index, row] of rows.entries())
    row.addEventListener('click', () => select(index), events);

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      if (reduced.matches) return;
      entrance = gsap.to(outline, {
        strokeDashoffset: 0,
        duration: 0.76,
        stagger: { amount: 0.44 },
        ease: 'power2.inOut',
        onComplete: () => {
          gsap.set(outline, { clearProps: 'strokeDasharray,strokeDashoffset' });
        },
      });
    },
    { threshold: 0.26 }
  );
  if (!reduced.matches) {
    gsap.set(outline, { strokeDasharray: '1 1', strokeDashoffset: 1 });
    observer.observe(drawing);
  }

  reduced.addEventListener(
    'change',
    () => {
      if (!reduced.matches) return;
      observer.disconnect();
      entrance?.kill();
      gsap.set(outline, { clearProps: 'strokeDasharray,strokeDashoffset' });
    },
    events
  );

  return () => {
    controller.abort();
    observer.disconnect();
    entrance?.kill();
    gsap.set(outline, {
      clearProps: 'strokeDasharray,strokeDashoffset',
    });
    for (const marker of annotationsInPlan.flat())
      marker.classList.remove('logistic-explorer__mark--active');
    focusLayer.remove();
    drawing.setAttribute('viewBox', originalViewBox);
    hits.forEach((hit) => hit.remove());
    explorer.remove();
  };
}

/**
 * Activa la edición para teléfono y restituye los nodos originales al salir.
 * @param {HTMLElement} section
 * @param {string[][]} annotations
 * @param {string} [year]
 */
export function setupLogisticEditorial(section, annotations, year) {
  const phone = matchMedia(PHONE_VIEW);
  const drawing = section.querySelector('.logistic__drawing');
  const architecture = section.querySelector('.logistic__architecture');
  const features = section.querySelector('.logistic__feature-list');
  const distribution = section.querySelector('.logistic__distribution');
  if (
    !(drawing instanceof SVGSVGElement) ||
    !(architecture instanceof HTMLElement) ||
    !(features instanceof HTMLElement) ||
    !(distribution instanceof HTMLElement)
  )
    return;

  /** @type {(() => void) | null} */
  let unmount = null;
  const apply = () => {
    if (!phone.matches) {
      unmount?.();
      unmount = null;
    } else if (!unmount) {
      const trigger = createIntegratedEdge();
      const editorial = createElement('div', {
        className: 'logistic-editorial',
        children: [
          createCompactDistribution(year),
          trigger,
          createElement('p', {
            className: 'logistic-editorial__legal',
            text: legalNotice,
          }),
        ],
      });
      section.classList.add('logistic--editorial');
      distribution.after(editorial);
      const stopExplorer = mountExplorer(drawing, architecture, annotations);
      const stopSheet = mountTechnicalSheet(trigger, features);
      unmount = () => {
        stopSheet();
        stopExplorer();
        editorial.remove();
        section.classList.remove('logistic--editorial');
      };
    }
  };
  phone.addEventListener('change', apply);
  apply();
}

// @ts-check

/**
 * warehouses.js — Sección «Bodegas», como lámina técnica de la línea Logistic.
 *
 * En vez de una cuadrícula de tarjetas, la sección se lee como un plano: la
 * nave dibujada con sus medidas acotadas, el cuadro de bodegas de la fase y
 * las características de la línea. Los metrajes y las alturas salen de
 * `data/warehouses.js`, y el aviso legal los acompaña.
 *
 * @module sections/warehouses
 */

import { createElement } from '../utils/dom.js';
import { warehouses, phaseTwoSummary } from '../data/warehouses.js';
import { legalNotice, productLines } from '../data/site-content.js';
import { formatSquareMeters } from '../utils/format.js';
import { prefersReducedMotion } from '../utils/environment.js';
import { setupLogisticEditorial } from './logistic-editorial.js';
import {
  createLogisticDrawing,
  createLogisticDetail,
} from '../components/logistic-drawings.js';

const FEATURES = [
  ['Almacenamiento en altura', 'Infraestructura optimizada para sistemas de racks.'],
  ['Diseño modular', 'Posibilidad de unir unidades según las necesidades operativas.'],
  ['Espacios adaptables', 'Oficinas, salas de ventas y servicios sanitarios.'],
  ['Circulación y maniobras', 'Calles amplias para transporte pesado y plataformas.'],
  ['Parqueo frontal', 'Áreas de estacionamiento frente a las bodegas.'],
  ['Acceso a nivel de piso', 'Ingreso directo para tráileres y operaciones de carga.'],
];

/** @param {string} text */
const label = (text) => createElement('p', { className: 'logistic__label', text });

function logisticAnnotations() {
  const specs = warehouses[0].specs;
  return [
    ['Altura libre al hombro', specs[0].value.replace('.00', '')],
    ['Altura a cumbrera', specs[1].value.replace('.00', '')],
    ['Acceso a tráiler', specs[2].value],
  ];
}

function logisticDeliveryYear() {
  return productLines.find(({ id }) => id === 'logistic')?.status.match(/\b\d{4}\b/)?.[0];
}

function createArchitecture() {
  const annotations = logisticAnnotations();
  return createElement('figure', {
    className: 'logistic__architecture',
    children: [
      createLogisticDrawing(),
      createElement('figcaption', {
        className: 'logistic__annotations',
        children: [
          createElement('dl', {
            className: 'logistic__measurements',
            children: annotations.map(([name, value], i) =>
              createElement('div', {
                className: 'logistic__measurement',
                attrs: { 'data-note': String(i + 1) },
                children: [
                  createElement('dt', {
                    children: [
                      createElement('span', {
                        className: 'logistic__note-key',
                        attrs: { 'aria-hidden': 'true' },
                        text: ['A', 'B', 'C'][i],
                      }),
                      name,
                    ],
                  }),
                  createElement('dd', { text: value }),
                ],
              })
            ),
          }),
        ],
      }),
    ],
  });
}

function createDistribution() {
  const units = createElement('ol', {
    className: 'logistic__units',
    children: warehouses.map((unit) =>
      createElement('li', {
        className: 'logistic__unit',
        children: [
          label(unit.name),
          createElement('p', {
            className: 'logistic__unit-area',
            text: formatSquareMeters(unit.areaSquareMeters),
          }),
        ],
      })
    ),
  });
  units.style.setProperty(
    '--logistic-units',
    warehouses.map(({ areaSquareMeters }) => `minmax(0, ${areaSquareMeters}fr)`).join(' ')
  );

  const available = warehouses.filter(({ status }) => status === 'available').length;
  const year = logisticDeliveryYear();

  return createElement('div', {
    className: 'logistic__distribution',
    children: [
      createElement('div', {
        className: 'logistic__total',
        children: [
          createElement('h3', {
            className: 'logistic__label',
            text: 'Distribución de unidades',
          }),
          createElement('p', {
            className: 'logistic__total-area',
            children: [
              createElement('span', {
                className: 'logistic__total-value',
                text: formatSquareMeters(phaseTwoSummary.totalAreaSquareMeters),
              }),
            ],
          }),
          createElement('p', {
            className: 'logistic__secondary',
            text: 'Superficie total',
          }),
        ],
      }),
      units,
      createElement('div', {
        className: 'logistic__availability',
        children: [
          createElement('p', { text: `${available} unidades disponibles` }),
          createElement('p', {
            text: year ? `Renta · Entrega estimada ${year}` : 'Renta',
          }),
        ],
      }),
      createElement('p', { className: 'logistic__legal', text: legalNotice }),
    ],
  });
}

function createFeatures() {
  return createElement('div', {
    className: 'logistic__features',
    children: [
      createElement('h3', {
        className: 'logistic__label',
        text: 'Características constructivas',
      }),
      createElement('ul', {
        className: 'logistic__feature-list',
        children: FEATURES.map(([title, description], index) =>
          createElement('li', {
            children: [
              createLogisticDetail(index),
              createElement('h4', { text: title }),
              createElement('p', { text: description }),
            ],
          })
        ),
      }),
    ],
  });
}

/**
 * Crea la sección de bodegas.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createWarehousesSection());
 */
export function createWarehousesSection() {
  return createElement('section', {
    className: 'logistic',
    attrs: { id: 'bodegas', 'aria-labelledby': 'bodegas-title' },
    children: [
      createElement('div', {
        className: 'container',
        children: [
          createElement('header', {
            className: 'logistic__header',
            children: [
              createElement('div', {
                children: [label('Bodegas Logistic'), label('Fase 02')],
              }),
              createElement('h2', {
                attrs: { id: 'bodegas-title' },
                children: [
                  'Infraestructura para ',
                  createElement('em', { text: 'grandes operaciones.' }),
                ],
              }),
            ],
          }),
          createArchitecture(),
          createDistribution(),
          createFeatures(),
        ],
      }),
    ],
  });
}

/**
 * Marca un bloque de la lámina cuando entra en pantalla, una sola vez.
 * @param {string} className - Clase del bloque.
 * @param {string} finalClass - Sufijo del modificador que lo deja dibujado.
 * @param {IntersectionObserverInit} options - Umbral y márgenes del observador.
 * @returns {void}
 */
function revealLogisticOnce(className, finalClass, options) {
  const element = document.querySelector(`.${className}`);
  if (!element) return;
  element.classList.add(`${className}--prepared`);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    element.classList.add(`${className}--${finalClass}`);
    observer.disconnect();
  }, options);
  observer.observe(element);
}

/**
 * Dibuja la lámina al llegar a ella.
 *
 * Con `prefers-reduced-motion` no hace nada: el dibujo ya está completo en su
 * estado de reposo, así que no hay nada que esperar.
 *
 * @returns {void}
 * @example
 * setupLogisticDrawing();
 */
export function setupLogisticDrawing() {
  const section = document.getElementById('bodegas');
  if (section)
    setupLogisticEditorial(section, logisticAnnotations(), logisticDeliveryYear());
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;
  revealLogisticOnce('logistic__architecture', 'drawn', { threshold: 0.16 });
  revealLogisticOnce('logistic__distribution', 'revealed', {
    threshold: 0.2,
    rootMargin: '0px 0px -13% 0px',
  });
}

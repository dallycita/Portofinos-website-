// @ts-check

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
 * Activa la edición para teléfono y restituye los nodos originales al salir.
 * @param {HTMLElement} section
 * @param {string} [year]
 */
export function setupLogisticEditorial(section, year) {
  const phone = matchMedia(PHONE_VIEW);
  const features = section.querySelector('.logistic__feature-list');
  const distribution = section.querySelector('.logistic__distribution');
  if (!(features instanceof HTMLElement) || !(distribution instanceof HTMLElement))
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
      const stopSheet = mountTechnicalSheet(trigger, features);
      unmount = () => {
        stopSheet();
        editorial.remove();
        section.classList.remove('logistic--editorial');
      };
    }
  };
  phone.addEventListener('change', apply);
  apply();
}

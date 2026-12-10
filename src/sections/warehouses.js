// @ts-check

/**
 * warehouses.js — Sección "Bodegas".
 *
 * Muestra la cuadrícula de tarjetas de bodega de la Fase 2 y un resumen con el
 * total de metros cuadrados. El aviso legal obligatorio acompaña a los metrajes.
 * La interacción (panel lateral, comparador, tilt) se agrega en la Fase 4.
 *
 * @module sections/warehouses
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { createWarehouseCard } from '../components/warehouse-card.js';
import { warehouses, phaseTwoSummary } from '../data/warehouses.js';
import { legalNotice } from '../data/site-content.js';
import { formatSquareMeters } from '../utils/format.js';

/**
 * Crea la línea de resumen de la fase (cantidad de bodegas y área total).
 * @returns {HTMLParagraphElement} Resumen de la fase.
 */
function createPhaseSummary() {
  const summary = createElement('p', { className: 'warehouses__summary' });

  const count = createElement('strong', {
    className: 'warehouses__summary-figure data-figure--condensed',
    text: String(phaseTwoSummary.warehouseCount),
  });
  const total = createElement('strong', {
    className: 'warehouses__summary-figure data-figure--condensed',
    text: formatSquareMeters(phaseTwoSummary.totalAreaSquareMeters),
  });

  summary.append(
    `${phaseTwoSummary.phaseLabel}: `,
    count,
    ' bodegas, ',
    total,
    ' en total.'
  );
  return summary;
}

/**
 * Crea la sección de bodegas.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createWarehousesSection());
 */
export function createWarehousesSection() {
  const heading = createSectionHeading({
    eyebrow: 'Bodegas',
    title: 'Cuatro bodegas',
    titleAccent: 'disponibles',
    id: 'bodegas-title',
    intro:
      'Metrajes confirmados de la Fase 2. Las especificaciones técnicas de cada bodega se entregan con la ficha a solicitud.',
  });

  // Región desplazable: `tabindex` la hace alcanzable para recorrerla con las
  // flechas del teclado, no solo con el ratón o el dedo.
  const grid = createElement('ul', {
    className: 'warehouses__grid',
    attrs: {
      tabindex: '0',
      role: 'group',
      'aria-label': 'Catálogo de bodegas, se desplaza en horizontal',
    },
    children: warehouses.map((warehouse, index) =>
      createElement('li', {
        className: 'warehouses__item',
        children: [createWarehouseCard(warehouse, index)],
      })
    ),
  });

  const legal = createElement('p', { className: 'warehouses__legal', text: legalNotice });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, createPhaseSummary(), grid, legal],
  });

  return createElement('section', {
    className: 'section section--surface warehouses',
    attrs: { id: 'bodegas', 'aria-labelledby': 'bodegas-title' },
    children: [inner],
  });
}

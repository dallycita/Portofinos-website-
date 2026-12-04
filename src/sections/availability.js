// @ts-check

/**
 * availability.js — Resumen de disponibilidad, arriba de la página.
 *
 * Pone la oferta a la vista de inmediato: las bodegas con su metraje y estado, y
 * el total de la Fase 2, para que un interesado entienda qué hay disponible sin
 * recorrer todo el sitio. El detalle completo (comparador, ficha) vive en la
 * sección "Bodegas". Lee los datos de `data/warehouses.js`.
 *
 * @module sections/availability
 */

import { createElement } from '../utils/dom.js';
import { createPendingTag } from '../components/pending-tag.js';
import { formatSquareMeters } from '../utils/format.js';
import { warehouses, phaseTwoSummary } from '../data/warehouses.js';
import { selectionStore } from '../state/selection-store.js';

/** Texto de estado para cada estado comercial (los no confirmados usan etiqueta). */
const STATUS_LABEL = { available: 'Disponible', occupied: 'Ocupada' };

/**
 * Crea una columna de bodega del resumen (número, área, estado y acceso a ficha).
 * @param {import('../data/warehouses.js').Warehouse} warehouse - Bodega.
 * @returns {HTMLElement} Columna del resumen.
 */
function createColumn(warehouse) {
  const number = createElement('span', {
    className: 'availability__number data-figure--condensed',
    text: warehouse.number,
    attrs: { 'aria-hidden': 'true' },
  });
  const area = createElement('span', {
    className: 'availability__area data-figure',
    text: formatSquareMeters(warehouse.areaSquareMeters),
  });

  const status =
    warehouse.status === 'unconfirmed'
      ? createPendingTag()
      : createElement('span', {
          className: `availability__status availability__status--${warehouse.status}`,
          text: STATUS_LABEL[warehouse.status],
        });

  const open = createElement('button', {
    className: 'availability__link',
    text: 'Ver ficha',
    attrs: { type: 'button', 'aria-label': `Ver ficha de ${warehouse.name}` },
  });
  open.addEventListener('click', () => selectionStore.selectWarehouse(warehouse.id));

  return createElement('div', {
    className: 'availability__column',
    children: [number, area, status, open],
  });
}

/**
 * Crea la sección de resumen de disponibilidad.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createAvailabilitySection());
 */
export function createAvailabilitySection() {
  const title = createElement('h2', {
    className: 'availability__title',
    text: 'Bodegas disponibles',
    attrs: { id: 'disponibilidad-title' },
  });
  const summary = createElement('p', { className: 'availability__summary' });
  summary.append(
    `${phaseTwoSummary.phaseLabel} · `,
    createElement('strong', {
      className: 'availability__total data-figure--condensed',
      text: formatSquareMeters(phaseTwoSummary.totalAreaSquareMeters),
    }),
    ' en total'
  );

  const header = createElement('div', {
    className: 'availability__header',
    children: [title, summary],
  });

  const grid = createElement('div', {
    className: 'availability__grid',
    children: warehouses.map(createColumn),
  });

  const inner = createElement('div', {
    className: 'container',
    children: [header, grid],
  });

  return createElement('section', {
    className: 'section section--tight section--surface availability',
    attrs: { id: 'disponibilidad', 'aria-labelledby': 'disponibilidad-title' },
    children: [inner],
  });
}

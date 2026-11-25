// @ts-check

/**
 * warehouse-card.js — Tarjeta de bodega.
 *
 * Muestra el número, el área y el estado de una bodega. En esta fase es una
 * tarjeta de presentación; la Fase 4 le conectará la apertura del panel lateral,
 * el comparador y la inclinación sutil (tilt). Lee cada bodega desde `data/`.
 *
 * @module components/warehouse-card
 */

import { createElement } from '../utils/dom.js';
import { createButton } from './button.js';
import { createPendingTag } from './pending-tag.js';
import { formatSquareMeters } from '../utils/format.js';

/**
 * Texto visible para cada estado comercial confirmado.
 * El estado 'unconfirmed' no se incluye: se muestra con la etiqueta de pendiente.
 * @type {Record<Exclude<import('../data/warehouses.js').WarehouseStatus, 'unconfirmed'>, string>}
 */
const STATUS_LABEL = {
  available: 'Disponible',
  occupied: 'Ocupada',
};

/**
 * Crea la insignia de estado de una bodega.
 * @param {import('../data/warehouses.js').WarehouseStatus} status - Estado comercial.
 * @returns {HTMLElement} Insignia de estado.
 */
function createStatusBadge(status) {
  if (status === 'unconfirmed') {
    return createPendingTag();
  }

  return createElement('span', {
    className: `warehouse-card__status warehouse-card__status--${status}`,
    text: STATUS_LABEL[status],
  });
}

/**
 * Crea la tarjeta de una bodega.
 * @param {import('../data/warehouses.js').Warehouse} warehouse - Bodega a mostrar.
 * @returns {HTMLElement} Elemento de la tarjeta.
 * @example
 * list.append(createWarehouseCard(warehouse));
 */
export function createWarehouseCard(warehouse) {
  const number = createElement('span', {
    className: 'warehouse-card__number data-figure--condensed',
    text: warehouse.number,
    attrs: { 'aria-hidden': 'true' },
  });

  const header = createElement('div', {
    className: 'warehouse-card__header',
    children: [number, createStatusBadge(warehouse.status)],
  });

  const name = createElement('h3', {
    className: 'warehouse-card__name',
    text: warehouse.name,
  });

  const areaValue = createElement('span', {
    className: 'warehouse-card__area data-figure',
    text: formatSquareMeters(warehouse.areaSquareMeters),
  });
  const areaLabel = createElement('span', {
    className: 'warehouse-card__area-label',
    text: 'Área construida',
  });
  const area = createElement('div', {
    className: 'warehouse-card__area-group',
    children: [areaLabel, areaValue],
  });

  const action = createButton({
    label: 'Solicitar ficha técnica',
    variant: 'primary',
    href: '#contacto',
    ariaLabel: `Solicitar ficha técnica de ${warehouse.name}`,
  });

  return createElement('article', {
    className: 'warehouse-card',
    attrs: { 'data-warehouse-id': warehouse.id },
    children: [header, name, area, action],
  });
}

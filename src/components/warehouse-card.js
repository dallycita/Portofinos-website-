// @ts-check

/**
 * warehouse-card.js — Tarjeta de bodega.
 *
 * Muestra el número, el área y el estado de una bodega, y permite abrir su ficha
 * en el panel lateral o agregarla al comparador. La tarjeta se suscribe al store
 * de selección para resaltarse cuando está seleccionada y reflejar si está en el
 * comparador. Lee cada bodega desde `data/`.
 *
 * @module components/warehouse-card
 */

import { createElement } from '../utils/dom.js';
import { createPendingTag } from './pending-tag.js';
import { formatSquareMeters } from '../utils/format.js';
import { selectionStore } from '../state/selection-store.js';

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

  // Cabecera tipo "placa" en verde profundo: el número grande como protagonista,
  // con rejilla técnica de fondo y la insignia de estado en la esquina.
  const grid = createElement('span', {
    className: 'warehouse-card__grid',
    attrs: { 'aria-hidden': 'true' },
  });
  const media = createElement('div', {
    className: 'warehouse-card__media',
    children: [grid, number, createStatusBadge(warehouse.status)],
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

  const viewButton = createElement('button', {
    className: 'button button--primary warehouse-card__view',
    text: 'Ver ficha técnica',
    attrs: { type: 'button', 'aria-label': `Ver ficha técnica de ${warehouse.name}` },
  });
  viewButton.addEventListener('click', () => {
    selectionStore.selectWarehouse(warehouse.id);
  });

  const compareButton = createElement('button', {
    className: 'warehouse-card__compare',
    attrs: { type: 'button' },
  });
  compareButton.addEventListener('click', () => {
    selectionStore.toggleComparison(warehouse.id);
  });

  const actions = createElement('div', {
    className: 'warehouse-card__actions',
    children: [viewButton, compareButton],
  });

  const body = createElement('div', {
    className: 'warehouse-card__body',
    children: [name, area, actions],
  });

  const card = createElement('article', {
    className: 'warehouse-card',
    attrs: { 'data-warehouse-id': warehouse.id },
    children: [media, body],
  });

  // La tarjeta reacciona al estado compartido: resaltado y estado del comparador.
  selectionStore.subscribe((state) => {
    const isSelected = state.selectedWarehouseId === warehouse.id;
    card.classList.toggle('warehouse-card--selected', isSelected);

    const inComparison = state.comparisonIds.includes(warehouse.id);
    card.classList.toggle('warehouse-card--comparing', inComparison);
    compareButton.textContent = inComparison ? 'Quitar del comparador' : 'Comparar';
    compareButton.setAttribute('aria-pressed', String(inComparison));
    compareButton.disabled = !inComparison && !selectionStore.canAddComparison();
  });

  return card;
}

// @ts-check

/**
 * warehouse-card.js — Tarjeta de bodega.
 *
 * Tarjeta de catálogo al modo de la referencia: la fotografía ocupa toda la
 * tarjeta, con la insignia de estado arriba a la izquierda, el número en champán
 * arriba a la derecha y, al pie, un panel esmerilado con el nombre, el área y la
 * acción de abrir la ficha.
 *
 * La tarjeta se suscribe al store de selección para resaltarse cuando está
 * seleccionada y reflejar si está en el comparador. Lee cada bodega desde
 * `data/`. La entrada y el movimiento los pone `animations/warehouses-reveal`.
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
 * Renders del parque que sirven de fondo a las tarjetas.
 *
 * NO son una propiedad de cada bodega ni dicen cómo es esa bodega en concreto:
 * se reparten por posición, como imagen ilustrativa. Por eso la sección lleva
 * siempre el aviso "Imágenes ilustrativas. Áreas sujetas a cambios finales.".
 * @type {string[]}
 */
const ILLUSTRATIVE_RENDERS = [
  '/images/galeria-bodega-02-operacion.webp',
  '/images/galeria-patio-maniobras.webp',
  '/images/galeria-bodega-01-parqueo.webp',
  '/images/galeria-calle-servicio.webp',
];

/**
 * Crea la insignia de estado de una bodega (punto de color + texto).
 * @param {import('../data/warehouses.js').WarehouseStatus} status - Estado comercial.
 * @returns {HTMLElement} Insignia de estado.
 */
function createStatusBadge(status) {
  if (status === 'unconfirmed') {
    return createPendingTag();
  }

  return createElement('span', {
    className: `warehouse-card__status warehouse-card__status--${status}`,
    children: [
      createElement('span', {
        className: 'warehouse-card__status-dot',
        attrs: { 'aria-hidden': 'true' },
      }),
      createElement('span', { text: STATUS_LABEL[status] }),
    ],
  });
}

/**
 * Crea la fotografía de fondo de la tarjeta, con su velo de legibilidad.
 * @param {number} index - Posición de la bodega en la lista, desde cero.
 * @returns {HTMLElement} Capa de medio.
 */
function createMedia(index) {
  const photo = createElement('img', {
    className: 'warehouse-card__photo',
    attrs: {
      src: ILLUSTRATIVE_RENDERS[index % ILLUSTRATIVE_RENDERS.length] ?? '',
      alt: '',
      loading: 'lazy',
      decoding: 'async',
    },
  });
  return createElement('div', {
    className: 'warehouse-card__media',
    attrs: { 'aria-hidden': 'true' },
    children: [photo],
  });
}

/**
 * Crea la tarjeta de una bodega.
 * @param {import('../data/warehouses.js').Warehouse} warehouse - Bodega a mostrar.
 * @param {number} [index=0] - Posición en la lista, para repartir los renders.
 * @returns {HTMLElement} Elemento de la tarjeta.
 * @example
 * list.append(createWarehouseCard(warehouse, 0));
 */
export function createWarehouseCard(warehouse, index = 0) {
  // El número va enmascarado: `warehouses-reveal` lo hace subir a su sitio.
  const number = createElement('span', {
    className: 'warehouse-card__number',
    attrs: { 'aria-hidden': 'true' },
    children: [
      createElement('span', {
        className: 'warehouse-card__number-value data-figure--condensed',
        text: warehouse.number,
      }),
    ],
  });

  const eyebrow = createElement('p', {
    className: 'warehouse-card__eyebrow',
    text: 'Fase 2 · Logistic',
  });
  const name = createElement('h3', {
    className: 'warehouse-card__name',
    text: warehouse.name,
  });

  const area = createElement('span', {
    className: 'warehouse-card__area data-figure',
    text: formatSquareMeters(warehouse.areaSquareMeters),
  });

  const compareButton = createElement('button', {
    className: 'warehouse-card__compare',
    attrs: { type: 'button' },
  });
  compareButton.addEventListener('click', () => {
    selectionStore.toggleComparison(warehouse.id);
  });

  const openButton = createElement('button', {
    className: 'warehouse-card__open',
    attrs: {
      type: 'button',
      'aria-label': `Ver ficha técnica de ${warehouse.name}`,
    },
    children: [
      createElement('span', {
        attrs: { 'aria-hidden': 'true' },
        text: '→',
      }),
    ],
  });
  openButton.addEventListener('click', () => {
    selectionStore.selectWarehouse(warehouse.id);
  });

  const meta = createElement('div', {
    className: 'warehouse-card__meta',
    children: [
      area,
      createElement('div', {
        className: 'warehouse-card__controls',
        children: [compareButton, openButton],
      }),
    ],
  });

  // Panel esmerilado al pie, como en la referencia.
  const panel = createElement('div', {
    className: 'warehouse-card__panel',
    children: [eyebrow, name, meta],
  });

  const card = createElement('article', {
    className: 'warehouse-card',
    attrs: { 'data-warehouse-id': warehouse.id },
    children: [createMedia(index), createStatusBadge(warehouse.status), number, panel],
  });

  // La tarjeta reacciona al estado compartido: resaltado y estado del comparador.
  selectionStore.subscribe((state) => {
    const isSelected = state.selectedWarehouseId === warehouse.id;
    card.classList.toggle('warehouse-card--selected', isSelected);

    const inComparison = state.comparisonIds.includes(warehouse.id);
    card.classList.toggle('warehouse-card--comparing', inComparison);
    compareButton.textContent = inComparison ? 'Quitar' : 'Comparar';
    compareButton.setAttribute(
      'aria-label',
      inComparison
        ? `Quitar ${warehouse.name} del comparador`
        : `Comparar ${warehouse.name}`
    );
    compareButton.setAttribute('aria-pressed', String(inComparison));
    compareButton.disabled = !inComparison && !selectionStore.canAddComparison();
  });

  return card;
}

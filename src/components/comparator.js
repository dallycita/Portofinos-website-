// @ts-check

/**
 * comparator.js — Comparador de bodegas (hasta 3).
 *
 * Monta una bandeja inferior que aparece cuando hay bodegas en el comparador y
 * un diálogo con una tabla que las enfrenta (área y especificaciones, con la
 * etiqueta de pendiente donde el dato no está confirmado). Se sincroniza con el
 * store de selección. El diálogo gestiona foco, Escape y cierre por fondo.
 *
 * @module components/comparator
 */

import { applyButtonLayers } from './button.js';
import { createElement } from '../utils/dom.js';
import { createPendingTag } from './pending-tag.js';
import { formatSquareMeters } from '../utils/format.js';
import { findWarehouseById, isPending } from '../data/warehouses.js';
import { selectionStore, MAX_COMPARISON } from '../state/selection-store.js';
import { pushPageInert, popPageInert } from '../utils/page-inert.js';

/** Mínimo de bodegas para que la comparación tenga sentido. */
const MIN_TO_COMPARE = 2;

/** Selector de elementos enfocables dentro del diálogo. */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

/**
 * Resuelve las bodegas actualmente en el comparador.
 * @returns {import('../data/warehouses.js').Warehouse[]} Bodegas en comparación.
 */
function getComparedWarehouses() {
  return selectionStore
    .getState()
    .comparisonIds.map((id) => findWarehouseById(id))
    .filter(
      /** @returns {warehouse is import('../data/warehouses.js').Warehouse} */
      (warehouse) => warehouse !== undefined
    );
}

/**
 * Construye una celda con un valor o la etiqueta de pendiente.
 * @param {'th' | 'td'} tag - Etiqueta de la celda.
 * @param {string} value - Valor, o el marcador de pendiente.
 * @returns {HTMLTableCellElement} Celda.
 */
function createValueCell(tag, value) {
  const cell = createElement(tag, { className: 'comparator__cell' });
  if (isPending(value)) {
    cell.append(createPendingTag());
  } else {
    cell.textContent = value;
  }
  return cell;
}

/**
 * Construye la tabla comparativa de las bodegas seleccionadas.
 * @param {import('../data/warehouses.js').Warehouse[]} warehouses - Bodegas a comparar.
 * @returns {HTMLTableElement} Tabla comparativa.
 */
function buildComparisonTable(warehouses) {
  // Encabezado: una columna por bodega.
  const headRow = createElement('tr', {
    children: [
      createElement('th', { className: 'comparator__row-head', attrs: { scope: 'row' } }),
      ...warehouses.map((warehouse) =>
        createElement('th', {
          className: 'comparator__col-head',
          text: warehouse.name,
          attrs: { scope: 'col' },
        })
      ),
    ],
  });

  // Fila de área.
  const areaRow = createElement('tr', {
    children: [
      createElement('th', {
        className: 'comparator__row-head',
        text: 'Área construida',
        attrs: { scope: 'row' },
      }),
      ...warehouses.map((warehouse) =>
        createValueCell('td', formatSquareMeters(warehouse.areaSquareMeters))
      ),
    ],
  });

  // Filas de especificaciones: se usan las etiquetas de la primera bodega como
  // referencia, ya que todas comparten el mismo conjunto de especificaciones.
  const [reference] = warehouses;
  const specRows = (reference?.specs ?? []).map((spec, index) =>
    createElement('tr', {
      children: [
        createElement('th', {
          className: 'comparator__row-head',
          text: spec.label,
          attrs: { scope: 'row' },
        }),
        ...warehouses.map((warehouse) =>
          createValueCell('td', warehouse.specs[index]?.value ?? '')
        ),
      ],
    })
  );

  const thead = createElement('thead', { children: [headRow] });
  const tbody = createElement('tbody', { children: [areaRow, ...specRows] });

  return createElement('table', {
    className: 'comparator__table',
    children: [thead, tbody],
  });
}

/**
 * Monta el comparador (bandeja + diálogo) y lo conecta al store.
 * @returns {void}
 * @example
 * setupComparator();
 */
export function setupComparator() {
  /** Foco previo, para devolverlo al cerrar el diálogo. */
  let lastFocusedElement = /** @type {HTMLElement | null} */ (null);

  // --- Bandeja inferior ---
  const count = createElement('span', {
    className: 'comparator-tray__count data-figure',
  });
  const chips = createElement('ul', { className: 'comparator-tray__chips' });

  const openButton = applyButtonLayers(
    createElement('button', {
      className: 'button button--primary comparator-tray__open',
      attrs: { type: 'button' },
    }),
    'Ver comparación'
  );
  const clearButton = createElement('button', {
    className: 'comparator-tray__clear',
    text: 'Limpiar',
    attrs: { type: 'button' },
  });
  clearButton.addEventListener('click', () => selectionStore.clearComparison());

  const tray = createElement('div', {
    className: 'comparator-tray',
    attrs: { 'aria-label': 'Comparador de bodegas', 'aria-hidden': 'true' },
    children: [
      createElement('div', {
        className: 'comparator-tray__info',
        children: [
          createElement('span', {
            className: 'comparator-tray__label',
            text: 'Comparar',
          }),
          count,
        ],
      }),
      chips,
      createElement('div', {
        className: 'comparator-tray__actions',
        children: [openButton, clearButton],
      }),
    ],
  });

  // --- Diálogo ---
  const backdrop = createElement('div', { className: 'comparator__backdrop' });
  const dialogBody = createElement('div', { className: 'comparator__body' });
  const dialogTitle = createElement('h2', {
    className: 'comparator__title',
    text: 'Comparación de bodegas',
    attrs: { id: 'comparator-title' },
  });
  const dialogClose = createElement('button', {
    className: 'warehouse-panel__close',
    text: '✕',
    attrs: { type: 'button', 'aria-label': 'Cerrar comparación' },
  });

  const dialog = createElement('div', {
    className: 'comparator',
    attrs: {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'comparator-title',
      'aria-hidden': 'true',
    },
    children: [
      createElement('div', {
        className: 'comparator__head',
        children: [dialogTitle, dialogClose],
      }),
      dialogBody,
    ],
  });

  document.body.append(tray, backdrop, dialog);

  /**
   * Abre el diálogo con la tabla al día.
   * @returns {void}
   */
  function openDialog() {
    const warehouses = getComparedWarehouses();
    if (warehouses.length < MIN_TO_COMPARE) {
      return;
    }
    dialogBody.replaceChildren(buildComparisonTable(warehouses));
    lastFocusedElement = /** @type {HTMLElement | null} */ (document.activeElement);
    dialog.classList.add('comparator--open');
    backdrop.classList.add('comparator__backdrop--visible');
    dialog.setAttribute('aria-hidden', 'false');
    document.body.classList.add('has-open-panel');
    pushPageInert();
    dialogClose.focus();
  }

  /**
   * Cierra el diálogo y devuelve el foco.
   * @returns {void}
   */
  function closeDialog() {
    const wasOpen = dialog.classList.contains('comparator--open');
    dialog.classList.remove('comparator--open');
    backdrop.classList.remove('comparator__backdrop--visible');
    dialog.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('has-open-panel');
    if (wasOpen) {
      popPageInert();
    }
    if (lastFocusedElement) {
      lastFocusedElement.focus();
    }
  }

  openButton.addEventListener('click', openDialog);
  dialogClose.addEventListener('click', closeDialog);
  backdrop.addEventListener('click', closeDialog);
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeDialog();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    const focusable = /** @type {HTMLElement[]} */ (
      Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR))
    );
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /**
   * Refresca la bandeja (conteo, chips y botones) según el store.
   * @param {import('../state/selection-store.js').SelectionState} state - Estado.
   * @returns {void}
   */
  function refreshTray(state) {
    const total = state.comparisonIds.length;
    tray.setAttribute('aria-hidden', String(total === 0));
    tray.classList.toggle('comparator-tray--visible', total > 0);
    count.textContent = `${total}/${MAX_COMPARISON}`;
    openButton.disabled = total < MIN_TO_COMPARE;

    const chipItems = state.comparisonIds.map((id) => {
      const warehouse = findWarehouseById(id);
      const label = warehouse ? warehouse.name : id;
      const remove = createElement('button', {
        className: 'comparator-tray__chip-remove',
        text: '✕',
        attrs: { type: 'button', 'aria-label': `Quitar ${label} del comparador` },
      });
      remove.addEventListener('click', () => selectionStore.toggleComparison(id));
      return createElement('li', {
        className: 'comparator-tray__chip',
        children: [createElement('span', { text: label }), remove],
      });
    });
    chips.replaceChildren(...chipItems);

    // Si quedan menos bodegas de las necesarias, cierra el diálogo abierto.
    if (total < MIN_TO_COMPARE && dialog.classList.contains('comparator--open')) {
      closeDialog();
    }
  }

  selectionStore.subscribe(refreshTray);
}

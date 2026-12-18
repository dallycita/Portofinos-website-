// @ts-check

/**
 * warehouse-panel.js — Panel lateral con la ficha técnica de una bodega.
 *
 * Es un diálogo que entra desde la derecha cuando se selecciona una bodega en
 * el store. Muestra metraje, estado, especificaciones (con etiqueta de pendiente
 * donde el dato no está confirmado) y acciones. Gestiona accesibilidad: rol de
 * diálogo, foco atrapado, cierre con Escape y restauración del foco al abrir.
 *
 * @module components/warehouse-panel
 */

import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { createElement } from '../utils/dom.js';
import { applyButtonLayers, createButton } from './button.js';
import { createPendingTag } from './pending-tag.js';
import { formatSquareMeters } from '../utils/format.js';
import { findWarehouseById, isPending } from '../data/warehouses.js';
import { selectionStore } from '../state/selection-store.js';
import { pushPageInert, popPageInert } from '../utils/page-inert.js';
import { features } from '../config/features.js';
import { prefersReducedMotion } from '../utils/environment.js';

gsap.registerPlugin(Flip);

/**
 * Anima el panel para que parezca que crece desde la tarjeta que lo abrió.
 * Usa GSAP Flip: coloca el panel sobre la tarjeta y lo lleva a su posición
 * natural. Si algo falla, el panel simplemente aparece sin la transición.
 * @param {HTMLElement} dialog - El panel.
 * @param {string} warehouseId - Id de la bodega abierta.
 * @returns {void}
 */
function expandFromCard(dialog, warehouseId) {
  if (!features.flipFichas || prefersReducedMotion()) {
    return;
  }
  const card = document.querySelector(
    `.warehouse-card[data-warehouse-id="${warehouseId}"]`
  );
  if (!(card instanceof HTMLElement)) {
    return;
  }
  try {
    Flip.fit(dialog, card, { scale: true });
    const fromCardState = Flip.getState(dialog);
    gsap.set(dialog, { clearProps: 'transform,width,height' });
    Flip.from(fromCardState, {
      duration: 0.55,
      ease: 'power3.inOut',
      absolute: true,
    });
  } catch {
    // Ante cualquier incompatibilidad, se deja el panel en su posición natural.
    gsap.set(dialog, { clearProps: 'transform,width,height' });
  }
}

/** Selector de elementos enfocables, para atrapar el foco dentro del panel. */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

/**
 * Crea la lista de características confirmadas de una bodega.
 * @param {import('../data/warehouses.js').Warehouse} warehouse - Bodega.
 * @returns {HTMLUListElement} Lista de características.
 */
function createFeaturesList(warehouse) {
  const items = warehouse.features.map((feature) =>
    createElement('li', { className: 'warehouse-panel__feature', text: feature })
  );
  return createElement('ul', { className: 'warehouse-panel__features', children: items });
}

/**
 * Crea la lista de especificaciones técnicas de una bodega.
 * @param {import('../data/warehouses.js').Warehouse} warehouse - Bodega.
 * @returns {HTMLDListElement} Lista de especificaciones.
 */
function createSpecsList(warehouse) {
  const rows = warehouse.specs.map((spec) => {
    const term = createElement('dt', {
      className: 'warehouse-panel__spec-label',
      text: spec.label,
    });
    const detail = createElement('dd', { className: 'warehouse-panel__spec-value' });
    if (isPending(spec.value)) {
      detail.append(createPendingTag());
    } else {
      detail.classList.add('data-figure');
      detail.textContent = spec.value;
    }
    return createElement('div', {
      className: 'warehouse-panel__spec',
      children: [term, detail],
    });
  });

  return createElement('dl', { className: 'warehouse-panel__specs', children: rows });
}

/**
 * Monta el panel lateral de ficha y lo conecta al store de selección.
 * El panel se abre al seleccionar una bodega y se cierra al limpiar la selección.
 * @returns {void}
 * @example
 * setupWarehousePanel();
 */
export function setupWarehousePanel() {
  /** Elemento que tenía el foco antes de abrir, para devolvérselo al cerrar. */
  let lastFocusedElement = /** @type {HTMLElement | null} */ (null);

  /** Botón "comparar" actual, para actualizarlo en sitio sin re-renderizar. */
  let compareButton = /** @type {HTMLButtonElement | null} */ (null);

  const backdrop = createElement('div', { className: 'warehouse-panel__backdrop' });

  const title = createElement('h2', {
    className: 'warehouse-panel__title',
    attrs: { id: 'warehouse-panel-title' },
  });

  const closeButton = createElement('button', {
    className: 'warehouse-panel__close',
    attrs: { type: 'button', 'aria-label': 'Cerrar ficha' },
    text: '✕',
  });

  const body = createElement('div', { className: 'warehouse-panel__body' });

  const dialog = createElement('aside', {
    className: 'warehouse-panel',
    attrs: {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'warehouse-panel-title',
      'aria-hidden': 'true',
    },
    children: [
      createElement('div', {
        className: 'warehouse-panel__head',
        children: [title, closeButton],
      }),
      body,
    ],
  });

  document.body.append(backdrop, dialog);

  /**
   * Devuelve los elementos enfocables visibles dentro del panel.
   * @returns {HTMLElement[]} Elementos enfocables.
   */
  function getFocusable() {
    return Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR));
  }

  /**
   * Atrapa el foco dentro del panel mientras está abierto (ciclo con Tab).
   * @param {KeyboardEvent} event - Evento de teclado.
   * @returns {void}
   */
  function trapFocus(event) {
    if (event.key !== 'Tab') {
      return;
    }
    const focusable = getFocusable();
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
  }

  /**
   * Cierra el panel limpiando la selección (el store dispara el cierre real).
   * @returns {void}
   */
  function requestClose() {
    selectionStore.clearSelection();
  }

  /**
   * Actualiza el texto y los atributos del botón "comparar" según el store,
   * en sitio, para no perder el foco al cambiar el comparador.
   * @param {string} warehouseId - Id de la bodega mostrada.
   * @returns {void}
   */
  function updateCompareButton(warehouseId) {
    if (!compareButton) {
      return;
    }
    const inComparison = selectionStore.isInComparison(warehouseId);
    const canAdd = selectionStore.canAddComparison();
    applyButtonLayers(
      compareButton,
      inComparison ? 'Quitar del comparador' : 'Agregar al comparador'
    );
    compareButton.setAttribute('aria-pressed', String(inComparison));
    compareButton.disabled = !inComparison && !canAdd;
  }

  /**
   * Renderiza una bodega en el cuerpo del panel.
   * @param {import('../data/warehouses.js').Warehouse} warehouse - Bodega a mostrar.
   * @returns {void}
   */
  function renderWarehouse(warehouse) {
    title.textContent = warehouse.name;

    const eyebrow = createElement('p', {
      className: 'eyebrow warehouse-panel__eyebrow',
      text: 'Ficha de bodega',
    });

    const areaValue = createElement('p', {
      className: 'warehouse-panel__area data-figure',
      text: formatSquareMeters(warehouse.areaSquareMeters),
    });
    const areaLabel = createElement('p', {
      className: 'warehouse-panel__area-label',
      text: 'Área construida',
    });

    compareButton = createElement('button', {
      className: 'button button--secondary warehouse-panel__compare',
      attrs: { type: 'button' },
    });
    compareButton.addEventListener('click', () => {
      selectionStore.toggleComparison(warehouse.id);
    });
    updateCompareButton(warehouse.id);

    const requestButton = createButton({
      label: 'Solicitar ficha técnica',
      variant: 'primary',
      href: '#contacto',
      ariaLabel: `Solicitar ficha técnica de ${warehouse.name}`,
    });
    requestButton.addEventListener('click', requestClose);

    const actions = createElement('div', {
      className: 'warehouse-panel__actions',
      children: [requestButton, compareButton],
    });

    const featuresTitle = createElement('p', {
      className: 'warehouse-panel__group-title',
      text: 'Características',
    });
    const specsTitle = createElement('p', {
      className: 'warehouse-panel__group-title',
      text: 'Especificaciones técnicas',
    });

    body.replaceChildren(
      eyebrow,
      areaLabel,
      areaValue,
      featuresTitle,
      createFeaturesList(warehouse),
      specsTitle,
      createSpecsList(warehouse),
      actions
    );
  }

  /** Si el panel está abierto (evita inertar/reactivar el fondo dos veces). */
  let isOpen = false;

  /**
   * Abre el panel, inerta el fondo y mueve el foco al botón de cierre.
   * Es idempotente: al cambiar de bodega con el panel ya abierto, no reinerta.
   * @returns {void}
   */
  function open() {
    dialog.classList.add('warehouse-panel--open');
    backdrop.classList.add('warehouse-panel__backdrop--visible');
    dialog.setAttribute('aria-hidden', 'false');
    document.body.classList.add('has-open-panel');
    if (!isOpen) {
      lastFocusedElement = /** @type {HTMLElement | null} */ (document.activeElement);
      pushPageInert();
      const openId = selectionStore.getState().selectedWarehouseId;
      if (openId) {
        expandFromCard(dialog, openId);
      }
      isOpen = true;
    }
    closeButton.focus();
  }

  /**
   * Cierra el panel, reactiva el fondo y devuelve el foco a quien lo abrió.
   * @returns {void}
   */
  function close() {
    dialog.classList.remove('warehouse-panel--open');
    backdrop.classList.remove('warehouse-panel__backdrop--visible');
    dialog.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('has-open-panel');
    if (isOpen) {
      popPageInert();
      isOpen = false;
    }
    if (lastFocusedElement) {
      lastFocusedElement.focus();
    }
  }

  closeButton.addEventListener('click', requestClose);
  backdrop.addEventListener('click', requestClose);
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      requestClose();
    } else {
      trapFocus(event);
    }
  });

  // Id de la bodega abierta; evita re-abrir o re-renderizar cuando no cambió.
  let openWarehouseId = /** @type {string | null} */ (null);
  selectionStore.subscribe((state) => {
    if (state.selectedWarehouseId === openWarehouseId) {
      // Misma bodega abierta: solo pudo cambiar el comparador; actualiza el botón.
      if (openWarehouseId) {
        updateCompareButton(openWarehouseId);
      }
      return;
    }

    openWarehouseId = state.selectedWarehouseId;

    if (!openWarehouseId) {
      close();
      return;
    }

    const warehouse = findWarehouseById(openWarehouseId);
    if (!warehouse) {
      return;
    }
    renderWarehouse(warehouse);
    open();
  });
}

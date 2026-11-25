// @ts-check

/**
 * selection-store.js — Estado compartido de selección de bodegas.
 *
 * Mantiene qué bodega está seleccionada (para el panel lateral y, en la Fase 5,
 * el resaltado en el mapa 3D) y cuáles están en el comparador (hasta 3). Las
 * vistas se suscriben con `subscribe` y reaccionan a los cambios, sin acoplarse
 * entre sí ni usar librerías. Es un único singleton para todo el sitio.
 *
 * @module state/selection-store
 */

/** Máximo de bodegas que se pueden comparar a la vez. */
export const MAX_COMPARISON = 3;

/**
 * Estado de selección.
 * @typedef {object} SelectionState
 * @property {string | null} selectedWarehouseId - Bodega abierta en el panel, o `null`.
 * @property {string[]} comparisonIds - Ids de bodegas en el comparador (orden de alta).
 */

/**
 * Oyente que se invoca tras cada cambio de estado, con el estado ya actualizado.
 * @callback SelectionListener
 * @param {SelectionState} state - Estado actual (copia de solo lectura).
 * @returns {void}
 */

/**
 * Crea el store de selección. Se exporta una sola instancia (`selectionStore`).
 * @returns {{
 *   getState: () => SelectionState,
 *   subscribe: (listener: SelectionListener) => (() => void),
 *   selectWarehouse: (id: string) => void,
 *   clearSelection: () => void,
 *   toggleComparison: (id: string) => boolean,
 *   clearComparison: () => void,
 *   isInComparison: (id: string) => boolean,
 *   canAddComparison: () => boolean,
 * }} API del store.
 */
function createSelectionStore() {
  /** @type {string | null} */
  let selectedWarehouseId = null;
  /** @type {string[]} */
  let comparisonIds = [];

  /** @type {Set<SelectionListener>} */
  const listeners = new Set();

  /**
   * Devuelve una copia del estado para que nadie lo mute por fuera.
   * @returns {SelectionState} Estado actual.
   */
  function getState() {
    return { selectedWarehouseId, comparisonIds: [...comparisonIds] };
  }

  /**
   * Notifica a todos los oyentes el estado actual.
   * @returns {void}
   */
  function notify() {
    const snapshot = getState();
    for (const listener of listeners) {
      listener(snapshot);
    }
  }

  return {
    getState,

    /**
     * Suscribe un oyente y lo invoca una vez con el estado inicial.
     * @param {SelectionListener} listener - Oyente a registrar.
     * @returns {() => void} Función para cancelar la suscripción.
     */
    subscribe(listener) {
      listeners.add(listener);
      listener(getState());
      return () => listeners.delete(listener);
    },

    /**
     * Marca una bodega como seleccionada (abre su ficha).
     * @param {string} id - Id de la bodega.
     * @returns {void}
     */
    selectWarehouse(id) {
      if (selectedWarehouseId === id) {
        return;
      }
      selectedWarehouseId = id;
      notify();
    },

    /**
     * Quita la selección actual (cierra la ficha).
     * @returns {void}
     */
    clearSelection() {
      if (selectedWarehouseId === null) {
        return;
      }
      selectedWarehouseId = null;
      notify();
    },

    /**
     * Agrega o quita una bodega del comparador, respetando el máximo.
     * @param {string} id - Id de la bodega.
     * @returns {boolean} `true` si quedó en el comparador; `false` si se quitó o
     *   no se pudo agregar por haber alcanzado el máximo.
     */
    toggleComparison(id) {
      if (comparisonIds.includes(id)) {
        comparisonIds = comparisonIds.filter((current) => current !== id);
        notify();
        return false;
      }
      if (comparisonIds.length >= MAX_COMPARISON) {
        return false;
      }
      comparisonIds = [...comparisonIds, id];
      notify();
      return true;
    },

    /**
     * Vacía el comparador.
     * @returns {void}
     */
    clearComparison() {
      if (comparisonIds.length === 0) {
        return;
      }
      comparisonIds = [];
      notify();
    },

    /**
     * Indica si una bodega está en el comparador.
     * @param {string} id - Id de la bodega.
     * @returns {boolean} `true` si está en el comparador.
     */
    isInComparison(id) {
      return comparisonIds.includes(id);
    },

    /**
     * Indica si aún se pueden agregar bodegas al comparador.
     * @returns {boolean} `true` si no se ha alcanzado el máximo.
     */
    canAddComparison() {
      return comparisonIds.length < MAX_COMPARISON;
    },
  };
}

/** Instancia única del store de selección para todo el sitio. */
export const selectionStore = createSelectionStore();

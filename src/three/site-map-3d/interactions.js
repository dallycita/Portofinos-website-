// @ts-check

/**
 * interactions.js — Hover y clic sobre las bodegas del mapa 3D.
 *
 * Lanza rayos desde el puntero para resaltar la bodega bajo el cursor y, al
 * hacer clic, abre su ficha a través del store de selección. También escucha el
 * store para reflejar la bodega seleccionada desde cualquier parte del sitio
 * (tarjeta, panel o comparador), de modo que la sincronía es en ambos sentidos.
 *
 * @module three/site-map-3d/interactions
 */

import * as THREE from 'three';
import { selectionStore } from '../../state/selection-store.js';

/**
 * Sube por la jerarquía hasta encontrar el id de bodega de un objeto.
 * @param {THREE.Object3D | null} object - Objeto inicial.
 * @returns {string | null} Id de la bodega, o `null` si no pertenece a una.
 */
function findWarehouseId(object) {
  let current = object;
  while (current) {
    const id = current.userData?.warehouseId;
    if (typeof id === 'string') {
      return id;
    }
    current = current.parent;
  }
  return null;
}

/**
 * Conecta las interacciones de hover/clic del mapa con el store.
 * @param {object} params - Dependencias.
 * @param {THREE.PerspectiveCamera} params.camera - Cámara activa.
 * @param {HTMLElement} params.domElement - Elemento que recibe los eventos.
 * @param {import('./models/procedural-model.js').ParkModel} params.model - Modelo del parque.
 * @param {() => void} [params.onChange] - Aviso de que la escena debe redibujarse.
 * @returns {{ dispose: () => void }} Controlador con limpieza de eventos.
 */
export function setupInteractions({ camera, domElement, model, onChange }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let hoveredId = /** @type {string | null} */ (null);
  let selectedId = /** @type {string | null} */ (null);

  /**
   * Aplica a cada bodega el estado visual que corresponde (selección > hover).
   * @returns {void}
   */
  function refreshStates() {
    for (const [id, object] of model.warehouses) {
      const state =
        id === selectedId ? 'selected' : id === hoveredId ? 'hover' : 'default';
      object.userData.setState?.(state);
    }
    onChange?.();
  }

  /**
   * Calcula qué bodega está bajo el puntero, si alguna.
   * @param {PointerEvent} event - Evento de puntero.
   * @returns {string | null} Id de la bodega bajo el cursor, o `null`.
   */
  function pickWarehouseId(event) {
    const rect = domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(model.object, true);
    return hits.length > 0 ? findWarehouseId(hits[0].object) : null;
  }

  /**
   * Maneja el movimiento del puntero: actualiza el hover y el cursor.
   * @param {PointerEvent} event - Evento de puntero.
   * @returns {void}
   */
  function onPointerMove(event) {
    const id = pickWarehouseId(event);
    if (id !== hoveredId) {
      hoveredId = id;
      domElement.style.cursor = id ? 'pointer' : 'grab';
      refreshStates();
    }
  }

  /**
   * Maneja el clic: si hay una bodega bajo el cursor, abre su ficha.
   * @param {PointerEvent} event - Evento de puntero.
   * @returns {void}
   */
  function onClick(event) {
    const id = pickWarehouseId(event);
    if (id) {
      selectionStore.selectWarehouse(id);
    }
  }

  /**
   * Limpia el hover cuando el puntero sale del lienzo.
   * @returns {void}
   */
  function onPointerLeave() {
    if (hoveredId !== null) {
      hoveredId = null;
      domElement.style.cursor = 'grab';
      refreshStates();
    }
  }

  domElement.style.cursor = 'grab';
  domElement.addEventListener('pointermove', onPointerMove);
  domElement.addEventListener('click', onClick);
  domElement.addEventListener('pointerleave', onPointerLeave);

  const unsubscribe = selectionStore.subscribe((state) => {
    if (state.selectedWarehouseId !== selectedId) {
      selectedId = state.selectedWarehouseId;
      refreshStates();
    }
  });

  return {
    dispose() {
      domElement.removeEventListener('pointermove', onPointerMove);
      domElement.removeEventListener('click', onClick);
      domElement.removeEventListener('pointerleave', onPointerLeave);
      unsubscribe();
    },
  };
}

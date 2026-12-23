// @ts-check

/**
 * warehouses-carousel.js — Arrastre del catálogo de bodegas con el ratón.
 *
 * El catálogo se desplaza en horizontal por sí mismo (`overflow-x`), así que en
 * táctil y con trackpad ya funciona sin JavaScript. Este módulo solo añade lo
 * que falta con un ratón: arrastrar la fila para moverla.
 *
 * Deliberadamente NO se toca la rueda del ratón: el scroll vertical sigue
 * moviendo la página, no el catálogo.
 *
 * Si el arrastre llega a mover la fila, se cancela el clic que vendría después,
 * para no abrir una ficha al soltar. Su falla no afecta al resto de la sección.
 *
 * @module animations/warehouses-carousel
 */

import { hasFinePointer } from '../utils/environment.js';

/** Píxeles de arrastre a partir de los cuales se considera un desplazamiento. */
const DRAG_THRESHOLD = 4;

/** Clase que marca que se está arrastrando (cambia el cursor). */
const DRAGGING_CLASS = 'warehouses__grid--dragging';

/**
 * Activa el arrastre del catálogo de bodegas con el ratón.
 * @returns {void}
 * @example
 * setupWarehousesCarousel();
 */
export function setupWarehousesCarousel() {
  // En táctil el desplazamiento nativo ya basta: nada que añadir.
  if (!hasFinePointer()) {
    return;
  }

  const grid = document.querySelector('.warehouses__grid');
  if (!(grid instanceof HTMLElement)) {
    return;
  }
  const track = grid;

  let pointerId = /** @type {number | null} */ (null);
  let startX = 0;
  let startScrollLeft = 0;
  let moved = false;

  track.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) {
      return;
    }
    pointerId = event.pointerId;
    startX = event.clientX;
    startScrollLeft = track.scrollLeft;
    moved = false;
    track.classList.add(DRAGGING_CLASS);
  });

  track.addEventListener('pointermove', (event) => {
    if (pointerId !== event.pointerId) {
      return;
    }
    const distance = event.clientX - startX;
    if (!moved && Math.abs(distance) < DRAG_THRESHOLD) {
      return;
    }
    if (!moved) {
      moved = true;
      // Se captura el puntero solo al arrastrar de verdad: así un clic normal
      // sobre un botón de la tarjeta sigue llegando a su destino.
      track.setPointerCapture(event.pointerId);
    }
    track.scrollLeft = startScrollLeft - distance;
  });

  /**
   * Termina el arrastre y suelta el puntero.
   * @param {PointerEvent} event - Evento que cierra el arrastre.
   * @returns {void}
   */
  function endDrag(event) {
    if (pointerId !== event.pointerId) {
      return;
    }
    if (track.hasPointerCapture(event.pointerId)) {
      track.releasePointerCapture(event.pointerId);
    }
    pointerId = null;
    track.classList.remove(DRAGGING_CLASS);
  }

  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  // Tras arrastrar, el clic de cierre no debe abrir la ficha de una tarjeta.
  track.addEventListener(
    'click',
    (event) => {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }
    },
    true
  );

  // Arrastrar imágenes dentro de la fila pelearía con el arrastre del catálogo.
  track.addEventListener('dragstart', (event) => event.preventDefault());
}

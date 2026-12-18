// @ts-check

/**
 * magnetic-buttons.js — Seguimiento discreto del puntero en los botones.
 *
 * El magnetismo escribe un desplazamiento independiente del hundido y de las
 * animaciones de entrada. El centro de referencia sigue siendo el de reposo.
 *
 * @module animations/magnetic-buttons
 */

import { gsap } from 'gsap';
import { allowsPointerMotion } from '../utils/environment.js';

/** Desplazamiento máximo del botón en cada eje, en píxeles. */
const MAX_OFFSET = 2.5;

/** Proporción del recorrido del puntero que sigue el botón. */
const STRENGTH = 0.07;

/**
 * Da seguimiento al puntero a un botón de acción.
 * @param {HTMLElement} button - Botón que acaba de recibir el puntero.
 * @returns {void}
 */
function makeMagnetic(button) {
  const offset = { x: 0, y: 0 };
  const follow = {
    duration: 0.4,
    ease: 'power3.out',
    onUpdate: () => {
      button.style.setProperty('--button-magnet-position', `${offset.x}px ${offset.y}px`);
    },
  };
  const moveX = gsap.quickTo(offset, 'x', follow);
  const moveY = gsap.quickTo(offset, 'y', follow);
  const clampOffset = gsap.utils.clamp(-MAX_OFFSET, MAX_OFFSET);

  const reset = () => {
    moveX(0);
    moveY(0);
  };

  button.addEventListener('pointermove', (event) => {
    if (
      event.pointerType !== 'mouse' ||
      button.matches(':disabled, [aria-disabled="true"]')
    ) {
      return;
    }
    const rect = button.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2 - offset.x;
    const centerY = rect.top + rect.height / 2 - offset.y;
    moveX(clampOffset((event.clientX - centerX) * STRENGTH));
    moveY(clampOffset((event.clientY - centerY) * STRENGTH));
  });
  button.addEventListener('pointerleave', reset);
  button.addEventListener('pointercancel', reset);
}

/**
 * Activa el magnetismo cuando un botón recibe el puntero, incluidos los
 * botones que aparecen después, como las acciones de las fichas de bodega.
 * @returns {void}
 * @example
 * setupMagneticButtons();
 */
export function setupMagneticButtons() {
  const initialized = new WeakSet();

  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) {
      return;
    }

    const button = event.target.closest('.button');
    if (
      !(button instanceof HTMLElement) ||
      initialized.has(button) ||
      !allowsPointerMotion()
    ) {
      return;
    }

    initialized.add(button);
    makeMagnetic(button);
  });
}

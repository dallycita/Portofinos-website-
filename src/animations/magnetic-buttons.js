// @ts-check

/**
 * magnetic-buttons.js — Atracción sutil de los botones de acción al cursor.
 *
 * Mientras el cursor está sobre un botón ámbar, el botón se desplaza muy poco
 * (máx. 6 px) hacia el puntero y vuelve a su sitio al salir. Solo en dispositivos
 * con puntero fino y sin preferencia de movimiento reducido. El movimiento es
 * pequeño a propósito: suma elegancia sin restar seriedad.
 *
 * @module animations/magnetic-buttons
 */

import { gsap } from 'gsap';
import { allowsPointerMotion } from '../utils/environment.js';

/** Selector de los botones con efecto magnético (solo acciones ámbar). */
const MAGNETIC_SELECTOR = '.button--primary';

/** Desplazamiento máximo del botón, en píxeles. */
const MAX_OFFSET = 6;

/** Fracción del desplazamiento del cursor que sigue el botón. */
const STRENGTH = 0.3;

/**
 * Da comportamiento magnético a un botón.
 * @param {HTMLElement} button - Botón de acción.
 * @returns {void}
 */
function makeMagnetic(button) {
  const moveX = gsap.quickTo(button, 'x', { duration: 0.3, ease: 'power3.out' });
  const moveY = gsap.quickTo(button, 'y', { duration: 0.3, ease: 'power3.out' });

  button.addEventListener('pointermove', (event) => {
    const rect = button.getBoundingClientRect();
    const offsetX = (event.clientX - (rect.left + rect.width / 2)) * STRENGTH;
    const offsetY = (event.clientY - (rect.top + rect.height / 2)) * STRENGTH;
    moveX(gsap.utils.clamp(-MAX_OFFSET, MAX_OFFSET, offsetX));
    moveY(gsap.utils.clamp(-MAX_OFFSET, MAX_OFFSET, offsetY));
  });

  button.addEventListener('pointerleave', () => {
    moveX(0);
    moveY(0);
  });
}

/**
 * Activa el efecto magnético en los botones de acción presentes.
 * @returns {void}
 * @example
 * setupMagneticButtons();
 */
export function setupMagneticButtons() {
  if (!allowsPointerMotion()) {
    return;
  }
  const buttons = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll(MAGNETIC_SELECTOR))
  );
  buttons.forEach(makeMagnetic);
}

// @ts-check

/**
 * magnetic-buttons.js — Atracción sutil de los botones de acción al cursor.
 *
 * Mientras el cursor está sobre un botón, el botón se desplaza muy poco hacia el
 * puntero y vuelve a su sitio al salir. El rótulo lo sigue con un poco más de
 * recorrido: esa diferencia es la que da sensación de profundidad, como si el
 * texto flotara sobre la pieza. Al pulsar, el botón se hunde apenas.
 *
 * Solo en dispositivos con puntero fino y sin preferencia de movimiento
 * reducido. El movimiento es pequeño a propósito: suma elegancia sin restar
 * seriedad.
 *
 * @module animations/magnetic-buttons
 */

import { gsap } from 'gsap';
import { allowsPointerMotion } from '../utils/environment.js';

/** Selector de los botones con efecto magnético. */
const MAGNETIC_SELECTOR = '.button';

/** Desplazamiento máximo del botón, en píxeles. */
const MAX_OFFSET = 6;

/** Fracción del desplazamiento del cursor que sigue el botón. */
const STRENGTH = 0.3;

/** Recorrido extra del rótulo respecto al botón: da la sensación de capas. */
const LABEL_LEAD = 0.45;

/** Escala del botón mientras está pulsado. */
const PRESSED_SCALE = 0.975;

/** Duración del seguimiento del cursor, en segundos. */
const FOLLOW_DURATION = 0.4;

/** Duración de la respuesta al pulsar, en segundos. */
const PRESS_DURATION = 0.22;

/** Curva del seguimiento: sale rápido y se asienta sin rebote. */
const FOLLOW_EASE = 'power3.out';

/**
 * Da comportamiento magnético a un botón.
 * @param {HTMLElement} button - Botón de acción.
 * @returns {void}
 */
function makeMagnetic(button) {
  const label = button.querySelector('.button__label');
  const follow = { duration: FOLLOW_DURATION, ease: FOLLOW_EASE };

  const moveX = gsap.quickTo(button, 'x', follow);
  const moveY = gsap.quickTo(button, 'y', follow);
  const moveLabelX = label ? gsap.quickTo(label, 'x', follow) : null;
  const moveLabelY = label ? gsap.quickTo(label, 'y', follow) : null;

  /**
   * Coloca el botón y su rótulo según un desplazamiento ya acotado.
   * @param {number} offsetX - Desplazamiento horizontal, en píxeles.
   * @param {number} offsetY - Desplazamiento vertical, en píxeles.
   * @returns {void}
   */
  function place(offsetX, offsetY) {
    moveX(offsetX);
    moveY(offsetY);
    moveLabelX?.(offsetX * LABEL_LEAD);
    moveLabelY?.(offsetY * LABEL_LEAD);
  }

  button.addEventListener('pointermove', (event) => {
    const rect = button.getBoundingClientRect();
    const offsetX = (event.clientX - (rect.left + rect.width / 2)) * STRENGTH;
    const offsetY = (event.clientY - (rect.top + rect.height / 2)) * STRENGTH;
    place(
      gsap.utils.clamp(-MAX_OFFSET, MAX_OFFSET, offsetX),
      gsap.utils.clamp(-MAX_OFFSET, MAX_OFFSET, offsetY)
    );
  });

  button.addEventListener('pointerleave', () => {
    place(0, 0);
    gsap.to(button, { scale: 1, duration: PRESS_DURATION, ease: FOLLOW_EASE });
  });

  button.addEventListener('pointerdown', () => {
    gsap.to(button, {
      scale: PRESSED_SCALE,
      duration: PRESS_DURATION,
      ease: FOLLOW_EASE,
    });
  });

  button.addEventListener('pointerup', () => {
    gsap.to(button, { scale: 1, duration: PRESS_DURATION, ease: FOLLOW_EASE });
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

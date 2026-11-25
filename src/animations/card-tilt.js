// @ts-check

/**
 * card-tilt.js — Inclinación sutil de las tarjetas de bodega.
 *
 * Aplica una inclinación muy leve (máx. 4°) al pasar el cursor, solo en
 * dispositivos con mouse (puntero fino y hover). Se desactiva en pantallas
 * táctiles y cuando el usuario prefiere movimiento reducido, para no restar
 * seriedad al sitio.
 *
 * @module animations/card-tilt
 */

import VanillaTilt from 'vanilla-tilt';

/** Inclinación máxima en grados (sutil a propósito). */
const MAX_TILT_DEGREES = 4;

/**
 * Activa la inclinación sutil en las tarjetas indicadas, si el dispositivo lo
 * amerita (mouse disponible y sin preferencia de movimiento reducido).
 * @param {string} [selector] - Selector de las tarjetas (por defecto, las de bodega).
 * @returns {void}
 * @example
 * setupCardTilt();
 */
export function setupCardTilt(selector = '.warehouse-card') {
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (!hasFinePointer || prefersReducedMotion) {
    return;
  }

  const cards = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll(selector))
  );
  if (cards.length === 0) {
    return;
  }

  VanillaTilt.init(cards, {
    max: MAX_TILT_DEGREES,
    speed: 400,
    scale: 1.01,
    glare: false,
    reverse: true,
  });
}

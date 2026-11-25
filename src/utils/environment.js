// @ts-check

/**
 * environment.js — Consultas del entorno del navegador para decidir efectos.
 *
 * Centraliza las comprobaciones que condicionan las interacciones: preferencia
 * de movimiento reducido y tipo de puntero. Así cada módulo de animación hace la
 * misma pregunta de la misma forma.
 *
 * @module utils/environment
 */

/**
 * Indica si el usuario prefiere movimiento reducido.
 * @returns {boolean} `true` si se debe evitar el movimiento.
 */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Indica si el dispositivo tiene un puntero fino con hover (mouse/trackpad).
 * Los efectos de hover (tilt, magnetismo, cursor) solo aplican en este caso.
 * @returns {boolean} `true` si hay puntero fino con hover.
 */
export function hasFinePointer() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/**
 * Indica si conviene activar un efecto de movimiento: hay puntero fino y el
 * usuario no pidió movimiento reducido.
 * @returns {boolean} `true` si se pueden activar efectos de hover con movimiento.
 */
export function allowsPointerMotion() {
  return hasFinePointer() && !prefersReducedMotion();
}

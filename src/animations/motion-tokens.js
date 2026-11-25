// @ts-check

/**
 * motion-tokens.js — Tokens de movimiento compartidos entre CSS y GSAP.
 *
 * Las duraciones se leen de las variables de `tokens.css` para no duplicar los
 * valores, y las curvas de aceleración se registran en GSAP como `CustomEase`
 * con los MISMOS puntos de control que usa el CSS. Así todo el movimiento del
 * sitio (CSS y GSAP) sale de un solo lugar.
 *
 * @module animations/motion-tokens
 */

import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);

/**
 * Lee una duración declarada en CSS (en ms) y la devuelve en segundos para GSAP.
 * @param {string} variableName - Nombre de la variable CSS (p. ej. '--duration-base').
 * @param {number} fallbackSeconds - Valor en segundos si la variable no se puede leer.
 * @returns {number} Duración en segundos.
 */
function readCssDurationSeconds(variableName, fallbackSeconds) {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(variableName)
    .trim();
  const milliseconds = Number.parseFloat(raw);
  return Number.isFinite(milliseconds) ? milliseconds / 1000 : fallbackSeconds;
}

/**
 * Duraciones en segundos, leídas de `tokens.css`.
 * @type {{ fast: number, base: number, slow: number }}
 */
export const DURATIONS = {
  fast: readCssDurationSeconds('--duration-fast', 0.18),
  base: readCssDurationSeconds('--duration-base', 0.32),
  slow: readCssDurationSeconds('--duration-slow', 0.62),
};

// Curvas con los mismos puntos de control que --ease-standard/--ease-emphasized.
CustomEase.create('portofino-standard', '0.4,0,0.2,1');
CustomEase.create('portofino-emphasized', '0.2,0,0,1');

/**
 * Nombres de las curvas registradas en GSAP.
 * @type {{ standard: string, emphasized: string }}
 */
export const EASES = {
  standard: 'portofino-standard',
  emphasized: 'portofino-emphasized',
};

/**
 * Indica si el usuario prefiere movimiento reducido.
 * @returns {boolean} `true` si se debe evitar el movimiento.
 */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

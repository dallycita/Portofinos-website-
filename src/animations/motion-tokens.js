// @ts-check

/**
 * motion-tokens.js — Integración de las constantes de movimiento con GSAP.
 *
 * Toma las duraciones de `tokens.css` (con los respaldos de `config/motion.js`)
 * y registra en GSAP las mismas curvas que usa el CSS, como `CustomEase`. Así
 * todo el movimiento del sitio (CSS y GSAP) sale de un solo lugar.
 *
 * @module animations/motion-tokens
 */

import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { DURATIONS_FALLBACK, EASE_CONTROL_POINTS } from '../config/motion.js';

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
 * Duraciones en segundos, leídas de `tokens.css` con respaldo de `config/motion.js`.
 * @type {{ fast: number, base: number, slow: number }}
 */
export const DURATIONS = {
  fast: readCssDurationSeconds('--duration-fast', DURATIONS_FALLBACK.fast),
  base: readCssDurationSeconds('--duration-base', DURATIONS_FALLBACK.base),
  slow: readCssDurationSeconds('--duration-slow', DURATIONS_FALLBACK.slow),
};

CustomEase.create('portofino-standard', EASE_CONTROL_POINTS.standard);
CustomEase.create('portofino-emphasized', EASE_CONTROL_POINTS.emphasized);
CustomEase.create('portofino-reveal', EASE_CONTROL_POINTS.reveal);

/**
 * Nombres de las curvas registradas en GSAP.
 * @type {{ standard: string, emphasized: string, reveal: string }}
 */
export const EASES = {
  standard: 'portofino-standard',
  emphasized: 'portofino-emphasized',
  reveal: 'portofino-reveal',
};

export { prefersReducedMotion } from '../utils/environment.js';

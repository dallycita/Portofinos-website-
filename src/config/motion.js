// @ts-check

/**
 * motion.js — Constantes de movimiento (fuente de verdad única).
 *
 * Define las duraciones y las curvas de aceleración del sitio como datos puros,
 * sin depender de GSAP. Las mismas curvas están declaradas en `tokens.css`; aquí
 * se repiten como puntos de control para poder registrarlas en GSAP (ver
 * `animations/motion-tokens.js`). Ninguna animación debe superar `MAX_DURATION`.
 *
 * @module config/motion
 */

/**
 * Duraciones de respaldo en segundos (si no se pueden leer de `tokens.css`).
 * @type {{ fast: number, base: number, slow: number }}
 */
export const DURATIONS_FALLBACK = {
  fast: 0.18,
  base: 0.32,
  slow: 0.62,
};

/**
 * Puntos de control (cubic-bezier) de las curvas, iguales a los de `tokens.css`.
 *
 * `reveal` es la curva editorial de las entradas tipográficas: arranca rápido y
 * desacelera largo, para que el texto "aterrice" en su posición sin rebote.
 * @type {{ standard: string, emphasized: string, reveal: string }}
 */
export const EASE_CONTROL_POINTS = {
  standard: '0.4,0,0.2,1',
  emphasized: '0.2,0,0,1',
  reveal: '0.22,1,0.36,1',
};

/** Duración máxima permitida para cualquier animación, en segundos (BRIEF §4.3). */
export const MAX_DURATION = 1.2;

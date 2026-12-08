// @ts-check

/**
 * hero-intro.js — Entrada cinematográfica de la portada (una sola vez, al cargar).
 *
 * Orquesta la aparición de los elementos del panel de portada en secuencia
 * (línea, etiqueta, texto, botones, datos) y deja entrar el plano de fondo con
 * un leve acercamiento. El titular lo anima SplitText aparte; aquí se coordina el
 * resto. Es un único momento de movimiento al inicio, no efectos dispersos.
 * Con `prefers-reduced-motion` no se anima: todo se ve de inmediato.
 *
 * @module animations/hero-intro
 */

import { gsap } from 'gsap';
import { DURATIONS, EASES } from './motion-tokens.js';
import { prefersReducedMotion } from '../utils/environment.js';

/**
 * Reproduce la entrada de la portada.
 * @returns {void}
 * @example
 * setupHeroIntro();
 */
export function setupHeroIntro() {
  if (prefersReducedMotion()) {
    return;
  }
  const title = document.querySelector('.hero__title');
  const panel = document.querySelector('.hero__panel');
  if (!title && !panel) {
    return;
  }

  const timeline = gsap.timeline({ defaults: { ease: EASES.emphasized } });

  if (title) {
    timeline.from(title, { y: 34, autoAlpha: 0, duration: DURATIONS.slow }, 0);
  }
  if (panel) {
    timeline.from(panel, { y: 26, autoAlpha: 0, duration: DURATIONS.slow }, 0.18);
  }
}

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
  const panel = document.querySelector('.hero__panel');
  if (!panel) {
    return;
  }

  const rule = panel.querySelector('.hero__rule');
  const items = panel.querySelectorAll('.hero__eyebrow, .hero__lead, .hero__actions');
  const decor = document.querySelector('.hero__decor');

  const timeline = gsap.timeline({ defaults: { ease: EASES.emphasized } });

  if (decor) {
    timeline.from(
      decor,
      { autoAlpha: 0, scale: 1.08, transformOrigin: 'center', duration: 1.1 },
      0
    );
  }
  if (rule) {
    timeline.from(
      rule,
      { scaleX: 0, transformOrigin: 'left', duration: DURATIONS.base },
      0.15
    );
  }
  timeline.from(
    items,
    { y: 20, autoAlpha: 0, duration: DURATIONS.slow, stagger: 0.12 },
    0.25
  );
}

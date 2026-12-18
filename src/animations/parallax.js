// @ts-check

/**
 * parallax.js — Paralaje sutil de la foto de portada al hacer scroll.
 *
 * La imagen de portada se desplaza un poco más lento que la página, dando
 * profundidad cinematográfica al salir de la primera pantalla. Usa GSAP
 * ScrollTrigger acompasado al scroll (scrub). La capa de medio es algo más alta
 * que la portada para que el movimiento nunca descubra bordes. Respeta
 * `prefers-reduced-motion`: sin paralaje.
 *
 * @module animations/parallax
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './motion-tokens.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * Activa el paralaje de la portada.
 * @returns {void}
 * @example
 * setupParallax();
 */
export function setupParallax() {
  if (prefersReducedMotion()) {
    return;
  }

  const hero = document.querySelector('.hero');
  const heroMedia = document.querySelector('.hero__media');
  if (hero && heroMedia && !hero.classList.contains('hero--cinematic')) {
    gsap.fromTo(
      heroMedia,
      { yPercent: 0 },
      {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.5 },
      }
    );
  }
}

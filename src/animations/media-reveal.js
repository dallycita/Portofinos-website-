// @ts-check

/**
 * media-reveal.js — Revelado cinematográfico de las imágenes de la galería.
 *
 * Cada foto aparece con un leve acercamiento (escala) y fundido cuando entra en
 * pantalla, en lugar de aparecer de golpe. Usa `IntersectionObserver` (no depende
 * de cálculos de scroll) y, al terminar, libera la transformación para que el
 * zoom al pasar el cursor siga funcionando. Respeta `prefers-reduced-motion`: sin
 * animación, todo visible. Curvas y duraciones vienen de `motion-tokens`.
 *
 * @module animations/media-reveal
 */

import { gsap } from 'gsap';
import { DURATIONS, EASES, prefersReducedMotion } from './motion-tokens.js';

/** Imágenes que se revelan con acercamiento + fundido. */
const MEDIA_SELECTOR = '.gallery__image';

/**
 * Activa el revelado de las imágenes marcadas.
 * @returns {void}
 * @example
 * setupMediaReveal();
 */
export function setupMediaReveal() {
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    return;
  }

  const items = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll(MEDIA_SELECTOR))
  );
  if (items.length === 0) {
    return;
  }

  // Estado inicial: ligeramente acercada y transparente.
  gsap.set(items, { opacity: 0, scale: 1.12 });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }
        const element = /** @type {HTMLElement} */ (entry.target);
        gsap.to(element, {
          opacity: 1,
          scale: 1,
          duration: DURATIONS.slow,
          ease: EASES.emphasized,
          // Se libera la transformación para no bloquear el zoom en hover (CSS).
          onComplete: () => gsap.set(element, { clearProps: 'transform' }),
        });
        observer.unobserve(element);
      }
    },
    { threshold: 0.18 }
  );

  for (const element of items) {
    observer.observe(element);
  }
}

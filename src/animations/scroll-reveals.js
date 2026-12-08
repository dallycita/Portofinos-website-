// @ts-check

/**
 * scroll-reveals.js — Revelado suave de bloques al hacer scroll.
 *
 * Cada bloque de contenido aparece con un leve ascenso y fundido cuando entra en
 * pantalla. Usa `IntersectionObserver` (no ScrollTrigger) para decidir cuándo
 * revelar: así el revelado depende del layout real del navegador y nunca queda
 * desfasado por los `pin` de otras interacciones (p. ej. la galería horizontal),
 * de modo que ningún bloque puede quedarse invisible. GSAP solo anima la
 * transición. Respeta `prefers-reduced-motion`: en ese caso no se anima nada y el
 * contenido se muestra tal cual. Las duraciones y curvas vienen de `motion-tokens`.
 *
 * @module animations/scroll-reveals
 */

import { gsap } from 'gsap';
import { DURATIONS, EASES, prefersReducedMotion } from './motion-tokens.js';

/**
 * Selectores de los bloques que se revelan al entrar en pantalla.
 * Se eligen bloques de contenido completos (no cada texto) para un efecto sobrio.
 * @type {string}
 */
const REVEAL_SELECTOR = [
  '.stats__item',
  '.nearby__layout',
  '.security-card',
  '.product-line',
  '.warehouses__item',
  '.documents__item',
  '.gallery__figure',
  '.ideal-list__item',
  '.backing__point',
  '.contact-form',
  '.contact__details',
].join(', ');

/** Desplazamiento vertical inicial del revelado, en píxeles. */
const REVEAL_OFFSET_Y = 24;

/**
 * Activa el revelado al hacer scroll de todos los bloques marcados.
 * @returns {void}
 * @example
 * setupScrollReveals();
 */
export function setupScrollReveals() {
  if (prefersReducedMotion()) {
    return;
  }

  const targets = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll(REVEAL_SELECTOR))
  );
  if (targets.length === 0) {
    return;
  }

  // Sin soporte de IntersectionObserver: no se oculta nada (contenido visible).
  if (typeof IntersectionObserver === 'undefined') {
    return;
  }

  // Estado inicial: ligeramente desplazados y transparentes.
  gsap.set(targets, { opacity: 0, y: REVEAL_OFFSET_Y });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }
        const element = /** @type {HTMLElement} */ (entry.target);
        gsap.to(element, {
          opacity: 1,
          y: 0,
          duration: DURATIONS.slow,
          ease: EASES.emphasized,
        });
        observer.unobserve(element);
      }
    },
    // Se revela un poco antes de que el bloque llegue al borde inferior.
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
  );

  for (const element of targets) {
    observer.observe(element);
  }
}

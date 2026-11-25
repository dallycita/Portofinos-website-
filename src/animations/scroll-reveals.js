// @ts-check

/**
 * scroll-reveals.js — Revelado suave de bloques al hacer scroll.
 *
 * Usa GSAP + ScrollTrigger para que los bloques de contenido aparezcan con un
 * leve ascenso y fundido cuando entran en pantalla, sin secuestrar el scroll del
 * navegador. Respeta `prefers-reduced-motion`: en ese caso no se anima nada y el
 * contenido se muestra tal cual. Las duraciones y curvas vienen de `motion-tokens`.
 *
 * @module animations/scroll-reveals
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DURATIONS, EASES, prefersReducedMotion } from './motion-tokens.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * Selectores de los bloques que se revelan al entrar en pantalla.
 * Se eligen bloques de contenido completos (no cada texto) para un efecto sobrio.
 * @type {string}
 */
const REVEAL_SELECTOR = [
  '.section-heading',
  '.stats__item',
  '.security-card',
  '.floor-plan',
  '.routes',
  '.warehouses__item',
  '.ideal-card',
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

  // Estado inicial: ligeramente desplazados y transparentes.
  gsap.set(targets, { opacity: 0, y: REVEAL_OFFSET_Y });

  // Revela por lotes a medida que entran, con un escalonado leve dentro del lote.
  ScrollTrigger.batch(targets, {
    start: 'top 85%',
    once: true,
    onEnter: (batch) => {
      gsap.to(batch, {
        opacity: 1,
        y: 0,
        duration: DURATIONS.slow,
        ease: EASES.emphasized,
        stagger: DURATIONS.fast,
      });
    },
  });
}

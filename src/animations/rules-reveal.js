// @ts-check

/**
 * rules-reveal.js — Trazado de las líneas de la retícula.
 *
 * Las líneas verticales y horizontales que encuadran la sección de misión no
 * están puestas como borde, sino como pseudoelementos escalados por la variable
 * `--rule-scale`. Aquí esa variable pasa de 0 a 1 cuando el bloque entra en
 * pantalla: cada línea se dibuja desde su origen (las verticales de arriba
 * abajo, las horizontales de izquierda a derecha) en vez de aparecer de golpe.
 *
 * El disparo es de una sola vez por bloque y usa `IntersectionObserver`, que
 * mide en vivo y no se descuadra con las secciones fijadas que vienen antes.
 * Con `prefers-reduced-motion` las líneas se quedan completas y no se anima
 * nada. Duraciones y curvas vienen de `motion-tokens`.
 *
 * @module animations/rules-reveal
 */

import { gsap } from 'gsap';
import { DURATIONS, EASES, prefersReducedMotion } from './motion-tokens.js';

/**
 * Bloques cuyas líneas se trazan, en orden de entrada. Cada entrada es un
 * selector; si devuelve varios elementos, se trazan en cascada entre ellos.
 */
const RULE_GROUPS = [
  '.brand-statement__body',
  '.brand-statement__stats',
  '.brand-statement__stat',
];

/** Nombre de la variable que escala cada línea. */
const SCALE_PROPERTY = '--rule-scale';

/** Retraso entre líneas hermanas de un mismo grupo, en segundos. */
const GROUP_STAGGER = 0.09;

/** Parte del grupo que debe verse para empezar a trazar (0 a 1). */
const VISIBILITY_THRESHOLD = 0.2;

/**
 * Recorte inferior del área de disparo: la línea empieza a trazarse cuando el
 * bloque ya subió al cuerpo de la pantalla, no cuando asoma por el borde.
 */
const TRIGGER_MARGIN = '0px 0px -18% 0px';

/**
 * Traza las líneas de un grupo de elementos, en cascada.
 * @param {Element[]} elements - Elementos del grupo, en orden de aparición.
 * @returns {void}
 */
function drawGroup(elements) {
  gsap.to(elements, {
    [SCALE_PROPERTY]: 1,
    duration: DURATIONS.slow,
    ease: EASES.reveal,
    stagger: GROUP_STAGGER,
  });
}

/**
 * Observa un grupo y lo traza una sola vez, cuando su primer elemento asoma.
 * @param {Element[]} elements - Elementos del grupo, en orden de aparición.
 * @returns {void}
 */
function drawOnceOnEnter(elements) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // Si la página se abrió por debajo del grupo, este nunca llegará a
        // cruzarse: se traza igual para que no quede sin líneas.
        const alreadyPassed = entry.boundingClientRect.bottom < 0;
        if (!entry.isIntersecting && !alreadyPassed) {
          continue;
        }
        observer.disconnect();
        drawGroup(elements);
      }
    },
    { threshold: VISIBILITY_THRESHOLD, rootMargin: TRIGGER_MARGIN }
  );
  observer.observe(elements[0]);
}

/**
 * Activa el trazado de las líneas de la retícula.
 * @returns {void}
 * @example
 * setupRulesReveal();
 */
export function setupRulesReveal() {
  // Sin soporte de IntersectionObserver no se oculta nada: líneas completas.
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    return;
  }

  for (const selector of RULE_GROUPS) {
    const elements = Array.from(document.querySelectorAll(selector));
    if (elements.length === 0) {
      continue;
    }
    gsap.set(elements, { [SCALE_PROPERTY]: 0 });
    drawOnceOnEnter(elements);
  }
}

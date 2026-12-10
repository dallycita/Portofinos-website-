// @ts-check

/**
 * split-headings.js — Titulares de sección que suben desde una máscara.
 *
 * Al entrar en pantalla, cada titular asciende línea por línea desde su máscara
 * (la mecánica vive en `line-reveal`), y la línea decorativa del encabezado se
 * dibuja a lo ancho al mismo tiempo. Solo se aplica a titulares (nunca a
 * párrafos); la portada se anima aparte, en `hero-intro`.
 *
 * Con `prefers-reduced-motion` no se toca nada y el titular se ve tal cual.
 * La secuencia completa cabe en ~1.1 s. Duraciones y curvas vienen de
 * `motion-tokens`.
 *
 * @module animations/split-headings
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EASES } from './motion-tokens.js';
import { prepareMaskedLines, revealMaskedLines } from './line-reveal.js';
import { prefersReducedMotion } from '../utils/environment.js';

gsap.registerPlugin(ScrollTrigger);

/** Titulares a animar: encabezados de sección y frase de marca. */
const HEADING_SELECTOR = '.section-heading__title, .brand-statement__text';

/** Palabra protagonista dentro del titular (el cierre atenuado o en itálica). */
const ACCENT_SELECTOR = '.section-heading__title-accent, .brand-statement__text-accent';

/** Línea decorativa que acompaña al encabezado de sección. */
const RULE_SELECTOR = '.section-heading__rule';

/** Duración del trazo horizontal de la línea decorativa, en segundos. */
const RULE_DURATION = 0.7;

/** Punto del viewport en que se dispara la entrada del titular. */
const TRIGGER_START = 'top 85%';

/**
 * Busca la línea decorativa del encabezado al que pertenece el titular.
 * @param {HTMLElement} heading - Titular de la sección.
 * @returns {Element | null} La línea decorativa, o `null` si el titular no la tiene.
 */
function findHeadingRule(heading) {
  return heading.closest('.section-heading')?.querySelector(RULE_SELECTOR) ?? null;
}

/**
 * Prepara un titular y programa su entrada al llegar a pantalla.
 * @param {HTMLElement} heading - Titular a animar.
 * @returns {void}
 */
function setupHeading(heading) {
  const groups = prepareMaskedLines(heading, ACCENT_SELECTOR);
  const rule = findHeadingRule(heading);
  // `scaleX` no altera el espacio que ocupa la línea: no hay salto de layout.
  if (rule) {
    gsap.set(rule, { scaleX: 0, transformOrigin: 'left center' });
  }

  ScrollTrigger.create({
    trigger: heading,
    start: TRIGGER_START,
    once: true,
    onEnter: () => {
      const timeline = gsap.timeline();
      if (rule) {
        timeline.to(rule, { scaleX: 1, duration: RULE_DURATION, ease: EASES.reveal }, 0);
      }
      revealMaskedLines(timeline, groups, 0);
    },
  });
}

/**
 * Activa el efecto de líneas enmascaradas en los titulares de sección.
 * @returns {void}
 * @example
 * setupSplitHeadings();
 */
export function setupSplitHeadings() {
  if (prefersReducedMotion()) {
    return;
  }

  const headings = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll(HEADING_SELECTOR))
  );
  headings.forEach(setupHeading);
}

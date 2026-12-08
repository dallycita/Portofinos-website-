// @ts-check

/**
 * split-headings.js — Titulares cuyas líneas suben desde una máscara.
 *
 * Divide cada titular en líneas con SplitText, envuelve cada una en una máscara
 * (overflow oculto) y las eleva al entrar en pantalla. Solo se aplica a titulares
 * (nunca a párrafos). Con `prefers-reduced-motion`, no se toca nada y el titular
 * se ve tal cual. Duraciones y curvas vienen de `motion-tokens`.
 *
 * @module animations/split-headings
 */

import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DURATIONS, EASES } from './motion-tokens.js';
import { prefersReducedMotion } from '../utils/environment.js';

gsap.registerPlugin(SplitText, ScrollTrigger);

/** Titulares a animar: encabezados de sección y frase de marca. La portada se
 *  anima aparte (en `hero-intro`) por su acento en itálica. */
const HEADING_SELECTOR = '.section-heading__title, .brand-statement__text';

/** Retraso entre líneas, en segundos. */
const LINE_STAGGER = 0.08;

/**
 * Envuelve cada línea en una máscara de overflow oculto para que el ascenso se
 * recorte limpiamente línea por línea.
 * @param {Element[]} lines - Líneas generadas por SplitText.
 * @returns {void}
 */
function wrapLinesInMasks(lines) {
  for (const line of lines) {
    const mask = document.createElement('span');
    mask.className = 'split-mask';
    line.parentNode?.insertBefore(mask, line);
    mask.appendChild(line);
  }
}

/**
 * Activa el efecto de líneas enmascaradas en los titulares.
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

  for (const heading of headings) {
    const split = new SplitText(heading, { type: 'lines', linesClass: 'split-line' });
    wrapLinesInMasks(split.lines);
    gsap.set(split.lines, { yPercent: 120 });

    ScrollTrigger.create({
      trigger: heading,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(split.lines, {
          yPercent: 0,
          duration: DURATIONS.slow,
          ease: EASES.emphasized,
          stagger: LINE_STAGGER,
        });
      },
    });
  }
}

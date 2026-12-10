// @ts-check

/**
 * split-headings.js — Titulares cuyas líneas suben desde una máscara.
 *
 * Divide cada titular en líneas con SplitText, envuelve cada una en una máscara
 * (overflow oculto) y las eleva al entrar en pantalla, con la curva editorial
 * `reveal`. Las líneas donde empieza la palabra protagonista (la itálica del
 * acento) entran un poco después y más lentas, para que cierren la frase. La
 * línea decorativa del encabezado se dibuja a lo ancho al mismo tiempo.
 *
 * Solo se aplica a titulares (nunca a párrafos). Con `prefers-reduced-motion`,
 * no se toca nada y el titular se ve tal cual. La secuencia completa cabe en
 * ~1.1 s. Duraciones y curvas vienen de `motion-tokens`.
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

/** Palabra protagonista dentro del titular (el cierre atenuado o en itálica). */
const ACCENT_SELECTOR = '.section-heading__title-accent, .brand-statement__text-accent';

/** Línea decorativa que acompaña al encabezado de sección. */
const RULE_SELECTOR = '.section-heading__rule';

/** Retraso entre líneas, en segundos. */
const LINE_STAGGER = 0.08;

/** Retraso con el que entra la palabra protagonista, en segundos. */
const ACCENT_START = 0.22;

/** Duración de la palabra protagonista: más lenta que el resto, en segundos. */
const ACCENT_DURATION = 0.9;

/** Duración del trazo horizontal de la línea decorativa, en segundos. */
const RULE_DURATION = 0.7;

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
 * Parte las líneas en dos grupos: las del cuerpo de la frase y las que ya
 * contienen la palabra protagonista (que entran después y más lentas).
 * @param {HTMLElement} heading - Titular ya dividido en líneas.
 * @param {Element[]} lines - Líneas generadas por SplitText.
 * @returns {{ leadLines: Element[], accentLines: Element[] }} Grupos de líneas.
 */
function splitLeadAndAccent(heading, lines) {
  const accent = heading.querySelector(ACCENT_SELECTOR);
  if (!accent) {
    return { leadLines: lines, accentLines: [] };
  }
  const accentIndex = lines.findIndex((line) => line.contains(accent));
  // Si el acento abre el titular no hay cuerpo que lo anteceda: todo entra igual.
  if (accentIndex <= 0) {
    return { leadLines: lines, accentLines: [] };
  }
  return {
    leadLines: lines.slice(0, accentIndex),
    accentLines: lines.slice(accentIndex),
  };
}

/**
 * Busca la línea decorativa del encabezado al que pertenece el titular.
 * @param {HTMLElement} heading - Titular de la sección.
 * @returns {Element | null} La línea decorativa, o `null` si el titular no la tiene.
 */
function findHeadingRule(heading) {
  return heading.closest('.section-heading')?.querySelector(RULE_SELECTOR) ?? null;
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

    const { leadLines, accentLines } = splitLeadAndAccent(heading, split.lines);
    const rule = findHeadingRule(heading);
    // `scaleX` no altera el espacio que ocupa la línea: no hay salto de layout.
    if (rule) {
      gsap.set(rule, { scaleX: 0, transformOrigin: 'left center' });
    }

    ScrollTrigger.create({
      trigger: heading,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        const timeline = gsap.timeline({ defaults: { ease: EASES.reveal } });
        if (rule) {
          timeline.to(rule, { scaleX: 1, duration: RULE_DURATION }, 0);
        }
        timeline.to(
          leadLines,
          { yPercent: 0, duration: DURATIONS.slow, stagger: LINE_STAGGER },
          0
        );
        if (accentLines.length > 0) {
          timeline.to(
            accentLines,
            { yPercent: 0, duration: ACCENT_DURATION, stagger: LINE_STAGGER },
            ACCENT_START
          );
        }
      },
    });
  }
}

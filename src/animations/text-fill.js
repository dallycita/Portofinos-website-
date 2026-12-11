// @ts-check

/**
 * text-fill.js — La cita de marca se va llenando palabra por palabra al bajar.
 *
 * El párrafo arranca atenuado y, conforme la sección cruza la pantalla, cada
 * palabra toma su color pleno. El avance va **atado al scroll** (`scrub`): la
 * frase se llena al bajar y se vacía al subir, siguiendo al dedo. Es lectura
 * guiada, no un adorno: el ojo avanza al ritmo del scroll.
 *
 * Se divide por palabras, no por letras: a este tamaño de texto, letra por
 * letra se lee como parpadeo.
 *
 * @module animations/text-fill
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { prefersReducedMotion } from './motion-tokens.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

/** Párrafos que se llenan al avanzar el scroll. */
const FILL_SELECTOR = '.brand-statement__text';

/** Opacidad de una palabra aún sin "llenar". */
const DIM_OPACITY = 0.18;

/** Dónde empieza a llenarse, respecto a la pantalla. */
const TRIGGER_START = 'top 88%';

/** Dónde termina de llenarse. Un recorrido largo: si no, la frase se completa
 * de golpe antes de que dé tiempo a leerla. */
const TRIGGER_END = 'bottom 22%';

/** Espera máxima por la tipografía antes de medir, en milisegundos. */
const FONT_WAIT_MS = 1200;

/**
 * Espera a que la tipografía definitiva esté lista, con un tope de tiempo.
 * @returns {Promise<void>} Se resuelve cuando se puede medir.
 */
function whenFontsReady() {
  if (!document.fonts) {
    return Promise.resolve();
  }
  return Promise.race([
    document.fonts.ready.then(() => undefined),
    new Promise((resolve) => window.setTimeout(resolve, FONT_WAIT_MS)),
  ]).then(() => undefined);
}

/**
 * Prepara un párrafo para llenarse palabra por palabra.
 * @param {HTMLElement} paragraph - Párrafo a tratar.
 * @returns {void}
 */
function setupParagraph(paragraph) {
  const split = new SplitText(paragraph, {
    type: 'words',
    wordsClass: 'text-fill__word',
  });
  if (split.words.length === 0) {
    return;
  }

  gsap.set(split.words, { opacity: DIM_OPACITY });
  gsap.to(split.words, {
    opacity: 1,
    ease: 'none',
    stagger: 1,
    scrollTrigger: {
      trigger: paragraph,
      start: TRIGGER_START,
      end: TRIGGER_END,
      scrub: true,
    },
  });
}

/**
 * Activa el llenado progresivo de las citas marcadas.
 * @returns {void}
 * @example
 * setupTextFill();
 */
export function setupTextFill() {
  if (prefersReducedMotion()) {
    return;
  }
  const paragraphs = /** @type {HTMLElement[]} */ (
    Array.from(document.querySelectorAll(FILL_SELECTOR))
  );
  if (paragraphs.length === 0) {
    return;
  }

  whenFontsReady().then(() => {
    paragraphs.forEach(setupParagraph);
    ScrollTrigger.refresh();
  });
}

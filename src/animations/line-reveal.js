// @ts-check

/**
 * line-reveal.js — Ascenso de un titular línea por línea desde una máscara.
 *
 * Lógica compartida por los titulares de sección (`split-headings`) y el de la
 * portada (`hero-intro`): divide el titular en líneas con SplitText, envuelve
 * cada una en una máscara de overflow oculto y separa las líneas donde empieza
 * la palabra protagonista (el acento en itálica), que entra después y más lenta.
 *
 * Aquí no se decide *cuándo* se revela el titular: cada módulo arma su propia
 * línea de tiempo y llama a `revealMaskedLines`.
 *
 * @module animations/line-reveal
 */

import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { DURATIONS, EASES } from './motion-tokens.js';

gsap.registerPlugin(SplitText);

/** Retraso entre líneas consecutivas, en segundos. */
export const LINE_STAGGER = 0.08;

/** Retraso con el que entra la palabra protagonista, en segundos. */
export const ACCENT_START = 0.22;

/** Duración de la palabra protagonista: más lenta que el resto, en segundos. */
export const ACCENT_DURATION = 0.9;

/** Desplazamiento inicial de cada línea, en porcentaje de su propia altura. */
const HIDDEN_Y_PERCENT = 120;

/**
 * Grupos de líneas de un titular ya preparado para revelarse.
 * @typedef {object} MaskedLines
 * @property {Element[]} leadLines - Líneas del cuerpo de la frase.
 * @property {Element[]} accentLines - Líneas desde la palabra protagonista (puede ir vacío).
 */

/**
 * Envuelve cada línea en una máscara de overflow oculto para que el ascenso se
 * recorte limpiamente línea por línea.
 * @param {Element[]} lines - Líneas generadas por SplitText.
 * @param {string} maskClassName - Clase de la máscara (permite variantes por sección).
 * @returns {void}
 */
function wrapLinesInMasks(lines, maskClassName) {
  for (const line of lines) {
    const mask = document.createElement('span');
    mask.className = maskClassName;
    line.parentNode?.insertBefore(mask, line);
    mask.appendChild(line);
  }
}

/**
 * Parte las líneas en dos grupos: las del cuerpo de la frase y las que ya
 * contienen la palabra protagonista.
 * @param {HTMLElement} heading - Titular ya dividido en líneas.
 * @param {Element[]} lines - Líneas generadas por SplitText.
 * @param {string} accentSelector - Selector de la palabra protagonista.
 * @returns {MaskedLines} Grupos de líneas.
 */
function splitLeadAndAccent(heading, lines, accentSelector) {
  const accent = heading.querySelector(accentSelector);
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
 * Divide un titular en líneas enmascaradas y las deja ocultas bajo su máscara.
 *
 * Debe llamarse con la tipografía definitiva ya cargada: las líneas se miden al
 * dividir y un cambio de fuente posterior las descuadraría.
 * @param {HTMLElement} heading - Titular a preparar.
 * @param {string} accentSelector - Selector de la palabra protagonista.
 * @param {string} [maskClassName='split-mask'] - Clase de la máscara.
 * @param {boolean} [splitCharacters=false] - Divide también las letras para una salida escalonada.
 * @returns {MaskedLines} Grupos de líneas listos para revelarse.
 * @example
 * const grupos = prepareMaskedLines(titulo, '.hero__title-accent');
 */
export function prepareMaskedLines(
  heading,
  accentSelector,
  maskClassName = 'split-mask',
  splitCharacters = false
) {
  const split = new SplitText(heading, {
    type: splitCharacters ? 'lines,words,chars' : 'lines',
    linesClass: 'split-line',
    charsClass: 'split-char',
    propIndex: splitCharacters,
  });
  if (splitCharacters) {
    heading.style.setProperty('--split-char-count', String(split.chars.length));
  }
  wrapLinesInMasks(split.lines, maskClassName);
  gsap.set(split.lines, { yPercent: HIDDEN_Y_PERCENT });
  return splitLeadAndAccent(heading, split.lines, accentSelector);
}

/**
 * Añade a una línea de tiempo el ascenso de las líneas de un titular.
 * @param {gsap.core.Timeline} timeline - Línea de tiempo que orquesta la entrada.
 * @param {MaskedLines} groups - Grupos devueltos por `prepareMaskedLines`.
 * @param {number} [startSeconds=0] - Momento de la línea de tiempo en que arranca.
 * @returns {void}
 * @example
 * revealMaskedLines(timeline, grupos, 0);
 */
export function revealMaskedLines(timeline, groups, startSeconds = 0) {
  timeline.to(
    groups.leadLines,
    {
      yPercent: 0,
      duration: DURATIONS.slow,
      ease: EASES.reveal,
      stagger: LINE_STAGGER,
    },
    startSeconds
  );
  if (groups.accentLines.length > 0) {
    timeline.to(
      groups.accentLines,
      {
        yPercent: 0,
        duration: ACCENT_DURATION,
        ease: EASES.reveal,
        stagger: LINE_STAGGER,
      },
      startSeconds + ACCENT_START
    );
  }
}

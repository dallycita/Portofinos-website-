// @ts-check

/**
 * brand-statement.js — Frase de marca grande entre las cifras y el capítulo 01.
 *
 * Una gran frase tipográfica (Nunito Sans 800) que da respiro y marca el tono,
 * como en la referencia. Su texto viene de `data/site-content.js` y es uno de
 * los titulares que anima SplitText.
 *
 * @module sections/brand-statement
 */

import { createElement } from '../utils/dom.js';
import { brandStatement } from '../data/site-content.js';

/**
 * Crea la sección de frase de marca.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createBrandStatementSection());
 */
export function createBrandStatementSection() {
  const rule = createElement('span', {
    className: 'brand-statement__rule',
    attrs: { 'aria-hidden': 'true' },
  });
  const eyebrow = createElement('p', {
    className: 'eyebrow brand-statement__eyebrow',
    text: brandStatement.eyebrow,
  });
  const text = createElement('p', {
    className: 'brand-statement__text',
    text: brandStatement.text,
  });

  const inner = createElement('div', {
    className: 'container brand-statement__inner',
    children: [rule, eyebrow, text],
  });

  // Rejilla técnica tenue de fondo: textura de plano, no un recuadro vacío.
  const grid = createElement('div', {
    className: 'brand-statement__grid',
    attrs: { 'aria-hidden': 'true' },
  });

  return createElement('section', {
    className: 'section section--green brand-statement',
    attrs: { 'aria-label': brandStatement.eyebrow },
    children: [grid, inner],
  });
}

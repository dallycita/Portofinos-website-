// @ts-check

/**
 * stats.js — Banda de cifras clave en plata, bajo la portada.
 *
 * Muestra las cifras confirmadas del parque. El valor usa Fira Sans Condensed
 * con numerales tabulares (clase `data-figure--condensed`), y todo el texto va
 * en verde porque sobre plata nunca se usa blanco (ver docs/BRIEF.md §2).
 *
 * @module sections/stats
 */

import { createElement } from '../utils/dom.js';
import { keyFigures } from '../data/site-content.js';

/**
 * Crea un ítem de cifra (valor grande + etiqueta).
 * @param {import('../data/site-content.js').KeyFigure} figure - Cifra a mostrar.
 * @returns {HTMLLIElement} Ítem de la lista de cifras.
 */
function createFigureItem(figure) {
  const value = createElement('span', {
    className: 'stats__value data-figure--condensed',
    text: figure.value,
  });
  const label = createElement('span', { className: 'stats__label', text: figure.label });

  return createElement('li', {
    className: 'stats__item',
    children: [value, label],
  });
}

/**
 * Crea la banda de cifras clave.
 * @returns {HTMLElement} Elemento `<section>` con las cifras.
 * @example
 * document.querySelector('#contenido')?.append(createStatsSection());
 */
export function createStatsSection() {
  const list = createElement('ul', {
    className: 'stats__list',
    children: keyFigures.map(createFigureItem),
  });

  const inner = createElement('div', {
    className: 'stats__inner container',
    children: [list],
  });

  return createElement('section', {
    className: 'section section--tight section--silver stats',
    attrs: { 'aria-label': 'Cifras clave del parque' },
    children: [inner],
  });
}

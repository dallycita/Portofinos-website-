// @ts-check

/**
 * backing.js — Sección "Respaldo".
 *
 * Comunica que la Fase 2 se apoya en una fase anterior ya en operación, como
 * señal de confianza. Texto breve, leído de `data/site-content.js`.
 *
 * @module sections/backing
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { backing } from '../data/site-content.js';

/**
 * Crea la sección de respaldo.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createBackingSection());
 */
export function createBackingSection() {
  const heading = createSectionHeading({
    eyebrow: 'Respaldo',
    title: backing.title,
    titleAccent: backing.titleAccent,
    id: 'respaldo-title',
    intro: backing.description,
  });

  const points = createElement('ul', {
    className: 'backing__points',
    children: backing.points.map((point) =>
      createElement('li', { className: 'backing__point', text: point })
    ),
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, points],
  });

  return createElement('section', {
    className: 'section section--silver backing',
    attrs: { id: 'respaldo', 'aria-labelledby': 'respaldo-title' },
    children: [inner],
  });
}

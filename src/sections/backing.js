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

  // Cada punto va con una marca de verificación: lee como "ya probado".
  const checkIcon =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const points = createElement('ul', {
    className: 'backing__points',
    children: backing.points.map((point) => {
      const icon = createElement('span', { className: 'backing__point-icon' });
      icon.innerHTML = checkIcon;
      const text = createElement('span', {
        className: 'backing__point-text',
        text: point,
      });
      return createElement('li', { className: 'backing__point', children: [icon, text] });
    }),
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

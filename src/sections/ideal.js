// @ts-check

/**
 * ideal.js — Sección "Ideal para" como lista tipográfica grande.
 *
 * Presenta los perfiles objetivo como una lista de títulos grandes. En
 * escritorio, al pasar el cursor por cada perfil aparece un medio flotante que
 * lo sigue (ver `animations/floating-media.js`); la descripción queda siempre
 * visible para que el contenido sea accesible sin depender del efecto. Lee los
 * perfiles de `data/site-content.js`.
 *
 * @module sections/ideal
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { idealProfiles } from '../data/site-content.js';

/**
 * Crea un ítem de la lista de perfiles.
 * @param {import('../data/site-content.js').IdealProfile} profile - Perfil.
 * @param {number} index - Posición (0..n-1) para numerar y enlazar el medio.
 * @returns {HTMLLIElement} Ítem de la lista.
 */
function createProfileItem(profile, index) {
  const number = createElement('span', {
    className: 'ideal-list__number data-figure--condensed',
    text: String(index + 1).padStart(2, '0'),
    attrs: { 'aria-hidden': 'true' },
  });
  const title = createElement('h3', {
    className: 'ideal-list__title',
    text: profile.title,
  });
  const description = createElement('p', {
    className: 'ideal-list__desc',
    text: profile.description,
  });

  return createElement('li', {
    className: 'ideal-list__item',
    attrs: { 'data-media-label': profile.title, 'data-media-image': profile.image },
    children: [
      createElement('div', {
        className: 'ideal-list__head',
        children: [number, title],
      }),
      description,
    ],
  });
}

/**
 * Crea la sección "Ideal para".
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createIdealSection());
 */
export function createIdealSection() {
  const heading = createSectionHeading({
    eyebrow: 'Ideal para',
    title: 'Pensado para operaciones que',
    titleAccent: 'no pueden detenerse',
    id: 'ideal-para-title',
  });

  const list = createElement('ul', {
    className: 'ideal-list',
    children: idealProfiles.map(createProfileItem),
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, list],
  });

  return createElement('section', {
    className: 'section section--white ideal',
    attrs: { id: 'ideal-para', 'aria-labelledby': 'ideal-para-title' },
    children: [inner],
  });
}

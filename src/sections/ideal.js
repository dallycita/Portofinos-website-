// @ts-check

/**
 * ideal.js — Sección "Ideal para".
 *
 * Presenta los perfiles de empresa a los que el parque atiende mejor, para que
 * el cliente objetivo se reconozca. Lee los perfiles de `data/site-content.js`.
 *
 * @module sections/ideal
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { idealProfiles } from '../data/site-content.js';

/**
 * Crea la tarjeta de un perfil objetivo.
 * @param {import('../data/site-content.js').IdealProfile} profile - Perfil a mostrar.
 * @returns {HTMLLIElement} Tarjeta del perfil.
 */
function createProfileCard(profile) {
  const title = createElement('h3', {
    className: 'ideal-card__title',
    text: profile.title,
  });
  const description = createElement('p', {
    className: 'ideal-card__description',
    text: profile.description,
  });

  return createElement('li', {
    className: 'ideal-card',
    children: [title, description],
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
    title: 'Pensado para operaciones que no pueden detenerse',
    id: 'ideal-para-title',
  });

  const list = createElement('ul', {
    className: 'ideal-grid',
    children: idealProfiles.map(createProfileCard),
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

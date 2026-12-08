// @ts-check

/**
 * section-heading.js — Encabezado de sección reutilizable.
 *
 * Unifica el patrón "etiqueta + línea champán + título + texto introductorio"
 * que abre cada sección, para mantener el ritmo visual del sitio. Admite una
 * variante sobre fondo verde, donde la etiqueta va en champán.
 *
 * @module components/section-heading
 */

import { createElement } from '../utils/dom.js';

/**
 * Configuración de un encabezado de sección.
 * @typedef {object} SectionHeadingOptions
 * @property {string} eyebrow - Etiqueta corta en mayúsculas sobre el título.
 * @property {string} title - Título de la sección.
 * @property {string} [titleAccent] - Frase final del título, en serif itálica (acento editorial).
 * @property {string} id - Id del título (para enlazar con `aria-labelledby`).
 * @property {string} [intro] - Texto introductorio opcional.
 * @property {boolean} [onDark] - `true` si va sobre fondo verde (etiqueta en champán).
 */

/**
 * Crea el encabezado de una sección.
 * @param {SectionHeadingOptions} options - Configuración del encabezado.
 * @returns {HTMLDivElement} Contenedor del encabezado.
 * @example
 * const heading = createSectionHeading({
 *   eyebrow: 'Seguridad y operación',
 *   title: 'Un perímetro pensado para operar sin sobresaltos',
 *   id: 'seguridad-title',
 * });
 */
export function createSectionHeading(options) {
  const modifier = options.onDark ? 'section-heading--on-dark' : '';
  const className = `section-heading ${modifier}`.trim();

  const rule = createElement('span', {
    className: 'section-heading__rule',
    attrs: { 'aria-hidden': 'true' },
  });
  const eyebrow = createElement('p', {
    className: 'eyebrow section-heading__eyebrow',
    text: options.eyebrow,
  });
  // El título puede llevar un acento final en serif itálica (firma editorial).
  const title = createElement('h2', {
    className: 'section-heading__title',
    text: options.titleAccent ? `${options.title} ` : options.title,
    attrs: { id: options.id },
  });
  if (options.titleAccent) {
    title.append(
      createElement('span', {
        className: 'section-heading__title-accent',
        text: options.titleAccent,
      })
    );
  }

  const children = [rule, eyebrow, title];

  if (options.intro) {
    children.push(
      createElement('p', { className: 'section-heading__intro', text: options.intro })
    );
  }

  return createElement('div', { className, children });
}

// @ts-check

/**
 * brand-statement.js — Frase de marca sobre una foto a sangre completa.
 *
 * Momento editorial entre la banda de cifras y el recorrido: una foto real del
 * parque a pantalla ancha, oscurecida, con una gran frase de marca encima (con un
 * acento en serif itálica). Da respiro, marca el tono y usa imagen de gran formato
 * como en la referencia. El texto viene de `data/site-content.js`.
 *
 * @module sections/brand-statement
 */

import { createElement } from '../utils/dom.js';
import { brandStatement } from '../data/site-content.js';

/** Foto de fondo de la frase de marca. */
const MEDIA_IMAGE = '/images/brand-mision.webp';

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

  // Frase con acento final en serif itálica (firma editorial compartida).
  const text = createElement('p', {
    className: 'brand-statement__text',
    text: `${brandStatement.text} `,
  });
  text.append(
    createElement('span', {
      className: 'brand-statement__text-accent',
      text: brandStatement.textAccent,
    })
  );

  const inner = createElement('div', {
    className: 'container brand-statement__inner',
    children: [rule, eyebrow, text],
  });

  // Foto real del parque a sangre completa, oscurecida para la lectura.
  const media = createElement('div', {
    className: 'brand-statement__media',
    attrs: { 'aria-hidden': 'true' },
    children: [
      createElement('img', {
        className: 'brand-statement__image',
        attrs: { src: MEDIA_IMAGE, alt: '', loading: 'lazy', decoding: 'async' },
      }),
    ],
  });

  return createElement('section', {
    className: 'section section--green brand-statement',
    attrs: { 'aria-label': brandStatement.eyebrow },
    children: [media, inner],
  });
}

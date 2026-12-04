// @ts-check

/**
 * security.js — Sección "Seguridad y operación".
 *
 * Presenta la infraestructura de control de acceso y operación del parque como
 * una cuadrícula de características. Es uno de los dos argumentos principales
 * del sitio (seguridad), por lo que abre el cuerpo de la página. Lee los datos
 * de `data/site-content.js`.
 *
 * @module sections/security
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { securityFeatures } from '../data/site-content.js';

/**
 * Crea una tarjeta de característica de seguridad.
 * @param {import('../data/site-content.js').SecurityFeature} feature - Característica.
 * @param {number} index - Posición (1..n) para el número visible.
 * @returns {HTMLLIElement} Tarjeta de la característica.
 */
function createFeatureCard(feature, index) {
  const number = createElement('span', {
    className: 'security-card__number data-figure--condensed',
    text: String(index + 1).padStart(2, '0'),
    attrs: { 'aria-hidden': 'true' },
  });
  const title = createElement('h3', {
    className: 'security-card__title',
    text: feature.title,
  });
  const description = createElement('p', {
    className: 'security-card__description',
    text: feature.description,
  });

  return createElement('li', {
    className: 'security-card',
    children: [number, title, description],
  });
}

/**
 * Crea la sección de seguridad y operación.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createSecuritySection());
 */
export function createSecuritySection() {
  const heading = createSectionHeading({
    eyebrow: 'Seguridad y operación',
    title: 'Un perímetro pensado para operar sin sobresaltos',
    id: 'seguridad-title',
    intro:
      'Control de acceso en la entrada y circulación interna diseñada para el movimiento de carga, dentro de un parque cerrado.',
  });

  const list = createElement('ul', {
    className: 'security-grid',
    children: securityFeatures.map(createFeatureCard),
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, list],
  });

  return createElement('section', {
    className: 'section section--surface security',
    attrs: { id: 'seguridad', 'aria-labelledby': 'seguridad-title' },
    children: [inner],
  });
}

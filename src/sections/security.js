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
 * Las características no son una secuencia: no se numeran (la línea champán
 * superior es la firma visual común de las tarjetas).
 * @param {import('../data/site-content.js').SecurityFeature} feature - Característica.
 * @returns {HTMLLIElement} Tarjeta de la característica.
 */
function createFeatureCard(feature) {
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
    children: [title, description],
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
    eyebrow: 'Seguridad',
    title: 'Un perímetro pensado para operar',
    titleAccent: 'sin sobresaltos',
    id: 'seguridad-title',
    intro:
      'El parque opera como un recinto cerrado y controlado: un solo ingreso sobre la autopista, garita de control y perímetro definido.',
    onDark: true,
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
    className: 'section section--green security',
    attrs: { id: 'seguridad', 'aria-labelledby': 'seguridad-title' },
    children: [inner],
  });
}

// @ts-check

/**
 * security.js — Sección "Seguridad y operación", como recorrido vertical.
 *
 * Composición en tres capas, al estilo de la referencia: una fotografía que se
 * mantiene a la vista mientras se recorre la sección, el titular fijo a la
 * derecha, y a la izquierda las tarjetas de características que desfilan en
 * zigzag, una saliendo por arriba mientras entra la siguiente.
 *
 * El recorrido es puro CSS (`position: sticky`): va atado al scroll real del
 * usuario, funciona igual hacia arriba y se suelta solo al terminar la sección,
 * sin animación automática que pueda desfasarse. El fundido de entrada de cada
 * tarjeta lo pone `animations/scroll-reveals`.
 *
 * Es uno de los dos argumentos principales del sitio (seguridad), por lo que
 * abre el cuerpo de la página. Lee los datos de `data/site-content.js`.
 *
 * @module sections/security
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { securityFeatures } from '../data/site-content.js';

/** Fotografía de fondo: la calle de servicio muestra el perímetro del parque. */
const BACKDROP_IMAGE = '/images/galeria-calle-servicio.webp';

/**
 * Crea una tarjeta de característica de seguridad.
 *
 * Al desfilar una tras otra las características sí se leen como recorrido, así
 * que cada una lleva su número de orden (decorativo: el orden ya lo da el `ol`).
 * @param {import('../data/site-content.js').SecurityFeature} feature - Característica.
 * @param {number} index - Posición en la lista, desde cero.
 * @returns {HTMLLIElement} Tarjeta de la característica.
 */
function createFeatureCard(feature, index) {
  const number = createElement('span', {
    className: 'security-card__index',
    attrs: { 'aria-hidden': 'true' },
    text: String(index + 1).padStart(2, '0'),
  });
  const title = createElement('h3', {
    className: 'security-card__title',
    text: feature.title,
  });
  const description = createElement('p', {
    className: 'security-card__description',
    text: feature.description,
  });

  return /** @type {HTMLLIElement} */ (
    createElement('li', {
      className: 'security-card',
      children: [number, title, description],
    })
  );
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

  // La foto es decorativa: el texto de la sección ya cuenta lo que muestra.
  const photo = createElement('img', {
    className: 'security__photo',
    attrs: {
      src: BACKDROP_IMAGE,
      alt: '',
      loading: 'lazy',
      decoding: 'async',
    },
  });
  const backdrop = createElement('div', {
    className: 'security__backdrop',
    attrs: { 'aria-hidden': 'true' },
    children: [photo],
  });

  // El titular va primero en el DOM (es el encabezado de la sección); la
  // cuadrícula lo coloca a la derecha sin alterar ese orden de lectura.
  const aside = createElement('div', {
    className: 'security__aside',
    children: [heading],
  });
  const list = createElement('ol', {
    className: 'security__cards',
    children: securityFeatures.map(createFeatureCard),
  });
  const stage = createElement('div', {
    className: 'security__stage container',
    children: [aside, list],
  });

  return createElement('section', {
    className: 'security',
    attrs: { id: 'seguridad', 'aria-labelledby': 'seguridad-title' },
    children: [backdrop, stage],
  });
}

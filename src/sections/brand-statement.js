// @ts-check

/**
 * brand-statement.js — Sección de misión al estilo de la referencia.
 *
 * Fusiona la foto del parque (tarjeta a la izquierda), la cita de marca a dos
 * tonos (primera parte sólida, cierre atenuado) y la fila de cifras clave, antes
 * separada en su propia banda. Fondo claro, texto verde. Todo el contenido y las
 * cifras vienen de `data/site-content.js` (solo datos confirmados).
 *
 * @module sections/brand-statement
 */

import { createElement } from '../utils/dom.js';
import { brandStatement, keyFigures } from '../data/site-content.js';

/**
 * Crea un ítem de cifra clave (etiqueta pequeña arriba + valor grande).
 * El valor conserva la clase `stats__value` para que el contador animado lo
 * encuentre y cuente hacia su valor con el formato original.
 * @param {import('../data/site-content.js').KeyFigure} figure - Cifra a mostrar.
 * @returns {HTMLLIElement} Ítem de la fila de cifras.
 */
function createFigureItem(figure) {
  const label = createElement('span', {
    className: 'brand-statement__stat-label',
    text: figure.label,
  });
  const value = createElement('span', {
    className: 'brand-statement__stat-value stats__value',
    text: figure.value,
  });

  return createElement('li', {
    className: 'brand-statement__stat',
    children: [label, value],
  });
}

/**
 * Crea la sección de misión.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createBrandStatementSection());
 */
export function createBrandStatementSection() {
  // Foto del parque en tarjeta redondeada (izquierda).
  const media = createElement('figure', {
    className: 'brand-statement__media',
    children: [
      createElement('img', {
        className: 'brand-statement__image',
        attrs: {
          src: brandStatement.image,
          alt: brandStatement.imageAlt,
          loading: 'lazy',
          decoding: 'async',
        },
      }),
    ],
  });

  // Etiqueta vertical discreta (como la de la referencia).
  const label = createElement('span', {
    className: 'brand-statement__label',
    attrs: { 'aria-hidden': 'true' },
    text: brandStatement.label,
  });

  // Cita a dos tonos: la primera parte sólida y el cierre atenuado.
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

  const support = createElement('p', {
    className: 'brand-statement__support',
    text: brandStatement.supporting,
  });

  // Fila de cifras clave, fusionada en la columna de texto (al lado de la línea).
  const stats = createElement('ul', {
    className: 'brand-statement__stats',
    children: keyFigures.map(createFigureItem),
  });

  // Cita + apoyo arriba; las cifras se anclan abajo (como la referencia).
  const leadGroup = createElement('div', {
    className: 'brand-statement__lead',
    children: [text, support],
  });

  const body = createElement('div', {
    className: 'brand-statement__body',
    children: [label, leadGroup, stats],
  });

  const grid = createElement('div', {
    className: 'brand-statement__grid',
    children: [media, body],
  });

  const inner = createElement('div', {
    className: 'brand-statement__inner',
    children: [grid],
  });

  return createElement('section', {
    className: 'section section--surface brand-statement',
    attrs: { 'aria-label': brandStatement.eyebrow },
    children: [inner],
  });
}

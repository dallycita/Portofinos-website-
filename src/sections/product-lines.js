// @ts-check

/**
 * product-lines.js — Sección "Líneas de producto" (Fase 1 Sells y Fase 2 Logistic).
 *
 * Presenta las dos líneas de bodegas del parque como productos distintos: Sells
 * (Fase 1, módulos pequeños) y Logistic (Fase 2, naves grandes), con su rango de
 * metraje, estado y características clave. Lee los datos de `data/site-content.js`.
 *
 * @module sections/product-lines
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { productLines } from '../data/site-content.js';

/**
 * Crea la tarjeta de una línea de producto.
 * @param {import('../data/site-content.js').ProductLine} line - Línea de producto.
 * @returns {HTMLElement} Tarjeta de la línea.
 */
function createLineCard(line) {
  const phase = createElement('p', {
    className: 'product-line__phase',
    text: line.phase,
  });
  const name = createElement('h3', { className: 'product-line__name', text: line.name });
  const status = createElement('span', {
    className: 'product-line__status',
    text: line.status,
  });

  // Metraje como cifra protagonista: es el argumento que distingue cada línea.
  const area = createElement('span', {
    className: 'product-line__area data-figure--condensed',
    text: line.area,
  });
  const areaNote = createElement('span', {
    className: 'product-line__area-note',
    text: line.areaNote,
  });
  const metric = createElement('div', {
    className: 'product-line__metric',
    children: [area, areaNote],
  });

  const points = createElement('ul', {
    className: 'product-line__points',
    children: line.points.map((point) =>
      createElement('li', { className: 'product-line__point', text: point })
    ),
  });

  const ideal = createElement('p', {
    className: 'product-line__ideal',
    text: `Ideal para: ${line.idealFor}`,
  });

  // La línea Logistic (Fase 2) es el foco del sitio: tarjeta destacada en verde.
  const modifier = line.id === 'logistic' ? ' product-line--flagship' : '';

  return createElement('article', {
    className: `product-line${modifier}`,
    children: [
      createElement('div', {
        className: 'product-line__head',
        children: [phase, name, status],
      }),
      metric,
      points,
      ideal,
    ],
  });
}

/**
 * Crea la sección de líneas de producto.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createProductLinesSection());
 */
export function createProductLinesSection() {
  const heading = createSectionHeading({
    eyebrow: 'Líneas de producto',
    title: 'Dos tipos de bodega para',
    titleAccent: 'cada operación',
    id: 'lineas-title',
    intro:
      'Sells, para operaciones ágiles desde 335 m²; Logistic, para distribución a gran escala hasta 4,960.50 m².',
  });

  const grid = createElement('div', {
    className: 'product-lines__grid',
    children: productLines.map(createLineCard),
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, grid],
  });

  return createElement('section', {
    className: 'section section--surface product-lines',
    attrs: { id: 'lineas', 'aria-labelledby': 'lineas-title' },
    children: [inner],
  });
}

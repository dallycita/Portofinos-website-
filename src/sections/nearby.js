// @ts-check

/**
 * nearby.js — Sección "El entorno del parque": la conexión con el occidente.
 *
 * En vez de un mapa, presenta un diagrama tipo corredor: el parque como origen
 * sobre la Autopista Los Altos y, descendiendo por el eje, los destinos con su
 * tiempo aproximado en vehículo. Comunica el argumento central —estar sobre el
 * eje que une el occidente— de forma clara y accesible (una lista ordenada de
 * destinos). Los datos salen de `data/site-content.js`.
 *
 * @module sections/nearby
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { connectivity } from '../data/site-content.js';

/**
 * Crea una parada del corredor: nodo + destino + tiempo.
 * @param {{ destination: string, time: string }} route - Destino y tiempo.
 * @returns {HTMLLIElement} Parada del corredor.
 */
function createStop(route) {
  const node = createElement('span', {
    className: 'corridor__node',
    attrs: { 'aria-hidden': 'true' },
  });
  const destination = createElement('span', {
    className: 'corridor__dest',
    text: route.destination,
  });
  const time = createElement('span', {
    className: 'corridor__time data-figure',
    text: route.time,
  });
  return createElement('li', {
    className: 'corridor__stop',
    children: [node, destination, time],
  });
}

/**
 * Crea la sección de conexión / entorno.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createNearbySection());
 */
export function createNearbySection() {
  const heading = createSectionHeading({
    eyebrow: 'El entorno del parque',
    title: 'Sobre el eje que conecta el occidente',
    id: 'que-hay-cerca-title',
    intro: connectivity.description,
  });

  // Columna de contexto: la ubicación como argumento, en grande.
  const aside = createElement('div', {
    className: 'connection__aside',
    children: [
      createElement('p', { className: 'connection__kicker', text: 'Sobre la vía' }),
      createElement('p', {
        className: 'connection__place data-figure--condensed',
        text: 'Km 192.5',
      }),
      createElement('p', {
        className: 'connection__road',
        text: 'Autopista Los Altos',
      }),
      createElement('p', {
        className: 'connection__note',
        text: 'Acceso directo a la CA-1 (Interamericana), el eje que recorre todo el occidente del país.',
      }),
    ],
  });

  // Corredor: origen (el parque) + destinos con su tiempo.
  const origin = createElement('div', {
    className: 'corridor__origin',
    children: [
      createElement('span', {
        className: 'corridor__node corridor__node--origin',
        attrs: { 'aria-hidden': 'true' },
      }),
      createElement('div', {
        className: 'corridor__origin-body',
        children: [
          createElement('span', {
            className: 'corridor__origin-name',
            text: 'Parque Industrial Portofino',
          }),
          createElement('span', {
            className: 'corridor__origin-meta',
            text: 'Km 192.5 · Autopista Los Altos',
          }),
        ],
      }),
    ],
  });

  const stops = createElement('ul', {
    className: 'corridor__stops',
    attrs: { 'aria-label': 'Destinos y tiempo aproximado en vehículo' },
    children: connectivity.routes.map(createStop),
  });

  const corridor = createElement('div', {
    className: 'corridor',
    children: [origin, stops],
  });

  const layout = createElement('div', {
    className: 'nearby__layout connection__layout',
    children: [aside, corridor],
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, layout],
  });

  return createElement('section', {
    className: 'section section--surface nearby',
    attrs: { id: 'que-hay-cerca', 'aria-labelledby': 'que-hay-cerca-title' },
    children: [inner],
  });
}

/**
 * La conexión es estática y accesible: no requiere activación. Se conserva la
 * firma por compatibilidad con el arranque en `main.js`.
 * @returns {void}
 */
export function setupNearby() {}

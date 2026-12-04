// @ts-check

/**
 * connectivity.js — Sección "Conectividad": plano SVG animado + rutas y tiempos.
 *
 * Es el otro argumento principal del sitio (acceso directo al libramiento). El
 * plano esquemático (ver `components/floor-plan-svg.js`) se traza al entrar en
 * pantalla (ver `animations/floor-plan-draw.js`). Las rutas y sus tiempos salen
 * de `data/site-content.js`; los tiempos aún no confirmados se marcan como tales.
 *
 * @module sections/connectivity
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { createPendingTag } from '../components/pending-tag.js';
import { buildFloorPlanMarkup } from '../components/floor-plan-svg.js';
import { connectivity } from '../data/site-content.js';
import { isPending } from '../data/warehouses.js';

/**
 * Crea la lista de rutas con sus tiempos de traslado.
 * Los tiempos aún no confirmados se muestran con la etiqueta de "pendiente".
 * @returns {HTMLElement} Lista de rutas.
 */
function createRoutesList() {
  const rows = connectivity.routes.map((route) => {
    const destination = createElement('dt', {
      className: 'routes__destination',
      text: route.destination,
    });

    const time = createElement('dd', { className: 'routes__time' });
    if (isPending(route.time)) {
      time.append(createPendingTag());
    } else {
      time.classList.add('data-figure');
      time.textContent = route.time;
    }

    return createElement('div', {
      className: 'routes__row',
      children: [destination, time],
    });
  });

  return createElement('dl', { className: 'routes', children: rows });
}

/**
 * Crea la sección de conectividad.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createConnectivitySection());
 */
export function createConnectivitySection() {
  const heading = createSectionHeading({
    eyebrow: 'Conectividad',
    title: 'Acceso directo al Libramiento de Salcajá',
    id: 'conectividad-title',
    intro: connectivity.description,
  });

  const plan = createElement('div', { className: 'floor-plan' });
  plan.innerHTML = buildFloorPlanMarkup('conectividad');

  const routesTitle = createElement('h3', {
    className: 'routes__title',
    text: 'Tiempos de traslado',
  });

  const aside = createElement('div', {
    className: 'connectivity__aside',
    children: [routesTitle, createRoutesList()],
  });

  const layout = createElement('div', {
    className: 'connectivity__layout',
    children: [plan, aside],
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, layout],
  });

  return createElement('section', {
    className: 'section section--white connectivity',
    attrs: { id: 'conectividad', 'aria-labelledby': 'conectividad-title' },
    children: [inner],
  });
}

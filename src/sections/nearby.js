// @ts-check

/**
 * nearby.js — Sección "El entorno del parque": mapa interactivo + destinos.
 *
 * Muestra un mapa real e interactivo (MapLibre) con el parque y los destinos del
 * occidente, y debajo una fila de destinos con su tiempo en vehículo que sirve de
 * referencia rápida y de respaldo accesible (visible siempre, también si el mapa
 * no carga). El mapa se activa de forma diferida solo con WebGL y sin movimiento
 * reducido. Los datos salen de `data/`.
 *
 * @module sections/nearby
 */

import { createElement, query } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { connectivity } from '../data/site-content.js';
import { isWebglAvailable } from '../utils/webgl.js';
import { prefersReducedMotion } from '../utils/environment.js';
import { features } from '../config/features.js';

/**
 * Crea un destino de la fila de referencia (nombre + tiempo).
 * @param {{ destination: string, time: string }} route - Destino y tiempo.
 * @returns {HTMLLIElement} Chip del destino.
 */
function createChip(route) {
  return createElement('li', {
    className: 'entorno__chip',
    children: [
      createElement('span', { className: 'entorno__chip-dest', text: route.destination }),
      createElement('span', {
        className: 'entorno__chip-time data-figure',
        text: route.time,
      }),
    ],
  });
}

/**
 * Crea la sección del entorno con el mapa interactivo.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createNearbySection());
 */
export function createNearbySection() {
  const heading = createSectionHeading({
    eyebrow: 'El entorno del parque',
    title: 'Sobre el eje que conecta',
    titleAccent: 'el occidente',
    id: 'que-hay-cerca-title',
    intro: connectivity.description,
  });

  const fallbackNote = createElement('p', {
    className: 'entorno__map-note',
    text: 'El mapa interactivo no está disponible en este dispositivo. Abajo tienes los destinos y sus tiempos.',
  });
  const mapHost = createElement('div', {
    className: 'entorno__map',
    attrs: {
      'data-entorno-map': '',
      role: 'img',
      'aria-label': 'Mapa del entorno del parque',
    },
    children: [fallbackNote],
  });

  const chips = createElement('ul', {
    className: 'entorno__chips',
    attrs: { 'aria-label': 'Destinos y tiempo aproximado en vehículo' },
    children: connectivity.routes.map(createChip),
  });

  const layout = createElement('div', {
    className: 'nearby__layout entorno__layout',
    children: [mapHost, chips],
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
 * Activa el mapa interactivo (carga diferida) cuando la sección se acerca, solo
 * con WebGL y sin movimiento reducido. Si no, se conserva la fila de destinos.
 * @returns {void}
 * @example
 * setupNearby();
 */
export function setupNearby() {
  const host = /** @type {HTMLElement | null} */ (query('[data-entorno-map]'));
  if (!host) {
    return;
  }

  if (!features.nearbyMap3d || prefersReducedMotion() || !isWebglAvailable()) {
    host.classList.add('entorno__map--static');
    return;
  }

  let started = false;
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting) || started) {
        return;
      }
      started = true;
      observer.disconnect();
      import('../map/entorno-map.js')
        .then(({ createEntornoMap }) => createEntornoMap({ host }))
        .then(() => host.classList.add('entorno__map--live'))
        .catch((error) => {
          console.error('No se pudo iniciar el mapa del entorno:', error);
          host.classList.add('entorno__map--static');
        });
    },
    { rootMargin: '300px' }
  );
  observer.observe(host);
}

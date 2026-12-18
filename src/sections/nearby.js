// @ts-check

/**
 * nearby.js — Sección "El entorno del parque": mapa a sangre completa.
 *
 * Al estilo de la referencia (Agrobex): el mapa interactivo (MapLibre) ocupa toda
 * la franja al fondo y, encima a la izquierda, un panel con el titular, el texto y
 * una leyenda de marcadores. El mapa se activa de forma diferida con WebGL;
 * si no carga, queda el fondo verde y el panel legible.
 * Los textos salen de `data/`. Los tiempos por destino se omiten por ahora.
 *
 * @module sections/nearby
 */

import { createElement, query } from '../utils/dom.js';
import { connectivity } from '../data/site-content.js';
import { isWebglAvailable } from '../utils/webgl.js';
import { features } from '../config/features.js';

/**
 * Fichas sobre el mapa. La primera avisa que los tiempos escritos junto a cada
 * destino son aproximados y en vehículo; la segunda es la puerta al recorrido
 * del parque, que ya no se impone al bajar por la portada: se entra solo si se
 * quiere ver dónde queda cada bodega.
 * @type {Array<{ variant: string, label: string, href?: string }>}
 */
const LEGEND_ITEMS = [
  { variant: 'info', label: 'Tiempos aproximados en vehículo' },
  { variant: 'link', label: 'Ver dónde queda cada bodega', href: 'experiencia-3d/' },
];

/**
 * Crea una entrada de la leyenda (punto de color + nombre). Si lleva `href`, la
 * entrada es un enlace clicable; si no, es una ficha informativa.
 * @param {{ variant: string, label: string, href?: string }} item - Dato de la entrada.
 * @returns {HTMLLIElement} Ítem de la leyenda (envuelve el enlace o la ficha).
 */
function createLegendItem(item) {
  const content = [
    createElement('span', {
      className: 'entorno__legend-dot',
      attrs: { 'aria-hidden': 'true' },
    }),
    createElement('span', { className: 'entorno__legend-label', text: item.label }),
  ];
  const className = `entorno__legend-item entorno__legend-item--${item.variant}`;
  const pill = item.href
    ? createElement('a', { className, attrs: { href: item.href }, children: content })
    : createElement('span', { className, children: content });
  return createElement('li', { className: 'entorno__legend-row', children: [pill] });
}

/**
 * Crea la sección del entorno con el mapa a sangre completa.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createNearbySection());
 */
export function createNearbySection() {
  const fallbackNote = createElement('p', {
    className: 'entorno__map-note',
    text: 'El mapa interactivo no está disponible en este dispositivo.',
  });
  const mapHost = createElement('div', {
    className: 'entorno__map',
    attrs: {
      'data-entorno-map': '',
      role: 'region',
      'aria-label': 'Mapa del entorno del parque',
    },
    children: [fallbackNote],
  });

  const eyebrow = createElement('p', {
    className: 'entorno__eyebrow',
    text: 'El entorno del parque',
  });

  const title = createElement('h2', {
    className: 'entorno__title',
    attrs: { id: 'que-hay-cerca-title' },
    text: 'Sobre el eje que conecta ',
  });
  title.append(
    createElement('span', { className: 'entorno__title-accent', text: 'el occidente' })
  );

  const lead = createElement('p', {
    className: 'entorno__lead',
    text: connectivity.description,
  });

  const legend = createElement('ul', {
    className: 'entorno__legend',
    attrs: { 'aria-label': 'Leyenda del mapa' },
    children: LEGEND_ITEMS.map(createLegendItem),
  });

  const overlay = createElement('div', {
    className: 'entorno__overlay',
    children: [eyebrow, title, lead, legend],
  });

  return createElement('section', {
    className: 'section section--green nearby entorno',
    attrs: { id: 'que-hay-cerca', 'aria-labelledby': 'que-hay-cerca-title' },
    children: [mapHost, overlay],
  });
}

/**
 * Activa el mapa interactivo (carga diferida) cuando la sección se acerca, solo
 * con WebGL. Si no, se conserva el fondo y el panel.
 * @returns {void}
 * @example
 * setupNearby();
 */
export function setupNearby() {
  const host = /** @type {HTMLElement | null} */ (query('[data-entorno-map]'));
  if (!host) {
    return;
  }

  if (!features.nearbyMap3d || !isWebglAvailable()) {
    host.classList.add('entorno__map--static');
    return;
  }

  const loadMap = () => {
    import('../map/entorno-map.js')
      .then(({ createEntornoMap }) => createEntornoMap({ host }))
      .catch((error) => {
        console.error('No se pudo iniciar el mapa del entorno:', error);
        host.classList.add('entorno__map--static');
      });
  };

  if (typeof IntersectionObserver === 'undefined') {
    loadMap();
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        loadMap();
      }
    },
    { rootMargin: '600px' }
  );
  observer.observe(host);
}

// @ts-check

/**
 * nearby.js — Sección "Qué hay cerca" (parte del capítulo 01).
 *
 * Columna izquierda: lista grande de destinos; el activo se resalta y debajo se
 * muestra su detalle (tiempos en camión y auto, descripción). Funciona con clic
 * y con el teclado (flechas), y es la fuente de verdad accesible. Columna
 * derecha: el mapa 3D de entorno, que se montará cuando existan las coordenadas
 * y el GeoJSON de calles; mientras tanto, un marcador. Todo sale de `data/`.
 *
 * @module sections/nearby
 */

import { createElement } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { createPendingTag } from '../components/pending-tag.js';
import { nearbyPlaces } from '../data/nearby-places.js';
import { isPending } from '../data/warehouses.js';

/** Íconos de línea (camión y auto) para los tiempos. */
const ICONS = {
  truck:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 6h11v9H3zM14 9h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>',
  car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 14l2-5h14l2 5v4H3zM6 9l1.5-3h9L18 9"/><circle cx="7.5" cy="18" r="1.4"/><circle cx="16.5" cy="18" r="1.4"/></svg>',
};

/**
 * Crea una fila de tiempo con su ícono (o la etiqueta de pendiente).
 * @param {'truck' | 'car'} mode - Modo de traslado.
 * @param {string} value - Tiempo, o el marcador de pendiente.
 * @returns {HTMLDivElement} Fila del tiempo.
 */
function createTimeRow(mode, value) {
  const icon = createElement('span', { className: 'nearby__time-icon' });
  icon.innerHTML = ICONS[mode];
  const detail = createElement('span', { className: 'nearby__time-value' });
  if (isPending(value)) {
    detail.append(createPendingTag());
  } else {
    detail.classList.add('data-figure');
    detail.textContent = value;
  }
  return createElement('div', { className: 'nearby__time', children: [icon, detail] });
}

/**
 * Crea la sección "Qué hay cerca" y conecta su interacción.
 * @returns {HTMLElement} Elemento `<section>`.
 * @example
 * document.querySelector('#contenido')?.append(createNearbySection());
 */
export function createNearbySection() {
  const heading = createSectionHeading({
    eyebrow: 'Qué hay cerca',
    title: 'El entorno del parque',
    id: 'que-hay-cerca-title',
  });

  // Detalle del destino activo (región viva para lectores de pantalla).
  const detailName = createElement('h3', { className: 'nearby__detail-name' });
  const detailTimes = createElement('div', { className: 'nearby__times' });
  const detailDescription = createElement('p', { className: 'nearby__detail-desc' });
  const detail = createElement('div', {
    className: 'nearby__detail',
    attrs: { 'aria-live': 'polite' },
    children: [detailName, detailTimes, detailDescription],
  });

  /** @type {HTMLButtonElement[]} */
  const optionButtons = [];

  /**
   * Muestra el detalle del destino indicado y marca su opción como activa.
   * @param {number} index - Índice del destino.
   * @returns {void}
   */
  function setActive(index) {
    const place = nearbyPlaces[index];
    if (!place) {
      return;
    }
    optionButtons.forEach((button, buttonIndex) => {
      const isActive = buttonIndex === index;
      button.classList.toggle('nearby__option--active', isActive);
      button.tabIndex = isActive ? 0 : -1;
      button.setAttribute('aria-selected', String(isActive));
    });

    detailName.textContent = place.name;
    detailDescription.replaceChildren();
    if (isPending(place.description)) {
      detailDescription.append(createPendingTag());
    } else {
      detailDescription.textContent = place.description;
    }
    detailTimes.replaceChildren(
      createTimeRow('truck', place.truckTime),
      createTimeRow('car', place.carTime)
    );
  }

  const options = nearbyPlaces.map((place, index) => {
    const button = createElement('button', {
      className: 'nearby__option',
      text: place.name,
      attrs: { type: 'button', role: 'option', 'aria-selected': 'false', tabindex: '-1' },
    });
    button.addEventListener('click', () => setActive(index));
    optionButtons.push(button);
    return createElement('li', { children: [button] });
  });

  const list = createElement('ul', {
    className: 'nearby__list',
    attrs: { role: 'listbox', 'aria-label': 'Destinos cercanos' },
    children: options,
  });

  // Navegación con flechas entre destinos.
  list.addEventListener('keydown', (event) => {
    const current = optionButtons.findIndex(
      (button) => button === document.activeElement
    );
    if (current === -1) {
      return;
    }
    let next = current;
    if (event.key === 'ArrowDown') {
      next = (current + 1) % optionButtons.length;
    } else if (event.key === 'ArrowUp') {
      next = (current - 1 + optionButtons.length) % optionButtons.length;
    } else {
      return;
    }
    event.preventDefault();
    setActive(next);
    optionButtons[next].focus();
  });

  const column = createElement('div', {
    className: 'nearby__column',
    children: [list, createElement('hr', { className: 'nearby__divider' }), detail],
  });

  // Columna derecha: marcador del mapa de entorno (pendiente de datos geográficos).
  const mapPlaceholder = createElement('div', {
    className: 'nearby__map',
    attrs: { 'data-nearby-map': '', 'aria-hidden': 'true' },
    children: [
      createElement('p', {
        className: 'nearby__map-note',
        text: 'Mapa de entorno 3D — pendiente de confirmar ubicaciones y calles.',
      }),
      createElement('p', {
        className: 'nearby__map-attribution',
        text: '© OpenStreetMap contributors',
      }),
    ],
  });

  const layout = createElement('div', {
    className: 'nearby__layout',
    children: [column, mapPlaceholder],
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, layout],
  });

  setActive(0);

  return createElement('section', {
    className: 'section nearby',
    attrs: { id: 'que-hay-cerca', 'aria-labelledby': 'que-hay-cerca-title' },
    children: [inner],
  });
}

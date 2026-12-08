// @ts-check

/**
 * nearby.js — Sección "Qué hay cerca" (parte del capítulo 01).
 *
 * Columna izquierda: lista grande de destinos; el activo se resalta y debajo se
 * muestra su detalle (tiempos en camión y auto, descripción). Funciona con clic
 * y con el teclado (flechas), y es la fuente de verdad accesible. Columna
 * derecha: un mapa 3D de entorno (`three/nearby-map`) con los destinos en su
 * dirección y distancia reales; lista y mapa se sincronizan. Sin WebGL o con
 * movimiento reducido, se conserva la lista y un aviso. Todo sale de `data/`.
 *
 * @module sections/nearby
 */

import { createElement, query } from '../utils/dom.js';
import { createSectionHeading } from '../components/section-heading.js';
import { createPendingTag } from '../components/pending-tag.js';
import { nearbyPlaces, parkLocationIsApproximate } from '../data/nearby-places.js';
import { isPending } from '../data/warehouses.js';
import { isWebglAvailable } from '../utils/webgl.js';
import { prefersReducedMotion } from '../utils/environment.js';
import { features } from '../config/features.js';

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
 * Crea la sección "Qué hay cerca".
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

  const options = nearbyPlaces.map((place) => {
    const button = createElement('button', {
      className: 'nearby__option',
      text: place.name,
      attrs: {
        type: 'button',
        role: 'option',
        'aria-selected': 'false',
        tabindex: '-1',
        'data-place-id': place.id,
      },
    });
    return createElement('li', { children: [button] });
  });

  const list = createElement('ul', {
    className: 'nearby__list',
    attrs: { role: 'listbox', 'aria-label': 'Destinos cercanos' },
    children: options,
  });

  const detail = createElement('div', {
    className: 'nearby__detail',
    attrs: { 'aria-live': 'polite', 'data-nearby-detail': '' },
  });

  const column = createElement('div', {
    className: 'nearby__column',
    children: [list, createElement('hr', { className: 'nearby__divider' }), detail],
  });

  // Columna derecha: host del mapa 3D + aviso de respaldo.
  const fallback = createElement('p', {
    className: 'nearby__map-note',
    text: 'Vista de mapa no disponible en este dispositivo. La lista muestra cada destino.',
  });
  const attribution = createElement('p', {
    className: 'nearby__map-attribution',
    text: parkLocationIsApproximate
      ? 'Ubicaciones de referencia · el pin del parque es aproximado.'
      : 'Ubicaciones de referencia.',
  });
  const map = createElement('div', {
    className: 'nearby__map',
    attrs: { 'data-nearby-map': '' },
    children: [fallback, attribution],
  });

  const layout = createElement('div', {
    className: 'nearby__layout',
    children: [column, map],
  });

  // Acceso a la experiencia 3D libre (página aparte, a pantalla completa).
  const explore = createElement('div', {
    className: 'nearby__actions',
    children: [
      createElement('a', {
        className: 'button button--primary nearby__explore',
        text: 'Explorar el parque en 3D',
        attrs: { href: 'experiencia-3d/' },
      }),
    ],
  });

  const inner = createElement('div', {
    className: 'container',
    children: [heading, layout, explore],
  });

  return createElement('section', {
    className: 'section nearby',
    attrs: { id: 'que-hay-cerca', 'aria-labelledby': 'que-hay-cerca-title' },
    children: [inner],
  });
}

/**
 * Activa la interacción de "Qué hay cerca": sincroniza la lista con el detalle y,
 * si se puede, con el mapa 3D (carga diferida). Debe llamarse tras montar.
 * @returns {void}
 * @example
 * setupNearby();
 */
export function setupNearby() {
  const section = query('.nearby');
  const detail = query('[data-nearby-detail]');
  const mapHost = /** @type {HTMLElement | null} */ (query('[data-nearby-map]'));
  if (!(section instanceof HTMLElement) || !(detail instanceof HTMLElement) || !mapHost) {
    return;
  }
  const detailElement = detail;

  const buttons = /** @type {HTMLButtonElement[]} */ (
    Array.from(section.querySelectorAll('.nearby__option'))
  );

  /** @type {{ selectPlace: (id: string, moveCamera?: boolean) => void } | null} */
  let mapController = null;

  /**
   * Muestra el detalle de un destino, marca su opción y (opcional) mueve el mapa.
   * @param {string} id - Id del destino.
   * @param {boolean} [syncMap] - Si debe pedir al mapa que lo encuadre.
   * @returns {void}
   */
  function setActive(id, syncMap = true) {
    const place = nearbyPlaces.find((item) => item.id === id);
    if (!place) {
      return;
    }
    buttons.forEach((button) => {
      const isActive = button.dataset.placeId === id;
      button.classList.toggle('nearby__option--active', isActive);
      button.tabIndex = isActive ? 0 : -1;
      button.setAttribute('aria-selected', String(isActive));
    });

    const name = createElement('h3', {
      className: 'nearby__detail-name',
      text: place.name,
    });
    const times = createElement('div', {
      className: 'nearby__times',
      children: [
        createTimeRow('truck', place.truckTime),
        createTimeRow('car', place.carTime),
      ],
    });
    const description = createElement('p', { className: 'nearby__detail-desc' });
    if (isPending(place.description)) {
      description.append(createPendingTag());
    } else {
      description.textContent = place.description;
    }
    detailElement.replaceChildren(name, times, description);

    if (syncMap && mapController) {
      mapController.selectPlace(id);
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => setActive(button.dataset.placeId ?? ''));
  }

  // Navegación con flechas entre destinos.
  const listElement = section.querySelector('.nearby__list');
  listElement?.addEventListener('keydown', (event) => {
    const keyboardEvent = /** @type {KeyboardEvent} */ (event);
    const current = buttons.findIndex((button) => button === document.activeElement);
    if (current === -1) {
      return;
    }
    let next = current;
    if (keyboardEvent.key === 'ArrowDown') {
      next = (current + 1) % buttons.length;
    } else if (keyboardEvent.key === 'ArrowUp') {
      next = (current - 1 + buttons.length) % buttons.length;
    } else {
      return;
    }
    keyboardEvent.preventDefault();
    buttons[next].focus();
    setActive(buttons[next].dataset.placeId ?? '');
  });

  // Estado inicial (sin mover el mapa todavía).
  setActive(nearbyPlaces[0].id, false);

  // Mapa 3D: solo si su bandera está activa, con WebGL y sin movimiento reducido.
  if (!features.nearbyMap3d || prefersReducedMotion() || !isWebglAvailable()) {
    section.classList.add('nearby--no-map');
    return;
  }
  import('../three/nearby-map/index.js')
    .then(async ({ createNearbyMap }) => {
      mapController = await createNearbyMap({
        host: mapHost,
        onSelect: (id) => setActive(id, false),
      });
      section.classList.add('nearby--map-live');
    })
    .catch((error) => {
      console.error('No se pudo iniciar el mapa de entorno:', error);
      section.classList.add('nearby--no-map');
    });
}

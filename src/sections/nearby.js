// @ts-check

/**
 * nearby.js — Sección "El entorno del parque": mapa a sangre completa.
 *
 * Al estilo de la referencia (Agrobex): el mapa interactivo (MapLibre) ocupa toda
 * la franja al fondo y, encima a la izquierda, un panel con el titular, el texto y
 * una leyenda de marcadores. El mapa se activa de forma diferida con WebGL;
 * si no carga, queda el fondo verde y el panel legible.
 *
 * El panel tiene dos composiciones que ocupan el mismo sitio: la presentación
 * estratégica y el explorador de tiempos de traslado, al que se entra con la
 * ficha «Tiempos aproximados en vehículo». Los textos salen de `data/`.
 *
 * @module sections/nearby
 */

import { createElement, query } from '../utils/dom.js';
import { connectivity } from '../data/site-content.js';
import {
  travelDestinations,
  splitTravelTime,
  formatTravelTime,
  travelLengthPercent,
  DEFAULT_TRAVEL_DESTINATION_ID,
  TRAVEL_TIME_NOTE,
} from '../data/travel-times.js';
import { createTimeCascade, createTimeLine } from '../animations/travel-time-cascade.js';
import { isWebglAvailable } from '../utils/webgl.js';
import { prefersReducedMotion } from '../utils/environment.js';
import { features } from '../config/features.js';
import { createLocationView, setupLocationView } from './nearby-location.js';

// Conserva el modo de teléfono apaisado sin activar la vista integrada en tablets.
const INTEGRATED_VIEW =
  '(max-width: 40rem), (max-width: 54rem) and (max-height: 31rem) and (orientation: landscape)';
/** En teléfono las dos perspectivas viven en el selector cartográfico. */
const COMPASS_VIEW = '(max-width: 40rem)';
/** Rótulo del tiempo en la composición de teléfono. */
const PHONE_TIME_CAPTION = 'Tiempo aproximado';
/** Recorrido del punto dorado entre las dos perspectivas, en ms. */
const SPARK_MS = 620;
/** Curva común de la sección, la misma de la portada. */
const COMPASS_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Trazos de los iconos del selector, en una rejilla de 24 × 24.
 *
 * Dibujo propio, de trazo fino, a juego con la planimetría del proyecto: una
 * red de conexiones para las rutas y un marcador para la ubicación.
 */
const COMPASS_ICONS = {
  routes: [
    'M9.3 9.7 7 7.7 M14.7 9.7 17 7.7 M9.3 14.3 7 16.3 M14.7 14.3 17 16.3',
    'circle:12,12,2.9 circle:5,6,2 circle:19,6,2 circle:5,18,2 circle:19,18,2',
  ],
  location: [
    'M12 21.5s7-6.1 7-11.5a7 7 0 1 0-14 0c0 5.4 7 11.5 7 11.5z',
    'circle:12,10,2.6',
  ],
};

/**
 * Dibuja uno de los iconos del selector.
 * @param {keyof typeof COMPASS_ICONS} name - Icono a dibujar.
 * @returns {SVGSVGElement} Icono listo para insertar.
 */
function createCompassIcon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'entorno-compass__icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const [strokes, dots] = COMPASS_ICONS[name];
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', strokes);
  svg.append(path);
  for (const dot of dots.split(' ')) {
    const [cx, cy, r] = dot.replace('circle:', '').split(',');
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', r);
    svg.append(circle);
  }
  return svg;
}

/**
 * Crea el selector cartográfico: dos perspectivas unidas por una línea dorada.
 *
 * Sustituye en teléfono a las dos fichas de entrada. La línea pasa por detrás
 * de los dos círculos y lleva el punto que viaja al cambiar de perspectiva.
 * @returns {HTMLElement} Selector completo.
 */
function createCompass() {
  /**
   * @param {'routes' | 'location'} id - Perspectiva.
   * @param {string} name - Nombre de la opción.
   * @param {string} hint - Descripción secundaria.
   * @returns {HTMLButtonElement} Opción del selector.
   */
  const option = (id, name, hint) =>
    /** @type {HTMLButtonElement} */ (
      createElement('button', {
        className: 'entorno-compass__option',
        attrs: {
          type: 'button',
          'data-entorno-perspective': id,
          'aria-pressed': String(id === 'routes'),
        },
        children: [
          createElement('span', {
            className: 'entorno-compass__disc',
            attrs: { 'aria-hidden': 'true' },
            children: [createCompassIcon(id)],
          }),
          createElement('span', { className: 'entorno-compass__name', text: name }),
          createElement('span', { className: 'entorno-compass__hint', text: hint }),
        ],
      })
    );

  return createElement('div', {
    className: 'entorno-compass',
    attrs: { 'data-entorno-compass': '' },
    children: [
      createElement('span', {
        className: 'entorno-compass__line',
        attrs: { 'aria-hidden': 'true' },
        children: [createElement('span', { className: 'entorno-compass__spark' })],
      }),
      option('routes', 'Conectividad', 'Rutas y tiempos'),
      option('location', 'Nuestra ubicación', 'Conoce el lugar'),
    ],
  });
}

/**
 * Fichas sobre el mapa. Abren el explorador de tiempos y la ficha de ubicación
 * dentro de la misma sección.
 * @type {Array<{ variant: string, label: string, href?: string, action?: string }>}
 */
const LEGEND_ITEMS = [
  { variant: 'info', label: 'Tiempos aproximados en vehículo', action: 'times' },
  { variant: 'link', label: 'Ubicación de Portofino', action: 'location' },
];

/**
 * Crea una entrada de la leyenda (punto + nombre).
 *
 * Con `href` es un enlace, con `action` un botón real y sin ninguno de los dos
 * una ficha informativa: nunca un `div` haciendo de botón.
 * @param {{ variant: string, label: string, href?: string, action?: string }} item - Dato de la entrada.
 * @returns {HTMLLIElement} Ítem de la leyenda (envuelve el enlace, el botón o la ficha).
 */
function createLegendItem(item) {
  /** @returns {HTMLElement[]} Punto y nombre de la ficha. */
  const parts = () => [
    createElement('span', {
      className: 'entorno__legend-dot',
      attrs: { 'aria-hidden': 'true' },
    }),
    createElement('span', { className: 'entorno__legend-label', text: item.label }),
  ];
  // Copia exacta de la ficha, en los colores del relleno, recortada de
  // izquierda a derecha al pasar el cursor. Al barrer la copia entera —fondo y
  // texto a la vez— el color del texto cambia justo cuando el relleno lo
  // alcanza, sin un segundo reloj que pueda desacompasarse.
  const content = [
    ...parts(),
    createElement('span', {
      className: 'entorno__legend-fill',
      attrs: { 'aria-hidden': 'true' },
      children: parts(),
    }),
  ];
  const className = `entorno__legend-item entorno__legend-item--${item.variant}`;
  let pill;
  if (item.href) {
    pill = createElement('a', {
      className,
      attrs: { href: item.href },
      children: content,
    });
  } else if (item.action) {
    pill = createElement('button', {
      className,
      attrs: { type: 'button', 'data-entorno-action': item.action },
      children: content,
    });
  } else {
    pill = createElement('span', { className, children: content });
  }
  return createElement('li', { className: 'entorno__legend-row', children: [pill] });
}

/**
 * Escribe un tiempo con la cifra en grande y la unidad pequeña.
 * @param {number} minutes - Tiempo en minutos.
 * @returns {HTMLElement} Fila del tiempo, lista para insertar.
 * @example
 * value.append(createTimeValue(80)); // 1 h 20 min.
 */
function createTimeValue(minutes) {
  return createTimeLine(splitTravelTime(minutes));
}

/**
 * Crea la fila de un destino con su línea proporcional y tiempo accesible.
 *
 * La línea es el diagrama: todas arrancan en el mismo punto y su largo es
 * proporcional al tiempo, de modo que la cercanía se lee sin leer las cifras.
 * @param {import('../data/travel-times.js').TravelDestination} destination - Destino.
 * @param {number} index - Posición en la lista, para escalonar el trazado inicial.
 * @returns {HTMLElement} Fila con su botón.
 */
function createDestinationRow(destination, index) {
  const timeDescriptionId = `entorno-tiempo-${destination.id}`;
  const track = createElement('span', {
    className: 'entorno-times__track',
    attrs: { 'aria-hidden': 'true' },
    children: [
      createElement('span', { className: 'entorno-times__track-fill' }),
      createElement('span', { className: 'entorno-times__track-dot' }),
    ],
  });
  track.style.setProperty(
    '--travel-length',
    `${travelLengthPercent(destination.minutes)}%`
  );

  const button = createElement('button', {
    className: 'entorno-times__option',
    attrs: {
      type: 'button',
      'aria-pressed': 'false',
      'aria-describedby': timeDescriptionId,
      'data-travel-destination': destination.id,
    },
    children: [
      createElement('span', {
        className: 'entorno-times__option-name',
        text: destination.name,
      }),
      createElement('span', {
        className: 'entorno-times__option-line',
        children: [track],
      }),
      createElement('span', {
        className: 'entorno-times__option-arrow',
        attrs: { 'aria-hidden': 'true' },
        text: '↗',
      }),
    ],
  });
  const row = createElement('li', {
    className: 'entorno-times__row',
    children: [
      button,
      createElement('span', {
        attrs: { id: timeDescriptionId, hidden: '' },
        text: `Tiempo estimado en vehículo: ${formatTravelTime(destination.minutes)}`,
      }),
    ],
  });
  row.style.setProperty('--travel-index', String(index));
  return row;
}

/**
 * Crea la composición del explorador de tiempos (segunda vista del panel).
 * @returns {HTMLElement} Vista del explorador, retirada hasta que se abra.
 */
function createTimesView() {
  const back = createElement('button', {
    className: 'entorno-times__back',
    attrs: { type: 'button', 'data-entorno-action': 'back' },
    children: [
      createElement('span', {
        className: 'entorno-times__back-arrow',
        attrs: { 'aria-hidden': 'true' },
        text: '←',
      }),
      createElement('span', { text: 'Volver' }),
    ],
  });

  // La vista nace ya con el destino inicial escrito: si naciera vacía, al
  // abrirse crecería de golpe y la sección daría un salto de alto.
  const initial =
    travelDestinations.find((item) => item.id === DEFAULT_TRAVEL_DESTINATION_ID) ??
    travelDestinations[0];
  const value = createElement('p', {
    className: 'entorno-times__value',
    attrs: { 'data-travel-value': '' },
    children: [createTimeValue(initial.minutes)],
  });
  const destination = createElement('p', {
    className: 'entorno-times__destination',
    attrs: { 'data-travel-name': '' },
    text: initial.name,
  });

  return createElement('div', {
    className: 'entorno__view entorno__view--times',
    attrs: { 'data-entorno-view': 'times' },
    children: [
      back,
      createElement('div', {
        className: 'entorno-times__headline',
        children: [
          createElement('p', {
            className: 'entorno-times__origin',
            text: 'Desde Portofino',
          }),
          createElement('div', {
            className: 'entorno-times__estimate',
            attrs: { 'aria-live': 'polite' },
            children: [value, destination],
          }),
          createElement('p', {
            className: 'entorno-times__caption',
            text: 'Tiempo estimado en vehículo',
          }),
          createElement('div', {
            className: 'entorno-times__navigation',
            children: [
              createElement('button', {
                attrs: {
                  type: 'button',
                  'data-travel-step': '-1',
                  'aria-label': 'Destino anterior',
                },
                text: '←',
              }),
              createElement('p', {
                className: 'entorno-times__position',
                attrs: { 'data-travel-position': '' },
              }),
              createElement('button', {
                attrs: {
                  type: 'button',
                  'data-travel-step': '1',
                  'aria-label': 'Destino siguiente',
                },
                text: '→',
              }),
            ],
          }),
        ],
      }),
      createElement('div', {
        className: 'entorno-times__intro',
        children: [
          createElement('p', {
            className: 'entorno-times__hint',
            text: 'Selecciona un destino para visualizar su ruta.',
          }),
        ],
      }),
      // Encabezado del selector de destinos: en teléfono separa el resultado
      // de la lista; en pantalla ancha no hace falta y queda retirado.
      createElement('p', {
        className: 'entorno-times__rail-heading',
        attrs: { 'data-travel-rail-heading': '' },
        text: 'Explora otros destinos',
      }),
      createElement('ul', {
        className: 'entorno-times__list',
        attrs: { 'aria-label': 'Destinos desde Portofino' },
        children: travelDestinations.map(createDestinationRow),
      }),
      createElement('p', { className: 'entorno-times__note', text: TRAVEL_TIME_NOTE }),
    ],
  });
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
    text: connectivity.eyebrow,
  });

  const title = createElement('h2', {
    className: 'entorno__title',
    attrs: { id: 'que-hay-cerca-title' },
    text: 'Sobre el eje que conecta ',
  });
  title.append(
    createElement('span', { className: 'entorno__title-accent', text: 'el occidente' }),
    // El punto final solo acompaña al titular en teléfono, donde es la frase
    // que abre la sección; en pantalla ancha el titular queda abierto.
    createElement('span', { className: 'entorno__title-stop', text: '.' })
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

  const introView = createElement('div', {
    className: 'entorno__view entorno__view--intro',
    attrs: { 'data-entorno-view': 'intro' },
    children: [eyebrow, title, lead, legend],
  });

  const overlay = createElement('div', {
    className: 'entorno__overlay',
    children: [introView, createTimesView(), createLocationView()],
  });

  return createElement('section', {
    className: 'section section--green nearby entorno',
    attrs: { id: 'que-hay-cerca', 'aria-labelledby': 'que-hay-cerca-title' },
    children: [
      createElement('header', { className: 'entorno__compact-heading' }),
      createCompass(),
      mapHost,
      overlay,
    ],
  });
}

/**
 * Lleva el foco a un control en cuanto su composición termina de aparecer.
 *
 * Mientras la composición está oculta el foco no puede entrar en ella, así que
 * pedirlo en el mismo clic no hace nada: hay que esperar a que la transición
 * la descubra. Sin movimiento, el cambio es inmediato y el foco también.
 * @param {HTMLElement} control - Control que debe recibir el foco.
 * @returns {void}
 */
function focusWhenVisible(control) {
  if (getComputedStyle(control).visibility !== 'hidden') {
    control.focus();
    return;
  }
  const view = /** @type {HTMLElement | null} */ (control.closest('.entorno__view'));
  if (!view) return;
  const composition = view;
  /** @param {Event} event */
  function onEnd(event) {
    // Las filas de la lista también transicionan y su evento sube hasta aquí:
    // solo cuenta el de la propia composición, y solo el de la opacidad.
    const transition = /** @type {TransitionEvent} */ (event);
    if (transition.target !== composition || transition.propertyName !== 'opacity') {
      return;
    }
    composition.removeEventListener('transitionend', onEnd);
    control.focus();
  }
  composition.addEventListener('transitionend', onEnd);
}

/**
 * Conecta el explorador de tiempos: cambio de composición, selección de destino
 * y vuelta atrás.
 *
 * Se conecta al construir la sección, sin esperar al mapa: la información es
 * texto y debe responder desde el primer clic. El mapa llega después (carga
 * diferida) y se engancha con la función que esta devuelve; si nunca llega,
 * el explorador sigue funcionando sin él.
 * @returns {{ attachMap: (handle: { showRoute: (id: string) => void, hideRoute: () => void }) => void, restoreRoute: () => void } | null}
 *   Controles de conexión con el mapa y con la ficha de ubicación.
 * @example
 * setupTravelTimes()?.restoreRoute();
 */
function setupTravelTimes() {
  /** @type {{ showRoute: (id: string) => void, hideRoute: () => void } | null} */
  let mapHandle = null;
  let selectedId = DEFAULT_TRAVEL_DESTINATION_ID;
  const overlay = /** @type {HTMLElement | null} */ (query('.entorno__overlay'));
  const openButton = /** @type {HTMLButtonElement | null} */ (
    query('[data-entorno-action="times"]')
  );
  const backButton = /** @type {HTMLButtonElement | null} */ (
    query('[data-entorno-action="back"]')
  );
  const value = /** @type {HTMLElement | null} */ (query('[data-travel-value]'));
  const name = /** @type {HTMLElement | null} */ (query('[data-travel-name]'));
  const section = query('#que-hay-cerca');
  const heading = query('.entorno__compact-heading');
  const intro = query('[data-entorno-view="intro"]');
  const eyebrow = intro?.querySelector('.entorno__eyebrow');
  const title = intro?.querySelector('.entorno__title');
  const list = query('.entorno-times__list');
  const headline = query('.entorno-times__headline');
  const note = query('.entorno-times__note');
  const position = query('[data-travel-position]');
  if (
    !overlay ||
    !openButton ||
    !backButton ||
    !value ||
    !name ||
    !section ||
    !heading ||
    !intro ||
    !eyebrow ||
    !title ||
    !(list instanceof HTMLElement) ||
    !headline ||
    !note ||
    !position
  ) {
    return null;
  }
  const rail = list;
  const positionLabel = position;
  const lead = intro?.querySelector('.entorno__lead');
  const legend = intro?.querySelector('.entorno__legend');
  const railHeading = query('[data-travel-rail-heading]');
  const caption = query('.entorno-times__caption');
  const navigation = query('.entorno-times__navigation');
  const wideTimeCaption = caption?.textContent ?? '';
  const viewport = window.matchMedia(INTEGRATED_VIEW);
  const compassView = window.matchMedia(COMPASS_VIEW);
  const locationIsOpen = () => overlay.classList.contains('entorno__overlay--location');

  const options = /** @type {HTMLButtonElement[]} */ (
    Array.from(document.querySelectorAll('[data-travel-destination]'))
  );

  // La cascada es un adorno: si se apaga, el tiempo se escribe igual.
  const cascade = features.travelTimeCascade ? createTimeCascade(value) : null;

  /** @param {HTMLButtonElement} option @param {ScrollBehavior} behavior */
  function revealOption(option, behavior) {
    const bounds = option.getBoundingClientRect();
    const viewport = rail.getBoundingClientRect();
    const delta =
      bounds.left < viewport.left
        ? bounds.left - viewport.left
        : Math.max(0, bounds.right - viewport.right);
    if (delta) rail.scrollBy({ left: delta, behavior });
  }

  /**
   * Muestra un destino: su tiempo, su nombre y su ruta en el mapa.
   * @param {string} id - Identificador del destino.
   * @returns {void}
   */
  function select(id) {
    const destination = travelDestinations.find((item) => item.id === id);
    if (!destination || !value || !name) return;
    // Al abrirse, el destino inicial ya está escrito en el HTML: volver a
    // escribirlo solo haría parpadear las cifras. El estado de los botones y
    // la ruta del mapa, en cambio, sí hay que ponerlos siempre.
    const alreadyWritten = id === selectedId && value.childElementCount > 0;
    selectedId = id;
    if (!alreadyWritten) {
      if (cascade) {
        cascade.set(splitTravelTime(destination.minutes));
      } else {
        value.replaceChildren(createTimeValue(destination.minutes));
      }
      name.textContent = destination.name;
      // El nombre acompaña a la cascada con un movimiento más breve: se
      // reinicia la animación quitando y volviendo a poner la clase.
      name.classList.remove('entorno-times__destination--enter');
      void name.offsetWidth;
      name.classList.add('entorno-times__destination--enter');
    }
    for (const option of options) {
      const active = option.dataset.travelDestination === id;
      option.setAttribute('aria-pressed', String(active));
      option.classList.toggle('entorno-times__option--active', active);
    }
    const index = options.findIndex((option) => option.dataset.travelDestination === id);
    // En teléfono el indicador va arriba a la derecha y se lee «01 / 08».
    const separator = compassView.matches ? '/' : '—';
    positionLabel.textContent = `${String(index + 1).padStart(2, '0')} ${separator} ${String(options.length).padStart(2, '0')}`;
    if (viewport.matches && !locationIsOpen()) {
      revealOption(
        options[index],
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth'
      );
    }
    if (!locationIsOpen()) mapHandle?.showRoute(id);
  }

  /**
   * Abre el explorador.
   * @param {boolean} moveFocus - `true` para llevar el foco al control de
   *   regreso. Solo con teclado: con el ratón, mover el foco dibujaría un
   *   recuadro alrededor de «Volver» que nadie pidió ver.
   * @returns {void}
   */
  function open(moveFocus) {
    overlay?.classList.add('entorno__overlay--times');
    select(DEFAULT_TRAVEL_DESTINATION_ID);
    if (moveFocus && backButton) focusWhenVisible(backButton);
  }

  /**
   * Cierra el explorador y recupera la presentación.
   * @param {boolean} moveFocus - `true` para devolver el foco a la ficha.
   * @returns {void}
   */
  function close(moveFocus) {
    overlay?.classList.remove('entorno__overlay--times');
    mapHandle?.hideRoute();
    if (moveFocus && openButton) focusWhenVisible(openButton);
  }

  // `detail` vale 0 cuando el botón se activó con Enter o la barra espaciadora:
  // es la forma estándar de distinguir el teclado del ratón en un clic.
  openButton.addEventListener('click', (event) => open(event.detail === 0));
  backButton.addEventListener('click', (event) => close(event.detail === 0));
  for (const option of options) {
    option.addEventListener('click', () =>
      select(option.dataset.travelDestination ?? '')
    );
  }
  overlay.addEventListener('keydown', (event) => {
    if (
      !viewport.matches &&
      event.key === 'Escape' &&
      overlay.classList.contains('entorno__overlay--times')
    ) {
      close(true);
    }
  });
  for (const button of overlay.querySelectorAll('[data-travel-step]')) {
    button.addEventListener('click', () => {
      const current = travelDestinations.findIndex(({ id }) => id === selectedId);
      const step = Number(button.getAttribute('data-travel-step'));
      const next =
        (current + step + travelDestinations.length) % travelDestinations.length;
      select(travelDestinations[next].id);
    });
  }

  /**
   * Escribe el encabezado y la descripción de la composición en curso.
   *
   * En teléfono la sección se lee entera antes del mapa, así que abre con una
   * sola frase; en pantalla ancha conserva el texto largo aprobado.
   * @param {boolean} phone - `true` en la composición de teléfono.
   * @returns {void}
   */
  function applyTexts(phone) {
    if (eyebrow) {
      eyebrow.textContent = phone ? connectivity.phoneEyebrow : connectivity.eyebrow;
    }
    if (lead) {
      lead.textContent = phone ? connectivity.phoneDescription : connectivity.description;
    }
  }

  function applyLayout() {
    section?.classList.toggle('entorno--integrated', viewport.matches);
    section?.classList.toggle('entorno--compass', compassView.matches);
    applyTexts(compassView.matches);
    if (viewport.matches) {
      if (eyebrow && title) heading?.append(eyebrow, title);
      if (compassView.matches) {
        // Orden de teléfono: encabezado, titular, descripción, selector, mapa
        // y, bajo el resultado, la lista de destinos con su rótulo.
        if (lead) heading?.append(lead);
        headline?.prepend(positionLabel);
        if (railHeading) headline?.after(railHeading, rail);
        else headline?.after(rail);
        if (caption) caption.textContent = PHONE_TIME_CAPTION;
      } else {
        navigation?.append(positionLabel);
        headline?.before(rail);
        if (caption) caption.textContent = wideTimeCaption;
      }
      overlay?.classList.add('entorno__overlay--times');
      select(selectedId);
    } else {
      if (eyebrow && title) intro?.prepend(eyebrow, title);
      if (lead) legend?.before(lead);
      navigation?.append(positionLabel);
      if (railHeading) note?.before(railHeading, rail);
      else note?.before(rail);
      if (caption) caption.textContent = wideTimeCaption;
      if (locationIsOpen()) overlay?.classList.remove('entorno__overlay--times');
    }
  }
  viewport.addEventListener('change', applyLayout);
  compassView.addEventListener('change', applyLayout);
  applyLayout();

  const restoreRoute = () => {
    if (!locationIsOpen() && overlay.classList.contains('entorno__overlay--times')) {
      select(selectedId);
    }
  };
  return {
    attachMap(handle) {
      mapHandle = handle;
      restoreRoute();
    },
    restoreRoute,
  };
}

/**
 * Conecta el selector cartográfico con las dos perspectivas.
 *
 * El punto dorado viaja por la línea hacia la opción elegida y, a la vez, el
 * mapa cambia de perspectiva: la vista regional con sus rutas o el acercamiento
 * al parque. No hay dos mapas ni dos pantallas, solo un estado.
 *
 * @param {(open: boolean, keyboard: boolean) => void} setLocationOpen - Abre o
 *   cierra la ficha de ubicación, con el mismo acercamiento de siempre.
 * @returns {void}
 * @example
 * setupCompass(location.setOpen);
 */
function setupCompass(setLocationOpen) {
  const found = /** @type {HTMLElement | null} */ (query('[data-entorno-compass]'));
  if (!found) return;
  const compass = found;
  const options = /** @type {HTMLButtonElement[]} */ (
    Array.from(compass.querySelectorAll('[data-entorno-perspective]'))
  );
  const spark = /** @type {HTMLElement | null} */ (
    compass.querySelector('.entorno-compass__spark')
  );
  let active = 'routes';
  /** @type {Animation | null} */
  let travelling = null;

  /**
   * Cambia de perspectiva.
   * @param {string} id - `routes` o `location`.
   * @param {boolean} keyboard - `true` si el cambio vino del teclado.
   * @returns {void}
   */
  function show(id, keyboard) {
    if (id === active) return;
    const to = id === 'location' ? '100%' : '0%';
    active = id;
    compass.dataset.perspective = id;
    for (const option of options) {
      option.setAttribute(
        'aria-pressed',
        String(option.dataset.entornoPerspective === id)
      );
    }
    if (spark) {
      // Una sola carrera a la vez: si el visitante cambia deprisa, la anterior
      // se cancela desde donde iba y la nueva sale de ahí.
      travelling?.cancel();
      if (prefersReducedMotion()) {
        spark.style.left = to;
      } else {
        travelling = spark.animate([{ left: to }], {
          duration: SPARK_MS,
          easing: COMPASS_EASE,
          fill: 'forwards',
        });
      }
    }
    setLocationOpen(id === 'location', keyboard);
  }

  for (const option of options) {
    option.addEventListener('click', (event) =>
      show(option.dataset.entornoPerspective ?? 'routes', event.detail === 0)
    );
  }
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

  const travel = setupTravelTimes();
  const location = setupLocationView(focusWhenVisible, travel?.restoreRoute);
  setupCompass(location.setOpen);

  if (!features.nearbyMap3d) {
    host.classList.add('entorno__map--static');
    return;
  }

  const loadMap = () => {
    if (!isWebglAvailable()) {
      host.classList.add('entorno__map--static');
      return;
    }

    import('../map/entorno-map.js')
      .then(({ createEntornoMap }) => createEntornoMap({ host }))
      .then((handle) => {
        travel?.attachMap(handle);
        location.attachMap(handle);
        // En teléfono la atribución nace desplegada y tapa el borde inferior
        // del mapa. Se recoge en su botón, que la mantiene a un toque.
        if (window.matchMedia(COMPASS_VIEW).matches) {
          host
            .querySelector('.maplibregl-ctrl-attrib')
            ?.classList.remove('maplibregl-compact-show');
        }
      })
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

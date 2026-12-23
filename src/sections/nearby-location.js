// @ts-check

/**
 * nearby-location.js — Ficha de ubicación dentro de la sección del entorno.
 *
 * Es la tercera composición del panel, hermana de la presentación y del
 * explorador de tiempos: no abre otra página ni otro mapa. Mientras está
 * abierta, el mapa de la sección se acerca al parque (ver `map/location-camera`)
 * y la ficha muestra galería, dirección y el enlace para llegar.
 *
 * @module sections/nearby-location
 */

import { createElement } from '../utils/dom.js';
import { prefersReducedMotion } from '../utils/environment.js';
import { parkLocation, parkLocationIsApproximate } from '../data/nearby-places.js';
import { contact } from '../data/site-content.js';
import '../styles/sections/nearby-location.css';

/**
 * Fotografías de la galería: archivo, texto alternativo y pie.
 * @type {Array<[string, string, string]>}
 */
const IMAGES = [
  [
    'portofino-masterplan-frente-900.webp',
    'Fachada de Castelli y acceso a Portofino',
    'Visualización del acceso',
  ],
  [
    'portofino-masterplan-960.webp',
    'Perspectiva aérea del parque y la autopista',
    'Visualización aérea del proyecto',
  ],
  [
    'galeria-bodega-02-operacion.webp',
    'Andenes y patio de maniobras de Portofino',
    'Visualización de las bodegas',
  ],
];
/** Mínimo recorrido horizontal de un deslizamiento para pasar de foto, en px. */
const SWIPE_MIN_PX = 42;
/** Cuánto más horizontal que vertical debe ser el gesto para contar. */
const SWIPE_RATIO = 1.3;
/** Duración del cambio de fotografía, en ms. */
const PHOTO_MS = 650;

const asset = (/** @type {string} */ name) => `${import.meta.env.BASE_URL}images/${name}`;
const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Crea la galería: una foto a la vez, con flechas, teclado y deslizamiento.
 *
 * La siguiente foto se descodifica antes de entrar, para que el cambio no
 * muestre un hueco mientras carga.
 *
 * @returns {HTMLElement} Figura con la galería y su pie.
 */
function gallery() {
  let index = 0;
  let changing = false;
  let touchStart = 0;
  let touchY = 0;
  const image = (/** @type {number} */ position) =>
    createElement('img', {
      className: 'entorno-location__photo',
      attrs: {
        src: asset(IMAGES[position][0]),
        alt: IMAGES[position][1],
        decoding: 'async',
      },
    });
  let current = image(0);
  const caption = createElement('span', {
    className: 'entorno-location__caption',
    attrs: { 'aria-live': 'polite' },
    text: IMAGES[0][2],
  });
  const frame = createElement('div', {
    className: 'entorno-location__frame',
    attrs: { role: 'group', 'aria-label': 'Galería del parque', tabindex: '0' },
    children: [current],
  });
  const count = createElement('span', {
    className: 'entorno-location__count',
    attrs: { 'aria-label': 'Fotografía 1 de 3', 'aria-live': 'polite' },
    text: '01 / 03',
  });

  /**
   * Pasa a la fotografía anterior o siguiente, en bucle.
   * @param {number} direction - `1` hacia adelante, `-1` hacia atrás.
   * @returns {Promise<void>}
   */
  async function move(direction) {
    if (changing) return;
    changing = true;
    const nextIndex = (index + direction + IMAGES.length) % IMAGES.length;
    const next = image(nextIndex);
    try {
      await next.decode();
      frame.append(next);
      if (!prefersReducedMotion()) {
        const enter = next.animate(
          [
            {
              clipPath: direction > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
              transform: `translateX(${direction * 14}%)`,
            },
            { clipPath: 'inset(0)', transform: 'translateX(0)' },
          ],
          { duration: PHOTO_MS, easing: ease, fill: 'both' }
        );
        const exit = current.animate(
          [
            { transform: 'translateX(0)' },
            { transform: `translateX(${direction * -8}%)` },
          ],
          { duration: PHOTO_MS, easing: ease, fill: 'both' }
        );
        await Promise.all([enter.finished, exit.finished]);
        enter.cancel();
        exit.cancel();
      }
      current.remove();
      current = next;
      index = nextIndex;
      caption.textContent = IMAGES[index][2];
      count.textContent = `${String(index + 1).padStart(2, '0')} / 03`;
      count.setAttribute('aria-label', `Fotografía ${index + 1} de ${IMAGES.length}`);
    } catch {
      next.remove();
    } finally {
      changing = false;
    }
  }

  /**
   * Crea una flecha de la galería.
   * @param {1 | -1} direction - Sentido del cambio.
   * @returns {HTMLElement} Botón de la flecha.
   */
  function arrow(direction) {
    const button = createElement('button', {
      className: 'entorno-location__arrow',
      text: direction > 0 ? '→' : '←',
      attrs: {
        type: 'button',
        'aria-label': direction > 0 ? 'Foto siguiente' : 'Foto anterior',
      },
    });
    button.addEventListener('click', () => void move(direction));
    return button;
  }

  frame.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      void move(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  frame.addEventListener(
    'touchstart',
    (event) => {
      touchStart = event.changedTouches[0].clientX;
      touchY = event.changedTouches[0].clientY;
    },
    { passive: true }
  );
  frame.addEventListener(
    'touchend',
    (event) => {
      const dx = event.changedTouches[0].clientX - touchStart;
      const dy = event.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy) * SWIPE_RATIO)
        void move(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );

  return createElement('figure', {
    className: 'entorno-location__gallery',
    children: [
      frame,
      createElement('figcaption', {
        className: 'entorno-location__gallery-footer',
        children: [
          caption,
          createElement('div', {
            className: 'entorno-location__nav',
            children: [arrow(-1), count, arrow(1)],
          }),
        ],
      }),
    ],
  });
}

/**
 * Dibuja una cara del enlace «Cómo llegar».
 *
 * El enlace lleva dos caras idénticas: la de abajo se ve en reposo y la de
 * arriba, recortada, descubre el relleno al pasar el cursor. Con dos capas
 * completas el texto cambia de color justo cuando el relleno lo alcanza.
 *
 * @param {boolean} fill - `true` para la cara del relleno, que no se anuncia.
 * @returns {HTMLElement} Cara del enlace.
 */
function directionsFace(fill) {
  const icons = {
    pin: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    arrow: 'M6 18 18 6 M8 6h10v10',
  };
  function icon(/** @type {keyof typeof icons} */ name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', `entorno-location__directions-${name}`);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', icons[name]);
    svg.append(path);
    return svg;
  }

  return createElement('span', {
    className: `entorno-location__directions-face${fill ? ' entorno-location__directions-fill' : ''}`,
    attrs: fill ? { 'aria-hidden': 'true' } : {},
    children: [
      icon('pin'),
      createElement('span', {
        children: [
          createElement('strong', { text: 'Cómo llegar' }),
          createElement('span', {
            className: 'entorno-location__directions-service',
            text: parkLocationIsApproximate
              ? 'Ubicación pendiente de confirmación'
              : 'Google Maps',
          }),
        ],
      }),
      icon('arrow'),
    ],
  });
}

/**
 * Crea el enlace que abre la ruta hacia el parque en Google Maps.
 *
 * Si la coordenada del parque todavía es aproximada no se enlaza nada: en su
 * lugar queda un aviso, para no mandar a nadie a un punto sin confirmar.
 *
 * @returns {HTMLElement} Enlace, o un bloque con el aviso.
 */
function directions() {
  const url = new URL('https://www.google.com/maps/dir/');
  url.search = new URLSearchParams({
    api: '1',
    destination: `${parkLocation.latitude},${parkLocation.longitude}`,
    travelmode: 'driving',
    dir_action: 'navigate',
  }).toString();

  const link = createElement(parkLocationIsApproximate ? 'div' : 'a', {
    className: 'entorno-location__directions',
    attrs: parkLocationIsApproximate
      ? {}
      : {
          href: url.href,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
    children: [directionsFace(false), directionsFace(true)],
  });

  if (link instanceof HTMLAnchorElement) {
    link.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') link.setAttribute('data-pressed', '');
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      link.addEventListener(event, () => link.removeAttribute('data-pressed'));
    }
  }

  return link;
}

/**
 * Crea la composición de la ficha de ubicación, retirada hasta que se abra.
 * @returns {HTMLElement} Contenedor de la ficha dentro del panel.
 * @example
 * overlay.append(createLocationView());
 */
export function createLocationView() {
  const [road, ...locality] = contact.addressLine.split(', ');
  const [, distance = '', highway = road] = /^(Km\s+[\d.]+)\s+(.+)$/i.exec(road) ?? [];
  return createElement('div', {
    className: 'entorno-location-slot',
    children: [
      createElement('div', {
        className: 'entorno__view entorno-location',
        attrs: {
          id: 'entorno-location',
          inert: '',
          'aria-labelledby': 'entorno-location-title',
        },
        children: [
          createElement('button', {
            className: 'entorno-times__back entorno-location__back',
            attrs: { type: 'button', 'data-entorno-location-back': '' },
            children: [
              createElement('span', { text: '←', attrs: { 'aria-hidden': 'true' } }),
              createElement('span', { text: 'Volver' }),
            ],
          }),
          createElement('h3', {
            className: 'entorno-location__eyebrow entorno-location__heading',
            text: 'Nuestra ubicación',
          }),
          gallery(),
          createElement('div', {
            className: 'entorno-location__identity',
            children: [
              createElement('p', {
                className: 'entorno-location__name',
                attrs: { id: 'entorno-location-title' },
                text: 'Portofino',
              }),
              createElement('p', {
                className: 'entorno-location__eyebrow entorno-location__subtitle',
                text: 'Parque Logístico',
              }),
            ],
          }),
          createElement('div', {
            className: 'entorno-location__details',
            children: [
              createElement('div', {
                className: 'entorno-location__detail',
                children: [
                  createElement('h4', {
                    className: 'entorno-location__eyebrow',
                    text: 'Dirección',
                  }),
                  createElement('address', {
                    className: 'entorno-location__address',
                    children: [
                      createElement('span', {
                        className: 'entorno-location__distance',
                        text: distance,
                      }),
                      createElement('span', { text: highway }),
                      createElement('span', {
                        className: 'entorno-location__locality',
                        text: [...locality, 'Guatemala'].join(', '),
                      }),
                    ],
                  }),
                ],
              }),
              createElement('div', {
                className: 'entorno-location__detail',
                children: [
                  createElement('h4', {
                    className: 'entorno-location__eyebrow',
                    text: 'Cómo visitarnos',
                  }),
                  directions(),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/** @typedef {{ showLocation: () => void, hideLocation: () => void }} LocationControls */

/**
 * Conecta la ficha de ubicación: apertura, cierre y acercamiento del mapa.
 *
 * El mapa llega más tarde que el panel (se carga bajo demanda), así que esta
 * función devuelve otra a la que se le entrega cuando ya está listo.
 *
 * @param {(control: HTMLElement) => void} focusWhenVisible - Lleva el foco a un
 *   control en cuanto su composición termina de aparecer.
 * @param {() => void} reopenRoute - Restablece el destino en la composición integrada.
 * @returns {(handle: LocationControls) => void} Función que recibe los mandos del mapa.
 * @example
 * const attachLocation = setupLocationView(focusWhenVisible);
 * attachLocation(await createEntornoMap({ host }));
 */
export function setupLocationView(focusWhenVisible, reopenRoute = () => {}) {
  const overlay = document.querySelector('.entorno__overlay');
  const intro = overlay?.querySelector('[data-entorno-view="intro"]');
  const panel = overlay?.querySelector('.entorno-location');
  const openButton = intro?.querySelector('[data-entorno-action="location"]');
  const backButton = panel?.querySelector('[data-entorno-location-back]');
  if (
    !(intro instanceof HTMLElement) ||
    !(panel instanceof HTMLElement) ||
    !(openButton instanceof HTMLButtonElement) ||
    !(backButton instanceof HTMLButtonElement) ||
    !overlay
  ) {
    return () => {};
  }

  /** @type {LocationControls | null} */
  let map = null;
  const setOpen = (/** @type {boolean} */ open, /** @type {boolean} */ keyboard) => {
    overlay.classList.toggle('entorno__overlay--location', open);
    openButton.setAttribute('aria-expanded', String(open));
    intro.inert = open;
    panel.inert = !open;
    if (open) map?.showLocation();
    else {
      map?.hideLocation();
      reopenRoute();
    }
    if (keyboard) {
      const control = open ? backButton : openButton;
      focusWhenVisible(control);
    }
  };

  openButton.setAttribute('aria-controls', panel.id);
  openButton.setAttribute('aria-expanded', 'false');
  openButton.addEventListener('click', (event) => setOpen(true, event.detail === 0));
  backButton.addEventListener('click', (event) => setOpen(false, event.detail === 0));
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false, true);
  });
  return (/** @type {LocationControls} */ handle) => {
    map = handle;
    if (!panel.inert) map.showLocation();
  };
}

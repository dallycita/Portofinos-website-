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
const PHOTO_MS = 480;
/** Ancho hasta el que manda la composición de teléfono. */
const COMPASS_VIEW = '(max-width: 40rem)';
/**
 * Cuándo releva la fotografía al mapa, en ms desde el toque.
 *
 * Casi nada: el selector tiene que responder en el acto. El acercamiento al
 * parque sigue corriendo por debajo y se ve a través del fundido, pero no se
 * le hace esperar al visitante a que termine.
 */
const PHOTO_HANDOFF_MS = 120;
/** Vuelta completa de la marca del sello, en ms. */
const SEAL_SPIN_MS = 1800;
/** Cuándo recupera el mapa su ruta al volver a conectividad, en ms. */
const ROUTE_RESUME_MS = 240;
/** Curva de la vuelta: arranque suave y frenada progresiva. */
const SEAL_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
/** Encabezado del sello en teléfono y rótulo de la ficha en pantalla ancha. */
const SEAL_EYEBROW = 'Portofino · Guatemala';
const LOCATION_HEADING = 'Nuestra ubicación';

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
  // Única fuente de estado de la galería: de aquí salen a la vez la fotografía,
  // el pie, el contador y el segmento activo.
  let index = 0;
  let touchStart = 0;
  let touchY = 0;
  /** @type {Animation[]} */
  let playing = [];

  // Las tres fotografías se montan de una vez: al cambiar no hay nada que
  // cargar ni que descodificar, así que el contador y la imagen van al mismo paso.
  const photos = IMAGES.map(([file, alt], position) =>
    createElement('img', {
      className: 'entorno-location__photo',
      attrs: {
        src: asset(file),
        alt,
        decoding: 'async',
        ...(position === 0 ? {} : { 'aria-hidden': 'true' }),
      },
    })
  );
  photos.forEach((photo, position) => {
    photo.style.opacity = position === 0 ? '1' : '0';
  });

  const caption = createElement('span', {
    className: 'entorno-location__caption',
    attrs: { 'aria-live': 'polite' },
    text: IMAGES[0][2],
  });
  const frame = createElement('div', {
    className: 'entorno-location__frame',
    attrs: { role: 'group', 'aria-label': 'Galería del parque', tabindex: '0' },
    children: photos,
  });
  const count = createElement('span', {
    className: 'entorno-location__count',
    attrs: { 'aria-label': 'Fotografía 1 de 3', 'aria-live': 'polite' },
    text: '01 / 03',
  });
  const steps = IMAGES.map((_, position) =>
    createElement('span', {
      className: `entorno-location__step${position === 0 ? ' entorno-location__step--active' : ''}`,
    })
  );
  const stepList = createElement('div', {
    className: 'entorno-location__steps',
    attrs: { 'aria-hidden': 'true' },
    children: steps,
  });

  /**
   * Pasa a la fotografía anterior o siguiente, en bucle.
   *
   * El índice, el contador, el pie y el segmento activo se escriben en el mismo
   * instante del gesto; la fotografía es lo único que se toma su tiempo.
   * @param {number} direction - `1` hacia adelante, `-1` hacia atrás.
   * @returns {void}
   */
  function move(direction) {
    const previous = index;
    index = (index + direction + IMAGES.length) % IMAGES.length;
    caption.textContent = IMAGES[index][2];
    count.textContent = `${String(index + 1).padStart(2, '0')} / 03`;
    count.setAttribute('aria-label', `Fotografía ${index + 1} de ${IMAGES.length}`);
    steps.forEach((step, position) =>
      step.classList.toggle('entorno-location__step--active', position === index)
    );
    photos.forEach((photo, position) => {
      if (position === index) photo.removeAttribute('aria-hidden');
      else photo.setAttribute('aria-hidden', 'true');
    });

    // Una sola transición a la vez: si se pulsa deprisa, la anterior se
    // abandona donde iba y manda siempre el último índice.
    for (const animation of playing) animation.cancel();
    playing = [];
    // El estado de reposo se escribe siempre: si una transición se abandona a
    // medias, lo que queda debajo ya es el de la fotografía en curso.
    photos.forEach((photo, position) => {
      photo.style.opacity = position === index ? '1' : '0';
      photo.style.transform = 'none';
    });
    if (prefersReducedMotion()) return;
    const entering = photos[index];
    const leaving = photos[previous];
    playing = [
      entering.animate(
        [
          { opacity: 0, transform: `translateX(${direction * 12}%)` },
          { opacity: 1, transform: 'translateX(0)' },
        ],
        { duration: PHOTO_MS, easing: ease, fill: 'forwards' }
      ),
      leaving.animate(
        [
          { opacity: 1, transform: 'translateX(0)' },
          { opacity: 0, transform: `translateX(${direction * -8}%)` },
        ],
        { duration: PHOTO_MS, easing: ease, fill: 'forwards' }
      ),
    ];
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
    button.addEventListener('click', () => move(direction));
    return button;
  }

  frame.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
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
        move(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );

  return createElement('figure', {
    className: 'entorno-location__gallery',
    children: [
      frame,
      stepList,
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
 * Dibuja la firma geográfica: dos círculos finos, una aguja de navegación y una
 * sola marca radial arriba, la única pieza que llega a moverse.
 *
 * Se construye con los nombres del proyecto y sin rellenos: es un sello, no un
 * icono de interfaz. El grupo de la marca va aparte para poder girarlo solo a él.
 * @returns {SVGSVGElement} Sello, listo para insertar.
 */
function compassSeal() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'entorno-seal');
  svg.setAttribute('viewBox', '0 0 80 80');
  svg.setAttribute('aria-hidden', 'true');

  for (const [radius, name] of [
    [33, 'outer'],
    [24, 'inner'],
  ]) {
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('class', `entorno-seal__ring entorno-seal__ring--${name}`);
    circle.setAttribute('cx', '40');
    circle.setAttribute('cy', '40');
    circle.setAttribute('r', String(radius));
    svg.append(circle);
  }

  // Aguja orientada a la diagonal superior derecha, quieta siempre. El grupo
  // solo la centra y la escala dentro del sello.
  const needle = document.createElementNS(ns, 'g');
  needle.setAttribute('class', 'entorno-seal__needle');
  needle.setAttribute('transform', 'translate(40 40) scale(1.4) translate(-12.5 -11.5)');
  const blade = document.createElementNS(ns, 'path');
  blade.setAttribute('d', 'M3 11 22 2 13 21 11 13Z');
  needle.append(blade);
  svg.append(needle);

  // La marca atraviesa los dos círculos y sobresale un poco del exterior.
  const tick = document.createElementNS(ns, 'g');
  tick.setAttribute('class', 'entorno-seal__tick');
  const mark = document.createElementNS(ns, 'path');
  mark.setAttribute('d', 'M40 19V3.5');
  tick.append(mark);
  svg.append(tick);
  return svg;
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
      // El sello solo vive en la composición de teléfono; la cara del relleno
      // no lo lleva nunca, porque allí el enlace es una línea editorial.
      ...(fill ? [] : [compassSeal()]),
      icon('pin'),
      createElement('span', {
        children: [
          // En teléfono el enlace es editorial y se lee de corrido; en pantalla
          // ancha conserva su ficha de dos líneas.
          createElement('span', {
            className: 'entorno-location__directions-inline',
            text: 'Abrir en Google Maps',
          }),
          createElement('strong', { text: 'Cómo llegar' }),
          createElement('span', {
            className: 'entorno-location__directions-service',
            children: [
              createElement('span', {
                text: parkLocationIsApproximate
                  ? 'Ubicación pendiente de confirmación'
                  : 'Google Maps',
              }),
              // La flecha diagonal acompaña al nombre del servicio en teléfono,
              // donde el icono del extremo no entra en la composición.
              createElement('span', {
                className: 'entorno-location__directions-mark',
                attrs: { 'aria-hidden': 'true' },
                text: '↗',
              }),
            ],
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
            text: LOCATION_HEADING,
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
                        children: [
                          // La unidad y la cifra se separan para que en
                          // teléfono «Km» quede en dorado y pequeño junto al
                          // número, que es el que manda.
                          createElement('span', {
                            className: 'entorno-location__distance-unit',
                            text: distance.split(' ')[0],
                          }),
                          createElement('span', {
                            className: 'entorno-location__distance-figure',
                            text: distance.split(' ').slice(1).join(' '),
                          }),
                        ],
                      }),
                      createElement('span', { text: highway }),
                      createElement('span', {
                        className: 'entorno-location__locality',
                        children: [
                          createElement('span', { text: locality.join(', ') }),
                          // El país se separa para poder bajarlo a su propia
                          // línea en teléfono; en pantalla ancha la coma lo
                          // mantiene en la misma frase de siempre.
                          createElement('span', {
                            className: 'entorno-location__comma',
                            text: ', ',
                          }),
                          createElement('span', {
                            className: 'entorno-location__country',
                            text: 'Guatemala',
                          }),
                        ],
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
 * @returns {{ attachMap: (handle: LocationControls) => void, setOpen: (open: boolean, keyboard: boolean) => void }}
 *   Enganche del mapa y mando para abrir o cerrar la ficha desde fuera.
 * @example
 * const location = setupLocationView(focusWhenVisible);
 * location.attachMap(await createEntornoMap({ host }));
 */
export function setupLocationView(focusWhenVisible, reopenRoute = () => {}) {
  const section = document.querySelector('#que-hay-cerca');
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
    !overlay ||
    !(section instanceof HTMLElement)
  ) {
    return { attachMap: () => {}, setOpen: () => {} };
  }

  const stage = section;
  const galleryFigure = panel.querySelector('.entorno-location__gallery');
  const frame = panel.querySelector('.entorno-location__frame');
  const nav = panel.querySelector('.entorno-location__nav');
  const count = panel.querySelector('.entorno-location__count');
  const heading = panel.querySelector('.entorno-location__heading');
  const seal = panel.querySelector('.entorno-seal');
  const compassView = window.matchMedia(COMPASS_VIEW);
  const mapHost = /** @type {HTMLElement | null} */ (
    document.querySelector('[data-entorno-map]')
  );

  /**
   * Coloca la galería y el contador según la composición en curso.
   *
   * En teléfono la fotografía ocupa el sitio del mapa, así que sale del panel y
   * se monta junto a él; el contador se posa sobre la propia fotografía.
   * @returns {void}
   */
  function applyLayout() {
    const phone = compassView.matches;
    if (galleryFigure) {
      if (phone) stage.append(galleryFigure);
      else heading?.after(galleryFigure);
    }
    if (count) {
      if (phone) frame?.append(count);
      else nav?.insertBefore(count, nav.lastElementChild);
    }
    if (heading) {
      heading.textContent = phone ? SEAL_EYEBROW : LOCATION_HEADING;
    }
  }
  compassView.addEventListener('change', applyLayout);
  applyLayout();

  // El sello gira su marca una sola vez, la primera que se deja ver.
  let sealPlayed = false;
  const playSeal = () => {
    const tick = seal?.querySelector('.entorno-seal__tick');
    if (sealPlayed || !tick) return;
    sealPlayed = true;
    if (prefersReducedMotion()) return;
    tick.animate([{ rotate: '0deg' }, { rotate: '360deg' }], {
      duration: SEAL_SPIN_MS,
      easing: SEAL_EASE,
    });
  };
  const sealWatcher =
    typeof IntersectionObserver === 'undefined' || !seal
      ? null
      : new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            playSeal();
            sealWatcher?.disconnect();
          },
          { threshold: 0.6 }
        );

  /** @type {LocationControls | null} */
  let map = null;
  /** @type {number} */
  let handoff = 0;
  /** Espera con la que la ruta vuelve al mapa, al regresar a conectividad. */
  let pending = 0;
  const setOpen = (/** @type {boolean} */ open, /** @type {boolean} */ keyboard) => {
    overlay.classList.toggle('entorno__overlay--location', open);
    openButton.setAttribute('aria-expanded', String(open));
    intro.inert = open;
    panel.inert = !open;
    window.clearTimeout(handoff);
    window.clearTimeout(pending);
    if (open) {
      map?.showLocation();
      // La fotografía releva al mapa en el tramo final del acercamiento: una
      // sola pieza que cambia de naturaleza, no dos bloques a la vez. Solo en
      // teléfono: en pantalla ancha el mapa es parte de la ficha.
      if (compassView.matches) {
        const wait = prefersReducedMotion() ? 0 : PHOTO_HANDOFF_MS;
        handoff = window.setTimeout(() => {
          stage.classList.add('entorno--photo');
          // El mapa sigue ahí, apagado: se le retira el foco y la voz.
          if (mapHost) mapHost.inert = true;
          if (seal) sealWatcher?.observe(seal);
        }, wait);
      }
    } else {
      stage.classList.remove('entorno--photo');
      if (mapHost) mapHost.inert = false;
      sealWatcher?.disconnect();
      map?.hideLocation();
      // Montar la ruta del destino cuesta unos milisegundos de hilo principal
      // y, hecha aquí mismo, se comería el arranque del fundido. El mapa
      // aparece primero; su recorrido entra en cuanto la vista ya se ve.
      window.clearTimeout(pending);
      pending = window.setTimeout(reopenRoute, ROUTE_RESUME_MS);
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
  return {
    attachMap(/** @type {LocationControls} */ handle) {
      map = handle;
      if (!panel.inert) map.showLocation();
    },
    setOpen,
  };
}
